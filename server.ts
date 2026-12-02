import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { initSchema, db, hashPassword, verifyPassword, generateId, addActivityLog, addNotification } from './server/db.ts';
import { seedInitialDatabase, resetDemoData } from './server/seed.ts';

interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string;
  role: 'owner' | 'vet' | 'admin';
  is_demo: number;
  is_active: number;
  notify_appointments: number;
  notify_reminders: number;
  vet_id?: string | null;
}

interface AuthedRequest extends Request {
  user?: AuthUser;
  sessionToken?: string;
}

initSchema();
seedInitialDatabase();

// Automatic 24-hour Demo Reset scheduler
setInterval(() => {
  try {
    resetDemoData();
  } catch (err) {
    console.error('Scheduled demo reset error:', err);
  }
}, 24 * 60 * 60 * 1000);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_ROOT, { recursive: true });

const COOKIE_NAME = 'petnova_session';

// In-memory rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = decodeURIComponent(part.slice(idx + 1).trim());
    out[k] = v;
  }
  return out;
}

function issueSessionCookie(res: Response, req: Request, token: string, rememberMe: boolean): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieOpts: express.CookieOptions = {
    httpOnly: true,
    path: '/',
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    ...(isHttps ? { partitioned: true } : {}),
  };
  if (rememberMe) {
    cookieOpts.maxAge = 30 * 24 * 60 * 60 * 1000;
  }
  res.cookie(COOKIE_NAME, token, cookieOpts);
}

function clearSessionCookie(res: Response, req: Request): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    path: '/',
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    ...(isHttps ? { partitioned: true } : {}),
  });
}

