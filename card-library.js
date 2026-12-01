'use strict';

// Built-in recipes stay in journal.js. This store contains only local changes.
const cardLibrary = (() => {
  let connection;
  function database() {
    if (!connection) connection = new Promise((resolve,reject) => {
      const request = indexedDB.open('kitchen-road-card-gallery', 2);
      request.onupgradeneeded = () => { for(const name of ['cards','notes']) if(!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name,{keyPath:'id'}); };
      request.onsuccess = () => { const db=request.result; db.onversionchange=()=>{db.close();connection=null;}; resolve(db); };
      request.onerror = () => reject(request.error);
    }).catch(error => { connection = null; throw error; });
    return connection;
  }
  function categoryFor(dish, seed) {
    if (glazeByCategory.has(dish.category)) return dish.category;
    const name = (dish.name || seed?.name || '').trim().normalize('NFKC');
    const known = seed || window.KITCHEN_JOURNAL.dishes.find(stock => stock.name === name);
    const cold = /凉拌|凉菜|冷盘|沙拉|拍黄瓜|口水鸡|拌黄瓜|拌木耳/;
    if (dish.category === 'soup-cold') {
      if (known?.category === 'cold' || known?.category === 'soup') return known.category;
      return cold.test(name) ? 'cold' : 'soup';
    }
    if (known) return known.category;
    if (/甜品|甜汤|甜羹|糖水|双皮奶|圆子|甘露|雪梨|糯米藕|布丁|西米露/.test(name)) return 'dessert';
    if (cold.test(name)) return 'cold';
    if (/汤|羹/.test(name)) return 'soup';
    if (/饭|面|饼|饺|包子|盒子|粥/.test(name)) return 'staple';
    if (/虾|蟹|鱿|鲈|鱼|贝|蛤/.test(name)) return 'seafood';
    if (/肉|鸡|鸭|排骨|牛|猪|羊/.test(name)) return 'meat';
    return 'veg';
  }
  function normalizeCard(row) {
    if (row.deleted) return row;
    const fields = row.fields || {};
    const seed = window.KITCHEN_JOURNAL.dishes.find(dish => dish.id === row.id);
    // A v1/v2 custom card with no saved category followed its name. Keep
    // that behavior until the user chooses a category or a glaze.
    const inferCategory = !seed && (row.categoryInferred === true || !fields.category);
    const category = categoryFor(inferCategory ? {name:fields.name} : fields, seed);
    const {enamel, enamelLabel, enamelFrame} = glazeByCategory.get(category);
    const binding = {category, enamel};
    if (seed && Array.isArray(fields.noteIds)) {
      // Some older snapshots include a copy of the previous built-in links.
      const retired = ['drain-greens','cut-tomatoes','steady-slices','watch-eggs','salt-late'];
      const ids = [...new Set([...seed.noteIds, ...fields.noteIds.filter(id => !retired.includes(id))])];
      if (ids.length !== fields.noteIds.length || ids.some((id, i) => id !== fields.noteIds[i])) binding.noteIds = ids;
    }
    // Older cards may also have cached the derived display fields.
    if ('enamelLabel' in fields) binding.enamelLabel = enamelLabel;
    if ('enamelFrame' in fields) binding.enamelFrame = enamelFrame;
    if (Object.entries(binding).every(([key, value]) => fields[key] === value)) return row;
    const normalized = {...row, fields: {...fields, ...binding}};
    if (inferCategory) normalized.categoryInferred = true;
    return normalized;
  }
  async function records() {
    const db = await database();
    return new Promise((resolve,reject) => {
      // Keep the v2 store readable by previous clients. Resolve legacy colors
      // in one transaction that preserves blobs, timestamps and edit revisions.
      const tx = db.transaction('cards', 'readwrite');
      const cards = tx.objectStore('cards');
      const query = cards.getAll();
      let rows;
      query.onsuccess = () => {
        rows = query.result.map(row => {
          const normalized = normalizeCard(row);
          if (row !== normalized) cards.put(normalized);
          return normalized;
        });
      };
      tx.oncomplete = () => resolve(rows);
      tx.onabort = () => reject(tx.error || new Error('无法读取本地卡面'));
    });
  }
  async function save(change,expectedRevision) {
    const db = await database();
    return new Promise((resolve,reject) => {
      const tx = db.transaction('cards','readwrite');
      const cards = tx.objectStore('cards');
      let conflict = false;
      const query = cards.get(change.id);
      query.onsuccess = () => {
        if ((query.result?.revision || 0) !== expectedRevision) {
          conflict = true;
          tx.abort();
          return;
        }
        cards.put({...normalizeCard(change),revision:expectedRevision+1});
      };
      tx.oncomplete = resolve;
      tx.onabort = () => reject(conflict ? new Error('这张卡已在另一个页面更改。请取消后重新打开。') :
        new Error('保存失败，请检查浏览器的可用存储空间后重试。'));
    });
  }
  async function noteOperation(mode, action) {
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('notes',mode), query=action(tx.objectStore('notes'));
      tx.oncomplete=()=>resolve(query.result);
      tx.onabort=tx.onerror=()=>reject(tx.error || new Error('秘笈保存失败'));
    });
  }
  return {categoryFor,records,save,noteRecords:()=>noteOperation('readonly',s=>s.getAll()),saveNote:note=>noteOperation('readwrite',s=>s.put(note)),deleteNote:id=>noteOperation('readwrite',s=>s.delete(id))};
})();
