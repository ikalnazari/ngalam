<?php
require __DIR__ . '/config.php';
require __DIR__ . '/session.php';

require_json_post();
start_secure_session();

$input    = json_decode(file_get_contents('php://input'), true) ?? [];
$email    = strtolower(trim($input['email'] ?? ''));
$password = $input['password'] ?? '';
$ip       = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';

if ($email === '' || $password === '') {
    json_response(422, ['success' => false, 'message' => 'Email dan password wajib diisi.']);
}

const MAX_FAIL_PER_EMAIL = 5;   // gagal 5x untuk 1 email -> ditahan sementara
const MAX_FAIL_PER_IP    = 20;  // gagal 20x dari 1 alamat IP -> ditahan sementara
const LOCK_MINUTES       = 15;

try {
    $pdo = db();

    // Tabel pencatat percobaan login gagal (dibuat otomatis kalau belum ada)
    $pdo->exec('CREATE TABLE IF NOT EXISTS login_attempts (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(150) NOT NULL,
        ip VARCHAR(45) NOT NULL,
        attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_email_time (email, attempted_at),
        INDEX idx_ip_time (ip, attempted_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    $pdo->exec('DELETE FROM login_attempts WHERE attempted_at < (NOW() - INTERVAL 1 DAY)');

    // Cek apakah sedang ditahan karena terlalu sering gagal
    $q = $pdo->prepare('SELECT
        SUM(email = ?) AS by_email,
        SUM(ip = ?)    AS by_ip
        FROM login_attempts
        WHERE attempted_at > (NOW() - INTERVAL ' . LOCK_MINUTES . ' MINUTE)');
    $q->execute([$email, $ip]);
    $count = $q->fetch();
    if ((int)($count['by_email'] ?? 0) >= MAX_FAIL_PER_EMAIL || (int)($count['by_ip'] ?? 0) >= MAX_FAIL_PER_IP) {
        json_response(429, ['success' => false,
            'message' => 'Terlalu banyak percobaan login. Coba lagi dalam ' . LOCK_MINUTES . ' menit.']);
    }

    // Cari user berdasarkan email
    $stmt = $pdo->prepare('SELECT id, name, password_hash FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    // Kalau email tidak ada, tetap lakukan verifikasi palsu agar waktu respons mirip
    $hash = $user['password_hash'] ?? '$2y$10$usesomesillystringforsaltuQ3m0eGq6gq9o5f3g0t1k5s0u8l0e';
    $ok   = password_verify($password, $hash) && $user;

    if (!$ok) {
        $pdo->prepare('INSERT INTO login_attempts (email, ip) VALUES (?, ?)')->execute([$email, $ip]);
        // Pesan sengaja umum: tidak memberi tahu mana yang salah
        json_response(401, ['success' => false, 'message' => 'Email atau password salah.']);
    }

    // Berhasil: buat session baru
    session_regenerate_id(true);
    $_SESSION['user_id']   = (int)$user['id'];
    $_SESSION['user_name'] = $user['name'];

    $pdo->prepare('DELETE FROM login_attempts WHERE email = ?')->execute([$email]);

    json_response(200, ['success' => true, 'message' => 'Login berhasil!', 'name' => $user['name']]);
} catch (PDOException $e) {
    error_log('Login error: ' . $e->getMessage());
    json_response(500, ['success' => false, 'message' => 'Server/database bermasalah. Pastikan MySQL di XAMPP sudah menyala.']);
}