function createUserSession(userId: string, rememberMe: boolean): string {
  const token = crypto.randomBytes(32).toString('hex');
  const days = rememberMe ? 30 : 1;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO sessions (token, user_id, remember_me, expires_at) VALUES (?, ?, ?, ?)`
  ).run(token, userId, rememberMe ? 1 : 0, expiresAt);
  return token;
}

function loadUserFromRequest(req: AuthedRequest): AuthUser | null {
  const cookies = parseCookies(req);
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearer || cookies[COOKIE_NAME];
  if (!token) return null;

  const row = db.prepare(
    `SELECT p.id, p.email, p.full_name, p.phone, p.avatar_url, p.role, p.is_demo, p.is_active,
            p.notify_appointments, p.notify_reminders, s.expires_at
     FROM sessions s
     JOIN profiles p ON p.id = s.user_id
     WHERE s.token = ?`
  ).get(token) as (AuthUser & { expires_at: string }) | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now() || row.is_active !== 1) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  let vetId: string | null = null;
  if (row.role === 'vet') {
    const v = db.prepare('SELECT id FROM veterinarians WHERE profile_id = ? AND is_demo = ?').get(row.id, row.is_demo) as { id: string } | undefined;
    vetId = v?.id ?? null;
  }

  req.sessionToken = token;
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    phone: row.phone,
    avatar_url: row.avatar_url,
    role: row.role,
    is_demo: row.is_demo,
    is_active: row.is_active,
    notify_appointments: row.notify_appointments,
    notify_reminders: row.notify_reminders,
    vet_id: vetId,
  };
}

// CSRF origin / custom-header verification for cookie-authenticated mutations
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const hasCustomHeader = req.headers['x-requested-with'] === 'PetNova';
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const originMatchesHost = origin && host && (() => {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  })();
  if (hasCustomHeader || originMatchesHost || !req.headers.cookie) {
    return next();
  }
  return res.status(403).json({ error: 'Invalid request origin.' });
});

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = loadUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.user = user;
  next();
}

function requireRole(...roles: Array<'owner' | 'vet' | 'admin'>) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}

function isValidDateStr(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

function isValidTimeStr(s: string): boolean {
  return /^\d{2}:\d{2}$/.test(s);
}

function addMinutes(timeStr: string, minutes: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function computeAvailableSlots(vetId: string, dateStr: string, isDemo: number, excludeAppointmentId?: string): string[] {
  if (!isValidDateStr(dateStr)) return [];
  const todayStr = new Date().toISOString().slice(0, 10);
  if (dateStr < todayStr) return [];

  const vet = db.prepare('SELECT id FROM veterinarians WHERE id = ? AND is_active = 1 AND is_demo = ?').get(vetId, isDemo);
  if (!vet) return [];

  const timeOff = db.prepare('SELECT id FROM vet_time_off WHERE vet_id = ? AND off_date = ?').get(vetId, dateStr);
  if (timeOff) return [];

  const dow = new Date(`${dateStr}T12:00:00`).getDay();
  const avail = db.prepare(
    'SELECT start_time, end_time, slot_minutes, is_active FROM vet_availability WHERE vet_id = ? AND day_of_week = ?'
  ).get(vetId, dow) as { start_time: string; end_time: string; slot_minutes: number; is_active: number } | undefined;

  if (!avail || avail.is_active !== 1) return [];

  const [sh, sm] = avail.start_time.split(':').map(Number);
  const [eh, em] = avail.end_time.split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  const step = avail.slot_minutes || 30;

  const bookedRows = db.prepare(
    `SELECT id, start_time FROM appointments
     WHERE vet_id = ? AND appointment_date = ? AND status <> 'cancelled' AND is_demo = ?`
  ).all(vetId, dateStr, isDemo) as Array<{ id: string; start_time: string }>;

  const bookedTimes = new Set(
    bookedRows.filter((b) => b.id !== excludeAppointmentId).map((b) => b.start_time)
  );

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const slots: string[] = [];
  for (let t = startMin; t + step <= endMin; t += step) {
    const slot = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    if (dateStr === todayStr && t <= nowMinutes + 15) continue;
    if (!bookedTimes.has(slot)) {
      slots.push(slot);
    }
  }
  return slots;
}

// ---------------- PUBLIC ROUTES ----------------

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/public/bootstrap', (_req, res) => {
  const settings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = 0').get();
  const services = db.prepare('SELECT * FROM services WHERE is_active = 1 AND is_demo = 0 ORDER BY rowid ASC').all();
  const vets = db.prepare('SELECT * FROM veterinarians WHERE is_active = 1 AND is_demo = 0 ORDER BY full_name ASC').all() as Array<Record<string, unknown>>;
  const vetsWithAvail = vets.map((v) => {
    const days = db.prepare(
      'SELECT day_of_week, start_time, end_time FROM vet_availability WHERE vet_id = ? AND is_active = 1 ORDER BY day_of_week ASC'
    ).all(v.id as string);
    return { ...v, availability: days };
  });
  const testimonials = db.prepare('SELECT * FROM testimonials').all();
  const adminExists = db.prepare("SELECT id FROM profiles WHERE role = 'admin' AND is_demo = 0 LIMIT 1").get();
  const completedCount = (db.prepare("SELECT COUNT(*) as c FROM appointments WHERE status = 'completed'").get() as { c: number }).c;

  res.json({
    hospitalSettings: settings,
    services,
    veterinarians: vetsWithAvail,
    testimonials,
    needsAdminSetup: !adminExists,
    stats: {
      specialists: vetsWithAvail.length,
      servicesCount: services.length,
      visitsDelivered: 4200 + completedCount,
      satisfactionRate: '99.2%',
    },
  });
});

app.post('/api/contact', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`contact:${ip}`, 8, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many messages sent. Please wait before trying again.' });
  }
  const { name, email, subject, message, website } = req.body ?? {};
  // Honeypot anti-spam field
  if (typeof website === 'string' && website.trim().length > 0) {
    return res.json({ ok: true });
  }
  if (!name || String(name).trim().length < 2 || !email || !String(email).includes('@') || !subject || String(subject).trim().length < 3 || !message || String(message).trim().length < 10) {
    return res.status(400).json({ error: 'Please complete all required contact fields accurately.' });
  }
  db.prepare(
    `INSERT INTO contact_messages (id, name, email, subject, message, status, is_demo)
     VALUES (?, ?, ?, ?, ?, 'new', 0)`
  ).run(generateId(), String(name).trim(), String(email).trim(), String(subject).trim(), String(message).trim());

  res.status(201).json({ ok: true, message: 'Your message has been received by the PetNova care desk.' });
});

// ---------------- AUTHENTICATION ROUTES ----------------

app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
  const user = loadUserFromRequest(req);
  if (!user) return res.json({ user: null });
  const settings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = ?').get(user.is_demo);
  return res.json({ user, hospitalSettings: settings });
});

app.post('/api/auth/signup', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`signup:${ip}`, 10, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many registration attempts. Please try again shortly.' });
  }
  const { full_name, email, phone, password } = req.body ?? {};
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanName = String(full_name ?? '').trim();
  const cleanPhone = String(phone ?? '').trim();

  if (cleanName.length < 2) return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (cleanEmail.endsWith('.invalid')) return res.status(400).json({ error: 'Please use a valid email domain.' });
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

  const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(cleanEmail);
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const userId = generateId();
  // Role is ALWAYS forced to 'owner' and is_demo = 0 on public signup
  db.prepare(
    `INSERT INTO profiles (id, email, password_hash, full_name, phone, role, is_demo, is_active)
     VALUES (?, ?, ?, ?, ?, 'owner', 0, 1)`
  ).run(userId, cleanEmail, hashPassword(password), cleanName, cleanPhone);

  addNotification({
    userId,
    title: 'Welcome to PetNova',
    message: 'Your Pet Owner account is ready. Add your first pet to book appointments online.',
    type: 'info',
    isDemo: 0,
  });

  const token = createUserSession(userId, false);
  issueSessionCookie(res, req, token, false);

  const user = db.prepare('SELECT id, email, full_name, phone, avatar_url, role, is_demo, is_active, notify_appointments, notify_reminders FROM profiles WHERE id = ?').get(userId);
  const hospitalSettings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = 0').get();
  res.status(201).json({ user, token, hospitalSettings });
});

app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`login:${ip}`, 20, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
  }
  const { email, password, rememberMe } = req.body ?? {};
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  if (!cleanEmail || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const row = db.prepare('SELECT * FROM profiles WHERE email = ? AND is_demo = 0').get(cleanEmail) as (AuthUser & { password_hash: string }) | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (row.is_active !== 1) {
    return res.status(403).json({ error: 'This account has been deactivated. Contact the hospital administrator.' });
  }

  const token = createUserSession(row.id, Boolean(rememberMe));
  issueSessionCookie(res, req, token, Boolean(rememberMe));

  let vetId: string | null = null;
  if (row.role === 'vet') {
    const v = db.prepare('SELECT id FROM veterinarians WHERE profile_id = ? AND is_demo = 0').get(row.id) as { id: string } | undefined;
    vetId = v?.id ?? null;
  }

  const hospitalSettings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = 0').get();

  res.json({
    token,
    hospitalSettings,
    user: {
      id: row.id,
      email: row.email,
      full_name: row.full_name,
      phone: row.phone,
      avatar_url: row.avatar_url,
      role: row.role,
      is_demo: row.is_demo,
      is_active: row.is_active,
      notify_appointments: row.notify_appointments,
      notify_reminders: row.notify_reminders,
      vet_id: vetId,
    },
  });
});

app.post('/api/auth/logout', (req: AuthedRequest, res: Response) => {
  const cookies = parseCookies(req);
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookieToken = cookies[COOKIE_NAME];
  if (bearer) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(bearer);
  }
  if (cookieToken && cookieToken !== bearer) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(cookieToken);
  }
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many password reset requests. Try again later.' });
  }
  const cleanEmail = String(req.body?.email ?? '').trim().toLowerCase();
  if (!cleanEmail) return res.status(400).json({ error: 'Email is required.' });

  const user = db.prepare('SELECT id, is_demo FROM profiles WHERE email = ?').get(cleanEmail) as { id: string; is_demo: number } | undefined;
  if (user?.is_demo === 1) {
    return res.status(403).json({ error: 'Password reset is disabled for Demo Mode accounts.' });
  }

  let devPreviewToken: string | undefined;
  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO password_resets (token_hash, user_id, expires_at, used) VALUES (?, ?, ?, 0)').run(tokenHash, user.id, expiresAt);
    // In local/preview mode without SMTP configured, return preview link info cleanly if no SMTP env exists
    if (!process.env.SMTP_HOST) {
      devPreviewToken = rawToken;
    }
  }

  res.json({
    ok: true,
    message: 'If an account matches that email, password reset instructions have been issued.',
    previewResetToken: devPreviewToken,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { token, password } = req.body ?? {};
  if (typeof token !== 'string' || token.length < 16 || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Valid reset token and password (min 8 chars) are required.' });
  }
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const row = db.prepare(
    `SELECT pr.user_id, pr.expires_at, pr.used, p.is_demo
     FROM password_resets pr
     JOIN profiles p ON p.id = pr.user_id
     WHERE pr.token_hash = ?`
  ).get(tokenHash) as { user_id: string; expires_at: string; used: number; is_demo: number } | undefined;

  if (!row || row.used === 1 || new Date(row.expires_at).getTime() < Date.now() || row.is_demo === 1) {
    return res.status(400).json({ error: 'Reset link is invalid or has expired.' });
  }

  db.prepare('UPDATE profiles SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(hashPassword(password), row.user_id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE token_hash = ?').run(tokenHash);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);

  res.json({ ok: true, message: 'Password updated. You may now sign in with your new password.' });
});

// One-time initial production admin bootstrap (locks automatically once any production admin exists)
app.post('/api/auth/admin-setup', (req, res) => {
  const existingAdmin = db.prepare("SELECT id FROM profiles WHERE role = 'admin' AND is_demo = 0 LIMIT 1").get();
  if (existingAdmin) {
    return res.status(403).json({ error: 'Initial administrator is already configured. Please sign in.' });
  }
  const { full_name, email, password } = req.body ?? {};
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanName = String(full_name ?? '').trim();
  if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Valid name, email, and password (min 8 chars) are required.' });
  }
  const existingUser = db.prepare('SELECT id FROM profiles WHERE email = ?').get(cleanEmail);
  if (existingUser) {
    return res.status(409).json({ error: 'This email is already registered.' });
  }
  const id = generateId();
  db.prepare(
    `INSERT INTO profiles (id, email, password_hash, full_name, phone, role, is_demo, is_active)
     VALUES (?, ?, ?, ?, '', 'admin', 0, 1)`
  ).run(id, cleanEmail, hashPassword(password), cleanName);

  const token = createUserSession(id, false);
  issueSessionCookie(res, req, token, false);
  const user = db.prepare('SELECT id, email, full_name, phone, avatar_url, role, is_demo, is_active, notify_appointments, notify_reminders FROM profiles WHERE id = ?').get(id);
  const hospitalSettings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = 0').get();
  res.status(201).json({ user, token, hospitalSettings });
});

// ---------------- DEMO MODE ROUTES ----------------

app.post('/api/demo-login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`demo:${ip}`, 40, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many demo switches. Please wait a moment.' });
  }
  const role = req.body?.role;
  if (!['owner', 'vet', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Demo role must be owner, vet, or admin.' });
  }
  const demoEmailMap: Record<string, string> = {
    owner: 'demo-owner@demo.petnova.com',
    vet: 'demo-vet@demo.petnova.com',
    admin: 'demo_dashboard_petnova@gmail.com',
  };
  const row = db.prepare('SELECT * FROM profiles WHERE email = ? AND is_demo = 1').get(demoEmailMap[role]) as unknown as AuthUser | undefined;
  if (!row) {
    resetDemoData();
  }
  const demoUser = db.prepare('SELECT * FROM profiles WHERE email = ? AND is_demo = 1').get(demoEmailMap[role]) as unknown as AuthUser;

  const token = createUserSession(demoUser.id, false);
  issueSessionCookie(res, req, token, false);

  let vetId: string | null = null;
  if (demoUser.role === 'vet') {
    const v = db.prepare('SELECT id FROM veterinarians WHERE profile_id = ? AND is_demo = 1').get(demoUser.id) as { id: string } | undefined;
    vetId = v?.id ?? null;
  }

  const hospitalSettings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = 1').get();

  res.json({
    token,
    hospitalSettings,
    user: {
      id: demoUser.id,
      email: demoUser.email,
      full_name: demoUser.full_name,
      phone: demoUser.phone,
      avatar_url: demoUser.avatar_url,
      role: demoUser.role,
      is_demo: demoUser.is_demo,
      is_active: demoUser.is_active,
      notify_appointments: demoUser.notify_appointments,
      notify_reminders: demoUser.notify_reminders,
      vet_id: vetId,
    },
  });
});

app.post('/api/demo/reset', requireAuth, (req: AuthedRequest, res: Response) => {
  if (req.user?.is_demo !== 1) {
    return res.status(403).json({ error: 'Only Demo Mode sessions can trigger demo reset.' });
  }
  const currentRole = req.user.role;
  resetDemoData();
  const demoEmailMap: Record<string, string> = {
    owner: 'demo-owner@demo.petnova.com',
    vet: 'demo-vet@demo.petnova.com',
    admin: 'demo_dashboard_petnova@gmail.com',
  };
  const refreshed = db.prepare('SELECT * FROM profiles WHERE email = ? AND is_demo = 1').get(demoEmailMap[currentRole]) as unknown as AuthUser;
  const token = createUserSession(refreshed.id, false);
  issueSessionCookie(res, req, token, false);
  let vetId: string | null = null;
  if (refreshed.role === 'vet') {
    const v = db.prepare('SELECT id FROM veterinarians WHERE profile_id = ? AND is_demo = 1').get(refreshed.id) as { id: string } | undefined;
    vetId = v?.id ?? null;
  }
  const hospitalSettings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = 1').get();
  res.json({
    ok: true,
    token,
    hospitalSettings,
    user: { ...refreshed, vet_id: vetId },
  });
});

// ---------------- FILE UPLOAD & SERVING ----------------

app.post('/api/upload', requireAuth, (req: AuthedRequest, res: Response) => {
  const { dataUrl, category } = req.body ?? {};
  if (typeof dataUrl !== 'string') return res.status(400).json({ error: 'Invalid upload payload.' });
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    return res.status(400).json({ error: 'Only JPG, PNG, and WebP images are allowed.' });
  }
  const mime = match[1];
  const buf = Buffer.from(match[2], 'base64');
  const maxBytes = req.user!.is_demo === 1 ? 1 * 1024 * 1024 : 2 * 1024 * 1024;
  if (buf.length > maxBytes) {
    return res.status(400).json({ error: `Image exceeds ${req.user!.is_demo === 1 ? '1 MB (demo)' : '2 MB'} size limit.` });
  }

  // Verify magic bytes
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp = buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
  if ((mime === 'image/jpeg' && !isJpeg) || (mime === 'image/png' && !isPng) || (mime === 'image/webp' && !isWebp)) {
    return res.status(400).json({ error: 'File content does not match image type.' });
  }

  const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp';
  const scope = req.user!.is_demo === 1 ? 'demo' : 'users';
  const safeCat = category === 'avatar' ? 'avatar' : 'pet';
  const folder = path.resolve(UPLOADS_ROOT, scope, req.user!.id);
  if (!folder.startsWith(UPLOADS_ROOT + path.sep)) {
    return res.status(400).json({ error: 'Invalid upload path.' });
  }
  fs.mkdirSync(folder, { recursive: true });
  const fileName = `${safeCat}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const fullPath = path.resolve(folder, fileName);
  if (!fullPath.startsWith(folder + path.sep)) {
    return res.status(400).json({ error: 'Invalid upload filename.' });
  }
  fs.writeFileSync(fullPath, buf);

  res.status(201).json({ url: `/uploads/${scope}/${req.user!.id}/${fileName}` });
});

