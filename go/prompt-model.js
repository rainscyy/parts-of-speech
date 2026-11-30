// A local, inspectable composition study. This is not an LLM or a trace of hidden reasoning.
export const fragments=[
 {tags:'water calm',text:'water carries a small disturbance outward',translated:'水面 波纹 慢慢散开'},
 {tags:'water direction',text:'a current bends around what it cannot move',translated:'流动 转向 穿过 留下痕迹'},
 {tags:'calm quiet',text:'a pause leaves room for the next movement',translated:'停顿 空间 呼吸 安静'},
 {tags:'quiet light',text:'less noise makes the smallest signal visible',translated:'微光 信号 逐渐清晰'},
 {tags:'direction path',text:'one turn opens a different way through',translated:'方向 路径 分支 回退'},
 {tags:'path memory',text:'the earlier path remains beside the new one',translated:'过去 此刻 另一种可能'},
 {tags:'fast chaos',text:'an impulse spreads faster than its source',translated:'加速 碰撞 扩散 动量'},
 {tags:'chaos color',text:'colour breaks the field into competing directions',translated:'色彩 爆发 强度 边界'},
 {tags:'memory body',text:'a trace can remain after the body has gone',translated:'身体 消失 痕迹 记忆'},
 {tags:'body gentle',text:'a softer movement changes what it touches',translated:'柔软 触碰 缓慢 靠近'},
 {tags:'light color',text:'a blurred edge becomes a place to cross',translated:'光线 模糊 边缘 穿越'},
 {tags:'language path',text:'characters gather and become a possible sentence',translated:'字符 语言 组合 下一步'},
 {tags:'quiet language',text:'entre las palabras queda un espacio para volver',translated:'between words there is room to return'},
 {tags:'water gentle',text:'le mouvement continue dans les petites vagues',translated:'movement continues in the little waves'},
 {tags:'memory direction',text:'回到先前的位置，试着走向另一边',translated:'return to an earlier point and try another direction'},
 {tags:'language color',text:'let the instruction change what comes next',translated:'让指令改变接下来会发生什么'}
];
export function hashText(text){let h=2166136261;for(const c of text){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function random(seed){let s=seed||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
export function interpret(text){
 const tags=[];
 const rules={water:/water|swim|river|wave|ocean|水|浪|游/i,quiet:/quiet|silence|noise|安静|噪|静/i,calm:/calm|slow|pause|breathe|慢|停|呼吸/i,chaos:/crazy|chaos|wild|burst|explode|疯|爆/i,fast:/fast|quick|speed|快|加速/i,memory:/memory|remember|past|return|记忆|过去|回/i,body:/body|human|touch|身体|触/i,gentle:/soft|gentle|love|柔|温柔|爱/i,color:/colour|color|bright|色彩|颜色/i,light:/light|glow|光/i,direction:/direction|turn|reverse|left|right|方向|转|左|右/i};
 for(const [tag,pattern] of Object.entries(rules))if(pattern.test(text))tags.push(tag);
 if(!tags.length)tags.push('language','path');
 const heading=/\bleft\b|向左|往左|左边/i.test(text)?Math.PI:/\bup\b|向上|往上|上方/i.test(text)?-Math.PI/2:/\bdown\b|向下|往下|下方/i.test(text)?Math.PI/2:/\breverse\b|\bback\b|反向|回退/i.test(text)?Math.PI:.15;
 return {tags,heading,energy:tags.includes('fast')||tags.includes('chaos')?1:tags.includes('quiet')||tags.includes('calm')?.22:.55};
}
export const defaultSteering=()=>({tone:{value:.34,strength:.75},pace:{value:.5,strength:.7},surprise:{value:.25,strength:.6},lock:''});
export function composeFragments(instruction,controls,seed=0){
 const rand=random(hashText(instruction)+seed*31),info=interpret(instruction+' '+controls.lock);
 const ranked=fragments.map((f,id)=>({id,score:info.tags.filter(t=>f.tags.includes(t)).length+rand()*.35})).sort((a,b)=>b.score-a.score);
 const tone=Math.round(controls.tone.value*3),sentences=[],sources=[];
 const quiet=['It moves without asking for more room','A soft edge gives way','Nothing needs to happen all at once','The smallest change is enough'];
 const wonder=['For a moment, the distance seems to fold','An impossible doorway opens inside the pause','The next letter holds a small weather system','Something unfamiliar begins to shimmer'];
 const wild=['The edges split and rush outward','Another pulse interrupts the first','Everything tilts toward a new collision','The signal breaks loose'];
 for(let i=0;i<12;i++){
  const unexpected=rand()<controls.surprise.value*controls.surprise.strength;
  const id=unexpected?Math.floor(rand()*fragments.length):ranked[i%4].id;
  let sentence=fragments[id].text;const styled=rand()<controls.tone.strength;
  if(styled&&tone!==1){const lead=(tone===0?quiet:tone===2?wonder:wild)[i%4];sentence=lead+'; '+sentence;}
  if(controls.lock&&i%3===0)sentence='Around “'+controls.lock+'”, '+sentence[0].toLowerCase()+sentence.slice(1);
  if(controls.pace.value>.68&&rand()<controls.pace.strength){sentence=sentence.replaceAll('; ','. ').replaceAll(' and ','. ');const words=sentence.split(' ');if(words.length>13)sentence=words.slice(0,13).join(' ');}
  if(controls.pace.value<.32&&rand()<controls.pace.strength)sentence+=', leaving time to notice how one movement becomes another';
  sentence=sentence[0].toUpperCase()+sentence.slice(1)+(/[.!?。]$/.test(sentence)?'':'.');sentences.push(sentence);sources.push(id);
 }
 return {text:sentences.join(' '),sentences,sources,selected:ranked.slice(0,4).map(f=>f.id)};
}
const initial=()=>({x:.22,y:.48,angle:0,energy:.5,phase:0,stage:'ready',source:-1,text:'',links:[],token:'',controls:defaultSteering()});
function plan(instruction,start,branchIndex,controls){
 const info=interpret(instruction);
 const composition=composeFragments(instruction,controls,branchIndex),selected=composition.selected;
 const chunks=composition.sentences.flatMap((text,i)=>(text+(i<11?' ':'')).split(/(?<=\s)|(?=\s)/).filter(Boolean).map(word=>({word,source:composition.sources[i]})));
 const words=chunks.map(c=>c.word);
 const frames=[];let prev={...start},text=start.text;
 for(let i=0;i<132;i++){
   const stage=i<20?'gathering':i<116?'assembling':'settling',source=chunks[Math.min(chunks.length-1,Math.floor(Math.max(0,i-20)/96*chunks.length))].source;
   const targetAngle=info.heading+Math.sin(i*.065+branchIndex)*.85;
   const angle=prev.angle+Math.atan2(Math.sin(targetAngle-prev.angle),Math.cos(targetAngle-prev.angle))*.13;
   const speed=.0035+info.energy*.004;
   let x=prev.x+Math.cos(angle)*speed,y=prev.y+Math.sin(angle)*speed;
   if(x>.84||x<.13)x=prev.x-Math.cos(angle)*speed;
   if(y>.81||y<.2)y=prev.y-Math.sin(angle)*speed;
   let token='';
   if(i>=20&&i<116){const a=Math.floor((i-20)/96*words.length),b=Math.floor((i-19)/96*words.length);token=words.slice(a,b).join('');text+=token;}
   const links=selected.slice(0,Math.min(4,1+Math.floor(i/5)));
   const f={x,y,angle,energy:info.energy,phase:start.phase+(i+1)*.075,stage,source,text,token,links,controls:structuredClone(controls)};frames.push(f);prev=f;
 }
 return frames;
}
export function createPromptTimeline(){
 const branches=[];let current=-1,playing=false,fraction=0;
 const model={branches,get current(){return current;},get playing(){return playing;},get branch(){return branches[current]||null;},get frame(){return this.branch?.frames[this.branch.cursor]||initial();},get cursor(){return this.branch?.cursor||0;},get head(){return this.branch?.head||0;}};
 model.submit=(raw,options={})=>{
  const instruction=String(raw).trim().slice(0,400);if(!instruction)return false;
  const old=model.branch,prefix=old?old.frames.slice(0,old.cursor+1):[initial()];
  const controls=structuredClone(options.controls||old?.controls||defaultSteering());
  const start={...prefix.at(-1),text:prefix.at(-1).text+(prefix.at(-1).text?' ':'')};
  const branch={id:branches.length+1,instruction,controls,reason:options.reason||'instruction',parent:old?.id||null,forkAt:old?.cursor||0,frames:[...prefix,...plan(instruction,start,branches.length,controls)],cursor:prefix.length-1,head:prefix.length-1};
  branches.push(branch);current=branches.length-1;playing=true;fraction=0;return true;
 };
 model.seek=n=>{if(!model.branch)return;playing=false;fraction=0;model.branch.cursor=Math.max(0,Math.min(model.head,Math.round(n)));};
 model.choose=n=>{if(!branches[n])return;current=n;playing=false;fraction=0;};
 model.toggle=()=>{if(!model.branch)return;if(model.branch.cursor===model.branch.frames.length-1)model.seek(0);playing=!playing;};
 model.pause=()=>{playing=false;};
 model.tick=dt=>{
  if(!playing||!model.branch)return;
  fraction+=Math.min(dt,.15)*13;
  while(fraction>=1){
   fraction--;const b=model.branch;
   if(b.cursor>=b.frames.length-1){playing=false;fraction=0;break;}
   b.cursor++;b.head=Math.max(b.head,b.cursor);
  }
 };
 return model;
}
