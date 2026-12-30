FROM node:24-alpine3.23

# Pull the latest security fixes for all Alpine packages.
RUN apk upgrade --no-cache

# Upgrade Undici in npm's bundled dependency tree.
RUN npm install -g undici@8.12.2 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/undici \
  && cp -r /usr/local/lib/node_modules/undici /usr/local/lib/node_modules/npm/node_modules/undici

# Upgrade brace-expansion in npm's bundled dependency tree.
RUN npm install -g brace-expansion@5.0.12 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/brace-expansion \
  && cp -r /usr/local/lib/node_modules/brace-expansion /usr/local/lib/node_modules/npm/node_modules/brace-expansion \
  && npm uninstall -g brace-expansion

# Upgrade ip-address in npm's bundled dependency tree.
RUN npm install -g ip-address@10.3.1 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/ip-address \
  && cp -r /usr/local/lib/node_modules/ip-address /usr/local/lib/node_modules/npm/node_modules/ip-address \
  && npm uninstall -g ip-address

# Upgrade http-cache-semantics in npm's bundled dependency tree.
RUN npm install -g http-cache-semantics@4.3.0 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/http-cache-semantics \
  && cp -r /usr/local/lib/node_modules/http-cache-semantics /usr/local/lib/node_modules/npm/node_modules/http-cache-semantics \
  && npm uninstall -g http-cache-semantics

# Patch tar after npm operations; npm's CLI is not compatible with tar 8.
RUN npm install -g tar@8.2.3 \
  && rm -rf /usr/local/lib/node_modules/npm/node_modules/tar \
  && cp -r /usr/local/lib/node_modules/tar /usr/local/lib/node_modules/npm/node_modules/tar \
  && npm uninstall -g tar

# Backport the promzard context-key fix until an upstream release is available.
COPY scripts/patch-promzard.mjs /tmp/patch-promzard.mjs
RUN node /tmp/patch-promzard.mjs \
  && rm /tmp/patch-promzard.mjs

COPY packages/core-components/docs-build /tmp
COPY scripts/serve-static.mjs /usr/local/bin/serve-static.mjs
RUN echo "Ok" > /tmp/design-system/health.html

CMD ["node", "/usr/local/bin/serve-static.mjs"]
