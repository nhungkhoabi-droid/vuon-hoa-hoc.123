const $=s=>document.querySelector(s);
let run=0;
export async function ranSan(todayQs,check){
 const id=++run,cv=$('#san'),g=cv.getContext('2d'),info=$('#rq'),list=$('#rda'),stat=$('#rd');
 cv.onpointerdown=cv.onpointermove=window.onkeydown=null;
 list.textContent='';stat.textContent='';info.textContent='Đang tải câu hỏi...';
 const W=cv.clientWidth,H=cv.clientHeight,d=devicePixelRatio||1;
 cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
 const all=(await todayQs()).filter(q=>q.opts.length).sort(()=>Math.random()-.5).slice(0,10);
 if(id!==run)return;
 if(!all.length){info.textContent='Thầy cô chưa soạn câu hỏi hôm nay. Em quay lại sau nhé.';return}
 const mod=(v,m)=>(v%m+m)%m,GAP=11;
 // Tọa độ đầu rắn không cuộn lại, chỉ cuộn khi vẽ để thân không bị đứt
 let x=W/2,y=H-60,a=-Math.PI/2,len=8,score=0,right=0,n=0,cur,apples=[],target=null,wait=true,trail=[],last=performance.now();
 for(let i=0;i<80;i++)trail.push([x,y+i*3]);
 const dots=Array.from({length:40},()=>[Math.random()*W,Math.random()*H,1+Math.random()*2]);
 const show=note=>stat.textContent=`${note} Điểm: ${score} · Dài: ${len}`;
 function next(){
  cur=all[n++];target=null;
  if(!cur){apples=[];wait=true;info.textContent=`Hết lượt! Em đúng ${right}/${all.length} câu.`;list.textContent='';return}
  info.textContent=`Câu ${n}/${all.length}: ${cur.text}`;list.innerHTML='';apples=[];
  const hx=mod(x,W),hy=mod(y,H);
  [...cur.opts].sort(()=>Math.random()-.5).forEach((t,i)=>{
   const k='ABCD'[i],p=document.createElement('span');p.textContent=`${k}. ${t}`;list.append(p);
   let ax,ay,tries=0;
   do{ax=30+Math.random()*(W-60);ay=30+Math.random()*(H-60)}
   while(++tries<200&&(Math.hypot(ax-hx,ay-hy)<120||apples.some(o=>Math.hypot(ax-o.x,ay-o.y)<80)));
   apples.push({t,k,x:ax,y:ay});
  });
  wait=false;
 }
 async function eat(o){
  wait=true;apples=apples.filter(v=>v!==o);
  try{
   const k=await check(cur,o.t);if(id!==run)return;
   if(k.right){right++;score+=10;len+=4;show('🔥 Đúng! Rắn dài thêm.')}
   else{score=Math.max(0,score-5);len=Math.max(4,len-3);show(`💥 Sai, đáp án là ${k.a}.`)}
   next();
  }catch(e){console.error(e);apples.push(o);o.x=mod(x+W/2,W);wait=false;show('Chưa gửi được, kiểm tra mạng.')}
 }
 const circle=(cx,cy,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(cx,cy,r,0,7);g.fill()};
 function body(){
  const pts=[];let need=0,px=trail[0][0],py=trail[0][1];
  for(const [qx,qy] of trail){
   need+=Math.hypot(qx-px,qy-py);px=qx;py=qy;
   if(need>=GAP||!pts.length){pts.push([qx,qy]);need=0}
   if(pts.length>=len)break;
  }
  return pts;
 }
 function loop(t){
  if(id!==run||$('#ran').hidden)return;
  const dt=Math.min((t-last)/1000||0,.04);last=t;
  if(!wait){
   if(target){
    let diff=Math.atan2(target[1]-mod(y,H),target[0]-mod(x,W))-a;
    diff=Math.atan2(Math.sin(diff),Math.cos(diff));
    a+=Math.max(-4*dt,Math.min(4*dt,diff));
    if(Math.hypot(target[0]-mod(x,W),target[1]-mod(y,H))<25)target=null;
   }
   x+=Math.cos(a)*105*dt;y+=Math.sin(a)*105*dt;
   trail.unshift([x,y]);if(trail.length>1500)trail.pop();
   const o=apples.find(o=>Math.hypot(o.x-mod(x,W),o.y-mod(y,H))<30);
   if(o)eat(o);
  }
  g.fillStyle='#110d12';g.fillRect(0,0,W,H);
  for(const [dx,dy,r] of dots)circle(dx,dy,r,'#ffffff22');
  g.textAlign='center';g.textBaseline='middle';
  for(const o of apples){
   g.shadowColor='#ffb020';g.shadowBlur=18;circle(o.x,o.y,19,'#e3232c');g.shadowBlur=0;
   circle(o.x-7,o.y-7,4,'#ffffff99');g.fillStyle='#3fb33f';g.beginPath();g.ellipse(o.x+7,o.y-21,9,5,-.6,0,7);g.fill();
   g.fillStyle='#fff';g.font='bold 20px system-ui';g.fillText(o.k,o.x,o.y+1);
  }
  const pts=body();
  for(let i=pts.length-1;i>0;i--){
   const r=14-6*i/pts.length;
   circle(mod(pts[i][0],W),mod(pts[i][1],H),r,i%2?'#4cbb3c':'#2f8f2c');
  }
  g.save();g.translate(mod(x,W),mod(y,H));g.rotate(a);
  g.shadowColor='#7dff5a';g.shadowBlur=16;circle(0,0,17,'#57c944');g.shadowBlur=0;
  for(const s of[-7,7]){circle(6,s,6,'#fff');circle(8,s,3,'#111')}
  g.strokeStyle='#ff5a8a';g.lineWidth=3;g.beginPath();g.moveTo(16,0);g.lineTo(26,0);g.lineTo(31,-4);g.moveTo(26,0);g.lineTo(31,4);g.stroke();
  g.restore();
  requestAnimationFrame(loop);
 }
 const aim=e=>{const r=cv.getBoundingClientRect();target=[e.clientX-r.left,e.clientY-r.top]};
 cv.onpointerdown=aim;cv.onpointermove=e=>{if(e.buttons||e.pointerType==='touch')aim(e)};
 window.onkeydown=e=>{
  const k={ArrowRight:0,ArrowDown:Math.PI/2,ArrowLeft:Math.PI,ArrowUp:-Math.PI/2}[e.key];
  if(k!==undefined&&!$('#ran').hidden){e.preventDefault();target=null;a=k}
 };
 show('Chạm hoặc kéo để lái rắn.');next();requestAnimationFrame(loop);
}
