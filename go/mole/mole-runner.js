// Isolate the mole from the hand-in-hand illustration in its original proportions.
const art = new Image();
art.src = new URL('./assets/mole/going-friends.webp', import.meta.url);
await art.decode();
const cutout = document.createElement('canvas');
cutout.width = 156;
cutout.height = 182;
const ink = cutout.getContext('2d');
ink.translate(-250, -53);
ink.clip(new Path2D('M293 128 L288 90 L322 56 L370 53 L368 76 L367 126 L381 142 L400 153 L403 175 L382 183 L372 176 L369 189 L384 187 L384 211 L366 232 L345 227 L324 219 L309 226 L279 228 L275 219 L278 201 L285 187 L283 175 L266 179 L255 169 L254 157 L262 150 Z'));
ink.drawImage(art, 0, 0, 650, 650 * art.height / art.width);
const runner = document.createElement('canvas');
runner.className = 'scroll-mole';
runner.setAttribute('aria-hidden', 'true');
runner.width = 176;
runner.height = 200;
runner.style.cssText = 'position:fixed;right:max(5px,env(safe-area-inset-right));top:0;width:clamp(48px,7vw,98px);height:auto;pointer-events:none;z-index:30;';
document.body.append(runner);
const brush = runner.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ending = document.querySelector('#gone');
let progress = .12, phase = 0, stillTimer;
function paint(stride = 0) {
  brush.clearRect(0, 0, runner.width, runner.height);
  brush.save();
  brush.translate(10, 7 - Math.abs(stride) * 4);
  brush.drawImage(cutout, 0, 0, 156, 142, 0, 0, 156, 142);
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : 77, width = side < 0 ? 77 : 79;
    brush.save();
    brush.translate(x + width / 2, 141);
    brush.rotate(stride * side * .24);
    brush.drawImage(cutout, x, 140, width, 42, -width / 2, -1, width, 42 - Math.max(0, stride * side * 11));
    brush.restore();
  }
  brush.restore();
  runner.style.transform = 'translateY(' + ((.08 + .78 * progress) * innerHeight) + 'px)';
  runner.hidden = !!ending && ending.getBoundingClientRect().top < innerHeight * .5;
}
function move(delta, position) {
  progress = Math.max(0, Math.min(1, position));
  phase += Math.min(Math.abs(delta), 100) * .085;
  paint(reduced.matches ? 0 : Math.sin(phase));
  clearTimeout(stillTimer);
  stillTimer = setTimeout(paint, 130);
}
function scrollTop(){return Math.max(scrollY, document.body.scrollTop)}
let previous = scrollTop();
function onScroll(){
  const current = scrollTop();
  const distance = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - innerHeight;
  if (distance > 0) move(current - previous, current / distance);
  previous = current;
}
document.addEventListener('scroll', onScroll, {capture:true, passive:true});
function virtualMove(delta){move(delta, progress + delta / (innerHeight * 2))}
const virtual = document.querySelector('.field, #landing');
if (virtual) {
  virtual.addEventListener('wheel', e => {if (!e.ctrlKey) virtualMove(e.deltaY * (e.deltaMode === 1 ? 16 : 1))}, {passive:true});
  let lastY;
  virtual.addEventListener('pointerdown', e => {lastY = e.clientY});
  virtual.addEventListener('pointermove', e => {
    if (lastY !== undefined && e.buttons) {virtualMove(lastY - e.clientY); lastY = e.clientY}
  });
  virtual.addEventListener('keydown', e => {
    if (['ArrowDown','ArrowUp'].includes(e.key)) virtualMove(e.key === 'ArrowDown' ? 80 : -80);
  });
}
addEventListener('resize', onScroll);
paint();
onScroll();
