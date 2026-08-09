FROM node:20-alpine

WORKDIR /usr/src/app

# Instala as dependencias na imagem, para que o avaliador nao precise rodar npm install
COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["node", "index.js"]
