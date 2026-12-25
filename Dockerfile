# Miestas savame serveryje: reikia VEIK_SLAPTAZODIS ir pastovaus disko ties /data
FROM node:22-alpine
WORKDIR /app
COPY package.json index.html ./
COPY css css
COPY js js
COPY fonts fonts
COPY server server
ENV HOST=0.0.0.0 PORT=8080 DATA=/data
CMD ["node", "server/server.mjs"]
