'use strict';
/* G12: an independent, rigid two-faced collectible, shared foil art and data. */
(() => {
  const $=byId, dialog=$('inspect'), card=$('inspect-card'), face=$('inspect-front');
  face.append(foilLayout.cloneNode(true));
  let closing=false, flipped=false, recipeProgress=new Set();
  const motion=()=>!paused&&!reduce.matches&&!document.body.classList.contains('paused');
  const cardArea=card.parentElement;
  const cardControls=cardArea.querySelector('.inspect-card-controls');
  let flight=null, pickup=null, insertion=null, finishReturn=null;
  let poseX=0, poseY=0, lift=0, aimX=0, aimY=0, aimLift=0, poseFrame=0, lastPoseTime=0;
  let pointerBounds=null;
  let controlsHeld=false, controlsDrop=0;

  function paintPose(response=1){
    card.style.setProperty('--foil-u',((poseX+1)*.5).toFixed(4));
    card.style.setProperty('--foil-v',((poseY+1)*.5).toFixed(4));
    card.style.setProperty('--inspect-lift',lift.toFixed(4));
    cardArea.style.setProperty('--plinth-shift',(poseX*5).toFixed(2)+'px');
    cardArea.style.setProperty('--plinth-rise',(poseY*2).toFixed(2)+'px');
    let bottom=0, top=0;
    if(pointerBounds&&!media.matches&&lift){
      // Project each edge through the same 920 px lens without measuring a moving element.
      const pitch=-26*poseY*Math.PI/180, yaw=26*poseX*Math.PI/180;
      const halfHeight=pointerBounds.height*.5, scale=1+.06*lift;
      const edge=2+18*lift+pointerBounds.width*.5*scale*Math.abs(Math.sin(yaw));
      const pitchDepth=halfHeight*scale*Math.sin(pitch)*Math.cos(yaw);
      const projected=halfHeight*scale*Math.cos(pitch)*920;
      bottom=Math.max(0,projected/(920-edge-pitchDepth)-halfHeight-5);
      top=Math.max(0,projected/(920-edge+pitchDepth)-halfHeight-5);
    }
    if(!controlsHeld){
      controlsDrop=bottom>=controlsDrop ? bottom : controlsDrop+(bottom-controlsDrop)*response;
      if(Math.abs(controlsDrop-bottom)<.1)controlsDrop=bottom;
    }
    cardArea.style.setProperty('--controls-drop',controlsDrop.toFixed(2)+'px');
    cardArea.style.setProperty('--mark-rise',(-top).toFixed(2)+'px');
    return !controlsHeld&&controlsDrop!==bottom;
  }
  function resetPose(){
    cancelAnimationFrame(poseFrame);
    poseFrame=lastPoseTime=poseX=poseY=lift=aimX=aimY=aimLift=0;
    controlsHeld=false;controlsDrop=0;
    pointerBounds=null;
    paintPose();
  }
  function tickPose(time){
    poseFrame=0;
    if(!motion()||!dialog.open){resetPose();return;}
    const elapsed=lastPoseTime?Math.min(64,time-lastPoseTime):1000/60;
    const response=1-Math.pow(.88,elapsed/(1000/60));
    lastPoseTime=time;
    poseX+=(aimX-poseX)*response;
    poseY+=(aimY-poseY)*response;
    lift+=(aimLift-lift)*response;
    const moving=Math.max(Math.abs(aimX-poseX),Math.abs(aimY-poseY),Math.abs(aimLift-lift))>.001;
    if(!moving){poseX=aimX;poseY=aimY;lift=aimLift;}
    const settling=paintPose(response);
    if(moving||settling)poseFrame=requestAnimationFrame(tickPose);
    else lastPoseTime=0;
  }
  function aim(x,y,height){
    if(x===aimX&&y===aimY&&height===aimLift)return;
    aimX=x;aimY=y;aimLift=height;
    if(!poseFrame)poseFrame=requestAnimationFrame(tickPose);
  }
  // The stationary holder keeps the pointer coordinates independent of the tilted faces.
  dialog.addEventListener('pointermove',e=>{
    if(!dialog.open||flight||closing||!motion()||e.pointerType==='touch')return;
    if(e.target.closest('.inspect-card-controls,.attempt-form,.attempt-toolbar,.attempt-empty')){aim(0,0,0);return;}
    pointerBounds??=card.getBoundingClientRect();
    const x=2*(e.clientX-pointerBounds.left)/pointerBounds.width-1;
    const y=2*(e.clientY-pointerBounds.top)/pointerBounds.height-1;
    if(Math.abs(x)>1.12||Math.abs(y)>1.12){aim(0,0,0);return;}
    aim(Math.max(-1,Math.min(1,x)),Math.max(-1,Math.min(1,y)),1);
  },{passive:true});
  // Keep the button under a stationary pointer while the released card levels out.
  cardControls.addEventListener('pointerenter',()=>{
    if(!dialog.open||closing||!motion()||media.matches)return;
    controlsHeld=true;aim(0,0,0);
  });
  cardControls.addEventListener('pointerleave',()=>{
    if(!controlsHeld)return;
    controlsHeld=false;
    if(!poseFrame)poseFrame=requestAnimationFrame(tickPose);
  });
  for(const event of ['pointerleave','pointercancel'])dialog.addEventListener(event,()=>aim(0,0,0));
  window.addEventListener('resize',()=>{pointerBounds=null;});
  function syncMotion(){
    if(motion()||!dialog.open)return;
    if(finishReturn){finishReturn();return;}
    stopDraw();
    resetPose();
  }
  new MutationObserver(syncMotion).observe(document.body,{attributes:true,attributeFilter:['class']});
  reduce.addEventListener('change',syncMotion);
  // Gracefully handle old cached library builds without writing to any fallback store.
  const noteApi=name=>typeof cardLibrary[name]==='function';
  const noteWrite=async(name, ...args)=>{
    if(!noteApi(name))throw new Error('秘笈存储版本较旧，请刷新页面后重试。');
    return cardLibrary[name](...args);
  };
  const scrollers=[dialog.querySelector('.inspect-scroll'),$('back-scroll')];
  function updateScrollFade(){for(const el of scrollers)el.toggleAttribute('data-more',el.scrollHeight-el.scrollTop-el.clientHeight>3);}
  for(const el of scrollers)el.addEventListener('scroll',updateScrollFade,{passive:true});
  const ro=new ResizeObserver(updateScrollFade);
  for(const el of scrollers){ro.observe(el);for(const child of el.children)ro.observe(child);}

  const setFlip=(value)=>{
    if(closing&&value)return;
    flipped=value; card.classList.toggle('is-flipped',value);
    face.inert=value; $('inspect-back').inert=!value;
    $('turn-card').textContent=value?'翻看正面':'翻转看卡背';
    if(!media.matches) $('turn-card').textContent=value?'翻回正面':'翻转看卡背';
  };
  function emptyRecipe(dish) {
    const panel = element('section');
    panel.className = 'empty-recipe';
    const seal = element('span');
    seal.className = 'empty-recipe-seal';
    seal.setAttribute('aria-hidden', 'true');
    seal.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 24h26l-2 10a4 4 0 0 1-4 3H17a4 4 0 0 1-4-3l-2-10Zm-3 0h32M9 27H6m36 0h-3M14 21q9-7 20 0M21 17h6M21 13c-4-3 4-5 0-9m6 9c-2-2 3-4 1-6"/></svg>';
    const edit = element('button','前往造卡雅集补写方笺');
    edit.type = 'button';
    edit.className = 'empty-recipe-edit';
    edit.onclick = () => {
      if (closing) return;
      dialog.addEventListener('close', () => {
        const index = dishes.findIndex(item => item.id === dish.id);
        if (index < 0) return;
        if (current !== index) choose(index);
        openEditor(false, 'recipe');
      }, {once: true});
      updateOpen(false);
    };
    panel.append(seal, element('h3','配方尚未录入'), element('p','待你亲手记下第一次火候与调味'), edit);
    return panel;
  }
  function recipe(host,dish){
    const section=(title)=>{const h=element('h3',title);host.append(h);};
    const ingredients=dish.ingredients || [];
    const phases=[...(dish.prep?.length?[{title:'备料',steps:dish.prep}]:[]),...(dish.phases||[{title:'制作步骤',steps:dish.steps||[]}])]
      .filter(phase=>phase.steps?.length);
    host.replaceChildren();
    if(!ingredients.length && !phases.length) host.append(emptyRecipe(dish));
    if(ingredients.length){
      section('食材与用量');
      const grid=element('div');grid.className='ingredient-grid';
      for(const [rank,[name,amount]] of ingredients.entries()){
        const item=element('div');item.append(element('span',name),element('strong',amount||'适量'));grid.append(item);
        item.style.setProperty('--entry-rank',Math.min(rank,5));
      }
      host.append(grid);
    }
    let i=0;
    for(const phase of phases){
      section(phase.title);
      for(const step of phase.steps){
        const index=++i, b=element('button');b.type='button';b.className='step-card';b.dataset.step=String(index);
        b.style.setProperty('--entry-rank',Math.min(index,5));
        const num=element('span',String(index).padStart(2,'0'));num.className='step-num';const check=element('span','✓');check.className='step-check';
        b.append(num,element('span',step),check);b.setAttribute('aria-pressed','false');
        b.onclick=()=>{if(recipeProgress.has(index))recipeProgress.delete(index);else recipeProgress.add(index);dialog.querySelectorAll('[data-step="'+index+'"]').forEach(x=>x.setAttribute('aria-pressed',String(recipeProgress.has(index))));};
        host.append(b);
      }
    }
    if(dish.tips?.length){section('料理提示');for(const tip of dish.tips)host.append(element('p',tip));}
  }
  // The buttons retain focus while the scroller shows one live recipe, note or history pane.
  function makePaneSwitcher(bar, prefix, key, scroller) {
    const buttons = [...bar.querySelectorAll('button')];
    const panes = buttons.map(button => $(prefix + button.dataset[key]));
    const effects = new Set();
    let selected = -1;
    let revision = 0;

    function play(node, frames, options) {
      const effect = node.animate(frames, options);
      effects.add(effect);
      effect.finished.then(() => { effects.delete(effect); effect.cancel(); }, () => {});
      return effect;
    }
    function reveal(index, direction, preserveScroll = false) {
      panes.forEach((pane, i) => {
        pane.hidden = i !== index;
        pane.inert = i !== index;
      });
      if (!preserveScroll) scroller.scrollTop = 0;
      requestAnimationFrame(updateScrollFade);
      if (!direction) return;
      const pane = panes[index];
      const ease = 'cubic-bezier(.18,.78,.22,1)';
      play(pane, [
        {transform: 'translateX(' + direction * 14 + 'px)', opacity: 0},
        {transform: 'none', opacity: 1}
      ], {duration: 260, easing: ease});
      const bottom = scroller.getBoundingClientRect().bottom;
      const items = pane.querySelectorAll('.ingredient-grid > div, .step-card, .codex-card, :scope > p, :scope > img, :scope > ol, :scope > select');
      let delay = 0;
      for (const item of items) {
        if (item.getBoundingClientRect().top >= bottom) break;
        play(item, [{transform:'translateY(6px)',opacity:0}, {transform:'none',opacity:1}],
          {duration:210, delay, easing:ease, fill:'backwards'});
        delay += 28;
      }
    }
    return function switchPane(value, animate = false, preserveScroll = false) {
      const index = buttons.findIndex(button => button.dataset[key] === value);
      if (index < 0 || (index === selected && animate)) return;
      const previous = panes.findIndex(pane => !pane.hidden);
      const oldPane = panes[previous];
      const direction = Math.sign(index - previous);
      const ticket = ++revision;
      const moving = animate && motion() && dialog.open && previous >= 0;
      const startStyle = moving ? getComputedStyle(oldPane) : null;
      const start = moving ? {opacity: startStyle.opacity, transform: startStyle.transform} : null;
      effects.forEach(effect => effect.cancel());
      effects.clear();
      selected = index;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      if (!moving) { reveal(index, 0, preserveScroll && index === previous); return; }
      if (!direction) {
        // A second tap can bring the departing pane back before it has left the screen.
        reveal(index, 0, true);
        play(oldPane, [start, {transform:'none',opacity:1}], {duration:160, easing:'ease-out'});
        return;
      }
      oldPane.inert = true;
      const exit = play(oldPane, [start, {transform:'translateX(' + -direction * 14 + 'px)', opacity:0}],
        {duration:120, easing:'cubic-bezier(.4,0,.8,.4)'});
      exit.finished.then(() => {
        if (ticket === revision) reveal(index, motion() && dialog.open ? direction : 0);
      }, () => {});
    };
  }
  const inspectTab = makePaneSwitcher(dialog.querySelector('.inspect-tabs'), 'inspect-', 'inspectPane', scrollers[0]);
  const mobileTab = makePaneSwitcher(dialog.querySelector('.mobile-inspect-tabs'), 'back-', 'mobilePane', scrollers[1]);

  // The cinnabar rule follows the selected tab in CSS.
  function settlePanes() {
    const active = bar => dialog.querySelector(bar + ' [aria-pressed="true"]');
    inspectTab(active('.inspect-tabs').dataset.inspectPane, false, true);
    mobileTab(active('.mobile-inspect-tabs').dataset.mobilePane, false, true);
  }
  dialog.addEventListener('close', settlePanes);
  const settleIfStill = () => { if (!motion()) settlePanes(); };
  new MutationObserver(settleIfStill).observe(document.body, {attributes:true, attributeFilter:['class']});
  reduce.addEventListener('change', settleIfStill);
  function refreshHistory() {
    $('attempt-badge').textContent = dishes[current].attempts.length + ' 次实做';
    historyPanel($('inspect-history'));
    historyPanel($('back-history'));
    preparedRecord = record;
  }
  window.refreshInspectHistory = refreshHistory;
  window.syncInspectMode=()=>{
    if(closing)return;
    if (attemptSession && !attemptSession.saving) {
      attemptSession.host = $(media.matches ? 'back-history' : 'inspect-history');
      refreshHistory();
      inspectTab('history');
      mobileTab('history');
    } else {
      mobileTab(media.matches?'recipe':'history');
    }
    setFlip(media.matches);
    pointerBounds=null;
  };

  function stopDraw(){
    if(flight){flight.onfinish=null;flight.cancel();flight=null;}
    pickup?.cancel();pickup=null;
    dialog.classList.remove('is-drawing');
  }

  function drawCard(source, target, rackPose){
    const duration=850;
    const dx=source.left+source.width/2-target.left-target.width/2;
    const dy=source.top+source.height/2-target.top-target.height/2;
    const sx=source.width/target.width, sy=source.height/target.height;
    const rise=Math.min(106,Math.max(48,source.height*.22));
    const easeOut='cubic-bezier(.22,.68,.27,1)';
    const pose=(x,y,z,pitch,yaw,w,h)=>
      `translate3d(${x}px,${y}px,0) perspective(1100px) translateZ(${z}px) rotateX(${pitch}deg) rotateY(${yaw}deg) scale(${w},${h})`;
    const key=(ms,transform,opacity=1,easing='linear')=>({offset:ms/duration,transform,opacity,easing});
    // The two copies share a timeline until the foot clears the wooden lip.
    const sourcePose=rackPose==='none'?'':rackPose;
    const rack=(y,scale)=>`translateY(${y}px) ${sourcePose} scale(${scale})`;
    pickup=book.animate([
      {transform:rack(0,1),opacity:1,visibility:'visible'},
      {transform:rack(4,.985),opacity:1,visibility:'visible',offset:70/185},
      {transform:rack(-rise*.55,1),opacity:1,visibility:'visible',offset:150/185},
      {transform:rack(-rise*.85,1),opacity:0,visibility:'visible'}
    ],{duration:185});
    flight=card.animate([
      key(0,pose(dx,dy,0,0,0,sx,sy),0),
      key(70,pose(dx,dy+4,0,0,0,sx*.985,sy*.985),0),
      key(150,pose(dx,dy-rise*.55,0,0,0,sx,sy),0),
      key(185,pose(dx,dy-rise*.85,0,0,0,sx,sy)),
      key(325,pose(dx*.68,dy*.66-rise,50,-9,-26,sx+(1-sx)*.30,sy+(1-sy)*.30),1,'ease-in-out'),
      key(520,pose(dx*.12,dy*.12-rise*.32,32,4,14,1.012,1.012),1,easeOut),
      key(713,pose(0,3,1,-1,-1.2,.997,.997),1,'ease-in-out'),
      key(790,pose(0,-1,0,0,.4,1,1)),
      key(duration,pose(0,0,0,0,0,1,1))
    ],{duration});
    flight.onfinish=stopDraw;
    window.flashFoil?.(face,575,115);
  }
  let preparedDish=null, preparedRecord=null, preparedNotes=null, preparationQueued=false;
  function prepareInspector(whileOpen = false){
    const dish=dishes[current];
    if(!dish||(dialog.open&&!whileOpen))return;
    if(preparedDish!==dish){
      fillFoilFace(face,dish);
      $('inspect-title').textContent=$('back-title').textContent=dish.name;
      $('inspect-glaze').textContent = dish.enamelLabel;
      recipe($('inspect-recipe'),dish);recipe($('back-recipe'),dish);
    }
    if(preparedDish!==dish||preparedRecord!==record){
      refreshHistory();
    }
    if(preparedDish!==dish||preparedNotes!==personal){renderInspectNotes();preparedNotes=personal;}
    if(recipeProgress.size){
      if (!whileOpen) recipeProgress.clear();
      for (const step of dialog.querySelectorAll('[data-step]')) {
        step.setAttribute('aria-pressed', String(recipeProgress.has(Number(step.dataset.step))));
      }
    }
    preparedDish=dish;
  }
  window.refreshOpenInspector = () => prepareInspector(true);
  function discardAttempt() {
    if (!attemptSession) return;
    resetAttempt();
    preparedRecord = null;
    if (refreshAfterAttempt) refreshCards(undefined, false, {keepInspectOpen:true});
  }
  function queuePreparation(){
    if(preparationQueued||dialog.open||byId('rack-scene').hasAttribute('data-dealing'))return;
    preparationQueued=true;
    const prepare=()=>{preparationQueued=false;prepareInspector();};
    if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:350});else setTimeout(prepare,0);
  }
  document.addEventListener('gallery-dish-selected',queuePreparation);
  dialog.addEventListener('close',()=>{discardAttempt();queuePreparation();});
  window.openInspector=()=>{
    if(dialog.open||!dishes[current])return;
    prepareInspector();
    const r=homeCover.getBoundingClientRect();
    const rackPose=getComputedStyle(book).transform;
    window.stopRackMotion?.();
    inspectTab('recipe');mobileTab(media.matches?'recipe':'history');
    dialog.classList.toggle('is-drawing',motion());
    closing=false;setFlip(false);dialog.showModal();
    requestAnimationFrame(updateScrollFade);
    const target=pointerBounds=card.getBoundingClientRect();
    if(motion()){
      drawCard(r,target,rackPose);
    }
    if(media.matches)setFlip(true);
    $(media.matches?'mobile-return':'inspect-close').focus({preventScroll:true});
  };
  window.closeInspector=(focus)=>{
    if(!dialog.open||closing)return;
    discardAttempt();
    closing=true;
    // Preserve the current pose even when closing halfway through the opening flight.
    const start=getComputedStyle(card).transform;
    const visible=card.getBoundingClientRect();
    const panel=dialog.querySelector('.inspect-panel');
    if(dialog.classList.contains('is-drawing')){
      const {transform,opacity}=getComputedStyle(panel);
      panel.style.setProperty('--fold-from',transform);
      panel.style.setProperty('--fold-opacity',opacity);
    }
    stopDraw();
    const t=card.getBoundingClientRect(), r=book.getBoundingClientRect();
    const turnFirst=flipped;
    dialog.classList.add('is-returning');
    setFlip(false);aim(0,0,0);
    finishReturn=()=>{
      if(!closing)return;
      if(flight){flight.onfinish=null;flight.cancel();flight=null;}
      if(insertion){insertion.onfinish=null;insertion.cancel();insertion=null;}
      dialog.close();dialog.classList.remove('is-returning');closing=false;finishReturn=null;
      panel.style.removeProperty('--fold-from');panel.style.removeProperty('--fold-opacity');
      resetPose();
      if(focus)homeCover.focus({preventScroll:true});
    };
    if(!motion()||!r.width||!r.height){finishReturn();return;}

    const duration=620;
    const clearance=Math.max(25,r.height*.1);
    const dx=r.left+r.width/2-t.left-t.width/2, dy=r.top+r.height/2-t.top-t.height/2;
    const ox=visible.left+visible.width/2-t.left-t.width/2, oy=visible.top+visible.height/2-t.top-t.height/2;
    const crest=Math.min(102,Math.max(42,Math.hypot(dx-ox,dy-oy)*.25));
    const arrive=.75, touch=.91;
    const launch=turnFirst ? 180/duration : 0;
    const mix=(a,b,t)=>a+(b-a)*t;
    function arc(fraction,height,bank){
      const x=mix(ox,dx,fraction), y=mix(oy,dy,fraction)-height;
      const sx=mix(visible.width,r.width,fraction)/t.width, sy=mix(visible.height,r.height,fraction)/t.height;
      return 'perspective(920px) translate3d('+x+'px,'+y+'px,'+42*bank+'px) '+
        'rotateX('+(-14*bank)+'deg) rotateY('+10*bank+'deg) scale('+sx+','+sy+')';
    }
    const frames=[{transform:start,opacity:1,offset:0}];
    if(turnFirst)frames.push({transform:arc(0,5,0),opacity:1,offset:launch});
    // Sample the arc once. Its lateral velocity reaches zero directly above the slot.
    for(let sample=1;sample<=16;sample++){
      const time=sample/16;
      const travel=time*time*(3-2*time);
      const bank=Math.sin(Math.PI*time);
      const height=mix(turnFirst?5:0,clearance,travel)+bank*crest;
      frames.push({transform:arc(travel,height,bank),opacity:1,offset:mix(launch,arrive,time)});
    }
    frames.push(
      {transform:arc(1,clearance*.55,0),opacity:0,offset:.82},
      {transform:arc(1,-3,0),opacity:0,offset:touch},
      {transform:arc(1,0,0),opacity:0,offset:1}
    );
    // The real #book takes the last few centimetres below the wooden lip.
    flight=card.animate(frames,{duration,fill:'both'});
    insertion=book.animate([
      {transform:'translateY('+-clearance+'px)',opacity:0,offset:0},
      {transform:'translateY('+-clearance+'px)',opacity:0,offset:arrive},
      {transform:'translateY('+(-clearance*.55)+'px)',opacity:1,offset:.82},
      {transform:'translateY(3px)',opacity:1,offset:touch,easing:'cubic-bezier(.18,.8,.34,1)'},
      {transform:'none',opacity:1,offset:1}
    ],{duration,fill:'both'});
    // Start the glaze response on the same document timeline as the physical contact frame.
    window.sweepRack?.(true,duration*touch);
    insertion.onfinish=finishReturn;
  };
  const close=()=>updateOpen(false,true);
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!cancelAttempt())close();});
  dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.matches('.inspect-stage,.inspect-card-area'))close();});
  $('inspect-close').onclick=$('mobile-return').onclick=close;
  $('turn-card').onclick=()=>setFlip(!flipped);
  face.onclick=()=>setFlip(true);
  face.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();setFlip(true);$('turn-card').focus();}};
  $('inspect-back').addEventListener('click',e=>{
    if(!media.matches&&!e.target.closest('button,select,a,input,textarea,label,.attempt-form,.attempt-toolbar,.attempt-photo-drop')&&!window.getSelection()?.toString())setFlip(false);
  });
  dialog.querySelectorAll('[data-inspect-pane]').forEach(b=>b.onclick=()=>inspectTab(b.dataset.inspectPane,true));
  dialog.querySelectorAll('[data-mobile-pane]').forEach(b=>b.onclick=()=>mobileTab(b.dataset.mobilePane,true));
  const forgeCard=$('forge-card');
  forgeCard.addEventListener('pointermove',e=>{if(!motion()||e.pointerType==='touch')return;positionFoil(forgeCard,e);forgeCard.classList.add('is-lit');});
  forgeCard.addEventListener('pointerleave',()=>{forgeCard.classList.remove('is-lit');forgeCard.style.removeProperty('--foil-u');forgeCard.style.removeProperty('--foil-v');});

  /* Codex: immutable journal examples plus locally persisted personal notes. */
  let personal=[],filter='all',editing=null,noteCategory='prep',links=new Set();
  const allNotes=()=>[...notes,...personal];
  const linked=(n)=>dishes.filter(d=>d.noteIds?.includes(n.id)||n.dishIds?.includes(d.id));
  const paths={prep:'<path d="M3 9h18l-2 11H5zM8 9l4-6 4 6M9 12v5m6-5v5"/>',knife:'<path d="m3 21 6-6m-2-2L20 3c2 8-2 13-10 13z"/>',heat:'<path d="M12 2c3 6-1 7 3 10l2-5c7 8 3 15-5 15S1 15 8 8c-1 4 2 6 4 4z"/>',flavor:'<ellipse cx="15" cy="7" rx="4" ry="6" transform="rotate(40 15 7)"/><path d="m12 12-8 9"/>'};
  function badge(category,text){const b=element('span');b.className='badge';b.dataset.category=category;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">'+(paths[category]||'<path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z"/>')+'</svg>';b.append(document.createTextNode(text));return b;}
  const codex = $('notes');
  const reader = $('note-reader');
  const deskBook = $('c2-book');
  const spread = codex.querySelector('.codex-spread');
  const axis = codex.querySelector('.book-axis');
  const hinge = codex.querySelector('.book-hinge-leaf');
  const handoff = codex.querySelector('.book-handoff');
  const openLeaf = 'rotateY(-180deg)', closedLeaf = 'rotateY(0deg)';
  const leftPageView = 'translateX(100%)', rightPageView = 'translateX(0%)';
  const bookEffects = new Set();
  let selectedId, queuedClose = false, afterReturn;
  function bookmark(page) {
    codex.dataset.page = page;
    for (const button of codex.querySelectorAll('[data-bookmark]')) {
      button.setAttribute('aria-pressed', String(button.dataset.bookmark === page));
    }
  }
  for (const button of codex.querySelectorAll('[data-bookmark]')) {
    button.onclick = () => bookmark(button.dataset.bookmark);
  }
  function bookPhase(phase) {
    for (const effect of bookEffects) {
      effect.onfinish = null;
      effect.cancel();
    }
    bookEffects.clear();
    codex.dataset.bookPhase = phase;
    spread.inert = phase !== 'open';
  }
  function bookEffect(node, frames, options, done) {
    const effect = node.animate(frames, {...options, fill:'both'});
    bookEffects.add(effect);
    if (done) effect.onfinish = done;
  }
  function bookOnDesk() {
    bookPhase('closed');
    deskBook.classList.remove('book-away');
    codex.close();
    const callback = afterReturn;
    afterReturn = null; queuedClose = false;
    callback?.();
  }
  function bookOpened() {
    bookPhase('open');
    if (queuedClose) closeBook(afterReturn);
  }
  function swingBook(opening) {
    bookPhase(opening ? 'unfolding' : 'folding');
    const duration = opening ? 460 : 400;
    const easing = 'cubic-bezier(.42,0,.27,1)';
    // On a narrow desk, follow the moving directory until it fills the viewport.
    if (media.matches && codex.dataset.page === 'contents') {
      const pan = opening ? [rightPageView,leftPageView] : [leftPageView,rightPageView];
      bookEffect(axis,pan.map(transform=>({transform})),{duration,easing,id:'codex-page-pan'});
    }
    const poses = opening ? [closedLeaf,openLeaf] : [openLeaf,closedLeaf];
    bookEffect(hinge,poses.map(transform=>({transform})),{
      duration,easing,id:opening ? 'codex-unfold' : 'codex-fold'
    }, opening ? bookOpened : () => flyBook(false, deskBook.getBoundingClientRect()));
  }
  function flyBook(lifting, source) {
    bookPhase(lifting ? 'lifting' : 'returning');
    const target = spread.getBoundingClientRect();
    const duration = lifting ? 300 : 280;
    const dx = source.left - target.left, dy = source.top - target.top;
    const sx = source.width / target.width, sy = source.height / target.height;
    const pose = (x,y,w,h) => 'translate3d('+x+'px,'+y+'px,0) scale('+w+','+h+')';
    const arc = [
      {transform:pose(dx,dy,sx,sy)},
      {transform:pose(dx*.56,dy*.56-Math.min(40,source.height*.19),sx*.56+.44,sy*.56+.44),offset:.44},
      {transform:pose(0,0,1,1)}
    ];
    // Match the photographed silhouette at the contact point. The cloth and pages
    // take over during the lift, before the hinge starts moving.
    const skin = [{opacity:1},{opacity:0,offset:.37},{opacity:0}];
    const caseOpacity = [{opacity:0},{opacity:1,offset:.37},{opacity:1}];
    const options = {duration,direction:lifting ? 'normal' : 'reverse',easing:'cubic-bezier(.25,.52,.38,1)'};
    bookEffect(handoff,skin,options);
    bookEffect(axis,caseOpacity,options);
    bookEffect(spread,arc,{...options,id:lifting ? 'codex-lift' : 'codex-return'},
      lifting ? () => swingBook(true) : bookOnDesk);
  }
  function closeBook(after) {
    if (!codex.open || ['folding','returning'].includes(codex.dataset.bookPhase)) return;
    afterReturn = after;
    if (codex.dataset.bookPhase !== 'open') { queuedClose = true; return; }
    queuedClose = false;
    if (motion()) swingBook(false);
    else bookOnDesk();
  }
  function finishBookMotion() {
    const phase = codex.dataset.bookPhase;
    if (phase === 'lifting' || phase === 'unfolding') bookOpened();
    if (phase === 'folding' || phase === 'returning') bookOnDesk();
  }
  const settleBookIfStill = () => { if (!motion()) finishBookMotion(); };
  new MutationObserver(settleBookIfStill).observe(document.body,{attributes:true,attributeFilter:['class']});
  reduce.addEventListener('change',settleBookIfStill);
  media.addEventListener('change',finishBookMotion);
  function goDish(id) {
    closeBook(() => {
      const idx = dishes.findIndex(d => d.id === id);
      if (idx >= 0) { choose(idx); updateOpen(true,true); }
    });
  }
  const noteLabel = n => categories.find(c => c.id === n.category)?.title || '秘笈';
  function noteButton(label, action, className = 'dish-chip') {
    const button = element('button',label);
    button.type = 'button'; button.className = className; button.onclick = action;
    return button;
  }
  function renderInspectNotes() {
    const rows = allNotes().filter(n => linked(n).some(d => d.id === dishes[current]?.id));
    for (const id of ['inspect-notes','back-notes']) {
      const host = $(id); host.replaceChildren();
      for (const n of rows) {
        const entry = element('details'); entry.className = 'codex-card'; entry.open = true;
        entry.append(element('summary',n.title), element('p',n.text));
        host.append(entry);
      }
      if (!rows.length) host.append(element('p','还没有关联秘笈。可在厨师秘笈中记录心得并关联这道菜。'));
    }
  }
  function renderReader(n) {
    reader.replaceChildren();
    if (!n) { reader.append(element('p','暂无相应条目，可提笔撰记。')); return; }
    reader.append(badge(n.category,noteLabel(n)), element('h3',n.title));
    const body = element('p',n.text); body.className = 'codex-body'; reader.append(body);
    const related = linked(n);
    if (related.length) {
      const tags = element('div'); tags.className = 'note-links';
      tags.append(...related.map(d => noteButton(d.name, () => goDish(d.id))));
      reader.append(element('h4','关联菜品'), tags);
    }
    if (!n.example) {
      const actions = element('div'); actions.className = 'note-links';
      const del = noteButton('删除',async () => {
        if (!del.dataset.confirm) { del.dataset.confirm = '1'; del.textContent = '确认删除'; return; }
        try { await noteWrite('deleteNote',n.id); await refreshNotes(); }
        catch (err) { showNoteError(err.message); }
      });
      actions.append(noteButton('编辑',() => openNote(n)),del); reader.append(actions);
    }
  }
  function selectNote(n) {
    selectedId = n?.id;
    for (const b of $('note-list').children) {
      if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed',String(b.dataset.id === selectedId));
    }
    renderReader(n);
  }
  function renderNotes() {
    const all = allNotes(), term = $('query').value.trim().toLowerCase();
    $('note-count').textContent = all.length + ' 条';
    $('note-filters').replaceChildren(...[{id:'all',title:'全部'},...categories].map(c => {
      const count = c.id === 'all' ? all.length : all.filter(note => note.category === c.id).length;
      const b = noteButton(c.title,() => { filter = c.id; renderNotes(); },'category-filter');
      b.append(element('small', String(count)));
      b.dataset.category = c.id; b.setAttribute('aria-pressed',String(filter === c.id));
      return b;
    }));
    const rows = all.filter(n => (filter === 'all' || n.category === filter) &&
      [n.title,n.text,noteLabel(n),...linked(n).map(d=>d.name)].join(' ').toLowerCase().includes(term));
    $('note-list').replaceChildren(...rows.map(n => {
      const b = noteButton('',() => { finishWriting(); selectNote(n); bookmark('leaf'); },'contents-line');
      b.dataset.id = n.id; b.append(element('small',noteLabel(n)),element('span',n.title));
      return b;
    }));
    $('note-list').scrollTop = 0;
    if (!rows.length) $('note-list').append(element('p','暂无符合条件的秘笈。'));
    selectNote(rows.find(n=>n.id === selectedId) || rows[0]);
  }
  async function refreshNotes() {
    personal = noteApi('noteRecords') ? await cardLibrary.noteRecords() : [];
    renderNotes(); if (dialog.open) renderInspectNotes();
  }
  function finishWriting() {
    $('note-form').hidden = true; reader.hidden = false; $('add-note').hidden = false;
    codex.querySelector('.reading-page .folio-head > span').textContent = '秘笈正页';
  }
  function openNote(n) {
    editing=n||null; noteCategory=n?.category||'prep'; links=new Set(n?.dishIds||[]);
    $('note-title').value=n?.title||''; $('note-text').value=n?.text||''; $('note-error').hidden=true;
    $('note-form').hidden=false; reader.hidden=true; $('add-note').hidden=true; bookmark('leaf');
    codex.querySelector('.reading-page .folio-head > span').textContent = '提笔撰记';
    renderNoteOptions(); $('note-title').focus();
  }
  function renderNoteOptions() {
    $('note-categories').replaceChildren(...categories.map(c => {
      const b = noteButton(c.title,() => {noteCategory=c.id; renderNoteOptions();},'category-filter');
      b.setAttribute('aria-pressed',String(noteCategory===c.id)); return b;
    }));
    $('note-dishes').replaceChildren(...dishes.map(d => {
      const b = noteButton(d.name,() => {
        if (links.has(d.id)) links.delete(d.id); else links.add(d.id);
        b.setAttribute('aria-pressed',String(links.has(d.id)));
      });
      b.setAttribute('aria-pressed',String(links.has(d.id))); return b;
    }));
  }
  function showNoteError(message) {
    $('codex-feedback').textContent=message; $('codex-feedback').hidden=false;
  }
  $('notes-open').onclick = async () => {
    if (codex.open) return;
    const source = deskBook.getBoundingClientRect();
    filter='all'; $('query').value=''; $('codex-feedback').hidden=true;
    finishWriting(); bookmark('contents'); renderNotes();
    bookPhase('lifting'); codex.showModal(); deskBook.classList.add('book-away');
    if (motion() && source.width && source.height) flyBook(true,source);
    else bookOpened();
    try {
      await refreshNotes();
      if (!noteApi('noteRecords')) showNoteError('当前版本仅可读示例秘笈，请刷新页面以恢复个人记录。');
    } catch (err) { showNoteError(err.message); }
  };
  codex.oncancel = event => { event.preventDefault(); closeBook(); };
  codex.addEventListener('click',event => {
    if (event.target.matches('.codex-viewport') && codex.dataset.bookPhase === 'open') closeBook();
  });
  $('close-notes').onclick = () => closeBook();
  $('query').oninput=renderNotes; $('add-note').onclick=()=>openNote(); $('cancel-note').onclick=finishWriting;
  $('note-form').onsubmit = async event => {
    event.preventDefault();
    const title=$('note-title').value.trim(), text=$('note-text').value.trim();
    if (!title || !text) return;
    const id=editing?.id || crypto.randomUUID();
    try {
      await noteWrite('saveNote',{id,title,text,category:noteCategory,dishIds:[...links]});
      selectedId=id; filter='all'; $('query').value=''; await refreshNotes(); finishWriting();
    } catch (err) { $('note-error').textContent=err.message; $('note-error').hidden=false; }
  };
  document.addEventListener('gallery-cards-updated',()=>{refreshNotes().catch(()=>{});});
})();
