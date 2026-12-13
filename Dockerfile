FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/zod ./node_modules/zod
COPY --from=build /app/node_modules/papaparse ./node_modules/papaparse
COPY --from=build /app/node_modules/drizzle-orm ./node_modules/drizzle-orm
COPY package.json ./
COPY backend ./backend
COPY shared ./shared
RUN mkdir /app/data && chown node:node /app/data
USER node
ENV HOST=0.0.0.0
EXPOSE 4317
CMD ["node","backend/server.ts"]
