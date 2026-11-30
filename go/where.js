import {paintDoor} from './door.js';

const paper='#f8f6ec', ink='#182120';
const paints=[['#ff79a9',ink],['#264fb9','#fff7db'],['#c9da4f',ink],['#f45932','#fff1d9']];
const points=[[100,170],[875,170],[875,860],[170,860],[170,310],[731,310],[731,716],[303,716],[303,446],[588,446],[588,568],[441,568]];
const legs=points.slice(1).map(([x,y],i)=>{
  const [sx,sy]=points[i],length=Math.hypot(x-sx,y-sy);
  return {x:sx,y:sy,dx:(x-sx)/length,dy:(y-sy)/length,length};
});
const names=['right','down','left','up'];

function arrow(ctx,i){
  ctx.beginPath();
  if(i%4===1){
    for(const dx of [-38,-5]){
      ctx.moveTo(dx,-19);ctx.lineTo(dx+17,-19);ctx.lineTo(dx+35,0);ctx.lineTo(dx+17,19);ctx.lineTo(dx,19);ctx.lineTo(dx+17,0);ctx.closePath();
    }
  }else{
    const shaft=i%4===2?4:9;
    ctx.moveTo(-35,-shaft);ctx.lineTo(3,-shaft);ctx.lineTo(3,-22);ctx.lineTo(39,0);
    ctx.lineTo(3,22);ctx.lineTo(3,shaft);ctx.lineTo(-35,shaft);ctx.closePath();
  }
  ctx.fill();
}

function plate(ctx,index,outward,scaleX){
  const leg=legs[index],turn=Math.atan2(leg.dy,leg.dx)+(outward?Math.PI:0);
  const [ground,print]=paints[index%4];
  ctx.save();
  ctx.scale(scaleX,1);
  ctx.rotate(turn);
  ctx.beginPath();
  if(index%4===2)ctx.ellipse(0,0,59,34,0,0,Math.PI*2);
  else if(index%4===3){ctx.moveTo(-58,-31);ctx.lineTo(34,-31);ctx.lineTo(62,0);ctx.lineTo(34,31);ctx.lineTo(-58,31);ctx.closePath();}
  else ctx.roundRect(-60,-31,120,62,index%4===1?31:4);
  ctx.fillStyle=ground;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=ink;ctx.stroke();
  ctx.fillStyle=print;arrow(ctx,index);
  ctx.restore();
}

function draw(ctx,w,h,model){
  ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
  if(!model.started)return;
  const side=Math.min(w*.96,h*.94),scale=side/1000;
  ctx.save();ctx.translate((w-side)/2,(h-side)/2);ctx.scale(scale,scale);
  const {index,position,returning,furthest,flip}=model;
  for(let i=0;i<=Math.max(furthest-1,index);i++){
    const leg=legs[i],length=i<furthest?leg.length:position;
    if(length<=0)continue;
    const [ground,print]=paints[i%4];
    ctx.save();ctx.translate(leg.x,leg.y);ctx.rotate(Math.atan2(leg.dy,leg.dx));
    const breadth=Math.max(13,32-i*1.35);
    ctx.fillStyle=ground;ctx.fillRect(0,-breadth/2,length,breadth);
    ctx.fillStyle=print;
    for(let x=19;x<length-7;x+=43-i*1.7){
      ctx.beginPath();ctx.moveTo(x-5,-4);ctx.lineTo(x,0);ctx.lineTo(x-5,4);
      ctx.strokeStyle=print;ctx.lineWidth=2.6;ctx.stroke();
    }
    ctx.restore();
  }
  if(furthest>0)paintDoor(ctx,points[0][0],points[0][1],22,'left');
  const leg=legs[index],x=leg.x+leg.dx*position,y=leg.y+leg.dy*position;
  ctx.translate(x,y);
  ctx.fillStyle=ink;ctx.fillRect(-2,-62,4,62);
  ctx.save();ctx.translate(0,-69);
  const progress=1-flip;
  const oldSide=flip>0 && progress<.5;
  plate(ctx,oldSide?model.oldIndex:index,oldSide?model.oldReturning:returning,
    Math.max(.025,Math.abs(Math.cos(Math.PI*progress))));
  ctx.restore();
  ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fillStyle=paper;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke();
  ctx.restore();
}

export function drawWherePreview(ctx,time){
  const stage=(time*.8+2.6)%legs.length;
  const index=Math.floor(stage),t=stage-index;
  draw(ctx,320,428,{started:true,index,position:legs[index].length*t,furthest:index,returning:false,
    flip:Math.max(0,1-t/.22),oldIndex:Math.max(0,index-1),oldReturning:false});
}

