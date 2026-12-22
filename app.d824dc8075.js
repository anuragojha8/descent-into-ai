/* Descent into AI — an atlas-first study studio.
   One surface: the map is the app. Courses are nodes you unlock by spending skill
   points earned from finished work; chapters are the grind; projects are the special
   stops that carry their own badge and upgrade a course from bronze to gold.
   There are deliberately no deadlines anywhere — only estimated hours. Progress reads
   as loss: it starts at 1 and every finished step takes its share off.

   This file is the UI and nothing else. The rules of the game live in core/, which
   never touches the DOM and never imports back up into here. That direction is the
   whole point of the split: core/ is testable with node --test, this file is not. */

import { createCatalog, ROOT } from './core/catalog.af4cc92dca.js';
import { stepKeys, progressOf, stages, resourceSteps, nextStep, noteKey, isProject as isProjectId } from './core/progress.a337eeb24e.js';
import { createStore, migrate, validState } from './core/state.0ca61fc2c5.js';
import { createEconomy, SP_MODULE, SP_PROJECT } from './core/economy.5760911ce9.js';
import { createLoss, formatLoss } from './core/loss.bfb52b6c5a.js';

import { el as ael, setA } from './render/svg.d4dd07c8fa.js';
import { lerp as alerp, clamp, seededRandom } from './render/math.a7cdc62552.js';
import { createTimeline, denoiseSchedule, easeOut } from './render/fx.ab242197a3.js';
import { ATLAS, ATLAS_RINGS, radialPositions, longestPathTiers, fitPoints, ringPositions,
         entryAnchor as anchorAt, layeredPositions, flowPath, wrapLabel, frameBox, rowPitch, STEPS } from './render/layout.681938c2f8.js';
import { createCamera } from './render/camera.2c0d83bd10.js';
import { COLORS, courseVisual, entryVisual, stepVisual, edgeVisual,
         NOISE_CUTOFF, NOISE_OCTAVES } from './render/theme.7bdd78d097.js';

/* built once in boot(), after data.json lands */
let CAT=null, STORE=null, ECON=null, LOSS=null, DATA=null;
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(s){const e=document.getElementById('toast');e.textContent=s;e.hidden=false;
  clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>e.hidden=true,4500)}

/* every tickable step of an entry; order and names are unchanged from v1 so no tick moves */

/* ---- bridge ----------------------------------------------------------------
   The names the UI below already used, now backed by core/. Every line here is a
   rename rather than logic: the logic moved, and this is what stops the move from
   turning into a thousand-line diff. ------------------------------------------ */
const keys=stepKeys;
const progress=d=>ECON.progressOf(d);
const eLoss=d=>formatLoss(LOSS.entryLoss(d));
const isDone=d=>ECON.isDone(d);
/* the UI passes entries, core takes ids — one of the two had to bend, and it is
   cleaner for core to be strict than for the UI to spell out .id forty times */
const isProject=d=>isProjectId(typeof d==='string'?d:(d&&d.id));
const item=id=>STORE.item(id);
const noteOf=(id,key)=>STORE.noteOf(id,key);
const setNote=(id,key,v)=>STORE.setNote(id,key,v);
const isTicked=(id,key)=>STORE.isChecked(id,key);
const labelOf=s=>s.kind==='resource'?s.text:CAT.labelOf(s.text);
const nextStepOf=d=>nextStep(d,STORE.checkedOf(d.id));
/* every step of a chapter is worth the same, so this is what any one of them takes off */
const stepLoss=d=>(1/keys(d).length).toFixed(3);
const all=()=>CAT.entries;
const byId=id=>CAT.byId(id);
const courseById=id=>CAT.course(id);
const modulesOf=c=>CAT.modulesOf(c);
const projectsOf=c=>CAT.projectsOf(c);
const entriesOf=c=>CAT.entriesOf(c);
const coreOf=c=>CAT.coreOf(c);
const spEarned=()=>ECON.spEarned();
const spFree=()=>ECON.spFree();
const isUnlocked=c=>ECON.isUnlocked(c);
const isBronze=c=>ECON.isBronze(c);
const isGold=c=>ECON.isGold(c);
const preMet=c=>ECON.preMet(c);
const canAfford=c=>ECON.canAfford(c);
const courseState=c=>ECON.courseState(c);
const courseProgress=c=>ECON.courseProgress(c);
const goalCourse=()=>ECON.goalCourse();
const hoursToReach=c=>ECON.hoursToReach(c);
const nextUp=()=>ECON.nextUp();
const pathTo=c=>ECON.pathTo(c);
const buyable=()=>ECON.buyable();
const badgesEarned=()=>ECON.badgesEarned();
const finalsEarned=()=>ECON.finalsEarned();
/* core decides whether the purchase is legal; the toast is a UI concern */
function unlockCourse(id){
  const c=ECON.unlockCourse(id);
  if(!c)return false;
  toast(c.cost?`Unlocked ${c.id} ${c.short} for ${c.cost} SP.`:`Unlocked ${c.id} ${c.short}.`);
  return true;
}

