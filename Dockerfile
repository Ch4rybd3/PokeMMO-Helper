# PokeMMO Helper — single container: API + front-end + game data.
FROM node:26-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-alpine
ENV NODE_ENV=production \
    PORT=8787 \
    DB_FILE=/app/var/pmh.sqlite \
    ASSETS_DIR=/app/var/assets \
    TMP_DIR=/app/var/tmp \
    STATIC_DIR=/app/dist
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY server ./server
COPY scripts/import-dump.mjs ./scripts/import-dump.mjs
RUN mkdir -p /app/var && chown -R node:node /app/var
USER node
VOLUME /app/var
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8787/api/health || exit 1
CMD ["node", "server/index.mjs"]
