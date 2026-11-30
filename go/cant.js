// Positions and radii share one coordinate system on the reel and the full page.
const R = 27;
const TAU = Math.PI * 2;
const paper = '#191918';
const palette = ['#1555fc','#17c9a8','#ff5d37','#ffe352','#91e2f4','#fff6dd'];
const layout = [
  [-63,-73,3], [5,-87,0], [43,-34,1], [92,5,4], [61,68,0],
  [-6,79,2], [-71,49,1], [-108,-9,2], [-31,-12,4], [10,25,3],
];

function newBalls() {
  return layout.map(([x,y],i) => {
    const restZ=6+4*Math.sin(i*2);
    return {x,y,hx:x,hy:y,vx:0,vy:0,z:restZ,restZ,vz:0,letter:i%2?'O':'G',color:i%6};
  });
}

function outline(balls) {
  const sorted = [...balls].sort((a,b) => a.x-b.x || a.y-b.y);
  function half(points) {
    const chain = [];
    for (const p of points) {
      while (chain.length >= 2) {
        const a = chain.at(-2), b = chain.at(-1);
        if ((b.x-a.x)*(p.y-a.y) > (b.y-a.y)*(p.x-a.x)) break;
        chain.pop();
      }
      chain.push(p);
    }
    chain.pop();
    return chain;
  }
  return [...half(sorted), ...half(sorted.reverse())];
}

// Offset the hull by a full ball radius. Each rounded corner actually hugs
// its supporting ball, including when an inside ball becomes an outside one.
function skinPath(hull, radius) {
  const path = new Path2D();
  const normals = hull.map((p,i) => {
    const next = hull[(i+1)%hull.length];
    return Math.atan2(next.y-p.y,next.x-p.x) - Math.PI/2;
  });
  hull.forEach((p,i) => {
    const start = normals[(i+hull.length-1)%hull.length];
    path.arc(p.x,p.y,radius,start,normals[i]);
  });
  path.closePath();
  return path;
}

function drawBag(ctx, balls, tension) {
  const hull = outline(balls);
  const skin = skinPath(hull, R + 7 - 3*tension);
  const left = Math.min(...hull.map(p=>p.x))-R, top = Math.min(...hull.map(p=>p.y))-R;
  const right = Math.max(...hull.map(p=>p.x))+R, bottom = Math.max(...hull.map(p=>p.y))+R;
  ctx.save();
  ctx.lineJoin='round';
  ctx.fillStyle='rgba(237,240,239,.065)';ctx.fill(skin);
  for(const [i,b] of balls.entries()){
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(.24*Math.sin(i*3.73));
    ctx.font='700 68px "Host Grotesk",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#080812';ctx.fillText(b.letter,7,10);
    ctx.fillStyle=palette[(b.color+3)%6];
    for(let d=6;d>0;d-=1)ctx.fillText(b.letter,d*.64,d);
    const fill=ctx.createLinearGradient(-10,-25,11,25);
    fill.addColorStop(0,palette[b.color]);fill.addColorStop(.61,palette[b.color]);
    fill.addColorStop(.615,palette[(b.color+1)%6]);fill.addColorStop(1,palette[(b.color+1)%6]);
    ctx.fillStyle=fill;ctx.fillText(b.letter,0,0);ctx.restore();
  }
  // Broad reflections sit across the entire skin; a tighter highlight turns
  // around the rounded shoulders and narrows as the sheet is pulled taut.
  const reflection=ctx.createLinearGradient(left,top,right,bottom);
  for (const [at,alpha] of [[0,.02],[.17,.02],[.22,.12],[.27,.01],[.69,0],[.76,.07],[.79,.01],[1,.04]]) {
    reflection.addColorStop(at,'rgba(242,238,255,'+alpha+')');
  }
  ctx.fillStyle=reflection;ctx.fill(skin);
  const edge=ctx.createLinearGradient(left,top,right,bottom);
  for (const [at,color] of [[0,'#ffffff'],[.22,'#ddefff'],[.39,'#7a80bc'],[.58,'#e8e8ff'],[.8,'#9695d5'],[1,'#ffe4ff']]) edge.addColorStop(at,color);
  ctx.strokeStyle=edge;ctx.lineWidth=1.7+tension*.6;ctx.stroke(skin);
  ctx.globalAlpha=.25;ctx.lineWidth=.65;ctx.stroke(skinPath(hull,R+3-tension));
  for (const [i,p] of hull.entries()) {
    const q=hull[(i+1)%hull.length], dx=q.x-p.x, dy=q.y-p.y, len=Math.hypot(dx,dy);
    const nx=dy/len, ny=-dx/len;
    if (ny > .45) continue;
    const rim=R+4-2*tension;
    ctx.beginPath();ctx.moveTo(p.x+nx*rim,p.y+ny*rim);
    ctx.quadraticCurveTo((p.x+q.x)/2+nx*(rim-10+6*tension),(p.y+q.y)/2+ny*(rim-10+6*tension),q.x+nx*rim,q.y+ny*rim);
    ctx.lineWidth=.8+tension*.45;ctx.strokeStyle='#fff';ctx.globalAlpha=.48;ctx.stroke();
  }
  // The loaded ball pulls two tapering folds into the sheet. Their wide ends
  // wrap around its shoulders and disappear as the tension is released.
  const lead=hull.reduce((a,b)=>Math.hypot(b.x-b.hx,b.y-b.hy)>Math.hypot(a.x-a.hx,a.y-a.hy)?b:a);
  if (tension>.015) {
    const index=hull.indexOf(lead);
    ctx.clip(skin);
    for (const side of [-1,1]) {
      const neighbor=hull[(index+side+hull.length)%hull.length];
      const dx=neighbor.x-lead.x,dy=neighbor.y-lead.y,len=Math.hypot(dx,dy);
      const ux=dx/len,uy=dy/len,nx=side*uy,ny=-side*ux;
      ctx.save();ctx.transform(ux,uy,nx,ny,lead.x,lead.y);
      const reach=len*.86, fold=ctx.createLinearGradient(0,R,reach,R);
      fold.addColorStop(0,'rgba(255,246,255,.62)');fold.addColorStop(.34,'rgba(217,234,255,.32)');fold.addColorStop(1,'rgba(225,239,255,0)');
      ctx.globalAlpha=tension;ctx.fillStyle=fold;ctx.beginPath();
      ctx.moveTo(-9,R-1);
      ctx.bezierCurveTo(6,R+8,reach*.37,R-10,reach,R-14);
      ctx.bezierCurveTo(reach*.47,R-20,8,R-2,-9,R-1);
      ctx.fill();ctx.restore();
    }
  }
  ctx.restore();
}

