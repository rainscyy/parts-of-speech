// A gesture score. Marks stay on the page like ink until the visitor clears it.
const paper='#009ddd';
const typeInk='#102540';
const lemon='#eff749';
const heatStops=[[217,247,255],[185,206,255],[237,175,227],[255,163,113],[255,79,64]];
const fineStops=[[11,43,84],[49,38,111],[102,29,110],[126,34,52],[135,27,31]];
function paletteRGB(heat,stops){
  const t=Math.max(0,Math.min(.99999,heat))*(stops.length-1);
  const i=Math.floor(t), blend=t-i;
  return stops[i].map((value,c)=>value+(stops[i+1][c]-value)*blend);
}
function heatColor(heat,stops=heatStops){
  return 'rgb('+paletteRGB(heat,stops).map(Math.round).join(',')+')';
}
const tau = Math.PI * 2;

function disc(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, tau);
  ctx.fillStyle = color;
  ctx.fill();
}

function sparkle(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.fill(new Path2D('M0 -1 Q.08 -.12 .63 0 Q.12 .08 0 1 Q-.09 .12 -.63 0 Q-.12 -.08 0 -1Z'));
  ctx.restore();
}

// Brush widths are in CSS pixels. Speed changes pigment along the centerline.
const fineWidth=1.5;
const ribbonWidth=32;

function fineStroke(ctx,a,b,start,length,kind,color){
  const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
  ctx.save();ctx.translate(a.x,a.y);ctx.transform(dx,dy,-dy,dx,0,0);
  ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=fineWidth;
  if(kind!=='Circles'&&kind!=='Hatching'){
    if(kind==='Dashes'){ctx.setLineDash([6,5]);ctx.lineDashOffset=start%11;}
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0);ctx.stroke();
  }
  const pitch={Arrows:55,Circles:10,Hatching:5}[kind];
  if(pitch)for(let at=Math.ceil(start/pitch)*pitch;at<start+length;at+=pitch){
    const x=at-start;
    ctx.beginPath();
    if(kind==='Circles')ctx.arc(x,0,3.8,0,tau);
    else if(kind==='Hatching'){ctx.moveTo(x-2,4);ctx.lineTo(x+2,-4);}
    else{ctx.moveTo(x-4,-2.5);ctx.lineTo(x,0);ctx.lineTo(x-4,2.5);}
    ctx.stroke();
  }
  ctx.restore();
}

// Keep just enough centerline behind the brush to set a word on dry ink.
function ribbonLettering(ctx){
  const points=[];
  let length=0, next=155;
  function lift(){points.length=0;}
  function advance(a,b,width){
    const step=Math.hypot(b.x-a.x,b.y-a.y);
    if(!step)return;
    if(!points.length)points.push({...a,width,at:length});
    length+=step;
    points.push({...b,width,at:length});
    while(points.length>2 && points[1].at<length-150)points.shift();
    if(length<next)return;
    const minWidth=Math.min(...points.map(p=>p.width));
    ctx.save();
    ctx.font='700 '+(minWidth*.69)+'px "Host Grotesk", sans-serif';
    const letters=Array.from('GOING');
    const metrics=letters.map(c=>ctx.measureText(c));
    const span=metrics.reduce((sum,m)=>sum+m.width,0);
    const end=length-width*.85, start=end-span;
    if(start>=points[0].at){
      function onPath(at){
        const i=points.findIndex((p,i)=>i>0&&p.at>=at);
        const a=points[i-1],b=points[i],t=(at-a.at)/(b.at-a.at);
        return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(b.y-a.y,b.x-a.x)};
      }
      const first=onPath(start),last=onPath(end);
      // Wait for a gentler section if a hairpin folds the word back on itself.
      if(Math.hypot(last.x-first.x,last.y-first.y)>.93*span){
        const reverse=last.x<first.x;
        let offset=0;
        ctx.fillStyle=typeInk;ctx.textAlign='center';
        const box=ctx.measureText('GOING');
        const baseline=(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2;
        letters.forEach((letter,i)=>{
          const middle=offset+metrics[i].width/2;
          const p=onPath(reverse?end-middle:start+middle);
          ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle+(reverse?Math.PI:0));
          ctx.fillText(letter,0,baseline);ctx.restore();
          offset+=metrics[i].width;
        });
        next=length+Math.max(160,minWidth*7);
      }
    }
    ctx.restore();
  }
  return {advance,lift};
}

