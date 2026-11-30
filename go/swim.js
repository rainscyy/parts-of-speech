// Sample the water surface at the same points that form the printed lines.
const paper = '#fafaf4';
const ink = '#245aab';
const tau = Math.PI * 2;

// A small fabric-covered tube. Bake the weave and rounded profile once so
// pointer motion only has to composite a single transparent sprite.
let ringArt;
function makeRingArt() {
  const sprite=document.createElement('canvas');
  const size=256;
  sprite.width=sprite.height=size;
  const brush=sprite.getContext('2d'),pixels=brush.createImageData(size,size);
  for(let py=0;py<size;py++) for(let px=0;px<size;px++) {
    const x=(px+.5-size/2)/(size*.47),y=(py+.5-size/2)/(size*.47);
    const angle=Math.atan2(y,x),radius=Math.hypot(x,y);
    const section=(radius-.705-.008*Math.sin(3*angle))/.295;
    if(Math.abs(section)>=1) continue;
    const crown=Math.sqrt(1-section*section);
    const nx=section*Math.cos(angle),ny=section*Math.sin(angle);
    const light=.83+.23*(-.43*nx-.59*ny+.67*crown);
    // Three pale webbing wraps turn around the tube. Paired hems follow
    // the curvature; a faint cross weave stays fixed on the fabric.
    const phase=3*(angle+.33+.05*section);
    const fromBand=Math.abs(Math.atan2(Math.sin(phase),Math.cos(phase)));
    const strap=fromBand<.45;
    const seam=strap && Math.abs(fromBand-.34)<.049;
    const grain=Math.sin(px*17.71+py*71.17)*4358.31;
    const weave=5*Math.sin((px+py)*.91)+4*Math.sin((py-px)*.76)+
      3*Math.sin(55*angle+section*5)+
      (grain-Math.floor(grain)-.5)*15+Math.sin(93*angle+section*4)*1.8;
    const stitch=seam ? (Math.cos(section*25)>-.25?-33:-11) : 0;
    const dye=strap?[248,232,195]:[255,214,28];
    const idx=4*(py*size+px);
    for(let k=0;k<3;k++) pixels.data[idx+k]=dye[k]*light+weave+stitch;
    pixels.data[idx+3]=255*Math.min(1,(1-Math.abs(section))*35);
  }
  brush.putImageData(pixels,0,0);
  return sprite;
}

function floatRing(ctx,x,y,radius) {
  ringArt ||= makeRingArt();
  ctx.save();
  ctx.translate(x,y);ctx.rotate(-.13);ctx.scale(1,.89);
  const half=radius/.94;
  ctx.shadowColor='rgba(32,62,82,.22)';
  ctx.shadowBlur=radius*.14;
  ctx.shadowOffsetY=radius*.10;
  ctx.drawImage(ringArt,-half,-half,2*half,2*half);
  ctx.restore();
}

function pool(w,h) {
  const margin=Math.round(Math.min(w,h)*.035);
  return {left:margin, right:w-margin, top:Math.round(h*.18), bottom:h-margin};
}

function isWet(pool,x,y) {
  return x>=pool.left && x<=pool.right && y>=pool.top && y<=pool.bottom;
}

function drawWater(ctx, w, h, x, y, radius, trail, now, splashes=[]) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  const bounds=pool(w,h);
  const margin=bounds.left;
  const wet=isWet(bounds,x,y);
  const step = Math.max(4, Math.round(radius / 4));
  const spacing = Math.max(5, Math.min(17, h / 49));
  ctx.lineWidth = Math.max(1.25, spacing * .2);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.beginPath();
  for (let row = bounds.top; row <= h - margin; row += spacing) {
    for (let col = margin; col < w - margin + step; col += step) {
      const px = Math.min(col, w - margin);
      const dx = (px - x) / radius;
      const dy = (row - y) / radius;
      // Lines separate at the float and wrap back together at either side.
      const bow = Number(wet) * radius * 1.3 * dy * Math.exp(-.32 * dx * dx - .65 * dy * dy);
      let wake = 0;
      for (const p of trail) {
        const age = (now - p.t) / 1000;
        const spread = radius * (1 + age * 3);
        if (Math.abs(px-p.x) > spread + 3*radius || Math.abs(row-p.y) > spread + 3*radius) continue;
        const phase = (Math.hypot(px-p.x, row-p.y) - spread) / radius;
        wake += p.force * Math.exp(-age*1.9 - phase*phase) * Math.cos(phase*3.3);
      }
      const height = row + bow + radius * .83 * Math.tanh(wake);
      if (col === margin) ctx.moveTo(px, height);
      else ctx.lineTo(px, height);
    }
  }
  ctx.stroke();
  // A short crown of droplets lifts away from the exact crossing.
  for (const splash of splashes) {
    const age=(now-splash.t)/790;
    if(age<0 || age>=1) continue;
    ctx.save();
    ctx.globalAlpha=(1-age)**.65;
    ctx.fillStyle=ink;
    for(let i=0;i<11;i++) {
      const angle=Math.PI*(.06+.88*i/10);
      const reach=radius*(1.65+.72*Math.sin(8*i+1))*age;
      const px=splash.x+reach*Math.cos(angle);
      const py=splash.y-2.2*reach*Math.sin(angle)+radius*2.7*age*age;
      ctx.beginPath();
      ctx.ellipse(px,py,radius*(.034+.022*(i%3)),radius*.085,angle-Math.PI/2,0,tau);
      ctx.fill();
    }
    ctx.strokeStyle=ink;
    ctx.lineWidth=Math.max(1,radius*.048);
    ctx.beginPath();
    ctx.ellipse(splash.x,splash.y, radius*(.3+2.15*age), radius*(.07+.4*age),0,0,tau);
    ctx.stroke();
    ctx.restore();
  }
  floatRing(ctx, x, y, radius);
}

