FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3847
ENV HOST=0.0.0.0
ENV SERVE_DIST=1

EXPOSE 3847

CMD ["node", "server/index.js", "--serve-dist"]
