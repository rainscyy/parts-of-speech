const NS='http://www.w3.org/2000/svg';
const BLUE='#100b9e';
const labels=['Gooo','ooo','under','control'];
const modes=['ARC','ZIGZAG','BOWTIE','DIAGONAL','LEAN','ALIGN'];
const starts=[0,1,1,3];
const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v));
const ease=t=>t<.5?(1-Math.sqrt(1-4*t*t))/2:(Math.sqrt(1-(-2*t+2)**2)+1)/2;
const mix=(a,b,t)=>a+(b-a)*t;
const neutral=()=>({x:0,y:0,a:0,h:1,k:0});

// Each pose has one geometric rule. The same rules drive the page and its preview.
function pose(mode,j,count,step){
  const u=count===1?0:(j/(count-1)*2-1),p=neutral();
  if(mode===0){
    const theta=u*.48,r=(count-1)*step/2/.48;
    p.x=Math.sin(theta)*r-u*(count-1)*step/2;
    p.y=r*(1-Math.cos(theta))-30;p.a=theta*180/Math.PI;
  }else if(mode===1){p.y=j%2?29:-29;p.a=j%2?5:-5;}
  else if(mode===2){p.h=1.04+.53*(1-Math.abs(u));p.k=-u*9;}
  else if(mode===3){p.y=-u*37;p.k=-10;p.h=1.06;}
  else if(mode===4){p.k=u*21;p.h=1.1;p.y=12*Math.abs(u);}
  return p;
}
function blend(a,b,t){return Object.fromEntries(Object.keys(a).map(k=>[k,mix(a[k],b[k],t)]));}
function node(tag,attrs={},text){
  const el=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  if(text!==undefined)el.textContent=text;
  return el;
}

