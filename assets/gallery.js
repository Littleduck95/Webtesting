// Remember which site was opened last and mark it on the way back.
const KEY = 'gallery:last';

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-site]');
  if (!link) return;
  try { sessionStorage.setItem(KEY, link.dataset.site); } catch {}
});

function markLast(event) {
  let slug = null;
  try { slug = sessionStorage.getItem(KEY); } catch {}
  document.querySelectorAll('[data-last]').forEach((el) => el.removeAttribute('data-last'));
  if (!slug) return;
  const links = document.querySelectorAll(`.index a[data-site="${CSS.escape(slug)}"], .site a[data-site="${CSS.escape(slug)}"]`);
  links.forEach((a) => a.setAttribute('data-last', ''));

  // Only move focus after a back/forward visit that wasn't restored from cache
  // (the cache already restores focus itself). Never on a fresh load or reload.
  const nav = performance.getEntriesByType('navigation')[0];
  if (event.persisted || nav?.type !== 'back_forward') return;
  const card = document.querySelector(`.site a[data-site="${CSS.escape(slug)}"]`);
  if (card && document.activeElement === document.body) card.focus({ preventScroll: true });
}

window.addEventListener('pageshow', markLast);

// Until a site's preview exists, show its plain color tile instead of a broken image.
document.querySelectorAll('.frame img').forEach((img) => {
  const hide = () => { img.hidden = true; };
  if (img.complete && img.naturalWidth === 0) hide();
  else img.addEventListener('error', hide, { once: true });
});
