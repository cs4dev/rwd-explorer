# Builds one of the three browser apps and serves it as static files.
# Each app gets its own image and container: that is what makes them independent.
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/shell/package.json apps/shell/
COPY apps/cohorts/package.json apps/cohorts/
COPY apps/query/package.json apps/query/
COPY services/api/package.json services/api/
RUN npm ci --ignore-scripts
COPY tsconfig.base.json vite.shared.ts ./
COPY packages packages
ARG APP
COPY apps/${APP} apps/${APP}
# Public values only. They end up in files anyone can download.
ARG SUPABASE_URL SUPABASE_PUBLISHABLE_KEY PUBLIC_SHELL_URL PUBLIC_COHORTS_URL PUBLIC_QUERY_URL PUBLIC_API_URL
RUN npm run build -w @rwd/${APP}

FROM nginxinc/nginx-unprivileged:1.29-alpine
ARG APP
COPY services/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/apps/${APP}/dist /usr/share/nginx/html
EXPOSE 8080