app.use('/uploads', (req, res, next) => {
  const cleanRel = req.path.replace(/^\/+/, '');
  const resolved = path.resolve(UPLOADS_ROOT, cleanRel);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    return res.status(404).end();
  }
  res.sendFile(resolved);
});

// ---------------- SHARED AUTHENTICATED ROUTES ----------------

app.get('/api/services', requireAuth, (req: AuthedRequest, res: Response) => {
  const rows = db.prepare('SELECT * FROM services WHERE is_active = 1 AND is_demo = ? ORDER BY rowid ASC').all(req.user!.is_demo);
  res.json({ services: rows });
});

app.get('/api/veterinarians', requireAuth, (req: AuthedRequest, res: Response) => {
  const rows = db.prepare('SELECT * FROM veterinarians WHERE is_active = 1 AND is_demo = ? ORDER BY full_name ASC').all(req.user!.is_demo);
  res.json({ veterinarians: rows });
});

app.get('/api/slots', requireAuth, (req: AuthedRequest, res: Response) => {
  const vetId = String(req.query.vetId ?? '');
  const dateStr = String(req.query.date ?? '');
  const excludeId = req.query.excludeId ? String(req.query.excludeId) : undefined;
  const slots = computeAvailableSlots(vetId, dateStr, req.user!.is_demo, excludeId);
  res.json({ slots });
});

app.get('/api/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
  const rows = db.prepare(
    'SELECT * FROM notifications WHERE user_id = ? AND is_demo = ? ORDER BY created_at DESC LIMIT 30'
  ).all(req.user!.id, req.user!.is_demo);
  res.json({ notifications: rows });
});

app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res: Response) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ? AND is_demo = ?')
    .run(req.params.id, req.user!.id, req.user!.is_demo);
  res.json({ ok: true });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res: Response) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_demo = ?')
    .run(req.user!.id, req.user!.is_demo);
  res.json({ ok: true });
});

app.patch('/api/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  const { full_name, phone, avatar_url, notify_appointments, notify_reminders } = req.body ?? {};
  const cleanName = String(full_name ?? '').trim();
  if (cleanName.length < 2) return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
  // Note: role and is_demo are NEVER updatable from this endpoint!
  db.prepare(
    `UPDATE profiles
     SET full_name = ?, phone = ?, avatar_url = ?, notify_appointments = ?, notify_reminders = ?, updated_at = datetime('now')
     WHERE id = ? AND is_demo = ?`
  ).run(
    cleanName,
    String(phone ?? '').trim(),
    String(avatar_url ?? '').trim(),
    notify_appointments ? 1 : 0,
    notify_reminders ? 1 : 0,
    req.user!.id,
    req.user!.is_demo
  );
  const updated = db.prepare('SELECT id, email, full_name, phone, avatar_url, role, is_demo, is_active, notify_appointments, notify_reminders FROM profiles WHERE id = ?').get(req.user!.id);
  res.json({ user: updated });
});

app.post('/api/profile/change-password', requireAuth, (req: AuthedRequest, res: Response) => {
  if (req.user!.is_demo === 1) {
    return res.status(403).json({ error: 'Demo account passwords cannot be changed.' });
  }
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  }
  const row = db.prepare('SELECT password_hash FROM profiles WHERE id = ?').get(req.user!.id) as { password_hash: string };
  if (!verifyPassword(currentPassword, row.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  db.prepare('UPDATE profiles SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(hashPassword(newPassword), req.user!.id);
  res.json({ ok: true });
});

app.delete('/api/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  if (req.user!.is_demo === 1) {
    return res.status(403).json({ error: 'Demo accounts cannot be deleted. Use Reset Demo Data instead.' });
  }
  if (req.user!.role === 'admin') {
    const otherAdmin = db.prepare("SELECT id FROM profiles WHERE role = 'admin' AND is_demo = 0 AND id <> ? LIMIT 1").get(req.user!.id);
    if (!otherAdmin) {
      return res.status(400).json({ error: 'Cannot delete the sole remaining administrator account.' });
    }
  }
  db.prepare('DELETE FROM profiles WHERE id = ? AND is_demo = 0').run(req.user!.id);
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

// ---------------- PET OWNER ROUTES ----------------

app.get('/api/owner/overview', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const uid = req.user!.id;
  const demo = req.user!.is_demo;
  const today = new Date().toISOString().slice(0, 10);

  const pets = db.prepare('SELECT * FROM pets WHERE owner_id = ? AND is_demo = ? ORDER BY created_at DESC').all(uid, demo);
  const upcomingAppointments = db.prepare(
    `SELECT a.*, p.name as pet_name, p.species as pet_species, v.full_name as vet_name, s.name as service_name
     FROM appointments a
     JOIN pets p ON p.id = a.pet_id
     JOIN veterinarians v ON v.id = a.vet_id
     JOIN services s ON s.id = a.service_id
     WHERE a.owner_id = ? AND a.is_demo = ? AND a.status IN ('pending', 'confirmed') AND a.appointment_date >= ?
     ORDER BY a.appointment_date ASC, a.start_time ASC`
  ).all(uid, demo, today);

  const recentRecords = db.prepare(
    `SELECT mr.*, p.name as pet_name, v.full_name as vet_name
     FROM medical_records mr
     JOIN pets p ON p.id = mr.pet_id
     JOIN veterinarians v ON v.id = mr.vet_id
     WHERE p.owner_id = ? AND mr.is_demo = ?
     ORDER BY mr.visit_date DESC LIMIT 5`
  ).all(uid, demo);

  const notifications = db.prepare(
    'SELECT * FROM notifications WHERE user_id = ? AND is_demo = ? ORDER BY created_at DESC LIMIT 10'
  ).all(uid, demo);

  res.json({ pets, upcomingAppointments, recentRecords, notifications });
});

app.get('/api/owner/pets', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const pets = db.prepare('SELECT * FROM pets WHERE owner_id = ? AND is_demo = ? ORDER BY created_at DESC').all(req.user!.id, req.user!.is_demo);
  res.json({ pets });
});

