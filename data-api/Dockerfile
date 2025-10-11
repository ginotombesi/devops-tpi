FROM python:3.12-slim@sha256:1fa8c2c2b2f6f2a2d2f2f1c4b1d51c4c9f9b1a0b7f2d8b0a8d9c1a2f3b4c5d6e

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    DATA_PATH=/app/data/items.json

# Instalación segura y minima
RUN apt-get update -y && apt-get install -y --no-install-recommends curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copiamos solo lo necesario
COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copiamos codigo y datos con permisos para usuario app
RUN useradd -r -u 10001 appuser
COPY --chown=appuser:appuser app.py /app/app.py
COPY --chown=appuser:appuser data/ /app/data/

USER appuser

EXPOSE 8000

# Healthcheck simple usando curl
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD curl -fsS http://127.0.0.1:${PORT}/healthz || exit 1

# Gunicorn en modo contenedor
CMD ["gunicorn", "-b", "0.0.0.0:8000", "--workers", "2", "--threads", "4", "--timeout", "60", "app:app"]
