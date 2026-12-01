/* Collection interactions adapted from React Bits DriftWall and BounceCards. */
(() => {
  const dialog = byId('dish-collection');
  const wall = byId('wall-plane');
  const stage = byId('atlas-stage');
  const narrow = matchMedia('(max-width: 740px)');
  const groupSize = 5;
  const filters = byId('dish-filters');
  let category = 'all';
  let turn = 0;
  const inCategory = dish => category === 'all' || dish.category === category;
  const filtered = () => dishes.filter(inCategory);
  const filterButtons = window.KITCHEN_JOURNAL.dishCategories.map(({id, title, enamel, color}) => {
    const button = element('button');
    button.type = 'button';
    button.dataset.category = id;
    if (enamel) {
      button.dataset.enamel = enamel;
      button.style.setProperty('--category-glaze', color);
    }
    button.append(element('span', title), element('small'));
    filters.append(button);
    button.onclick = () => {
      if (closing() || category === id) return;
      category = id;
      group = 0;
      wallDirty = true;
      prepareWall();
      render();
    };
    return button;
  });
  function updateCategories() {
    for (const b of filterButtons) {
      const id = b.dataset.category;
      b.lastChild.textContent = dishes.filter(d => id === 'all' || d.category === id).length;
      b.setAttribute('aria-pressed', String(id === category));
    }
  }
  let group = 0;
  let wallPaused = false;
  const wallView = byId('collection-wall');
  const atlasView = byId('collection-atlas');
  const search = byId('wall-search-input');
  const searchToggle = byId('wall-search-toggle');
  const searchStatus = byId('wall-search-status');
  const searchResults = document.createElement('div');
  searchResults.id = 'wall-search-results';
  searchResults.setAttribute('role', 'group');
  searchResults.setAttribute('aria-label', '搜索结果');
  search.parentElement.append(searchResults);
  const canMove = () => !paused && !reduce.matches && !document.body.classList.contains('paused');
  let wallDirty = true;
  let warming = false;
  let phaseTimer, viewTimer, handoffTimer, finishExit;
  const closing = () => dialog.dataset.phase === 'leaving';

  function readDish(id) {
    closeCollection(() => {
      const index = dishes.findIndex(dish => dish.id === id);
      if (index < 0) return;
      choose(index);
      const inspect = byId('inspect');
      if (canMove()) {
        inspect.classList.add('collection-handoff');
        inspect.addEventListener('animationend', function end(event) {
          if (event.animationName !== 'collection-inspect-in') return;
          inspect.classList.remove('collection-handoff');
          inspect.removeEventListener('animationend', end);
        });
      }
      updateOpen(true, true);
    }, true);
  }

  function dishButton(dish, className) {
    const button = element('button');
    button.type = 'button';
    button.className = className;
    button.dataset.dish = dish.id;
    button.setAttribute('aria-label', '查看' + dish.name + '的菜谱');
    return button;
  }

  function fillTile(button, dish) {
    let face = button.firstElementChild;
    if (!face) {
      face = element('span');
      face.className = 'cover';
      face.setAttribute('aria-hidden', 'true');
      face.append(foilLayout.cloneNode(true));
      button.append(face);
    }
    fillFoilFace(face, dish);
    button.dataset.dish = dish.id;
    button.setAttribute('aria-label', '查看' + dish.name + '的菜谱');
  }

  function foilButton(dish, className) {
    const button = dishButton(dish, className + ' foil foil-mini');
    fillTile(button, dish);
    return button;
  }

  function lightTile(event) {
    const tile = event.target.closest('.foil-mini');
    if (!tile || !canMove() || closing() || wallView.dataset.wave && wallView.contains(tile)) return;
    tile.classList.add('is-lit');
    positionFoil(tile, event);
  }

  dialog.addEventListener('pointermove', lightTile);
  dialog.addEventListener('pointerdown', lightTile);
  dialog.addEventListener('pointerout', event => {
    const tile = event.target.closest('.foil-mini');
    if (tile && !tile.contains(event.relatedTarget)) {
      tile.classList.remove('is-lit');
      tile.style.removeProperty('--foil-u');
      tile.style.removeProperty('--foil-v');
    }
  });

  function updateWallMotion() {
    const locked = !canMove();
    wall.toggleAttribute('data-still', locked || wallPaused);
    const button = byId('wall-motion');
    button.disabled = locked;
    button.textContent = locked || wallPaused ? '漂移已暂停' : '暂停漂移';
    if (!locked && wallPaused) button.textContent = '继续漂移';
    button.setAttribute('aria-pressed', String(locked || wallPaused));
  }

  function updateSearch() {
    const query = search.value.trim().toLocaleLowerCase();
    const words = query.split(/\s+/);
    const matches = query ? filtered().filter(dish => {
      const ingredients = (dish.ingredients || []).map(pair => pair[0]);
      const haystack = [dish.name, dish.enamelLabel, dish.enamel, dish.enamelSub, ...ingredients].join(' ').toLocaleLowerCase();
      return words.every(word => haystack.includes(word));
    }) : [];
    const ids = new Set(matches.map(dish => dish.id));
    wall.toggleAttribute('data-searching', !!query);
    for (const tile of wall.querySelectorAll('.wall-tile')) {
      tile.classList.toggle('is-match', ids.has(tile.dataset.dish));
    }
    searchStatus.textContent = query ? matches.length ? matches.length + ' 道匹配' : '未找到匹配菜品' : '';
    searchResults.replaceChildren(...matches.map(dish => {
      const result = dishButton(dish, 'wall-result');
      result.textContent = dish.name;
      return result;
    }));
  }

  function setSearchOpen(open, focus = true) {
    search.parentElement.classList.toggle('is-open', open);
    searchToggle.setAttribute('aria-expanded', String(open));
    searchToggle.setAttribute('aria-label', open ? '收起搜索' : '搜索菜品');
    search.inert = !open;
    if (!open && search.value) {
      search.value = '';
      updateSearch();
    }
    if (focus) (open ? search : searchToggle).focus({preventScroll: true});
  }
  searchToggle.onclick = () => setSearchOpen(search.inert);
  search.addEventListener('input', updateSearch);
  search.parentElement.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229 || search.inert) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setSearchOpen(false);
      return;
    }
    const first = searchResults.firstElementChild;
    if (!first) return;
    if (event.target === search && event.key === 'Enter') {
      event.preventDefault();
      readDish(first.dataset.dish);
    } else if (['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? event.target.nextElementSibling : event.target.previousElementSibling;
      (searchResults.contains(next) ? next : event.key === 'ArrowDown' ? first : searchResults.lastElementChild).focus();
    }
  });

  const onIdle = callback => window.requestIdleCallback
    ? window.requestIdleCallback(callback, {timeout: 1000})
    : setTimeout(callback, 600);

  function measureWall() {
    // The 4° plane overhangs the viewport by 8vh horizontally and 24vh
    // vertically. One extra card per repeating batch covers fractional rows.
    const columns = narrow.matches ? 4 : innerWidth < 1000 ? 6 : 8;
    const gap = narrow.matches ? 7 : 12;
    const tileWidth = (innerWidth + innerHeight * .08 - (columns - 1) * gap) / columns;
    const pitch = tileWidth * 1.4 + gap;
    return {columns, pitch, rows: Math.ceil(innerHeight * 1.24 / pitch) + 1};
  }

  function makeColumn() {
    const column = element('div');
    const track = element('div');
    column.className = 'wall-col';
    track.className = 'wall-track';
    for (let run = 0; run < 2; run++) {
      const batch = element('div');
      batch.className = 'wall-batch';
      track.append(batch);
    }
    column.append(track);
    wall.append(column);
    return column;
  }

  function trim(parent, length) {
    while (parent.children.length > length) parent.lastElementChild.remove();
  }

  let layoutKey = '';
  function prepareWall() {
    if (!wallDirty) return;
    wallDirty = false;
    const {columns, pitch, rows} = measureWall();
    layoutKey = columns + '/' + rows;
    wallView.style.setProperty('--return-wave-duration', (820 - 70 * (columns - 1) / 2) + 'ms');
    const faces = filtered().map(dish => ({
      dish, key: JSON.stringify([dish.id, dish.name, dish.faceTitle, dish.faceText,
        dish.enamelFrame, dish.enamelSub, coverArt(dish)])
    }));
    trim(wall, faces.length ? columns : 0);
    for (let c = 0; faces.length && c < columns; c++) {
      const column = wall.children[c] || makeColumn();
      const track = column.firstElementChild;
      const rank = Math.abs(c - (columns - 1) / 2);
      const wait = 80 + 70 * rank;
      column.style.setProperty('--wave-delay', wait + 'ms');
      column.style.setProperty('--wave-duration', Math.min(720, 820 - wait) + 'ms');
      column.style.setProperty('--exit-delay', (20 * ((columns - 1) / 2 - rank)) + 'ms');
      // Each column needs one viewport-height repeat, not an entire library.
      // Distribute large libraries across columns; small libraries wrap in place.
      const count = Math.max(rows, Math.ceil(faces.length / columns));
      const first = count >= faces.length ? c : c * count;
      for (const batch of track.children) {
        trim(batch, count);
        for (let i = 0; i < count; i++) {
          const face = faces[(first + i) % faces.length];
          let tile = batch.children[i];
          if (!tile) {
            tile = dishButton(face.dish, 'wall-tile foil foil-mini');
            tile.tabIndex = -1;
            batch.append(tile);
          }
          if (tile.wallKey !== face.key) {
            fillTile(tile, face.dish);
            tile.wallKey = face.key;
          }
        }
      }
      const speed = 42 * (1 + .45 * (((c * .618 + .35) % 1) * 2 - 1));
      const seconds = count * pitch / speed;
      track.style.setProperty('--period', seconds.toFixed(2) + 's');
      track.style.setProperty('--offset', (-seconds * ((.08 + c * .37) % 1)).toFixed(2) + 's');
    }
    if (!search.inert) updateSearch();
  }

  function scheduleWall() {
    wallDirty = true;
    if (warming || document.readyState !== 'complete') return;
    warming = true;
    onIdle(() => {
      warming = false;
      if (wallDirty) {
        prepareWall();
        if (dialog.open && !closing()) render();
      }
    });
  }

  byId('wall-motion').onclick = () => { wallPaused = !wallPaused; updateWallMotion(); };

  // Give the moving wallpaper one tab stop. Arrow keys choose physical
  // neighbours inside the viewport, skipping the offscreen repeat batches.
  const wallWindow = byId('wall-window');
  wallWindow.tabIndex = 0;
  wallWindow.setAttribute('role', 'group');
  wallWindow.setAttribute('aria-label', '料理卡壁纸，用方向键选卡，回车查看菜谱');
  function focusWallTile(from, dx = 0, dy = 0) {
    const top = dialog.querySelector('.collection-head').getBoundingClientRect().bottom;
    const origin = from?.getBoundingClientRect();
    const x = origin ? origin.left + origin.width / 2 : innerWidth / 2;
    const y = origin ? origin.top + origin.height / 2 : (top + innerHeight) / 2;
    let best = null, distance = Infinity;
    const candidates = wall.hasAttribute('data-searching') ? '.is-match' : '.wall-tile';
    for (const tile of wall.querySelectorAll(candidates)) {
      if (tile === from) continue;
      const rect = tile.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      if (cx < 0 || cx > innerWidth || cy < top || cy > innerHeight) continue;
      const vx = cx - x, vy = cy - y;
      const along = vx * dx + vy * dy, across = Math.abs(vy * dx - vx * dy);
      if (from && along <= across / 2) continue;
      const score = from ? along + 2 * across : Math.hypot(vx, vy);
      if (score < distance) { best = tile; distance = score; }
    }
    best?.focus({preventScroll: true});
  }
  wallWindow.addEventListener('focus', () => focusWallTile(null));
  wallWindow.addEventListener('keydown', event => {
    const directions = {ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0]};
    const direction = directions[event.key];
    const from = event.target.closest('.wall-tile');
    if (from && direction) {
      event.preventDefault();
      focusWallTile(from, ...direction);
    }
  });

  function buildAtlas() {
    ++turn;
    let available = filtered();
    // Alternate categories in the complete fan. Within a category the
    // dishes keep their original catalogue order.
    if (category === 'all') {
      const rounds = [];
      for (const glaze of window.KITCHEN_JOURNAL.enamels) {
        const sameCategory = available.filter(dish => dish.category === glaze.id);
        sameCategory.forEach((dish, i) => (rounds[i] ??= []).push(dish));
      }
      available = rounds.flat();
    }
    const groups = Math.ceil(available.length / groupSize);
    group = Math.max(0, Math.min(group, groups - 1));
    const first = group * groupSize;
    const items = available.slice(first, first + groupSize);
    stage.replaceChildren();
    items.forEach((dish, i) => {
      const position = element('div');
      position.className = 'atlas-position';
      const slot = i - (items.length - 1) / 2;
      const angle = slot * 9;
      const radians = angle * Math.PI / 180;
      position.style.setProperty('--angle', angle + 'deg');
      position.style.setProperty('--sin', Math.sin(radians));
      position.style.setProperty('--drop', 1 - Math.cos(radians));
      position.style.setProperty('--order', 5 - Math.ceil(Math.abs(slot)));
      const button = foilButton(dish, 'atlas-tile');
      if (canMove()) position.classList.add('fan-opening');
      position.append(button);
      stage.append(position);
    });
    byId('atlas-page').textContent = '第 ' + (group + 1) + ' / ' + groups + ' 扇';
    byId('atlas-prev').disabled = byId('atlas-next').disabled = groups < 2;
  }
  stage.addEventListener('animationend', event => {
    if (event.animationName === 'fan-open') event.target.classList.remove('fan-opening');
  });

  function spread(active) {
    const cards = [...stage.children];
    const index = cards.indexOf(active);
    cards.forEach((card, i) => {
      card.classList.toggle('is-raised', card === active);
      card.style.setProperty('--shift', index < 0 ? 0 : Math.sign(i - index));
    });
  }

  async function pageBy(direction) {
    const groups = Math.ceil(filtered().length / groupSize);
    if (groups < 2) return;
    const ticket = ++turn;
    const focusedCard = stage.contains(document.activeElement);
    group = (group + direction + groups) % groups;
    if (canMove()) {
      const folds = Array.from(stage.children, card => card.animate([
        {transform: getComputedStyle(card).transform},
        {transform: 'translate3d(0,9px,0) rotate(0deg) scale(.97)'}
      ], {duration: 175, easing: 'ease-in', fill: 'forwards'}));
      await Promise.allSettled(folds.map(a => a.finished));
      folds.forEach(a => a.cancel());
    }
    if (ticket !== turn || !dialog.open || dialog.dataset.view !== 'atlas') return;
    buildAtlas();
    if (focusedCard) stage.querySelector('button')?.focus({preventScroll:true});
  }

  stage.addEventListener('pointerover', event => {
    if (event.pointerType !== 'touch') spread(event.target.closest('.atlas-position'));
  });
  stage.addEventListener('pointerleave', () => spread(document.activeElement.closest('.atlas-position')));
  stage.addEventListener('focusin', event => spread(event.target.closest('.atlas-position')));
  stage.addEventListener('focusout', () => spread(null));
  byId('atlas-prev').onclick = () => pageBy(-1);
  byId('atlas-next').onclick = () => pageBy(1);
  dialog.addEventListener('keydown', event => {
    if (dialog.dataset.view !== 'atlas' || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (event.cancelable) event.preventDefault();
      pageBy(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  // Pointer gestures leave native taps intact. Cancel only the click generated by
  // a horizontal swipe, never a subsequent tap on the HUD.
  let touch=null, swipeUntil=0;
  stage.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch'||!event.isPrimary)return;
    swipeUntil=0;touch={id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  stage.addEventListener('pointerup',event=>{
    if(!touch||touch.id!==event.pointerId)return;
    const dx=event.clientX-touch.x,dy=event.clientY-touch.y;touch=null;
    if(Math.abs(dx)>=40&&Math.abs(dx)>Math.abs(dy)){swipeUntil=performance.now()+450;pageBy(dx<0?1:-1);}
  });
  stage.addEventListener('pointercancel',()=>{touch=null;});
  stage.addEventListener('click',event=>{
    if(performance.now()<swipeUntil){event.stopPropagation();event.preventDefault();swipeUntil=0;}
  },true);
  function render(buildCards = true) {
    const atlas = dialog.dataset.view === 'atlas';
    dialog.querySelectorAll('.collection-tabs button').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.view === dialog.dataset.view)));
    updateCategories();
    const empty = !filtered().length;
    byId('collection-empty').querySelector('p').textContent = dishes.length ? '此类尚未收录菜品' : '卡集中还没有菜品';
    byId('collection-add').textContent = dishes.length ? '添加菜品' : '添加第一张卡面';
    byId('collection-count').textContent = '已收录 ' + dishes.length + ' 道';
    wallView.hidden = atlas || empty;
    atlasView.hidden = !atlas || empty;
    wallView.inert = wallView.hidden;
    atlasView.inert = atlasView.hidden;
    byId('collection-empty').hidden = !empty;
    if (empty) {
      stage.replaceChildren();
    } else if (atlas && buildCards) buildAtlas();
  }

  function steady() {
    clearTimeout(phaseTimer);
    clearTimeout(viewTimer);
    delete wallView.dataset.wave;
    delete atlasView.dataset.surface;
    dialog.dataset.phase = 'steady';
    render(false);
  }

  function departWall() {
    // Preserve the current pose when Escape or a second tab click interrupts
    // an incoming wave. Read the whole set before writing any inline style.
    const poses = Array.from(wall.children, column => {
      const style = getComputedStyle(column);
      return {column, transform: style.transform, opacity: style.opacity};
    });
    for (const {column, transform, opacity} of poses) {
      column.style.setProperty('--depart-from', transform);
      column.style.setProperty('--depart-alpha', opacity);
    }
    wallView.dataset.wave = 'out';
  }

  function closeCollection(after, toInspector = false) {
    if (!dialog.open || closing()) return;
    clearTimeout(phaseTimer);
    clearTimeout(viewTimer);
    const moving = canMove();
    const fullWallReturn = !after && !wallView.hidden && dialog.dataset.view === 'wall';
    dialog.toggleAttribute('data-return-wall', moving && fullWallReturn);
    if (moving) {
      dialog.style.setProperty('--curtain-alpha', getComputedStyle(dialog, '::backdrop').opacity);
      wallView.style.setProperty('--curtain-alpha', getComputedStyle(byId('wall-window'), '::after').opacity);
      if (!wallView.hidden) departWall();
      if (!atlasView.hidden) atlasView.dataset.surface = 'out';
      for (const hud of dialog.querySelectorAll('.collection-head,.atlas-foot')) {
        hud.style.setProperty('--depart-alpha', getComputedStyle(hud).opacity);
      }
    }
    dialog.dataset.phase = 'leaving';
    document.body.classList.remove('collection-camera');
    let next = after;
    const handoff = () => {
      const action = next;
      next = null;
      action?.();
    };
    finishExit = () => {
      clearTimeout(handoffTimer);
      clearTimeout(phaseTimer);
      finishExit = null;
      dialog.close();
      handoff();
    };
    if (!moving) { finishExit(); return; }
    // On a card pick the inspector rises over the last part of the exit. Its
    // own rack flight, focus handling and return path remain authoritative.
    if (toInspector) handoffTimer = setTimeout(handoff, 200);
    phaseTimer = setTimeout(finishExit, fullWallReturn ? 820 : 380);
  }

  function open() {
    if (dialog.open) return;
    if (category !== 'all') wallDirty = true;
    category = 'all'; group = 0;
    dialog.dataset.view = 'wall';
    dialog.removeAttribute('data-return-wall');
    dialog.removeAttribute('data-pure-wall');
    const {columns, rows} = measureWall();
    if (layoutKey !== columns + '/' + rows) wallDirty = true;
    prepareWall();
    steady();
    updateWallMotion();
    if (canMove()) {
      dialog.dataset.phase = 'entering';
      wallView.dataset.wave = 'in';
    }
    dialog.showModal();
    document.body.classList.add('collection-camera');
    if (canMove()) phaseTimer = setTimeout(steady, 820);
  }
  byId('unlocked-open').onclick = open;
  dialog.querySelectorAll('.collection-tabs button').forEach(button => {
    button.onclick = () => {
      if (closing() || dialog.dataset.view === button.dataset.view) return;
      clearTimeout(phaseTimer);
      clearTimeout(viewTimer);
      const atlas = button.dataset.view === 'atlas';
      if (atlas) setSearchOpen(false, false);
      const outgoing = atlas ? wallView : atlasView;
      if (atlas && canMove()) departWall();
      dialog.dataset.phase = 'switching';
      dialog.dataset.view = button.dataset.view;
      prepareWall();
      render();
      if (!canMove() || !dishes.length) { steady(); return; }
      outgoing.hidden = false;
      outgoing.inert = true;
      atlasView.dataset.surface = atlas ? 'in' : 'out';
      if (!atlas) wallView.dataset.wave = 'in';
      viewTimer = setTimeout(() => { outgoing.hidden = true; }, 380);
      phaseTimer = setTimeout(steady, 820);
    };
  });
  byId('collection-close').onclick = () => closeCollection();
  byId('collection-close').addEventListener('pointerup',event=>{if(event.pointerType==='touch'){event.preventDefault();closeCollection();}});
  const hud = dialog.querySelector('.collection-head');
  function restoreHUD() {
    dialog.removeAttribute('data-pure-wall');
    hud.inert = false;
    byId('pure-wall').focus({preventScroll: true});
  }
  byId('pure-wall').onclick = () => {
    if (closing()) return;
    steady();
    setSearchOpen(false, false);
    dialog.setAttribute('data-pure-wall', 'true');
    hud.inert = true;
    dialog.focus({preventScroll: true});
  };
  dialog.addEventListener('cancel', e => { e.preventDefault(); if(dialog.hasAttribute('data-pure-wall'))restoreHUD();else closeCollection(); });
  dialog.addEventListener('click', event => {
    if (!dialog.hasAttribute('data-pure-wall') || event.target.closest('#pure-wall')) return;
    if (event.pointerType === 'touch' || !event.target.closest('[data-dish]')) {
      event.stopImmediatePropagation();
      restoreHUD();
    }
  }, true);
  byId('collection-add').onclick = () => { closeCollection(()=>byId('add-card').click()); };
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeCollection();
      return;
    }
    const button = event.target.closest('[data-dish]');
    if (!button) return;
    readDish(button.dataset.dish);
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    document.body.classList.remove('collection-camera');
    clearTimeout(handoffTimer);
    clearTimeout(phaseTimer);
    clearTimeout(viewTimer);
    hud.inert = false;
    setSearchOpen(false, false);
    delete dialog.dataset.phase;
    dialog.removeAttribute('data-return-wall');
    delete wallView.dataset.wave;
    delete atlasView.dataset.surface;
    ++turn;
    stage.replaceChildren();
  });
  document.addEventListener('gallery-cards-updated', () => {
    if (!dialog.open) { scheduleWall(); return; }
    wallDirty = true; prepareWall(); render();
  });
  narrow.addEventListener('change', scheduleWall);
  window.addEventListener('load', scheduleWall, {once: true});
  if (document.readyState === 'complete') scheduleWall();
  window.addEventListener('resize', () => {
    const {columns, rows} = measureWall();
    if (layoutKey !== columns + '/' + rows) scheduleWall();
  });
  function syncMotion() {
    if (!dialog.open) return;
    updateWallMotion();
    if (!canMove()) {
      stage.querySelectorAll('.is-dealing').forEach(tile => tile.classList.remove('is-dealing'));
      if (finishExit) finishExit();
      else steady();
    }
  }
  reduce.addEventListener('change', syncMotion);
  new MutationObserver(syncMotion).observe(document.body, {attributes: true, attributeFilter: ['class']});
})();
