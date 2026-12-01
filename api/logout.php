<?php
require __DIR__ . '/session.php';

require_json_post();
start_secure_session();

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 3600, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
}
session_destroy();

json_response(200, ['success' => true, 'message' => 'Anda sudah logout.']);
