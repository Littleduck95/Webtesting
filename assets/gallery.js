// Show a colored stand-in when a site's preview image is missing.
document.querySelectorAll('.site img').forEach((img) => {
  const site = img.closest('.site');
  const markMissing = () => site.classList.add('is-missing');
  if (img.complete && img.naturalWidth === 0) markMissing();
  else img.addEventListener('error', markMissing, { once: true });
});

// Remember which site was opened last and return focus to it on the way back.
const KEY = 'gallery:last';

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href$="/"]');
  if (!link) return;
  try { sessionStorage.setItem(KEY, link.getAttribute('href')); } catch {}
});

function restoreLast() {
  let href = null;
  try { href = sessionStorage.getItem(KEY); } catch {}
  document.querySelectorAll('.index a[data-last]').forEach((a) => a.removeAttribute('data-last'));
  if (!href) return;
  const indexLink = document.querySelector(`.index a[href="${CSS.escape(href)}"]`);
  if (indexLink) indexLink.setAttribute('data-last', '');
  const card = document.querySelector(`.site a[href="${CSS.escape(href)}"]`);
  if (card && document.activeElement === document.body) card.focus({ preventScroll: true });
}

window.addEventListener('pageshow', restoreLast);
