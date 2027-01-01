/* 부산의 하루: 스크롤 위치(0~6)를 받아 해운대 → 광안대교 → 문현 → 부산항 → 남포 → 오륙도를 한 장면으로 그린다.
   외부 이미지·라이브러리 없이 캔버스 2D만 사용. */
(function(){
"use strict";
const HZ=1000*.7;                         // 수평선 (세로 1000 기준)
const KEY=[                               // 장면별 시각과 카메라 중심
 {h:6.6, x:370},{h:7.5, x:1480},{h:9, x:2330},{h:10.5,x:4290},{h:15, x:5560},{h:19.1,x:6820},{h:22, x:8760}];
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const mixA=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const css=(a,o)=>o==null?`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`:`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${o})`;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
const SKY=[ // h, 하늘 위, 하늘 아래, 바다, 먼 산, 주변광, 주변광 세기, 불빛
 [6.2,"#86C6E6","#FFD2A6","#4FA6C2","#A5C3CC","#FFC29A",.13,.3],
 [7.5,"#62B9DF","#FFEBCB","#2C9DB9","#8FBFC9","#FFE3C4",.07,.06],
 [9.5,"#45B1DD","#D5F1F7","#1295B4","#86C3CF","#FFFFFF",0,0],
 [14, "#3BA8DA","#CDEFF7","#0C8FB1","#7FC0CE","#FFFFFF",0,0],
 [16.6,"#5AA6CB","#FFE3B0","#1F879F","#86AEBB","#FFC88C",.14,.1],
 [18.5,"#4A5590","#FF9A68","#45597F","#6A5F8C","#6A3F6C",.33,.75],
 [19.6,"#1B2A5C","#8A5A8C","#1E3054","#33407A","#1A2450",.50,1],
 [22, "#07172B","#14406A","#0A2338","#12304F","#081A30",.66,1]];
const SK=SKY.map(r=>[r[0],hex(r[1]),hex(r[2]),hex(r[3]),hex(r[4]),hex(r[5]),r[6],r[7]]);
function pal(h){
 let i=0;while(i<SK.length-2&&h>SK[i+1][0])i++;
 const a=SK[i],b=SK[i+1],t=clamp((h-a[0])/(b[0]-a[0]),0,1);
 return {top:mixA(a[1],b[1],t),bot:mixA(a[2],b[2],t),sea:mixA(a[3],b[3],t),hill:mixA(a[4],b[4],t),amb:mixA(a[5],b[5],t),k:lerp(a[6],b[6],t),lit:lerp(a[7],b[7],t)};
}
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const rr=(a,b)=>a+rnd()*(b-a), pick=a=>a[Math.floor(rnd()*a.length)];

/* ---------- 고정 배치 데이터 ---------- */
const BACK=[];                            // 뒤쪽 시가지
for(let x=-900;x<9600;){const w=rr(46,104);const open=(x>1560&&x<3660)||x>7560;const hh=open?0:rr(60,190);if(hh)BACK.push([x,w,hh]);x+=w+rr(2,16)}
const WALL=["#F7F4EC","#E8EEF0","#F2D9C4","#D9E6EA","#FFFFFF","#E7DCCB"];
const MID=[];                             // 앞줄 건물
const addMid=(a,b,lo,hi)=>{for(let x=a;x<b;){const w=rr(54,96);MID.push({x,w,h:rr(lo,hi),c:pick(WALL),s:Math.floor(rr(1,9999)),t:rnd()});x+=w+rr(4,14)}};
addMid(-900,60,50,150);addMid(900,1480,70,210);addMid(3760,4180,80,200);addMid(4560,5040,80,230);addMid(7560,7860,50,110);
const HOUSE=[];                           // 산비탈 집 (감천)
const HC=["#F2B5A7","#F7D58B","#A9D6DB","#F4F0E6","#8FC1D9","#F09E7A","#C9DDB6","#E9C6D3"];
const hillY=x=>{const t=clamp((x-6420)/1120,0,1);return 300*Math.pow(Math.sin(Math.PI*t),.8)};
for(let row=6;row>=0;row--)for(let x=6440+row*34+(row%2)*18;x<7540-row*40;){const w=rr(40,62);const y=row*40+12;if(hillY(x+w/2)>y-6)HOUSE.push({x,y,w,h:rr(36,48),c:pick(HC),s:rnd(),r:row});x+=w+rr(1,5)}
const GLINT=[];for(let i=0;i<230;i++)GLINT.push([rnd(),Math.pow(rnd(),1.5),rr(16,90),rnd()*6.28]);
const STAR=[];for(let i=0;i<90;i++)STAR.push([rnd(),rnd()*.55,rr(.7,1.9)]);
const CLOUD=[[300,150,190],[1250,230,150],[2150,120,230],[3200,210,170],[4100,140,200],[5150,190,240],[6100,120,170]];

/* ---------- 그리기 ---------- */
function make(cv){
 const c=cv.getContext("2d");let W=0,H=0,S=1,P,cam=0,vw=0,Y0=0,narrow=false,T=0,tints={};
 const tint=(col,k)=>{const key=col+(k||"");return tints[key]||(tints[key]=css(mixA(hex(col),P.amb,Math.min(.92,P.k*(k||1)))))};
 const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
 const poly=(pts,f)=>{c.fillStyle=f;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill()};
 const vis=(x,w)=>x+w>cam-vw/2-60&&x<cam+vw/2+60;
 const WARM="#FFD88A";
 function windows(x,y,w,h,sd,o){ // 창문: 낮엔 유리색, 밤엔 일부만 켜짐
  o=o||{};const gx=o.gx||15,gy=o.gy||19,ww=o.ww||7,wh=o.wh||9,px=o.px||9,py=o.py||12;
  const nx=Math.floor((w-px*2+gx-ww)/gx),ny=Math.floor((h-py*1.6)/gy);if(nx<1||ny<1)return;
  const off=(w-(nx-1)*gx-ww)/2;const on=[],of=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=((sd*31+i*17+j*53+i*j*7)%97)/97;(q<P.lit*.62?on:of).push(x+off+i*gx,y+py+j*gy)}
  c.fillStyle=tint(o.glass||"#9CC7D3",1.15);c.beginPath();for(let i=0;i<of.length;i+=2)c.rect(of[i],of[i+1],ww,wh);c.fill();
  if(on.length){c.fillStyle=WARM;c.beginPath();for(let i=0;i<on.length;i+=2)c.rect(on[i],on[i+1],ww,wh);c.fill()}
 }
 function reflect(x,w,h,col,a){c.globalAlpha=a*(0.35+P.lit*.5);rect(x,HZ,w,h,tint(col,1.1));c.globalAlpha=1}
 function sky(h){
  const g=c.createLinearGradient(0,Y0,0,HZ);g.addColorStop(0,css(P.top));g.addColorStop(.58,css(mixA(mixA(P.top,P.bot,.55),[255,255,255],.30*(1-P.lit))));g.addColorStop(1,css(P.bot));rect(0,Y0,vw,HZ-Y0+1,g);
  if(P.lit>.8){c.fillStyle="#fff";STAR.forEach(s=>{const sy=Y0+s[1]*(HZ-Y0);c.globalAlpha=(P.lit-.8)*4*(.45+.4*Math.sin(T*.001+s[0]*40));c.beginPath();c.arc(s[0]*vw,sy,s[2],0,7);c.fill()});c.globalAlpha=1}
  // 해와 달 = 로고의 동그라미
  const day=clamp((h-6.05)/(18.95-6.05),0,1);
  const e=smooth(clamp((h-6.6)/2.4,0,1)),sx=vw*(narrow?lerp(.16,.74,e):lerp(.425,.56,e)),sy=HZ-112*(1-smooth(clamp((h-15)/3.4,0,1)))-Math.sin(Math.PI*day)*(narrow?400:450),low=1-Math.sin(Math.PI*day);
  let sun=null;
  if(h<19.05){const r=lerp(44,92,low*low);const col=h<12?mixA(hex("#FFA928"),hex("#FFC21A"),clamp((h-6.4)/2,0,1)):mixA(hex("#FFC21A"),hex("#FF6A3A"),clamp((h-16)/2.6,0,1));
   c.globalAlpha=.20;c.fillStyle=css(col);c.beginPath();c.arc(sx,sy,r*1.75,0,7);c.fill();c.globalAlpha=1;c.beginPath();c.arc(sx,sy,r,0,7);c.fill();sun=[sx,css(col),r,.85*low+.15]}
  if(h>19){const m=clamp((h-19)/3,0,1);const mx=vw*(narrow?.7:.57),my=lerp(HZ+60,narrow?300:215,smooth(m));c.fillStyle="#FFF0C4";c.beginPath();c.arc(mx,my,46,0,7);c.fill();c.globalAlpha=.12;c.beginPath();c.arc(mx,my,82,0,7);c.fill();c.globalAlpha=1;sun=[mx,"#FFF0C4",40,.6*m]}
  return sun;
 }
 function clouds(){
  c.fillStyle="#fff";const o=.78*(1-P.lit)+.06;CLOUD.forEach((k,i)=>{const x=k[0]-cam*.28+T*.004*(1+i%3*.4)+380;const X=((x%(vw+900))+(vw+900))%(vw+900)-420;c.globalAlpha=o;const w=k[2],y=k[1];
   c.beginPath();c.roundRect(X,y,w,26,13);c.roundRect(X+w*.22,y-20,w*.5,30,15);c.roundRect(X+w*.5,y+16,w*.66,22,11);c.fill()});c.globalAlpha=1}
 function hills(){ // 장산·황령산·금정산 능선
  const one=(par,amp,base,col,ph)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,HZ);for(let x=0;x<=vw+20;x+=20){const u=(x+cam*par)*.0021+ph;const y=base+amp*(.55*Math.sin(u)+.28*Math.sin(u*2.3+1)+.17*Math.sin(u*4.1+2));c.lineTo(x,HZ-Math.max(4,y))}c.lineTo(vw+20,HZ);c.fill()};
  one(.18,70,112,css(mixA(P.hill,P.bot,.42)),.4);one(.34,58,62,css(P.hill),2.1);
 }
 function back(){c.save();c.translate(vw/2-cam*.72-120,0);const l=css(mixA(mixA([255,255,255],P.hill,.34),P.amb,P.k)),n=cam*.72+120;
  c.fillStyle=l;c.beginPath();BACK.forEach(b=>{const x=b[0]*.72;if(x>n-vw/2-120&&x<n+vw/2+20)c.rect(x,HZ-b[2],b[1],b[2])});c.fill();
  if(P.lit>.2){c.globalAlpha=P.lit*.55;c.fillStyle=WARM;c.beginPath();BACK.forEach((b,i)=>{const x=b[0]*.72;if(x>n-vw/2-120&&x<n+vw/2+20)for(let j=0;j<b[2]/22-1;j++)for(let k=0;k<b[1]/16-1;k++)if((i*7+j*13+k*29)%11<2)c.rect(x+8+k*16,HZ-b[2]+12+j*22,4,6)});c.fill();c.globalAlpha=1}
  c.restore()}
 function sea(sun){
  rect(0,HZ,vw,1000-HZ+400,css(P.sea));
  const d=c.createLinearGradient(0,HZ,0,1000);d.addColorStop(0,css(mixA(P.sea,P.bot,.38)));d.addColorStop(.35,css(P.sea,0));rect(0,HZ,vw,300,d);
  if(sun){c.fillStyle=sun[1];for(let i=0;i<13;i++){const y=HZ+8+i*i*1.75,w=(sun[2]*1.5)*(1-.035*i)*(.55+.45*Math.sin(T*.0011+i*1.9));c.globalAlpha=sun[3]*(.75-.045*i);c.beginPath();c.roundRect(sun[0]-w/2+Math.sin(T*.0008+i)*7,y,Math.max(8,w),3.5+i*.28,3);c.fill()}c.globalAlpha=1}
  c.fillStyle="#fff";GLINT.forEach(g=>{const y=HZ+14+g[1]*330,p=.9+g[1]*.5;const X=(((g[0]*(vw+300)-cam*p*.5)%(vw+300))+(vw+300))%(vw+300)-150;c.globalAlpha=(.10+.20*(1-P.lit))*(.5+.5*Math.sin(T*.0012+g[3]));c.fillRect(X,y,g[2]*(.5+g[1]*.9),1.6+g[1]*2.4)});c.globalAlpha=1;
 }
 const quay=(a,b)=>{if(vis(a,b-a)){rect(a,HZ-10,b-a,16,tint("#D8CDB9"));rect(a,HZ+6,b-a,5,tint("#9C9486"))}};
 function mids(){MID.forEach(b=>{if(!vis(b.x,b.w))return;rect(b.x,HZ-b.h-10,b.w,b.h,tint(b.c));rect(b.x+b.w*.72,HZ-b.h-10,b.w*.28,b.h,tint("#0B2A3C",0)==="x"?"":css(mixA(mixA(hex(b.c),[11,42,60],.13),P.amb,P.k)));if(b.t>.6)rect(b.x+b.w*.2,HZ-b.h-20,b.w*.24,10,tint("#B9C4C6"));windows(b.x,HZ-b.h-10,b.w*.72,b.h,b.s);reflect(b.x,b.w,b.h*.32,b.c,.3)})}
 function haeundae(){
  if(!vis(-900,2500))return;
  // 백사장
  c.fillStyle=tint("#F6E0B4");c.beginPath();c.moveTo(-900,HZ-12);c.lineTo(1330,HZ-12);c.quadraticCurveTo(1150,HZ+14,820,HZ+30);c.quadraticCurveTo(200,HZ+66,-900,HZ+74);c.fill();
  c.strokeStyle="#fff";c.globalAlpha=.75*(1-P.lit*.6);c.lineWidth=5;c.beginPath();c.moveTo(1330,HZ-10);c.quadraticCurveTo(1150,HZ+17+2*Math.sin(T*.001),820,HZ+34);c.quadraticCurveTo(200,HZ+70+3*Math.sin(T*.0012),-900,HZ+78);c.stroke();c.globalAlpha=1;
  // 해변 고층 타워 셋
  [[300,118,470,"#DDEBF0"],[448,96,384,"#EEF4F5"],[566,96,352,"#DDEBF0"]].forEach((b,i)=>{const[x,w,h,col]=b,y=HZ-10-h;
   c.fillStyle=tint(col);c.beginPath();c.moveTo(x,HZ-10);c.lineTo(x,y+34);c.quadraticCurveTo(x+w*.1,y+4,x+w*.58,y);c.quadraticCurveTo(x+w,y+8,x+w,y+48);c.lineTo(x+w,HZ-10);c.fill();
   c.save();c.clip();rect(x+w*.64,y,w*.36,h,css(mixA(mixA(hex("#7FB6C8"),[11,42,60],.08),P.amb,P.k)));c.fillStyle=tint("#8FC4D4",1.1);c.beginPath();for(let j=1;j<h/15;j++)c.rect(x,y+j*15+20,w*.64,6);c.fill();
   if(P.lit>.15){c.fillStyle=WARM;c.globalAlpha=Math.min(1,P.lit*1.3);c.beginPath();for(let j=1;j<h/15;j++)for(let k=0;k<6;k++)if((j*13+k*29+i*5)%7<2.6)c.rect(x+6+k*w*.105,y+j*15+20,w*.075,6);c.fill();c.globalAlpha=1}c.restore();});
  rect(286,HZ-40,394,30,tint("#F4F0E8"));windows(286,HZ-44,394,38,55,{gy:30,gx:20,ww:12,wh:14,py:10});
  // 곡선형 주거 타워 (마린시티)
  [[-250,92,176],[-140,80,140],[-40,86,206],[70,76,150]].forEach((b,i)=>{const[x,w,h]=b,y=HZ-10-h;c.fillStyle=tint(i%2?"#F7F4EC":"#E3EDF0");c.beginPath();c.moveTo(x,HZ-10);c.quadraticCurveTo(x-10,y+h*.5,x+12,y+20);c.quadraticCurveTo(x+w*.7,y-16,x+w,y+40);c.lineTo(x+w,HZ-10);c.fill();c.save();c.clip();windows(x,y+26,w,h-26,20+i*9,{gx:17,gy:16,ww:10,wh:6});c.restore()});
  // 파라솔
  for(let i=0;i<9;i++){const x=720+i*58+(i%2)*14,y=HZ+4+(i%3)*9;c.strokeStyle=tint("#F7F4EC");c.lineWidth=2.5;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-22);c.stroke();c.fillStyle=tint(["#FF7A59","#FFB703","#0095B6"][i%3]);c.beginPath();c.arc(x,y-20,17,Math.PI,0);c.fill()}
  // 아침 러너 (운동 장면)
  const rx=900+((T*.035)%420);runner(rx,HZ+30);runner(rx-46,HZ+33,"#FFB703");
 }
 function runner(x,y,col){const p=T*.011;c.strokeStyle=tint("#0B2A3C",.5);c.lineCap="round";c.lineWidth=5;const a=Math.sin(p)*11;c.beginPath();c.moveTo(x,y-22);c.lineTo(x+a,y-10);c.lineTo(x+a-5,y);c.moveTo(x,y-22);c.lineTo(x-a,y-10);c.lineTo(x-a-5,y);c.stroke();c.strokeStyle=tint(col||"#FF7A59");c.lineWidth=9;c.beginPath();c.moveTo(x,y-24);c.lineTo(x+4,y-38);c.stroke();c.fillStyle=tint("#8A5A44");c.beginPath();c.arc(x+7,y-50,6.5,0,7);c.fill();c.lineCap="butt"}
 const DY=HZ-128;                         // 다리 상판 높이
 const cable=x=>{ // 주탑 2250, 2990 사이 현수선
  const A=2250,B=2990,top=HZ-396,low=DY-26;if(x<A){const t=clamp((x-1870)/(A-1870),0,1);return lerp(DY-4,top,Math.pow(t,1.55))}if(x>B){const t=clamp((3370-x)/(3370-B),0,1);return lerp(DY-4,top,Math.pow(t,1.55))}const t=(x-A)/(B-A)*2-1;return lerp(low,top,t*t)};
 function bridge(s){
  if(!vis(1380,2480))return;const wh=tint("#F4F7F8"),sh=tint("#8DAFBB");
  for(let x=1420;x<=3840;x+=150)if(Math.abs(x-2250)>90&&Math.abs(x-2990)>90&&(x<1900||x>3340)){rect(x,DY+34,20,HZ-DY-28,sh);rect(x-8,DY+30,36,9,wh)}
  [1870,3350].forEach(x=>{rect(x-4,DY+30,38,HZ-DY-22,sh);rect(x-16,HZ-4,62,20,tint("#98AEB6"))});
  // 2층 트러스 상판
  rect(1380,DY,2480,9,wh);rect(1380,DY+28,2480,8,sh);c.strokeStyle=sh;c.lineWidth=3;c.beginPath();const a=Math.max(1380,Math.floor((cam-vw/2-60)/28)*28),b=Math.min(3860,cam+vw/2+60);for(let x=a;x<b;x+=28){c.moveTo(x,DY+28);c.lineTo(x+14,DY+8);c.lineTo(x+28,DY+28)}c.stroke();
  // 케이블, 행어
  c.strokeStyle=wh;c.lineWidth=1.8;c.beginPath();for(let x=1892;x<3360;x+=22){if(Math.abs(x-2250)<12||Math.abs(x-2990)<12)continue;const y=cable(x);if(y<DY-8){c.moveTo(x,y);c.lineTo(x,DY)}}c.stroke();
  c.lineWidth=7;c.beginPath();for(let x=1870;x<=3370;x+=10){const y=cable(x);x===1870?c.moveTo(x,y):c.lineTo(x,y)}c.stroke();
  // 주탑
  [2250,2990].forEach(x=>{rect(x-52,HZ-6,104,26,tint("#98AEB6"));poly([[x-32,HZ],[x-22,HZ-408],[x-8,HZ-408],[x-14,HZ]],wh);poly([[x+14,HZ],[x+8,HZ-408],[x+22,HZ-408],[x+32,HZ]],sh);[HZ-392,HZ-300,HZ-214,DY+36].forEach(y=>rect(x-26,y,52,12,wh))});
  if(P.lit>.2){const cols=["#5BD5E6","#FFD88A","#FF9E7A"];c.globalAlpha=clamp(P.lit*1.4-.3,0,1);for(let x=1880,i=0;x<3366;x+=22,i++){c.fillStyle=cols[(i+Math.floor(T*.002))%9<3?1:0];c.beginPath();c.arc(x,cable(x),3.6,0,7);c.fill()}c.globalAlpha=1}
  // 택시와 차량
  const tx=lerp(...(narrow?[1930,3330]:[1560,2660]),clamp((s-1.45)/1.1,0,1));car(2100+((T*.05)%1500),DY,"#FFFFFF",.8);car(3400-((T*.04)%1500),DY,"#FF7A59",.8);car(tx,DY,"#FFB703",1.25,1);
 }
 function car(x,y,col,k,taxi){if(x>3840)return;c.save();c.translate(x,y);c.scale(k,k);c.fillStyle=tint(col,.5);c.beginPath();c.roundRect(-30,-19,60,14,5);c.fill();c.beginPath();c.moveTo(-19,-18);c.lineTo(-11,-31);c.lineTo(11,-31);c.lineTo(20,-18);c.fill();c.fillStyle=tint("#BFE3EC");c.beginPath();c.moveTo(-13,-19);c.lineTo(-8,-28);c.lineTo(-1,-28);c.lineTo(-1,-19);c.moveTo(2,-19);c.lineTo(2,-28);c.lineTo(9,-28);c.lineTo(15,-19);c.fill();if(taxi){c.fillStyle="#0B2A3C";c.fillRect(-7,-36,14,5)}c.fillStyle="#0B2A3C";c.beginPath();c.arc(-16,-5,5.5,0,7);c.arc(16,-5,5.5,0,7);c.fill();c.restore()}
 function munhyeon(){
  if(!vis(3740,1320))return;quay(3740,5060);
  const x=4250,w=150,h=520,y=HZ-10-h; // 금융센터 타워: 모서리를 깎은 유리 기둥
  poly([[x,HZ-10],[x,y+54],[x+w*.56,y],[x+w*.56,HZ-10]],tint("#CDE6EE"));poly([[x+w*.56,HZ-10],[x+w*.56,y],[x+w,y+84],[x+w,HZ-10]],tint("#6FB0C6"));
  c.save();c.beginPath();c.moveTo(x,HZ-10);c.lineTo(x,y+54);c.lineTo(x+w*.56,y);c.lineTo(x+w,y+84);c.lineTo(x+w,HZ-10);c.clip();c.strokeStyle=tint("#FFFFFF");c.globalAlpha=.6;c.lineWidth=2;c.beginPath();for(let j=0;j<h;j+=16){c.moveTo(x,y+60+j);c.lineTo(x+w,y+60+j)}c.stroke();c.globalAlpha=1;
  const on=Math.max(P.lit,.0);c.fillStyle=WARM;c.globalAlpha=on;c.beginPath();for(let j=0;j<h/16;j++)for(let k=0;k<9;k++)if((j*19+k*31)%9<3.4)c.rect(x+6+k*16,y+63+j*16,11,10);c.fill();c.globalAlpha=1;c.restore();
  rect(x-70,HZ-76,300,66,tint("#F4F0E8"));windows(x-70,HZ-78,300,70,3,{gx:26,gy:28,ww:17,wh:17,py:10});
  [[4118,104,262,"#F7F4EC",11],[4428,110,316,"#E3EDF0",23]].forEach(b=>{rect(b[0],HZ-10-b[2],b[1],b[2],tint(b[3]));rect(b[0]+b[1]*.7,HZ-10-b[2],b[1]*.3,b[2],css(mixA(mixA(hex(b[3]),[11,42,60],.14),P.amb,P.k)));windows(b[0],HZ-10-b[2],b[1]*.7,b[2],b[4])});
  reflect(x,w,150,"#8CC3D5",.5);
 }
 function crane(x,k,sw){c.save();c.translate(x,HZ-10);c.scale(k,k);const r=tint("#E8503A"),w=tint("#F7F4EC"),g=tint("#9FB2B8");
  c.fillStyle=r;c.fillRect(-52,-210,13,210);c.fillRect(38,-210,13,210);c.fillStyle=w;c.fillRect(-52,-120,13,22);c.fillRect(38,-120,13,22);c.fillStyle=r;c.fillRect(-58,-96,116,10);c.fillRect(-60,-216,120,14);
  c.beginPath();c.moveTo(-12,-216);c.lineTo(0,-300);c.lineTo(12,-216);c.fill();c.fillRect(-150,-214,330,11);c.strokeStyle=r;c.lineWidth=4;c.beginPath();c.moveTo(0,-296);c.lineTo(-146,-212);c.moveTo(0,-296);c.lineTo(174,-212);c.stroke();
  c.fillStyle=w;c.fillRect(26,-238,34,24);const hx=-96+Math.sin(T*.0005+sw)*34;c.strokeStyle=g;c.lineWidth=2;c.beginPath();c.moveTo(hx-9,-204);c.lineTo(hx-9,-128);c.moveTo(hx+9,-204);c.lineTo(hx+9,-128);c.stroke();c.fillStyle=tint("#0095B6");c.fillRect(hx-25,-130,50,22);
  if(P.lit>.4){c.fillStyle="#FF8A6B";c.beginPath();c.arc(0,-302,4,0,7);c.fill()}c.restore()}
 function port(){
  if(!vis(5000,1420))return;quay(5040,6420);
  crane(5690,1.28,0);crane(5885,1.12,2);
  const CC=["#0095B6","#FF7A59","#FFB703","#2F6F8F","#F7F4EC"];for(let i=0;i<14;i++)for(let j=0;j<(i*7%3)+1;j++)rect(5690+i*52,HZ-34-j*24,49,23,tint(CC[(i*3+j*2)%5]));
  // 카페: 줄무늬 차양과 테라스
  const x=5330,y=HZ-10;rect(x,y-116,230,116,tint("#FBF7EE"));rect(x-8,y-126,246,12,tint("#0B2A3C",.6));c.fillStyle=P.lit>.3?WARM:tint("#A9D3DD");c.fillRect(x+16,y-76,120,54);c.fillStyle=tint("#0B2A3C",.6);c.fillRect(x+158,y-84,48,84);c.fillRect(x+74,y-76,4,54);
  for(let i=0;i<10;i++){c.fillStyle=tint(i%2?"#FFFFFF":"#FF7A59");c.beginPath();c.moveTo(x+i*23,y-106);c.lineTo(x+(i+1)*23,y-106);c.lineTo(x+(i+1)*23,y-88);c.arc(x+i*23+11.5,y-88,11.5,0,Math.PI);c.fill()}
  [5250,5194].forEach((q,i)=>{c.strokeStyle=tint("#0B2A3C",.6);c.lineWidth=3.5;c.beginPath();c.moveTo(q,y);c.lineTo(q,y-74);c.moveTo(q-20,y-26);c.lineTo(q+20,y-26);c.stroke();c.fillStyle=tint(i?"#FFB703":"#0095B6");c.beginPath();c.moveTo(q-44,y-66);c.quadraticCurveTo(q,y-112,q+44,y-66);c.fill()});
  // 컨테이너선
  const s=5480+Math.sin(T*.00016)*60,yy=HZ+112;c.fillStyle=tint("#12405A");c.beginPath();c.moveTo(s-250,yy-40);c.lineTo(s+270,yy-40);c.lineTo(s+230,yy+12);c.lineTo(s-226,yy+12);c.fill();rect(s-236,yy+2,470,10,tint("#E8503A"));for(let i=0;i<8;i++)for(let j=0;j<2+(i*5%2);j++)rect(s-130+i*44,yy-62-j*22,42,21,tint(CC[(i+j*3)%5]));rect(s-220,yy-112,56,72,tint("#F7F4EC"));windows(s-220,yy-114,56,60,9,{gx:14,gy:17});
 }
 function nampo(){
  if(!vis(6380,1540))return;
  c.fillStyle=tint("#7FAE93");c.beginPath();c.moveTo(6380,HZ-10);for(let x=6380;x<=7580;x+=20)c.lineTo(x,HZ-10-hillY(x)-16);c.lineTo(7600,HZ-10);c.fill();
  // 부산타워
  const tx=6985,ty=HZ-322;rect(tx-9,ty-190,18,200,tint("#F7F4EC"));poly([[tx-30,ty-190],[tx+30,ty-190],[tx+22,ty-214],[tx-22,ty-214]],tint("#FFFFFF"));rect(tx-26,ty-228,52,15,P.lit>.4?WARM:tint("#9CC7D3"));poly([[tx-24,ty-228],[tx+24,ty-228],[tx+10,ty-250],[tx-10,ty-250]],tint("#E8503A"));rect(tx-2,ty-286,4,38,tint("#F7F4EC"));
  HOUSE.forEach(b=>{if(!vis(b.x,b.w))return;const y=HZ-22-b.y-b.h;rect(b.x,y,b.w,b.h+44,tint(b.c));rect(b.x-2,y-5,b.w+4,6,css(mixA(mixA(hex(b.c),[11,42,60],.3),P.amb,P.k)));const on=b.s<P.lit*.75;c.fillStyle=on?WARM:tint("#6FA3B5");c.fillRect(b.x+8,y+11,9,11);c.fillRect(b.x+b.w-18,y+11,9,11)});
  quay(6360,7900);
  // 자갈치 시장: 갈매기 날개 지붕
  const jx=6640;rect(jx,HZ-108,360,98,tint("#F4F7F8"));windows(jx,HZ-96,360,86,31,{gx:30,gy:34,ww:20,wh:19,glass:"#7FB6C8"});c.fillStyle=tint("#2C93B0");for(let i=0;i<3;i++){const a=jx-16+i*130;c.beginPath();c.moveTo(a,HZ-118);c.quadraticCurveTo(a+34,HZ-178,a+66,HZ-132);c.quadraticCurveTo(a+98,HZ-178,a+132,HZ-118);c.quadraticCurveTo(a+98,HZ-146,a+66,HZ-112);c.quadraticCurveTo(a+34,HZ-146,a,HZ-118);c.fill()}
  // 야시장 좌판
  for(let i=0;i<9;i++){const a=7030+i*68,y=HZ-10;rect(a+4,y-26,52,26,tint("#FBF7EE"));c.fillStyle=P.lit>.3?WARM:tint("#DCE9EC");c.fillRect(a+4,y-42,52,16);c.fillStyle=tint(["#FF7A59","#0095B6","#FFB703"][i%3],.7);c.beginPath();c.moveTo(a-5,y-40);c.lineTo(a+8,y-62);c.lineTo(a+52,y-62);c.lineTo(a+65,y-40);c.fill()}
  c.strokeStyle=tint("#0B2A3C",.5);c.lineWidth=2;c.beginPath();for(let i=0;i<5;i++){const a=7026+i*124;c.moveTo(a,HZ-96);c.quadraticCurveTo(a+62,HZ-74,a+124,HZ-96)}c.stroke();c.fillStyle=P.lit>.3?"#FFE7AE":tint("#FFFFFF");for(let i=0;i<30;i++){const t=(i%6)/6,a=7026+Math.floor(i/6)*124;c.beginPath();c.arc(a+t*124,HZ-96+44*t*(1-t)+4,5,0,7);c.fill()}
  // 어선
  [[6800,64,"#F7F4EC"],[7240,92,"#2C93B0"]].forEach((b,i)=>{const yb=HZ+b[1]+Math.sin(T*.0012+i)*3;c.fillStyle=tint(b[2]);c.beginPath();c.moveTo(b[0]-66,yb-22);c.quadraticCurveTo(b[0],yb-12,b[0]+78,yb-34);c.lineTo(b[0]+54,yb+6);c.lineTo(b[0]-54,yb+6);c.fill();rect(b[0]-34,yb-50,40,32,tint("#FFFFFF"));rect(b[0]-28,yb-44,12,11,P.lit>.3?WARM:tint("#9CC7D3"));c.strokeStyle=tint("#F7F4EC");c.lineWidth=3;c.beginPath();c.moveTo(b[0]+22,yb-26);c.lineTo(b[0]+22,yb-90);c.stroke();if(P.lit>.3){c.fillStyle="#FFF3CF";c.beginPath();c.arc(b[0]+22,yb-92,6,0,7);c.fill()}});
 }
 function oryukdo(){
  if(!vis(8100,1400))return;const k=css(mixA(hex("#4C7C7C"),P.amb,P.k*1.05)),k2=css(mixA(hex("#6E9C90"),P.amb,P.k*1.05));
  [[8300,150,86],[8490,120,128],[8650,170,150],[8980,140,104],[9150,190,168]].forEach((b,i)=>{const[x,w,h]=b;poly([[x-w*.6,HZ+4],[x-w*.44,HZ-h*.5],[x-w*.18,HZ-h],[x+w*.14,HZ-h*.92],[x+w*.38,HZ-h*.44],[x+w*.56,HZ+4]],k);poly([[x-w*.18,HZ-h],[x+w*.14,HZ-h*.92],[x+w*.24,HZ-h*.66],[x-w*.3,HZ-h*.72]],k2);c.fillStyle="#fff";c.globalAlpha=.3;c.fillRect(x-w*.62,HZ+2,w*1.2,3);c.globalAlpha=1});
  const lx=9160,ly=HZ-166;c.save();c.globalAlpha=.09*P.lit;const a=Math.sin(T*.0005)*.16;c.translate(lx,ly-58);c.rotate(a);poly([[0,-3],[-1300,-120],[-1300,110],[0,3]],"#FFF0C4");c.restore();
  poly([[lx-11,ly+4],[lx-7,ly-50],[lx+7,ly-50],[lx+11,ly+4]],tint("#F7F4EC",.6));rect(lx-9,ly-64,18,14,"#FFE7AE");poly([[lx-11,ly-64],[lx,ly-78],[lx+11,ly-64]],tint("#E8503A",.6));
 }
 function gulls(){if(P.lit>.7)return;c.strokeStyle="#fff";c.globalAlpha=.95*(1-P.lit);c.lineWidth=3.2;c.lineCap="round";c.beginPath();for(let i=0;i<5;i++){const X=((i*390+T*.03*(1+i%2*.5)-cam*.5)%(vw+300)+(vw+300))%(vw+300)-150,y=290+i*37%120+Math.sin(T*.001+i*2)*12,f=Math.sin(T*.006+i)*6;c.moveTo(X-17,y-4-f);c.quadraticCurveTo(X-7,y-11,X,y);c.quadraticCurveTo(X+7,y-11,X+17,y-4-f)}c.stroke();c.globalAlpha=1;c.lineCap="butt"}
 return {
  size(hz){const d=Math.min(window.devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;const w=Math.round(W*d),h=Math.round(H*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}narrow=w/h<.9;S=h/1000*(narrow?.6:1);vw=w/S;Y0=narrow?HZ-(hz||.585)*h/S:0},
  draw(s,now,hour,cx){
   T=now;tints={};s=clamp(s,0,KEY.length-1);const i=Math.min(KEY.length-2,Math.floor(s)),t=s-i,a=KEY[i],b=KEY[i+1],h=hour||lerp(a.h,b.h,t);
   // 세로 화면: 명소를 가운데로 당기고 수평선을 올려 패스 자리를 비운다
   const shift=narrow?[-30,-330,290,30,-60,-40,120]:[0,0,0,0,0,0,0];
   cam=lerp(a.x+shift[i],b.x+shift[i+1],t)+(narrow?0:-40);P=pal(h);if(cx!=null)cam=cx;
   c.setTransform(S,0,0,S,0,-Y0*S);
   const sun=sky(h);clouds();hills();back();sea(sun);
   c.save();c.translate(vw/2-cam,0);mids();haeundae();bridge(s);munhyeon();port();nampo();oryukdo();c.restore();gulls();
   return {h,dark:h>18.1};
  }};
}
window.BusanScene=make;
})();