export function drawGoingPreview(ctx,time) {
  ctx.fillStyle=paper;ctx.fillRect(0,0,320,428);
  const angle=time*.96;
  disc(ctx,160+46*Math.sin(angle),214+18*Math.sin(angle*2),9,heatColor(Math.abs(Math.cos(angle))));
}

function instrument(button) {
  let audio, master, enabled=false, note=0, travel=0, previousKind="";
  const lastPlayed=new Map();

  function label() {
    button.textContent=enabled?'Sound on':'Sound off';
    button.setAttribute('aria-pressed',String(enabled));
  }
  async function start() {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio) { button.disabled=true;button.textContent='Sound unavailable';return; }
    if(!audio) {
      audio=new Audio();
      master=audio.createGain();master.gain.value=.45;master.connect(audio.destination);
    }
    enabled=true;label();
    const current=audio;
    try { await current.resume(); } catch { if(audio===current){enabled=false;label();} }
  }
  function stop() {
    enabled=false;lastPlayed.clear();travel=0;previousKind="";label();
    if(audio){audio.close().catch(()=>{});audio=null;}
  }
  function voice(when,frequency,end,duration,volume,type='sine') {
    const source=audio.createOscillator(),gain=audio.createGain();
    source.type=type;
    source.frequency.setValueAtTime(frequency,when);
    source.frequency.exponentialRampToValueAtTime(end,when+duration);
    gain.gain.setValueAtTime(.0001,when);
    gain.gain.exponentialRampToValueAtTime(volume,when+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    source.connect(gain);gain.connect(master);source.start(when);source.stop(when+duration+.01);
    source.onended=()=>{source.disconnect();gain.disconnect();};
  }
  function quiet() { travel=0;previousKind=""; }
  function play(kind,speed,dx=0,dy=0,distance=0,resumed=false){
    if(!enabled||audio?.state!=='running')return;
    const t=audio.currentTime;
    if(kind==='Glint'){
      const root=[880,1108.7,1318.5,1661.2,1479.98][note++%5];
      [1,2.71,4.13].forEach((r,i)=>voice(t+i*.009,root*r,root*r*.992,.32-i*.07,.13/(i+1)));
      return;
    }
    const timbre=['Line','Arrows','Ribbon'].includes(kind)?
      (Math.abs(dx)>Math.abs(dy)*1.8?'Ink':Math.abs(dy)>Math.abs(dx)*1.8?'Chain':'Ribbon'):kind;
    if(timbre!==previousKind){travel=0;previousKind=timbre;}
    travel+=distance;
    if(timbre==='Dashes'){
      // A single restart accent belongs to the pause, never to an idle timer.
      if(resumed)voice(t,420,260,.045,.06,'triangle');
      return;
    }
    const spacing=timbre==='Circles'?.22-.10*speed:timbre==='Hatching'?.085:.14;
    const stride=timbre==='Circles'?22:timbre==='Hatching'?10:42;
    if(travel<stride||t-(lastPlayed.get(timbre)??-Infinity)<spacing)return;
    travel=0;lastPlayed.set(timbre,t);
    if(timbre==='Hatching'){
      const length=Math.floor(audio.sampleRate*.065);
      const buffer=audio.createBuffer(1,length,audio.sampleRate),data=buffer.getChannelData(0);
      let fibre=0;
      for(let i=0;i<length;i++){
        fibre=.82*fibre+.18*(Math.random()*2-1);
        data[i]=fibre*.9*Math.sin(Math.PI*i/length)**2;
      }
      const nib=audio.createBufferSource();
      nib.buffer=buffer;nib.connect(master);nib.start(t);nib.onended=()=>nib.disconnect();
    }else if(timbre==='Circles'){
      // A quick impact and smaller rebound, like a small rubber ball.
      voice(t,230,75,.065,.26);
      voice(t+.07,180,62,.045,.12);
    }else if(timbre==='Chain'){
      const frequency=dy<0?740:554.37;
      voice(t,frequency,frequency,.11,.12);
      voice(t,frequency*2.76,frequency*2.76,.045,.035);
    }else if(timbre==='Ribbon'){
      const frequency=dy<0?659.25:493.88;
      voice(t,frequency,frequency,.15,.12);
      voice(t,frequency*1.5,frequency*1.5,.1,.045);
    }else{
      const frequency=dx>0?329.63:261.63;
      voice(t,frequency,frequency,.085,.12,'triangle');
    }
  }
  label();button.addEventListener('click',()=>enabled?stop():start());
  return {stop,play,quiet};
}

