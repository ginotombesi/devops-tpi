# Glosario de errores frecuentes

> El objetivo es dejar un registro realista de los tropiezos que tuvimos durante
> el desarrollo y cómo los resolvimos para futuras referencias.

## 1. `mysql.connector.errors.ProgrammingError: 1045 (28000): Access denied`
- **Contexto:** al principio intentábamos conectarnos usando el usuario `root`
  dentro de la API.
- **Solución:** creamos un usuario específico (`MYSQL_USER` y `MYSQL_PASSWORD`)
  en `.env` y lo configuramos en Docker Compose. Además ajustamos el script de
  inicialización para que utilice `USE todos_db;`.

## 2. `Faltan variables de entorno para MySQL`
- **Contexto:** cuando ejecutamos la API sin copiar `.env.example` a `.env`, el
  backend se quejaba y se detenía.
- **Solución:** agregamos validaciones en `app.py` que listan qué variables
  faltan y documentamos el paso en el README y en `run.sh`.

## 3. Frontend mostrando CORS error en el navegador
- **Contexto:** la primera versión del nginx proxy reenviaba `/api` pero no
  conservaba la barra final, por lo que Flask respondía 404 y el navegador
  mostraba error de CORS.
- **Solución:** ajustamos `nginx.conf` para que use `proxy_pass
  http://api:5000/api/;` con la barra final y habilitamos CORS en Flask solo
  para las rutas `/api/*`.

## 4. `docker compose up` fallando con `image not found`
- **Contexto:** Compose intentaba descargar imágenes inexistentes porque todavía
  no las habíamos buildiado.
- **Solución:** creamos el script `run.sh build` que construye cada imagen con
  su tag correspondiente antes de ejecutar `docker compose up`.
