FROM node:20-slim

# Instalar dependências do sistema necessárias para compilar módulos nativos
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    sqlite3 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copiar arquivos de dependências
COPY package*.json ./

# Instalar dependências
RUN npm install

# Copiar o restante do código
COPY . .

# Build do frontend
RUN npm run build

# Expor a porta
EXPOSE 3000

# Comando para iniciar
CMD ["npx", "tsx", "server.ts"]