app.post('/api/owner/pets', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  if (demo === 1) {
    const count = (db.prepare('SELECT COUNT(*) as c FROM pets WHERE owner_id = ? AND is_demo = 1').get(req.user!.id) as { c: number }).c;
    if (count >= 12) return res.status(400).json({ error: 'Demo Mode cap reached (max 12 pets). Reset Demo Data to clear.' });
  }
  const { name, species, breed, date_of_birth, gender, weight_kg, photo_url, medical_notes } = req.body ?? {};
  const weight = Number(weight_kg);
  const maxToday = new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (!name || String(name).trim().length < 1 || !species || !isValidDateStr(String(date_of_birth)) || String(date_of_birth) > maxToday) {
    return res.status(400).json({ error: 'Valid pet name, species, and non-future birth date are required.' });
  }
  if (!Number.isFinite(weight) || weight <= 0 || weight > 250) {
    return res.status(400).json({ error: 'Weight must be a positive number.' });
  }
  const safeGender = ['Male', 'Female', 'Unknown'].includes(gender) ? gender : 'Unknown';
  const id = generateId();
  db.prepare(
    `INSERT INTO pets (id, owner_id, name, species, breed, date_of_birth, gender, weight_kg, photo_url, medical_notes, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, req.user!.id, String(name).trim(), String(species).trim(), String(breed ?? '').trim(), date_of_birth, safeGender, weight, String(photo_url ?? '').trim(), String(medical_notes ?? '').trim(), demo);

  addActivityLog({ actorId: req.user!.id, actorName: req.user!.full_name, action: 'added', entityType: 'pet', entityId: id, details: `Added pet profile for ${String(name).trim()}`, isDemo: demo });
  const pet = db.prepare('SELECT * FROM pets WHERE id = ?').get(id);
  res.status(201).json({ pet });
});

app.patch('/api/owner/pets/:id', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const existing = db.prepare('SELECT id FROM pets WHERE id = ? AND owner_id = ? AND is_demo = ?').get(req.params.id, req.user!.id, req.user!.is_demo);
  if (!existing) return res.status(404).json({ error: 'Pet not found.' });

  const { name, species, breed, date_of_birth, gender, weight_kg, photo_url, medical_notes } = req.body ?? {};
  const weight = Number(weight_kg);
  const maxToday = new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (!name || !species || !isValidDateStr(String(date_of_birth)) || String(date_of_birth) > maxToday || !Number.isFinite(weight) || weight <= 0) {
    return res.status(400).json({ error: 'Please provide valid pet details.' });
  }
  const safeGender = ['Male', 'Female', 'Unknown'].includes(gender) ? gender : 'Unknown';
  db.prepare(
    `UPDATE pets SET name = ?, species = ?, breed = ?, date_of_birth = ?, gender = ?, weight_kg = ?, photo_url = ?, medical_notes = ?, updated_at = datetime('now')
     WHERE id = ? AND owner_id = ? AND is_demo = ?`
  ).run(String(name).trim(), String(species).trim(), String(breed ?? '').trim(), date_of_birth, safeGender, weight, String(photo_url ?? '').trim(), String(medical_notes ?? '').trim(), req.params.id, req.user!.id, req.user!.is_demo);

  const pet = db.prepare('SELECT * FROM pets WHERE id = ?').get(req.params.id);
  res.json({ pet });
});

app.delete('/api/owner/pets/:id', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const existing = db.prepare('SELECT id, name FROM pets WHERE id = ? AND owner_id = ? AND is_demo = ?').get(req.params.id, req.user!.id, req.user!.is_demo) as { id: string; name: string } | undefined;
  if (!existing) return res.status(404).json({ error: 'Pet not found.' });
  db.prepare('DELETE FROM pets WHERE id = ? AND owner_id = ? AND is_demo = ?').run(req.params.id, req.user!.id, req.user!.is_demo);
  addActivityLog({ actorId: req.user!.id, actorName: req.user!.full_name, action: 'deleted', entityType: 'pet', entityId: existing.id, details: `Removed pet profile ${existing.name}`, isDemo: req.user!.is_demo });
  res.json({ ok: true });
});

app.get('/api/owner/appointments', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const rows = db.prepare(
    `SELECT a.*, p.name as pet_name, p.species as pet_species, v.full_name as vet_name, v.specialization as vet_specialization,
            s.name as service_name, s.duration_minutes as service_duration
     FROM appointments a
     JOIN pets p ON p.id = a.pet_id
     JOIN veterinarians v ON v.id = a.vet_id
     JOIN services s ON s.id = a.service_id
     WHERE a.owner_id = ? AND a.is_demo = ?
     ORDER BY a.appointment_date DESC, a.start_time DESC`
  ).all(req.user!.id, req.user!.is_demo);
  res.json({ appointments: rows });
});

app.post('/api/owner/appointments', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { pet_id, vet_id, service_id, appointment_date, start_time, reason } = req.body ?? {};
  if (!pet_id || !vet_id || !service_id || !isValidDateStr(String(appointment_date)) || !isValidTimeStr(String(start_time))) {
    return res.status(400).json({ error: 'Pet, service, veterinarian, date, and time slot are required.' });
  }

  const pet = db.prepare('SELECT id, name FROM pets WHERE id = ? AND owner_id = ? AND is_demo = ?').get(pet_id, req.user!.id, demo) as { id: string; name: string } | undefined;
  if (!pet) return res.status(404).json({ error: 'Selected pet was not found in your account.' });

  const service = db.prepare('SELECT id, name, duration_minutes FROM services WHERE id = ? AND is_active = 1 AND is_demo = ?').get(service_id, demo) as { id: string; name: string; duration_minutes: number } | undefined;
  if (!service) return res.status(404).json({ error: 'Selected service is unavailable.' });

  const vet = db.prepare('SELECT id, full_name, profile_id FROM veterinarians WHERE id = ? AND is_active = 1 AND is_demo = ?').get(vet_id, demo) as { id: string; full_name: string; profile_id: string | null } | undefined;
  if (!vet) return res.status(404).json({ error: 'Selected veterinarian is unavailable.' });

  const validSlots = computeAvailableSlots(vet_id, appointment_date, demo);
  if (!validSlots.includes(start_time)) {
    return res.status(409).json({ error: 'That time slot is no longer available. Please pick another available slot.' });
  }

  const apptId = generateId();
  const endTime = addMinutes(start_time, 30);

  try {
    db.exec('BEGIN IMMEDIATE TRANSACTION;');
    db.prepare(
      `INSERT INTO appointments (id, pet_id, owner_id, vet_id, service_id, appointment_date, start_time, end_time, reason, status, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(apptId, pet_id, req.user!.id, vet_id, service_id, appointment_date, start_time, endTime, String(reason ?? '').trim(), demo);

    addActivityLog({
      actorId: req.user!.id,
      actorName: req.user!.full_name,
      action: 'booked',
      entityType: 'appointment',
      entityId: apptId,
      details: `Booked ${service.name} for ${pet.name} with ${vet.full_name} on ${appointment_date} at ${start_time}`,
      isDemo: demo,
    });
    addNotification({
      userId: req.user!.id,
      title: 'Appointment Requested',
      message: `${pet.name}'s ${service.name} on ${appointment_date} at ${start_time} is pending confirmation.`,
      type: 'info',
      isDemo: demo,
    });
    if (vet.profile_id) {
      addNotification({
        userId: vet.profile_id,
        title: 'New Appointment Request',
        message: `${req.user!.full_name} booked ${pet.name} (${service.name}) on ${appointment_date} at ${start_time}.`,
        type: 'info',
        isDemo: demo,
      });
    }
    db.exec('COMMIT;');
  } catch (err: unknown) {
    db.exec('ROLLBACK;');
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE constraint failed') || msg.includes('idx_no_double_booking')) {
      return res.status(409).json({ error: 'This time slot was just booked by another patient. Please select a different slot.' });
    }
    throw err;
  }

  const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(apptId);
  res.status(201).json({ appointment: appt });
});

app.patch('/api/owner/appointments/:id/reschedule', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { appointment_date, start_time } = req.body ?? {};
  const existing = db.prepare(
    'SELECT * FROM appointments WHERE id = ? AND owner_id = ? AND is_demo = ?'
  ).get(req.params.id, req.user!.id, demo) as { id: string; vet_id: string; status: string; pet_id: string } | undefined;

  if (!existing) return res.status(404).json({ error: 'Appointment not found.' });
  if (!['pending', 'confirmed'].includes(existing.status)) {
    return res.status(400).json({ error: 'Only pending or confirmed appointments can be rescheduled.' });
  }
  if (!isValidDateStr(String(appointment_date)) || !isValidTimeStr(String(start_time))) {
    return res.status(400).json({ error: 'Valid date and time slot are required.' });
  }
  const validSlots = computeAvailableSlots(existing.vet_id, appointment_date, demo, existing.id);
  if (!validSlots.includes(start_time)) {
    return res.status(409).json({ error: 'Selected slot is unavailable.' });
  }

  try {
    db.prepare(
      `UPDATE appointments SET appointment_date = ?, start_time = ?, end_time = ?, status = 'pending', updated_at = datetime('now')
       WHERE id = ? AND owner_id = ? AND is_demo = ?`
    ).run(appointment_date, start_time, addMinutes(start_time, 30), existing.id, req.user!.id, demo);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'That time slot is already taken.' });
    }
    throw err;
  }

  addNotification({
    userId: req.user!.id,
    title: 'Appointment Rescheduled',
    message: `Your appointment was moved to ${appointment_date} at ${start_time}.`,
    type: 'info',
    isDemo: demo,
  });
  res.json({ ok: true });
});

app.patch('/api/owner/appointments/:id/cancel', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const existing = db.prepare(
    'SELECT * FROM appointments WHERE id = ? AND owner_id = ? AND is_demo = ?'
  ).get(req.params.id, req.user!.id, demo) as { id: string; appointment_date: string; start_time: string; status: string } | undefined;

  if (!existing) return res.status(404).json({ error: 'Appointment not found.' });
  if (!['pending', 'confirmed'].includes(existing.status)) {
    return res.status(400).json({ error: 'Only pending or confirmed appointments can be cancelled.' });
  }

  const settings = db.prepare('SELECT cancellation_window_hours FROM hospital_settings WHERE is_demo = ?').get(demo) as { cancellation_window_hours: number };
  const windowHrs = settings?.cancellation_window_hours ?? 2;
  const apptTime = new Date(`${existing.appointment_date}T${existing.start_time}:00`).getTime();
  if (apptTime - Date.now() < windowHrs * 60 * 60 * 1000 && apptTime > Date.now()) {
    return res.status(400).json({ error: `Appointments cannot be cancelled online within ${windowHrs} hours of the scheduled start. Please call the hospital desk.` });
  }

  const reason = String(req.body?.reason ?? 'Cancelled by owner').trim();
  db.prepare(
    `UPDATE appointments SET status = 'cancelled', cancelled_reason = ?, updated_at = datetime('now')
     WHERE id = ? AND owner_id = ? AND is_demo = ?`
  ).run(reason, existing.id, req.user!.id, demo);

  addActivityLog({ actorId: req.user!.id, actorName: req.user!.full_name, action: 'cancelled', entityType: 'appointment', entityId: existing.id, details: reason, isDemo: demo });
  addNotification({ userId: req.user!.id, title: 'Appointment Cancelled', message: `Your visit on ${existing.appointment_date} at ${existing.start_time} has been cancelled.`, type: 'warning', isDemo: demo });
  res.json({ ok: true });
});