/* ---------------------------------------------------------------------------
   Shell and routing. #map · #c/<course> · #c/<course>/<entry>
--------------------------------------------------------------------------- */
function route(){
  const bits=location.hash.replace(/^#/,'').split('/').filter(Boolean);
  if(bits[0]==='c'&&bits[1])return {course:bits[1],entry:bits[2]||null};
  return {course:null,entry:null};
}
const hrefCourse=id=>`#c/${id}`;
const hrefEntry=(cid,eid)=>`#c/${cid}/${eid}`;
/* an entry can belong to only one course, so its home is unambiguous */
const courseOf=id=>CAT.courseOf(id);

/* the entry the address names, if it really belongs to the course the address names */
function openEntry(){
  const r=route(),c=r.course&&courseById(r.course),d=r.entry&&byId(r.entry);
  return c&&d&&courseOf(d.id)===c?d:null;
}

const APP='Descent into AI';
function shell(){
  document.getElementById('app').innerHTML=`
  <header class="top">
    <a class="brand" href="#map" title="Gradient descent, but it's you: your loss starts at 1 and falls to 0 as you learn">
      <svg class="logo" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 3.5C5 14 9 16 15 16"/><circle cx="16" cy="16" r="2.6"/></svg><span>${APP}</span></a>
    <button id="find" class="ghost" title="Find a module or project (press /)">Find<span class="kbd">/</span></button>
    <div class="spread"></div>
    <div class="spbox" id="spbox"></div>
    <label class="goal">Goal
      <select id="goalpick" aria-label="Goal course">${DATA.courses.map(c=>
        `<option value="${esc(c.id)}">${esc(c.id)} · ${esc(c.short)}</option>`).join('')}</select></label>
    <div class="menuwrap">
      <button id="menu" class="ghost" aria-haspopup="true" aria-expanded="false" title="More">⋯</button>
      <div class="menu" id="menupop" hidden>
        <button id="install" hidden>Install app</button>
        <button id="export">Export progress ↗</button>
        <button id="import">Restore backup</button>
        <input type="file" accept="application/json,.json" id="importfile" hidden>
        <p class="muted">Saved in this browser only. Export occasionally.</p>
      </div>
    </div>
  </header>
  <main class="stage" id="astage" aria-label="Course atlas">
    <svg id="asvg"><defs id="adefs"></defs>
      <g id="afar"></g><g id="anear"></g>
      <g id="adata"><g id="arings"></g><g id="aedges"></g><g id="anodes"></g><g id="adetail"></g><g id="afx" pointer-events="none"></g></g>
    </svg>
    <div class="chead" id="chead" hidden></div>
    <p class="ahint" id="ahint"></p>
    <p class="pathnote" id="pathnote" role="status" hidden></p>
    <div class="weights" id="weights"></div>
    <div class="pop" id="popover" hidden></div>
    <div class="finder" id="finder" hidden>
      <input type="search" id="findinput" placeholder="Find a module or project…" aria-label="Find">
      <div id="findlist"></div>
    </div>
  </main>
  <footer class="abar" id="abar"></footer>`;
  document.getElementById('goalpick').value=goalCourse().id;
  wireShell();
  wirePips();
  wireEntryBar();
}

function paintTop(){
  const free=spFree();
  document.getElementById('spbox').innerHTML=
    `<span class="spnum ${free>0?'on':''}">◆ ${free}</span><small>SP free · ${spEarned()} earned</small>`;
}

function paintBar(){
  const open=openEntry();
  document.getElementById('abar').classList.toggle('mod',!!open);
  if(open)return paintEntryBar(open);
  const totalH=all().reduce((n,d)=>n+d.hours,0);
  let earnedH=0;all().forEach(d=>earnedH+=d.hours*progress(d).pct/100);
  const n=nextUp(),buys=buyable(),goal=goalCourse();
  const finals=finalsEarned().length,badges=badgesEarned().length;
  const next=n?`<a class="arec" href="${hrefEntry(n.c.id,n.d.id)}"><strong>${esc(n.d.title)}</strong></a>
      <small>${isProject(n.d)?'★ project · ':''}<span class="num">${n.d.hours}</span> h · ${n.started?'in progress':'not started'} · ${esc(n.c.id)} ${esc(n.c.short)}</small>`
    : buys.length?`<strong>Nothing open to work on.</strong><small>Unlock a course to continue.</small>`
    : `<strong>Everything here is finished.</strong><small>All ${all().length} entries complete.</small>`;
  let spCell;
  if(DATA.courses.every(isUnlocked))
    spCell=`<strong class="hz">◆ ${spFree()} SP</strong><small>Every course is unlocked.</small>`;
  else if(!buys.length){
    /* nothing buyable is almost never "nothing left" — it means a prerequisite is
       still unmastered, so name the course actually standing in the way */
    const block=ECON.blockedBy();
    spCell=`<strong class="hz">◆ ${spFree()} SP</strong><small>${block.length
      ?`Nothing to buy yet — master ${block.map(id=>esc(id)).join(' or ')} to open more.`
      :'Nothing available yet.'}</small>`;
  }
  else{
    const cheap=buys[0],afford=buys.filter(canAfford);
    spCell=afford.length
      ? `<strong class="hz on">◆ ${spFree()} SP — ${afford.length} to unlock</strong>
         <small>${afford.map(c=>`<a href="${hrefCourse(c.id)}">${esc(c.id)} (${c.cost})</a>`).join(' · ')}</small>`
      : `<strong class="hz">◆ ${spFree()} SP</strong>
         <small>${esc(cheap.id)} ${esc(cheap.short)} costs ${cheap.cost} — ${cheap.cost-spFree()} more to earn.</small>`;
  }
  const total=LOSS.totalLoss();
  document.getElementById('abar').innerHTML=`
   <div class="acell aloss"><span class="k" title="How much is left to learn: 1 is all of it, 0 is none">Loss</span>
     <div class="lossrow"><strong class="hz" id="lossnum">${formatLoss(total,4)}</strong>${lossCurve()}</div>
     <small id="lossnote">${lossNote(earnedH,totalH)}</small></div>
   <div class="acell anext"><span class="k">Next up</span>${next}</div>
   <div class="acell"><span class="k">Skill points</span>${spCell}</div>
   <div class="acell aplan"><span class="k">Plan</span>${planPips(n)}
     <small id="plannote">${courseMastered(goal)?`Goal ${esc(goal.id)} is mastered.`:`<span class="num">${hoursToReach(goal)}</span> h left to ${esc(goal.id)} ${esc(goal.short)}`}
       · <span class="num">${finals}</span> mastered · <span class="num">${badges}</span> badge${badges===1?'':'s'}</small></div>`;
  countLoss(total,4,'all');
  wireLossCurve();
}

/* Inside a module the bar is about that module: its own curve, its next step, and the
   things to study from. Resources live here and not on the canvas, so the graph gets the
   height; they are the same tickable steps they always were. */
function paintEntryBar(d){
  const c=courseOf(d.id),p=progress(d),loss=LOSS.entryLoss(d),s=nextStepOf(d),res=resourceSteps(d);
  const left=Math.round(d.hours*loss),on=isUnlocked(c),then=s?null:nextUp();
  const next=s?`<button class="arec${on?'':' off'}" id="nextstep"><strong>${esc(labelOf(s))}</strong> <span aria-hidden="true">▸</span></button>
      <small>${on?`${esc(stepKind(d,s))} · <span class="num">loss −${stepLoss(d)}</span> when done`
        :`${esc(c.id)} is locked. You can study ahead; opening it costs ${c.cost} SP.`}</small>`
    :`<strong class="hz fin">Converged</strong><small>${then?`Next up: <a href="${hrefEntry(then.c.id,then.d.id)}">${esc(then.d.title)}</a>`:'Nothing left open to work on.'}</small>`;
  document.getElementById('abar').innerHTML=`
   <div class="acell aloss"><span class="k" title="How much of this is left: 1 is all of it, 0 is none">${isProject(d)?'Project':'Module'} loss</span>
     <div class="lossrow"><strong class="hz" id="lossnum">${formatLoss(loss)}</strong>${lossCurve([d],3)}</div>
     <small id="lossnote"><span class="num">${p.done}/${p.total}</span> steps · about <span class="num">${left}</span> of <span class="num">${d.hours}</span> h left</small></div>
   <div class="acell anext"><span class="k">Next step</span>${next}</div>
   <div class="acell ares"><span class="k">Resources</span><div class="chips" id="chips">${res.map(r=>{
     const done=isTicked(d.id,r.key),now=on&&s&&s.key===r.key;
     return `<span class="rchip${done?' done':now?' next':''}"><button data-entry="${esc(d.id)}" data-step="${esc(r.key)}"
       aria-label="${esc(r.text)}${done?', done':''}: tick or add a note"><i></i><span>${esc(r.text)}</span>${noteOf(d.id,r.key)?' <b>✎</b>':''}</button><a
       href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(r.text)}">↗</a></span>`}).join('')
     }<button class="rmore" id="rmore" hidden></button></div></div>`;
  countLoss(loss,3,d.id);
  wireLossCurve(3);
  fitChips();
}
/* Two rows of chips; whatever does not fit goes behind a button that lists everything. */
function fitChips(){
  const box=document.getElementById('chips'),more=document.getElementById('rmore');if(!box)return;
  const chips=[...box.querySelectorAll('.rchip')];
  chips.forEach(e=>{e.hidden=false});more.hidden=true;
  const rows=()=>new Set([...box.children].filter(e=>!e.hidden).map(e=>e.offsetTop)).size;
  let shown=chips.length;
  while(shown>0&&rows()>2){chips[--shown].hidden=true;more.hidden=false;more.textContent=`+${chips.length-shown} more`}
}
function wireEntryBar(){
  const bar=document.getElementById('abar');
  bar.addEventListener('click',e=>{
    const d=openEntry();if(!d)return;
    if(e.target.closest('#nextstep')){
      const s=nextStepOf(d),g=s&&stepElement(d.id,s.key);
      if(g)popPinOpen({kind:'leaf',id:d.id,course:d.course,step:s},g);return}
    const more=e.target.closest('#rmore');
    if(more){popPinOpen({kind:'library',id:d.id,course:d.course},more);return}
    const chip=e.target.closest('.rchip button');
    if(chip){const s=resourceSteps(d).find(r=>r.key===chip.dataset.step);
      popPinOpen({kind:'leaf',id:d.id,course:d.course,step:s},chip)}
  });
}
/* where a step is drawn: on the canvas, or as a chip, or — hidden for want of room — as
   the button that stands in for it */
function stepElement(id,key){
  const el=document.querySelector(`.snode[data-entry="${id}"][data-step="${key||'pre'}"],.rchip button[data-entry="${id}"][data-step="${key}"]`);
  return el&&el.closest('.rchip[hidden]')?document.getElementById('rmore'):el;
}

/* The strip across the top of a course or a module: where you are, and the ways out. It
   is HTML rather than part of the drawing so that it stays put and stays readable while
   the graph under it is panned and zoomed. */
function paintHead(){
  const el=document.getElementById('chead'),c=aFocus&&courseById(aFocus);
  el.hidden=!c;if(!c){el.innerHTML='';return}
  const d=aEntry&&byId(aEntry);
  if(d){
    const p=progress(d),prj=isProject(d),sibs=entriesOf(c),i=sibs.indexOf(d);
    const step=(j,arrow,word)=>{const s=sibs[j];return s
      ?`<a class="hbtn" href="${hrefEntry(c.id,s.id)}" title="${esc(s.title)}" aria-label="${word}: ${esc(s.title)}">${arrow}</a>`
      :`<span class="hbtn off" aria-hidden="true">${arrow}</span>`};
    el.innerHTML=`<a class="hback" href="${hrefCourse(c.id)}">← <span>${esc(c.id)} ${esc(c.short)}</span></a>
      <div class="htext"><h1>${esc(d.title)}</h1>
        <p><span class="${prj?'gold':''}">${prj?'◆ Project':'Module'} ${d.num}</span> · ${d.hours} estimated hours · <span class="num">loss ${eLoss(d)} · ${p.done}/${p.total}</span> steps${prj?` · badge ${esc(d.badge)}`:''}</p></div>
      <nav class="hnav" aria-label="Other entries in this course">${step(i-1,'‹','Previous')}<span class="num">${i+1}/${sibs.length}</span>${step(i+1,'›','Next')}</nav>`;
    return;
  }
  const pr=courseProgress(c),opens=CAT.opens(c);
  el.innerHTML=`<a class="hback" href="#map">← <span>Map</span></a>
    <div class="htext"><h1>${esc(c.id)} · ${esc(c.title)}</h1>
      <p><span class="num">loss ${formatLoss(LOSS.courseLoss(c))} · ${pr.done}/${pr.total} · ${Math.round(pr.earned)}/${pr.hours} h</span> · ${esc(courseState(c))} · maps to ${esc(c.maps)}</p></div>
    ${opens.length?`<nav class="hopens" aria-label="Courses this one opens"><span class="k">Opens</span>${opens.map(o=>{
      const also=o.pre.filter(x=>x!==c.id);
      return `<a class="ochip" href="${hrefCourse(o.id)}" title="${esc(o.title)}">${esc(o.id)} <span>${esc(o.short)}</span>${also.length?`<small>with ${esc(also.join(', '))}</small>`:''}</a>`}).join('')}</nav>`:''}`;
}

/* One pip per entry, grouped by course in catalog order: the whole plan at a glance.
   A shortcut for the pointer only — the finder and the map already reach every entry from
   the keyboard, and forty-one extra tab stops would bury the rest of the bar. */
function planPips(next){
  const done=all().filter(isDone).length;
  return `<div class="pips" id="pips" role="img" aria-label="${done} of ${all().length} modules and projects finished">${
    DATA.courses.map(c=>`<span class="pipset">${entriesOf(c).map(d=>{
      const st=next&&next.d.id===d.id?'next':satState(c,d);
      return `<a tabindex="-1" class="pip ${isDone(d)?'done':st}${isProject(d)?' prj':''}" data-id="${esc(d.id)}" href="${hrefEntry(c.id,d.id)}"><i></i></a>`;
    }).join('')}</span>`).join('')}</div>`;
}
/* the note under the pips names whichever one is under the pointer */
function wirePips(){
  const bar=document.getElementById('abar');
  /* kept on the note itself: the bar is rebuilt on every change, and text remembered from
     before a rebuild must not be put back after it */
  const restore=()=>{const n=document.getElementById('plannote');if(n&&n.__rest!=null){n.innerHTML=n.__rest;n.__rest=null}};
  bar.addEventListener('pointerover',e=>{
    const pip=e.target.closest('.pip'),n=document.getElementById('plannote');
    if(!pip){restore();return}
    if(n.__rest==null)n.__rest=n.innerHTML;
    const d=byId(pip.dataset.id),c=courseOf(d.id);
    n.innerHTML=`<span class="num">${esc(c.id)}</span> ${isProject(d)?'◆ ':''}${esc(d.title)} · <span class="num">loss ${eLoss(d)}</span>`;
  });
  bar.addEventListener('pointerleave',restore);
}

/* ---- weights: the skills training has left you with ----
   On the atlas only. Inside a course its own title and master skill already say this. */
let weightsSeen=null;
function paintWeights(){
  const el=document.getElementById('weights'),got=finalsEarned(),badges=badgesEarned();
  const ids=new Set(got.map(c=>c.id));
  el.innerHTML=`<span class="wk">Weights <span class="theta">θ</span></span>${got.length?got.map(c=>
      `<a class="wchip${isGold(c)?' gold':''}${weightsSeen&&!weightsSeen.has(c.id)?' fresh':''}" href="${hrefCourse(c.id)}"
        title="${esc(c.id)} ${esc(c.short)}: ${esc(c.finalNote)}">${isGold(c)?'★★':'★'} ${esc(c.final)}</a>`).join('')
    :'<span class="wnone">untrained</span>'}${badges.length?
      `<span class="wchip gold" title="${esc(badges.map(d=>d.badge).join(', '))}">◆ ${badges.length} badge${badges.length===1?'':'s'}</span>`:''}`;
  el.hidden=!!aFocus;
  if(!aFocus)weightsSeen=ids;                       // "new" until it has been seen on the map
}

/* ---- the loss curve in the bar ----
   Real history only: one step down per dated tick, flat where nothing was finished. The
   vertical axis is fitted to the range covered so far, as training plots are, with a
   floor so that a single early tick does not read as a cliff. */
const CW=220,CH=34;
let curveData=null;
const lossNote=(h,total)=>`<span class="num">${Math.round(h)}</span> of <span class="num">${total}</span> estimated hours · <span class="num">${all().filter(isDone).length}/${all().length}</span> entries`;
function lossCurve(entries,digits=4){
  const c=LOSS.curve(entries),pts=c.points,now=Date.now();
  const lo=Math.min(c.current,c.start-.01),span=c.start-lo||1;
  const t0=pts.length?pts[0].t:now,dur=Math.max(1,now-t0);
  const X=v=>8+(CW-16)*clamp((v-t0)/dur,0,1),Y=v=>5+(CH-10)*(c.start-v)/span;
  let d=`M2 ${Y(c.start).toFixed(1)}`;
  pts.forEach(p=>{d+=` H${X(p.t).toFixed(1)} V${Y(p.loss).toFixed(1)}`});
  d+=` H${CW-6}`;
  const ey=Y(pts.length?pts[pts.length-1].loss:c.start).toFixed(1);
  curveData={pts,start:c.start,t0,dur};
  return `<svg class="losscurve${pts.length?'':' flat'}" id="losscurve" viewBox="0 0 ${CW} ${CH}" role="img"
    aria-label="Loss history: from ${formatLoss(c.start,digits)} to ${formatLoss(c.current,digits)} over ${pts.length} dated steps">
    <path class="fillp" d="${d} V${CH} H2 Z"/><path class="linep" d="${d}"/><line id="losscross" y1="0" y2="${CH}" hidden/>
    <circle cx="${CW-6}" cy="${ey}" r="4"/></svg>`;
}
function wireLossCurve(digits=4){
  const el=document.getElementById('losscurve'),note=document.getElementById('lossnote');
  if(!el||!curveData.pts.length)return;
  const rest=note.innerHTML,cross=el.querySelector('#losscross');
  el.addEventListener('pointermove',e=>{
    const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*CW;
    const at=curveData.t0+curveData.dur*clamp((x-8)/(CW-16),0,1);
    const hit=curveData.pts.filter(p=>p.t<=at).pop();
    cross.setAttribute('x1',x);cross.setAttribute('x2',x);cross.removeAttribute('hidden');
    note.innerHTML=`<span class="num">${formatLoss(hit?hit.loss:curveData.start,digits)}</span> on ${new Date(at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}`;
  });
  el.addEventListener('pointerleave',()=>{cross.setAttribute('hidden','');note.innerHTML=rest});
}
/* the number falls to its new value rather than jumping, so a tick is seen to do something */
let lossShown=null,lossFx=null,lossScope=null;
function countLoss(to,digits,scope){
  if(lossFx){lossFx.cancel();lossFx=null}
  /* a different subject is a different number, not a fall from the last one */
  if(scope!==lossScope){lossScope=scope;lossShown=null}
  const from=lossShown,put=v=>{lossShown=v;const e=document.getElementById('lossnum');if(e)e.textContent=formatLoss(v,digits)};
  if(from===null||from===to||AREDUCED){put(to);return}
  lossFx=FX.add({duration:900,update:p=>put(alerp(from,to,easeOut(p))),end:()=>{put(to);lossFx=null}});
  wake();
}
const courseMastered=c=>isBronze(c);

/* one render entry point: the atlas is built once and then only re-aimed */
let built=false;
function render(){
  if(!DATA)return;
  const r=route();
  if(!built){shell();atlasBuild();built=true}
  paintTop();atlasPaint();paintBar();wake();
  const c=r.course?courseById(r.course):null,entry=openEntry();
  atlasFocus(c?c.id:null,entry?entry.id:null);
  document.title=entry?`${entry.title} · ${APP}`:c?`${c.id} ${c.short} · ${APP}`:APP;
}

/* ---------------------------------------------------------------------------
   The atlas canvas. Built once; afterwards only re-aimed and repainted.
   Radial — tier is distance from the root — projected onto an ellipse so the map
   fills a laptop instead of letterboxing a square into a 2:1 frame.
--------------------------------------------------------------------------- */
const A_RX=ATLAS.RX, A_RY=ATLAS.RY;
const A_RINGS=ATLAS_RINGS;
const ACOL=COLORS;
const AREDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const arnd=seededRandom(42);
const AORB=ATLAS.ORBIT, AHUB=ATLAS.HUB, ADRX=ATLAS.DETAIL_RX, ADRY=ATLAS.DETAIL_RY;
/* filled once per build from the pure layout; axy keeps its old shape so the
   drawing code below reads the same as it did */
let APOS=new Map();
function axy(id){const p=APOS.get(id);return p?[p.x,p.y]:[0,0]}
const entryState=d=>isDone(d)?'done':progress(d).done>0?'active':'ready';
const satState=(c,d)=>isUnlocked(c)?entryState(d):'locked';

/* a course's dust, and the radius of the ring it locks into: outside the progress ring,
   inside the orbiting entries */
const DUST=56, DUST_RING=62;
const N={};
/* layer and edge handles, resolved once: getElementById and querySelectorAll in a
   60fps loop are pure waste, and the edge list never changes after the build */
const L={far:null,near:null,data:null,edges:[]};
let stage,svg,aFocus=null,aEntry=null,aHover=null,aRaf=null;
const camera=createCamera();
const FX=createTimeline();
/* User units per screen pixel at the framing the camera is heading for. Text sizes and the
   offsets between lines are multiplied by it, which is what keeps labels at a readable
   pixel size on the wide atlas and inside a chapter alike. */
let aU=1;
function setUnits(view,max){
  aU=clamp(view.w/(stage.clientWidth||1400),.8,max);
  stage.style.setProperty('--u',aU.toFixed(3));
}
const aPtr={x:0,y:0},aPar={x:0,y:0};
const aPress={down:false,p:null};

const aspectOf=()=>(stage.clientWidth||1400)/(stage.clientHeight||700);
function baseView(){
  return fitPoints([...APOS.values()],{aspect:aspectOf(),pad:{x:190,top:125,bottom:200}});
}
/* the atlas labels only ever show at the atlas framing, so they are laid out for it */
const atlasU=()=>clamp(baseView().w/(stage.clientWidth||1400),.8,2.2);
function atlasBuild(){
  stage=document.getElementById('astage');svg=document.getElementById('asvg');
  L.edges.length=0;
  /* tier comes from the prerequisite graph; the override table still wins where it has
     an entry, so the hand-tuned map is unchanged and a new course places itself */
  const ids=DATA.courses.map(c=>c.id);
  APOS=radialPositions(ids,{tiers:longestPathTiers(ids,
    DATA.courses.flatMap(c=>c.pre.map(p=>({from:p,to:c.id}))))});
  document.getElementById('adefs').innerHTML=
    `<filter id="aglow" x="-90%" y="-90%" width="280%" height="280%"><feGaussianBlur stdDeviation="6" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
    /* two octaves, not four: at the size these clouds are drawn the extra two are
       invisible and cost more than everything else on the canvas put together */
    +DATA.courses.map(c=>`<filter id="anz_${c.id}" x="-70%" y="-70%" width="240%" height="240%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="${NOISE_OCTAVES}" seed="${7+ +c.id%13}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0"/></filter>`).join('')
    +`<radialGradient id="agD"><stop offset="0%" stop-color="${ACOL.bronze}" stop-opacity=".2"/><stop offset="72%" stop-color="${ACOL.bronze}" stop-opacity=".04"/><stop offset="100%" stop-color="${ACOL.bronze}" stop-opacity="0"/></radialGradient>
      <radialGradient id="agG"><stop offset="0%" stop-color="${ACOL.gold}" stop-opacity=".26"/><stop offset="72%" stop-color="${ACOL.gold}" stop-opacity=".05"/><stop offset="100%" stop-color="${ACOL.gold}" stop-opacity="0"/></radialGradient>
      <radialGradient id="agR"><stop offset="0%" stop-color="${ACOL.open}" stop-opacity=".15"/><stop offset="100%" stop-color="${ACOL.open}" stop-opacity="0"/></radialGradient>
      <radialGradient id="agA"><stop offset="0%" stop-color="${ACOL.available}" stop-opacity=".16"/><stop offset="100%" stop-color="${ACOL.available}" stop-opacity="0"/></radialGradient>
      <radialGradient id="agL"><stop offset="0%" stop-color="${ACOL.locked}" stop-opacity=".2"/><stop offset="100%" stop-color="${ACOL.locked}" stop-opacity="0"/></radialGradient>`;

  const v0=baseView(),far=document.getElementById('afar'),near=document.getElementById('anear');
  far.innerHTML='';near.innerHTML='';
  for(let i=0;i<200;i++)far.appendChild(ael('circle',{cx:v0.x-200+arnd()*(v0.w+400),cy:v0.y-200+arnd()*(v0.h+400),
    r:1+arnd()*.8,fill:'#2b3850',opacity:(.1+arnd()*.13).toFixed(2)}));
  for(let i=0;i<100;i++)near.appendChild(ael('circle',{cx:v0.x-200+arnd()*(v0.w+400),cy:v0.y-200+arnd()*(v0.h+400),
    r:1.3+arnd()*1.1,fill:'#4f5f80',opacity:(.13+arnd()*.18).toFixed(2)}));

  const rings=document.getElementById('arings'),edges=document.getElementById('aedges'),nodes=document.getElementById('anodes');
  rings.innerHTML='';edges.innerHTML='';nodes.innerHTML='';
  /* faint tier arcs centred on the root — this is what makes the radial reading legible */
  A_RINGS.forEach((r,i)=>{const a0=-64*Math.PI/180,a1=64*Math.PI/180;
    rings.appendChild(ael('path',{d:`M${A_RX*r*Math.cos(a0)} ${A_RY*r*Math.sin(a0)} A${A_RX*r} ${A_RY*r} 0 0 1 ${A_RX*r*Math.cos(a1)} ${A_RY*r*Math.sin(a1)}`,
      fill:'none',stroke:'#1d2735','stroke-width':i%2?1:1.6,opacity:.7}))});

  DATA.courses.forEach(c=>{
    const[cx,cy]=axy(c.id),grp=ael('g'),halo=ael('circle',{cx,cy,r:140});
    grp.appendChild(halo);const pts=[];
    for(let i=0;i<DUST;i++){
      const a=arnd()*6.283,r=Math.sqrt(-2*Math.log(arnd()||1e-6));
      const p=ael('rect',{width:2.6,height:2.6});p.__u=[Math.cos(a)*r,Math.sin(a)*r];
      const ra=(i+.5)/DUST*6.2832-1.5708;p.__r=[Math.cos(ra),Math.sin(ra)];
      grp.appendChild(p);pts.push(p);
    }
    rings.appendChild(grp);
    N[c.id]={cx,cy,cloud:grp,halo,pts,hover:0,spread:0,spreadT:0,noise:0,noiseT:0,settle:0,settleT:0,dustO:.4,ov:null,dim:1,dirty:true};
  });
  DATA.courses.forEach(c=>c.pre.forEach(a=>{
    if(!courseById(a))return;
    const[x1,y1]=axy(a),[x2,y2]=axy(c.id),mx=(x1+x2)/2,my=(y1+y2)/2,nx=-(y2-y1)*.13,ny=(x2-x1)*.13;
    const p=ael('path',{d:`M${x1} ${y1} Q${mx+nx} ${my+ny} ${x2} ${y2}`,fill:'none','stroke-width':1.8});
    p.__e=[a,c.id];edges.appendChild(p);L.edges.push(p);
    p.__bp=ael('path',{d:p.getAttribute('d'),fill:'none',stroke:ACOL.next,'stroke-width':3.4,'stroke-linecap':'round',
      pathLength:1,'stroke-dasharray':'1 1','stroke-dashoffset':-1,opacity:0});
    p.__k=0;edges.appendChild(p.__bp);
  }));

  DATA.courses.forEach(c=>{
    const[cx,cy]=axy(c.id),n=N[c.id];
    const g=ael('g',{class:'cnode'}),scaler=ael('g'),core=ael('g',{filter:`url(#anz_${c.id})`});
    n.sats=[];
    const es=entriesOf(c),k=Math.max(es.length,1);
    es.forEach((d,i)=>{
      const a=(i/k)*6.283-1.5708;
      const line=ael('line',{'stroke-width':1.3,opacity:.45});
      /* projects are the special stops, so they are diamonds, never dots */
      const dot=isProject(d)?ael('rect',{width:19,height:19,'stroke-width':2.2})
                            :ael('circle',{r:9.5,'stroke-width':2.2});
      core.appendChild(line);core.appendChild(dot);
      n.sats.push({d,a,line,dot,ring:null});
    });
    const ring=ael('circle',{cx,cy,r:AHUB+10,fill:'none','stroke-width':3.4,'stroke-opacity':.38,transform:`rotate(-90 ${cx} ${cy})`});
    const hub=ael('circle',{cx,cy,r:AHUB,'stroke-width':2.2});
    const num=ael('text',{x:cx,y:cy+7,class:'cnum'});num.textContent=c.id;
    /* the hub body is denoised; the NUMBER and the PROGRESS RING are not — they are an
       identifier and a quantity, and a displacement filter only makes them look broken */
    core.appendChild(hub);
    scaler.appendChild(core);scaler.appendChild(ring);scaler.appendChild(num);g.appendChild(scaler);
    const labG=ael('g'),lab=ael('text',{x:cx,class:'clabel'}),sub=ael('text',{x:cx,class:'csub'}),tag=ael('text',{x:cx,class:'ctag'});
    lab.textContent=c.short;labG.appendChild(lab);labG.appendChild(sub);labG.appendChild(tag);g.appendChild(labG);
    /* Re-parent on pointerenter only, never mid-press: an element moved between mousedown
       and mouseup loses its click entirely, and re-parenting on hover without the lastChild
       guard is an endless leave/enter loop. Selection runs off pointerup, not click. */
    const cspec={kind:'course',id:c.id,course:c.id};
    const raise=()=>{aHover=c.id;const par=g.parentNode;if(par&&par.lastChild!==g&&!aPress.down)par.appendChild(g);
      pathShow(c.id);
      if(!aEntry)popHover(cspec,n.hub)};
    g.addEventListener('pointerenter',raise);
    g.addEventListener('focus',()=>{aHover=c.id;pathShow(c.id);if(!aEntry)popHover(cspec,n.hub)});
    g.addEventListener('pointerleave',()=>{if(aHover===c.id){aHover=null;pathHide()}popUnhover(cspec)});
    g.addEventListener('blur',()=>{if(aHover===c.id){aHover=null;pathHide()}popUnhover(cspec)});
    g.addEventListener('pointerdown',()=>{if(aPress.p)aPress.p.nav=hrefCourse(c.id)});
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();location.hash=hrefCourse(c.id)}});
    g.setAttribute('tabindex','0');g.setAttribute('role','button');
    g.setAttribute('aria-label',`${c.id} ${c.title}`);
    nodes.appendChild(g);
    const fx=document.getElementById('anz_'+c.id);
    Object.assign(n,{g,scaler,labG,core,hub,ring,num,lab,sub,tag,
      nzT:fx&&fx.children[0],nzD:fx&&fx.children[1],nzB:fx&&fx.children[2]});
  });
  L.far=document.getElementById('afar');L.near=document.getElementById('anear');
  L.data=document.getElementById('adata');
  camera.reset(baseView());setUnits(baseView(),2.2);
  atlasWire();
  aRaf=requestAnimationFrame(atlasTick);
}

