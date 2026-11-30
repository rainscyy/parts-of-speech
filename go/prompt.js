import {createPromptTimeline,fragments,hashText,defaultSteering} from './prompt-model.js';
const PAPER='#f1ebe3',INK='#302e30';
const colors=['46,62,232','255,120,117','5,151,94','255,196,47','112,76,213'];
const code='const direction = prompt.next(); stream { delta: token } / language / 0123456789 () => return path; ';
function field(canvas){
 const ctx=canvas.getContext('2d');
 let w=0,h=0,letters=[],dpr=1;
 function resize(width,height,pixelRatio=1){
  if(w===width&&h===height&&dpr===pixelRatio)return;
  w=width;h=height;dpr=pixelRatio;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  letters=[];
  const size=w<600?11:13,step=size*1.12,line=size*1.43;
  for(let col=0;col<w/step+2;col++)for(let row=0;row<h/line+2;row++){
   const seed=hashText(col+':'+row),band=Math.sin(col*.31)+Math.cos(row*.16+col*.08);
   if(band<-.45||(seed%17===0))continue;
   const source=(Math.floor(col/9)+Math.floor(row/12))%fragments.length;
   const sample=source%3===0?fragments[source].translated:source%3===1?fragments[source].text:code;
   letters.push({x:col*step,y:row*line,c:[...sample][(row+col*7)%[...sample].length],source,seed});
  }
 }
 function draw(state,pointer=null,preview=false){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=PAPER;ctx.fillRect(0,0,w,h);
  const sx=state.x*w,sy=state.y*h,t=state.phase;
  // The pigments blend on paper. Type is printed on its own sharp layer.
  for(let i=0;i<7;i++){
   const bx=(i<3?state.x+Math.sin(i*2.3+t*.22)*.13:.12+(i-3)*.25+Math.sin(t*.2+i)*.06)*w;
   const by=(i<3?state.y+Math.cos(i*2.5+t*.28)*.11:.49+Math.sin(i*3+t*.3)*.31)*h;
   const radius=Math.min(w,h)*(.145+(i%3)*.024);
   ctx.save();ctx.translate(bx,by);ctx.rotate(i*.9+.15*Math.sin(t*.2));ctx.scale(1.3,.78+.14*Math.sin(i));
   const g=ctx.createRadialGradient(-radius*.16,-radius*.08,0,0,0,radius);
   const pigment=colors[i%colors.length];
   for(const [offset,alpha] of [[0,.97],[.32,.92],[.54,.75],[.72,.38],[.88,.08],[1,0]]){
    g.addColorStop(offset,`rgba(${pigment},${alpha})`);
   }
   ctx.fillStyle=g;ctx.fillRect(-radius,-radius,2*radius,2*radius);ctx.restore();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${w<600?11:13}px "SFMono-Regular",Consolas,monospace`;
  for(const l of letters){
   const dx=l.x-sx,dy=l.y-sy,d=Math.hypot(dx,dy),push=Math.exp(-d*d/(w*.12)**2);
   let x=l.x+Math.sin(l.y*.012+t*.8+l.x*.005)*(9+state.energy*12)+dx*push*.18;
   let y=l.y+Math.cos(l.x*.014+t*.65)*8+dy*push*.18;
   if(pointer){const pd=Math.hypot(x-pointer.x,y-pointer.y);if(pd<80){x+=(x-pointer.x)*(1-pd/80)*.25;y+=(y-pointer.y)*(1-pd/80)*.25;}}
   const lit=l.source===state.source&&state.stage!=='ready';
   ctx.fillStyle=lit?'rgba(35,30,44,.94)':'rgba(42,38,40,.82)';
   if(lit&&l.seed%8===0){ctx.fillStyle='rgba(255,248,211,.75)';ctx.fillRect(x-6,y-8,12,16);ctx.fillStyle=INK;}
   ctx.fillText(l.c,x,y);
  }
  if(state.stage!=='ready'){
   ctx.strokeStyle='rgba(55,46,52,.26)';ctx.lineWidth=.65;
   for(const id of state.links){const a=letters.find(l=>l.source===id&&l.y>h*.22);if(!a)continue;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+sx)/2,sy-50,sx,sy);ctx.stroke();}
  }
  ctx.beginPath();ctx.arc(sx,sy,preview?7:11,0,Math.PI*2);ctx.strokeStyle='rgba(255,255,255,.92)';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.arc(sx,sy,2.3,0,Math.PI*2);ctx.fillStyle=INK;ctx.fill();
  if(!preview){
   const fade=ctx.createLinearGradient(0,h*.76,0,h);fade.addColorStop(0,'rgba(241,235,227,0)');fade.addColorStop(1,'rgba(241,235,227,.94)');ctx.fillStyle=fade;ctx.fillRect(0,h*.76,w,h*.24);
  }
 }
 return {resize,draw};
}
const dimensions={tone:['tender','sober','wondrous','wild'],pace:['linger','steady','rush'],surprise:['familiar','explore','unexpected']};
const clamp=v=>Math.max(0,Math.min(1,v));
const quality=(key,c)=>dimensions[key][Math.round(c.value*(dimensions[key].length-1))];
export function createPrompt(){
 const host=document.querySelector('#prompt-study'),canvas=host.querySelector('canvas'),renderer=field(canvas),model=createPromptTimeline();
 const form=host.querySelector('form'),input=host.querySelector('textarea'),submit=host.querySelector('[type=submit]'),pause=host.querySelector('[data-action=pause]'),back=host.querySelector('[data-action=back]'),range=host.querySelector('.prompt-timeline'),branches=host.querySelector('select');
 const output=host.querySelector('.prompt-result'),stage=host.querySelector('.prompt-stage'),position=host.querySelector('.prompt-position'),page=host.querySelector('.prompt-page'),gutter=host.querySelector('.prompt-gutter'),empty=host.querySelector('.prompt-empty'),lock=host.querySelector('.prompt-lock');
 const fan=host.querySelector('.prompt-fan'),fanKnob=fan.querySelector('.fan-knob'),fanLink=fan.querySelector('.fan-link'),fanLabels=fan.querySelector('.fan-labels'),vector=host.querySelector('.prompt-vector'),qRange=host.querySelector('.prompt-quality'),sRange=host.querySelector('.prompt-strength');
 let active=false,last=0,shown='',branchCount=0,settings=defaultSteering(),dimension='tone',dragging=false,beforeDrag='',selectionStart=null,painted='',ui='';
 const NS='http://www.w3.org/2000/svg';
 function resize(){if(active){renderer.resize(host.clientWidth,host.clientHeight,Math.min(devicePixelRatio||1,3));painted='';ui='';}}
 new ResizeObserver(resize).observe(host);
 function steering(){
  const c=settings[dimension],angle=(160-c.value*140)*Math.PI/180,r=35+c.strength*105,x=200+Math.cos(angle)*r,y=18+Math.sin(angle)*r;
  fanKnob.setAttribute('cx',x);fanKnob.setAttribute('cy',y);fanLink.setAttribute('d',`M200 18L${x} ${y}`);
  fan.querySelector('.fan-active').setAttribute('d',`M${200+Math.cos(angle-.09)*r} ${18+Math.sin(angle-.09)*r} A${r} ${r} 0 0 1 ${200+Math.cos(angle+.09)*r} ${18+Math.sin(angle+.09)*r}`);
  vector.textContent=`${dimension}: ${quality(dimension,c)} · ${Math.round(c.strength*100)}%`;
  qRange.value=Math.round(c.value*100);sRange.value=Math.round(c.strength*100);
  qRange.setAttribute('aria-valuetext',quality(dimension,c));
  fanLabels.replaceChildren(...dimensions[dimension].map((label,i,all)=>{const a=(160-i/(all.length-1)*140)*Math.PI/180,t=document.createElementNS(NS,'text');t.setAttribute('x',200+Math.cos(a)*163);t.setAttribute('y',22+Math.sin(a)*151);t.setAttribute('text-anchor','middle');t.textContent=label;t.classList.toggle('chosen',label===quality(dimension,c));return t;}));
  host.querySelectorAll('[data-dimension]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.dimension===dimension);b.querySelector('output').textContent=quality(b.dataset.dimension,settings[b.dataset.dimension]);});
  lock.textContent=settings.lock?'“'+settings.lock+'” ×':'Click a generated word to carry it into the next passage.';
  lock.classList.toggle('has-lock',!!settings.lock);lock.disabled=!settings.lock;
  host.dataset.lock=settings.lock;host.dataset.tone=quality('tone',settings.tone);
 }
 function words(text){
  const parts=text.split(/(\s+)/);output.replaceChildren(...parts.map(word=>{
   if(/^\s+$/.test(word))return document.createTextNode(word);
   const el=document.createElement('span');el.textContent=word;el.dataset.word=word;el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label','Hold '+word);
   const clean=word.replace(/[“”.,;!?]/g,'').toLowerCase();el.classList.toggle('held',!!settings.lock&&settings.lock.toLowerCase().includes(clean)&&clean.length>1);return el;
  }));
  const lines=Math.max(1,Math.ceil(output.offsetHeight/parseFloat(getComputedStyle(output).lineHeight)));
  gutter.replaceChildren(...Array.from({length:lines},(_,i)=>{const n=document.createElement('span');n.textContent=String(i+1).padStart(2,'0');return n;}));
 }
 function update(){
  const b=model.branch,f=model.frame;
  host.dataset.started=String(!!b);
  host.dataset.cursor=String(model.cursor);host.dataset.head=String(model.head);host.dataset.branch=String(b?.id||0);host.dataset.playing=String(model.playing);
  pause.disabled=!b;back.disabled=!b||model.cursor===0;range.disabled=!b;branches.disabled=!b;
  pause.textContent=model.playing?'Pause':b&&model.cursor===b.frames.length-1?'Replay':'Resume';
  range.max=String(Math.max(1,model.head));range.value=String(model.cursor);range.setAttribute('aria-valuetext',`Step ${model.cursor} of ${model.head}`);
  position.textContent=String(model.cursor).padStart(3,'0')+' / '+String(model.head).padStart(3,'0');
  stage.textContent=!b?'YOUR INSTRUCTION':dragging?'STEERING THE NEXT WORDS':model.cursor===b.frames.length-1?'ONE POSSIBLE ENDING':!model.playing?'PAUSED · ANOTHER FUTURE IS POSSIBLE':f.stage==='gathering'?'GATHERING FRAGMENTS':'COMPOSING · '+quality('tone',settings.tone).toUpperCase();
  if(shown!==f.text){shown=f.text;words(f.text);if(model.playing)page.scrollTop=page.scrollHeight;}
  empty.hidden=!!f.text;
  empty.firstChild.textContent=b?'Gathering letters…':'What should the sentence do?';
  empty.querySelector('span').textContent=b?'The first words will appear here.':'Keep the example above or write your own, then press Generate.';
  submit.textContent=b?'New path ↗':'Generate ↗';
  if(branchCount!==model.branches.length){branches.replaceChildren(...model.branches.map((v,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=`${String(v.id).padStart(2,'0')} · ${v.reason==='instruction'?v.instruction.slice(0,26):v.reason}`;return o;}));branchCount=model.branches.length;}
  if(b)branches.value=String(model.current);
  const workspace=host.querySelector('.prompt-workspace').getBoundingClientRect(),caret=host.querySelector('.prompt-caret').getBoundingClientRect(),origin=fan.querySelector('.fan-origin').getBoundingClientRect(),pageBox=page.getBoundingClientRect();
  host.querySelector('.prompt-trace path').setAttribute('d',b&&f.text?`M${caret.x+caret.width/2-workspace.x} ${Math.min(pageBox.bottom,Math.max(pageBox.top,caret.bottom))-workspace.y} L${origin.x+origin.width/2-workspace.x} ${origin.y+origin.height/2-workspace.y}`:'');
 }
 function branch(reason){if(model.submit(input.value,{controls:settings,reason})){last=0;update();}}
 function commit(reason){steering();if(model.branch)branch(reason);else update();}
 function hold(text){text=text.trim().replace(/^[\s“”.,;!?]+|[\s“”.,;!?]+$/g,'').slice(0,70);if(!text)return;settings.lock=text;commit('focus: '+text);window.getSelection()?.removeAllRanges();words(model.frame.text);}
 form.addEventListener('submit',e=>{e.preventDefault();branch('instruction');});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit();}});
 pause.addEventListener('click',()=>{model.toggle();update();});
 function seek(n){model.seek(n);settings=structuredClone(model.frame.controls||defaultSteering());steering();update();}
 back.addEventListener('click',()=>seek(model.cursor-16));
 range.addEventListener('input',()=>seek(+range.value));
 branches.addEventListener('change',()=>{model.choose(+branches.value);input.value=model.branch.instruction;settings=structuredClone(model.frame.controls||model.branch.controls);steering();shown='';update();});
 host.querySelectorAll('[data-dimension]').forEach(button=>button.addEventListener('click',()=>{dimension=button.dataset.dimension;steering();}));
 lock.addEventListener('click',()=>{settings.lock='';commit('focus released');words(model.frame.text);});
 page.addEventListener('pointerdown',e=>{selectionStart={x:e.clientX,y:e.clientY};model.pause();update();});
 page.addEventListener('pointerup',e=>{const selected=window.getSelection();if(selected&&!selected.isCollapsed&&page.contains(selected.anchorNode)&&page.contains(selected.focusNode)){hold(selected.toString());}else if(selectionStart&&Math.hypot(e.clientX-selectionStart.x,e.clientY-selectionStart.y)<6){const word=e.target.closest('[data-word]');if(word)hold(word.dataset.word);}selectionStart=null;});
 output.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.word){e.preventDefault();hold(e.target.dataset.word);}});
 function pull(e){const b=fan.getBoundingClientRect(),dx=(e.clientX-b.left)/b.width*400-200,dy=(e.clientY-b.top)/b.height*178-18;let a=Math.atan2(Math.max(0,dy),dx)*180/Math.PI;settings[dimension]={value:clamp((160-a)/140),strength:clamp((Math.hypot(dx,dy)-35)/105)};steering();update();}
 fan.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();beforeDrag=JSON.stringify(settings);dragging=true;model.pause();fan.setPointerCapture(e.pointerId);pull(e);});
 fan.addEventListener('pointermove',e=>{if(dragging)pull(e);});
 fan.addEventListener('pointerup',e=>{if(!dragging)return;pull(e);dragging=false;fan.releasePointerCapture(e.pointerId);if(JSON.stringify(settings)!==beforeDrag)commit(dimension+': '+quality(dimension,settings[dimension]));else update();});
 fan.addEventListener('pointercancel',()=>{dragging=false;settings=JSON.parse(beforeDrag);steering();update();});
 for(const [slider,key] of [[qRange,'value'],[sRange,'strength']]){
  slider.addEventListener('input',()=>{model.pause();settings[dimension][key]=+slider.value/100;steering();update();});
  slider.addEventListener('change',()=>commit(dimension+': '+quality(dimension,settings[dimension])));
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){model.pause();last=0;}});
 steering();update();
 return {show(on){active=on;host.hidden=!on;last=0;if(on){resize();update();}else model.pause();},frame(now){if(!active)return;const dt=last?(now-last)/1000:0;last=now;model.tick(dt);const key=[model.current,model.cursor,settings.tone.strength].join(':');if(painted!==key){renderer.draw({...model.frame,energy:settings.tone.strength});painted=key;}const next=[key,model.playing,model.head].join(':');if(ui!==next){update();ui=next;}}};
}
let preview,previewModel,previewCanvas;
export function drawPromptPreview(ctx,time){
 if(!preview){previewCanvas=document.createElement('canvas');preview=field(previewCanvas);previewModel=createPromptTimeline();previewModel.submit('Find a quieter way through water.');}
 preview.resize(320,428,ctx.canvas.width/320);
 const b=previewModel.branch;b.head=b.frames.length-1;previewModel.seek(Math.floor(time*9)%b.frames.length);
 preview.draw(previewModel.frame,null,true);ctx.drawImage(previewCanvas,0,0,320,428);
}
