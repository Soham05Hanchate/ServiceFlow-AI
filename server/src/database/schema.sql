PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS admin_users (
 id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_sessions (
 id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
 token_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS services (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, description TEXT NOT NULL,
 base_price REAL NOT NULL, min_price REAL NOT NULL, max_price REAL NOT NULL,
 duration_minutes INTEGER NOT NULL, is_active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS technicians (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, phone TEXT, rating REAL NOT NULL DEFAULT 4.5,
 working_start TEXT NOT NULL DEFAULT '09:00', working_end TEXT NOT NULL DEFAULT '19:00',
 service_areas TEXT NOT NULL, is_active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS technician_skills (
 id INTEGER PRIMARY KEY, technician_id INTEGER NOT NULL REFERENCES technicians(id) ON DELETE CASCADE,
 service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE, UNIQUE(technician_id, service_id)
);
CREATE TABLE IF NOT EXISTS bookings (
 id INTEGER PRIMARY KEY, customer_name TEXT NOT NULL, customer_phone TEXT, service_id INTEGER NOT NULL REFERENCES services(id),
 area TEXT NOT NULL, description TEXT DEFAULT '', appointment_date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL,
 technician_id INTEGER NOT NULL REFERENCES technicians(id), estimated_min_price REAL NOT NULL, estimated_max_price REAL NOT NULL,
 status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, approved_at TEXT,
 reschedule_date TEXT, reschedule_start_time TEXT, reschedule_end_time TEXT
);
CREATE TABLE IF NOT EXISTS conversations (
 id INTEGER PRIMARY KEY, session_id TEXT NOT NULL UNIQUE, conversation_state TEXT NOT NULL DEFAULT 'COLLECTING_INFORMATION',
 extracted_data TEXT NOT NULL DEFAULT '{}', language TEXT NOT NULL DEFAULT 'English', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
 id INTEGER PRIMARY KEY, booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
 message_type TEXT NOT NULL, content TEXT NOT NULL, approval_status TEXT NOT NULL DEFAULT 'DRAFT',
 approved_at TEXT, mock_sent_at TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS activity_logs (
 id INTEGER PRIMARY KEY, booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
 action TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_bookings_date_status ON bookings(appointment_date, status);
CREATE INDEX IF NOT EXISTS idx_bookings_technician_date ON bookings(technician_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_messages_booking ON messages(booking_id);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at);
