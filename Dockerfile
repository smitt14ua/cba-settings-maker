# Stage 1: build frontend
FROM --platform=$BUILDPLATFORM node:22-slim AS builder
WORKDIR /workspace/app
COPY app/package*.json ./
RUN npm ci
COPY app/ ./
RUN npm run build

# Stage 2: runtime
FROM --platform=linux/amd64 node:22-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Download latest HEMTT (linux-x64 bare binary)
RUN set -eux; \
    HEMTT_URL=$(curl -fsSL https://api.github.com/repos/BrettMayson/HEMTT/releases/latest \
      | grep '"browser_download_url"' \
      | grep 'linux-x64' \
      | grep -v '\.zip' \
      | sed 's/.*"browser_download_url": "\([^"]*\)".*/\1/'); \
    curl -fsSL "$HEMTT_URL" -o /usr/local/bin/hemtt; \
    chmod +x /usr/local/bin/hemtt; \
    hemtt --version || true

WORKDIR /workspace/app

COPY app/package*.json ./
RUN npm ci
COPY app/src ./src
COPY --from=builder /workspace/app/dist ./dist
COPY resources/cba /workspace/resources/cba

EXPOSE 3000
CMD ["npm", "start"]
