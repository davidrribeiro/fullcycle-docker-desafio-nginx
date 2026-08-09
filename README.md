# Desafio Full Cycle — Nginx como Proxy Reverso com Node.js

Ambiente Docker que simula um cenário real de desenvolvimento: o **Nginx** atua como
**proxy reverso**, recebendo as requisições na porta `8080` e encaminhando-as para uma
aplicação **Node.js**, que persiste os dados em um banco **MySQL**.

## Fluxo da aplicação

```
Browser  →  Nginx (8080 → 80)  →  Node.js (app:3000)  →  MySQL (db:3306)
```

A cada acesso a `http://localhost:8080`, a aplicação Node.js:

1. Insere um novo registro (um nome aleatório) na tabela `people`;
2. Consulta todos os nomes já cadastrados;
3. Devolve uma página HTML com o título `Full Cycle Rocks!` e a lista de nomes.

## Tecnologias

- Node.js 20 (JavaScript, módulo `http` nativo + `mysql2`)
- Nginx 1.27 (proxy reverso)
- MySQL 8.0
- Docker e Docker Compose

## Como executar

Pré-requisitos: Docker e Docker Compose instalados.

```bash
git clone git@github.com:davidrribeiro/fullcycle-docker-desafio-nginx.git
cd fullcycle-docker-desafio-nginx
docker compose up
```

> Também funciona com `docker compose up -d` (ou `docker-compose up -d`).

Não é necessário rodar `npm install`, criar tabelas ou executar qualquer script
manual: as dependências são instaladas durante o build da imagem e a tabela `people`
é criada automaticamente pela aplicação na inicialização.

Depois que os containers subirem, acesse:

**http://localhost:8080**

Saída esperada no navegador:

```html
<h1>Full Cycle Rocks!</h1>

- Wescley
- Luiz
- (Outros nomes cadastrados...)
```

Cada refresh da página adiciona um novo nome à lista.

### Encerrando

```bash
docker compose down          # para os containers
docker compose down -v       # para os containers e apaga os dados do MySQL
```

## Estrutura do projeto

```
├── docker-compose.yml   # Orquestração dos containers (nginx, app, db)
├── node/
│   ├── index.js         # Aplicação Node.js
│   ├── Dockerfile       # Imagem da aplicação
│   └── package.json     # Dependências
├── nginx/
│   ├── nginx.conf       # Configuração do Proxy Reverso
│   └── Dockerfile       # Imagem do Nginx com a config customizada
└── README.md
```

## Detalhes de implementação

**Volume da aplicação Node.js** — o diretório `./node` é mapeado para
`/usr/src/app` dentro do container, então qualquer alteração no código-fonte é
refletida imediatamente no ambiente de desenvolvimento. Um volume anônimo protege
`/usr/src/app/node_modules`, garantindo que as dependências instaladas na imagem não
sejam sobrescritas pelo bind mount da máquina host.

**Ordem de inicialização** — o serviço `app` só inicia depois que o `db` passa no
`healthcheck` (`mysqladmin ping`). Como complemento, a aplicação ainda faz até 30
tentativas de conexão com o MySQL antes de desistir, evitando falhas de corrida no
primeiro `up`, quando o MySQL precisa inicializar o data directory.

**Criação da tabela** — feita pela própria aplicação com
`CREATE TABLE IF NOT EXISTS people (...)`, sem necessidade de script externo.

**Persistência** — os dados do MySQL ficam no volume nomeado `mysql-data`, então os
nomes cadastrados sobrevivem a um `docker compose down`.

**Proxy reverso** — o `nginx.conf` define um `upstream nodeapp` apontando para
`app:3000` (resolvido pelo DNS interno da rede `fullcycle-network`) e repassa os
headers `Host`, `X-Real-IP`, `X-Forwarded-For` e `X-Forwarded-Proto`. A aplicação
Node.js **não** expõe porta para o host — o único ponto de entrada é o Nginx na `8080`.

## Serviços

| Serviço | Container | Imagem/Build      | Porta         |
|---------|-----------|-------------------|---------------|
| nginx   | `nginx`   | `./nginx`         | `8080:80`     |
| app     | `app`     | `./node`          | interna: 3000 |
| db      | `db`      | `mysql:8.0`       | interna: 3306 |

## Variáveis de ambiente (serviço `app`)

| Variável         | Valor    |
|------------------|----------|
| `MYSQL_HOST`     | `db`     |
| `MYSQL_USER`     | `root`   |
| `MYSQL_PASSWORD` | `root`   |
| `MYSQL_DATABASE` | `nodedb` |
| `PORT`           | `3000`   |
