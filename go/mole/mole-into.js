import './mole-burrow-art.js';
import {burrowScene, galleryScenes as scenes} from './mole-scenes.js';
import {showNotes} from './mole-notes.js';
const descent=document.querySelector('.descent');
const room=document.querySelector('.room');
const video=room.querySelector('video');
const start=room.querySelector('.start-film');
const descend=room.querySelector('.descend');
const label=room.querySelector('.film-label');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const key=new URLSearchParams(location.search).get('scene');
const scene=(key!==null && scenes[Number(key)]) || burrowScene;
showNotes(scene);
video.poster=scene.image;
video.setAttribute('aria-label',scene.caption);
start.setAttribute('aria-label','Play '+scene.caption);
room.querySelector('footer p').textContent=scene.caption;
label.textContent=scene.film;
const stamp=room.querySelector('.selected-stamp');
stamp.querySelector('img').src=scene.image;
stamp.querySelector('span').textContent=scene.caption;
if(scene.clip)video.src=scene.clip;
else {
  const watch=document.createElement('a');
  watch.href=scene.url;watch.target='_blank';watch.rel='noopener';
  watch.textContent='Watch the episode ↗';label.replaceChildren(watch);
}
function enterRoom(){
  window.scrollTo({top:descent.offsetHeight-room.offsetHeight,behavior:reduced.matches?'instant':'smooth'});
}
descend.addEventListener('click',enterRoom);
if(location.hash==='#screening') requestAnimationFrame(()=>window.scrollTo({top:descent.offsetHeight-room.offsetHeight,behavior:'instant'}));
let underground;
function update(){
  const distance=descent.offsetHeight-room.offsetHeight;
  const progress=Math.min(1,Math.max(0,scrollY/Math.max(1,distance)));
  const sink=Math.min(1,progress/.60);
  const below=Math.max(0,(progress-.60)/.40);
  room.style.setProperty('--sink',sink);
  room.style.setProperty('--progress',below);
  room.classList.toggle('under',progress>.77);
  const arrived=progress>=.96;
  if(arrived===underground)return;
  underground=arrived;
  if(!arrived){video.pause();if(video.controls)video.load();video.controls=false}
  room.classList.toggle('arrived',arrived);
  label.hidden=!arrived;descend.hidden=arrived;start.hidden=!arrived||video.controls;
  if(arrived&&document.activeElement===descend)start.focus({preventScroll:true});
}
start.addEventListener('click',async()=>{
  if(!scene.clip){window.open(scene.url,'_blank','noopener,noreferrer');return}
  video.controls=true;start.hidden=true;video.focus({preventScroll:true});
  try{await video.play()}catch{if(underground)start.hidden=false}
});
window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);update();

const galleryURL='./mole-gallery.html?reveal#'+scenes.indexOf(scene);
room.querySelector('.return').href=galleryURL;
let swipeStart, swipeX, startedAtTop;
room.addEventListener('touchstart',event=>{
  const touch=event.touches[0];
  swipeStart=touch.clientY;swipeX=touch.clientX;startedAtTop=scrollY<=1 && event.touches.length===1;
},{passive:true});
room.addEventListener('touchend',event=>{
  const touch=event.changedTouches[0], dy=touch.clientY-swipeStart;
  if(Math.abs(dy)<=Math.abs(touch.clientX-swipeX))return;
  if(startedAtTop && dy>55 && scrollY<=1)location.assign(galleryURL);
  else if(!underground && dy < -38)enterRoom();
},{passive:true});
let upwardDistance=0,lastWheel=0;
room.addEventListener('wheel',event=>{
  if(event.ctrlKey || Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
  const now=performance.now();
  if(now-lastWheel>200 || event.deltaY>=0 || scrollY>1)upwardDistance=0;
  lastWheel=now;
  if(scrollY<=1 && event.deltaY<0){
    event.preventDefault();
    upwardDistance-=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    if(upwardDistance>=55)location.assign(galleryURL);
    return;
  }
  if(underground || event.deltaY<=0)return;
  event.preventDefault();
  if(!room.dataset.descending){room.dataset.descending='true';enterRoom()}
},{passive:false});
window.addEventListener('scrollend',()=>{delete room.dataset.descending});