app.get('/api/owner/medical-records', requireAuth, requireRole('owner'), (req: AuthedRequest, res: Response) => {
  const uid = req.user!.id;
  const demo = req.user!.is_demo;
  const records = db.prepare(
    `SELECT mr.*, p.name as pet_name, p.species as pet_species, v.full_name as vet_name
     FROM medical_records mr
     JOIN pets p ON p.id = mr.pet_id
     JOIN veterinarians v ON v.id = mr.vet_id
     WHERE p.owner_id = ? AND mr.is_demo = ?
     ORDER BY mr.visit_date DESC`
  ).all(uid, demo) as Array<Record<string, unknown>>;

  const recordsWithRx = records.map((r) => {
    const prescriptions = db.prepare('SELECT * FROM prescriptions WHERE medical_record_id = ? AND is_demo = ?').all(r.id as string, demo);
    return { ...r, prescriptions };
  });

  const vaccinations = db.prepare(
    `SELECT vac.*, p.name as pet_name, v.full_name as vet_name
     FROM vaccinations vac
     JOIN pets p ON p.id = vac.pet_id
     JOIN veterinarians v ON v.id = vac.vet_id
     WHERE p.owner_id = ? AND vac.is_demo = ?
     ORDER BY vac.next_due_date ASC`
  ).all(uid, demo);

  res.json({ records: recordsWithRx, vaccinations });
});

// ---------------- VETERINARIAN ROUTES ----------------

app.get('/api/vet/overview', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id;
  const demo = req.user!.is_demo;
  if (!vetId) return res.status(404).json({ error: 'Veterinarian profile not linked.' });

  const today = new Date().toISOString().slice(0, 10);
  const appointments = db.prepare(
    `SELECT a.*, p.name as pet_name, p.species as pet_species, p.breed as pet_breed, o.full_name as owner_name, o.phone as owner_phone,
            s.name as service_name
     FROM appointments a
     JOIN pets p ON p.id = a.pet_id
     JOIN profiles o ON o.id = a.owner_id
     JOIN services s ON s.id = a.service_id
     WHERE a.vet_id = ? AND a.is_demo = ?
     ORDER BY a.appointment_date ASC, a.start_time ASC`
  ).all(vetId, demo) as Array<Record<string, unknown>>;

  const todayCount = appointments.filter((a) => a.appointment_date === today && a.status !== 'cancelled').length;
  const upcomingCount = appointments.filter((a) => (a.appointment_date as string) > today && (a.status === 'pending' || a.status === 'confirmed')).length;
  const assignedPatientsCount = (db.prepare(
    'SELECT COUNT(DISTINCT pet_id) as c FROM appointments WHERE vet_id = ? AND is_demo = ?'
  ).get(vetId, demo) as { c: number }).c;

  const recentConsultations = db.prepare(
    `SELECT mr.*, p.name as pet_name, p.species as pet_species
     FROM medical_records mr
     JOIN pets p ON p.id = mr.pet_id
     WHERE mr.vet_id = ? AND mr.is_demo = ?
     ORDER BY mr.visit_date DESC LIMIT 5`
  ).all(vetId, demo);

  const vetProfile = db.prepare('SELECT * FROM veterinarians WHERE id = ? AND is_demo = ?').get(vetId, demo);

  res.json({
    vetProfile,
    stats: { todayCount, upcomingCount, assignedPatientsCount, completedTotal: recentConsultations.length },
    appointments,
    recentConsultations,
  });
});

app.get('/api/vet/appointments', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id;
  const demo = req.user!.is_demo;
  if (!vetId) return res.json({ appointments: [] });
  const appointments = db.prepare(
    `SELECT a.*, p.name as pet_name, p.species as pet_species, p.breed as pet_breed, o.full_name as owner_name, o.phone as owner_phone,
            s.name as service_name
     FROM appointments a
     JOIN pets p ON p.id = a.pet_id
     JOIN profiles o ON o.id = a.owner_id
     JOIN services s ON s.id = a.service_id
     WHERE a.vet_id = ? AND a.is_demo = ?
     ORDER BY a.appointment_date DESC, a.start_time ASC`
  ).all(vetId, demo);
  res.json({ appointments });
});

app.patch('/api/vet/appointments/:id/status', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id;
  if (!vetId) return res.status(404).json({ error: 'Veterinarian profile not linked.' });
  const demo = req.user!.is_demo;
  const { status, cancelled_reason } = req.body ?? {};
  if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid appointment status.' });
  }
  const appt = db.prepare(
    `SELECT a.*, p.name as pet_name FROM appointments a JOIN pets p ON p.id = a.pet_id
     WHERE a.id = ? AND a.vet_id = ? AND a.is_demo = ?`
  ).get(req.params.id, vetId, demo) as { id: string; owner_id: string; pet_name: string; appointment_date: string; start_time: string } | undefined;

  if (!appt) return res.status(404).json({ error: 'Appointment not found in your assigned schedule.' });

  db.prepare(
    `UPDATE appointments SET status = ?, cancelled_reason = ?, updated_at = datetime('now')
     WHERE id = ? AND vet_id = ? AND is_demo = ?`
  ).run(status, status === 'cancelled' ? String(cancelled_reason ?? 'Cancelled by veterinarian') : '', appt.id, vetId, demo);

  addNotification({
    userId: appt.owner_id,
    title: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    message: `${appt.pet_name}'s visit on ${appt.appointment_date} at ${appt.start_time} is now ${status}.`,
    type: status === 'cancelled' ? 'warning' : 'success',
    isDemo: demo,
  });
  addActivityLog({ actorId: req.user!.id, actorName: req.user!.full_name, action: `marked_${status}`, entityType: 'appointment', entityId: appt.id, details: `${appt.pet_name} on ${appt.appointment_date}`, isDemo: demo });

  res.json({ ok: true });
});

app.get('/api/vet/patients', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id;
  const demo = req.user!.is_demo;
  if (!vetId) return res.json({ patients: [] });

  // Strict vet-patient isolation: ONLY pets that have/had an appointment with this vet
  const patients = db.prepare(
    `SELECT DISTINCT p.*, o.full_name as owner_name, o.phone as owner_phone, o.email as owner_email
     FROM pets p
     JOIN appointments a ON a.pet_id = p.id
     JOIN profiles o ON o.id = p.owner_id
     WHERE a.vet_id = ? AND p.is_demo = ? AND a.is_demo = ?
     ORDER BY p.name ASC`
  ).all(vetId, demo, demo);
  res.json({ patients });
});

app.get('/api/vet/patients/:petId/records', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id;
  if (!vetId) return res.status(404).json({ error: 'Veterinarian profile not linked.' });
  const demo = req.user!.is_demo;
  const assigned = db.prepare('SELECT id FROM appointments WHERE vet_id = ? AND pet_id = ? AND is_demo = ? LIMIT 1').get(vetId, req.params.petId, demo);
  if (!assigned) return res.status(403).json({ error: 'Access restricted to patients assigned to your care.' });

  const pet = db.prepare(
    `SELECT p.*, o.full_name as owner_name, o.phone as owner_phone FROM pets p JOIN profiles o ON o.id = p.owner_id WHERE p.id = ? AND p.is_demo = ?`
  ).get(req.params.petId, demo);

  const records = db.prepare(
    `SELECT mr.*, v.full_name as vet_name FROM medical_records mr JOIN veterinarians v ON v.id = mr.vet_id
     WHERE mr.pet_id = ? AND mr.is_demo = ? ORDER BY mr.visit_date DESC`
  ).all(req.params.petId, demo) as Array<Record<string, unknown>>;

  const recordsWithRx = records.map((r) => ({
    ...r,
    prescriptions: db.prepare('SELECT * FROM prescriptions WHERE medical_record_id = ? AND is_demo = ?').all(r.id as string, demo),
  }));

  const vaccinations = db.prepare(
    `SELECT vac.*, v.full_name as vet_name FROM vaccinations vac JOIN veterinarians v ON v.id = vac.vet_id
     WHERE vac.pet_id = ? AND vac.is_demo = ? ORDER BY vac.date_given DESC`
  ).all(req.params.petId, demo);

  res.json({ pet, records: recordsWithRx, vaccinations });
});

