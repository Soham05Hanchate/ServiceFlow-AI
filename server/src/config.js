import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../.env') });
const projectRoot = path.resolve(here, '../..');
export const config = {
  port: Number(process.env.PORT || 5000),
  databasePath: process.env.DATABASE_PATH ? path.resolve(projectRoot, process.env.DATABASE_PATH) : path.resolve(here, '../database/serviceflow.db'),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173,http://127.0.0.1:5173',
  demoMode: process.env.DEMO_MODE !== 'false',
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b'
};
