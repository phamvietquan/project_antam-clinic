-- ============================================================================
-- An Tam Clinic - Sample Seed Data (Vietnamese)
-- Password chung cho tat ca tai khoan mau: Antam@123
-- Bcrypt hash (10 rounds): $2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6
-- Gom: 1 Admin, 6 Chuyen khoa, 6 Bac si, 5 Benh nhan (BN Nguyen Van An co 3 benh an cu),
--      24 Thuoc tham khao (khong gia/ton kho), lich hen, don thuoc va hoa don mau.
-- ============================================================================

USE antam_clinic;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE invoices;
TRUNCATE TABLE patient_ai_summaries;
TRUNCATE TABLE prescription_items;
TRUNCATE TABLE medical_records;
TRUNCATE TABLE appointments;
TRUNCATE TABLE medicines;
TRUNCATE TABLE doctors;
TRUNCATE TABLE specialties;
TRUNCATE TABLE users;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. USERS (1 Admin + 6 Doctors + 5 Patients = 12 users)
-- ----------------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, full_name, phone, gender, date_of_birth, address, role, is_active) VALUES
-- Admin (id = 1)
(1, 'admin@antamclinic.vn', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'Phạm Quản Trị', '0901000001', 'MALE', '1990-05-15', '120 Nguyễn Trãi, Thanh Xuân, Hà Nội', 'ADMIN', TRUE),

-- 6 Doctors (id = 2..7)
(2, 'bs.minh@antamclinic.vn', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'BS. CKII Nguyễn Quang Minh', '0902000001', 'MALE', '1980-03-12', '45 Lê Văn Lương, Cầu Giấy, Hà Nội', 'DOCTOR', TRUE),
(3, 'bs.lan@antamclinic.vn', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'ThS. BS Trần Thị Ngọc Lan', '0902000002', 'FEMALE', '1985-08-22', '18 Trần Duy Hưng, Cầu Giấy, Hà Nội', 'DOCTOR', TRUE),
(4, 'bs.hung@antamclinic.vn', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'BS. CKI Lê Văn Hùng', '0902000003', 'MALE', '1986-11-04', '72 Thái Hà, Đống Đa, Hà Nội', 'DOCTOR', TRUE),
(5, 'bs.thao@antamclinic.vn', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'TS. BS Phạm Thu Thảo', '0902000004', 'FEMALE', '1978-01-30', '25 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội', 'DOCTOR', TRUE),
(6, 'bs.khanh@antamclinic.vn', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'BS. CKI Vũ Duy Khánh', '0902000005', 'MALE', '1988-06-19', '90 Xã Đàn, Đống Đa, Hà Nội', 'DOCTOR', TRUE),
(7, 'bs.phuong@antamclinic.vn', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'ThS. BS Đặng Mai Phương', '0902000006', 'FEMALE', '1984-09-14', '33 Hoàng Quốc Việt, Cầu Giấy, Hà Nội', 'DOCTOR', TRUE),

-- 5 Patients (id = 8..12)
(8, 'bn.an@gmail.com', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'Nguyễn Văn An', '0913000001', 'MALE', '1989-04-10', 'Số 15 Ngõ 68 Cầu Giấy, Hà Nội', 'PATIENT', TRUE),
(9, 'bn.binh@gmail.com', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'Trần Thị Thanh Bình', '0913000002', 'FEMALE', '1994-07-25', '210 Nguyễn Xiển, Thanh Xuân, Hà Nội', 'PATIENT', TRUE),
(10, 'bn.cuong@gmail.com', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'Lê Quốc Cường', '0913000003', 'MALE', '1991-12-03', '88 Minh Khai, Hai Bà Trưng, Hà Nội', 'PATIENT', TRUE),
(11, 'bn.dung@gmail.com', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'Phạm Mỹ Dung', '0913000004', 'FEMALE', '1997-02-18', '54 Láng Hạ, Đống Đa, Hà Nội', 'PATIENT', TRUE),
(12, 'bn.em@gmail.com', '$2a$10$qed6xCVzop9eEIkEJPoCL.cg1MIkSurWd6pqPR7AoSuzUrEQR08p6',
 'Hoàng Minh Em', '0913000005', 'MALE', '2001-10-08', '12 Xuân Thủy, Cầu Giấy, Hà Nội', 'PATIENT', TRUE);

