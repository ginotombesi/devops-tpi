#!/usr/bin/env bash

# !!! ACORDATE DE DARLE PERMISOS A ESTE BASH PARA EJECUTRALO, CON: "cdocker compose up -d"

set -euo pipefail # manejar errores

RAIZ_PROYECTO=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd) # para tener la raiz del proyecto en una variable
COMPOSE="docker compose" # comando docker compose en la variable compose
# imagenes
IMAGE_DB="db:tpi-devops-grupo-3-db:1.0" # le pasamos el directorio primero, despues el nombre que queremos y despues la version (tag), todo separado por ":" 
IMAGE_API="api:tpi-devops-grupo-3-api:1.0"
IMAGE_DATA_API="data-api:tpi-devops-grupo-3-data:1.0"
IMAGE_FRONT="web:tpi-devops-grupo-3-web:1.0"

function check_env() { # para chequear que este el .env en la carpeta raiz
  if [[ ! -f "${RAIZ_PROYECTO}/.env" ]]; then
    echo "!!! No se encontró el archivo .env en la raiz. tiene que tener MYSQL_ROOT_PASSWORD, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD" >&2
    exit 1
  fi
}

# para armar la imagen, se puede agregar mas imagenes despues, lo dejo asi para cuando armemos las imagenes de la api y front
function build_image() {
  check_env
  IFS=':' read -r dir tag <<<"${IMAGE_DB}"  # esto para separar el directorio de donde esta, del nombre que le daremos a la imagen y la version de la imagen que habiamos definido anteriormente
  echo "Construyendo imagen ${tag} desde ${dir}/"
  docker build --pull --tag "${tag}" "${RAIZ_PROYECTO}/${dir}"  # aca se comunica con el Dockerfile de la carpeta db, para armar la imagen con el nombre de tag que queremos
  # el pull es para verificar que la version sea la mas reciente
  # el tag es para pasarle el nombre de la imagen y la version especifica

  IFS=':' read -r dir tag <<<"${IMAGE_API}" 
  echo "Construyendo imagen ${tag} desde ${dir}/"
  docker build --pull --tag "${tag}" "${RAIZ_PROYECTO}/${dir}"

  IFS=':' read -r dir tag <<<"${IMAGE_DATA_API}"
  echo "Construyendo imagen ${tag} desde ${dir}/"
  docker build --pull --tag "${tag}" "${RAIZ_PROYECTO}/${dir}"

  IFS=':' read -r dir tag <<<"${IMAGE_FRONT}" 
  echo "Construyendo imagen ${tag} desde ${dir}/"
  docker build --pull --tag "${tag}" "${RAIZ_PROYECTO}/${dir}"
}

# para runear el compose
function compose_up() {
  check_env
  ${COMPOSE} up -d
  ${COMPOSE} ps
}

# para bajar el compose, agregarle el -v si queremos eliminar el volumen y que los datos que agregamos extra se eliminen
function compose_down() {
  ${COMPOSE} down
}


function security_test() {
  echo "Iniciando Prueba de trivy para la BD"
  echo "--------------------------------"
  sleep 3
  trivy image --severity=CRITICAL,HIGH,MEDIUM,LOW,UNKNOWN --scanners vuln tpi-devops-grupo-3-db:1.0
  sleep 2
  echo "Iniciando Prueba de trivy para la api"
  echo "--------------------------------"
  sleep 3
  trivy image --severity=CRITICAL,HIGH,MEDIUM,LOW,UNKNOWN --scanners vuln tpi-devops-grupo-3-api:1.0
  sleep 2
  echo "Iniciando Prueba de trivy para la web"
  echo "--------------------------------"
  sleep 3
  trivy image --severity=CRITICAL,HIGH,MEDIUM,LOW,UNKNOWN --scanners vuln tpi-devops-grupo-3-web:1.0
  sleep 2
}

function clean_all() {
  docker stop $(docker ps -q) || true
  docker rm $(docker ps -aq)   || true
  docker rmi -f $(docker images -q) || true
}




# esto lo busque en internet para saber como pasarle argumentos cuando hagamos querramos correr el script y ejecute lo que necesitemos en cada caso
# es como un switch 
case "${1:-}" in
  build)
    build_image
    ;;
  up)
    compose_up
    ;;
  down)
    compose_down
    ;;
  test)
    security_test
    ;;
  clean)
    clean_all
    ;;
  *)
    echo "opcion incorrecta"
    exit 1
    ;;

esac




