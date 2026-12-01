/* Standing porcelain cards share their face template with the inspector. */
(() => {
  const scene = byId('rack-scene');
  const rear = byId('rear-bank');
  const sides = byId('side-bank');
  const lanes = ['left', 'center', 'right'];
  const wings = new Map();
  const faceData = new WeakMap();
  const active = new Set();
  const sheen = new WeakMap();
  let deal = null;
  const motionOff = () => paused || reduce.matches || document.body.classList.contains('paused');

  function part(tag, className, text) {
    const node = element(tag, text);
    node.className = className;
    return node;
  }
  function makeBack() {
    const back = part('span', 'rack-card-back');
    back.setAttribute('aria-hidden', 'true');
    for (const layer of ['.porcelain-crackle', '.porcelain-glaze', '.porcelain-rim']) {
      back.append(foilLayout.querySelector(layer).cloneNode(false));
    }
    return back;
  }
  const centralLeaf = book.querySelector('.leaf');
  centralLeaf.classList.add('rack-rotor');
  centralLeaf.append(makeBack());
  function glazePiece(piece, dish) {
    piece.dataset.enamel = dish.enamel;
    const back = piece.querySelector('.rack-card-back');
    if (back) {
      back.dataset.enamel = dish.enamel;
      back.style.setProperty('--back-frame', 'url("images/k3-backs/' + dish.enamel + '-back.webp")');
    }
  }
  for (const lane of lanes) {
    const guide = part('span', 'channel-guide lane-' + lane);
    guide.append(part('i', 'channel-floor'));
    byId('rack-guides').append(guide);
    byId('rack-lips').append(part('span', 'front-lip lane-' + lane));
  }

  function makeCard(lane, isRear) {
    const button = part('button', 'rack-piece foil foil-mini lane-' + lane + (isRear ? ' rear-piece' : ' side-piece'));
    button.type = 'button';
    button.dataset.lane = lane;
    button.dataset.direction = isRear ? 'rear' : lane === 'left' ? 'prev' : 'next';
    const face = part('span', 'cover');
    face.setAttribute('aria-hidden', 'true');
    face.append(foilLayout.cloneNode(true));
    if (isRear) {
      button.append(face);
    } else {
      const rotor = part('span', 'rack-rotor');
      rotor.append(face, makeBack());
      button.append(rotor);
    }
    return button;
  }
  function setCard(button, index, depth = 0) {
    const dish = dishes[index];
    if (depth) {
      button.dataset.depth = String(depth);
      button.style.setProperty('--depth', depth);
    }
    if (faceData.get(button) === dish) return;
    faceData.set(button, dish);
    button.dataset.pickId = dish.id;
    glazePiece(button, dish);
    button.setAttribute('aria-label', (depth ? '抽取后排菜卡' : '切换到') + '「' + dish.name + '」');
    fillFoilFace(button.querySelector('.cover'), dish);
    if (depth) button.title = dish.name;
  }
  function animate(node, frames, options) {
    const animation = node.animate(frames, options);
    active.add(animation);
    // Forwards-filled backs still own the transform after WAAPI reports them
    // finished. Keep them cancelable until the outgoing phase has taken over.
    animation.finished.then(() => {
      if (options.fill !== 'forwards') active.delete(animation);
    }, () => active.delete(animation));
    animation.oncancel = () => active.delete(animation);
    return animation;
  }
  window.flashFoil = (face, duration = 650, delay = 0) => {
    const light = face.querySelector('.foil-settle-glint');
    if (motionOff() || !light) return;
    sheen.get(light)?.cancel();
    const flash = animate(light, [
      {transform:'translate3d(-8%,6%,0) scale(1.04)', opacity:0},
      {transform:'translate3d(-2%,1%,0) scale(1.12)', opacity:.51, offset:.38},
      {transform:'translate3d(8%,-5%,0) scale(1.18)', opacity:0}
    ], {duration, delay, easing:'ease-out'});
    sheen.set(light, flash);
    return flash;
  };
  window.sweepRack = (settled = false, delay = 0) => {
    if (settled) window.flashFoil(homeCover, 580, delay);
  };

  // Canceling a navigation discards the pending draw. Pausing it deals the
  // selected cards immediately. Neither case leaves a half-turned physical card.
  window.stopRackMotion = ({settle = false} = {}) => {
    const commit = settle && deal?.commit;
    const waiting = settle && deal?.next;
    deal = null;
    delete scene.dataset.dealing;
    for (const animation of active) animation.cancel();
    active.clear();
    if (waiting) waiting();
    else if (commit) commit();
  };
  new MutationObserver(() => {
    if (deal && motionOff()) window.stopRackMotion({settle:true});
  }).observe(document.body, {attributes:true, attributeFilter:['class']});

  // All travel distances are relative to the rack's sizing container. Each
  // rotor stays mounted across the face change, including the two side buttons.
  const rest = 'translate3d(0,0,0) rotateY(0deg) scale(1)';
  const lifted = 'translate3d(0,-4cqw,0) rotateY(16deg) scale(1)';
  const closingRanks = 'translate3d(calc(var(--gather-x) * .32),var(--gather-y),0) rotateY(148deg) scale(.98)';
  const gathered = 'translate3d(var(--gather-x),var(--gather-y),0) rotateY(180deg) scale(.96)';
  const crossed = 'translate3d(var(--cross-x),calc(var(--gather-y) - 1cqw),0) rotateY(180deg) scale(.98)';
  const spread = 'translate3d(0,-4.2cqw,0) rotateY(194deg) scale(1)';
  const aboveMouth = 'translate3d(0,-3cqw,0) rotateY(360deg) scale(1)';
  const inserted = 'translate3d(0,0,0) rotateY(360deg) scale(1)';

  window.dealRack = async (order, commit) => {
    if (motionOff()) { window.stopRackMotion(); commit(); return; }
    if (deal) {
      // Multiple shakes during gathering update the hidden destination. A
      // shake during delivery gets a fresh complete turn from the new slots.
      if (deal.commit) deal.commit = commit;
      else deal.next = commit;
      return;
    }
    window.stopRackMotion();
    const state = {commit, next:null};
    deal = state;
    scene.dataset.dealing = 'gather';
    const rotors = lanes.map(lane => lane === 'center' ? centralLeaf : wings.get(lane)?.querySelector('.rack-rotor'));
    try {
      const inward = rotors.filter(Boolean).map(rotor => animate(rotor, [
        {transform:rest, easing:'ease-out'},
        {transform:lifted, offset:.19, easing:'ease-in-out'},
        {transform:closingRanks, offset:.59, easing:'ease-in-out'},
        {transform:gathered}
      ], {duration:270, fill:'forwards'}));
      const rearDeparture = animate(rear, [{opacity:1}, {opacity:0}],
        {duration:270, fill:'forwards'});
      await Promise.all(inward.map(animation => animation.finished));
      if (deal !== state) return;

      // Exchange all six surfaces at the same paint, while the faces are hidden.
      scene.dataset.dealing = 'backs';
      const apply = state.commit;
      state.commit = null;
      apply();
      const stack = rotors.filter(Boolean).map(rotor => animate(rotor, [
        {transform:gathered}, {transform:crossed}
      ], {duration:96, easing:'ease-in-out', fill:'forwards'}));
      inward.forEach(animation => animation.cancel());
      await Promise.all(stack.map(animation => animation.finished));
      if (deal !== state) return;

      scene.dataset.dealing = 'spread';
      const outward = [];
      rotors.forEach((rotor, i) => {
        if (!rotor) return;
        const delay = i * 55;
        outward.push(animate(rotor, [
          {transform:crossed, easing:'cubic-bezier(.27,.06,.26,1)'},
          {transform:spread, offset:.48, easing:'ease-in-out'},
          {transform:aboveMouth, offset:.84, easing:'ease-out'},
          {transform:inserted}
        ], {duration:335, delay, fill:'backwards'}));
        window.flashFoil(rotor.querySelector('.cover'), 235, 258 + delay);
      });
      animate(rear, [{opacity:0}, {opacity:0, offset:.53}, {opacity:1}],
        {duration:335, fill:'backwards'});
      stack.forEach(animation => animation.cancel());
      rearDeparture.cancel();
      await Promise.all(outward.map(animation => animation.finished));
      if (deal !== state) return;
      deal = null;
      delete scene.dataset.dealing;
      if (state.next) window.dealRack(null, state.next);
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    }
  };

  window.paintRack = direction => {
    const count = dishes.length;
    const focused = document.activeElement?.dataset.pickId;
    if (!count) { rackOrder = []; dishSwitch.disabled = true; window.stopRackMotion(); }
    else glazePiece(book, dishes[current]);
    for (const [lane, index] of [
      ['left', count > 2 ? rackOrder.at(-1) : null],
      ['right', count > 1 ? rackOrder[1] : null]
    ]) {
      let card = wings.get(lane);
      if (index == null) { card?.remove(); wings.delete(lane); continue; }
      if (!card) { card = makeCard(lane, false); wings.set(lane, card); sides.append(card); }
      setCard(card, index);
    }
    const rearCards = [];
    const remaining = new Map(Array.from(rear.children, card => [card.dataset.pickId, card]));
    const order = ['center', 'left', 'right'];
    const rearCount = Math.min(4, Math.max(0, count - 3));
    const maxDepth = Math.ceil(rearCount / 3);
    for (let offset = 2; offset < 2 + rearCount; offset++) {
      const lane = order[(offset - 2) % 3];
      const depth = Math.floor((offset - 2) / 3) + 1;
      const index = rackOrder[offset];
      const id = dishes[index].id;
      const card = remaining.get(id) || makeCard(lane, true);
      remaining.delete(id);
      if (card.dataset.lane !== lane) {
        card.classList.replace('lane-' + card.dataset.lane, 'lane-' + lane);
        card.dataset.lane = lane;
      }
      setCard(card, index, depth);
      card.style.zIndex = String(maxDepth - depth + 1);
      rearCards.push(card);
    }
    remaining.forEach(card => card.remove());
    let next = rear.firstElementChild;
    for (const card of rearCards) {
      if (card !== next) rear.insertBefore(card, next);
      next = card.nextElementSibling;
    }
    scene.dataset.count = String(count);
    if (direction && !motionOff()) {
      animate(centralLeaf, [
        {transform:'translate3d(0,-3cqw,0) rotateY(8deg)'},
        {transform:rest}
      ], {duration:280, easing:'cubic-bezier(.2,.7,.3,1)'});
      window.flashFoil(homeCover, 440, 130);
    }
    if (focused && document.activeElement === document.body) homeCover.focus({preventScroll:true});
  };
  scene.addEventListener('click', event => {
    const target = event.target.closest('[data-pick-id]');
    if (!target || opened || deal) return;
    const index = dishes.findIndex(dish => dish.id === target.dataset.pickId);
    if (index >= 0) choose(index, true, target.dataset.direction);
  });
  scene.addEventListener('pointermove', event => {
    const card = event.target.closest('.side-piece,.rear-piece');
    if (card && !deal && !motionOff() && event.pointerType !== 'touch') positionFoil(card, event);
  });
  scene.addEventListener('pointerout', event => {
    const card = event.target.closest('.side-piece,.rear-piece');
    if (card && !card.contains(event.relatedTarget)) {
      for (const property of ['--foil-u','--foil-v','--pointer-x','--pointer-y']) card.style.removeProperty(property);
    }
  });
  let touch;
  scene.addEventListener('touchstart', event => {
    const p = event.touches[0];
    touch = !opened && event.touches.length === 1 ? {x:p.clientX, y:p.clientY} : null;
  }, {passive:true});
  scene.addEventListener('touchend', event => {
    if (!touch) return;
    const p = event.changedTouches[0], dx = p.clientX - touch.x, dy = p.clientY - touch.y;
    touch = null;
    if (dishes.length > 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)*1.4) {
      if (event.cancelable) event.preventDefault();
      stepRack(dx < 0 ? 1 : -1);
    }
  }, {passive:false});
  scene.addEventListener('touchcancel', () => { touch = null; });
})();
