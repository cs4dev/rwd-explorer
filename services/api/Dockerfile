FROM node:22-alpine
WORKDIR /srv
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/shell/package.json apps/shell/
COPY apps/cohorts/package.json apps/cohorts/
COPY apps/query/package.json apps/query/
COPY services/api/package.json services/api/
RUN npm ci --ignore-scripts --omit=dev --workspace @rwd/api
COPY services/api/src services/api/src
USER node
EXPOSE 3003
CMD ["node", "services/api/src/main.ts"]
