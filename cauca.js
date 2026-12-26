const $=s=>document.querySelector(s);
const bg=new Image();bg.src='bien.webp';
const COL=['#ff8a2a','#ffd23f','#ff5a8a','#8ee04e'];
let run=0;
export async function cauCa(todayQs,check){
 const id=++run,cv=$('#ho'),g=cv.getContext('2d'),info=$('#ccq');
 cv.onpointerdown=null;info.textContent='Đang tải câu hỏi...';
 const W=cv.clientWidth,H=cv.clientHeight,d=devicePixelRatio||1;
 cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
 const all=(await todayQs()).filter(q=>q.opts.length).sort(()=>Math.random()-.5).slice(0,10);
 if(id!==run)return;
 if(!all.length){info.textContent='Thầy cô chưa soạn câu hỏi hôm nay. Em quay lại sau nhé.';return}
 let n=0,score=0,cur,fish=[],hook=null,busy=false,note='',last=performance.now();
 function next(){
  cur=all[n++];hook=null;busy=false;
  if(!cur){fish=[];info.textContent=`${note} Hết lượt! Em câu đúng ${score}/${all.length} con.`;return}
  info.textContent=`${note} Câu ${n}/${all.length}: ${cur.text}`;
  const top=80,lane=(H-top-40)/cur.opts.length;
  fish=[...cur.opts].sort(()=>Math.random()-.5).map((t,i)=>({t,x:Math.random()*W,y:top+lane*(i+.5),v:(35+Math.random()*30)*(i%2?-1:1),c:COL[i]}));
 }
 // Chia đáp án dài thành nhiều dòng cho vừa thẻ
 function wrap(t){
  const out=[''];
  for(const w of t.split(' ')){const k=out.length-1,s=(out[k]+' '+w).trim();if(g.measureText(s).width>140&&out[k])out.push(w);else out[k]=s}
  return out;
 }
 function drawFish(f){
  const s=Math.sign(f.v);g.save();g.translate(f.x,f.y);g.scale(s,1);
  g.fillStyle=f.c;g.beginPath();g.ellipse(0,0,38,21,0,0,7);g.moveTo(-32,0);g.lineTo(-58,-19);g.lineTo(-58,19);g.fill();
  g.fillStyle='#fff';g.beginPath();g.arc(21,-5,7,0,7);g.fill();g.fillStyle='#123';g.beginPath();g.arc(23,-5,3.5,0,7);g.fill();g.restore();
  g.font='bold 15px system-ui';const lines=wrap(f.t),w=Math.max(...lines.map(l=>g.measureText(l).width))+14;
  g.fillStyle='#fffffff0';g.fillRect(f.x-w/2,f.y+18,w,lines.length*17+6);
  g.fillStyle='#08324a';lines.forEach((l,i)=>g.fillText(l,f.x,f.y+30+i*17));
 }
 async function caught(f){
  try{
   const k=await check(cur,f.t);if(id!==run)return;
   if(k.right){score++;note='🎣 Đúng rồi!'}else note=`Chưa đúng, đáp án câu trước là ${k.a}.`;
   next();
  }catch(e){console.error(e);hook=null;busy=false;info.textContent='Chưa gửi được, em kiểm tra mạng rồi câu lại.'}
 }
 function loop(t){
  if(id!==run||$('#cauca').hidden)return;
  const dt=Math.min((t-last)/1000||0,.05);last=t;
  const k=Math.max(W/bg.width,H/bg.height)||0;
  if(k)g.drawImage(bg,(W-bg.width*k)/2,(H-bg.height*k)/2,bg.width*k,bg.height*k);
  g.textAlign='center';g.textBaseline='middle';
  let tip=[W/2,45];
  if(hook){
   const f=hook.f;
   if(hook.p<1){hook.p=Math.min(1,hook.p+dt*2.5);tip=[W/2+(f.x-W/2)*hook.p,45+(f.y-45)*hook.p]}
   else{
    f.y-=260*dt;f.x+=(W/2-f.x)*dt*4;tip=[f.x,f.y];
    if(f.y<60&&!hook.done){hook.done=true;caught(f)}
    if(hook.done)f.y=60;
   }
  }
  for(const f of fish){
   if(!busy){f.x+=f.v*dt;if(f.x>W+80)f.x=-80;if(f.x<-80)f.x=W+80}
   drawFish(f);
  }
  g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(W/2,8);g.lineTo(...tip);g.stroke();
  g.font='30px system-ui';g.fillText('🚤',W/2,20);g.fillText('🪝',tip[0],tip[1]+8);
  requestAnimationFrame(loop);
 }
 cv.onpointerdown=e=>{
  if(busy)return;
  const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const f=fish.find(f=>Math.abs(x-f.x)<65&&y-f.y>-30&&y-f.y<65);
  if(f){busy=true;hook={f,p:0}}
 };
 next();requestAnimationFrame(loop);
}
