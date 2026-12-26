// Đọc đề Word/PDF thành các đoạn [ký tự, có gạch chân] rồi tách câu hỏi
const SUB={0:'₀',1:'₁',2:'₂',3:'₃',4:'₄',5:'₅',6:'₆',7:'₇',8:'₈',9:'₉','+':'₊','-':'₋'};
const SUP={0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹','+':'⁺','-':'⁻','–':'⁻'};
export function fromXml(xml){
 const out=[];
 for(const p of Array.from(xml.getElementsByTagName('w:p'))){
  for(const r of Array.from(p.getElementsByTagName('w:r'))){
   const u=r.getElementsByTagName('w:u')[0],uon=!!u&&u.getAttribute('w:val')!=='none';
   const v=r.getElementsByTagName('w:vertAlign')[0]?.getAttribute('w:val');
   const map=v==='subscript'?SUB:v==='superscript'?SUP:null;
   for(const c of Array.from(r.childNodes)){
    const t=c.nodeName==='w:t'?c.textContent:c.nodeName==='w:tab'?' ':c.nodeName==='w:br'?'\n':'';
    for(const ch of t)out.push([map?.[ch]??ch,uon]);
    if(c.nodeName==='w:drawing'||c.nodeName==='w:object')for(const ch of '[HÌNH]')out.push([ch,false]);
   }
  }
  if(p.getElementsByTagName('m:oMath').length)for(const ch of '[CÔNG THỨC]')out.push([ch,false]);
  out.push(['\n',false]);
 }
 return out;
}
export async function fromPdf(pdf,OPS){
 const out=[];
 for(let n=1;n<=pdf.numPages;n++){
  const page=await pdf.getPage(n),ops=await page.getOperatorList();
  // Gạch chân trong PDF là một nét ngang nằm ngay dưới dòng chữ
  const lines=[],stack=[];let m=[1,0,0,1,0,0];
  const pt=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  const add=(x1,y1,x2,y2)=>{const a=pt(x1,y1),b=pt(x2,y2);if(Math.abs(a[1]-b[1])<1.6&&Math.abs(a[0]-b[0])>3)lines.push([Math.min(a[0],b[0]),Math.max(a[0],b[0]),a[1]])};
  ops.fnArray.forEach((f,i)=>{
   const g=ops.argsArray[i];
   if(f===OPS.save)stack.push(m);
   else if(f===OPS.restore)m=stack.pop()||m;
   else if(f===OPS.transform){const[a,b,c,d,e,h]=g,[x,y]=pt(e,h);m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,x,y]}
   else if(f===OPS.constructPath){
    const[list,a]=g;let k=0,cur=[0,0];
    for(const o of list){
     if(o===OPS.rectangle){const[x,y,w,h]=a.slice(k,k+=4);if(Math.abs(h)<1.6)add(x,y,x+w,y)}
     else if(o===OPS.moveTo)cur=a.slice(k,k+=2);
     else if(o===OPS.lineTo){const q=a.slice(k,k+=2);add(...cur,...q);cur=q}
     else k+=o===OPS.curveTo?6:o===OPS.closePath?0:4;
    }
   }
  });
  const items=(await page.getTextContent()).items.filter(t=>t.str).map(t=>({s:t.str,x:t.transform[4],y:t.transform[5],w:t.width}));
  items.sort((a,b)=>Math.abs(a.y-b.y)>4?b.y-a.y:a.x-b.x);
  let y=null;
  for(const t of items){
   if(y!==null)out.push([Math.abs(t.y-y)>4?'\n':' ',false]);
   y=t.y;
   [...t.s].forEach((c,i,all)=>{const x=t.x+t.w*(i+.5)/all.length;out.push([c,lines.some(l=>x>=l[0]&&x<=l[1]&&l[2]<=t.y+.5&&l[2]>=t.y-4)])});
  }
  out.push(['\n',false]);
 }
 return out;
}
export function parse(chars){
 const c=chars.flatMap(([ch,on])=>[...ch].flatMap(x=>Array.from({length:x.length},(_,i)=>[x[i],on])));
 const text=c.map(x=>x[0]).join(''),u=c.map(x=>x[1]);
 // Nhận "Câu 1.", "Câu 2:", "Câu 3 (HH1.1 - B):"
 const heads=[...text.matchAll(/(?:^|\n)[ \t\u00a0]*Câu\s*\d+\s*(\([^)\n]*\))?\s*[.:)]/g)];
 return heads.map((h,i)=>{
  const start=h.index+h[0].length;
  let body=text.slice(start,heads[i+1]?.index??text.length);
  const stop=body.search(/\n\s*(PHẦN|Phần [IV\d]|-{2,}\s*HẾT|HẾT)/);
  if(stop>=0)body=body.slice(0,stop);
  const tag=h[1]||'',clean=s=>s.replace(/\s+/g,' ').trim();
  const find=(letters,close)=>{
   const marks=[];let from=0;
   for(const L of letters){
    const re=new RegExp(`(^|\\s)${L}\\s*${close}`,'g');re.lastIndex=from;
    const m=re.exec(body);if(!m)break;
    marks.push({at:m.index+m[1].length,end:re.lastIndex});from=re.lastIndex;
   }
   return marks;
  };
  const read=marks=>marks.map((m,k)=>{
   const end=marks[k+1]?.at??body.length;let on=false;
   for(let p=m.at;p<end;p++)if(u[start+p]&&body[p].trim())on=true;
   return{t:clean(body.slice(m.end,end)).replace(/\.$/,''),on};
  });
  const mark=it=>{
   if(/\[(HÌNH|CÔNG THỨC)\]/.test(body))it.loi='Có hình hoặc công thức chưa đọc được. Gõ lại rồi xóa chữ trong ngoặc vuông.';
   return it;
  };
  const abcd=find('ABCD','[.)]');
  if(abcd.length===4){
   const it={type:'mc',tag,q:clean(body.slice(0,abcd[0].at)),opts:read(abcd)};
   if(it.opts.filter(o=>o.on).length!==1)it.loi='Cần gạch chân đúng 1 đáp án.';
   else if(new Set(it.opts.map(o=>o.t)).size!==4)it.loi='Có đáp án bị trùng.';
   return mark(it);
  }
  const tf=find('abcd','\\)');
  if(tf.length>=2){
   const it={type:'tf',tag,q:clean(body.slice(0,tf[0].at)),opts:read(tf)};
   if(!it.opts.some(o=>o.on)&&!/\[tất cả sai\]/i.test(it.q))it.loi='Chưa gạch chân ý đúng. Nếu cả câu đều sai, ghi thêm [tất cả sai] cuối câu dẫn.';
   return mark(it);
  }
  const sa=body.match(/^([\s\S]*?)(?:Đáp án|ĐA)\s*:\s*([^\n]+)/);
  if(sa)return mark({type:'sa',tag,q:clean(sa[1]),ans:clean(sa[2]).replace(/\.$/,'')});
  return{type:'bad',tag,raw:c.slice(start,start+body.length),loi:'Chưa rõ loại câu: cần A B C D, hoặc a) b), hoặc dòng "Đáp án:".'};
 });
}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const u_=(s,on)=>on?`<u>${s}</u>`:s;
export function toHtml(items){
 return items.map((it,i)=>{
  let h=`<p><b>Câu ${i+1}${it.tag?' '+esc(it.tag):''}.</b> `;
  if(it.type==='bad')h+=it.raw.map(([ch,on])=>ch==='\n'?'<br>':u_(esc(ch),on)).join('').replace(/<\/u><u>/g,'');
  else h+=esc(it.q);
  h+='</p>';
  if(it.type==='mc'||it.type==='tf')h+=it.opts.map((o,k)=>`<p class="y">${u_(it.type==='mc'?'ABCD'[k]+'.':'abcd'[k]+')',o.on)} ${esc(o.t)}</p>`).join('');
  if(it.type==='sa')h+=`<p class="y">Đáp án: ${esc(it.ans)}</p>`;
  return `<div class="cau">${h}${it.loi?`<p class="loi" contenteditable="false">⚠ ${it.loi}</p>`:''}</div>`;
 }).join('');
}
// Đọc lại nội dung cô đã sửa trong khung, giữ gạch chân và chỉ số
export function fromDom(root){
 const out=[],nl=()=>{if(out.length&&out[out.length-1][0]!=='\n')out.push(['\n',false])};
 const walk=(e,on,map)=>{
  for(const c of e.childNodes){
   if(c.nodeType===3){for(const ch of c.nodeValue.replace(/[\r\n]+/g,' '))out.push([map?.[ch]??ch,on]);continue}
   if(c.nodeType!==1||/(^| )loi( |$)/.test(c.getAttribute('class')||'')||c.nodeName==='STYLE')continue;
   const t=c.nodeName,block=/^(DIV|P|LI|TR|H\d)$/.test(t);
   if(t==='BR'){nl();continue}
   if(block)nl();
   walk(c,on||t==='U'||/text-decoration[^;]*underline/.test(c.getAttribute('style')||''),t==='SUB'?SUB:t==='SUP'?SUP:map);
   if(block)nl();
  }
 };
 walk(root,false,null);
 return out;
}
export const norm=s=>s.toLowerCase().replace(/\s+/g,'').replace(/,/g,'.');
export function toQs(items){
 return items.flatMap(it=>{
  if(it.type==='mc')return[{text:it.q,a:it.opts.find(o=>o.on).t,opts:it.opts.map(o=>o.t)}];
  if(it.type==='sa')return[{text:it.q,a:norm(it.ans),opts:[]}];
  const stem=it.q.replace(/\s*\[tất cả sai\]/i,'');
  return it.opts.map(o=>({text:`${stem} Ý sau đúng hay sai: ${o.t}`,a:o.on?'Đúng':'Sai',opts:['Đúng','Sai']}));
 });
}
// Câu đã lưu trên mạng -> dạng hiển thị như Word
export function fromSaved(list){
 const out=[];
 for(const{text,a,opts}of list){
  const m=opts.length===2&&text.match(/^(.*?) Ý sau đúng hay sai: (.*)$/);
  if(m){
   let it=out.find(x=>x.type==='tf'&&x.q===m[1]&&x.opts.length<4);
   if(!it)out.push(it={type:'tf',q:m[1],opts:[]});
   it.opts.push({t:m[2],on:a==='Đúng'});
  }else if(opts.length)out.push({type:'mc',q:text,opts:opts.map(t=>({t,on:t===a}))});
  else out.push({type:'sa',q:text,ans:a});
 }
 for(const it of out)if(it.type==='tf'&&!it.opts.some(o=>o.on))it.q+=' [tất cả sai]';
 return out;
}
export async function readFile(file){
 const data=await file.arrayBuffer();
 if(/\.docx$/i.test(file.name)){
  const JSZip=(await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;
  const xml=await(await JSZip.loadAsync(data)).file('word/document.xml').async('string');
  return parse(fromXml(new DOMParser().parseFromString(xml,'application/xml')));
 }
 if(/\.pdf$/i.test(file.name)){
  const base='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/';
  const lib=await import(base+'pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
  return parse(await fromPdf(await lib.getDocument({data}).promise,lib.OPS));
 }
 throw new Error('Chỉ nhận file .docx hoặc .pdf');
}
