# TÀI LIỆU ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS)
## Hệ thống Quản lý Phòng khám tích hợp Trợ lý AI — An Tâm Clinic

| Hạng mục | Thông tin |
| :--- | :--- |
| **Tên dự án** | Website Quản lý Phòng khám tích hợp Trợ lý AI (**An Tâm Clinic**) |
| **Người thực hiện** | Phạm Viết Quân |
| **Giảng viên hướng dẫn** | Ngọ Văn Quý |
| **Loại dự án** | Đồ án cuối môn (làm cá nhân, trọng tâm ôn tập & thực hành Backend) |
| **Thời gian triển khai** | 4 tuần (3 tuần code + test dứt điểm từng phần; 1 tuần test E2E, fix bug & deploy VPS) |
| **Nhịp làm việc** | 1–2 giờ/ngày (tối đa 14.0 giờ/tuần) |
| **Phiên bản tài liệu** | v1.0 — Bản chốt triển khai chính thức |

---

## 1. Mục tiêu & Phạm vi Hệ thống

### 1.1. Mục tiêu
Xây dựng ứng dụng web quản lý quy trình khám bệnh ngoại trú cho phòng khám đa khoa tư nhân gồm **3 vai trò** (`PATIENT`, `DOCTOR`, `ADMIN`), giải quyết trọn vẹn vòng đời:
1. Đăng ký/đăng nhập bảo mật (Email/Password, Google OAuth, Quên mật khẩu OTP 6 số).
2. **Trợ lý AI Bệnh nhân (AI #1)** tư vấn chọn chuyên khoa phù hợp và tra cứu khung giờ trống thật từ CSDL.
3. Đặt lịch khám công bằng theo khung giờ (chống đặt trùng ở tầng DB) và Admin điều phối gán bác sĩ.
4. Bác sĩ xem **AI Tóm tắt tiền sử khám bệnh cũ (AI #2)** có Cache DB, thực hiện khám, xuất **Đơn thuốc điện tử** (để bệnh nhân tự ra nhà thuốc ngoài mua) và nhập phí khám thực tế.
5. Tự động sinh **Hóa đơn tiền khám**, thanh toán trực tuyến qua **PayOS (QR + Webhook)** hoặc tiền mặt tại quầy, tổng hợp doanh thu trên Dashboard Admin và deploy chạy thực tế trên **VPS**.

### 1.2. Phạm vi KHÔNG thực hiện (Non-Goals — Chốt cứng)
Để giữ hệ thống thực tế, sạch nghiệp vụ và vừa sức quỹ thời gian 4 tuần, **tuyệt đối KHÔNG triển khai** các hạng mục sau:
- **KHÔNG có phân loại `VIP` / `NORMAL`:** Mọi bệnh nhân được xếp hàng công bằng theo đúng khung giờ đã đặt (`time_slot ASC, created_at ASC`).
- **KHÔNG quản lý kho thuốc, tồn kho (`stock`), giá nhập hay giá bán thuốc:** Phòng khám không bán thuốc; bảng `medicines` chỉ là danh mục thuốc tham khảo để bác sĩ kê Đơn thuốc điện tử cho bệnh nhân tự mua ngoài.
- **KHÔNG hiển thị giá khám cố định trước khi khám & KHÔNG lọc bác sĩ theo giá:** Phí khám thực tế do bác sĩ nhập khi kết thúc ca khám.
- **KHÔNG dùng AI chẩn đoán/phán bệnh thay bác sĩ & KHÔNG hardcode độ chính xác ảo (như `98.4%`):** AI chỉ đóng vai trợ lý điều hướng đặt lịch (AI #1) và tóm tắt lịch sử khám cũ thật trong DB (AI #2).
- **KHÔNG tách vai trò Lễ tân riêng:** `ADMIN` kiêm quản trị danh mục, điều phối gán bác sĩ và xác nhận thu tiền mặt.
- **KHÔNG dùng Vector DB/RAG hay WebSocket realtime.**

---

## 2. Kiến trúc & Công nghệ (Tech Stack)

| Tầng | Công nghệ | Ghi chú triển khai |
| :--- | :--- | :--- |
| **Backend** | **Node.js + Express + TypeScript** | Phân tầng rõ ràng: `routes → middlewares → controllers → services → repositories/db`. Validate input bằng **Zod**, xử lý lỗi tập trung (`Global Error Handler`). |
| **Database** | **MySQL 8+** (`mysql2/promise`) | Dùng connection pool, Prepared Statements chống SQL Injection, Transaction + `SELECT ... FOR UPDATE`, và Generated Column Unique Key chống trùng slot. |
| **Frontend** | **React (TypeScript / TSX) + Vite + Tailwind CSS** | Icon thống nhất bằng `lucide-react`. Dùng Axios interceptor tự động gắn Bearer Token & xử lý refresh token. |
| **Authentication** | **JWT (Access + Refresh) + `bcrypt`** | Kèm **Google OAuth** (`@react-oauth/google` + `google-auth-library`) và **Quên mật khẩu OTP 6 số** (`nodemailer`). |
| **Thanh toán** | **PayOS (`@payos/node`)** | Tạo Payment Link / VietQR động, nhận Webhook xác thực chữ ký tự động chuyển `PAID` (idempotent). |
| **AI Service** | **Google Gemini API (Free Tier)** | Gộp chung trong **1 `AIService`** dùng chung 1 API Key, bật Structured JSON Output (`responseMimeType: "application/json"`). |
| **Triển khai (Deploy)** | **VPS Linux** | MySQL 8 + PM2 (chạy Backend) + Nginx Reverse Proxy (phục vụ Frontend build & proxy `/api`) + HTTPS (Let's Encrypt) cho Webhook PayOS. |

---

## 3. Phân quyền Người dùng (RBAC — 3 Vai trò)

| Chức năng | Guest | `PATIENT` | `DOCTOR` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: |
| Đăng ký (Email / Google), Đăng nhập, Quên mật khẩu OTP | ✅ | ✅ | ✅ | ✅ |
| Xem danh sách Chuyên khoa, Bác sĩ, Khung giờ trống | ✅ | ✅ | ✅ | ✅ |
| Cập nhật Hồ sơ cá nhân của chính mình | ❌ | ✅ | ✅ | ✅ |
| Dùng Trợ lý AI tìm chuyên khoa & slot trống (AI #1) | ❌ | ✅ | ❌ | ❌ |
| Đặt lịch, Xem/Hủy lịch của mình, Xem/In Đơn thuốc điện tử | ❌ | ✅ | ❌ | ❌ |
| Xem Hóa đơn & Tạo link/QR thanh toán PayOS của mình | ❌ | ✅ | ❌ | ❌ |
| Xem hàng đợi hôm nay, Lịch sử khám, Tra cứu thuốc | ❌ | ❌ | ✅ | ❌ |
| Xem AI Tóm tắt tiền sử bệnh án của bệnh nhân (AI #2) | ❌ | ❌ | ✅ | ❌ |
| Khám bệnh, Kê đơn điện tử, Nhập phí khám (sinh Hóa đơn) | ❌ | ❌ | ✅ | ❌ |
| Điều phối gán bác sĩ cho lịch `PENDING` | ❌ | ❌ | ❌ | ✅ |
| CRUD Chuyên khoa, Bác sĩ, Danh mục thuốc tham khảo | ❌ | ❌ | ❌ | ✅ |
| Quản lý Hóa đơn, Xác nhận thu tiền mặt, Xem Dashboard Doanh thu | ❌ | ❌ | ❌ | ✅ |

---

## 4. Đặc tả Yêu cầu Chức năng & Luật Nghiệp vụ (Business Rules)

### FR-01: Xác thực, Google OAuth & Quên mật khẩu OTP
1. **Đăng ký Email (`POST /api/auth/register`):**
   - Chỉ tạo tài khoản với `role = 'PATIENT'`.
   - Kiểm tra trùng `email` (`409 Conflict`), validate mật khẩu tối thiểu 8 ký tự (có chữ và số), hash bằng `bcrypt` (salt rounds `>= 10`).
2. **Đăng nhập chung (`POST /api/auth/login`):**
   - Dùng chung cho cả 3 role (`PATIENT`, `DOCTOR`, `ADMIN`). Tài khoản `is_active = false` bị từ chối (`403`).
   - Nếu tài khoản đăng ký bằng Google và chưa đặt mật khẩu (`password_hash IS NULL`), trả thông báo hướng dẫn đăng nhập bằng Google hoặc dùng Quên mật khẩu để đặt mật khẩu.
   - Trả về `accessToken` (15 phút) + `refreshToken` (7 ngày) + thông tin user (`id`, `full_name`, `email`, `role`, `phone`).
3. **Đăng nhập / Đăng ký nhanh bằng Google (`POST /api/auth/google`):**
   - Nhận `idToken` từ Frontend (`@react-oauth/google`), xác thực bằng `google-auth-library`.
   - Nếu `email` chưa tồn tại → tạo user mới với `role = 'PATIENT'`, lưu `google_id`, `avatar_url`, `password_hash = NULL`.
   - Nếu `email` đã tồn tại → gắn `google_id` (nếu chưa có) và đăng nhập đúng theo `role` hiện tại của user đó (tuyệt đối không tự nâng quyền).
   - Trả cặp JWT Access + Refresh Token chuẩn. Nếu user chưa có `phone`, Frontend nhắc bổ sung SĐT khi đặt lịch hoặc trong trang Hồ sơ.
4. **Quên mật khẩu 3 bước bằng OTP 6 số:**
   - `POST /api/auth/forgot-password`: Sinh mã OTP 6 chữ số ngẫu nhiên, hash bằng **SHA-256** lưu vào `users.otp_hash`, đặt `otp_expires_at = NOW() + 10 phút`, `otp_attempts = 0`, gửi mail qua `nodemailer`. **Luôn trả 200 với thông báo chung** (*"Nếu email tồn tại, mã xác nhận đã được gửi"*) để chống dò tài khoản.
   - `POST /api/auth/verify-otp`: Nếu sai tăng `otp_attempts`; quá **5 lần sai** hoặc quá hạn 10 phút thì vô hiệu hóa OTP yêu cầu gửi lại. Nếu đúng, cấp `resetToken` JWT ngắn hạn (**5 phút**, scope `password_reset`).
   - `POST /api/auth/reset-password`: Verify `resetToken`, hash mật khẩu mới bằng `bcrypt`, xóa trắng `otp_hash`, `otp_expires_at`, `otp_attempts`.

### FR-02: Quản lý Hồ sơ cá nhân
- Bệnh nhân cập nhật `full_name`, `phone`, `date_of_birth`, `address` (`PUT /api/users/me`).
- Bác sĩ cập nhật thông tin cá nhân và hồ sơ chuyên môn (`experience_years`, `bio`) (`PUT /api/doctor/profile`).

### FR-03: Quản trị Danh mục (Admin)
- **Chuyên khoa (`specialties`):** CRUD, tên chuyên khoa là duy nhất, hỗ trợ bật/tắt `is_active` (không xóa cứng nếu đã có bác sĩ/lịch hẹn).
- **Bác sĩ (`doctors`):** Khi Admin thêm bác sĩ mới (`POST /api/admin/doctors`), chạy trong **1 DB Transaction** tạo đồng thời bản ghi `users` (`role = 'DOCTOR'`) và `doctors` (`specialty_id`, `experience_years`, `bio`). Hỗ trợ cập nhật chuyên khoa và bật/tắt `is_available`.
- **Danh mục thuốc tham khảo (`medicines`):** CRUD `name`, `unit` (`Viên`/`Vỉ`/`Gói`/`Ống`/`Hộp`/`Chai`), `default_dosage`, `description`, `is_active`. Không lưu giá và tồn kho.

### FR-04: Trợ lý AI Bệnh nhân — Tư vấn chọn khoa & Tìm lịch trống thật (AI #1)
- **Endpoint:** `POST /api/ai/booking-assistant` (chỉ `PATIENT`, gắn middleware **Rate Limit** tối đa `5 request / phút / user`).
- **Luồng xử lý liền mạch trong 1 khung giao diện duy nhất:**
  1. Nhận `{ message }` từ bệnh nhân (VD: *"Bé 5 tuổi hay ho đêm, chiều mai có bác sĩ Nhi nào trống không?"*).
  2. Backend query danh sách `specialties` (`id`, `name`, `description`) đang `is_active = true` và ngày hiện tại (`today`) nạp vào System Prompt.
  3. Gọi Gemini API với Structured JSON Output (`responseMimeType: "application/json"`), ép AI **không chẩn đoán bệnh, không lọc giá, chỉ phân loại `intent` và trích xuất bộ lọc**:
     ```json
     {
       "intent": "FIND_SLOT | GENERAL_FAQ | EMERGENCY",
       "specialty_id": 2,
       "doctor_name": null,
       "date": "2026-12-15",
       "time_period": "MORNING | AFTERNOON | ANY",
       "extracted_symptoms": "Trẻ 5 tuổi hay ho về đêm",
       "reply_text": "Câu trả lời lịch sự, nhấn mạnh chỉ định hướng chọn khoa."
     }
     ```
  4. Xử lý theo `intent`:
     - `EMERGENCY` *(đau thắt ngực, khó thở dữ dội, co giật, liệt nửa người, xuất huyết nặng...)* → trả cờ `is_emergency: true` kèm cảnh báo gọi **115**, không trả bác sĩ/slot.
     - `GENERAL_FAQ` → trả `reply_text` dựa trên thông tin phòng khám (giờ làm việc 08:00–17:00, địa chỉ, quy trình thanh toán sau khi khám).
     - `FIND_SLOT`:
       - Validate `specialty_id` tồn tại trong DB (nếu sai/null → fallback về khoa `"Nội tổng quát"`).
       - Validate `date` (nếu thiếu hoặc ở quá khứ → mặc định ngày hôm nay hoặc ngày mai).
       - Query SQL thật từ bảng `doctors` + đối chiếu bảng `appointments` (`status IN ('CONFIRMED', 'COMPLETED')`) để trả về danh sách bác sĩ thuộc khoa đó kèm mảng `available_slots` **còn trống thật** theo buổi (`MORNING`: `08:00–11:00`, `AFTERNOON`: `14:00–16:00`, `ANY`: cả ngày).
  5. Trên Frontend, khi bệnh nhân bấm vào 1 khung giờ (VD `[14:00]`), điều hướng thẳng sang `/patient/booking?specialtyId=...&doctorId=...&date=...&slot=14:00&symptoms=...` đã điền sẵn thông tin.

### FR-05: Đặt lịch khám Công bằng & Chống trùng Slot
- **Khung giờ chuẩn của phòng khám:** `['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00']`.
- **Tra cứu slot trống (`GET /api/doctors/:id/available-slots?date=YYYY-MM-DD`):** Loại bỏ các slot đã có lịch `CONFIRMED`/`COMPLETED` của bác sĩ đó và các slot đã qua nếu `date == hôm nay`.
- **Tạo lịch hẹn (`POST /api/appointments`):**
  - Không cho đặt ngày trong quá khứ hoặc khung giờ đã qua.
  - **Nhánh A — Bệnh nhân chọn bác sĩ cụ thể (`doctor_id != null`):** Kiểm tra bác sĩ tồn tại, `is_available = true`, đúng `specialty_id` → Insert với `status = 'CONFIRMED'`. Nếu vi phạm Unique Key (`ER_DUP_ENTRY`) → trả `409 Conflict` (*"Khung giờ này vừa có người đặt, vui lòng chọn giờ khác"*).
  - **Nhánh B — Bệnh nhân để phòng khám sắp xếp (`doctor_id = null`):** Insert với `status = 'PENDING'` chờ Admin điều phối.
- **Hủy lịch (`PATCH /api/appointments/:id/cancel`):**
  - Bệnh nhân chỉ được hủy lịch của **chính mình** (chống IDOR) khi `status IN ('PENDING', 'CONFIRMED')` và thời điểm hủy **trước giờ khám ít nhất 2 tiếng**.
  - Lưu `cancel_reason`, chuyển `status = 'CANCELLED'` → Generated Column `active_slot_key` tự chuyển về `NULL`, **nhả slot lập tức** cho người khác đặt.

### FR-06: Điều phối gán Bác sĩ (Admin)
- `GET /api/admin/appointments?status=PENDING`: Xem các lịch chưa có bác sĩ.
- `PATCH /api/admin/appointments/:id/assign-doctor`:
  - Chạy trong **Transaction**: khóa dòng lịch hẹn (`FOR UPDATE`), kiểm tra `status == 'PENDING'`, xác nhận bác sĩ được chọn thuộc đúng `specialty_id` & `is_available = true`.
  - Cập nhật `doctor_id` và `status = 'CONFIRMED'`. Nếu bác sĩ đã kín khung giờ đó → bắt lỗi `ER_DUP_ENTRY` trả `409 Conflict`.

### FR-07: Hàng đợi Bác sĩ & AI Tóm tắt tiền sử bệnh án có Cache (AI #2)
- **Hàng đợi hôm nay (`GET /api/doctor/appointments?date=YYYY-MM-DD&status=CONFIRMED`):**
  - Chỉ trả lịch của chính bác sĩ đang đăng nhập (`doctor_id = currentDoctor.id`), sắp xếp công bằng: `ORDER BY appointment_date ASC, time_slot ASC, created_at ASC`.
- **AI Tóm tắt tiền sử khám cũ (`GET /api/doctor/patients/:patientId/ai-summary`):**
  1. Kiểm tra bác sĩ có quyền xem (đang có lịch hẹn với `patientId` này).
  2. Query tối đa 10 `medical_records` gần nhất của `patientId` (JOIN `appointments`, `specialties`, `prescription_items`, `medicines`, `ORDER BY medical_records.id DESC`).
  3. **Chưa có lịch sử (0 bản ghi):** Không gọi Gemini, trả `{ has_history: false, summary: "Bệnh nhân khám lần đầu tại phòng khám.", cached: false }`.
  4. **Kiểm tra Cache trong bảng `patient_ai_summaries`:**
     - Lấy `latestRecordId = records[0].id`.
     - **Cache HIT** (`cached.last_record_id === latestRecordId`) → trả thẳng `cached.summary_text` từ MySQL (`cached: true`), **0 gọi API AI**.
     - **Cache MISS** (chưa có cache hoặc bệnh nhân mới phát sinh lần khám mới nên `latestRecordId !== cached.last_record_id`):
       - Gom dữ liệu lịch sử thật thành text ngắn → gọi `aiService.summarizePatientHistory(historyText)` (prompt: tóm tắt khách quan 3–5 gạch đầu dòng, tuyệt đối không suy diễn hay chẩn đoán mới).
       - `UPSERT` vào `patient_ai_summaries` (`patient_id`, `summary_text`, `last_record_id = latestRecordId`, `updated_at = NOW()`).
  5. **Graceful Fallback:** Nếu Gemini API lỗi hoặc timeout (`> 10s`), bắt lỗi và trả `{ has_history: true, summary: null, fallback: true }` — bác sĩ vẫn khám và xem lịch sử khám gốc bình thường.

### FR-08: Khám bệnh, Đơn thuốc điện tử & Tự sinh Hóa đơn tiền khám
- **Endpoint:** `POST /api/doctor/appointments/:id/examine`
- **Payload:** `{ diagnosis, notes, follow_up_date?, examination_fee, prescriptions: [{ medicine_id, quantity, dosage_instruction }] }` (cho phép mảng `prescriptions` rỗng nếu chỉ tư vấn khám).
- **Atomic Transaction (bắt buộc chạy trọn vẹn hoặc rollback toàn bộ):**
  1. `SELECT ... FROM appointments WHERE id = ? FOR UPDATE`: kiểm tra tồn tại, thuộc đúng `currentDoctor.id`, và `status === 'CONFIRMED'` (nếu không → `403` hoặc `409`).
  2. Validate `examination_fee` là số nguyên không âm (`>= 0`).
  3. Insert vào `medical_records` (`appointment_id`, `diagnosis`, `notes`, `follow_up_date`).
  4. Nếu có thuốc kê đơn: xác nhận các `medicine_id` tồn tại, insert hàng loạt vào `prescription_items`.
  5. Tự động sinh Hóa đơn tiền khám vào bảng `invoices`:
     - `invoice_code`: định dạng `INV-YYYYMMDD-<id>` (duy nhất).
     - `amount = examination_fee`.
     - `payment_status = 'UNPAID'`.
  6. Cập nhật `appointments.status = 'COMPLETED'`.
  7. Commit transaction.
- **Xem & In Đơn thuốc điện tử (`GET /api/appointments/:id/record`):**
  - Cho phép đúng bệnh nhân chủ lịch hẹn, bác sĩ đã khám hoặc Admin xem.
  - Hiển thị đầy đủ thông tin phòng khám, bệnh nhân, chẩn đoán, bảng thuốc (STT, Tên thuốc, SL, ĐVT, Cách dùng — không giá), lời dặn, ngày tái khám, lưu ý tự mua tại nhà thuốc ngoài và nút **In đơn thuốc** (`window.print()` kết hợp Tailwind `print:hidden`).

### FR-09: Thanh toán Hóa đơn tiền khám (PayOS & Tiền mặt) + Doanh thu
1. **Tạo mã QR / Link thanh toán PayOS (`POST /api/invoices/:id/payos-link`):**
   - Bệnh nhân chủ hóa đơn (hoặc Admin) gọi với hóa đơn đang `UNPAID` và `amount > 0`.
   - Nếu hóa đơn đã có `payos_checkout_url` hợp lệ chưa hết hạn thì trả lại; nếu chưa, sinh `payos_order_code` (số nguyên dương duy nhất kiểu `BIGINT`, VD `Date.now()` hoặc kết hợp timestamp + invoiceId), gọi SDK `@payos/node` (`payos.createPaymentLink(...)`) với `amount`, `description = invoice_code`, `returnUrl`, `cancelUrl`.
   - Lưu `payos_order_code`, `payos_checkout_url`, `payos_qr_code` vào bảng `invoices` và trả về Frontend hiển thị mã QR / nút chuyển sang trang PayOS.
2. **Webhook PayOS tự động cập nhật (`POST /api/payments/payos/webhook`):**
   - Public endpoint (không gắn JWT middleware), nhưng **bắt buộc xác thực chữ ký** bằng `payos.verifyPaymentWebhookData(req.body)` của SDK `@payos/node`.
   - Nếu chữ ký không hợp lệ → trả `400`.
   - Nếu giao dịch thành công (`code === '00'`): chạy Transaction `SELECT ... FROM invoices WHERE payos_order_code = ? FOR UPDATE`:
     - **Idempotency:** Nếu `payment_status === 'PAID'` → commit & trả `200 OK` ngay (không xử lý lại).
     - Nếu `payment_status === 'UNPAID'` và `paidAmount >= invoice.amount` → cập nhật `payment_status = 'PAID'`, `payment_method = 'PAYOS'`, `paid_at = NOW()`.
3. **Thu tiền mặt tại quầy (`POST /api/admin/invoices/:id/pay-cash`):**
   - Chỉ `ADMIN`. Chạy Transaction `FOR UPDATE`: nếu đã `PAID` → trả `409 Conflict` (*"Hóa đơn đã được thanh toán"*); nếu `UNPAID` → cập nhật `payment_status = 'PAID'`, `payment_method = 'CASH'`, `paid_at = NOW()`, `confirmed_by = currentAdmin.id`.
4. **Thống kê Doanh thu (`GET /api/admin/stats?from=&to=`):**
   - Chỉ cộng tổng `SUM(amount)` của các hóa đơn có `payment_status = 'PAID'`, nhóm theo ngày để vẽ biểu đồ doanh thu; kèm số lịch `PENDING`, ca `COMPLETED` hôm nay, số hóa đơn `UNPAID` và phân bổ ca khám theo chuyên khoa.

---

## 5. Vòng đời Trạng thái (State Machines)

```mermaid
stateDiagram-v2
    state "Lịch hẹn (appointments.status)" as Appt {
        [*] --> PENDING: Đặt không chọn bác sĩ
        [*] --> CONFIRMED: Đặt có chọn bác sĩ & trống slot
        PENDING --> CONFIRMED: Admin gán bác sĩ
        PENDING --> CANCELLED: Bệnh nhân/Admin hủy
        CONFIRMED --> COMPLETED: Bác sĩ khám & nhập phí (Transaction)
        CONFIRMED --> CANCELLED: Hủy trước giờ khám >= 2 tiếng
        CONFIRMED --> NO_SHOW: Quá ngày chưa khám
    }

    state "Hóa đơn tiền khám (invoices.payment_status)" as Inv {
        [*] --> UNPAID: Tự động sinh khi lịch hẹn COMPLETED
        UNPAID --> PAID: Webhook PayOS thành công hoặc Admin thu tiền mặt
    }
```

---

## 6. Thiết kế Cơ sở Dữ liệu MySQL 8 (9 Bảng)

```mermaid
erDiagram
    users ||--o| doctors : "1-1 (role=DOCTOR)"
    specialties ||--o{ doctors : "1-N"
    users ||--o| patient_ai_summaries : "1-1 (cache AI #2)"
    users ||--o{ appointments : "1-N (patient)"
    doctors ||--o{ appointments : "1-N (nullable)"
    specialties ||--o{ appointments : "1-N"
    appointments ||--o| medical_records : "1-1"
    medical_records ||--o{ prescription_items : "1-N"
    medicines ||--o{ prescription_items : "1-N"
    appointments ||--o| invoices : "1-1"
    users ||--o{ invoices : "1-N (patient / confirmed_by)"
```

### Chi tiết Schema 9 Bảng

1. **`users`**
   - `id INT AUTO_INCREMENT PRIMARY KEY`
   - `email VARCHAR(150) NOT NULL UNIQUE`
   - `password_hash VARCHAR(255) NULL` *(NULL nếu đăng ký bằng Google)*
   - `google_id VARCHAR(255) NULL UNIQUE`
   - `avatar_url VARCHAR(500) NULL`
   - `full_name VARCHAR(120) NOT NULL`
   - `phone VARCHAR(20) NULL`
   - `gender ENUM('MALE','FEMALE','OTHER') NULL`
   - `date_of_birth DATE NULL`
   - `address VARCHAR(255) NULL`
   - `role ENUM('PATIENT','DOCTOR','ADMIN') NOT NULL DEFAULT 'PATIENT'`
   - `otp_hash VARCHAR(255) NULL`
   - `otp_expires_at DATETIME NULL`
   - `otp_attempts TINYINT NOT NULL DEFAULT 0`
   - `is_active BOOLEAN NOT NULL DEFAULT TRUE`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`
   - `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`

2. **`specialties`**
   - `id INT AUTO_INCREMENT PRIMARY KEY`
   - `name VARCHAR(120) NOT NULL UNIQUE`
   - `description TEXT NULL`
   - `is_active BOOLEAN NOT NULL DEFAULT TRUE`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

3. **`doctors`**
   - `id INT AUTO_INCREMENT PRIMARY KEY`
   - `user_id INT NOT NULL UNIQUE` (FK → `users.id`)
   - `specialty_id INT NOT NULL` (FK → `specialties.id`)
   - `experience_years INT NOT NULL DEFAULT 0`
   - `bio TEXT NULL`
   - `is_available BOOLEAN NOT NULL DEFAULT TRUE`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

4. **`medicines`** *(Danh mục thuốc tham khảo — không giá, không tồn kho)*
   - `id INT AUTO_INCREMENT PRIMARY KEY`
   - `name VARCHAR(180) NOT NULL UNIQUE`
   - `unit VARCHAR(40) NOT NULL` *(Viên, Vỉ, Gói, Ống, Hộp, Chai)*
   - `default_dosage VARCHAR(255) NULL`
   - `description TEXT NULL`
   - `is_active BOOLEAN NOT NULL DEFAULT TRUE`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

5. **`appointments`**
   - `id INT AUTO_INCREMENT PRIMARY KEY`
   - `patient_id INT NOT NULL` (FK → `users.id`)
   - `specialty_id INT NOT NULL` (FK → `specialties.id`)
   - `doctor_id INT NULL` (FK → `doctors.id`)
   - `appointment_date DATE NOT NULL`
   - `time_slot VARCHAR(10) NOT NULL` *(`08:00`, `09:00`, `10:00`, `11:00`, `14:00`, `15:00`, `16:00`)*
   - `symptoms TEXT NOT NULL`
   - `status ENUM('PENDING','CONFIRMED','COMPLETED','CANCELLED','NO_SHOW') NOT NULL DEFAULT 'PENDING'`
   - `cancel_reason VARCHAR(255) NULL`
   - `active_slot_key VARCHAR(100) GENERATED ALWAYS AS (IF(doctor_id IS NOT NULL AND status IN ('CONFIRMED','COMPLETED'), CONCAT(doctor_id, '_', appointment_date, '_', time_slot), NULL)) STORED UNIQUE`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`
   - `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`
   - *Indexes:* `INDEX idx_appt_doctor_date (doctor_id, appointment_date, status)`, `INDEX idx_appt_patient (patient_id, created_at)`

6. **`medical_records`**
   - `id INT AUTO_INCREMENT PRIMARY KEY`
   - `appointment_id INT NOT NULL UNIQUE` (FK → `appointments.id`)
   - `diagnosis TEXT NOT NULL`
   - `notes TEXT NULL`
   - `follow_up_date DATE NULL`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

7. **`prescription_items`**
   - `id INT AUTO_INCREMENT PRIMARY KEY`
   - `medical_record_id INT NOT NULL` (FK → `medical_records.id` ON DELETE CASCADE)
   - `medicine_id INT NOT NULL` (FK → `medicines.id`)
   - `quantity INT NOT NULL CHECK (quantity > 0)`
   - `dosage_instruction VARCHAR(255) NOT NULL`

8. **`patient_ai_summaries`** *(Bảng Cache cho AI #2)*
   - `patient_id INT PRIMARY KEY` (FK → `users.id` ON DELETE CASCADE)
   - `summary_text TEXT NOT NULL`
   - `last_record_id INT NOT NULL` (FK → `medical_records.id`)
   - `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`

9. **`invoices`** *(Hóa đơn tiền khám + PayOS)*
   - `id INT AUTO_INCREMENT PRIMARY KEY`
   - `invoice_code VARCHAR(40) NOT NULL UNIQUE`
   - `appointment_id INT NOT NULL UNIQUE` (FK → `appointments.id`)
   - `patient_id INT NOT NULL` (FK → `users.id`)
   - `amount DECIMAL(12,0) NOT NULL CHECK (amount >= 0)`
   - `payment_method ENUM('CASH','PAYOS') NULL`
   - `payment_status ENUM('UNPAID','PAID') NOT NULL DEFAULT 'UNPAID'`
   - `payos_order_code BIGINT NULL UNIQUE`
   - `payos_checkout_url TEXT NULL`
   - `payos_qr_code TEXT NULL`
   - `paid_at DATETIME NULL`
   - `confirmed_by INT NULL` (FK → `users.id`)
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`
   - *Indexes:* `INDEX idx_inv_status_paid (payment_status, paid_at)`

---

## 7. Danh sách REST API Endpoints

**Quy ước chung:**
- Base URL: `/api`
- Response thành công: `{ "success": true, "message": "...", "data": ... }`
- Response lỗi: `{ "success": false, "message": "...", "errors": [...] }`
- Status codes chuẩn: `200`, `201`, `400` (validation), `401` (chưa đăng nhập / token hết hạn), `403` (sai role / IDOR), `404`, `409` (trùng email / trùng slot / đã thanh toán), `429` (rate limit AI), `500`.

### 7.1. Auth & Profile
- `POST /api/auth/register` — Đăng ký `PATIENT`
- `POST /api/auth/login` — Đăng nhập (3 roles)
- `POST /api/auth/google` — Đăng nhập / Đăng ký nhanh bằng Google `idToken`
- `POST /api/auth/refresh` — Làm mới Access Token
- `POST /api/auth/forgot-password` — Gửi mã OTP 6 số qua email
- `POST /api/auth/verify-otp` — Xác thực OTP → nhận `resetToken`
- `POST /api/auth/reset-password` — Đặt lại mật khẩu mới
- `GET /api/users/me` & `PUT /api/users/me` — Xem/sửa hồ sơ cá nhân

### 7.2. Public / Tra cứu chung
- `GET /api/specialties` — Danh sách chuyên khoa đang hoạt động
- `GET /api/doctors?specialtyId=&search=&page=&limit=` — Danh sách bác sĩ
- `GET /api/doctors/:id/available-slots?date=YYYY-MM-DD` — Lấy khung giờ trống

### 7.3. Bệnh nhân (`PATIENT`)
- `POST /api/ai/booking-assistant` — **AI #1:** Lễ tân AI phân tích nhu cầu & trả bác sĩ + slot trống thật (Rate Limited)
- `POST /api/appointments` — Tạo lịch khám (có hoặc không chọn sẵn bác sĩ)
- `GET /api/appointments/my?status=&page=` — Lịch khám của bản thân
- `PATCH /api/appointments/:id/cancel` — Hủy lịch (trước >= 2 giờ)
- `GET /api/appointments/:id/record` — Xem bệnh án & Đơn thuốc điện tử
- `GET /api/invoices/my?status=` — Danh sách hóa đơn tiền khám của bản thân
- `GET /api/invoices/:id` — Chi tiết hóa đơn tiền khám
- `POST /api/invoices/:id/payos-link` — Tạo/lấy link & mã QR thanh toán PayOS

### 7.4. Webhook Thanh toán (Public — Xác thực chữ ký PayOS)
- `POST /api/payments/payos/webhook` — Nhận callback PayOS, verify chữ ký & cập nhật `PAID` (idempotent)

### 7.5. Bác sĩ (`DOCTOR`)
- `GET /api/doctor/dashboard` — KPI hôm nay (`chờ khám`, `đã khám hôm nay`, `tổng ca hôm qua`)
- `GET /api/doctor/appointments?date=&status=` — Hàng đợi khám công bằng theo `time_slot`
- `GET /api/doctor/appointments/:id` — Chi tiết ca khám + danh sách lịch sử bệnh án gốc
- `GET /api/doctor/patients/:patientId/ai-summary` — **AI #2:** Tóm tắt tiền sử khám bệnh (có Cache DB + Fallback)
- `POST /api/doctor/appointments/:id/examine` — Khám + kê đơn điện tử + nhập phí khám → tự sinh hóa đơn `UNPAID` (1 Transaction)
- `GET /api/doctor/medicines?search=` — Tra cứu nhanh danh mục thuốc
- `PUT /api/doctor/profile` — Cập nhật hồ sơ chuyên môn bác sĩ

### 7.6. Quản trị & Thu ngân (`ADMIN`)
- `GET /api/admin/stats?from=&to=` — Dashboard thống kê tổng quan & doanh thu tiền khám (`PAID`)
- `GET /api/admin/appointments?status=&date=&page=` — Danh sách lịch hẹn / lịch `PENDING` chờ điều phối
- `PATCH /api/admin/appointments/:id/assign-doctor` — Gán bác sĩ cho lịch `PENDING`
- `GET /api/admin/invoices?status=&search=&page=` — Quản lý hóa đơn tiền khám
- `POST /api/admin/invoices/:id/pay-cash` — Xác nhận thu tiền mặt tại quầy (idempotent)
- `GET / POST / PUT / DELETE /api/admin/specialties` — Quản lý chuyên khoa
- `GET / POST / PUT / PATCH /api/admin/doctors` — Quản lý bác sĩ (Transaction tạo `users` + `doctors`)
- `GET / POST / PUT / DELETE /api/admin/medicines` — Quản lý danh mục thuốc tham khảo

---

## 8. Quy chuẩn Giao diện (Design System — An Tâm Clinic)

Đồng bộ tuyệt đối với bộ thiết kế đã dựng trên Google Stitch (phong cách y tế hiện đại, sạch, tin cậy, **không bị cảm giác "AI-generated"**):
- **Màu sắc:**
  - Nền trang: `#F7F9FB` | Nền Card: `#FFFFFF` + viền `1px solid #E2E8F0`
  - Màu nhấn chính duy nhất: **Deep Medical Teal `#0F766E`** (hover `#115E59`, nền nhẹ `#F0FDFA`)
  - Màu chữ: `#1E293B` (chính — không dùng đen tuyền `#000000`), `#475569` (phụ), `#64748B` (nhãn mờ)
  - Trạng thái tiết chế: Xám trung tính (`COMPLETED`), Vàng hổ phách `#FEF3C7`/`#B45309` (`PENDING`, `UNPAID`), Xanh lục `#ECFDF5`/`#047857` (`CONFIRMED`, `PAID`), Đỏ y khoa `#FEF2F2`/`#B91C1C` (chỉ dùng cho cảnh báo cấp cứu `115` và `CANCELLED`).
- **Typography & Hình khối:**
  - Font: `Be Vietnam Pro` (hỗ trợ dấu tiếng Việt sắc nét), dùng `tabular-nums` cho mọi khung giờ và số tiền VNĐ.
  - Bo góc thống nhất `8px`, chiều cao input/button đồng bộ `40px`, 1 bộ icon đường nét (`lucide-react`).
  - **Cấm tuyệt đối:** Gradient tím/neon, glassmorphism, emoji làm icon UI, hình robot/sparkle lấp lánh, nhãn VIP.
- **In Đơn thuốc điện tử:** Tờ đơn thuốc thiết kế chuẩn phiếu y khoa ở giữa màn hình, ẩn thanh điều hướng & nút thao tác khi in bằng `print:hidden` và kích hoạt in bằng `window.print()`.

---

## 9. Cấu trúc Thư mục Đề xuất & Lộ trình 4 Tuần

```text
antam-clinic/
├── backend/
│   ├── sql/
│   │   ├── schema.sql          # 9 bảng MySQL 8 + Generated Column Unique Key
│   │   └── seed.sql            # 1 Admin, 6 Bác sĩ, 5 Bệnh nhân (có BN 3 bệnh án cũ), 6 Khoa, 20+ thuốc
│   ├── src/
│   │   ├── config/             # db pool, env, gemini, payos, mailer
│   │   ├── middlewares/        # auth, rbac, validate (zod), rateLimit, errorHandler
│   │   ├── modules/            # auth, users, specialties, doctors, medicines, appointments, records, invoices, ai, admin
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/                # axios instance + interceptors + service calls
│   │   ├── components/         # layout, common UI, printable prescription
│   │   ├── contexts/           # AuthContext
│   │   ├── pages/              # auth/, patient/, doctor/, admin/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   └── package.json
└── docs/
    ├── SRS.md
    └── Ke_hoach_du_an_Phong_kham_AI.xlsx
```

### Tóm tắt 4 Tuần triển khai (chi tiết xem `docs/Ke_hoach_du_an_Phong_kham_AI.xlsx`)
- **Tuần 1:** Khung BE/FE + `schema.sql` & `seed.sql` + Auth (Email, Google, OTP quên MK) & RBAC 3 role + CRUD Admin → **Test dứt điểm Tuần 1**.
- **Tuần 2:** Đặt lịch công bằng (chống trùng slot) + Admin điều phối gán bác sĩ + Khám bệnh, xuất Đơn thuốc điện tử & tự sinh Hóa đơn `UNPAID` → **Test dứt điểm Tuần 2**.
- **Tuần 3:** Thanh toán PayOS (QR + Webhook) & Thu tiền mặt + Doanh thu Admin + AI #1 (Lễ tân tìm slot thật) + AI #2 (Tóm tắt bệnh án có Cache DB) → **Test dứt điểm Tuần 3**.
- **Tuần 4:** Test chi tiết E2E 3 vai trò, rà soát bảo mật (IDOR/validate), Deploy lên VPS (MySQL + PM2 + Nginx + HTTPS cho Webhook PayOS) & hoàn thiện.
