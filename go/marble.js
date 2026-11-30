import {paintDoor} from './door.js';
// Coordinates and velocities use the same track space on every screen.
const levels=[
  {rails:[[106,326,54],[348,277,76],[583,231,80]],goal:[155,47],glyphs:[['o',481,126,45]],name:'Launch',ground:'#ffdb68',bumpers:[[406,164,16]]},
  {rails:[[78,346,47],[280,281,44],[498,300,40],[687,227,38]],goal:[163,42],glyphs:[['g',374,138,43],['o',576,83,50]],name:'Balance',ground:'#f3e8d4',bumpers:[[160,175,14],[470,147,16]]},
  {rails:[[78,340,43],[293,260,37,34],[497,305,36],[678,238,33,30]],goal:[154,38],glyphs:[['o',210,87,48],['g',525,71,53]],name:'Pistons',ground:'#f5c9e2',bumpers:[[390,122,16],[555,172,11]]},
  {rails:[[66,362,39],[235,297,32,21],[407,245,33],[573,306,29,24],[707,241,29,18]],goal:[169,33],glyphs:[['g',273,84,53],['o',468,54,45],['arch',461,94,67],['g',749,69,45]],name:'Relay',ground:'#c6e2d6',bumpers:[[346,139,13],[535,109,13],[663,175,12]]}
];
const glyphPaths={
  arch:[[[0,.9],[.30,.33],[.67,.33],[1,.9]],[[.08,1],[.34,.52],[.63,.52],[.92,1]]],
  o:[[[.06,.03],[.94,.06],[.98,.93],[.04,.98],[.06,.03]]],
  g:[[[.05,.96],[.94,.97],[.94,.03],[.06,.04],[.08,.63],[.94,.03]]]
};
function makeTrack(level){
  const walls=[];
  for(const [glyph,x,y,size] of level.glyphs){
    for(const path of glyphPaths[glyph])for(let i=1;i<path.length;i++){
      const [ax,ay]=path[i-1],[bx,by]=path[i];
      walls.push({ax:x+ax*size,ay:y+ay*size,bx:x+bx*size,by:y+by*size});
    }
  }
  return {level,rails:level.rails.map(([x,y,half,travel=0],i)=>{
    let type='cradle';
    if(i>0){
      if(level.name==='Balance'||(level.name==='Relay'&&i%2===1))type='lever';
      else if(level.name==='Pistons'||level.name==='Relay')type='piston';
    }
    return {base:x,baseY:y,x,y,half,travel,type,slope:0};
  }),
    exit:{x:858,y:level.goal[0],size:level.goal[1]},walls};
}
const previewTrack=makeTrack(levels[0]);
const navy='#0c338e', pink='#ff5183', cream='#fff9d8';
const radius=13;
function trackView(canvas,track){
  const {rails,exit}=track;
  const scale=Math.min(canvas.width/490,canvas.height/434,canvas.width/900*1.55);
  const width=canvas.width/scale,field=Math.min(width,980);
  const axis=x=>(width-field)/2+28+(x-28)*(field-56)/844;
  const finalRail=rails[rails.length-1];
  const lastRailEnd=finalRail.base+finalRail.half+finalRail.travel;
  const exitCenter=width-exit.size/2-12;
  const finalScale=(exitCenter-axis(lastRailEnd))/(exit.x-lastRailEnd);
  const X=x=>x<=lastRailEnd?axis(x):axis(lastRailEnd)+(x-lastRailEnd)*finalScale;
  return {scale,width,X,finalScale};
}
const limit=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function surface(rails,i,x){
  const u=(x-rails[i].x)/rails[i].half;
  if(rails[i].type==='lever')return rails[i].y+u*rails[i].slope;
  if(rails[i].type==='piston')return rails[i].y;
  if(i===2)return rails[i].y+5*Math.sin(u*Math.PI*2);
  return rails[i].y-7*u*u;
}
function speed(power,rail){return {x:124+368*power,y:-280-137*power+rail.slope*2.2};}

