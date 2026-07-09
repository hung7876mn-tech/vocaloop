# Vocabulary Learning Application

Ứng dụng học từ vựng với NestJS, React và PostgreSQL.

## Cấu trúc dự án

```
Du_an_xam/
├── BE/          # Backend NestJS (Port 3000)
├── FE/          # Frontend React (Port 5173)
├── ADMIN/       # Admin Panel React (Port 5174)
└── README.md
```

## Yêu cầu

- Node.js 18+
- PostgreSQL 14+

## Cài đặt

### 1. Tạo Database PostgreSQL

```sql
CREATE DATABASE vocabulary_db;
```

Hoặc dùng pgAdmin để tạo database tên `vocabulary_db`.

### 2. Cài đặt Backend

```bash
cd BE
npm install
npm run start:dev
```

Backend sẽ chạy ở http://localhost:3000

### 3. Tạo Admin User

Sau khi backend chạy, dùng Postman hoặc curl để đăng ký admin:

```bash
curl -X POST http://localhost:3000/auth/register -H "Content-Type: application/json" -d "{\"username\":\"admin\",\"email\":\"admin@example.com\",\"password\":\"admin123\"}"
```

Sau đó cập nhật role thành admin trong database:
```sql
UPDATE users SET role = 'admin' WHERE username = 'admin';
```

### 4. Cài đặt Frontend

```bash
cd FE
npm install
npm run dev
```

Frontend sẽ chạy ở http://localhost:5173

### 5. Cài đặt Admin Panel

```bash
cd ADMIN
npm install
npm run dev
```

Admin Panel sẽ chạy ở http://localhost:5174

## Tính năng

### Frontend (User)
- ✅ Đăng ký / Đăng nhập
- ✅ Quản lý bộ từ vựng (CRUD)
- ✅ Quản lý từ vựng trong từng bộ
- ✅ Game Flashcard
- ✅ Game Nối từ với nghĩa

### Admin Panel
- ✅ Đăng nhập Admin
- ✅ Dashboard thống kê
- ✅ Quản lý người dùng (xem, sửa, xóa)

## API Endpoints

### Auth
- `POST /auth/register` - Đăng ký
- `POST /auth/login` - Đăng nhập

### Vocabulary Sets
- `GET /vocabulary-sets` - Lấy danh sách
- `POST /vocabulary-sets` - Tạo mới
- `PUT /vocabulary-sets/:id` - Cập nhật
- `DELETE /vocabulary-sets/:id` - Xóa

### Vocabularies
- `GET /vocabularies?setId=:id` - Lấy từ theo bộ
- `POST /vocabularies` - Thêm từ
- `PUT /vocabularies/:id` - Sửa từ
- `DELETE /vocabularies/:id` - Xóa từ

### Games
- `GET /games/flashcard/:setId` - Lấy data flashcard
- `GET /games/matching/:setId` - Lấy data nối từ

### Users (Admin)
- `GET /users` - Lấy danh sách users
- `PUT /users/:id` - Cập nhật user
- `DELETE /users/:id` - Xóa user

## Cấu hình

### Backend (.env)
```
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=123456
DB_DATABASE=vocabulary_db
JWT_SECRET=vocabulary_secret_key_2024
GOOGLE_CLIENT_ID=your_google_web_client_id.apps.googleusercontent.com
```
