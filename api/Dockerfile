# Etapa 1: instalamos dependencias en una imagen limpia para luego copiar solo
# lo necesario. Esto mantiene la imagen final pequeña.
FROM python:3.12-slim AS builder

# Evita que Python genere archivos .pyc
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Instalamos dependencias del sistema mínimas para compilar (mysql-connector
# usa paquetes que ya vienen en slim, así que no hace falta mucho más).
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --upgrade pip \
    && pip install --prefix=/install -r requirements.txt

# Etapa 2: imagen final
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Creamos un usuario sin privilegios para correr la app.
RUN groupadd --system apiuser \
    && useradd --system --gid apiuser apiuser

# Copiamos las dependencias instaladas en la etapa anterior.
COPY --from=builder /install /usr/local

# Copiamos solo el código fuente necesario.
COPY app.py ./

USER apiuser

EXPOSE 5000

# Healthcheck nativo para que los orquestadores puedan detectar cuando la
# API está lista sin depender de la configuración externa.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/healthz')"

# Gunicorn es un servidor WSGI más apropiado para producción que el server
# de desarrollo de Flask.
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "app:app"]
