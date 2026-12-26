'use strict';

const seedCards = new Map(window.KITCHEN_JOURNAL.dishes.map(dish=>[dish.id,dish]));
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('kitchen-road-cards') : null;
let localCards = new Map();
let imageURLs = [];
let refreshId = 0;
let refreshAfterAttempt = false;
let draft;
let writing = false;
let statusHideTimer = 0, statusFadeTimer = 0, statusToken = 0, statusIsStorageError = false;

function message(id, text, {autoHideMs = 0, isStorageError = false} = {}) {
  const node = byId(id);
  if (id === 'library-status') {
    clearTimeout(statusHideTimer);
    clearTimeout(statusFadeTimer);
    statusHideTimer = 0;
    statusFadeTimer = 0;
    statusToken++;
    delete node.dataset.fading;
    statusIsStorageError = Boolean(text && isStorageError);
  }
  node.textContent = text;
  node.hidden = !text;
  if (id !== 'library-status' || !text || autoHideMs <= 0) return;

  const token = statusToken;
  function clearToast() {
    if (token !== statusToken) return;
    node.textContent = '';
    node.hidden = true;
    delete node.dataset.fading;
    statusFadeTimer = 0;
    statusIsStorageError = false;
  }
  statusHideTimer = setTimeout(() => {
    if (token !== statusToken) return;
    statusHideTimer = 0;
    if (paused || reduce.matches || document.body.classList.contains('paused')) {
      clearToast();
      return;
    }
    node.dataset.fading = 'true';
    statusFadeTimer = setTimeout(clearToast, 260);
  }, autoHideMs);
}
byId('library-status')?.addEventListener('click', () => message('library-status', ''));

async function refreshCards(selectedId, updateAddress = false, {keepInspectOpen = false, committedRow} = {}) {
  const token = ++refreshId;
  let saved;
  try {
    saved = await cardLibrary.records();
    if (token !== refreshId) return;
    if (statusIsStorageError) message('library-status', '');
  } catch {
    if (token !== refreshId) return;
    message('library-status', '当前浏览器无法读取本地卡面。请检查浏览器存储权限。', {isStorageError: true});
    if (committedRow) {
      // The write already succeeded. Show that revision even if the follow-up read fails.
      saved = [...new Map(localCards).set(committedRow.id, committedRow).values()];
    } else {
      if (!document.body.hasAttribute('data-loading')) return;
      saved = [];
    }
  }
  // A broadcast can arrive during encoding or editing. Keep the original
  // revision and its live image URLs until this draft is saved or dismissed.
  if (keepInspectOpen && attemptSession) {
    refreshAfterAttempt = true;
    return;
  }
  refreshAfterAttempt = false;
  const previousIndex = current;
  const previousDish = dishes[current]?.id;
  const preserved = selectedId ?? previousDish;
  const previousURLs = imageURLs;
  imageURLs = [];
  localCards = new Map(saved.map(item=>[item.id,item]));
  const added = saved.filter(item=>item.created && !seedCards.has(item.id) && !item.deleted)
    .sort((a,b)=>a.created-b.created || a.id.localeCompare(b.id));
  const sources = [...seedCards.values(),...added.map(row=>({
    id:row.id, attempts:[], noteIds:[], prep:[], tips:[], steps:[], ingredients:[]
  }))];
  dishes = sources.filter(item=>!localCards.get(item.id)?.deleted).map(item=>{
    const changes = localCards.get(item.id);
    const dish = withEnamel({...item,...changes?.fields}, seedCards.get(item.id));
    dish.attempts = (dish.attempts || []).map((entry, index) => {
      const copy = {...entry};
      copy.id ||= 'legacy-' + index;
      const blob = changes?.attemptImages?.[copy.photoKey];
      if (blob instanceof Blob) {
        copy.photo = URL.createObjectURL(blob);
        imageURLs.push(copy.photo);
      }
      return copy;
    });
    if (changes?.image) {
      dish.imageURL = URL.createObjectURL(changes.image);
      imageURLs.push(dish.imageURL);
    }
    return dish;
  });
  const hasCards = dishes.length>0;
  byId('book').hidden = !hasCards;
  byId('empty-card').hidden = hasCards;
  document.querySelector('.dock').hidden = !hasCards;
  byId('edit-card').disabled = !hasCards;
  if (hasCards) {
    const index = dishes.findIndex(item=>item.id===preserved);
    const keep = keepInspectOpen && opened && previousDish === preserved && index >= 0;
    choose(index<0 ? Math.min(previousIndex,dishes.length-1) : index,false,undefined,null,keep);
  } else {
    current=0;
    dishSwitch.disabled=true;
    updateOpen(false);
    window.paintRack?.();
    byId('source-label').textContent='';
  }
  if (updateAddress) writeAddress(dishes[current]?.id);
  previousURLs.forEach(url=>URL.revokeObjectURL(url));
  document.body.removeAttribute('data-loading');
  document.dispatchEvent(new Event('gallery-cards-updated'));
}
function writeAddress(id) {
  if (location.protocol === 'file:') return;
  const url = new URL(location.href);
  if (id) url.searchParams.set('dish',id);
  else url.searchParams.delete('dish');
  history.replaceState(null,'',url);
}
channel?.addEventListener('message',()=>refreshCards(undefined, false, {keepInspectOpen:true}));

