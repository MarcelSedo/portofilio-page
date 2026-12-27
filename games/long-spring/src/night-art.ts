// @ts-nocheck
/**
 * The night: everything the land of the story is made of, painted once and stamped.
 * Trees are a few round masses in one tone with their edge in their own darker shade, so they never ask to be looked at;
 * only what matters (the rider, the king, what must be jumped) has a dark line.
 *
 * One king hunts her all night and changes from hour to hour: see `kingArt`. Everything by the road that is a memory is
 * one dark tone (`WAYSIDE`), and the shadows that run across the land are cut like slides of a magic lantern (`LANTERN`).
 */
import { bake, type Spr } from "./bake";

const TAU = Math.PI * 2;
let g: CanvasRenderingContext2D;
/** paint into this context for as long as `fn` runs */
export function paintOn(ctx: CanvasRenderingContext2D, fn: () => void) {
  const was = g;
  g = ctx;
  try { fn(); } finally { g = was; }
}
let sd=7;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>{a=hex(a);b=hex(b);return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const dk=(c,t=.45)=>mix(c,'#1c1430',t),lt=(c,t=.3)=>mix(c,'#ffc987',t);
const el=(x,y,a,b=a,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,TAU)};
const pth=(p,close=true)=>{g.beginPath();g.moveTo(...p[0]);for(const q of p.slice(1))q.length==2?g.lineTo(...q):q.length==4?g.quadraticCurveTo(...q):g.bezierCurveTo(...q);close&&g.closePath()};
let SH=false; // shadow pass: everything one flat tone
const fill=(c?)=>{g.fillStyle=SH?'#000':c;g.fill()},line=(c,w=1.1)=>{if(SH)return;g.strokeStyle=c;g.lineWidth=w;g.lineJoin=g.lineCap='round';g.stroke()};
let SNOW=0,SUN='#f0c070',SUNK=.24;
function crown(B,col){
  for(const b of B){el(b[0],b[1],b[2]+1.1,(b[3]||b[2])+1.1);fill(dk(col,.42))}
  for(const b of B){el(b[0],b[1],b[2],b[3]||b[2]);fill(col)} if(SH)return;
  // the same shape again, smaller and a little towards the sun: one light, no spots
  g.save();g.beginPath();for(const b of B){g.moveTo(b[0]+b[2],b[1]);g.ellipse(b[0],b[1],b[2],b[3]||b[2],0,0,TAU)}g.clip();
  const lay=(k,dx,dy,c)=>{g.beginPath();for(const b of B){const x=b[0]+dx,y=b[1]+dy,a=b[2]*k,h=(b[3]||b[2])*k;g.moveTo(x+a,y);g.ellipse(x,y,a,h,0,0,TAU)}g.fillStyle=c;g.fill()};
  const lo=Math.max(...B.map(b=>b[1])),hi=Math.min(...B.map(b=>b[1]));
  lay(1.3,0,0,dk(col,.2));lay(.97,-1.6,-3.4,col);
  const T0=B;B=B.filter(b=>b[1]<=hi+(lo-hi)*.55);if(SNOW)lay(.9,-1.5,-7.5,'#dfe8f4');else lay(.7,-3,-5.5,mix(col,SUN,SUNK));B=T0;
  g.restore()}
const trunk=(w,h,c)=>{pth([[-w*1.7,1],[-w*.9,-1,-w*.8,-9],[-w*.6,-h],[w*.6,-h],[w*.8,-9],[w*.9,-1,w*1.7,1],[0,-2,-w*1.7,1]]);fill(c);line(dk(c,.5),1)};
const T={
 oak(c='#5f7440'){trunk(5.4,40,'#5d4636');crown([[-15,-52,14],[15,-51,14.5],[0,-46,15],[-10,-68,14],[11,-69,14],[0,-78,12]],c)},
 birch(c='#8d8f4a'){trunk(3,56,'#cbbfae');if(!SH){g.strokeStyle='#5b4c50';g.lineWidth=1.1;for(const y of[-12,-21,-28,-37]){g.beginPath();g.moveTo(-2,y);g.lineTo(.8,y-.6);g.stroke()}}crown([[0,-54,11,13],[-5,-70,10,13],[6,-73,9.5,13],[0,-90,8,12]],c)},
 willow(c='#7c8a4e'){trunk(5,40,'#5a483c');crown([[-17,-46,10,17],[17,-46,10,17],[-7,-42,9,16],[7,-42,9,16],[-10,-62,13,12],[10,-62,13,12],[0,-70,14,11]],c);if(!SH){g.strokeStyle=dk(c,.32);g.lineWidth=.9;for(const x of[-20,-13,-6,2,9,17]){g.beginPath();g.moveTo(x*.8,-58);g.quadraticCurveTo(x*1.1,-45,x*1.05,-33);g.stroke()}}},
 yew(c='#3c5446'){trunk(5,22,'#4e3a36');crown([[-11,-28,12,13],[11,-28,12,13],[0,-30,12,14],[-6,-48,11,14],[7,-48,10.5,14],[0,-66,8,13]],c)},
 apple(c='#74844a'){trunk(4.6,28,'#66493a');crown([[-14,-40,12.5],[14,-40,12.5],[0,-37,13],[-7,-52,12],[8,-52,12]],c);if(!SH)for(const[x,y]of[[-17,-37],[-6,-33],[7,-41],[17,-35],[-9,-51],[4,-54]]){el(x,y,1.9);fill('#b8513c')}},
 bare(){const c='#54444a';trunk(4.2,34,c);const br=(x,y,a,l,w,d)=>{const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;g.strokeStyle=SH?'#000':c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+X)/2+2,(y+Y)/2,X,Y);g.stroke();if(d)for(const q of[-.5,.42])br(X,Y,a+q,l*.66,w*.62,d-1)};br(0,-32,-2.1,20,4,3);br(0,-30,-1.0,18,3.8,3)},
 bush(c='#5c7043'){crown([[-9,-7,8],[8,-7,8.5],[0,-11,9]],c)},
 rock(c='#7c7680'){pth([[-15,1],[-19,-10,-9,-16],[0,-21,9,-14],[19,-9,15,1],[0,5,-15,1]]);fill(c);line(dk(c,.45),1.1);if(!SH){g.globalAlpha=.45;pth([[-10,-13],[0,-20,8,-13],[0,-11,-10,-13]]);fill(lt(c,.6));g.globalAlpha=1}},
 stone(c='#7c7680'){el(0,-4,8,5.4);fill(c);line(dk(c,.45),1);if(!SH){g.globalAlpha=.4;el(-1.5,-6.6,4.6,1.9);fill(lt(c,.6));g.globalAlpha=1}},
 stump(){pth([[-9,-10],[-9,-3,-13,1],[0,4,13,1],[9,-3,9,-10]]);fill('#5d4636');line('#2e2230',1.1);el(0,-10,9,3.7);fill('#b08a62');line('#4c3630',1);if(!SH){el(0,-10,4.6,1.8);line('#8a6648',.8)}},
 // to be jumped: a firm dark line, like all that can hurt her
 log(a=-.16,l=46){g.save();g.rotate(a);const c='#6d5040';pth([[-l,-11],[-l*.3,-14,l*.2,-11],[l,-10],[l+5,-5,l,0],[l*.1,3,-l*.4,1],[-l,0]]);fill(c);line('#1f1626',1.7);el(-l,-5.5,3.6,5.6);fill('#c09a6c');line('#1f1626',1.4);el(-l,-5.5,1.6,2.8);line('#8a6648',.8);if(!SH){pth([[l*.25,-10],[l*.32,-19],[l*.4,-20],[l*.38,-10]]);fill(c);line('#1f1626',1.4);g.globalAlpha=.9;pth([[-l*.55,-12.4],[-l*.3,-15.4,l*.02,-12.6],[-l*.02,-8,-l*.16,-9],[-l*.3,-6,-l*.55,-12.4]]);fill('#7d8a4a');g.globalAlpha=1}g.restore()},
 wall(len=120,seed=3){let q=seed*7919+11;const r=()=>{q=(q*16807)%2147483647;return q/2147483647};const L=-len/2,E=len/2,c='#827a80',by=x=>Math.sin((x+len)*.03)*3,D='#1f1626';
  const st=(x,y,w,h,col,t=0,lw=.9)=>{g.save();g.translate(x,y);g.rotate(t);const k=()=>(r()-.5)*1.3;pth([[-w/2+k(),-h/2+1],[-w/2+.6,-h/2-.2,-w/2+2,-h/2+k()*.6],[w/2-2,-h/2+k()*.6],[w/2-.4,-h/2,w/2+k()*.6,-h/2+1.6],[w/2+k()*.5,h/2-1.4],[w/2-.5,h/2,w/2-2,h/2],[-w/2+2,h/2],[-w/2,h/2,-w/2+k()*.5,h/2-1.6]]);fill(col);line(dk(c,.62),lw);g.restore()};
  // the body behind the stones, one firm dark edge round all of it
  g.beginPath();g.moveTo(L-1.5,by(L)+1);for(let x=L;x<=E-20;x+=6)g.lineTo(x,by(x)-15);g.lineTo(E-12,by(E)-10);g.lineTo(E,by(E)+1);for(let x=E;x>=L;x-=6)g.lineTo(x,by(x)+1.5);g.closePath();fill('#4b4250');line(D,2.6);
  for(const[y,h]of[[-3,7],[-10,7]]){let x=L+(y<-5?3:0);const end=E-(y<-5?18:4);while(x<end-5){const w=Math.min(end-x,9+r()*11);st(x+w/2,y+by(x+w/2),w-.8,h-.6,mix(c,r()<.5?'#6a6272':'#9a9088',r()*.55));x+=w}}
  let x=L+3;while(x<E-24){const w=4.6+r()*3.4,h=7.5+r()*3.5;st(x+w/2,-13.5-h/2+by(x),w,h,mix(c,'#a79c92',.15+r()*.4),.1+r()*.16,1.5);x+=w+.3}
  st(E+7,1,10,6,mix(c,'#6a6272',.3),.3,1.5);st(E-9,3.5,9,6,c,-.25,1.5);
  if(SNOW&&!SH){g.strokeStyle='#e6eef8';g.lineWidth=3;g.lineCap='round';g.beginPath();for(let x=L+4;x<E-26;x+=7)g.lineTo(x,by(x)-22.5+Math.sin(x)*1);g.stroke()}
  else if(!SH){g.globalAlpha=.85;for(const f of[.22,.55]){const X=L+len*f;pth([[X-9,by(X)-13],[X-4,by(X)-17,X+8,by(X)-13],[X+5,by(X)-7,X+1,by(X)-10],[X-5,by(X)-6,X-9,by(X)-13]]);fill('#6f7f4c')}g.globalAlpha=1}},
 cross(c='#8a8896'){pth([[-10,1],[-9,-6],[-4,-7],[-3.4,-27],[-13,-26],[-13,-35],[-3.6,-34.6],[-4,-46],[4,-46],[3.6,-34.6],[13,-35],[13,-26],[3.4,-27],[4,-7],[9,-6],[10,1]]);fill(c);line('#1f1626',1.5);if(SNOW&&!SH){g.strokeStyle='#e9f0f9';g.lineWidth=2.6;g.lineCap='round';for(const[a,b,y]of[[-3,3,-46.6],[-12,-5,-35.6],[5,12,-35.6]]){g.beginPath();g.moveTo(a,y);g.lineTo(b,y);g.stroke()}}},
 slab(c='#85828f'){pth([[-10,1],[-10,-19],[-10,-29,0,-29],[10,-29,10,-19],[10,1]]);fill(c);line('#1f1626',1.5);if(SNOW&&!SH){g.strokeStyle='#e9f0f9';g.lineWidth=2.8;g.lineCap='round';g.beginPath();g.moveTo(-8,-24);g.quadraticCurveTo(-5,-29,0,-29.4);g.quadraticCurveTo(5,-29,8,-24);g.stroke()}},
 // far off to the side: somebody is home
 hut(){pth([[-34,0],[-34,-22],[34,-22],[34,0]]);fill('#8d7c78');line(dk('#8d7c78',.45),1.1);pth([[-43,-18],[-30,-48,0,-52],[30,-48,43,-18],[0,-26,-43,-18]]);fill('#6d5844');line(dk('#6d5844',.45),1.1);if(SH)return;g.globalAlpha=.4;pth([[-33,-31],[-20,-49,0,-50],[-12,-40,-33,-31]]);fill('#e0a060');g.globalAlpha=1;
  g.fillStyle='#ffd27a';g.fillRect(-20,-16,10,9);g.fillRect(10,-16,10,9);pth([[-5,0],[-5,-12],[0,-18,5,-12],[5,0]]);fill('#3a2a34');g.strokeStyle='#4e3a36';g.lineWidth=1;for(const x of[-15,15]){g.beginPath();g.moveTo(x,-16);g.lineTo(x,-7);g.moveTo(x-5,-11.5);g.lineTo(x+5,-11.5);g.stroke()}},
};
// the scene by the road: one dark tone, and the fire only touches the edge nearest to it
function dancer(x,y,o){g.save();g.translate(x,y);g.scale(1.14,1.14);const c='#2b2038',e=o.lit;
  g.fillStyle=c;if(o.w){pth([[-3.4,-27],[-5,-17,-13+o.s,0],[0,3.5,12+o.s,0],[5,-16,3.4,-27]]);g.fill();}
  else{pth([[-4.6,-29],[-6.4,-14,-7,-7],[-5.5,1],[-1.6,1],[0,-10],[2.4,1],[6.2,1],[6.6,-10,4.8,-29]]);g.fill()}
  el(0,-33,4.2,4.8);g.fill(); if(o.w){pth([[-3,-37],[-8,-34,-9-o.s*.5,-20],[-5,-18],[-3,-26,0,-30]]);g.fill()}
  if(o.crown){pth([[-4.6,-36],[-5.2,-42.5],[-2.3,-39.4],[0,-43.6],[2.3,-39.4],[5.2,-42.5],[4.6,-36]]);g.fillStyle='#c79a4a';g.fill()}
  g.strokeStyle=c;g.lineWidth=2.8;g.lineCap='round';g.lineJoin='round';for(const a of o.arms){g.beginPath();g.moveTo(a[0]>0?3:-3,-25);g.quadraticCurveTo(a[2],a[3],a[0],a[1]);g.stroke()}
  if(e){g.strokeStyle='#e08a4a';g.lineWidth=1;g.globalAlpha=.75;g.beginPath();const q=e;g.moveTo(q*4.2,-34);g.quadraticCurveTo(q*4.8,-28,q*4,-25);g.quadraticCurveTo(q*(o.w?5.4:6.6),-14,q*(o.w?11.5:6.4)+(o.w?o.s:0),-1);g.stroke();g.globalAlpha=1}
  g.restore()}
