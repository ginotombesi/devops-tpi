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
