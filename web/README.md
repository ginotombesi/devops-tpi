# Frontend React + Nginx

Este proyecto es una Single Page Application creada con Create React App. Al
construir la imagen Docker se genera el build estático y nginx lo sirve junto a
la API en el mismo dominio.

## Desarrollo local (sin Docker)

```bash
npm install
npm start
```

La app corre en `http://localhost:3000`. Para que funcione con la API se puede
crear un archivo `.env` en esta carpeta con `REACT_APP_API_URL` apuntando al
backend, o ejecutar todo con Docker Compose que ya se encarga del proxy.

## Construcción manual del build

```bash
npm run build
```

El resultado queda en la carpeta `build/`, lista para copiar a `/usr/share/nginx/html`.

## APIs disponibles a través de nginx

El contenedor de nginx expone todos los servicios bajo el mismo dominio para
cumplir con el requisito del trabajo práctico:

- `/api/todos`: la API REST principal con la que interactúa el gestor de
  tareas.
- `/data`: nuevo microservicio Flask que entrega datos estáticos (incluye
  filtros por query string y estadísticas rápidas en `/data/stats`). Esta ruta
  es consumida por la galería de personajes que se muestra en la SPA.