async function saveDishAttempts(session, entries, selectedIndex) {
  const {dish, row, upload} = session;
  const images = {};
  const attempts = entries.map(entry => {
    const saved = {...entry};
    if (saved.photoKey) {
      delete saved.photo;
      const blob = saved.photoKey === upload?.key ? upload.blob : row?.attemptImages?.[saved.photoKey];
      if (blob) images[saved.photoKey] = blob;
      else delete saved.photoKey;
    } else if (saved.photo?.startsWith('blob:')) {
      delete saved.photo;
    }
    return saved;
  });
  const change = {...row, id:dish.id, fields:{...row?.fields, attempts}};
  if (Object.keys(images).length) change.attemptImages = images;
  else delete change.attemptImages;
  const revision = row?.revision || 0;
  await cardLibrary.save(change, revision);
  if (attemptSession === session) {
    resetAttempt();
    record = selectedIndex;
  }
  await refreshCards(undefined, false, {keepInspectOpen:true, committedRow:{...change, revision:revision+1}});
  channel?.postMessage(dish.id);
}
const forgeFace=byId('forge-face');
forgeFace.append(foilLayout.cloneNode(true));
const categoryField = byId('field-category');
for (const {id, title} of window.KITCHEN_JOURNAL.dishCategories) {
  if (id !== 'all') categoryField.add(new Option(title, id));
}
const glazePicker = byId('enamel-picker');
for (const glaze of window.KITCHEN_JOURNAL.enamels) {
  const swatch = element('button');
  swatch.type = 'button';
  swatch.dataset.pickEnamel = glaze.enamel;
  swatch.title = glaze.enamelLabel + ' · ' + glaze.title;
  swatch.setAttribute('aria-label', swatch.title);
  swatch.style.setProperty('--glaze-color', glaze.color);
  swatch.onclick = () => {
    if (!draft) return;
    draft.inferCategory = false;
    categoryField.value = glaze.id;
    renderForge();
  };
  glazePicker.append(swatch);
}

