# An Tâm Clinic — Website Quản lý Phòng khám tích hợp Trợ lý AI

- **Người thực hiện:** Phạm Viết Quân
- **Giảng viên hướng dẫn:** Ngọ Văn Quý
- **Tech Stack:** Node.js + Express + TypeScript · MySQL 8 · React (TSX) + Vite + Tailwind CSS · Google Gemini API · PayOS · Deploy VPS

## Tài liệu dự án
- **Đặc tả yêu cầu phần mềm (SRS — Nguồn chuẩn duy nhất):** [`docs/SRS.md`](./docs/SRS.md)
- **Kế hoạch tiến độ 4 tuần:** [`docs/Ke_hoach_du_an_Phong_kham_AI.xlsx`](./docs/Ke_hoach_du_an_Phong_kham_AI.xlsx)

> **Lưu ý khi làm việc với AI trong đoạn chat mới:**  
> Luôn đọc kỹ [`docs/SRS.md`](./docs/SRS.md) (đặc biệt mục **1.2 Non-Goals**, **Mục 6 Schema 9 bảng MySQL 8** và **Mục 8 Design System**) trước khi tạo hoặc chỉnh sửa mã nguồn. Không tự ý thêm chế độ VIP, tồn kho/giá thuốc hay AI chẩn đoán bệnh.

## Hướng dẫn khởi chạy cục bộ (Local Setup)

### 1. Cấu hình biến môi trường
```bash
# Backend
cp backend/.env.example backend/.env
# Cập nhật DB_USER, DB_PASSWORD trong backend/.env theo MySQL 8 trên máy

# Frontend
cp frontend/.env.example frontend/.env
```

### 2. Import CSDL MySQL 8 (9 bảng + dữ liệu mẫu)
Cách 1 (khuyến nghị — chạy qua script Node):
```bash
cd backend
npm install
npm run db:init
```
Cách 2 (chạy trực tiếp bằng MySQL CLI / MySQL Workbench):
```bash
mysql -u root -p < backend/sql/schema.sql
mysql -u root -p < backend/sql/seed.sql
```

### 3. Khởi chạy Backend & Frontend
```bash
# Terminal 1 - Backend (http://localhost:5000/api)
cd backend
npm run dev

# Terminal 2 - Frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

### 4. Tài khoản mẫu (sau khi chạy `seed.sql`)
Mật khẩu dùng chung cho tất cả tài khoản mẫu: **`Antam@123`**

| Vai trò | Email | Ghi chú |
| :--- | :--- | :--- |
| `ADMIN` | `admin@antamclinic.vn` | Quản trị viên kiêm điều phối & thu ngân |
| `DOCTOR` | `bs.minh@antamclinic.vn` | BS. CKII Nguyễn Quang Minh — Nội tổng quát (cùng 5 BS khoa khác: `bs.lan`, `bs.hung`, `bs.thao`, `bs.khanh`, `bs.phuong`) |
| `PATIENT` | `bn.an@gmail.com` | Nguyễn Văn An — **có sẵn 3 bệnh án cũ** để test AI #2 |
| `PATIENT` | `bn.binh@gmail.com` | Trần Thị Thanh Bình — có sẵn 1 hóa đơn `UNPAID` |
| `PATIENT` | `bn.dung@gmail.com` | Phạm Mỹ Dung — có sẵn 1 lịch `PENDING` chờ gán bác sĩ |
| `PATIENT` | `bn.em@gmail.com` | Hoàng Minh Em — bệnh nhân mới (0 bệnh án cũ) |
