<?php
// Bantuan: memulai session dengan pengaturan yang lebih aman.
function start_secure_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => 0,          // berakhir saat browser ditutup
            'path'     => '/',
            'httponly' => true,       // cookie tidak bisa dibaca JavaScript
            'samesite' => 'Lax',
            'secure'   => !empty($_SERVER['HTTPS']),
        ]);
        session_start();
    }
}

function json_response(int $status, array $data): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Hanya terima POST dengan body JSON (membantu menolak form palsu dari situs lain)
function require_json_post(): void
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_response(405, ['success' => false, 'message' => 'Metode tidak diizinkan.']);
    }
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
        json_response(415, ['success' => false, 'message' => 'Format permintaan tidak valid.']);
    }
}