app.post('/api/vet/medical-records', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id!;
  const demo = req.user!.is_demo;
  const { pet_id, appointment_id, diagnosis, treatment, notes, visit_date, prescriptions } = req.body ?? {};
  const assigned = db.prepare('SELECT id FROM appointments WHERE vet_id = ? AND pet_id = ? AND is_demo = ? LIMIT 1').get(vetId, pet_id, demo);
  if (!assigned) return res.status(403).json({ error: 'You may only record consultations for assigned patients.' });

  if (!diagnosis || !treatment) return res.status(400).json({ error: 'Diagnosis and treatment are required.' });
  const mrId = generateId();
  const vDate = isValidDateStr(String(visit_date)) ? visit_date : new Date().toISOString().slice(0, 10);

  db.exec('BEGIN TRANSACTION;');
  try {
    db.prepare(
      `INSERT INTO medical_records (id, appointment_id, pet_id, vet_id, diagnosis, treatment, notes, visit_date, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(mrId, appointment_id || null, pet_id, vetId, String(diagnosis).trim(), String(treatment).trim(), String(notes ?? '').trim(), vDate, demo);

    if (Array.isArray(prescriptions)) {
      for (const rx of prescriptions) {
        if (rx.medication && rx.dosage) {
          db.prepare(
            `INSERT INTO prescriptions (id, medical_record_id, medication, dosage, frequency, duration, instructions, is_demo)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(generateId(), mrId, String(rx.medication), String(rx.dosage), String(rx.frequency ?? 'Daily'), String(rx.duration ?? '7 days'), String(rx.instructions ?? ''), demo);
        }
      }
    }
    if (appointment_id) {
      db.prepare("UPDATE appointments SET status = 'completed', updated_at = datetime('now') WHERE id = ? AND vet_id = ? AND is_demo = ?").run(appointment_id, vetId, demo);
    }
    addActivityLog({ actorId: req.user!.id, actorName: req.user!.full_name, action: 'recorded', entityType: 'medical_record', entityId: mrId, details: `Consultation recorded: ${String(diagnosis).trim()}`, isDemo: demo });
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  res.status(201).json({ id: mrId });
});

app.patch('/api/vet/medical-records/:id', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id!;
  const demo = req.user!.is_demo;
  const existing = db.prepare('SELECT id FROM medical_records WHERE id = ? AND vet_id = ? AND is_demo = ?').get(req.params.id, vetId, demo);
  if (!existing) return res.status(404).json({ error: 'Medical record not found or not authored by you.' });

  const { diagnosis, treatment, notes } = req.body ?? {};
  if (!diagnosis || !treatment) return res.status(400).json({ error: 'Diagnosis and treatment are required.' });
  db.prepare('UPDATE medical_records SET diagnosis = ?, treatment = ?, notes = ? WHERE id = ? AND vet_id = ? AND is_demo = ?')
    .run(String(diagnosis).trim(), String(treatment).trim(), String(notes ?? '').trim(), req.params.id, vetId, demo);
  res.json({ ok: true });
});

app.post('/api/vet/vaccinations', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id!;
  const demo = req.user!.is_demo;
  const { pet_id, vaccine_name, date_given, next_due_date, batch_number, notes } = req.body ?? {};
  const assigned = db.prepare('SELECT id FROM appointments WHERE vet_id = ? AND pet_id = ? AND is_demo = ? LIMIT 1').get(vetId, pet_id, demo);
  if (!assigned) return res.status(403).json({ error: 'You may only record vaccinations for assigned patients.' });
  if (!vaccine_name || !isValidDateStr(String(date_given)) || !isValidDateStr(String(next_due_date))) {
    return res.status(400).json({ error: 'Vaccine name, date given, and next due date are required.' });
  }
  const id = generateId();
  db.prepare(
    `INSERT INTO vaccinations (id, pet_id, vet_id, vaccine_name, date_given, next_due_date, batch_number, notes, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, pet_id, vetId, String(vaccine_name).trim(), date_given, next_due_date, String(batch_number ?? '').trim(), String(notes ?? '').trim(), demo);

  res.status(201).json({ id });
});

app.get('/api/vet/availability', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id!;
  const availability = db.prepare('SELECT * FROM vet_availability WHERE vet_id = ? ORDER BY day_of_week ASC').all(vetId);
  const timeOff = db.prepare('SELECT * FROM vet_time_off WHERE vet_id = ? ORDER BY off_date ASC').all(vetId);
  res.json({ availability, timeOff });
});

app.put('/api/vet/availability', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id!;
  const days = req.body?.days;
  if (!Array.isArray(days)) return res.status(400).json({ error: 'Availability days array is required.' });

  db.exec('BEGIN TRANSACTION;');
  try {
    for (const d of days) {
      const dow = Number(d.day_of_week);
      if (dow < 0 || dow > 6) continue;
      const existing = db.prepare('SELECT id FROM vet_availability WHERE vet_id = ? AND day_of_week = ?').get(vetId, dow) as { id: string } | undefined;
      if (existing) {
        db.prepare(
          'UPDATE vet_availability SET start_time = ?, end_time = ?, slot_minutes = ?, is_active = ? WHERE id = ?'
        ).run(String(d.start_time || '09:00'), String(d.end_time || '17:00'), Number(d.slot_minutes || 30), d.is_active ? 1 : 0, existing.id);
      } else {
        db.prepare(
          'INSERT INTO vet_availability (id, vet_id, day_of_week, start_time, end_time, slot_minutes, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(generateId(), vetId, dow, String(d.start_time || '09:00'), String(d.end_time || '17:00'), Number(d.slot_minutes || 30), d.is_active ? 1 : 0);
      }
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  res.json({ ok: true });
});

app.post('/api/vet/time-off', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id!;
  const { off_date, reason } = req.body ?? {};
  if (!isValidDateStr(String(off_date))) return res.status(400).json({ error: 'Valid date is required.' });
  const id = generateId();
  db.prepare('INSERT OR REPLACE INTO vet_time_off (id, vet_id, off_date, reason) VALUES (?, ?, ?, ?)').run(id, vetId, off_date, String(reason ?? '').trim());
  res.status(201).json({ id });
});

app.delete('/api/vet/time-off/:id', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  db.prepare('DELETE FROM vet_time_off WHERE id = ? AND vet_id = ?').run(req.params.id, req.user!.vet_id!);
  res.json({ ok: true });
});

app.patch('/api/vet/profile', requireAuth, requireRole('vet'), (req: AuthedRequest, res: Response) => {
  const vetId = req.user!.vet_id!;
  const demo = req.user!.is_demo;
  const { full_name, bio, qualifications, specialization, photo_url } = req.body ?? {};
  const cleanName = typeof full_name === 'string' && full_name.trim().length >= 2 ? full_name.trim() : null;
  if (cleanName) {
    db.prepare(
      `UPDATE veterinarians SET full_name = ?, bio = ?, qualifications = ?, specialization = ?, photo_url = ?, updated_at = datetime('now')
       WHERE id = ? AND is_demo = ?`
    ).run(cleanName, String(bio ?? '').trim(), String(qualifications ?? '').trim(), String(specialization ?? '').trim(), String(photo_url ?? '').trim(), vetId, demo);
    db.prepare('UPDATE profiles SET full_name = ?, updated_at = datetime(\'now\') WHERE id = ?').run(cleanName, req.user!.id);
  } else {
    db.prepare(
      `UPDATE veterinarians SET bio = ?, qualifications = ?, specialization = ?, photo_url = ?, updated_at = datetime('now')
       WHERE id = ? AND is_demo = ?`
    ).run(String(bio ?? '').trim(), String(qualifications ?? '').trim(), String(specialization ?? '').trim(), String(photo_url ?? '').trim(), vetId, demo);
  }
  if (photo_url) {
    db.prepare('UPDATE profiles SET avatar_url = ? WHERE id = ?').run(String(photo_url).trim(), req.user!.id);
  }
  const vetProfile = db.prepare('SELECT * FROM veterinarians WHERE id = ?').get(vetId);
  res.json({ vetProfile });
});

// ---------------- ADMINISTRATOR ROUTES ----------------

app.get('/api/admin/overview', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM profiles WHERE is_demo = ?').get(demo) as { c: number }).c;
  const totalPets = (db.prepare('SELECT COUNT(*) as c FROM pets WHERE is_demo = ?').get(demo) as { c: number }).c;
  const totalVets = (db.prepare('SELECT COUNT(*) as c FROM veterinarians WHERE is_demo = ? AND is_active = 1').get(demo) as { c: number }).c;
  const totalAppointments = (db.prepare('SELECT COUNT(*) as c FROM appointments WHERE is_demo = ?').get(demo) as { c: number }).c;
  const pendingAppointments = (db.prepare("SELECT COUNT(*) as c FROM appointments WHERE is_demo = ? AND status = 'pending'").get(demo) as { c: number }).c;
  const completedAppointments = (db.prepare("SELECT COUNT(*) as c FROM appointments WHERE is_demo = ? AND status = 'completed'").get(demo) as { c: number }).c;

  const byStatus = db.prepare(
    `SELECT status, COUNT(*) as count FROM appointments WHERE is_demo = ? GROUP BY status`
  ).all(demo);

  const byService = db.prepare(
    `SELECT s.name as service, COUNT(a.id) as count
     FROM services s
     LEFT JOIN appointments a ON a.service_id = s.id AND a.is_demo = ?
     WHERE s.is_demo = ?
     GROUP BY s.id
     ORDER BY count DESC`
  ).all(demo, demo);

  const overTime = db.prepare(
    `SELECT appointment_date as date, COUNT(*) as appointments
     FROM appointments WHERE is_demo = ?
     GROUP BY appointment_date
     ORDER BY appointment_date ASC LIMIT 21`
  ).all(demo);

  const recentActivity = db.prepare(
    'SELECT * FROM activity_log WHERE is_demo = ? ORDER BY created_at DESC LIMIT 12'
  ).all(demo);

  res.json({
    stats: {
      totalUsers,
      totalPets,
      totalVets,
      totalAppointments,
      pendingAppointments,
      completedAppointments,
    },
    charts: { byStatus, byService, overTime },
    recentActivity,
  });
});

// Admin Users (and secure creation of Vets / Admins strictly within matching is_demo scope)
app.get('/api/admin/users', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const rows = db.prepare(
    'SELECT id, email, full_name, phone, avatar_url, role, is_demo, is_active, created_at FROM profiles WHERE is_demo = ? ORDER BY created_at DESC'
  ).all(req.user!.is_demo);
  res.json({ users: rows });
});

app.post('/api/admin/users', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { full_name, email, phone, password, role, specialization, experience_years, qualifications, consultation_fee } = req.body ?? {};
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanName = String(full_name ?? '').trim();

  if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Valid name and email are required.' });
  }
  if (!['owner', 'vet', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Role must be owner, vet, or admin.' });
  }
  // Demo admin is strictly confined to demo domain & demo cap
  if (demo === 1 && !cleanEmail.endsWith('.invalid')) {
    return res.status(403).json({ error: 'Demo administrators can only create sandbox users ending in .invalid.' });
  }
  const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(cleanEmail);
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const pass = typeof password === 'string' && password.length >= 8 ? password : crypto.randomBytes(12).toString('hex');
  const userId = generateId();

  db.exec('BEGIN TRANSACTION;');
  try {
    db.prepare(
      `INSERT INTO profiles (id, email, password_hash, full_name, phone, role, is_demo, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(userId, cleanEmail, hashPassword(pass), cleanName, String(phone ?? '').trim(), role, demo);

    if (role === 'vet') {
      const vetId = generateId();
      db.prepare(
        `INSERT INTO veterinarians (id, profile_id, full_name, specialization, experience_years, qualifications, bio, photo_url, is_sample_photo, consultation_fee, is_active, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, '', '', 0, ?, 1, ?)`
      ).run(
        vetId,
        userId,
        cleanName,
        String(specialization || 'General Veterinary Practice').trim(),
        Number(experience_years || 3),
        String(qualifications || 'DVM').trim(),
        Number(consultation_fee || 75),
        demo
      );
      for (const day of [1, 2, 3, 4, 5]) {
        db.prepare(
          `INSERT INTO vet_availability (id, vet_id, day_of_week, start_time, end_time, slot_minutes, is_active)
           VALUES (?, ?, ?, '09:00', '17:00', 30, 1)`
        ).run(generateId(), vetId, day);
      }
    }

    addActivityLog({ actorId: req.user!.id, actorName: req.user!.full_name, action: 'created_user', entityType: 'profile', entityId: userId, details: `Created ${role} account for ${cleanName}`, isDemo: demo });
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  const created = db.prepare('SELECT id, email, full_name, phone, role, is_demo, is_active, created_at FROM profiles WHERE id = ?').get(userId);
  res.status(201).json({ user: created });
});

app.patch('/api/admin/users/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const target = db.prepare('SELECT * FROM profiles WHERE id = ? AND is_demo = ?').get(req.params.id, demo) as AuthUser | undefined;
  if (!target) return res.status(404).json({ error: 'User not found.' });

  const { full_name, phone, role, is_active } = req.body ?? {};
  const nextRole = ['owner', 'vet', 'admin'].includes(role) ? role : target.role;
  // Prevent demo user from changing core demo login account roles
  if (demo === 1 && target.email.startsWith('demo-') && nextRole !== target.role) {
    return res.status(403).json({ error: 'Built-in demo login account roles cannot be altered.' });
  }
  const nextName = String(full_name ?? target.full_name).trim();
  const nextActive = is_active !== undefined ? (is_active ? 1 : 0) : target.is_active;
  db.prepare(
    `UPDATE profiles SET full_name = ?, phone = ?, role = ?, is_active = ?, updated_at = datetime('now')
     WHERE id = ? AND is_demo = ?`
  ).run(nextName, String(phone ?? target.phone).trim(), nextRole, nextActive, target.id, demo);

  if (nextRole === 'vet') {
    const linkedVet = db.prepare('SELECT id FROM veterinarians WHERE profile_id = ? AND is_demo = ?').get(target.id, demo) as { id: string } | undefined;
    if (linkedVet) {
      db.prepare(
        `UPDATE veterinarians SET full_name = ?, is_active = ?, updated_at = datetime('now') WHERE id = ? AND is_demo = ?`
      ).run(nextName, nextActive, linkedVet.id, demo);
    } else {
      const vetId = generateId();
      db.prepare(
        `INSERT INTO veterinarians (id, profile_id, full_name, specialization, experience_years, qualifications, bio, photo_url, is_sample_photo, consultation_fee, is_active, is_demo)
         VALUES (?, ?, ?, 'General Veterinary Practice', 3, 'DVM', '', '', 0, 75, ?, ?)`
      ).run(vetId, target.id, nextName, nextActive, demo);
      for (const day of [1, 2, 3, 4, 5]) {
        db.prepare(
          `INSERT INTO vet_availability (id, vet_id, day_of_week, start_time, end_time, slot_minutes, is_active)
           VALUES (?, ?, ?, '09:00', '17:00', 30, 1)`
        ).run(generateId(), vetId, day);
      }
    }
  }

  res.json({ ok: true });
});

