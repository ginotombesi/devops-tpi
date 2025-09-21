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
