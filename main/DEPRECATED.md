# ⚠️ DEPRECATED — Không dùng thư mục này

Thư mục `main/` là **bản monorepo cũ** của dự án VocabLoop.

## Dùng bản mới ở thư mục gốc

| Cũ (deprecated) | Mới (active) |
|-----------------|--------------|
| `main/BE` | **`be/`** |
| `main/FE` | **`fe/`** |
| `main/ADMIN` | (chưa migrate) |

**Bản mới (`be/` + `fe/`) có:**
- Module **Đấu Hạng** (Ranked Mode)
- Cập nhật API và UI mới nhất
- Modal giới thiệu tính năng

## Chạy đúng

```bash
cd be && npm run start:dev
cd fe && npm run dev
```

Xem hướng dẫn đầy đủ tại [README.md](../README.md) ở thư mục gốc.