function fire(x,y){g.save();g.translate(x,y);g.strokeStyle='#3a2830';g.lineWidth=4;g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.moveTo(-9*s,1);g.lineTo(8*s,-4);g.stroke()}
  for(const[c,k]of[['#d9662e',1],['#f2a13e',.68],['#ffe0a0',.36]]){g.save();g.scale(k,k);pth([[-10,-2],[-13,-14,-4,-20],[-5,-28,1,-34],[2,-25,8,-20],[14,-12,9,-2],[0,3,-10,-2]]);g.fillStyle=c;g.fill();g.restore()}g.restore()}
// the king: still a man, almost. He only holds out his hand to be danced with
function king(x,y){g.save();g.translate(x,y);if(SH){pth([[-9,-86],[-22,-60,-26,0],[26,0],[22,-60,9,-86]]);fill();el(0,-94,8,11);fill();pth([[-9,-101],[-10,-114],[-4,-107],[0,-117],[4,-107],[10,-114],[9,-101]]);fill();g.strokeStyle='#000';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(-10,-76);g.quadraticCurveTo(-40,-66,-52,-36);g.stroke();g.restore();return}
  const L='#170f1e',rob='#5e2430';
  pth([[-10,-84],[-24,-58,-29,-3],[-20,2,-15,-3],[-8,4,0,-1],[8,4,15,-3],[21,2,29,-3],[24,-58,10,-84]]);g.fillStyle=rob;g.fill();g.save();g.clip();pth([[-3,-84],[-2,-40,-6,4],[30,4],[24,-58,10,-84]]);g.fillStyle='#44192a';g.fill();g.strokeStyle='#33121f';g.lineWidth=1.3;for(const a of[-15,-8,9,17]){g.beginPath();g.moveTo(a*.35,-70);g.quadraticCurveTo(a*.8,-34,a*1.15,2);g.stroke()}g.restore();pth([[-10,-84],[-24,-58,-29,-3],[-20,2,-15,-3],[-8,4,0,-1],[8,4,15,-3],[21,2,29,-3],[24,-58,10,-84]]);line(L,1.8);
  // the hanging arm, too long
  pth([[11,-80],[24,-62,24,-26],[18,-26],[16,-52,8,-66]]);g.fillStyle='#44192a';g.fill();line(L,1.6);pth([[18.5,-26],[17,-14,20,-6],[21,-14],[22.5,-5],[24,-14],[25.5,-8],[25,-20,23.5,-26]]);g.fillStyle='#b9aeb0';g.fill();line(L,1.2);
  // the offered one
  pth([[-11,-80],[-34,-74,-47,-48],[-41,-43],[-30,-62,-8,-64]]);g.fillStyle=rob;g.fill();line(L,1.6);pth([[-47,-48],[-56,-42,-61,-33],[-54,-38],[-57,-28],[-50,-35],[-51,-26],[-45,-34],[-41,-43]]);g.fillStyle='#c9bebc';g.fill();line(L,1.2);
  // fur, face, crown
  pth([[-13,-84],[-6,-74,0,-76],[7,-73,13,-84],[0,-92,-13,-84]]);g.fillStyle='#a79a94';g.fill();line(L,1.5);
  pth([[-8,-97],[-9,-84,0,-78],[9,-84,8,-97],[0,-104,-8,-97]]);g.fillStyle='#8d8086';g.fill();line(L,1.5);pth([[-8,-93],[-10,-78,0,-70],[10,-78,8,-93],[4,-84,0,-85],[-4,-84,-8,-93]]);g.fillStyle='#33222a';g.fill();
  for(const s of[-1,1]){el(s*3.4,-93,1.9,1.5);g.fillStyle='#17101c';g.fill();el(s*3.4,-93,.8);g.fillStyle='#ffd98a';g.fill()}
  pth([[-9,-98],[-10.5,-111],[-4.6,-104.5],[0,-115],[4.6,-104.5],[10.5,-111],[9,-98],[0,-101,-9,-98]]);g.fillStyle='#c9973f';g.fill();line(L,1.5);g.restore()}


