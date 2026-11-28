// =============================================================
// app.js — todo o JavaScript do SenseWay, organizado por função.
// Cada seção junta os dados e a tela daquela função.
//
//   1. Base         configuração, leitura do banco, chamadas à API e memória da aba
//   2. Segurança    proteção contra XSS, validações, sessão e proteção das páginas
//   3. Interface    ícones, formatos, formulários, troca de telas, cabeçalho, rodapé e animações
//   4. Termo (LGPD) texto do termo, aceite obrigatório e registro do consentimento
//   5. Acesso       entrar, criar conta, nova senha e sair
//   6. Locais       lista, busca, detalhe, favoritos e mensagem para a empresa
//   7. Avaliações   enviar e listar avaliações
//   8. Perfil       dados pessoais, tutelados, preferências e exclusão da conta
//   9. Empresa      acesso da empresa, meus locais e cadastro de local
//  10. Mensagens    conversas com os usuários e respostas da empresa
//  11. Tema         modo escuro em todo o site, lembrado no navegador
//  12. Início       monta a página e roda a tela certa
//
// Segurança: tudo no navegador pode ser visto pelo F12. Senha nunca
// é guardada nem conferida aqui (quem confere é o back-end) e todo
// texto do banco só vira HTML passando por esc() ou textContent (XSS).
// =============================================================

// =============================================================
// 1. BASE: configuração, leitura do banco, chamadas à API e memória da aba
// =============================================================

const CONFIG = {
  modo: 'mock', // troque para 'api' quando o back-end existir
  urlApi: 'http://localhost:3000/api'
};

const RAIZ = new URL('../', import.meta.url);

const MOCK = CONFIG.modo === 'mock';

const CHAVE_MEMORIA = 'senseway-mock';

const IMAGEM_PADRAO = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#ece9f5"/>' +
  '<g fill="none" stroke="#a294c9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">' +
  '<rect x="140" y="105" width="120" height="90" rx="10"/><circle cx="172" cy="135" r="10"/>' +
  '<polyline points="140 180 185 145 215 170 235 155 260 175"/></g></svg>'
);

const rota = (caminho) => new URL(caminho, RAIZ).href;

const $ = (seletor, raiz = document) => raiz.querySelector(seletor);

// Modo 'mock': lê data/banco.json e guarda as alterações na sessionStorage
// (somem ao fechar a aba). Modo 'api': chama o back-end real.
let bancoCarregado;

async function banco() {
  bancoCarregado ??= fetch(rota('data/banco.json')).then((resposta) => {
    if (!resposta.ok) throw new Error('Não foi possível carregar os dados.');
    return resposta.json();
  });
  return structuredClone(await bancoCarregado);
}

async function chamarApi(caminho, { metodo = 'GET', corpo } = {}) {
  const resposta = await fetch(CONFIG.urlApi + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include', // a sessão real vive num cookie HttpOnly do servidor
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  if (resposta.status === 401) { // sessão inválida ou expirada no servidor
    irParaLogin(document.body.dataset.area === 'empresa' ? 'empresa' : 'usuario', true);
    throw new Error('Sua sessão expirou. Entre novamente.');
  }
  if (!resposta.ok) {
    const erro = await resposta.json().catch(() => ({}));
    throw new Error(erro.mensagem || `Erro ${resposta.status}.`);
  }
  return resposta.status === 204 ? null : resposta.json();
}

function memoria() {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_MEMORIA)) || {};
  } catch {
    return {};
  }
}

function alterarMemoria(alteracao) {
  const m = memoria();
  alteracao(m);
  try {
    sessionStorage.setItem(CHAVE_MEMORIA, JSON.stringify(m));
  } catch {
    // navegador bloqueou o armazenamento: o mock segue sem memória
  }
}

function apagarMemoria() {
  try {
    sessionStorage.removeItem(CHAVE_MEMORIA);
  } catch {
    // nada a apagar
  }
}

const proximoId = (lista) => lista.reduce((maior, item) => Math.max(maior, item.id), 0) + 1;

const agoraIso = () => new Date().toISOString().slice(0, 19);

const parametro = (nome) => new URLSearchParams(location.search).get(nome);

const ir = (pagina) => { location.href = pagina; };

// Cada página diz qual tela é em <body data-pagina="...">; o código de cada uma
// fica na seção da sua função, em Object.assign(TELAS, { ... }).
const TELAS = {};

// =============================================================
// 2. SEGURANÇA: proteção contra XSS, validações, sessão e proteção das páginas
// =============================================================

