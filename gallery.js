'use strict';

const {notes, categories} = window.KITCHEN_JOURNAL;
let dishes = [];
const byId = id => document.getElementById(id);
const book = byId('book');
const dishSwitch = byId('dish-switch');
const media = window.matchMedia('(max-width: 740px)');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#8b382b','#675029','#385a45'];
let current = 0;
let opened = false;
// The rack is a circular display order. The two neighbours flank the centre.
let rackOrder = [];

let record = 0;
let paused = reduce.matches;
const symbols = {
  open:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M10 7h4M10 17h4M3 8V5m18 14v-3"/>',
  closed:'<rect x="7" y="2" width="10" height="14" rx="2"/><path d="M12 15v6m-3-3 3 3 3-3M3 20v2h18v-2"/>',
};
function icon(key) { return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>'; }
function element(tag, text) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
}
function list(tag, rows) {
  const el = element(tag);
  for (const text of rows) el.append(element('li',text));
  return el;
}
function coverArt(dish) {
  if (dish.imageURL) return dish.imageURL;
  if (!seedCards.has(dish.id)) return '';
  const path = 'images/' + dish.id + '-illustration.webp';
  return window.galleryAssets?.[path] || path;
}

const foilLayout = byId('foil-layout').content;
const homeCover = byId('cover');
homeCover.append(foilLayout.cloneNode(true));
const homeName = element('h1');
homeName.className = 'front-title';
homeName.id = 'name';
homeCover.querySelector('.front-title').replaceWith(homeName);
for (const part of homeCover.querySelectorAll('[data-home-id]')) part.id = part.dataset.homeId;

// Register pigment in the K3 window (554 × 408, centre 375,430).
// The original seven retain their approved alpha > 40 proof. For the square
// trial paintings the fit includes every pixel with nonzero alpha.
const dishArtBoxes = {
  'tomato-eggs': [12.313, 20.823, 75.374, 40.379],
  'shredded-potatoes': [13.461, 21.291, 73.403, 39.323],
  'bok-choy-mushrooms': [13.665, 21.291, 73.403, 39.323],
  'garlic-shrimp-vermicelli': [12.566, 20.354, 75.119, 40.242],
  'double-pepper-beef': [10.698, 19.877, 78.680, 42.150],
  'egg-fried-rice': [10.171, 19.692, 79.579, 42.632],
  'stir-fried-yellow-beef': [9.852, 19.444, 80.297, 43.016],
  'braised-pork-belly': [17.2705, 17.597, 65.459, 46.7564],
  'braised-prawns': [10.4925, 12.7603, 79.015, 56.4393],
  'chive-pockets': [17.3791, 17.6518, 65.3055, 46.6468],
  'claypot-rice': [15.5287, 16.33, 68.9426, 49.2447],
  'cola-chicken-wings': [15.5713, 16.3845, 68.8574, 49.1838],
  'corn-rib-soup': [15.7407, 16.5054, 68.5186, 48.9418],
  'di-san-xian': [15.184, 16.0838, 69.632, 49.7371],
  'dry-fried-green-beans': [17.7256, 17.9218, 64.5488, 46.1063],
  'garlic-broccoli': [16.6434, 17.1495, 66.7133, 47.6524],
  'ginger-scallion-crab': [9.9367, 12.3358, 80.1266, 57.2333],
  'kung-pao-chicken': [16.7628, 17.2115, 66.4745, 47.4818],
  'mapo-tofu': [15.3572, 16.2075, 69.2856, 49.4897],
  'oyster-sauce-lettuce': [15.3141, 16.2009, 69.3719, 49.5513],
  'saliva-chicken': [10.3236, 12.6121, 79.3527, 56.6805],
  'salt-pepper-squid': [14.1072, 15.3147, 71.7856, 51.2754],
  'scallion-oil-noodles': [13.8275, 15.1149, 72.3449, 51.675],
  'smashed-cucumber': [12.2079, 13.9844, 75.5843, 53.9888],
  'steamed-sea-bass': [9.9367, 12.3358, 80.1266, 57.2333],
  'sweet-sour-ribs': [15.7407, 16.5054, 68.5186, 48.9418],
  'twice-cooked-pork': [17.613, 17.8188, 64.774, 46.2671],
  'winter-melon-rib-soup': [14.0031, 15.2403, 72.0642, 51.4744],
  'yangchun-noodles': [16.3536, 16.9192, 67.3586, 48.1133],
  'yuxiang-pork': [15.486, 16.3236, 69.028, 49.3057],
  'mango-pomelo-sago': [16.8024, 17.263, 66.3952, 47.4252],
  'osmanthus-fermented-rice-balls': [16.7231, 17.2063, 66.5539, 47.5385],
  'red-bean-double-skin-milk': [13.5313, 14.9033, 73.0087, 52.149],
  'osmanthus-stuffed-lotus-root': [13.2063, 14.6969, 73.5873, 52.5624],
  'rock-sugar-stewed-pear': [15.8248, 16.5654, 68.3504, 48.8217]
};
const uploadArtBox = [13.067, 21.524, 73.867, 38.857];

