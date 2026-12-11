import {scenes} from './mole-scenes.js';
import {reelEase} from '../previews.js';
import {glassReference, createGlassPass, lipBend} from '../glass.js';

const landing=document.querySelector('#landing');
const menu=document.querySelector('#menu-panel');
const stage=document.querySelector('#stage');
const reel=document.querySelector('#reel');
const prefix=document.querySelector('#prefix');
const panel=document.querySelector('#preview-panel');
const display=document.querySelector('#glass-reel');
const output=display.getContext('2d',{alpha:false});
const surface=document.createElement('canvas');
const ctx=surface.getContext('2d',{alpha:false});
const lens=createGlassPass();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mod=n=>((n%scenes.length)+scenes.length)%scenes.length;
const nearest=(index,from)=>from+mod(index-from+scenes.length/2)-scenes.length/2;
landing.classList.add('story');
document.body.classList.add('forest-story');
const cover=document.querySelector('.forest-cover');
cover.hidden=false;
const goLanding=()=>landing.scrollIntoView({behavior:'instant'});
if(location.hash==='#/landing')goLanding();
cover.querySelector('a[href="#/landing"]').onclick=event=>{
  event.preventDefault();landing.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
};
document.title='Go — The Little Mole';
landing.insertAdjacentHTML('beforeend','<header class="story-head">The Little Mole</header><footer class="story-foot"><a href="./mole-gallery.html">Go through ↓</a> <button type="button">Pause</button></footer><div class="film-caption"><a target="_blank" rel="noopener noreferrer"></a></div>');
const caption=landing.querySelector('.film-caption a');
const pause=landing.querySelector('.story-foot button');
const names=['Go through','Go into','Go ▶','Go deeper','To go','Going···','Gone'];
const pages=[
  ['menu-through.jpg','./mole-gallery.html'],
  ['menu-descent.jpg?v=capsule2','./mole-into.html?scene=4'],
  ['menu-television.jpg?v=capsule2','./mole-into.html?scene=4#screening'],
  ['earth-room.webp','./mole-into.html?scene=4#episode-notes'],
  ['menu-download.jpg?v=capsule2','./mole-postcard.html'],
  ['going-friends.webp','./mole-into.html#going'],
  ['gone-steps.webp','./mole-into.html#gone']
];
const images=pages.map(([file])=>{const img=new Image();img.src='./assets/mole/'+file;return img});
caption.removeAttribute('target');
const step=144;
let position=Number(sessionStorage.getItem('mole-return')||0), selected=-1, hover=null;
sessionStorage.removeItem('mole-return');
let paused=reduced.matches, lastInput=performance.now(), direction=1, auto=null, animation=null;
let drag=null, snapTimer, scale=1, frameId, previewShift=0, previewTween=null, blockClick=false;
let previousDraw='', lastPointer=null;

