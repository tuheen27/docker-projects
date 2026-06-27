FROM node:22-alpine AS build
WORKDIR /application/backend

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY server.ts ./
COPY local-llm.ts ./

RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /application/backend

ENV NODE_ENV=production

COPY --from=build /application/backend/dist ./dist
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

USER node
EXPOSE 8080
CMD ["node", "dist/server.cjs"]