let NOSOFT=false;
const soft=(x,y,a,b,c,al,r=0,inner=.35)=>{if(NOSOFT)return;g.save();g.translate(x,y);g.rotate(r);g.scale(1,b/a);const q=g.createRadialGradient(0,0,a*inner,0,0,a);const[h1,h2,h3]=hex(c);q.addColorStop(0,`rgba(${h1},${h2},${h3},${al})`);q.addColorStop(1,`rgba(${h1},${h2},${h3},0)`);g.fillStyle=q;g.fillRect(-a,-a,2*a,2*a);g.restore()};
const fo=(c,w=1.5,l='#170f1e')=>{g.fillStyle=c;g.fill();if(w){g.strokeStyle=l;g.lineWidth=w;g.lineJoin=g.lineCap='round';g.stroke()}};
const crownG=(x,y,s,t=0)=>{g.save();g.translate(x,y);g.rotate(t);g.scale(s,s);pth([[-9,0],[-10.5,-13],[-4.6,-6.5],[0,-17],[4.6,-6.5],[10.5,-13],[9,0],[0,-3,-9,0]]);fo('#c9973f',1.4/s);g.restore()};
// down on his hands: the cloak has become a back
function crawl(x,y,o={}){g.save();g.translate(x,y);const F=o.fur,rob=F?'#4a4452':'#5a2330',dd=F?'#35303f':'#3f1826',hand=F?'#2c2733':'#b9aeb0';
  if(SH){pth([[-40,0],[-44,-46,-14,-62],[0,-68,14,-62],[44,-46,40,0]]);fill();el(0,-42,13,15);fill();g.restore();return}
  const back=[[-20,-6],[-40,-20,-34,-46],[-28,-68,-8,-68],[0,-73,8,-68],[28,-68,34,-46],[40,-20,20,-6],[10,-14],[0,-5],[-9,-14],[-20,-6]];pth(back);fo(rob,1.8);
  g.save();pth(back);g.clip();for(const k of[-24,-13,13,24]){g.beginPath();g.moveTo(k*.4,-70);g.quadraticCurveTo(k*1.2,-44,k*1.3,-6);g.strokeStyle=dd;g.lineWidth=2;g.stroke()}g.restore();
  if(F)for(const[a,b]of[[-30,-58],[-20,-68],[-8,-73],[8,-73],[20,-68],[30,-58]]){pth([[a-5,b+5],[a+(a<0?-2:2),b-6],[a+5,b+5]]);fo(rob,0)}
  for(const s of[-1,1]){pth([[s*24,-50],[s*46,-34,s*40,-6],[s*33,-6],[s*34,-28,s*16,-36]]);fo(rob,1.6);pth([[s*40,-7],[s*47,1],[s*41,-1],[s*41,5],[s*36.5,0],[s*33,5],[s*32,-1],[s*27,2],[s*32,-7]]);fo(hand,1.2)}
  if(F){for(const s of[-1,1]){pth([[s*4,-46],[s*15,-62],[s*14,-40]]);fo(rob,1.5)}pth([[-13,-46],[-14,-32,-6,-26],[-5,-16,0,-13],[5,-16,6,-26],[14,-32,13,-46],[0,-56,-13,-46]]);fo('#5a5362',1.6);pth([[-3,-18],[0,-22,3,-18],[0,-13,-3,-18]]);fo('#17101c',0);for(const s of[-1,1]){pth([[s*3,-37],[s*7,-42,s*11,-39],[s*7,-34,s*3,-37]]);fo('#ffd98a',1)}for(const s of[-1,1]){pth([[s*4.6,-23],[s*4.2,-15],[s*2.2,-19]]);fo('#e9e0d4',.8)}crownG(0,-50,.86,.1)}
  else{pth([[-9,-46],[-11,-30,-6,-20],[0,-13,6,-20],[11,-30,9,-46],[0,-55,-9,-46]]);fo('#857a80',1.6);pth([[-6,-30],[-6,-18,0,-15],[6,-18,6,-30],[0,-26,-6,-30]]);fo('#241318',1);for(const k of[-3.4,0,3.4]){pth([[k-1.4,-28],[k,-23.6],[k+1.4,-28]]);fo('#e9e0d4',0)}for(const s of[-1,1]){el(s*3.8,-38,2.2,1.7);fo('#17101c',0);el(s*3.8,-38,.9);fo('#ffd98a',0)}crownG(0,-47,.9,-.12)}
  g.restore()}
// after the cup: he stands again, and what was a face is a mouth
function maw(x,y){g.save();g.translate(x,y);if(SH){pth([[-12,-88],[-28,-60,-34,0],[34,0],[28,-60,12,-88]]);fill();el(0,-98,16,18);fill();g.restore();return}
  const rob='#4c1c2a',L='#120b18';pth([[-13,-86],[-30,-58,-38,-2],[-31,-10],[-27,4],[-20,-7],[-13,5],[-6,-5],[2,6],[8,-6],[16,4],[21,-8],[28,3],[31,-9],[38,-1],[30,-58,13,-86]]);fo(rob,1.9,L);
  for(const s of[-1,1]){pth([[s*12,-82],[s*44,-78,s*56,-44],[s*50,-41],[s*36,-62,s*10,-62]]);fo('#3a1522',1.7,L);pth([[s*56,-44],[s*68,-30],[s*60,-35],[s*63,-22],[s*55,-33],[s*53,-20],[s*50,-34],[s*44,-26],[s*50,-41]]);fo('#a99ea4',1.2,L)}
  const M=[[-15,-98],[-22,-122,0,-124],[22,-122,15,-98],[13,-74,0,-72],[-13,-74,-15,-98]];pth(M);fo('#6b2430',2,L);el(0,-99,11.5,19);fo('#0f0710',1.4,L);
  for(let k=0;k<12;k++){const a=k/12*TAU,X=Math.cos(a)*11.5,Y=-99+Math.sin(a)*19;pth([[X-Math.sin(a)*2.8,Y+Math.cos(a)*2.8],[Math.cos(a)*4.6,-99+Math.sin(a)*(10+k%3)],[X+Math.sin(a)*2.8,Y-Math.cos(a)*2.8]]);fo('#e9e0d0',.7,L)}
  crownG(0,-119,1.05);g.restore()}
// morning: he is a hill with a crown
function colossus(x,y){g.save();g.translate(x,y);if(SH){pth([[-96,0],[-120,-110,-50,-150],[0,-175,50,-150],[120,-110,96,0]]);fill();g.restore();return}const c='#4a4450',L='#150e1a';
  for(const s of[-1,1]){pth([[s*18,-40],[s*26,4],[s*64,4],[s*62,-46]]);fo('#3b3542',2.2,L)}
  pth([[-66,-30],[-98,-92,-62,-136],[-30,-164,0,-162],[30,-164,62,-136],[98,-92,66,-30],[30,-14,0,-18],[-30,-14,-66,-30]]);fo(c,2.6,L);
  g.save();g.clip();for(const[a,b,r]of[[-44,-120,34],[40,-126,34],[0,-146,30]]){el(a,b,r,r*.6);g.fillStyle='#5f5764';g.fill()}
  // he is made of what he trampled: roots run through him, and the green is still burning inside
  g.lineCap='round';for(const P of[[[-60,-40],[-40,-70,-52,-104],[-40,-126,-20,-134]],[[-30,-24],[-14,-50,-26,-80]],[[54,-36],[30,-62,48,-96],[40,-120,22,-132]],[[20,-22],[26,-48,14,-74]],[[-4,-20],[4,-40,-4,-62]]]){g.beginPath();g.moveTo(...P[0]);P.slice(1).forEach(q=>g.quadraticCurveTo(...q));g.strokeStyle='#2a2331';g.lineWidth=5;g.stroke();g.strokeStyle='#6a5a58';g.lineWidth=2;g.stroke()}
  for(const P of[[[-14,-66],[-8,-52],[-16,-42],[-9,-28]],[[12,-70],[6,-54],[16,-44]]]){pth(P,false);g.strokeStyle='#4f9a4c';g.lineWidth=3.4;g.stroke();pth(P,false);g.strokeStyle='#d4efa8';g.lineWidth=1.2;g.stroke()}g.restore();
  for(const s of[-1,1]){pth([[s*62,-130],[s*122,-112,s*118,-40],[s*112,-14],[s*82,-14],[s*88,-62,s*56,-86]]);fo('#443e4b',2.4,L);pth([[s*112,-16],[s*126,4],[s*114,0],[s*112,12],[s*102,0],[s*94,12],[s*90,0],[s*78,8],[s*82,-16]]);fo('#8f868e',1.6,L)}
  // the rags of the red cloak, on the shoulders
  for(const k of[-1,1]){pth([[k*10,-142],[k*50,-156,k*78,-124],[k*84,-92],[k*72,-102],[k*66,-80],[k*55,-100],[k*46,-86],[k*38,-108],[k*24,-104],[k*14,-124]]);fo('#5a2030',2,L)}
  // no face left, only the beard, two small lights and the teeth
  pth([[-15,-122],[-19,-98,-11,-86],[-8,-70],[-4,-82],[0,-64],[4,-82],[8,-70],[11,-86],[19,-98,15,-122],[0,-134,-15,-122]]);fo('#231a28',2,L);for(const k of[-1,1]){pth([[k*3,-112],[k*6,-115],[k*11,-113.4],[k*7,-109.6]]);fo('#ffdf9a',0)}
  pth([[-10,-99],[-5,-95],[0,-98],[5,-95],[10,-99],[6,-88],[0,-85],[-6,-88]]);fo('#0f0a14',1,L);for(const k of[-7,-3.5,0,3.5,7]){pth([[k-1.6,-97.4],[k,-90.5],[k+1.6,-97.4]]);fo('#d9cfc0',0)}
  crownG(0,-122,1.75,.09);
  // what grew on him in the meantime
  for(const[a,b,k]of[[-58,-134,.55],[56,-138,.5]]){g.save();g.translate(a,b);g.scale(k,k);T.bare();g.restore()}
  g.restore()}