// Escapa texto antes de virar HTML (proteção contra XSS). SEMPRE use com dados.
function esc(texto) {
  const trocas = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(texto ?? '').replace(/[&<>"']/g, (c) => trocas[c]);
}

// Validações: conforto do usuário; o back-end valida de novo.
const LIMITES = { nome: 120, email: 254, senha: 128, texto: 2000 };

function exigir(valor, mensagem, limite = LIMITES.texto) {
  if (!valor || !String(valor).trim()) throw new Error(mensagem);
  if (String(valor).length > limite) throw new Error(`Use no máximo ${limite} caracteres.`);
}

function validarEmail(email) {
  exigir(email, 'Informe o e-mail.', LIMITES.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) throw new Error('Informe um e-mail válido, como nome@exemplo.com.');
}

function validarSenha(senha) {
  if (!senha || senha.length < 8 || !/[A-Za-zÀ-ÿ]/.test(senha) || !/\d/.test(senha)) {
    throw new Error('A senha precisa ter pelo menos 8 caracteres, com letras e números.');
  }
  if (senha.length > LIMITES.senha) throw new Error(`A senha pode ter no máximo ${LIMITES.senha} caracteres.`);
}

// Data de nascimento: não pode ser no futuro nem antes de 1900
function validarNascimento(data) {
  if (!data) return;
  const dia = new Date(`${data}T00:00:00`);
  if (Number.isNaN(dia.getTime()) || dia > new Date() || dia.getFullYear() < 1900) {
    throw new Error('Informe uma data de nascimento válida.');
  }
}

// Fotos: só JPG, PNG ou WEBP de até 5 MB
const FOTO = { tipos: ['image/jpeg', 'image/png', 'image/webp'], tamanhoMaximo: 5 * 1024 * 1024 };

function validarImagem(arquivo) {
  if (!FOTO.tipos.includes(arquivo.type)) throw new Error('Envie uma foto JPG, PNG ou WEBP.');
  if (arquivo.size > FOTO.tamanhoMaximo) throw new Error('A foto pode ter no máximo 5 MB.');
}

// Sessão do modo de teste: só guarda quem entrou. No back-end real, quem manda
// é o cookie de sessão; o 401 de chamarApi() leva de volta para o login.
function iniciarSessao(tipo, id) {
  alterarMemoria((m) => { m.sessao = { tipo, id }; });
}

// Leva ao login guardando para onde voltar depois (só caminhos do próprio site)
function irParaLogin(tipo, expirou) {
  const pagina = tipo === 'empresa' ? 'empresa/acesso.html' : 'pages/acesso.html';
  const aqui = location.href.slice(RAIZ.href.length);
  const url = new URL(rota(pagina));
  url.searchParams.set('voltar', aqui);
  if (expirou) url.searchParams.set('expirou', '1');
  location.replace(url.href);
}

// Evita redirecionamento aberto: só aceita páginas conhecidas do SenseWay
function destinoSeguro(valor) {
  if (!valor || !/^(pages|empresa)\/[a-z-]+\.html(\?[\w=&%.-]*)?(#[\w-]*)?$/.test(valor)) return null;
  return rota(valor);
}

// Páginas da área do usuário e da empresa exigem login
const TIPO_DA_AREA = { usuario: 'usuario', empresa: 'empresa' }[document.body.dataset.area];

function protegerPagina() {
  if (!MOCK || !TIPO_DA_AREA) return true; // no modo 'api', o servidor responde 401 e chamarApi() redireciona
  if (memoria().sessao?.tipo === TIPO_DA_AREA) return true;
  irParaLogin(TIPO_DA_AREA);
  return false;
}

// =============================================================
// 3. INTERFACE: ícones, formatos, formulários, troca de telas, cabeçalho, rodapé e animações
// =============================================================

const ICONES = {
  'seta-esquerda': '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  'seta-direita': '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  coracao: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  envelope: '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/>',
  mais: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  lapis: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  baloes: '<path d="M14 9a2 2 0 0 1-2 2H6l-3 3V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2z"/><path d="M18 9h1a2 2 0 0 1 2 2v10l-3-3h-6a2 2 0 0 1-2-2v-1"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  'check-circulo': '<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><polyline points="22 4 12 14 9 11"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="8"/>',
  olho: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  'olho-fechado': '<path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2m-6.7-1.1a3 3 0 1 1-4.2-4.2"/><line x1="1" y1="1" x2="23" y2="23"/>',
  upload: '<polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.4 18.4A5 5 0 0 0 18 9h-1.3A8 8 0 1 0 3 16.3"/>',
  busca: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.7" y2="16.7"/>',
  cadeado: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  predio: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="22" x2="9" y2="18"/><line x1="15" y1="22" x2="15" y2="18"/><line x1="8" y1="6" x2="8" y2="6"/><line x1="12" y1="6" x2="12" y2="6"/><line x1="16" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10"/><line x1="12" y1="10" x2="12" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="8" y2="14"/><line x1="12" y1="14" x2="12" y2="14"/><line x1="16" y1="14" x2="16" y2="14"/>',
  editar: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  lampada: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  usuario: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  traco: '<line x1="6" y1="12" x2="18" y2="12"/>',
  sol: '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.9" y1="4.9" x2="6.3" y2="6.3"/><line x1="17.7" y1="17.7" x2="19.1" y2="19.1"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.9" y1="19.1" x2="6.3" y2="17.7"/><line x1="17.7" y1="6.3" x2="19.1" y2="4.9"/>',
  lua: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  menu: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>'
};

const icone = (nome) =>
  `<svg class="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONES[nome] || ''}</svg>`;

function desenharIcones(raiz = document) {
  raiz.querySelectorAll('[data-icone]').forEach((el) => { el.innerHTML = icone(el.dataset.icone); });
}

function caminhoImagem(caminho) {
  if (!caminho) return IMAGEM_PADRAO;
  return /^(https?:|data:|blob:)/.test(caminho) ? caminho : rota(caminho);
}

const iniciais = (nome) =>
  String(nome || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

function formatarData(iso) {
  if (!iso) return '';
  const [ano, mes, dia] = iso.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

const formatarHora = (iso) => (iso ? iso.slice(11, 16) : '');

const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

const formatarDataCurta = (iso) => `${iso.slice(8, 10)} ${MESES[Number(iso.slice(5, 7)) - 1]}`;

const selos = (recursos) => recursos.map((r) => `<span class="selo">${esc(r)}</span>`).join('');

function mostrarMensagem(form, texto, tipo = 'erro') {
  const caixa = $('[data-mensagem]', form);
  if (!caixa) return;
  caixa.textContent = texto;
  caixa.className = `mensagem-form${texto ? ` mensagem-form--${tipo}` : ''}`;
}

// Liga um formulário: junta os campos em { name: valor } e mostra erros na tela
function aoEnviar(form, acao) {
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const botao = $('[type="submit"]', form);
    if (botao) botao.disabled = true;
    mostrarMensagem(form, '');
    try {
      await acao(Object.fromEntries(new FormData(form)), form);
    } catch (erro) {
      mostrarMensagem(form, erro.message || 'Algo deu errado. Tente novamente.');
    } finally {
      if (botao) botao.disabled = false;
    }
  });
}

// Várias telas na mesma página, trocadas pelo # do endereço (ex.: acesso.html#cadastro).
// Cada <div data-modo="..." data-titulo="..."> é uma tela; a primeira é a padrão.
function alternarModos(aoMudar) {
  const modos = [...document.querySelectorAll('[data-modo]')];
  const mostrar = (inicial) => {
    const hash = location.hash.slice(1);
    let ativo = hash ? modos.find((m) => m.dataset.modo === hash) : modos[0];
    if (!ativo && !inicial) return; // âncora que não é tela: mantém a atual
    ativo ||= modos[0];
    modos.forEach((m) => { m.hidden = m !== ativo; });
    document.title = `${ativo.dataset.titulo} | SenseWay`;
    if (ativo.dataset.nav) {
      document.querySelectorAll('[data-nav-link]').forEach((a) => {
        if (a.dataset.navLink === ativo.dataset.nav) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }
    if (!inicial) {
      scrollTo(0, 0);
      document.getElementById('menu-site')?.hidePopover?.(); // fecha o menu do celular
    }
    aoMudar?.(ativo.dataset.modo);
  };
  addEventListener('hashchange', () => mostrar(false));
  mostrar(true);
}

function montarLayout() {
  const { area = 'publico', nav: atual } = document.body.dataset;
  const link = (href, texto, nav, extra = '') =>
    `<li><a href="${rota(href)}" data-nav-link="${nav}"${nav === atual ? ' aria-current="page"' : ''}${extra}><span>${texto}</span></a></li>`;

  // Botão "?" com o que cada item do menu faz (aparece ao passar o mouse ou tocar)
  const ajuda = (itens) => `<div class="ajuda">
    <button type="button" class="ajuda-botao" aria-label="O que tem em cada menu" aria-describedby="ajuda-balao">?</button>
    <div class="ajuda-balao" id="ajuda-balao" role="tooltip">
      <p class="ajuda-titulo">O que tem em cada menu</p>
      <dl>${itens.map(([nome, texto]) => `<dt>${nome}</dt><dd>${texto}</dd>`).join('')}</dl>
    </div>
  </div>`;

  const botaoTema = '<button type="button" class="btn-tema" data-alternar-tema aria-label="Ativar modo escuro"></button>'; // ligarTema() cuida do clique

  const botaoSair = '<button type="button" class="btn btn--sair btn--pequeno" data-sair>Sair</button>';
  // No computador o menu fica aberto no cabeçalho; no celular vira um painel que o
  // botão "Menu" abre e fecha (popover do próprio HTML, sem JavaScript)
  const menu = (conteudo) => `<div id="menu-site" class="menu-site" popover>${conteudo}</div>`;
  const botaoMenu = `<button type="button" class="menu-botao" popovertarget="menu-site" aria-label="Abrir menu">${icone('menu')} Menu</button>`;

  const navs = {
    usuario: `${menu(`<nav class="nav" aria-label="Navegação principal"><ul>
      ${link('pages/locais.html', 'Explorar locais', 'locais')}
      ${link('pages/locais.html#favoritos', 'Favoritos', 'favoritos')}
      ${link('pages/avaliacoes.html', 'Avaliações', 'avaliacoes')}
      ${link('pages/locais.html#mensagens', 'Mensagens', 'mensagens')}
      ${link('pages/perfil.html', 'Meu perfil', 'perfil')}
    </ul></nav>${botaoTema}${botaoSair}`)}${ajuda([
      ['Explorar locais', 'Locais ordenados pelo que combina com o seu questionário.'],
      ['Favoritos', 'Os locais que você salvou tocando no coração.'],
      ['Avaliações', 'As avaliações que você enviou e o formulário para avaliar um local.'],
      ['Mensagens', 'Suas conversas com as empresas e as respostas delas.'],
      ['Meu perfil', 'Seus dados, tutelados, questionário e privacidade.'],
      ['Sair', 'Encerra a sessão e apaga os dados guardados nesta aba.']
    ])}${botaoMenu}`,
    empresa: `${menu(`<nav class="nav nav--empresa" aria-label="Navegação da empresa"><ul>
      ${link('empresa/meus-locais.html', 'Meus locais', 'meus-locais')}
      ${link('empresa/meus-locais.html#cadastro', 'Cadastrar local', 'cadastrar-local')}
      ${link('empresa/meus-locais.html#questionario', 'Questionário', 'questionario')}
      ${link('empresa/meus-locais.html#mensagens', 'Mensagens', 'mensagens')}
    </ul></nav>
      <div class="chip-empresa"><span class="avatar-iniciais" data-empresa-iniciais>--</span><span data-empresa-nome>Carregando...</span></div>
      ${botaoTema}${botaoSair}`)}${ajuda([
        ['Meus locais', 'Veja e edite os espaços que você já publicou.'],
        ['Cadastrar local', 'Publique um novo espaço com descrição, foto e recursos de acessibilidade.'],
        ['Questionário', 'Conte como o seu estabelecimento recebe pessoas com deficiência e neurodivergentes.'],
        ['Mensagens', 'Leia e responda às dúvidas dos usuários sobre seus locais.'],
        ['Sair', 'Encerra a sessão e apaga os dados guardados nesta aba.']
      ])}${botaoMenu}`,
    'empresa-acesso': `<nav class="nav nav--empresa" aria-label="Navegação da empresa"><ul>
      <li><a href="${rota('empresa/acesso.html')}" aria-current="page"><span>Área da empresa</span></a></li>
    </ul></nav><div class="cabecalho-direita">${botaoTema}</div>`,
    publico: `<div class="cabecalho-direita">${botaoTema}</div>`
  };

  const dicaMarca = 'Voltar para a página inicial'; // a página inicial (index.html) tem cabeçalho próprio
  const cabecalho = `<header class="cabecalho container">
    <a href="${rota('index.html')}" class="marca" aria-label="SenseWay: ${dicaMarca.toLowerCase()}" data-dica="${dicaMarca}">
      <img src="${rota('img/logoSenseWay.jpeg')}" alt="" class="marca-logo"><span class="marca-nome">SenseWay</span>
    </a>${navs[area] || ''}</header>`;
  document.body.insertAdjacentHTML('afterbegin', area.startsWith('empresa') ? `<div class="barra-empresa">${cabecalho}</div>` : cabecalho);

  if (!area.startsWith('empresa')) {
    document.body.insertAdjacentHTML('beforeend', `<footer class="rodape container"><div class="cartao rodape-conteudo">
      <div>
        <p class="rodape-marca">SenseWay</p>
        <p class="texto-suave">Acessibilidade e conforto em cada local.</p>
        <p class="rodape-nota">SenseWay • Uma comunidade por experiências mais inclusivas.</p>
      </div>
      <nav class="rodape-links" aria-label="Links do rodapé">
        <a href="${rota('pages/acesso.html#termos')}">Termo de dados (LGPD)</a>
        <a href="${rota('empresa/acesso.html')}" class="btn btn--secundario">Sou empresa</a>
      </nav></div></footer>`);
  }

  if (area === 'empresa') {
    buscarEmpresa().then((empresa) => {
      document.querySelectorAll('[data-empresa-nome]').forEach((el) => { el.textContent = empresa.nome; });
      document.querySelectorAll('[data-empresa-iniciais]').forEach((el) => { el.textContent = iniciais(empresa.nome); });
    }).catch(() => {});
  }
}

function ligarComportamentosGerais() {
  // Mostrar/ocultar senha
  document.querySelectorAll('[data-alternar-senha]').forEach((botao) => {
    botao.addEventListener('click', () => {
      const campo = document.getElementById(botao.dataset.alternarSenha);
      const mostrar = campo.type === 'password';
      campo.type = mostrar ? 'text' : 'password';
      botao.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
      botao.innerHTML = icone(mostrar ? 'olho' : 'olho-fechado');
    });
  });

  // Botões "Sair": encerram a sessão e apagam os dados da aba
  document.querySelectorAll('[data-sair]').forEach((botao) => {
    botao.addEventListener('click', async () => {
      await sair();
      location.href = rota('index.html');
    });
  });

  // Esc fecha o balão de ajuda do menu
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.activeElement?.closest('.ajuda')) document.activeElement.blur();
  });

  // "Voltar" volta para a página anterior quando ela é do próprio site
  document.querySelectorAll('[data-voltar]').forEach((link) => {
    link.addEventListener('click', (evento) => {
      if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
        evento.preventDefault();
        history.back();
      }
    });
  });

  // Imagem que não carregou vira a imagem padrão (inclusive as criadas pelo JS)
  const usarPadrao = (img) => {
    if (img.src === IMAGEM_PADRAO) return; // já é a padrão: evita repetir
    img.src = IMAGEM_PADRAO;
  };
  document.querySelectorAll('img').forEach((img) => { if (img.complete && img.naturalWidth === 0) usarPadrao(img); });
  document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') usarPadrao(e.target); }, true);

  mostrarTermo();
}

// Mostra o erro no lugar do "Carregando..." de uma parte da tela
function falhou(raiz, erro) {
  const alvo = raiz && $('.carregando, [data-carregando]', raiz);
  if (alvo) alvo.textContent = erro.message || 'Não foi possível carregar. Recarregue a página.';
  console.error(erro);
}

// =============================================================
// 4. TERMO (LGPD): texto do termo, aceite obrigatório e registro do consentimento
// =============================================================

async function buscarTermo() {
  if (!MOCK) return chamarApi('/termos/atual');
  return (await banco()).termo;
}

// Exige a caixa marcada e devolve o registro do aceite (versão, data e hora)
async function registroDeAceite(aceiteTermos) {
  if (aceiteTermos !== 'sim') {
    throw new Error('Para criar a conta, leia o termo e marque que concorda com o tratamento dos seus dados.');
  }
  return { termoVersao: (await buscarTermo()).versao, aceitoEm: new Date().toISOString() }; // data e hora em UTC, para comprovação
}

// Texto do termo vindo do banco, sempre escapado
const termoHtml = (t) => `
  <h2 class="termo-titulo">${esc(t.titulo)}</h2>
  <p class="termo-versao">Versão ${esc(t.versao)} · atualizado em ${esc(formatarData(t.atualizadoEm))}</p>
  <p>${esc(t.introducao)}</p>
  ${t.secoes.map((s) => `
    <h3>${esc(s.titulo)}</h3>
    ${s.texto ? `<p>${esc(s.texto)}</p>` : ''}
    <ul>${s.itens.map((i) => `<li>${i.destaque ? `<strong>${esc(i.destaque)}</strong> ` : ''}${esc(i.texto)}</li>`).join('')}</ul>`).join('')}`;

function mostrarTermo() {
  const alvos = document.querySelectorAll('[data-termo]');
  if (!alvos.length) return;
  buscarTermo().then((termo) => {
    alvos.forEach((el) => { el.innerHTML = termoHtml(termo); });
    document.querySelectorAll('[data-termo-aceite]').forEach((el) => { el.textContent = termo.aceite; });
  }).catch(() => {
    alvos.forEach((el) => { el.textContent = 'Não foi possível carregar o termo. Recarregue a página para ler antes de aceitar.'; });
  });
}

// =============================================================
// 5. ACESSO: entrar, criar conta, nova senha e sair
// =============================================================

async function login(email, senha) {
  validarEmail(email);
  exigir(senha, 'Informe a senha.', LIMITES.senha);
  if (!MOCK) return chamarApi('/auth/login', { metodo: 'POST', corpo: { email, senha } });
  // Mock aceita qualquer login. No back-end, a senha é conferida com hash.
  iniciarSessao('usuario', (await banco()).usuario.id);
}

async function cadastrarUsuario({ confirmarSenha, aceiteTermos, ...dados }) {
  exigir(dados.nome, 'Informe o nome.', LIMITES.nome);
  validarEmail(dados.email);
  validarNascimento(dados.dataNascimento);
  validarSenha(dados.senha);
  if (dados.senha !== confirmarSenha) throw new Error('As senhas não conferem.');
  const consentimento = await registroDeAceite(aceiteTermos);
  const corpo = { ...dados, consentimento };
  if (!MOCK) return chamarApi('/usuarios', { metodo: 'POST', corpo });
  const { senha, ...perfil } = corpo; // a senha nunca é guardada no navegador
  const id = (await banco()).usuario.id;
  alterarMemoria((m) => { m.usuario = { ...m.usuario, ...perfil, tutor: perfil.tutor === 'sim' }; });
  iniciarSessao('usuario', id);
}

// Troca de senha em dois passos: o back-end envia um código de 6 números por e-mail.
// No modo de teste não existe envio de e-mail: qualquer código de 6 números é aceito.
async function pedirCodigoSenha(email) {
  validarEmail(email);
  if (!MOCK) await chamarApi('/auth/nova-senha/codigo', { metodo: 'POST', corpo: { email: email.trim().toLowerCase() } });
}

async function redefinirSenha({ email, codigo, novaSenha, confirmarSenha }) {
  validarEmail(email);
  if (!/^\d{6}$/.test(codigo || '')) throw new Error('Digite o código de 6 números que enviamos para o seu e-mail.');
  validarSenha(novaSenha);
  if (novaSenha !== confirmarSenha) throw new Error('As senhas não conferem.');
  if (!MOCK) return chamarApi('/auth/nova-senha', { metodo: 'POST', corpo: { email: email.trim().toLowerCase(), codigo, novaSenha } });
}

// Sair apaga tudo o que ficou na aba (protege quem usa computador compartilhado)
async function sair() {
  if (!MOCK) await chamarApi('/auth/logout', { metodo: 'POST' });
  apagarMemoria();
}

// Aviso no login quando a pessoa chegou por uma página protegida
function avisoDeLogin(form) {
  if (!parametro('voltar')) return;
  mostrarMensagem(form, parametro('expirou') === '1'
    ? 'Sua sessão expirou por inatividade. Entre novamente para continuar.'
    : 'Entre na sua conta para continuar.', 'aviso');
}

Object.assign(TELAS, {
  // ---------- pages/acesso.html (#entrar | #cadastro | #nova-senha | #termos) ----------
  acesso() {
    alternarModos();
    const formLogin = $('#form-login');
    avisoDeLogin(formLogin);
    aoEnviar(formLogin, async (dados) => {
      await login(dados.email, dados.senha);
      ir(destinoSeguro(parametro('voltar')) || 'locais.html');
    });

    const form = $('#form-cadastro');
    const conferir = () => {
      const { senha, confirmarSenha } = form.elements;
      confirmarSenha.setCustomValidity(confirmarSenha.value && confirmarSenha.value !== senha.value ? 'As senhas não conferem.' : '');
    };
    form.elements.senha.addEventListener('input', conferir);
    form.elements.confirmarSenha.addEventListener('input', conferir);
    aoEnviar(form, async (dados) => {
      await cadastrarUsuario(dados);
      ir(dados.tutor === 'sim' ? 'perfil.html#tutelado' : 'perfil.html#preferencias');
    });

    // Nova senha em dois passos: 1) e-mail recebe o código  2) código + nova senha
    const formCodigo = $('#form-codigo');
    const formSenha = $('#form-nova-senha');
    const avisoCodigo = $('#aviso-codigo');
    const campoCodigo = formSenha.elements.codigo;
    let emailDoCodigo = '';

    const enviarCodigo = async (email) => {
      await pedirCodigoSenha(email);
      emailDoCodigo = email.trim();
      avisoCodigo.textContent = `Enviamos um código de 6 números para ${emailDoCodigo}. Ele vale por 10 minutos.`
        + (MOCK ? ' Modo de teste, sem envio de e-mail: digite qualquer código de 6 números.' : ' Confira também a caixa de spam.');
      formCodigo.hidden = true;
      formSenha.hidden = false;
      campoCodigo.focus();
    };
    const voltarAoPasso1 = () => {
      formSenha.reset();
      mostrarMensagem(formSenha, '');
      formSenha.hidden = true;
      formCodigo.hidden = false;
    };

    aoEnviar(formCodigo, (dados) => enviarCodigo(dados.email));
    $('#reenviar-codigo').addEventListener('click', async () => {
      try {
        await enviarCodigo(emailDoCodigo);
        mostrarMensagem(formSenha, 'Enviamos um novo código.', 'sucesso');
      } catch (erro) {
        mostrarMensagem(formSenha, erro.message);
      }
    });
    $('#trocar-email').addEventListener('click', voltarAoPasso1);
    aoEnviar(formSenha, async (dados) => {
      await redefinirSenha({ ...dados, email: emailDoCodigo });
      mostrarMensagem(formSenha, 'Senha alterada! Levando você para o login...', 'sucesso');
      setTimeout(() => {
        voltarAoPasso1();
        formCodigo.reset();
        if (parametro('para') === 'empresa') ir('../empresa/acesso.html'); // veio da área da empresa
        else location.hash = 'entrar';
      }, 1200);
    });
  }
});

// =============================================================
// 6. LOCAIS: lista, busca, detalhe, favoritos e mensagem para a empresa
// =============================================================

// Junta os registros do JSON com os criados/editados na sessão
async function todosLocais() {
  const alterados = memoria().locais || [];
  const locais = (await banco()).locais.map((l) => alterados.find((a) => a.id === l.id) || l);
  alterados.forEach((a) => { if (!locais.some((l) => l.id === a.id)) locais.push(a); });
  return locais;
}

async function listarLocais() {
  if (!MOCK) return chamarApi('/locais');
  return (await todosLocais()).filter((l) => l.publicado);
}

async function buscarLocal(id) {
  if (!/^\d+$/.test(String(id))) throw new Error('Local não encontrado.');
  if (!MOCK) return chamarApi(`/locais/${encodeURIComponent(id)}`);
  const local = (await todosLocais()).find((l) => l.id === Number(id));
  if (!local) throw new Error('Local não encontrado.');
  return local;
}

async function listarIdsFavoritos() {
  if (!MOCK) return chamarApi('/usuarios/me/favoritos/ids');
  return memoria().favoritos || (await banco()).favoritos;
}

async function listarLocaisFavoritos() {
  if (!MOCK) return chamarApi('/usuarios/me/favoritos');
  const [ids, locais] = await Promise.all([listarIdsFavoritos(), listarLocais()]);
  return locais.filter((l) => ids.includes(l.id));
}

// Liga/desliga o favorito. Devolve true se ficou favoritado.
async function alternarFavorito(localId) {
  const id = Number(localId);
  if (!MOCK) return (await chamarApi(`/usuarios/me/favoritos/${id}`, { metodo: 'POST' })).favorito;
  const ids = await listarIdsFavoritos();
  const favoritado = !ids.includes(id);
  alterarMemoria((m) => { m.favoritos = favoritado ? [...ids, id] : ids.filter((i) => i !== id); });
  return favoritado;
}

async function enviarMensagem(localId, texto) {
  exigir(texto, 'Escreva a sua mensagem.');
  const corpo = { localId: Number(localId), texto: texto.trim() };
  if (!MOCK) return chamarApi('/mensagens', { metodo: 'POST', corpo });
  // Modo de teste: abre (ou continua) a conversa deste usuário com o local
  const [usuario, todas] = await Promise.all([buscarUsuario(), todasConversas()]);
  const mensagem = { autor: 'usuario', texto: corpo.texto, dataHora: agoraIso() };
  alterarMemoria((m) => {
    m.conversas ??= [];
    let conversa = m.conversas.find((c) => c.localId === corpo.localId && c.usuario.id === usuario.id);
    if (!conversa) {
      conversa = { id: proximoId(todas), localId: corpo.localId, usuario: { id: usuario.id, nome: usuario.nome }, mensagens: [] };
      m.conversas.push(conversa);
    }
    conversa.mensagens.push(mensagem);
  });
}

// Todas as conversas do usuário, da mais recente para a mais antiga
async function listarMinhasConversas() {
  if (!MOCK) return chamarApi('/usuarios/me/conversas');
  const [usuario, todas] = await Promise.all([buscarUsuario(), todasConversas()]);
  return todas
    .filter((c) => c.usuario.id === usuario.id)
    .sort((a, b) => b.mensagens.at(-1).dataHora.localeCompare(a.mensagens.at(-1).dataHora));
}

// Conversa do usuário com a empresa sobre um local (null se ainda não existe)
async function buscarConversaDoLocal(localId) {
  if (!MOCK) return chamarApi(`/usuarios/me/conversas?local=${encodeURIComponent(localId)}`);
  const [usuario, todas] = await Promise.all([buscarUsuario(), todasConversas()]);
  return todas.find((c) => c.localId === Number(localId) && c.usuario.id === usuario.id) || null;
}

// ---------- Sugestões: questionário (anamnese) x recursos do local ----------
// Cada resposta do questionário aponta os recursos que ajudam a pessoa, com um
// peso (3 = muito importante, 1 = ajuda). Locais com mais recursos pedidos sobem.
const NECESSIDADES = [
  { pergunta: 'dificuldadesLocomocao', resposta: 'Sim', recursos: { 'Rampas de acesso': 3, Elevador: 2, 'Banheiro adaptado': 2 } },
  { pergunta: 'recursosAcessibilidade', resposta: 'Sim', recursos: { 'Piso tátil': 1, 'Sinalização inclusiva': 1, 'Cardápio acessível': 1 } },
  { pergunta: 'diagnostico', resposta: 'Sim', recursos: { 'Espaço sensorial': 2, 'Ambiente silencioso': 1 } },
  { pergunta: 'fatoresDesconforto', resposta: 'Música alta', recursos: { 'Ambiente silencioso': 3 } },
  { pergunta: 'fatoresDesconforto', resposta: 'Iluminação forte', recursos: { 'Iluminação suave': 3 } },
  { pergunta: 'fatoresDesconforto', resposta: 'Grande movimentação de pessoas', recursos: { 'Espaço sensorial': 2, 'Ambiente silencioso': 1 } }
];

// "Que tipo de local mais frequenta?" x categoria do local
const CATEGORIA_DO_LOCAL = { Shopping: 'Comércio', Mercado: 'Comércio', Restaurante: 'Alimentação', Parque: 'Lazer', Cinema: 'Cultura' };
const PESO_CATEGORIA = 2;

const semAcento = (texto) => String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// O que a pessoa precisa: { recurso: peso } (vazio = questionário sem necessidades)
function necessidades(respostas) {
  const pesos = {};
  if (!respostas) return pesos;
  NECESSIDADES.forEach((n) => {
    if (![].concat(respostas[n.pergunta] || []).includes(n.resposta)) return;
    Object.entries(n.recursos).forEach(([recurso, peso]) => { pesos[recurso] = Math.max(pesos[recurso] || 0, peso); });
  });
  return pesos;
}

// Compatibilidade de 0 a 100 entre a pessoa e um local, com os motivos
function compatibilidade(local, respostas) {
  const pesos = necessidades(respostas);
  const categorias = (respostas.locaisFrequenta || []).map((c) => CATEGORIA_DO_LOCAL[c]).filter(Boolean);
  const total = Object.values(pesos).reduce((soma, p) => soma + p, 0) + (categorias.length ? PESO_CATEGORIA : 0);
  if (!total) return null;

  const pedidos = Object.keys(pesos).sort((a, b) => pesos[b] - pesos[a]);
  const atende = pedidos.filter((r) => local.recursos.includes(r));
  const faltam = pedidos.filter((r) => !local.recursos.includes(r));
  const frequenta = categorias.includes(local.categoria);
  let pontos = atende.reduce((soma, r) => soma + pesos[r], 0) + (frequenta ? PESO_CATEGORIA : 0);

  // "Quais ambientes costuma evitar?": se citar o tipo deste local, ele desce
  const evita = semAcento(respostas.ambientesEvita);
  const evitado = Boolean(evita) && (evita.includes(semAcento(local.categoria))
    || Object.entries(CATEGORIA_DO_LOCAL).some(([tipo, categoria]) => categoria === local.categoria && evita.includes(semAcento(tipo))));
  if (evitado) pontos -= PESO_CATEGORIA;

  return { porcentagem: Math.max(0, Math.round((pontos / total) * 100)), atende, faltam, frequenta, evitado };
}

// Botão de favorito (coração), com ou sem texto
function botaoFavorito(localId, favoritado, comTexto = false) {
  const rotulo = favoritado ? 'Remover dos favoritos' : 'Salvar nos favoritos';
  return comTexto
    ? `<button type="button" class="btn-pilula" data-favorito="${esc(localId)}" aria-pressed="${favoritado}">${icone('coracao')}<span>${favoritado ? 'Favorito salvo' : 'Salvar favorito'}</span></button>`
    : `<button type="button" class="btn-icone" data-favorito="${esc(localId)}" aria-pressed="${favoritado}" aria-label="${rotulo}" title="${rotulo}">${icone('coracao')}</button>`;
}

// Um único "ouvinte" para todos os corações dentro de `area`
function ligarFavoritos(area, aoMudar) {
  area.addEventListener('click', async (evento) => {
    const botao = evento.target.closest('[data-favorito]');
    if (!botao) return;
    const favoritado = await alternarFavorito(botao.dataset.favorito);
    const rotulo = favoritado ? 'Remover dos favoritos' : 'Salvar nos favoritos';
    botao.setAttribute('aria-pressed', String(favoritado));
    const texto = $('span', botao);
    if (texto) texto.textContent = favoritado ? 'Favorito salvo' : 'Salvar favorito';
    else { botao.setAttribute('aria-label', rotulo); botao.title = rotulo; }
    botao.classList.remove('batida');
    void botao.offsetWidth; // reinicia a animação do pulso
    botao.classList.add('batida');
    aoMudar?.(Number(botao.dataset.favorito), favoritado);
  });
}

Object.assign(TELAS, {
  // ---------- pages/locais.html (#lista | ?id=1#local | #favoritos) ----------
  async locais() {
    const lista = $('#lista-locais');
    const busca = $('#busca-locais');
    const listaFavoritos = $('#lista-favoritos');
    const seletorPessoa = $('#perfil-sugestao');
    const explicacao = $('#sugestao-explicacao');
    let locais = [];
    let favoritos = [];
    let pessoas = []; // você e seus tutelados, cada um com o próprio questionário
    const pessoaEscolhida = () => pessoas.find((p) => p.chave === seletorPessoa.value) || pessoas[0];
    const marcarFavorito = (id, favoritado) => {
      favoritos = favoritado ? [...favoritos, id] : favoritos.filter((i) => i !== id);
    };

    // Explica de quem são as sugestões e o que foi levado em conta
    const mostrarExplicacao = () => {
      const pessoa = pessoaEscolhida();
      if (!pessoa) return;
      const linkQuestionario = `perfil.html${pessoa.tuteladoId ? `?tutelado=${encodeURIComponent(pessoa.tuteladoId)}` : ''}#preferencias`;
      const pedidos = Object.keys(necessidades(pessoa.respostas));
      const frequenta = pessoa.respostas?.locaisFrequenta || [];
      if (!pessoa.respostas) {
        explicacao.innerHTML = `${pessoa.chave === 'voce' ? 'Você' : esc(pessoa.nome)} ainda não respondeu o questionário. <a href="${linkQuestionario}">Responder agora</a> para ver primeiro os locais que combinam.`;
      } else if (!pedidos.length && !frequenta.length) {
        explicacao.innerHTML = `Pelo questionário de ${esc(pessoa.nome)}, nenhum recurso específico é necessário: todos os locais servem. <a href="${linkQuestionario}">Revisar respostas</a>`;
      } else {
        const partes = [pedidos.length && `precisa de ${pedidos.join(', ')}`, frequenta.length && `costuma ir a ${frequenta.join(', ')}`].filter(Boolean);
        explicacao.innerHTML = `Ordenado pelo que combina com ${esc(pessoa.nome)}: ${esc(partes.join('; '))}. <a href="${linkQuestionario}">Revisar respostas</a>`;
      }
    };

    // Quadro de compatibilidade do cartão
    const quadroCompatibilidade = (c, primeiro) => (c ? `
      <div class="compat${primeiro && c.porcentagem > 0 ? ' compat--destaque' : ''}">
        <div class="compat-topo">
          <strong>${primeiro && c.porcentagem > 0 ? 'Mais indicado · ' : ''}${c.porcentagem}% compatível</strong>
          <progress max="100" value="${c.porcentagem}" aria-hidden="true"></progress>
        </div>
        ${c.atende.length || c.frequenta ? `<p class="compat-sim">${icone('check')} ${esc([...c.atende, ...(c.frequenta ? ['tipo de local que frequenta'] : [])].join(' · '))}</p>` : ''}
        ${c.faltam.length ? `<p class="compat-nao">Não tem: ${esc(c.faltam.join(', '))}</p>` : ''}
        ${c.evitado ? '<p class="compat-nao">Tipo de ambiente que costuma evitar</p>' : ''}
      </div>` : '');

    const mostrarLista = () => {
      const termo = semAcento(busca.value.trim());
      const respostas = pessoaEscolhida()?.respostas;
      const filtrados = locais
        .filter((l) => semAcento(`${l.nome} ${l.descricao} ${l.categoria} ${l.recursos.join(' ')}`).includes(termo))
        .map((l) => ({ local: l, compat: respostas ? compatibilidade(l, respostas) : null }))
        .sort((a, b) => (b.compat?.porcentagem ?? 0) - (a.compat?.porcentagem ?? 0));
      lista.innerHTML = filtrados.length
        ? filtrados.map(({ local: l, compat }, i) => `
          <article class="cartao card-local">
            <div class="card-local-topo">
              <h2><a href="locais.html?id=${esc(l.id)}#local">${esc(l.nome)}</a></h2>
              ${botaoFavorito(l.id, favoritos.includes(l.id))}
            </div>
            ${quadroCompatibilidade(compat, i === 0)}
            <p>${esc(l.descricao)}</p>
            <div class="selos">${selos(l.recursos)}</div>
          </article>`).join('')
        : '<p class="carregando">Nenhum local encontrado para essa busca.</p>';
    };

    const mostrarFavoritos = () => {
      const salvos = locais.filter((l) => favoritos.includes(l.id));
      listaFavoritos.innerHTML = salvos.map((l) => `
        <article class="cartao card-favorito">
          <img src="${esc(caminhoImagem(l.foto))}" alt="Foto de ${esc(l.nome)}">
          <div>
            <h2>${icone('coracao')} ${esc(l.nome)}</h2>
            <p>${esc(l.descricao)}</p>
            <div class="grupo-botoes">
              <a href="locais.html?id=${esc(l.id)}#local" class="btn btn--secundario">Ver local</a>
              <button type="button" class="btn btn--sair" data-remover="${esc(l.id)}">Remover</button>
            </div>
          </div>
        </article>`).join('');
      $('#favoritos-vazio').hidden = salvos.length > 0;
    };

    busca.addEventListener('input', mostrarLista);
    seletorPessoa.addEventListener('change', () => {
      mostrarExplicacao();
      mostrarLista();
    });
    ligarFavoritos(lista, marcarFavorito);
    listaFavoritos.addEventListener('click', async (evento) => {
      const botao = evento.target.closest('[data-remover]');
      if (!botao) return;
      marcarFavorito(Number(botao.dataset.remover), await alternarFavorito(botao.dataset.remover));
      mostrarFavoritos();
    });
    // Minhas mensagens: cada conversa abre na página do local
    const mostrarMinhasConversas = async () => {
      const conversas = await listarMinhasConversas();
      const nomeDoLocal = (id) => locais.find((l) => l.id === id)?.nome || 'Local';
      $('#lista-minhas-conversas').innerHTML = conversas.map((c) => {
        const ultima = c.mensagens.at(-1);
        const respondida = ultima.autor === 'empresa';
        return `
        <a href="locais.html?id=${esc(c.localId)}#local" class="cartao minha-conversa">
          <span class="minha-conversa-topo">
            <strong>${esc(nomeDoLocal(c.localId))}</strong>
            <span class="selo ${respondida ? 'selo--sucesso' : ''}">${respondida ? 'Empresa respondeu' : 'Aguardando resposta'}</span>
          </span>
          <span class="conversa-previa">${respondida ? '' : 'Você: '}${esc(ultima.texto)}</span>
          <span class="texto-pequeno">${esc(formatarDataCurta(ultima.dataHora))} · ${esc(formatarHora(ultima.dataHora))}</span>
        </a>`;
      }).join('');
      $('#mensagens-vazio').hidden = conversas.length > 0;
    };

    alternarModos((modo) => {
      if (modo === 'lista') mostrarLista();
      if (modo === 'favoritos') mostrarFavoritos();
      if (modo === 'mensagens') mostrarMinhasConversas().catch((erro) => falhou($('#lista-minhas-conversas'), erro));
    });

    const detalhe = this.detalheLocal(marcarFavorito);
    try {
      let usuario;
      [locais, favoritos, usuario] = await Promise.all([listarLocais(), listarIdsFavoritos(), buscarUsuario()]);
      const temRespostas = (p) => Boolean(p && Object.keys(p).length);
      pessoas = [
        { chave: 'voce', nome: 'você', respostas: temRespostas(usuario.preferencias) ? usuario.preferencias : null },
        ...(usuario.tutelados || []).map((t) => ({ chave: `tutelado-${t.id}`, tuteladoId: t.id, nome: t.nome, respostas: temRespostas(t.preferencias) ? t.preferencias : null }))
      ];
      seletorPessoa.innerHTML = pessoas.map((p) => `<option value="${esc(p.chave)}">${p.chave === 'voce' ? 'Você' : esc(p.nome)}</option>`).join('');
      seletorPessoa.hidden = pessoas.length === 1; // sem tutelados, o título já diz "para você"
      $('#sugestao-voce').hidden = pessoas.length > 1;
      seletorPessoa.value = (pessoas.find((p) => p.respostas) || pessoas[0]).chave; // começa por quem já respondeu
      mostrarExplicacao();
      mostrarLista();
      mostrarFavoritos();
      if (location.hash === '#mensagens') await mostrarMinhasConversas();
    } catch (erro) {
      falhou(lista, erro);
      falhou(listaFavoritos, erro);
    }
    await detalhe;
  },

  // Detalhe de um local (parte da tela de locais: locais.html?id=1#local)
  async detalheLocal(marcarFavorito) {
    const detalhe = $('#detalhe-local');
    const form = $('#form-mensagem');
    const id = parametro('id');
    let local;
    try {
      if (!id) throw new Error('Nenhum local escolhido.');
      let favoritos;
      [local, favoritos] = await Promise.all([buscarLocal(id), listarIdsFavoritos()]);
      $('[data-modo="local"]').dataset.titulo = local.nome;
      if (location.hash === '#local') document.title = `${local.nome} | SenseWay`;
      detalhe.innerHTML = `
        <div class="detalhe-topo">
          <h2>${esc(local.nome)}</h2>
          ${botaoFavorito(local.id, favoritos.includes(local.id), true)}
        </div>
        <img src="${esc(caminhoImagem(local.foto))}" alt="Foto de ${esc(local.nome)}" class="foto-local">
        <p>${esc(local.descricao)}</p>
        <div class="selos">
          <span class="selo selo--lilas">${esc(local.categoria)}</span>
          <span class="selo selo--lilas">${esc(local.cidade)}</span>
          ${selos(local.recursos)}
        </div>
        <div class="detalhe-rodape">
          <span class="texto-pequeno">Já visitou? Conte para a comunidade.</span>
          <a href="avaliacoes.html?local=${esc(local.id)}#nova" class="btn btn--secundario btn--pequeno">Avaliar este local</a>
        </div>`;
    } catch (erro) {
      detalhe.innerHTML = `<p class="carregando">${esc(erro.message)} <a href="#lista">Ver locais</a></p>`;
      form.hidden = true;
      return;
    }
    ligarFavoritos(detalhe, marcarFavorito);

    // Conversa com a empresa: as mensagens enviadas e as respostas aparecem aqui
    const mostrarConversa = async () => {
      const conversa = await buscarConversaDoLocal(id);
      const caixa = $('#conversa-local');
      caixa.hidden = !conversa;
      if (!conversa) return;
      caixa.innerHTML = `<p class="rotulo">Sua conversa com a empresa</p>${conversa.mensagens.map((m) => `
        <div class="balao ${m.autor === 'usuario' ? 'balao--meu' : ''}">
          <p class="balao-autor">${m.autor === 'usuario' ? 'Você' : esc(local.nome)}</p>
          <p>${esc(m.texto)}</p>
          <p class="balao-hora">${esc(formatarDataCurta(m.dataHora))} · ${esc(formatarHora(m.dataHora))}</p>
        </div>`).join('')}`;
    };
    await mostrarConversa();
    aoEnviar(form, async (dados) => {
      await enviarMensagem(id, dados.mensagem);
      form.reset();
      await mostrarConversa();
      mostrarMensagem(form, 'Mensagem enviada! A resposta da empresa aparece aqui, nesta página.', 'sucesso');
    });
  }
});

// =============================================================
// 7. AVALIAÇÕES: enviar e listar avaliações
// =============================================================

async function listarAvaliacoes() {
  if (!MOCK) return chamarApi('/usuarios/me/avaliacoes');
  return [...(memoria().avaliacoes || []), ...(await banco()).avaliacoes];
}

async function enviarAvaliacao(dados) {
  if (!dados.localId) throw new Error('Escolha o local.');
  exigir(dados.experiencia, 'Conte como foi a sua experiência.');
  exigir(dados.nome, 'Informe seu nome.', LIMITES.nome);
  const nota = Number(dados.nota);
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) throw new Error('Escolha uma nota de 1 a 5.');
  const corpo = {
    localId: Number(dados.localId),
    nome: dados.nome.trim(),
    experiencia: dados.experiencia.trim(),
    acessivel: dados.acessivel === 'sim',
    muitoRuido: dados.muitoRuido === 'sim',
    nota
  };
  if (!MOCK) return chamarApi('/avaliacoes', { metodo: 'POST', corpo });
  const nova = { id: proximoId(await listarAvaliacoes()), usuarioId: 1, ...corpo, data: agoraIso().slice(0, 10) };
  alterarMemoria((m) => { m.avaliacoes = [nova, ...(m.avaliacoes || [])]; });
}

Object.assign(TELAS, {
  // ---------- avaliacoes.html (#lista | #nova; ?local=1 já escolhe o local) ----------
  async avaliacoes() {
    const form = $('#form-avaliacao');
    const [locais, usuario] = await Promise.all([listarLocais(), buscarUsuario()]);
    const nomeDoLocal = (id) => locais.find((l) => l.id === id)?.nome || 'Local removido';

    const mostrarLista = async () => {
      const avaliacoes = await listarAvaliacoes();
      $('#lista-avaliacoes').innerHTML = avaliacoes.map((a) => `
        <article class="cartao card-avaliacao">
          <div class="card-avaliacao-topo">
            <div>
              <h2><a href="locais.html?id=${esc(a.localId)}#local">${esc(nomeDoLocal(a.localId))}</a></h2>
              <span class="texto-pequeno">Enviada em ${esc(formatarData(a.data))}</span>
            </div>
            <span class="nota-estrelas" aria-label="Nota ${esc(a.nota)} de 5">${'★'.repeat(a.nota)}${'☆'.repeat(5 - a.nota)}</span>
          </div>
          <p class="card-avaliacao-texto">${esc(a.experiencia)}</p>
          <div class="selos">
            <span class="selo ${a.acessivel ? 'selo--sucesso' : ''}">Local acessível: ${a.acessivel ? 'Sim' : 'Não'}</span>
            <span class="selo">Muitos ruídos: ${a.muitoRuido ? 'Sim' : 'Não'}</span>
          </div>
          <p class="texto-pequeno espaco-acima">Nome: ${esc(a.nome)}</p>
        </article>`).join('');
      $('#avaliacoes-vazio').hidden = avaliacoes.length > 0;
    };

    // Formulário "Deixe seu comentário"
    locais.forEach((l) => form.elements.localId.add(new Option(l.nome, l.id)));
    if (parametro('local')) form.elements.localId.value = parametro('local');
    form.elements.nome.value = usuario.nome;
    aoEnviar(form, async (dados) => {
      await enviarAvaliacao(dados);
      form.reset();
      form.elements.nome.value = usuario.nome;
      await mostrarLista();
      location.hash = 'lista';
    });

    alternarModos();
    await mostrarLista();
  }
});

// =============================================================
// 8. PERFIL: dados pessoais, tutelados, preferências e exclusão da conta
// =============================================================

async function buscarUsuario() {
  if (!MOCK) return chamarApi('/usuarios/me');
  return { ...(await banco()).usuario, ...memoria().usuario };
}

// Foto do perfil: reduzida para no máximo 256 px antes de guardar
async function reduzirFoto(arquivo) {
  validarImagem(arquivo);
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, 256 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement('canvas');
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height);
  return tela.toDataURL('image/jpeg', 0.85);
}

