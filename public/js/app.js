// --- 1. CONFIGURAÇÕES DA API ---
const apiConfig = {
  // Usa o proxy local (/api/...) para contornar o bloqueio de CORS.
  // O server.js repassa para: https://189.90.13.242/suite/api/...
  endpoint: "/api/listar_ramais",
};

// Variáveis de Estado
let todosOsRamais = [];
let setorAtivo = "todos";

// --- 2. FUNÇÕES DE ACESSO À API ---

/**
 * Busca TODOS os ramais fazendo requisições paginadas (20 por página)
 * até não haver mais resultados.
 */
async function buscarTodosRamais() {
  const PAGE_SIZE = 20;
  let offset = 0;
  let todosResultados = [];

  while (true) {
    const url = `${apiConfig.endpoint}?pos_registro_inicial=${offset}`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json,application/x-httpd-php",
      },
    });

    if (!response.ok) {
      throw new Error(`Erro na API: ${response.status}`);
    }

    const dados = await response.json();
    const lista = dados.dados || [];
    todosResultados = todosResultados.concat(lista);

    // Se retornou menos que PAGE_SIZE, acabaram os dados
    const totalEsperado = parseInt(dados.qtd_total_resultados) || 0;
    if (lista.length < PAGE_SIZE || todosResultados.length >= totalEsperado) {
      break;
    }

    offset += PAGE_SIZE;
  }

  console.log(`Total de ramais carregados: ${todosResultados.length}`);
  return todosResultados;
}

// --- 3. INICIALIZAÇÃO ---
async function init() {
  const container = document.getElementById("lista-ramais");
  const contador = document.getElementById("contador");

  // Estado de Loading Visual
  contador.innerText = "Buscando dados...";
  container.innerHTML = `
            <div class="col-span-full text-center py-20 animate-pulse">
                <p class="text-xl font-bold text-cejam-blue dark:text-white">Conectando ao servidor...</p>
                <p class="text-sm text-cejam-gray dark:text-gray-400">Aguarde um momento.</p>
            </div>
        `;

  try {
    // Busca TODOS os ramais com paginação automática
    todosOsRamais = await buscarTodosRamais();

    // Ordenação alfabética por nome
    todosOsRamais.sort((a, b) => (a.nome || "").localeCompare(b.nome || ""));

    // Renderiza tudo
    renderizarSidebar();
    renderizarCards(todosOsRamais);
  } catch (error) {
    console.error("Falha ao buscar ramais:", error);
    container.innerHTML = `
                <div class="col-span-full text-center py-10">
                    <p class="text-xl font-bold text-red-500">Erro de Conexão</p>
                    <p class="text-sm text-gray-500 mb-4">${error.message}</p>
                    <button onclick="init()" class="bg-cejam-blue text-white px-4 py-2 rounded hover:bg-cejam-cyan transition">
                        Tentar Novamente
                    </button>
                    <p class="text-xs text-gray-400 mt-4 max-w-md mx-auto">
                        Dica: Se você está usando um IP direto (189...), verifique se o navegador não está bloqueando o certificado de segurança (SSL).
                    </p>
                </div>
            `;
    contador.innerText = "Erro";
  }
}

// --- 4. LÓGICA DE RENDERIZAÇÃO ---

function renderizarCards(lista) {
  const container = document.getElementById("lista-ramais");
  const contador = document.getElementById("contador");

  contador.innerText = `${lista.length} Ramais encontrados`;

  if (lista.length === 0) {
    container.innerHTML = `
                <div class="col-span-full text-center py-20 opacity-0 animate-fade-up">
                    <p class="text-xl font-bold text-cejam-gray dark:text-gray-300">Nenhum ramal encontrado.</p>
                    <p class="text-sm text-gray-500">Tente buscar por outro termo.</p>
                </div>
            `;
    return;
  }

  container.innerHTML = lista
    .map((item, index) => {
      const delayStyle =
        index < 15 ? `style="animation-delay: ${index * 50}ms"` : "";

      // Tratamento de falhas nos dados (caso venha null da API)
      const nome = item.nome || "Sem Nome";
      const setor = item.grupo_ramais || "Geral";
      const ramal = item.numero || "---";

      return `
                <div class="bg-white dark:bg-gradient-to-br dark:from-cejam-darkCard dark:to-[#1a2542] rounded-xl p-5 border border-transparent dark:border-white/10 hover:border-cejam-cyan shadow-sm hover:shadow-lg dark:shadow-none transition-all duration-500 group relative overflow-hidden flex flex-col justify-between h-full opacity-0 animate-fade-up" ${delayStyle}>
                    
                    <div class="absolute left-0 top-0 bottom-0 w-1 bg-cejam-cyan opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    
                    <div class="flex justify-between items-start pl-3">
                        <div>
                            <span class="text-[10px] font-bold text-cejam-gray dark:text-cejam-cyan uppercase tracking-wider mb-2 block font-brand opacity-80">
                                ${setor}
                            </span>
                            <h3 class="text-xl font-bold text-cejam-blue dark:text-white leading-tight mb-1">
                                ${nome}
                            </h3>
                        </div>
                    </div>

                    <div class="mt-5 flex items-center justify-between border-t border-gray-100 dark:border-white/10 pt-4 pl-3">
                         <span class="text-xs text-gray-400 dark:text-gray-400 uppercase font-semibold tracking-widest">Ramal</span>
                         
                         <button onclick="copiarRamal('${ramal}')" title="Copiar" 
                            class="flex items-center gap-2 group/btn active:scale-95 transition-transform bg-gray-50 dark:bg-black/20 px-3 py-1 rounded-lg hover:bg-cejam-cyan/10">
                            
                            <span class="text-2xl font-black text-cejam-blue dark:text-white font-brand group-hover/btn:text-cejam-cyan transition-colors">
                                ${ramal}
                            </span>
                            
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400 group-hover/btn:text-cejam-cyan transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                            </svg>
                         </button>
                    </div>
                </div>
            `;
    })
    .join("");
}

