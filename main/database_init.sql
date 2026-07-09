-- Tạo database vocabulary_db
-- Chạy lệnh này trong PostgreSQL (pgAdmin hoặc psql)

-- Nếu muốn tạo database mới:
-- CREATE DATABASE vocabulary_db;

-- Sau đó kết nối vào database vocabulary_db

-- Tạo admin user mặc định (password: admin123)
-- Bạn cần chạy sau khi đã npm run start:dev backend

-- INSERT INTO users (username, email, password, role) VALUES 
-- ('admin', 'admin@example.com', '$2b$10$YourHashedPasswordHere', 'admin');

-- Lưu ý: TypeORM sẽ tự động tạo tables khi chạy backend với synchronize: true