async function atualizarUsuario(dados) {
  exigir(dados.nome, 'Informe o nome.', LIMITES.nome);
  validarEmail(dados.email);
  validarNascimento(dados.dataNascimento);
  const corpo = { ...dados, tutor: dados.tutor === 'sim' };
  if (!MOCK) return chamarApi('/usuarios/me', { metodo: 'PUT', corpo });
  alterarMemoria((m) => { m.usuario = { ...m.usuario, ...corpo }; });
}

async function adicionarTutelado(nome) {
  exigir(nome, 'Informe o nome do tutelado.', LIMITES.nome);
  if (!MOCK) return chamarApi('/usuarios/me/tutelados', { metodo: 'POST', corpo: { nome } });
  const tutelados = (await buscarUsuario()).tutelados || [];
  const novo = { id: proximoId(tutelados), nome: nome.trim(), preferencias: {} };
  alterarMemoria((m) => { m.usuario = { ...m.usuario, tutor: true, tutelados: [...tutelados, novo] }; });
  return novo;
}

// Questionários do usuário e da empresa. As perguntas vêm do banco, cada uma com um tipo:
// 'texto' (resposta escrita), 'unica' (escolhe uma opção) ou 'multipla' (marca várias).
// "outra": true acrescenta o campo "Outra:" para escrever, e "seSim" abre uma caixa
// para escrever só quando a resposta é "Sim".
async function listarPerguntas(tipo) {
  if (!MOCK) return chamarApi(`/questionario/${tipo}`);
  return (await banco()).questionario[tipo];
}

