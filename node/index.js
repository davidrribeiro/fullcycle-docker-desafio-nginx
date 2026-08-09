const http = require("http");
const mysql = require("mysql2/promise");

const PORT = process.env.PORT || 3000;

const dbConfig = {
  host: process.env.MYSQL_HOST || "db",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "root",
  database: process.env.MYSQL_DATABASE || "nodedb",
};

const NAMES = [
  "Wescley",
  "Luiz",
  "David",
  "Maria",
  "Joao",
  "Ana",
  "Carlos",
  "Fernanda",
  "Rafael",
  "Juliana",
];

let pool;

function randomName() {
  return NAMES[Math.floor(Math.random() * NAMES.length)];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// O MySQL pode demorar alguns segundos a mais para aceitar conexoes,
// mesmo depois do healthcheck. Por isso tentamos algumas vezes antes de desistir.
async function connectWithRetry(attempts = 30, delayMs = 2000) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const candidate = mysql.createPool({
        ...dbConfig,
        waitForConnections: true,
        connectionLimit: 10,
      });
      const connection = await candidate.getConnection();
      connection.release();
      console.log("Conectado ao MySQL.");
      return candidate;
    } catch (error) {
      console.log(
        `MySQL indisponivel (tentativa ${attempt}/${attempts}): ${error.message}`
      );
      await sleep(delayMs);
    }
  }
  throw new Error("Nao foi possivel conectar ao MySQL.");
}

async function createTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS people (
      id INT NOT NULL AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      PRIMARY KEY (id)
    )
  `);
  console.log("Tabela 'people' pronta.");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPage(people) {
  const items = people
    .map((person) => `      <li>${escapeHtml(person.name)}</li>`)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="pt-br">
  <head>
    <meta charset="utf-8" />
    <title>Full Cycle Rocks!</title>
  </head>
  <body>
    <h1>Full Cycle Rocks!</h1>
    <ul>
${items}
    </ul>
  </body>
</html>
`;
}

const server = http.createServer(async (req, res) => {
  // Evita gravar um registro extra quando o navegador pede o favicon.
  if (req.url === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }

  try {
    await pool.query("INSERT INTO people(name) VALUES (?)", [randomName()]);
    const [people] = await pool.query("SELECT name FROM people ORDER BY id");

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(renderPage(people));
  } catch (error) {
    console.error("Erro ao processar a requisicao:", error.message);
    res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" });
    res.end("<h1>Erro ao acessar o banco de dados</h1>");
  }
});

(async () => {
  pool = await connectWithRetry();
  await createTable();
  server.listen(PORT, () => {
    console.log(`Aplicacao rodando na porta ${PORT}`);
  });
})();
