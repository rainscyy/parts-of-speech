const TAU=Math.PI*2;
const palette=['#ee3975','#ef467b','#e82f70','#f24981','#e73778','#eb3970'];
const membrane='#ffe39a';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function clip(poly,nx,ny,b){
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],c=poly[(i+1)%poly.length],da=a.x*nx+a.y*ny-b,dc=c.x*nx+c.y*ny-b;
    if(da<=0)out.push(a);
    if((da<0&&dc>0)||(da>0&&dc<0)){const t=da/(da-dc);out.push({x:a.x+(c.x-a.x)*t,y:a.y+(c.y-a.y)*t});}
  }
  return out;
}
function cell(site,sites,w,h){
  let poly=[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
  for(const other of sites){
    if(other===site)continue;
    const nx=other.x-site.x,ny=other.y-site.y;
    poly=clip(poly,nx,ny,(other.x**2+other.y**2-site.x**2-site.y**2+(site.weight||0)-(other.weight||0))/2);
    if(!poly.length)break;
  }
  return poly;
}
function inset(poly,c,amount){
  return poly.map(p=>{const d=Math.hypot(p.x-c.x,p.y-c.y)||1;return {x:p.x+(c.x-p.x)*amount/d,y:p.y+(c.y-p.y)*amount/d};});
}
function nearest(poly,p){
  let inside=true,best=null,distance=Infinity;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y;
    if(dx*(p.y-a.y)-dy*(p.x-a.x)<0)inside=false;
    const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),q={x:a.x+t*dx,y:a.y+t*dy};
    const d=Math.hypot(p.x-q.x,p.y-q.y);
    if(d<distance){distance=d;best=q;if(d<.00001){best.nx=dy/(Math.hypot(dx,dy)||1);best.ny=-dx/(Math.hypot(dx,dy)||1);}}
  }
  return {inside,distance,point:best};
}

