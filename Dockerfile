# Build the browser bundle separately; the runtime stays a single free Render service.
FROM node:24-bookworm-slim AS frontend
WORKDIR /app
COPY package.json ./
RUN npm install --legacy-peer-deps --no-audit --no-fund
COPY . .
ENV VITE_UI_PREVIEW_MOCK=false
RUN npm run lint && npm run build
RUN npm prune --omit=dev --legacy-peer-deps --no-audit --no-fund

FROM python:3.12-slim-bookworm
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 NODE_ENV=production
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 && rm -rf /var/lib/apt/lists/*
COPY backend/be1 /app/be1
COPY backend/be2 /app/be2
RUN pip install --no-cache-dir /app/be1 /app/be2
COPY backend/demo_server.py /app/demo_server.py
COPY backend/start_demo.py /app/start_demo.py
COPY --from=frontend /usr/local/bin/node /usr/local/bin/node
COPY --from=frontend /app/dist /app/dist
COPY --from=frontend /app/node_modules /app/node_modules
COPY --from=frontend /app/package.json /app/package.json
COPY --from=frontend /app/server.ts /app/server.ts
COPY --from=frontend /app/src/utils/monthlyElectricityParser.ts /app/src/utils/monthlyElectricityParser.ts
CMD ["python", "/app/start_demo.py"]
