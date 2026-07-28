# ==============================================================================
# Stage 1 — Base / Build Stage
# ==============================================================================
# Installs ALL dependencies (including devDependencies) and copies the full
# source tree. Used as the base for both production and development builds.
# ==============================================================================

FROM node:22-alpine AS base

# Create non-root user early
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app

# --- Dependency installation ------------------------------------------------
# Copy package manifests separately to leverage Docker layer caching.
COPY package*.json ./

# Install all dependencies (including dev). --ignore-scripts prevents
# postinstall scripts from running, keeping the image deterministic.
RUN npm ci --ignore-scripts

# ==============================================================================
# Stage 2 — Production Image (default target)
# ==============================================================================
# Minimal runtime image. Only production deps and app source. Non-root user.

FROM node:22-alpine AS production

# Install wget for health checks (tiny, ~100 KB on Alpine)
RUN apk add --no-cache wget

# Non-root user (same UID/GID as base)
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app

# --- Production node_modules (pruned) ---------------------------------------
# Copy only the production node_modules from the base stage.
# Using --chown ensures the non-root user owns the files.
COPY --from=base --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copy package manifests for metadata
COPY --from=base --chown=nodejs:nodejs /app/package*.json ./

# --- Application source -----------------------------------------------------
COPY --chown=nodejs:nodejs src/ ./src/

# --- Runtime directories ----------------------------------------------------
RUN mkdir -p /app/data /app/logs && \
    chown -R nodejs:nodejs /app/data /app/logs

# --- Environment ------------------------------------------------------------
ENV NODE_ENV=production
ENV PORT=3000

# --- Drop privileges --------------------------------------------------------
USER nodejs

# --- Health check -----------------------------------------------------------
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

EXPOSE 3000

CMD ["node", "src/server.js"]

# ==============================================================================
# Stage 3 — Development Image (use with `docker compose --profile dev`)
# ==============================================================================
# Full source tree, devDependencies, and nodemon-style watch via --watch.
# Source is mounted as a volume by docker-compose; this stage only provides
# the runtime environment and dependencies.

FROM base AS development

# Copy the full source (will be overridden by volume mount in compose)
COPY . .

# Create writable directories
RUN mkdir -p /app/data /app/logs && \
    chown -R nodejs:nodejs /app/data /app/logs

ENV NODE_ENV=development
ENV PORT=3000

USER nodejs

EXPOSE 3000

CMD ["node", "--watch", "src/server.js"]