export function drawSwimPreview(ctx, time) {
  const orbit = t => ({x:161+85*Math.sin(t*.74), y:237+83*Math.cos(t*.51)});
  const point = orbit(time);
  const trail = Array.from({length:5}, (_, i) => {
    const t = time - i*.14;
    return {...orbit(t), t:t*1000, force:.55};
  });
  drawWater(ctx, 320, 428, point.x, point.y, 14, trail, time*1000);
}

export function createSwim(canvas) {
  const ctx = canvas.getContext('2d');
  let x, y, width, height, lastSample, trail = [], splashes = [], tracking=false;
  const clamp = (n,max) => Math.max(0,Math.min(n,max));
  function move(px, py, splash=false) {
    const t = performance.now();
    if(!width) return;
    const bounds=pool(width,height);
    const wasWet=tracking && isWet(bounds,x,y);
    const wet=isWet(bounds,px,py);
    if(wet!==wasWet || (splash && wet)) {
      let atX=px, atY=py;
      if(tracking && wet!==wasWet) {
        const startX=wet?px:x, startY=wet?py:y;
        const endX=wet?x:px, endY=wet?y:py;
        const dx=endX-startX, dy=endY-startY;
        const tx=dx>0?(bounds.right-startX)/dx:dx<0?(bounds.left-startX)/dx:Infinity;
        const ty=dy>0?(bounds.bottom-startY)/dy:dy<0?(bounds.top-startY)/dy:Infinity;
        const part=Math.min(1,tx,ty);
        atX=startX+part*dx;
        atY=startY+part*dy;
      }
      splashes.push({x:atX,y:atY,t});
      if(splashes.length>8) splashes.shift();
    }
    tracking=true;
    x = clamp(px,width);
    y = clamp(py,height);
    const distance = Math.hypot(x-lastSample.x, y-lastSample.y);
    const elapsed = t-lastSample.t;
    if (wet && (splash || (distance > 4 && elapsed > 52))) {
      const force = splash ? 1.6 : Math.min(.95, .18 + distance/Math.max(16,elapsed));
      trail.push({x,y,t,force});
      if (trail.length>14) trail.shift();
      lastSample = {x,y,t};
    }
  }
  function locate(event, splash) {
    const b = canvas.getBoundingClientRect();
    move(event.clientX-b.left,event.clientY-b.top,splash);
  }
  canvas.addEventListener('pointermove', e => locate(e,false));
  canvas.addEventListener('pointerdown', e => {
    if(e.pointerType==='touch') canvas.setPointerCapture(e.pointerId);
    locate(e,true);
  });
  function leave(e) {
    if(tracking && isWet(pool(width,height),x,y)) {
      splashes.push({x,y,t:performance.now()});
    }
    tracking=false;
  }
  canvas.addEventListener('pointerleave',leave);
  canvas.addEventListener('pointerup',e=>{if(e.pointerType==='touch') leave(e);});
  canvas.addEventListener('pointercancel',leave);
  canvas.addEventListener('keydown', e => {
    const deltas = {ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,-18],ArrowDown:[0,18]};
    if (deltas[e.key]) {
      e.preventDefault();
      move(x+deltas[e.key][0], y+deltas[e.key][1]);
    }
  });
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(2,devicePixelRatio);
    if (!w || !h) return false;
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr) || !width) {
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr);
      x = width ? x*w/width : .62*w;
      y = height ? y*h/height : .72*h;
      width=w; height=h;
      trail=[]; splashes=[]; tracking=false;
      lastSample={x,y,t:performance.now()};
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    }
    return true;
  }
  return {
    show(active) { canvas.hidden = !active; if(active) { width=height=0; size(); } },
    frame(now) {
      if(!size()) return;
      trail=trail.filter(p=>now-p.t<1750);
      splashes=splashes.filter(p=>now-p.t<790);
      drawWater(ctx,width,height,x,y,Math.max(15,Math.min(36,width*.033,height*.046)),trail,now,splashes);
    }
  };
}