function pit(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);soft(0,-4,74,44,'#58a850',.34,0,.1);
  g.strokeStyle='#1c1522';g.lineCap='round';for(const[a,l]of[[.2,48],[1.3,30],[2.5,46],[3.5,44],[4.4,28],[5.7,46]]){g.lineWidth=2;g.beginPath();g.moveTo(Math.cos(a)*24,Math.sin(a)*10);g.lineTo(Math.cos(a+.12)*l*.8,Math.sin(a+.12)*l*.36);g.lineTo(Math.cos(a-.06)*l,Math.sin(a-.06)*l*.42);g.stroke()}
  const hole=[[-33,1],[-31,-9,-16,-11],[-4,-15,9,-12],[27,-12,33,-1],[30,9,13,11],[-2,15,-15,11],[-31,10,-33,1]];pth(hole);fo('#2c2331',2);g.save();g.clip();el(1,4,30,11);g.fillStyle='#0f0a14';g.fill();el(0,9,22,6);g.fillStyle='#2f6a38';g.fill();el(0,10,13,3.6);g.fillStyle='#8fd07a';g.fill();g.restore();
  for(const[a,h,k]of[[-15,24,.8],[-3,36,1],[11,27,.85],[19,17,.6]]){for(const[c,m]of[['#3f8a48',1],['#86c46a',.6],['#dcefb0',.28]]){g.save();g.translate(a,8);g.scale(k*m,m);pth([[-7,0],[-9,-h*.45,-2,-h*.62],[-4,-h*.85,2,-h],[2,-h*.7,6,-h*.5],[9,-h*.2,6,0],[0,3,-7,0]]);g.globalAlpha=.92;g.fillStyle=c;g.fill();g.restore()}}
  g.save();g.beginPath();g.rect(-40,2,80,20);g.clip();pth(hole);g.strokeStyle='#170f1e';g.lineWidth=2;g.stroke();g.restore();g.restore()}
function candle(x,y){soft(x,y-14,46,34,'#ffb860',.5,0,.03);g.save();g.translate(x,y);pth([[-3,0],[-2.8,-9],[2.8,-9],[3,0]]);fo('#e9dcc0',1);pth([[0,-19],[4,-13,1.6,-10],[-1.6,-10],[-4,-13,0,-19]]);fo('#ffd988',0);g.restore()}
// people of the memory: one dark tone
function kneel(x,y){const c='#2b2038';g.save();g.translate(x,y);pth([[-12,0],[-14,-14,-3,-22],[4,-24,8,-18],[8,-10,14,-1],[14,2,-12,2,-12,0]]);g.fillStyle=c;g.fill();el(9,-23,4.6,4.4);g.fill();g.strokeStyle=c;g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(5,-17);g.lineTo(17,-9);g.stroke();g.restore()}
function woman(x,y,f=1,kid=0){g.save();g.translate(x,y);g.scale(f,1);dancer(0,0,{w:1,s:0,arms:[[-8,-16,-7,-22],[11,-13,9,-20]],lit:0});if(kid){g.save();g.translate(17,1);g.scale(.62,.62);dancer(0,0,{w:1,s:0,arms:[[-9,-24,-7,-24],[8,-15,8,-20]],lit:0});g.restore()}g.restore()}

/* ---------------- the magic lantern: figures ~150 high, cut out of the dark, a few poses a second ---------------- */
const lel=(x,y,a,b=a,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,TAU);g.fill()};
const LP=p=>{g.beginPath();g.moveTo(...p[0]);for(const q of p.slice(1))q.length==2?g.lineTo(...q):q.length==4?g.quadraticCurveTo(...q):g.bezierCurveTo(...q);g.closePath();g.fill()};
const limb=(p,w)=>{g.beginPath();g.moveTo(...p[0]);p.length==3?g.quadraticCurveTo(...p[1],...p[2]):g.lineTo(...p[1]);g.lineWidth=w;g.lineCap='round';g.stroke()};
const lcrown=(x,y,r=0,s=1)=>{g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);LP([[-9,1],[-10,-12],[-5,-5],[0,-15],[5,-5],[10,-12],[9,1]]);g.restore()};
function couple(k){const a=k/8*TAU,co=Math.cos(a),si=Math.sin(a),d=20*co,sw=(k%2?1:-1);
 const man=()=>{const x=-d;limb([[x-5,-62],[x-7-co*4,-30],[x-9-co*8,0]],9);limb([[x+5,-62],[x+9+co*5,-32],[x+8+co*10*sw,0]],9);LP([[x-13,-116],[x-16,-80,x-15,-58],[x+15,-58],[x+16,-80,x+13,-116],[x,-124,x-13,-116]]);LP([[x-12,-114],[x-20-co*8,-70,x-22-co*18+sw*3,-28],[x-2,-40],[x+4,-90]]);lel(x,-133,8.6,10.4);limb([[x,-124],[x,-116]],7);lcrown(x,-140,co*.08)};
 const wom=()=>{const x=d,f=24+Math.abs(si)*10;LP([[x-9,-108],[x-7,-86],[x-f*.8,-50,x-f-co*12,-4+sw],[x-f*.4,4,x,-1],[x+f*.5,5,x+f-co*12,-5-sw],[x+f*.8,-50,x+7,-86],[x+9,-108],[x,-114,x-9,-108]]);lel(x,-123,7.6,9.2);limb([[x,-115],[x,-106]],6);LP([[x-6,-130],[x+co*16,-128,x+co*24,-98+sw*4],[x+co*12,-104,x+4,-114],[x+8,-126,x,-133]])};
 man();wom();limb([[-d+9*Math.sign(co||1),-110],[0,-128+sw*2],[d-6*Math.sign(co||1),-104]],6.5);const h=Math.abs(si)*34+8;limb([[-d,-110],[-d-h*.5,-118],[-h,-136+sw*2]],6);limb([[d,-104],[d-h*.3,-116],[-h,-136+sw*2]],5)}
const LEG=[[[16,-34],[30,-8],[-6,-30],[-28,-22]],[[12,-32],[12,0],[4,-28],[-14,-30]],[[0,-30],[-12,0],[14,-34],[8,-22]],[[-8,-30],[-30,-14],[18,-38],[24,-14]]];
function legs(k,h,w){const L=LEG[k%4];limb([[0,h],[L[0][0],L[0][1]*1.05]],w);limb([L[0],L[1]],w*.8);limb([[0,h],[L[2][0],L[2][1]*1.05]],w);limb([L[2],L[3]],w*.8)}
function flight(k){const b=[0,-4,-1,-5][k%4],s=k%2?1:-1;g.save();g.translate(0,b);legs(k,-58,8);LP([[14,-104],[4,-82],[-14,-60,-44,-34+s*5],[-34,-26,-26,-30],[-16,-18,-4,-22],[10,-24,20,-34],[18,-60,18,-82],[28,-100,14,-104]]);lel(28,-119,8,9.4,.25);LP([[34,-124],[40,-117],[34,-114]]);limb([[20,-109],[16,-102]],6);LP([[28,-129],[4,-134,-32,-118+s*5],[-18,-116,-36,-106-s*4],[-8,-110,20,-116]]);
 // the child held tight
 lel(37,-98,6,7);LP([[30,-98],[24,-80,28,-66],[40,-66,42,-90]]);limb([[18,-100],[24,-78],[40,-80]],6.5);LP([[36,-104],[22,-108,12,-100+s*3],[24,-98,34,-98]]);g.restore()}
function hunter(k,big){const b=[0,-5,-1,-6][k%4],s=k%2?1:-1;g.save();g.scale(big,big);g.translate(0,b);legs(k+1,-60,10);LP([[22,-122],[2,-128,-10,-108],[-40,-84,-78,-62+s*8],[-58,-60,-66,-44-s*4],[-46,-46,-46,-30+s*3],[-20,-40,4,-46],[24,-56,24,-84],[32,-110,22,-122]]);lel(32,-128,9,11,.35);lcrown(37,-137,.35);
 for(const[y,e]of[[-108,s*5],[-94,-s*6]]){limb([[18,y],[50,y-14+e],[84,y+4+e]],7.5);for(const f of[-.5,-.12,.25,.6]){g.beginPath();g.moveTo(82,y+4+e);g.lineTo(82+Math.cos(f)*24,y+4+e+Math.sin(f)*24);g.lineWidth=2.6;g.stroke()}}g.restore()}

// she shows her daughter the way of a plait: the two of them sitting
function plait2(k){const s=k%2?1:-1;LP([[-34,0],[-40,-34,-26,-62],[-20,-92,-6,-92],[8,-88,8,-58],[14,-24,24,0]]);lel(-6,-104,9,10.5);LP([[-14,-110],[-28,-100,-32,-60+s*3],[-20,-66,-10,-92]]);limb([[2,-80],[18,-70],[32+s*2,-64]],6.5);LP([[22,0],[20,-26,30,-46],[40,-56,48,-44],[58,-20,60,0]]);lel(40,-60,7.6,8.8);LP([[33,-64],[24,-52+s*2,22,-30],[32,-36,36,-52]])}
// one kneels with a cup held up; what fills it leans over him
function cupfill(k){const s=k%2?1:-1;LP([[-60,0],[-66,-34,-44,-52],[-30,-60,-16,-44],[-8,-20,2,0]]);lel(-28,-62,8.4,9.6);lcrown(-30,-70,-.12,.9);limb([[-24,-46],[-4,-62],[8,-78]],6.5);LP([[0,-92],[2,-78,10,-76],[18,-78,20,-92]]);limb([[10,-78],[10,-72]],4);
 for(let q=0;q<9;q++){const a=q/9*TAU,x=54+Math.cos(a)*34,y=-132+Math.sin(a)*30;LP([[x-Math.sin(a)*8,y+Math.cos(a)*8],[54+Math.cos(a)*(12+((q+k)%3)*3),-132+Math.sin(a)*(11+((q+k)%3)*2)],[x+Math.sin(a)*8,y-Math.cos(a)*8]])}
 g.lineWidth=11;g.beginPath();g.ellipse(54,-132,38,34,0,0,TAU);g.stroke();LP([[24,-116],[14,-104,11,-92+s*2],[13,-92],[22,-100,34,-108]]);LP([[70,-104],[96,-70,92+s*3,0],[128,0],[128,-90,90,-120]])}