function fillFoilFace(face, dish) {
  face.dataset.enamel = dish.enamel;
  face.style.setProperty('--enamel-frame', 'url("' + dish.enamelFrame + '")');
  face.querySelector('.enamel-label').textContent = dish.enamelLabel;
  const subtitle = face.querySelector('.enamel-subtitle');
  subtitle.textContent = dish.enamelSub;
  subtitle.title = [dish.faceTitle, dish.faceText].filter(Boolean).join(' · ');
  face.querySelector('[data-home-id="face-heading"]').textContent = dish.faceTitle || '';
  face.querySelector('[data-home-id="face-caption"]').textContent = dish.faceText || '';
  const title = face.querySelector('.front-title');
  title.textContent = dish.name;
  title.title = dish.name;
  const length = Array.from(dish.name).length;
  title.style.fontSize = (length <= 4 ? 9.87 : length <= 6 ? 8.8 : Math.max(4.4, 67 / length)) + 'cqw';
  const art = coverArt(dish);
  const food = face.querySelector('.food');
  const img = food.querySelector('img');
  const box = (!dish.imageURL && dishArtBoxes[dish.id]) || uploadArtBox;
  const [left, top, width, height] = box;
  Object.assign(food.style, {left:left+'%', top:top+'%', width:width+'%', height:height+'%'});
  if (!art) img.removeAttribute('src');
  else if (img.getAttribute('src') !== art) img.src = art;
  food.style.setProperty('--dish-silhouette',art ? 'url("' + art + '")' : 'none');
  img.alt = face === homeCover ? dish.name + '的菜品封面' : '';
  img.hidden = !art;
  food.classList.toggle('missing', !art);
  return art;
}

let attemptSession = null;

function resetAttempt() {
  if (attemptSession?.preview) URL.revokeObjectURL(attemptSession.preview);
  attemptSession = null;
}

function cancelAttempt() {
  const session = attemptSession;
  if (!session) return false;
  if (!session.saving) {
    resetAttempt();
    updateHistory();
    session.host.querySelector('[data-attempt="' + session.mode + '"]')?.focus({preventScroll:true});
    if (refreshAfterAttempt) refreshCards(undefined, false, {keepInspectOpen:true});
  }
  return true;
}

function attemptButton(text, action, handler) {
  const button = element('button', text);
  button.type = 'button';
  button.dataset.attempt = action;
  button.onclick = handler;
  return button;
}

function beginAttempt(host, mode) {
  if (attemptSession) return;
  const dish = dishes[current];
  attemptSession = {host, mode, dish, row:localCards.get(dish.id), index:record, sequence:0};
  updateHistory();
  host.parentElement.scrollTop = 0;
  host.querySelector(mode === 'delete' ? '[data-attempt="cancel"]' : '[name="date"]')?.focus({preventScroll:true});
}

