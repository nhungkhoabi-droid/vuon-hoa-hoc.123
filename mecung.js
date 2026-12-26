const $=s=>document.querySelector(s);
// Tọa độ trên tranh 1344 x 896. S: vạch đầu, Z: đích, X/Y/W: ngõ cụt
const N={S:[325,338],A:[420,338],T:[750,250],F:[668,418],G:[1018,487],J:[1018,402],Z:[1112,402],B:[338,485],C:[170,578],D:[500,548],E:[876,724],X:[150,655],Y:[1100,556],W:[815,250]};
// Mỗi đoạn đường: hai đầu và các góc rẽ ở giữa
const ROADS=[['S','A'],
 ['A','T',[420,250]],
 ['A','B',[517,338],[517,412],[338,412]],
 ['B','C',[170,485]],
 ['B','D',[338,548]],
 ['C','X',[150,578]],
 ['C','E',[280,578],[280,713],[576,713],[576,802],[876,802]],
 ['D','F',[590,548],[590,418]],
 ['D','E',[500,632],[686,632],[686,724]],
 ['T','F',[750,338],[668,338]],
 ['F','G',[752,418],[752,538],[926,538],[926,487]],
 ['G','J'],
 ['J','Z'],
 ['G','E',[1173,487],[1173,626],[1096,626],[1096,774],[1054,774],[1054,710],[876,710]],
 ['E','Y',[876,626],[1018,626],[1018,556]],
 ['J','W',[826,402],[826,325],[920,325],[920,250]]];
const GATES=['A','T','F','G','J','B','C','D','E'];
let at,passed,busy,me,ask=0,list=[],n=0,check;
const svg=(tag,a)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in a)e.setAttribute(k,a[k]);return e};
const exits=()=>ROADS.filter(r=>r[0]===at||r[1]===at).map(r=>{
 const [a,b,...mid]=r,pts=[N[a],...mid,N[b]];
 return a===at?{to:b,pts}:{to:a,pts:pts.reverse()};
});
const place=([x,y])=>{me.setAttribute('transform',`translate(${x},${y})`)};
function follow([x,y]){
 const w=$('#khung'),k=w.scrollWidth/1344;
 w.scrollTo({left:x*k-w.clientWidth/2,behavior:'smooth'});
}
function draw(){
 const g=$('#diem');g.innerHTML='';
 for(const k of GATES)if(!passed.has(k)){
  const t=svg('text',{x:N[k][0],y:N[k][1]+12,'text-anchor':'middle','font-size':34});t.textContent='❓';g.append(t);
 }
 for(const e of exits())g.append(svg('circle',{cx:N[e.to][0],cy:N[e.to][1],r:30,class:'toi'}));
}
function walk(e){
 busy=true;$('#diem').innerHTML='';
 const len=e.pts.slice(1).map((p,i)=>Math.hypot(p[0]-e.pts[i][0],p[1]-e.pts[i][1])),total=len.reduce((a,b)=>a+b,0);
 let t0;const id=ask;
 const step=t=>{
  if(id!==ask)return;
  t0??=t;let d=Math.min(total,(t-t0)*.45),i=0;const end=d>=total;
  while(i<len.length-1&&d>len[i])d-=len[i++];
  const k=len[i]?d/len[i]:1,a=e.pts[i],b=e.pts[i+1],p=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
  place(p);
  if(!end)return requestAnimationFrame(step);
  at=e.to;follow(p);arrive();
 };
 requestAnimationFrame(step);
}
function arrive(){
 if(at==='Z'){$('#mcmsg').textContent='🎉 Em đã về đích!';$('#lai').hidden=false;return}
 if(GATES.includes(at)&&!passed.has(at))return question();
 busy=false;draw();
 $('#mcmsg').textContent='XYW'.includes(at)?'Ngõ cụt rồi, em quay lại nhé.':'Chạm vào vòng tròn vàng để đi tiếp.';
}
function question(){
 const q=list[n++%list.length],id=ask;
 $('#mch').textContent=q.text;
 const box=$('#mcchon');box.innerHTML='';$('#hoi').hidden=false;
 const make=(label,get,b=document.createElement('button'))=>{
  if(label)b.textContent=label;
  b.onclick=async()=>{
   const o=get();if(!o)return;
   box.querySelectorAll('button').forEach(x=>x.disabled=true);
   let k;
   try{k=await check(q,o)}catch(e){console.error(e);box.querySelectorAll('button').forEach(x=>x.disabled=false);return alert('Chưa gửi được, em kiểm tra mạng.')}
   if(id!==ask)return;
   $('#hoi').hidden=true;busy=false;
   if(k.right){passed.add(at);draw();$('#mcmsg').textContent='Đúng rồi! Em đi tiếp nhé.'}
   else{reset();$('#mcmsg').textContent=`Sai rồi, đáp án là ${k.a}. Em quay về vạch đầu.`}
  };
  box.append(b);
 };
 if(q.opts.length)[...q.opts].sort(()=>Math.random()-.5).forEach(o=>make(o,()=>o));
 else{
  const inp=document.createElement('input');inp.placeholder='Nhập đáp án';box.append(inp);
  make('Trả lời',()=>inp.value.trim());
 }
}
function reset(){
 ask++;at='S';passed=new Set();busy=false;
 $('#hoi').hidden=true;$('#lai').hidden=true;
 place(N.S);draw();follow(N.S);
 $('#mcmsg').textContent='Chạm vào vòng tròn vàng để đi.';
}
export async function meCung(av,todayQs,chk){
 check=chk;$('#cung').onclick=null;$('#hoi').hidden=true;
 $('#mcmsg').textContent='Đang tải câu hỏi...';
 list=(await todayQs()).sort(()=>Math.random()-.5);n=0;
 me=$('#toi');me.innerHTML='';
 if(av)me.append(svg('image',{href:av+'.webp',x:-32,y:-72,width:64,height:86}));
 else{const t=svg('text',{y:14,'text-anchor':'middle','font-size':46});t.textContent='🏃';me.append(t)}
 $('#cung').onclick=ev=>{
  if(busy)return;
  const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform($('#cung').getScreenCTM().inverse());
  const e=exits().find(e=>Math.hypot(p.x-N[e.to][0],p.y-N[e.to][1])<60);
  if(e)walk(e);
 };
 $('#lai').onclick=reset;
 reset();
 if(!list.length){busy=true;$('#diem').innerHTML='';$('#mcmsg').textContent='Thầy cô chưa soạn câu hỏi hôm nay. Em quay lại sau nhé.'}
}
