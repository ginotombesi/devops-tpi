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

# Actualizamos todo a los últimos parches disponibles para Alpine 3.21
# para solucionar los problemas de trivy.
RUN apk --no-cache upgrade && \
    apk add --no-cache \
      curl>=8.14.1-r2 \
      libcurl>=8.14.1-r2 \
      libxml2>=2.13.9-r0 \
      expat>=2.7.2-r0 \
      tiff>=4.7.1-r0 \
      openssl>=3.3.5-r0

# Copiamos nuestra configuración personalizada.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiamos los artefactos construidos por React.
COPY --from=builder /app/build /usr/share/nginx/html

# Ajustamos permisos para que el usuario sin privilegios "nginx" pueda
# operar los directorios requeridos.
RUN chown -R nginx:nginx /var/cache/nginx /var/run /usr/share/nginx/html

USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=10s \
    CMD curl -fsS http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
