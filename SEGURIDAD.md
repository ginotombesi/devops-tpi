# Seguridad y gestión de secretos

Esta guía resume todas las medidas que aplicamos para que el TP cumpla con los
requerimientos de la cátedra, documentando tanto lo que ya implementamos como
las tareas pendientes identificadas.

## 1. Gestión de secretos

- **Variables de entorno**: las credenciales de MySQL se definen en `.env`, que
  está ignorado por git (`.gitignore`). La API valida que estén presentes antes
  de iniciar la conexión y loguea qué variable falta para evitar diagnósticos
  a ciegas.
- **Plantilla versionada**: `.env.example` muestra los nombres exactos de las
  variables para que cada integrante configure su entorno sin compartir datos
  reales.
- **Script defensivo**: `run.sh` aborta si falta `.env`, obligando a cargar los
  secretos correctamente antes de construir o levantar los contenedores.

## 2. Hardening de contenedores

- **Imágenes oficiales**: partimos de `python:3.12-slim`, `nginx:alpine` y
  `mysql:8.4`, reduciendo la superficie de ataque.
- **Multi-stage builds**: en la API y el frontend compilamos dependencias en una
  etapa y copiamos solo lo necesario a la imagen final. Esto elimina toolchains
  y archivos temporales de producción.
- **Usuario no privilegiado**: el contenedor de la API crea un usuario `apiuser`
  y corre Gunicorn con ese usuario en lugar de `root`.
- **Proxy con límites**: nginx expone únicamente el puerto 80 y sirve tanto la
  SPA como la API a través de rutas `/api/*`, evitando puertos extra hacia el
  exterior.

## 3. Escaneos de seguridad

| Herramienta          | Alcance                     | Resultado | Observaciones |
|----------------------|-----------------------------|-----------|---------------|
| `detect-secrets`     | Todo el repo                | **OK**    | No se detectaron secretos versionados. |
| `trivy fs`           | `api/` (pip)                | **OK**    | Luego de actualizar Flask y Flask-Cors el reporte quedó en cero vulnerabilidades. |
| `trivy fs`           | `web/` (npm)                | **WARN**  | Se detectaron dependencias de desarrollo vulnerables (por ejemplo `webpack-dev-server`). No impactan al runtime final porque la imagen sólo incluye el build estático, pero quedaron registradas como deuda técnica. |

### Logs relevantes

- `detect-secrets scan` (sin hallazgos): ver salida JSON completa.
- `trivy fs --scanners vuln ./api` (limpio tras las actualizaciones).
- `trivy fs --scanners vuln ./web` (lista de paquetes que requieren upgrade; se
  documenta como tarea pendiente ya que `react-scripts` está deprecated y
  migrar demanda más tiempo del estipulado para la entrega).

## 4. Buenas prácticas adicionales

- **Healthcheck** en el servicio de MySQL para evitar que la API arranque antes
  de tiempo.
- **CORS restringido**: Flask sólo permite `/api/*`, evitando orígenes
  innecesarios.
- **Volúmenes gestionados**: usamos un volumen nombrado para MySQL (`mysql_data`)
  y limpiamos con `./run.sh down` cuando queremos un entorno limpio.
- **Documentación transparente**: registramos vulnerabilidades conocidas y cómo
  pensamos resolverlas (ej. actualizar la cadena de herramientas de React o
  migrar a Vite).

## 5. Próximos pasos sugeridos

1. Migrar el frontend a una versión más moderna de la toolchain (Vite o CRA 6)
   para reducir la cantidad de dependencias legacy vulnerables.
2. Integrar `trivy` y `detect-secrets` en un pipeline de CI para automatizar los
   controles antes de mergear cambios.
3. Agregar cabeceras de seguridad (Content-Security-Policy, X-Frame-Options) en
   la configuración de nginx.
