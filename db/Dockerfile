# usamos una version en especifico de mysql
FROM mysql:8.4

# --- Hardening: eliminar MySQL Shell (no es necesario para el server) ---
# Nota: estas rutas existen en las imágenes recientes de mysql:8.x (base Oracle Linux)
# y son donde Trivy está encontrando pip/setuptools embebidos.
RUN set -eux; \
    rm -f /usr/bin/mysqlsh || true; \
    rm -rf /usr/lib/mysqlsh || true; \
    # limpieza extra por si cambia layout en futuras tags
    rm -rf /usr/lib64/mysqlsh || true; \
    rm -rf /opt/mysql/mysqlsh* || true

# Copiamos los scripts que inicializan la base
COPY init-scripts/ /docker-entrypoint-initdb.d/

# Exponemos el puerto de MySQL para uso interno entre contenedores
EXPOSE 3306

# Healthcheck a nivel de imagen para que cualquier orquestador pueda
# verificar si MySQL está listo sin depender exclusivamente de
# docker-compose.
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=5 \
    CMD mysqladmin ping -h 127.0.0.1 -uroot -p"$MYSQL_ROOT_PASSWORD" || exit 1

# Ejecutamos como el usuario "mysql" provisto por la imagen oficial para
# evitar procesos con privilegios de root dentro del contenedor.
USER mysql