async function commitAttempt(session, entries, index, error) {
  if (session.saving || session !== attemptSession) return;
  session.saving = true;
  session.host.inert = true;
  try {
    await saveDishAttempts(session, entries, index);
  } catch (err) {
    refreshAfterAttempt = true;
    error.textContent = err.message || '手记未能保存，请重试。';
  } finally {
    session.saving = false;
    session.host.inert = session.host.hidden;
    if (!attemptSession && opened && dishes[current]?.id === session.dish.id) {
      session.host.parentElement.scrollTop = 0;
      const target = session.host.querySelector('[data-attempt="edit"]') || session.host.querySelector('[data-attempt="add"]');
      target?.focus({preventScroll:true});
    }
  }
}

function attemptForm(session) {
  const {mode, dish, index} = session;
  const entry = mode === 'edit' ? dish.attempts[index] : null;
  const form = element('form');
  form.className = 'attempt-form';
  form.innerHTML = `
    <header class="attempt-heading"><h3></h3>
      <label>实做日期<input type="date" name="date"></label>
    </header>
    <div class="attempt-fields">
      <div class="attempt-photo-field">
        <span class="attempt-label">成品实拍图</span>
        <input type="file" accept="image/*" aria-label="成品实拍图" hidden>
        <button type="button" class="attempt-photo-drop" aria-label="选择成品实拍图">
          <img hidden alt="成品实拍预览"><span>点击选图<br>或拖入照片</span>
        </button>
        <div class="attempt-photo-actions" hidden>
          <button type="button" data-attempt="replace">更换图片</button>
          <button type="button" data-attempt="remove">移除图片</button>
        </div>
      </div>
      <div class="attempt-writing">
        <label>这次的结果<textarea name="result" rows="2" placeholder="记下成色、咸淡与火候"></textarea></label>
        <label>下次想改进<textarea name="next" rows="2" placeholder="下回少放半勺盐，或早些盛出"></textarea></label>
      </div>
    </div>
    <p class="attempt-error" role="alert"></p>
    <footer class="attempt-actions"><button type="submit" class="attempt-primary">保存手记</button>
      <button type="button" data-attempt="cancel">取消</button>
    </footer>`;
  const find = selector => form.querySelector(selector);
  const {date, result, next} = form.elements;
  const today = new Date();
  date.value = entry ? (entry.date || '') : [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-');
  result.value = entry?.result || '';
  next.value = entry?.next || '';
  find('h3').textContent = entry ? '编辑实做' : (dish.attempts.length ? '新增实做' : '首次实做');
  const file = find('input[type=file]'), drop = find('.attempt-photo-drop');
  const image = drop.querySelector('img'), error = find('.attempt-error'), save = find('[type=submit]');
  let photo = entry?.photo || '', photoKey = entry?.photoKey;
  function showPhoto() {
    if (photo) image.src = window.galleryAssets?.[photo] || photo;
    else image.removeAttribute('src');
    image.hidden = !photo;
    drop.querySelector('span').hidden = !!photo;
    find('.attempt-photo-actions').hidden = !photo;
  }
  async function pickImage(selected) {
    if (!selected || session.saving) return;
    const sequence = ++session.sequence;
    save.disabled = true;
    error.textContent = '';
    try {
      const blob = await prepareImage(selected);
      if (attemptSession !== session || session.sequence !== sequence) return;
      if (session.preview) URL.revokeObjectURL(session.preview);
      photo = session.preview = URL.createObjectURL(blob);
      photoKey = crypto.randomUUID();
      session.upload = {key:photoKey, blob};
      showPhoto();
    } catch {
      if (session === attemptSession && sequence === session.sequence) error.textContent = '无法读取这张图片，请重新选择。';
    } finally {
      if (session === attemptSession && sequence === session.sequence) save.disabled = false;
    }
  }
  file.onchange = () => { pickImage(file.files[0]); file.value = ''; };
  drop.onclick = find('[data-attempt=replace]').onclick = () => file.click();
  drop.ondragover = event => { event.preventDefault(); drop.classList.add('dragging'); };
  drop.ondragleave = () => drop.classList.remove('dragging');
  drop.ondrop = event => {
    event.preventDefault();
    drop.classList.remove('dragging');
    pickImage(event.dataTransfer.files[0]);
  };
  find('[data-attempt=remove]').onclick = () => {
    ++session.sequence;
    if (session.preview) URL.revokeObjectURL(session.preview);
    session.preview = photo = '';
    session.upload = photoKey = undefined;
    save.disabled = false;
    error.textContent = '';
    showPhoto();
    drop.focus();
  };
  showPhoto();
  find('[data-attempt=cancel]').onclick = cancelAttempt;
  form.onsubmit = event => {
    event.preventDefault();
    if (save.disabled || session.saving) return;
    const saved = {id:entry?.id || crypto.randomUUID(), date:date.value, result:result.value.trim(), next:next.value.trim()};
    if (!saved.result && !saved.next && !photo) {
      error.textContent = '请至少填写实做感受，或上传一张成品实拍图。';
      result.focus();
      return;
    }
    if (photoKey) saved.photoKey = photoKey;
    else if (photo) saved.photo = photo;
    const entries = dish.attempts.slice();
    const target = entry ? index : entries.length;
    entries[target] = saved;
    commitAttempt(session, entries, target, error);
  };
  return form;
}

function historyPanel(host) {
  const dish = dishes[current];
  const entries = dish.attempts;
  host.replaceChildren();
  const session = attemptSession?.host === host ? attemptSession : null;
  if (session && session.mode !== 'delete') {
    session.form ??= attemptForm(session);
    host.append(session.form);
    return;
  }
  function action(text, mode) {
    const button = attemptButton(text, mode, () => beginAttempt(host, mode));
    button.disabled = !!attemptSession;
    return button;
  }
  if (!entries.length) {
    const empty = element('section');
    empty.className = 'empty-recipe attempt-empty';
    const seal = element('span','记');
    seal.className = 'empty-recipe-seal';
    seal.setAttribute('aria-hidden','true');
    const add = action(dish.prep?.length ? '＋ 新增实做' : '＋ 记下首次实做','add');
    add.className = 'attempt-primary';
    empty.append(seal, element('h3','尚无实做手记'), element('p','记下火候成色与第一张实拍，日后好对照微调'), add);
    host.append(empty);
    if (dish.prep?.length) host.append(list('ol', dish.prep));
    if (dish.tips?.length) host.append(element('h3','延伸用法'), ...dish.tips.map(tip => element('p',tip)));
    return;
  }
  const selected = entries[record];
  const toolbar = element('div');
  toolbar.className = 'attempt-toolbar';
  if (entries.length > 1) {
    const picker = element('select');
    picker.className = 'yearselect';
    picker.setAttribute('aria-label','选择一次实做记录');
    entries.forEach((entry,i) => picker.add(new Option((entry.date || '日期待补')+' · 第 '+(i+1)+' 次',String(i))));
    picker.value = String(record);
    picker.disabled = !!attemptSession;
    picker.onchange = () => {
      record = Number(picker.value);
      updateHistory();
      host.querySelector('select')?.focus({preventScroll:true});
    };
    toolbar.append(picker);
  } else {
    toolbar.append(element('span',(selected.date || '日期待补')+' · 第 1 次'));
  }
  if (session) {
    const confirm = element('div'), error = element('p');
    confirm.className = 'attempt-confirm';
    error.className = 'attempt-error';
    error.setAttribute('role','alert');
    const remove = attemptButton('确认删除','confirm', () => {
      const remaining = entries.filter((_, i) => i !== session.index);
      commitAttempt(session, remaining, Math.max(0, Math.min(record, remaining.length-1)), error);
    });
    remove.className = 'attempt-primary';
    confirm.append(element('strong','确定删除这次记录？'), remove, attemptButton('取消','cancel',cancelAttempt), error);
    toolbar.append(confirm);
  } else {
    const actions = element('div');
    actions.className = 'attempt-actions';
    actions.append(action('＋ 新增','add'), action('编辑','edit'), action('删除','delete'));
    toolbar.append(actions);
  }
  host.append(toolbar);
  if (selected.photo) {
    const image = element('img');
    image.className = 'inner-photo';
    image.src = window.galleryAssets?.[selected.photo] || selected.photo;
    image.alt = dishes[current].name+'第 '+(record+1)+' 次成品';
    host.append(image);
  }
  const previous = entries[record-1];
  if (previous?.next && host.id !== 'back-history') host.append(element('h3','上回想改进'),element('p',previous.next));
  if (selected.result) host.append(element('h3','这次的结果'),element('p',selected.result));
  if (selected.next) host.append(element('h3','下次想改进'),element('p',selected.next));
}
function updateHistory() { if (opened) window.refreshInspectHistory?.(); }
function resetTilt() {
  book.classList.remove('tracking');
  for (const property of ['transform','--foil-u','--foil-v']) book.style.removeProperty(property);
}
function updateOpen(value, focus = false) {
  if (value) window.openInspector?.(); else window.closeInspector?.(focus);
  opened = value;
  resetTilt();
  byId('rack-scene').classList.toggle('is-reading',value);
  byId('flip').innerHTML = icon(value ? 'closed':'open');
  const label = value ? '收卡入匣' : '检视菜谱';
  byId('flip').title = label+'（O）';
  byId('flip').setAttribute('aria-label',label);
  byId('flip').setAttribute('aria-pressed',String(value));
}
function openingRackOrder() {
  // Bamboo, osmanthus and sea blue occupy the left, centre and right slots.
  const front = ['egg-fried-rice', 'garlic-shrimp-vermicelli', 'tomato-eggs']
    .map(id => dishes.findIndex(dish => dish.id === id));
  const [center, right, left] = front;
  const rest = dishes.map((_, index) => index).filter(index => !front.includes(index));
  return [center, right, ...rest, left].filter(index => index >= 0);
}
function choose(index, animated = true, direction, dealOrder = null, keepInspectOpen = false) {
  if (!dishes.length) return;
  const previous = current;
  if (dealOrder && animated) {
    window.dealRack(dealOrder, () => choose(index, false, 'deal-commit', dealOrder));
    return;
  }
  const committingDeal = direction === 'deal-commit';
  if (!committingDeal) {
    window.stopRackMotion?.();
    if (animated && window.lockedSlots?.size) {
      window.lockedSlots.clear();
      document.dispatchEvent(new Event('gallery-locks-changed'));
    }
  }
  current = (index + dishes.length) % dishes.length;
  if (dealOrder) rackOrder = dealOrder;
  else {
    if (!animated || rackOrder.length !== dishes.length) rackOrder = openingRackOrder();
    const pivot = rackOrder.indexOf(current);
    rackOrder = rackOrder.slice(pivot).concat(rackOrder.slice(0, pivot));
  }
  direction ||= current === (previous + 1) % dishes.length ? "next" : current === (previous - 1 + dishes.length) % dishes.length ? "prev" : "rear";
  const dish = dishes[current];
  const lastRecord = Math.max(0,dish.attempts.length-1);
  record = keepInspectOpen ? Math.min(record,lastRecord) : lastRecord;

  byId('cover').setAttribute('aria-label','检视「'+dish.name+'」的菜谱');
  if (keepInspectOpen) window.refreshOpenInspector();
  else updateOpen(false);
  book.style.setProperty('--accent',colors[current % colors.length]);
  const art = fillFoilFace(homeCover, dish);

  byId('source-label').textContent = dish.imageURL ? '自选菜品图片' : (dish.example ? '示例菜品 · 水彩封面' : (art ? '水彩封面' : ''));
  dishSwitch.disabled = dishes.length < 2;
  byId('dish-switch-help').textContent = dishSwitch.disabled ? '当前仅一道菜' : '点按签筒摇签随机出三菜';
  if (animated && previous !== current && direction !== 'deal' && !committingDeal) window.teaSound?.playTile();
  window.paintRack?.(animated && previous !== current ? direction : null);
  if (animated || committingDeal) writeAddress(dish.id);
  byId('announce').textContent = dish.name+'，第 '+(current+1)+' 张';
  document.dispatchEvent(new CustomEvent('gallery-dish-selected', {
    detail: {dish, index: current, currentArt: art, count: dishes.length}
  }));
}
window.lockedSlots = new Set();
function drawWithLever() {
  if (dishSwitch.disabled || dishes.length < 2) return;
  if (dishes.length === 2) {
    shakeLots();
    window.teaSound?.playLots();
    const other = current === 0 ? 1 : 0;
    choose(other, true, 'deal', [other, current]);
    return;
  }
  const locks = window.lockedSlots;
  if (locks.has('left') && locks.has('center') && locks.has('right')) {
    document.dispatchEvent(new Event('gallery-all-locked'));
    if (typeof message === 'function') {
      message('library-status', '三张菜卡已全部锁定，轻点任意朱砂锁解锁即可再摇签。', { autoHideMs: 2600 });
    }
    return;
  }
  shakeLots();
  window.teaSound?.playLots();
  const oldLeft = rackOrder.length === dishes.length ? rackOrder.at(-1) : (current - 1 + dishes.length) % dishes.length;
  const oldRight = rackOrder.length === dishes.length ? rackOrder[1] : (current + 1) % dishes.length;
  const oldFront = new Set([current, oldRight, oldLeft]);
  const chosen = new Set();
  if (locks.has('center')) chosen.add(current);
  if (locks.has('left')) chosen.add(oldLeft);
  if (locks.has('right')) chosen.add(oldRight);

  const indices = dishes.map((_, i) => i);
  function pickFromBucket(predicate, oldSlotIndex) {
    const remaining = indices.filter(i => !chosen.has(i));
    let pool = remaining.filter(i => predicate(dishes[i]));
    if (!pool.length) pool = remaining;
    let preferred = pool.filter(i => !oldFront.has(i));
    if (!preferred.length) preferred = pool.filter(i => i !== oldSlotIndex);
    if (!preferred.length) preferred = pool;
    const index = preferred[Math.floor(Math.random() * preferred.length)];
    chosen.add(index);
    return index;
  }
  const center = locks.has('center') ? current : pickFromBucket(d => d.category === 'meat' || d.category === 'seafood', current);
  const left = locks.has('left') ? oldLeft : pickFromBucket(d => d.category === 'veg', oldLeft);
  const right = locks.has('right') ? oldRight : pickFromBucket(d => d.category !== 'meat' && d.category !== 'seafood' && d.category !== 'veg', oldRight);
  const front = new Set([left, center, right]);
  const rear = dishes.map((_, i) => i).filter(i => !front.has(i));
  choose(center, true, 'deal', [center, right, ...rear, left]);
}
window.triggerBalancedDraw = drawWithLever;
dishSwitch.addEventListener('change', drawWithLever);
function stepRack(direction) {
  if (dishSwitch.disabled || dishes.length < 2) return;
  choose(direction > 0 ? rackOrder[1] : rackOrder.at(-1), true, direction > 0 ? 'next' : 'prev');
}
const picker = dishSwitch.closest('.dish-picker');
const cup = picker.querySelector('.lots-cup');
const stick = picker.querySelector('.lots-stick');
// Keep a sideways shake that finishes beyond the vessel on the native checkbox.
dishSwitch.addEventListener('pointerdown', event => {
  if (event.isPrimary && event.button === 0) dishSwitch.setPointerCapture(event.pointerId);
});
function shakeLots() {
  if (paused || reduce.matches || document.body.classList.contains('paused')) return;
  [cup, stick].forEach(node => node.getAnimations().forEach(animation => animation.cancel()));
  cup.animate([
    {transform:'rotate(0deg)'}, {transform:'rotate(-6deg)', offset:.17},
    {transform:'rotate(5deg)', offset:.34}, {transform:'rotate(-2deg)', offset:.55},
    {transform:'rotate(0deg)'}
  ], {duration:470, easing:'ease-in-out'});
  stick.animate([
    {transform:'translate3d(0,0,0) rotate(0deg)'},
    {transform:'translate3d(0,3%,0) rotate(1deg)', offset:.18},
    {transform:'translate3d(8%,-58%,0) rotate(5deg)', offset:.47},
    {transform:'translate3d(0,2%,0) rotate(-1deg)', offset:.82},
    {transform:'translate3d(0,0,0) rotate(0deg)'}
  ], {duration:650, easing:'ease-in-out'});
}
dishSwitch.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.repeat) { event.preventDefault(); dishSwitch.click(); }
});
byId('flip').onclick=()=>updateOpen(!opened,true);