export function createSync(){
  const host=document.querySelector('#sync-study');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const svg=node('svg',{viewBox:'0 0 800 1100',role:'group','aria-label':'Gooo under control'});
  host.prepend(svg);
  const frame=node('g',{class:'control-frame',fill:'none',stroke:'white','stroke-width':.8,opacity:.65,'pointer-events':'none'});
  frame.append(node('rect',{x:88,y:60,width:624,height:980,rx:160}),node('rect',{x:105,y:44,width:590,height:1012,rx:66}),node('path',{d:'M400 112 V1000',opacity:.25}));
  svg.append(frame);
  const sizes=[125,116,115,104],steps=[104,99,88,72],baselines=[290,495,705,915];
  const rows=labels.map((label,index)=>{
    const group=node('g',{class:'control-row','data-row':index,role:'button',tabindex:'0','aria-label':`Control ${label}`,'aria-pressed':'true'});
    const width=label.length*steps[index],left=400-width/2,base=baselines[index];
    group.append(node('rect',{class:'control-selection',x:left-20,y:base-145,width:width+40,height:190,rx:6,'pointer-events':'none'}));
    const guide=node('g',{fill:'none',stroke:'white','stroke-width':.65,opacity:.25,'pointer-events':'none'});
    guide.append(node('path',{d:`M${left-38} ${base+10} H755 M400 ${base-155} V${base+65}`}));
    group.append(guide);
    const letters=[...label].map((letter,j)=>{
      const cx=left+(j+.5)*steps[index],cy=base+10;
      guide.append(node('rect',{x:cx-steps[index]/2,y:cy-110,width:steps[index],height:110}));
      const tether=node('line',{x1:cx,y1:cy,x2:cx,y2:cy,stroke:'white','stroke-width':.8,opacity:.55,'pointer-events':'none'});
      group.append(tether);
      const moving=node('g',{class:'control-letter','data-column':j});
      moving.append(node('rect',{x:-steps[index]/2,y:-110,width:steps[index],height:110,fill:'white','fill-opacity':0,stroke:'white','stroke-width':1,'vector-effect':'non-scaling-stroke','pointer-events':'all'}));
      moving.append(node('text',{x:0,y:-10,'font-family':'Helvetica Neue, sans-serif','font-size':sizes[index],'font-weight':400,'text-anchor':'middle',fill:'white','pointer-events':'none'},letter));
      moving.append(node('path',{d:'M-4 0 H4 M0 -4 V4',stroke:'white','stroke-width':1,'vector-effect':'non-scaling-stroke','pointer-events':'none'}));
      group.append(moving);
      return {moving,tether,cx,cy,current:neutral(),from:neutral(),to:pose(starts[index],j,label.length,steps[index]),start:0};
    });
    const caption=node('text',{x:755,y:base+5,class:'control-mode','text-anchor':'end',fill:'white','font-size':8,'font-family':'monospace',opacity:.65,'pointer-events':'none'},modes[starts[index]]);
    group.append(caption);svg.append(group);
    return {group,letters,caption,mode:starts[index],tx:0,ty:0,x:0,y:0,lastInput:0,revision:0};
  });
  let active=false,last=0,selected=-1,drag=null,nextAuto=0,lastAction=0,pulseAt=-10000;
  const output=host.querySelector('output');
  function select(index){
    selected=index;host.dataset.selected=String(index);
    rows.forEach((r,i)=>r.group.setAttribute('aria-pressed',String(index===-1||i===index)));
  }
  function changed(){lastAction=performance.now();nextAuto=lastAction+6000;}
  function advance(all=false){
    const now=performance.now();changed();pulseAt=now;
    rows.forEach((r,i)=>{
      if(!all&&selected!==-1&&selected!==i)return;
      r.mode=(r.mode+1)%modes.length;r.revision++;
      r.caption.textContent=modes[r.mode];
      r.group.dataset.revision=String(r.revision);r.group.dataset.mode=modes[r.mode];
      r.letters.forEach((l,j)=>{l.from={...l.current};l.to=pose(r.mode,j,r.letters.length,steps[i]);l.start=now+(reduced.matches?0:j*48+(all||selected===-1?i*65:0));});
    });
  }
  function impulse(dx,dy){
    changed();
    rows.forEach((r,i)=>{
      if(selected!==-1&&selected!==i)return;
      r.tx=clamp(r.tx+dx*.55,58);r.ty=clamp(r.ty+dy*.55,44);r.lastInput=performance.now();
    });
  }
  function local(x,y){return new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse());}
  host.addEventListener('wheel',e=>{
    if(!active||e.ctrlKey)return;e.preventDefault();
    const unit=e.deltaMode===1?16:e.deltaMode===2?host.clientHeight:1;
    impulse((e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX)*unit,(e.shiftKey&&!e.deltaX?0:e.deltaY)*unit);
  },{passive:false});
  host.addEventListener('pointerdown',e=>{
    if(!active||e.button!==0)return;
    const row=e.target.closest('.control-row');select(row?+row.dataset.row:-1);changed();
    const p=local(e.clientX,e.clientY);
    drag={id:e.pointerId,x:p.x,y:p.y,startX:p.x,startY:p.y,moved:false};
    host.setPointerCapture(e.pointerId);host.focus({preventScroll:true});
  });
  host.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const p=local(e.clientX,e.clientY);
    if(Math.hypot(p.x-drag.startX,p.y-drag.startY)>4)drag.moved=true;
    if(drag.moved)impulse(p.x-drag.x,p.y-drag.y);
    drag.x=p.x;drag.y=p.y;
  });
  host.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    // A background tap advances EVERY mechanism, not only the selection label.
    if(!drag.moved)advance();
    drag=null;if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);
  });
  for(const event of ['pointercancel','lostpointercapture'])host.addEventListener(event,()=>{drag=null;});
  host.addEventListener('keydown',e=>{
    const row=e.target.closest('.control-row');
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(row)select(+row.dataset.row);advance();return;}
    if(e.key==='Escape'){select(-1);advance();return;}
    const arrows={ArrowLeft:[-55,0],ArrowRight:[55,0],ArrowUp:[0,-55],ArrowDown:[0,55]};
    if(arrows[e.key]){e.preventDefault();if(row)select(+row.dataset.row);impulse(...arrows[e.key]);}
  });
  select(-1);
  return {
    show(on){
      active=on;host.hidden=!on;last=0;drag=null;
      if(on){
        const now=performance.now();select(-1);nextAuto=now+3200;lastAction=now;
        rows.forEach((r,i)=>{r.tx=r.ty=r.x=r.y=0;r.letters.forEach((l,j)=>{l.current=neutral();l.from=neutral();l.to=pose(r.mode,j,r.letters.length,steps[i]);l.start=now+(reduced.matches?0:j*48+i*65);});});
      }
    },
    frame(now){
      if(!active)return;
      const dt=Math.min(.1,last?(now-last)/1000:1/60);last=now;
      if(!reduced.matches&&!drag&&now>nextAuto){advance(true);nextAuto=now+2800;}
      frame.setAttribute('opacity',selected===-1?'.85':'.4');
      frame.setAttribute('stroke-width',selected===-1&&now-pulseAt<900?1.6:.8);
      rows.forEach((r,i)=>{
        if(!drag&&now-r.lastInput>240){r.tx*=Math.exp(-dt*3.8);r.ty*=Math.exp(-dt*3.8);}
        const follow=1-Math.exp(-dt*19);r.x+=(r.tx-r.x)*follow;r.y+=(r.ty-r.y)*follow;
        for(const key of ['tx','ty','x','y'])if(Math.abs(r[key])<.01)r[key]=0;
        r.letters.forEach((l,j)=>{
          const t=Math.max(0,Math.min(1,(now-l.start)/(reduced.matches?120:760)));
          l.current=blend(l.from,l.to,ease(t));
          const p=l.current,u=j/(r.letters.length-1)*2-1;
          // Drag direction is shared translation; its force also bends the mechanism.
          const amount=reduced.matches?0:1;
          const a=p.a+r.x*u*.13*amount,k=p.k+r.x*.16*amount;
          const h=p.h-r.y*.004*(1-Math.abs(u)*.55)*amount;
          const x=l.cx+p.x+r.x,y=l.cy+p.y+r.y;
          l.moving.setAttribute('transform',`translate(${x} ${y}) rotate(${a}) skewX(${k}) scale(1 ${h})`);
          l.tether.setAttribute('x2',x);l.tether.setAttribute('y2',y);
        });
        r.group.dataset.offsetX=r.x.toFixed(2);r.group.dataset.offsetY=r.y.toFixed(2);
      });
      const r=rows[selected===-1?0:selected];
      host.dataset.offsetX=r.x.toFixed(2);host.dataset.offsetY=r.y.toFixed(2);
      host.dataset.activity=now-lastAction<1400?'input':'sequence';
      output.textContent=`${selected===-1?'ALL · 4 ROWS':labels[selected].toUpperCase()+' · '+modes[r.mode]}  /  ${Math.round(r.x)}, ${Math.round(r.y)}`;
    }
  };
}

