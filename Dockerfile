FROM node:22-alpine AS build
WORKDIR /site
COPY package*.json ./
RUN npm install --no-audit --no-fund
COPY tsconfig.json index.html vite.config.mjs ./
COPY src/ src/
COPY public/ public/
RUN npm run build
FROM nginxinc/nginx-unprivileged:alpine
COPY --from=build /site/dist/ /usr/share/nginx/html/
