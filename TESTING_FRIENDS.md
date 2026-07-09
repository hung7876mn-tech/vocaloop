# 🧪 HƯỚNG DẪN TEST HỆ THỐNG KẾT BẠN (THỰC TẾ)

## 🎯 VẤN ĐỀ HIỆN TẠI:

Bạn đang test trên **2 máy riêng biệt**:
- Máy khách: http://localhost:5173 → Backend riêng → Database riêng
- Máy chủ: http://192.168.100.17:5173 → Backend riêng → Database riêng

**Kết quả:** 2 "thế giới" riêng biệt, không thể thấy nhau!

---

## 💡 GIẢI PHÁP: TEST TRÊN CÙNG 1 BACKEND

### **Cách 1: 2 Browsers trên cùng 1 máy** (ĐƠN GIẢN NHẤT - KHUYẾN NGHỊ)

**Ưu điểm:**
- ✅ Không cần config network
- ✅ Cùng backend → Cùng database → Thấy nhau ngay
- ✅ Nhanh nhất, dễ nhất

**Các bước:**

1. **Khởi động backend:**
```bash
cd be
npm run start:dev
```

2. **Khởi động frontend:**
```bash
cd fe
npm run dev
```

3. **Mở 2 browsers trên CÙNG 1 máy:**
   - **Chrome** (Incognito): http://localhost:5173
   - **Firefox** (Private): http://localhost:5173

4. **Register 2 accounts:**
   - Chrome: Register → Username: `user1` → ID: 1
   - Firefox: Register → Username: `user2` → ID: 2

5. **Test kết bạn:**
   - Chrome (user1): Vào Profile → Tab "🔍 Tìm kiếm"
   - Sẽ thấy user2 trong danh sách "👥 Tất cả người dùng"
   - Click "📨 Kết bạn" để gửi lời mời
   - Firefox (user2): Vào Profile → Tab "Lời mời"
   - Click ✅ để chấp nhận

---

### **Cách 2: 2 Máy trên cùng Network** (NẾU BẠN MUỐN TEST TRÊN 2 MÁY)

**Ưu điểm:**
- ✅ Test trên điện thoại thật
- ✅ Giống production thật

**Các bước:**

#### **Bước 1: Tìm IP máy chủ**

Trên máy chủ (máy bạn đang code), chạy:
```bash
ipconfig
```

Tìm dòng: `IPv4 Address: 192.168.100.17` (hoặc IP khác)

#### **Bước 2: Khởi động backend trên máy chủ**

```bash
cd be
npm run start:dev
```

Backend sẽ listen trên `0.0.0.0:3000` (tất cả network interfaces)

#### **Bước 3: Khởi động frontend trên máy chủ**

```bash
cd fe
npm run dev
```

Frontend sẽ accessible qua: `http://192.168.100.17:5173`

#### **Bước 4: Trên máy khách, mở browser**

Truy cập: `http://192.168.100.17:5173`

**LƯU Ý QUAN TRỌNG:**
- Máy khách sẽ dùng **CÙNG backend** với máy chủ (vì Vite proxy đến localhost:3000)
- Nhưng **localStorage token** là riêng biệt trên mỗi máy
- Register trên máy khách → User ID cao hơn (ví dụ: 3, 4, 5...)
- Register trên máy chủ → User ID thấp hơn (ví dụ: 1, 2)

#### **Bước 5: Test kết bạn**

1. **Trên máy chủ (http://localhost:5173):**
   - Register account → ID: 1
   - Vào Profile → Tab "🔍 Tìm kiếm"
   - Sẽ thấy danh sách users (bao gồm users từ máy khách)

2. **Trên máy khách (http://192.168.100.17:5173):**
   - Register account → ID: 2
   - Vào Profile → Tab "🔍 Tìm kiếm"
   - Sẽ thấy user ID 1 từ máy chủ
   - Click "📨 Kết bạn"

3. **Quay lại máy chủ:**
   - Vào tab "Lời mời"
   - Sẽ thấy lời mời từ ID 2
   - Click ✅ để chấp nhận

---

## 📊 SO SÁNH 2 CÁCH:

| Tiêu chí | Cách 1 (2 Browsers) | Cách 2 (2 Máy) |
|----------|---------------------|----------------|
| Độ phức tạp | ⭐ Đơn giản nhất | ⭐⭐⭐ Phức tạp |
| Tốc độ | ⚡ Nhanh | 🐢 Chậm |
| Thực tế | ⭐⭐ Giống thật | ⭐⭐⭐ Giống thật nhất |
| Network config | ✅ Không cần | ❌ Cần cùng WiFi |
| Phù hợp cho | Dev testing | QA testing, demo |

---

## 🎯 KHUYẾN NGHỊ:

**Cho Development:** Dùng **Cách 1** (2 browsers trên 1 máy)
- Nhanh nhất, đơn giản nhất
- Không cần config network
- Dễ debug

**Cho Testing/Demo:** Dùng **Cách 2** (2 máy)
- Giống production thật
- Test trên điện thoại
- Demo cho khách hàng

---

## 🔧 DEBUG TIPS:

### **Nếu không thấy users từ máy khác:**

1. **Kiểm tra backend có đang chạy không:**
```bash
# Trên máy chủ
curl http://localhost:3000/health
```

2. **Kiểm tra frontend có trỏ đúng backend không:**
- Mở DevTools Console (F12)
- Tìm log: `🔍 Search request: { url: "http://..." }`
- URL phải là `http://localhost:3000` (nếu trên máy chủ)
- Hoặc `http://192.168.100.17:3000` (nếu trên máy khách)

3. **Kiểm tra database có users không:**
```bash
# Trên máy chủ
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3000/friendships/all-users
```

4. **Clear localStorage và reload:**
```javascript
// Trong DevTools Console
localStorage.clear();
location.reload();
```

---

## 📝 EXAMPLE WORKFLOW:

**Test hoàn chỉnh trên 1 máy:**

```bash
# Terminal 1: Backend
cd be
npm run start:dev

# Terminal 2: Frontend
cd fe
npm run dev
```

**Browser 1 (Chrome Incognito):**
1. http://localhost:5173
2. Register: `alice` / `password123`
3. ID: 1
4. Vào Profile → Tab "Tìm kiếm"
5. Thấy Bob (ID: 2) trong danh sách
6. Click "Kết bạn"

**Browser 2 (Firefox Private):**
1. http://localhost:5173
2. Register: `bob` / `password123`
3. ID: 2
4. Vào Profile → Tab "Lời mời"
5. Thấy lời mời từ Alice (ID: 1)
6. Click ✅ Chấp nhận

**Kết quả:**
- Alice và Bob là bạn bè
- Cả 2 đều thấy nhau trong "Danh sách bạn bè"
- XP, coins, level đều hoạt động thật

---

## ✅ CHECKLIST:

- [ ] Backend đang chạy (`npm run start:dev`)
- [ ] Frontend đang chạy (`npm run dev`)
- [ ] 2 browsers mở trên cùng 1 máy (hoặc 2 máy cùng network)
- [ ] Register 2 accounts khác nhau
- [ ] Vào Profile → Tab "Tìm kiếm" thấy users
- [ ] Gửi lời mời kết bạn thành công
- [ ] Chấp nhận lời mời thành công
- [ ] Cả 2 đều thấy nhau trong "Danh sách bạn bè"

---

**CHÚC BẠN TEST THÀNH CÔNG!** 🎉
