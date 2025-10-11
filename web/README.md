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

## Nueva API de datos

El contenedor de nginx también actúa como proxy inverso hacia un segundo
microservicio Flask (`data-api`). Todas las peticiones que comienzan con
`/data` se redirigen automáticamente hacia `http://data_api:8000`, permitiendo
consumir el catálogo de personajes desde el mismo dominio del frontend. En la
SPA hay una sección "Explorador de personajes" que utiliza este endpoint para
validar el requerimiento de la cátedra.

## Construcción manual del build

```bash
npm run build
```

El resultado queda en la carpeta `build/`, lista para copiar a `/usr/share/nginx/html`.