function curvedGesture(samples) {
  // Downsample by distance before measuring turning. Tiny sensor jitter
  // should neither trigger paper nor cancel a deliberate loop.
  let previous=samples[0], heading=null, turn=0, unsigned=0, flips=0, travel=0;
  for(const p of samples.slice(1)){
    const dx=p.x-previous.x,dy=p.y-previous.y,d=Math.hypot(dx,dy);
    if(d<7)continue;
    const angle=Math.atan2(dy,dx);
    if(heading!==null){
      const delta=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));
      if(Math.abs(delta)>2.35)flips++;
      turn+=delta;unsigned+=Math.abs(delta);
    }
    heading=angle;previous=p;travel+=d;
  }
  if(flips>=2)return 'Hatching';
  if(travel>38&&Math.abs(turn)>1.15&&Math.abs(turn)>unsigned*.83)return 'Circles';
  if(travel>=64&&unsigned<.16)return 'Arrows';
  return null;
}

export function createGoing() {
  const section=document.querySelector('#going-study');
  const canvas=section.querySelector('canvas'),ctx=canvas.getContext('2d');
  const status=section.querySelector('output');
  const sound=instrument(section.querySelector('.going-sound'));
  let visible=false, previous=null, samples=[], phase=0, dashedUntil=0;
  let press=null, activeKind='', inkWidth=0, inkHeight=0;
  const cursor=section.querySelector('.going-o');
  let lettering=ribbonLettering(ctx);
  const touches=new Set();
  let multiTouch=false,heat=0;
  const source=document.querySelector('#back-to-reel .go-origin');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let docked=true;
  function origin(){
    const r=source.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  }
  function dock(){
    cursor.getAnimations().forEach(animation=>animation.cancel());
    docked=true;heat=0;
    cursor.style.backgroundColor=heatColor(0);
    const p=origin();
    cursor.style.left=p.x+'px';cursor.style.top=p.y+'px';
  }
  function place(p){
    if(docked){
      const home=origin();
      if(Math.hypot(home.x-p.x,home.y-p.y)<2)return;
      docked=false;
      if(!reducedMotion.matches){
        cursor.animate([{translate:(home.x-p.x)+'px '+(home.y-p.y)+'px'},{translate:'0px 0px'}],
          {duration:240,easing:'cubic-bezier(.18,.68,.24,1)'});
      }
    }
    cursor.style.left=p.x+'px';cursor.style.top=p.y+'px';
  }
  function updateHeat(d,dt){
    const target=Math.min(1,d/Math.max(1,dt)/1.6);
    heat+=(target-heat)*(1-Math.exp(-Math.max(5,dt)/42));
    cursor.style.backgroundColor=heatColor(heat);
    return heat;
  }
  function resize() {
    if(!visible||!canvas.clientWidth)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width===Math.round(w*dpr)&&canvas.height===Math.round(h*dpr)&&inkWidth===w&&inkHeight===h)return;
    let snapshot;
    if(inkWidth){
      snapshot=document.createElement('canvas');snapshot.width=canvas.width;snapshot.height=canvas.height;
      snapshot.getContext('2d').drawImage(canvas,0,0);
    }
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    ctx.lineJoin=ctx.lineCap='round';
    if(snapshot)ctx.drawImage(snapshot,0,0,inkWidth,inkHeight);
    inkWidth=w;inkHeight=h;resetMotion();if(docked)dock();
  }
  new ResizeObserver(resize).observe(canvas);
  function resetMotion(){previous=null;samples=[];phase=0;dashedUntil=0;lettering.lift();}
  function showKind(kind){if(activeKind!==kind){status.value=kind;activeKind=kind;}}
  function point(e){
    const rect=canvas.getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top,t:e.timeStamp};
  }
  function move(e){
    if(!visible||!e.isPrimary||multiTouch||(press&&e.pointerId!==press.id))return;
    const p=point(e);
    place(p);
    if(press&&!press.moved){
      if(Math.hypot(p.x-press.x,p.y-press.y)<5)return;
      press.moved=true;
    }
    const a=previous;
    if(!a){previous=p;samples=[p];return;}
    const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy),dt=p.t-a.t;
    if(d<1)return;
    if(dt>180){samples=[];dashedUntil=p.t+280;}
    if(!press&&d>Math.max(145,inkWidth*.26)){resetMotion();previous=p;samples=[p];return;}
    previous=p;samples.push(p);
    samples=samples.filter(s=>p.t-s.t<850).slice(-220);
    const kind=p.t<dashedUntil?'Dashes':curvedGesture(samples)||'Line';
    const fromHeat=heat,speed=updateHeat(d,dt);
    const start=phase;phase+=d;
    ctx.save();
    if(press){
      const pigment=ctx.createLinearGradient(a.x,a.y,p.x,p.y);
      pigment.addColorStop(0,heatColor(fromHeat));pigment.addColorStop(1,heatColor(speed));
      ctx.strokeStyle=pigment;ctx.lineWidth=ribbonWidth;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(p.x,p.y);ctx.stroke();
      lettering.advance(a,p,ribbonWidth);
    }else{
      ctx.globalCompositeOperation='destination-over';
      fineStroke(ctx,a,p,start,d,kind,heatColor(speed,fineStops));
    }
    ctx.restore();
    const mark=press?'Ribbon':kind;
    sound.play(mark,speed,dx,dy,d,dt>180);
    showKind(mark);
  }
  function glint(x,y){
    const angle=Math.random()*tau;
    disc(ctx,x,y,16,typeInk);
    disc(ctx,x,y,14,heatColor(heat));
    sparkle(ctx,x,y,10,angle*.18,typeInk);
    for(let i=0;i<4;i++){
      const a=angle+i*1.6,r=21+i;
      sparkle(ctx,x+Math.cos(a)*r,y+Math.sin(a)*r,4+i%2,a,lemon);
    }
    showKind('Glint');sound.play('Glint',0);
  }
  section.parentElement.addEventListener('pointermove',e=>{
    if(visible&&e.pointerType!=='touch')place(point(e));
  },true);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(e.pointerType==='touch'){
      touches.add(e.pointerId);
      if(touches.size>1){multiTouch=true;press=null;resetMotion();}
    }
    if(!e.isPrimary||multiTouch||press)return;
    const p=point(e);
    canvas.setPointerCapture(e.pointerId);
    place(p);press={...p,id:e.pointerId,moved:false};resetMotion();previous=p;samples=[p];
  });
  function endContact(e){
    touches.delete(e.pointerId);
    if(!touches.size)multiTouch=false;
    if(press?.id!==e.pointerId)return;
    if(e.type==='pointerup'){
      const p=point(e);
      if(!press.moved&&Math.hypot(press.x-p.x,press.y-p.y)<5)glint(p.x,p.y);
      else move(e);
    }
    sound.quiet();press=null;resetMotion();
  }
  canvas.addEventListener('pointerup',endContact);
  canvas.addEventListener('pointercancel',endContact);
  canvas.addEventListener('lostpointercapture',endContact);
  canvas.addEventListener('pointerleave',()=>{if(!press){sound.quiet();resetMotion();}});
  section.querySelector('.going-clear').addEventListener('click',()=>{
    sound.quiet();ctx.clearRect(0,0,inkWidth,inkHeight);lettering=ribbonLettering(ctx);press=null;resetMotion();showKind('');dock();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&visible){touches.clear();multiTouch=false;sound.stop();press=null;resetMotion();}
  });
  return {show(on){
    visible=on;section.hidden=!on;resetMotion();press=null;
    touches.clear();multiTouch=false;
    if(on){resize();dock();}
    else{sound.stop();}
  }};
}
