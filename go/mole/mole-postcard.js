import './mole-gone.js';
import {animateWalk} from './mole-walk.js';
import {cutouts} from './mole-cutouts.js';
import {burrowScene, galleryScenes} from './mole-scenes.js';

const key=new URLSearchParams(location.search).get('scene');
const scene=(key !== null && galleryScenes[Number(key)]) || burrowScene;
const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
const sheet=document.querySelector('.sheet'), undo=document.querySelector('.undo'), pack=document.querySelector('.pack');
const placements=[], history=[];
const labels={armchair:'Friends in an armchair',burrow:'Molehill',snail:'Riding a snail',thinking:'Thinking mole',rabbit:'Jumping rabbit',mouse:'Running mouse',roadster:'Driving with a friend',rocket:'Rocket',motorbike:'Motorbike with frog',touring:'Touring car',frog:'Frog',hare:'Hare',hedgehog:'Hedgehog on wheels'};
const stickers = [...Object.entries(labels).map(([id,label])=>({id,label})), ...Object.values(cutouts).flat()];
const walkers=document.querySelector('.walkers');
const trail=document.querySelector('.going');
animateWalk(walkers);
const travelingCard=trail.querySelector('.travel-card');
const travelBrush=travelingCard.getContext('2d');
function walk(){
  const distance=trail.offsetHeight-window.innerHeight;
  const progress=Math.min(1,Math.max(0,-trail.getBoundingClientRect().top/Math.max(1,distance)));
  const entering=Math.min(1,Math.max(0,(window.innerHeight-trail.getBoundingClientRect().top)/(window.innerHeight*.95)));
  trail.style.setProperty('--card-scale',String(.64+1.65*entering));
  trail.style.setProperty('--card-opacity',String(1-entering*entering));
  trail.style.setProperty('--arrival',String(entering*entering));
  const titleWidth = 0;
  const startX = titleWidth + window.innerWidth * .06;
  const endX = window.innerWidth + startX;
  const travel = Math.min(1, progress / .9);
  walkers.style.left = (startX + (endX-startX)*travel) + 'px';
  trail.style.setProperty('--exit', String(1 - Math.max(0,(progress-.9)/.1)));
}
window.addEventListener('scroll',walk,{passive:true});
window.addEventListener('resize',walk);
walk();
const images={}, buttons={};
function loadImage(url){const img=new Image();img.src=url;return img.decode().then(()=>img)}
const poster=await loadImage(scene.image), grain=await loadImage('./assets/mole/grain.png');
await document.fonts.load('900 38px Fraunces');
function render(){
  ctx.fillStyle='#f6eaca';ctx.fillRect(0,0,1500,1000);
  ctx.globalAlpha=.12;ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,1500,1000);ctx.globalAlpha=1;
  ctx.fillStyle='#204128';ctx.font='900 38px Fraunces';ctx.fillText('The Little Mole',58,85);
  ctx.font='900 25px Fraunces';ctx.fillText(scene.caption,58,943);
  ctx.fillStyle='#fff8dc';ctx.fillRect(1200,40,254,185);const scale=Math.min(232/poster.naturalWidth,163/poster.naturalHeight);
  const w=poster.naturalWidth*scale,h=poster.naturalHeight*scale;
  ctx.drawImage(poster,1327-w/2,132.5-h/2,w,h);
  for(const p of placements){
    const img=images[p.id];ctx.save();ctx.shadowColor='#fff9e9';ctx.shadowBlur=5;ctx.drawImage(img,p.x-p.w/2,p.y-p.h/2,p.w,p.h);ctx.restore();
  }
  for(const [id,btn] of Object.entries(buttons))btn.disabled=placements.some(p=>p.id===id);
  travelBrush.drawImage(canvas,0,0,travelingCard.width,travelingCard.height);
  undo.disabled=!history.length;
}
function checkpoint(){history.push(placements.map(p=>({...p})))}
function point(e){const b=canvas.getBoundingClientRect();return {x:(e.clientX-b.left)*1500/b.width,y:(e.clientY-b.top)*1000/b.height}}
function move(p,x,y){p.x=Math.max(p.w/2,Math.min(1500-p.w/2,x));p.y=Math.max(p.h/2,Math.min(1000-p.h/2,y));render()}
function place(id,x,y){
  if(placements.some(p=>p.id===id))return;
  checkpoint();const img=images[id],scale=Math.min(395/img.naturalWidth,350/img.naturalHeight);
  const p={id,w:img.naturalWidth*scale,h:img.naturalHeight*scale};placements.push(p);move(p,x,y);
}
let cancelPeel;
function clearPeel(){cancelPeel?.()}
window.addEventListener('blur',clearPeel);
window.addEventListener('pagehide',clearPeel);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearPeel()});
for(const {id,label} of stickers){
  const btn=document.createElement('button');btn.className='sticker';btn.disabled=true;btn.setAttribute('aria-label','Add '+label);buttons[id]=btn;sheet.append(btn);
  const img=await loadImage('./assets/mole/stickers/'+id+'.webp');img.alt='';img.draggable=false;images[id]=img;btn.append(img);
  let origin,ghost;
  function finish(){
    ghost?.remove();ghost=null;origin=null;
    if(cancelPeel===finish)cancelPeel=null;
  }
  btn.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    clearPeel();origin={x:e.clientX,y:e.clientY,pointer:e.pointerId};
    cancelPeel=finish;btn.setPointerCapture(e.pointerId);
  };
  btn.onpointermove=e=>{
    if(origin?.pointer!==e.pointerId)return;
    if(!e.buttons||!btn.hasPointerCapture(e.pointerId)){finish();return}
    if(!ghost&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>5){ghost=img.cloneNode();ghost.className='peeling';document.body.append(ghost)}
    if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'}
  };
  btn.onpointerup=e=>{
    if(origin?.pointer!==e.pointerId)return;
    const dropped=Boolean(ghost);finish();
    if(dropped){const {x,y}=point(e);if(x>=0&&x<=1500&&y>=0&&y<=1000)place(id,x,y)}
    else place(id,500+placements.length%3*230,420+placements.length%2*170);
  };
  btn.onlostpointercapture=btn.onpointercancel=e=>{if(origin?.pointer===e.pointerId)finish()};
  btn.onclick=e=>{if(e.detail===0)place(id,750,500)};
}
let dragging;
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  const {x,y}=point(e);const i=placements.findLastIndex(p=>Math.abs(x-p.x)<=p.w/2&&Math.abs(y-p.y)<=p.h/2);
  if(i<0)return;
  checkpoint();const [p]=placements.splice(i,1);placements.push(p);
  dragging={p,dx:p.x-x,dy:p.y-y};canvas.setPointerCapture(e.pointerId);render();
};
canvas.onpointermove=e=>{if(dragging&&canvas.hasPointerCapture(e.pointerId)){const {x,y}=point(e);move(dragging.p,x+dragging.dx,y+dragging.dy)}};
canvas.onlostpointercapture=()=>{dragging=null};
undo.onclick=()=>{placements.splice(0,placements.length,...history.pop());render()};
pack.onclick=()=>{const a=document.createElement('a');a.download='little-mole-postcard.png';a.href=canvas.toDataURL('image/png');a.click()};
render();pack.disabled=false;
