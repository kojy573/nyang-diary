(()=>{
const viewer=document.querySelector('#game-content');
const pane=document.createElement('div');pane.className='merge-pane';pane.innerHTML=`
<div class="merge-toolbar"><strong>수박게임</strong><span>같은 과일을 합쳐 수박을 만들어 보세요.</span></div>
<div class="merge-content"><div class="merge-board"><canvas id="merge-canvas" tabindex="0" aria-label="수박게임 게임. 좌우 방향키로 이동, 스페이스 또는 Enter로 떨어뜨리세요."></canvas><div class="merge-overlay" hidden><strong id="merge-result">잠깐 쉬는 중</strong><p id="merge-result-detail"></p><button class="btn primary" id="merge-overlay-action">계속하기</button></div></div>
<aside class="merge-info"><div class="merge-card"><span class="merge-label">다음 과일</span><img id="merge-next" alt="다음에 떨어뜨릴 과일"></div><div class="merge-card score-card"><span class="merge-label">현재 점수</span><strong id="merge-score" aria-live="polite">0</strong><div class="merge-best">최고 점수 <span id="merge-best">0</span></div></div><div class="merge-instructions merge-instruction-memo">마우스로 위치를 정하고<br>클릭하면 떨어져요.<br><br>키보드도 가능해요.<br>← → 이동 · Space 떨어뜨리기</div><button class="btn" id="merge-restart">다시 시작</button></aside></div>
<div class="merge-bottom"><div class="merge-evolution" aria-label="과일 합체 순서"></div></div>`;viewer.append(pane);
const canvas=document.getElementById('merge-canvas'),ctx=canvas.getContext('2d');
const radii=[18,25,34,45,59,76,96,120];
const colors=['#ed999a','#a9d78d','#ffdd7e','#fff9ee','#92b27c','#f4b4ca','#f4a9c1','#dfbc91'];
const names=['체리','딸기','자두','귤','사과','배','멜론','수박'];
const iconURLs=names.map((_,i)=>'assets/f'+i+'.png');
const cats=iconURLs.map(src=>{const im=new Image();im.onload=()=>{try{const surface=document.createElement('canvas');surface.width=im.naturalWidth;surface.height=im.naturalHeight;const g=surface.getContext('2d');g.drawImage(im,0,0);const pixels=g.getImageData(0,0,surface.width,surface.height).data;let left=surface.width,top=surface.height,right=0,bottom=0;for(let y=0;y<surface.height;y++){for(let x=0;x<surface.width;x++){if(pixels[(y*surface.width+x)*4+3]>20){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}}}if(right>left&&bottom>top)im.spriteBounds={x:left,y:top,w:right-left+1,h:bottom-top+1};}catch{}};im.src=src;return im});
const evo=pane.querySelector('.merge-evolution');cats.forEach((im,i)=>{const node=document.createElement('img');node.src=im.src;node.alt=names[i];node.title=names[i];evo.append(node)});
const W=720,H=660,L=50,R=670,FLOOR=620,LIMIT=145;
let balls=[],effects=[],score=0,best=0,aim=W/2,current=0,nextType=0,active=false,paused=false,over=false,cooldown=0,worldTime=0,overflowTime=0,last=0,acc=0,keyboardDir=0,confirming=false;
try{best=Number(localStorage.getItem('nyang-merge-best'))||0}catch{}
function randomType(){return Math.floor(Math.random()*4)}
function updateScore(){document.getElementById('merge-score').textContent=score;best=Math.max(best,score);document.getElementById('merge-best').textContent=best;try{localStorage.setItem('nyang-merge-best',String(best))}catch{}}
function nextImage(){document.getElementById('merge-next').src=cats[nextType].src;document.getElementById('merge-next').alt=names[nextType]}
const overlay=pane.querySelector('.merge-overlay'),action=document.getElementById('merge-overlay-action');
function showOverlay(){overlay.hidden=!(over||paused);document.getElementById('merge-result').textContent=over?'이번 수확을 마쳤어요!':'잠깐 쉬는 중';document.getElementById('merge-result-detail').textContent=over?`이번 점수는 ${score}점이에요. 다시 모아 볼까요?`:'과일들이 기다리고 있어요.';action.textContent=over?'다시 시작':'계속하기';}
function resetGame(){balls=[];effects=[];score=0;current=randomType();nextType=randomType();aim=W/2;paused=false;over=false;cooldown=0;worldTime=0;overflowTime=0;acc=0;keyboardDir=0;confirming=false;nextImage();updateScore();showOverlay();}
function drop(){if(!active||paused||over||cooldown>0)return;document.dispatchEvent(new Event('desk-drop'));const r=radii[current];balls.push({x:Math.max(L+r,Math.min(R-r,aim)),y:72,r,vx:0,vy:0,level:current,angle:(Math.random()-.5)*.18,omega:(Math.random()-.5)*.7,born:worldTime});current=nextType;nextType=randomType();cooldown=.55;nextImage();}
function merge(a,b){const level=a.level+1,r=radii[level];balls.push({x:Math.max(L+r,Math.min(R-r,(a.x+b.x)/2)),y:Math.min(FLOOR-r,(a.y+b.y)/2),r,level,angle:((a.angle||0)+(b.angle||0))*.5,omega:((a.omega||0)+(b.omega||0))*.35+(a.vx-b.vx)*.002,vx:(a.vx+b.vx)*.3,vy:Math.min(0,(a.vy+b.vy)*.25)-55,born:worldTime});score+=2**level;updateScore();document.dispatchEvent(new CustomEvent('nyang-merge',{detail:{level}}));effects.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,r,life:.45});}
function boundary(b,nx,ny,dt){
const invMass=1/(b.r*b.r),invI=2/(b.r**4),normal=b.vx*nx+b.vy*ny;
const jn=normal<0?-(1+(Math.abs(normal)>30?.14:0))*normal/invMass:0;
b.vx+=jn*nx*invMass;b.vy+=jn*ny*invMass;
const tx=-ny,ty=nx,slip=b.vx*tx+b.vy*ty-b.omega*b.r;
const cap=.24*(jn+650*dt/invMass);
const jt=Math.max(-cap,Math.min(cap,-slip/(invMass+b.r*b.r*invI)));
b.vx+=jt*tx*invMass;b.vy+=jt*ty*invMass;b.omega-=b.r*jt*invI;
}
function step(dt){worldTime+=dt;cooldown=Math.max(0,cooldown-dt);aim=Math.max(L+radii[current],Math.min(R-radii[current],aim+keyboardDir*310*dt));
for(const b of balls){b.angle??=0;b.omega??=0;b.vy+=650*dt;b.vx*=.997;b.omega*=Math.exp(-.25*dt);b.omega=Math.max(-4,Math.min(4,b.omega));b.angle=(b.angle+b.omega*dt)%(Math.PI*2);b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x-b.r<L){b.x=L+b.r;boundary(b,1,0,dt)}if(b.x+b.r>R){b.x=R-b.r;boundary(b,-1,0,dt)}if(b.y+b.r>FLOOR){b.y=FLOOR-b.r;boundary(b,0,-1,dt);b.vx*=.98;b.omega*=.98;if(Math.abs(b.vx)<.3&&Math.abs(b.omega)<.015){b.vx=0;b.omega=0}}}

