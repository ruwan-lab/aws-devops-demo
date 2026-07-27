# ==============================================================================
# Stage 1 — Build Stage
# ==============================================================================
# Installs ALL dependencies (including devDependencies) and copies the full
# source tree so that any build steps (e.g. transpilation, asset bundling)
# can run here without bloating the final image.
# ==============================================================================

FROM node:22-alpine AS builder

# Create a non-root user early so we can use it in the builder stage too
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app

# --- Dependency installation ------------------------------------------------
# Copy package manifests separately to leverage Docker layer caching.
# When package.json / package-lock.json haven't changed, the `npm ci` layer
# is reused from cache — making rebuilds nearly instant.

COPY package*.json ./

# Install all dependencies (including dev) in the builder stage.
# We use --ignore-scripts for a deterministic, smaller install surface.
RUN npm ci --ignore-scripts

# --- Source copy -------------------------------------------------------------
# Copy the rest of the application source. Placed AFTER the dependency layer
# so source-only changes don't invalidate the npm cache layer.

COPY . .

# ==============================================================================
# Stage 2 — Production Stage
# ==============================================================================
# A clean, minimal runtime image. Contains only production dependencies and
# the application source. No devDependencies, no build toolchain.

FROM node:22-alpine

# Security: create the same non-root user as in the builder stage
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

WORKDIR /app

# --- Production dependencies ------------------------------------------------
# Copy only the production node_modules from the builder.
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copy package manifests for reference
COPY --from=builder --chown=nodejs:nodejs /app/package*.json ./

# Copy application source
COPY --from=builder --chown=nodejs:nodejs /app/src ./src

# --- Runtime directories ----------------------------------------------------
# Create writable directories for data persistence and logs, owned by nodejs.
RUN mkdir -p /app/data /app/logs && \
    chown -R nodejs:nodejs /app/data /app/logs

# --- Environment ------------------------------------------------------------
# Set NODE_ENV to production. The app respects this flag (no stack traces in
# error responses, combined morgan format, etc.).
ENV NODE_ENV=production
ENV PORT=3000

# --- Drop privileges --------------------------------------------------------
# Run as the non-root nodejs user after all file-system setup is complete.
USER nodejs

# --- Health check -----------------------------------------------------------
# Docker uses this to decide whether the container is healthy. It polls the
# health endpoint every 30 seconds and marks the container unhealthy after
# 3 consecutive failures.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# --- Expose and start -------------------------------------------------------
EXPOSE 3000

CMD ["node", "src/server.js"]
