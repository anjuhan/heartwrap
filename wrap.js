'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const board=$('#preview'),ctx=board.getContext('2d'),modal=$('#zoom');
const presets=[['하늘','#C7E8FF'],['분홍','#FFD5E6'],['라일락','#E4D6FF'],['민트','#C9F2E4'],['버터','#FFEDB3'],['흰색','#FFFFFF']];
const classic={layout:'offset',size:202,gap:98,tilt:9,color:presets[0][1],texture:'dots',heart:true,bow:true,star:true,stroke:true,x:0,y:0};
const defaults={...classic,layout:'diagonal',size:210,gap:12,tilt:-23,position:'center',mainSize:425,opacity:44,blue:'#649ffa',pink:'#ff94c4',count:0,loop:false,fade:false,fadeColor:'#ffffff'};
let opt={...defaults},raf=0,msgTimer;
const icons=[['heart','하트'],['bow','리본'],['star','별']];
function notify(txt){$('#toast').textContent=txt;$('#toast').classList.add('show');clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('#toast').classList.remove('show'),2400)}
function surface(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
function update(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;render()})}
for(const [id,title,min,max,unit] of [['size','배경 그림 크기',80,380,'px'],['gap','간격',-15,240,'px'],['tilt','기울기',-50,50,'°'],['mainSize','메인 크기',150,640,'px'],['opacity','배경 농도',0,100,'%']]){
 $(['mainSize','opacity'].includes(id)?'#heroRanges':'#ranges').insertAdjacentHTML('beforeend','<label>'+title+'<output for="'+id+'"></output><input type="range" aria-label="'+title+'" id="'+id+'" min="'+min+'" max="'+max+'" data-unit="'+unit+'"></label>');
 const input=$('#'+id);input.oninput=()=>{opt[id]=+input.value;sync();update()}
}
for(const [name,value] of presets)$('#colors').insertAdjacentHTML('beforeend','<button aria-label="'+name+'" title="'+name+'" data-value="'+value+'" style="background:'+value+'"></button>');
$('#colors').insertAdjacentHTML('beforeend','<label class="custom" title="직접 선택"><input type="color" aria-label="직접 선택"></label>');
$('.custom input').oninput=e=>{opt.color=e.target.value.toUpperCase();sync();update()};
for(const [k,key] of [['layout','layout'],['position','position'],['textures','texture'],['colors','color']]){
 $$('#'+k+' button').forEach(b=>b.onclick=()=>{const next=b.dataset.value;
  if(key==='position'){
   if(next==='none'&&opt.position!=='none')opt.opacity=100;
   if(next!=='none'&&opt.position==='none'&&opt.opacity===100)opt.opacity=defaults.opacity;
   align()
  }
  if(key==='layout'&&next!==opt.layout){
   if(next==='diagonal'||opt.layout==='diagonal'){
    const style=next==='diagonal'?defaults:classic;
    for(const name of ['size','gap','tilt'])opt[name]=style[name]
   }
   opt.x=opt.y=0;
  }
  opt[key]=next;sync();update()})
}
for(const [id,title] of icons){
 $('#decor').insertAdjacentHTML('beforeend','<button id="deco-'+id+'" title="'+title+'" aria-label="'+title+'"><svg><use href="#'+id+'"/></svg></button>');
 $('#deco-'+id).onclick=()=>{opt[id]=!opt[id];sync();update()}
}
$('#stroke').onclick=()=>{opt.stroke=!opt.stroke;sync();makeSprite();update()};
for(const id of ['loop','fade'])$('#'+id).onclick=()=>{opt[id]=!opt[id];sync();update()};
function sync(){
 syncControls();
 for(const id of ['loop','fade'])$('#'+id).setAttribute('aria-pressed',opt[id]);
 $('#mainSize').disabled=opt.position==='none';
 $('.hint').lastChild.nodeValue=opt.position==='none'?'드래그로 위치 조절':'메인과 배경을 따로 드래그';
 for(const i of $$('input[type=range]')){
 i.value=i.id==='zoomOne'?(chosen()?.zoom??100):opt[i.id];i.style.setProperty('--p',((+i.value-i.min)/(i.max-i.min)*100)+'%');
 i.previousElementSibling.textContent=i.value+i.dataset.unit;
 }
 for(const [k,key] of [['layout','layout'],['position','position'],['textures','texture'],['colors','color']])for(const b of $$('#'+k+' button'))b.setAttribute('aria-pressed',b.dataset.value===opt[key]);
 for(const [id] of icons)$('#deco-'+id).setAttribute('aria-pressed',opt[id]);
 $('#stroke').setAttribute('aria-checked',opt.stroke);
 $('.custom input').value=opt.color;
 $('.custom').style.outline=presets.some(p=>p[1]===opt.color)?'':'2px solid #8854bd';
 $('.custom').style.outlineOffset='2px';
}
$('#resetBtn').onclick=()=>{opt={...defaults};align();for(const it of items)it.zoom=100;sync();makeSprite();update();notify('그림은 그대로 두고 설정을 초기화했어요')};
function fit(c,img,w,h){let k=Math.min(w/img.width,h/img.height);c.drawImage(img,(c.canvas.width-img.width*k)/2,(c.canvas.height-img.height*k)/2,img.width*k,img.height*k)}
const items=[];
let active=0,loading=false,mode='add';
const chosen=()=>items[active];
const basicItem=asset=>({asset,dx:0,dy:0,zoom:100});
function align(){
 for(const item of items)Object.assign(item,{dx:0,dy:0});
}
function highlight(){
 $$('#tray button').forEach((b,i)=>b.setAttribute('aria-pressed',i===active));
 sync();
}
function tray(){
 const tray=$('#tray');tray.replaceChildren();
 items.forEach(({asset},i)=>{
  const b=document.createElement('button'), t=surface(340,210);
  b.title=asset.name;b.setAttribute('aria-label','그림 '+(i+1)+' 선택');
  const c=t.getContext('2d');c.imageSmoothingQuality='high';fit(c,asset.art,320,196);
  const num=document.createElement('span');num.textContent=i+1;
  b.append(t,num);b.onclick=()=>{active=i;highlight()};tray.append(b)
 });
 $('#total').textContent=items.length+'장';
 $('#tip').textContent='투명 PNG를 여러 장 선택할 수 있어요';
 if(items.some(i=>!i.asset.sample)){
  const b=document.createElement('button');b.id='sample';b.textContent='선택한 그림을 기본 샘플로 교체';
  b.onclick=()=>importFiles([null],'replace');$('#tip').replaceChildren(b)
 }
 highlight();update();
}
async function decode(file){
 if(file&&!/^image\/(png|webp|jpeg)$/i.test(file.type))throw Error('unsupported');
 const img=new Image(),url=file?URL.createObjectURL(file):'pair.png';
 try{
  img.src=url;await img.decode();
  const scale=Math.min(1,2160/Math.max(img.naturalWidth,img.naturalHeight));
  const w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale));
  const buf=surface(w,h);let g=buf.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,w,h);
  const raw=g.getImageData(0,0,w,h).data;
  let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0,n=y*w*4+3;x<w;x++,n+=4)if(raw[n]>10){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  if(x1<0)throw Error('transparent');
  const aw=x1-x0+1,ah=y1-y0+1,k=680/Math.max(aw,ah);
  const art=surface(Math.max(1,Math.round(aw*k)),Math.max(1,Math.round(ah*k)));g=art.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(buf,x0,y0,aw,ah,0,0,art.width,art.height);
  buf.width=buf.height=1;
  return {art,sample:!file,name:file?file.name.replace(/\.[^.]*$/,'').slice(0,48):'HeartWrap'}
 }finally{if(file)URL.revokeObjectURL(url)}
}
async function importFiles(files,action='add'){
 if(loading||!files.length)return;
 loading=true;
 const index=active,added=[];
 sync();
 try{
  for(const file of files){
   try{added.push(basicItem(await decode(file)))}catch{}
  }
  if(!added.length){notify('그림이 보이는 PNG, JPG, WebP를 골라 주세요');return}
  if(action==='replace'&&items.length){
   items[index].asset=added[0].asset;active=index
  }else{
   if(items.length===1&&items[0].asset.sample)items.pop();
   active=items.length;items.push(...added);align();
  }
  makeSprite();tray();
  if(added.length<files.length)notify('열 수 없는 그림 '+(files.length-added.length)+'장을 제외했어요')
 }finally{loading=false;sync()}
}
function makeSprite(){
 for(const {asset} of items){
  if(asset.outline===opt.stroke)continue;
  const {art}=asset,pad=40,sprite=surface(art.width+pad*2,art.height+pad*2),c=sprite.getContext('2d');
  if(opt.stroke){
   const mask=surface(sprite.width,sprite.height),m=mask.getContext('2d');
   for(let i=0;i<40;i++){const a=Math.PI*2*i/40;m.drawImage(art,pad+21*Math.cos(a),pad+21*Math.sin(a))}
   m.globalCompositeOperation='source-in';m.fillStyle='white';m.fillRect(0,0,mask.width,mask.height);
   c.save();c.shadowColor='#65509d36';c.shadowBlur=5;c.shadowOffsetY=8;c.drawImage(mask,0,0);c.restore();mask.width=1
  }
  c.drawImage(art,pad,pad);asset.sprite=sprite;asset.outline=opt.stroke;
 }
}
function pick(action){
 if(loading)return;
 mode=action;$('#file').multiple=action==='add';$('#file').click()
}
$('#choose').onclick=()=>pick('add');
$('#replace').onclick=()=>pick('replace');
$('#file').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';importFiles(files,mode)};
$('#clone').onclick=()=>{
 items.splice(active+1,0,basicItem(chosen().asset));active++;align();tray()
};
$('#remove').onclick=()=>{
 if(items.length===1)return;
 items.splice(active,1);active=Math.min(items.length-1,active);align();tray()
};
$('#align').onclick=()=>{align();opt.mainSize=defaults.mainSize;for(const it of items)it.zoom=100;sync();update()};
$('#zoomOne').oninput=e=>{chosen().zoom=+e.target.value;sync();update()};
$('#swap').onclick=()=>{[opt.blue,opt.pink]=[opt.pink,opt.blue];opt.loop=true;sync();update()};
for(const id of ['blue','pink','fadeColor']){
 const change=color=>applyPaint(id,color);
 if(id==='fadeColor'){
  $('#fadeWhite').onclick=()=>change(defaults.fadeColor);
  $('#fadeMatch').onclick=()=>change(opt.color);
 }
 $('#'+id).oninput=e=>change(e.target.value);
 const hex=$('#'+id+'Hex');
 hex.onchange=()=>{const value=hex.value.trim().replace(/^#/,'');if(/^[\da-f]{6}$/i.test(value))change('#'+value);else{notify('색상 코드는 여섯 자리로 입력해 주세요');sync()}};
 hex.onkeydown=e=>{if(e.key==='Enter')hex.blur()};
}
$('#minus').onclick=()=>{opt.count=Math.max(0,opt.count-1);opt.loop=true;sync();update()};
$('#plus').onclick=()=>{opt.count=Math.min(12,opt.count+1);opt.loop=true;sync();update()};
function syncControls(){
 for(const row of $$('[data-palette]')){
  const value=opt[row.dataset.palette].toUpperCase();
  for(const b of row.querySelectorAll('.tone'))b.setAttribute('aria-pressed',b.dataset.hex===value);
  row.querySelector('.custom').classList.toggle('chosen',!row.querySelector('[aria-pressed="true"]'))
 }
 for(const id of ['blue','pink','fadeColor']){
  $('#'+id).value=opt[id];$('#'+id+'Hex').value=opt[id].toUpperCase();
  document.documentElement.style.setProperty('--'+id+'Line',opt[id])
 }
 $('#loops').textContent=opt.count?opt.count+'개':'자동';
 $('#minus').disabled=opt.count===0;$('#plus').disabled=opt.count===12;
 $('#zoomOne').disabled=!chosen()||opt.position==='none';
 for(const id of ['replace','clone','remove','align'])$('#'+id).disabled=loading||!items.length||(id==='remove'&&items.length===1);
 $('#choose').disabled=loading;
}
function patternSprite(i,j){
 const n=items.length;
 return items[((i+j)%n+n)%n].asset.sprite
}
function paper(){
 ctx.fillStyle=opt.color;ctx.fillRect(0,0,1500,500);
 if(opt.texture==='plain')return;
 const rgb=opt.color.match(/\w\w/g).map(n=>parseInt(n,16)),light=rgb.every(n=>n>235);
 if(opt.texture==='check'){
 ctx.fillStyle=light?'#a99acf28':'#ffffff4d';
 for(let x=-36+opt.x%72;x<1500;x+=72)ctx.fillRect(x-36,0,36,500);
 for(let y=-36+opt.y%72;y<500;y+=72)ctx.fillRect(0,y-36,1500,36)
 }else{
 ctx.fillStyle=light?'#b699db63':'#ffffffbc';ctx.beginPath();
 for(let y=-48+opt.y%48;y<540;y+=48)for(let x=-48+opt.x%48;x<1548;x+=48){
 ctx.moveTo(x+3.2,y);ctx.arc(x,y,3.2,0,Math.PI*2);ctx.moveTo(x+27.2,y+24);ctx.arc(x+24,y+24,3.2,0,Math.PI*2)
 }ctx.fill()
 }
}
const heart=new Path2D('M0 17 C-4 13 -21 3 -20 -7 C-19 -19 -7 -20 0 -11 C7 -20 20 -19 20 -7 C21 3 4 13 0 17Z');
const star=new Path2D('M-3 -16 Q0 -22 3 -16 L7 -8 16 -6 Q22 -5 18 0 L11 6 12 15 Q13 21 7 18 L0 14 -8 18 Q-14 21 -13 15 L-11 6 -18 0 Q-22 -5 -16 -6 L-7 -8Z');
const ribbon=new Path2D('M-4 1Q-9 11 -18 12L-12 15 -12 21Q-2 16 0 4Q2 16 12 21L12 15 18 12Q9 11 4 1Z M0 -4C-18 -19 -22 -17 -22 -4S-20 9 0 1C20 9 22 9 22 -4S18 -19 0 -4Z');
const shine=new Path2D('M0 -12 Q1 -2 9 0 Q1 2 0 12 Q-1 2 -9 0 Q-1 -2 0 -12');
function confetti(type,x,y,sz,angle,alt){
 if(!opt[type])return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(sz/40,sz/40);ctx.lineJoin='round';ctx.lineCap='round';
 let p=type==='heart'?heart:type==='star'?star:ribbon;
 const color=type==='star'?'#ffdc77':type==='heart'?'#ff91b2':alt?'#aca4fa':'#ffa5c8';
 ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.stroke(p);
 ctx.fillStyle=color;ctx.fill(p);
 ctx.strokeStyle=type==='star'?'#ecaa51':alt&&type==='bow'?'#8377d6':'#e5709c';ctx.lineWidth=1.6;ctx.stroke(p);
 if(type==='bow'){
 ctx.stroke(new Path2D('M-11 -6L0 -2L11 -6'));ctx.beginPath();ctx.roundRect(-5,-7,10,11,3);ctx.fill();ctx.stroke()
 }else{
 ctx.strokeStyle='white';ctx.lineWidth=3.1;ctx.stroke(new Path2D(type==='heart'?'M-14 -6Q-14 -10 -10 -11':'M-4 -6L-1 -12'))
 }
 ctx.restore()
}
function glint(x,y,k){if(!opt.star)return;ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.fillStyle='#fff';ctx.fill(shine);ctx.restore()}
const clamp=(n,l,r)=>Math.min(r,Math.max(l,n));
function wrapping(){
 const {size:s,tilt,gap,layout}=opt, dx=s+gap,dy=s*.85+gap*.8;
 const motifs=['heart','bow','star','bow','heart','star'];
 const period=6*items.length;
 const shift=layout==='offset'?dx/2:0,unit=Math.min(dx/300,dy/250);
 for(let j=-Math.ceil(500/dy)-period-1;j<500/dy+period+2;j++){
 let y=250+(j-.5)*dy+opt.y%(dy*period);
 if(y < -dy || y>500+dy)continue;
 for(let i=-Math.ceil(1500/dx)-period-1;i<1500/dx+period+2;i++){
 const x=750+dx*i+(j%2?shift:0)+opt.x%(period*dx);
 if(x< -dx||x>1500+dx)continue;
 const flip=(i+j)%2?-1:1, ix=((i+j*2)%6+6)%6;
 const ax=x+dx/2;
 confetti(motifs[ix],ax,y-flip*dy*.095,(ix%2?49:42)*unit,flip*.24,ix===3);
 glint(ax-19*unit,y+flip*dy*.13,unit*1.1);glint(ax+2*unit,y+flip*dy*.18,.62*unit);
 if(gap>35)confetti(motifs[(ix+2)%6],x+dx*(layout==='grid'?.41:.25),y+dy*.5,27*unit,-flip*.22,ix%2);
 if(opt.heart&&gap>40)confetti('heart',x-dx*.31,y-dy*.38,20*unit,-.37);
 glint(x+dx*.33,y-dy*.33,.95*unit);
 glint(x-dx*.32,y+dy*.35,.76*unit)
 }}
 ctx.imageSmoothingQuality='high';
 for(let j=-Math.ceil(500/dy)-period-1;j<500/dy+period+2;j++){
 const y=250+(j-.5)*dy+opt.y%(dy*period);
 if(y< -dy||y>500+dy)continue;
 for(let i=-Math.ceil(1500/dx)-period-1;i<1500/dx+period+2;i++){
 const x=750+dx*i+(j%2?shift:0)+opt.x%(period*dx);
 if(x< -dx||x>1500+dx)continue;
 ctx.save();ctx.translate(x,y);ctx.rotate(((i+j)%2?1:-1)*tilt*Math.PI/180);
 const sprite=patternSprite(i,j);let k=s/680;ctx.drawImage(sprite,-sprite.width*k/2,-sprite.height*k/2,sprite.width*k,sprite.height*k);ctx.restore()
 }}
}
function diagonal(){
 const {size:s,gap,tilt}=opt,a=tilt*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
 const w=Math.max(...items.map(it=>it.asset.art.width))*s/680,h=Math.max(...items.map(it=>it.asset.art.height))*s/680,dx=Math.max(w,.62*s)+gap,dy=Math.max(h*.94,.55*s)+gap*.82;
 const vx=opt.x*ca+opt.y*sa,vy=-opt.x*sa+opt.y*ca;
 const period=6*items.length;const ox=(vx+3*dx)%(period*dx),oy=(vy+3*dy)%(period*dy);
 const hx=Math.abs(ca)*750+Math.abs(sa)*250+s*.65,hy=Math.abs(sa)*750+Math.abs(ca)*250+s*.65;
 const unit=Math.min(1.3,s/205),k=s/680;
 ctx.save();ctx.translate(750,250);ctx.rotate(a);
 for(let j=Math.floor((-hy-oy)/dy);j<=Math.ceil((hy-oy)/dy);j++){
  const shift=ox+Math.abs(j%2)*dx*.5;
  for(let i=Math.floor((-hx-shift)/dx);i<=Math.ceil((hx-shift)/dx);i++){
   const x=shift+i*dx,y=oy+j*dy,sprite=patternSprite(i,j);
   ctx.drawImage(sprite,x-sprite.width*k/2,y-sprite.height*k/2,sprite.width*k,sprite.height*k);
   const motif=['heart','bow','star','bow','heart','star'][((i+2*j)%6+6)%6];
   confetti(motif,x+dx*.5,y+dy*.14,Math.min(34*unit,Math.max(0,gap+23*unit)),.24,j%2===0);
   glint(x+dx*.27,y+dy*.41,unit*.85)
  }
 }
 ctx.restore()
}
function bottomDots(){
 ctx.save();
 const g=ctx.createLinearGradient(0,320,0,500);
 const color=opt.fadeColor;
 g.addColorStop(0,color+'00');g.addColorStop(.45,color+'6a');g.addColorStop(1,color);
 ctx.fillStyle=g;ctx.fillRect(0,320,1500,180);
 ctx.fillStyle=color;ctx.beginPath();
 for(let j=0;j<20;j++)for(let i=-1;i<126;i++){
  let r=(j+.5)*.41,x=i*12+(j%2)*6,y=310+j*10;
  ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2)
 }
 ctx.fill();ctx.restore()
}
function boxes(){
 const n=items.length,cols=n<=5?n:Math.ceil(Math.sqrt(3*n)),rows=Math.ceil(n/cols);
 const preferred=opt.position==='center'?1410:1160;
 const bottom=opt.loop&&n>=3;
 const cellW=preferred/cols,cellH=(bottom?355:460)/rows;
 const scaleFactor=opt.mainSize/defaults.mainSize;
 const natural=items.map(({asset})=>{
  const {art}=asset;
  const k=n===1?Math.min(opt.mainSize/art.height,890/art.width):
   Math.min(cellH*.92/art.height,cellW*.91/art.width)*scaleFactor;
  return {w:art.width*k,h:art.height*k,k}
 });
 const stride=Math.min(cellW,Math.max(...natural.map(i=>i.w))*1.09);
 const height=Math.min(cellH,Math.max(...natural.map(i=>i.h))*1.08);
 return items.map((it,i)=>{
  const {w,h,k}=natural[i],row=Math.floor(i/cols),len=Math.min(cols,n-row*cols);
  const half=(len-1)*stride/2+(n===1?w/2:stride*.48);
  const middle={left:Math.max(330,half+34),right:Math.min(1170,1466-half),center:750,none:750}[opt.position];
  const cx=middle+(i%cols-(len-1)/2)*stride,cy=(bottom?193:250)+(row-(rows-1)/2)*height;
  const z=it.zoom/100;
  const x=clamp(cx+it.dx,w*z*.18,1500-w*z*.18),y=clamp(cy+it.dy,h*z*.18,500-h*z*.18);
  return {x,y,cx,cy,w:w*z,h:h*z,scale:k*z,index:i,sprite:it.asset.sprite}
 })
}
function heartBand(list){
 ctx.save();
 function stroke(path,col,width){
  ctx.strokeStyle='white';ctx.lineWidth=width+6;ctx.stroke(path);
  ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(path)
 }
 function curve(x,span,y,mirror){
  const s=Math.min(y>=400?.61:1,span/340);
  ctx.save();ctx.translate(x,y);ctx.scale(mirror?-s:s,s);
  const half=span/s/2;
  const first=new Path2D(),second=new Path2D();
  first.moveTo(-half-14,39);first.bezierCurveTo(-half*.58,82,142,1,83,-89);first.bezierCurveTo(58,-124,3,-109,0,-55);
  second.moveTo(half+14,39);second.bezierCurveTo(half*.52,36,-131,12,-84,-88);second.bezierCurveTo(-56,-139,0,-105,0,-55);
  ctx.lineCap='round';
  stroke(first,opt.pink,17);stroke(second,opt.blue,17);ctx.restore()
 }
 const centers=list.map(m=>m.y);
 let y=list.length===1?clamp(centers[0]+40,170,370):290;
 let spaces=[[0,1500]];
 if(list.length){
  const l=clamp(Math.min(...list.map(m=>m.x-m.w*.32)),0,1500),r=clamp(Math.max(...list.map(m=>m.x+m.w*.32)),0,1500);
  spaces=[[0,l],[r,1500-r]].filter(g=>g[1]>105);
  if(list.length>=3||!spaces.length||list.length>1&&spaces.reduce((n,s)=>n+s[1],0)<455){
   spaces=[[0,1500]];y=438;
  }
 }
 let count=opt.count||((spaces.length===1&&list.length>1)?Math.min(6,list.length+1):spaces.length);
 if(count===1&&spaces.length===2)spaces=[spaces[0][1]>=spaces[1][1]?spaces[0]:spaces[1]];
 const leftN=spaces.length===1?count:clamp(Math.round(count*spaces[0][1]/(spaces[0][1]+spaces[1][1])),1,count-1);
 spaces.forEach(([start,width],side)=>{
  const amount=side===0?leftN:count-leftN;
  const span=width/amount;
  for(let i=0;i<amount;i++)curve(start+(i+.5)*span,span,y,(i+side)%2===1)
 })
 ctx.restore()
}
function mainArt(m){
 const {x,y,scale:k,sprite}=m;
 ctx.save();ctx.translate(x,y);
 ctx.shadowColor='#48396944';ctx.shadowOffsetY=7;ctx.shadowBlur=12;
 ctx.drawImage(sprite,-sprite.width*k/2,-sprite.height*k/2,sprite.width*k,sprite.height*k);
 ctx.restore()
}
function render(){
 paper();if(!items.length)return;
 ctx.imageSmoothingQuality='high';
 if(opt.opacity){
  if(opt.layout==='diagonal')diagonal();else wrapping()
 }
 if(opt.opacity<100){
  ctx.save();ctx.globalAlpha=1-opt.opacity/100;
  ctx.fillStyle='white';ctx.fillRect(0,0,1500,500)
  ctx.restore()
 }
 if(opt.fade)bottomDots();
 const list=opt.position==='none'?[]:boxes();
 if(opt.loop)heartBand(list);
 list.forEach(mainArt)
}
let drag=null;
board.onpointerdown=e=>{
 if(!e.isPrimary||!items.length)return;
 const r=board.getBoundingClientRect(),px=(e.clientX-r.left)*1500/r.width,py=(e.clientY-r.top)*500/r.height;
 const hit=opt.position==='none'?null:boxes().reverse().find(m=>{
  const u=Math.floor((px-m.x)/m.scale+m.sprite.width/2),v=Math.floor((py-m.y)/m.scale+m.sprite.height/2);
  if(u<0||u>=m.sprite.width||v<0||v>=m.sprite.height)return false;
  return m.sprite.getContext('2d').getImageData(u,v,1,1).data[3]>50
 });
 if(hit){active=hit.index;highlight()}
 board.setPointerCapture(e.pointerId);
 drag={item:hit?chosen():null,x:e.clientX,y:e.clientY,ox:hit?hit.x-hit.cx:opt.x,oy:hit?hit.y-hit.cy:opt.y}
};
board.onpointermove=e=>{
 if(!drag||!board.hasPointerCapture(e.pointerId))return;
 const k=1500/board.clientWidth,x=drag.ox+(e.clientX-drag.x)*k,y=drag.oy+(e.clientY-drag.y)*k;
 if(drag.item){drag.item.dx=x;drag.item.dy=y}
 else{opt.x=x;opt.y=y}
 update()
};
board.onlostpointercapture=()=>drag=null;
board.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return;e.preventDefault();
 const main=e.shiftKey&&opt.position!=='none'&&chosen(),obj=main||opt;
 obj[main?'dx':'x']+=({ArrowLeft:-5,ArrowRight:5}[e.key]||0);
 obj[main?'dy':'y']+=({ArrowUp:-5,ArrowDown:5}[e.key]||0);update()
};
$('.expand').onclick=()=>{render();$('#big').src=board.toDataURL('image/png');modal.showModal()};
$('#dismiss').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
document.ondragover=e=>{e.preventDefault();document.body.classList.add('dragging')};
document.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('dragging')};
document.ondrop=e=>{e.preventDefault();document.body.classList.remove('dragging');importFiles(Array.from(e.dataTransfer.files))};
document.onpaste=e=>{importFiles(Array.from(e.clipboardData.files))};

