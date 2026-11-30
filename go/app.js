import {createCant} from './cant.js';
import {createWhere} from './where.js';
import {createSwim} from './swim.js';
import {renderDoorLink} from './door.js';
import {createGoing} from './going.js';
import {createSync} from './sync.js';
import {createThrough} from './through.js';
import {createPrompt} from './prompt.js';
import {createMarbleGame} from './marble.js';
import {createGlassPass,glassReference,lipBend} from './glass.js';
import {drawStudy,reelEase} from './previews.js';
// One identity per word. Color and expressive faces never change the order.
const WORDS = [
  {id:'where',label:'WHERE',title:'GO WHERE',color:'#ffffff',hoverColor:'#6ae554',type:'where',font:'Edu AU VIC WA NT Arrows',weight:600},
  {id:'going',label:'ING',title:'GOING',color:'#b5ffb9',type:'ING',prefix:'GO',font:'Host Grotesk',weight:700,join:true},
  {id:'gone',label:'NE',title:'GONE',color:'#7cc4ff',type:'ne',font:'Rubik Glitch',join:true},
  {id:'through',label:'THROUGH',title:'GO THROUGH',color:'#f9ea49',type:'through',font:'Struggle',tracking:-.09},
  {id:'prompt',label:'/PROMPT',title:'GO /PROMPT',color:'#d8d8cd',type:'/prompt_',font:'Grandiflora One'},
  {id:'crazy',label:'CRAZY',title:'GO CRAZY',color:'#f34b1b',type:'crazy',font:'Frijole'},
  {id:'on',label:'ON',title:'GO ON',color:'#fffbb7',type:'on',font:'Kola'},
  {id:'under-control',label:'UNDER CONTROL',title:'Gooo under control',prefix:'Gooo',color:'#8bb8ff',type:'under control',font:'Host Grotesk',weight:400},
  {id:'love',label:'LOVE',title:'GO LOVE',color:'#e88bd5',asset:'heart-white.svg',dimensions:[76,75]},
  {id:'swimming',label:'SWIM',title:'GO SWIMMING',color:'#3362f6',asset:'swim-light-blue.svg',dimensions:[189,77]},
  {id:'home',label:'HOME',title:'GO HOME',color:'#b3a7e7',asset:'home.svg',dimensions:[171.394,62.8059]},
  {id:'play',label:'PLAY',title:'GO PLAY',color:'#f9ea49',type:'play',font:'Sankofa Display'},
  {id:'cant',label:'CAN’T',title:'CAN’T GO',color:'#ff451d',type:'can’t',font:'Hyper Scrypt'},
  {id:'beyond',label:'BEYOND',title:'GO BEYOND',color:'#6ae554',type:'beyond',font:'Galada',weight:400,tracking:.04},
];
const SVG_NS='http://www.w3.org/2000/svg';
const landing=document.querySelector('#landing');
const reel=document.querySelector('#reel');
const stage=document.querySelector('#stage');
const prefix=document.querySelector('#prefix');
const announcement=document.querySelector('#announcement');
const ctx=document.createElement('canvas').getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const state={position:0,mode:'color',paused:reduced.matches,animation:null,lastInput:performance.now(),lastAdvance:performance.now(),lastMode:performance.now(),step:180,cap:110,selected:0,drag:null,direction:1,lastFrame:0,viewportScale:1,hovered:null,pointerWord:null,focusWord:null,autoSpeed:0};
let frameId,snapTimer;
const mod=(a,n)=>((a%n)+n)%n;

