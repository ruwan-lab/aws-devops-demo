# Stage 2 — Production Nginx image
# -----------------------------------------------------------------------------
# Minimal nginx:alpine image with our custom reverse-proxy config.
# No extra modules needed — server_tokens off handles version hiding.

FROM nginx:alpine

# Install wget for health checks (tiny, ~100 KB on Alpine)
RUN apk add --no-cache wget

# Remove the default config shipped with the image
RUN rm -f /etc/nginx/conf.d/default.conf /etc/nginx/nginx.conf

# Copy our custom nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Create cache and log directories with correct permissions for the nginx user
RUN mkdir -p /var/cache/nginx && \
    chown -R nginx:nginx /var/cache/nginx /var/log/nginx

# Drop to non-root user
USER nginx

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost/health || exit 1

CMD ["nginx", "-g", "daemon off;"]