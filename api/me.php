<?php
require __DIR__ . '/session.php';
start_secure_session();

if (!empty($_SESSION['user_id'])) {
    json_response(200, ['loggedIn' => true, 'name' => $_SESSION['user_name'] ?? '']);
}
json_response(200, ['loggedIn' => false]);
