# Tek başına çalışan üretim imajı: migration'ları uygular, sonra sunucuyu açar (scripts/start.js).
# Yerelde docker-compose.yml bu imajı `npm run dev` ile kullanır.
FROM node:22-alpine

# Prisma'nın sorgu motoru OpenSSL ister
RUN apk add --no-cache openssl

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

EXPOSE 5001

# Port, platformun verdiği $PORT değişkeninden okunur (yoksa 5001)
CMD ["npm", "start"]
