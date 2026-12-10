FROM node:24-alpine3.23

# Pull the latest security fixes for all Alpine packages.
RUN apk upgrade --no-cache

# Upgrade Undici to 8.12.2 to fix known TLS-validation, redirect-cache, stream, and DoS vulnerabilities.
RUN npm install -g undici@8.12.2 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/undici \
  && cp -r /usr/local/lib/node_modules/undici /usr/local/lib/node_modules/npm/node_modules/undici

# Upgrade brace-expansion to fix CVE-2026-102278 (brace-expansion DoS vulnerability)
RUN npm install -g brace-expansion@5.0.11 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/brace-expansion \
  && cp -r /usr/local/lib/node_modules/brace-expansion /usr/local/lib/node_modules/npm/node_modules/brace-expansion \
  && npm uninstall -g brace-expansion

# Upgrade ip-address to fix CVE-2026-69192 (ip-address Inconsistent IP address parsing leads to Server-Side Request Forgery (SSRF))
RUN npm install -g ip-address@10.3.1 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/ip-address \
  && cp -r /usr/local/lib/node_modules/ip-address /usr/local/lib/node_modules/npm/node_modules/ip-address \
  && npm uninstall -g ip-address

# Upgrade http-cache-semantics to fix CVE-2026-93748 (Information Disclosure via max-stale directive)
RUN npm install -g http-cache-semantics@4.3.0 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/http-cache-semantics \
  && cp -r /usr/local/lib/node_modules/http-cache-semantics /usr/local/lib/node_modules/npm/node_modules/http-cache-semantics \
  && npm uninstall -g http-cache-semantics

# Install tar after npm operations because npm 11's CLI is not compatible with tar 8.
# Keep the patched npm bundle and avoid invoking npm at runtime.
RUN npm install -g tar@8.0.2 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/tar \
  && cp -r /usr/local/lib/node_modules/tar /usr/local/lib/node_modules/npm/node_modules/tar \
  && npm uninstall -g tar

COPY packages/core-components/docs-build /tmp
COPY scripts/serve-static.mjs /usr/local/bin/serve-static.mjs
RUN echo "Ok" > /tmp/design-system/health.html

CMD ["node", "/usr/local/bin/serve-static.mjs"]