// the two of them, off the edge
function leap2(k){const u=(k%24)/24,a=u*1.5;g.save();g.translate(-10+u*60,-150+u*u*150);g.rotate(a*.5);LP([[8,-40],[-6,-20,-34,-4+(k%2?5:-5)],[-20,8,-8,4],[10,6,18,-14],[20,-36,8,-40]]);lel(18,-52,7.6,9);LP([[14,-60],[-10,-70,-34,-62+(k%2?6:-6)],[-14,-56,6,-44]]);limb([[16,-36],[34,-34],[46,-24]],6);LP([[48,-30],[38,-14,34,2],[50,6,62,-8]]);lel(54,-34,5.6,6.6);limb([[52,-26],[50,-24],[46,-24]],5);g.restore();
 // the broken end of the bridge
 LP([[-190,-128],[-60,-128],[-52,-120],[-66,-116],[-56,-108],[-190,-108]]);for(const x of[-170,-130,-90])limb([[x,-108],[x,20]],8);limb([[-190,-152],[-120,-146],[-64,-150]],4)}
function wolfrun(k){const s=k%2?1:-1,b=[0,-6,-2,-7][k%4];g.save();g.translate(0,b);LP([[-86,-54],[-60,-78,-20,-70],[14,-78,36,-86],[52,-104],[58,-90],[70,-104],[72,-86],[96,-74],[112,-62],[96,-56],[104,-50],[78,-50],[52,-40,20,-34],[-30,-30,-70,-36],[-104,-24,-124,-40+s*6],[-108,-44,-86,-54]]);const L=k%2?[[-70,-2],[-34,0],[44,-6],[76,0]]:[[-96,-10],[-56,-4],[20,0],[96,-14]];limb([[-66,-42],[-74,-22],L[0]],8);limb([[-54,-42],[-48,-22],L[1]],8);limb([[30,-42],[36,-22],L[2]],8);limb([[44,-46],[60,-26],L[3]],8);lcrown(60,-98,.3,.9);g.restore()}
function flock(k){for(let i=0;i<4;i++){const x=i*46-70,y=((k+i)%2?-3:0);for(const[a,b,r]of[[-10,-18,9],[0,-24,11],[11,-19,9],[0,-13,10]])lel(x+a,y+b,r);lel(x+22,y-26,5,6.4,-.3);for(const q of[-8,-2,6,11])limb([[x+q,y-10],[x+q+((k+i)%2?3:-3),0]],3.4)}}
function family(k){const s=Math.sin(k*.8)*3;LP([[-48,0],[-46,-60,-40,-92],[-22,-92],[-16,-60,-14,0]]);lel(-31,-106,8.6,10);LP([[22,0],[18,-40,24,-84],[38,-84],[48,-40,56,0]]);lel(31,-98,7.6,9.2);LP([[24,-104],[16,-84,16,-62],[24,-66,28,-92]]);g.save();g.translate(4,-10-Math.abs(s)*2);LP([[-12,0],[-9,-22,-5,-34],[5,-34],[9,-22,12,0]]);lel(0,-42,6,7);limb([[-4,-32],[-16,-44],[-22,-56]],4.4);limb([[4,-32],[12,-42],[18,-52]],4.4);g.restore()}
export type LanternId = "plait" | "dance" | "flight" | "cup" | "leap" | "wolf" | "flock" | "family" | "king";
export const LANTERN: Record<LanternId, (k: number) => void> = {
  plait: plait2, dance: couple, flight, cup: cupfill, leap: leap2, wolf: wolfrun, flock, family, king: (k) => hunter(k, 1),
};
/** one slide of the lantern, in one flat colour; the figure stands at 0,0 */
export function drawSlide(ctx: CanvasRenderingContext2D, id: LanternId, k: number, colour: string) {
  paintOn(ctx, () => {
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    ctx.lineJoin = "round";
    LANTERN[id](k);
  });
}

/* ---------------- what stands in the land ---------------- */