export function drawSyncPreview(ctx,time){
  ctx.fillStyle=BLUE;ctx.fillRect(0,0,320,428);
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=.6;
  ctx.beginPath();ctx.roundRect(42,22,236,384,65);ctx.stroke();
  labels.forEach((word,i)=>{
    const size=[40,37,37,34][i],step=[37,33,30,26][i],y=105+i*81;
    const cycle=Math.floor(time/2.8),phase=time%2.8;
    [...word].forEach((letter,j)=>{
      const x=160+(j-(word.length-1)/2)*step;
      const a=pose((starts[i]+cycle)%6,j,word.length,step),b=pose((starts[i]+cycle+1)%6,j,word.length,step);
      const p=blend(a,b,ease(Math.max(0,Math.min(1,(phase-j*.048-i*.065)/.76))));
      ctx.strokeStyle='rgba(255,255,255,.18)';ctx.strokeRect(x-step/2,y-34,step,40);
      ctx.save();ctx.translate(x+p.x,y+p.y*.34);ctx.rotate(p.a*Math.PI/180);ctx.transform(1,0,Math.tan(p.k*Math.PI/180),p.h,0,0);
      ctx.strokeStyle='rgba(255,255,255,.7)';ctx.strokeRect(-step/2,-34,step,40);
      ctx.font=`400 ${size}px "Helvetica Neue"`;ctx.textAlign='center';ctx.fillStyle='white';ctx.fillText(letter,0,0);ctx.restore();
    });
  });
}
