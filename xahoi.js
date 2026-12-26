import{doc,setDoc,updateDoc,addDoc,getDocs,collection,query,where,orderBy,limitToLast,onSnapshot,serverTimestamp}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const $=s=>document.querySelector(s);
const el=(tag,text,fn)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(fn)e.onclick=fn;return e};
const fail=e=>{console.error(e);alert('Chưa thực hiện được, em kiểm tra mạng.')};

// Trò thách đấu: [tên, câu hỏi mẫu, dữ liệu "hỏi|đáp"]
const pairs=s=>s.split(';').map(x=>x.split('|'));
const GAMES={
 nt:['Ký hiệu nguyên tố','Ký hiệu của',pairs('Sodium|Na;Potassium|K;Iron|Fe;Copper|Cu;Silver|Ag;Gold|Au;Calcium|Ca;Magnesium|Mg;Aluminium|Al;Zinc|Zn;Lead|Pb;Tin|Sn;Mercury|Hg;Chlorine|Cl;Sulfur|S;Phosphorus|P;Silicon|Si;Barium|Ba;Manganese|Mn;Fluorine|F')],
 loai:['Phân loại hợp chất','Chất này thuộc loại',pairs('HCl|Acid;H2SO4|Acid;HNO3|Acid;H3PO4|Acid;NaOH|Base;KOH|Base;Ca(OH)2|Base;Fe(OH)3|Base;NaCl|Muối;CaCO3|Muối;CuSO4|Muối;KNO3|Muối;CaO|Oxide;SO2|Oxide;Fe2O3|Oxide;CO2|Oxide')],
 ptk:['Phân tử khối','Phân tử khối của',pairs('H2O|18;CO2|44;NaCl|58,5;H2SO4|98;CaCO3|100;NaOH|40;HCl|36,5;NH3|17;CH4|16;SO2|64;KOH|56;CuSO4|160;HNO3|63;Al2O3|102;C2H5OH|46;C6H12O6|180')]};
const ICONS='😀 😂 🥰 😎 🤔 😢 😡 👍 👏 🙏 💪 🔥 ⭐ 🎉 ❤️ 🧪 ⚗️ 🏆'.split(' ');