function perguntasHtml(perguntas) {
  return perguntas.map((p) => {
    const id = esc(p.id);
    if (p.tipo === 'texto') {
      return `
      <div class="pergunta campo campo--branco">
        <label for="q-${id}">${esc(p.texto)}</label>
        <input type="text" id="q-${id}" name="${id}" maxlength="${LIMITES.texto}" required>
      </div>`;
    }
    const simNao = p.opcoes.join() === 'Sim,Não'; // Sim/Não fica na mesma linha da pergunta
    const entrada = p.tipo === 'unica' ? 'radio' : 'checkbox';
    const obrigatoria = p.tipo === 'unica' && !p.outra ? ' required' : '';
    return `
      <fieldset class="pergunta${simNao ? '' : ' pergunta--lista'}">
        <legend>${esc(p.texto)}</legend>
        <div class="${simNao ? 'opcoes-radio' : 'opcoes-checkbox'}">
          ${p.opcoes.map((o) => `<label><input type="${entrada}" name="${id}" value="${esc(o)}"${obrigatoria}> ${esc(o)}</label>`).join('')}
        </div>
        ${p.seSim ? `<div class="campo campo--branco pergunta-extra"><label for="q-${esc(p.seSim.id)}">${esc(p.seSim.texto)}</label><textarea id="q-${esc(p.seSim.id)}" name="${esc(p.seSim.id)}" maxlength="${LIMITES.texto}"></textarea></div>` : ''}
        ${p.outra ? `<div class="campo campo--branco pergunta-outra"><label for="q-${id}-outra">Outra:</label><input type="text" id="q-${id}-outra" name="${id}Outra" maxlength="${LIMITES.nome}"></div>` : ''}
      </fieldset>`;
  }).join('');
}