export function drawCantPreview(ctx,time) {
  const balls=newBalls();
  const pull=(1-Math.cos(time*1.12))*.5;
  balls[1].x+=55*pull;balls[1].y-=66*pull;
  ctx.fillStyle=paper;ctx.fillRect(0,0,320,428);
  ctx.save();ctx.translate(162,228);ctx.scale(.96,.96);
  drawBag(ctx,balls,pull);ctx.restore();
}

function advance(balls, held, target, dt, reduced) {
  const driftX=held?(held.x-held.hx)*.17:0, driftY=held?(held.y-held.hy)*.17:0;
  for (const b of balls) {
    const selected=b===held;
    const stiffness=selected?340:83;
    const damping=selected?33:reduced?19:10.8;
    const x=selected?target.x:b.hx+driftX, y=selected?target.y:b.hy+driftY;
    b.vx+=((x-b.x)*stiffness-b.vx*damping)*dt;
    b.vy+=((y-b.y)*stiffness-b.vy*damping)*dt;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    const pull=selected?Math.hypot(target.x-b.hx,target.y-b.hy):0;
    const lift=selected?89*(1-Math.exp(-pull/65)):Math.min(11,Math.hypot(driftX,driftY)*.4);
    b.vz+=((b.restZ+lift-b.z)*stiffness-b.vz*damping)*dt;
    b.z+=b.vz*dt;
  }
  for (let i=0;i<balls.length;i++) for (let j=i+1;j<balls.length;j++) {
    const a=balls[i], b=balls[j], dx=b.x-a.x, dy=b.y-a.y;
    const distance=Math.hypot(dx,dy), overlap=2*R-distance;
    if (overlap<=0) continue;
    const nx=distance?dx/distance:1, ny=distance?dy/distance:0;
    const share=a===held ? .08 : b===held ? .92 : .5;
    a.x-=nx*overlap*share;a.y-=ny*overlap*share;
    b.x+=nx*overlap*(1-share);b.y+=ny*overlap*(1-share);
    const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
    if (closing>0) {
      a.vx-=closing*nx*share;a.vy-=closing*ny*share;
      b.vx+=closing*nx*(1-share);b.vy+=closing*ny*(1-share);
    }
  }
}

