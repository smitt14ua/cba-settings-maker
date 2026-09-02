# Stage 1: build frontend
FROM --platform=$BUILDPLATFORM node:22-slim AS builder
WORKDIR /workspace/app
COPY app/package*.json ./
COPY app/packages ./packages
RUN npm ci
COPY app/ ./
RUN npm run build

# Stage 2: runtime
FROM --platform=$BUILDPLATFORM node:22-slim

WORKDIR /workspace/app

COPY app/package*.json ./
COPY app/packages ./packages
RUN npm ci
COPY app/src ./src
COPY --from=builder /workspace/app/dist ./dist
COPY resources/cba /workspace/resources/cba

EXPOSE 3000
CMD ["npm", "start"]
