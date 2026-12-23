import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env regardless of current working directory
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

// Require explicit JWT_SECRET in production; provide a safe dev warning otherwise
const jwtSecret = process.env.JWT_SECRET;
if (isProd && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error(
    'FATAL: JWT_SECRET environment variable must be set to at least 32 characters in production.'
  );
}

function normalizeGeminiModel(rawModel) {
  const cleaned = String(rawModel || '').trim().replace(/^models\//i, '');
  return cleaned || 'gemini-3.5-flash-lite';
}

export const env = {
  nodeEnv: NODE_ENV,
  isProd,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  appTimezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fridgelog',
  jwtSecret: jwtSecret || 'dev-only-fridgelog-secret-change-in-production-min-32-chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: normalizeGeminiModel(process.env.GEMINI_MODEL),
  openFoodFactsUserAgent:
    process.env.OPEN_FOOD_FACTS_USER_AGENT ||
    'FridgeLog/1.0 (https://github.com/fridgelog; student-portfolio-project)',
};
