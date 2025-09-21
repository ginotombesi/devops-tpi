-- Script de inicialización de la base de datos para el TP.
-- El contenedor de MySQL lo ejecuta automáticamente al levantarse.

CREATE DATABASE IF NOT EXISTS todos_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE todos_db;

CREATE TABLE IF NOT EXISTS tbl_user (
    user_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_name VARCHAR(45) COLLATE utf8mb4_unicode_ci,
    user_email VARCHAR(45) COLLATE utf8mb4_unicode_ci,
    user_password VARCHAR(255) COLLATE utf8mb4_unicode_ci
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS todos (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
    completed TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO todos (title, completed)
VALUES
    ('Preparar demo para la cátedra', 0),
    ('Actualizar documentación del TP', 1),
    ('Revisar backups automáticos', 0)
ON DUPLICATE KEY UPDATE title = VALUES(title);