// Lê as respostas do formulário: só aceita as perguntas e as opções do banco
function lerRespostas(form, perguntas) {
  const dados = new FormData(form);
  const respostas = {};
  perguntas.forEach((p) => {
    const valores = dados.getAll(p.id).map((v) => String(v).trim());
    const outra = p.outra ? String(dados.get(`${p.id}Outra`) || '').trim() : '';
    if (p.tipo === 'texto') {
      exigir(valores[0], `Responda: ${p.texto}`);
      respostas[p.id] = valores[0];
    } else {
      const validas = valores.filter((v) => p.opcoes.includes(v));
      if (p.tipo === 'unica' && !validas.length && !outra) throw new Error(`Responda: ${p.texto}`);
      respostas[p.id] = p.tipo === 'unica' ? validas[0] || '' : validas;
    }
    if (p.seSim && respostas[p.id] === 'Sim') {
      const extra = String(dados.get(p.seSim.id) || '').trim();
      exigir(extra, `Responda: ${p.seSim.texto}`);
      respostas[p.seSim.id] = extra;
    }
    if (outra) {
      exigir(outra, '', LIMITES.nome);
      respostas[`${p.id}Outra`] = outra;
    }
  });
  return respostas;
}

// Marca no formulário as respostas já salvas
function preencherRespostas(form, salvas) {
  Object.entries(salvas || {}).forEach(([nome, valor]) => {
    form.querySelectorAll(`[name="${CSS.escape(nome)}"]`).forEach((campo) => {
      if (campo.type === 'radio' || campo.type === 'checkbox') campo.checked = [].concat(valor).includes(campo.value);
      else campo.value = valor;
    });
  });
}

