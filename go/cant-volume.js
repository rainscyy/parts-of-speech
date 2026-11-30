// A perspective relief. All coordinates are in the mounting plane, with Z
// pointing out of the wall. The membrane and type share the same depth buffer.
import * as T from './cant-three.js';
import {contours} from './cant-glyphs.js';

const TAU=Math.PI*2;
const inks=['#124ff5','#12cba8','#ff5835','#ffe253','#91e2f4','#fff9e3'];
const printPairs=[[0,4,1],[1,5,0],[2,3,5],[4,0,5],[3,1,2]];
export function pigment(id){return inks[printPairs[id%5][0]];}

function printedTexture(id,wall=false){
  const n=320, canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(n,n);
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const colors=printPairs[id%5].map(i=>rgb(inks[i]));
  let seed=711+id;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const grain=random(),offset=(y*n+x)*4,u=x/n,v=y/n;
    const band=v+.19*u+.17*Math.sin(2.5*u+id)-.48;
    const edge=band+(grain-.5)*.18*Math.exp(-Math.abs(band)*3);
    const crescent=Math.hypot(u-.83,v-.28)<.30 && Math.hypot(u-.67,v-.12)>.28;
    const color=colors[crescent?2:edge>0?0:1];
    const grit=(random()-.5)*12+(grain>.985?31:0);
    const charcoal=25+(grain>.989?16+37*random():grit*.34);
    for(let k=0;k<3;k++)img.data[offset+k]=wall?charcoal:color[k]+grit;
    img.data[offset+3]=255;
  }
  ctx.putImageData(img,0,0);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  if(wall){texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(28,28);}
  return texture;
}

function letterGeometry(letter){
  const paths=new T.ShapePath();
  for(const [kind,...args] of contours[letter]){
    if(kind==='M')paths.moveTo(...args);
    if(kind==='L')paths.lineTo(...args);
    if(kind==='Q')paths.quadraticCurveTo(...args);
    if(kind==='C')paths.bezierCurveTo(...args);
    if(kind==='Z')paths.currentPath.closePath();
  }
  const geo=new T.ExtrudeGeometry(paths.toShapes(),{depth:13,bevelEnabled:true,bevelSize:1.2,bevelThickness:1.4,bevelSegments:3,curveSegments:15});
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+30)/60,(uv.getY(i)+30)/60);
  geo.translate(0,0,-6.5);return geo;
}

const slices=144,rings=56,wrap=8;
const directions=Array.from({length:slices},(_,i)=>[Math.cos(i*TAU/slices),Math.sin(i*TAU/slices)]);
function bagGeometry(){
  const count=(rings+wrap+1)*slices,index=[];
  const xyz=new Float32Array(count*3);
  for(let r=0;r<rings+wrap;r++)for(let a=0;a<slices;a++){
    const i=r*slices+a,j=r*slices+(a+1)%slices;
    index.push(i,i+slices,j+slices,i,j+slices,j);
  }
  const g=new T.BufferGeometry();
  g.setIndex(index);g.setAttribute('position',new T.BufferAttribute(xyz,3));
  return g;
}