function renderForge(){
  if (!draft) return;
  const seed = seedCards.get(draft.id);
  const dish = withEnamel({
    id: draft.id, name: byId('field-name').value.trim(),
    category: categoryField.value,
    enamelSub: seed?.enamelSub || draft.row?.fields?.enamelSub,
    faceTitle: byId('field-heading').value.trim(),
    faceText: byId('field-caption').value.trim(),
    attempts: draft.dish?.attempts || [],
    imageURL: draft.preview || draft.dish?.imageURL
  }, seed);
  dish.name ||= '未命名料理';
  fillFoilFace(forgeFace, dish);
  for (const swatch of glazePicker.children) {
    swatch.setAttribute('aria-pressed', String(swatch.dataset.pickEnamel === dish.enamel));
  }
  byId('enamel-label').textContent = dish.enamelLabel;
  if(byId('card-editor').open)window.flashFoil?.(forgeFace,550);
}
function previewImage(url){
  const img=byId('image-preview');if(url)img.src=url;else img.removeAttribute('src');img.hidden=!url;byId('preview-empty').hidden=!!url;renderForge();
}
function forgeTab(tab){
  document.querySelectorAll('[data-forge]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.forge===tab)));
  byId('forge-face-fields').hidden=tab!=='face';byId('forge-recipe-fields').hidden=tab!=='recipe';
}
function inputRow(host,name='',amount=''){
  const row=element('div');row.className='ingredient-row';
  for(const [value,label] of [[name,'食材名'],[amount,'用量']]){const input=element('input');input.placeholder=label;input.setAttribute('aria-label',label);input.value=value;row.append(input);}
  const del=element('button','×');del.type='button';del.setAttribute('aria-label','删除食材');del.onclick=()=>row.remove();row.append(del);host.append(row);
}
function renumber(host){[...host.querySelectorAll('.forge-step')].forEach((row,i)=>row.firstChild.textContent=String(i+1).padStart(2,'0'));}
function stepRow(host,value=''){
  const row=element('div');row.className='forge-step';const num=element('span');num.className='step-num';const input=element('textarea');input.rows=2;input.value=value;input.placeholder='写下这一步做法';input.setAttribute('aria-label','制作步骤');
  const del=element('button','×');del.type='button';del.setAttribute('aria-label','删除步骤');del.onclick=()=>{row.remove();renumber(host);};row.append(num,input,del);host.append(row);renumber(host);
}
function openEditor(add,tab='face'){
  const dish=add?null:dishes[current];if(!add&&!dish)return;
  const row=localCards.get(dish?.id);
  draft={dish,row,id:dish?.id||crypto.randomUUID(),version:0,inferCategory:add || row?.categoryInferred === true};
  byId('card-form').reset();byId('editor-delete-action').hidden=add;byId('delete-confirm').hidden=true;
  byId('editor-title').textContent=add?'造卡雅集':'修缮瓷牌';
  byId('save-card').textContent=add?'入匣珍藏':'保存卡面';
  byId('field-name').value=dish?.name||'';byId('field-heading').value=dish?.faceTitle||'';byId('field-caption').value=dish?.faceText||'';
  categoryField.value = dish?.category || 'meat';
  const ingredients=byId('field-ingredients');ingredients.replaceChildren();for(const [name,amount] of dish?.ingredients||[])inputRow(ingredients,name,amount);
  const steps=byId('field-steps');steps.replaceChildren();
  for(const phase of dish?.phases||[{title:'制作步骤',steps:dish?.steps||[]}]){
    const group=element('section');group.className='forge-phase';const rows=element('div');rows.className='phase-rows';for(const step of phase.steps)stepRow(rows,step);
    const add=element('button','＋ 添加一步做法');add.type='button';add.className='add-step';add.onclick=()=>stepRow(rows);group.append(element('h3',phase.title),rows,add);steps.append(group);
  }
  forgeTab(tab);previewImage(dish&&coverArt(dish));message('editor-error','');byId('save-card').disabled=false;byId('card-editor').showModal();
  byId(tab==='recipe'?'add-ingredient':'field-name').focus({preventScroll:true});
}
async function prepareImage(file){
 const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();const f=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*f));canvas.height=Math.max(1,Math.round(img.naturalHeight*f));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.91));if(!blob)throw Error('Image encoding failed');return blob;}finally{URL.revokeObjectURL(url);}
}
byId('add-card').onclick=()=>openEditor(true);
byId('edit-card').onclick=()=>openEditor(false);
byId('pick-image').onclick=()=>byId('image-file').click(); byId('drop-image').querySelector('.art-preview').onclick=()=>byId('image-file').click();
byId('card-form').addEventListener('input', event => {
  if (event.target.id === 'field-name' && draft?.inferCategory) {
    const name = event.target.value.trim();
    categoryField.value = name ? cardLibrary.categoryFor({name}) : (draft.dish?.category || 'meat');
  }
  if (event.target.matches('#field-name, #field-heading, #field-caption')) renderForge();
});
categoryField.addEventListener('change', () => {
  if (!draft) return;
  draft.inferCategory = false;
  renderForge();
});
document.querySelectorAll('[data-forge]').forEach(b=>b.onclick=()=>forgeTab(b.dataset.forge));
byId('add-ingredient').onclick=()=>inputRow(byId('field-ingredients'));