app.delete('/api/admin/users/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  if (req.params.id === req.user!.id) {
    return res.status(400).json({ error: 'You cannot delete your own active session account.' });
  }
  const target = db.prepare('SELECT id, email FROM profiles WHERE id = ? AND is_demo = ?').get(req.params.id, demo) as { id: string; email: string } | undefined;
  if (!target) return res.status(404).json({ error: 'User not found.' });
  if (demo === 1 && target.email.startsWith('demo-')) {
    return res.status(403).json({ error: 'Core demo login accounts cannot be deleted.' });
  }
  db.prepare('DELETE FROM profiles WHERE id = ? AND is_demo = ?').run(req.params.id, demo);
  res.json({ ok: true });
});

// Admin Pets
app.get('/api/admin/pets', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const pets = db.prepare(
    `SELECT p.*, o.full_name as owner_name, o.email as owner_email
     FROM pets p JOIN profiles o ON o.id = p.owner_id
     WHERE p.is_demo = ? ORDER BY p.created_at DESC`
  ).all(req.user!.is_demo);
  res.json({ pets });
});

app.post('/api/admin/pets', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { owner_id, name, species, breed, date_of_birth, gender, weight_kg, medical_notes } = req.body ?? {};
  const owner = db.prepare('SELECT id FROM profiles WHERE id = ? AND is_demo = ?').get(owner_id, demo);
  if (!owner) return res.status(404).json({ error: 'Owner not found.' });
  const weight = Number(weight_kg);
  if (!name || !species || !isValidDateStr(String(date_of_birth)) || !Number.isFinite(weight) || weight <= 0) {
    return res.status(400).json({ error: 'Valid pet fields required.' });
  }
  const id = generateId();
  db.prepare(
    `INSERT INTO pets (id, owner_id, name, species, breed, date_of_birth, gender, weight_kg, medical_notes, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, owner_id, String(name).trim(), String(species).trim(), String(breed ?? '').trim(), date_of_birth, ['Male', 'Female', 'Unknown'].includes(gender) ? gender : 'Unknown', weight, String(medical_notes ?? '').trim(), demo);
  res.status(201).json({ id });
});

app.patch('/api/admin/pets/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { name, species, breed, date_of_birth, gender, weight_kg, medical_notes } = req.body ?? {};
  db.prepare(
    `UPDATE pets SET name = ?, species = ?, breed = ?, date_of_birth = ?, gender = ?, weight_kg = ?, medical_notes = ?, updated_at = datetime('now')
     WHERE id = ? AND is_demo = ?`
  ).run(String(name).trim(), String(species).trim(), String(breed ?? '').trim(), date_of_birth, gender, Number(weight_kg), String(medical_notes ?? '').trim(), req.params.id, demo);
  res.json({ ok: true });
});

app.delete('/api/admin/pets/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  db.prepare('DELETE FROM pets WHERE id = ? AND is_demo = ?').run(req.params.id, req.user!.is_demo);
  res.json({ ok: true });
});

// Admin Veterinarians
app.get('/api/admin/veterinarians', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const vets = db.prepare('SELECT * FROM veterinarians WHERE is_demo = ? ORDER BY full_name ASC').all(req.user!.is_demo);
  res.json({ veterinarians: vets });
});

app.patch('/api/admin/veterinarians/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const existing = db.prepare('SELECT id, profile_id FROM veterinarians WHERE id = ? AND is_demo = ?').get(req.params.id, demo) as { id: string; profile_id: string | null } | undefined;
  if (!existing) return res.status(404).json({ error: 'Veterinarian not found.' });

  const { full_name, specialization, experience_years, qualifications, bio, consultation_fee, is_active } = req.body ?? {};
  const cleanName = String(full_name ?? '').trim();
  if (cleanName.length < 2) return res.status(400).json({ error: 'Veterinarian full name is required.' });
  const nextActive = is_active ? 1 : 0;

  db.prepare(
    `UPDATE veterinarians SET full_name = ?, specialization = ?, experience_years = ?, qualifications = ?, bio = ?, consultation_fee = ?, is_active = ?, updated_at = datetime('now')
     WHERE id = ? AND is_demo = ?`
  ).run(
    cleanName,
    String(specialization ?? '').trim(),
    Number(experience_years),
    String(qualifications ?? '').trim(),
    String(bio ?? '').trim(),
    Number(consultation_fee),
    nextActive,
    req.params.id,
    demo
  );

  if (existing.profile_id) {
    db.prepare(
      `UPDATE profiles SET full_name = ?, is_active = ?, updated_at = datetime('now') WHERE id = ? AND is_demo = ?`
    ).run(cleanName, nextActive, existing.profile_id, demo);
  }

  res.json({ ok: true });
});

app.delete('/api/admin/veterinarians/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const hasAppts = db.prepare('SELECT id FROM appointments WHERE vet_id = ? AND is_demo = ? LIMIT 1').get(req.params.id, demo);
  if (hasAppts) {
    // Soft-deactivate to preserve appointment & medical history
    db.prepare('UPDATE veterinarians SET is_active = 0 WHERE id = ? AND is_demo = ?').run(req.params.id, demo);
    return res.json({ ok: true, softDeactivated: true, message: 'Veterinarian has past appointments and was deactivated instead of deleted to preserve clinical history.' });
  }
  db.prepare('DELETE FROM veterinarians WHERE id = ? AND is_demo = ?').run(req.params.id, demo);
  res.json({ ok: true, softDeactivated: false });
});

// Admin Appointments
app.get('/api/admin/appointments', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const appointments = db.prepare(
    `SELECT a.*, p.name as pet_name, o.full_name as owner_name, v.full_name as vet_name, s.name as service_name
     FROM appointments a
     JOIN pets p ON p.id = a.pet_id
     JOIN profiles o ON o.id = a.owner_id
     JOIN veterinarians v ON v.id = a.vet_id
     JOIN services s ON s.id = a.service_id
     WHERE a.is_demo = ?
     ORDER BY a.appointment_date DESC, a.start_time DESC`
  ).all(req.user!.is_demo);
  res.json({ appointments });
});

app.patch('/api/admin/appointments/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { vet_id, status, cancelled_reason } = req.body ?? {};
  const existing = db.prepare('SELECT * FROM appointments WHERE id = ? AND is_demo = ?').get(req.params.id, demo) as { id: string; owner_id: string; vet_id: string; status: string } | undefined;
  if (!existing) return res.status(404).json({ error: 'Appointment not found.' });
  const nextStatus = ['pending', 'confirmed', 'completed', 'cancelled'].includes(status) ? status : existing.status;
  const nextVet = vet_id || existing.vet_id;

  try {
    db.prepare(
      `UPDATE appointments SET vet_id = ?, status = ?, cancelled_reason = ?, updated_at = datetime('now')
       WHERE id = ? AND is_demo = ?`
    ).run(nextVet, nextStatus, nextStatus === 'cancelled' ? String(cancelled_reason ?? 'Cancelled by admin') : '', existing.id, demo);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Target veterinarian already has a booking at that date and time.' });
    }
    throw err;
  }

  addActivityLog({ actorId: req.user!.id, actorName: req.user!.full_name, action: 'updated', entityType: 'appointment', entityId: existing.id, details: `Updated appointment status to ${nextStatus}`, isDemo: demo });
  res.json({ ok: true });
});

app.delete('/api/admin/appointments/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  db.prepare('DELETE FROM appointments WHERE id = ? AND is_demo = ?').run(req.params.id, req.user!.is_demo);
  res.json({ ok: true });
});

// Admin Services
app.get('/api/admin/services', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const services = db.prepare('SELECT * FROM services WHERE is_demo = ? ORDER BY name ASC').all(req.user!.is_demo);
  res.json({ services });
});

app.post('/api/admin/services', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { name, short_description, full_description, what_to_expect, prep_tips, price_min, price_max, duration_minutes, icon_name } = req.body ?? {};
  if (!name || !short_description) return res.status(400).json({ error: 'Service name and short description are required.' });
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + crypto.randomBytes(2).toString('hex');
  const id = generateId();
  db.prepare(
    `INSERT INTO services (id, slug, name, short_description, full_description, what_to_expect, prep_tips, price_min, price_max, duration_minutes, icon_name, is_active, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    id,
    slug,
    String(name).trim(),
    String(short_description).trim(),
    String(full_description || short_description).trim(),
    String(what_to_expect || 'Comprehensive examination by a licensed PetNova clinician.').trim(),
    String(prep_tips || 'Bring prior medical records if available.').trim(),
    Number(price_min || 50),
    Number(price_max || 100),
    Number(duration_minutes || 30),
    String(icon_name || 'Stethoscope'),
    demo
  );
  res.status(201).json({ id });
});