// Intersect each radial ray with the tangent planes surrounding all letters.
// This preserves a smooth envelope as a previously inner letter moves outside.
function boundary(letters,cx,cy,pad){
  const planes=directions.filter((_,i)=>i%2===0).map(([x,y])=>[x,y,Math.max(...letters.map(p=>(p.x-cx)*x+(-p.y-cy)*y))+pad]);
  return directions.map(([dx,dy])=>{
    let distance=Infinity;
    for(const [x,y,h] of planes){const dot=dx*x+dy*y;if(dot>.01)distance=Math.min(distance,h/dot);}
    return distance;
  });
}
const filmVertex=`
varying vec3 surface;
varying vec3 skinNormal;
void main(){
  skinNormal=normal;
  surface=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
}`;
const filmFragment=`
uniform sampler2D under;
uniform vec2 resolution;
varying vec3 surface;
varying vec3 skinNormal;
float strip(vec3 r,vec3 axis,float width,float length){
  vec3 across=normalize(cross(axis,vec3(.13,1.,.18)));
  vec3 along=cross(axis,across);
  return (1.-smoothstep(width*.28,width,abs(dot(r,across))))*
         (1.-smoothstep(length*.65,length,abs(dot(r,along))))*smoothstep(.4,.7,dot(r,axis));
}
void main(){
  vec3 eye=normalize(cameraPosition-surface);
  vec3 n=normalize(skinNormal);
  if(dot(n,eye)<0.) n=-n;
  vec3 r=reflect(-eye,n);
  float grazing=pow(1.-max(dot(n,eye),0.),2.7);
  vec2 uv=gl_FragCoord.xy/resolution;
  vec2 refraction=(viewMatrix*vec4(n,0.)).xy*(.8+grazing*2.8)*resolution.y/800./resolution;
  vec3 seen=texture2D(under,uv-refraction).rgb;
  float key=strip(r,normalize(vec3(-.28,.46,1.)),.12,.78);
  float ribbon=strip(r,normalize(vec3(.87,.28,.3)),.055,.82);
  float streak=strip(r,normalize(vec3(-.85,-.32,.44)),.038,.92);
  float bounce=smoothstep(.1,.95,r.y)*.038;
  vec3 shine=vec3(.83,.92,1.)*(key*.43+ribbon*.47+bounce+grazing*.14)
            +vec3(1.,.96,.81)*streak*.49;
  gl_FragColor=vec4(seen*.985+shine,1.);
  #include <colorspace_fragment>
}`;

