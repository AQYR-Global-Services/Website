(() => {
  const root = document.documentElement;
  const languageButton = document.querySelector('[data-language-toggle]');
  const menuButton = document.querySelector('.menu');
  const navigation = document.querySelector('.nav');
  const navGroups = [...document.querySelectorAll('.nav-group')];
  const navHover = window.matchMedia('(min-width: 1101px) and (hover: hover) and (pointer: fine)');
  const navCloseTimers = new Map();
  const navHoverTimers = new Map();
  const form = document.querySelector('#enquiry-form');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const home = document.querySelector('main.page-home');
  if (document.querySelector('.people-roster:not([data-ready])')) {
    const directoryScript = document.createElement('script');
    directoryScript.src = location.pathname.endsWith('.html') ? './public/team-directory.js?v=3' : '/team-directory.js?v=3';
    document.head.append(directoryScript);
  }
  if (document.querySelector('.profile-disclosures')) {
    const openLinkedDisclosure = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (target?.matches('.profile-disclosures details')) target.open = true;
    };
    if (!root.hasAttribute('data-language-return')) openLinkedDisclosure();
    window.addEventListener('hashchange', openLinkedDisclosure);
  }
  const pageTiming = performance.getEntriesByType('navigation')[0];
  const replayEntrance = window.location.hostname === '127.0.0.1' &&
    new URLSearchParams(window.location.search).get('preview') === 'entrance';
  if (home && !motionPreference.matches && !window.location.hash && !root.hasAttribute('data-language-return') && pageTiming?.type !== 'back_forward' &&
      (replayEntrance || !document.referrer.startsWith(window.location.origin + '/')) &&
      (replayEntrance || performance.now() - (pageTiming?.domInteractive || 0) < 700) && window.scrollY < 40) {
    try {
      const entranceKey = 'aqyr-home-brand-entrance-seen';
      const logo = document.querySelector('.top img[src$="aqyr-header-logo.svg"]');
      if (logo && (replayEntrance || !window.sessionStorage.getItem(entranceKey))) {
        window.sessionStorage.setItem(entranceKey, '1');
        const curtain = document.createElement('div');
        curtain.className = 'home-brand-curtain';
        curtain.setAttribute('aria-hidden', 'true');
        curtain.style.setProperty('--entrance-logo', `url("${logo.src}")`);
        const signature = document.createElement('span');
        signature.className = 'home-brand-signature';
        curtain.append(signature);
        document.body.append(curtain);
        home.classList.add('home-entrance-ready');
        const listeners = new AbortController();
        const finish = () => {
          listeners.abort();
          window.clearTimeout(fallback);
          curtain.remove();
          home.classList.remove('home-entrance-ready');
        };
        const fallback = window.setTimeout(finish, 2400);
        const options = { signal: listeners.signal };
        curtain.addEventListener('animationend', event => {
          if (event.animationName === 'home-curtain-exit') finish();
        }, options);
        for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pagehide']) {
          window.addEventListener(event, finish, { ...options, capture: true, passive: true });
        }
        motionPreference.addEventListener('change', finish, options);
      }
    } catch {
      // With storage unavailable, the home page stays in its default state.
    }
  }
  const siteHeader = document.querySelector('.top');
  const magnetMode = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const primaryButtons = document.querySelectorAll('.nav .nav-cta, .hero .actions > a.button:first-child, .cta-inner > a.button');
  let attractedButton = null;
  let magnetFrame = 0;
  let pointerX = 0;
  let pointerY = 0;
  function releaseButton() {
    cancelAnimationFrame(magnetFrame);
    magnetFrame = 0;
    attractedButton?.style.removeProperty('translate');
    attractedButton = null;
  }
  function attractButton() {
    magnetFrame = 0;
    for (const button of primaryButtons) {
      const bounds = button.getBoundingClientRect();
      if (!bounds.width || !bounds.height) continue;
      const dx = pointerX - (bounds.left + bounds.width / 2);
      const dy = pointerY - (bounds.top + bounds.height / 2);
      const gap = Math.hypot(Math.max(0, Math.abs(dx) - bounds.width / 2), Math.max(0, Math.abs(dy) - bounds.height / 2));
      if (gap >= 24) continue;
      if (button !== attractedButton) releaseButton();
      attractedButton = button;
      const strength = (1 - gap / 24) / Math.max(1, Math.hypot(dx, dy) / 5);
      button.style.translate = `${(dx * strength).toFixed(2)}px ${(dy * strength).toFixed(2)}px`;
      return;
    }
    releaseButton();
  }
  document.addEventListener('pointermove', event => {
    if (!magnetMode.matches || event.pointerType !== 'mouse') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!magnetFrame) magnetFrame = requestAnimationFrame(attractButton);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', releaseButton);
  window.addEventListener('scroll', releaseButton, { passive: true });
  window.addEventListener('blur', releaseButton);
  magnetMode.addEventListener('change', releaseButton);
  const headerLogo = siteHeader?.querySelector('.brand img');
  if (headerLogo) {
    const wordmark = document.createElement('span');
    wordmark.className = 'brand-wordmark';
    wordmark.style.setProperty('--wordmark-mask', `url("${headerLogo.src}")`);
    headerLogo.replaceWith(wordmark);
    wordmark.append(headerLogo);
  }
  const englishHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const englishGuides = [...document.querySelectorAll('.visa-english-summary[id]')].map(panel => ({
    panel, question: panel.closest('.faq-item'), button: null,
    pinned: false, hovered: false, focused: false, suppressed: false, closeTimer: 0,
  }));
  const caseMap = document.querySelector('.case-map');
  const caseMapDetail = caseMap?.querySelector('#case-map-detail');
  const caseMapStages = [...(caseMap?.querySelectorAll('.case-map-stage') || [])];
  const caseMapToggle = caseMap?.querySelector('.case-map-toggle');
  const caseMapInterval = 3000;
  let caseMapIndex = Math.max(0, caseMapStages.findIndex(stage => stage.getAttribute('aria-pressed') === 'true'));
  let caseMapTimer = 0;
  let caseMapPaused = motionPreference.matches;
  let caseMapHovered = false;
  let caseMapVisible = !('IntersectionObserver' in window);

  function selectCaseMapStage(index, manual = false) {
    const stage = caseMapStages[index];
    if (!stage) return;
    caseMapIndex = index;
    caseMapStages.forEach(node => node.setAttribute('aria-pressed', String(node === stage)));
    if (caseMapDetail) {
      // Automatic changes are visual; announce only a visitor's explicit selection.
      caseMapDetail.setAttribute('aria-live', manual ? 'polite' : 'off');
      caseMapDetail.dataset.en = stage.dataset.caseEn;
      caseMapDetail.dataset.zh = stage.dataset.caseZh;
      caseMapDetail.textContent = root.dataset.lang === 'zh' ? stage.dataset.caseZh : stage.dataset.caseEn;
    }
  }

  function updateCaseMapControl() {
    if (!caseMapToggle) return;
    const label = root.dataset.lang === 'zh'
      ? (caseMapPaused ? '播放五步流程' : '暂停五步流程')
      : (caseMapPaused ? 'Play the five-step process' : 'Pause the five-step process');
    caseMapToggle.dataset.paused = String(caseMapPaused);
    caseMapToggle.setAttribute('aria-label', label);
    caseMapToggle.title = label;
  }

  function scheduleCaseMap() {
    clearTimeout(caseMapTimer);
    caseMapTimer = 0;
    if (!caseMap || caseMapStages.length < 2 || caseMapPaused || caseMapHovered ||
        !caseMapVisible || document.hidden ||
        (caseMap.contains(document.activeElement) && document.activeElement !== caseMapToggle &&
          document.activeElement.matches(':focus-visible'))) return;
    caseMapTimer = setTimeout(() => {
      selectCaseMapStage((caseMapIndex + 1) % caseMapStages.length);
      scheduleCaseMap();
    }, caseMapInterval);
  }

  if (caseMap && caseMapStages.length) {
    if (caseMapToggle) {
      caseMapToggle.hidden = false;
      caseMapToggle.addEventListener('click', () => {
        caseMapPaused = !caseMapPaused;
        updateCaseMapControl();
        scheduleCaseMap();
      });
    }
    caseMapStages.forEach((stage, index) => {
      stage.addEventListener('click', () => {
        selectCaseMapStage(index, true);
        scheduleCaseMap();
      });
    });
    caseMap.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      caseMapHovered = true;
      scheduleCaseMap();
    });
    caseMap.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      caseMapHovered = false;
      scheduleCaseMap();
    });
    caseMap.addEventListener('focusin', scheduleCaseMap);
    caseMap.addEventListener('focusout', () => queueMicrotask(scheduleCaseMap));
    document.addEventListener('visibilitychange', scheduleCaseMap);
    motionPreference.addEventListener('change', event => {
      if (event.matches) caseMapPaused = true;
      updateCaseMapControl();
      scheduleCaseMap();
    });
    if ('IntersectionObserver' in window) {
      const playbackObserver = new IntersectionObserver(entries => {
        caseMapVisible = entries.some(entry => entry.isIntersecting);
        scheduleCaseMap();
      }, { threshold: 0.35 });
      playbackObserver.observe(caseMap);
    }
    updateCaseMapControl();
    scheduleCaseMap();
  }
  if (caseMap && 'IntersectionObserver' in window && !motionPreference.matches) {
    caseMap.classList.add('map-ready');
    const mapObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        caseMap.classList.add('map-on');
        mapObserver.disconnect();
      }
    }, { threshold: 0.2 });
    mapObserver.observe(caseMap);
    motionPreference.addEventListener('change', event => {
      if (event.matches) {
        caseMap.classList.remove('map-ready');
        mapObserver.disconnect();
      }
    });
  }

  // Decorative layers never intercept input; pause them offscreen and in hidden tabs.
  const ambientSurfaces = [...document.querySelectorAll('main > .hero, main .section.dark, main > .cta')];
  const visibleSurfaces = new Set();
  const visibleMotionLayers = new Set();
  ambientSurfaces.forEach(surface => {
    const backdrop = document.createElement('div');
    backdrop.className = 'ambient-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    surface.classList.add('ambient-surface');
    surface.prepend(backdrop);
  });
  const updateAmbientMotion = () => {
    const enabled = !motionPreference.matches && !document.hidden;
    ambientSurfaces.forEach(surface => {
      surface.classList.toggle('ambient-running', enabled && visibleSurfaces.has(surface));
    });
  };
  if ('IntersectionObserver' in window) {
    const ambientObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const surface = entry.target;
        if (entry.isIntersecting) {
          visibleMotionLayers.add(surface);
          if (surface.classList.contains('ambient-surface')) visibleSurfaces.add(surface);
        } else {
          visibleMotionLayers.delete(surface);
          visibleSurfaces.delete(surface);
        }
      });
      updateAmbientMotion();
      scheduleScrollUpdate();
    });
    document.querySelectorAll('main > .hero, main .section, main > .cta, .hero-photo, .scene-photo')
      .forEach(layer => ambientObserver.observe(layer));
    document.addEventListener('visibilitychange', updateAmbientMotion);
    motionPreference.addEventListener('change', updateAmbientMotion);
    motionPreference.addEventListener('change', scheduleScrollUpdate);
  }

  const readingProgress = document.createElement('div');
  readingProgress.className = 'reading-progress';
  readingProgress.setAttribute('aria-hidden', 'true');
  const progressLine = document.createElement('span');
  readingProgress.append(progressLine);
  document.body.append(readingProgress);

  const backToTop = document.createElement('button');
  backToTop.type = 'button';
  backToTop.className = 'back-to-top';
  backToTop.hidden = true;
  backToTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12l6-6 6 6M12 6v13"/></svg>';
  document.body.append(backToTop);

  function setLanguage(language) {
    language = language === 'zh' ? 'zh' : 'en';
    root.dataset.lang = language;
    root.lang = language === 'zh' ? 'zh-Hans' : 'en';
    // Routed pages are already translated on the server, including internal links.
    // Offline HTML previews retain their in-place language switch.
    if (!root.dataset.routeLanguage) document.querySelectorAll('[data-en][data-zh]').forEach(node => {
      node.innerHTML = language === 'zh' ? node.dataset.zh : node.dataset.en;
    });
    document.querySelectorAll('[data-aria-label-en][data-aria-label-zh]').forEach(node => {
      node.setAttribute('aria-label', language === 'zh' ? node.dataset.ariaLabelZh : node.dataset.ariaLabelEn);
    });
    document.querySelectorAll('[data-alt-en][data-alt-zh]').forEach(node => {
      node.setAttribute('alt', language === 'zh' ? node.dataset.altZh : node.dataset.altEn);
    });
    document.querySelectorAll('[data-placeholder-en][data-placeholder-zh]').forEach(node => {
      node.placeholder = language === 'zh' ? node.dataset.placeholderZh : node.dataset.placeholderEn;
    });
    if (languageButton) {
      languageButton.textContent = language === 'en' ? '中文' : 'English';
      languageButton.setAttribute('aria-label', language === 'en' ? 'Switch to Chinese' : '切换为英文');
    }
    updateMenuLabel();
    updateCaseMapControl();
    initialiseEnglishGuides();
    backToTop.setAttribute('aria-label', language === 'en' ? 'Back to top' : '返回顶部');
    backToTop.title = language === 'en' ? 'Back to top' : '返回顶部';
    scheduleScrollUpdate();
    if (!root.dataset.routeLanguage) {
      try { localStorage.setItem('aqyr-demo-language', language); } catch {}
    }
  }

  function updateEnglishGuide(state) {
    const open = state.question.open && (state.pinned || (!state.suppressed && (state.hovered || state.focused)));
    const changed = state.panel.hidden === open;
    state.panel.hidden = !open;
    state.button?.setAttribute('aria-expanded', String(open));
    if (changed) scheduleScrollUpdate();
  }

  function closeEnglishGuide(state, dismissed = false) {
    clearTimeout(state.closeTimer);
    state.pinned = state.hovered = state.focused = false;
    state.suppressed = dismissed;
    updateEnglishGuide(state);
  }

  function initialiseEnglishGuides() {
    englishGuides.forEach(state => {
      clearTimeout(state.closeTimer);
      // Translation replaces the paragraph markup; rebind its new inline button.
      const button = state.question.querySelector('.visa-english-trigger');
      if (!button) return;
      state.button = button;
      state.hovered = state.focused = state.suppressed = false;
      button.disabled = false;
      const hoverIn = event => {
        if (!englishHover.matches || event.pointerType !== 'mouse') return;
        clearTimeout(state.closeTimer);
        state.hovered = true;
        state.suppressed = false;
        updateEnglishGuide(state);
      };
      const hoverOut = event => {
        if (event.pointerType !== 'mouse') return;
        state.hovered = false;
        clearTimeout(state.closeTimer);
        // A short grace period lets the pointer cross into the reading panel.
        state.closeTimer = setTimeout(() => updateEnglishGuide(state), 220);
      };
      const updateFocus = event => {
        // relatedTarget keeps the panel open during the native blur → focus hand-off.
        const next = event.type === 'blur' || event.type === 'focusout' ? event.relatedTarget : event.target;
        state.focused = state.panel.contains(next) ||
          (next === state.button && state.button.matches(':focus-visible'));
        if (next && !state.focused && !state.hovered) state.suppressed = false;
        updateEnglishGuide(state);
      };
      button.addEventListener('pointerenter', hoverIn);
      button.addEventListener('pointerleave', hoverOut);
      button.addEventListener('focus', updateFocus);
      button.addEventListener('blur', updateFocus);
      button.addEventListener('click', () => {
        state.pinned = !state.pinned;
        state.suppressed = !state.pinned;
        updateEnglishGuide(state);
      });
      if (!state.bound) {
        state.panel.addEventListener('pointerenter', hoverIn);
        state.panel.addEventListener('pointerleave', hoverOut);
        state.panel.addEventListener('focusin', updateFocus);
        state.panel.addEventListener('focusout', updateFocus);
        state.question.addEventListener('toggle', () => {
          if (!state.question.open) closeEnglishGuide(state);
        });
        state.question.addEventListener('keydown', event => {
          if (event.key !== 'Escape' || state.panel.hidden) return;
          event.preventDefault();
          state.button?.focus({ preventScroll: true });
          closeEnglishGuide(state, true);
        });
        state.bound = true;
      }
      updateEnglishGuide(state);
    });
  }

  document.addEventListener('pointerdown', event => {
    englishGuides.forEach(state => {
      if (!state.button?.contains(event.target) && !state.panel.contains(event.target)) closeEnglishGuide(state);
    });
  });

  function updateMenuLabel() {
    const open = menuButton?.getAttribute('aria-expanded') === 'true';
    menuButton?.setAttribute('aria-label', root.dataset.lang === 'zh'
      ? (open ? '关闭导航菜单' : '打开导航菜单')
      : (open ? 'Close navigation menu' : 'Open navigation menu'));
  }

  function closeMenu(returnFocus = false) {
    closeNavGroups();
    navigation?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    updateMenuLabel();
    if (returnFocus) menuButton?.focus();
  }

  function closeNavGroups(except = null, returnFocus = false) {
    navGroups.forEach(group => {
      if (group === except) return;
      clearTimeout(navCloseTimers.get(group));
      clearTimeout(navHoverTimers.get(group));
      const wasOpen = group.open;
      group.open = false;
      if (returnFocus && wasOpen) group.querySelector('summary')?.focus();
    });
  }
  navGroups.forEach(group => {
    group.querySelector('summary').addEventListener('pointerdown', () => clearTimeout(navHoverTimers.get(group)));
    group.querySelector('summary').addEventListener('click', () => clearTimeout(navHoverTimers.get(group)));
    group.addEventListener('toggle', () => {
      if (group.open) closeNavGroups(group);
    });
    group.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || !navHover.matches) return;
      clearTimeout(navCloseTimers.get(group));
      if (group.open) return;
      clearTimeout(navHoverTimers.get(group));
      navHoverTimers.set(group, setTimeout(() => { group.open = true; }, 120));
    });
    group.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse' || !navHover.matches) return;
      clearTimeout(navHoverTimers.get(group));
      if (!group.open) return;
      navCloseTimers.set(group, setTimeout(() => {
        if (!group.querySelector(':focus-visible')) group.open = false;
      }, 300));
    });
    group.addEventListener('focusout', event => {
      // Focus briefly passes through the body between summary and child links.
      // relatedTarget preserves in-group navigation before the link activates.
      if (group.contains(event.relatedTarget)) return;
      setTimeout(() => {
        if (!group.contains(document.activeElement)) group.open = false;
      }, 0);
    });
  });

  const pageLinks = [...document.querySelectorAll('.page-jump a[href^="#"], .case-directory li a[href^="#"]')]
    .map(link => ({ link, target: document.getElementById(link.hash.slice(1)) }))
    .filter(item => item.target);
  let scrollFrame = 0;
  const readingSteps = document.querySelector('.page-approach .steps');
  const stepNumbers = readingSteps ? [...readingSteps.querySelectorAll('.step > small')] : [];
  function updateStepProgress() {
    if (!stepNumbers.length || motionPreference.matches) return;
    const top = readingSteps.getBoundingClientRect().top;
    const centers = stepNumbers.map(number => {
      const rect = number.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    const start = centers[0], length = centers.at(-1) - start;
    if (length <= 0) return;
    const cursor = window.innerHeight * .48;
    readingSteps.style.setProperty('--track-start', (start - top) + 'px');
    readingSteps.style.setProperty('--track-height', length + 'px');
    readingSteps.style.setProperty('--track-progress', Math.min(1, Math.max(0, (cursor - start) / length)));
    stepNumbers.forEach((number, i) => number.toggleAttribute('data-reached', centers[i] <= cursor));
  }
  const historyLayout = document.querySelector('.profile-history-inner');
  const currentBrandChapter = historyLayout?.querySelector('.profile-chapter[data-brand="aqyr"] .chapter-copy');
  function enableBrandRotation(panel) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'history-turn';
    control.dataset.ariaLabelEn = 'Rotate the logo. Drag in any direction or use the arrow keys. Click to spin. Press Home to face forward.';
    control.dataset.ariaLabelZh = '旋转品牌标志。可向任意方向拖动，也可用方向键旋转。点击转一圈，按 Home 键回到正面。';
    control.setAttribute('aria-label', root.lang.startsWith('zh') ? control.dataset.ariaLabelZh : control.dataset.ariaLabelEn);
    panel.append(control);

    let orientation = new DOMMatrix();
    let spinFrame = 0;
    let drag = null;
    let suppressClick = false;
    function display(matrix) {
      orientation = matrix;
      panel.style.setProperty('--brand-orientation', matrix.toString());
    }
    function stopSpin() {
      cancelAnimationFrame(spinFrame);
      spinFrame = 0;
    }
    function rotate(yaw, pitch) {
      // Apply each drag about the screen axes, including after the face is upside down.
      const rotation = new DOMMatrix().rotateAxisAngle(pitch, yaw, 0, Math.hypot(yaw, pitch));
      display(rotation.multiply(orientation));
    }
    control.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      stopSpin();
      suppressClick = false;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
        width: control.clientWidth, height: control.clientHeight, moved: false };
      control.setPointerCapture(event.pointerId);
    });
    control.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        panel.toggleAttribute('data-dragging', true);
      }
      if (dx || dy) rotate(dx * 360 / drag.width, -dy * 360 / drag.height);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    function finishDrag(event) {
      if (drag?.id !== event.pointerId) return;
      suppressClick = drag.moved;
      drag = null;
      panel.removeAttribute('data-dragging');
    }
    control.addEventListener('pointerup', finishDrag);
    control.addEventListener('pointercancel', finishDrag);
    control.addEventListener('lostpointercapture', finishDrag);
    control.addEventListener('click', event => {
      if (event.detail && suppressClick) { suppressClick = false; return; }
      stopSpin();
      if (motionPreference.matches) { rotate(15, 0); return; }
      const start = performance.now(), initial = orientation;
      function spin(now) {
        const t = Math.min(1, (now - start) / 950);
        const eased = t * t * (3 - 2 * t);
        if (t === 1 || motionPreference.matches) {
          display(initial);
          spinFrame = 0;
          return;
        }
        display(new DOMMatrix().rotateAxisAngle(0, 1, 0, 360 * eased).multiply(initial));
        spinFrame = requestAnimationFrame(spin);
      }
      spinFrame = requestAnimationFrame(spin);
    });
    control.addEventListener('keydown', event => {
      if (event.key !== 'Home' && !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      stopSpin();
      if (event.key === 'Home') display(new DOMMatrix());
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') rotate(event.key === 'ArrowLeft' ? -15 : 15, 0);
      else rotate(0, event.key === 'ArrowUp' ? 15 : -15);
    });
  }
  if (currentBrandChapter) {
    const panel = document.createElement('div');
    panel.className = 'history-panel';
    for (const brand of historyLayout.querySelectorAll('.history-brand')) {
      const rotor = document.createElement('div');
      rotor.className = 'history-rotor';
      rotor.append(brand.querySelector('.history-lockup'));
      brand.append(rotor);
      brand.setAttribute('aria-hidden', 'true');
      panel.append(brand);
    }
    enableBrandRotation(panel);
    for (const art of panel.querySelectorAll('.history-art')) {
      art.style.setProperty('--brand-mask', 'url("' + art.querySelector('img').src + '")');
    }
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    panel.addEventListener('pointermove', event => {
      if (motionPreference.matches || !finePointer.matches || event.pointerType === 'touch' || event.buttons) return;
      const bounds = panel.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = (event.clientY - bounds.top) / bounds.height - .5;
      panel.style.setProperty('--brand-yaw', (x * 20).toFixed(2) + 'deg');
      panel.style.setProperty('--brand-pitch', (-y * 14).toFixed(2) + 'deg');
    });
    panel.addEventListener('pointerleave', () => {
      panel.style.removeProperty('--brand-yaw');
      panel.style.removeProperty('--brand-pitch');
    });
    historyLayout.append(panel);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        panel.toggleAttribute('data-in-view', entry.isIntersecting);
      }).observe(panel);
    }
    historyLayout.dataset.brand = 'hiremii';
    scheduleScrollUpdate();
  }
  let activePageLink = null;
  let preferredPageLink = pageLinks.find(item => item.link.hash === window.location.hash) || null;
  pageLinks.forEach(item => {
    item.link.addEventListener('click', () => {
      preferredPageLink = item;
      scheduleScrollUpdate();
    });
  });
  function updateScrollState() {
    scrollFrame = 0;
    updateStepProgress();
    if (currentBrandChapter) {
      const distance = window.innerHeight * .56 - currentBrandChapter.getBoundingClientRect().top;
      const brand = distance >= 0 ? 'aqyr' : 'hiremii';
      if (historyLayout.dataset.brand !== brand) historyLayout.dataset.brand = brand;
      const progress = .5 + distance / (window.innerHeight * .42);
      const blending = progress > 0 && progress < 1 && !motionPreference.matches;
      historyLayout.toggleAttribute('data-blending', blending);
      if (blending) {
        const eased = progress * progress * (3 - 2 * progress);
        historyLayout.style.setProperty('--brand-edge-position', (124 * eased - 12).toFixed(2) + '%');
      }
      if (!motionPreference.matches) {
        const turn = 9 * Math.max(-1, Math.min(1, distance / (window.innerHeight * .62)));
        historyLayout.style.setProperty('--brand-scroll-turn', turn.toFixed(2) + 'deg');
      }
    }
    if (!motionPreference.matches && !document.hidden) {
      const viewport = window.innerHeight;
      // Read all frame positions before writing styles. The frames themselves stay still.
      const offsets = Array.from(visibleMotionLayers, layer => {
        const { top, height } = layer.getBoundingClientRect();
        const progress = (viewport - height - 2 * top) / (viewport + height);
        return [layer, Math.max(-1, Math.min(1, progress)).toFixed(4)];
      });
      offsets.forEach(([layer, value]) => layer.style.setProperty('--scroll-depth', value));
    }
    siteHeader?.classList.toggle('is-compact', window.scrollY > 64);
    const distance = Math.max(0, root.scrollHeight - window.innerHeight);
    const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
    progressLine.style.transform = 'scaleX(' + progress + ')';
    backToTop.hidden = window.scrollY < Math.max(600, window.innerHeight * 0.8);
    let current = null;
    let currentTop = -Infinity;
    pageLinks.forEach(item => {
      const top = item.target.getBoundingClientRect().top;
      if (top > window.innerHeight * 0.35) return;
      // Side-by-side visa cards share a reading position; retain the chosen card.
      if (!current || top > currentTop + 2 || (Math.abs(top - currentTop) <= 2 && item === preferredPageLink)) {
        current = item;
        currentTop = top;
      }
    });
    pageLinks.forEach(item => {
      if (item === current) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    });
    if (current && current !== activePageLink) {
      const track = current.link.closest('.case-directory-track, .wrap');
      if (track && track.scrollWidth > track.clientWidth) {
        const linkBounds = current.link.getBoundingClientRect();
        const trackBounds = track.getBoundingClientRect();
        if (linkBounds.left < trackBounds.left || linkBounds.right > trackBounds.right) {
          track.scrollBy({ left: linkBounds.left - trackBounds.left - 8,
            behavior: motionPreference.matches ? 'instant' : 'smooth' });
        }
      }
    }
    activePageLink = current;
  }
  function scheduleScrollUpdate() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollState);
  }
  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  // Ease stepped desktop wheels on the real document scroll position. Touch,
  // precision-wheel deltas and nested scrollers keep their platform momentum.
  const smoothWheel = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let wheelFrame = 0;
  let wheelTarget = 0;
  let lastWheelPosition = 0;
  let lastWheelFrameTime = 0;
  function stopWheel() {
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
  }
  function advanceWheel(time) {
    wheelFrame = 0;
    const position = window.scrollY;
    if (Math.abs(position - lastWheelPosition) > 1) return;
    const remaining = wheelTarget - position;
    const settled = Math.abs(remaining) <= 2;
    const elapsed = Math.max(1, time - lastWheelFrameTime);
    const step = Math.max(1, Math.abs(remaining) * (1 - Math.exp(-elapsed / 55)));
    const next = settled ? wheelTarget : position + Math.sign(remaining) * step;
    window.scrollTo({ top: next, behavior: 'instant' });
    lastWheelPosition = window.scrollY;
    lastWheelFrameTime = time;
    if (!settled) wheelFrame = requestAnimationFrame(advanceWheel);
  }
  function onPageWheel(event) {
    const delta = event.deltaY;
    if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || event.deltaX || !delta ||
        (event.deltaMode === 0 && (Math.abs(delta) < 48 || !Number.isInteger(delta)))) {
      stopWheel();
      return;
    }
    for (const element of event.composedPath()) {
      if (element === document.body || !(element instanceof Element)) break;
      if (element.matches('dialog, input, textarea, select, [contenteditable="true"]') ||
          (element.scrollHeight > element.clientHeight && /auto|scroll|overlay/.test(getComputedStyle(element).overflowY))) {
        stopWheel();
        return;
      }
    }
    const position = window.scrollY;
    const maximum = root.scrollHeight - root.clientHeight;
    if (maximum <= 0 || (delta > 0 ? position >= maximum : position <= 0) ||
        getComputedStyle(document.body).overflowY === 'hidden' || getComputedStyle(root).overflowY === 'hidden') {
      stopWheel();
      return;
    }
    event.preventDefault();
    if (Math.abs(position - lastWheelPosition) > 1) stopWheel();
    if (!wheelFrame || (wheelTarget - position) * delta < 0) {
      wheelTarget = position;
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1;
    wheelTarget = Math.min(maximum, Math.max(0, wheelTarget + delta * unit));
    if (!wheelFrame) {
      lastWheelPosition = position;
      lastWheelFrameTime = performance.now();
      wheelFrame = requestAnimationFrame(advanceWheel);
    }
  }
  function updateWheelPreference() {
    stopWheel();
    if (smoothWheel.matches) window.addEventListener('wheel', onPageWheel, { passive: false });
    else window.removeEventListener('wheel', onPageWheel);
  }
  smoothWheel.addEventListener('change', updateWheelPreference);
  updateWheelPreference();
  for (const event of ['pointerdown', 'touchstart', 'keydown', 'focusin', 'hashchange', 'popstate', 'pagehide']) {
    window.addEventListener(event, stopWheel, { passive: true, capture: true });
  }
  window.addEventListener('resize', scheduleScrollUpdate);
  window.addEventListener('load', scheduleScrollUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleScrollUpdate).observe(document.body);
  backToTop.addEventListener('click', () => {
    document.querySelector('.brand')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: motionPreference.matches ? 'instant' : 'smooth' });
  });

  let language = root.dataset.routeLanguage || 'en';
  if (!root.dataset.routeLanguage) {
    try { language = localStorage.getItem('aqyr-demo-language') || 'en'; } catch {}
  }
  setLanguage(language);

  const officeMap = document.getElementById('office-map');
  if (officeMap) {
    import(location.pathname.endsWith('.html') ? './public/office-map/locator.mjs' : '/office-map/locator.mjs')
      .then(module => module.initOfficeMap(officeMap))
      .catch(() => { /* The three server-rendered office cards remain available. */ });
  }

  if (document.querySelector('[data-case-preview]')) {
    import(location.pathname.endsWith('.html') ? './public/case-document-preview.mjs?v=document-motion' : '/case-document-preview.mjs?v=document-motion')
      .then(module => module.initCaseDocumentPreview())
      .catch(() => { /* Direct links still open the redacted previews. */ });
  }

  if (document.querySelector('.partner-network')) {
    import(location.pathname.endsWith('.html') ? './public/partner-marquee.mjs?v=20261020-clean' : '/partner-marquee.mjs?v=20261020-clean')
      .then(module => module.initPartnerMarquee())
      .catch(() => { /* Native horizontal scrolling and all partner links remain usable. */ });
  }

  // Local previews show the preference UI without sending production analytics.
  let analyticsClient;
  import(location.pathname.endsWith('.html') ? './public/analytics.mjs?v=20261112-success' : '/analytics.mjs?v=20261112-success')
    .then(module => { analyticsClient = module.initAnalytics(); })
    .catch(() => { /* Analytics must never block navigation, enquiries or scoring. */ });
  if (document.querySelector('#points-calculator')) {
    import(location.pathname.endsWith('.html') ? './public/points-calculator.mjs?v=20261214-sa-offshore' : '/points-calculator.mjs?v=20261214-sa-offshore')
      .then(module => module.initialisePointsCalculator())
      .catch(() => {
        const status = document.querySelector('#pc-live-score');
        if (status) status.textContent = root.dataset.lang === 'zh'
          ? '打分工具暂时未能加载，请刷新页面或查阅下方官方计分表。'
          : 'The calculator could not load. Refresh this page or use the official points tables below.';
      });
  }
  // Stored language and font loading can change the height above a shared section.
  const initialCaseHash = location.hash;
  const initialCaseTarget = document.getElementById(initialCaseHash.slice(1));
  if (!root.hasAttribute('data-language-return') && initialCaseTarget?.matches('.case-detailed, .page-labour-agreements section[id], #labour-agreements')) {
    let userInteracted = false;
    const markInteraction = () => { userInteracted = true; };
    const events = ['pointerdown', 'wheel', 'touchstart', 'keydown'];
    events.forEach(type => window.addEventListener(type, markInteraction, { once: true, passive: true }));
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => {
      events.forEach(type => window.removeEventListener(type, markInteraction));
      if (!userInteracted && location.hash === initialCaseHash) {
        initialCaseTarget.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }));
  }
  if (languageButton?.tagName !== 'A') {
    languageButton?.addEventListener('click', () => setLanguage(root.dataset.lang === 'en' ? 'zh' : 'en'));
  }
  menuButton?.addEventListener('click', () => {
    const open = navigation?.classList.toggle('open') || false;
    menuButton.setAttribute('aria-expanded', String(open));
    updateMenuLabel();
  });
  navigation?.querySelectorAll('a').forEach(link => {
    if (new URL(link.getAttribute('href'), location.href).pathname === location.pathname) {
      link.setAttribute('aria-current', 'page');
    }
    // Native links navigate normally; the new document starts with every menu closed.
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const hadOpenGroup = navGroups.some(group => group.open);
      closeNavGroups(null, true);
      if (hadOpenGroup) {
        event.preventDefault();
        return;
      }
      if (navigation?.classList.contains('open')) closeMenu(true);
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.top')) closeNavGroups();
    if (navigation?.classList.contains('open') && !event.target.closest('.top')) closeMenu();
  });
  window.matchMedia('(min-width: 1101px)').addEventListener('change', () => closeMenu());

  if (form) {
    const sendButton = form.querySelector('#enquiry-send');
    const confirmation = form.querySelector('#enquiry-confirmation');
    let sending = false;
    let lastSentPayload = '';
    let verificationToken = '', verificationWidget;
    const verificationBox = form.querySelector('#enquiry-verification');
    const requestedService = new URLSearchParams(location.search).get('service');
    const requestSelect = form.querySelector('[name="requestType"]');
    if (requestedService && [...requestSelect.options].some(option => option.value === requestedService)) {
      requestSelect.value = requestedService;
    }
    if (requestedService === 'labour-agreement') form.querySelector('[name="enquiryType"]').value = 'Employer';
    const audience = new URLSearchParams(location.search).get('audience');
    const enquiryAudience = audience === 'employer' ? 'Employer' : audience === 'individual'
      ? (['skilled','sponsorship','employer-connection'].includes(requestedService) ? 'Skilled professional' : 'Individual visa enquiry') : '';
    if (enquiryAudience) form.querySelector('[name="enquiryType"]').value = enquiryAudience;
    const labourHint = form.querySelector('#labour-enquiry-hint');
    const updateLabourHint = () => {
      if (labourHint) labourHint.hidden = requestSelect.value !== 'labour-agreement';
    };
    requestSelect.addEventListener('change', updateLabourHint);
    updateLabourHint();
    const estimateSection = form.querySelector('#enquiry-estimate');
    const includeEstimate = form.querySelector('[name="includeEstimate"]');
    const estimateFields = form.querySelector('#enquiry-estimate-fields');
    const estimatePathway = form.querySelector('[name="estimatePathway"]');
    const estimatedScore = form.querySelector('[name="estimatedScore"]');
    const detailPreview = form.querySelector('#enquiry-points-detail');
    const detailText = form.querySelector('#enquiry-points-detail-text');
    const detailStatus = form.querySelector('#enquiry-points-status');
    let pointsSnapshot = null;
    const nominationSection=form.querySelector('#enquiry-nomination');
    const includeNomination=form.querySelector('[name="includeNomination"]');
    const nominationDetail=form.querySelector('#enquiry-nomination-detail');
    const nominationText=form.querySelector('#enquiry-nomination-text');
    const nominationStatus=form.querySelector('#enquiry-nomination-status');
    let nominationSnapshot=null,nominationRequested=false,nominationLoaded=false;
    let pointsEnquiryModule = null;
    let detailsRequested = false;
    let detailsReady = Promise.resolve();
    const estimateLimits = Object.fromEntries(['vic','nsw','qld','wa','sa','tas','act','nt'].flatMap(state=>[[state+'-189',130],[state+'-190',state==='vic'?950:135],[state+'-491',state==='vic'?950:145]]));
    const federalNomination = pathway => Object.hasOwn(estimateLimits,pathway) && /-(190|491)$/.test(pathway) && !['vic-190','vic-491'].includes(pathway);
    const updateEstimate = () => {
      const estimateLabel=form.querySelector('#enquiry-estimate-label');
      const vptPath=['vic-190','vic-491'].includes(estimatePathway.value);
      estimateLabel.textContent=root.dataset.lang==='zh'?(vptPath?'附上 VPT 自评与明细（可选）':'附上 EOI／VPT 预估分数（可选）'):(vptPath?'Attach VPT self-assessment and breakdown (optional)':'Attach EOI / VPT estimate (optional)');
      const skilled = requestSelect.value === 'skilled';
      estimateSection.hidden = !skilled;
      if (!skilled) includeEstimate.checked = false;
      includeEstimate.disabled = !skilled;
      const include = skilled && includeEstimate.checked;
      estimateFields.hidden = !include;
      for (const field of [estimatePathway,estimatedScore]) {
        field.disabled = !include;
        field.required = include;
      }
      estimatedScore.readOnly = include && detailsRequested;
      estimatePathway.disabled = !include || detailsRequested;
      detailPreview.hidden = !include || !pointsSnapshot;
      detailText.textContent = pointsSnapshot ? pointsEnquiryModule.formatPointsEnquiry(pointsSnapshot,root.dataset.lang) : '';
      nominationSection.hidden=!nominationRequested;
      includeNomination.disabled=!nominationRequested;
      nominationDetail.hidden=!includeNomination.checked||!nominationSnapshot;
      nominationText.textContent=nominationSnapshot?pointsEnquiryModule.formatNominationEnquiry(nominationSnapshot,root.dataset.lang):'';
      nominationStatus.hidden=!nominationRequested||!includeNomination.checked||!!nominationSnapshot;
      nominationStatus.textContent=root.dataset.lang==='zh'?(nominationLoaded?'未能读取州提名自评。请返回计算器重新附上，或取消此项后咨询。':'正在读取州提名自评……'):(nominationLoaded?'State assessment could not be read. Return to the calculator, or uncheck this attachment to continue.':'Loading state nomination assessment…');
      if (detailsRequested && !pointsSnapshot) {
        detailStatus.textContent = root.dataset.lang === 'zh' ? '正在读取计分明细。如无法读取，请返回打分工具重新计算。' : 'Loading your points breakdown. If it cannot be loaded, return to the calculator and recalculate.';
      } else detailStatus.textContent = '';
      detailStatus.hidden = !include || !detailStatus.textContent;
      estimatedScore.max = String(estimateLimits[estimatePathway.value] || 950);
      form.querySelector('#enquiry-nomination-hint').hidden = !federalNomination(estimatePathway.value);
    };
    requestSelect.addEventListener('change', updateEstimate);
    includeEstimate.addEventListener('change', updateEstimate);
    includeNomination.addEventListener('change',updateEstimate);
    estimatePathway.addEventListener('change', updateEstimate);
    // Scoring answers are carried only after opt-in, in a fragment rather than an HTTP request.
    if (location.hash.startsWith('#enquiry?')) {
      const estimate = new URLSearchParams(location.hash.slice('#enquiry?'.length));
      const pathway = estimate.get('pathway');
      const score = estimate.get('score');
      const rawNomination=estimate.get('nomination');
      let rawDetails=null;
      if (requestedService === 'skilled' && Object.hasOwn(estimateLimits,pathway) &&
          /^\d{1,3}$/.test(score || '') && Number(score) <= estimateLimits[pathway]) {
        includeEstimate.checked = true;
        estimatePathway.value = pathway;
        estimatedScore.value = score;
        // Legacy VIC491 EOI links must never be re-labelled as new VPT estimates.
        rawDetails = estimate.get('details') ?? (pathway==='vic-491'?'{}':null);
        detailsRequested=rawDetails!=null;
      }
      if(rawNomination!=null){nominationRequested=true;includeNomination.checked=true;}
      if(detailsRequested||nominationRequested){
        detailsReady = import(location.pathname.endsWith('.html') ? './public/points-enquiry.mjs?v=20261104-policy-guidance' : '/points-enquiry.mjs?v=20261104-policy-guidance')
          .then(module=>{
            pointsEnquiryModule=module;
            if(detailsRequested)pointsSnapshot=module.parsePointsSnapshot(rawDetails,pathway,score);
            if(nominationRequested)nominationSnapshot=module.parseNominationSnapshot(rawNomination);
            nominationLoaded=true;updateEstimate();
          }).catch(()=>{nominationLoaded=true;updateEstimate();});
      }
      history.replaceState(history.state,'',location.pathname+location.search+'#enquiry');
      requestAnimationFrame(() => document.querySelector('#enquiry').scrollIntoView({block:'start'}));
    }
    updateEstimate();
    new MutationObserver(updateEstimate).observe(root,{attributes:true,attributeFilter:['data-lang']});
    const fallbackContact = form.querySelector('#enquiry-fallback');
    let formRevision = 0;
    const setEnquiryStatus = (en,zh,fallback = false) => {
      const status = form.querySelector('#enquiry-status');
      status.dataset.en = en;
      status.dataset.zh = zh;
      status.textContent = root.dataset.lang === 'zh' ? zh : en;
      fallbackContact.hidden = !fallback;
    };
    const clearStatus = event => {
      if (event?.target?.name === 'cf-turnstile-response') return;
      formRevision += 1;
      setEnquiryStatus('', '');
      if (!confirmation.hidden) {
        confirmation.hidden = true;
        sendButton.hidden = false;
        verificationBox.hidden = false;
        if (verificationWidget !== undefined) window.turnstile.reset(verificationWidget);
      }
    };
    form.addEventListener('input',clearStatus);
    form.addEventListener('change',clearStatus);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (sending || !confirmation.hidden) return;
      clearStatus();
      const revision = formRevision;
      if (!form.reportValidity()) return;
      if (includeEstimate.checked && detailsRequested) {
        await detailsReady;
        if (revision !== formRevision) return;
        if (!pointsSnapshot) {
          detailStatus.hidden = false;
          detailStatus.textContent = root.dataset.lang === 'zh' ? '未能读取完整明细。请返回打分工具重新计算，再附上分数。' : 'The complete breakdown could not be loaded. Please recalculate and include your estimate again.';
          return;
        }
      }
      if(includeNomination.checked&&nominationRequested){
        await detailsReady;
        if (revision !== formRevision) return;
        if(!nominationSnapshot){nominationStatus.hidden=false;return;}
      }
      const zh = root.dataset.lang === 'zh';
      const data = new FormData(form);
      const payload = {
        language: zh ? 'zh' : 'en',
        ...Object.fromEntries(['enquiryType','requestType','name','companyOccupation','email','phone','message','website'].map(name => [name, data.get(name) || ''])),
        ...(includeEstimate.checked ? {
          estimatePathway: estimatePathway.value, estimatedScore: Number(estimatedScore.value),
          ...(pointsSnapshot ? { pointsSnapshot } : {}),
        } : {}),
        ...(includeNomination.checked && nominationSnapshot ? { nominationSnapshot } : {}),
      };
      const encoded = JSON.stringify(payload);
      if (encoded === lastSentPayload) {
        setEnquiryStatus('This enquiry has already been submitted. Edit the form to send a different enquiry.',
          '这份咨询已经提交。若有新内容，请修改后再提交。');
        return;
      }
      if (!verificationToken) {
        setEnquiryStatus('Please complete the security check before submitting.', '请先完成安全验证，再提交咨询。');
        return;
      }
      sending = true;
      const controls = [...form.querySelectorAll('input,select,textarea,button')].map(node => ({ node, disabled: node.disabled }));
      controls.forEach(({ node }) => { node.disabled = true; });
      form.setAttribute('aria-busy', 'true');
      setEnquiryStatus('Submitting your enquiry…', '正在提交咨询……');
      try {
        const response = await fetch('/api/enquiries', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, verificationToken }), signal: AbortSignal.timeout(20000),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || result?.ok !== true) {
          if (response.status === 429) setEnquiryStatus('Too many submissions or the sending service is busy. Please wait a minute and try again, or email our team.',
            '提交过于频繁或发信服务繁忙。请稍等一分钟重试，或直接发邮件联系团队。', true);
          else if (result?.code === 'verification' || response.status === 403) setEnquiryStatus('We could not verify this submission. Try again or email our team. Your entries are still here.',
            '暂时未能验证本次提交。请重试，或直接发邮件联系团队；本次填写内容仍保留在页面中。', true);
          else if (response.status === 400 || response.status === 413) setEnquiryStatus('Please check your entries and any attached estimate, then try again.',
            '请检查填写内容及附上的自评信息，然后重试。');
          else throw Error('unavailable');
          return;
        }
        lastSentPayload = encoded;
        // Only a confirmed API success can count. Tracking never changes the
        // submission result and receives no form values or calculator details.
        try { analyticsClient?.trackEnquirySuccess(result.receipt); } catch { /* Tracking must not affect delivery. */ }
        setEnquiryStatus('', '');
        sendButton.hidden = true;
        verificationBox.hidden = true;
        confirmation.hidden = false;
      } catch {
        setEnquiryStatus('We could not confirm submission. Your entries are still here. Retry or email our team using the address below.',
          '暂时无法确认提交结果，填写内容仍保留在页面中。可重试或通过下方邮箱联系团队。', true);
      } finally {
        controls.forEach(({ node, disabled }) => { node.disabled = disabled; });
        form.removeAttribute('aria-busy');
        sending = false;
        verificationToken = '';
        sendButton.disabled = true;
        if (confirmation.hidden) {
          if (verificationWidget !== undefined) window.turnstile?.reset(verificationWidget);
        } else {
          confirmation.focus({ preventScroll: true });
          requestAnimationFrame(() => {
            if (confirmation.hidden) return;
            const bounds = confirmation.getBoundingClientRect();
            const viewport = window.visualViewport;
            const top = viewport?.offsetTop ?? 0;
            const headerBottom = document.querySelector('.top').getBoundingClientRect().bottom;
            if (bounds.top < Math.max(top, headerBottom) || bounds.bottom > top + (viewport?.height ?? window.innerHeight)) {
              confirmation.scrollIntoView({ block: 'nearest', behavior: motionPreference.matches ? 'instant' : 'smooth' });
            }
          });
        }
      }
    });
    if (sendButton) sendButton.disabled = true;
    if (sendButton && verificationBox && root.dataset.routeLanguage && root.dataset.enquirySitekey) {
      verificationBox.hidden = false;
      window.aqyrEnquiryVerificationReady = () => {
        verificationWidget = window.turnstile.render(verificationBox, {
          sitekey: root.dataset.enquirySitekey, action: 'website_enquiry', size: 'flexible',
          language: root.dataset.lang === 'zh' ? 'zh-CN' : 'en',
          callback: token => {
            if (!confirmation.hidden) return;
            verificationToken = token;
            if (!sending) sendButton.disabled = false;
          },
          'expired-callback': () => { verificationToken = ''; sendButton.disabled = true; },
          'error-callback': () => {
            verificationToken = ''; sendButton.disabled = true;
            if (!confirmation.hidden) return true;
            setEnquiryStatus('The security check could not load. Please try again or email our team.', '安全验证暂时无法加载，请重试或直接发邮件联系团队。', true);
            return true;
          },
        });
      };
      if (window.turnstile) window.aqyrEnquiryVerificationReady();
      else {
        const securityScript = document.createElement('script');
        securityScript.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=aqyrEnquiryVerificationReady&render=explicit';
        securityScript.async = true; securityScript.defer = true;
        securityScript.onerror = () => setEnquiryStatus('The security check could not load. Please email our team or try again later.', '安全验证暂时无法加载，请直接发邮件联系团队或稍后重试。', true);
        document.head.appendChild(securityScript);
      }
    } else {
      setEnquiryStatus('The form is temporarily unavailable. Please email our team.', '表单暂时不可用，请直接发邮件联系团队。', true);
    }
  }

  // Content stays visible when JavaScript is unavailable; motion is progressive enhancement.
  const caseCounter = document.querySelector('[data-count-to]');
  if (caseCounter && 'IntersectionObserver' in window && !motionPreference.matches) {
    const target = Number(caseCounter.dataset.countTo);
    const numberNode = caseCounter.firstChild;
    if (Number.isFinite(target) && target > 1 && numberNode?.nodeType === Node.TEXT_NODE) {
      let countFrame = 0;
      let completed = false;
      const finishCount = () => {
        cancelAnimationFrame(countFrame);
        numberNode.nodeValue = String(target);
        caseCounter.classList.remove('counting');
        completed = true;
      };
      const counterObserver = new IntersectionObserver(entries => {
        if (completed || !entries.some(entry => entry.isIntersecting)) return;
        counterObserver.disconnect();
        if (motionPreference.matches) return finishCount();
        const started = performance.now();
        caseCounter.classList.add('counting');
        numberNode.nodeValue = '1';
        const tick = now => {
          if (motionPreference.matches) return finishCount();
          const progress = Math.min(1, Math.max(0, (now - started) / 1100));
          const eased = 1 - Math.pow(1 - progress, 3);
          numberNode.nodeValue = String(Math.round(1 + (target - 1) * eased));
          if (progress < 1) countFrame = requestAnimationFrame(tick);
          else finishCount();
        };
        countFrame = requestAnimationFrame(tick);
      }, { threshold: 0.5 });
      counterObserver.observe(caseCounter);
      motionPreference.addEventListener('change', event => {
        if (event.matches) {
          counterObserver.disconnect();
          finishCount();
        }
      });
    }
  }

  if ('IntersectionObserver' in window && !motionPreference.matches) {
    // Animate reading-sized blocks, never a whole long section or a sticky navigation.
    const moduleMotion = new Map();
    const registerMotion = (selector, effect) => {
      document.querySelectorAll(selector).forEach(node => moduleMotion.set(node, effect));
    };
    registerMotion('main .reveal', 'rise');
    registerMotion('.la-explainer', 'fade');
    document.querySelectorAll('.intro, .scene-intro, .experience-track, .case-detailed').forEach(group => {
      moduleMotion.delete(group);
      group.classList.remove('reveal', 'on');
    });
    registerMotion('.intro>div, .intro>p, .planning-heading, .case-group-intro, .case-heading', 'fade');
    registerMotion('.scene-copy', 'side');
    // Marquee logos must stay visible when cloned beyond the reveal observer's initial nodes.
    registerMotion('.scene-photo', 'settle');
    registerMotion('.comparison-wrap, .service-links, .planning-review>p', 'fade');
    registerMotion('.legal-copy>*, .section>.wrap>.label, .section>.wrap>h2, .section>.wrap>.note, .trust-row>*, .cta-inner>*, .footer-main, .footer-compliance, .footer-bottom', 'fade');
    registerMotion([
      'main article', '.step', '.specialism-card', '.case-map', '.experience-volume',
      '.faq-item', '.processing-times-entry', '.planning-note', '.form-demo', '#office-map',
      '.la-home-entry', '.la-official', '.la-preparation-grid > div',
      '.pc-section', '.pc-summary', '.profile-disclosures > details'
    ].join(', '), 'card');

    // Neighbouring cards have a small stagger; text never waits in a long queue.
    document.querySelectorAll('.grid2, .grid3, .specialism-grid, .team-support, .partner-grid, .planning-columns, .company-service-columns, .cta-inner, .trust-row, .la-industries').forEach(group => {
      [...group.children].forEach((node, index) => {
        if (moduleMotion.has(node)) node.style.setProperty('--reveal-delay', Math.min(index % 3, 2) * 85 + 'ms');
      });
    });

    const revealNodes = [...moduleMotion.keys()].filter(node => {
      if (node.closest('.hero, .page-jump, .case-directory') && !node.matches('.case-map')) {
        node.classList.remove('reveal');
        return false;
      }
      // Avoid double movement when a module already includes its own children.
      for (let parent = node.parentElement; parent; parent = parent.parentElement) {
        if (moduleMotion.has(parent)) {
          node.classList.remove('reveal');
          return false;
        }
      }
      return true;
    });
    const showModule = (node, immediate = false) => {
      node.classList.add('on');
      observer.unobserve(node);
      if (immediate) node.classList.remove('reveal');
    };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) showModule(entry.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });
    const atPageStart = window.scrollY === 0 && !location.hash && pageTiming?.type !== 'back_forward' && !root.hasAttribute('data-language-return');
    // Animate only the filter, so a photo can keep its parallax and a heading its card entrance.
    const compactScreen = window.matchMedia('(max-width: 600px)');
    const focusAnimations = new Set();
    const focusObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target;
        focusObserver.unobserve(node);
        if (motionPreference.matches || node.matches(':focus-within')) continue;
        const radius = node.tagName === 'IMG' ? 5 : 3;
        const animation = node.animate([
          { filter: 'blur(' + (compactScreen.matches ? radius * .5 : radius) + 'px)' },
          { filter: 'blur(0px)' }
        ], { duration: compactScreen.matches ? 320 : 480, easing: 'cubic-bezier(.22, .75, .25, 1)' });
        focusAnimations.add(animation);
        animation.onfinish = animation.oncancel = () => focusAnimations.delete(animation);
      }
    });
    document.querySelectorAll('main :is(h1,h2,h3), main img:is([src^="/scenes/"],[src^="/team/"],[src^="public/scenes/"],[src^="public/team/"])').forEach(node => {
      if (node.closest('form, .pc-layout, .home-entrance-ready .hero')) return;
      if (!atPageStart && node.getBoundingClientRect().top < window.innerHeight) return;
      if (node instanceof HTMLImageElement && !node.complete) {
        node.addEventListener('load', () => {
          if (!motionPreference.matches) focusObserver.observe(node);
        }, { once: true });
      } else {
        focusObserver.observe(node);
      }
    });
    revealNodes.forEach(node => {
      node.classList.add('reveal');
      node.dataset.reveal = moduleMotion.get(node);
      // Return completed cards to their original hover/focus transition rules.
      node.addEventListener('transitionend', event => {
        if (event.target === node && event.propertyName === 'opacity' && node.classList.contains('on')) {
          node.classList.remove('reveal');
        }
      });
      // Already-read content and an initial deep link should never disappear.
      const bounds = node.getBoundingClientRect();
      const isCard = moduleMotion.get(node) === 'card';
      // First-screen cards are immediately readable. On restored/deep-linked
      // pages, cards on either side still wait until scrolled into view.
      const alreadyVisible = isCard ? bounds.bottom > 0 && bounds.top < window.innerHeight - 24 : bounds.top < window.innerHeight;
      if (node.getClientRects().length && alreadyVisible) {
        node.classList.add('on');
        node.classList.remove('reveal');
      }
      else observer.observe(node);
    });
    root.classList.add('motion-ready');
    document.addEventListener('focusin', event => {
      revealNodes.forEach(node => {
        if (node.contains(event.target)) showModule(node, true);
      });
    });
    window.addEventListener('hashchange', () => {
      let target;
      try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); }
      catch { return; }
      if (!target) return;
      revealNodes.forEach(node => {
        if (node.contains(target) || (moduleMotion.get(node) !== 'card' && target.contains(node))) showModule(node, true);
      });
    });
    motionPreference.addEventListener('change', event => {
      if (event.matches) {
        root.classList.remove('motion-ready');
        observer.disconnect();
        focusObserver.disconnect();
        focusAnimations.forEach(animation => animation.cancel());
        revealNodes.forEach(node => {
          node.classList.add('on');
          node.classList.remove('reveal');
        });
      }
    });
  }
})();