function atlasPaint(){
  const n0=nextUp();
  DATA.courses.forEach(c=>{
    const n=N[c.id],st=courseState(c),pr=courseProgress(c);
    const v=courseVisual(st,pr.frac),col=v.color;
    n.state=st;
    n.spreadT=v.spread; n.noiseT=v.noise; n.settleT=v.settled*DUST; n.dustO=v.dustOpacity; n.dirty=true;
    n.halo.setAttribute('fill',`url(#${v.halo})`);
    n.halo.setAttribute('r',v.haloRadius);
    n.pts.forEach(p=>{p.setAttribute('fill',v.dustFill);
      p.setAttribute('rx',v.dustRound)});
    n.hub.setAttribute('fill',v.hubFill);
    n.hub.setAttribute('stroke',col);
    n.hub.setAttribute('filter',v.glow?'url(#aglow)':null);
    n.num.setAttribute('fill',v.numberFill);
    n.ring.setAttribute('stroke',col);
    n.ring.setAttribute('stroke-dasharray',
      (st!=='bronze'&&st!=='gold'&&pr.total)?`${2*Math.PI*(AHUB+10)*(pr.done/pr.total)} 999`:'0 999');
    n.sats.forEach(s=>{
      const ms=satState(c,s.d),sx=n.cx+AORB*Math.cos(s.a),sy=n.cy+AORB*Math.sin(s.a);
      const ev=entryVisual(ms,isProject(s.d)),col2=ev.color;
      s.line.setAttribute('x1',n.cx);s.line.setAttribute('y1',n.cy);
      s.line.setAttribute('x2',sx);s.line.setAttribute('y2',sy);
      s.line.setAttribute('stroke',ms==='locked'?ACOL.locked:col);
      if(isProject(s.d)){
        const w=ms==='done'?22:19;
        s.dot.setAttribute('width',w);s.dot.setAttribute('height',w);
        s.dot.setAttribute('x',sx-w/2);s.dot.setAttribute('y',sy-w/2);
        s.dot.setAttribute('transform',`rotate(45 ${sx} ${sy})`);
      }else{
        s.dot.setAttribute('cx',sx);s.dot.setAttribute('cy',sy);
        s.dot.setAttribute('r',ms==='done'?11.5:9.5);
      }
      s.dot.setAttribute('fill',ev.fill);
      s.dot.setAttribute('stroke',col2);
      s.dot.setAttribute('filter',ev.glow?'url(#aglow)':null);
      s.isNext = !!n0 && s.d.id===n0.d.id;
    });
    const has=n.sats.length;
    const ly=n.cy+(has?96:58)+15*atlasU();
    n.lab.setAttribute('y',ly);
    n.lab.setAttribute('fill',st==='locked'?'#8d9ab0':'#ecede9');
    n.sub.setAttribute('y',ly+17*atlasU());
    n.sub.textContent =
      st==='gold'?`★★ gold · ${c.final}`
      : st==='bronze'?(c.projects.length?`mastered · ${pr.done}/${pr.total} with projects`:`mastered · ${c.final}`)
      : st==='locked'?`locked · needs ${c.pre.join(' + ')}`
      : st==='available'?`${c.cost} SP to unlock`
      : `loss ${formatLoss(LOSS.courseLoss(c))} · ${pr.done}/${pr.total} done`;
    n.sub.setAttribute('fill',st==='available'?ACOL.available:'#8795ab');
    n.tag.setAttribute('y',ly+34*atlasU());
    n.tag.setAttribute('fill',st==='gold'?ACOL.gold:ACOL.bronze);
    n.tag.textContent = st==='gold'?'★★ '+c.final : st==='bronze'?'★ '+c.final : '';
  });
  L.edges.forEach(p=>{
    const[a,b]=p.__e,ca=courseById(a),cb=courseById(b);
    const mast=!!(ca&&isBronze(ca)), lit=!!(cb&&courseState(cb)!=='locked');
    const ev=edgeVisual('requires',{lit,mastered:mast});
    p.setAttribute('stroke',ev.stroke);
    p.__lit=lit;p.setAttribute('stroke-width',ev.width);
  });
}

