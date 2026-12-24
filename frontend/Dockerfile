# syntax=docker/dockerfile:1
# ---------- ローカル開発用 ----------
FROM node:24-bookworm-slim AS dev

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
RUN chown node:node /app

USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci && mkdir -p .next

EXPOSE 3000

# ローカル開発用（ソースは compose.yaml でバインドマウントし、ホットリロードする）
CMD ["npm", "run", "dev"]

# ---------- 本番ビルド ----------
FROM dev AS builder

COPY --chown=node:node . .
RUN npm run build

# ---------- 本番用（Cloud Run 想定。ADR 0005 参照） ----------
FROM node:24-bookworm-slim AS production

# API の接続先（API_INTERNAL_BASE_URL）は実行時の環境変数で渡す
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=8080

WORKDIR /app
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/static ./.next/static

USER node
EXPOSE 8080
CMD ["node", "server.js"]