function renderizarSidebar() {
  const nav = document.getElementById("sidebar-nav");
  // Extrai setores únicos e remove nulos/vazios
  const setoresUnicos = [
    ...new Set(todosOsRamais.map((item) => item.grupo_ramais || "Outros")),
  ]
    .filter((s) => s)
    .sort();

  const listaSetores = ["todos", ...setoresUnicos];

  nav.innerHTML = listaSetores
    .map((setor) => {
      const isTodos = setor === "todos";
      const label = isTodos ? "Todos os Setores" : setor;
      const isActive = setorAtivo === setor;

      const activeClasses =
        "bg-cejam-blue text-white shadow-md border-l-4 border-cejam-cyan";
      const inactiveClasses =
        "text-cejam-gray dark:text-gray-300 hover:bg-white dark:hover:bg-white/5 hover:text-cejam-cyan dark:hover:text-white border-l-4 border-transparent";

      return `
                <button onclick="filtrarPorSetor('${setor}')" 
                    class="w-full text-left px-4 py-3 rounded-r-lg text-sm font-bold transition-all mb-1 ${isActive ? activeClasses : inactiveClasses}">
                    ${label}
                </button>
            `;
    })
    .join("");

  const mobileSelect = document.getElementById("mobile-sector-select");
  if (mobileSelect) {
    // Guarda o valor atual para não perder seleção ao renderizar
    const valorAtual = mobileSelect.value;

    mobileSelect.innerHTML = listaSetores
      .map((setor) => {
        const label = setor === "todos" ? "Todos os Setores" : setor;
        return `<option value="${setor}">${label}</option>`;
      })
      .join("");

    // Restaura seleção (ou mantém sincronizado com a sidebar)
    mobileSelect.value = setorAtivo;
  }
}

// --- 4. AÇÕES E EVENTOS ---

function filtrarPorSetor(setor) {
  setorAtivo = setor;
  document.getElementById("search-input").value = "";

  const titulo = document.getElementById("titulo-secao");
  titulo.innerText = setor === "todos" ? "Todos os Ramais" : setor;

  if (setor === "todos") {
    renderizarCards(todosOsRamais);
  } else {
    const filtrados = todosOsRamais.filter(
      (item) => item.grupo_ramais === setor,
    );
    renderizarCards(filtrados);
  }
  renderizarSidebar();
}

document.getElementById("search-input").addEventListener("input", (e) => {
  const termo = e.target.value.toLowerCase();

  if (termo.length > 0 && setorAtivo !== "todos") {
    setorAtivo = "todos";
    renderizarSidebar();
    document.getElementById("titulo-secao").innerText = "Resultado da Busca";
  }

  const filtrados = todosOsRamais.filter((item) => {
    const nome = (item.nome || "").toLowerCase();
    const ramal = (item.numero || "").toLowerCase();
    const setor = (item.grupo_ramais || "").toLowerCase();
    return (
      nome.includes(termo) || ramal.includes(termo) || setor.includes(termo)
    );
  });

  renderizarCards(filtrados);
});

function copiarRamal(ramal) {
  navigator.clipboard.writeText(ramal).then(() => {
    const toast = document.getElementById("toast");
    const msg = document.getElementById("toast-msg");

    msg.innerText = `Ramal ${ramal} copiado!`;

    // Mostra o toast (sobe e aparece)
    toast.classList.remove("translate-y-20", "opacity-0");

    // Esconde depois de 3 segundos
    setTimeout(() => {
      toast.classList.add("translate-y-20", "opacity-0");
    }, 3000);
  });
}

// Inicia o sistema
init();

// --- LÓGICA DO DARK MODE ---
const html = document.documentElement;

// Função chamada pelo botão
function toggleTheme() {
  if (html.classList.contains("dark")) {
    html.classList.remove("dark");
    localStorage.setItem("theme", "light");
  } else {
    html.classList.add("dark");
    localStorage.setItem("theme", "dark");
  }
}

// Verifica preferência ao carregar
function checkTheme() {
  const savedTheme = localStorage.getItem("theme");
  const systemPrefersDark = window.matchMedia(
    "(prefers-color-scheme: dark)",
  ).matches;

  // Se tiver salvo 'dark' OU (não tiver salvo nada E o sistema for dark)
  if (savedTheme === "dark" || (!savedTheme && systemPrefersDark)) {
    html.classList.add("dark");
  } else {
    html.classList.remove("dark");
  }
}

checkTheme();