/* ---- focus: the map zooms, it never opens a second screen ----
   Three depths on one canvas: the atlas of courses, one course and its entries,
   and one entry broken into the steps it is actually made of. ---- */
/* where an entry sits on its course's ring — the step graph grows from that point,
   so diving in continues the gesture instead of cutting to a new screen */
function entryAnchor(c,eid){
  const n=N[c.id];if(!n)return[0,0];
  const es=entriesOf(c),i=es.findIndex(d=>d.id===eid);
  if(i<0)return[n.cx,n.cy];
  const a=anchorAt(i,es.length,{cx:n.cx,cy:n.cy});
  return[a.x,a.y];
}
/* Screen pixels the canvas cannot use: the strip above it and the hint line below. */
const INSET={top:66,bottom:40};
const screenOf=()=>({w:stage.clientWidth||1400,h:stage.clientHeight||700});
/* The whole step graph, computed by the pure layout and reused for both the drawing and
   the camera. HEAD is room for the stage names over the top row, FOOT for the label under
   the last one, SIDE for half a label at either end. */
const HEAD=66,FOOT=62,SIDE=118;
function sgLayout(d,ax,ay){
  const st=stages(d),s=screenOf(),slots=st.reduce((n,g)=>n+(g.items.length>STEPS.MAX_ROWS?2:1),0);
  const u=Math.max(1,((slots-1)*STEPS.COL_W+2*SIDE)/s.w);
  return layeredPositions(st,{anchor:{x:ax,y:ay},rowHeight:rowPitch(st,(s.h-INSET.top-INSET.bottom)*Math.min(u,1.5)-HEAD-FOOT)});
}
/* ---- backprop: what stands between you and a course ----
   Asking about a course on the atlas lights every line it depends on, running backward from
   the course to where you start, and fades the rest. Lines out of courses you have already
   mastered stay teal: that part of the path is behind you. */
