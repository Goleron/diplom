# syntax=docker/dockerfile:1
FROM node:20-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY run-migrations.js run-seeds.js ./
COPY schema ./schema/
COPY seed ./seed/
# Сиды создают admin@pharmacy.local и тестовых пользователей (см. database/seed/)
CMD ["sh", "-c", "node run-migrations.js && node run-seeds.js"]