-- ----------------------------------------------------------------------------
-- 2. SPECIALTIES (6 Chuyen khoa - co san "Noi tong quat" cho fallback AI #1)
-- ----------------------------------------------------------------------------
INSERT INTO specialties (id, name, description, is_active) VALUES
(1, 'Nội tổng quát', 'Khám sức khỏe tổng quát, theo dõi bệnh lý nội khoa thường gặp như hô hấp, tiêu hóa, tăng huyết áp, rối loạn chuyển hóa.', TRUE),
(2, 'Nhi khoa', 'Khám và tư vấn chăm sóc sức khỏe cho trẻ sơ sinh và trẻ nhỏ: sốt, ho, viêm đường hô hấp, tiêu hóa và dinh dưỡng.', TRUE),
(3, 'Tai Mũi Họng', 'Khám và điều trị các bệnh lý viêm xoang, viêm mũi dị ứng, viêm họng, viêm tai giữa, ù tai và thanh quản.', TRUE),
(4, 'Tim mạch', 'Thăm khám, theo dõi huyết áp, rối loạn nhịp tim, bệnh mạch vành và tư vấn phòng ngừa biến chứng tim mạch.', TRUE),
(5, 'Da liễu', 'Khám và điều trị viêm da cơ địa, dị ứng da, mụn trứng cá, nấm da và các bệnh lý da liễu thường gặp.', TRUE),
(6, 'Cơ Xương Khớp', 'Khám đau mỏi vai gáy, thoái hóa khớp, thoát vị đĩa đệm, chấn thương phần mềm và bệnh gout.', TRUE);

-- ----------------------------------------------------------------------------
-- 3. DOCTORS (6 Bac si tuong ung 6 chuyen khoa)
-- ----------------------------------------------------------------------------
INSERT INTO doctors (id, user_id, specialty_id, experience_years, bio, is_available) VALUES
(1, 2, 1, 14, 'Chuyên khoa II Nội tổng quát, có nhiều năm kinh nghiệm quản lý bệnh lý mạn tính và tiêu hóa - hô hấp.', TRUE),
(2, 3, 2, 10, 'Thạc sĩ Nhi khoa, tận tâm với bệnh nhi, chuyên sâu về hô hấp và dinh dưỡng trẻ em.', TRUE),
(3, 4, 3, 9, 'Bác sĩ CKI Tai Mũi Họng, kinh nghiệm khám nội soi tai mũi họng và điều trị viêm xoang mạn tính.', TRUE),
(4, 5, 4, 16, 'Tiến sĩ Tim mạch, chuyên theo dõi tăng huyết áp, rối loạn lipid máu và đánh giá nguy cơ tim mạch.', TRUE),
(5, 6, 5, 8, 'Bác sĩ CKI Da liễu, chuyên điều trị viêm da dị ứng, mụn trứng cá và chăm sóc phục hồi hàng rào da.', TRUE),
(6, 7, 6, 11, 'Thạc sĩ Cơ Xương Khớp, chuyên khám đau cột sống, thoái hóa khớp và phục hồi vận động.', TRUE);

-- ----------------------------------------------------------------------------
-- 4. MEDICINES (24 Thuoc tham khao - KHONG gia, KHONG ton kho)
-- ----------------------------------------------------------------------------
INSERT INTO medicines (id, name, unit, default_dosage, description, is_active) VALUES
(1, 'Paracetamol 500mg', 'Viên', 'Uống 1 viên/lần khi sốt > 38.5°C hoặc đau, cách nhau tối thiểu 4-6 giờ (tối đa 4g/ngày)', 'Hạ sốt, giảm đau nhẹ đến vừa.', TRUE),
(2, 'Ibuprofen 400mg', 'Viên', 'Uống 1 viên/lần x 2-3 lần/ngày sau ăn no', 'Giảm đau, kháng viêm không steroid (NSAID).', TRUE),
(3, 'Amoxicillin 500mg', 'Viên', 'Uống 1 viên/lần x 3 lần/ngày, đủ liệu trình theo chỉ định', 'Kháng sinh nhóm Beta-lactam phổ rộng.', TRUE),
(4, 'Augmentin 625mg (Amoxicillin + Acid Clavulanic)', 'Viên', 'Uống 1 viên/lần x 2 lần/ngày ngay đầu bữa ăn', 'Kháng sinh phối hợp điều trị nhiễm khuẩn đường hô hấp, TMH.', TRUE),
(5, 'Azithromycin 250mg', 'Viên', 'Uống 2 viên ngày đầu, sau đó 1 viên/ngày trong 4 ngày tiếp theo', 'Kháng sinh nhóm Macrolid.', TRUE),
(6, 'Omeprazole 20mg', 'Viên', 'Uống 1 viên/ngày trước ăn sáng 30 phút', 'Ức chế bơm proton (PPI), giảm tiết acid dạ dày.', TRUE),
(7, 'Esomeprazole 40mg', 'Viên', 'Uống 1 viên/ngày trước ăn sáng 30 phút', 'Điều trị trào ngược dạ dày - thực quản (GERD), viêm loét dạ dày.', TRUE),
(8, 'Gaviscon (Hỗn dịch uống)', 'Gói', 'Uống 1-2 gói sau bữa ăn và trước khi đi ngủ', 'Tạo màng ngăn trào ngược acid dạ dày.', TRUE),
(9, 'Domperidone 10mg', 'Viên', 'Uống 1 viên/lần x 2-3 lần/ngày trước ăn 15-30 phút', 'Hỗ trợ giảm buồn nôn, đầy bụng, khó tiêu.', TRUE),
(10, 'Cetirizine 10mg', 'Viên', 'Uống 1 viên/ngày vào buổi tối', 'Kháng histamin H1 thế hệ 2, giảm triệu chứng dị ứng, mề đay.', TRUE),
(11, 'Loratadine 10mg', 'Viên', 'Uống 1 viên/ngày sau ăn', 'Giảm viêm mũi dị ứng, hắt hơi, chảy nước mũi, ít gây buồn ngủ.', TRUE),
(12, 'Fexofenadine 180mg', 'Viên', 'Uống 1 viên/ngày trước bữa ăn', 'Kháng histamin điều trị mày đay mạn tính và viêm mũi dị ứng.', TRUE),
(13, 'Acetylcysteine 200mg', 'Gói', 'Pha 1 gói với nước ấm, uống 2-3 lần/ngày sau ăn', 'Tiêu chất nhầy, hỗ trợ long đờm đường hô hấp.', TRUE),
(14, 'Bromhexine 8mg', 'Viên', 'Uống 1 viên/lần x 3 lần/ngày sau ăn', 'Thuốc long đờm, giảm độ quánh dịch tiết phế quản.', TRUE),
(15, 'Nước muối sinh lý NaCl 0.9% (Xịt mũi)', 'Chai', 'Xịt rửa mũi 2-4 lần/ngày, mỗi bên 1-2 nhát', 'Làm sạch khoang mũi, hỗ trợ điều trị viêm mũi xoang.', TRUE),
(16, 'Budesonide 64mcg (Xịt mũi)', 'Chai', 'Xịt mỗi bên mũi 1 nhát x 1-2 lần/ngày vào buổi sáng', 'Corticoid tại chỗ giảm viêm mũi dị ứng và viêm xoang.', TRUE),
(17, 'Amlodipine 5mg', 'Viên', 'Uống 1 viên/ngày vào buổi sáng cố định', 'Thuốc chẹn kênh canxi kiểm soát tăng huyết áp.', TRUE),
(18, 'Losartan 50mg', 'Viên', 'Uống 1 viên/ngày vào buổi sáng', 'Thuốc chẹn thụ thể angiotensin II điều trị tăng huyết áp.', TRUE),
(19, 'Atorvastatin 10mg', 'Viên', 'Uống 1 viên/ngày vào buổi tối', 'Hỗ trợ hạ cholesterol và rối loạn lipid máu.', TRUE),
(20, 'Oresol (Bù nước điện giải)', 'Gói', 'Pha đúng 1 gói với lượng nước đun sôi để nguội ghi trên bao bì, uống từng ngụm', 'Bù nước và điện giải khi sốt cao hoặc tiêu chảy.', TRUE),
(21, 'Men vi sinh Enterogermina 2 tỷ bào tử', 'Ống', 'Uống 1-2 ống/ngày cách kháng sinh ít nhất 2 giờ', 'Bổ sung lợi khuẩn đường ruột, hỗ trợ tiêu hóa.', TRUE),
(22, 'Vitamin C 500mg', 'Viên', 'Uống 1 viên/ngày sau ăn sáng', 'Bổ sung vitamin C, hỗ trợ tăng cường đề kháng.', TRUE),
(23, 'Meloxicam 7.5mg', 'Viên', 'Uống 1 viên/lần x 1-2 lần/ngày sau ăn no', 'Giảm đau, kháng viêm trong bệnh lý cơ xương khớp.', TRUE),
(24, 'Kem bôi Hydrocortisone 1%', 'Hộp', 'Bôi lớp mỏng lên vùng da tổn thương 1-2 lần/ngày trong 5-7 ngày', 'Giảm viêm, giảm ngứa trong viêm da cơ địa mức độ nhẹ.', TRUE);

-- ----------------------------------------------------------------------------
-- 5. APPOINTMENTS (Lich hen mau: 3 ca cu cua BN Nguyen Van An + cac trang thai khac)
-- ----------------------------------------------------------------------------
INSERT INTO appointments (id, patient_id, specialty_id, doctor_id, appointment_date, time_slot, symptoms, status, cancel_reason) VALUES
-- 3 lich hen DA KHAM (COMPLETED) cua benh nhan Nguyen Van An (patient_id = 8) de test AI #2
(1, 8, 1, 1, '2026-09-10', '09:00', 'Đau âm ỉ vùng thượng vị, hay ợ chua và đầy bụng sau ăn tối khoảng 2 tuần nay.', 'COMPLETED', NULL),
(2, 8, 4, 4, '2026-10-18', '10:00', 'Đau đầu nhẹ vùng chẩm vào buổi sáng, đo huyết áp tại nhà vài lần ở mức 142/90 mmHg.', 'COMPLETED', NULL),
(3, 8, 3, 3, '2026-11-22', '14:00', 'Hắt hơi liên tục khi trở lạnh, nghẹt mũi về đêm, chảy dịch mũi trong, không sốt.', 'COMPLETED', NULL),

-- 1 lich hen SAP TOI (CONFIRMED) cua Nguyen Van An de Bac si Nguyen Quang Minh mo ca kham test AI #2
(4, 8, 1, 1, '2026-12-16', '09:00', 'Tái khám kiểm tra lại dạ dày và huyết áp định kỳ, thỉnh thoảng còn nóng rát sau xương ức khi ăn cay.', 'CONFIRMED', NULL),

-- 1 lich hen DA KHAM cua Tran Thi Thanh Binh (patient_id = 9) co hoa don UNPAID de test PayOS / Tien mat
(5, 9, 5, 5, '2026-12-14', '15:00', 'Nổi mẩn đỏ ngứa ở hai cẳng tay sau khi thay đổi thời tiết, da khô rát nhẹ.', 'COMPLETED', NULL),

-- 1 lich hen CONFIRMED + 1 lich CANCELLED cua Le Quoc Cuong (patient_id = 10)
(6, 10, 6, 6, '2026-12-16', '10:00', 'Đau mỏi cổ vai gáy lan xuống bả vai phải khoảng 1 tuần do ngồi máy tính nhiều.', 'CONFIRMED', NULL),
(7, 10, 6, 6, '2026-12-16', '10:00', 'Đau mỏi cổ vai gáy (lịch cũ đã hủy để kiểm chứng active_slot_key tự nhả slot).', 'CANCELLED', 'Bận công tác đột xuất, đặt lại sau'),

-- 1 lich hen PENDING chua chon bac si cua Pham My Dung (patient_id = 11) de test Admin dieu phoi
(8, 11, 2, NULL, '2026-12-17', '14:00', 'Bé 5 tuổi ho có đờm nhẹ về đêm khoảng 3 ngày, ăn ngủ bình thường, không sốt cao.', 'PENDING', NULL),

-- 1 lich hen CONFIRMED cua benh nhan moi Hoang Minh Em (patient_id = 12, chua co benh an cu)
(9, 12, 1, 1, '2026-12-16', '11:00', 'Khám sức khỏe tổng quát định kỳ, mệt mỏi nhẹ do thức khuya ôn thi.', 'CONFIRMED', NULL);

-- ----------------------------------------------------------------------------
-- 6. MEDICAL RECORDS (3 benh an cu cua BN Nguyen Van An + 1 benh an cua BN Binh)
-- ----------------------------------------------------------------------------
INSERT INTO medical_records (id, appointment_id, diagnosis, notes, follow_up_date) VALUES
(1, 1, 'Trào ngược dạ dày - thực quản (GERD) mức độ nhẹ / Viêm dạ dày',
 'Hạn chế đồ chua cay, cà phê, rượu bia; không nằm ngay trong 2 giờ sau ăn; ăn đúng bữa.', '2026-10-10'),
(2, 2, 'Tăng huyết áp độ 1 (chưa ghi nhận tổn thương cơ quan đích)',
 'Theo dõi huyết áp tại nhà sáng/tối ghi sổ; ăn giảm muối (<5g/ngày); đi bộ nhanh 30 phút/ngày.', '2026-11-18'),
(3, 3, 'Viêm mũi dị ứng theo mùa',
 'Giữ ấm vùng cổ mũi khi trời lạnh, vệ sinh phòng ngủ tránh bụi mịn, rửa mũi bằng nước muối sinh lý hằng ngày.', '2026-12-06'),
(4, 5, 'Viêm da tiếp xúc dị ứng / Viêm da cơ địa đợt nhẹ',
 'Tránh xà phòng có chất tẩy mạnh, dưỡng ẩm da thường xuyên, không gãi làm trầy xước vùng tổn thương.', '2026-12-28');

-- ----------------------------------------------------------------------------
-- 7. PRESCRIPTION ITEMS (Don thuoc dien tu - benh nhan tu mua tai nha thuoc ngoai)
-- ----------------------------------------------------------------------------
INSERT INTO prescription_items (id, medical_record_id, medicine_id, quantity, dosage_instruction) VALUES
-- Don thuoc benh an 1 (BN An - Da day)
(1, 1, 6, 14, 'Uống 1 viên/ngày trước ăn sáng 30 phút trong 14 ngày'),
(2, 1, 8, 20, 'Uống 1 gói sau ăn trưa và 1 gói trước khi đi ngủ'),
(3, 1, 9, 14, 'Uống 1 viên trước ăn tối 20 phút khi có cảm giác đầy bụng'),

-- Don thuoc benh an 2 (BN An - Tim mach / Huyet ap)
(4, 2, 17, 30, 'Uống 1 viên/ngày vào 7h sáng, đo lại huyết áp hằng ngày'),
(5, 2, 22, 15, 'Uống 1 viên sau ăn sáng trong 15 ngày'),

-- Don thuoc benh an 3 (BN An - Tai Mui Hong)
(6, 3, 11, 10, 'Uống 1 viên/ngày sau ăn tối trong 10 ngày'),
(7, 3, 15, 1, 'Xịt rửa mũi sáng và tối mỗi ngày'),
(8, 3, 16, 1, 'Xịt mỗi bên mũi 1 nhát vào buổi sáng sau khi rửa mũi'),

-- Don thuoc benh an 4 (BN Binh - Da lieu)
(9, 4, 10, 10, 'Uống 1 viên buổi tối trước khi ngủ'),
(10, 4, 24, 1, 'Bôi lớp mỏng lên vùng mẩn ngứa 2 lần/ngày trong 5 ngày');

-- ----------------------------------------------------------------------------
-- 8. INVOICES (Hoa don tien kham - 3 PAID cua BN An + 1 UNPAID cua BN Binh)
-- ----------------------------------------------------------------------------
INSERT INTO invoices (
  id, invoice_code, appointment_id, patient_id, amount,
  payment_method, payment_status, payos_order_code, paid_at, confirmed_by
) VALUES
(1, 'INV-20260910-001', 1, 8, 200000, 'CASH', 'PAID', NULL, '2026-09-10 09:45:00', 1),
(2, 'INV-20261018-002', 2, 8, 250000, 'PAYOS', 'PAID', 202610180002, '2026-10-18 10:40:00', NULL),
(3, 'INV-20261122-003', 3, 8, 220000, 'PAYOS', 'PAID', 202611220003, '2026-11-22 14:35:00', NULL),
(4, 'INV-20261214-004', 5, 9, 250000, NULL, 'UNPAID', NULL, NULL, NULL);
