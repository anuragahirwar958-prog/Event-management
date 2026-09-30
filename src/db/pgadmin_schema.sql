-- ==========================================================
-- EventPro / Worker Connect - Complete PostgreSQL Schema
-- Run this script in pgAdmin 4 (Tools > Query Tool > Execute / F5)
-- ==========================================================

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    uid TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    role TEXT NOT NULL DEFAULT 'worker',
    name TEXT NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Organizer Profiles Table
CREATE TABLE IF NOT EXISTS organizer_profiles (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(uid) ON DELETE CASCADE,
    organization_name TEXT NOT NULL,
    contact_email TEXT,
    contact_phone TEXT,
    location TEXT,
    city TEXT,
    bio TEXT,
    logo_url TEXT,
    website TEXT,
    rating REAL DEFAULT 5.0,
    total_ratings_count INTEGER DEFAULT 0,
    total_events_count INTEGER DEFAULT 0,
    completed_events_count INTEGER DEFAULT 0,
    verification_status TEXT DEFAULT 'verified',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Worker Profiles Table
CREATE TABLE IF NOT EXISTS worker_profiles (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(uid) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    headline TEXT,
    location TEXT,
    city TEXT NOT NULL DEFAULT 'Bhopal',
    skills TEXT DEFAULT '[]',
    experience_years TEXT DEFAULT '2+ years',
    bio TEXT,
    profile_photo TEXT,
    availability TEXT DEFAULT 'available',
    expected_pay_per_day INTEGER DEFAULT 800,
    rating REAL DEFAULT 4.9,
    total_ratings_count INTEGER DEFAULT 0,
    completed_events_count INTEGER DEFAULT 0,
    verification_status TEXT DEFAULT 'verified',
    id_proof_type TEXT DEFAULT 'Aadhaar / National ID',
    id_proof_number TEXT,
    emergency_contact TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Events Table
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General Event',
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    venue TEXT NOT NULL,
    full_address TEXT NOT NULL,
    city TEXT NOT NULL DEFAULT 'Bhopal',
    required_workers_count INTEGER NOT NULL DEFAULT 5,
    hired_workers_count INTEGER NOT NULL DEFAULT 0,
    required_skills TEXT DEFAULT '[]',
    worker_salary NUMERIC NOT NULL DEFAULT 800,
    event_budget NUMERIC DEFAULT 5000,
    gender_requirement TEXT DEFAULT 'Any',
    additional_instructions TEXT,
    image_url TEXT,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    status TEXT NOT NULL DEFAULT 'upcoming',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Event Applications Table
CREATE TABLE IF NOT EXISTS event_applications (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'PENDING',
    note TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Shortlisted Workers Table
CREATE TABLE IF NOT EXISTS shortlisted_workers (
    id SERIAL PRIMARY KEY,
    organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    booking_code TEXT NOT NULL UNIQUE,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    work_date TEXT NOT NULL,
    work_timing TEXT NOT NULL,
    payment_amount NUMERIC NOT NULL DEFAULT 800,
    platform_fee NUMERIC NOT NULL DEFAULT 40,
    total_amount NUMERIC NOT NULL DEFAULT 840,
    booking_status TEXT NOT NULL DEFAULT 'ACCEPTED',
    check_in_status TEXT NOT NULL DEFAULT 'PENDING',
    work_status TEXT NOT NULL DEFAULT 'NOT_STARTED',
    payment_status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Worker Checkins Table
CREATE TABLE IF NOT EXISTS worker_checkins (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    otp_code_hash TEXT NOT NULL,
    otp_code_display TEXT NOT NULL,
    otp_expires_at TIMESTAMP NOT NULL,
    verified_at TIMESTAMP,
    checkin_notes TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Work Completions Table
CREATE TABLE IF NOT EXISTS work_completions (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    completion_notes TEXT,
    hours_worked NUMERIC DEFAULT 8,
    confirmed_by_organizer BOOLEAN NOT NULL DEFAULT TRUE,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Payments Table
CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    organizer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    worker_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    worker_amount NUMERIC NOT NULL DEFAULT 800,
    platform_fee NUMERIC NOT NULL DEFAULT 40,
    total_amount NUMERIC NOT NULL DEFAULT 840,
    payment_method TEXT NOT NULL DEFAULT 'UPI',
    transaction_ref TEXT NOT NULL,
    payment_gateway TEXT DEFAULT 'Razorpay/Cashfree Simulator',
    status TEXT NOT NULL DEFAULT 'PAID',
    paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'SYSTEM',
    link TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 12. Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    reviewer_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    reviewer_role TEXT NOT NULL,
    reviewee_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    overall_rating REAL NOT NULL DEFAULT 5.0,
    metric1 REAL DEFAULT 5.0,
    metric2 REAL DEFAULT 5.0,
    metric3 REAL DEFAULT 5.0,
    metric4 REAL DEFAULT 5.0,
    feedback TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 13. Transactions Table
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    related_user_id TEXT REFERENCES users(uid),
    booking_id INTEGER REFERENCES bookings(id),
    event_id INTEGER REFERENCES events(id),
    type TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PAID',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. Messages Table (Realtime Chat)
CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    sender_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    receiver_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
    event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
