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

function normalizeAllowedOrigin(value) {
  try {
    const rawValue = String(value || '').trim();
    if (!rawValue) return null;

    const url = new URL(rawValue);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function resolveAllowedOrigins(nodeEnv = NODE_ENV, clientUrl = process.env.CLIENT_URL) {
  const production = nodeEnv === 'production';

  if (production) {
    if (!clientUrl || !String(clientUrl).trim()) {
      throw new Error(
        'FATAL: CLIENT_URL environment variable must be set to a valid frontend origin in production.'
      );
    }

    const clientOrigin = normalizeAllowedOrigin(clientUrl);
    if (!clientOrigin) {
      throw new Error(
        'FATAL: CLIENT_URL must be a valid HTTP or HTTPS origin in production.'
      );
    }

    const hostname = new URL(clientOrigin).hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      throw new Error(
        'FATAL: CLIENT_URL must not use localhost or 127.0.0.1 in production.'
      );
    }

    return new Set([clientOrigin]);
  }

  const clientOrigin =
    normalizeAllowedOrigin(clientUrl) ||
    normalizeAllowedOrigin('http://localhost:5173');
  const developmentOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
  ];

  return new Set([clientOrigin, ...developmentOrigins].filter(Boolean));
}

const allowedOrigins = resolveAllowedOrigins();
const clientOrigin = allowedOrigins.values().next().value || 'http://localhost:5173';

export const env = {
  nodeEnv: NODE_ENV,
  isProd,
  port: Number(process.env.PORT) || 5000,
  clientUrl: clientOrigin,
  allowedOrigins,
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
