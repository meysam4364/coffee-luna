FROM node:22-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /app

# Copy root workspace files
COPY package.json package-lock.json turbo.json ./
COPY apps/api/package.json apps/api/
COPY packages/ packages/

# Install all dependencies
RUN npm ci

RUN npm run build --workspace=@atlas-shop/shared-types

# Copy source
COPY apps/api apps/api

# Generate Prisma client and build
WORKDIR /app/apps/api
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app

# Copy built artifacts
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/apps/api/prisma ./prisma
COPY --from=builder /app/apps/api/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-types ./packages/shared-types
RUN mkdir -p /app/node_modules/@prisma && ln -s /app/apps/api/node_modules/@prisma/client /app/node_modules/@prisma/client
COPY --from=builder /app/apps/api/node_modules ./apps/api/node_modules
ENV PATH="/app/apps/api/node_modules/.bin:/app/node_modules/.bin:$PATH"

# Copy entrypoint
COPY apps/api/docker-entrypoint.sh ./docker-entrypoint.sh
RUN sed -i 's/\r$//' ./docker-entrypoint.sh && chmod +x ./docker-entrypoint.sh

ENV NODE_ENV=production
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "const s=require('net').connect(8000,'127.0.0.1',()=>{s.end();process.exit(0)});s.on('error',()=>process.exit(1))"

ENTRYPOINT ["./docker-entrypoint.sh"]
