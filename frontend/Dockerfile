FROM node:22-bullseye-slim AS build
WORKDIR /application/frontend
COPY package.json package-lock.json ./
RUN npm install
COPY src ./src
COPY index.html /application/frontend/index.html
COPY vite.config.ts /application/frontend/vite.config.ts
COPY tsconfig.json /application/frontend/tsconfig.json
RUN npm run build

# build production ready image
FROM nginx:1.25-alpine
COPY --from=build /application/frontend/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]