export type TreeKind = "oak" | "birch" | "willow" | "yew" | "apple" | "bare";
export type NightLook = {
  trees: [TreeKind, string][];
  snow?: boolean;
  /** the light on the crowns: its colour, and how much of it */
  sun: string; sunK: number;
  rock: string; wood?: string;
};
export type NightArt = { tree: Spr[]; boulder: Spr[]; menhir: Spr; stone: Spr; stump: Spr; log: Spr[]; wall: Spr[]; pit: Spr[]; bush: Spr; tower: Spr };
const lit = (k: NightLook, fn: () => void) => { SNOW = k.snow ? 1 : 0; SUN = k.sun; SUNK = k.sunK; try { fn(); } finally { SNOW = 0; } };
/** a list whose pictures are painted the first time each is looked at */
export function lazyList<A>(n: number, make: (i: number) => A): A[] {
  const out: A[] = new Array(n);
  for (let i = 0; i < n; i++)
    Object.defineProperty(out, i, { configurable: true, enumerable: true, get() {
      const value = make(i);
      Object.defineProperty(out, i, { value, configurable: true, enumerable: true, writable: true });
      return value;
    } });
  return out;
}
/** the same for a record: what is a function is painted when first asked for */
export function lazily<A extends object>(o: { [K in keyof A]: A[K] | (() => A[K]) }): A {
  for (const k of Object.keys(o) as (keyof A)[]) {
    const f = o[k];
    if (typeof f !== "function") continue;
    Object.defineProperty(o, k, { configurable: true, enumerable: true, get() {
      const value = (f as () => unknown)();
      Object.defineProperty(o, k, { value, configurable: true, enumerable: true, writable: true });
      return value;
    } });
  }
  return o as A;
}
export function nightArt(S: number, k: NightLook): NightArt {
  const b = (w: number, h: number, ax: number, ay: number, fn: () => void) => bake(S, w, h, ax, ay, (x) => paintOn(x, () => lit(k, fn)));
  const rock = k.rock;
  return lazily<NightArt>({
    tree: lazyList(k.trees.length, (i) => { const [t, c] = k.trees[i]; return b(76, 112, 38, 106, () => { g.scale(.96 + (i % 3) * .05, .96 + (i % 3) * .05); T[t](c); }); }),
    boulder: lazyList(2, (v) => b(76, 60, 38, 50, () => { g.scale(v ? 1.7 : -1.55, 1.75); T.rock(rock); snowOn(-11, 11, -16); })),
    menhir: () => b(44, 78, 22, 70, () => { menhir(rock); }),
    stone: () => b(30, 24, 15, 17, () => { g.scale(1.12, 1.12); T.stone(rock); snowOn(-5, 5, -8); }),
    stump: () => b(34, 26, 17, 18, () => { T.stump(); if (SNOW) { el(0, -10.6, 8.4, 3.2); fill('#eaf0f8'); } }),
    log: lazyList(3, (v) => b(116, 44, 58, 28, () => { T.log([-.06, .05, 0][v], 46); if (SNOW) { g.strokeStyle = '#eaf0f8'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-40, [-10, -14, -12][v]); g.lineTo(40, [-14, -9, -11][v]); g.stroke(); } })),
    // three pieces of dry-stone wall that run on into one another, and one end that has come down
    wall: lazyList(4, (v) => b(74, 52, 37, 38, () => { wallPiece(v); })),
    pit: lazyList(6, (f) => b(168, 100, 84, 56, () => pitF(f))),
    tower: () => b(84, 148, 42, 138, () => tower(rock)),
    bush: () => b(44, 34, 22, 26, () => T.bush(k.trees[0][1])),
  });
}
const snowOn = (a, b, y) => { if (!SNOW) return; g.strokeStyle = '#eaf0f8'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, y + 3); g.quadraticCurveTo((a + b) / 2, y - 3, b, y + 3); g.stroke(); };
const spiral = (x, y, r, d = 1) => {
  const go = () => { g.beginPath(); for (let a = 0; a <= TAU * 2.6; a += .15) { const q = r * a / (TAU * 2.6); g.lineTo(x + Math.cos(a * d) * q, y + Math.sin(a * d) * q); } };
  g.lineCap = 'round'; go(); g.strokeStyle = '#3c3344'; g.lineWidth = 2.4; g.stroke(); g.save(); g.translate(.9, 1); go(); g.strokeStyle = 'rgba(255,240,214,.38)'; g.lineWidth = .9; g.stroke(); g.restore();
};
function menhir(c) {
  pth([[-12, 2], [-15, -30, -9, -52], [-4, -64, 5, -60], [14, -50, 13, -26], [14, 2], [0, 6, -12, 2]]); fill(c); line('#1f1626', 1.8);
  pth([[4, -58], [13, -48, 12, -26], [12, 1], [5, 2], [7, -30, 4, -58]]); fill(dk(c, .28)); spiral(-2, -34, 7);
  if (SNOW) snowOn(-6, 8, -60); else { pth([[-12, -2], [-6, -10, 1, -3], [-4, 3, -12, 1]]); fill('#5d6f48'); }
}
function tower(c) {
  const T0 = [[-24, 3], [-22, -60, -20, -104], [-23, -106], [-23, -118], [-14, -118], [-14, -110], [-7, -110], [-7, -121], [3, -122], [4, -112], [9, -104], [15, -96], [20, -88], [22, -50, 25, 3], [0, 12, -24, 3]];
  pth(T0); fill(c); line('#1f1626', 2); g.save(); pth(T0); g.clip();
  pth([[8, -130], [7, -50, 11, 14], [40, 14], [40, -130]]); g.fillStyle = 'rgba(40,28,60,.28)'; g.fill();
  sd = 15; for (let i = 0; i < 26; i++) { const x = -20 + R() * 40, y = -108 + R() * 104; g.beginPath(); g.roundRect(x, y, 7 + R() * 5, 4.4, 1.6); g.strokeStyle = dk(c, .32); g.lineWidth = .9; g.stroke(); }
  if (!SNOW) for (const [x, y, w] of [[-20, 0, 13], [16, 2, 10], [-22, -60, 8]]) { el(x, y, w, w * .7); g.fillStyle = '#5f6f4a'; g.fill(); }
  g.restore();
  pth([[-7, 5], [-7, -12], [0, -22, 7, -12], [7, 5]]); fill('#2a2032'); line('#1f1626', 1.4);
  pth([[-4, -58], [-4, -68], [0, -74, 4, -68], [4, -58]]); fill('#2a2032'); line('#1f1626', 1.2);
  if (SNOW) { snowOn(-23, -14, -118); snowOn(-7, 3, -122); snowOn(9, 20, -98); }
}
function wallPiece(v) {
  sd = 71 + v * 997; for (let i = 0; i < 5; i++) R();
  const end = v === 3, D = '#1f1626', c = SNOW ? '#7c7886' : '#827a80', L = -27, E = 27, top = x => end ? -16 + Math.max(0, x + 4) * .52 : -16;
  g.beginPath(); g.moveTo(L, 1); g.lineTo(L, top(L)); for (let x = L; x <= E; x += 4) g.lineTo(x, Math.min(-2, top(x))); g.lineTo(E, 1); g.closePath(); fill('#4b4250'); line(D, 2.6);
  const st = (x, y, w, h, col, t = 0, lw = .9) => { g.save(); g.translate(x, y); g.rotate(t); const k = () => (R() - .5) * 1.3; pth([[-w/2+k(),-h/2+1],[-w/2+.6,-h/2-.2,-w/2+2,-h/2+k()*.6],[w/2-2,-h/2+k()*.6],[w/2-.4,-h/2,w/2+k()*.6,-h/2+1.6],[w/2+k()*.5,h/2-1.4],[w/2-.5,h/2,w/2-2,h/2],[-w/2+2,h/2],[-w/2,h/2,-w/2+k()*.5,h/2-1.6]]); fill(col); line(dk(c, .62), lw); g.restore(); };
  for (const [y, h] of [[-3.4, 7], [-11, 7.4]]) { let x = L + (y < -5 ? 1 : 0); while (x < E - 3) { const w = Math.min(E - x, 8 + R() * 9); if (y - h / 2 >= top(x + w / 2) - 2) st(x + w / 2, y, w - .8, h - .6, mix(c, R() < .5 ? '#6a6272' : '#9a9088', R() * .55)); x += w; } }
  if (!end) { let x = L + 1; while (x < E - 2) { const w = 4.6 + R() * 3.4, h = 7.5 + R() * 3.5; st(x + w / 2, -14.4 - h / 2, w, h, mix(c, '#a79c92', .15 + R() * .4), .1 + R() * .16, 1.5); x += w + .3; } }
  else { st(24, 1, 10, 6, mix(c, '#6a6272', .3), .3, 1.5); st(15, 3, 9, 6, c, -.25, 1.5); }
  if (SNOW) { g.strokeStyle = '#e6eef8'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); for (let x = L + 1; x <= (end ? -6 : E - 1); x += 6) g.lineTo(x, (end ? -17 : -24) + Math.sin(x)); g.stroke(); }
  else { g.globalAlpha = .85; const X = [-10, 8, -2, -16][v]; pth([[X-9,-13],[X-4,-17,X+8,-13],[X+5,-7,X+1,-10],[X-5,-6,X-9,-13]]); fill('#6f7f4c'); g.globalAlpha = 1; }
}
// the green fire under the rot, six breaths of it
function pitF(f) {
  const k = f / 6 * TAU; g.save(); g.scale(.98, .98); soft(0, -4, 74, 44, '#58a850', .34, 0, .1);
  g.strokeStyle='#1c1522';g.lineCap='round';for(const[a,l]of[[.2,48],[1.3,30],[2.5,46],[3.5,44],[4.4,28],[5.7,46]]){g.lineWidth=2;g.beginPath();g.moveTo(Math.cos(a)*24,Math.sin(a)*10);g.lineTo(Math.cos(a+.12)*l*.8,Math.sin(a+.12)*l*.36);g.lineTo(Math.cos(a-.06)*l,Math.sin(a-.06)*l*.42);g.stroke()}
  const hole=[[-33,1],[-31,-9,-16,-11],[-4,-15,9,-12],[27,-12,33,-1],[30,9,13,11],[-2,15,-15,11],[-31,10,-33,1]];pth(hole);fo('#2c2331',2);g.save();g.clip();el(1,4,30,11);g.fillStyle='#0f0a14';g.fill();el(0,9,22,6);g.fillStyle='#2f6a38';g.fill();el(0,10,13,3.6);g.fillStyle='#8fd07a';g.fill();g.restore();
  for(const[a,h0,s,p]of[[-15,24,.8,0],[-3,36,1,2],[11,27,.85,4],[19,17,.6,1]]){const h=h0*(1+.16*Math.sin(k+p)),w=Math.sin(k+p)*2;for(const[c,m]of[['#3f8a48',1],['#86c46a',.6],['#dcefb0',.28]]){g.save();g.translate(a,8);g.scale(s*m,m);pth([[-7,0],[-9,-h*.45,-2,-h*.62],[-4+w,-h*.85,2+w,-h],[2,-h*.7,6,-h*.5],[9,-h*.2,6,0],[0,3,-7,0]]);g.globalAlpha=.92;g.fillStyle=c;g.fill();g.restore()}}
  g.save();g.beginPath();g.rect(-40,2,80,20);g.clip();pth(hole);g.strokeStyle='#170f1e';g.lineWidth=2;g.stroke();g.restore();g.restore();
}

/** the long shadow of a sprite: leaned over, laid flat, in one colour. kx how far aside it falls, ky how long it is */
export function castShadow(S: number, s: Spr, kx: number, ky: number, colour: string): Spr {
  // half the resolution is plenty for something soft
  const q = Math.min(S, 1.1);
  const up = s.ay;
  const w = s.w + Math.abs(kx) * up + 8, h = ky * up + 12;
  const ax = kx > 0 ? s.ax + 4 : s.ax + Math.abs(kx) * 0 + 4 + 0, base = 4;
  const left = kx < 0 ? Math.abs(kx) * up : 0;
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * q); c.height = Math.ceil(h * q);
  const x = c.getContext("2d")!;
  // up the sprite is away from its foot: kx < 0 falls to the left, kx > 0 to the right
  x.setTransform(q, 0, -kx * q, -ky * q, (left + ax) * q, base * q);
  x.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = colour;
  x.fillRect(0, 0, c.width, c.height);
  return { c, w, h, ax: left + ax, ay: base };
}

/* ---------------- the king ---------------- */