// Mostra uma pergunta por vez, com a barra de progresso em cima e "Próximo" embaixo.
// Cada pergunta é conferida antes de avançar; na última, o botão conclui.
function questionarioEmPassos(form, perguntas, aoConcluir) {
  const caixas = [...form.querySelectorAll('.pergunta')];
  const anterior = $('[data-anterior]', form);
  const proximo = $('[data-proximo]', form);
  const barra = $('[data-progresso-barra]', form);
  let atual = 0;
  form.noValidate = true; // quem confere é o lerRespostas(), passo a passo

  const mostrar = (focar) => {
    const ultima = atual === caixas.length - 1;
    const porcentagem = Math.round(((atual + 1) / caixas.length) * 100);
    caixas.forEach((caixa, i) => { caixa.hidden = i !== atual; });
    $('[data-progresso-texto]', form).textContent = `Pergunta ${atual + 1} de ${caixas.length}`;
    barra.style.width = `${porcentagem}%`;
    barra.parentElement.setAttribute('aria-valuenow', porcentagem);
    anterior.hidden = atual === 0;
    proximo.innerHTML = ultima ? esc(proximo.dataset.concluir) : `Próximo ${icone('seta-direita')}`;
    mostrarMensagem(form, '');
    if (focar) $('input', caixas[atual])?.focus();
  };

  form.addEventListener('input', () => mostrarMensagem(form, '')); // aviso some ao responder

  anterior.addEventListener('click', () => { atual -= 1; mostrar(true); });
  aoEnviar(form, async () => {
    lerRespostas(form, [perguntas[atual]]); // erro aqui aparece no formulário
    if (atual < caixas.length - 1) {
      atual += 1;
      mostrar(true);
      return;
    }
    await aoConcluir(lerRespostas(form, perguntas));
  });
  mostrar(false);
}

// Respostas do usuário (tuteladoId vazio) ou de um tutelado
async function salvarQuestionario(respostas, tuteladoId) {
  if (!MOCK) {
    const caminho = tuteladoId
      ? `/usuarios/me/tutelados/${encodeURIComponent(tuteladoId)}/preferencias`
      : '/usuarios/me/preferencias';
    return chamarApi(caminho, { metodo: 'PUT', corpo: respostas });
  }
  const usuario = await buscarUsuario();
  alterarMemoria((m) => {
    m.usuario = tuteladoId
      ? { ...m.usuario, tutelados: (usuario.tutelados || []).map((t) => (t.id === Number(tuteladoId) ? { ...t, preferencias: respostas } : t)) }
      : { ...m.usuario, preferencias: respostas };
  });
}

// Direito do titular (LGPD): revogar o consentimento e excluir a conta
async function excluirConta() {
  if (!MOCK) await chamarApi('/usuarios/me', { metodo: 'DELETE' });
  apagarMemoria();
}

Object.assign(TELAS, {
  // ---------- perfil.html (#perfil | #editar | #tutelado | #preferencias) ----------
  async perfil() {
    const formEditar = $('#form-editar-perfil');
    const campoFoto = $('#foto');

    const carregar = async () => {
      const usuario = await buscarUsuario();
      const campos = {
        nome: usuario.nome,
        email: usuario.email,
        dataNascimento: formatarData(usuario.dataNascimento) || 'Não informada',
        tutor: usuario.tutor ? 'Sim' : 'Não'
      };
      Object.entries(campos).forEach(([campo, valor]) => { $(`[data-campo="${campo}"]`).textContent = valor; });

      // Foto do perfil (no perfil e na prévia da edição)
      if (usuario.foto) {
        ['#perfil-avatar', '#previa-avatar'].forEach((alvo) => {
          const img = document.createElement('img');
          img.src = usuario.foto;
          img.alt = 'Sua foto';
          $(alvo).replaceChildren(img);
        });
      }

      // Questionário: mostra se já foi respondido
      const respondido = usuario.preferencias && Object.keys(usuario.preferencias).length;
      $('#link-questionario').innerHTML = respondido
        ? 'Questionário respondido<br>Rever respostas'
        : 'Faça seu cadastro personalizado<br>Clique aqui!';
      const tutelados = usuario.tutelados || [];
      $('#cartao-tutelados').hidden = tutelados.length === 0;
      $('#lista-tutelados').innerHTML = tutelados.map((t) => `
        <li><span>${esc(t.nome)}</span><a href="perfil.html?tutelado=${esc(t.id)}#preferencias" class="link-pequeno">Preferências</a></li>`).join('');

      // Registro do aceite do termo de dados (LGPD)
      const c = usuario.consentimento;
      $('#info-consentimento').textContent = c
        ? `Você aceitou o termo de dados (versão ${c.termoVersao}) em ${new Date(c.aceitoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.`
        : 'Não encontramos o registro de aceite do termo de dados.';

      // Formulário de edição já vem preenchido
      formEditar.elements.nome.value = usuario.nome;
      formEditar.elements.email.value = usuario.email;
      formEditar.elements.dataNascimento.value = usuario.dataNascimento || '';
      preencherRespostas(formEditar, { tutor: usuario.tutor ? 'sim' : 'nao' });
    };

    campoFoto.addEventListener('change', () => {
      const arquivo = campoFoto.files[0];
      if (!arquivo) return;
      try {
        validarImagem(arquivo);
      } catch (erro) {
        campoFoto.value = '';
        mostrarMensagem(formEditar, erro.message);
        return;
      }
      mostrarMensagem(formEditar, '');
      const img = document.createElement('img');
      img.src = URL.createObjectURL(arquivo);
      img.alt = 'Prévia da nova foto';
      $('#previa-avatar').replaceChildren(img);
    });
    aoEnviar(formEditar, async ({ foto, ...perfil }) => {
      if (foto?.size) perfil.foto = await reduzirFoto(foto); // sem foto nova, mantém a atual
      await atualizarUsuario(perfil);
      await carregar();
      location.hash = 'perfil';
    });

    aoEnviar($('#form-tutelado'), async (dados) => {
      const tutelado = await adicionarTutelado(dados.nome);
      ir(`perfil.html?tutelado=${encodeURIComponent(tutelado.id)}#preferencias`);
    });

    // Revogar consentimento e excluir conta (a confirmação abre e fecha pelo HTML)
    $('#botao-confirmar-exclusao').addEventListener('click', async () => {
      await excluirConta();
      location.href = rota('index.html');
    });

    alternarModos();
    await Promise.all([carregar(), this.preferencias()]);
  },

  // Questionário (parte do perfil: #preferencias ou ?tutelado=1#preferencias)
  async preferencias() {
    const form = $('#form-questionario');
    const tuteladoId = parametro('tutelado');
    const [perguntas, usuario] = await Promise.all([listarPerguntas('usuario'), buscarUsuario()]);
    $('#lista-perguntas').innerHTML = perguntasHtml(perguntas);
    const tutelado = tuteladoId && (usuario.tutelados || []).find((t) => t.id === Number(tuteladoId));
    if (tutelado) $('#titulo-questionario').textContent = `Questionário de ${tutelado.nome}`;
    const pessoa = tutelado || usuario;
    preencherRespostas(form, { nome: pessoa.nome, ...pessoa.preferencias });
    questionarioEmPassos(form, perguntas, async (respostas) => {
      await salvarQuestionario(respostas, tuteladoId);
      ir('perfil.html');
    });
  }
});

