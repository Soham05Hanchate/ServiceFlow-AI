import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { db, now } from '../database/db.js';
import { config } from '../config.js';

const scrypt = promisify(scryptCallback);
const SESSION_HOURS = 12;
const hashToken = token => createHash('sha256').update(token).digest('hex');

export async function initializeAdmin() {
  const existing = db.prepare('SELECT id FROM admin_users LIMIT 1').get();
  if (existing) return;
  if (!config.adminEmail || !config.adminPassword) {
    if (process.env.NODE_ENV === 'production') throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before starting in production.');
    return;
  }
  if (config.adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(config.adminPassword, salt, 64);
  db.prepare('INSERT INTO admin_users(email,password_hash,created_at) VALUES(?,?,?)')
    .run(config.adminEmail.trim().toLowerCase(), `${salt}:${derived.toString('hex')}`, now());
}

export async function login(email, password) {
  const user = db.prepare('SELECT * FROM admin_users WHERE email=?').get(email.trim().toLowerCase());
  const saved = user?.password_hash || `${'0'.repeat(32)}:${'0'.repeat(128)}`;
  const [salt, expectedHex] = saved.split(':');
  const actual = await scrypt(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (!user || expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  const token = randomBytes(32).toString('base64url');
  const created = now();
  const expires = new Date(Date.now() + SESSION_HOURS * 3600000).toISOString();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').run(created);
  db.prepare('INSERT INTO admin_sessions(user_id,token_hash,expires_at,created_at) VALUES(?,?,?,?)')
    .run(user.id, hashToken(token), expires, created);
  return { token, user: { id: user.id, email: user.email }, expiresAt: expires };
}

export function createDemoSession() {
  const user = db.prepare('SELECT id,email FROM admin_users ORDER BY id LIMIT 1').get();
  if (!user) return null;
  const token = `demo_${randomBytes(32).toString('base64url')}`;
  const created = now();
  const expires = new Date(Date.now() + SESSION_HOURS * 3600000).toISOString();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').run(created);
  db.prepare('INSERT INTO admin_sessions(user_id,token_hash,expires_at,created_at) VALUES(?,?,?,?)')
    .run(user.id, hashToken(token), expires, created);
  return { token, user: { id: user.id, email: 'demo@serviceflow.local', demo: true }, expiresAt: expires };
}

export function findSession(token) {
  if (!token) return null;
  const row = db.prepare(`SELECT u.id,u.email,s.expires_at FROM admin_sessions s
    JOIN admin_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`)
    .get(hashToken(token), now());
  return row ? { id: row.id, email: row.email, expiresAt: row.expires_at, isDemo: token.startsWith('demo_') } : null;
}

export function logout(token) {
  if (token) db.prepare('DELETE FROM admin_sessions WHERE token_hash=?').run(hashToken(token));
}