app.patch('/api/admin/services/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { name, short_description, full_description, price_min, price_max, duration_minutes, is_active } = req.body ?? {};
  db.prepare(
    `UPDATE services SET name = ?, short_description = ?, full_description = ?, price_min = ?, price_max = ?, duration_minutes = ?, is_active = ?
     WHERE id = ? AND is_demo = ?`
  ).run(String(name).trim(), String(short_description).trim(), String(full_description ?? short_description).trim(), Number(price_min), Number(price_max), Number(duration_minutes), is_active ? 1 : 0, req.params.id, demo);
  res.json({ ok: true });
});

app.delete('/api/admin/services/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const hasAppts = db.prepare('SELECT id FROM appointments WHERE service_id = ? AND is_demo = ? LIMIT 1').get(req.params.id, demo);
  if (hasAppts) {
    db.prepare('UPDATE services SET is_active = 0 WHERE id = ? AND is_demo = ?').run(req.params.id, demo);
    return res.json({ ok: true, softDeactivated: true, message: 'Service has existing appointment history and was deactivated instead of deleted.' });
  }
  db.prepare('DELETE FROM services WHERE id = ? AND is_demo = ?').run(req.params.id, demo);
  res.json({ ok: true, softDeactivated: false });
});

// Admin Medical Records
app.get('/api/admin/medical-records', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const records = db.prepare(
    `SELECT mr.*, p.name as pet_name, o.full_name as owner_name, v.full_name as vet_name
     FROM medical_records mr
     JOIN pets p ON p.id = mr.pet_id
     JOIN profiles o ON o.id = p.owner_id
     JOIN veterinarians v ON v.id = mr.vet_id
     WHERE mr.is_demo = ? ORDER BY mr.visit_date DESC`
  ).all(req.user!.is_demo);
  res.json({ records });
});

app.delete('/api/admin/medical-records/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  db.prepare('DELETE FROM medical_records WHERE id = ? AND is_demo = ?').run(req.params.id, req.user!.is_demo);
  res.json({ ok: true });
});

// Admin Contact Messages
app.get('/api/admin/contact-messages', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const messages = db.prepare('SELECT * FROM contact_messages WHERE is_demo = ? ORDER BY created_at DESC').all(req.user!.is_demo);
  res.json({ messages });
});

app.patch('/api/admin/contact-messages/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const { status } = req.body ?? {};
  if (!['new', 'in_review', 'resolved'].includes(status)) return res.status(400).json({ error: 'Invalid status.' });
  db.prepare('UPDATE contact_messages SET status = ? WHERE id = ? AND is_demo = ?').run(status, req.params.id, req.user!.is_demo);
  res.json({ ok: true });
});

app.delete('/api/admin/contact-messages/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  db.prepare('DELETE FROM contact_messages WHERE id = ? AND is_demo = ?').run(req.params.id, req.user!.is_demo);
  res.json({ ok: true });
});

// Admin Hospital Settings
app.get('/api/admin/hospital-settings', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const settings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = ?').get(req.user!.is_demo);
  res.json({ settings });
});

app.put('/api/admin/hospital-settings', requireAuth, requireRole('admin'), (req: AuthedRequest, res: Response) => {
  const demo = req.user!.is_demo;
  const { hospital_name, tagline, address, phone, emergency_phone, email, opening_hours, cancellation_window_hours } = req.body ?? {};
  db.prepare(
    `UPDATE hospital_settings
     SET hospital_name = ?, tagline = ?, address = ?, phone = ?, emergency_phone = ?, email = ?, opening_hours = ?, cancellation_window_hours = ?, updated_at = datetime('now')
     WHERE is_demo = ?`
  ).run(
    String(hospital_name).trim(),
    String(tagline).trim(),
    String(address).trim(),
    String(phone).trim(),
    String(emergency_phone).trim(),
    String(email).trim(),
    String(opening_hours).trim(),
    Math.max(0, Number(cancellation_window_hours ?? 2)),
    demo
  );
  const settings = db.prepare('SELECT * FROM hospital_settings WHERE is_demo = ?').get(demo);
  res.json({ settings });
});

// ---------------- SERVER START & VITE / STATIC SERVING ----------------

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PetNova server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
