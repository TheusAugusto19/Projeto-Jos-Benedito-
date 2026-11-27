// tema.js — modo escuro em todo o site. Carrega no <head> de cada página, antes
// do CSS aparecer, para a tela já abrir no tema escolhido (sem piscar branco).
// A escolha fica no localStorage deste navegador e vale para todas as páginas.
(() => {
  const CHAVE = 'senseway-tema';
  const raiz = document.documentElement;

  const lerTema = () => {
    try {
      return localStorage.getItem(CHAVE) === 'escuro' ? 'escuro' : 'claro';
    } catch {
      return 'claro'; // navegador bloqueou o armazenamento
    }
  };

  // Botões com data-alternar-tema mostram o tema para onde vão
  const atualizarBotoes = () => document.querySelectorAll('[data-alternar-tema]').forEach((botao) => {
    const escuro = raiz.dataset.tema === 'escuro';
    botao.textContent = escuro ? 'Modo claro' : 'Modo escuro';
    botao.setAttribute('aria-pressed', String(escuro));
  });

  const aplicar = (tema) => {
    raiz.dataset.tema = tema;
    atualizarBotoes();
  };

  aplicar(lerTema());

  // Um único ouvinte serve para os botões da página inicial e do cabeçalho do site
  document.addEventListener('click', (evento) => {
    if (!evento.target.closest('[data-alternar-tema]')) return;
    const tema = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    aplicar(tema);
    try {
      localStorage.setItem(CHAVE, tema);
    } catch {
      // sem armazenamento: o tema vale só nesta página
    }
  });

  document.addEventListener('DOMContentLoaded', atualizarBotoes);
  // Mudou em outra aba: esta acompanha
  addEventListener('storage', (evento) => { if (evento.key === CHAVE) aplicar(lerTema()); });
})();