function textGlyph(text,font='Host Grotesk',weight=700,tracking=.025,color='#fff',cap=state.cap,line=null){
  const size=160;
  ctx.font=`${weight} ${size}px "${font}"`;
  ctx.letterSpacing=`${size*tracking}px`;
  const m=ctx.measureText(text);
  // The slash extends beyond both cap edges. Size the uppercase label by its letters.
  const ink=text==='/PROMPT'?ctx.measureText('PROMPT'):m;
  const asc=line?.asc??ink.actualBoundingBoxAscent,desc=line?.desc??ink.actualBoundingBoxDescent;
  const h=Math.max(1,asc+desc);
  // Signed bearing removes unequal invisible side bearings (especially Kola ON).
  const left=m.actualBoundingBoxLeft;
  const width=Math.max(1,left+m.actualBoundingBoxRight);
  const scale=cap/h;
  const svg=document.createElementNS(SVG_NS,'svg');
  svg.setAttribute('viewBox',`0 0 ${width} ${h}`);
  svg.setAttribute('width',width*scale);
  svg.setAttribute('height',cap);
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('glyph');
  const t=document.createElementNS(SVG_NS,'text');
  t.setAttribute('x',left);t.setAttribute('y',asc);
  t.setAttribute('font-family',font);t.setAttribute('font-weight',weight);
  t.setAttribute('font-size',size);t.setAttribute('letter-spacing',size*tracking);
  t.setAttribute('fill',color);t.textContent=text;
  svg.append(t);
  return {el:svg,width:width*scale};
}
function asset(name,dimensions,cap=state.cap){
  const [w,h]=dimensions,scale=cap/h;
  const slot=document.createElement('span');slot.className='asset-slot';
  slot.style.setProperty('--art-mask',`url("./assets/figma/${name}")`);
  slot.style.width=`${w*scale}px`;slot.style.height=`${cap}px`;
  const img=document.createElement('img');img.src=`./assets/figma/${name}`;img.alt='';
  img.width=w;img.height=h;img.draggable=false;img.style.transform=`scale(${scale})`;
  slot.append(img);return {el:slot,width:w*scale};
}
// One em scale and one writing baseline per pair, including room for ascenders and tails.
function measurePair(word){
  if(word.id==='swimming'||word.id==='home')return null; // The paired drawings share a coordinate grid.
  const font=word.font||SYMBOL_GO_FONTS[word.id];
  ctx.font=`${word.weight||400} 160px "${font}"`;
  ctx.letterSpacing='0px';
  const go=ctx.measureText(word.prefix||'go');
  const suffix=ctx.measureText(word.type||'love');
  return {asc:Math.max(go.actualBoundingBoxAscent,suffix.actualBoundingBoxAscent),
    desc:Math.max(go.actualBoundingBoxDescent,suffix.actualBoundingBoxDescent)};
}
function face(word,type,line=null){
  const wrap=document.createElement('span');wrap.className=`face face-${type?'type':'color'}`;
  let glyph;
  if(word.id==='love'||word.id==='cant'){
    // Keep the entire label visible beside its symbol, never underneath it.
    const isLove=word.id==='love';
    const symbol=isLove?asset(type?'heart-white.svg':'heart-color.svg',type?[76,75]:[74,73]):asset(type?'x-white.svg':'x-color.svg',type?[75.7612,73.5543]:[69.5342,67.5087]);
    symbol.el.classList.add('symbol-overlay');
    const label=textGlyph(type?(isLove?'love':word.type):word.label,type?(isLove?'Imperial Script':word.font):'Host Grotesk',type?400:700,.015,'#fff',state.cap,line);
    label.el.classList.add('text-behind');
    const labelX=symbol.width+state.cap*.15;
    label.el.style.position='absolute';label.el.style.left=`${labelX}px`;
    wrap.append(symbol.el,label.el);
    glyph={width:labelX+label.width};
  }else{
    glyph=type&&word.asset?asset(word.asset,word.dimensions):textGlyph(type?(word.type||word.label):word.label,type?(word.font||'Host Grotesk'):'Host Grotesk',type?(word.weight||400):700,type?(word.tracking??.015):.025,type?'#fff':word.color,state.cap,line);
    wrap.append(glyph.el);
  }
  wrap.style.width=`${glyph.width}px`;
  return {el:wrap,width:glyph.width};
}
const buttons=WORDS.map((word,i)=>{
  const button=document.createElement('a');button.href=`#/${word.id}`;button.className='word';button.dataset.id=word.id;
  button.setAttribute('aria-label',word.title);button.dataset.index=i;
  button.addEventListener('focus',()=>{
    if(button.matches(':focus-visible')){state.pointerWord=null;state.focusWord=i;syncHover();}
  });
  button.addEventListener('blur',()=>{if(state.focusWord===i)state.focusWord=null;syncHover();});
  reel.append(button);return button;
});
// Vector-only suffixes get a related existing face for GO; their original artwork stays intact.
const SYMBOL_GO_FONTS={love:'Imperial Script'};
let prefixFaces=[];
function updateAppearance(){
  landing.dataset.mode=state.mode;
  landing.dataset.preview=String(state.hovered!==null&&state.mode==='color');
  const active=WORDS[state.hovered];
  landing.style.setProperty('--hover-ink',active?.hoverColor??active?.color??'#fff');
  landing.dataset.colorHover=String(Boolean(active)&&state.mode!=='color');
  const expressiveHover=state.mode!=='standard'&&state.hovered!==null;
  prefix.dataset.hovered=String(expressiveHover);
  buttons.forEach((button,i)=>{
    button.dataset.target=String(i===state.hovered);
    button.dataset.hovered=String(expressiveHover&&i===state.hovered);
  });
  prefixFaces.forEach((face,i)=>{face.dataset.active=String(i===state.hovered);});
  render();
}
function syncHover(){
  const next=state.pointerWord??state.focusWord;
  if(next===state.hovered)return;
  state.hovered=next;
  clearTimeout(snapTimer);
  state.animation=null;state.autoSpeed=0;
  state.lastInput=performance.now();
  autoLeg=null;
  const now=state.lastInput;
  // Offset the preview from the menu so the hovered link stays under the pointer.
  const from=previewOffsetAt(now);
  const current=state.position+from;
  const target=next??state.position;
  const travel=nearestPosition(target,current)-current;
  previewMove={from,to:from+travel,start:now};
  if(next===null)state.lastInput=now-420; // brief grace while crossing the row gap
  updateAppearance();
}
function buildPrefix(base,lines){
  prefix.style.width=`${base.width}px`;prefix.style.height=`${state.cap}px`;
  const baseFace=document.createElement('span');baseFace.className='prefix-face prefix-base';
  baseFace.append(base.el);
  prefixFaces=WORDS.map((word,i)=>{
    const face=document.createElement('span');
    face.className='prefix-face prefix-character';
    if(word.id==='swimming'){
      face.append(asset('swim-go.svg',[90,77]).el);
    }else if(word.id==='home'){
      face.append(asset('home-go.svg',[67,word.dimensions[1]]).el);
    }else{
      const font=word.font||SYMBOL_GO_FONTS[word.id];
      const tracking=word.id==='love'?.04:(word.tracking??.015);
      face.dataset.font=font;
      face.append(textGlyph(word.prefix||'go',font,word.weight||400,tracking,'#fff',state.cap,lines[i]).el);
    }
    return face;
  });
  prefix.replaceChildren(baseFace,...prefixFaces);
}
function nearestPosition(index,from=state.position){return from+mod(index-from+WORDS.length/2,WORDS.length)-WORDS.length/2;}
function interaction(){clearTimeout(snapTimer);state.lastInput=performance.now();state.lastAdvance=state.lastInput;state.animation=null;}
function animateTo(to,duration=850){
  state.autoSpeed=0;
  if(reduced.matches){state.position=to;state.animation=null;state.lastAdvance=performance.now();render();return;}
  state.animation={from:state.position,to,start:performance.now(),duration};
}
function fitStage(){
  if(landing.hidden){
    const maxHeight=Math.min(70,Math.max(33,wordPage.clientHeight*.081));
    wordTitle.style.setProperty('--title-scale',Math.min(maxHeight/state.cap,wordTitle.parentElement.clientWidth/wordTitle.offsetWidth));
    return;
  }
  state.viewportScale=Math.min(stage.parentElement.clientWidth/stage.clientWidth,landing.clientHeight/stage.clientHeight);
  landing.style.setProperty('--stage-scale',String(state.viewportScale));
}
function layout(){
  const vw=stage.clientWidth;
  // Matching cap heights, rather than matching unequal font em boxes.
  let nominal=110;
  state.cap=nominal*.72;
  let go=textGlyph('GO');
  // Fit the longest word as a group; never shrink just one suffix.
  const available=vw-vw*.52-24;
  let maxWidth=Math.max(...WORDS.flatMap(w=>[face(w,false).width,face(w,true).width]));
  const total=maxWidth;
  if(total>available){state.cap*=available/total;nominal*=available/total;go=textGlyph('GO');}
  state.step=nominal*1.04;
  const lines=WORDS.map(measurePair);
  buildPrefix(go,lines);
  const suffixWidth=Math.max(...WORDS.flatMap(w=>[face(w,false).width,face(w,true).width]));
  const gap=state.cap*.48;
  const groupWidth=go.width*1.1+gap+suffixWidth;
  const left=(vw-groupWidth)/2+go.width*.1;
  landing.style.setProperty('--prefix-x',`${left-state.cap*.25}px`);
  landing.style.setProperty('--cap',`${state.cap}px`);
  state.prefixRight=left+go.width;state.gap=gap;
  buttons.forEach((b,i)=>{
    const color=face(WORDS[i],false),type=face(WORDS[i],true);
    const hover=face(WORDS[i],true,lines[i]);hover.el.className='face face-hover';
    hover.el.style.width=`${hover.width}px`;
    b.replaceChildren(color.el,type.el,hover.el);
    const label=color.el.querySelector('.glyph');
    b.style.setProperty('--label-width',label.getAttribute('width')+'px');
    b.style.setProperty('--color-width',`${color.width}px`);
    b.style.setProperty('--type-width',`${type.width}px`);
    b.style.setProperty('--hover-width',`${hover.width}px`);

  });
  fitStage();
  render();
}
function render(){
  const selected=state.hovered??mod(Math.round(state.position),WORDS.length);
  state.selected=selected;
  // One fixed horizontal anchor, including ING and NE.
  landing.style.setProperty('--reel-x',`${state.prefixRight+state.gap}px`);
  landing.dataset.selected=WORDS[selected].id;
  prefix.style.transform='translateY(-50%)';
  buttons.forEach((button,i)=>{
    const offset=mod(i-state.position+WORDS.length/2,WORDS.length)-WORDS.length/2;
    // Equal row pitch and ink heights throughout the readable area.
    // Only the entry/exit lip folds; no cumulative cylinder packing.
    const centerY=offset*state.step;
    const half=stage.clientHeight/2;
    const foldStart=half-state.cap*.85;
    const edge=Math.max(0,Math.min(1,(Math.abs(centerY)-foldStart)/(state.cap*1.1)));
    const scaleY=reduced.matches?1:Math.cos(edge*Math.PI*.46);
    if(i===state.hovered)prefix.style.transform=`translateY(calc(-50% + ${centerY}px)) scaleY(${scaleY})`;
    const visible=Math.abs(centerY)<half+state.cap/2;
    button.style.transform=`translateY(${centerY-state.cap/2}px) scaleY(${scaleY})`;
    button.style.opacity=reduced.matches?'1':String(1-edge);
    button.style.visibility=visible?'visible':'hidden';
    button.tabIndex=visible?0:-1;
    button.dataset.selected=String(i===selected);
    button.setAttribute('aria-current',i===selected?'true':'false');
  });
}
function togglePause(){
  state.paused=!state.paused;state.lastAdvance=performance.now();state.lastMode=state.lastAdvance;
  if(state.paused)animateTo(Math.round(state.position));
  announcement.textContent=state.paused?'Motion paused':'Motion resumed';
}
// Only actual mouse movement selects a new word. Moving rows beneath a stationary
// pointer must not trigger a chain of hover/leave events while the reel centers.
let pointerPosition=null;
landing.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||state.drag)return;
  if(pointerPosition&&e.clientX===pointerPosition.x&&e.clientY===pointerPosition.y)return;
  pointerPosition={x:e.clientX,y:e.clientY};
  const button=e.target.closest('.word');
  state.pointerWord=button?Number(button.dataset.index):null;
  state.focusWord=null;
  syncHover();
});
landing.addEventListener('click',e=>{
  if(state.drag?.moved){e.preventDefault();return;}
  const link=e.target.closest('.word');
  if(link)return;
  const nextMode={color:'type',type:'standard',standard:'color'};
  state.mode=nextMode[state.mode];
  state.pointerWord=null;state.focusWord=null;syncHover();
  updateAppearance();
  announcement.textContent={type:'Black and white, expressive type',standard:'Black and white, standard type',color:'Color'}[state.mode];
});
landing.addEventListener('pointerleave',()=>{
  pointerPosition=null;state.pointerWord=null;syncHover();
});
landing.addEventListener('wheel',e=>{
  e.preventDefault();
  const target=state.animation?.to??state.position;
  interaction();
  state.pointerWord=null;state.focusWord=null;syncHover();
  const delta=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*landing.clientHeight:e.deltaY;
  if(delta)state.direction=Math.sign(delta);
  const scaledDelta=delta/state.viewportScale;
  const travel=Math.max(-state.step*2,Math.min(state.step*2,scaledDelta))/state.step*.65;
  if(reduced.matches){state.position+=travel;render();}
  else animateTo(target+travel);
  clearTimeout(snapTimer);
  snapTimer=setTimeout(()=>animateTo(Math.round(state.animation?.to??state.position)),180);
},{passive:false});
landing.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  state.drag={y:e.clientY,position:state.position,moved:false,id:e.pointerId,lastY:e.clientY,lastTime:performance.now(),velocity:0};
});
landing.addEventListener('pointermove',e=>{
  if(!state.drag||e.pointerId!==state.drag.id)return;
  const delta=state.drag.y-e.clientY;
  if(Math.abs(delta)>6){
    if(!state.drag.moved)landing.setPointerCapture(e.pointerId);
    state.drag.moved=true;state.pointerWord=null;state.focusWord=null;syncHover();interaction();
    const now=performance.now(),elapsed=Math.max(8,now-state.drag.lastTime);
    state.drag.velocity=(state.drag.lastY-e.clientY)/state.viewportScale/state.step/elapsed;
    state.drag.lastY=e.clientY;state.drag.lastTime=now;
    if(state.drag.velocity)state.direction=Math.sign(state.drag.velocity);
    state.position=state.drag.position+delta/state.viewportScale/state.step;render();
  }
});
function finishDrag(e){
  if(!state.drag||e.pointerId!==state.drag.id)return;
  if(state.drag.moved){
    const velocity=performance.now()-state.drag.lastTime<100?state.drag.velocity:0;
    animateTo(Math.round(state.position+Math.max(-1.5,Math.min(1.5,velocity*180))));
  }
  if(landing.hasPointerCapture(e.pointerId))landing.releasePointerCapture(e.pointerId);
  setTimeout(()=>{state.drag=null;},0);
}
landing.addEventListener('pointerup',finishDrag);landing.addEventListener('pointercancel',finishDrag);
document.addEventListener('keydown',e=>{
  if(landing.hidden)return;
  if(e.key==='t'||e.key==='T'){landing.click();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();const target=state.animation?.to??Math.round(state.position);
    state.pointerWord=null;state.focusWord=null;syncHover();
    interaction();state.direction=e.key==='ArrowDown'?1:-1;animateTo(target+state.direction);
  }else if(e.code==='Space'){e.preventDefault();togglePause();}
});
const previewPanel=document.querySelector('#preview-panel');
const display=document.querySelector('#glass-reel');
const glass=display.getContext('2d',{alpha:false});
const renderGlass=createGlassPass();
const scene=document.createElement('canvas');
const sceneCtx=scene.getContext('2d',{alpha:false});
const artwork=document.createElement('canvas');

