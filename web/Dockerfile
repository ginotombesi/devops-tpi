# Etapa de compilación: usamos Node para generar el build estático de React.
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY public ./public
COPY src ./src

# Generamos la carpeta build con los archivos optimizados.
RUN npm run build

# Etapa final: nginx sirve los archivos estáticos y actúa como reverse proxy.
FROM nginx:1.27-alpine

# Copiamos nuestra configuración personalizada.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiamos los artefactos construidos por React.
COPY --from=builder /app/build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