// =============================================================
// 9. EMPRESA: acesso da empresa, meus locais e cadastro de local
// =============================================================

async function loginEmpresa(email, senha) {
  validarEmail(email);
  exigir(senha, 'Informe a senha.', LIMITES.senha);
  if (!MOCK) return chamarApi('/empresas/login', { metodo: 'POST', corpo: { email, senha } });
  iniciarSessao('empresa', (await banco()).empresa.id);
}

async function cadastrarEmpresa({ aceiteTermos, ...dados }) {
  exigir(dados.nome, 'Informe o nome da empresa.', LIMITES.nome);
  validarEmail(dados.email);
  validarSenha(dados.senha);
  const consentimento = await registroDeAceite(aceiteTermos);
  const corpo = { ...dados, consentimento };
  if (!MOCK) return chamarApi('/empresas', { metodo: 'POST', corpo });
  const { senha, ...perfil } = corpo;
  const id = (await banco()).empresa.id;
  alterarMemoria((m) => { m.empresa = { ...m.empresa, ...perfil }; });
  iniciarSessao('empresa', id);
}

async function buscarEmpresa() {
  if (!MOCK) return chamarApi('/empresas/me');
  return { ...(await banco()).empresa, ...memoria().empresa };
}

async function salvarQuestionarioEmpresa(respostas) {
  if (!MOCK) return chamarApi('/empresas/me/questionario', { metodo: 'PUT', corpo: respostas });
  alterarMemoria((m) => { m.empresa = { ...m.empresa, questionario: respostas }; });
}

async function listarLocaisDaEmpresa() {
  if (!MOCK) return chamarApi('/empresas/me/locais');
  const [empresa, locais] = await Promise.all([buscarEmpresa(), todosLocais()]);
  return locais.filter((l) => l.empresaId === empresa.id);
}

// Recursos de acessibilidade de um local: as mesmas opções que a empresa responde no
// questionário ("Quais adaptações o local oferece?"), mais a iluminação suave.
async function listarRecursos() {
  const adaptacoes = (await listarPerguntas('empresa')).find((p) => p.id === 'adaptacoes');
  return [...adaptacoes.opcoes, 'Iluminação suave'];
}

// Cria (sem id) ou atualiza (com id). A foto vai por FormData no back-end real.
async function salvarLocal(dados) {
  exigir(dados.nome, 'Informe o nome do local.', LIMITES.nome);
  exigir(dados.cidade, 'Informe a cidade.', LIMITES.nome);
  exigir(dados.descricao, 'Descreva o local.');
  const corpo = {
    nome: dados.nome.trim(),
    categoria: dados.categoria,
    cidade: dados.cidade.trim(),
    descricao: dados.descricao.trim(),
    resumo: dados.descricao.trim().slice(0, 140),
    recursos: [] // preenchido abaixo, só com recursos conhecidos
  };
  const conhecidos = await listarRecursos();
  corpo.recursos = (dados.recursos || []).filter((r) => conhecidos.includes(r));
  if (!MOCK) {
    return dados.id
      ? chamarApi(`/locais/${encodeURIComponent(dados.id)}`, { metodo: 'PUT', corpo })
      : chamarApi('/locais', { metodo: 'POST', corpo });
  }
  const [empresa, todos] = await Promise.all([buscarEmpresa(), todosLocais()]);
  const existente = todos.find((l) => l.id === Number(dados.id));
  // Uma empresa só edita os próprios locais (o back-end confere de novo)
  if (existente && existente.empresaId !== empresa.id) throw new Error('Você só pode editar os locais da sua empresa.');
  const local = { ...(existente || { id: proximoId(todos), foto: null }), ...corpo, empresaId: empresa.id, publicado: true };
  alterarMemoria((m) => { m.locais = [...(m.locais || []).filter((l) => l.id !== local.id), local]; });
}

Object.assign(TELAS, {
  // ---------- empresa/acesso.html (#entrar | #cadastro) ----------
  'empresa-acesso'() {
    alternarModos();
    const formLogin = $('#form-login-empresa');
    avisoDeLogin(formLogin);
    aoEnviar(formLogin, async (dados) => {
      await loginEmpresa(dados.email, dados.senha);
      ir(destinoSeguro(parametro('voltar')) || 'meus-locais.html');
    });
    aoEnviar($('#form-cadastro-empresa'), async (dados) => {
      await cadastrarEmpresa(dados);
      ir('meus-locais.html#questionario');
    });
  },

  // ---------- meus-locais.html (#lista | #cadastro | #questionario | #mensagens; ?id=1#cadastro edita; ?publicado=1) ----------
  async 'meus-locais'() {
    $('#alerta-publicado').hidden = parametro('publicado') !== '1';
    if (parametro('id')) {
      $('[data-modo="cadastro"]').dataset.titulo = 'Edite seu local';
      $('#titulo-pagina').textContent = 'Edite seu local';
    }
    alternarModos();
    const formulario = this.formularioLocal();
    const caixa = this.caixaMensagens().catch((erro) => falhou($('#lista-conversas'), erro));
    const questionario = this.questionarioEmpresa().catch((erro) => falhou($('#lista-perguntas-empresa'), erro));
    const [locais, conversas] = await Promise.all([listarLocaisDaEmpresa(), listarConversas()]);

    $('#lista-locais-empresa').innerHTML = locais.length
      ? locais.map((l) => `
        <article class="cartao local-empresa">
          <div class="card-local-topo">
            <div>
              <h2>${esc(l.nome)}</h2>
              <span class="texto-pequeno">${esc(l.categoria)} · ${esc(l.cidade)}</span>
            </div>
            <span class="selo selo--sucesso">${icone('check')} Publicado</span>
          </div>
          <div class="local-empresa-corpo">
            <img src="${esc(caminhoImagem(l.foto))}" alt="Foto de ${esc(l.nome)}">
            <div>
              <span class="sobretitulo">Sobre o local</span>
              <p>${esc(l.descricao)}</p>
            </div>
          </div>
          <div class="local-empresa-rodape">
            <span class="texto-pequeno">Visível no site do SenseWay · <a href="../pages/locais.html?id=${esc(l.id)}#local">ver página</a></span>
            <a href="meus-locais.html?id=${esc(l.id)}#cadastro" class="btn btn--secundario btn--pequeno">${icone('lapis')} Editar local</a>
          </div>
        </article>`).join('')
      : '<p class="carregando">Você ainda não tem locais. <a href="#cadastro">Cadastre o primeiro</a>.</p>';

    const recente = conversas
      .map((c) => ({ usuario: c.usuario, ultima: c.mensagens.at(-1) }))
      .sort((a, b) => b.ultima.dataHora.localeCompare(a.ultima.dataHora))[0];
    $('#ultima-mensagem').innerHTML = recente
      ? `<strong>${esc(recente.usuario.nome)} · ${esc(formatarHora(recente.ultima.dataHora))}</strong> "${esc(recente.ultima.texto)}"`
      : 'Nenhuma mensagem por enquanto.';
    await Promise.all([formulario, caixa, questionario]);
  },

  // Questionário da empresa (parte da tela meus-locais: #questionario)
  async questionarioEmpresa() {
    const form = $('#form-questionario-empresa');
    const [perguntas, empresa] = await Promise.all([listarPerguntas('empresa'), buscarEmpresa()]);
    $('#lista-perguntas-empresa').innerHTML = perguntasHtml(perguntas);
    preencherRespostas(form, { nomeEmpresa: empresa.nome, ...empresa.questionario });
    questionarioEmPassos(form, perguntas, async (respostas) => {
      await salvarQuestionarioEmpresa(respostas);
      ir('meus-locais.html');
    });
  },

  // Formulário "Cadastre seu local" (parte da tela meus-locais: #cadastro)
  async formularioLocal() {
    const form = $('#form-local');
    const { foto: campoFoto, nome, descricao } = form.elements;
    const dropzone = $('#dropzone');
    const previaFoto = $('#previa-foto');
    previaFoto.src = IMAGEM_PADRAO;

    const atualizarPrevia = () => {
      $('#previa-nome').textContent = nome.value || 'Nome do local';
      const texto = descricao.value;
      $('#previa-descricao').textContent = texto
        ? texto.slice(0, 140) + (texto.length > 140 ? '...' : '')
        : 'A descrição aparece aqui enquanto você digita.';
    };
    const mostrarFoto = (arquivo) => {
      if (!arquivo) return;
      try {
        validarImagem(arquivo);
      } catch (erro) {
        campoFoto.value = '';
        mostrarMensagem(form, erro.message);
        return;
      }
      mostrarMensagem(form, '');
      previaFoto.src = URL.createObjectURL(arquivo);
      $('#texto-dropzone').textContent = arquivo.name;
    };

    nome.addEventListener('input', atualizarPrevia);
    descricao.addEventListener('input', atualizarPrevia);
    campoFoto.addEventListener('change', () => mostrarFoto(campoFoto.files[0]));
    ['dragenter', 'dragover'].forEach((tipo) => dropzone.addEventListener(tipo, (e) => {
      e.preventDefault();
      dropzone.classList.add('arrastando');
    }));
    ['dragleave', 'drop'].forEach((tipo) => dropzone.addEventListener(tipo, () => dropzone.classList.remove('arrastando')));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      if (!e.dataTransfer.files.length) return;
      campoFoto.files = e.dataTransfer.files;
      mostrarFoto(campoFoto.files[0]);
    });

    aoEnviar(form, async (_dados, formulario) => {
      const dados = new FormData(formulario);
      await salvarLocal({
        id: dados.get('id'),
        nome: dados.get('nome'),
        categoria: dados.get('categoria'),
        cidade: dados.get('cidade'),
        descricao: dados.get('descricao'),
        recursos: dados.getAll('recursos') // checkboxes: várias respostas
      });
      ir('meus-locais.html?publicado=1');
    });

    // Recursos: opções do questionário da empresa; num local novo, já vêm marcadas
    // as adaptações que a empresa disse oferecer
    const [recursos, empresa] = await Promise.all([listarRecursos(), buscarEmpresa()]);
    $('#opcoes-recursos').innerHTML = recursos
      .map((r) => `<label><input type="checkbox" name="recursos" value="${esc(r)}"> ${esc(r)}</label>`).join('');
    const marcarRecursos = (lista) => form.querySelectorAll('input[name="recursos"]').forEach((caixa) => { caixa.checked = lista.includes(caixa.value); });

    const idEdicao = parametro('id');
    if (!idEdicao) {
      marcarRecursos(empresa.questionario?.adaptacoes || []);
      return;
    }
    const local = await buscarLocal(idEdicao);
    $('#status-local').textContent = 'Publicado';
    ['id', 'nome', 'categoria', 'cidade', 'descricao'].forEach((campo) => { form.elements[campo].value = local[campo]; });
    marcarRecursos(local.recursos);
    previaFoto.src = caminhoImagem(local.foto);
    atualizarPrevia();
  }
});