$('#saveBtn').onclick=e=>{
 if(!items.length||loading){e.preventDefault();notify('그림을 먼저 불러와 주세요');return}
 render();
 const link=e.currentTarget;
 const data=atob(board.toDataURL('image/png').split(',')[1]),bytes=new Uint8Array(data.length);
 for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
 const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));link.href=url;
 setTimeout(()=>URL.revokeObjectURL(url),60000);
 link.download=(items.length===1?items[0].asset.name:'HeartWrap-'+items.length)+'-'+opt.position+'-header.png';
 notify('저장이 안 되면 크게 보기에서 그림을 길게 눌러 주세요')
};
$('#saveBtn').onkeydown=e=>{if(e.key===' '){e.preventDefault();e.currentTarget.click()}};
// Sample a snapshot so that a moving finger never repositions the artwork.
const colorNames={color:'배경',blue:'리본 1',pink:'리본 2',fadeColor:'페이드'};
const ribbonTones=[['하늘','#649FFA'],['분홍','#FF94C4'],['라일락','#B397F0'],['민트','#51CDB6'],['버터','#FFC967'],['흰색','#FFFFFF']];
function applyPaint(id,color){
 opt[id]=color.toUpperCase();
 if(id==='fadeColor')opt.fade=true;
 if(id==='blue'||id==='pink')opt.loop=true;
 sync();update()
}
for(const row of $$('[data-palette]')){
 const id=row.dataset.palette;
 for(const [name,hex] of id==='fadeColor'?presets:ribbonTones){
  const b=document.createElement('button');
  b.className='tone';b.dataset.hex=hex;b.style.background=hex;
  b.title=name+' '+hex;b.setAttribute('aria-label',colorNames[id]+' '+name);
  b.onclick=()=>applyPaint(id,hex);row.append(b)
 }
 const custom=document.createElement('label');
 custom.htmlFor=id;custom.title=colorNames[id]+' 직접 선택';custom.className='custom';
 const drop=document.createElement('button');drop.dataset.pick=id;
 row.append(custom,drop)
}
const eye=$('#eyedrop'),sample=$('#sampleCanvas'),sampleCtx=sample.getContext('2d',{willReadFrequently:true});
const zoomCtx=$('#loupe').getContext('2d'),cursor=$('#cross'),useColor=$('#applyColor');
let eyeTarget,point,selected;
function readout(hex){
 $('#pickedHex').textContent=hex||'투명';
 $('.readout i').style.background=hex||'transparent';
 selected=hex;useColor.disabled=!hex
}
function sampleAt(x,y){
 x=clamp(Math.floor(x),0,sample.width-1);y=clamp(Math.floor(y),0,sample.height-1);
 point={x,y};
 cursor.hidden=false;cursor.style.left=(x+.5)*100/sample.width+'%';cursor.style.top=(y+.5)*100/sample.height+'%';
 const rgba=sampleCtx.getImageData(x,y,1,1).data;
 const hex=rgba[3]?'#'+[...rgba.slice(0,3)].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase():null;
 readout(hex);
 $('#eyeHint').textContent=hex?'색을 확인한 뒤 적용해 주세요.':'투명한 부분이에요. 색이 있는 곳을 눌러 주세요.';
 zoomCtx.clearRect(0,0,99,99);zoomCtx.imageSmoothingEnabled=false;
 zoomCtx.drawImage(sample,x-4,y-4,9,9,0,0,99,99);
 zoomCtx.strokeStyle='black';zoomCtx.lineWidth=4;zoomCtx.strokeRect(43.5,43.5,12,12);
 zoomCtx.strokeStyle='white';zoomCtx.lineWidth=2;zoomCtx.strokeRect(43.5,43.5,12,12)
}
function sampleSource(img,button){
 for(const b of $$('#samples button'))b.setAttribute('aria-pressed',b===button);
 sample.width=img.width;sample.height=img.height;sampleCtx.drawImage(img,0,0);
 cursor.hidden=true;point=null;zoomCtx.clearRect(0,0,99,99);
 readout(opt[eyeTarget]);useColor.disabled=true;
 $('#eyeHint').textContent='원하는 색을 누르거나 드래그해 보세요.'
}
function openPicker(id){
 if(loading||!items.length){notify('그림을 먼저 불러와 주세요');return}
 render();eyeTarget=id;$('#eyeTitle').textContent=colorNames[id]+' 스포이트';
 const tabs=$('#samples');tabs.replaceChildren();
 [board,...items.map(it=>it.asset.art)].forEach((img,i)=>{
  const b=document.createElement('button');b.textContent=i?'그림 '+i:'헤더';
  b.onclick=()=>sampleSource(img,b);tabs.append(b)
 });
 sampleSource(board,tabs.firstElementChild);eye.showModal();tabs.scrollLeft=0
}
for(const b of $$('[data-pick]')){
 const id=b.dataset.pick;
 b.title=colorNames[id]+' 스포이트';b.setAttribute('aria-label',b.title);
 b.innerHTML='<svg class="icon" aria-hidden="true"><use href="#pipette"/></svg>';
 b.onclick=()=>openPicker(id)
}
function atPointer(e){
 const r=sample.getBoundingClientRect();
 sampleAt((e.clientX-r.left)*sample.width/r.width,(e.clientY-r.top)*sample.height/r.height)
}
sample.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 sample.setPointerCapture(e.pointerId);atPointer(e)
};
sample.onpointermove=e=>{if(sample.hasPointerCapture(e.pointerId))atPointer(e)};
sample.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();const p=point||{x:sample.width/2,y:sample.height/2};
 sampleAt(p.x+({ArrowLeft:-1,ArrowRight:1}[e.key]||0),p.y+({ArrowUp:-1,ArrowDown:1}[e.key]||0))
};
useColor.onclick=()=>{if(selected){applyPaint(eyeTarget,selected);eye.close()}};
$('#eyeClose').onclick=()=>eye.close();
eye.onclick=e=>{if(e.target===eye&&e.clientX!==undefined){
 const r=eye.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)eye.close()
}};
eye.onclose=()=>{$('#samples').replaceChildren();sample.width=1;sample.height=1};

sync();importFiles([null]);