const removed=new Set();for(let pass=0;pass<6;pass++){for(let i=0;i<balls.length;i++){const a=balls[i];if(removed.has(a))continue;for(let j=i+1;j<balls.length;j++){const b=balls[j];if(removed.has(b))continue;let dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy),sum=a.r+b.r;if(dist>sum)continue;if(a.level===b.level&&a.level<radii.length-1){removed.add(a);removed.add(b);merge(a,b);break}if(dist<.001){dx=.01;dy=.01;dist=Math.hypot(dx,dy)}const nx=dx/dist,ny=dy/dist,invA=1/(a.r*a.r),invB=1/(b.r*b.r),weight=invA+invB,push=(sum-dist)*.9;a.x-=nx*push*invA/weight;a.y-=ny*push*invA/weight;b.x+=nx*push*invB/weight;b.y+=ny*push*invB/weight;const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(relative<0){const impulse=-relative*1.05/weight;a.vx-=impulse*nx*invA;a.vy-=impulse*ny*invA;b.vx+=impulse*nx*invB;b.vy+=impulse*ny*invB;
// Tangential contact friction transfers motion into rotation.
const tx=-ny,ty=nx,invIA=2/(a.r**4),invIB=2/(b.r**4);
const tangent=(b.vx-a.vx)*tx+(b.vy-a.vy)*ty-a.omega*a.r-b.omega*b.r;
const frictionLimit=impulse*.22;
const jt=Math.max(-frictionLimit,Math.min(frictionLimit,-tangent/(weight+a.r*a.r*invIA+b.r*b.r*invIB)));
a.vx-=jt*tx*invA;a.vy-=jt*ty*invA;b.vx+=jt*tx*invB;b.vy+=jt*ty*invB;
a.omega-=a.r*jt*invIA;b.omega-=b.r*jt*invIB;
}}}balls=balls.filter(b=>!removed.has(b));for(const b of balls){b.x=Math.max(L+b.r,Math.min(R-b.r,b.x));b.y=Math.min(FLOOR-b.r,b.y)}}
effects=effects.filter(e=>(e.life-=dt)>0);const unsafe=balls.some(b=>worldTime-b.born>2&&b.y-b.r<LIMIT);overflowTime=unsafe?overflowTime+dt:0;if(overflowTime>1.8){over=true;keyboardDir=0;showOverlay()}}
let scale=1,offsetX=0,offsetY=0;
function resize(){const box=canvas.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr));scale=Math.min(box.width/W,box.height/H);offsetX=(box.width-W*scale)/2;offsetY=(box.height-H*scale)/2;ctx.setTransform(dpr,0,0,dpr,0,0);}
function drawCat(level,x,y,r,alpha=1,angle=0){ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(angle);x=0;y=0;if(cats[level].complete&&cats[level].naturalWidth){const im=cats[level],b=im.spriteBounds||{x:0,y:0,w:im.naturalWidth,h:im.naturalHeight};const fit=2*r/Math.max(b.w,b.h);const width=b.w*fit,height=b.h*fit;ctx.drawImage(im,b.x,b.y,b.w,b.h,x-width/2,y-height/2,width,height);}else{ctx.fillStyle=colors[level];ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}ctx.restore()}
function draw(){const box=canvas.getBoundingClientRect();ctx.clearRect(0,0,box.width,box.height);ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(scale,scale);
ctx.imageSmoothingEnabled=false;ctx.fillStyle='#fff';ctx.fillRect(L,LIMIT,R-L,FLOOR-LIMIT);ctx.fillStyle='#000';for(let y=FLOOR+4;y<FLOOR+16;y+=4)for(let x=L-6+((y/4)%2)*2;x<R+6;x+=4)ctx.fillRect(x,y,2,2);ctx.strokeStyle='#000';ctx.lineWidth=6;ctx.lineJoin='miter';ctx.beginPath();ctx.moveTo(L-3,LIMIT);ctx.lineTo(L-3,FLOOR+3);ctx.lineTo(R+3,FLOOR+3);ctx.lineTo(R+3,LIMIT);ctx.stroke();
ctx.setLineDash([8,8]);ctx.strokeStyle='#000';ctx.lineWidth=overflowTime>0?5:2;ctx.beginPath();ctx.moveTo(L+3,LIMIT);ctx.lineTo(R-3,LIMIT);ctx.stroke();ctx.setLineDash([]);

if(!over){const x=Math.max(L+radii[current],Math.min(R-radii[current],aim));ctx.save();ctx.globalAlpha=.6;ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.setLineDash([4,8]);ctx.beginPath();ctx.moveTo(x,72+radii[current]);ctx.lineTo(x,FLOOR);ctx.stroke();ctx.restore();drawCat(current,x,72,radii[current],cooldown>0?.45:1)}
for(const b of balls)drawCat(b.level,b.x,b.y,b.r,1,b.angle||0);for(const e of effects){ctx.globalAlpha=e.life/.45;ctx.strokeStyle='#000';ctx.lineWidth=4;ctx.setLineDash([6,6]);ctx.beginPath();ctx.arc(e.x,e.y,e.r+(1-e.life/.45)*22,0,Math.PI*2);ctx.stroke()}ctx.restore();}
function frame(ts){const dt=last?Math.min((ts-last)/1000,.05):0;last=ts;if(active&&!paused&&!over&&!document.hidden){acc+=dt;let n=0;while(acc>=1/120&&n++<8){step(1/120);acc-=1/120}}else acc=0;if(active)draw();requestAnimationFrame(frame)}
function point(e){const box=canvas.getBoundingClientRect();aim=Math.max(L+radii[current],Math.min(R-radii[current],(e.clientX-box.left-offsetX)/scale));}
canvas.addEventListener('pointermove',point);canvas.addEventListener('pointerdown',e=>{e.preventDefault();point(e);canvas.focus({preventScroll:true});drop()});
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')keyboardDir=-1;else if(e.key==='ArrowRight')keyboardDir=1;else if(!e.repeat)drop()}});canvas.addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')keyboardDir=0});canvas.addEventListener('blur',()=>keyboardDir=0);
document.getElementById('merge-restart').onclick=()=>{if(score||balls.length){paused=true;showOverlay();document.getElementById('merge-result').textContent='새로 시작할까요?';document.getElementById('merge-result-detail').textContent='현재 판의 점수와 과일이 초기화돼요.';action.textContent='새로 시작';confirming=true}else resetGame()};action.onclick=()=>{if(over||confirming)resetGame();else{paused=false;showOverlay()}canvas.focus({preventScroll:true})};
document.addEventListener('desk-focus',event=>{
  active=event.detail==='game';
  keyboardDir=0;
  if(active)requestAnimationFrame(()=>{resize();draw()});
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&!over){paused=true;showOverlay();keyboardDir=0}});
new ResizeObserver(()=>{if(active)resize()}).observe(canvas);
resetGame();
requestAnimationFrame(frame);
})();