let autoLeg=null;
let previewMove={from:0,to:0,start:0};
function previewOffsetAt(now){
  const progress=Math.min(1,Math.max(0,(now-previewMove.start)/310));
  if(reduced.matches||progress===1)return previewMove.to;
  return previewMove.from+(previewMove.to-previewMove.from)*reelEase(progress);
}
function paintReelPreview(now){
  const resolution=Math.min(devicePixelRatio||1,3);
  const w=Math.max(1,Math.round(previewPanel.clientWidth*resolution));
  const h=Math.max(1,Math.round(previewPanel.clientHeight*resolution));
  if(display.width!==w||display.height!==h){
    display.width=scene.width=w;display.height=scene.height=h;
  }
  const referenceScale=Math.min(w/glassReference.frameWidth,h/glassReference.frameHeight);
  const width=538*referenceScale;
  const height=width*720/538,pitch=width*803/538;
  // Draw at the physical size of the largest (centered) specimen.
  const artWidth=Math.max(1,Math.ceil(width*1.2));
  if(artwork.width!==artWidth){
    artwork.width=artWidth;artwork.height=Math.ceil(artWidth*428/320);
  }
  const previewPosition=state.position+previewOffsetAt(now);
  const first=Math.ceil(previewPosition-(h+height)/(2*pitch));
  const last=Math.floor(previewPosition+(h+height)/(2*pitch));
  sceneCtx.fillStyle='white';sceneCtx.fillRect(0,0,w,h);
  for(let i=first;i<=last;i++){
    const distance=i-previewPosition,cy=h/2+distance*pitch;
    drawStudy(artwork,WORDS[mod(i,WORDS.length)],reduced.matches?0:now/1000,null);
    sceneCtx.save();sceneCtx.beginPath();
    sceneCtx.roundRect((w-width)/2,cy-height/2,width,height,width/2);sceneCtx.clip();
    const scale=1+.2*(1-Math.min(1,Math.abs(distance)));
    sceneCtx.drawImage(artwork,(w-width*scale)/2,cy-height*scale/2,width*scale,height*scale);
    sceneCtx.restore();
  }
  // Composite the moving artwork first. The stationary lens bends its silhouette
  // and its interior together. The central area is copied without resampling.
  if(renderGlass?.(scene,glass))return;
  const rim=Math.max(1,Math.round(glassReference.depth*referenceScale));
  glass.fillStyle='white';glass.fillRect(0,0,w,h);
  glass.drawImage(scene,0,rim,w,h-2*rim,0,rim,w,h-2*rim);
  for(let y=0;y<rim;y++){
    const t=y/rim,falloff=(1-t)**3;
    const spread=1+.12*falloff-.025*Math.sin(Math.PI*t)**2;
    const sampleY=y+.5+rim*lipBend*(1-(y+.5)/rim)**3;
    const dx=(w/2+glassReference.x*referenceScale)*(1-spread);
    glass.drawImage(scene,0,sampleY-.5,w,1,dx,y,w*spread,1);
    glass.drawImage(scene,0,h-sampleY-.5,w,1,dx,h-y-1,w*spread,1);
  }
}
function tick(now){
  if(pageIndex!==-1){
    if(WORDS[pageIndex].id==='play')marbles.frame(now);
    else if(WORDS[pageIndex].id==='under-control')sync.frame(now);
    else if(WORDS[pageIndex].id==='swimming')swim.frame(now);
    else if(WORDS[pageIndex].id==='cant')cant.frame(now);
    else if(WORDS[pageIndex].id==='where')where.frame(now);
    else if(WORDS[pageIndex].id==='through')through.frame(now);
    else if(WORDS[pageIndex].id==='prompt')promptStudy.frame(now);
    else if(WORDS[pageIndex].id!=='going')drawStudy(detailCanvas,WORDS[pageIndex],reduced.matches?0:now/1000,detailPointer);
    frameId=requestAnimationFrame(tick);
    return;
  }
  if(state.animation){
    const a=state.animation,t=Math.min(1,(now-a.start)/a.duration),eased=1-Math.pow(1-t,4);
    state.position=a.from+(a.to-a.from)*eased;
    if(t===1){state.animation=null;state.position=mod(state.position,WORDS.length);state.lastAdvance=now;}
    render();
  }
  const autoplay=!state.paused&&state.hovered===null&&!state.drag&&!state.animation&&now-state.lastInput>600;
  if(autoplay){
    if(!autoLeg){
      const from=state.position;
      const to=state.direction>0?Math.floor(from)+1:Math.ceil(from)-1;
      autoLeg={from,to,start:now,duration:Math.max(1,2000*Math.abs(to-from))};
    }
    const progress=Math.min(1,(now-autoLeg.start)/autoLeg.duration);
    state.position=autoLeg.from+(autoLeg.to-autoLeg.from)*reelEase(progress);
    if(progress===1){state.position=mod(autoLeg.to,WORDS.length);autoLeg=null;}
    render();
  }else autoLeg=null;
  paintReelPreview(now);
  frameId=requestAnimationFrame(tick);
}
const wordPage=document.querySelector('#word-page');
const wordTitle=document.querySelector('#word-title');
const backLink=document.querySelector('#back-to-reel');
const detailCanvas=document.querySelector('#detail-study');
const door=document.querySelector('#page-door');
const marbles=createMarbleGame(()=>{location.hash=door.hash;});
const cant=createCant(document.querySelector('#cant-study'));
const where=createWhere(document.querySelector('#where-study'),()=>{location.hash=door.hash;});
const swim=createSwim(document.querySelector('#swim-water'));
const going=createGoing();
const sync=createSync();
const promptStudy=createPrompt();
const through=createThrough(()=>{location.hash=door.hash;});
let detailPointer=null;
wordPage.addEventListener('pointermove',event=>{
  if(['play','going','under-control','through','prompt','swimming','where','cant'].includes(WORDS[pageIndex]?.id))return;
  const rect=detailCanvas.getBoundingClientRect();
  detailPointer={x:Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width)),y:Math.min(1,Math.max(0,(event.clientY-rect.top)/rect.height))};
});
wordPage.addEventListener('pointerleave',()=>{detailPointer=null;});
let pageIndex=-1;
function showRoute(fromLanding=false){
  if(location.hash==='#/in-sync')history.replaceState(history.state,'','#/under-control');
  const index=WORDS.findIndex(word=>location.hash===`#/${word.id}`);
  const previous=pageIndex;
  pageIndex=index;
  const playing=WORDS[index]?.id==='play';
  wordPage.classList.toggle('playing-marbles',playing);
  marbles.show(playing);
  landing.hidden=index!==-1;
  wordPage.hidden=index===-1;
  cant.show(WORDS[index]?.id==='cant');
  const directing=WORDS[index]?.id==='where';
  wordPage.classList.toggle('drawing-where',directing);
  where.show(directing);
  const swimming=WORDS[index]?.id==='swimming';
  wordPage.classList.toggle('drawing-swim',swimming);
  swim.show(swimming);
  const drawing=WORDS[index]?.id==='going';
  wordPage.classList.toggle('drawing-going',drawing);
  going.show(drawing);
  const syncing=WORDS[index]?.id==='under-control';
  wordPage.classList.toggle('drawing-sync',syncing);
  sync.show(syncing);
  const squeezing=WORDS[index]?.id==='through';
  wordPage.classList.toggle('drawing-through',squeezing);
  through.show(squeezing);
  const prompting=WORDS[index]?.id==='prompt';
  wordPage.classList.toggle('drawing-prompt',prompting);
  promptStudy.show(prompting);
  if(index!==-1){
    const next=WORDS[(index+1)%WORDS.length];
    door.href='#/'+next.id;
    door.setAttribute('aria-label','Enter '+next.title);
    door.title='Enter '+next.title;
    door.hidden=playing||squeezing||directing;
    wordPage.dataset.scene=WORDS[index].id;
    if(!playing){
      const sideByScene={gone:'bottom',crazy:'left',swimming:'left',beyond:'bottom'};
      renderDoorLink(door,sideByScene[WORDS[index].id]||'right');
    }
    if(fromLanding)history.replaceState({fromReel:true},'');
    cancelAnimationFrame(frameId);interaction();
    state.pointerWord=null;state.focusWord=null;syncHover();
    const suffix=buttons[index].querySelector('.face-hover').cloneNode(true);
    const go=prefixFaces[index].cloneNode(true);
    wordTitle.style.height=state.cap+'px';
    wordTitle.style.gap=(WORDS[index].join?0:state.cap*.28)+'px';
    wordTitle.replaceChildren(...(WORDS[index].id==='cant'?[suffix,go]:[go,suffix]));
    if(drawing){
      const title=document.createElement('span');
      title.className='going-title';
      title.textContent='GOING';
      title.style.fontSize=(state.cap/ .72)+'px';
      wordTitle.replaceChildren(title);
    }
    wordTitle.setAttribute('aria-label',WORDS[index].title);
    document.title=WORDS[index].title;
    fitStage();
    (directing?where.board:playing?marbles.board:backLink).focus({preventScroll:true});
    detailPointer=null;
    state.lastFrame=0;
    if(!document.hidden)frameId=requestAnimationFrame(tick);
  }else{
    document.title='GO';
    fitStage();
    if(previous!==-1){
      state.position=nearestPosition(previous);state.lastInput=performance.now();
      render();
      // Restore keyboard location without turning a return visit into a hover.
      buttons[previous].focus({preventScroll:true});
      state.focusWord=null;syncHover();
      previewMove={from:0,to:0,start:0};
    }
    state.lastFrame=0;
    cancelAnimationFrame(frameId);
    if(!document.hidden)frameId=requestAnimationFrame(tick);
  }
}
backLink.addEventListener('click',event=>{
  if(history.state?.fromReel&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){
    event.preventDefault();history.back();
  }
});
addEventListener('resize',fitStage);
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(frameId);state.lastFrame=0;state.lastAdvance=performance.now();state.lastMode=state.lastAdvance;
  if(!document.hidden)frameId=requestAnimationFrame(tick);
});
reduced.addEventListener('change',()=>{if(reduced.matches&&!state.paused)togglePause();});
await Promise.all([...new Set(WORDS.filter(w=>w.font).map(w=>`${w.weight||400} 160px "${w.font}"`)), '700 160px "Host Grotesk"', '400 160px "Imperial Script"'].map(font=>document.fonts.load(font)));
await document.fonts.ready;
layout();
landing.dataset.ready='true';
showRoute();
addEventListener('hashchange',event=>{
  const oldHash=new URL(event.oldURL).hash;
  showRoute(!oldHash||oldHash==='#');
});