export function xaHoi({db,at,col,today,me,info,onGold,show}){
 let P={},F=[],D=[],stops=[],offChat=null,playing=null;
 const pid=()=>me();
 const name=p=>{const x=P[p];return x?.ten?x.ten+(x.n?` (${x.n})`:''):'Bạn chưa cập nhật'};
 const day=d=>d.day===today();
 const over=d=>d.st==='choi'&&((d.fa&&d.fb)||(!day(d)&&'sa'in d&&'sb'in d));
 // Vàng thắng thua, trừ cả vàng đang đặt cược chưa phân định
 const net=()=>D.reduce((t,d)=>{
  const mine=d.a===pid();
  if(over(d)){const x=mine?d.sa:d.sb,y=mine?d.sb:d.sa;return t+(x>y?d.bet:x<y?-d.bet:0)}
  const held=day(d)&&(d.st==='choi'||(d.st==='moi'&&mine));
  return held?t-d.bet:t},0);

 async function loadPeople(){
  const s=await getDocs(col('pub'));P={};s.forEach(d=>P[d.id]=d.data());draw();
 }
 function row(box,p,...btns){
  const r=el('div'),n=el('b',name(p));r.className='nguoi';
  if(P[p]?.av){const i=el('img');i.src=P[p].av+'.webp';i.alt='';r.append(i)}
  r.append(n,...btns);box.append(r);
 }
 const fid=p=>[pid(),p].sort().join('_');
 function drawFriends(){
  const box=$('#dsban');box.innerHTML='';
  for(const f of F){
   const p=f.u.find(x=>x!==pid());
   if(f.ok)row(box,p,el('button','Chat',()=>chat(p)),el('button','Thách đấu',()=>{show('dau');$('#doithu').value=p}));
   else if(f.from!==pid())row(box,p,el('button','Đồng ý kết bạn',()=>updateDoc(at('friends',f.id),{ok:true}).catch(fail)));
   else row(box,p,el('small','Đang chờ bạn đồng ý'));
  }
  if(!F.length)box.append(el('p','Chưa có bạn nào. Chọn bạn cùng lớp ở dưới nhé.'));
  const all=$('#calop');all.innerHTML='';
  for(const p of Object.keys(P).sort((a,b)=>name(a).localeCompare(name(b),'vi'))){
   if(p===pid()||!P[p].ten||F.some(f=>f.u.includes(p)))continue;
   row(all,p,el('button','Kết bạn',()=>setDoc(at('friends',fid(p)),{u:[pid(),p].sort(),from:pid(),ok:false}).catch(fail)));
  }
 }
 function chat(p){
  offChat?.();show('chat');$('#chatten').textContent=name(p);
  const box=$('#tin');box.innerHTML='';
  const msgs=col('friends',fid(p),'msgs');
  offChat=onSnapshot(query(msgs,orderBy('at'),limitToLast(30)),s=>{
   box.innerHTML='';
   s.forEach(d=>{const m=d.data(),e=el('p',m.t);e.className=m.f===pid()?'toi':'ban';box.append(e)});
   box.scrollTop=box.scrollHeight;
  },fail);
  $('#gui').onclick=()=>{
   const t=$('#soan').value.trim();if(!t)return;$('#soan').value='';
   addDoc(msgs,{f:pid(),t,at:serverTimestamp()}).catch(fail);
  };
 }
 function drawDuels(){
  const sel=$('#doithu'),old=sel.value;sel.innerHTML='';
  F.filter(f=>f.ok).forEach(f=>{const p=f.u.find(x=>x!==pid()),o=el('option',name(p));o.value=p;sel.append(o)});
  if(old)sel.value=old;
  const box=$('#dsdau');box.innerHTML='';
  for(const d of [...D].reverse().slice(0,15)){
   const mine=d.a===pid(),p=mine?d.b:d.a,x=mine?d.sa:d.sb,y=mine?d.sb:d.sa;
   const r=el('div');r.className='tran';
   r.append(el('b',`${name(p)}, ${GAMES[d.g][0]}, cược ${d.bet} vàng`));
   const note=t=>r.append(el('small',t));
   const set=v=>updateDoc(at('duels',d.id),{st:v}).catch(fail);
   if(over(d))note(`Em ${x} điểm, bạn ${y} điểm. ${x>y?'Em thắng!':x<y?'Em thua.':'Hòa, không mất vàng.'}`);
   else if(d.st==='huy')note('Đã hủy.');
   else if(!day(d))note('Đã hết hạn, không mất vàng.');
   else if(d.st==='moi'){
    if(mine){note('Đang chờ bạn nhận lời.');r.append(el('button','Hủy',()=>set('huy')))}
    else r.append(el('button','Nhận đấu',()=>info().gold<d.bet?alert('Em chưa đủ vàng để nhận.'):set('choi')),el('button','Từ chối',()=>set('huy')));
   }else if((mine?'sa':'sb')in d)note('Em đã chơi xong lượt. Đang chờ bạn.');
   else r.append(el('button','Vào chơi',()=>play(d)));
   box.append(r);
  }
 }
 function draw(){if(!pid())return;drawFriends();drawDuels()}

 $('#moi').onclick=async()=>{
  const b=$('#doithu').value,bet=+$('#cuoc').value,msg=$('#daumsg');
  if(!b)return msg.textContent='Em cần kết bạn trước khi thách đấu.';
  if(!Number.isInteger(bet)||bet<10||bet>100)return msg.textContent='Mức cược từ 10 đến 100 vàng.';
  if(info().gold<bet)return msg.textContent='Em không đủ vàng.';
  try{await addDoc(col('duels'),{u:[pid(),b],a:pid(),b,g:$('#tro').value,bet,st:'moi',day:today(),seed:1+Math.floor(Math.random()*1e9),at:serverTimestamp()});msg.textContent='Đã gửi lời thách đấu.'}catch(e){fail(e)}
 };
 for(const k in GAMES){const o=el('option',GAMES[k][0]);o.value=k;$('#tro').append(o)}
 ICONS.forEach(i=>$('#icons').append(el('button',i,()=>{if($('#soan').value.length<198)$('#soan').value+=i})));

 // Hai bạn cùng hạt giống nên gặp cùng bộ câu hỏi
 async function play(d){
  if(playing)return;playing=d.id;
  const side=d.a===pid()?'a':'b',ref=at('duels',d.id);
  try{await updateDoc(ref,{['s'+side]:0})}catch(e){playing=null;return fail(e)}
  let s=d.seed,score=0,left=45;
  const rnd=()=>(s=s*48271%2147483647)/2147483647;
  const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const [,hoi,data]=GAMES[d.g],answers=[...new Set(data.map(x=>x[1]))];
  show('tran');
  const head=()=>$('#gio').textContent=`Còn ${left} giây, ${score} điểm`;
  const next=()=>{
   const [q,a]=data[Math.floor(rnd()*data.length)];
   $('#cauhoi').textContent=`${hoi} ${q}?`;
   const box=$('#chon');box.innerHTML='';
   mix([a,...mix(answers.filter(x=>x!==a)).slice(0,3)]).forEach(o=>box.append(el('button',o,()=>{score=Math.max(0,score+(o===a?1:-1));head();next()})));
  };
  head();next();
  const timer=setInterval(async()=>{
   left--;head();if(left>0)return;
   clearInterval(timer);$('#chon').innerHTML='';$('#cauhoi').textContent=`Hết giờ! Em được ${score} điểm.`;
   try{await updateDoc(ref,{['s'+side]:score,['f'+side]:true})}catch(e){fail(e)}
   playing=null;
  },1000);
 }

 return{
  loadPeople,draw,
  leaveChat(){offChat?.();offChat=null},
  async publish(){const i=info();await setDoc(at('pub',pid()),{ten:i.ten,n:i.name||'',av:i.av||''})},
  start(){
   stops.forEach(f=>f());F=[];D=[];
   const q=n=>query(col(n),where('u','array-contains',pid()));
   stops=[onSnapshot(q('friends'),s=>{F=s.docs.map(x=>({id:x.id,...x.data()}));if(F.some(f=>f.u.some(p=>!P[p])))loadPeople();else draw()},fail),
    onSnapshot(q('duels'),s=>{D=s.docs.map(x=>({id:x.id,...x.data()})).sort((a,b)=>(a.at?.seconds||9e9)-(b.at?.seconds||9e9));onGold(net());draw()},fail)];
  }
 };
}