/* G24 — Smart Recipe Text Parser & Song Watercolor Dish Prompt Helper */
function parseSmartRecipe(raw) {
  const lines = String(raw || '')
    .replace(/\r/g, '\n')
    .split('\n')
    .map(l => l.replace(/^[\s•·\-*✅🔥📌👉🌟🍲🍳🥘]+/, '').trim())
    .filter(Boolean);
  let name = '';
  const ingredients = [];
  const steps = [];
  let mode = 'auto';

  for (const line of lines) {
    if (/^(菜名|料理名|名称)[：:]\s*/.test(line)) {
      name = line.replace(/^(菜名|料理名|名称)[：:]\s*/, '').trim();
      continue;
    }
    if (/^(食材|用料|配料|材料|主料|辅料|准备食材)[：:\s]*$/.test(line)) {
      mode = 'ing';
      continue;
    }
    if (/^(食材|用料|配料|材料|主料)[：:]\s*\S/.test(line)) {
      mode = 'ing';
      const rest = line.replace(/^(食材|用料|配料|材料|主料)[：:]\s*/, '');
      for (const seg of rest.split(/[、,，;；/]+/)) {
        const clean = seg.trim();
        if (!clean) continue;
        const m = clean.match(/^(.+?)\s+(\d+.*|适量|少许|半个|一把|几滴|按需)$/);
        ingredients.push(m ? [m[1].trim(), m[2].trim()] : [clean, '']);
      }
      continue;
    }
    if (/^(做法|步骤|制作步骤|烹制步骤|教程|流程)[：:\s]*$/.test(line)) {
      mode = 'step';
      continue;
    }
    if (/^(小贴士|贴士|提示|注意)[：:]/.test(line)) {
      mode = 'step';
      continue;
    }

    const stepNum = line.match(/^(?:第?[一二三四五六七八九十\d]+[步、.．)）]\s*|\(\d+\)\s*)(.+)$/);
    if (stepNum) {
      mode = 'step';
      steps.push(stepNum[1].trim());
      continue;
    }

    if (!name && mode === 'auto' && line.length <= 16 && !/[：:，。！？\d]/.test(line)) {
      name = line;
      continue;
    }

    if (mode === 'ing' || (mode === 'auto' && line.length <= 22 && /[：:\s]/.test(line) && !/[。！？]/.test(line))) {
      const pair = line.match(/^([^：:\s]+(?:\s*[^：:\s]+)?)[：:\s]+(.+)$/);
      if (pair) {
        ingredients.push([pair[1].trim(), pair[2].trim()]);
        continue;
      }
      if (mode === 'ing') {
        ingredients.push([line, '']);
        continue;
      }
    }

    if (line.length >= 6) steps.push(line);
  }
  return { name, ingredients, steps };
}

byId('smart-parse-btn')?.addEventListener('click', () => {
  const input = byId('smart-paste-input');
  const feedback = byId('smart-paste-msg');
  if (!input || !draft) return;
  const parsed = parseSmartRecipe(input.value);
  if (!parsed.name && !parsed.ingredients.length && !parsed.steps.length) {
    feedback.textContent = '请先粘贴包含食材或做法的菜谱文字。';
    return;
  }
  if (parsed.name && !byId('field-name').value.trim()) {
    byId('field-name').value = parsed.name;
    if (draft.inferCategory) categoryField.value = cardLibrary.categoryFor({ name: parsed.name });
    renderForge();
  }
  if (parsed.ingredients.length) {
    const host = byId('field-ingredients');
    host.replaceChildren();
    for (const [n, a] of parsed.ingredients) inputRow(host, n, a);
  }
  if (parsed.steps.length) {
    const firstRows = byId('field-steps').querySelector('.phase-rows');
    if (firstRows) {
      firstRows.replaceChildren();
      for (const s of parsed.steps) stepRow(firstRows, s);
    }
  }
  window.teaSound?.playSeal?.();
  feedback.textContent = `已智能拆入：${parsed.ingredients.length} 项食材、${parsed.steps.length} 步做法${parsed.name ? `（菜名：${parsed.name}）` : ''}。`;
});

