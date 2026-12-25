FROM node:24-alpine AS build
WORKDIR /repo
RUN npm install --global pnpm@11.7.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @backtrace/api
COPY apps/api apps/api
RUN pnpm --filter @backtrace/api build \
  && pnpm --filter @backtrace/api deploy --prod --legacy /app

FROM node:24-alpine
# The API reads repository history with git.
RUN apk add --no-cache git
WORKDIR /app
COPY --from=build --chown=node:node /app ./
RUN mkdir /data && chown node:node /data
USER node
ENV NODE_ENV=production HOST=0.0.0.0
EXPOSE 3001
CMD ["sh", "-c", "node_modules/.bin/typeorm migration:run -d dist/database/data-source.js && node dist/main.js"]
