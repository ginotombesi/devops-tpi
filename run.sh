#!/usr/bin/env bash

# Script helper para automatizar el flujo completo del TP.
# Modo de uso:
#   ./run.sh build   -> construye las imágenes locales
#   ./run.sh up      -> levanta los contenedores en segundo plano
#   ./run.sh down    -> baja todo y borra volúmenes
#   ./run.sh logs    -> sigue logs agrupados
#   ./run.sh smoke   -> ejecuta una pequeña prueba end-to-end

set -euo pipefail

PROJECT_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
COMPOSE="docker compose"

IMAGES=(
  "db:devops-tpi-db:1.0"
  "api:devops-tpi-api:1.0"
  "web:devops-tpi-web:1.0"
)

function check_env() {
  if [[ ! -f "${PROJECT_ROOT}/.env" ]]; then
    echo "[ERROR] No se encontró el archivo .env. Copiá .env.example y personalizalo." >&2
    exit 1
  fi
}

function build_images() {
  check_env
  for entry in "${IMAGES[@]}"; do
    IFS=':' read -r dir tag <<<"${entry}"
    echo "\n[INFO] Construyendo imagen ${tag} desde ${dir}/"
    docker build --pull --tag "${tag}" "${PROJECT_ROOT}/${dir}"
  done
}

function compose_up() {
  check_env
  ${COMPOSE} up -d
  ${COMPOSE} ps
}

function compose_down() {
  ${COMPOSE} down -v
}

function follow_logs() {
  ${COMPOSE} logs -f
}

function pretty_print_json() {
  if command -v jq >/dev/null 2>&1; then
    jq '.'
  else
    python3 -m json.tool
  fi
}

function smoke_test() {
  echo "[INFO] Verificando que el frontend responda"
  curl --fail --silent --show-error http://localhost:8080/ >/dev/null

  echo "[INFO] Consultando tareas iniciales a través de nginx"
  curl --fail --silent --show-error http://localhost:8080/api/todos | pretty_print_json
}

case "${1:-}" in
  build)
    build_images
    ;;
  up)
    compose_up
    ;;
  down)
    compose_down
    ;;
  logs)
    follow_logs
    ;;
  smoke)
    smoke_test
    ;;
  *)
    cat <<USAGE
Uso: ./run.sh <comando>

Comandos disponibles:
  build   Construye las imágenes Docker requeridas por docker-compose
  up      Levanta todo el stack en segundo plano
  down    Detiene los contenedores y elimina volúmenes
  logs    Sigue los logs de todos los servicios
  smoke   Ejecuta una prueba rápida (curl al front y a la API)
USAGE
    exit 1
    ;;

esac
