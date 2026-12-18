# Clarity Express API (Claude / Anthropic). Optional container image — EC2 docs use git+npm.
FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.js ./
COPY public ./public
# Vite web UI is optional; Expo only needs the API. Uncomment to ship static UI:
# COPY index.html vite.config.js postcss.config.js tailwind.config.js ./
# COPY src ./src
# RUN npm ci && npm run build && npm prune --omit=dev

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
