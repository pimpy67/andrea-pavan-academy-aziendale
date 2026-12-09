# Immagine dell'API per il server. Il contesto di build è la radice del progetto
# (vedi docker-compose.prod.yml): servono api/ e frontend/, perché server.js serve
# i file di frontend/ con express.static.
FROM node:24-alpine

WORKDIR /app/api

# Prima le dipendenze (cache di Docker: si rifanno solo se cambia package-lock.json)
COPY api/package.json api/package-lock.json ./
RUN npm ci --omit=dev

COPY api/ ./
COPY frontend/ /app/frontend/

# Niente root nel container: il processo gira con l'utente "node"
USER node
EXPOSE 3000
CMD ["node", "server.js"]
