// Coordinates are relative to the door width. Its two verticals stay upright
// when the silhouette is mirrored across the scene. Side names describe
// placement: a door on the right opens left, toward the scene.
export function paintDoor(ctx,x,y,width,side='right'){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(side==='right'?-width:width,width);
  ctx.fillStyle='#dc4945';
  ctx.beginPath();
  ctx.moveTo(-.5,-.87);ctx.lineTo(.5,-1.1);
  ctx.lineTo(.5,.87);ctx.lineTo(-.5,1.1);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#dc927c';
  ctx.beginPath();
  ctx.moveTo(-.5,.52);ctx.lineTo(.5,.87);ctx.lineTo(-.5,1.1);
  ctx.closePath();ctx.fill();
  ctx.restore();
}

export function renderDoorLink(link,side){
  link.dataset.side=side;
  const canvas=link.querySelector('canvas'),ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  paintDoor(ctx,canvas.width/2,canvas.height/2,canvas.width*.84,side);
}
