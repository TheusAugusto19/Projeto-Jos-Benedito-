// landing.js — só a página inicial (index.html): os tópicos entram suaves
// conforme a pessoa rola a página. O modo escuro fica em js/tema.js.
//
// Sem JavaScript, ou para quem pediu menos movimento no sistema, tudo
// aparece normalmente (nada fica escondido).
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Cada grupo entra de um jeito; itens do mesmo grupo entram em cascata
  const GRUPOS = [
    ['#como-funciona .card', 'subir'],
    ['.about-text', 'esquerda'],
    ['.stat-item', 'direita'],
    ['.section-header', 'subir'],
    ['.audience-card', 'subir'],
    ['.feature-list li', 'esquerda'],
    ['.trust-banner', 'subir'],
    ['.trust-item', 'crescer'],
    ['.footer-card', 'subir']
  ];

  const observador = new IntersectionObserver((entradas) => {
    entradas.filter((e) => e.isIntersecting).forEach((e) => {
      e.target.classList.add('visivel');
      observador.unobserve(e.target);
      // Depois de entrar, volta ao normal (hover e cliques sem atraso)
      const terminar = (fim) => {
        if (fim.target !== e.target) return; // transição de um filho: ignora
        e.target.removeEventListener('transitionend', terminar);
        e.target.classList.remove('revelar', 'visivel', `revelar--${e.target.dataset.revelar}`);
        e.target.style.removeProperty('--atraso');
      };
      e.target.addEventListener('transitionend', terminar);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  GRUPOS.forEach(([seletor, jeito]) => {
    document.querySelectorAll(seletor).forEach((el) => {
      const irmaos = [...el.parentElement.children].filter((irmao) => irmao.matches(seletor));
      el.dataset.revelar = jeito;
      el.style.setProperty('--atraso', `${Math.min(irmaos.indexOf(el), 6) * 90}ms`);
      el.classList.add('revelar', `revelar--${jeito}`);
      observador.observe(el);
    });
  });
})();
