/**
 * Proxy local para resolver o problema de CORS + CACHE DE MEMÓRIA.
 *
 * Como usar:
 * 1. Instale as dependências: npm install (não precisa de novas dependências)
 * 2. Inicie o servidor:       npm start
 * 3. Abra no navegador:       http://localhost:3000
 *
 * O servidor faz três coisas:
 * - Serve os arquivos estáticos (index.html, css/, fonts/)
 * - Repassa chamadas /api/* para o servidor real
 * - CACHE: Guarda respostas por 10 minutos para acelerar o carregamento
 */

require("dotenv").config();

const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const url = require("url");

const PORT = process.env.PORT || 3000; // Lê do .env

// --- Configuração da API de destino ---
const API_HOST = process.env.API_HOST || "api.exemplo.com";
const API_BASE_PATH = process.env.API_BASE_PATH || "/suite/api";

// --- Configuração do CACHE ---
const CACHE_DURATION = 10 * 60 * 1000; // 10 Minutos em milissegundos
const apiCache = new Map(); // Armazena { timestamp, data, contentType }

// Tipos MIME para servir arquivos estáticos
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);

  // ---- PROXY: redireciona /api/* para o servidor real ----
  if (parsed.pathname.startsWith("/api/")) {
    // Configuração padrão de CORS para todas as respostas da API
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, Accept, usuario, token",
      "Access-Control-Max-Age": "86400",
    };

    // Para requisições OPTIONS (preflight CORS), responde direto
    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    // --- ROTA DE EXEMPLO MOCKADA ---
    if (parsed.pathname === "/api/exemplo") {
      const mockFilePath = path.join(__dirname, "public", "exemplo.json");
      if (fs.existsSync(mockFilePath)) {
        res.writeHead(200, {
          ...corsHeaders,
          "Content-Type": "application/json",
        });
        res.end(fs.readFileSync(mockFilePath));
      } else {
        res.writeHead(404, {
          ...corsHeaders,
          "Content-Type": "application/json",
        });
        res.end(JSON.stringify({ erro: "Arquivo de exemplo não encontrado." }));
      }
      return;
    }

    const apiPath = API_BASE_PATH + parsed.pathname.replace(/^\/api/, "");
    const queryString = url.format({ query: parsed.query }).slice(1);
    const fullPath = queryString ? `${apiPath}?${queryString}` : apiPath;
    const cacheKey = fullPath; // A chave do cache é a URL completa (com paginação)

    // --- 1. LÓGICA DE VERIFICAÇÃO DO CACHE ---
    // Só usamos cache para métodos GET
    if (req.method === "GET" && apiCache.has(cacheKey)) {
      const cached = apiCache.get(cacheKey);
      const now = Date.now();

      // Verifica se o cache ainda é válido (menos de 10 min)
      if (now - cached.timestamp < CACHE_DURATION) {
        console.log(`\n⚡ [CACHE HIT] Servindo do cache: ${fullPath}`);

        res.writeHead(200, {
          ...corsHeaders,
          "Content-Type": cached.contentType,
          "X-Cache": "HIT", // Header extra para debug
        });
        res.end(cached.data);
        return;
      } else {
        console.log(`\n⌛ [CACHE EXPIRED] Cache expirado para: ${fullPath}`);
        apiCache.delete(cacheKey); // Remove item vencido
      }
    }

    console.log(`\n[PROXY] Buscando na API real: ${req.method} ${fullPath}`);

    // Monta headers limpos para a API
    const proxyHeaders = {
      Accept: "application/json,application/x-httpd-php",
      Host: API_HOST,
      usuario: process.env.API_USER, // <--- Lê do cofre
      token: process.env.API_TOKEN, // <--- Lê do cofre
    };

    if (req.headers["usuario"])
      proxyHeaders["usuario"] = req.headers["usuario"];
    if (req.headers["token"]) proxyHeaders["token"] = req.headers["token"];

    const options = {
      hostname: API_HOST,
      port: 443,
      path: fullPath,
      method: req.method,
      headers: proxyHeaders,
      rejectUnauthorized: false,
    };

    const proxyReq = https.request(options, (proxyRes) => {
      let bodyChunks = [];

      proxyRes.on("data", (chunk) => bodyChunks.push(chunk));

      proxyRes.on("end", () => {
        const body = Buffer.concat(bodyChunks).toString("utf-8");

        // --- 2. LÓGICA DE SALVAMENTO NO CACHE ---
        // Se a resposta for sucesso (200) e for um GET, salva no cache
        if (proxyRes.statusCode === 200 && req.method === "GET") {
          apiCache.set(cacheKey, {
            timestamp: Date.now(),
            data: body,
            contentType: proxyRes.headers["content-type"] || "application/json",
          });
          console.log(`💾 [CACHE SAVED] Dados salvos para: ${fullPath}`);
        }

        res.writeHead(proxyRes.statusCode, {
          ...corsHeaders,
          "Content-Type":
            proxyRes.headers["content-type"] || "application/json",
          "X-Cache": "MISS",
        });
        res.end(body);
      });
    });

    proxyReq.on("error", (err) => {
      console.error("Erro no proxy:", err.message);

      // FALLBACK: Se der erro na API, tenta entregar o cache antigo mesmo vencido?
      // Por enquanto, vamos apenas retornar erro, mas poderíamos melhorar isso.

      res.writeHead(502, {
        ...corsHeaders,
        "Content-Type": "application/json",
      });
      res.end(
        JSON.stringify({
          erro: "Falha ao conectar com a API",
          detalhe: err.message,
        }),
      );
    });

    // Repassa o body (para POST/PUT)
    req.pipe(proxyReq);
    return;
  }

  // ---- ARQUIVOS ESTÁTICOS ----
  // Arquivos ficam na pasta public/ (index.html, js/app.js)
  // Fallback para raiz para css/ e fonts/
  let filePath = parsed.pathname === "/" ? "/index.html" : parsed.pathname;
  const publicPath = path.join(__dirname, "public", filePath);
  const rootPath = path.join(__dirname, filePath);
  filePath = fs.existsSync(publicPath) ? publicPath : rootPath;

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === "ENOENT") {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("404 - Arquivo não encontrado");
      } else {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end("Erro interno do servidor");
      }
      return;
    }
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`\n ✅ Servidor rodando em: http://localhost:${PORT}`);
  console.log(
    ` 📡 Proxy da API:        /api/* → https://${API_HOST}${API_BASE_PATH}/*`,
  );
  console.log(` ⚡ Cache de Memória:    Ativado (10 minutos)`);
});
