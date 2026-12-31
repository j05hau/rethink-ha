# Build stage
FROM alpine:3.24 AS build
WORKDIR /app

RUN apk add --no-cache nodejs npm git

ARG RETHINK_REF=188822c373ba319789416618ec2be0c0adba0203
RUN git init \
    && git remote add origin https://github.com/anszom/rethink.git \
    && git fetch --depth 1 origin "${RETHINK_REF}" \
    && git checkout --detach FETCH_HEAD

COPY PA0F_F.ts ./cloud/devices/PA0F_F.ts
COPY patch-ha-bridge.mjs ./patch-ha-bridge.mjs
RUN node ./patch-ha-bridge.mjs && rm ./patch-ha-bridge.mjs

RUN npm ci --ignore-scripts \
    && GIT_REVISION="${RETHINK_REF}" npm run build \
    && npm prune --omit=dev

# Production stage
FROM alpine:3.24 AS runtime
WORKDIR /app

RUN apk upgrade --no-cache \
    && apk add --no-cache nodejs ca-certificates \
    && addgroup -S app \
    && adduser -S -G app app

COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/config.jsonc /app/config.json

RUN mkdir -p /app/data

EXPOSE 443 8883 1884 46030 47878 44401
# In Home Assistant add-on mode the manifest sets RETHINK_HASSIO_OPTIONS, and the configuration
# comes from there rather than from a file - so neither seed nor pass one.
CMD ["sh", "-c", "if [ -n \"$RETHINK_HASSIO_OPTIONS\" ]; then exec node dist/rethink-cloud.js; fi; [ -f /app/data/config.json ] || cp /app/config.json /app/data/config.json; exec node dist/rethink-cloud.js /app/data/config.json"]
