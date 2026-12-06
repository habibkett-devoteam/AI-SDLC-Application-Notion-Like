'use strict';
const key = document.body.dataset.store || 'ai-sdlc-site';
let state = { checks: {} };
try {
  const saved = JSON.parse(localStorage.getItem(key) || 'null');
  if (saved && typeof saved === 'object') state = { checks: saved.checks && typeof saved.checks === 'object' ? saved.checks : {} };
} catch {}
const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} };
document.querySelectorAll('[data-check]').forEach(c => {
  c.checked = state.checks[c.dataset.check] === true;
  c.addEventListener('change', () => { state.checks[c.dataset.check] = c.checked; save(); });
});

let toastTimer;
function toast(msg) {
  const el = document.querySelector('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
function selectCode(wrap) {
  const range = document.createRange();
  range.selectNodeContents(wrap.querySelector('code'));
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}
document.querySelectorAll('.copy-btn').forEach(btn => btn.addEventListener('click', async () => {
  const wrap = btn.closest('.codewrap');
  const content = wrap.querySelector('code').textContent;
  try {
    await Promise.race([
      navigator.clipboard.writeText(content),
      new Promise((_, reject) => setTimeout(() => reject(new Error('clipboard timeout')), 1500)),
    ]);
    btn.textContent = 'Copié ✓';
    toast('Commandes copiées.');
    setTimeout(() => (btn.textContent = 'Copier'), 1800);
  } catch {
    toast('Copie indisponible : sélectionnez le texte du bloc.');
    selectCode(wrap);
  }
}));

function setActive(id) {
  document.querySelectorAll('[data-nav]').forEach(a => {
    a.classList.toggle('active', a.dataset.nav === id);
    if (a.dataset.nav === id) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
const headings = [...document.querySelectorAll('.chapter>h2[id]')];
let scheduled = false;
function track() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    let current = headings[0]?.id;
    for (const h of headings) if (h.getBoundingClientRect().top < 160) current = h.id;
    setActive(current);
    scheduled = false;
  });
}
window.addEventListener('scroll', track, { passive: true });
document.querySelector('#toc-toggle').addEventListener('click', () => {
  const open = document.querySelector('.sidebar').classList.toggle('open');
  document.querySelector('#toc-toggle').setAttribute('aria-expanded', String(open));
});
document.querySelector('#back-top').addEventListener('click', () => {
  document.getElementById('top').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
});
document.querySelector('#print')?.addEventListener('click', () => window.print());
track();
