FROM node:22-alpine AS build
WORKDIR /site
RUN apk add --no-cache python3
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json index.html vite.config.mjs ./
COPY src/ src/
COPY scripts/runtime_assets.py scripts/java-assets.mjs scripts/
COPY server/tracing/pytrace.py server/tracing/
COPY public/ public/
RUN npm run build
FROM nginxinc/nginx-unprivileged:alpine
COPY --from=build /site/dist/ /usr/share/nginx/html/

