// Đồ hoạ trò chém hoa quả
const R=48,TAU=Math.PI*2;
const LOAI=[ // vỏ sáng, vỏ tối, ruột, nước
 ['#7ed04a','#1c6b25','#e8263a','#d9141f'],   // dưa hấu
 ['#ffb52e','#e06a00','#ffd36b','#ff9a00'],   // cam
 ['#c8ee5a','#5f9e1f','#fbf6c8','#9fdc2b'],   // táo
 ['#f4a62a','#8a4b0c','#ffe45c','#ffc400']];  // dứa
let manh=[],giot=[];
const el=(g,x,y,a,b,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,TAU);g.fill()};
export function nen(g,W,H){
 const w=W/5;
 for(let i=0;i<5;i++){
  g.fillStyle=i%2?'#6b3a1f':'#7a4424';g.fillRect(i*w,0,w+1,H);
  g.strokeStyle='#4a2512';g.lineWidth=2;
  for(let k=1;k<4;k++){g.beginPath();g.moveTo(i*w+w*k/4,0);g.bezierCurveTo(i*w+w*k/4+9,H*.3,i*w+w*k/4-9,H*.7,i*w+w*k/4,H);g.globalAlpha=.35;g.stroke();g.globalAlpha=1}
  g.fillStyle='#2e1608';g.fillRect(i*w,0,3,H);
 }
 const s=g.createRadialGradient(W/2,H/2,H*.15,W/2,H/2,H*.75);
 s.addColorStop(0,'rgba(255,200,120,.12)');s.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=s;g.fillRect(0,0,W,H);
}
function qua(g,k){
 const [sang,toi]=LOAI[k],m=g.createRadialGradient(-16,-18,4,0,0,R+8);
 m.addColorStop(0,sang);m.addColorStop(1,toi);
 if(k===3){for(let i=-2;i<=2;i++)el(g,i*9,-R-14+Math.abs(i)*5,6,24,i%2?'#2f8f2f':'#48ad3a',i*.45);el(g,0,4,R-8,R+4,m)}
 else el(g,0,0,R,R,m);
 g.save();g.beginPath();g.ellipse(0,k===3?4:0,k===3?R-8:R,k===3?R+4:R,0,0,TAU);g.clip();
 if(k===0){g.strokeStyle='#14531c';g.lineWidth=7;for(let x=-36;x<=36;x+=18){g.beginPath();g.moveTo(x*.4,-R);g.quadraticCurveTo(x*1.7,0,x*.4,R);g.stroke()}}
 if(k===3){g.strokeStyle='#8a4b0c';g.lineWidth=2;for(let x=-90;x<=90;x+=18){g.beginPath();g.moveTo(x,-60);g.lineTo(x+70,60);g.moveTo(x,-60);g.lineTo(x-70,60);g.stroke()}}
 if(k===1)for(let i=0;i<40;i++)el(g,Math.sin(i*7)*40,Math.cos(i*11)*40,1.3,1.3,'#c75a00');
 g.restore();
 if(k===1||k===2){g.strokeStyle='#5a3516';g.lineWidth=4;g.beginPath();g.moveTo(0,-R+6);g.lineTo(5,-R-10);g.stroke();el(g,17,-R-6,14,7,'#3f9b32',-.5)}
 el(g,-18,-22,13,8,'rgba(255,255,255,.45)',-.7);
}
function the(g,t){ // thẻ đáp án, tự xuống dòng
 g.font='800 14px "Baloo 2",sans-serif';
 const d=[''];for(const w of String(t).split(' ')){const s=(d[d.length-1]+' '+w).trim();if(g.measureText(s).width>96&&d[d.length-1])d.push(w);else d[d.length-1]=s}
 const rong=Math.min(120,Math.max(...d.map(x=>g.measureText(x).width))+18),cao=d.length*17+10;
 g.fillStyle='#fff6dc';g.strokeStyle='#c8872b';g.lineWidth=3;g.beginPath();g.roundRect(-rong/2,-cao/2,rong,cao,12);g.fill();g.stroke();
 g.fillStyle='#3a1d08';d.forEach((x,i)=>g.fillText(x,0,(i-(d.length-1)/2)*17,110));
}
export function ve(g,f){
 g.save();g.translate(f.x,f.y);
 g.save();g.rotate(f.vx*.004+Math.sin(f.y/70)*.2);qua(g,f.k);g.restore();
 g.translate(0,14);the(g,f.t);g.restore();
}
export function cat(f,goc){
 for(const s of [-1,1])manh.push({x:f.x,y:f.y,k:f.k,s,goc,xoay:0,vx:-Math.sin(goc)*s*130,vy:Math.cos(goc)*s*130-80});
 for(let i=0;i<34;i++){const a=Math.random()*TAU,v=60+Math.random()*320;giot.push({x:f.x,y:f.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:2+Math.random()*7,c:LOAI[f.k][3],song:1})}
}
export function hieuUng(g,dt,H){
 for(const p of giot){p.vy+=420*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.song-=dt;g.globalAlpha=Math.max(0,p.song);el(g,p.x,p.y,p.r,p.r,p.c)}
 g.globalAlpha=1;
 for(const m of manh){
  m.vy+=520*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.xoay+=m.s*2.5*dt;
  g.save();g.translate(m.x,m.y);g.rotate(m.goc+m.xoay);
  g.save();g.beginPath();g.rect(-90,m.s<0?-90:0,180,90);g.clip();g.rotate(-m.goc);qua(g,m.k);g.restore();
  const [,,ruot]=LOAI[m.k];el(g,0,0,R-2,15,m.k===0?'#cdeeb0':'#fff3c4');el(g,0,0,R-8,11,ruot);
  for(let i=-3;i<=3;i++)el(g,i*10,i%2*4,2,3,m.k===0?'#2a0d0d':'rgba(255,255,255,.7)');
  g.restore();
 }
 giot=giot.filter(p=>p.song>0);manh=manh.filter(m=>m.y<H+90);
}
export function kiem(g,d){
 g.lineCap='round';g.shadowColor='#bfe9ff';g.shadowBlur=18;g.strokeStyle='#fff';
 for(let i=1;i<d.length;i++){g.lineWidth=2+10*i/d.length;g.beginPath();g.moveTo(d[i-1].x,d[i-1].y);g.lineTo(d[i].x,d[i].y);g.stroke()}
 g.shadowBlur=0;
}