// =============================================================
// 10. MENSAGENS: conversas com os usuários e respostas da empresa
// =============================================================

// Modo de teste: conversas do banco + as abertas nesta aba, já com as respostas da empresa
async function todasConversas() {
  const { conversas: novas = [], respostas = {} } = memoria();
  return [...(await banco()).conversas, ...novas]
    .map((c) => ({ ...c, mensagens: [...c.mensagens, ...(respostas[c.id] || [])] }));
}

// Só as conversas sobre os locais desta empresa, da mais recente para a mais antiga
async function listarConversas() {
  if (!MOCK) return chamarApi('/empresas/me/conversas');
  const [todas, locais] = await Promise.all([todasConversas(), listarLocaisDaEmpresa()]);
  const meus = locais.map((l) => l.id);
  return todas
    .filter((c) => meus.includes(c.localId))
    .sort((a, b) => b.mensagens.at(-1).dataHora.localeCompare(a.mensagens.at(-1).dataHora));
}

async function responderConversa(conversaId, texto) {
  exigir(texto, 'Escreva a resposta.');
  if (!MOCK) {
    return chamarApi(`/conversas/${encodeURIComponent(conversaId)}/mensagens`, { metodo: 'POST', corpo: { texto } });
  }
  const mensagem = { autor: 'empresa', texto: texto.trim(), dataHora: agoraIso() };
  alterarMemoria((m) => {
    m.respostas ??= {};
    m.respostas[conversaId] = [...(m.respostas[conversaId] || []), mensagem];
  });
  return mensagem;
}

Object.assign(TELAS, {
  // Caixa de mensagens (parte da tela meus-locais: #mensagens ou ?conversa=1#mensagens)
  async caixaMensagens() {
    const listaConversas = $('#lista-conversas');
    const painel = $('#painel-conversa');
    const busca = $('#busca-conversa');
    const filtroLocal = $('#filtro-local');
    const [conversas, locais] = await Promise.all([listarConversas(), listarLocaisDaEmpresa()]);
    let aberta = Number(parametro('conversa')) || conversas[0]?.id;

    const nomeDoLocal = (id) => locais.find((l) => l.id === id)?.nome || 'Local';
    const hoje = new Date().toISOString().slice(0, 10);
    const quando = (iso) => (iso.startsWith(hoje) ? formatarHora(iso) : formatarDataCurta(iso));

    const mostrarLista = () => {
      const termo = busca.value.trim().toLowerCase();
      const local = Number(filtroLocal.value);
      const filtradas = conversas.filter((c) => c.usuario.nome.toLowerCase().includes(termo) && (!local || c.localId === local));
      listaConversas.innerHTML = filtradas.length
        ? filtradas.map((c) => {
          const ultima = c.mensagens.at(-1);
          return `
          <button type="button" class="conversa-item" data-conversa="${esc(c.id)}" aria-current="${c.id === aberta}">
            <span class="avatar-iniciais">${esc(iniciais(c.usuario.nome))}</span>
            <span class="conversa-info">
              <span class="conversa-linha"><strong>${esc(c.usuario.nome)}</strong><span class="texto-pequeno">${esc(quando(ultima.dataHora))}</span></span>
              <span class="conversa-local">${esc(nomeDoLocal(c.localId))}</span>
              <span class="conversa-previa">${esc(ultima.texto)}</span>
            </span>
          </button>`;
        }).join('')
        : '<p class="carregando carregando--recuo">Nenhuma conversa encontrada.</p>';
    };

    const mostrarConversa = () => {
      const conversa = conversas.find((c) => c.id === aberta);
      if (!conversa) return;
      const local = locais.find((l) => l.id === conversa.localId);
      const balao = (m) => {
        const daEmpresa = m.autor === 'empresa';
        return `
          <div class="balao ${daEmpresa ? 'balao--empresa' : ''}">
            <p class="balao-autor">${daEmpresa ? 'Você' : esc(conversa.usuario.nome)}</p>
            <p>${esc(m.texto)}</p>
            <p class="balao-hora">${esc(formatarDataCurta(m.dataHora))} · ${esc(formatarHora(m.dataHora))}</p>
          </div>`;
      };
      painel.innerHTML = `
        <div class="chat-cabecalho">
          <h2>${esc(conversa.usuario.nome)}</h2>
          <span class="texto-pequeno">Usuário(a) do SenseWay</span>
        </div>
        <div class="chat-contexto">
          <img src="${esc(caminhoImagem(local?.foto))}" alt="">
          <span class="conversa-info"><span class="texto-pequeno">Conversa sobre o local</span><br><strong>${esc(nomeDoLocal(conversa.localId))}</strong></span>
          <a href="../pages/locais.html?id=${esc(conversa.localId)}#local" class="link-pequeno">Ver local</a>
        </div>
        <div class="chat-mensagens" id="historico-chat">${conversa.mensagens.map(balao).join('')}</div>
        <form id="form-resposta" class="chat-resposta" action="#" method="post">
          <div class="campo campo--branco">
            <label for="resposta">Sua resposta para ${esc(conversa.usuario.nome.split(' ')[0])}</label>
            <textarea id="resposta" name="resposta" maxlength="${LIMITES.texto}" placeholder="Escreva uma resposta clara e acolhedora" required></textarea>
          </div>
          <p class="mensagem-form" data-mensagem role="alert"></p>
          <div class="grupo-botoes"><button type="submit" class="btn btn--primario">${icone('seta-direita')} Enviar resposta</button></div>
        </form>`;
      const historico = $('#historico-chat');
      historico.scrollTop = historico.scrollHeight;
      aoEnviar($('#form-resposta'), async (dados) => {
        conversa.mensagens.push(await responderConversa(conversa.id, dados.resposta));
        mostrarLista();
        mostrarConversa();
      });
    };

    locais.forEach((l) => filtroLocal.add(new Option(l.nome, l.id)));
    listaConversas.addEventListener('click', (evento) => {
      const item = evento.target.closest('[data-conversa]');
      if (!item) return;
      aberta = Number(item.dataset.conversa);
      mostrarLista();
      mostrarConversa();
    });
    busca.addEventListener('input', mostrarLista);
    filtroLocal.addEventListener('change', mostrarLista);
    mostrarLista();
    mostrarConversa();
  }
});

// =============================================================
// 11. TEMA: modo escuro em todo o site, lembrado no navegador
// =============================================================

// A escolha fica no localStorage deste navegador e vale para todas as páginas
const CHAVE_TEMA = 'senseway-tema';

function lerTema() {
  try {
    return localStorage.getItem(CHAVE_TEMA) === 'escuro' ? 'escuro' : 'claro';
  } catch {
    return 'claro'; // navegador bloqueou o armazenamento
  }
}

// Aplica o tema e mostra nos botões para onde cada um leva: lua = ir para o
// escuro, sol = voltar para o claro
function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  const rotulo = tema === 'escuro' ? 'Ativar modo claro' : 'Ativar modo escuro';
  document.querySelectorAll('[data-alternar-tema]').forEach((botao) => {
    botao.innerHTML = icone(tema === 'escuro' ? 'sol' : 'lua');
    botao.setAttribute('aria-label', rotulo);
    botao.title = rotulo;
  });
}

// Um único ouvinte para os botões da página inicial e do cabeçalho do site
function ligarTema() {
  document.addEventListener('click', (evento) => {
    if (!evento.target.closest('[data-alternar-tema]')) return;
    const tema = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    aplicarTema(tema);
    try {
      localStorage.setItem(CHAVE_TEMA, tema);
    } catch {
      // sem armazenamento: o tema vale só nesta página
    }
  });
  // Mudou em outra aba: esta acompanha
  addEventListener('storage', (evento) => { if (evento.key === CHAVE_TEMA) aplicarTema(lerTema()); });
}

// =============================================================
// 12. INÍCIO: monta a página e roda a tela certa
// =============================================================

// Primeiro de tudo: a página já aparece no tema escolhido
aplicarTema(lerTema());
ligarTema();

// Página inicial (landing): tem cabeçalho e rodapé próprios e anima só com CSS
if (document.body.dataset.pagina !== 'landing' && protegerPagina()) { // página protegida sem login vai direto para a tela de entrar
  montarLayout();
  aplicarTema(lerTema()); // marca o botão de tema que o cabeçalho acabou de criar
  desenharIcones();
  ligarComportamentosGerais();

  // Se algo falhar ao carregar, a mensagem aparece no lugar do "Carregando..."
  Promise.resolve(TELAS[document.body.dataset.pagina]?.()).catch((erro) => falhou(document.body, erro));
}