export function createVolume(canvas){
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}
  catch{return null;}
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,1,3500);
  scene.background=new T.Color('#171716');
  const wall=new T.Mesh(new T.PlaneGeometry(3200,3200),new T.MeshStandardMaterial({map:printedTexture(0,true),roughness:1}));
  wall.position.z=-22;wall.receiveShadow=true;scene.add(wall);
  scene.add(new T.HemisphereLight(0xffffff,0xc6b3d8,1.35));
  const key=new T.DirectionalLight(0xfff5dd,2.0);
  key.position.set(-250,380,480);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-410,right:410,top:410,bottom:-410,far:1300});
  key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.48;scene.add(key);
  const fill=new T.DirectionalLight(0xa0dcff,.75);fill.position.set(340,80,100);scene.add(fill);
  const glyphs={G:letterGeometry('G'),O:letterGeometry('O')};
  const letters=Array.from({length:10},(_,i)=>{
    const face=new T.MeshStandardMaterial({map:printedTexture(i),roughness:.62});
    const side=new T.MeshStandardMaterial({color:new T.Color(pigment(i)).multiplyScalar(.42),roughness:.41});
    const item=new T.Mesh(glyphs[i%2?'O':'G'],[face,side]);
    item.castShadow=item.receiveShadow=true;scene.add(item);return item;
  });
  const target=new T.WebGLRenderTarget(1,1);
  target.texture.colorSpace=T.SRGBColorSpace;
  const uniforms={under:{value:target.texture},resolution:{value:new T.Vector2()}};
  const geo=bagGeometry(),film=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,vertexShader:filmVertex,fragmentShader:filmFragment,side:T.DoubleSide,
  }));
  film.frustumCulled=false;film.renderOrder=2;scene.add(film);
  const projection=new T.Vector3();
  let width=0,height=0,pixelRatio=0,lastGeometry='',lastItems=null;
  const restCamera=new T.Vector3(),aim=new T.Vector3(0,6,16);
  function draw(items,w,h,ratio){
    const resized=w!==width||h!==height||ratio!==pixelRatio;
    if(resized){
      width=w;height=h;pixelRatio=ratio;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      renderer.getDrawingBufferSize(uniforms.resolution.value);
      target.setSize(uniforms.resolution.value.x,uniforms.resolution.value.y);
      camera.aspect=w/h;
      const distance=Math.max(690,590/camera.aspect);
      camera.position.set(.39,.21,.896).normalize().multiplyScalar(distance);
      restCamera.copy(camera.position);camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    const signature=items.map(p=>[p.x,p.y,p.z].map(x=>Math.round(x*24)).join(',')).join(';');
    if(!resized && items===lastItems && signature===lastGeometry)return;
    lastGeometry=signature;lastItems=items;
    camera.position.copy(restCamera);camera.updateMatrixWorld();
    // Give a lifted letter room at the edge of a narrow screen.
    let fit=1;
    for(const p of items){
      projection.set(p.x,-p.y,p.z).project(camera);
      const radius=33*h/(Math.tan(camera.fov*Math.PI/360)*camera.position.length());
      fit=Math.max(fit,Math.abs(projection.x)+radius/w,Math.abs(projection.y)+radius/h);
    }
    if(fit>1){
      camera.position.sub(aim).multiplyScalar(fit+.025*(fit-1)).add(aim);
      camera.updateMatrixWorld();
    }
    items.forEach((p,i)=>{
      const m=letters[i];
      m.position.set(p.x,-p.y,p.z);
      m.rotation.set(.09*Math.sin(i*2.3)+(p.y-p.hy)*.0018,.16*Math.cos(i*1.7)+(p.x-p.hx)*.0024,.25*Math.sin(i*3.73));
      projection.copy(m.position).project(camera);
      p.sx=(projection.x+1)*w/2;p.sy=(1-projection.y)*h/2;p.depth=projection.z;
      const distance=camera.position.distanceTo(m.position);
      p.size=56*h/(2*Math.tan(camera.fov*Math.PI/360)*distance);
    });
    const cx=items.reduce((s,p)=>s+p.x,0)/items.length,cy=-items.reduce((s,p)=>s+p.y,0)/items.length;
    const outer=boundary(items,cx,cy,36),attr=geo.attributes.position;
    
    // A continuous rear lip stays close to the wall. The front sheet tents up
    // over each printed face, then dips and creases between the contact points.
    for(let a=0;a<slices;a++){
      const [dx,dy]=directions[a],range=outer[a];
      for(let r=0;r<=rings+wrap;r++){
        const t=Math.min(r/rings,1),side=Math.max((r-rings)/wrap,0);
        const theta=TAU*a/slices;
        const cuff=(1.65*Math.sin(theta*9+.4)+.95*Math.cos(theta*17))*t**5;
        const radius=t*(range+cuff)-side*side*4;
        let x=cx+dx*radius,y=cy+dy*radius;
        let peak=-12,trail=0;
        for(let i=0;i<items.length;i++){
          const p=items[i],px=x-p.x,py=y+p.y,d=Math.hypot(px,py);
          const ang=Math.atan2(py,px);
          const front=p.z+10.9+Math.abs(Math.sin(ang+i)*3);
          const slope=.51+.11*Math.cos(ang*2-i);
          const support=front-slope*Math.max(0,d-25)-2.8*Math.exp(-d*d/65);
          // Rounded maximum keeps membrane normals continuous between letters.
          const diff=Math.abs(peak-support);
          peak=Math.max(peak,support)+Math.max(0,7-diff)**2/28;
          if(d>9&&d<95){
            const angle=ang*5+i*.9+.012*d;
            const fan=Math.pow(.5+.5*Math.cos(angle),9)-.22;
            trail+=fan*Math.exp(-((d-40)**2)/640)*2.25;
          }
        }
        const fluting=(Math.sin(theta*22+4*t)+.5*Math.sin(theta*39-5*t))*2.7*t**4;
        let z=peak+trail+fluting;
        z-=6*t**9;
        if(side){
          x-=side*.52*(cx+dx*radius-(dx*99));y-=side*.52*(cy+dy*radius-(dy*94));
          z=z*(1-side)-14*side+3*Math.sin(side*Math.PI);
        }
        attr.setXYZ(r*slices+a,x,y,z);
      }
    }
    attr.needsUpdate=true;geo.computeVertexNormals();
    film.visible=false;renderer.shadowMap.autoUpdate=true;
    renderer.setRenderTarget(target);renderer.render(scene,camera);
    renderer.shadowMap.autoUpdate=false;film.visible=true;
    renderer.setRenderTarget(null);renderer.render(scene,camera);
  }
  return {draw};
}