let aPath=null;
function pathShow(id){
  if(aFocus||(aPath&&aPath.id===id))return;
  const c=courseById(id),p=c&&pathTo(c);
  if(!p||!(p.modules+p.projects)){pathHide();return}
  const back=new Map([[id,0]]),queue=[id];            // steps back from the course to each ancestor
  while(queue.length){const q=courseById(queue.shift());
    q.pre.forEach(a=>{if(!back.has(a)){back.set(a,back.get(q.id)+1);queue.push(a)}})}
  aPath={id,ids:p.ids,back,t0:performance.now()};
  const parts=[[p.modules,'module'],[p.projects,'project']].filter(([k])=>k).map(([k,w])=>`${k} ${w}${k===1?'':'s'}`);
  const el=document.getElementById('pathnote');
  el.innerHTML=`<b>backprop → ${esc(id)}</b> ${parts.join(' · ')} · ${p.hours} h to converge`;
  el.hidden=false;stage.classList.add('pathing');wake();
}
function pathHide(){
  if(!aPath)return;
  aPath=null;document.getElementById('pathnote').hidden=true;stage.classList.remove('pathing');wake();
}
function atlasFocus(id,eid){
  eid=eid||null;
  wake();
  if(aFocus===id&&aEntry===eid){atlasDetail();paintWeights();return}
  aFocus=id;aEntry=eid;
  if(id&&!N[id])aFocus=null;
  aimFocus();
  pathHide();
  popClose(true);
  atlasDetail();
  paintWeights();
  if(!aEntry)playMastery();
}
/* point the camera at whatever is focused; also re-run when the window changes size */
function aimFocus(){
  const W=stage.clientWidth||1400,n=aFocus&&N[aFocus];
  if(!n){aEntry=null;const v=baseView();camera.aim(v);setUnits(v,2.2);return}
  const c=courseById(aFocus),d=aEntry&&byId(aEntry);
  if(!d){
    aEntry=null;
    const top=n.cy-ADRY-34,h=2*ADRY+(isUnlocked(c)?236:270);
    const v=frameBox({x:n.cx-630,y:top,w:1260,h},screenOf(),{inset:INSET});
    camera.aim(v);setUnits(v,1.7);return;
  }
  const[ax,ay]=entryAnchor(c,d.id),L=sgLayout(d,ax,ay),b=L.box;
  const full={x:b.x0-SIDE,y:b.top-HEAD,w:b.w+2*SIDE,h:b.h+HEAD+FOOT};
  let v=frameBox(full,screenOf(),{inset:INSET,minU:.8});
  /* a window too narrow to show the chapter legibly gets part of it, starting from the
     first unfinished step, and pans for the rest */
  const most=Math.max(W*1.5,520);
  if(v.w>most){
    const u=most/W,sh=screenOf().h*u,s=nextStepOf(d);
    const at=s&&L.columns.flatMap(col=>col.items).find(p=>p.item.key===s.key);
    const x=clamp(at?at.x:ax,full.x+most/2,full.x+full.w-most/2);
    v={x:x-most/2,y:ay-sh/2-(INSET.top-INSET.bottom)*u/2,w:most,h:sh};
  }
  camera.aim(v);setUnits(v,1.5);
}
function atlasDetail(){
  paintHead();
  const d=document.getElementById('adetail');d.innerHTML='';
  const hint=document.getElementById('ahint');
  hint.textContent=aEntry?'hover a step to preview · click to pin it · esc or click away to go back'
                  :aFocus?'esc or click away to zoom out · click an entry to open it'
                         :'drag to pan · scroll to zoom · click a course';
  /* inside an entry the course layer is noise, so it steps aside rather than
     cluttering the sub-graph it sits behind */
  const nodes=document.getElementById('anodes'),rings=document.getElementById('arings');
  nodes.setAttribute('opacity',aEntry?0:1);
  /* pointer-events too, not just opacity: an invisible hub still swallows hover,
     and the step under it would silently stop responding */
  nodes.setAttribute('pointer-events',aEntry?'none':'auto');
  rings.setAttribute('opacity',aEntry?.12:1);
  /* prerequisite lines describe the atlas; inside a chapter they only cut across it */
  document.getElementById('aedges').setAttribute('opacity',aEntry?0:1);
  if(!aFocus)return;
  const c=courseById(aFocus);if(!c)return;
  if(aEntry){const dd=byId(aEntry);if(dd){entryDetail(c,dd,d);return}}
  const n=N[aFocus],st=courseState(c),cx=n.cx,cy=n.cy;
  const es=entriesOf(c),k=Math.max(es.length,1),upNext=nextUp();
  es.forEach((entry,i)=>{
    const a=(i/k)*6.283-1.5708,sx=cx+ADRX*Math.cos(a),sy=cy+ADRY*Math.sin(a);
    const right=Math.cos(a)>=-0.08,ms=satState(c,entry),pc=progress(entry).pct,ev=entryVisual(ms,isProject(entry)),isNext=!!upNext&&upNext.d.id===entry.id,col=isNext?ACOL.next:ev.color;
    d.appendChild(ael('line',{x1:cx+Math.cos(a)*(AHUB+22),y1:cy+Math.sin(a)*(AHUB+22),
      x2:sx-Math.cos(a)*14,y2:sy-Math.sin(a)*14,stroke:col,'stroke-width':1.2,opacity:.5}));
    const g=ael('g',{class:'dlink',tabindex:'0',role:'button'});
    g.setAttribute('aria-label',`${entry.title}, ${pc}% complete`);
    if(isProject(entry)){
      const w=ms==='done'?20:17;
      g.appendChild(ael('rect',{x:sx-w/2,y:sy-w/2,width:w,height:w,transform:`rotate(45 ${sx} ${sy})`,
        fill:ev.fill,stroke:col,'stroke-width':2}));
    } else g.appendChild(ael('circle',{cx:sx,cy:sy,r:ms==='done'?9:7,fill:ev.fill,stroke:col,'stroke-width':2}));
    if(isNext)g.appendChild(ael('circle',{cx:sx,cy:sy,r:15,fill:'none',stroke:ACOL.next,'stroke-width':2.4}));
    const t=ael('text',{x:sx+(right?18:-18),y:sy+4,class:'dMod'+(ms==='locked'?' off':''),'text-anchor':right?'start':'end'});
    t.textContent=(isProject(entry)?'◆ ':'')+entry.title;g.appendChild(t);
    const hh=ael('text',{x:sx+(right?18:-18),y:sy+4+16*aU,class:'dH','text-anchor':right?'start':'end'});
    mixed(hh,`${entry.hours} h · loss ${eLoss(entry)}`,isProject(entry)?` · badge ${entry.badge}`:'');
    g.appendChild(hh);
    const href=hrefEntry(c.id,entry.id);
    const spec={kind:'entry',id:entry.id,course:c.id};
    g.addEventListener('pointerenter',()=>popHover(spec,g));
    g.addEventListener('pointerleave',()=>popUnhover(spec));
    g.addEventListener('focus',()=>popHover(spec,g));
    g.addEventListener('blur',()=>popUnhover(spec));
    g.addEventListener('pointerdown',()=>{if(aPress.p)aPress.p.nav=href});
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();location.hash=href}});
    d.appendChild(g);
  });
  let yy=cy+ADRY+92;
  if(st==='available'||st==='locked'){
    const can=st==='available'&&canAfford(c);
    const bt=ael('text',{x:cx,y:yy,class:'dUnlock'+(can?' on':''),'text-anchor':'middle'});
    bt.textContent = st==='locked' ? `locked — master ${c.pre.join(' and ')} first`
      : can ? `◆ hold to unlock · ${c.cost} SP` : `◆ ${c.cost} SP needed — you have ${spFree()}`;
    if(can){bt.setAttribute('tabindex','0');bt.setAttribute('role','button');
      bt.setAttribute('aria-label',`Unlock ${c.id} for ${c.cost} SP`);
      bt.addEventListener('pointerdown',e=>{e.stopPropagation();if(aPress.p){aPress.p.hold=true;holdStart(c)}});
      /* detail 0 is a click no pointer made — a screen reader's — which cannot be held */
      bt.addEventListener('click',e=>{if(e.detail===0)doUnlock(c)});
      bt.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();doUnlock(c)}});}
    d.appendChild(bt);yy+=34;
  }
  const pt=ael('text',{x:cx,y:yy,class:'dPerkT','text-anchor':'middle'});
  pt.textContent = st==='gold'?'★★ gold — master skill and every project'
    : st==='bronze'?'★ master skill earned' : 'master skill — not yet';
  pt.setAttribute('fill',st==='gold'?ACOL.gold:st==='bronze'?ACOL.bronze:'#8795ab');
  d.appendChild(pt);
  const pp=ael('text',{x:cx,y:yy+22,class:'dPerk','text-anchor':'middle'});
  pp.textContent=`${c.final}. ${c.finalNote}`;d.appendChild(pp);
  if(c.projects.length){
    const gp=ael('text',{x:cx,y:yy+44,class:'dH','text-anchor':'middle'});
    const got=projectsOf(c).filter(isDone).length;
    gp.textContent=st==='gold'?`All ${c.projects.length} project badges collected.`
      :`${got}/${c.projects.length} project badges — collect them all for gold.`;
    d.appendChild(gp);yy+=22;
  }
}

/* ---------------------------------------------------------------------------
   One entry, opened out into the steps it is made of. The checklist does not
   live in a panel any more — this graph IS the checklist.
--------------------------------------------------------------------------- */
/* SVG text with its measurements set in mono and its prose left alone */
function mixed(node,num,prose){
  const a=ael('tspan',{class:'num'});a.textContent=num;node.appendChild(a);
  if(prose){const b=ael('tspan');b.textContent=prose;node.appendChild(b)}
}
const SG_SHORT=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1).replace(/[\s,;:.]+$/,'')+'…':s};

function stepNode(layer,d,s,x,y,next=false){
  const ticked=isTicked(d.id,s.key),has=!!noteOf(d.id,noteKey(s));
  const sv=stepVisual(s.kind,{ticked,tickable:!!s.key,next}),col=sv.color,shape=sv.shape;
  const g=ael('g',{class:'snode',tabindex:'0',role:s.key?'checkbox':'button',
    'aria-checked':s.key?(ticked?'true':'false'):null,
    'aria-label':`${s.kind}: ${SG_SHORT(s.text,80)}`});
  let mark;
  if(shape==='diamond'){const w=ticked?21:18;
    mark=ael('rect',{x:x-w/2,y:y-w/2,width:w,height:w,transform:`rotate(45 ${x} ${y})`,
      fill:sv.fill,stroke:col,'stroke-width':2.2});}
  else if(shape==='square'){const w=ticked?17:14;
    mark=ael('rect',{x:x-w/2,y:y-w/2,width:w,height:w,rx:2,
      fill:sv.fill,stroke:col,'stroke-width':2});}
  else mark=ael('circle',{cx:x,cy:y,r:ticked?11:8.5,fill:sv.fill,stroke:col,
    'stroke-width':2.2,'stroke-dasharray':sv.dashed?'3 3':null});
  if(sv.glow)mark.setAttribute('filter','url(#aglow)');
  g.appendChild(mark);
  if(ticked){const tick=ael('path',{d:`M${x-4.6} ${y} l3.2 3.4 l6-7`,fill:'none',stroke:'#0b111a','stroke-width':2.2,
    'stroke-linecap':'round','stroke-linejoin':'round'});g.appendChild(tick)}
  /* as many characters as the column really holds at this size, so neighbours never touch */
  const t=ael('text',{x,y:y+16+13*aU,class:'sLab'+(ticked?' done':''),'text-anchor':'middle'});
  wrapLabel(labelOf(s),Math.floor((STEPS.COL_W-22)/(12*aU*.53)),2).forEach((line,i)=>{
    const sp=ael('tspan',{x,dy:i?15*aU:0});sp.textContent=line;t.appendChild(sp)});
  g.appendChild(t);
  /* a step carrying a note says so on the map; otherwise the note is invisible
     until you happen to open the right popover again */
  if(has){const nb=ael('text',{x:x+15,y:y-11,class:'sNote'});nb.textContent='✎';g.appendChild(nb)}
  /* the sub-graph is rebuilt whenever a tick lands, which destroys the node a pinned
     popover is anchored to; these two attributes are how it finds its node again */
  g.setAttribute('data-entry',d.id);
  g.setAttribute('data-step',s.key||'pre');
  const spec={kind:'leaf',id:d.id,course:d.course,step:s};
  g.addEventListener('pointerenter',()=>popHover(spec,g));
  g.addEventListener('pointerleave',()=>popUnhover(spec));
  g.addEventListener('focus',()=>popHover(spec,g));
  g.addEventListener('blur',()=>popUnhover(spec));
  g.addEventListener('pointerdown',e=>{e.stopPropagation();if(aPress.p)aPress.p.pin={spec,el:g}});
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();popPinOpen(spec,g)}});
  layer.appendChild(g);
  return g;
}

/* where each step of the open chapter was drawn, and the line leading out of it */
const SPOS=new Map();
function entryDetail(c,d,layer){
  const[ax,ay]=entryAnchor(c,d.id),st=stages(d);
  const LAY=sgLayout(d,ax,ay),b=LAY.box;
  SPOS.clear();
  /* amber only where work counts right now */
  const now=isUnlocked(c)?nextStepOf(d):null,nextKey=now&&now.key;

  /* edges first so every node draws over them */
  LAY.junctions.forEach((J,i)=>{
    layer.appendChild(ael('circle',{cx:J.x,cy:J.y,r:3.4,fill:'#54688c'}));
    const draw=(pt,col)=>{
      const lit=!pt.item.key||isTicked(d.id,pt.item.key);
      const fv=edgeVisual('flows',{lit}),dPath=flowPath(pt,col,J);
      layer.appendChild(ael('path',{d:dPath,fill:'none',
        stroke:fv.stroke,'stroke-width':fv.width,opacity:fv.opacity}));
      return dPath;
    };
    LAY.columns[i].items.forEach(pt=>SPOS.set(pt.item.key||'pre',{x:pt.x,y:pt.y,out:draw(pt,LAY.columns[i]),end:J}));
    LAY.columns[i+1].items.forEach(pt=>draw(pt,LAY.columns[i+1]));
  });
  LAY.columns[LAY.columns.length-1].items.forEach(pt=>SPOS.set(pt.item.key,{x:pt.x,y:pt.y}));
  SPOS.junctions=LAY.junctions;

  LAY.columns.forEach(col=>{
    const hd=ael('text',{x:col.x,y:b.top-42,class:'sHead','text-anchor':'middle'});
    hd.textContent=col.stage.label.toUpperCase();layer.appendChild(hd);
    col.items.forEach(pt=>stepNode(layer,d,pt.item,pt.x,pt.y,!!pt.item.key&&pt.item.key===nextKey));
  });

}

/* ---------------------------------------------------------------------------
   The popover. Details are inline on the canvas, never in a panel: on hover it
   is a read-only preview, and on click it pins and becomes the thing you tick
   and write notes in. A pinned popover is dismissed by clicking outside it.
--------------------------------------------------------------------------- */
let popSpec=null,popEl=null,popAnchorEl=null,popPinned=false,popTimer=null,popNoteTimer=null;
const popSame=(a,b)=>!!a&&!!b&&a.kind===b.kind&&a.id===b.id
  &&((a.step&&a.step.key)||null)===((b.step&&b.step.key)||null);

/* Hover is a preview and pin is a workspace. A hover popover deliberately shows no
   checkbox and no textarea: it is not interactive (it cannot be — the pointer is
   still on the node), and offering controls you cannot reach is worse than a hint. */
const stepKind=(d,s)=>({pre:'Prerequisite check',topic:'Study topic',reading:'Reading',
  coding:'Coding exercise',written:'Written exercise',milestone:'Checkpoint',
  gate:isProject(d)?'Correctness check':'Mastery test',resource:s.rkind||'Resource'}[s.kind]||'Step');