// Physical walls stay fixed. Soft seeds relax around the same moving cell;
// its Voronoi membrane changes shape while its nucleus remains circular.
export function createThroughWorld(w,h){
  const cols=w>h?12:7,rows=w>h?7:11,cw=w/cols,ch=h/rows,size=Math.min(cw,ch);
  const radius=clamp(size*.105,5.5,12),sites=[],walls=[];
  const wallCols=w>h?[3,6,9]:[2,4];
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    if(col===0&&row===0)continue;
    const jitter=Math.sin(col*17.2+row*39.7),wi=wallCols.indexOf(col);
    const gap=wi%2===0?rows-2:1;
    const fixed=wi>=0&&row!==gap&&row!==gap-1;
    const x=(col+.5+(row%2?.19:-.19))*cw+jitter*cw*.10,y=(row+.5)*ch+Math.cos(col*23.1+row*11.7)*ch*.09;
    sites.push({x,y,ox:x,oy:y,fixed,col,row,weight:0,contact:0,color:palette[(col+row*3)%palette.length]});
  }
  const player={x:cw*.5,y:ch*.5,weight:(size*.30)**2};
  const initial=[...sites,player];
  for(const s of sites)if(s.fixed){s.wall=inset(cell(s,initial,w,h),s,2);walls.push(s);}
  const goal={x:w-cw*.48,y:h-ch*.45,size:clamp(size*.34,22,38)};
  const world={w,h,cw,ch,cols,rows,radius,size,sites,walls,player,goal,target:{x:player.x,y:player.y},won:false,blocked:false,pressure:0,travel:0};
  world.setTarget=(x,y)=>{world.target.x=clamp(x,radius,w-radius);world.target.y=clamp(y,radius,h-radius);};
  world.step=dt=>{
    dt=Math.min(dt,1/30);if(world.won)return;
    const dx=world.target.x-player.x,dy=world.target.y-player.y,dist=Math.hypot(dx,dy);
    const distance=Math.min(dist,(size*3.2)*dt),parts=Math.max(1,Math.ceil(distance/(radius*.5)));
    world.blocked=false;
    for(let n=0;n<parts;n++){
      const before={x:player.x,y:player.y};
      player.x+=dx/(dist||1)*distance/parts;player.y+=dy/(dist||1)*distance/parts;
      for(let pass=0;pass<3;pass++)for(const s of walls){
        if(Math.hypot(s.x-player.x,s.y-player.y)>Math.max(cw,ch)*1.5)continue;
        const hit=nearest(s.wall,player),clearance=radius+3;
        if(hit.inside||hit.distance<clearance){
          let nx=player.x-hit.point.x,ny=player.y-hit.point.y;
          const d=Math.hypot(nx,ny);
          if(d>.00001){nx/=d;ny/=d;if(hit.inside){nx=-nx;ny=-ny;}}
          else{nx=hit.point.nx||0;ny=hit.point.ny||-1;}
          player.x=hit.point.x+nx*(clearance+.05);player.y=hit.point.y+ny*(clearance+.05);
          s.contact=1;world.blocked=true;
        }
      }
      player.x=clamp(player.x,radius+3,w-radius-3);player.y=clamp(player.y,radius+3,h-radius-3);
      world.travel+=Math.hypot(player.x-before.x,player.y-before.y);
    }
    world.pressure+=(Number(world.blocked)-world.pressure)*Math.min(1,dt*12);
    const influence=size*1.15;
    for(const s of sites){
      s.contact=Math.max(0,s.contact-dt*2);
      if(s.fixed)continue;
      const sx=s.ox-player.x,sy=s.oy-player.y,d=Math.hypot(sx,sy)||1;
      const push=Math.max(0,influence-d)*.56;
      const tx=s.ox+sx/d*push,ty=s.oy+sy/d*push,follow=1-Math.exp(-dt*14);
      s.x+=(tx-s.x)*follow;s.y+=(ty-s.y)*follow;
      const px=s.x-player.x,py=s.y-player.y,pd=Math.hypot(px,py)||1,min=size*.46;
      if(pd<min){s.x=player.x+px/pd*min;s.y=player.y+py/pd*min;}
    }
    if(Math.hypot(player.x-goal.x,player.y-goal.y)<goal.size*.56)world.won=true;
  };
  world.polygons=()=>{
    const all=[...sites,player];
    return all.map(s=>({site:s,poly:cell(s,all,w,h)}));
  };
  return world;
}
function rounded(ctx,poly,insetBy=3){
  if(poly.length<3)return false;
  const c=poly.reduce((a,p)=>({x:a.x+p.x/poly.length,y:a.y+p.y/poly.length}),{x:0,y:0});
  const p=inset(poly,c,insetBy);
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  ctx.beginPath();
  for(let i=0;i<p.length;i++){
    const prev=p[(i+p.length-1)%p.length],a=p[i],next=p[(i+1)%p.length];
    const before=mix(a,prev,.16),after=mix(a,next,.16);
    if(!i)ctx.moveTo(before.x,before.y);else ctx.lineTo(before.x,before.y);
    ctx.quadraticCurveTo(a.x,a.y,after.x,after.y);
  }
  ctx.closePath();return true;
}
function paint(ctx,world,geometry,now,wonAt=0){
  const {w,h,player,goal,radius,size}=world;
  ctx.fillStyle=membrane;ctx.fillRect(0,0,w,h);
  for(const {site,poly} of geometry){
    if(!rounded(ctx,poly,Math.max(2,size*.025)))continue;
    const isPlayer=site===player;
    ctx.fillStyle=isPlayer?'#fa6795':site.fixed?'#b9245d':site.color;ctx.fill();
    ctx.strokeStyle=isPlayer?'#fff9d7':site.contact>.1?'#fff9d7':'#ffcd86';
    ctx.lineWidth=isPlayer?2.4:site.contact>.1?2.5:1;ctx.stroke();
    // Fine interior grain follows the cell instead of becoming a screen overlay.
    if(!isPlayer){
      ctx.save();ctx.clip();ctx.strokeStyle=site.fixed?'rgba(83,7,46,.16)':'rgba(148,20,73,.12)';ctx.lineWidth=.7;
      for(let k=0;k<4;k++){
        const x=site.x+(k-1.5)*size*.15;
        ctx.beginPath();ctx.moveTo(x-7,site.y-size*.34);ctx.bezierCurveTo(x+12,site.y-size*.15,x-13,site.y+size*.16,x+6,site.y+size*.34);ctx.stroke();
      }
      ctx.restore();
    }
  }
  // The destination is an actual square opening, with light cast into the tissue.
  const d=goal.size;
  const light=ctx.createLinearGradient(goal.x-d*2,goal.y-d,goal.x,goal.y);light.addColorStop(0,'rgba(255,244,190,0)');light.addColorStop(1,'rgba(255,244,190,.65)');
  ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(goal.x-d/2,goal.y-d/2);ctx.lineTo(goal.x-d*2.5,goal.y-d*1.5);ctx.lineTo(goal.x-d*2.5,goal.y+d*1.5);ctx.lineTo(goal.x-d/2,goal.y+d/2);ctx.fill();
  ctx.fillStyle='#442039';ctx.fillRect(goal.x-d/2,goal.y-d/2,d,d);ctx.strokeStyle='#fff5c2';ctx.lineWidth=2;ctx.strokeRect(goal.x-d/2,goal.y-d/2,d,d);
  let r=radius;
  if(world.won)r*=Math.max(0,1-(now-wonAt)/650);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(player.x,player.y,r,0,TAU);ctx.fill();
  if(world.pressure>.12){ctx.strokeStyle=`rgba(255,255,255,${world.pressure*.8})`;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(player.x,player.y,radius+4+world.pressure*3,0,TAU);ctx.stroke();}
}
export function createThrough(onExit){
  const host=document.querySelector('#through-study'),canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
  const status=host.querySelector('output'),reset=host.querySelector('button');
  let world=null,active=false,last=0,geometry=[],paintAt=0,wonAt=0,leaving=false,contact=null;
  const keys=new Set();
  function resize(){
    if(!active)return;
    const box=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
    if(!box.width||!box.height)return;
    if(world&&world.w===box.width&&world.h===box.height)return;
    canvas.width=Math.round(box.width*dpr);canvas.height=Math.round(box.height*dpr);
    world=createThroughWorld(box.width,box.height);geometry=world.polygons();wonAt=0;leaving=false;last=0;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function replay(){world=null;resize();status.value='Move to squeeze. Find a way through.';canvas.focus({preventScroll:true});}
  new ResizeObserver(resize).observe(canvas);
  function target(e){if(!world||world.won)return;const b=canvas.getBoundingClientRect();world.setTarget(e.clientX-b.left,e.clientY-b.top);}
  canvas.addEventListener('pointermove',e=>{if(active&&e.isPrimary&&(e.pointerType!=='touch'||contact===e.pointerId))target(e);});
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;contact=e.pointerId;canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});target(e);});
  function release(e){if(contact===e.pointerId){contact=null;if(world&&e.pointerType==='touch')world.setTarget(world.player.x,world.player.y);}}
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
  canvas.addEventListener('pointerleave',()=>{if(world&&!contact)world.setTarget(world.player.x,world.player.y);});
  canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();keys.add(e.key);}if(e.key.toLowerCase()==='r')replay();});
  canvas.addEventListener('keyup',e=>{keys.delete(e.key);if(world)world.setTarget(world.player.x,world.player.y);});
  canvas.addEventListener('blur',()=>{keys.clear();if(world)world.setTarget(world.player.x,world.player.y);});
  reset.addEventListener('click',replay);
  return {
    show(on){active=on;host.hidden=!on;keys.clear();contact=null;last=0;if(on){if(world?.won)world=null;resize();world.setTarget(world.player.x,world.player.y);}},
    frame(now){
      if(!active||!world)return;
      const dt=Math.min(.1,last?(now-last)/1000:1/60);last=now;
      if(keys.size)world.setTarget(world.player.x+(keys.has('ArrowRight')-keys.has('ArrowLeft'))*100,world.player.y+(keys.has('ArrowDown')-keys.has('ArrowUp'))*100);
      const steps=Math.max(1,Math.ceil(dt*60));
      for(let i=0;i<steps;i++)world.step(dt/steps);
      if(world.won&&!wonAt)wonAt=now;
      if(now-paintAt>28){geometry=world.polygons();paintAt=now;}
      paint(ctx,world,geometry,now,wonAt);
      host.dataset.x=world.player.x.toFixed(2);host.dataset.y=world.player.y.toFixed(2);host.dataset.blocked=String(world.blocked);host.dataset.won=String(world.won);
      status.value=world.won?'Through.':world.blocked?'A firm wall. Try another way.':'Move to squeeze. Find a way through.';
      if(world.won&&now-wonAt>950&&!leaving){leaving=true;onExit();}
    }
  };
}
let previewWorld,previewGeometry;
export function drawThroughPreview(ctx,time){
  if(!previewWorld)previewWorld=createThroughWorld(320,428);
  const x=42+32*Math.sin(time*.6),y=85+58*Math.sin(time*.4);
  previewWorld.setTarget(x,y);previewWorld.step(1/30);previewGeometry=previewWorld.polygons();
  paint(ctx,previewWorld,previewGeometry,time*1000);
}
