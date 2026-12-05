# Etapa 1: Build de producción Angular 22
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx ng build --configuration production

# Etapa 2: Servidor Nginx ligero con soporte de variables PORT y BACKEND_HOSTPORT
FROM nginx:alpine
ENV PORT=80
ENV BACKEND_HOSTPORT=backend:8080
ENV NGINX_ENVSUBST_FILTER="^(PORT|BACKEND_HOSTPORT)$"

COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
