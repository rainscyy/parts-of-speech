const ending=document.querySelector('#gone');
const image=ending.querySelector('img');
const empty=ending.querySelector('canvas');
const back=ending.querySelector('a');
const clamp=value=>Math.max(0,Math.min(1,value));
function reveal(){
  ending.style.setProperty('--entry',clamp(1-ending.getBoundingClientRect().top/innerHeight));
  const p=clamp(-ending.getBoundingClientRect().top/Math.max(1,ending.offsetHeight-ending.firstElementChild.offsetHeight));
  ending.style.setProperty('--vanish',clamp((p-.13)/.37));
  ending.style.setProperty('--garden',1-clamp((p-.55)/.30));
  ending.style.setProperty('--word',clamp((p-.29)/.12)*(1-clamp((p-.83)/.10)));
  ending.style.setProperty('--note',clamp((p-.47)/.12)*(1-clamp((p-.83)/.10)));
  const last=clamp((p-.8)/.13);
  ending.style.setProperty('--return',last);
  back.inert=last===0;
}
window.addEventListener('scroll',reveal,{passive:true});
window.addEventListener('resize',reveal);
new ResizeObserver(reveal).observe(document.body);
reveal();

// Repair the empty step at the same scale as the surrounding pencil marks.
await image.decode();
const w = empty.width = image.naturalWidth, h = empty.height = image.naturalHeight;
const ctx = empty.getContext('2d');
const scale = w / 800;
ctx.scale(scale, scale);
const source = (...args) => ctx.drawImage(image, ...args.slice(0,4).map(n=>n*scale), ...args.slice(4));
// The wall sample comes from directly above the mole, preserving the vertical door line.
source(500, 12, 138, 90, 500, 103, 138, 90);
source(500, 80, 138, 18, 500, 191, 138, 18);
// Continue the two angled tread edges, using intact pencil texture to their left.
for (let x=500; x<638; x++) {
  const phase = (x-500)%54;
  const sx = 475 + (phase<27 ? phase : 53-phase);
  const dy = (x-sx)*.046;
  source(sx, 197, 1, 62, x, 197+dy, 1, 62);
}
ctx.globalCompositeOperation='destination-in';
ctx.filter='blur('+Math.max(1,2*scale)+'px)';
ctx.fill(new Path2D('M504 102 L556 103 Q585 105 594 145 L627 175 Q638 203 625 232 L577 246 L554 254 L519 252 L510 237 L514 213 L501 190 Z'));
