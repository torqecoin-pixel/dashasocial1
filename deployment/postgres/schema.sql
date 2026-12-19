-- Dashamarg Astrology Content Factory — PostgreSQL 16 Production Schema
-- Preserves all users, password hashes, phrase history, daily content, manifests, render jobs, media metadata, and audit logs.

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'editor')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  country TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  elevation DOUBLE PRECISION NOT NULL DEFAULT 0,
  timezone TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS daily_astronomy (
  id BIGSERIAL PRIMARY KEY,
  date DATE NOT NULL,
  location_id TEXT NOT NULL REFERENCES locations(id),
  calculation_backend TEXT NOT NULL,
  ephemeris_version TEXT NOT NULL,
  ayanamsa DOUBLE PRECISION NOT NULL,
  node_mode TEXT NOT NULL,
  calculation_metadata JSONB NOT NULL,
  astronomy_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (date, location_id, node_mode)
);

CREATE TABLE IF NOT EXISTS daily_content (
  id BIGSERIAL PRIMARY KEY,
  date DATE NOT NULL,
  location_id TEXT NOT NULL REFERENCES locations(id),
  content_type TEXT NOT NULL CHECK (content_type IN ('panchang', 'rashifal', 'numerology', 'article')),
  zodiac_or_number TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('hi', 'en')),
  title TEXT NOT NULL,
  script TEXT NOT NULL,
  captions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  article_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  content_hash TEXT NOT NULL,
  ruleset_version TEXT NOT NULL,
  generation_manifest JSONB NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'draft' CHECK (approval_status IN ('draft', 'approved', 'published', 'rejected')),
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (date, location_id, content_type, zodiac_or_number, language)
);

CREATE TABLE IF NOT EXISTS content_versions (
  id BIGSERIAL PRIMARY KEY,
  content_id BIGINT NOT NULL REFERENCES daily_content(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  script TEXT NOT NULL,
  edited_by BIGINT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS phrases (
  id BIGSERIAL PRIMARY KEY,
  phrase_key TEXT NOT NULL UNIQUE,
  language TEXT NOT NULL CHECK (language IN ('hi', 'en')),
  category TEXT NOT NULL,
  sentiment TEXT NOT NULL CHECK (sentiment IN ('positive', 'neutral', 'cautious')),
  planet TEXT,
  house INTEGER,
  text TEXT NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  cooldown_days INTEGER NOT NULL DEFAULT 14,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS phrase_history (
  id BIGSERIAL PRIMARY KEY,
  phrase_id BIGINT NOT NULL REFERENCES phrases(id) ON DELETE CASCADE,
  phrase_hash TEXT NOT NULL,
  content_id BIGINT REFERENCES daily_content(id) ON DELETE SET NULL,
  platform TEXT NOT NULL DEFAULT 'script',
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prediction_history (
  id BIGSERIAL PRIMARY KEY,
  prediction_fingerprint TEXT NOT NULL,
  hook_fingerprint TEXT NOT NULL,
  cta_fingerprint TEXT NOT NULL,
  remedy_fingerprint TEXT NOT NULL,
  template_id TEXT NOT NULL,
  content_id BIGINT REFERENCES daily_content(id) ON DELETE CASCADE,
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS render_jobs (
  id BIGSERIAL PRIMARY KEY,
  job_id TEXT NOT NULL UNIQUE,
  job_type TEXT NOT NULL DEFAULT 'video_render',
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'QUEUED', 'RUNNING', 'RETRYING', 'COMPLETED', 'FAILED', 'CANCELLED')),
  progress INTEGER NOT NULL DEFAULT 0,
  format TEXT NOT NULL DEFAULT 'vertical',
  theme TEXT NOT NULL DEFAULT 'Royal Saffron',
  input_manifest JSONB NOT NULL,
  output_path TEXT,
  validation_report JSONB,
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_assets (
  id BIGSERIAL PRIMARY KEY,
  asset_type TEXT NOT NULL,
  title TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_hash TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS social_accounts (
  platform TEXT PRIMARY KEY CHECK (platform IN ('youtube', 'instagram', 'facebook', 'twitter')),
  account_label TEXT NOT NULL DEFAULT '',
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  encrypted_credentials JSONB NOT NULL DEFAULT '{}'::jsonb,
  masked_hint TEXT NOT NULL DEFAULT '',
  daily_cap INTEGER NOT NULL DEFAULT 6,
  min_interval_minutes INTEGER NOT NULL DEFAULT 45,
  default_format TEXT NOT NULL DEFAULT 'vertical',
  tos_compliance_ack BOOLEAN NOT NULL DEFAULT TRUE,
  last_verified_at TIMESTAMPTZ,
  last_error TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS social_publish_queue (
  id BIGSERIAL PRIMARY KEY,
  job_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('youtube', 'instagram', 'facebook', 'twitter')),
  content_type TEXT NOT NULL,
  zodiac_or_number TEXT NOT NULL,
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  hashtags TEXT NOT NULL DEFAULT '',
  media_path TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'vertical',
  scheduled_for_utc TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'UPLOADING', 'PUBLISHED', 'FAILED', 'CANCELLED', 'SKIPPED_CAP')),
  remote_post_id TEXT,
  remote_url TEXT,
  error_message TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pg_daily_content_lookup ON daily_content (date, location_id, content_type);
CREATE INDEX IF NOT EXISTS idx_pg_phrase_history_used ON phrase_history (phrase_id, used_at DESC);
CREATE INDEX IF NOT EXISTS idx_pg_render_jobs_status ON render_jobs (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pg_audit_logs_created ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pg_social_queue_due ON social_publish_queue (status, scheduled_for_utc);
CREATE INDEX IF NOT EXISTS idx_pg_social_queue_platform_pub ON social_publish_queue (platform, published_at);

