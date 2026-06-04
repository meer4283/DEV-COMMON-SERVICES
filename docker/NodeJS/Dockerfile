# Stage 1
FROM node:10.16.0

WORKDIR /usr
#required
COPY ./ .

RUN npm install
RUN npm audit fix

EXPOSE 3000
ENTRYPOINT /usr/node_modules/.bin/forever /usr/notifications.js

