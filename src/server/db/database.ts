import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { config, ensureStorageDirectories } from '../config';
import { INITIAL_PHRASE_BANK } from './seed_phrases';
import { DEFAULT_SCORING_WEIGHTS } from '../rules/astrology_rules';

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;
  ensureStorageDirectories();
  fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
  const db = new Database(config.databasePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  initSchema(db);
  seedInitialData(db);
  dbInstance = db;
  return db;
}

export function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'editor')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_login TEXT
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS locations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      state TEXT NOT NULL,
      country TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      elevation REAL NOT NULL DEFAULT 0,
      timezone TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS daily_astronomy (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      location_id TEXT NOT NULL REFERENCES locations(id),
      calculation_backend TEXT NOT NULL,
      ephemeris_version TEXT NOT NULL,
      ayanamsa REAL NOT NULL,
      node_mode TEXT NOT NULL,
      calculation_metadata TEXT NOT NULL,
      astronomy_data TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(date, location_id, node_mode)
    );

    CREATE TABLE IF NOT EXISTS daily_content (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      location_id TEXT NOT NULL REFERENCES locations(id),
      content_type TEXT NOT NULL CHECK(content_type IN ('panchang', 'rashifal', 'numerology', 'article')),
      zodiac_or_number TEXT NOT NULL,
      language TEXT NOT NULL CHECK(language IN ('hi', 'en')),
      title TEXT NOT NULL,
      script TEXT NOT NULL,
      captions_json TEXT NOT NULL DEFAULT '{}',
      article_json TEXT NOT NULL DEFAULT '{}',
      content_hash TEXT NOT NULL,
      ruleset_version TEXT NOT NULL,
      generation_manifest TEXT NOT NULL,
      approval_status TEXT NOT NULL DEFAULT 'draft' CHECK(approval_status IN ('draft', 'approved', 'published', 'rejected')),
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(date, location_id, content_type, zodiac_or_number, language)
    );

    CREATE TABLE IF NOT EXISTS content_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content_id INTEGER NOT NULL REFERENCES daily_content(id) ON DELETE CASCADE,
      version INTEGER NOT NULL,
      script TEXT NOT NULL,
      edited_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS phrases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phrase_key TEXT NOT NULL UNIQUE,
      language TEXT NOT NULL CHECK(language IN ('hi', 'en')),
      category TEXT NOT NULL,
      sentiment TEXT NOT NULL CHECK(sentiment IN ('positive', 'neutral', 'cautious')),
      planet TEXT,
      house INTEGER,
      text TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      cooldown_days INTEGER NOT NULL DEFAULT 14,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS phrase_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phrase_id INTEGER NOT NULL REFERENCES phrases(id) ON DELETE CASCADE,
      phrase_hash TEXT NOT NULL,
      content_id INTEGER REFERENCES daily_content(id) ON DELETE SET NULL,
      platform TEXT NOT NULL DEFAULT 'script',
      used_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prediction_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      prediction_fingerprint TEXT NOT NULL,
      hook_fingerprint TEXT NOT NULL,
      cta_fingerprint TEXT NOT NULL,
      remedy_fingerprint TEXT NOT NULL,
      template_id TEXT NOT NULL,
      content_id INTEGER REFERENCES daily_content(id) ON DELETE CASCADE,
      used_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS render_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id TEXT NOT NULL UNIQUE,
      job_type TEXT NOT NULL DEFAULT 'video_render',
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'QUEUED', 'RUNNING', 'RETRYING', 'COMPLETED', 'FAILED', 'CANCELLED')),
      progress INTEGER NOT NULL DEFAULT 0,
      format TEXT NOT NULL DEFAULT 'vertical',
      theme TEXT NOT NULL DEFAULT 'Royal Saffron',
      input_manifest TEXT NOT NULL,
      output_path TEXT,
      validation_report TEXT,
      error_message TEXT,
      retry_count INTEGER NOT NULL DEFAULT 0,
      started_at TEXT,
      completed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      asset_type TEXT NOT NULL,
      title TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_hash TEXT NOT NULL,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_id TEXT,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS social_accounts (
      platform TEXT PRIMARY KEY CHECK(platform IN ('youtube', 'instagram', 'facebook', 'twitter')),
      account_label TEXT NOT NULL DEFAULT '',
      is_enabled INTEGER NOT NULL DEFAULT 0,
      encrypted_credentials TEXT NOT NULL DEFAULT '{}',
      masked_hint TEXT NOT NULL DEFAULT '',
      daily_cap INTEGER NOT NULL DEFAULT 6,
      min_interval_minutes INTEGER NOT NULL DEFAULT 45,
      default_format TEXT NOT NULL DEFAULT 'vertical',
      tos_compliance_ack INTEGER NOT NULL DEFAULT 1,
      last_verified_at TEXT,
      last_error TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS social_publish_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id TEXT NOT NULL,
      platform TEXT NOT NULL CHECK(platform IN ('youtube', 'instagram', 'facebook', 'twitter')),
      content_type TEXT NOT NULL,
      zodiac_or_number TEXT NOT NULL,
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      hashtags TEXT NOT NULL DEFAULT '',
      media_path TEXT NOT NULL,
      format TEXT NOT NULL DEFAULT 'vertical',
      scheduled_for_utc TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK(status IN ('SCHEDULED', 'UPLOADING', 'PUBLISHED', 'FAILED', 'CANCELLED', 'SKIPPED_CAP')),
      remote_post_id TEXT,
      remote_url TEXT,
      error_message TEXT,
      attempts INTEGER NOT NULL DEFAULT 0,
      published_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_daily_content_lookup ON daily_content(date, location_id, content_type);
    CREATE INDEX IF NOT EXISTS idx_phrase_history_phrase_used ON phrase_history(phrase_id, used_at);
    CREATE INDEX IF NOT EXISTS idx_render_jobs_status ON render_jobs(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_social_queue_due ON social_publish_queue(status, scheduled_for_utc);
    CREATE INDEX IF NOT EXISTS idx_social_queue_platform_pub ON social_publish_queue(platform, published_at);
  `);
}

function seedInitialData(db: Database.Database): void {
  // 1. Default Locations (Ludhiana primary default)
  const locCount = db.prepare('SELECT COUNT(*) as c FROM locations').get() as { c: number };
  if (locCount.c === 0) {
    const insertLoc = db.prepare(`
      INSERT INTO locations (id, name, state, country, latitude, longitude, elevation, timezone, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const locs = [
      ['ludhiana-in', 'Ludhiana', 'Punjab', 'India', 30.900965, 75.857277, 247, 'Asia/Kolkata', 1],
      ['new-delhi-in', 'New Delhi', 'Delhi', 'India', 28.613939, 77.209021, 216, 'Asia/Kolkata', 0],
      ['varanasi-in', 'Varanasi', 'Uttar Pradesh', 'India', 25.317645, 82.973914, 81, 'Asia/Kolkata', 0],
      ['mumbai-in', 'Mumbai', 'Maharashtra', 'India', 19.075984, 72.877656, 14, 'Asia/Kolkata', 0],
      ['jaipur-in', 'Jaipur', 'Rajasthan', 'India', 26.912434, 75.787271, 431, 'Asia/Kolkata', 0],
      ['bengaluru-in', 'Bengaluru', 'Karnataka', 'India', 12.971599, 77.594563, 920, 'Asia/Kolkata', 0],
      ['london-uk', 'London', 'England', 'United Kingdom', 51.507351, -0.127758, 11, 'Europe/London', 0],
      ['new-york-us', 'New York', 'New York', 'United States', 40.712775, -74.005973, 10, 'America/New_York', 0],
    ];
    for (const l of locs) insertLoc.run(...l);
  }

  // 2. Default App Settings
  const insertSetting = db.prepare(`INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)`);
  const defaultSettings: Record<string, unknown> = {
    brand: {
      name: 'Dashamarg',
      website: 'https://dashamarg.com',
      tagline: 'Vedic Astronomy & Daily Content Studio',
      defaultLanguage: 'hi',
      logoAssetId: null,
      watermarkEnabled: true,
      watermarkPosition: 'top_right',
      watermarkOpacity: 0.85,
      watermarkScale: 'medium',
      frameStyle: 'temple_toran',
    },
    astronomy: {
      ayanamsa: 'LAHIRI',
      nodeMode: 'true',
      defaultLocationId: 'ludhiana-in',
      timezone: 'Asia/Kolkata',
    },
    video: {
      defaultFormat: 'vertical',
      defaultTheme: 'Vedic Broadcast Reel',
      defaultAnimation: 'cinematic',
      fps: 30,
      bitrate: '4M',
      slideDurationSec: 4,
      subtitlesEnabled: true,
    },
    videoDesign: {
      defaultTemplateId: 'vedic_broadcast_reel',
      defaultVerticalTemplateId: 'vedic_broadcast_reel',
      defaultAnimationId: 'cinematic',
      currentTemplateId: 'vedic_broadcast_reel',
      currentAnimationId: 'cinematic',
      presenterEnabled: true,
      presenterAssetId: null,
      ctaTagline: 'अपने दिन को सकारात्मक बनाएं... सही जानकारी के साथ!',
      ctaSubscribeLabel: 'SUBSCRIBE',
      ctaSubscribeSub: 'for Daily Horoscope',
      showSubscribeCta: true,
    },
    voice: {
      provider: 'edge_neural_swara',
      speed: 1.0,
      pitch: 0,
      volume: 1.0,
      pronunciationDictionary: {
        'दशमार्ग': 'दश-मार्ग',
        'राहुकाल': 'राहु-काल',
        'अभिजीत': 'अभि-जीत',
        'पंचांग': 'पंचांग',
      },
    },
    automation: {
      enabled: false,
      scheduleTimeLocal: '05:30',
      timezone: 'Asia/Kolkata',
      autoApprove: true,
      autoGenerateVideos: true,
      autoScheduleSocial: false,
      autoExportZip: true,
      retentionDays: 30,
      enabledTypes: ['panchang', 'rashifal', 'numerology', 'captions', 'articles'],
    },
    uniqueness: {
      defaultCooldownDays: 14,
      similarityWarnThreshold: 0.45,
      protectApprovedFromOverwrite: true,
    },
    scoringWeights: DEFAULT_SCORING_WEIGHTS,
  };
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, JSON.stringify(v));
  }

  // 3. Phrase Bank Seed (non-destructive INSERT OR IGNORE so expanded banks apply cleanly)
  const insertPhrase = db.prepare(`
    INSERT OR IGNORE INTO phrases (phrase_key, language, category, sentiment, planet, house, text, tags, cooldown_days, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const tx = db.transaction(() => {
    for (const p of INITIAL_PHRASE_BANK) {
      insertPhrase.run(
        p.phraseKey,
        p.language,
        p.category,
        p.sentiment,
        p.planet,
        p.house,
        p.text,
        JSON.stringify(p.tags),
        p.cooldownDays
      );
    }
  });
  tx();
}