byId('copy-art-prompt')?.addEventListener('click', async () => {
  const dishName = byId('field-name')?.value.trim() || '家常料理';
  const prompt = `一道热气腾腾的经典中式「${dishName}」，盛放在雅致宋式白瓷或青瓷盘中，俯视 45 度特写，工笔淡彩水彩手绘插画风格，菜色油润诱人、层次细节清晰，纯透明背景（无桌面、无餐具杂物、无任何文字水印），画面四周留白 12% 居中构图，1024×1024 正方形。`;
  try {
    await navigator.clipboard.writeText(prompt);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = prompt;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  window.teaSound?.playSeal?.();
  const feedback = byId('smart-paste-msg');
  if (feedback) feedback.textContent = `已复制「${dishName}」同款水彩菜盘生图词，去 AI 绘图工具出图后拖入即可！`;
});
async function handleImage(file){
  if(!file||!draft)return;const session=draft,version=++session.version;byId('save-card').disabled=true;message('editor-error','');
  try{const blob=await prepareImage(file);if(session!==draft||version!==session.version)return;
    if(session.preview)URL.revokeObjectURL(session.preview);session.image=blob;session.preview=URL.createObjectURL(blob);previewImage(session.preview);
  }catch{if(session===draft&&version===session.version)message('editor-error','无法读取图片，请重新选择合适格式。');}
  finally{if(session===draft&&version===session.version)byId('save-card').disabled=false;}
}
byId('image-file').onchange=e=>handleImage(e.target.files[0]);
const drop=byId('drop-image');drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('dragging');});drop.addEventListener('dragleave',()=>drop.classList.remove('dragging'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('dragging');handleImage(e.dataTransfer.files[0]);});
byId('cancel-editor').onclick=()=>{if(!writing)byId('card-editor').close();};
byId('card-editor').onclose=()=>{if(draft?.preview)URL.revokeObjectURL(draft.preview);draft=null;};
byId('card-editor').oncancel=e=>{if(writing)e.preventDefault();};
byId('card-form').onsubmit=async event=>{
  event.preventDefault();if(!draft||writing||byId('save-card').disabled)return;
  const {dish,row,id,image}=draft;const name=byId('field-name').value.trim();if(!name){forgeTab('face');message('editor-error','请填写菜名。');byId('field-name').focus();return;}
  const fields={...row?.fields};
  function setField(key,value){if(!dish||JSON.stringify(dish[key])!==JSON.stringify(value))fields[key]=value;}
  fields.category = categoryField.value;
  setField('name',name);setField('faceTitle',byId('field-heading').value.trim());setField('faceText',byId('field-caption').value.trim());
  const amounts=[...byId('field-ingredients').children].map(row=>[...row.querySelectorAll('input')].map(x=>x.value.trim())).filter(pair=>pair.some(Boolean));
  if(amounts.some(([name])=>!name)){forgeTab('recipe');message('editor-error','请填写食材名称。');return;}
  setField('ingredients',amounts);
  const steps=[...byId('field-steps').querySelectorAll('.phase-rows')].map(group=>[...group.querySelectorAll('textarea')].map(t=>t.value.trim()).filter(Boolean));
  if(dish?.phases)setField('phases',dish.phases.map((phase,i)=>({...phase,steps:steps[i]})));else setField('steps',steps[0]);
  const change={...row,id,fields};if(!dish)change.created=Date.now();if(image)change.image=image;
  if (draft.inferCategory) change.categoryInferred = true;
  else delete change.categoryInferred;
  await commit(change,row?.revision||0,'card-editor','editor-error',id,dish?'已保存「'+name+'」卡面':'已铸造收录「'+name+'」入匣');
};
byId('delete-card').onclick=()=>{if(!writing){byId('editor-delete-action').hidden=true;byId('delete-confirm').hidden=false;}};
byId('keep-card').onclick=()=>{byId('delete-confirm').hidden=true;byId('editor-delete-action').hidden=false;};
byId('confirm-delete').onclick=async()=>{if(draft?.dish&&!writing)await commit({id:draft.id,deleted:true},draft.row?.revision||0,'card-editor','editor-error',undefined,'卡面已销毁。');};
async function commit(change,revision,dialogId,errorId,selectedId,status) {
  writing=true;
  const dialog=byId(dialogId);
  const enabled=[...dialog.querySelectorAll('button,input,textarea,select')].filter(control=>!control.disabled);
  enabled.forEach(control=>control.disabled=true);
  try {
    await cardLibrary.save(change,revision);
    if(!change.deleted&&!paused&&!reduce.matches){
      const a=window.flashFoil?.(forgeFace,360);
      if(a)await a.finished.catch(()=>{});
    }
    await refreshCards(selectedId,true);
    channel?.postMessage(change.id);
    dialog.close();
    if(!change.deleted){window.sweepRack?.();if(!paused&&!reduce.matches){book.classList.add('forged');setTimeout(()=>book.classList.remove('forged'),1000);}}
    if (!statusIsStorageError) message('library-status', status, {autoHideMs: 2600});
    if (!dishes.length) byId('add-card').focus();
  } catch (error) {
    message(errorId,error.message || '无法保存，请重试。');
  } finally {
    writing=false; enabled.forEach(control=>control.disabled=false);
  }
}
showMotion();
refreshCards(linkedDish);
