FROM node:18-alpine AS base

RUN apk add --no-cache curl

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev --loglevel=error

COPY . .

EXPOSE 8080

CMD ["node", "app.js"]