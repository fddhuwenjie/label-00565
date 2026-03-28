# Build stage - copy static files
FROM --platform=$BUILDPLATFORM nginx:1.25-alpine AS build

COPY index.html app.js auth.js /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Runtime - same image for multi-platform
FROM nginx:1.25-alpine
COPY --from=build /usr/share/nginx/html /usr/share/nginx/html
COPY --from=build /etc/nginx/conf.d/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
