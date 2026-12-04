// Shared design storyboard. No native, network-model, microphone, camera or file permissions.
(() => {
  const app=document.querySelector('.gw-app'), hero=document.querySelector('.gw-hero-art');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false, visible=false, heroVisible=false, selected=null;
  const items={
    chat:{kind:'Chat',name:'Harbor study',description:'Example conversation about the harbor.',body:'Owner: Summarize the harbor notes.\nAthena: The example notes describe the tide at dawn.'},
    file:{kind:'File',name:'tides.md',description:'Example admitted file · Markdown',body:'Harbor observations.\nThe tide reaches the eastern steps at dawn.'},
    folder:{kind:'Folder',name:'Atlas',description:'Example admitted folder',body:'Contains the sample tides.md document.'},
    model:{kind:'Model',name:'Local model',description:'Registry selection preview',body:'The installed edition will show its real model catalog and readiness. No model is loaded in this preview.'},
    skill:{kind:'Skill',name:'Summarize',description:'Example skill',body:'A proposed workflow for summarizing admitted text.'},
    tool:{kind:'Tool',name:'File reader',description:'Example read-only tool',body:'The installed app checks scope and Aegis before reading.'},
  };
  const states={
    idle:['Ready','Explore an example object or choose a conversation state.'],
    listening:['Listening','Simulated owner-started voice input.'],
    thinking:['Thinking','Simulated local work.'],
    speaking:['Speaking','Synthetic visual speech envelope · Interrupt anytime.'],
    blocked:['Aegis · Access denied','File · Name withheld. No action was performed.'],
    paused:['Paused','Presence held still.'],
    reduced:['Reduced motion','Still goddess and water. Controls remain available.'],
    selected:['Object selected','An example admitted object is ready to inspect.'],
    reading:['Reading','Opened example object · Presence held still.'],
    review:['Review required','Example proposal only · No change can run here.']
  };
  function sync(){
    const focused=!document.hidden&&document.hasFocus();
    if(hero) hero.dataset.motion=String(focused&&heroVisible&&!reduced.matches&&!paused?'running':'held');
    if(!app)return;
    const held=['paused','reduced','selected','reading','review','blocked'].includes(app.dataset.state);
    app.dataset.motion=focused&&visible&&!reduced.matches&&!paused&&!held&&app.dataset.capture!=='true'?'running':'held';
    const control=document.querySelector('#gw-pause');
    control.disabled=reduced.matches;control.setAttribute('aria-pressed',String(paused||reduced.matches));
    control.textContent=reduced.matches?'Still':paused?'Resume':'Pause';
  }
  window.addEventListener('focus',sync);window.addEventListener('blur',sync);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
  if(hero){new IntersectionObserver(([e])=>{heroVisible=e.isIntersecting;sync()}).observe(hero);const b=document.querySelector('#world-motion-toggle');if(b){b.addEventListener('click',()=>{paused=b.getAttribute('aria-pressed')==='true';sync()})}}
  if(!app){sync();return}
  const $=s=>app.querySelector(s), all=s=>[...app.querySelectorAll(s)];
  const stateTitle=$('#gw-state-title'), stateNote=$('#gw-state-note'), detail=$('#gw-detail'), detailTitle=$('#gw-detail-title'), detailNote=$('#gw-detail-note'), detailBody=$('#gw-detail-body'), open=$('#gw-open'), block=$('#gw-denial'), review=$('#gw-review');
  function renderState(state){
    if(!Object.hasOwn(states,state))return;
    app.dataset.state=state;stateTitle.textContent=states[state][0];stateNote.textContent=states[state][1];
    all('.gw-orb').forEach(b=>b.setAttribute('aria-pressed',String(state==='selected'&&b.dataset.object===selected)));
    block.hidden=state!=='blocked';review.hidden=state!=='review';detail.hidden=['blocked','review'].includes(state);
    if(state==='blocked') {selected=null;detailTitle.textContent='Choose an object';detailNote.textContent='Example workspace';detailBody.hidden=true;open.hidden=true}
    $('#gw-voice').textContent=state==='speaking'?'Interrupt':state==='listening'?'Stop':'Voice in';
    document.querySelectorAll('[data-gw-state]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gwState===state)));
    sync();
  }
  function inspect(id){
    const item=items[id];if(!item)return;
    selected=id;detailTitle.textContent=item.name;detailNote.textContent=item.description;detailBody.textContent=item.body;detailBody.hidden=true;open.hidden=false;open.textContent='Open '+item.kind.toLowerCase();renderState('selected');stateNote.textContent='Example admitted '+item.kind.toLowerCase()+' · '+item.name;
  }
  function reset(){selected=null;detailTitle.textContent='Choose an object';detailNote.textContent='Select a chat, file, folder, model, skill or tool to inspect it.';detailBody.hidden=true;open.hidden=true;renderState('idle')}
  function openItem(){if(!selected||!items[selected])return;let item=items[selected];renderState('reading');detailTitle.textContent=item.name;detailNote.textContent=item.description;detailBody.hidden=false;open.hidden=true;detailBody.focus({preventScroll:true});}
  function edition(value,history=true){
    if(!['windows','mobile','developer'].includes(value))value='windows';
    app.dataset.edition=value;$('#gw-edition').textContent=value==='developer'?'Developer Edition':value==='mobile'?'Android':'Windows';
    $('#gw-model').textContent=value==='mobile'?'Qwen3.5-4B':value==='developer'?'Configured local model':'Qwen4-35B-A3B';
    $('#gw-tier').textContent=value==='windows'?'Default · Not loaded':'Preview · Not loaded';
    document.querySelectorAll('[data-gw-edition]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gwEdition===value)));
    if(history){const url=new URL(location.href);url.searchParams.set('device',value==='windows'?'desktop':value);historyReplace(url)}
    sync()
  }
  function historyReplace(url){try{window.history.replaceState(null,'',url)}catch{}}
  document.querySelectorAll('[data-gw-edition]').forEach(b=>b.addEventListener('click',()=>edition(b.dataset.gwEdition)));
  document.querySelectorAll('[data-gw-state]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.gwState==='idle')reset();else renderState(b.dataset.gwState)}));
  all('[data-object]').forEach(b=>b.addEventListener('click',()=>{if(selected===b.dataset.object&&app.dataset.state==='selected')openItem();else inspect(b.dataset.object)}));
  all('[data-kind-filter]').forEach(b=>b.addEventListener('click',()=>{const filter=b.dataset.kindFilter;all('.gw-orb').forEach(o=>o.hidden=filter!=='all'&&o.dataset.kind!==filter);all('[data-kind-filter]').forEach(f=>f.setAttribute('aria-pressed',String(f===b)));reset()}));
  open.addEventListener('click',openItem);$('#gw-reset').addEventListener('click',reset);$('#gw-denial-close').addEventListener('click',reset);$('#gw-review-close').addEventListener('click',reset);$('#gw-review-request').addEventListener('click',()=>renderState('review'));
  $('#gw-pause').addEventListener('click',()=>{paused=!paused;sync()});
  $('#gw-filters').addEventListener('click',()=>{const open=app.dataset.filters!=='open';app.dataset.filters=open?'open':'closed';$('#gw-filters').setAttribute('aria-expanded',String(open))});
  $('#gw-voice').addEventListener('click',()=>renderState(['speaking','listening'].includes(app.dataset.state)?'idle':'listening'));
  $('#gw-look').addEventListener('click',()=>{renderState('thinking');stateNote.textContent='Snapshot preview only. No camera was accessed.'});
  $('#gw-form').addEventListener('submit',e=>{e.preventDefault();const input=$('#gw-input');if(!input.value.trim())return;const value=input.value.trim().toLowerCase();input.value='';if(/price|cost|how much/.test(value)){renderState('idle');stateNote.textContent='$1.99 one-time at launch, lifetime updates included. Sales are paused.'}else if(/tides|file|harbor/.test(value)){inspect(value.includes('harbor')&&!value.includes('file')?'chat':'file')}else{renderState('speaking');stateNote.textContent='Prepared example response: choose an admitted object to explore the workspace. No model call was made.'}});
  const query=new URL(location.href).searchParams;edition(query.get('device')==='desktop'?'windows':query.get('device')||'windows',false);
  if(query.get('capture')==='1')app.dataset.capture='true';
  if(query.get('mode')==='aegis'||query.get('state')==='blocked')renderState('blocked');else if(query.get('state')==='selected')inspect('file');else if(query.get('state')==='reading'){inspect('file');openItem()}else if(Object.hasOwn(states,query.get('state')))renderState(query.get('state'));else reset();
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe($('.gw-stage'));
  sync();app.dataset.ready='true';
})();
