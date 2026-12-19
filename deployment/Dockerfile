FROM node:22-bookworm-slim

# System dependencies: FFmpeg, Noto Devanagari fonts for Hindi SVG/Sharp rendering, curl/wget for healthchecks
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    fonts-noto-core \
    fonts-noto-extra \
    ca-certificates \
    wget \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json bun.lock* package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

# Ensure persistent storage directories exist
RUN mkdir -p /app/storage/generated /app/storage/previews /app/storage/exports /app/storage/temporary /app/storage/audio /app/storage/backups /app/storage/voice_models

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ready || exit 1

CMD ["npm", "start"]
