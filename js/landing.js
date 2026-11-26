// landing.js — só a página inicial (index.html). O resto do site usa js/app.js.

// Alternância de Modo Escuro (RNF03)
const themeToggle = document.getElementById('themeToggle');
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  themeToggle.textContent = isDark ? 'Modo claro' : 'Modo escuro';
});
