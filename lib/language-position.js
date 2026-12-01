// Runs after the server-rendered content, before interactive widgets change the layout.
(() => {
  const link = document.querySelector('a[data-language-toggle]');
  if (!link) return;
  const counterpart = new URL(link.href);
  function updateLink() {
    counterpart.search = location.search;
    counterpart.hash = location.hash;
    link.href = counterpart.href;
  }
  updateLink();
  window.addEventListener('hashchange', updateLink);
  const key = 'aqyr-language-reading-position';
  const blocks = [...document.querySelectorAll(
    'main :is(section, article, fieldset, legend, details, summary, h1, h2, h3, h4, p, li, label), footer, footer :is(p, h2, h3)'
  )].filter(el => !el.parentElement.closest('[data-en][data-zh], [aria-hidden="true"]'));
  const disclosures = [...document.querySelectorAll('main details')];
  const header = document.querySelector('header.top');
  const readingLine = () => Math.min(innerHeight / 3, (header?.getBoundingClientRect().bottom || 0) + 20);
  const scrollRange = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);

  function capture() {
    const range = scrollRange();
    const state = { target: new URL(link.href).pathname, at: Date.now(), progress: range ? scrollY / range : 0,
      open: disclosures.flatMap((el, i) => el.open ? [i] : []) };
    const roster = document.querySelector('.people-roster');
    if (roster) {
      state.team = {
        member: roster.querySelector('.person-index:has([aria-expanded="true"])')?.id,
        portrait: roster.querySelector('.is-previewed')?.id,
        director: document.querySelector('.person-director:has([aria-expanded="true"])')?.id
      };
    }
    if (scrollY <= 1 || range - scrollY <= 1) return state;
    const line = readingLine();
    state.line = line;
    // A sticky sidebar can stay on the reading line for the entire page.
    const pinned = new Map();
    function isPinned(el) {
      if (!el) return false;
      if (!pinned.has(el)) {
        const position = getComputedStyle(el).position;
        pinned.set(el, position === 'sticky' || position === 'fixed' || isPinned(el.parentElement));
      }
      return pinned.get(el);
    }
    let bestDistance = Infinity;
    for (const [index, block] of blocks.entries()) {
      const box = block.getBoundingClientRect();
      if (!box.height || !box.width || box.bottom < 0 || box.top > innerHeight || isPinned(block)) continue;
      const gap = Math.max(0, box.top - line, line - box.bottom);
      // A heading a few pixels from the reading line is more precise than its entire section.
      const distance = gap + Math.min(box.height * 0.12, 72);
      if (distance >= bestDistance) continue;
      bestDistance = distance;
      state.anchor = index;
      // Preserve progress within translated prose and the spacing to a nearby heading.
      state.fraction = Math.max(0, Math.min(1, (line - box.top) / box.height));
      state.offset = line - box.top - state.fraction * box.height;
    }
    return state;
  }

  link.addEventListener('click', event => {
    updateLink();
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        (link.target && link.target !== '_self')) return;
    try { sessionStorage.setItem(key, JSON.stringify(capture())); } catch {}
  });

  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
  } catch { return; }
  if (saved?.target !== location.pathname || performance.getEntriesByType('navigation')[0]?.type !== 'navigate' ||
      !(Date.now() - saved.at >= 0 && Date.now() - saved.at < 60000) || !Number.isFinite(saved.progress)) return;

  const root = document.documentElement;
  root.dataset.languageReturn = '';
  if ('onpagereveal' in window) {
    window.addEventListener('pagereveal', event => {
      if (!event.viewTransition) root.dataset.languageFade = '';
    }, { once: true });
  } else {
    root.dataset.languageFade = '';
  }
  // A document restored from the back/forward cache is an ordinary navigation again.
  window.addEventListener('pagehide', () => {
    delete root.dataset.languageFade;
    delete root.dataset.languageReturn;
  }, { once: true });
  if (Array.isArray(saved.open)) disclosures.forEach((el, i) => { el.open = saved.open.includes(i); });
  const roster = document.querySelector('.people-roster');
  if (roster && saved.team) roster.dataset.languageSelection = JSON.stringify(saved.team);

  const listeners = new AbortController();
  function align() {
    if (listeners.signal.aborted) return;
    const box = blocks[saved.anchor]?.getBoundingClientRect();
    const y = box?.height && Number.isFinite(saved.fraction) && Number.isFinite(saved.offset) && Number.isFinite(saved.line)
      ? scrollY + box.top + saved.fraction * box.height + saved.offset - Math.min(innerHeight / 3, saved.line)
      : saved.progress * scrollRange();
    if (Math.abs(y - scrollY) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  }
  // Native fragment navigation, font swaps and widget initialisation can each change the layout.
  const observer = new ResizeObserver(align);
  observer.observe(document.body);
  const previousBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  function stop() {
    if (listeners.signal.aborted) return;
    listeners.abort();
    observer.disconnect();
    root.style.scrollBehavior = previousBehavior;
  }
  for (const event of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'pagehide']) {
    window.addEventListener(event, stop, { capture: true, passive: true, signal: listeners.signal });
  }
  window.addEventListener('pageshow', align, { once: true, signal: listeners.signal });
  if (location.hash) window.addEventListener('scroll', align, { passive: true, signal: listeners.signal });
  document.addEventListener('aqyr:team-ready', align, { once: true, signal: listeners.signal });
  document.fonts?.ready.then(align);
  align();
  requestAnimationFrame(align);
  window.addEventListener('load', () => { align(); setTimeout(stop, 1800); }, { once: true, signal: listeners.signal });
  setTimeout(stop, 8000);
})();