function popBody(spec,pinned){
  const note=k=>pinned
    ? `<textarea id="popnote" placeholder="Notes on this step…" aria-label="Notes on this step">${esc(noteOf(spec.id,k))}</textarea>`
    : (noteOf(spec.id,k)?`<p class="popnoted">✎ ${esc(SG_SHORT(noteOf(spec.id,k),90))}</p>`:'');
  if(spec.kind==='leaf'){
    const d=byId(spec.id),s=spec.step,ticked=isTicked(d.id,s.key),name=labelOf(s);
    return `<div class="poptag">${esc(stepKind(d,s))}${ticked?' · done':''}</div>
      ${name!==s.text?`<h3>${esc(name)}</h3>`:''}
      <p class="popbody">${esc(s.text)}</p>
      ${s.url&&pinned?`<p class="poplink"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a></p>`:''}
      ${pinned?(s.key?`<label class="poptick"><input type="checkbox" id="poptick" ${ticked?'checked':''}>
          <span>${ticked?'Done':'Mark done'}</span><em class="num">loss −${stepLoss(d)}</em></label>`
        :`<p class="popmuted">Self-assessed. This step carries no tick — it was never part of the count.</p>`):''}
      ${note(noteKey(s))}
      <p class="popfoot">${pinned?`${esc(d.title)} · ${esc(spec.course||'')}`
        :`${s.key&&!ticked?`<span class="num">loss −${stepLoss(d)}</span> when done · `:''}click to ${s.key?'tick it or ':''}write a note`}</p>`;
  }
  if(spec.kind==='library'){
    const d=byId(spec.id);
    return `<div class="poptag">Resources</div><h3>${esc(d.title)}</h3><div class="poplib">${resourceSteps(d).map(r=>
      `<div class="${isTicked(d.id,r.key)?'done':''}"><button data-step="${esc(r.key)}"><i></i>${esc(r.text)}</button>
        <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(r.text)}">↗</a></div>`).join('')}</div>
      <p class="popfoot">Pick one to tick it or write a note.</p>`;
  }
  if(spec.kind==='entry'){
    const d=byId(spec.id),p=progress(d),prj=isProject(d);
    return `<div class="poptag">${prj?'◆ Project':'Module'} ${d.num} · ${d.hours} h</div>
      <h3>${esc(d.title)}</h3>
      <p class="popbody">${esc(d.description)}</p>
      <div class="arail"><i style="width:${p.pct}%"></i></div>
      <p class="popfoot"><span class="num">loss ${eLoss(d)} · ${p.done}/${p.total}</span> steps${prj?` · badge ${esc(d.badge)}`:''}</p>
      ${note('_')}
      <p class="popfoot">${pinned?`<a href="${hrefEntry(spec.course,d.id)}">Open the step graph →</a>`:'click to open its step graph'}</p>`;
  }
  const c=courseById(spec.id),stt=courseState(c),pr=courseProgress(c);
  return `<div class="poptag">${esc(c.id)} · ${esc(stt)}</div>
    <h3>${esc(c.title)}</h3>
    <p class="popbody">${esc(c.finalNote)}</p>
    <div class="arail"><i style="width:${Math.round(pr.frac*100)}%"></i></div>
    <p class="popfoot"><span class="num">loss ${formatLoss(LOSS.courseLoss(c))} · ${pr.done}/${pr.total} · ${Math.round(pr.earned)}/${pr.hours} h</span> · maps to ${esc(c.maps)}</p>
    ${stt==='available'?`<p class="popfoot">${canAfford(c)?`Costs ${c.cost} SP — you have ${spFree()}.`:`Costs ${c.cost} SP — ${c.cost-spFree()} more to earn.`}</p>`:''}
    ${stt==='locked'?`<p class="popfoot">Needs ${esc(c.pre.join(' and '))} mastered first.</p>`:''}`;
}

function popReanchor(){
  if(!popSpec||(popAnchorEl&&popAnchorEl.isConnected))return;
  if(popSpec.kind==='leaf'){
    const g=stepElement(popSpec.id,popSpec.step.key);
    if(g){popAnchorEl=g;return}
  }
  if(popSpec.kind==='library'){const m=document.getElementById('rmore');if(m){popAnchorEl=m;return}}
  popClose(true);                       // its node is genuinely gone; do not float
}
/* A course preview opens on whichever side hides the least of the path it is about.
   Decided once per preview: re-deciding while the camera or a hover spring is moving
   would make it hop from side to side. */
let popSide=null;
function clearestSide(r,s,w,h){
  const v=camera.view,X=x=>(x-v.x)/v.w*s.width,Y=y=>(y-v.y)/v.h*s.height;
  const pts=[...aPath.ids].filter(id=>id!==aPath.id).map(id=>[X(N[id].cx),Y(N[id].cy),4]);
  L.edges.forEach(p=>{if(!aPath.ids.has(p.__e[0])||!aPath.ids.has(p.__e[1]))return;
    const len=p.getTotalLength();
    for(let i=1;i<8;i++){const q=p.getPointAtLength(len*i/8);pts.push([X(q.x),Y(q.y),1])}});
  const cx=r.left-s.left+r.width/2,cy=r.top-s.top+r.height/2;
  const at={right:[r.right-s.left+48,cy-h/2],above:[cx-w/2,r.top-s.top-h-44],
    below:[cx-w/2,r.bottom-s.top+44],left:[r.left-s.left-48-w,cy-h/2]};
  let best=null,least=Infinity;
  for(const[side,[x0,y0]]of Object.entries(at)){
    const x=clamp(x0,8,Math.max(8,s.width-w-8)),y=clamp(y0,8,Math.max(8,s.height-h-8));
    /* being pushed back over the course itself is worse than hiding any of the path */
    const own=cx>x-r.width/2&&cx<x+w+r.width/2&&cy>y-r.height/2&&cy<y+h+r.height/2;
    const cost=(own?100:0)+pts.reduce((n,[px,py,k])=>n+(px>x-20&&px<x+w+20&&py>y-20&&py<y+h+20?k:0),0);
    if(cost<least){least=cost;best=side}
  }
  return best;
}
function popPlace(){
  popReanchor();
  if(!popEl||!popAnchorEl||!popAnchorEl.isConnected)return;
  const r=popAnchorEl.getBoundingClientRect(),s=stage.getBoundingClientRect();
  const w=popEl.offsetWidth||300,h=popEl.offsetHeight||160;
  let x=r.left-s.left+r.width/2-w/2;
  let y=r.top-s.top-h-16;
  if(y<8)y=r.bottom-s.top+16;                       // no room above: go below
  if(popSpec.kind==='course'&&aPath){
    if(!popSide)popSide=clearestSide(r,s,w,h);
    [x,y]=popSide==='right'?[r.right-s.left+48,r.top-s.top+r.height/2-h/2]
      :popSide==='left'?[r.left-s.left-48-w,r.top-s.top+r.height/2-h/2]
      :popSide==='above'?[x,r.top-s.top-h-44]:[x,r.bottom-s.top+44];
  }
  x=Math.max(8,Math.min(x,s.width-w-8));
  y=Math.max(8,Math.min(y,s.height-h-8));
  popEl.style.left=Math.round(x)+'px';popEl.style.top=Math.round(y)+'px';
}
function popRender(spec,anchorEl,pinned){
  popEl=document.getElementById('popover');if(!popEl)return;
  popSpec=spec;popAnchorEl=anchorEl;popPinned=pinned;popSide=null;
  popEl.className='pop'+(pinned?' pinned':'')+(spec.kind==='leaf'?' leaf':'');
  popEl.hidden=false;
  popEl.innerHTML=popBody(spec,pinned)+(pinned?'<button class="popx" id="popx" aria-label="Close">✕</button>':'');
  popPlace();
  if(!pinned)return;
  const x=popEl.querySelector('#popx');if(x)x.addEventListener('click',()=>popClose(true));
  popEl.querySelectorAll('.poplib button').forEach(b=>b.addEventListener('click',()=>{
    const s=resourceSteps(byId(spec.id)).find(r=>r.key===b.dataset.step);
    popPinOpen({kind:'leaf',id:spec.id,course:spec.course,step:s},popAnchorEl)}));
  const note=popEl.querySelector('#popnote');
  if(note)note.addEventListener('input',()=>{
    clearTimeout(popNoteTimer);
    popNoteTimer=setTimeout(()=>{
      setNote(spec.id,spec.kind==='leaf'?noteKey(spec.step):'_',note.value);
      /* the ✎ marker and nothing else: a full repaint here would steal the cursor */
      if(aEntry){atlasDetail();paintBar();popPlace()}
    },420);
  });
  const tick=popEl.querySelector('#poptick');
  if(tick)tick.addEventListener('change',()=>{
    const d=byId(spec.id),c=courseById(spec.course),was={loss:LOSS.entryLoss(d),done:isDone(d),state:courseState(c)};
    STORE.setChecked(spec.id,spec.step.key,tick.checked);
    const lab=popEl.querySelector('.poptick span');if(lab)lab.textContent=tick.checked?'Done':'Mark done';
    /* ticking changes the economy, so everything outside the popover repaints */
    paintTop();atlasPaint();paintBar();wake();atlasDetail();popPlace();
    if(tick.checked)celebrateStep(c,d,spec.step,was);
  });
}
function popHover(spec,anchorEl){
  if(popPinned)return;                              // a pinned popover owns the space
  clearTimeout(popTimer);
  popTimer=setTimeout(()=>popRender(spec,anchorEl,false),90);
}
function popUnhover(spec){
  if(popPinned)return;
  clearTimeout(popTimer);
  if(popSame(popSpec,spec))popTimer=setTimeout(()=>{if(!popPinned)popClose(false)},140);
}
function popPinOpen(spec,anchorEl){clearTimeout(popTimer);popRender(spec,anchorEl,true)}
function popClose(force){
  if(popPinned&&!force)return;
  clearTimeout(popTimer);clearTimeout(popNoteTimer);
  if(popNoteTimer&&popSpec&&popEl){const n=popEl.querySelector('#popnote');
    if(n)setNote(popSpec.id,popSpec.kind==='leaf'?noteKey(popSpec.step):'_',n.value)}
  popSpec=null;popAnchorEl=null;popPinned=false;
  const el=document.getElementById('popover');if(el){el.hidden=true;el.innerHTML=''}
}

/* ---------------------------------------------------------------------------
   Moments. Each one shows work turning into signal, and each is optional: progress is
   already saved and painted before any of these run, so skipping them loses nothing.
--------------------------------------------------------------------------- */
const fxLayer=()=>document.getElementById('afx');
function ripple(x,y,{color,from=10,to=52,duration=700,delay=0,width=2.4}){
  if(AREDUCED)return;
  const c=ael('circle',{cx:x,cy:y,r:from,fill:'none',stroke:color,'stroke-width':width,opacity:0});
  fxLayer().appendChild(c);
  FX.add({delay,duration,end:()=>c.remove(),update:p=>{
    c.setAttribute('r',alerp(from,to,easeOut(p)).toFixed(1));c.setAttribute('opacity',(.9*(1-p)).toFixed(2))}});
}
/* a point of light running along a line, with the stretch behind it lit */
function travel(d,{color,duration=650,delay=0,width=3,end}){
  if(AREDUCED){if(end)end();return}
  const path=ael('path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':'round',opacity:0});
  const dot=ael('circle',{r:5,fill:color,opacity:0,filter:'url(#aglow)'});
  fxLayer().appendChild(path);fxLayer().appendChild(dot);
  const len=path.getTotalLength(),tail=Math.min(90,len*.6);
  FX.add({delay,duration,end:()=>{path.remove();dot.remove();if(end)end()},update:p=>{
    const at=len*easeOut(p),q=path.getPointAtLength(at),seg=Math.min(at,tail);
    path.setAttribute('stroke-dasharray',`${seg.toFixed(1)} ${len+tail}`);
    path.setAttribute('stroke-dashoffset',(seg-at).toFixed(1));path.setAttribute('opacity',.8);
    dot.setAttribute('cx',q.x);dot.setAttribute('cy',q.y);dot.setAttribute('opacity',1)}});
}
function floatText(x,y,text,color){
  if(AREDUCED)return;
  const t=ael('text',{x,y,class:'fxLoss',fill:color,opacity:0});t.textContent=text;fxLayer().appendChild(t);
  FX.add({duration:1700,end:()=>t.remove(),update:p=>{
    t.setAttribute('x',x+10*easeOut(p));t.setAttribute('opacity',(p<.12?p/.12:p>.6?(1-p)/.4:1).toFixed(2))}});
}

/* courses mastered from inside a chapter, waiting for the map to be visible */
const mastery=new Map();
function celebrateStep(c,d,step,was){
  const s=SPOS.get(step.key),st=courseState(c),color=ACOL.done;
  if(s){
    ripple(s.x,s.y,{color});
    floatText(s.x+20,s.y+4*aU,`loss −${(was.loss-LOSS.entryLoss(d)).toFixed(3)}`,color);
    if(s.out)travel(s.out,{color,delay:120,end:()=>ripple(s.end.x,s.end.y,{color,from:4,to:26,duration:450})});
  }
  if(was.done||!isDone(d))return;
  /* the last step: the whole chapter answers, left to right */
  (SPOS.junctions||[]).forEach((J,i)=>ripple(J.x,J.y,{color,from:6,to:70,duration:800,delay:250+i*110}));
  const g=SPOS.get('mastery');
  if(g)ripple(g.x,g.y,{color:isProject(d)?ACOL.gold:color,from:16,to:150,duration:1200,delay:250+(SPOS.junctions||[]).length*110,width:3});
  const sp=isProject(d)?SP_PROJECT:SP_MODULE;
  let msg=`${d.title} converged. +${sp} SP`;
  if(st!==was.state&&(st==='bronze'||st==='gold')){
    mastery.set(c.id,st);
    msg=st==='gold'?`${c.id} is gold: every project done. +${sp} SP`:`${c.id} mastered: ${c.final}. +${sp} SP`;
  }
  toast(msg);
}
function playMastery(){
  mastery.forEach((st,id)=>{
    const n=N[id],color=st==='gold'?ACOL.gold:ACOL.bronze;
    [0,1,2].forEach(i=>ripple(n.cx,n.cy,{color,from:AHUB,to:210+i*40,duration:1500,delay:650+i*230,width:3}));
    L.edges.filter(p=>p.__e[0]===id&&courseState(courseById(p.__e[1]))==='available').forEach(p=>{
      const m=N[p.__e[1]];
      travel(p.getAttribute('d'),{color,duration:1500,delay:1000,
        end:()=>ripple(m.cx,m.cy,{color:ACOL.available,from:AHUB,to:140,duration:900})});
    });
  });
  mastery.clear();
}

/* ---- unlocking ----
   Spending is held, not clicked: it is the one irreversible choice in the app. The arc
   fills while the noise is squeezed, and letting go early puts everything back. */
const HOLD_MS=750;
let hold=null;
function holdStart(c){
  holdCancel();
  const n=N[c.id],R=AHUB+18,len=2*Math.PI*R,a0=n.noise,s0=n.spread;
  const arc=ael('circle',{cx:n.cx,cy:n.cy,r:R,fill:'none',stroke:ACOL.available,'stroke-width':5,'stroke-linecap':'round',
    transform:`rotate(-90 ${n.cx} ${n.cy})`,'stroke-dasharray':`0 ${len}`});
  fxLayer().appendChild(arc);
  hold={n,arc,fx:FX.add({duration:HOLD_MS,update:p=>{
    arc.setAttribute('stroke-dasharray',`${(len*p).toFixed(1)} ${len}`);
    if(!AREDUCED)n.ov={noise:a0+26*p,spread:s0*(1-.45*p)};
  },end:()=>{const h=hold;hold=null;h.arc.remove();h.n.ov=null;doUnlock(c)}})};
  wake();
}
function holdCancel(){
  if(!hold)return;
  hold.fx.cancel();hold.arc.remove();hold.n.ov=null;hold=null;wake();
}
function doUnlock(c){
  if(!unlockCourse(c.id))return;
  render();
  if(!AREDUCED)denoise(c);
}
/* The reveal, borrowed from how a diffusion model draws: start from static and resolve in
   visible steps. The turbulence is reseeded on each one, so the noise jumps as it fades. */
const DENOISE_STEPS=12;
function denoise(c){
  const n=N[c.id],detail=document.getElementById('adetail'),seed=n.nzT&&n.nzT.getAttribute('seed');
  const lab=ael('text',{x:n.cx,y:n.cy+150,class:'fxStep'});fxLayer().appendChild(lab);
  const here=()=>aFocus===c.id&&!aEntry,home={...camera.target};
  if(here())camera.aim({x:n.cx-home.w*.3,y:n.cy-home.h*.3,w:home.w*.6,h:home.h*.6});
  const aimed={...camera.target};
  detail.setAttribute('opacity',0);
  L.edges.filter(p=>p.__e[1]===c.id).forEach(p=>travel(p.getAttribute('d'),{color:ACOL.open,duration:1100}));
  let last=0,back=false;
  FX.add({duration:2300,update:p=>{
    const{step,resolved}=denoiseSchedule(p,DENOISE_STEPS),left=Math.pow(1-resolved,1.5);
    n.ov={noise:n.noiseT+74*left,spread:n.spreadT+190*left};
    if(step!==last){last=step;if(n.nzT)n.nzT.setAttribute('seed',100+step);
      lab.textContent=`denoising ${String(step).padStart(2,'0')}/${DENOISE_STEPS}`}
    lab.setAttribute('opacity',!here()||p>.85?0:.9);
    detail.setAttribute('opacity',here()?clamp((p-.72)/.28,0,1).toFixed(2):1);
    /* pull back out, unless the reader has already moved the camera themselves */
    if(!back&&p>.62){back=true;const t=camera.target;
      if(here()&&t.x===aimed.x&&t.w===aimed.w)camera.aim(home)}
  },end:()=>{
    n.ov=null;lab.remove();detail.setAttribute('opacity',1);if(n.nzT&&seed)n.nzT.setAttribute('seed',seed);
    [0,1].forEach(i=>ripple(n.cx,n.cy,{color:ACOL.open,from:AHUB,to:190+i*50,duration:1100,delay:i*160}));
  }});
  wake();
}

/* ---- frame loop ----
   Every write goes through setA (render/svg.js), which skips the DOM when the value
   has not changed since the last frame. The springs settle; the writes stop. */
let aT0=performance.now();
/* Eased values approach their target forever without arriving, which means "has this
   changed since last frame" stays true forever too. Snapping once the gap is below
   what a pixel can show is what lets every guard below ever go quiet. */
const settle=(v,target,tol)=>Math.abs(v-target)<tol?target:v;
let aParW={x:NaN,y:NaN,s:NaN};
/* Everything on this canvas settles except the ambient breathing, which is a sine with
   an 8.8s period — running that at 120Hz is pure battery burn for an animation that
   cannot show more than a few steps a second anyway. So when nothing is actually moving
   the loop drops to ~15Hz. It still re-checks everything on each of those frames, so a
   wake-up that is missed costs at most 66ms of latency rather than a stuck animation;
   wake() exists to spend even that only when we have to. */
let aBusy=true,aAmbient=0;
const AMBIENT_MS=66;
const wake=()=>{aBusy=true};
function atlasTick(now){
  if(!aBusy&&now-aAmbient<AMBIENT_MS){aRaf=requestAnimationFrame(atlasTick);return}
  aAmbient=now;
  const dt=Math.min((now-aT0)/1000,.05);aT0=now;
  let busy=camera.step(dt,{reduced:AREDUCED});
  setA(svg,'viewBox',camera.viewBox());
  if(!AREDUCED){
    aPar.x=settle(alerp(aPar.x,aPtr.x,1-Math.pow(.002,dt)),aPtr.x,.0005);
    aPar.y=settle(alerp(aPar.y,aPtr.y,1-Math.pow(.002,dt)),aPtr.y,.0005);
    if(aPar.x!==aPtr.x||aPar.y!==aPtr.y)busy=true;
  }
  const s=camera.view.w/1600;
  /* parallax moves ONLY the ambient layers; the data layer stays rigid so nothing
     ever drifts away from the cluster it belongs to */
  if(aPar.x!==aParW.x||aPar.y!==aParW.y||s!==aParW.s){
    aParW={x:aPar.x,y:aPar.y,s};
    setA(L.far,'transform',`translate(${(aPar.x*26*s).toFixed(1)} ${(aPar.y*26*s).toFixed(1)})`);
    setA(L.near,'transform',`translate(${(aPar.x*11*s).toFixed(1)} ${(aPar.y*11*s).toFixed(1)})`);
    setA(L.data,'transform',`translate(${(aPar.x*-3*s).toFixed(1)} ${(aPar.y*-3*s).toFixed(1)})`);
  }
  const breathe=AREDUCED?0:Math.sin(now/1400)*.5+.5;
  DATA.courses.forEach(c=>{
    const n=N[c.id],hov=(aHover===c.id)?1:0,foc=(aFocus===c.id);
    n.hover=settle(alerp(n.hover,hov,1-Math.pow(.004,dt)),hov,.0004);
    const spreadT=n.spreadT*(1-.3*n.hover);
    n.spread=settle(alerp(n.spread,spreadT,1-Math.pow(.004,dt)),spreadT,.01);
    n.noise=settle(alerp(n.noise,n.noiseT,1-Math.pow(.01,dt)),n.noiseT,.004);
    /* an effect that owns this course's noise for a moment; the easing above resumes from
       wherever it leaves off */
    if(n.ov){n.noise=n.ov.noise;n.spread=n.ov.spread;busy=true}
    /* dust earned inside a chapter waits until the course is on screen again, so zooming
       back out is when you see it land */
    if(!aEntry&&n.settle!==n.settleT){
      n.settle=AREDUCED?n.settleT:settle(alerp(n.settle,n.settleT,1-Math.pow(.12,dt)),n.settleT,.01);busy=true}
    const sc=1+n.hover*.42+(foc?.06:0);
    if(n.hover!==hov||n.spread!==spreadT||n.noise!==n.noiseT)busy=true;

    /* The dust is 56 rects a course — 1232 writes a frame across the map, and at rest
       every one of them is a no-op that still costs a string allocation to discover.
       setA guards the DOM; this guards the work of deciding. Once the spread has
       settled onto its target the whole loop is skipped until something moves. */
    if(n.dirty||n.spread!==n.spreadW||n.settle!==n.settleW||(n.settle>0&&sc!==n.scW)){
      n.spreadW=n.spread;n.settleW=n.settle;n.dirty=false;
      const R=DUST_RING*sc;
      n.pts.forEach((p,i)=>{
        const q=clamp(n.settle-i,0,1),k=q*q*(3-2*q);
        setA(p,'x',alerp(n.cx+p.__u[0]*n.spread,n.cx+p.__r[0]*R-1.3,k).toFixed(1));
        setA(p,'y',alerp(n.cy+p.__u[1]*n.spread,n.cy+p.__r[1]*R-1.3,k).toFixed(1));
        setA(p,'opacity',alerp(n.dustO,.95,k).toFixed(2));
      });
    }
    /* below a quarter of a pixel the displacement is invisible, so the filter comes
       off the element completely rather than idling at scale 0 — an attached filter
       is still evaluated, and this is the single most expensive thing on the canvas */
    if(n.noise!==n.noiseW){
      n.noiseW=n.noise;
      if(n.noise<NOISE_CUTOFF){setA(n.core,'filter',null)}
      else{setA(n.core,'filter',`url(#anz_${c.id})`);
        setA(n.nzD,'scale',n.noise.toFixed(1));
        setA(n.nzB,'stdDeviation',(n.noise*.11).toFixed(2))}
    }
    if(sc!==n.scW){
      n.scW=sc;
      const tf=`translate(${n.cx} ${n.cy}) scale(${sc.toFixed(3)}) translate(${-n.cx} ${-n.cy})`;
      setA(n.scaler,'transform',tf);setA(n.labG,'transform',tf);
    }
    const dimT=aFocus?(foc?1:.14):aPath&&!aPath.ids.has(c.id)?.24:1;
    n.dim=AREDUCED?dimT:settle(alerp(n.dim,dimT,1-Math.pow(.0015,dt)),dimT,.005);
    if(n.dim!==dimT)busy=true;
    const dim=+n.dim.toFixed(3);
    setA(n.g,'opacity',dim);
    /* a course you can afford right now pulses: that is the call to action */
    const affordable=n.state==='available'&&canAfford(c);
    setA(n.cloud,'opacity',(dim*(n.state==='locked'?(.72+.28*breathe):1)).toFixed(2));
    setA(n.hub,'stroke-width',affordable?(2.2+breathe*2.2).toFixed(2):2.2);
    /* its preview already says all of this, larger */
    setA(n.labG,'opacity',aFocus||(popSpec&&popSpec.kind==='course'&&popSpec.id===c.id)?0:1);
    n.sats.forEach(s2=>{
      if(s2.isNext&&!AREDUCED&&!aFocus){
        if(!s2.ring){s2.ring=ael('circle',{fill:'none',stroke:ACOL.next,'stroke-width':2.6});n.g.appendChild(s2.ring)}
        const sx=n.cx+AORB*Math.cos(s2.a),sy=n.cy+AORB*Math.sin(s2.a);
        setA(s2.ring,'cx',sx.toFixed(1));setA(s2.ring,'cy',sy.toFixed(1));
        setA(s2.ring,'r',(21+breathe*9).toFixed(1));setA(s2.ring,'opacity',(.7-breathe*.45).toFixed(2));
      } else if(s2.ring){s2.ring.remove();s2.ring=null}
    });
  });
  L.edges.forEach(p=>{
    const[a,b]=p.__e,hot=aHover===a||aHover===b;
    const on=!!aPath&&aPath.ids.has(a)&&aPath.ids.has(b),learned=isBronze(courseById(a));
    setA(p,'opacity',aPath?(on&&learned?1:.14):edgeVisual('requires',
      {lit:p.__lit,hot,dimmed:!!(aFocus&&aFocus!==a&&aFocus!==b)}).opacity);
    /* each line waits for the one ahead of it, so the light visibly travels back */
    const kT=on&&!learned&&now-aPath.t0>=aPath.back.get(b)*130?1:0;
    if(on&&!learned&&!kT)busy=true;
    if(p.__k!==kT){
      p.__k=AREDUCED?kT:settle(alerp(p.__k,kT,1-Math.pow(kT?.002:.00002,dt)),kT,.004);busy=true;
      setA(p.__bp,'stroke-dashoffset',(p.__k-1).toFixed(3));
      setA(p.__bp,'opacity',p.__k?Math.min(1,p.__k*3).toFixed(2):0);
    }
  });
  /* a pinned popover is anchored to a node, and the camera is still moving */
  if(popSpec){popPlace();busy=true}
  if(FX.step(now))busy=true;
  aBusy=busy;
  aRaf=requestAnimationFrame(atlasTick);
}

