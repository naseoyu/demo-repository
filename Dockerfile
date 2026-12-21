FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
WORKDIR /app
COPY backend/be1 /app/be1
COPY backend/be2 /app/be2
RUN pip install --no-cache-dir /app/be1 /app/be2
COPY backend/demo_server.py /app/demo_server.py
CMD ["sh", "-c", "exec python -m uvicorn demo_server:app --host 0.0.0.0 --port ${PORT:-10000} --workers 1"]