export function createCant(panel) {
  const canvas=panel.querySelector('canvas'), ctx=canvas.getContext('2d');
  let volume=null, loading=false;
  function loadVolume(){
    if(loading)return;
    loading=true;
    import('./cant-volume.js').then(({createVolume})=>{
      const surface=document.createElement('canvas');
      surface.setAttribute('aria-hidden','true');
      volume=createVolume(surface);
      if(volume){
        canvas.after(surface);canvas.hidden=true;panel.dataset.renderer='perspective';
      }
    }).catch(()=>{panel.dataset.renderer='canvas';});
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let balls=newBalls(), drag=null, lastTime=0;
  let scale=1, cx=0, cy=0;
  const handles=balls.map((_,i)=>{
    const button=document.createElement('button');
    button.type='button';button.className='cant-ball';
    button.setAttribute('aria-label','Pull '+balls[i].letter+' '+(Math.floor(i/2)+1));
    button.setAttribute('aria-describedby','cant-help');
    panel.append(button);
    button.addEventListener('pointerdown',e=>{
      if (drag || e.button!==0) return;
      const b=balls[i];
      drag={i,id:e.pointerId,dx:(e.clientX-cx)/scale-b.x,dy:(e.clientY-cy)/scale-b.y,x:b.x,y:b.y};
      button.setPointerCapture(e.pointerId);panel.classList.add('pulling');
    });
    button.addEventListener('pointermove',e=>{
      if (!drag || drag.id!==e.pointerId) return;
      drag.x=(e.clientX-cx)/scale-drag.dx;drag.y=(e.clientY-cy)/scale-drag.dy;
    });
    for (const type of ['pointerup','lostpointercapture','pointercancel']) {
      button.addEventListener(type,e=>{if (drag?.id===e.pointerId) release();});
    }
    button.addEventListener('keydown',e=>{
      const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if (!moves[e.key] || (drag && drag.id!=='keyboard')) return;
      e.preventDefault();
      const [dx,dy]=moves[e.key],b=balls[i];
      drag={i,id:'keyboard',x:b.hx+dx*400,y:b.hy+dy*400};
      panel.classList.add('pulling');
    });
    button.addEventListener('keyup',e=>{if (drag?.id==='keyboard' && e.key.startsWith('Arrow')) release();});
    button.addEventListener('blur',()=>{if(drag?.id==='keyboard') release();});
    return button;
  });
  function release(){
    const old=drag;drag=null;panel.classList.remove('pulling');
    if (old && typeof old.id==='number' && handles[old.i].hasPointerCapture(old.id)) handles[old.i].releasePointerCapture(old.id);
  }
  addEventListener('blur',release);
  function frame(now) {
    const w=panel.clientWidth,h=panel.clientHeight,dpr=Math.min(devicePixelRatio||1,2.5);
    if (!w||!h) return;
    if(!volume && (canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr))){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    scale=Math.min(w/435,h/385,2.35);cx=w*.5;cy=h*.53;
    const held=drag?balls[drag.i]:null;
    let target=null;
    if(held){
      const dx=drag.x-held.hx,dy=drag.y-held.hy,d=Math.hypot(dx,dy);
      const nx=d?dx/d:0,ny=d?dy/d:0;
      const horizontalLimit=(nx>0?(w-cx)/scale-held.hx:cx/scale+held.hx)-R-10;
      const verticalLimit=(ny>0?(h-cy)/scale-held.hy:cy/scale+held.hy)-R-10;
      const reach=Math.max(1, Math.min(205,horizontalLimit/(Math.abs(nx)||.001),verticalLimit/(Math.abs(ny)||.001)));
      const length=reach*-Math.expm1(-d/reach);
      target={x:held.hx+nx*length,y:held.hy+ny*length};
    }
    const dt=Math.min(.045,Math.max(0,(now-lastTime)/1000));
    lastTime=now;
    const steps=Math.max(1,Math.ceil(dt*120));
    for(let step=0;step<steps;step++) advance(balls,held,target,dt/steps,reduced.matches);
    if(volume)volume.draw(balls,w,h,Math.min(dpr,1.65));
    else {
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    ctx.translate(cx,cy);ctx.scale(scale,scale);
    const tension=Math.min(1,Math.max(...balls.map(b=>Math.hypot(b.x-b.hx,b.y-b.hy)))/145);
    const projected=balls.map(b=>({...b,x:b.x-.32*(b.z-b.restZ),y:b.y-.18*(b.z-b.restZ)}));
    drawBag(ctx,projected,tension);
    balls.forEach((b,i)=>{b.sx=cx+projected[i].x*scale;b.sy=cy+projected[i].y*scale;b.size=2*R*scale;b.depth=-b.z;});
    }
    balls.forEach((b,i)=>{
      const node=handles[i],size=b.size;
      node.style.zIndex=String(Math.round((1-b.depth)*10000));
      node.style.width=node.style.height=size+'px';
      node.style.transform='translate('+(b.sx-size/2)+'px,'+(b.sy-size/2)+'px)';
    });
  }
  function show(active) {
    release();panel.hidden=!active;
    if(active){loadVolume();balls=newBalls();lastTime=performance.now();frame(lastTime);}
  }
  return {frame,show};
}
