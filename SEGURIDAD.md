# Seguridad y gestión de secretos

Esta guía resume todas las medidas que aplicamos para que el TP cumpla con los
requerimientos de la cátedra, documentando tanto lo que ya implementamos como
las tareas pendientes identificadas.

## 1. Gestión de secretos

- **Variables de entorno**: las credenciales de MySQL se definen en `.env`, que
  está ignorado por git (`.gitignore`). La API valida que estén presentes antes
  de iniciar la conexión y loguea qué variable falta para evitar diagnósticos
  a ciegas.
- **Script defensivo**: `run.sh` aborta si falta `.env`, obligando a cargar los
  secretos correctamente antes de construir o levantar los contenedores.

## 2. Buenas practicas en contenedores
- **Imágenes oficiales**: partimos de `python:3.12-slim`, `nginx:alpine` y
  `mysql:8.4`, reduciendo la superficie de ataque.
- **Multi-stage builds**: en la API y el frontend compilamos dependencias en una
  etapa y copiamos solo lo necesario a la imagen final. Esto elimina toolchains
  y archivos temporales de producción.
- **Usuario no privilegiado**: el contenedor de la API crea un usuario `apiuser`
  y corre Gunicorn con ese usuario en lugar de `root`.
- **Proxy con límites**: nginx expone únicamente el puerto 8080 y sirve tanto la
  SPA como la API a través de rutas `/api/*`, evitando puertos extra hacia el
  exterior.

## 3. Trivy
realizar las pruebas con ./run.sh test
En la base de datos tuvimos que agregar comandos para eliminar MySQL shell que no es necesario para el server pero trae vulnerabilidades, tuvimos que cambiar el Dockerfile

nos recomendo subir de version el jinja2. si analizamos ahora la imagen de la api entonces me tira lo siguiente

En la web tuvimos que traer los parches disponibles para Alpine 3.21 para que no tenga vulnerabilidades.

