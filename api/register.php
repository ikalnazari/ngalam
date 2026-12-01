<?php
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config.php';

function respond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['success' => false, 'message' => 'Metode tidak diizinkan.']);
}

// Ambil data JSON yang dikirim dari auth.js
$input   = json_decode(file_get_contents('php://input'), true) ?? [];
$name    = trim($input['name'] ?? '');
$email   = strtolower(trim($input['email'] ?? ''));
$phone   = preg_replace('/[\s-]/', '', $input['phone'] ?? '');
$pass    = $input['password'] ?? '';
$confirm = $input['confirm'] ?? '';

// Validasi di sisi server (wajib, karena validasi di browser bisa dilewati)
if (mb_strlen($name) < 3 || mb_strlen($name) > 100) {
    respond(422, ['success' => false, 'field' => 'name', 'message' => 'Nama minimal 3 karakter.']);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
    respond(422, ['success' => false, 'field' => 'email', 'message' => 'Format email tidak valid.']);
}
if (!preg_match('/^(\+62|62|0)8[0-9]{8,12}$/', $phone)) {
    respond(422, ['success' => false, 'field' => 'phone', 'message' => 'Nomor WhatsApp tidak valid.']);
}
if (strlen($pass) < 8 || !preg_match('/[A-Za-z]/', $pass) || !preg_match('/[0-9]/', $pass)) {
    respond(422, ['success' => false, 'field' => 'password', 'message' => 'Password minimal 8 karakter, berisi huruf dan angka.']);
}
if ($pass !== $confirm) {
    respond(422, ['success' => false, 'field' => 'confirm', 'message' => 'Konfirmasi password tidak sama.']);
}

try {
    $pdo = db();

    // Cek email sudah dipakai atau belum
    $cek = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $cek->execute([$email]);
    if ($cek->fetch()) {
        respond(409, ['success' => false, 'field' => 'email', 'message' => 'Email ini sudah terdaftar. Silakan login.']);
    }

    // Simpan user. Password di-hash, bukan disimpan apa adanya.
    $stmt = $pdo->prepare(
        'INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$name, $email, $phone, password_hash($pass, PASSWORD_DEFAULT)]);

    respond(201, ['success' => true, 'message' => 'Registrasi berhasil! Akun kamu sudah dibuat.']);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') { // email duplikat (balapan data)
        respond(409, ['success' => false, 'field' => 'email', 'message' => 'Email ini sudah terdaftar. Silakan login.']);
    }
    error_log('Register error: ' . $e->getMessage());
    respond(500, ['success' => false, 'message' => 'Server/database bermasalah. Pastikan MySQL di XAMPP sudah menyala.']);
}
