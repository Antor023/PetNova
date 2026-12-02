import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';

const DB_PATH = path.resolve(process.cwd(), 'petnova.db');

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'vet', 'admin')),
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      notify_appointments INTEGER NOT NULL DEFAULT 1,
      notify_reminders INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      remember_me INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pets (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      species TEXT NOT NULL,
      breed TEXT NOT NULL DEFAULT '',
      date_of_birth TEXT NOT NULL,
      gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Unknown')),
      weight_kg REAL NOT NULL CHECK (weight_kg > 0),
      photo_url TEXT NOT NULL DEFAULT '',
      medical_notes TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS veterinarians (
      id TEXT PRIMARY KEY,
      profile_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      specialization TEXT NOT NULL,
      experience_years INTEGER NOT NULL DEFAULT 1 CHECK (experience_years >= 0),
      qualifications TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      is_sample_photo INTEGER NOT NULL DEFAULT 1,
      consultation_fee REAL NOT NULL DEFAULT 65,
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_availability (
      id TEXT PRIMARY KEY,
      vet_id TEXT NOT NULL REFERENCES veterinarians(id) ON DELETE CASCADE,
      day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      slot_minutes INTEGER NOT NULL DEFAULT 30 CHECK (slot_minutes IN (15, 20, 30, 45, 60)),
      is_active INTEGER NOT NULL DEFAULT 1,
      UNIQUE(vet_id, day_of_week)
    );

    CREATE TABLE IF NOT EXISTS vet_time_off (
      id TEXT PRIMARY KEY,
      vet_id TEXT NOT NULL REFERENCES veterinarians(id) ON DELETE CASCADE,
      off_date TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      UNIQUE(vet_id, off_date)
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      what_to_expect TEXT NOT NULL,
      prep_tips TEXT NOT NULL,
      price_min REAL NOT NULL CHECK (price_min >= 0),
      price_max REAL NOT NULL CHECK (price_max >= price_min),
      duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
      icon_name TEXT NOT NULL DEFAULT 'Stethoscope',
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(slug, is_demo)
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      pet_id TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      owner_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      vet_id TEXT NOT NULL REFERENCES veterinarians(id) ON DELETE RESTRICT,
      service_id TEXT NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
      appointment_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
      cancelled_reason TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_no_double_booking
      ON appointments(vet_id, appointment_date, start_time)
      WHERE status <> 'cancelled';

    CREATE INDEX IF NOT EXISTS idx_appointments_owner ON appointments(owner_id, is_demo);
    CREATE INDEX IF NOT EXISTS idx_appointments_vet ON appointments(vet_id, appointment_date, is_demo);
    CREATE INDEX IF NOT EXISTS idx_pets_owner ON pets(owner_id, is_demo);

    CREATE TABLE IF NOT EXISTS medical_records (
      id TEXT PRIMARY KEY,
      appointment_id TEXT REFERENCES appointments(id) ON DELETE SET NULL,
      pet_id TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      vet_id TEXT NOT NULL REFERENCES veterinarians(id) ON DELETE RESTRICT,
      diagnosis TEXT NOT NULL,
      treatment TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      visit_date TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prescriptions (
      id TEXT PRIMARY KEY,
      medical_record_id TEXT NOT NULL REFERENCES medical_records(id) ON DELETE CASCADE,
      medication TEXT NOT NULL,
      dosage TEXT NOT NULL,
      frequency TEXT NOT NULL,
      duration TEXT NOT NULL,
      instructions TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS vaccinations (
      id TEXT PRIMARY KEY,
      pet_id TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      vet_id TEXT NOT NULL REFERENCES veterinarians(id) ON DELETE RESTRICT,
      vaccine_name TEXT NOT NULL,
      date_given TEXT NOT NULL,
      next_due_date TEXT NOT NULL,
      batch_number TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id TEXT PRIMARY KEY,
      actor_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL DEFAULT 'System',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'resolved')),
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS hospital_settings (
      id TEXT PRIMARY KEY,
      is_demo INTEGER NOT NULL UNIQUE CHECK (is_demo IN (0, 1)),
      hospital_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      emergency_phone TEXT NOT NULL,
      email TEXT NOT NULL,
      opening_hours TEXT NOT NULL,
      cancellation_window_hours INTEGER NOT NULL DEFAULT 2,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY,
      author_name TEXT NOT NULL,
      pet_info TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      quote TEXT NOT NULL,
      is_sample INTEGER NOT NULL DEFAULT 1
    );
  `);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function addActivityLog(params: {
  actorId: string | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  isDemo: number;
}): void {
  db.prepare(
    `INSERT INTO activity_log (id, actor_id, actor_name, action, entity_type, entity_id, details, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    generateId(),
    params.actorId,
    params.actorName,
    params.action,
    params.entityType,
    params.entityId,
    params.details,
    params.isDemo
  );
}

export function addNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: string;
  isDemo: number;
}): void {
  db.prepare(
    `INSERT INTO notifications (id, user_id, title, message, type, is_demo)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    generateId(),
    params.userId,
    params.title,
    params.message,
    params.type ?? 'info',
    params.isDemo
  );
}
