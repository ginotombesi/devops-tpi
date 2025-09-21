# Trabajo Práctico Integrador - Parte 1

Este repositorio contiene la solución completa del TP de Dockerización Segura.
La aplicación consiste en un gestor de tareas muy simple compuesto por tres
microservicios coordinados con Docker Compose. Toda la configuración está
pensada para que cualquiera pueda clonar el repo, construir las imágenes y
levantar el stack con pocos comandos, priorizando seguridad y documentación.

## Requisitos previos

- Docker y Docker Compose plugin.
- Bash 5+ para ejecutar `run.sh` (también funciona en Git Bash o WSL).
- `curl` y opcionalmente `jq` para la prueba "smoke" incluida en el script.
- Cliente MySQL (ej: DBeaver) si quieren inspeccionar la base de datos.

## Arquitectura

```mermaid
graph TD
    A[Navegador del usuario<br/>http://localhost:8080] -->|HTTP| Nginx[Frontend
    estático + reverse proxy]
    Nginx -->|/api/*| API[Flask API - Gunicorn]
    API -->|mysql-connector| DB[(MySQL 8.4)]
    DB -->|volumen| Vol[mysql_data]
```

- **frontend**: imagen basada en `nginx:alpine` que sirve el build estático de
  React y reenvía `/api/*` a la API Python.
- **api**: microservicio Flask corriendo con Gunicorn. Gestiona un CRUD de
  tareas y lee sus secretos de variables de entorno.
- **db**: MySQL 8.4 inicializado con tablas y datos de ejemplo. Persistimos los
  datos en un volumen nombrado.

## Guía paso a paso

> Todos los comandos se ejecutan dentro de la carpeta raíz del repo.

1. **Configurar variables sensibles**
   ```bash
   cp .env.example .env
   # Editar .env para personalizar contraseñas antes de seguir.
   ```
2. **Construir las imágenes** (requisito del enunciado: las imágenes deben
   existir antes de ejecutar compose)
   ```bash
   ./run.sh build
   ```
3. **Levantar todo el stack**
   ```bash
   ./run.sh up
   ```
4. **Prueba rápida**: verifica que nginx sirva la web y que la API responda
   correctamente a través del proxy.
   ```bash
   ./run.sh smoke
   ```
5. **Ver logs agrupados** (útil para la demo en clase)
   ```bash
   ./run.sh logs
   ```
6. **Apagar y limpiar** (contendores, red y volumen)
   ```bash
   ./run.sh down
   ```

Al finalizar, abrí `http://localhost:8080` para interactuar con el frontend. El
proxy de nginx reenvía automáticamente las llamadas a la API, por lo que no es
necesario tocar puertos extra.

## Docker Compose

El archivo `docker-compose.yml` referencia tres imágenes locales:

- `devops-tpi-web:1.0`
- `devops-tpi-api:1.0`
- `devops-tpi-db:1.0`

Todas se construyen con los `Dockerfile` correspondientes utilizando multi-stage
builds cuando tiene sentido (frontend y API). Para respetar el criterio de la
cátedra, Compose **no** tiene bloques `build`; se asume que las imágenes ya
fueron creadas con `docker build` o `./run.sh build`.

## Gestión de secretos

- Las credenciales se cargan desde `.env`, que nunca se versiona. Se incluye
  `.env.example` como plantilla.
- El backend lee todo desde variables de entorno (`MYSQL_HOST`, `MYSQL_USER`,
  etc.) y rechaza la conexión si falta algún dato.
- Compose pasa las variables únicamente a los contenedores que lo necesitan.

Más detalles y buenas prácticas están documentados en [`SEGURIDAD.md`](SEGURIDAD.md).

## Diagrama de flujo del script `run.sh`

```mermaid
flowchart TD
    A[Inicio] --> B{Existe .env?}
    B -- No --> C[Abortar con mensaje didáctico]
    B -- Sí --> D[build]
    D -->|docker build| E[Imágenes locales listas]
    E --> F[up -> docker compose up -d]
    F --> G[smoke -> curl frontend + API]
    F --> H[logs -> seguimiento en vivo]
    F --> I[down -> limpieza total]
```

## Posibles mejoras futuras

- Agregar un pipeline de CI que ejecute `docker build`, `trivy` y la prueba
  `run.sh smoke` automáticamente en cada push.
- Implementar autenticación básica (ej. JWT) para practicar manejo de sesiones.
- Incorporar un cuarto microservicio si el grupo se amplía (ej. servicio de
  notificaciones con Node o Go).
- Añadir tests automatizados para la API usando `pytest` y un contenedor de
  MySQL efímero.

## Documentación complementaria

- [Glosario de errores y soluciones](ERRORES.md)
- [Medidas de seguridad aplicadas](SEGURIDAD.md)
- [`api/README.md`](api/README.md): guía específica del microservicio Python.
- [`web/README.md`](web/README.md): tips para correr el frontend en modo dev.

---

Preparado por el equipo como guía de estudio y demo para la materia DevOps 2025.
