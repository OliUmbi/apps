# Base images are pinned as tag@digest across web/sites/* and services/*;
# bump the tag and the digest together.
FROM node:26-alpine3.24@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS build

WORKDIR /workspace
# Node 25+ images no longer bundle corepack, so install it pinned; the pnpm
# version still resolves from the packageManager field in web/package.json.
RUN npm install -g corepack@0.36.0 && corepack enable pnpm

COPY web/package.json web/pnpm-lock.yaml web/pnpm-workspace.yaml web/tsconfig.json ./
# Fetch resolves the whole lockfile into the store in a layer keyed only by the
# lockfile. Package source edits then install offline instead of re-downloading
# every dependency (the registry rate-limits bursts).
RUN pnpm fetch
COPY web/packages/ packages/
COPY web/sites/jublawoma/package.json sites/jublawoma/package.json
RUN pnpm install --offline --frozen-lockfile

COPY web/sites/jublawoma/ sites/jublawoma/
RUN pnpm run build:jublawoma

FROM node:26-alpine3.24@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5
ENV NODE_ENV=production
ENV PORT=8001
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /workspace/sites/jublawoma/.output /app/.output
USER app
EXPOSE 8001
ENTRYPOINT ["node", ".output/server/index.mjs"]
