FROM node:22-alpine AS deps
WORKDIR /app
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/core/package.json packages/core/
COPY packages/db/package.json packages/db/
COPY packages/cli/package.json packages/cli/
RUN corepack enable && corepack prepare pnpm@10.15.0 --activate && pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
ARG BASE_PATH=/observatory
ARG SOURCE_REVISION=uat
ENV BASE_PATH=$BASE_PATH
ENV SOURCE_REVISION=$SOURCE_REVISION
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @ai-stack-observatory/web build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV BASE_PATH=/observatory
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public
RUN mkdir -p /data && chown 1000:1000 /data
ENV OPERATOR_NOTES_PATH=/data/operator-notes.json
EXPOSE 3000
USER node
CMD ["node", "apps/web/server.js"]
