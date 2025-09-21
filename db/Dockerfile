# Partimos de la imagen oficial de MySQL y solo sumamos nuestras configuraciones.
FROM mysql:8.4

# Copiamos los scripts que inicializan la base con tablas y datos de ejemplo.
COPY init-scripts/ /docker-entrypoint-initdb.d/

# Exponemos el puerto estándar de MySQL para uso interno entre contenedores.
EXPOSE 3306
