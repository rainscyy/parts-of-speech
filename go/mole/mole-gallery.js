import {galleryScenes as scenes} from './mole-scenes.js';
const field=document.querySelector('.field'), wall=field.querySelector('.stamps');
const hint=field.querySelector('.drag-hint');
const dialog=document.querySelector('dialog');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const wrap=(n,m)=>((n%m)+m)%m;
let tiles=[],width,height,tileW,tileH,pitchX,pitchY,x=0,y=0,vx=0,vy=0,drag,ignoreClick=false;
let frame=0,last=0,pointer=null;
let paused=reduce.matches, coasting=false;
const motionButton=document.querySelector('.flow-toggle');
const lanes=new Map();
function updateMotionButton(){
  motionButton.textContent=paused?'Resume flow':'Pause flow';
}
function requestMotion(){
  if(frame||entering||dialog.open||document.hidden||drag||(!coasting&&paused))return;
  last=performance.now();
  frame=requestAnimationFrame(advance);
}
function stopMotion(){
  cancelAnimationFrame(frame);frame=0;coasting=false;vx=vy=0;
}
motionButton.addEventListener('click',()=>{
  paused=!paused;updateMotionButton();requestMotion();
});
reduce.addEventListener('change',()=>{
  paused=reduce.matches;stopMotion();updateMotionButton();paint();requestMotion();
});
updateMotionButton();
function trackPointer(event){
  hint.textContent=event.target.closest('.stamp')?'Go into':'Drag';
  const bounds=field.getBoundingClientRect();
  pointer={x:event.clientX-bounds.left,y:event.clientY-bounds.top};
  hint.style.transform=`translate3d(${pointer.x+13}px,${pointer.y+15}px,0)`;
  field.classList.toggle('has-mouse',event.pointerType==='mouse');
}
function clearPointer(){
  pointer=null;field.classList.remove('has-mouse');paint();
}
const start=Number(location.hash.slice(1))||0;
let reveal=new URLSearchParams(location.search).has('reveal');
let entering=false;
function enterBurrow(card,scene){
  if(entering)return;
  entering=true;
  stopMotion();
  if(reduce.matches){location.href=scene.entry;return}
  const bounds=card.getBoundingClientRect();
  const veil=document.createElement('div');veil.className='still-departure';
  const image=card.querySelector('.stamp-inner').cloneNode(true);image.classList.add('travel-stamp');
  veil.append(image);document.body.append(veil);
  const target=image.getBoundingClientRect();
  const from=`translate(${bounds.x-target.x}px,${bounds.y-target.y}px) scale(${bounds.width/target.width},${bounds.height/target.height})`;
  veil.animate([{backgroundColor:'transparent'},{backgroundColor:'#dadfc8'}],{duration:570,fill:'forwards'});
  const travel=image.animate([{transform:from},{transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.7,.22,1)',fill:'forwards'});
  travel.onfinish=()=>{location.href=scene.entry};
}
addEventListener('pageshow',()=>{entering=false;document.querySelector('.still-departure')?.remove();requestMotion()});
function openStill(index,card){
  const scene=scenes[index];
  enterBurrow(card,scene);
}
function layout(){
  width=field.clientWidth;height=field.clientHeight;
  tileW=width<440?Math.max(110,width*.46):Math.min(375,width*.32);tileH=tileW*.8;
  pitchX=tileW*1.15;pitchY=tileH*1.25;
  const columns=Math.ceil(width/pitchX)+3,rows=Math.ceil(height/pitchY)+3;
  if(reveal){
    x=innerWidth*.5-tileW*.66;
    y=innerHeight*.36-tileH*.58;
  }
  wall.replaceChildren();tiles=[];lanes.clear();
  for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){
    const card=document.createElement('button');card.className='stamp';
    card.innerHTML='<span class="stamp-sheet"><span class="stamp-inner"><span class="stamp-paper"><img class="stamp-photo" draggable="false" alt=""><span class="stamp-title"></span></span></span></span>';
    card.style.width=tileW+'px';card.style.height=tileH+'px';card.addEventListener('click',()=>{if(!ignoreClick)openStill(Number(card.dataset.index),card)});
    wall.append(card);tiles.push({card,c,r,columns,rows});
  }
  paint();
  if(reveal){
    reveal=false;
    if(!reduce.matches){
      for(const {card} of tiles){
        const bounds=card.getBoundingClientRect();
        const selected=card.dataset.index===String(start) && Math.abs(bounds.x+bounds.width/2-innerWidth/2)<tileW/3 && Math.abs(bounds.y+bounds.height/2-innerHeight*.36)<tileH/3;
        if(!selected)card.animate([{opacity:0},{opacity:1}],{duration:560,easing:'ease-out'});
      }
    }
  }
  requestMotion();
}
function paint(){
  const firstCol=-1-Math.floor(x/pitchX);
  for(const {card,c,r,columns,rows} of tiles){
    const col=firstCol+wrap(c-firstCol,columns);
    let lane=lanes.get(c);
    if(lane?.column!==col){
      const direction=wrap(col,2)===0?-1:1;
      lane={column:col,offset:wrap(col,2)*.46,speed:direction*(.19+.035*wrap(col,3)),gain:1};
      lanes.set(c,lane);
    }
    const columnY=y+lane.offset*pitchY;
    const firstRow=-1-Math.floor(columnY/pitchY);
    const row=firstRow+wrap(r-firstRow,rows);
    const left=col*pitchX+x+tileW*.16,top=row*pitchY+columnY+tileH*.08;
    card.dataset.column=col;
    const centerX=left+tileW/2,centerY=top+tileH/2;
    const dx=pointer?pointer.x-centerX:0,dy=pointer?pointer.y-centerY:0;
    const distance=Math.hypot(dx,dy);
    const reach=Math.max(0,1-distance/(tileW*1.9));
    const follow=pointer&&!drag?.moved&&!reduce.matches?reach:0;
    const clamp=(value,limit)=>Math.max(-limit,Math.min(limit,value));
    const zoom=drag?.moved&&pointer&&!reduce.matches
      ? Math.max(.48,.98-.60*distance/Math.hypot(width,height)) : 1;
    card.style.setProperty('--sheet-scale',zoom.toFixed(3));
    card.style.setProperty('--pitch',clamp(-dy/tileH*32*follow,17).toFixed(2)+'deg');
    card.style.setProperty('--yaw',clamp(dx/tileW*38*follow,21).toFixed(2)+'deg');
    card.style.setProperty('--light-x',(50+dx/tileW*100).toFixed(1)+'%');
    card.style.setProperty('--light-y',(50+dy/tileH*100).toFixed(1)+'%');
    card.style.setProperty('--glow',pointer&&!drag?.moved?reach.toFixed(2):'0');
    const idx=wrap(col+row*2+start,scenes.length);
    if(card.dataset.index!==String(idx)){
      const scene=scenes[idx];card.dataset.index=idx;card.querySelector('img').src=scene.image;
      card.querySelector('.stamp-title').textContent=scene.caption;card.setAttribute('aria-label',scene.caption+', '+scene.film);
    }
    const tilt=reduce.matches?0:Math.sin(row*13+col*2.1)*2.6+Math.max(-5,Math.min(5,vx*.095));
    card.style.transform='translate3d('+left+'px,'+top+'px,0) rotate('+tilt+'deg)';
    card.tabIndex=(left+tileW>20&&left<width-20&&top+tileH>20&&top<height-20)?0:-1;
  }
}
function advance(now){
  frame=0;
  if(document.hidden||entering||dialog.open||drag)return;
  const seconds=Math.min((now-last)/1000,.05);
  last=now;
  if(coasting){
    const frames=seconds*60,decay=Math.pow(.925,frames);
    vx*=decay;vy*=decay;x+=vx*frames;y+=vy*frames;
    if(Math.abs(vx)+Math.abs(vy)<.15){vx=vy=0;coasting=false}
  }
  if(!paused){
    const hoverCol=pointer?Math.floor((pointer.x-x-tileW*.16+(pitchX-tileW)/2)/pitchX):null;
    const focused=field.querySelector('.stamp:focus-visible');
    const focusCol=focused?Number(focused.dataset.column):null;
    for(const lane of lanes.values()){
      const target=lane.column===hoverCol||lane.column===focusCol?0:1;
      lane.gain=target+(lane.gain-target)*Math.exp(-seconds*16);
      if(Math.abs(target-lane.gain)<.01)lane.gain=target;
      lane.offset+=lane.speed*lane.gain*seconds;
    }
  }
  paint();
  if(coasting||!paused)frame=requestAnimationFrame(advance);
}
function startCoast(){
  coasting=!reduce.matches;
  if(!coasting)vx=vy=0;
  requestMotion();
}
dialog.addEventListener('close',requestMotion);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopMotion();else requestMotion();
});
field.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  trackPointer(e);
  stopMotion();drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,lx:e.clientX,ly:e.clientY,time:performance.now(),moved:false};
});
field.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return;
  trackPointer(e);
  if(!drag){paint();return}
  if(drag.id!==e.pointerId)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5)return;
  if(!drag.moved){field.setPointerCapture(e.pointerId);field.classList.add('dragging');drag.moved=true}
  const dx=e.clientX-drag.lx,dy=e.clientY-drag.ly,now=performance.now(),dt=Math.max(8,now-drag.time);
  x+=dx;y+=dy;vx=.45*vx+.55*dx*16.67/dt;vy=.45*vy+.55*dy*16.67/dt;
  Object.assign(drag,{lx:e.clientX,ly:e.clientY,time:now});paint();
});
function release(e){
  if(drag?.id!==e.pointerId)return;
  if(e.type==='pointerup' && e.pointerType==='touch' && e.clientY-drag.sy>80 && e.clientY-drag.sy>Math.abs(e.clientX-drag.sx)){galleryBack.click();return}
  if(drag.moved){ignoreClick=true;setTimeout(()=>ignoreClick=false,0);if(performance.now()-drag.time>100)vx=vy=0;startCoast()}
  if(field.hasPointerCapture(e.pointerId))field.releasePointerCapture(e.pointerId);
  field.classList.remove('dragging');drag=null;requestMotion();
  if(e.pointerType!=='mouse'||e.type==='pointercancel'||!field.matches(':hover'))clearPointer();
  else paint();
}
field.onpointerup=release;field.onpointercancel=release;
field.onpointerleave=()=>{if(drag?.moved)return;drag=null;clearPointer();requestMotion()};
const galleryBack=document.querySelector('.rail a');
let returnDistance=0, lastWheelTime=0;
field.addEventListener('wheel',e=>{
  e.preventDefault();const factor=e.deltaMode===1?16:e.deltaMode===2?height:1;
  const now=performance.now();
  if(now-lastWheelTime>200 || e.deltaY>=0)returnDistance=0;
  lastWheelTime=now;
  if(e.deltaY<0 && -e.deltaY>Math.abs(e.deltaX)){
    returnDistance-=e.deltaY*factor;
    if(returnDistance>80){galleryBack.click();return}
  }
  x-=e.deltaX*factor;y-=e.deltaY*factor;
  vx=Math.max(-24,Math.min(24,-e.deltaX*factor*.16));vy=Math.max(-24,Math.min(24,-e.deltaY*factor*.16));paint();startCoast();
},{passive:false});
field.onkeydown=e=>{
  if(e.key==='PageUp'){e.preventDefault();galleryBack.click();return}
  const offset={ArrowRight:[-pitchX,0],ArrowLeft:[pitchX,0],ArrowDown:[0,-pitchY],ArrowUp:[0,pitchY]}[e.key];
  if(offset){e.preventDefault();stopMotion();x+=offset[0];y+=offset[1];paint();requestMotion()}
};
document.querySelector('.rail a').onclick=()=>sessionStorage.setItem('mole-return','0');
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
new ResizeObserver(layout).observe(field);layout();
