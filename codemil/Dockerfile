FROM public.ecr.aws/docker/library/node:20

RUN mkdir -p /app && chown -R node:node /app
WORKDIR /app

COPY --chown=node:node package*.json ./

USER node
RUN npm ci || npm install

COPY --chown=node:node . .

EXPOSE 5000
CMD ["npm", "run", "dev"]