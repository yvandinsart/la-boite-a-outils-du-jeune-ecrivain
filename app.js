(() => {
  'use strict';
  const home = document.getElementById('home-view');
  const sections = [...document.querySelectorAll('.content-section')];
  const search = document.getElementById('global-search');
  const results = document.getElementById('search-results');
  const dialog = document.getElementById('print-dialog');
  const revision = document.querySelector('[data-section="revision"]');
  let current = null;
  let lastHit = null;
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const escapeHtml = value => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

  function buildInterface() {
    const grid = home.querySelector('.tools-grid');
    const cards = [...grid.querySelectorAll('.tool-card')];
    const groups = [
      ['Avant d’écrire', ['utiliser','types']],
      ['Pendant l’écriture', ['pendant','connecteurs','prepositions']],
      ['Enrichir son texte', ['verbes','adjectifs','ponctuation']],
      ['Corriger et améliorer', ['invariables','homophones','revision']]
    ];
    const iconPaths = {
      utiliser:'<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4 4-2Z"/>',
      types:'<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v5h4M8 12h8M8 16h8"/>',
      pendant:'<path d="m4 20 4-1 10-10-3-3L5 16l-1 4Z"/><path d="m13 8 3 3"/>',
      connecteurs:'<path d="M9 15 7 17a4 4 0 0 1-6-6l3-3a4 4 0 0 1 6 0M15 9l2-2a4 4 0 1 1 6 6l-3 3a4 4 0 0 1-6 0M8 12h8"/>',
      prepositions:'<path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12Z"/><circle cx="12" cy="9" r="2"/>',
      verbes:'<path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z"/>',
      adjectifs:'<path d="M4 19 15 8l3 3L7 22H4v-3Z"/><path d="m13 10 3 3M5 4h5M7.5 1.5v5"/>',
      ponctuation:'<path d="M9 17v-1c0-3 4-3 4-7a4 4 0 0 0-8 0M9 21h.01M17 5v10M17 20h.01"/>',
      invariables:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      homophones:'<path d="M4 13V9a8 8 0 1 1 16 0c0 5-4 4-4 8a4 4 0 0 1-8 0"/><path d="M12 5a4 4 0 0 1 4 4"/>',
      revision:'<path d="M9 11 12 14 20 6"/><path d="M20 12v8H4V4h11"/>'
    };
    const descriptions = {
      utiliser:'Découvre quand et comment utiliser chaque outil.',
      types:'Choisis la structure adaptée au texte que tu écris.',
      pendant:'Trouve des aides concrètes pour construire tes phrases.',
      connecteurs:'Relie tes idées et organise clairement ton texte.',
      prepositions:'Choisis les petits mots qui précisent les relations.',
      verbes:'Remplace les verbes trop simples par des verbes précis.',
      adjectifs:'Décris avec un vocabulaire plus riche et plus vivant.',
      ponctuation:'Utilise les signes qui donnent du sens à tes phrases.',
      invariables:'Retrouve rapidement l’orthographe des mots utiles.',
      homophones:'Distingue les mots qui se prononcent de la même façon.',
      revision:'Vérifie ton texte étape par étape avant de le terminer.'
    };
    cards.forEach(card => {
      card.setAttribute('aria-pressed','false');
      card.querySelector('.tool-icon').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[card.dataset.open]}</svg>`;
      card.querySelector('small').textContent = descriptions[card.dataset.open];
    });
    const groupWrap = document.createElement('div');
    groupWrap.className = 'stage-groups';
    groups.forEach(([title, ids], index) => {
      const group = document.createElement('section');
      group.className = 'stage-group';
      group.innerHTML = `<h3 class="stage-title"><span class="stage-number">${index + 1}</span>${title}</h3><div class="tools-grid"></div>`;
      ids.forEach(id => group.querySelector('.tools-grid').append(cards.find(card => card.dataset.open === id)));
      groupWrap.append(group);
    });
    grid.replaceWith(groupWrap);
    document.querySelectorAll('.doc-content table').forEach(table => {
      if (table.parentElement.classList.contains('table-wrap')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', 'Tableau défilant horizontalement');
      wrap.tabIndex = 0;
      table.before(wrap);
      wrap.append(table);
    });
    sections.forEach((section, index) => {
      const tools = document.createElement('nav');
      tools.className = 'section-tools';
      tools.setAttribute('aria-label', 'Navigation entre les fiches');
      tools.innerHTML = `<span class="section-position">Fiche ${index + 1} sur ${sections.length}</span>
        <button class="nav-button" type="button" data-prev ${index === 0 ? 'disabled' : ''}>← Précédente</button>
        <button class="nav-button" type="button" data-next ${index === sections.length - 1 ? 'disabled' : ''}>Suivante →</button>`;
      section.querySelector('.section-heading').after(tools);
      tools.querySelector('[data-prev]').addEventListener('click', () => openSection(sections[index - 1]?.dataset.section));
      tools.querySelector('[data-next]').addEventListener('click', () => openSection(sections[index + 1]?.dataset.section));
    });
  }

  function setupTypeTextNavigation() {
    const typeSection = document.querySelector('[data-section="types"]');
    const menu = document.getElementById('types-textes-menu');
    if (!typeSection || !menu) return;
    const targetIds = ['le-récit','la-lettre-le-courriel','larticle-de-journal','le-texte-explicatif','le-texte-argumentatif','le-compte-rendu','le-texte-descriptif'];
    const headings = targetIds.map(id => document.getElementById(id)).filter(Boolean);
    const recap = document.getElementById('récapitulatif-les-genres-de-textes-en-p5-p6');
    headings.forEach((heading, index) => {
      heading.style.scrollMarginTop = '104px';
      const nextBoundary = headings[index + 1] || recap;
      if (!nextBoundary || nextBoundary.previousElementSibling?.classList.contains('types-menu-return')) return;
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'types-menu-return';
      back.textContent = '↑ Revenir aux types de textes';
      back.addEventListener('click', () => {
        menu.scrollIntoView({behavior:'smooth',block:'start'});
        menu.querySelector('button')?.focus({preventScroll:true});
      });
      nextBoundary.before(back);
    });
    menu.querySelectorAll('[data-type-target]').forEach(button => button.addEventListener('click', () => {
      const heading = document.getElementById(button.dataset.typeTarget);
      if (!heading) return;
      headings.forEach(item => item.classList.remove('type-heading-hit'));
      heading.classList.add('type-heading-hit');
      heading.setAttribute('tabindex','-1');
      heading.scrollIntoView({behavior:'smooth',block:'start'});
      setTimeout(() => heading.focus({preventScroll:true}), 350);
      setTimeout(() => heading.classList.remove('type-heading-hit'), 2500);
    }));
  }

  function openSection(id, push = true, preserveSearch = false) {
    const target = sections.find(section => section.dataset.section === id);
    if (!target) return;
    home.hidden = true;
    sections.forEach(section => section.hidden = section !== target);
    target.hidden = false;
    current = id;
    document.querySelectorAll('.tool-card').forEach(card => {
      const active = card.dataset.open === id;
      card.classList.toggle('active', active);
      card.setAttribute('aria-pressed', String(active));
    });
    results.hidden = true;
    if (!preserveSearch) search.value = '';
    if (push) history.pushState({section:id}, '', `#${id}`);
    document.title = `${target.dataset.title} — La boîte à outils du jeune écrivain`;
    target.querySelector('.section-heading h2').setAttribute('tabindex', '-1');
    target.querySelector('.section-heading h2').focus({preventScroll:true});
    window.scrollTo({top:0, behavior:'smooth'});
    updateProgress();
  }
  function openHome(push = true) {
    clearHit();
    home.hidden = false;
    sections.forEach(section => section.hidden = true);
    current = null;
    results.hidden = true;
    search.value = '';
    document.title = 'La boîte à outils du jeune écrivain';
    if (push) history.pushState({}, '', location.pathname);
    window.scrollTo({top:0, behavior:'smooth'});
  }
  function clearHit() {
    if (!lastHit) return;
    lastHit.replaceWith(document.createTextNode(lastHit.textContent));
    lastHit = null;
  }
  function highlightFirst(section, query) {
    clearHit();
    const wanted = normalize(query);
    const walker = document.createTreeWalker(section.querySelector('.doc-content'), NodeFilter.SHOW_TEXT, {
      acceptNode: node => node.parentElement.closest('script,style,button') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const position = normalize(node.nodeValue).indexOf(wanted);
      if (position < 0) continue;
      const range = document.createRange();
      range.setStart(node, position);
      range.setEnd(node, Math.min(node.length, position + query.length));
      const mark = document.createElement('mark');
      mark.className = 'search-hit';
      range.surroundContents(mark);
      lastHit = mark;
      setTimeout(() => mark.scrollIntoView({behavior:'smooth', block:'center'}), 120);
      setTimeout(clearHit, 5000);
      break;
    }
  }

  buildInterface();
  setupTypeTextNavigation();
  document.querySelectorAll('.back-button').forEach(button => button.textContent = '← Retour à l’accueil');
  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => openSection(button.dataset.open)));
  document.querySelectorAll('.back-button').forEach(button => button.addEventListener('click', () => openHome()));
  addEventListener('popstate', event => event.state?.section ? openSection(event.state.section, false) : openHome(false));

  document.querySelectorAll('.doc-content').forEach((content, sectionIndex) => {
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node, nodeIndex) => {
      if (!node.nodeValue.includes('☐')) return;
      const pieces = node.nodeValue.split('☐');
      const fragment = document.createDocumentFragment();
      pieces.forEach((piece, index) => {
        fragment.append(document.createTextNode(piece));
        if (index >= pieces.length - 1) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'interactive-check';
        button.setAttribute('role', 'checkbox');
        button.setAttribute('aria-checked', 'false');
        button.setAttribute('aria-label', 'Critère non vérifié');
        button.dataset.key = `writer-check-v2-${sectionIndex}-${nodeIndex}-${index}`;
        fragment.append(button);
      });
      node.replaceWith(fragment);
    });
  });

  if (revision) {
    const progress = document.createElement('div');
    progress.className = 'progress-card';
    progress.innerHTML = '<span class="progress-copy" aria-live="polite">0 critère vérifié</span><div class="progress-track" aria-hidden="true"><div class="progress-fill"></div></div><button class="reset-button" type="button">Tout décocher</button>';
    revision.querySelector('.doc-content').prepend(progress);
    progress.querySelector('.reset-button').addEventListener('click', resetRevision);
  }
  function updateProgress() {
    if (!revision) return;
    const checks = [...revision.querySelectorAll('.interactive-check')];
    const checked = checks.filter(button => button.getAttribute('aria-checked') === 'true').length;
    const copy = revision.querySelector('.progress-copy');
    const fill = revision.querySelector('.progress-fill');
    if (copy) copy.textContent = `${checked} critère${checked > 1 ? 's' : ''} vérifié${checked > 1 ? 's' : ''} sur ${checks.length}`;
    if (fill) fill.style.width = checks.length ? `${checked / checks.length * 100}%` : '0%';
  }
  function setCheck(button, checked, save = true) {
    button.setAttribute('aria-checked', String(checked));
    button.textContent = checked ? '✓' : '';
    button.setAttribute('aria-label', checked ? 'Critère vérifié' : 'Critère non vérifié');
    button.closest('tr,li,p')?.classList.toggle('check-row-done', checked);
    if (save) {
      try { localStorage.setItem(button.dataset.key, String(checked)); } catch {}
    }
    updateProgress();
  }
  function resetRevision() {
    const checked = revision.querySelectorAll('.interactive-check[aria-checked="true"]');
    if (!checked.length) return;
    if (!confirm('Veux-tu vraiment décocher tous les critères de la grille ?')) return;
    revision.querySelectorAll('.interactive-check').forEach(button => setCheck(button, false));
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('.interactive-check');
    if (!button) return;
    setCheck(button, button.getAttribute('aria-checked') !== 'true');
  });
  document.querySelectorAll('.interactive-check').forEach(button => {
    try { if (localStorage.getItem(button.dataset.key) === 'true') setCheck(button, true, false); } catch {}
  });
  updateProgress();

  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(runSearch, 130);
  });
  function runSearch() {
    const raw = search.value.trim();
    const query = normalize(raw);
    if (query.length < 2) {
      results.hidden = true;
      return;
    }
    const found = [];
    sections.forEach(section => {
      const content = section.querySelector('.doc-content');
      const blocks = [...content.querySelectorAll('h1,h2,h3,p,li,td,th')];
      const seen = new Set();
      blocks.forEach(block => {
        const text = block.innerText.replace(/\s+/g, ' ').trim();
        const normalized = normalize(text);
        const position = normalized.indexOf(query);
        if (position < 0 || !text || seen.has(text)) return;
        seen.add(text);
        const heading = block.closest('.doc-content')?.querySelector('h1,h2,h3')?.innerText || section.dataset.title;
        const start = Math.max(0, position - 65);
        const end = Math.min(text.length, position + raw.length + 105);
        found.push({id:section.dataset.section,title:section.dataset.title,heading,snippet:(start ? '…' : '') + text.slice(start,end) + (end < text.length ? '…' : ''),query:raw});
      });
    });
    const limited = found.slice(0, 40);
    results.innerHTML = `<h2>${found.length ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Aucun résultat'}</h2>${found.length ? '<div class="result-list">' + limited.map((item,index) => `<button class="search-result" data-result-index="${index}"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.heading)}</small><br>${escapeHtml(item.snippet)}</button>`).join('') + '</div>' : '<p>Essaie un autre mot ou vérifie son orthographe.</p>'}`;
    results.hidden = false;
    results.querySelectorAll('[data-result-index]').forEach(button => button.addEventListener('click', () => {
      const item = limited[Number(button.dataset.resultIndex)];
      openSection(item.id, true, true);
      highlightFirst(sections.find(section => section.dataset.section === item.id), item.query);
    }));
  }

  document.getElementById('print-button').addEventListener('click', () => dialog.showModal());
  dialog.querySelectorAll('[data-print]').forEach(button => button.addEventListener('click', event => {
    event.preventDefault();
    preparePrint(button.dataset.print);
    dialog.close();
    setTimeout(() => window.print(), 100);
  }));
  function preparePrint(mode) {
    document.body.classList.toggle('print-all', mode === 'all');
    sections.forEach(section => section.classList.remove('print-target'));
    if (mode === 'all') sections.forEach(section => section.classList.add('print-target'));
    else if (mode === 'revision') revision?.classList.add('print-target');
    else (sections.find(section => section.dataset.section === current) || sections[0]).classList.add('print-target');
  }
  addEventListener('afterprint', () => {
    sections.forEach(section => section.classList.remove('print-target'));
    document.body.classList.remove('print-all');
  });

  const initial = location.hash.slice(1);
  if (sections.some(section => section.dataset.section === initial)) openSection(initial, false);
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(console.warn));
})();
