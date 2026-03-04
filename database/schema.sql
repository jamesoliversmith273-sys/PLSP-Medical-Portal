-- =============================================================================
-- PLSP MED - PostgreSQL Database Schema
-- Run this file ONCE before starting the backend server
-- Usage: psql -U postgres -d plsp_med -f schema.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. USERS TABLE
--    Stores all accounts: students, doctors, and admins
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    name        TEXT        NOT NULL,
    email       TEXT        UNIQUE NOT NULL,
    password    TEXT        NOT NULL,               -- bcrypt hashed
    role        TEXT        NOT NULL CHECK (role IN ('student', 'doctor', 'admin')),
    student_id  TEXT        NOT NULL DEFAULT '',    -- links to students.id
    title       TEXT        NOT NULL DEFAULT '',    -- e.g. "General Physician"
    initials    TEXT        NOT NULL DEFAULT '',    -- e.g. "TF"
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. STUDENTS TABLE
--    Stores medical records and personal info for each student
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
    id          TEXT        PRIMARY KEY,            -- e.g. "2024-00001"
    name        TEXT        NOT NULL DEFAULT '',
    dept        TEXT        NOT NULL DEFAULT '',
    course      TEXT        NOT NULL DEFAULT '',
    year        TEXT        NOT NULL DEFAULT '',
    dob         TEXT        NOT NULL DEFAULT '',    -- Date of Birth (text for flexibility)
    gender      TEXT        NOT NULL DEFAULT '',
    address     TEXT        NOT NULL DEFAULT '',
    ec_name     TEXT        NOT NULL DEFAULT '',    -- Emergency Contact Name
    ec_number   TEXT        NOT NULL DEFAULT '',    -- Emergency Contact Number
    -- Medical Fields
    bp          TEXT        NOT NULL DEFAULT '',    -- Blood Pressure
    height      TEXT        NOT NULL DEFAULT '',
    weight      TEXT        NOT NULL DEFAULT '',
    history     TEXT        NOT NULL DEFAULT '',    -- Medical History
    allergies   TEXT        NOT NULL DEFAULT '',
    diagnosis   TEXT        NOT NULL DEFAULT '',
    status      TEXT        NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed')),
    archived    BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. LOGS TABLE
--    Tracks every significant action in the system
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS logs (
    id          SERIAL PRIMARY KEY,
    user_name   TEXT        NOT NULL,
    user_role   TEXT        NOT NULL,
    activity    TEXT        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. TRIGGER — auto-update students.updated_at on every UPDATE
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_students_updated_at ON students;
CREATE TRIGGER trg_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW
    EXECUTE FUNCTION fn_update_timestamp();

-- -----------------------------------------------------------------------------
-- 5. INDEXES — improve query performance
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_students_archived ON students(archived);
CREATE INDEX IF NOT EXISTS idx_students_status   ON students(status);
CREATE INDEX IF NOT EXISTS idx_logs_created_at   ON logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_role        ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email       ON users(email);

-- -----------------------------------------------------------------------------
-- 6. SEED DATA — default accounts (passwords are bcrypt of actual passwords)
--    student@plsp.edu.ph  → student123
--    doctor@plsp.edu.ph   → doctor123
--    admin@plsp.edu.ph    → admin123
--
--    NOTE: The Go backend will re-seed these on first run if users table is empty.
--    You do NOT need to run this section manually.
-- -----------------------------------------------------------------------------

-- Default users (bcrypt hashes — DO NOT edit these manually)
INSERT INTO users (name, email, password, role, student_id, title, initials) VALUES
    ('Juan Carl B. Reyes',    'student@plsp.edu.ph', '$2a$10$VxW6oL4YQTU5FkzPZDOVPuvbLDaAXvjnJbqnTKTm2Y3lHfSGHdFGe', 'student', '26-0045',  'Student',              'JR'),
    ('Dr. Trishan D. Faustino','doctor@plsp.edu.ph',  '$2a$10$VxW6oL4YQTU5FkzPZDOVPuvbLDaAXvjnJbqnTKTm2Y3lHfSGHdFGe', 'doctor',  '',         'General Physician',    'TF'),
    ('Dan Edward Matundan',    'admin@plsp.edu.ph',   '$2a$10$VxW6oL4YQTU5FkzPZDOVPuvbLDaAXvjnJbqnTKTm2Y3lHfSGHdFGe', 'admin',   '',         'System Administrator', 'DM')
ON CONFLICT (email) DO NOTHING;

-- Sample student records
INSERT INTO students (id, name, dept, course, year, dob, gender, address, ec_name, ec_number, bp, height, weight, history, allergies, diagnosis, status) VALUES
    ('26-0045',  'Franziene F. Cabuhat', 'College of Nursing', 'BS Nursing', '1st Year', 'January 15, 2007',   'Female', '123 Brgy 21, San Pablo City, Laguna', 'Roxie D. Faustino',  '+63 912 345 6790', '120/80', '157 cm', '55 kg', 'No known chronic illness', 'Shrimp, Shellfish', 'Stress-related headache',  'Pending'),
    ('26-0052',  'Zaire G. Faustino',    'College of Nursing', 'BS Nursing', '1st Year', 'March 3, 2006',      'Male',   '45 Brgy 5, San Pablo City, Laguna',   'Linda G. Faustino',  '+63 917 234 5678', '118/76', '170 cm', '68 kg', 'Asthma',                  'None',              'Mild fever',               'Pending'),
    ('26-10198', 'Anna N. Cruz',         'College of Nursing', 'BS Nursing', '1st Year', 'June 12, 2006',      'Female', '89 Brgy 10, San Pablo City, Laguna',  'Maria N. Cruz',      '+63 918 345 6789', '110/70', '155 cm', '50 kg', 'None',                    'Penicillin',        'UTI',                      'Pending'),
    ('26-20176', 'Pedro H. Garcia',      'College of Nursing', 'BS Nursing', '1st Year', 'September 22, 2005', 'Male',   '12 Brgy 3, San Pablo City, Laguna',   'Rosa H. Garcia',     '+63 919 456 7890', '130/85', '175 cm', '72 kg', 'Hypertension',            'None',              'Hypertensive episode',     'Completed'),
    ('26-0254',  'Mary Anne D. Condo',   'College of Nursing', 'BS Nursing', '1st Year', 'November 5, 2006',   'Female', '67 Brgy 14, San Pablo City, Laguna',  'Jose D. Condo',      '+63 920 567 8901', '115/75', '160 cm', '54 kg', 'None',                    'None',              'Dysmenorrhea',             'Completed')
ON CONFLICT (id) DO NOTHING;

-- Initial log entry
INSERT INTO logs (user_name, user_role, activity) VALUES
    ('System', 'admin', 'Database schema initialized successfully');

-- =============================================================================
-- Schema complete. Run the Go backend next.
-- =============================================================================
