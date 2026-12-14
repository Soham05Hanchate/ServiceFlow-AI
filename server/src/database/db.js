import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
export const db = new Database(config.databasePath);
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');
const schema = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql'), 'utf8');
db.exec(schema);
export const now = () => new Date().toISOString();
export function logActivity(action, description, bookingId = null) {
  db.prepare('INSERT INTO activity_logs (booking_id, action, description, created_at) VALUES (?, ?, ?, ?)').run(bookingId, action, description, now());
}