export function createWhere(host,onExit){
  const board=host.querySelector('canvas'),ctx=board.getContext('2d');
  const help=host.querySelector('output'),keys=new Set();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let state,active=false,lastTime=0,pointer=null,deltaX=0,deltaY=0,scale=1;
  function reset(){
    state={started:false,index:0,position:0,velocity:0,furthest:0,returning:false,flip:0,oldIndex:0,oldReturning:false};
    pointer=null;deltaX=deltaY=lastTime=0;keys.clear();
    help.textContent='Move to begin.';host.dataset.started='false';
  }
  function instruction(){
    const {index,returning,furthest}=state;
    const dir=names[(index+(returning?2:0))%4];
    help.textContent=returning?'Go '+dir+' to retrace the route.':furthest>1?'Go '+dir+'. Try turning back.':'Go '+dir+'.';
  }
  function start(){
    if(state.started)return;
    state.started=true;host.dataset.started='true';instruction();
  }
  function turn(index,position,returning){
    state.oldIndex=state.index;state.oldReturning=state.returning;
    state.index=index;state.position=position;state.returning=returning;state.velocity=0;
    state.flip=reduced.matches?0:1;instruction();
  }
  function clearInput(){keys.clear();pointer=null;deltaX=deltaY=0;}
  function track(e){
    if(!e.isPrimary)return;
    start();
    if(pointer && pointer.id===e.pointerId){
      deltaX+=(e.clientX-pointer.x)/scale;deltaY+=(e.clientY-pointer.y)/scale;
    }
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  }
  board.addEventListener('pointermove',track);
  board.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;board.focus({preventScroll:true});board.setPointerCapture(e.pointerId);track(e);});
  for(const event of ['pointerleave','pointerup','pointercancel'])board.addEventListener(event,()=>{pointer=null;});
  board.addEventListener('keydown',e=>{if(!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key))return;e.preventDefault();start();keys.add(e.key);});
  board.addEventListener('keyup',e=>keys.delete(e.key));
  board.addEventListener('blur',clearInput);
  window.addEventListener('blur',clearInput);
  host.querySelector('button').addEventListener('click',()=>{reset();board.focus({preventScroll:true});});
  function advance(dt){
    const leg=legs[state.index],prev=legs[state.index-1];
    const kx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
    const ky=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
    const travelX=deltaX*2.15,travelY=deltaY*2.15;
    const vx=travelX/dt+kx*680,vy=travelY/dt+ky*680;
    deltaX=deltaY=0;
    if(state.flip>0){state.flip=Math.max(0,state.flip-dt/.31);return;}
    const along=vx*leg.dx+vy*leg.dy;
    // At a corner the visitor can also pull directly back along the last strip.
    if(prev && state.position<1 && !state.returning && along<=0 && vx*prev.dx+vy*prev.dy < -30){
      turn(state.index-1,prev.length,true);return;
    }
    const desired=680*(kx*leg.dx+ky*leg.dy);
    const memory=.045+.042*state.index;
    const impulse=(travelX*leg.dx+travelY*leg.dy)/memory;
    const initialSpeed=state.velocity+impulse;
    const retention=Math.exp(-dt/memory);
    // Integrate the decay so a swipe covers the same distance at different
    // event rates. Deeper signs retain more of the previous velocity.
    const next=state.position+desired*dt+(initialSpeed-desired)*memory*(1-retention);
    state.velocity=desired+(initialSpeed-desired)*retention;
    if(next>=leg.length && state.velocity>0){
      state.furthest=Math.max(state.furthest,state.index+1);
      if(state.index===legs.length-1){
        if(state.returning){state.position=leg.length;state.velocity=0;}
        else turn(state.index,leg.length,true);
      }
      else turn(state.index+1,0,false);
    }else if(next<=0 && state.velocity<0){
      if(prev)turn(state.index-1,prev.length,true);
      else if(state.furthest){active=false;onExit();}
      else {state.velocity=0;state.position=0;}
    }else state.position=Math.max(0,Math.min(leg.length,next));
  }
  return {
    board,
    show(on){active=on;host.hidden=!on;reset();},
    frame(now){
      if(!active)return;
      const w=board.clientWidth,h=board.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
      if(!w||!h)return;
      if(board.width!==Math.round(w*dpr)||board.height!==Math.round(h*dpr)){
        board.width=Math.round(w*dpr);board.height=Math.round(h*dpr);
      }
      scale=Math.min(w*.96,h*.94)/1000;
      const dt=Math.max(.001,Math.min(.04,(now-lastTime)/1000));lastTime=now;
      if(state.started)advance(dt);
      ctx.setTransform(board.width/w,0,0,board.height/h,0,0);
      draw(ctx,w,h,state);
    }
  };
}