function paint(canvas,track,ball,station,power,charging,won){
  const {rails,exit,walls}=track;
  const ctx=canvas.getContext('2d');
  const {scale,width,X}=trackView(canvas,track);
  ctx.setTransform(scale,0,0,scale,0,(canvas.height-434*scale)/2);
  ctx.fillStyle=track.level.ground;ctx.fillRect(0,-canvas.height,width,canvas.height*2);
  function dot(x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function stroke(path,color,weight){
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(path);
  }
  // A striped setting sun anchors the return end of the board.
  if(track.level.name==='Launch'){
    ctx.save();ctx.beginPath();ctx.arc(X(722),96,55,0,Math.PI*2);ctx.clip();
    ctx.fillStyle=cream;ctx.fillRect(X(722)-55,41,110,110);
    for(let k=0;k<6;k++){
      ctx.fillStyle='#ffdb68';ctx.fillRect(X(722)-56,103+k*8,112,1+k*.65);
    }
    ctx.restore();
  }
  // Return chute and its parallel highlight.
  const chute=new Path2D();chute.moveTo(X(exit.x),310);
  chute.bezierCurveTo(X(826),310,X(835),382,X(762),382);chute.lineTo(X(231),382);
  chute.bezierCurveTo(X(159),382,X(197),409,X(113),409);chute.lineTo(X(0),409);
  stroke(chute,'#f3aa39',10);stroke(chute,'#ffe8a1',3);

  for(const [x,y,r] of track.level.bumpers){
    const rx=X(x+r)-X(x);
    // Two printed faces share a silhouette. The ball can rebound off the amber face.
    ctx.beginPath();ctx.ellipse(X(x),y+2,rx,r,0,0,Math.PI*2);
    ctx.fillStyle='#ef8a19';ctx.fill();
    ctx.beginPath();ctx.ellipse(X(x),y-1,rx,r,0,0,Math.PI*2);
    ctx.fillStyle='#ffad17';ctx.fill();
  }
  const drop=station===0?power*9:0;
  const first=rails[0],spring=new Path2D();
  spring.moveTo(X(first.x),first.y+53);
  for(let j=0;j<8;j++)spring.lineTo(X(first.x)+(j%2?12:-12),first.y+50-j*(43-drop)/7);
  stroke(spring,navy,4);
  const letters=new Path2D();
  for(const wall of walls){
    letters.moveTo(X(wall.ax),wall.ay);letters.lineTo(X(wall.bx),wall.by);
  }
  // Offset the dark side from the top face to give the letter a solid edge.
  ctx.save();ctx.translate(2,3);stroke(letters,'#075968',5);ctx.restore();
  stroke(letters,'#079eaa',5);
  for(let i=0;i<rails.length;i++){
    const r=rails[i],p=new Path2D();
    if(r.type==='lever'||r.type==='piston'){
      const lo=r.x-r.half,hi=r.x+r.half,base=r.baseY+52;
      if(r.type==='lever'){
        const foot=new Path2D();foot.moveTo(X(r.x),r.y+9);foot.lineTo(X(r.x-15),base);
        foot.lineTo(X(r.x+15),base);foot.closePath();ctx.fillStyle=navy;ctx.fill(foot);
      }else{
        ctx.fillStyle=navy;ctx.fillRect(X(r.x)-5,r.y+9,10,base-r.y);
        ctx.fillStyle=cream;ctx.fillRect(X(r.x)-2,r.y+9,2,base-r.y);
        ctx.fillStyle=navy;ctx.fillRect(X(r.x)-15,base-13,30,16);
      }
      const plate=new Path2D(),left=surface(rails,i,lo),right=surface(rails,i,hi);
      plate.moveTo(X(lo),left);plate.lineTo(X(hi),right);plate.lineTo(X(hi),right+12);
      plate.lineTo(X(lo),left+12);plate.closePath();ctx.fillStyle=cream;ctx.fill(plate);stroke(plate,navy,2);
      const hatch=new Path2D();
      for(let k=lo+4;k<hi-2;k+=5){const h=surface(rails,i,k);hatch.moveTo(X(k),h+5);hatch.lineTo(X(k),h+11);}
      stroke(hatch,navy,1);
      dot(X(r.x),r.y+7,4,pink);continue;
    }
    if(i>0)dot(X(r.x),r.y+13,6,pink);
    const weight=i===0?16:i===1?22:18;
    for(let j=0;j<=56;j++){
      const x=r.x+r.half*(2*j/56-1),y=surface(rails,i,x)+weight/2+(i===0?drop:0);
      if(!j)p.moveTo(X(x),y);else p.lineTo(X(x),y);
    }
    const gradient=ctx.createLinearGradient(X(r.x-r.half),0,X(r.x+r.half),0);
    gradient.addColorStop(0,pink);gradient.addColorStop(1,navy);
    stroke(p,i===0?pink:i%2?gradient:cream,weight);
  }
  paintDoor(ctx,X(exit.x),exit.y,exit.size*.68);

  // At rest the launch marble is the O in GO. The G stays on the spring.
  const gRadius=radius*.84;
  const gx=X(first.x)-radius*2-3,gy=first.y-radius+drop;
  const g=new Path2D();
  g.arc(gx,gy,gRadius,-Math.PI*.22,-Math.PI*2,true);
  g.lineTo(gx+1,gy);
  stroke(g,navy,2*(radius-gRadius));

  if(charging){
    const v=speed(power,rails[station]);
    for(let i=1;i<=13;i++){
      const t=i*.047;
      dot(X(ball.x+v.x*t),ball.y+v.y*t+325*t*t,2.5-i*.075,navy);
    }
  }
  const bx=X(ball.x),by=ball.y+(charging&&station===0?drop:0);
  if(won)return;
  if(ball.trail?.length){
    ctx.save();
    for(const [i,p] of ball.trail.entries()){
      const age=(i+1)/ball.trail.length;
      ctx.globalAlpha=age*.52;dot(X(p.x),p.y,radius*(.25+.52*age),cream);
    }
    ctx.restore();
  }
  ctx.save();ctx.translate(bx,by);
  if(ball.impact){
    const {angle,amount}=ball.impact;
    ctx.rotate(angle);ctx.scale(1-amount,1/(1-amount));
  }
  dot(0,0,radius,'#ef095d');ctx.restore();
  // The front lip sits in front of a marble brushing the letter.
  ctx.save();ctx.translate(2,3);stroke(letters,'#075968',2.5);ctx.restore();
}

export function drawMarblePreview(canvas,time){
  const phase=(time%2)/2;
  const t=phase<.8?phase/.8:1;
  paint(canvas,previewTrack,{x:106+242*t,y:313-49*t-255*t*(1-t)},0,0,false,false);
}

export function createMarbleGame(advance){
  const game=document.querySelector('#marble-game'),board=document.querySelector('#marble-board');
  const status=document.querySelector('#marble-status'),counter=document.querySelector('#marble-shots');
  let station=0,shots=0,phase='ready',pressed=null,start=0,last=0,arrival=0,hitX=0;
  const levelLabel=document.querySelector('#marble-level');
  const picker=document.querySelector('#marble-picker');
  levels.forEach((level,index)=>picker.add(new Option(level.name,String(index))));
  picker.addEventListener('change',()=>{
    shots=0;counter.textContent='00';
    loadLevel(Number(picker.value));
    board.focus({preventScroll:true});
  });
  let levelIndex=0,track=makeTrack(levels[0]),clock=0;
  let x,y,vx,vy;
  const trail=[];
  let lastTrail=0,impactAt=-Infinity,impactAngle=0;
  function loadLevel(index){
    levelIndex=index;track=makeTrack(levels[index]);station=0;clock=0;last=0;
    levelLabel.textContent=(index+1)+' / '+levels.length;
    rest();
    status.textContent=['Land on each rail, then enter the door.','Catch the tilting beams.',
      'Time your jump with the pistons.','Cross the levers and lifts.'][index];
    picker.value=String(index);
  }
  function rest(){
    trail.length=0;lastTrail=0;impactAt=-Infinity;
    x=track.rails[station].x;y=surface(track.rails,station,x)-radius;phase='ready';pressed=null;
  }
  function reset(){
    shots=0;counter.textContent='00';loadLevel(0);
  }
  function charge(input){
    if(game.hidden||phase!=='ready')return false;
    pressed=input;start=performance.now();phase='charging';
    status.textContent='Release to launch.';return true;
  }
  function release(input){
    if(input!==pressed||phase!=='charging')return;
    const v=speed(limit((performance.now()-start)/900,0,1),track.rails[station]);
    vx=v.x;vy=v.y;pressed=null;phase='flight';last=start=performance.now();
    counter.textContent=String(++shots).padStart(2,'0');status.textContent='In flight.';
  }
  function cancel(){if(phase==='charging'){rest();status.textContent='Hold to charge.';}last=0;}
  board.addEventListener('pointerdown',e=>{
    if(e.button===0&&charge(e.pointerId)){board.setPointerCapture(e.pointerId);board.focus({preventScroll:true});}
  });
  board.addEventListener('pointerup',e=>release(e.pointerId));
  board.addEventListener('lostpointercapture',e=>{if(pressed===e.pointerId)cancel();});
  board.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)charge('space');}});
  board.addEventListener('keyup',e=>{if(e.code==='Space'){e.preventDefault();release('space');}});
  board.addEventListener('blur',cancel);
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  document.querySelector('#marble-reset').addEventListener('click',()=>{reset();board.focus({preventScroll:true});});

  function fly(dt,now){
    const {exit,rails,walls}=track;
    const oldY=y;
    x+=vx*dt;y+=vy*dt+325*dt*dt;vy+=650*dt;
    const halfWidth=exit.size/(2*trackView(board,track).finalScale);
    if(station===rails.length-1&&Math.abs(x-exit.x)<=halfWidth&&Math.abs(y-exit.y)<=exit.size/2){
      phase='won';arrival=now;
      status.textContent=levelIndex+1<levels.length?'Level cleared.':'All four levels cleared.';
      return;
    }
    // Resolve the nearest point on each letter stroke, including its round caps.
    for(const {ax,ay,bx,by} of walls){
      const dx=bx-ax,dy=by-ay;
      const t=limit(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
      const nx=x-ax-t*dx,ny=y-ay-t*dy,distance=Math.hypot(nx,ny);
      if(distance>=radius+2.5||distance<.001)continue;
      const normalX=nx/distance,normalY=ny/distance;
      x+=normalX*(radius+2.5-distance);y+=normalY*(radius+2.5-distance);
      const toward=vx*normalX+vy*normalY;
      if(toward<0){vx-=1.78*toward*normalX;vy-=1.78*toward*normalY;impactAt=now;impactAngle=Math.atan2(normalY,normalX);}
    }
    for(const [cx,cy,r] of track.level.bumpers){
      const dx=x-cx,dy=y-cy,distance=Math.hypot(dx,dy);
      if(distance>=r+radius||distance<.001)continue;
      const nx=dx/distance,ny=dy/distance,toward=vx*nx+vy*ny;
      x=cx+nx*(r+radius);y=cy+ny*(r+radius);
      if(toward<0){vx-=2.04*toward*nx;vy-=2.04*toward*ny;impactAt=now;impactAngle=Math.atan2(ny,nx);}
    }
    // Use the actual displayed board edges, even on a wide viewport.
    const view=trackView(board,track);
    const screenX=view.X(x);
    const horizScale=view.X(x+1)-screenX;
    if(screenX<radius&&vx<0){x+=(radius-screenX)/horizScale;vx*=-.78;}
    if(screenX>view.width-radius&&vx>0){x-=(screenX-view.width+radius)/horizScale;vx*=-.78;}
    const top=-(board.height/view.scale-434)/2+radius;
    if(y<top&&vy<0){y=top;vy*=-.78;}
    const i=station+1,r=rails[i];
    if(r&&vy>0&&Math.abs(x-r.x)<=r.half){
      const height=surface(rails,i,x);
      if(oldY+radius<=height+2&&y+radius>=height){
        station=i;hitX=x-r.x;y=height-radius;arrival=now;phase='rolling';return;
      }
    }
    if(y>450||now-start>9500){rest();status.textContent='Try again from this rail.';}
  }
  return {board,show(active){game.hidden=!active;if(active)reset();else cancel();},
    frame(now){
      const pixelRatio=Math.min(devicePixelRatio,2);
      const w=Math.round(board.clientWidth*pixelRatio),h=Math.round(board.clientHeight*pixelRatio);
      if(!w||!h)return;
      if(board.width!==w||board.height!==h){board.width=w;board.height=h;}
      let elapsed=last?limit((now-last)/1000,0,.07):0;last=now;
      clock+=elapsed;
      track.rails.forEach((r,i)=>{
        const wave=Math.sin(clock*1.7+i);
        r.x=r.base+r.travel*wave;
        if(r.type==='lever')r.slope=12*wave;
        if(r.type==='piston')r.y=r.baseY+18*Math.cos(clock*1.55+i);
      });
      if(phase==='ready'||phase==='charging'){
        x=track.rails[station].x;y=surface(track.rails,station,x)-radius;
      }
      while(elapsed>0&&phase==='flight'){const step=Math.min(elapsed,1/120);fly(step,now);elapsed-=step;}
      if(phase==='rolling'){
        const t=limit((now-arrival)/340,0,1);
        x=track.rails[station].x+hitX*(1-t)**2;
        y=surface(track.rails,station,x)-radius-4*Math.sin(Math.PI*t);
        if(t===1){
          rest();
          status.textContent='Landed. Hold for the next jump.';
        }
      }
      if(phase==='won'&&now-arrival>700){
        if(levelIndex+1<levels.length)loadLevel(levelIndex+1);
        else{phase='leaving';advance();return;}
      }
      if(phase==='flight'&&now-lastTrail>=15){
        trail.push({x,y});if(trail.length>7)trail.shift();lastTrail=now;
      }else if(phase!=='flight')trail.length=0;
      const charging=phase==='charging';
      const amount=.18*Math.max(0,1-(now-impactAt)/140)**2;
      const impact=amount>0?{angle:impactAngle,amount}:null;
      paint(board,track,{x,y,trail,impact},station,charging?limit((now-start)/900,0,1):0,charging,phase==='won');
    }
  };
}