/* ---- interaction. Selection runs off pointerup, never click: on an animated canvas
   the hover spring keeps resizing the node under the cursor, the hit target churns
   between mousedown and mouseup, and Chrome then declines to synthesise a click. ---- */
function atlasWire(){
  stage.addEventListener('pointermove',e=>{const r=stage.getBoundingClientRect();
    aPtr.x=((e.clientX-r.left)/r.width-.5)*2;aPtr.y=((e.clientY-r.top)/r.height-.5)*2;wake()});
  stage.addEventListener('pointerleave',()=>{aPtr.x=0;aPtr.y=0;wake()});
  let drag=null;
  addEventListener('pointerdown',e=>{aPress.down=true;
    aPress.p={nav:null,hold:false,pin:null,x:e.clientX,y:e.clientY,
      inPop:!!e.target.closest('.pop'),
      inStage:stage.contains(e.target)&&!e.target.closest('.pop,.finder,.chead')}},true);
  addEventListener('pointercancel',()=>{holdCancel();aPress.down=false;aPress.p=null;drag=null;stage.classList.remove('drag')},true);
  addEventListener('pointerup',e=>{
    aPress.down=false;const p=aPress.p;aPress.p=null;drag=null;stage.classList.remove('drag');
    if(!p)return;
    if(p.hold){holdCancel();return}                          // a no-op once it has fired
    if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>6)return;     // a drag, not a tap
    if(p.inPop)return;                                       // working inside the popover
    if(p.pin){popPinOpen(p.pin.spec,p.pin.el);return}
    /* a pinned popover is dismissed by clicking outside it, and that click does
       nothing else: zooming out at the same time would be two actions for one tap */
    if(popPinned){popClose(true);return}
    if(p.nav){location.hash=p.nav;return}
    /* clicking the canvas steps back one level, it does not teleport home:
       step graph -> its course -> the map */
    if(p.inStage){const r=route();
      if(r.entry)location.hash=hrefCourse(r.course);
      else if(aFocus)location.hash='#map'}
  });
  stage.addEventListener('pointerdown',e=>{
    if(e.target.closest('.pop,.finder,.chead'))return;
    drag={x:e.clientX,y:e.clientY,from:{...camera.target}};stage.classList.add('drag')});
  addEventListener('pointermove',e=>{
    if(!drag)return;const r=stage.getBoundingClientRect();
    camera.panBy(e.clientX-drag.x,e.clientY-drag.y,r,drag.from);wake()});
  stage.addEventListener('wheel',e=>{
    if(e.target.closest('.pop,.finder,.chead'))return;
    e.preventDefault();const r=stage.getBoundingClientRect();
    camera.zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(e.deltaY*.0014),r);wake();
  },{passive:false});
  addEventListener('resize',()=>{fitChips();aimFocus();atlasPaint();atlasDetail();popClose(true);wake()});
  /* The bar is as tall as its text, so it can take height from the canvas without the
     window changing size. Re-aim, but leave an open popover alone: someone is using it. */
  let sh=stage.clientHeight;
  new ResizeObserver(()=>{if(stage.clientHeight===sh)return;sh=stage.clientHeight;
    aimFocus();atlasPaint();atlasDetail();popPlace();wake()}).observe(stage);
  /* a forever-running rAF on a PWA is a real battery cost; stop it when hidden */
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(aRaf){cancelAnimationFrame(aRaf);aRaf=null}}
    else if(!aRaf){aT0=performance.now();aRaf=requestAnimationFrame(atlasTick)}
  });
}

