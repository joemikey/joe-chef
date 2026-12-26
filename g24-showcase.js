'use strict';

/* G24 — Living Tea-Study Atmosphere, Slot-Lock Selective Deal,
   3-Dish Grocery Slip, Step Timers + WakeLock, Vault Backup & Director Hotkeys */
(() => {
  const CHILLED_IDS = new Set([
    'mango-pomelo-sago',
    'red-bean-double-skin-milk',
    'osmanthus-stuffed-lotus-root'
  ]);
  const GLAZE_COLORS = new Map(window.KITCHEN_JOURNAL.enamels.map(e => [e.id, e.color]));
  const motionOff = () => paused || reduce.matches || document.body.classList.contains('paused');

  /* 1. Living Tea-Study Lantern Atmosphere & Hot-Dish Steam Wisps */
  function initAtmosphere() {
    const backdrop = document.querySelector('.c2-backdrop');
    if (backdrop && !backdrop.querySelector('.lantern-atmosphere')) {
      const atm = document.createElement('div');
      atm.className = 'lantern-atmosphere';
      atm.setAttribute('aria-hidden', 'true');
      const glow = document.createElement('span');
      glow.className = 'lantern-breathe';
      atm.append(glow);
      const motes = [
        { x: '7.5%', y: '27%', s: '2.5px', d: '10.5s', l: '0s', drift: '10px' },
        { x: '11.2%', y: '31%', s: '2px', d: '13s', l: '-3.4s', drift: '-8px' },
        { x: '9.4%', y: '23%', s: '3px', d: '11.8s', l: '-6.2s', drift: '14px' },
        { x: '13.8%', y: '29%', s: '2px', d: '14.5s', l: '-1.8s', drift: '9px' },
        { x: '6.2%', y: '34%', s: '2.4px', d: '12.2s', l: '-8.5s', drift: '12px' },
        { x: '15.2%', y: '25%', s: '1.8px', d: '15s', l: '-4.9s', drift: '-6px' }
      ];
      for (const m of motes) {
        const dot = document.createElement('i');
        dot.className = 'lantern-mote';
        dot.style.setProperty('--mx', m.x);
        dot.style.setProperty('--my', m.y);
        dot.style.setProperty('--ms', m.s);
        dot.style.setProperty('--md', m.d);
        dot.style.setProperty('--ml', m.l);
        dot.style.setProperty('--mdrift', m.drift);
        atm.append(dot);
      }
      backdrop.append(atm);
    }

    const cover = byId('cover');
    if (cover && !cover.querySelector('.dish-steam')) {
      const steam = document.createElement('span');
      steam.className = 'dish-steam';
      steam.setAttribute('aria-hidden', 'true');
      [
        { x: '34%', d: '5.2s', l: '0s', drift: '-7px' },
        { x: '48%', d: '6.0s', l: '-2.1s', drift: '9px' },
        { x: '60%', d: '5.5s', l: '-3.8s', drift: '-5px' }
      ].forEach(w => {
        const i = document.createElement('i');
        i.style.setProperty('--sx', w.x);
        i.style.setProperty('--sd', w.d);
        i.style.setProperty('--sl', w.l);
        i.style.setProperty('--sdrift', w.drift);
        steam.append(i);
      });
      cover.append(steam);
    }
  }

  function syncSteam() {
    const dish = dishes[current];
    const isHot = Boolean(dish && dish.category !== 'cold' && !CHILLED_IDS.has(dish.id));
    book.dataset.steaming = String(isHot);
  }

  /* 2. Single-Slot Cinnabar Lock Seals + Selective GPU Deal Choreography */
  const scene = byId('rack-scene');
  const lockButtons = new Map();

  function lockSvg(locked) {
    return locked
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.6"/></svg>';
  }

  function syncLockUI() {
    const locks = window.lockedSlots;
    const names = { left: '左槽', center: '主槽', right: '右槽' };
    for (const slot of ['left', 'center', 'right']) {
      const locked = locks.has(slot);
      const attr = 'lock' + slot[0].toUpperCase() + slot.slice(1);
      if (locked) scene.dataset[attr] = 'true';
      else delete scene.dataset[attr];
      const btn = lockButtons.get(slot);
      if (!btn) continue;
      btn.setAttribute('aria-pressed', String(locked));
      btn.innerHTML = lockSvg(locked) + '<span class="lock-label">锁</span>';
      const label = locked ? `解锁${names[slot]}菜卡` : `锁定${names[slot]}菜卡（摇签时不换）`;
      btn.title = label;
      btn.setAttribute('aria-label', label);
    }
  }

  function toggleSlotLock(slot) {
    if (dishes.length < 3 || scene.hasAttribute('data-dealing')) return;
    const locks = window.lockedSlots;
    const next = !locks.has(slot);
    if (next) locks.add(slot);
    else locks.delete(slot);
    syncLockUI();
    window.teaSound?.playLock?.(next);
    if (next) {
      const targetFace = slot === 'center'
        ? byId('cover')
        : scene.querySelector(`.side-piece.lane-${slot} .cover`);
      if (targetFace) window.flashFoil?.(targetFace, 420, 0);
    }
  }
  window.toggleSlotLock = toggleSlotLock;

  function initSlotLocks() {
    if (!scene || scene.querySelector('.rack-lock-bar')) return;
    const bar = document.createElement('div');
    bar.className = 'rack-lock-bar';
    bar.setAttribute('aria-label', '单槽锁卡');
    for (const slot of ['left', 'center', 'right']) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot-lock';
      btn.dataset.slot = slot;
      btn.onclick = e => { e.stopPropagation(); toggleSlotLock(slot); };
      lockButtons.set(slot, btn);
      bar.append(btn);
    }
    scene.append(bar);
    syncLockUI();

    document.addEventListener('gallery-locks-changed', syncLockUI);
    document.addEventListener('gallery-all-locked', () => {
      for (const btn of lockButtons.values()) {
        btn.classList.remove('lock-shake');
        void btn.offsetWidth;
        btn.classList.add('lock-shake');
      }
      window.teaSound?.playLock?.(true);
    });

    // Wrap dealRack so locked porcelain cards stay physically pinned while unlocked cards flip & swap
    const origDealRack = window.dealRack;
    if (typeof origDealRack === 'function') {
      const rest = 'translate3d(0,0,0) rotateY(0deg) scale(1)';
      const lifted = 'translate3d(0,-4cqw,0) rotateY(16deg) scale(1)';
      const closingRanks = 'translate3d(calc(var(--gather-x) * .32),var(--gather-y),0) rotateY(148deg) scale(.98)';
      const gathered = 'translate3d(var(--gather-x),var(--gather-y),0) rotateY(180deg) scale(.96)';
      const crossed = 'translate3d(var(--cross-x),calc(var(--gather-y) - 1cqw),0) rotateY(180deg) scale(.98)';
      const spread = 'translate3d(0,-4.2cqw,0) rotateY(194deg) scale(1)';
      const aboveMouth = 'translate3d(0,-3cqw,0) rotateY(360deg) scale(1)';
      const inserted = 'translate3d(0,0,0) rotateY(360deg) scale(1)';

      let selectiveRunning = false;
      window.dealRack = async (order, commit) => {
        const locks = window.lockedSlots;
        if (!locks || locks.size === 0 || locks.size >= 3 || motionOff()) {
          return origDealRack(order, commit);
        }
        if (selectiveRunning) return;
        selectiveRunning = true;
        window.stopRackMotion?.();
        scene.dataset.dealing = 'gather';

        const laneNodes = {
          left: scene.querySelector('.side-piece.lane-left .rack-rotor'),
          center: book.querySelector('.leaf'),
          right: scene.querySelector('.side-piece.lane-right .rack-rotor')
        };
        const unlocked = ['left', 'center', 'right']
          .filter(slot => !locks.has(slot) && laneNodes[slot])
          .map(slot => laneNodes[slot]);
        const lockedFaces = ['left', 'center', 'right']
          .filter(slot => locks.has(slot) && laneNodes[slot])
          .map(slot => laneNodes[slot].querySelector('.cover'));
        const rear = byId('rear-bank');

        const anims = [];
        const runAnim = (el, frames, opts) => {
          const a = el.animate(frames, opts);
          anims.push(a);
          return a;
        };
        try {
          const inward = unlocked.map(r => runAnim(r, [
            { transform: rest, easing: 'ease-out' },
            { transform: lifted, offset: .19, easing: 'ease-in-out' },
            { transform: closingRanks, offset: .59, easing: 'ease-in-out' },
            { transform: gathered }
          ], { duration: 260, fill: 'forwards' }));
          const rearOut = rear ? runAnim(rear, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }) : null;
          await Promise.all(inward.map(a => a.finished));

          scene.dataset.dealing = 'backs';
          commit();

          const stack = unlocked.map(r => runAnim(r, [
            { transform: gathered },
            { transform: crossed }
          ], { duration: 92, easing: 'ease-in-out', fill: 'forwards' }));
          inward.forEach(a => a.cancel());
          await Promise.all(stack.map(a => a.finished));

          scene.dataset.dealing = 'spread';
          const outward = unlocked.map((r, i) => {
            const delay = i * 55;
            const a = runAnim(r, [
              { transform: crossed, easing: 'cubic-bezier(.27,.06,.26,1)' },
              { transform: spread, offset: .48, easing: 'ease-in-out' },
              { transform: aboveMouth, offset: .84, easing: 'ease-out' },
              { transform: inserted }
            ], { duration: 330, delay, fill: 'backwards' });
            window.flashFoil?.(r.querySelector('.cover'), 235, 250 + delay);
            return a;
          });
          lockedFaces.forEach(face => window.flashFoil?.(face, 380, 140));
          if (rear) runAnim(rear, [{ opacity: 0 }, { opacity: 0, offset: .52 }, { opacity: 1 }], { duration: 330, fill: 'backwards' });
          stack.forEach(a => a.cancel());
          rearOut?.cancel();
          await Promise.all(outward.map(a => a.finished));
        } catch (err) {
          if (err?.name !== 'AbortError') throw err;
        } finally {
          anims.forEach(a => { try { a.cancel(); } catch {} });
          delete scene.dataset.dealing;
          selectiveRunning = false;
        }
      };
    }
  }

  /* 3. Today's 3-Dish Combined Grocery Slip */
  const groceryDialog = byId('grocery-dialog');
  const checkedItems = new Set();

  function activeThreeDishes() {
    if (!dishes.length) return [];
    const center = dishes[current];
    if (dishes.length === 1) return [center];
    if (dishes.length === 2) return [center, dishes[rackOrder[1] ?? (current === 0 ? 1 : 0)]];
    const leftIdx = rackOrder.length === dishes.length ? rackOrder.at(-1) : (current - 1 + dishes.length) % dishes.length;
    const rightIdx = rackOrder.length === dishes.length ? rackOrder[1] : (current + 1) % dishes.length;
    return [dishes[leftIdx], center, dishes[rightIdx]].filter(Boolean);
  }

  function classifyIngredient(name) {
    if (/盐|糖|醋|生抽|老抽|蚝油|料酒|黄酒|豆瓣|豆豉|甜面酱|淀粉|藕粉|胡椒|花椒|八角|桂皮|香叶|鸡精|油|番茄酱|炼乳|椰浆|牛奶|可乐|芝麻|枸杞|红枣|糯米|米饭|丝苗米|面粉|面|粉丝|西米|椒盐|酒酿|桂花|红豆/.test(name)) {
      return '调味与干货';
    }
    if (/肉|鸡|排骨|牛|猪|虾|蟹|鱿|鱼|蛋|腊肠|腊肉|虾皮/.test(name)) {
      return '生鲜主料';
    }
    return '蔬果配菜';
  }

  function buildGroceryGroups(listDishes) {
    const merged = new Map();
    for (const dish of listDishes) {
      for (const [rawName, rawAmt] of (dish.ingredients || [])) {
        const name = String(rawName || '').trim();
        if (!name) continue;
        const amt = String(rawAmt || '').trim();
        if (!merged.has(name)) merged.set(name, { name, amounts: [], dishes: [] });
        const entry = merged.get(name);
        if (amt && !entry.amounts.includes(amt)) entry.amounts.push(amt);
        if (!entry.dishes.includes(dish.name)) entry.dishes.push(dish.name);
      }
    }
    const groups = [
      { title: '生鲜主料', items: [] },
      { title: '蔬果配菜', items: [] },
      { title: '调味与干货', items: [] }
    ];
    for (const entry of merged.values()) {
      const cat = classifyIngredient(entry.name);
      groups.find(g => g.title === cat).items.push(entry);
    }
    return groups.filter(g => g.items.length > 0);
  }

  function renderGrocery() {
    if (!groceryDialog) return;
    const listDishes = activeThreeDishes();
    const tagsHost = byId('grocery-dishes');
    const bodyHost = byId('grocery-body');
    tagsHost.replaceChildren();
    bodyHost.replaceChildren();

    for (const d of listDishes) {
      const tag = document.createElement('span');
      tag.className = 'grocery-dish-tag';
      tag.style.setProperty('--tag-color', GLAZE_COLORS.get(d.category) || '#913d2e');
      const dot = document.createElement('i');
      tag.append(dot, document.createTextNode(d.name));
      tagsHost.append(tag);
    }

    const groups = buildGroceryGroups(listDishes);
    if (!groups.length) {
      const p = document.createElement('p');
      p.textContent = '当前桌面三道菜尚未录入食材，可在「修缮瓷牌」中补充配方。';
      bodyHost.append(p);
      return;
    }

    for (const group of groups) {
      const sec = document.createElement('section');
      sec.className = 'grocery-group';
      const h3 = document.createElement('h3');
      h3.textContent = group.title;
      const list = document.createElement('div');
      list.className = 'grocery-list';
      for (const item of group.items) {
        const key = item.name;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'grocery-item';
        btn.setAttribute('aria-pressed', String(checkedItems.has(key)));
        const left = document.createElement('span');
        left.className = 'g-name';
        const box = document.createElement('span');
        box.className = 'g-box';
        box.textContent = '✓';
        left.append(box, document.createTextNode(item.name));
        const right = document.createElement('span');
        right.className = 'g-amount';
        right.textContent = item.amounts.length ? item.amounts.join(' + ') : '适量';
        btn.append(left, right);
        btn.onclick = () => {
          if (checkedItems.has(key)) checkedItems.delete(key);
          else checkedItems.add(key);
          btn.setAttribute('aria-pressed', String(checkedItems.has(key)));
          window.teaSound?.playTile?.();
        };
        list.append(btn);
      }
      sec.append(h3, list);
      bodyHost.append(sec);
    }
  }

  function openGrocery() {
    if (!groceryDialog || !dishes.length) return;
    renderGrocery();
    if (!groceryDialog.open) groceryDialog.showModal();
    window.teaSound?.playFlip?.();
  }

  async function copyGroceryText() {
    const listDishes = activeThreeDishes();
    const groups = buildGroceryGroups(listDishes);
    const lines = [
      `【今日三菜采买单】${listDishes.map(d => d.name).join(' · ')}`,
      ''
    ];
    for (const g of groups) {
      lines.push(`▸ ${g.title}`);
      for (const item of g.items) {
        const mark = checkedItems.has(item.name) ? '☑' : '☐';
        const amt = item.amounts.length ? `（${item.amounts.join(' + ')}）` : '';
        lines.push(`  ${mark} ${item.name}${amt}`);
      }
      lines.push('');
    }
    const text = lines.join('\n').trim();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    window.teaSound?.playSeal?.();
    if (typeof message === 'function') {
      message('library-status', '今日三菜采买单已复制，可直接粘贴发微信。', { autoHideMs: 2600 });
    }
  }

  byId('grocery-open')?.addEventListener('click', openGrocery);
  byId('grocery-close')?.addEventListener('click', () => groceryDialog?.close());
  byId('grocery-copy')?.addEventListener('click', copyGroceryText);
  byId('grocery-reset')?.addEventListener('click', () => { checkedItems.clear(); renderGrocery(); });
  groceryDialog?.addEventListener('click', e => { if (e.target === groceryDialog) groceryDialog.close(); });

  /* 4. Step Duration Auto-Chips + Floating Song Kitchen Timer + Screen Wake Lock */
  const DURATION_RE = /(\d+(?:\.\d+)?)\s*(小时|分钟|分|秒钟|秒)/g;
  let timerState = { remaining: 0, total: 0, running: false, interval: 0, label: '' };
  let timerBox = null;

  function mountTimer() {
    if (!timerBox) return;
    const inspectDialog = byId('inspect');
    const host = inspectDialog?.open ? inspectDialog : document.body;
    if (timerBox.parentElement !== host) host.append(timerBox);
  }

  function ensureTimerBox() {
    if (timerBox) {
      mountTimer();
      return timerBox;
    }
    timerBox = document.createElement('aside');
    timerBox.id = 'kitchen-timer';
    timerBox.hidden = true;
    timerBox.setAttribute('aria-live', 'polite');
    timerBox.innerHTML = `
      <div class="timer-meta"><small id="timer-label"></small><span class="timer-clock" id="timer-clock">00:00</span></div>
      <div class="timer-btns">
        <button type="button" id="timer-pause">暂停</button>
        <button type="button" id="timer-plus">+1分</button>
        <button type="button" id="timer-dismiss" aria-label="关闭倒计时">×</button>
      </div>`;
    timerBox.addEventListener('click', e => e.stopPropagation());
    mountTimer();
    const inspectDialog = byId('inspect');
    if (inspectDialog) {
      inspectDialog.addEventListener('close', () => { if (timerBox && !timerBox.hidden) document.body.append(timerBox); });
      new MutationObserver(() => { if (timerBox && !timerBox.hidden) mountTimer(); })
        .observe(inspectDialog, { attributes: true, attributeFilter: ['open'] });
    }
    byId('timer-pause').onclick = () => {
      if (timerState.remaining <= 0) {
        startKitchenTimer(timerState.total, timerState.label);
        return;
      }
      timerState.running = !timerState.running;
      renderTimer();
    };
    byId('timer-plus').onclick = () => {
      timerState.remaining += 60;
      timerState.total = Math.max(timerState.total, timerState.remaining);
      timerState.running = true;
      delete timerBox.dataset.done;
      renderTimer();
    };
    byId('timer-dismiss').onclick = stopKitchenTimer;
    return timerBox;
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const pad = n => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
  }

  function renderTimer() {
    if (!timerBox) return;
    byId('timer-label').textContent = timerState.remaining <= 0 ? `${timerState.label} · 火候已到` : `${timerState.label} · 计时`;
    byId('timer-clock').textContent = formatClock(timerState.remaining);
    byId('timer-pause').textContent = timerState.remaining <= 0 ? '重计' : (timerState.running ? '暂停' : '继续');
  }

  function stopKitchenTimer() {
    clearInterval(timerState.interval);
    timerState.interval = 0;
    timerState.running = false;
    if (timerBox) {
      timerBox.hidden = true;
      delete timerBox.dataset.done;
    }
  }

  function startKitchenTimer(seconds, label) {
    ensureTimerBox();
    clearInterval(timerState.interval);
    timerState = { remaining: seconds, total: seconds, running: true, interval: 0, label: label || '灶台火候' };
    delete timerBox.dataset.done;
    timerBox.hidden = false;
    renderTimer();
    window.teaSound?.playLock?.(true);
    timerState.interval = setInterval(() => {
      if (!timerState.running) return;
      timerState.remaining -= 1;
      if (timerState.remaining <= 0) {
        timerState.remaining = 0;
        timerState.running = false;
        clearInterval(timerState.interval);
        timerState.interval = 0;
        timerBox.dataset.done = 'true';
        window.teaSound?.playChime?.();
      }
      renderTimer();
    }, 1000);
  }
  window.startKitchenTimer = startKitchenTimer;

  function enhanceStepTimers(container) {
    if (!container) return;
    for (const card of container.querySelectorAll('.step-card')) {
      if (card.dataset.timersEnhanced) continue;
      card.dataset.timersEnhanced = '1';
      const span = card.children[1];
      if (!span) continue;
      const text = span.textContent || '';
      DURATION_RE.lastIndex = 0;
      if (!DURATION_RE.test(text)) continue;
      DURATION_RE.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let match;
      while ((match = DURATION_RE.exec(text)) !== null) {
        if (match.index > lastIdx) frag.append(document.createTextNode(text.slice(lastIdx, match.index)));
        const num = parseFloat(match[1]);
        const unit = match[2];
        const secs = unit.startsWith('小时') ? Math.round(num * 3600) : unit.startsWith('分') ? Math.round(num * 60) : Math.round(num);
        if (secs >= 5 && secs <= 14400) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'step-timer-chip';
          chip.textContent = '⏱ ' + match[0];
          chip.title = `点击启动 ${match[0]} 灶台倒计时`;
          chip.onclick = e => {
            e.stopPropagation();
            startKitchenTimer(secs, dishes[current]?.name || '火候');
          };
          frag.append(chip);
        } else {
          frag.append(document.createTextNode(match[0]));
        }
        lastIdx = match.index + match[0].length;
      }
      if (lastIdx < text.length) frag.append(document.createTextNode(text.slice(lastIdx)));
      span.replaceChildren(frag);
    }
  }

  function initStepTimersAndWakeLock() {
    for (const id of ['inspect-recipe', 'back-recipe']) {
      const host = byId(id);
      if (!host) continue;
      enhanceStepTimers(host);
      new MutationObserver(() => enhanceStepTimers(host)).observe(host, { childList: true });
    }

    // Optional Screen Wake Lock inside #inspect header
    const actions = document.querySelector('#inspect .inspect-header-actions');
    const inspectDialog = byId('inspect');
    if (actions && 'wakeLock' in navigator && !byId('wakelock-toggle')) {
      let wakeSentinel = null;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'wakelock-toggle';
      btn.className = 'gold-pill';
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = '常亮屏';
      btn.title = '下厨时保持屏幕常亮';
      async function setWake(on) {
        if (on) {
          try {
            wakeSentinel = await navigator.wakeLock.request('screen');
            btn.setAttribute('aria-pressed', 'true');
            btn.textContent = '已常亮';
            wakeSentinel.addEventListener('release', () => {
              wakeSentinel = null;
              btn.setAttribute('aria-pressed', 'false');
              btn.textContent = '常亮屏';
            });
          } catch {
            btn.setAttribute('aria-pressed', 'false');
          }
        } else if (wakeSentinel) {
          await wakeSentinel.release().catch(() => {});
          wakeSentinel = null;
        }
      }
      btn.onclick = () => setWake(!wakeSentinel);
      inspectDialog?.addEventListener('close', () => setWake(false));
      actions.prepend(btn);
    }
  }

  /* 5. Vault Backup & Restore (Export / Import IndexedDB JSON + Restore Deleted Seed Cards) */
  const vaultDialog = byId('vault-dialog');

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl) {
    const [head, body] = dataUrl.split(',');
    const mime = (head.match(/data:([^;]+)/) || [])[1] || 'image/webp';
    const bin = atob(body);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  async function syncVaultStatus() {
    const stat = byId('vault-stat');
    const restoreBtn = byId('vault-restore-seeds');
    if (!stat) return;
    try {
      const [cards, userNotes] = await Promise.all([cardLibrary.records(), cardLibrary.noteRecords()]);
      const deletedSeeds = cards.filter(r => r.deleted && seedCards.has(r.id));
      const customCount = cards.filter(r => !r.deleted && !seedCards.has(r.id)).length;
      const editedCount = cards.filter(r => !r.deleted && seedCards.has(r.id)).length;
      stat.textContent = `当前本地存有：自建卡 ${customCount} 张 · 改写/手记菜卡 ${editedCount} 张 · 个人秘笈 ${userNotes.length} 条 · 已删内置菜 ${deletedSeeds.length} 道`;
      if (restoreBtn) {
        restoreBtn.disabled = deletedSeeds.length === 0;
        restoreBtn.textContent = deletedSeeds.length ? `恢复 ${deletedSeeds.length} 道已删内置菜` : '内置 35 菜完好无缺失';
      }
    } catch {
      stat.textContent = '无法读取本地存储统计。';
    }
  }

  async function exportVault() {
    const btn = byId('vault-export');
    btn.disabled = true;
    try {
      const [cards, userNotes] = await Promise.all([cardLibrary.records(), cardLibrary.noteRecords()]);
      const serializedCards = [];
      for (const row of cards) {
        const copy = { ...row };
        if (copy.image instanceof Blob) copy.image = await blobToDataUrl(copy.image);
        if (copy.attemptImages) {
          const imgs = {};
          for (const [k, v] of Object.entries(copy.attemptImages)) {
            if (v instanceof Blob) imgs[k] = await blobToDataUrl(v);
          }
          copy.attemptImages = imgs;
        }
        serializedCards.push(copy);
      }
      const payload = {
        app: 'kitchen-road-card-gallery',
        version: 2,
        exportedAt: new Date().toISOString(),
        cards: serializedCards,
        notes: userNotes
      };
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date();
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      a.href = url;
      a.download = `厨房之路-藏匣备份-${iso}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      window.teaSound?.playSeal?.();
      if (typeof message === 'function') message('library-status', '藏匣备份文件已导出保存。', { autoHideMs: 2600 });
    } catch {
      if (typeof message === 'function') message('library-status', '导出失败，请稍后重试。', { autoHideMs: 2600 });
    } finally {
      btn.disabled = false;
    }
  }

  async function importVault(file) {
    if (!file) return;
    const msg = byId('vault-msg');
    msg.textContent = '正在校验并恢复藏匣数据…';
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      if (payload?.app !== 'kitchen-road-card-gallery' || !Array.isArray(payload.cards)) {
        throw new Error('这不是有效的《厨房之路》藏匣备份文件。');
      }
      const existing = new Map((await cardLibrary.records()).map(r => [r.id, r]));
      for (const raw of payload.cards) {
        const row = { ...raw };
        if (typeof row.image === 'string' && row.image.startsWith('data:')) {
          row.image = dataUrlToBlob(row.image);
        }
        if (row.attemptImages && typeof row.attemptImages === 'object') {
          const imgs = {};
          for (const [k, v] of Object.entries(row.attemptImages)) {
            if (typeof v === 'string' && v.startsWith('data:')) imgs[k] = dataUrlToBlob(v);
          }
          row.attemptImages = imgs;
        }
        const expectedRev = existing.get(row.id)?.revision || 0;
        await cardLibrary.save(row, expectedRev);
      }
      if (Array.isArray(payload.notes)) {
        for (const note of payload.notes) {
          if (note?.id) await cardLibrary.saveNote(note);
        }
      }
      await refreshCards(undefined, false);
      await syncVaultStatus();
      window.teaSound?.playSeal?.();
      msg.textContent = `已成功恢复 ${payload.cards.length} 条菜卡与 ${(payload.notes || []).length} 条秘笈！`;
      if (typeof message === 'function') message('library-status', '藏匣备份已导入恢复。', { autoHideMs: 2600 });
    } catch (err) {
      msg.textContent = err?.message || '导入失败，请确认文件完整。';
    }
  }

  async function restoreDeletedSeeds() {
    const cards = await cardLibrary.records();
    const deleted = cards.filter(r => r.deleted && seedCards.has(r.id));
    for (const row of deleted) {
      const copy = { ...row };
      delete copy.deleted;
      await cardLibrary.save(copy, row.revision || 0);
    }
    await refreshCards(undefined, false);
    await syncVaultStatus();
    window.teaSound?.playSeal?.();
    if (typeof message === 'function') {
      message('library-status', `已恢复 ${deleted.length} 道内置菜卡。`, { autoHideMs: 2600 });
    }
  }

  byId('vault-open')?.addEventListener('click', () => {
    if (!vaultDialog) return;
    byId('vault-msg').textContent = '';
    syncVaultStatus();
    if (!vaultDialog.open) vaultDialog.showModal();
  });
  byId('vault-close')?.addEventListener('click', () => vaultDialog?.close());
  byId('vault-export')?.addEventListener('click', exportVault);
  byId('vault-import-btn')?.addEventListener('click', () => byId('vault-import-file').click());
  byId('vault-import-file')?.addEventListener('change', e => {
    importVault(e.target.files[0]);
    e.target.value = '';
  });
  byId('vault-restore-seeds')?.addEventListener('click', restoreDeletedSeeds);
  vaultDialog?.addEventListener('click', e => { if (e.target === vaultDialog) vaultDialog.close(); });

  /* 6. Director Showcase Hotkeys (seamless silent one-take screen recording) */
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target !== dishSwitch && e.target.closest('input, textarea, select')) return;
    const key = e.key.toLowerCase();

    if (key === 'h' && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      if (!e.repeat) window.setPureStage?.(!document.body.hasAttribute('data-pure-stage'));
      return;
    }
    if (document.querySelector('dialog[open]')) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) window.triggerBalancedDraw?.();
    } else if (key === 'b') {
      e.preventDefault();
      byId('notes-open')?.click();
    } else if (key === 'g') {
      e.preventDefault();
      byId('unlocked-open')?.click();
    } else if (key === 'p') {
      e.preventDefault();
      window.openPosterStudio?.('menu');
    } else if (key === 'l') {
      e.preventDefault();
      openGrocery();
    } else if (key === 'm') {
      e.preventDefault();
      window.teaSound?.toggle?.();
    } else if (key === '1') {
      e.preventDefault();
      toggleSlotLock('left');
    } else if (key === '2') {
      e.preventDefault();
      toggleSlotLock('center');
    } else if (key === '3') {
      e.preventDefault();
      toggleSlotLock('right');
    }
  });

  function boot() {
    initAtmosphere();
    initSlotLocks();
    initStepTimersAndWakeLock();
    syncSteam();
    document.addEventListener('gallery-dish-selected', syncSteam);
    document.addEventListener('gallery-cards-updated', () => {
      syncSteam();
      syncLockUI();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
