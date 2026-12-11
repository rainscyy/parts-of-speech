// Keep the chamber walls and the passage on one continuous drawing surface.
const drawing = document.querySelector('.burrow-drawing');
const room = document.querySelector('.room');
const chamber = document.querySelector('.note-chamber');

function drawBurrow() {
  const w = drawing.clientWidth, h = drawing.clientHeight, tv = room.clientHeight;
  const bounds = chamber.getBoundingClientRect(), origin = drawing.getBoundingClientRect();
  const top = bounds.top - origin.top - 12, bottom = bounds.bottom - origin.top + 20;
  const left = Math.max(8, bounds.left - origin.left - w * .045), right = w - left;
  const cx = w / 2, neck = Math.max(35, Math.min(74, w * .075));
  const half = Math.min(w * .47, tv * .77), x = n => cx + n * half, y = n => tv * n;
  const outline = 'M '+x(-.87)+' '+y(.23)+
    ' Q '+x(-.83)+' '+y(.06)+' '+x(-.43)+' '+y(.06)+
    ' C '+x(-.15)+' '+y(.01)+' '+x(.11)+' '+y(.09)+' '+x(.37)+' '+y(.055)+
    ' Q '+x(.93)+' '+y(.035)+' '+x(.96)+' '+y(.35)+
    ' C '+x(1.08)+' '+y(.68)+' '+x(.91)+' '+y(.83)+' '+x(.47)+' '+y(.84)+
    ' Q '+(cx+neck*.48)+' '+y(.84)+' '+(cx+neck*.73)+' '+y(.94)+
    ' C '+(cx+neck*1.25)+' '+tv+' '+(cx+neck*.1)+' '+top+' '+(cx+neck*1.8)+' '+top+
    ' C '+(right-60)+' '+(top-26)+' '+right+' '+top+' '+right+' '+(top+85)+
    ' Q '+(right+12)+' '+((top+bottom)/2)+' '+right+' '+(bottom-82)+
    ' Q '+right+' '+bottom+' '+(right-80)+' '+bottom+
    ' Q '+cx+' '+(bottom+16)+' '+(left+70)+' '+bottom+
    ' Q '+left+' '+bottom+' '+left+' '+(bottom-78)+
    ' Q '+(left-12)+' '+((top+bottom)/2)+' '+left+' '+(top+80)+
    ' Q '+left+' '+(top-10)+' '+(cx-neck*2.2)+' '+top+
    ' C '+(cx-neck*.2)+' '+top+' '+(cx-neck*1.5)+' '+tv+' '+(cx-neck*.86)+' '+y(.94)+
    ' Q '+(cx-neck*.48)+' '+y(.85)+' '+x(-.38)+' '+y(.85)+
    ' C '+x(-.95)+' '+y(.89)+' '+x(-1.07)+' '+y(.60)+' '+x(-.87)+' '+y(.23)+' Z';
  // Small ink chips in a repeatable tile, with a second finer grain inside the clay.
  let seed = 71;
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
  function chips(count,size,colors){
    return Array.from({length:count},()=>{
      const a=random()*273,b=random()*273,r=1+random()*size;
      return '<path d="M '+a+' '+b+' l '+r+' '+(-r*.4)+' '+r*.4+' '+r*.7+' '+(-r*.72)+' '+r*.38+' Z" fill="'+colors[Math.floor(random()*colors.length)]+'"/>';
    }).join('');
  }
  drawing.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><defs>'+
    '<pattern id="soil" width="273" height="273" patternUnits="userSpaceOnUse">'+chips(104,6,['#563f31','#705340','#382e27','#48362c'])+'</pattern>'+
    '<pattern id="sand" width="273" height="273" patternUnits="userSpaceOnUse">'+chips(540,2,['#e2b485','#f0d3a1','#b68a60'])+'</pattern>'+
    '<linearGradient id="clay" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#d39c64"/><stop offset=".38" stop-color="#e5b77e"/><stop offset=".61" stop-color="#f2dbab"/><stop offset="1" stop-color="#efd6a5"/></linearGradient></defs>'+
    '<rect width="100%" height="100%" fill="url(#soil)"/><path d="'+outline+'" fill="url(#clay)" stroke="#5c4032" stroke-width="18"/><path d="'+outline+'" fill="url(#sand)" fill-opacity=".38" stroke="#9a6d49" stroke-width="3"/></svg>';
}
const observer = new ResizeObserver(drawBurrow);
[drawing,room,chamber].forEach(element=>observer.observe(element));
drawBurrow();
