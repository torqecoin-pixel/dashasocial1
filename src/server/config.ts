import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface AppConfig {
  port: number;
  nodeEnv: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  accessTokenTtlSec: number;
  refreshTokenTtlDays: number;
  databasePath: string;
  storageDir: string;
  generatedDir: string;
  previewsDir: string;
  exportsDir: string;
  temporaryDir: string;
  audioDir: string;
  creativesDir: string;
  brandingDir: string;
  backupsDir: string;
  defaultTimezone: string;
  defaultLocationId: string;
  rulesetVersion: string;
  allowedOrigins: string[];
  appUrl: string;
  socialEncryptionKey: string;
}

const rootDir = process.cwd();
const storageDir = path.resolve(rootDir, process.env.STORAGE_DIR || 'storage');

// Ephemeral in-memory fallback when env secrets are unset (never written to local files)
const ephemeralAccessSecret = crypto.randomBytes(32).toString('hex');
const ephemeralRefreshSecret = crypto.randomBytes(32).toString('hex');

function resolveInMemorySecret(envKey: string, ephemeralFallback: string): string {
  const fromEnv = process.env[envKey];
  if (fromEnv && fromEnv.length >= 16 && !fromEnv.startsWith('CHANGE_ME')) {
    return fromEnv;
  }
  return ephemeralFallback;
}

const jwtSecret = resolveInMemorySecret('JWT_SECRET', ephemeralAccessSecret);

export const config: AppConfig = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret,
  jwtRefreshSecret: resolveInMemorySecret('JWT_REFRESH_SECRET', ephemeralRefreshSecret),
  accessTokenTtlSec: 60 * 60, // 1 hour
  refreshTokenTtlDays: 7,
  databasePath: path.resolve(rootDir, process.env.DATABASE_PATH || 'storage/dashamarg.db'),
  storageDir,
  generatedDir: path.join(storageDir, 'generated'),
  previewsDir: path.join(storageDir, 'previews'),
  exportsDir: path.join(storageDir, 'exports'),
  temporaryDir: path.join(storageDir, 'temporary'),
  audioDir: path.join(storageDir, 'audio'),
  creativesDir: path.join(storageDir, 'generated', 'creatives'),
  brandingDir: path.join(storageDir, 'branding'),
  backupsDir: path.join(storageDir, 'backups'),
  defaultTimezone: process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
  defaultLocationId: process.env.DEFAULT_LOCATION_ID || 'ludhiana-in',
  rulesetVersion: 'dashamarg-vedic-v1.0.0',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  appUrl: (process.env.APP_URL || '').replace(/\/+$/, ''),
  socialEncryptionKey: resolveInMemorySecret('SOCIAL_CREDENTIALS_ENCRYPTION_KEY', jwtSecret),
};

export function ensureStorageDirectories(): void {
  const dirs = [
    config.storageDir,
    config.generatedDir,
    config.previewsDir,
    config.exportsDir,
    config.temporaryDir,
    config.audioDir,
    config.creativesDir,
    config.brandingDir,
    config.backupsDir,
  ];
  for (const dir of dirs) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
