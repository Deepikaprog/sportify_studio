
-- SPORTIFY STUDIO DATABASE SETUP

CREATE DATABASE IF NOT EXISTS sportify_studio;

USE sportify_studio;

-- USERS TABLE

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('customer', 'admin') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ORDERS TABLE

CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(50) UNIQUE NOT NULL,
    user_id INT NOT NULL,
    customer_details JSON NOT NULL,
    items JSON NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    shipping DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(30) NOT NULL,
    payment_status VARCHAR(30) DEFAULT 'Pending',
    status VARCHAR(30) DEFAULT 'Order Placed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    request_id VARCHAR(64) DEFAULT NULL,
    request_hash CHAR(64) DEFAULT NULL,
    request_hash CHAR(64) DEFAULT NULL,

    UNIQUE KEY unique_order_request (user_id, request_id),

    FOREIGN KEY (user_id) REFERENCES users(id)
);