export type KingForm = "shadow" | "king" | "crawl" | "maw" | "wolf" | "hands" | "colossus";
export const KING_BOX: Record<KingForm, { w: number; h: number }> = {
  shadow: { w: 104, h: 134 }, king: { w: 132, h: 130 }, crawl: { w: 108, h: 92 }, maw: { w: 146, h: 150 }, wolf: { w: 108, h: 92 }, hands: { w: 128, h: 106 }, colossus: { w: 254, h: 198 },
};
export function kingFrames(S: number, form: KingForm): Spr[] {
  const b = KING_BOX[form];
  return [0, 1, 2, 3].map((f) => bake(S, b.w, b.h, b.w / 2, b.h - 9, (x) => paintOn(x, () => {
    // no gait of legs: he sways, sinks and rises, as something carried by its own shadow would
    const s = [0, 1, 0, -1][f], up = [0, -2.6, 0, -2.6][f];
    g.translate(0, up);
    if (form === "shadow") shadowKing(f);
    else if (form === "king") { g.transform(1, 0, s * .03, 1, 0, 0); king(0, 0); rags(f, -27, 27, 1, '#44192a'); }
    else if (form === "crawl") { g.transform(.88, 0, s * .06, 1.06, 0, 0); crawl(0, 0, {}); }
    else if (form === "wolf") { g.transform(.94, 0, s * .06, 1, 0, 0); crawl(0, 0, { fur: 1 }); }
    else if (form === "maw") { g.transform(1, 0, s * .03, 1, 0, 0); maw(0, 0); }
    else if (form === "hands") handsUp(f);
    else { g.transform(.96, s * .008, s * .02, .96, 0, 0); colossus(0, 0); }
  })));
}
// the torn hem, never twice the same
function rags(f, a, b, y, c) { sd = 90 + f * 31; for (let x = a; x < b; x += 6) { const l = 5 + R() * 7; pth([[x, y - 7], [x + 1.5, y + l], [x + 5, y - 7]]); g.fillStyle = c; g.fill(); } }
// the first hour: only what the low sun throws of him
function shadowKing(f) {
  g.save(); g.scale(.92, 1);
  const c = '#1a1326', q = g.createLinearGradient(0, -120, 0, 4); q.addColorStop(0, 'rgba(26,19,38,.96)'); q.addColorStop(.7, 'rgba(26,19,38,.9)'); q.addColorStop(1, 'rgba(26,19,38,.35)');
  const w = [0, 2, 0, -2][f];
  g.beginPath(); g.moveTo(-9, -88); g.quadraticCurveTo(-26, -58, -34 + w, -4); for (let i = 0; i <= 6; i++) g.lineTo(-34 + w + i * 11.3, i % 2 ? -12 : 5); g.quadraticCurveTo(26, -58, 9, -88); g.closePath(); g.fillStyle = q; g.fill();
  el(0, -96, 9.6, 12.5); g.fillStyle = c; g.fill(); pth([[-10, -102], [-11.5, -117], [-5, -109], [0, -121], [5, -109], [11.5, -117], [10, -102]]); g.fill();
  g.strokeStyle = c; g.lineCap = 'round'; for (const s of [-1, 1]) { g.lineWidth = 6; g.beginPath(); g.moveTo(s * 10, -80); g.quadraticCurveTo(s * 34, -62, s * (38 + w), -26); g.stroke(); g.lineWidth = 2; for (const a of [-5, 0, 5]) { g.beginPath(); g.moveTo(s * (38 + w), -26); g.lineTo(s * (39 + w) + a, -11); g.stroke(); } }
  for (const s of [-1, 1]) { el(s * 3.8, -96, 1.7, 1.2); g.fillStyle = '#ffd98a'; g.fill(); }
  g.restore();
}
// before dawn: only hands, out of the ground, and the crown they pass along
function handsUp(f) {
  soft(0, -4, 60, 18, '#120b18', .8, 0, .3);
  const arm = (x, h, l, up) => { const k = Math.sin(f / 4 * TAU + x) * 4; g.save(); g.translate(x, 0);
    pth([[-6, 2], [-7 + l * .3, -h * .5, -4 + l + k, -h], [4 + l + k, -h], [7 + l * .3, -h * .5, 6, 2]]); fo('#4c1c2a', 1.6, '#120b18');
    g.translate(l + k, -h); pth([[-5, 1], [-6, -7, -11, -13], [-7, -13], [-3.6, -8], [-5, -20], [-1.6, -20.6], [0, -10], [3, -21], [6, -19.6], [4, -9], [11, -14], [12, -11], [6, -4, 5, 1]]); fo('#a99ea4', 1.3, '#120b18');
    if (up) crownG(0, -19, .95, .12); g.restore(); };
  arm(-44, 26, -8); arm(42, 30, 9); arm(-22, 44, -4); arm(22, 40, 6); arm(0, 52, 0, 1);
  sd = 5; for (let i = 0; i < 12; i++) { const x = -52 + R() * 104; pth([[x - 5, 3], [x - 3, -4], [x + 3, -5], [x + 6, 3]]); fo(R() < .5 ? '#3a2f34' : '#4a3c40', 1, '#120b18'); }
}

/* ---------------- the stone gates: the song is cut in them ---------------- */

