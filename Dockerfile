FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json server.mjs ./
COPY backend ./backend
COPY frontend ./frontend
COPY scripts ./scripts
RUN npm run build && mkdir /data && chown node:node /data
ENV HOST=0.0.0.0 PORT=4173 DATABASE_PATH=/data/toeic.sqlite
EXPOSE 4173
ENTRYPOINT ["sh", "/app/scripts/container-entrypoint.sh"]
CMD ["node", "backend/server.mjs"]