/* ---------------------------------------------------------------------------
   Finder, backup, install, boot
--------------------------------------------------------------------------- */
function openFinder(){
  const f=document.getElementById('finder');f.hidden=false;
  const i=document.getElementById('findinput');i.value='';findList('');i.focus();
}
function closeFinder(){document.getElementById('finder').hidden=true}
function findList(q){
  q=q.trim().toLowerCase();
  const hits=all().filter(d=>!q||d.title.toLowerCase().includes(q)||d.description.toLowerCase().includes(q)
    ||(d.topics||[]).some(t=>t.toLowerCase().includes(q))).slice(0,40);
  document.getElementById('findlist').innerHTML=hits.length?hits.map(d=>{
    const c=courseOf(d.id);
    return `<a href="${hrefEntry(c?c.id:'',d.id)}" class="fhit" data-id="${esc(d.id)}">
      <strong>${isProject(d)?'◆ ':''}${esc(d.title)}</strong>
      <small>${c?esc(c.id)+' '+esc(c.short):''} · ${d.hours} h · loss ${eLoss(d)}</small></a>`}).join('')
    :'<p class="muted pad">Nothing matches.</p>';
}
function wireShell(){
  document.getElementById('goalpick').addEventListener('change',e=>{
    STORE.setGoal(e.target.value);paintBar();atlasDetail()});
  const pop=document.getElementById('menupop'),mb=document.getElementById('menu');
  mb.addEventListener('click',e=>{e.stopPropagation();const h=pop.hidden;pop.hidden=!h;mb.setAttribute('aria-expanded',String(h))});
  document.addEventListener('click',e=>{if(!pop.hidden&&!pop.contains(e.target)&&e.target!==mb){pop.hidden=true;mb.setAttribute('aria-expanded','false')}});
  document.getElementById('find').addEventListener('click',openFinder);
  document.getElementById('findinput').addEventListener('input',e=>findList(e.target.value));
  document.getElementById('finder').addEventListener('click',e=>{if(e.target.closest('.fhit'))closeFinder()});
  document.getElementById('export').addEventListener('click',()=>{
    const b=new Blob([JSON.stringify(STORE.state,null,1)],{type:'application/json'});
    const u=URL.createObjectURL(b),a=document.createElement('a');
    a.href=u;a.download='descent-into-ai-progress.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Backup downloaded.');pop.hidden=true});
  const fi=document.getElementById('importfile');
  document.getElementById('import').addEventListener('click',()=>fi.click());
  fi.addEventListener('change',()=>{
    const f=fi.files&&fi.files[0];if(!f)return;const r=new FileReader();
    r.onload=()=>{try{
      const m=migrate(JSON.parse(r.result),ROOT);
      if(!m||!validState(m)){toast('That file is not a backup from this app.');return}
      STORE.replace(m);STORE.reconcile(CAT);pop.hidden=true;render();toast('Progress restored.');
    }catch(e){toast('That file could not be read.')}};
    r.readAsDataURL&&r.readAsText(f);fi.value='';});

  addEventListener('keydown',e=>{
    if(e.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){e.preventDefault();openFinder();return}
    if(e.key!=='Escape')return;
    if(!document.getElementById('finder').hidden){closeFinder();return}
    /* escape unwinds one layer at a time: pinned popover, step graph, course, map */
    if(popPinned){popClose(true);return}
    const r=route();
    if(r.entry)location.hash=hrefCourse(r.course);
    else if(r.course)location.hash='#map';
  });
  let dp=null;addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();dp=ev;
    const b=document.getElementById('install');b.hidden=false;
    b.addEventListener('click',async()=>{b.hidden=true;pop.hidden=true;dp.prompt();dp=null})});
}

function fail(msg){
  document.getElementById('app').innerHTML=
    `<div class="fail"><h1>The study plan could not be loaded</h1><p>${esc(msg)}</p>
     <p class="muted">Your progress is untouched. Fix data.json and reload.</p></div>`;
}
async function boot(){
  STORE=createStore({
    storage:localStorage, root:ROOT,
    onError:()=>toast('Could not save. Export a backup before closing.')
  });
  if(STORE.loadFailed)toast('Saved progress could not be read; starting fresh. Do not export over your backup.');
  let raw;
  try{
    const res=await fetch('data.json',{cache:'no-cache'});
    if(!res.ok)throw new Error('HTTP '+res.status);
    raw=await res.json();
  }catch(e){fail('data.json could not be loaded or is not valid JSON. '+e.message);return}
  /* createCatalog throws with the human-readable problem rather than returning a
     half-built catalog, so a bad edit cannot paint half a page */
  try{ CAT=createCatalog(raw); }catch(e){ fail(e.message); return; }
  DATA=CAT.raw;
  ECON=createEconomy(CAT,STORE);
  LOSS=createLoss(CAT,STORE);
  STORE.reconcile(CAT);
  addEventListener('hashchange',render);
  render();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
boot();
