(() => {
  const roster = document.querySelector('.people-roster');
  if (!roster || roster.hasAttribute('data-ready')) return;
  const rows = [...roster.querySelectorAll('.person-index')];
  const feature = roster.querySelector('.roster-feature');
  const stage = feature.querySelector('.roster-stage');
  const caption = feature.querySelector('figcaption');
  const desktop = matchMedia('(min-width: 761px)');
  const hover = matchMedia('(hover: hover)');
  let selected = null;
  let openRow = null;

  function nameButton(heading, panel) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'team-name-button';
    button.textContent = heading.textContent;
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    heading.replaceChildren(button);
    panel.hidden = true;
    return button;
  }

  function preview(row) {
    if (!desktop.matches || selected === row) return;
    if (selected) selected.classList.remove('is-previewed');
    selected = row;
    row.classList.add('is-previewed');
    let image = stage.querySelector('[data-person="' + row.id + '"]');
    if (!image) {
      image = row.querySelector('.team-portrait img').cloneNode();
      image.dataset.person = row.id;
      image.alt = '';
      image.loading = 'eager';
      // Romeo's established portrait crop magnifies the image by 1.43.
      image.sizes = row.id === 'romeo-ye' ? '(max-width: 1000px) 52vw, 630px' : '(max-width: 1000px) 36vw, 440px';
      stage.append(image);
    }
    // Keep the last decoded portrait visible during a fast pass over the list.
    image.decode().then(() => {
      if (selected !== row) return;
      for (const item of stage.children) item.classList.toggle('is-current', item === image);
      const name = document.createElement('strong');
      name.textContent = row.querySelector('h3').textContent;
      caption.replaceChildren(name, row.querySelector('.role').cloneNode(true));
    }).catch(() => {
      if (selected !== row) return;
      for (const item of stage.children) item.classList.remove('is-current');
      caption.textContent = row.querySelector('h3').textContent;
    });
  }

  function setOpen(row, open) {
    row.querySelector('.roster-detail').hidden = !open;
    row.querySelector('.team-name-button').setAttribute('aria-expanded', String(open));
    openRow = open ? row : null;
  }
  function toggle(row) {
    const opening = row !== openRow;
    if (openRow) setOpen(openRow, false);
    if (opening) setOpen(row, true);
    preview(row);
  }
  for (const row of rows) {
    const button = nameButton(row.querySelector('h3'), row.querySelector('.roster-detail'));
    button.addEventListener('click', () => toggle(row));
    row.addEventListener('pointerenter', event => {
      if (hover.matches && event.pointerType !== 'touch') preview(row);
    });
    row.addEventListener('focusin', () => preview(row));
  }
  roster.setAttribute('data-ready', '');
  function showLinkedPerson() {
    const row = document.getElementById(location.hash.slice(1));
    if (rows.includes(row) && row !== openRow) toggle(row);
  }
  function refreshPreview() {
    if (desktop.matches) preview(openRow || rows[0]);
    else if (selected) {
      selected.classList.remove('is-previewed');
      selected = null;
    }
  }
  const languageSelection = JSON.parse(roster.dataset.languageSelection || 'null');
  if (languageSelection) {
    const member = rows.find(row => row.id === languageSelection.member);
    if (member) setOpen(member, true);
    preview(rows.find(row => row.id === languageSelection.portrait) || member || rows[0]);
  } else {
    refreshPreview();
    showLinkedPerson();
  }
  desktop.addEventListener('change', refreshPreview);
  window.addEventListener('hashchange', showLinkedPerson);

  // On phones three full biographies would make very narrow columns. Move the
  // original content into full-width panels below the three portraits.
  const directorGrid = document.querySelector('.team-directors');
  const directors = [...directorGrid.querySelectorAll('.person-director')];
  const compact = matchMedia('(max-width: 600px)');
  function arrangeDirectors() {
    for (const card of directors) {
      const heading = card.querySelector('h3');
      const info = card.querySelector('.person-info');
      if (compact.matches) {
        const panel = document.createElement('div');
        panel.className = 'director-detail';
        panel.id = card.id + '-detail';
        const registration = info.querySelector('.person-registration');
        if (registration) panel.append(registration);
        panel.append(card.querySelector('.bio'));
        directorGrid.append(panel);
        const button = nameButton(heading, panel);
        button.addEventListener('click', () => {
          const opening = panel.hidden;
          for (const other of directors) {
            const toggle = other.querySelector('.team-name-button');
            const expanded = opening && other === card;
            toggle.setAttribute('aria-expanded', String(expanded));
            document.getElementById(toggle.getAttribute('aria-controls')).hidden = !expanded;
          }
        });
      } else {
        const panel = document.getElementById(card.id + '-detail');
        if (!panel) continue;
        const button = heading.querySelector('.team-name-button');
        button.replaceWith(button.textContent);
        const registration = panel.querySelector('.person-registration');
        if (registration) info.append(registration);
        card.append(panel.querySelector('.bio'));
        panel.remove();
      }
    }
    directorGrid.toggleAttribute('data-compact', compact.matches);
  }
  arrangeDirectors();
  if (compact.matches && languageSelection?.director) {
    directors.find(card => card.id === languageSelection.director)?.querySelector('.team-name-button')?.click();
  }
  document.dispatchEvent(new Event('aqyr:team-ready'));
  compact.addEventListener('change', arrangeDirectors);
})();