function selectHover(index){
  if(index===hover)return;
  const start=previewShift;
  const target=index===null?0:nearest(index,position+start)-position;
  previewTween={start,target,time:performance.now()};
  hover=index;lastInput=performance.now();auto=null;
}
function moveTo(target,duration=850){
  auto=null;lastInput=performance.now();
  if(reduced.matches){position=target;animation=null;return}
  animation={from:position,target,time:lastInput,duration};
}
function cancelInput(){
  clearTimeout(snapTimer);animation=null;auto=null;lastInput=performance.now();
}
let opening=false;
function openPreview(index){
  if(opening)return;
  const url=pages[index][1], img=images[index];
  if(reduced.matches || !img.complete){location.assign(url);return}
  opening=true;
  const rect=panel.getBoundingClientRect();
  const fit=Math.min(rect.width/glassReference.frameWidth,rect.height/glassReference.frameHeight);
  const card=img.cloneNode();
  card.setAttribute('aria-hidden','true');
  card.style.cssText='position:fixed;pointer-events:none;z-index:100;background:#f3eacb;object-fit:cover;border:2px solid #66513a;box-sizing:border-box';
  document.body.append(card);
  const width=538*fit,height=720*fit;
  card.animate([
    {left:(rect.left+(rect.width-width)/2)+'px',top:(rect.top+(rect.height-height)/2)+'px',width:width+'px',height:height+'px',borderRadius:width/2+'px'},
    {left:'0px',top:'0px',width:'100vw',height:'100vh',borderRadius:'0px'}
  ],{duration:490,easing:'cubic-bezier(.3,0,.2,1)',fill:'forwards'}).finished.then(()=>location.assign(url));
  addEventListener('pageshow',()=>{card.remove();opening=false},{once:true});
}
caption.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();openPreview(selected)};
const buttons=scenes.map((scene,index)=>{
  const b=document.createElement('button');b.className='word';
  if(scene.word==='▶'){
    b.innerHTML='<svg class="play-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path fill="currentColor" d="M11 13 Q11 5 18 9 L54 29 Q60 32 54 36 L18 56 Q11 60 11 52 Z"/></svg>';
  }else b.textContent=scene.word;
  b.setAttribute('aria-label',names[index]);b.dataset.join=String(index>=5);b.dataset.prefix=String(index===4);
  b.addEventListener('click',()=>{
    if(blockClick)return;
    openPreview(index);
  });
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))selectHover(index)});
  b.addEventListener('blur',()=>selectHover(null));reel.append(b);return b;
});
function fit(){
  scale=Math.min(menu.clientWidth/stage.clientWidth,menu.clientHeight/stage.clientHeight);
  landing.style.setProperty('--stage-scale',scale);
}
function renderWords(){
  const index=hover??mod(Math.round(position));
  if(index!==selected){
    selected=index;
    prefix.textContent=index===4?'go':index>=5?'Go':'GO';
    caption.href=pages[index][1];caption.textContent=names[index]+' ↗';
    caption.setAttribute('aria-label','Open '+names[index]);
    buttons.forEach((button,i)=>{button.dataset.selected=String(i===index);button.setAttribute('aria-current',String(i===index))});
  }
  let prefixY=0;
  buttons.forEach((button,i)=>{
    const y=(nearest(i,position)-position)*step;
    const edge=Math.min(1,Math.max(0,(Math.abs(y)-step*2.55)/step));
    button.style.transform='translateY('+y+'px) translateY(-50%) scaleY('+(reduced.matches?1:Math.cos(edge*1.42))+')';
    button.style.opacity=String(1-edge*.95);
    if(hover===i)prefixY=y;
  });
  prefix.style.transform='translateY('+prefixY+'px) translateY(-50%)';
}
function paint(now){
  if(previewTween){
    const t=Math.min(1,(now-previewTween.time)/310);
    previewShift=previewTween.start+(previewTween.target-previewTween.start)*(reduced.matches?1:reelEase(t));
    if(t===1)previewTween=null;
  }
  const pos=position+previewShift, density=Math.min(devicePixelRatio,2);
  const w=Math.max(1,Math.round(panel.clientWidth*density)),h=Math.max(1,Math.round(panel.clientHeight*density));
  const key=[pos,w,h,images.filter(i=>i.naturalWidth).length].join('/');
  if(previousDraw===key)return;
  previousDraw=key;
  if(display.width!==w||display.height!==h){surface.width=display.width=w;surface.height=display.height=h}
  const fit=Math.min(w/glassReference.frameWidth,h/glassReference.frameHeight);
  const width=538*fit,height=720*fit,pitch=803*fit;
  ctx.fillStyle='#bdcba7';ctx.fillRect(0,0,w,h);
  for(let i=Math.ceil(pos-(h+height)/(2*pitch));i<=Math.floor(pos+(h+height)/(2*pitch));i++){
    const n=mod(i),img=images[n];if(!img.naturalWidth)continue;
    const distance=i-pos,cy=h/2+distance*pitch,left=(w-width)/2;
    const framedPreview=[1,2,4].includes(n);
    const zoom=framedPreview?1:1+.2*(1-Math.min(1,Math.abs(distance)));
    const ratio=n===5 ? width*.94/img.width : Math.max(width/img.width,height/img.height)*zoom;
    const iw=img.width*ratio,ih=img.height*ratio;
    ctx.save();ctx.beginPath();ctx.roundRect(left,cy-height/2,width,height,width/2);ctx.clip();
    ctx.fillStyle="#f3eacb";ctx.fillRect(left,cy-height/2,width,height);
    ctx.drawImage(img,left+(width-iw)*(n===6?.71:.5),cy-ih/2,iw,ih);
    ctx.strokeStyle="#66513a";ctx.lineWidth=6*fit;ctx.stroke();ctx.restore();
  }
  if(lens?.(surface,output))return;
  output.drawImage(surface,0,0);
  const rim=Math.min(Math.floor(h/2),Math.round(glassReference.depth*fit));
  for(let y=0;y<rim;y++){
    const falloff=(1-(y+.5)/rim)**3,sample=y+rim*lipBend*falloff;
    output.drawImage(surface,0,sample,w,1,0,y,w,1);
    output.drawImage(surface,0,h-1-sample,w,1,0,h-1-y,w,1);
  }
}
function tick(now){
  if(animation){
    const t=Math.min(1,(now-animation.time)/animation.duration);
    position=animation.from+(animation.target-animation.from)*(1-(1-t)**4);
    if(t===1)animation=null;
  }else if(!paused&&hover===null&&!drag&&now-lastInput>600){
    if(!auto){
      const target=direction>0?Math.floor(position)+1:Math.ceil(position)-1;
      auto={from:position,target,time:now,duration:Math.max(1,2000*Math.abs(target-position))};
    }
    const t=Math.min(1,(now-auto.time)/auto.duration);
    position=auto.from+(auto.target-auto.from)*reelEase(t);
    if(t===1){position=mod(auto.target);auto=null}
  }
  renderWords();paint(now);frameId=requestAnimationFrame(tick);
}
function toggle(){paused=!paused;cancelInput();if(paused)moveTo(Math.round(position));pause.textContent=paused?'Resume':'Pause'}
pause.textContent=paused?'Resume':'Pause';pause.onclick=toggle;
function returnToCover(){
  if(location.hash==='#/landing')history.replaceState(null,'',location.pathname+location.search);
  cover.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
}
landing.addEventListener('wheel',e=>{
  e.preventDefault();const target=animation?.target??position;cancelInput();selectHover(null);
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?landing.clientHeight:1);
  if(dy<0 && -e.deltaY>Math.abs(e.deltaX)){returnToCover();return}
  if(dy>0&&e.deltaY>Math.abs(e.deltaX)){openPreview(0);return}
  if(dy)direction=Math.sign(dy);
  moveTo(target+Math.max(-2,Math.min(2,dy/scale/step))*.65);
  snapTimer=setTimeout(()=>moveTo(Math.round(animation?.target??position)),180);
},{passive:false});
landing.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('a,.story-foot'))return;
  drag={id:e.pointerId,y:e.clientY,last:e.clientY,time:performance.now(),from:position,v:0,moved:false};
});
landing.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId){
    const dy=drag.y-e.clientY;
    if(!drag.moved&&Math.abs(dy)<6)return;
    drag.moved=true;landing.setPointerCapture(e.pointerId);cancelInput();selectHover(null);
    const now=performance.now();
    drag.v=(drag.last-e.clientY)/scale/step/Math.max(8,now-drag.time);
    if(drag.v)direction=Math.sign(drag.v);
    drag.last=e.clientY;drag.time=now;position=drag.from+dy/scale/step;return;
  }
  if(e.pointerType==='mouse'&&lastPointer!==e.clientX+','+e.clientY){
    lastPointer=e.clientX+','+e.clientY;
    const i=buttons.indexOf(e.target.closest('.word'));
    selectHover(i>=0?i:e.target.closest('.film-caption')?selected:null);
  }
});
function release(e){
  if(drag?.id!==e.pointerId)return;
  if(e.type==='pointerup'&&e.clientY-drag.y>56&&e.pointerType==='touch'){drag=null;returnToCover();return}
  if(e.type==='pointerup'&&drag.y-e.clientY>56&&e.pointerType==='touch'){openPreview(0);return}
  if(drag.moved){
    blockClick=true;setTimeout(()=>blockClick=false,0);
    const v=performance.now()-drag.time<100?drag.v:0;
    moveTo(Math.round(position+Math.max(-1.5,Math.min(1.5,v*180))));
  }
  if(landing.hasPointerCapture(e.pointerId))landing.releasePointerCapture(e.pointerId);
  drag=null;
}
landing.onpointerup=release;landing.onpointercancel=release;
landing.onpointerleave=()=>{lastPointer=null;if(!drag)selectHover(null)};
document.addEventListener('keydown',e=>{
  if(landing.getBoundingClientRect().top>4)return;
  if(e.key==='PageDown'||e.key==='ArrowDown'){e.preventDefault();openPreview(0);return}
  if(e.key==='ArrowUp'||e.key==='PageUp'){
    e.preventDefault();returnToCover();
  }else if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();toggle()}
});
addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(frameId);auto=null;lastInput=performance.now();
  if(!document.hidden)frameId=requestAnimationFrame(tick);
});
reduced.addEventListener('change',()=>{if(reduced.matches&&!paused)toggle()});
fit();renderWords();frameId=requestAnimationFrame(tick);
