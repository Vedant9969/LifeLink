# ============================================================
# LifeLink Backend Service - Production Dockerfile
# Multi-stage lean, secure containerization
# ============================================================

# Stage 1: Build & Dependencies
FROM node:20-alpine AS dependencies
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Stage 2: Production Runtime
FROM node:20-alpine AS runner
WORKDIR /app

# Set production environment
ENV NODE_ENV=production
ENV PORT=5000

# Create non-root system user and group for security
RUN addgroup -g 1001 -S lifelink && \
    adduser -u 1001 -S lifelink -G lifelink

# Copy dependencies from dependencies stage
COPY --from=dependencies /app/node_modules ./node_modules
COPY package*.json ./

# Copy application source code
COPY src/ ./src/

# Set ownership to non-root user
RUN chown -R lifelink:lifelink /app

# Switch to non-root user
USER lifelink

# Expose HTTP & WebSocket port
EXPOSE 5000

# Health check probe
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/v1/health || exit 1

# Start LifeLink server
CMD ["node", "src/server.js"]