const LB=[[-1,-116],[-1.04,-140,-.97,-160],[-.53,-174,0,-170],[.62,-176,.98,-160],[1.04,-140,.99,-116],[.43,-109,0,-112],[-.53,-108,-1,-116]];
/** half the way between the pillars, and half the length of the stone over them */
export const GATE = { half: 142, foot: 26 };
export type GateArt = { post: [Spr, Spr]; lintel: Spr; left: Spr; right: Spr; half: number; /** the size of its letters */ font: number };
/** `room`: half of what the screen shows; on a phone the stone is shorter and its letters smaller, so all of it can be read */
export function gateArt(S: number, text: string, snow: boolean, room = 999): GateArt {
  const half = Math.min(Math.max(176, room - 6), Math.max(196, text.length * 9.2 + 24));
  const font = Math.min(24, 24 * (half - 14) / (text.length * 7.6));
  const box = LB.map((q) => q.map((v, i) => (i % 2 ? v : v * half)));
  const post = (d) => bake(S, 72, 136, 36, 124, (x) => paintOn(x, () => { SNOW = snow ? 1 : 0; const B=[[-25,3],[-29,-50,-22,-118],[0,-123],[22,-118],[28,-50,24,3],[0,11,-25,3]];pth(B);fo('#8d8690',2.3,'#1f1626');g.save();pth(B);g.clip();pth([[10,-128],[8,-50,12,20],[40,20],[40,-128]]);g.fillStyle='rgba(50,36,66,.28)';g.fill();el(-14,6,24,13);g.fillStyle=SNOW?'#e6eef8':'#6d7a48';g.fill();g.restore();spiral(-3,-62,12,d); SNOW = 0; }));
  const stone = () => { SNOW = snow ? 1 : 0; pth(box); fo('#968f98', 2.4, '#1f1626'); g.save(); pth(box); g.clip(); pth([[-half - 20, -190], [half + 20, -190], [half + 20, -152], [half * .5, -163, 0, -160], [-half * .5, -163, -half - 20, -151]]); g.fillStyle = SNOW ? '#dde6f2' : '#b9aea8'; g.fill(); sd = 8; for (let k = 0; k < 22; k++) { el(-half * .9 + R() * half * 1.8, -150 + R() * 36, 2 + R() * 5, 1 + R() * 2); g.fillStyle = k % 2 ? 'rgba(40,30,50,.10)' : 'rgba(255,240,220,.10)'; g.fill(); } g.restore();
    g.font = `${font}px "LS Uncial", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,244,220,.55)'; g.fillText(text, 1.1, -131.7); g.fillStyle = '#352a3c'; g.fillText(text, 0, -133); SNOW = 0; };
  const CR = [[14, -190], [22, -160], [6, -146], [26, -134], [10, -122], [20, -90]];
  const part = (k) => bake(S, half * 2 + 24, 80, half + 12, 182, (x) => paintOn(x, () => {
    if (k) { g.save(); g.beginPath(); g.moveTo(k * 900, -260); for (const p of CR) g.lineTo(...p); g.lineTo(k * 900, 60); g.closePath(); g.clip(); }
    stone();
    if (k) { g.restore(); g.save(); pth(box); g.clip(); g.beginPath(); CR.forEach((p) => g.lineTo(...p)); g.strokeStyle = '#1f1626'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); g.restore(); }
  }));
  return { post: [post(1), post(-1)], lintel: part(0), left: part(-1), right: part(1), half, font };
}
/** the letters catch the light one after another as she comes near: `n` of them lit */
export function gateGlow(ctx: CanvasRenderingContext2D, text: string, n: number, a: number, font = 24) {
  if (n <= 0 || a <= 0) return;
  ctx.save();
  ctx.font = `${font}px "LS Uncial", Georgia, serif`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width;
  ctx.globalAlpha *= a; ctx.shadowColor = "#ffd070"; ctx.shadowBlur = 16; ctx.fillStyle = "#ffe9a8";
  ctx.fillText(text.slice(0, n), -w / 2, -133);
  ctx.restore();
}
/** the same letters, burnt into black ground between two plaits: his */
export function burntWords(S: number, text: string): Spr {
  const probe = document.createElement("canvas").getContext("2d")!; probe.font = '50px "LS Uncial", Georgia, serif';
  const w = probe.measureText(text).width, W = w + 190, H = 150;
  return bake(S, W, H, W / 2, H / 2, (x) => paintOn(x, () => {
    soft(0, 0, W / 2, 72, '#140d18', .96, 0, .25);
    for (const y of [-34, 34]) for (const q of [1, -1, 1]) { const c = q > 0 ? '#4a3a48' : '#30263a'; const from = -w / 2 - 14, to = w / 2 + 14; g.beginPath(); for (let s = from; s <= to; s += 1.5) g.lineTo(s, y + Math.sin((s - from) / 17 * Math.PI) * 5 * q); g.strokeStyle = '#0d0912'; g.lineWidth = 5; g.stroke(); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); }
    for (const s of [-1, 1]) { g.save(); g.translate(s * (w / 2 + 48), 0); g.scale(1, .7); g.beginPath(); for (let t = 0; t <= TAU + .05; t += .06) g.lineTo((Math.sin(t) + 2 * Math.sin(2 * t)) * 8.6, -(Math.cos(t) - 2 * Math.cos(2 * t)) * 8.6); g.strokeStyle = '#0d0912'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#4a3a48'; g.lineWidth = 3.4; g.stroke(); g.restore(); }
    g.scale(1, .68); g.font = '50px "LS Uncial", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#0d0912'; g.lineWidth = 7; g.strokeText(text, 0, 0); g.shadowColor = '#7ad060'; g.shadowBlur = 18 * S; g.fillStyle = '#d9f5a0'; g.fillText(text, 0, 0);
  }));
}

/* ---------------- memories by the road: one dark tone, and what little light there is ---------------- */

export type WaysideId = "plait" | "ribbongirl" | "dancers" | "pair" | "cradle" | "mourner" | "procession" | "kneelcup" | "hound" | "feast" | "hiding" | "eyes" | "walk" | "boat" | "three" | "ember";
const man = (x, y, o = {}) => dancer(x, y, { w: 0, s: 0, arms: [[8, -15, 8, -21], [-8, -15, -8, -21]], lit: 0, ...o });
const wom = (x, y, o = {}) => dancer(x, y, { w: 1, s: 0, arms: [[-8, -16, -7, -22], [10, -14, 9, -20]], lit: 0, ...o });
const kid = (x, y, o = {}) => { g.save(); g.translate(x, y); g.scale(.62, .62); wom(0, 0, o); g.restore(); };
const dark = '#2b2038', solid = (p) => { pth(p); g.fillStyle = dark; g.fill(); };
export const WAYSIDE: Record<WaysideId, (t: number) => void> = {
  plait: (t) => { solid([[-26, 0], [-28, -16, -18, -26], [-8, -30, -2, -20], [4, -8, 6, 0]]); el(-12, -32, 4.6, 5); g.fill(); solid([[-15, -36], [-22, -28, -21, -14], [-16, -16, -13, -28]]); solid([[4, 0], [6, -14, 12, -18], [20, -18, 22, 0]]); el(12, -22, 3.8, 4.2); g.fill(); g.strokeStyle = dark; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-6, -23); g.lineTo(9, -21 + Math.sin(t * 2)); g.stroke(); g.strokeStyle = '#4fae6c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(9, -20); g.quadraticCurveTo(4, -14, 8 + Math.sin(t * 2) * 2, -6); g.stroke(); },
  ribbongirl: (t) => { const s = Math.sin(t * 5) * 3; kid(0, 0, { s, arms: [[14, -36, 10, -28], [-9, -20, -8, -22]] }); g.strokeStyle = '#4fae6c'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, -25); for (let i = 1; i < 14; i++) g.lineTo(10 + i * 4, -26 - i * .8 + Math.sin(t * 5 - i * .7) * 4); g.stroke(); },
  dancers: (t) => { soft(0, -10, 78, 40, '#ffb060', .42, 0, .05); fire(0, 2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .5, x = Math.cos(a) * 46, y = Math.sin(a) * 17; const s = Math.sin(t * 4 + i) * 3; if (y < 4) continue; dancer(x, y + 4, { w: i % 2, s, arms: [[-14, -26, -8, -26], [14, -26, 8, -26]], lit: x > 0 ? -1 : 1 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .5, y = Math.sin(a) * 17; if (y >= 4) continue; g.save(); g.globalCompositeOperation = 'destination-over'; dancer(Math.cos(a) * 46, y - 2, { w: i % 2, s: Math.sin(t * 4 + i) * 3, arms: [[-14, -26, -8, -26], [14, -26, 8, -26]], lit: 0 }); g.restore(); } },
  pair: (t) => { const s = Math.sin(t * 1.6) * 2; man(-9, 0, { crown: 1, arms: [[13, -20, 9, -24], [-8, -15, -8, -21]] }); wom(13, 0, { s, arms: [[-9, -20, -6, -24], [9, -15, 9, -20]] }); },
  cradle: (t) => { wom(-14, 0, { arms: [[12, -19, 8, -22], [-7, -14, -7, -20]] }); g.save(); g.translate(10, -14); g.rotate(Math.sin(t * 1.5) * .12); solid([[-9, 0], [-9, 9, 0, 9.6], [9, 9, 9, 0], [0, 3, -9, 0]]); g.strokeStyle = dark; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-8, 0); g.lineTo(0, -26); g.lineTo(8, 0); g.stroke(); g.restore(); },
  mourner: () => { soft(24, -8, 50, 26, '#ffb860', .4, 0, .03); el(26, 2, 22, 6); g.fillStyle = '#251b2e'; g.fill(); kneel(0, 0); crownG(-20, 5, .5, .5); candle(38, 2); candle(48, 5); g.save(); g.translate(30, -8); T.cross(); g.restore(); },
  procession: () => { for (const [x, k] of [[-34, 0], [-14, 1], [6, 0], [24, 1]]) (k ? wom : man)(x, 0, { arms: [[6, -13, 6, -19], [-5, -13, -5, -19]] }); solid([[-30, -38], [22, -38], [24, -44], [18, -47], [-26, -47], [-32, -44]]); candle(38, 2); },
  kneelcup: (t) => { kneel(-20, 0); crownG(-11, -26, .5, .1); pth([[-4, -12], [-3, -6, 2, -6], [7, -6, 8, -12]]); g.fillStyle = '#c79a4a'; g.fill(); const o = 1 + Math.sin(t * 1.4) * .05; soft(16, -40, 40, 44, '#0e0814', .85, 0, .4); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; pth([[16 + Math.cos(a) * 16 * o - Math.sin(a) * 3, -40 + Math.sin(a) * 24 * o + Math.cos(a) * 3], [16 + Math.cos(a) * 8, -40 + Math.sin(a) * 13], [16 + Math.cos(a) * 16 * o + Math.sin(a) * 3, -40 + Math.sin(a) * 24 * o - Math.cos(a) * 3]]); g.fillStyle = 'rgba(214,204,208,.85)'; g.fill(); } },
  hound: (t) => { man(16, 0, { crown: 1 }); g.save(); g.translate(-18, Math.sin(t * 9) * .4); solid([[-20, -8], [-18, -18, -4, -17], [8, -22, 14, -20], [20, -18], [14, -12], [6, -10, 2, -8], [-8, -4, -20, -8]]); for (const x of [-16, -12, 0, 4]) { g.fillRect(x, -10, 2.6, 11); } solid([[-19, -13], [-28, -20], [-18, -17]]); g.restore(); },
  feast: () => { soft(0, -18, 70, 30, '#c83a24', .34, 0, .05); for (const x of [-40, -24, -8, 26, 42]) { man(x, -8, { arms: [[7, -17, 6, -21], [-7, -17, -6, -21]] }); pth([[x - 3.4, -44], [x, -39.6], [x + 3.4, -44], [x, -42]]); g.fillStyle = '#e9e0d4'; g.fill(); } man(9, -8, { crown: 1, arms: [[7, -17, 6, -21], [-7, -17, -6, -21]] }); solid([[-52, -16], [52, -16], [52, -11], [46, -11], [46, 2], [42, 2], [42, -11], [-42, -11], [-42, 2], [-46, 2], [-46, -11], [-52, -11]]); },
  hiding: () => { solid([[-14, 0], [-16, -14, -6, -19], [4, -20, 8, -8], [10, 0]]); el(-2, -24, 4.4, 4.8); g.fill(); solid([[4, 0], [5, -9, 11, -11], [17, -10, 18, 0]]); el(11, -15, 3.6, 4); g.fill(); },
  eyes: (t) => { soft(0, -26, 60, 40, '#0a0812', .9, 0, .2); if (Math.sin(t * .9) > -.94) for (const s of [-1, 1]) { pth([[s * 6, -26], [s * 13, -32, s * 20, -29], [s * 13, -22, s * 6, -26]]); g.fillStyle = '#ffd98a'; g.fill(); } },
  walk: (t) => { const s = Math.sin(t * 2) * 1.5; wom(-6, 0, { s, arms: [[12, -13, 9, -20], [-8, -15, -7, -21]] }); kid(11, 0, { s: -s, arms: [[-9, -22, -7, -24], [8, -15, 8, -20]] }); },
  boat: (t) => { g.save(); g.translate(0, Math.sin(t) * 1.2); solid([[-34, -8], [-26, 4, 0, 4], [26, 4, 36, -12], [18, -5, 0, -5], [-18, -5, -34, -8]]); man(6, -3); g.strokeStyle = dark; g.lineWidth = 2; g.beginPath(); g.moveTo(10, -30); g.lineTo(26, 6); g.stroke(); g.restore(); },
  three: () => { man(-15, 0, { crown: 1, arms: [[11, -16, 9, -22], [-8, -15, -8, -21]] }); wom(17, 0, { arms: [[-11, -16, -9, -22], [8, -15, 8, -20]] }); kid(1, 0, { arms: [[-11, -26, -8, -24], [11, -26, 8, -24]] }); },
  ember: (t) => { soft(12, -6, 60, 32, '#ff9a50', .5 + Math.sin(t * 6) * .04, 0, .03); g.save(); g.translate(14, 2); g.scale(.6, .6); fire(0, 0); g.restore(); kid(-8, 0, { arms: [[14, -18, 10, -22], [-8, -15, -8, -20]] }); },
};
/** the biggest a memory by the road gets, for anything that must keep clear of it */
export const WAYSIDE_R = 62;
let paper: HTMLCanvasElement | null = null;
/** `ink`: as shadows in a lantern, almost black, with only a breath of their own colour left */
export function drawWayside(ctx: CanvasRenderingContext2D, id: WaysideId, t: number, ink = false) {
  if (!ink) return paintOn(ctx, () => { ctx.save(); ctx.scale(1.12, 1.12); WAYSIDE[id](t); ctx.restore(); });
  const k = 3, w = 150, h = 78;
  if (!paper) { paper = document.createElement("canvas"); paper.width = w * k; paper.height = h * k; }
  const p = paper.getContext("2d")!;
  p.setTransform(1, 0, 0, 1, 0, 0);
  p.globalCompositeOperation = "source-over";
  p.clearRect(0, 0, w * k, h * k);
  p.setTransform(k, 0, 0, k, (w / 2) * k, 66 * k);
  NOSOFT = id !== "eyes" && id !== "kneelcup";
  try { paintOn(p, () => { p.save(); WAYSIDE[id](t); p.restore(); }); } finally { NOSOFT = false; }
  p.setTransform(1, 0, 0, 1, 0, 0);
  p.globalCompositeOperation = "source-atop";
  p.fillStyle = "rgba(16,9,22,0.74)";
  p.fillRect(0, 0, w * k, h * k);
  ctx.drawImage(paper, -w / 2, -66, w, h);
  // what gives light still gives it
  const flame = { ember: [10, -8, 1], dancers: [0, -8, 1.2], mourner: [44, -12, 0.6], procession: [38, -14, 0.6], feast: [0, -22, 1.4] }[id as string];
  if (flame) paintOn(ctx, () => soft(flame[0], flame[1], 22 * flame[2], 20 * flame[2], "#ff8a3a", 0.75, 0, 0));
}
/** a small light on a plate, for the graves */
export const drawCandle = (ctx: CanvasRenderingContext2D, x: number, y: number) => paintOn(ctx, () => candle(x, y));
