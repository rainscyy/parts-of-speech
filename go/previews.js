import {drawGoingPreview} from './going.js';
import {drawSyncPreview} from './sync.js';
import {drawThroughPreview} from './through.js';
import {drawPromptPreview} from './prompt.js';
import {drawMarblePreview} from './marble.js';
// The same small motion studies are drawn in the reel and on their word pages.
// Coordinates are in poster space, independent of viewport size and pixel density.
const blue='#315ef5', green='#79e942', pink='#efa0dc', ink='#141414';

export function drawStudy(canvas, word, time, pointer) {
  const ctx=canvas.getContext('2d');
  const w=320,h=428;
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  const x=pointer ? pointer.x*w : 160+78*Math.cos(time*.76);
  const y=pointer ? pointer.y*h : 214+98*Math.sin(time*.83);
  function fill(color){ctx.fillStyle=color;ctx.fillRect(0,0,w,h);}
  function circle(cx,cy,r,color){
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function ring(cx,cy,r,color,width){
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function letter(value,cx,cy,size,color,font='Host Grotesk'){
    ctx.font=`700 ${size}px "${font}",sans-serif`;ctx.fillStyle=color;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,cx,cy);
  }
  switch(word.id){
    case 'under-control':drawSyncPreview(ctx,time);break;
    case 'play':drawMarblePreview(canvas,time);break;
    case 'where':
      fill(blue);
      for(let i=30;i>0;i--){
        const t=i/30;
        circle(x+(40-x)*t,y+(344-y)*t+60*Math.sin(t*Math.PI*2),1.5+2*(1-t),green);
      }
      ring(x,y,30,green,10);break;
    case 'going':drawGoingPreview(ctx,time);break;
    case 'gone':
      fill('#edece7');
      for(let i=0;i<8;i++)ring(x,y,16+i*27,'rgba(36,44,51,'+(.48-i*.047)+')',1.5);
      circle(x,y,15+6*Math.sin(time),ink);break;
    case 'through':drawThroughPreview(ctx,time);break;
    case 'prompt':drawPromptPreview(ctx,time);break;
    case 'crazy':
      fill('#ff5c30');
      for(let i=8;i>0;i--){
        ctx.save();ctx.translate(x,y);ctx.rotate(time*.4+i*.48);ctx.fillStyle=[pink,blue,green,ink][i%4];
        ctx.fillRect(-i*24,-i*22,i*48,i*44);ctx.restore();
      }break;
    case 'swimming':
      fill('#bfe8ff');
      for(let i=0;i<18;i++){
        ctx.beginPath();
        for(let k=-4;k<326;k+=4){
          const cy=i*28+13*Math.sin(k/37+time*1.6+i*.44)+20*Math.exp(-Math.hypot(k-x,i*28-y)/68);
          if(k===-4)ctx.moveTo(k,cy);else ctx.lineTo(k,cy);
        }
        ctx.strokeStyle=blue;ctx.lineWidth=3;ctx.stroke();
      }
      ring(x,y,16,'white',7);break;
    case 'on':
      fill('#edb8df');
      for(let i=0;i<18;i++){
        const cx=160+142*Math.sin(time*.6+i*7.6),cy=214+182*Math.cos(time*.53+i*3.85);
        circle(cx,cy,12+i%4*5,[blue,green,'#ff763d'][i%3]);
      }ring(x,y,30,ink,7);break;
    default:{
      // For pages with no finished motion study, show a moving specimen of their lettering.
      const colors={love:[pink,'#fff'],home:[green,ink],cant:[ink,'#ff6449'],beyond:[blue,green]};
      const [paper,pen]=colors[word.id];
      fill(paper);ctx.save();ctx.translate((x-160)*.1,(y-214)*.1);
      const font=word.font||({home:'Struggle',love:'Imperial Script'}[word.id]);
      for(let i=-1;i<6;i++)letter(word.type||word.id,160+(i%2)*12,i*91+29,70,pen,font);
      ctx.restore();break;
    }
  }
}

// Invert the reference's cubic-bezier(.5,0,.2,1) for a scroll-driven timeline.
export function reelEase(time){
  let lo=0,hi=1;
  for(let i=0;i<13;i++){
    const t=(lo+hi)/2,u=1-t;
    if(1.5*u*u*t+.6*u*t*t+t*t*t<time)lo=t;else hi=t;
  }
  const t=(lo+hi)/2;
  return t*t*(3-2*t);
}
