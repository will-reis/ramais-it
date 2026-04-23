# Tela de Ramais (Extension Directory)

Um sistema leve de consulta de ramais com front-end em HTML/JS e um servidor proxy em Node.js.

O servidor Node.js atua como um proxy reverso para contornar problemas de CORS, implementa um sistema de cache em memória para otimizar as consultas e serve os arquivos estáticos do front-end.

## 🚀 Funcionalidades

- **Busca Rápida:** Interface amigável para busca de ramais.
- **Proxy de API:** Redireciona chamadas locais (`/api/*`) para o servidor real da API, contornando limitações de CORS.
- **Cache em Memória:** Resultados de requisições `GET` são oxigenados e guardados em memória por 10 minutos, reduzindo o tráfego e acelerando a resposta.
- **Mock de Dados:** Rota `/api/exemplo` embutida para visualizar e testar o funcionamento sem depender da API real.
- **Servidor de Arquivos Estáticos:** O mesmo servidor entrega o index, CSS, fontes e JS de forma eficiente.

## 📋 Pré-requisitos

- [Node.js](https://nodejs.org/) instalado (versão 14+ recomendada).

## 🛠️ Instalação e Execução

1. Clone este repositório:

   ```bash
   git clone https://github.com/will-reis/ramais-it.git
   cd ramais-it
   ```

2. Instale as dependências:

   ```bash
   npm install
   ```

3. (Opcional) Configure as variáveis de ambiente:
   Crie um arquivo `.env` na raiz do projeto baseado nas necessidades de ambiente (veja a seção [Configurações](#⚙️-configurações-env)).

4. Inicie o servidor:

   ```bash
   npm start
   ```

5. Acesse no navegador:
   Abra [http://localhost:3000](http://localhost:3000) (ou a porta que você configurou).

## ⚙️ Configurações (.env)

Você pode criar um arquivo `.env` na raiz do projeto para customizar o comportamento do servidor (veja que o repositório ignora esse arquivo).

Variáveis disponíveis:

```env
PORT=3000
API_HOST=api.exemplo.com
API_BASE_PATH=/suite/api
API_USER=seu_usuario
API_TOKEN=seu_token
```

## 📂 Estrutura do Projeto

```
/
├── public/                 # Arquivos públicos do Front-end
│   ├── index.html          # HTML principal
│   ├── js/app.js           # Lógica do front-end
│   └── exemplo.json        # Arquivo de mock para a rota /api/exemplo
├── css/                    # Arquivos de estilo (folhas de estilo)
├── fonts/                  # Fontes utilizadas pelo projeto
├── server.js               # Servidor Node.js (Proxy + Cache + Static)
├── package.json            # Dependências e scripts npm
└── .gitignore              # Arquivos e pastas a serem ignorados pelo git
```

## 🧪 Testando com Mock

Caso a API principal esteja inacessível ou você queira apenas mexer no front-end, ajuste a URL de busca no `app.js` (ou use a tela principal se já configurado) para chamar a rota:

```
http://localhost:3000/api/exemplo
```

Isso retornará o conteúdo local salvo em `public/exemplo.json`.