function showMotion() {
  resetTilt();
  document.body.classList.toggle('paused',paused);
  if (paused || reduce.matches) {
    window.stopRackMotion?.({settle:true});
    [cup, stick].forEach(node => node.getAnimations().forEach(animation => animation.cancel()));
  }
}
reduce.addEventListener('change', () => {
  paused = reduce.matches;
  showMotion();
});

const pureStage = byId('pure-stage');
const pureStageExit = byId('pure-stage-exit');
function setPureStage(enabled) {
  if (enabled) document.body.dataset.pureStage = 'true';
  else delete document.body.dataset.pureStage;
  pureStage.setAttribute('aria-pressed', String(enabled));
  pureStageExit.hidden = !enabled;
  for (const bar of document.querySelectorAll('.mast, .rack-controls')) bar.inert = enabled;
  (enabled ? pureStageExit : pureStage).focus({preventScroll:true});
}
pureStage.onclick = () => setPureStage(!document.body.hasAttribute('data-pure-stage'));
pureStageExit.onclick = () => setPureStage(false);
window.setPureStage = setPureStage;
window.stepRack = stepRack;
media.addEventListener('change',()=>{if(opened) window.syncInspectMode?.();});
function positionFoil(target, event) {
  const r=target.getBoundingClientRect();
  const u=Math.max(0,Math.min(1,(event.clientX-r.left)/r.width));
  const v=Math.max(0,Math.min(1,(event.clientY-r.top)/r.height));
  target.style.setProperty('--foil-u',u.toFixed(4)); target.style.setProperty('--foil-v',v.toFixed(4));
}
function pointerTilt(event) {
  if (opened || paused || reduce.matches || document.body.classList.contains('paused') || book.closest('[data-dealing]')) return;
  positionFoil(book, event);
  book.classList.add('tracking');
}
function canFlipFrom(target) {
  return !target.closest('input,button,textarea,select,summary,a,details') && !window.getSelection()?.toString();
}
let press=null, dragged=false, handledTouch=false;
book.onpointerdown=event=>{
  if (!event.isPrimary) return;
  handledTouch=false; dragged=false;
  press={x:event.clientX,y:event.clientY,opened};
  if (event.pointerType!=='touch') pointerTilt(event);
};
book.onpointermove=event=>{
  if (!event.isPrimary) return;
  if (press && Math.hypot(event.clientX-press.x,event.clientY-press.y)>8) dragged=true;
  pointerTilt(event);
};
book.onpointerup=event=>{
  if (!event.isPrimary) return;
  const tap=event.pointerType==='touch' && press && press.opened===opened && !dragged && canFlipFrom(event.target);
  press=null;
  if (event.pointerType!=='mouse') resetTilt();
  if (tap) { handledTouch=true; updateOpen(!opened,true); }
};
book.onpointercancel=book.onpointerleave=()=>{press=null;resetTilt();};
book.addEventListener('click',event=>{
  if (event.detail && (dragged || handledTouch)) { handledTouch=false; return; }
  if (canFlipFrom(event.target)) updateOpen(!opened,true);
});
byId('cover').onkeydown=event=>{
  if (event.key==='Enter' || event.key===' ') {event.preventDefault();updateOpen(true,true);}
};
document.addEventListener('keydown',e=>{
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (byId('inspect').open && e.key.toLowerCase()==='o' && !e.target.closest('input,select,textarea')) {
    e.preventDefault();
    updateOpen(false,true);
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape' && document.body.dataset.pureStage) {
    e.preventDefault();
    if (!e.repeat) setPureStage(false);
    return;
  }
  if(!dishes.length || (e.target !== dishSwitch && e.target.closest('input,select,textarea')))return;
  if (['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    stepRack(e.key==='ArrowRight' ? 1 : -1);
    if (!dishSwitch.disabled) dishSwitch.focus({preventScroll:true});
  } else if(e.key.toLowerCase()==='o' || (e.key==='Escape' && opened)){e.preventDefault();updateOpen(!opened,true);}
});
const linkedDish = new URLSearchParams(location.search).get('dish') ||
  document.documentElement.dataset.startDish ||
  'egg-fried-rice';

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }, { once: true });
}

