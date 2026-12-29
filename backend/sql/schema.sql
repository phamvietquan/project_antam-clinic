-- ============================================================================
-- An Tam Clinic - MySQL 8 Database Schema (9 Tables)
-- Source of Truth: docs/SRS.md (Section 6)
-- Non-Goals enforced: No VIP tier, no medicine stock/price, no diagnostic AI
-- ============================================================================

CREATE DATABASE IF NOT EXISTS antam_clinic
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE antam_clinic;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS patient_ai_summaries;
DROP TABLE IF EXISTS prescription_items;
DROP TABLE IF EXISTS medical_records;
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS medicines;
DROP TABLE IF EXISTS doctors;
DROP TABLE IF EXISTS specialties;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. users
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL COMMENT 'NULL neu dang ky bang Google OAuth',
  google_id VARCHAR(255) NULL UNIQUE,
  avatar_url VARCHAR(500) NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NULL,
  gender ENUM('MALE', 'FEMALE', 'OTHER') NULL,
  date_of_birth DATE NULL,
  address VARCHAR(255) NULL,
  role ENUM('PATIENT', 'DOCTOR', 'ADMIN') NOT NULL DEFAULT 'PATIENT',
  otp_hash VARCHAR(255) NULL,
  otp_expires_at DATETIME NULL,
  otp_attempts TINYINT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. specialties
CREATE TABLE specialties (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  description TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. doctors
CREATE TABLE doctors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  specialty_id INT NOT NULL,
  experience_years INT NOT NULL DEFAULT 0,
  bio TEXT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_doctors_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_doctors_specialty FOREIGN KEY (specialty_id) REFERENCES specialties (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. medicines (Danh muc thuoc tham khao - khong luu gia, khong ton kho)
CREATE TABLE medicines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL UNIQUE,
  unit VARCHAR(40) NOT NULL COMMENT 'Vien, Vi, Goi, Ong, Hop, Chai',
  default_dosage VARCHAR(255) NULL,
  description TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. appointments (Generated Column Unique Key chong dat trung slot o tang DB)
CREATE TABLE appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  specialty_id INT NOT NULL,
  doctor_id INT NULL,
  appointment_date DATE NOT NULL,
  time_slot VARCHAR(10) NOT NULL COMMENT '08:00, 09:00, 10:00, 11:00, 14:00, 15:00, 16:00',
  symptoms TEXT NOT NULL,
  status ENUM('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW') NOT NULL DEFAULT 'PENDING',
  cancel_reason VARCHAR(255) NULL,
  active_slot_key VARCHAR(100) GENERATED ALWAYS AS (
    IF(
      doctor_id IS NOT NULL AND status IN ('CONFIRMED', 'COMPLETED'),
      CONCAT(doctor_id, '_', appointment_date, '_', time_slot),
      NULL
    )
  ) STORED UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES users (id),
  CONSTRAINT fk_appointments_specialty FOREIGN KEY (specialty_id) REFERENCES specialties (id),
  CONSTRAINT fk_appointments_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
  INDEX idx_appt_doctor_date (doctor_id, appointment_date, status),
  INDEX idx_appt_patient (patient_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. medical_records
CREATE TABLE medical_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT NOT NULL UNIQUE,
  diagnosis TEXT NOT NULL,
  notes TEXT NULL,
  follow_up_date DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_medical_records_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. prescription_items
CREATE TABLE prescription_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  medical_record_id INT NOT NULL,
  medicine_id INT NOT NULL,
  quantity INT NOT NULL,
  dosage_instruction VARCHAR(255) NOT NULL,
  CONSTRAINT chk_prescription_qty CHECK (quantity > 0),
  CONSTRAINT fk_prescription_record FOREIGN KEY (medical_record_id) REFERENCES medical_records (id) ON DELETE CASCADE,
  CONSTRAINT fk_prescription_medicine FOREIGN KEY (medicine_id) REFERENCES medicines (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. patient_ai_summaries (Cache cho AI #2 - Tom tat tien su benh an)
CREATE TABLE patient_ai_summaries (
  patient_id INT PRIMARY KEY,
  summary_text TEXT NOT NULL,
  last_record_id INT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_summary_patient FOREIGN KEY (patient_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_ai_summary_last_record FOREIGN KEY (last_record_id) REFERENCES medical_records (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. invoices (Hoa don tien kham + PayOS)
CREATE TABLE invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_code VARCHAR(40) NOT NULL UNIQUE,
  appointment_id INT NOT NULL UNIQUE,
  patient_id INT NOT NULL,
  amount DECIMAL(12, 0) NOT NULL,
  payment_method ENUM('CASH', 'PAYOS') NULL,
  payment_status ENUM('UNPAID', 'PAID') NOT NULL DEFAULT 'UNPAID',
  payos_order_code BIGINT NULL UNIQUE,
  payos_checkout_url TEXT NULL,
  payos_qr_code TEXT NULL,
  paid_at DATETIME NULL,
  confirmed_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_invoice_amount CHECK (amount >= 0),
  CONSTRAINT fk_invoices_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id),
  CONSTRAINT fk_invoices_patient FOREIGN KEY (patient_id) REFERENCES users (id),
  CONSTRAINT fk_invoices_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES users (id),
  INDEX idx_inv_status_paid (payment_status, paid_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
