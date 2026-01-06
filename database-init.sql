-- AWS Dynamic Website - Database Schema
-- This script creates the products table for the RDS database

-- Create products table
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    category VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert sample data
INSERT INTO products (name, description, price, category) VALUES
('EC2 Instance (t2.micro)', 'AWS EC2 Free Tier eligible instance for hosting web applications', 0.00, 'Compute'),
('RDS MySQL Database', 'Managed relational database service with automatic backups', 25.00, 'Database'),
('Application Load Balancer', 'Distribute incoming traffic across multiple instances for high availability', 16.20, 'Network'),
('Auto Scaling Group', 'Automatically scale your application up or down based on demand', 0.00, 'Compute'),
('Parameter Store (Systems Manager)', 'Secure centralized storage for configuration data and secrets', 0.00, 'Management');
