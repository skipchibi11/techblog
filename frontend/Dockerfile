# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS dev

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
RUN chown node:node /app

USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci && mkdir -p .next

EXPOSE 3000

# ローカル開発用（ソースは compose.yaml でバインドマウントし、ホットリロードする）
# TODO: 本番用ステージ（next build + standalone 出力）は次フェーズで追加
CMD ["npm", "run", "dev"]
