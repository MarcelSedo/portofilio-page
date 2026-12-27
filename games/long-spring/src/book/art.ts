// @ts-nocheck
/**
 * The paintings of the Book of Memories: drawn with the canvas in the manner of the insular books
 * (flat colour, ink line, spirals, knotwork). Each painting is a function (g, t, layer): layer "back" and
 * "front" are drawn once, "live" (and "top") every frame, so only what moves is redrawn.
 * Generated from the prototype pages; the shapes are hand-tuned numbers, so this file is not type-checked.
 */
/* ---- the rich hand: shading, sprites, plaits, hands ---- */
const hexRGB=h=>{h=h.slice(1);if(h.length===3)h=[...h].map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
const mixc=(a,b,f)=>{const p=hexRGB(a),q=hexRGB(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*f).toString(16).padStart(2,'0')).join('')};
import { keep } from '../care';
const BOXES=new Map();
const boxOf=d=>{let b=BOXES.get(d);if(b!==undefined)return b;b=null;if(!/[a-y]/.test(d.replace(/e-/g,''))){const n=d.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g);if(n&&n.length>5){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i+1<n.length;i+=2){const x=+n[i],y=+n[i+1];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}b=[x0,y0,x1,y1]}}if(BOXES.size>3000)BOXES.clear();BOXES.set(d,b);return b};
/* every inked, flat-coloured shape is given a lit side and a dark side */
const volume=(g,p,d,fill)=>{const b=boxOf(d);if(!b)return;const w=b[2]-b[0],h=b[3]-b[1];if(w*h<40)return;const[r,gg,bb]=hexRGB(fill),lum=(r+gg+bb)/765,la=(0.05+0.28*lum).toFixed(3),land=w>300;
  const q=land?g.createLinearGradient(0,b[1],0,b[1]+Math.min(h,170)):g.createLinearGradient(b[0],b[1],b[0]+w*0.9,b[1]+h);q.addColorStop(0,`rgba(255,246,214,${land?la*0.7:la})`);q.addColorStop(0.45,'rgba(255,246,214,0)');q.addColorStop(0.55,'rgba(22,8,34,0)');q.addColorStop(1,`rgba(22,8,34,${land?0.22:0.3})`);g.fillStyle=q;g.fill(p)};
const roundVolume=(g,x,y,rx,ry,fill)=>{const[r,gg,bb]=hexRGB(fill),lum=(r+gg+bb)/765,q=g.createRadialGradient(x-rx*0.35,y-ry*0.4,0,x,y,Math.max(rx,ry)*1.1);q.addColorStop(0,`rgba(255,248,222,${(0.06+0.3*lum).toFixed(3)})`);q.addColorStop(0.5,'rgba(255,248,222,0)');q.addColorStop(1,'rgba(22,8,34,0.28)');g.fillStyle=q;g.fill()};
/* a drawing made once at the size it is needed, then only placed */
const SPR=new Map();
const sprite=(g,key,x0,y0,x1,y1,draw)=>{const m=g.getTransform(),sc=Math.min(7,Math.max(0.5,Math.ceil(Math.hypot(m.a,m.b)*4)/4)),k=key+'@'+sc;let c=SPR.get(k);
  if(!c){c=document.createElement('canvas');c.width=Math.ceil((x1-x0)*sc);c.height=Math.ceil((y1-y0)*sc);const o=c.getContext('2d');o.scale(sc,sc);o.translate(-x0,-y0);draw(KH(o),o);if(SPR.size>400)SPR.clear();SPR.set(k,c)}
  g.drawImage(c,x0,y0,c.width/sc,c.height/sc)};
/* what every kit gets besides pen and colour */
const richTools=(g,K)=>{const{TAU,INK,P,C,E,R,leaf,blossom,spiral}=K;
  const LG=(x0,y0,x1,y1,...s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([o,c])=>q.addColorStop(o,c));return q};
  const RG=(x,y,r0,r1,...s)=>{const q=g.createRadialGradient(x,y,r0,x,y,r1);s.forEach(([o,c])=>q.addColorStop(o,c));return q};
  const inside=(d,fn)=>{g.save();g.clip(new Path2D(d));fn();g.restore()};
  const halo=(x,y,r,c,a)=>{g.save();g.globalCompositeOperation='screen';g.fillStyle=RG(x,y,0,r,[0,`rgba(${c},${a})`],[1,`rgba(${c},0)`]);g.fillRect(x-r,y-r,2*r,2*r);g.restore()};
  /* a plait of three strands along f(u), truly over and under */
  const plait=(f,n,amp,w,c1,c2,ink=INK)=>{const N=u=>{const[a,b]=f(u-0.002),[c,d]=f(u+0.002),l=Math.hypot(c-a,d-b)||1;return[-(d-b)/l,(c-a)/l]},M=Math.round(n*1.5);
    const seg=(k,q)=>{g.beginPath();for(let i=0;i<=8;i++){const kk=Math.max(0,Math.min(M,k-0.53+i/8*1.06)),[x,y]=f(kk/M),[nx,ny]=N(kk/M),o=Math.sin(kk*Math.PI/3+q*TAU/3+0.52)*amp;i?g.lineTo(x+nx*o,y+ny*o):g.moveTo(x+nx*o,y+ny*o)}};
    const z=(k,a)=>Math.sin(2*(k*Math.PI/3+a*TAU/3+0.52));
    g.lineCap='butt';g.lineJoin='round';for(let k=0;k<=M;k++)for(const q of[0,1,2].sort((a,b)=>z(k,a)-z(k,b))){seg(k,q);g.strokeStyle=ink;g.lineWidth=w+0.9;g.stroke();seg(k,q);g.strokeStyle=q===1?c2:c1;g.lineWidth=w;g.stroke()}g.lineCap='round'};
  const triskele=(x,y,r,c,w,a0=0)=>{for(let j=0;j<3;j++){const a=j/3*TAU+a0;spiral(x+Math.cos(a)*r*1.1,y+Math.sin(a)*r*1.1,r,1.3,c,w,1,a+Math.PI)}};
  /* a hand, the same everywhere: a palm, fingers together, a thumb. a = the way the fingers point */
  const hand=(x,y,a=0,k=1,skin='#f2d3b4',flip=1)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(k,k*flip);P('M-3 -1.5 C-1 -2 1 -2 3.2 -1.5 C4.6 -1.1 4.7 0.9 3.3 1.3 C1 1.9 -1 1.8 -3 1.4 Z',skin,INK,0.65);P('M-1.4 -1.6 C-0.4 -3 1.2 -3.3 1.7 -2.6 C1.8 -2 0.8 -1.6 0.2 -1.2 Z',skin,INK,0.5);P('M1.2 -0.6 L3.9 -0.6 M1.1 0.4 L3.9 0.4',null,'rgba(130,80,50,0.7)',0.35);g.restore()};
  /* a sleeve from the shoulder to the hand: it narrows to the wrist, and its wide cuff hangs from the forearm */
  const sleeve=(sx,sy,hx,hy,o={})=>{const{c1='#fffaf0',c2='#dccbaa',band='#2f6b45',w=4,droop=6,bell=8,k=1,skin='#f2d3b4',gold='#e6b84c'}=o,cx=(sx+hx)/2,cy=(sy+hy)/2+droop,Q=u=>[(1-u)*(1-u)*sx+2*u*(1-u)*cx+u*u*hx,(1-u)*(1-u)*sy+2*u*(1-u)*cy+u*u*hy],a=Math.atan2(hy-cy,hx-cx),L=Math.hypot(hx-sx,hy-sy)||1,end=Math.max(0.5,1-3.4*k/L);
    hand(hx,hy,a,k,skin,hx<sx?-1:1);const up=[],dn=[];for(let i=0;i<=10;i++){const u=i/10*end,[x,y]=Q(u),[x2,y2]=Q(u+0.02),l=Math.hypot(x2-x,y2-y)||1,nx=-(y2-y)/l,ny=(x2-x)/l,ww=w*(1-0.42*u/end);const s=ny>=0?1:-1;up.push([x-nx*ww*s,y-ny*ww*s]);const hang=bell*Math.pow(Math.max(0,(u/end-0.35)/0.65),1.4)*Math.min(1,L/22);dn.push([x+nx*ww*s,y+ny*ww*s+hang])}
    let d='M'+up.map(p=>p.map(v=>v.toFixed(2)).join(' ')).join(' L')+' L'+dn.reverse().map(p=>p.map(v=>v.toFixed(2)).join(' ')).join(' L')+' Z';P(d,LG(0,Math.min(sy,hy)-4,0,Math.max(sy,hy)+bell+4,[0,c1],[1,c2]),INK,0.95);
    const A=up[10],B=dn[0],A2=up[9],B2=dn[1];if(bell>3)P(`M${A[0]} ${A[1]} L${B[0]} ${B[1]} L${(B[0]+B2[0])/2} ${(B[1]+B2[1])/2} L${(A[0]+A2[0])/2} ${(A[1]+A2[1])/2} Z`,band);P(`M${A[0]} ${A[1]} L${B[0]} ${B[1]}`,null,INK,2);P(`M${A[0]} ${A[1]} L${B[0]} ${B[1]}`,null,gold,1.2);
    const m=Q(end*0.45),n=Q(end*0.8);P(`M${m[0]} ${m[1]+w*0.4} L${n[0]} ${n[1]+bell*0.4}`,null,'rgba(110,80,50,0.4)',0.6)};
  /* grass: blades over a lawn, light and dark */
  const grass=(n,y0,y1,x0=0,x1=640,cols=['rgba(205,226,120,0.6)','rgba(44,78,26,0.5)','rgba(120,160,64,0.65)'],k=1)=>{for(let i=0;i<n;i++){const y=y0+R()*(y1-y0),f=(y-y0)/(y1-y0+1),x=x0+R()*(x1-x0),h=(1.6+R()*2.4)*(0.6+f*1.3)*k;P(`M${x} ${y} q${(R()-0.5)*2.4} ${-h*0.6} ${(R()-0.5)*4} ${-h}`,null,cols[i%cols.length],0.55+f*0.3)}};
  const cloud=(x,y,s,c,line)=>{const d=`M${x-34*s} ${y} C${x-44*s} ${y-10*s} ${x-26*s} ${y-18*s} ${x-18*s} ${y-12*s} C${x-14*s} ${y-26*s} ${x+8*s} ${y-26*s} ${x+10*s} ${y-13*s} C${x+20*s} ${y-20*s} ${x+38*s} ${y-12*s} ${x+34*s} ${y} Z`;P(d,c);spiral(x-22*s,y-7*s,5*s,1.4,line,0.9);spiral(x-3*s,y-14*s,7*s,1.6,line,0.9);spiral(x+22*s,y-8*s,5*s,1.4,line,0.9,-1)};
    /* a hem of knotwork along f(u), kept inside the garment d */
  const hem=(d,f,n,w,o={})=>{const{band='#2f6b45',c1='#f4d67e',c2='#dca63c',ink='#173a24'}=o;inside(d,()=>{const line=(off,col,lw)=>{g.beginPath();for(let i=0;i<=24;i++){const u=i/24,[x,y]=f(u),[a,b]=f(Math.min(1,u+0.01)),[c,e]=f(Math.max(0,u-0.01)),l=Math.hypot(a-c,b-e)||1;const X=x-(b-e)/l*off,Y=y+(a-c)/l*off;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.strokeStyle=col;g.lineWidth=lw;g.stroke()};line(0,band,w);plait(f,n,w*0.25,w*0.14,c1,c2,ink);for(const q of[-0.5,0.5]){line(q*w,'#8a5e18',w*0.17);line(q*w,'#eec459',w*0.1)}});P(d,null,INK,1.1)};
  /* hair combed over the shape d: strand(u) gives each strand's path, u from 0 to 1 */
  const comb=(d,n,strand,cols=['#f39a4c','#7c2f0e','#cf6526','#ffbe78','#93380f'],w=0.55)=>{inside(d,()=>{g.globalAlpha=0.8;for(let i=0;i<n;i++)P(strand((i+0.5)/n),null,cols[(i*7)%cols.length],w);g.globalAlpha=1});P(d,null,INK,0.9)};
  const sprigs=(d,pts,s=1)=>inside(d,()=>{for(const[x,y]of pts){C(x,y,0.9*s,'#d9a63a');for(const a of[-2.5,-0.6,1.57])leaf(x+Math.cos(a)*1.2*s,y+Math.sin(a)*1.2*s,3*s,a,'#5a9a3a',false)}});
  const folds=(d,list,w=0.6)=>inside(d,()=>{for(const q of list){P(q,null,'rgba(110,80,48,0.45)',w)}});
  return{hem,comb,sprigs,folds,LG,RG,inside,halo,plait,triskele,hand,sleeve,grass,cloud}};
/* ---- the figures, drawn once ---- */
const GOLD1='#f4d67e',GOLD2='#dca63c';
const FIG={
 childDress(K,g){const{P,INK,LG,inside,plait}=K,d='M-3.6 -30 C-5 -24 -7 -16 -9 -8.6 C-4 -6.8 4 -6.8 9 -8.6 C7 -16 5 -24 3.6 -30 C1.6 -31.4 -1.6 -31.4 -3.6 -30 Z';P(d,LG(-9,0,9,0,[0,'#fffaf0'],[1,'#d4c29e']),INK,0.9);inside(d,()=>{for(let k=0;k<6;k++){const u=-0.8+k*0.32;P(`M${u*3} -24 C${u*5} -18 ${u*8} -12 ${u*9} -6`,null,'rgba(110,80,50,0.4)',0.45)}P('M-11 -12 Q0 -9.4 11 -12 L11 -7 Q0 -4.4 -11 -7 Z','#2f6b45');plait(u=>[-9+18*u,-9.4+Math.sin(u*Math.PI)*1.2],8,0.9,0.6,GOLD1,GOLD2,'#173a24')});P(d,null,INK,0.9);P('M-4.4 -24.4 Q0 -23 4.4 -24.4',null,'#2fc873',1.6)},
 gown(K,g){const{P,C,INK,leaf,LG,inside,plait}=K;const d='M-14 -114 C-13 -104 -10 -96 -8 -90 C-16 -60 -28 -24 -33 0 C-12 4 12 4 33 -2 C26 -26 16 -60 8 -90 C10 -96 13 -104 14 -114 C8 -121 -8 -121 -14 -114 Z';
  P(d,LG(-30,0,30,0,[0,'#fffaf0'],[0.45,'#f6ecd8'],[1,'#cdbb9c']),INK,1.2);const X=u=>-33+66*u,Y=(u,o)=>-o+Math.sin(u*Math.PI)*3-u*2;
  inside(d,()=>{for(let k=0;k<11;k++){const u=(k+0.5)/11,x0=-8+16*u,x1=X(u),w=2+1.4*Math.sin(k*2.1);P(`M${x0} -90 C${x0+(x1-x0)*0.25} -62 ${x1-(x1-x0)*0.2} -30 ${x1-w} 4 L${x1+w} 4 C${x1-(x1-x0)*0.14} -30 ${x0+(x1-x0)*0.3} -62 ${x0} -90 Z`,k%2?'rgba(120,92,58,0.26)':'rgba(255,255,255,0.6)');if(k%2)P(`M${x0} -88 C${x0+(x1-x0)*0.25} -62 ${x1-(x1-x0)*0.2} -30 ${x1-w} 4`,null,'rgba(90,64,38,0.5)',0.5)}
   for(let r=0;r<4;r++)for(let k=0;k<3+r;k++){const u=(k+0.5)/(3+r),y=-68+r*14,x=(u-0.5)*(18+48*(y+90)/90);C(x,y,0.9,'#d9a63a');for(const a of[-2.5,-0.6,1.57])leaf(x+Math.cos(a)*1.2,y+Math.sin(a)*1.2,3,a,'#5a9a3a',false)}
   let b=`M${X(0)-3} ${Y(0,13)}`;for(let i=1;i<=12;i++)b+=` L${X(i/12)} ${Y(i/12,13)}`;for(let i=12;i>=0;i--)b+=` L${X(i/12)} ${Y(i/12,-2)}`;P(b+' Z','#2f6b45');plait(u=>[X(u),Y(u,6.4)],20,3,1.6,GOLD1,GOLD2,'#173a24');
   for(const o of[12.6,0.6]){let q='';for(let i=0;i<=12;i++)q+=(i?' L':'M')+`${X(i/12)} ${Y(i/12,o)}`;P(q,null,'#8a5e18',2);P(q,null,'#eec459',1.2)}
   g.fillStyle=LG(4,0,34,0,[0,'rgba(80,50,60,0)'],[1,'rgba(80,50,60,0.36)']);g.fillRect(4,-90,40,100)});P(d,null,INK,1.2);
  P('M-9.4 -94 Q0 -90 9.4 -94 L9 -88.6 Q0 -85 -9 -88.6 Z','#2f7d4e',INK,0.8);plait(u=>[-8.6+17.2*u,-91.2+Math.sin(u*Math.PI)*2],9,1.4,0.9,GOLD1,GOLD2,'#173a24');
  for(const[s,l]of[[-1,34],[-0.5,42]]){const ex=-9+s*6,q=`M-7 -88 C${-9+s*2} -74 ${ex} -62 ${ex} ${-88+l}`;P(q,null,INK,2.8);P(q,null,'#e2b34a',1.7);P(`M${ex-1.8} ${-88+l} L${ex+1.8} ${-88+l} L${ex+2.4} ${-81+l} L${ex-2.4} ${-81+l} Z`,'#2f7d4e',INK,0.6)}},
 /* arms when they carry nothing: the wide sleeves fall at her sides, the hands folded before her */
 restArms(K){const{P,INK,LG}=K;for(const s of[-1,1]){P(`M${s*11} -116 C${s*18} -112 ${s*20.5} -100 ${s*19} -88 C${s*18} -80 ${s*15} -72 ${s*10} -70 L${s*5} -84 Z`,LG(-20,-116,20,-70,[0,'#fffaf0'],[1,'#d6c4a0']),INK,1);P(`M${s*14} -110 C${s*17} -102 ${s*17} -92 ${s*13} -80`,null,'rgba(110,80,50,0.4)',0.6);P(`M${s*17.6} -80 C${s*15.6} -74 ${s*13} -71 ${s*10} -70`,null,INK,2.2);P(`M${s*17.6} -80 C${s*15.6} -74 ${s*13} -71 ${s*10} -70`,null,'#e6b84c',1.3)}},
 hair(K,g){const{P,INK,R,LG,inside,plait}=K;const d='M-8 -134 C-10 -120 -11 -96 -10 -66 C-7 -57 -3 -60 0 -54 C4 -60 7 -57 10 -66 C11 -96 10 -120 8 -134 C4 -140 -4 -140 -8 -134 Z';P(d,LG(-10,0,11,0,[0,'#d9702a'],[0.5,'#b64f1b'],[1,'#7e3010']),INK,1.1);
  inside(d,()=>{K.st.s=88;for(let i=0;i<64;i++){const u=-1+2*(i+R()*0.8)/64,e=74+R()*10;g.beginPath();for(let s=0;s<=1.001;s+=0.1){const w=7+3.6*Math.sin(Math.PI*Math.pow(s,0.7)),x=u*w+Math.sin(s*8+u*5)*1.1*s,y=-137+s*e;s?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=['#f39a4c','#7c2f0e','#cf6526','#ffbe78','#93380f'][Math.floor(R()*5)];g.globalAlpha=0.75;g.lineWidth=0.35+R()*0.5;g.stroke();g.globalAlpha=1}});P(d,null,INK,1);
  const pl=s=>[1+Math.sin(Math.max(0,s)*5)*0.8,-127+Math.max(0,Math.min(1,s))*61];plait(pl,15,2.5,2.3,'#d8692a','#2fc873','#3a1606');const[x,y]=pl(1),b=`M${x} ${y} C${x-4} ${y-4} ${x-7} ${y+1} ${x} ${y+1} C${x+7} ${y+1} ${x+4} ${y-4} ${x} ${y} M${x} ${y} C${x-1} ${y+8} ${x-4} ${y+12} ${x-2} ${y+19} M${x} ${y} C${x+2} ${y+7} ${x+1} ${y+12} ${x+4} ${y+16}`;P(b,null,INK,2.7);P(b,null,'#2fc873',1.6)},
 wreath(K,n=17,w=18.6,y0=-143.4){const{leaf,blossom,C,INK,R}=K;K.st.s=19;for(let k=0;k<n;k++){const a=k/(n-1);leaf(-w/2+a*w,y0-Math.sin(a*Math.PI)*2.2,6.5+R()*3,-1.57+(a-0.5)*2.1+(R()-0.5)*0.6,['#3f7f30','#6aa63e','#8cc354'][k%3])}for(let k=0;k<6;k++){const a=(k+0.5)/6;blossom(-w*0.46+a*w*0.92,y0-1.2-Math.sin(a*Math.PI)*2.4,2.5,['#fff','#f9b4c6','#fff'][k%3],'#e8b030')}for(const x of[-5.6,0.2,5.8])C(x,y0+1.4,1,'#c82f34',INK,0.3)},
 /* her head: face 0 = from behind, 1 = turned to her left, the line of the face showing */
 head(K,g,face){const{P,C,E,INK,LG,inside,R}=K;
  if(face){P('M-4 -146 C-8 -145.4 -9.3 -142.4 -9.2 -139.8 C-9.5 -138.6 -10.7 -137.4 -10.8 -136.6 C-10.7 -135.9 -9.9 -135.8 -9.6 -135.6 C-10.2 -134.8 -10 -134.3 -9.4 -134 C-9.9 -133.2 -9.6 -132.8 -9.1 -132.5 C-9.1 -130.6 -7.6 -129.4 -3.6 -130 Z',LG(-11,0,-3,0,[0,'#ffeeda'],[1,'#e2b48e']),INK,0.9);P('M-8.7 -139.2 Q-7.6 -138.2 -6.2 -139',null,INK,0.75);P('M-8.9 -141.6 Q-7.6 -142.4 -6.2 -141.8',null,'#8a3a12',0.6);P('M-9.5 -134 L-8.3 -134.2',null,'#b5443a',0.8);C(-7,-135.2,1.4,'rgba(232,120,96,0.4)')}
  const cap=face?'M-5.4 -146 C-3 -149 5 -148.6 7.4 -143 C9.4 -138 8.6 -132 6 -128.6 C2 -126.6 -3 -127 -5.2 -129.4 C-5.8 -133 -5 -136 -6 -139 C-7.4 -141 -7 -144.6 -5.4 -146 Z':'M-7.6 -144 C-5 -149 5 -149 7.6 -144 C9.6 -138 8.8 -132 6.4 -128.6 C2 -126.6 -3 -126.6 -6.4 -128.6 C-8.8 -132 -9.6 -138 -7.6 -144 Z';
  P(cap,LG(-7,-146,8,-130,[0,'#e27a30'],[1,'#8c380f']),INK,0.9);inside(cap,()=>{for(let k=0;k<20;k++){const u=face?-0.55+k*0.085:-0.95+k*0.1;P(`M${u*3+(face?-1:0)} -148 C${u*8.5} -142 ${u*8.6} -135 ${u*7.4} -126`,null,k%3?'rgba(110,38,10,0.7)':'#ffb468',0.5)}});
  K.st.s=140;for(let k=0;k<60;k++){const u=(face?-0.62:-0.94)+(face?1.6:1.88)*k/60,x=u*7.4,e=-127+R()*24;P(`M${x} ${-134-R()*3} C${x*1.08} -130 ${u*8.8} ${(e-130)/2} ${u*9.3} ${e}`,null,['#cf6526','#b64f1b','#f39a4c','#93380f','#b64f1b'][k%5],0.62)}
  if(face)for(const[a,b]of[[-5.6,-9.4],[-4.2,-7]]){const d=`M${a} -137.5 C${a-1.6} -131 ${b+2.6} -126 ${b} -118 C${b-1.4} -113 ${b+1.4} -108 ${b-0.6} -102`;P(d,null,INK,2.7);P(d,null,'#d2662a',1.8);P(d,null,'#ffb468',0.5)}},
 cloak(K,g){const{P,C,INK,LG,inside,plait,triskele}=K;const d='M-16 -128 C-24 -100 -32 -50 -38 -10 C-14 -4 14 -4 38 -10 C32 -50 24 -100 16 -128 C8 -134 -8 -134 -16 -128 Z';P(d,LG(-36,0,38,0,[0,'#a02c2c'],[0.35,'#7f1f24'],[0.7,'#5d1319'],[0.93,'#9c3029'],[1,'#d06a42']),INK,1.3);const X=u=>-38+76*u,Y=(u,o)=>-10-o+Math.sin(u*Math.PI)*4.6;
  inside(d,()=>{for(let k=0;k<12;k++){const u=(k+0.5)/12,x0=-14+28*u,x1=X(u),w=2.4+Math.sin(k*1.7);P(`M${x0} -128 C${x0+(x1-x0)*0.4} -90 ${x1-(x1-x0)*0.1} -44 ${x1-w} -2 L${x1+w} -2 C${x1-(x1-x0)*0.04} -44 ${x0+(x1-x0)*0.45} -90 ${x0} -128 Z`,k%2?'rgba(35,4,10,0.5)':'rgba(235,110,84,0.2)');if(k%2)P(`M${x0} -124 C${x0+(x1-x0)*0.4} -90 ${x1-(x1-x0)*0.1} -44 ${x1-w} -2`,null,'rgba(25,2,6,0.7)',0.6)}
   for(let r=0;r<5;r++){const n=2+(r+1>>1);for(let k=0;k<n;k++){const y=-106+r*18,x=((k+0.5)/n-0.5)*(26+44*(y+128)/120);triskele(x,y,2.1,'#dca63c',0.6,r+k);C(x,y,0.7,'#f8dc8c')}}
   let q='M';for(let i=0;i<=14;i++)q+=`${i?' L':''}${X(i/14)} ${Y(i/14,15)}`;for(let i=14;i>=0;i--)q+=` L${X(i/14)} ${Y(i/14,-1)}`;P(q+' Z','#22403a');plait(u=>[X(u),Y(u,7.4)],22,3.5,1.9,'#f8da82',GOLD2,'#0e211d');for(const o of[14.6,0.4]){let l='';for(let i=0;i<=14;i++)l+=(i?' L':'M')+`${X(i/14)} ${Y(i/14,o)}`;P(l,null,'#7a5010',2.6);P(l,null,'#f0c75c',1.6)}});P(d,null,INK,1.3)},
 collar(K,g){const{P,C,INK,LG,R}=K;P('M-18.4 -125 C-11 -134.6 11 -134.6 18.4 -125 C17 -118 8 -115.4 0 -115.4 C-8 -115.4 -17 -118 -18.4 -125 Z',LG(-18,0,18,0,[0,'#fdf4df'],[1,'#c9ac7c']),INK,1);K.st.s=61;for(let i=0;i<110;i++){const a=R()*Math.PI,r=0.55+R()*0.4,x=Math.cos(a)*17.4*r,y=-125+Math.sin(a)*8.8*r-(1-r)*6;P(`M${x} ${y} l${Math.cos(a)*1.4} ${1.6+R()*1.4}`,null,['#fff9ea','#a5865a','#e2cba0'][i%3],0.5)}for(const[x,y]of[[-11,-121],[-4,-118.8],[4,-118.8],[11,-121]])P(`M${x} ${y-2} L${x+1.2} ${y+2} L${x-1.2} ${y+2} Z`,'#241610')},
 brooch(K){const{P,C,INK}=K;C(15.4,-119,4,null,INK,2.9);C(15.4,-119,4,null,'#eec459',1.8);P('M19.2 -124 L11.2 -113.4',null,INK,1.8);P('M19.2 -124 L11.2 -113.4',null,'#fbe39c',0.9);C(18.2,-116.2,1.2,'#2f9a6a',INK,0.4);C(12.5,-121.8,1.2,'#b02a30',INK,0.4)},
 kingHair(K,d,dir=0){const{P,INK,LG,inside}=K;P(d,LG(-10,0,12,0,[0,'#5a361c'],[0.6,'#3a2312'],[1,'#8a5a30']),INK,1);inside(d,()=>{for(let k=0;k<26;k++){const u=-1.1+k*0.088;P(`M${u*6} -156 C${u*11+1} -147 ${u*10-1.2} -139 ${u*11.6+0.8} -133 C${u*12+1.4} -130 ${u*11} -128 ${u*12} -124`,null,['#8d5e34','#1d0f07','#6b4423'][k%3],0.6)}})},
 crown(K){const{P,C,E,INK,LG}=K;P('M-9.6 -148 C-4 -146 5 -146 9.8 -148 L10.8 -156 L6.6 -152 L4.6 -159 L0.4 -152.4 L-3.6 -159 L-5.8 -152 L-10.2 -156 Z',LG(-10,0,11,0,[0,'#fff0a8'],[0.4,'#e6b440'],[0.75,'#a87420'],[1,'#ffe08a']),INK,0.9);P('M-9.8 -149.6 C-4 -147.6 5 -147.6 10 -149.6',null,'#8a5e18',0.6);for(const[x,y,c]of[[-6.4,-149.9,'#c8303a'],[0.2,-149.2,'#2fa06c'],[6.6,-149.9,'#3f74c8']])E(x,y,1.5,1.2,0,c,INK,0.4);for(const[x,y]of[[-10.2,-156.4],[-3.6,-159.4],[4.6,-159.4],[10.8,-156.4]])C(x,y,1.1,'#fff6da',INK,0.4)},
 kingHead(K,g,face,crowned=true){const{P,C,E,INK,LG,inside}=K;g.save();g.translate(0,-131);g.rotate(face?-0.07:0);g.translate(0,131);
  if(face){P('M-3 -152 C-8.4 -151.4 -10 -147.6 -9.9 -145 C-10.2 -143.6 -12.2 -141.8 -12.3 -140.6 C-12.2 -139.6 -11 -139.5 -10.5 -139.3 L-9 -134 L-2 -134 Z',LG(-12,0,-2,0,[0,'#f7cfa6'],[1,'#c68e62']),INK,0.9);P('M-9.3 -143.4 Q-7.9 -142.2 -6.4 -143.2',null,INK,0.8);P('M-9.8 -145.8 Q-8 -147 -6 -145.8',null,'#3a2212',1.2);C(-7,-140.6,1.5,'rgba(214,96,70,0.35)');
   const b='M-10.8 -139 C-9.4 -139.8 -7 -138.6 -4.6 -142 L0 -131 C-3 -126.6 -8.4 -125.4 -10.6 -128.6 C-12.4 -131.4 -11.9 -136.6 -10.8 -139 Z';P(b,'#4a2c16',INK,0.8);inside(b,()=>{for(let k=0;k<9;k++)P(`M${-11+k*1.2} -141 Q${-12+k*1.2} -134 ${-9+k*0.9} -126`,null,k%2?'#8a5a30':'#24130a',0.6)});P('M-10.8 -137 Q-9.4 -136.2 -8 -136.8',null,'#c9705a',0.9);
   FIG.kingHair(K,'M-5.4 -150 C-4 -154.6 6 -155 9 -148 C11.4 -141 11 -134 13 -128.6 C8 -125.4 -1 -125.6 -4 -128.4 C-2 -132 -4.6 -137 -4.4 -140.6 C-6.4 -143 -6.6 -147.4 -5.4 -150 Z');P('M-3.6 -142.4 C-6 -143.6 -6 -139.4 -3.6 -139.6','#e0ac80',INK,0.6)}
  else FIG.kingHair(K,'M-9 -148 C-8 -155 8 -155 9 -148 C11.4 -141 11 -134 12.6 -128.4 C6 -125 -6 -125 -12.6 -128.4 C-11 -134 -11.4 -141 -9 -148 Z');
  if(crowned)FIG.crown(K);g.restore()},
 /* the child's head from behind, about her own origin: copper hair to the shoulders, a small plait each side, the green bow */
 childHead(K,g){const{P,C,INK,LG,inside,R,plait,blossom}=K;for(const s of[-1,1]){plait(u=>[s*(5.6+u*1.6),2+u*15],5,1.3,1.4,'#d8692a','#a8461a','#3a1606');C(s*7.2,17.4,1.5,'#2fc873',INK,0.5)}
  const d='M-7.4 -2 C-7.6 -11 7.6 -11 7.4 -2 C8 4 7 9 4.6 11.6 C2 13 -2 13 -4.6 11.6 C-7 9 -8 4 -7.4 -2 Z';P(d,LG(-7,-8,8,10,[0,'#ec8a3c'],[0.5,'#c4571e'],[1,'#8a3410']),INK,0.95);inside(d,()=>{for(let k=0;k<22;k++){const u=-1+k*0.095;P(`M0 -10 C${u*8} -7 ${u*8.6} 2 ${u*5.6} 13`,null,k%3?'rgba(110,38,10,0.6)':'#ffb872',0.45)}});P(d,null,INK,0.9);
  P('M0 -10 L0 0',null,'rgba(90,30,8,0.7)',0.5);const b='M0 0.6 C-5 -4 -8.4 1 -0.6 2 Z M0 0.6 C5 -4 8.4 1 0.6 2 Z';P(b,'#2fc873',INK,0.6);C(0,1.3,1.1,'#1f9a55',INK,0.4);for(let k=0;k<5;k++)blossom(-5+k*2.5,-7.6-Math.sin(k/4*Math.PI)*1.6,1.5,k%2?'#f9b4c6':'#fff','#e8b030')},
 /* the baby in her swaddling, about (0,0), the head to the left */
 baby(K,g){const{P,C,E,INK,LG,RG,inside,plait}=K;const d='M14 -2 C8 -10 -10 -11 -17 -6 C-22 -1 -19 7 -10 8 C0 9 10 7 15 3 Z';P(d,LG(0,-10,0,8,[0,'#fffdf4'],[1,'#d9c8a6']),INK,1);inside(d,()=>{for(let k=-1;k<5;k++){const x=-13+k*7,q=`M${x} 11 C${x+3} 2 ${x+6} -5 ${x+11} -13`;P(q,null,'#a98c5e',3.2);P(q,null,k%2?'#fbf1da':'#8fcf9e',2.4);P(`M${x-1} 11 C${x+2} 2 ${x+5} -5 ${x+10} -13`,null,'#e6b84c',0.45)}g.fillStyle=LG(0,-1,0,9,[0,'rgba(110,70,30,0)'],[1,'rgba(110,70,30,0.35)']);g.fillRect(-24,-1,44,12)});
  const x=-19,y=-4;E(x+0.6,y+0.2,8,7.6,0,'#f8efdc',INK,0.9);plait(u=>{const a=0.9+u*Math.PI*2;return[x+0.6+Math.cos(a)*7,y+0.2+Math.sin(a)*6.6]},18,0.7,0.65,'#e6b84c','#5aa86e','#7a5a20');E(x-0.4,y+0.4,5.5,5.3,0,RG(x-2,y-1,0.5,7,[0,'#ffeedd'],[1,'#efc3a0']),INK,0.6);P(`M${x-4.8} ${y-2} C${x-3.4} ${y-6.6} ${x+2.6} ${y-6.8} ${x+4.2} ${y-2.6} C${x+2.2} ${y-3.8} ${x+0.8} ${y-3} ${x-0.4} ${y-4} C${x-1.6} ${y-2.6} ${x-3.4} ${y-3} ${x-4.8} ${y-2} Z`,'#d2662a','#7e3010',0.5);for(const e of[-2.7,1.6])P(`M${x+e-1.1} ${y+0.4} Q${x+e} ${y+1.5} ${x+e+1.1} ${y+0.4}`,null,'#4a2412',0.6);P(`M${x-1.7} ${y+3.3} Q${x-0.6} ${y+4.2} ${x+0.6} ${y+3.3}`,null,'#b0503e',0.55);C(x-3.6,y+2.2,1.2,'rgba(240,120,100,0.4)');C(x+2.6,y+2.2,1.2,'rgba(240,120,100,0.4)')}
};

/* shared drawing kit for the insular-style pages */
function KH(g){
const TAU=Math.PI*2,INK='#1d1610',SKIN='#f2dcc2',HAIR='#b4501c',HAIRD='#8a3a12';
const st={s:7};const R=()=>{st.s=(st.s*16807)%2147483647;return(st.s-1)/2147483646};
const P=(d,fill,stroke,lw)=>{const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p);if(stroke===INK&&fill[0]==='#')volume(g,p,d,fill)}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.lineJoin='round';g.lineCap='round';g.stroke(p)}};
const C=(x,y,r,fill,stroke,lw)=>{g.beginPath();g.arc(x,y,r,0,TAU);if(fill){g.fillStyle=fill;g.fill();if(stroke===INK&&r>3&&fill[0]==='#')roundVolume(g,x,y,r,r,fill)}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}};
const E=(x,y,rx,ry,a,fill,stroke,lw)=>{g.beginPath();g.ellipse(x,y,rx,ry,a,0,TAU);if(fill){g.fillStyle=fill;g.fill();if(stroke===INK&&rx>3&&fill[0]==='#')roundVolume(g,x,y,rx,ry,fill)}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}};
const spiral=(x,y,r,turns,col,lw,dir=1,a0=0)=>{g.beginPath();const n=50*turns;for(let i=0;i<=n;i++){const f=i/n,a=a0+dir*f*turns*TAU,rr=r*(1-f*0.9);const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;i?g.lineTo(px,py):g.moveTo(px,py)}g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.stroke()};
const leaf=(x,y,l,a,col,line=true)=>{g.save();g.translate(x,y);g.rotate(a);P(`M0 0 C${l*0.3} ${-l*0.3} ${l*0.75} ${-l*0.24} ${l} 0 C${l*0.75} ${l*0.24} ${l*0.3} ${l*0.3} 0 0 Z`,col,line?'rgba(20,35,12,0.7)':null,0.6);if(line&&l>=7)P(`M${l*0.08} 0 L${l*0.86} 0 M${l*0.32} 0 L${l*0.48} ${-l*0.12} M${l*0.32} 0 L${l*0.48} ${l*0.12} M${l*0.55} 0 L${l*0.68} ${-l*0.09} M${l*0.55} 0 L${l*0.68} ${l*0.09}`,null,'rgba(230,250,190,0.42)',0.4);g.restore()};
const blossom=(x,y,r,col,mid)=>{for(let k=0;k<5;k++){const a=k/5*TAU-1.57;C(x+Math.cos(a)*r*0.6,y+Math.sin(a)*r*0.6,r*0.5,col)}C(x,y,r*0.3,mid)};
const crown=(x,y,r,base,line,trk,ground)=>{const lum0=hexRGB(base).reduce((a,b)=>a+b,0)/765,lit=lum0<0.24?mixc(base,'#8fc4c8',0.3):mixc(base,'#f2ffa6',0.42),drk=mixc(base,'#06180c',0.42);
  P(`M${x-1.4} ${y} L${x+1.4} ${y} C${x+1.6} ${(y+ground)/2} ${x+1.8} ${ground-12} ${x+3.4} ${ground} L${x-3.4} ${ground} C${x-1.8} ${ground-12} ${x-1.6} ${(y+ground)/2} ${x-1.4} ${y} Z`,trk);P(`M${x+0.8} ${y} L${x+1} ${ground-3}`,null,mixc(trk,'#ffe0a0',0.3),0.7);
  const q=g.createRadialGradient(x+r*0.28,y-r*0.42,r*0.08,x,y,r*1.12);q.addColorStop(0,lit);q.addColorStop(0.5,base);q.addColorStop(1,drk);E(x,y,r,r*0.86,0,q,mixc(base,'#0a1408',0.7),0.8);
  g.save();g.beginPath();g.ellipse(x,y,r,r*0.86,0,0,TAU);g.clip();g.strokeStyle=line;g.globalAlpha=0.55;g.lineWidth=0.7;for(let k=0;k<11;k++){const a=-Math.PI+k/10*Math.PI;g.beginPath();g.moveTo(x,y+r*0.8);g.quadraticCurveTo(x+Math.cos(a)*r*0.4,y+r*0.2,x+Math.cos(a)*r*0.92,y+Math.sin(a)*r*0.8);g.stroke()}g.globalAlpha=1;
  const hi=lum0<0.24?mixc(base,'#a8d8d0',0.34):mixc(line,'#ffffc0',0.3),lo=mixc(base,'#06180c',0.25);for(let k=0;k<62;k++){const a=R()*TAU,d=Math.sqrt(R())*r,lx=Math.cos(a)*d,ly=Math.sin(a)*d*0.86,li=lx-ly;leaf(x+lx,y+ly,r*0.13,R()*TAU,li>r*0.45?hi:li>-r*0.2?line:lo,false)}g.restore()};
/* a wood of tall round-crowned trees, rows set back in depth, crowns from y0 down */
const wood=(y0,ground,k=1)=>{
  for(let x=-20;x<680;x+=46*k)crown(x+(R()-0.5)*10,y0+R()*18,(30+R()*8)*k,'#3d7a2e','#5f9a3a','#6a5a3a',ground);
  for(let x=0;x<680;x+=58*k)crown(x+(R()-0.5)*14,y0+50+R()*20,(32+R()*8)*k,'#5e9a38','#86bd4c','#8a7650',ground);
  g.strokeStyle='rgba(190,170,120,0.5)';g.lineWidth=1.2;for(let i=0;i<40;i++){const x=R()*640;g.beginPath();g.moveTo(x,y0+70+R()*30);g.lineTo(x,ground);g.stroke()}};
const light=(x,w,a)=>{for(let m=0;m<6;m++)light1(x-m*3+8,w+m*6-16,a/5)};
const light1=(x,w,a)=>{g.save();g.globalCompositeOperation='screen';const lg=g.createLinearGradient(x,0,x+90,300);lg.addColorStop(0,`rgba(255,250,200,${a})`);lg.addColorStop(1,'rgba(255,250,200,0)');g.fillStyle=lg;g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w+90,300);g.lineTo(x+70,300);g.fill();g.restore()};
const flowers=(n,y0,y1)=>{for(let i=0;i<n;i++){const x=R()*640,y=y0+R()*(y1-y0);R()<0.6?blossom(x,y,2.2+R()*1.4,'#ffffff','#e8c040'):blossom(x,y,2,'#f6c0cc','#c05070')}};
/* tall grass at the foot of the page, each blade ending in a curl */
const blades=(n,y,h,cols)=>{for(let i=0;i<n;i++){const x=R()*660-10,hh=h*(0.6+R()*0.6),lean=(R()-0.5)*0.8+0.2,c=cols[i%cols.length];
  const ex=x+lean*hh*0.6,ey=y-hh;g.beginPath();g.moveTo(x-2.4,y+4);g.quadraticCurveTo(x+lean*hh*0.2,y-hh*0.5,ex,ey);g.quadraticCurveTo(x+lean*hh*0.2+2,y-hh*0.5,x+2.4,y+4);g.fillStyle=c;g.fill();g.strokeStyle='rgba(20,35,12,0.7)';g.lineWidth=0.6;g.stroke();
  if(R()<0.35)spiral(ex+(lean>0?3:-3),ey+2,3.4,1.3,c,1.4,lean>0?1:-1,Math.PI)}};
/* a Celtic-stylised hare and doe, side on, with a little more of the living animal in them */
const hare=(x,y,dir,ph,k=1)=>{g.save();g.translate(x,y);g.scale(dir*k,k);const st=Math.sin(ph),up=Math.max(0,st)*4;g.translate(0,-up);
  const FUR='#a87448',FURD='#7e5230',BELLY='#ecdcbc';
  // far legs, a shade darker
  P(`M12 -8 C14 -4 ${18+st*6} -2 ${22+st*8} ${-1+up*0.2}`,null,INK,2.6);P(`M12 -8 C14 -4 ${18+st*6} -2 ${22+st*8} ${-1+up*0.2}`,null,FURD,1.4);
  P(`M-12 -8 C-16 -4 ${-22-st*5} -1 ${-30-st*6} ${up*0.3}`,null,INK,3);P(`M-12 -8 C-16 -4 ${-22-st*5} -1 ${-30-st*6} ${up*0.3}`,null,FURD,1.8);
  // body: a long back rising into the haunch
  P(`M-20 -12 C-22 -24 -8 -30 4 -27 C12 -25 17 -21 19 -15 C19 -9 14 -6 8 -6 C0 -5 -8 -4 -14 -5 C-18 -6 -20 -8 -20 -12 Z`,FUR,INK,1);
  P(`M-14 -6 C-6 -5 2 -6 10 -7 C6 -10 -4 -10 -12 -9 Z`,BELLY);
  // haunch, with a curl worked in the fur
  P(`M-18 -14 C-18 -22 -8 -24 -4 -18 C-2 -12 -8 -8 -14 -8`,null,FURD,1);spiral(-11,-16,5,1.4,'#c8a070',1.1,1,Math.PI);
  g.strokeStyle=FURD;g.lineWidth=0.6;for(let k2=0;k2<5;k2++){g.beginPath();g.moveTo(-2+k2*4,-25+k2*0.6);g.lineTo(0+k2*4,-22+k2*0.6);g.stroke()}
  // near legs: the long hind foot, the slim foreleg
  P(`M-10 -8 C-14 -3 ${-20-st*6} 0 ${-28-st*7} ${1+up*0.3}`,null,INK,3.4);P(`M-10 -8 C-14 -3 ${-20-st*6} 0 ${-28-st*7} ${1+up*0.3}`,null,FUR,2);
  P(`M14 -9 C16 -4 ${19+st*7} -1 ${24+st*9} ${up*0.2}`,null,INK,2.8);P(`M14 -9 C16 -4 ${19+st*7} -1 ${24+st*9} ${up*0.2}`,null,FUR,1.5);
  // the white scut
  E(-21,-15,3.4,2.8,0,'#ffffff',INK,0.8);
  // head: a rounded skull, a soft muzzle
  P(`M14 -24 C14 -31 22 -33 27 -29 C30 -27 32 -24 31 -21 C29 -19 25 -18 21 -18 C17 -18 14 -20 14 -24 Z`,FUR,INK,1);
  P(`M24 -20 C27 -19 30 -20 31 -21 C29 -23 26 -23 24 -22 Z`,BELLY);E(31,-22.6,1.1,0.9,0,'#c07070');
  g.strokeStyle='rgba(30,20,10,0.6)';g.lineWidth=0.4;for(const a of[-0.2,0,0.25]){g.beginPath();g.moveTo(30,-21.5);g.lineTo(30+Math.cos(a)*7,-21.5+Math.sin(a)*7);g.stroke()}
  P(`M23 -28.6 C24.4 -29.6 26.4 -29.4 27.4 -28 C26.2 -26.8 24.2 -26.8 23 -28.6 Z`,'#2a1a0c');C(25.8,-28.4,0.5,'#ffffff');
  // ears laid back along the run
  P(`M18 -29 C12 -36 4 -40 -2 -40 C2 -36 8 -31 15 -27 Z`,FUR,INK,0.9);P(`M16 -29.5 C11 -34 6 -37 2 -38 C6 -34 10 -31 14 -28.5 Z`,'#e0a8a0');
  P(`M20 -30 C16 -39 9 -44 3 -45 C6 -40 11 -34 17 -28 Z`,FUR,INK,0.9);P(`M3 -45 C5 -44 6 -43 7 -42`,null,'#2a1a0c',1.6);
  g.restore()};
const doe=(x,y,dir,ph,k=1)=>{g.save();g.translate(x,y);g.scale(dir*k,k);const st=Math.sin(ph),lift=Math.max(0,st)*5;g.translate(0,-lift);
  const HIDE='#c4874e',HIDED='#9a6436',BELLY='#f2e4c8';
  // a jointed leg: hip/shoulder, knee or hock, hoof
  const leg=(hx,hy,kx,ky,fx,fy,col,w)=>{const d=`M${hx} ${hy} L${kx} ${ky} L${fx} ${fy}`;P(d,null,INK,w+1.4);P(d,null,col,w);E(fx,fy+0.6,1.8,1.2,0,'#2a1a0c')};
  leg(-16,-32,-22-st*4,-16,-16-st*12,lift*0.4,HIDED,2.2);leg(12,-32,18+st*6,-18,14+st*12,lift*0.4,HIDED,2);
  // body
  P(`M-26 -38 C-28 -48 -12 -52 6 -50 C18 -49 24 -44 23 -34 C20 -27 8 -25 -6 -25 C-16 -25 -24 -28 -26 -38 Z`,HIDE,INK,1);
  P(`M-20 -28 C-8 -25 8 -25 18 -29 C10 -32 -8 -32 -20 -30 Z`,BELLY);
  // dappled back, and the curls at shoulder and haunch
  for(let k2=0;k2<7;k2++){E(-18+k2*5.6,-46+Math.sin(k2*1.3)*1.6,1.5,1.1,0,'#f6ead4');if(k2<5)E(-14+k2*5.6,-41.5,1.2,0.9,0,'#f6ead4')}
  spiral(-16,-38,6,1.5,'#dca674',1.1,1,Math.PI);spiral(14,-38,5,1.4,'#dca674',1.1,-1,0);
  // near legs
  leg(-12,-30,-18-st*5,-14,-10-st*14,lift*0.4,HIDE,2.6);leg(16,-31,22+st*7,-17,19+st*13,lift*0.4,HIDE,2.4);
  // white tail flag
  P(`M-26 -44 C-30 -46 -32 -42 -29 -39 C-27 -38 -25 -40 -26 -44 Z`,'#ffffff',INK,0.8);
  // the long neck and fine head
  P(`M8 -48 C12 -56 18 -64 22 -70 L30 -66 C26 -60 22 -50 20 -40 Z`,HIDE,INK,1);P(`M20 -42 C22 -52 26 -60 29 -65`,null,BELLY,2);
  P(`M21 -70 C22 -76 30 -78 34 -73 C37 -70 41 -67 44 -65 C44 -62 41 -61 38 -62 C33 -62 27 -63 24 -66 C22 -67 21 -68 21 -70 Z`,HIDE,INK,1);
  E(43,-64.4,1.4,1.1,0,'#2a1a0c');P(`M36 -62.4 C38 -61.8 40 -62 41.5 -62.6`,null,'#2a1a0c',0.6);
  P(`M29.4 -71.4 C31 -72.8 33.4 -72.4 34.2 -70.8 C32.8 -69.6 30.6 -69.8 29.4 -71.4 Z`,'#2a1a0c');C(32.6,-71.4,0.55,'#ffffff');P(`M34.2 -70.8 L36.6 -69.4`,null,'#2a1a0c',0.5);
  // ears, wide and alert
  P(`M24 -74 C20 -82 14 -86 10 -86 C12 -81 16 -76 22 -71 Z`,HIDE,INK,0.9);P(`M22 -74 C19 -80 15 -83 12 -84 C14 -80 17 -76 20 -72.5 Z`,'#e8b0a0');
  P(`M27 -76 C26 -84 23 -90 20 -92 C20 -86 21 -80 24 -74 Z`,HIDED,INK,0.9);
  g.restore()};
/* a slender flowering tree: a twisting trunk, boughs that fork and fork again, and blossom set along the twigs */
const tree=(x,y,h,seed)=>{st.s=seed;const segs=[];
  const br=(x0,y0,a,len,w,d)=>{const bend=(R()-0.5)*0.6,mx=x0+Math.cos(a+bend)*len*0.5,my=y0+Math.sin(a+bend)*len*0.5,ex=x0+Math.cos(a)*len,ey=y0+Math.sin(a)*len,nx=-Math.sin(a),ny=Math.cos(a),w2=Math.max(0.7,w*0.62);
    const q=(ww,ww2,col)=>{g.beginPath();g.moveTo(x0+nx*ww,y0+ny*ww);g.quadraticCurveTo(mx+nx*(ww+ww2)/2,my+ny*(ww+ww2)/2,ex+nx*ww2,ey+ny*ww2);g.lineTo(ex-nx*ww2,ey-ny*ww2);g.quadraticCurveTo(mx-nx*(ww+ww2)/2,my-ny*(ww+ww2)/2,x0-nx*ww,y0-ny*ww);g.closePath();g.fillStyle=col;g.fill()};
    q(w/2+1,w2/2+1,INK);q(w/2,w2/2,'#7a4e2c');if(w>3){g.strokeStyle='#9a6a40';g.lineWidth=w*0.15;g.beginPath();g.moveTo(x0+nx*w*0.2,y0+ny*w*0.2);g.quadraticCurveTo(mx,my,ex,ey);g.stroke()}
    segs.push([x0,y0,mx,my,ex,ey,d,a]);if(d<=0)return;
    const n=R()<0.3?3:2;for(let k=0;k<n;k++){const na=a+(k-(n-1)/2)*(0.5+R()*0.35)+(R()-0.5)*0.25;br(ex,ey,Math.max(-Math.PI+0.15,Math.min(-0.1,na))*0.85+na*0.15,len*(0.68+R()*0.12),w2,d-1)}};
  // trunk
  P(`M${x-12} ${y} C${x-5} ${y-h*0.3} ${x-13} ${y-h*0.65} ${x-7} ${y-h} L${x+7} ${y-h} C${x+12} ${y-h*0.65} ${x+5} ${y-h*0.3} ${x+13} ${y} Z`,'#7a4e2c',INK,1.2);
  g.strokeStyle='#5a3820';g.lineWidth=0.9;for(let k=0;k<3;k++){g.beginPath();g.moveTo(x-8+k*8,y-2);g.bezierCurveTo(x-3+k*6,y-h*0.35,x-10+k*7,y-h*0.65,x-5+k*5,y-h);g.stroke()}
  spiral(x,y-h*0.45,6,1.8,'#5a3820',1.1);
  for(const[dx,d]of[[-28,-1],[-10,-1],[26,1]]){const s0=`M${x+dx*0.2} ${y-2} C${x+dx*0.5} ${y} ${x+dx*0.8} ${y+2} ${x+dx} ${y+5}`;P(s0,null,INK,5);P(s0,null,'#7a4e2c',3.2);spiral(x+dx+d*4,y+4,4,1.3,'#7a4e2c',2,d)}
  for(const[a,lf]of[[-2.45,0.5],[-2.0,0.62],[-1.6,0.66],[-1.15,0.6],[-0.7,0.5]])br(x,y-h+3,a,h*lf*0.55,8,4);
  // blossom and small leaves set along the thinner branches; little sprigs at the tips
  for(const[x0,y0,mx,my,ex,ey,d,a]of segs){if(d>2)continue;const L=Math.hypot(ex-x0,ey-y0),n=Math.floor(L/9);
    for(let i=1;i<=n;i++){const f=i/(n+1),u=1-f,px=u*u*x0+2*u*f*mx+f*f*ex,py=u*u*y0+2*u*f*my+f*f*ey,side=(i%2?1:-1);
      if(R()<0.55)leaf(px,py,6+R()*3,a+side*1.1,R()<0.5?'#4f8a30':'#6aa63e');
      if(R()<0.7)blossom(px+side*3*Math.cos(a+1.57),py+side*3*Math.sin(a+1.57),2.3+R()*1.2,R()<0.35?'#ffffff':'#f2a8ba',R()<0.5?'#e0b23a':'#9a4a68')}
    if(d===0){for(let k=0;k<3;k++)leaf(ex,ey,7+R()*3,a+(k-1)*0.7,'#5a9a3a');for(let k=0;k<4;k++)blossom(ex+(R()-0.5)*8,ey+(R()-0.5)*8,2.6+R()*1.2,R()<0.35?'#ffffff':'#f2a8ba','#e0b23a')}}};
const KK={TAU,INK,SKIN,HAIR,HAIRD,R,st,P,C,E,spiral,leaf,blossom,crown,wood,light,flowers,blades,hare,doe,tree};return Object.assign(KK,richTools(g,KK));
}
/* ===================== Page 2: a girl who wears the field ===================== */
function kellsPage2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;
const K=KH(g),{TAU,INK,SKIN,HAIR,HAIRD,R,P,C,E,spiral,leaf,blossom,wood,light,flowers,blades,hare,doe}=K;K.st.s=11;
if(on('back')){
let gr=g.createLinearGradient(0,0,0,220);gr.addColorStop(0,'#cfe08a');gr.addColorStop(1,'#f1e7a8');g.fillStyle=gr;g.fillRect(0,0,640,364);
wood(40,200,0.8);light(120,50,0.4);light(380,40,0.3);
P('M0 186 C160 176 320 194 480 182 C560 176 610 182 640 180 L640 364 L0 364 Z','#9ccb54',INK,0.9);
P('M0 222 C140 210 300 232 460 216 C540 208 600 214 640 212 L640 364 L0 364 Z','#86bb46',INK,0.9);
P('M0 268 C160 256 320 278 480 262 C560 256 600 262 640 260 L640 364 L0 364 Z','#6fa63a',INK,0.9);
K.grass(260,190,222);K.grass(420,224,268);K.grass(620,268,364);flowers(60,190,220);flowers(70,226,262);flowers(60,272,330);}
if(on('live')){
// the wind
g.strokeStyle='rgba(250,255,230,0.75)';g.lineWidth=1.2;for(let k=0;k<7;k++){const y=150+k*26,x0=((k*137+t*70)%760)-120;g.beginPath();g.moveTo(x0,y);g.bezierCurveTo(x0+40,y-8,x0+80,y+8,x0+120,y);g.stroke();spiral(x0+126,y-4,5,1.4,'rgba(250,255,230,0.75)',1.2,-1,Math.PI/2)}
/* she runs right across the field; the doe runs ahead and out of the picture, the hares keep pace */
const BX=318,BY=300,ph=1.1;
doe(470,250,1,0.9,1.25);
hare(220,286,1,2.2,1);hare(392,300,1,1.2,0.9);
const bob=1.5;
g.save();g.translate(BX,BY);E(0,6,15,3,0,'rgba(30,60,20,0.25)');g.translate(0,-bob);g.rotate(0.1);
// a jointed limb: two segments, ink first, then colour
const limb=(sx,sy,a1,l1,a2,l2,col,w)=>{const kx=sx+Math.sin(a1)*l1,ky=sy+Math.cos(a1)*l1,fx=kx+Math.sin(a2)*l2,fy=ky+Math.cos(a2)*l2;const d=`M${sx} ${sy} L${kx} ${ky} L${fx} ${fy}`;P(d,null,INK,w+1.4);P(d,null,col,w);return[fx,fy]};
const legA=i=>{const p=ph+i*Math.PI,th=0.75*Math.sin(p),kn=0.25+1.1*Math.max(0,-Math.cos(p));return[th,th-kn]};
const armA=i=>{const p=ph+i*Math.PI,al=-0.85*Math.sin(p);return[al,al+1.3]};
// far limbs (darker), dress, near limbs
{const[a1,a2]=legA(1);const f=limb(-1,-18,a1,9,a2,10,'#e0c4a6',1.6);E(f[0]+1.6,f[1],2.4,1.3,0,'#5a3a22')}
{const[a1,a2]=armA(0);const f=limb(-1,-50,a1,8,a2,7,'#e6dcc4',2);E(f[0],f[1],1.7,1.7,0,'#e0c4a6')}
const fl=Math.sin(t*5)*1.6;
P(`M-4 -56 C-8 -44 -13 -32 ${-21+fl} -19 C-12 ${-15+fl*0.3} 0 -15 10 -19 C8 -30 6 -44 4 -56 C1 -58 -2 -58 -4 -56 Z`,'#f4ecda',INK,1);
P(`M${-20+fl} -21 C-10 -17 0 -17 9 -21`,null,'#3f8f58',1.8);
{const[a1,a2]=legA(0);const f=limb(1,-18,a1,9,a2,10,SKIN,1.6);E(f[0]+1.6,f[1],2.4,1.3,0,'#5a3a22')}
{const[a1,a2]=armA(1);const f=limb(1,-50,a1,8,a2,7,'#f4ecda',2);E(f[0],f[1],1.8,1.8,0,SKIN,INK,0.5)}
// head, side on, hair and wreath
E(1,-66,8.5,9.5,0,SKIN,INK,0.9);
P('M-8 -62 C-10 -74 -2 -78 4 -77 C10 -76 11 -70 9 -66 C6 -68 4 -64 4 -60 C2 -56 -4 -56 -8 -58 Z',HAIR,INK,0.9);
const hw=Math.sin(t*4)*2;P(`M-8 -70 C-18 -70 -28 ${-64+hw} -40 ${-64+hw*1.5} C-30 ${-58+hw} -22 -57 -14 -58 C-12 -60 -10 -62 -8 -62 Z`,HAIR,INK,0.9);
E(1,-74,10,3,-0.15,null,INK,3.4);E(1,-74,10,3,-0.15,null,'#4a8a30',2.2);for(let k=0;k<5;k++)blossom(-7+k*4,-75+Math.sin(k)*1,1.8,k%2?'#ffffff':'#f2a8ba','#d8a040');
// the ribbon: long and bright, rippling out behind her
const rib=[];for(let i=0;i<=30;i++){const f=i/30;rib.push([-8-f*110,-72+f*26+Math.sin(f*8-t*9)*7*f])}
g.save();g.globalCompositeOperation='screen';for(const[x,y]of rib.filter((_,i)=>i%4==0)){const gl=g.createRadialGradient(x,y,0,x,y,12);gl.addColorStop(0,'rgba(170,255,190,0.35)');gl.addColorStop(1,'rgba(170,255,190,0)');g.fillStyle=gl;g.fillRect(x-12,y-12,24,24)}g.restore();
g.lineCap='round';g.beginPath();rib.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=INK;g.lineWidth=3.6;g.stroke();g.strokeStyle='#2bbf6a';g.lineWidth=2.2;g.stroke();g.strokeStyle='rgba(220,255,230,0.6)';g.lineWidth=0.6;g.stroke();
spiral(rib[30][0]-4,rib[30][1],5,1.4,'#2bbf6a',2,-1);
g.restore();
// leaves and petals carried over the field on the wind
K.st.s=77;for(let i=0;i<46;i++){const sp=30+R()*40,y0=40+R()*300,ph0=R()*TAU,x=((R()*760+t*sp)%760)-60,y=y0+Math.sin(t*1.4+ph0)*12+Math.sin(x*0.02)*6;
  g.save();g.translate(x,y);g.rotate(ph0+t*(1+R()));if(i%3===0)leaf(-4,0,8,0,'#5a9a3a');else E(0,0,2.6,1.4,0,i%2?'#ffffff':'#f4b8c6');g.restore()}
}
if(on('front')){
blades(90,368,52,['#4f8a30','#5e9a38','#3f7a2a']);
for(let i=0;i<120;i++){const left=i<60,x=left?R()*120:640-R()*120,y=R()*R()*80;leaf(x,y,10+R()*6,R()*TAU,['#3f7f30','#5a9a3a','#2f6a2a'][i%3])}
for(let i=0;i<24;i++){const left=i<12,x=left?R()*110:640-R()*110,y=R()*R()*70;blossom(x,y,2.8,R()<0.4?'#ffffff':'#f2a8ba','#d8a040')}}
}
/* ===================== Page 3: goes where the wild things pass ===================== */
function kellsPage3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;
const K=KH(g),{TAU,INK,SKIN,HAIR,HAIRD,R,P,C,E,spiral,leaf,blossom,wood,light,flowers,blades,hare,doe}=K;K.st.s=23;
const ez=x=>x<0?0:x>1?1:x*x*(3-2*x),lerp=(a,b,f)=>a+(b-a)*f;
if(on('back')){
let gr=g.createLinearGradient(0,0,0,240);gr.addColorStop(0,'#d8e494');gr.addColorStop(1,'#f4e8b0');g.fillStyle=gr;g.fillRect(0,0,640,364);
wood(30,226,0.85);light(420,40,0.45);
P('M0 214 C160 206 320 220 480 208 C560 204 610 208 640 206 L640 364 L0 364 Z','#9ccb54',INK,0.9);K.grass(260,214,240);flowers(50,214,236);
P('M0 244 C120 236 260 252 400 240 C500 232 580 242 640 236 L640 268 C560 276 480 262 380 272 C260 284 120 266 0 276 Z','#2f7f8a',INK,1);for(let row=0;row<4;row++){g.beginPath();for(let x=-10+(row%2)*8;x<650;x+=16){const y=249+row*6+Math.sin(x*0.012)*3;g.moveTo(x,y);g.quadraticCurveTo(x+8,y-2.4,x+16,y)}g.strokeStyle=row%2?'rgba(230,250,245,0.45)':'rgba(8,50,64,0.4)';g.lineWidth=0.8;g.stroke()}
P('M0 274 C120 266 260 284 400 272 C500 264 580 272 640 268 L640 364 L0 364 Z','#7ab446',INK,0.9);K.grass(760,280,364);for(let i=0;i<22;i++)E(R()*640,275+R()*4,5+R()*6,2.6,0,i%2?'#a6a294':'#8a8a80',INK,0.6);flowers(60,282,340);
K.tree(132,300,108,61);}
/* where she is on the far bank: she walks off to the right and out of the picture */
const gx=t=>508,GYb=214;
if(on('live')){
g.strokeStyle='rgba(230,250,245,0.8)';g.lineWidth=0.9;for(let k=0;k<10;k++){const x0=(20+k*64+t*10)%660-10,y0=257+Math.sin(k*1.3)*3;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(x0+8,y0-2,x0+16,y0);g.stroke();if(k%2)spiral(x0+22,y0,2.6,1.3,'rgba(230,250,245,0.8)',0.8)}
// the doe and hares go first
doe(560,206,1,0.6,0.62);hare(530,214,1,1.5,0.5);hare(596,212,1,3.6,0.45);
// Brigid, small, walking away, her ribbon bright
const bx=gx(t);if(bx<680){g.save();g.translate(bx,GYb);const w=0.35,bob=0;g.translate(0,-bob);
E(0,1+bob,6,1.4,0,'rgba(30,60,20,0.25)');P(`M-1 -8 L${-1-w*3} 0 M1 -8 L${1+w*3} 0`,null,INK,1.4);
// arms at her sides, behind the dress (seen from behind, walking away to the right)
P(`M-2.6 -21 L-4.4 -13 M2.6 -21 L4.2 -13`,null,INK,1.5);P(`M-2.6 -21 L-4.4 -13 M2.6 -21 L4.2 -13`,null,SKIN,0.7);
P('M-2 -24 C-4 -18 -6 -12 -8 -7 C-2 -5 3 -5 7 -7 C5 -12 3 -18 2 -24 Z','#f4ecda',INK,0.7);
// her head from behind, turned a little to the right: only the line of the cheek and jaw shows past the hair
P('M1.6 -31.4 C3.6 -31 4.6 -29 4.5 -27 C4.4 -25.4 3.6 -24.2 2.2 -23.8 Z',SKIN,INK,0.5);
E(-0.4,-28,3.9,4.4,0,HAIR,INK,0.6);
// her hair down her back, over the dress
P('M-3.4 -27 C-4 -22 -3.6 -18 -2.6 -16 C-1 -15.4 1 -15.4 2.4 -16.2 C3 -19 2.8 -23 2.6 -27 Z',HAIR,INK,0.5);
E(0,-31.5,4.6,1.4,0,null,'#4a8a30',1.4);
g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(-6,-26,0,-6,-26,16);gl.addColorStop(0,'rgba(170,255,190,0.7)');gl.addColorStop(1,'rgba(170,255,190,0)');g.fillStyle=gl;g.fillRect(-24,-44,36,36);g.restore();
P(`M-3 -29 C-10 -28 -14 ${-24+Math.sin(t*5)*2} -20 ${-26+Math.sin(t*5)*3}`,null,'#2bbf6a',1.6);g.restore()}
/* her mother: she waves, the wind takes blossom from her hand after the child; when the child is gone she lowers her arm */
const MX=212,MY=318;
E(MX+4,MY,26,3,0,'rgba(30,60,20,0.25)');
P(`M${MX-9} ${MY-150} C${MX-11} ${MY-140} ${MX-8} ${MY-132} ${MX-6} ${MY-126} C${MX-12} ${MY-90} ${MX-22} ${MY-40} ${MX-24} ${MY} C${MX-4} ${MY+3} ${MX+20} ${MY+3} ${MX+40} ${MY-1} C${MX+34} ${MY-6} ${MX+26} ${MY-10} ${MX+22} ${MY-14} C${MX+16} ${MY-50} ${MX+11} ${MY-96} ${MX+8} ${MY-126} C${MX+10} ${MY-134} ${MX+12} ${MY-142} ${MX+10} ${MY-150} C${MX+4} ${MY-154} ${MX-4} ${MY-154} ${MX-9} ${MY-150} Z`,'#2f7a4a',INK,1.1);
{const D=`M${MX-9} ${MY-150} C${MX-11} ${MY-140} ${MX-8} ${MY-132} ${MX-6} ${MY-126} C${MX-12} ${MY-90} ${MX-22} ${MY-40} ${MX-24} ${MY} C${MX-4} ${MY+3} ${MX+20} ${MY+3} ${MX+40} ${MY-1} C${MX+34} ${MY-6} ${MX+26} ${MY-10} ${MX+22} ${MY-14} C${MX+16} ${MY-50} ${MX+11} ${MY-96} ${MX+8} ${MY-126} C${MX+10} ${MY-134} ${MX+12} ${MY-142} ${MX+10} ${MY-150} C${MX+4} ${MY-154} ${MX-4} ${MY-154} ${MX-9} ${MY-150} Z`;K.folds(D,[`M${MX+2} ${MY-120} C${MX+2} ${MY-80} ${MX+6} ${MY-40} ${MX+10} ${MY}`,`M${MX-3} ${MY-120} C${MX-6} ${MY-80} ${MX-8} ${MY-40} ${MX-9} ${MY}`],0.8);for(let r=0;r<6;r++)for(let k=0;k<2+(r>>1);k++){const y=MY-108+r*16,w=8+r*2.8,q=MX+2+((k+0.5)/(2+(r>>1))-0.5)*2*w;K.triskele(q,y,1.7,'#e2b34a',0.55,r+k)}K.hem(D,u=>[MX-26+70*u,MY-4+Math.sin(u*Math.PI)*3.4-u*1.5],17,8,{band:'#173f28'})}
P(`M${MX-6} ${MY-126} C${MX-1} ${MY-124} ${MX+3} ${MY-124} ${MX+8} ${MY-126}`,null,'#d9b04a',1.6);
P(`M${MX-8} ${MY-146} C${MX-14} ${MY-128} ${MX-16} ${MY-110} ${MX-14} ${MY-96}`,null,INK,4.6);P(`M${MX-8} ${MY-146} C${MX-14} ${MY-128} ${MX-16} ${MY-110} ${MX-14} ${MY-96}`,null,'#2f7a4a',3.2);
const turn=0.25-0.1*ez((t-9)/2);
g.save();g.translate(MX+1,MY-164);g.rotate(turn);E(1,0,9,11.5,0,SKIN,INK,0.9);
P('M6 -12 C-2 -15 -10 -10 -10 0 C-10 8 -6 14 -2 16 C1 10 3 4 9 2 C10 -6 9 -10 6 -12 Z',HAIR,INK,0.9);g.restore();
P(`M${MX+4} ${MY-178} C${MX-10} ${MY-182} ${MX-16} ${MY-170} ${MX-14} ${MY-152} C${MX-12} ${MY-124} ${MX-16} ${MY-88} ${MX-18} ${MY-62} C${MX-20} ${MY-48} ${MX-28} ${MY-44} ${MX-32} ${MY-50} C${MX-34} ${MY-56} ${MX-28} ${MY-58} ${MX-26} ${MY-52} C${MX-14} ${MY-42} ${MX-4} ${MY-58} ${MX-2} ${MY-76} C${MX+2} ${MY-102} ${MX+2} ${MY-128} ${MX+4} ${MY-148} C${MX+6} ${MY-160} ${MX+8} ${MY-170} ${MX+4} ${MY-178} Z`,HAIR,INK,1);
K.comb(`M${MX+4} ${MY-178} C${MX-10} ${MY-182} ${MX-16} ${MY-170} ${MX-14} ${MY-152} C${MX-12} ${MY-124} ${MX-16} ${MY-88} ${MX-18} ${MY-62} C${MX-20} ${MY-48} ${MX-28} ${MY-44} ${MX-32} ${MY-50} C${MX-34} ${MY-56} ${MX-28} ${MY-58} ${MX-26} ${MY-52} C${MX-14} ${MY-42} ${MX-4} ${MY-58} ${MX-2} ${MY-76} C${MX+2} ${MY-102} ${MX+2} ${MY-128} ${MX+4} ${MY-148} C${MX+6} ${MY-160} ${MX+8} ${MY-170} ${MX+4} ${MY-178} Z`,26,u=>`M${MX+6-u*13} ${MY-181} C${MX+8-u*24} ${MY-150} ${MX+4-u*20} ${MY-100} ${MX-2-u*16} ${MY-72+u*10} C${MX-6-u*14} ${MY-54+u*4} ${MX-18-u*8} ${MY-46} ${MX-30} ${MY-48}`);K.plait(u=>[MX-4-u*6+Math.sin(u*4)*1.4,MY-166+u*96],20,2.2,2,'#d8692a','#e6b84c','#3a1606');
if(0)for(let k=0;k<3;k++){g.beginPath();g.moveTo(MX-2-k*4,MY-172+k*2);g.bezierCurveTo(MX-8-k*3,MY-128,MX-8-k*3,MY-88,MX-14-k*4,MY-54+k*4);g.stroke()}
const down=ez((t-9.2)/2.6),wv=Math.sin(t*4)*4*(1-down);
const ax=lerp(MX+34+wv*0.6,MX+20,down),ay=lerp(MY-196+wv*0.2,MY-102,down);
const c1x=lerp(MX+18,MX+14,down),c1y=lerp(MY-160,MY-132,down),c2x=lerp(MX+26,MX+20,down),c2y=lerp(MY-176,MY-116,down);
const armD=`M${MX+8} ${MY-146} C${c1x} ${c1y} ${c2x} ${c2y} ${ax} ${ay}`;P(armD,null,INK,4.6);P(armD,null,'#2f7a4a',3.2);
E(ax+1,ay-2*(1-down),2.4,3,0.3,SKIN,INK,0.6);
// blossom drifting down from the apple tree
K.st.s=55;for(let i=0;i<26;i++){const x0=60+R()*150,y0=60+R()*80,sp=10+R()*12,f=((t*sp/200)+R())%1,x=x0+f*90+Math.sin(t*1.5+i)*10,y=y0+f*230;g.save();g.globalAlpha=f<0.9?1:(1-f)*10;g.translate(x,y);g.rotate(t*2+i);E(0,0,2.4,1.3,0,i%3?'#f4b8c6':'#ffffff');g.restore()}
// blossom leaves the apple tree's crown and follows the child over the water
K.st.s=99;for(let i=0;i<170;i++){const b=0.2+i*0.045,L=3.0+R()*0.8,f=(t-b)/L,ph=R()*TAU,sz=R();if(f<0||f>1.25)continue;
  const tx=Math.min(gx(b+L),660),ty=GYb-24-(tx>640?30:0);const hx=70+(i*37)%140,hy=64+(i*53)%80;
  const ff=Math.min(f,1),u=1-ff,cx=(hx+tx)/2,cy=Math.min(hy,ty)-80;
  let x=u*u*hx+2*u*ff*cx+ff*ff*tx+Math.sin(ff*7+ph+t)*10*ff,y=u*u*hy+2*u*ff*cy+ff*ff*ty+Math.cos(ph+t*1.3)*6*ff;
  if(f>1){const o=(f-1)*4;/* they settle round her */x+=Math.cos(ph)*12*o;y+=Math.sin(ph)*8*o+o*10}
  const a=f>1?1-(f-1)*4:1;g.save();g.globalAlpha=Math.max(0,a);g.translate(x,y);g.rotate(ph+t*2);E(0,0,2.8-ff,1.5-ff*0.5,0,sz<0.35?'#ffffff':'#f4b8c6',ff<0.15?INK:null,0.4);g.restore()}
}
if(on('front')){
blades(80,368,44,['#4f8a30','#5e9a38','#3f7a2a']);
for(let i=0;i<90;i++){const x=480+R()*170,y=R()*R()*90;leaf(x,y,10+R()*6,R()*TAU,['#3f7f30','#5a9a3a','#2f6a2a'][i%3])}}
}
/* Page 1, insular style: the apple tree rings them round like an illumination; a bright clearing of tall round-crowned trees behind. 640 x 364. */
function kellsPage1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;
const TAU=Math.PI*2,INK='#1d1610',SKIN='#f2dcc2',HAIR='#b4501c',HAIRD='#8a3a12';
let s=7;const R=()=>{s=(s*16807)%2147483647;return(s-1)/2147483646};
const P=(d,fill,stroke,lw,gg=g)=>{const p=new Path2D(d);if(fill){gg.fillStyle=fill;gg.fill(p);if(stroke===INK&&fill[0]==='#')volume(gg,p,d,fill)}if(stroke){gg.strokeStyle=stroke;gg.lineWidth=lw||1;gg.lineJoin='round';gg.lineCap='round';gg.stroke(p)}};
const C=(x,y,r,fill,stroke,lw,gg=g)=>{gg.beginPath();gg.arc(x,y,r,0,TAU);if(fill){gg.fillStyle=fill;gg.fill()}if(stroke){gg.strokeStyle=stroke;gg.lineWidth=lw||1;gg.stroke()}};
const E=(x,y,rx,ry,a,fill,stroke,lw,gg=g)=>{gg.beginPath();gg.ellipse(x,y,rx,ry,a,0,TAU);if(fill){gg.fillStyle=fill;gg.fill();if(stroke===INK&&rx>3&&fill[0]==='#')roundVolume(gg,x,y,rx,ry,fill)}if(stroke){gg.strokeStyle=stroke;gg.lineWidth=lw||1;gg.stroke()}};
const spiral=(x,y,r,turns,col,lw,dir=1,a0=0,gg=g)=>{gg.beginPath();const n=50*turns;for(let i=0;i<=n;i++){const f=i/n,a=a0+dir*f*turns*TAU,rr=r*(1-f*0.9);const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;i?gg.lineTo(px,py):gg.moveTo(px,py)}gg.strokeStyle=col;gg.lineWidth=lw;gg.lineCap='round';gg.stroke()};
const leaf=(x,y,l,a,col,gg=g,line=true)=>{gg.save();gg.translate(x,y);gg.rotate(a);P(`M0 0 C${l*0.3} ${-l*0.3} ${l*0.75} ${-l*0.24} ${l} 0 C${l*0.75} ${l*0.24} ${l*0.3} ${l*0.3} 0 0 Z`,col,line?'rgba(20,35,12,0.7)':null,0.6,gg);gg.restore()};
const blossom=(x,y,r,col,mid,gg=g)=>{for(let k=0;k<5;k++){const a=k/5*TAU-1.57;C(x+Math.cos(a)*r*0.6,y+Math.sin(a)*r*0.6,r*0.5,col,null,0,gg)}C(x,y,r*0.3,mid,null,0,gg)};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const SC=g.getTransform().a||1;
if(on('back')){
/* ================= the clearing behind ================= */
let gr=g.createLinearGradient(0,0,0,290);gr.addColorStop(0,'#1f4a22');gr.addColorStop(0.5,'#3f7a2c');gr.addColorStop(1,'#8fbf48');g.fillStyle=gr;g.fillRect(0,0,640,364);
/* round-crowned trees in three rows, each crown made of fine branching strokes */
const KQ=KH(g);KQ.st.s=17;const crown=(x,y,r,base,line,trk)=>KQ.crown(x,y,r,base,line,trk,290);
for(let x=-20;x<680;x+=46)crown(x+(R()-0.5)*10,60+R()*18,30+R()*8,'#3d7a2e','#5f9a3a','#6a5a3a');
for(let x=0;x<680;x+=58)crown(x+(R()-0.5)*14,112+R()*20,32+R()*8,'#5e9a38','#86bd4c','#8a7650');
for(let x=-30;x<680;x+=72)crown(x+(R()-0.5)*16,168+R()*18,30+R()*8,'#82b84a','#a8d462','#a08a60');
/* pale trunks without crowns, the deep wood */
g.strokeStyle='rgba(190,170,120,0.55)';g.lineWidth=1.4;for(let i=0;i<46;i++){const x=R()*640;g.beginPath();g.moveTo(x,150+R()*60);g.lineTo(x+(R()-0.5)*3,290);g.stroke()}
/* a shaft of light down into the clearing */
g.save();g.globalCompositeOperation='screen';let lg=g.createLinearGradient(260,0,360,300);lg.addColorStop(0,'rgba(255,250,200,0.5)');lg.addColorStop(1,'rgba(255,250,200,0)');g.fillStyle=lg;g.beginPath();g.moveTo(250,0);g.lineTo(310,0);g.lineTo(400,300);g.lineTo(300,300);g.fill();g.restore();
/* meadow, glowing where the light falls */
P('M0 280 C160 272 300 284 420 276 C520 270 600 280 640 276 L640 364 L0 364 Z','#a9cf58');KH(g).grass(500,300,364,130,510);
gr=g.createRadialGradient(330,320,20,330,320,330);gr.addColorStop(0,'rgba(240,255,170,0.85)');gr.addColorStop(1,'rgba(240,255,170,0)');g.fillStyle=gr;g.fillRect(0,270,640,94);
/* the river, winding out of the wood toward us */
P('M0 284 C120 280 240 290 360 286 C480 282 560 290 640 286 L640 298 C540 304 460 294 340 300 C220 306 120 294 0 300 Z','#2f7f8a',INK,0.9);
g.strokeStyle='rgba(230,250,245,0.8)';g.lineWidth=0.9;for(let k=0;k<9;k++){const x0=40+k*70+Math.sin(t+k)*4,y0=291+Math.sin(k*1.7)*2;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(x0+8,y0-2,x0+16,y0);g.stroke();if(k%2)spiral(x0+22,y0,2.4,1.3,'rgba(230,250,245,0.8)',0.8)}
s=91;for(let i=0;i<70;i++){const x=R()*640,y=290+R()*72;R()<0.6?blossom(x,y,2.2+R()*1.4,'#ffffff','#e8c040'):blossom(x,y,2,'#f6c0cc','#c05070')}
}
if(on('live')){
/* ================= Brigid and her mother, seen from behind ================= */
g.save();g.translate(0,-18);
const MX=352,GX=290,GY=334,MY=334,sw=Math.sin(t*2.2);
const sh=(x,y,rx)=>E(x,y,rx,3,0,'rgba(30,60,20,0.25)');sh(MX+6,MY,30);sh(GX,GY,16);
const ez=x=>x<0?0:x>1?1:x*x*(3-2*x),lerp=(a,b,f)=>a+(b-a)*f;
const dn=ez((t-0.4)/5.4),rel=ez((t-6.4)/1.8),pulse=Math.exp(-Math.pow(t-6,2)/0.6);
const W0=GX,WY=lerp(203,226,dn)-sw*0.5*(1-dn);
// once the wreath sits on the girl's head, her mother's hands come back to her and rest folded at her waist
const KM=KH(g);
const h1=[lerp(W0-13,MX-15,rel),lerp(WY,213,rel)],h2=[lerp(W0+14,MX-11,rel),lerp(WY+2,215,rel)];
const arm=(d,col)=>{P(d,null,INK,4.8);P(d,null,col,3.4)};
// her far arm: it starts behind her, and only the forearm shows, reaching to the near side of the wreath
arm(`M${MX-1} 192 C${MX-16} ${196+(h2[1]-192)*0.3} ${h2[0]+18} ${h2[1]+3} ${h2[0]} ${h2[1]}`,'#26663c');
// the gown: tall and narrow, a little train behind
P(`M${MX-10} 182 C${MX-12} 192 ${MX-8} 200 ${MX-6} 206 C${MX-12} 240 ${MX-24} 290 ${MX-28} ${MY} C${MX-8} ${MY+3} ${MX+18} ${MY+3} ${MX+44} ${MY-1} C${MX+40} ${MY-6} ${MX+30} ${MY-8} ${MX+24} ${MY-12} C${MX+18} 280 ${MX+12} 236 ${MX+8} 206 C${MX+10} 198 ${MX+12} 190 ${MX+10} 182 C${MX+4} 178 ${MX-4} 178 ${MX-10} 182 Z`,'#2f7a4a',INK,1.1);
P(`M${MX-2} 210 C${MX-6} 250 ${MX-12} 296 ${MX-14} ${MY-2} M${MX+4} 210 C${MX+8} 250 ${MX+14} 296 ${MX+20} ${MY-6}`,null,'#1f5e36',0.9);
{const D=`M${MX-10} 182 C${MX-12} 192 ${MX-8} 200 ${MX-6} 206 C${MX-12} 240 ${MX-24} 290 ${MX-28} ${MY} C${MX-8} ${MY+3} ${MX+18} ${MY+3} ${MX+44} ${MY-1} C${MX+40} ${MY-6} ${MX+30} ${MY-8} ${MX+24} ${MY-12} C${MX+18} 280 ${MX+12} 236 ${MX+8} 206 C${MX+10} 198 ${MX+12} 190 ${MX+10} 182 C${MX+4} 178 ${MX-4} 178 ${MX-10} 182 Z`;for(let r=0;r<6;r++)for(let k=0;k<2+(r>>1);k++){const y=224+r*15,w=7+r*3.4,q=MX-r*0.8+((k+0.5)/(2+(r>>1))-0.5)*2*w;KM.triskele(q,y,1.7,'#e2b34a',0.55,r+k)}KM.hem(D,u=>[MX-30+76*u,MY-4+Math.sin(u*Math.PI)*3.4-u*1.5],18,8,{band:'#173f28'})}
P(`M${MX-7} 206 C${MX-2} 208 ${MX+3} 208 ${MX+8} 206`,null,'#d9b04a',1.6);
// head in lost profile
g.save();g.translate(MX-3,166);g.rotate(-0.3);E(-1,0,9,11.5,0,SKIN,INK,0.9);
P('M-6 -12 C2 -15 10 -10 10 0 C10 8 6 14 2 16 C-1 10 -3 4 -9 2 C-10 -6 -9 -10 -6 -12 Z',HAIR,INK,0.9);g.restore();
// hair down the length of her back
P(`M${MX-6} 160 C${MX+8} 156 ${MX+16} 168 ${MX+14} 186 C${MX+12} 214 ${MX+16} 250 ${MX+20} 276 C${MX+22} 290 ${MX+30} 296 ${MX+34} 290 C${MX+36} 284 ${MX+30} 280 ${MX+27} 286 C${MX+14} 296 ${MX+4} 280 ${MX+2} 262 C${MX-2} 236 ${MX-2} 210 ${MX-4} 190 C${MX-6} 178 ${MX-8} 168 ${MX-6} 160 Z`,HAIR,INK,1);
KM.comb(`M${MX-6} 160 C${MX+8} 156 ${MX+16} 168 ${MX+14} 186 C${MX+12} 214 ${MX+16} 250 ${MX+20} 276 C${MX+22} 290 ${MX+30} 296 ${MX+34} 290 C${MX+36} 284 ${MX+30} 280 ${MX+27} 286 C${MX+14} 296 ${MX+4} 280 ${MX+2} 262 C${MX-2} 236 ${MX-2} 210 ${MX-4} 190 C${MX-6} 178 ${MX-8} 168 ${MX-6} 160 Z`,26,u=>`M${MX-6+u*14} 158 C${MX-6+u*22} 190 ${MX-4+u*20} 240 ${MX+4+u*16} ${264+u*14} C${MX+8+u*14} ${282+u*6} ${MX+18+u*8} ${292+u*2} ${MX+30} 290`);KM.plait(u=>[MX+5+u*6+Math.sin(u*4)*1.4,172+u*92],20,2.2,2,'#d8692a','#e6b84c','#3a1606');
if(0)for(let k=0;k<3;k++){g.beginPath();g.moveTo(MX+2+k*4,166+k*2);g.bezierCurveTo(MX+8+k*3,210,MX+8+k*3,250,MX+14+k*4,284-k*4);g.stroke()}
// her near arm, from her shoulder, elbow out, to the far side of the wreath
arm(`M${MX-9} 185 C${MX-16} 186 ${MX-24} 192 ${MX-32} 198 C${MX-44} 206 ${h1[0]+7} ${h1[1]-6} ${h1[0]} ${h1[1]}`,'#2f7a4a');
/* Brigid, her back to us, turned a little toward her mother */
// legs and little shoes, heels toward us
P(`M${GX-3} 306 L${GX-3.5} ${GY-2} M${GX+3} 306 L${GX+3.5} ${GY-2}`,null,INK,2.6);P(`M${GX-3} 306 L${GX-3.5} ${GY-2} M${GX+3} 306 L${GX+3.5} ${GY-2}`,null,SKIN,1.3);
E(GX-3.6,GY-0.8,2.4,1.8,0,'#5a3a22',INK,0.6);E(GX+3.6,GY-0.8,2.4,1.8,0,'#5a3a22',INK,0.6);
// arms first: they hang a little behind her dress
for(const sd of[-1,1]){const d=`M${GX+sd*6} 251 C${GX+sd*11} 262 ${GX+sd*12} 274 ${GX+sd*11} 284`;P(d,null,INK,3.6);P(d,null,'#f4ecda',2.2);E(GX+sd*11,285.5,1.9,2.4,0,SKIN,INK,0.6)}
// dress, from the back: lacing down the spine and a green sash tied in a bow
P(`M${GX-7} 248 C${GX-11} 266 ${GX-15} 290 ${GX-16} 308 C${GX-5} 311 ${GX+7} 311 ${GX+18} 307 C${GX+16} 290 ${GX+12} 266 ${GX+8} 248 C${GX+3} 245 ${GX-3} 245 ${GX-7} 248 Z`,'#f4ecda',INK,1);
{const D=`M${GX-7} 248 C${GX-11} 266 ${GX-15} 290 ${GX-16} 308 C${GX-5} 311 ${GX+7} 311 ${GX+18} 307 C${GX+16} 290 ${GX+12} 266 ${GX+8} 248 C${GX+3} 245 ${GX-3} 245 ${GX-7} 248 Z`;KM.folds(D,[-0.6,-0.2,0.25,0.65].map(q=>`M${GX+q*9} 274 C${GX+q*13} 286 ${GX+q*17} 298 ${GX+q*18} 312`),0.6);KM.hem(D,u=>[GX-17+36*u,304.6+Math.sin(u*Math.PI)*2],10,5.6)}
g.strokeStyle='#b8a888';g.lineWidth=0.7;g.beginPath();for(let k=0;k<6;k++){const y=252+k*3;g.moveTo(GX-1.6,y);g.lineTo(GX+1.8,y+1.6);g.moveTo(GX+1.6,y);g.lineTo(GX-1.8,y+1.6)}g.stroke();
P(`M${GX-8} 270 C${GX-2} 272 ${GX+4} 272 ${GX+10} 270`,null,'#2bbf6a',2.4);
P(`M${GX+1} 271 c-5 -4 -8 2 -1 2 Z M${GX+1} 271 c5 -4 8 2 1 2 Z`,'#2bbf6a',INK,0.6);
P(`M${GX} 272 C${GX-2} 280 ${GX-1+sw} 286 ${GX-3+sw*1.5} 292 M${GX+2} 272 C${GX+3} 280 ${GX+5+sw} 288 ${GX+4+sw*1.5} 294`,null,'#1e8a4a',1.1);
// her hair falls over her shoulders to the middle of her back
g.save();g.translate(GX,234);g.rotate(0.22-0.17*dn);
E(0,0,9.5,10.5,0,SKIN,INK,0.9);
P('M-9.6 1 C-11 -9 -4 -13 1 -13 C7 -13 10 -8 9 -2 C7 -4 6 -1 7 4 C8 8 7 11 5 13 C0 14 -6 12 -9 8 Z',HAIR,INK,0.9);
P('M-2 -2 c-6 -4 -8 2 -1 2 Z M-2 -2 c4 -6 9 -2 2 1 Z','#2bbf6a',INK,0.6);
g.restore();
P(`M${GX-9} 238 C${GX-11} 248 ${GX-10} 256 ${GX-8} 264 C${GX-6} 268 ${GX-3} 266 ${GX-2} 262 C${GX+1} 266 ${GX+5} 266 ${GX+6} 262 C${GX+8} 254 ${GX+7} 246 ${GX+5} 242 C${GX+1} 244 ${GX-5} 242 ${GX-9} 238 Z`,HAIR,INK,0.9);
KM.comb(`M${GX-9} 238 C${GX-11} 248 ${GX-10} 256 ${GX-8} 264 C${GX-6} 268 ${GX-3} 266 ${GX-2} 262 C${GX+1} 266 ${GX+5} 266 ${GX+6} 262 C${GX+8} 254 ${GX+7} 246 ${GX+5} 242 C${GX+1} 244 ${GX-5} 242 ${GX-9} 238 Z`,16,u=>`M${GX-8+u*13} 237 C${GX-11+u*18} 248 ${GX-10+u*17} 256 ${GX-8+u*14} 269`,undefined,0.5);if(0)P(`M${GX-5} 246 C${GX-6} 254 ${GX-5} 260 ${GX-3} 264 M${GX+2} 246 C${GX+3} 254 ${GX+3} 258 ${GX+3} 262`,null,HAIRD,0.7);
P(`M${GX-2} 233 C${GX-4} 246 ${GX-1+sw} 254 ${GX-5+sw*1.5} 264`,null,'#2bbf6a',1.4);
/* the wreath in her mother's hands */
g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(W0,WY,0,W0,WY,34);gl.addColorStop(0,`rgba(190,255,200,${(0.45+0.5*pulse).toFixed(3)})`);gl.addColorStop(1,'rgba(190,255,200,0)');g.fillStyle=gl;g.fillRect(W0-40,WY-40,80,80);g.restore();
E(W0,WY,14,4.6,0,null,INK,4.6);E(W0,WY,14,4.6,0,null,'#4a8a30',3.2);
for(let k=0;k<16;k++){const a=k/16*TAU,x=W0+Math.cos(a)*14,y=WY+Math.sin(a)*4.6;leaf(x,y,6,a+1.2,k%2?'#5e9a3a':'#3f7f30')}
for(let k=0;k<7;k++){const a=k/7*TAU+0.3;blossom(W0+Math.cos(a)*14,WY+Math.sin(a)*4.6-1,2.2,k%3?'#ffffff':'#f2a8ba','#d8a040')}
E(W0,WY,14,4.6,0,null,'rgba(60,220,120,0.9)',0.8);
E(h1[0],h1[1],2.6,3.2,0.3,SKIN,INK,0.7);E(h2[0],h2[1],2.6,3.2,-0.3,SKIN,INK,0.7);
g.restore();
}
if(on('front')){
/* ================= the apple tree, ringing them round ================= */
const W=640*SC,H=364*SC,F=mk(W,H),f=F.getContext('2d');f.scale(SC,SC);
// a dense ground of leaves, spirals and blossom
f.fillStyle='#244f22';f.fillRect(0,0,640,364);
s=300;for(let i=0;i<1300;i++){const x=R()*660-10,y=R()*380-10;leaf(x,y,9+R()*7,R()*TAU,['#2f6a2a','#3f7f30','#5a9a3a','#77b048','#2a5a24'][Math.floor(R()*5)],f,R()<0.5)}
for(let i=0;i<90;i++){const x=R()*640,y=R()*364;spiral(x,y,4+R()*6,1.6,'rgba(200,235,150,0.55)',0.9,R()<0.5?1:-1,R()*TAU,f)}
for(let i=0;i<120;i++){const x=R()*640,y=R()*364;const n=2+Math.floor(R()*3);for(let k=0;k<n;k++)blossom(x+(R()-0.5)*10,y+(R()-0.5)*8,2.4+R()*1.6,R()<0.3?'#ffffff':'#f2a8ba','#d8a040',f)}
// cut the window: an oval through the leaves, standing on the grass
const CX=320,CY=186,RX=170,RY=162;
f.globalCompositeOperation='destination-out';f.beginPath();f.ellipse(CX,CY,RX,RY,0,0,TAU);f.fill();
f.globalCompositeOperation='source-over';g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(F,0,0);g.restore();
edgeShadow(g,{path:d=>{g.beginPath();g.ellipse(CX,CY,RX-d,RY-d,0,0,TAU)}});
// the trunk itself, grown into a ring, with spirals worked in the bark
const ringPath=(w)=>{g.beginPath();g.ellipse(CX,CY,RX+w,RY+w,0,0,TAU)};
g.lineCap='round';ringPath(0);g.strokeStyle=INK;g.lineWidth=34;g.stroke();ringPath(0);g.strokeStyle='#9a6630';g.lineWidth=31;g.stroke();
ringPath(-8);g.strokeStyle='#b88044';g.lineWidth=10;g.stroke();ringPath(9);g.strokeStyle='#7a4c22';g.lineWidth=7;g.stroke();
g.strokeStyle='#5e3a1a';g.lineWidth=0.8;for(const dw of[-12,-4,4,12]){ringPath(dw);g.stroke()}
for(let k=0;k<20;k++){const a=k/20*TAU+0.15,x=CX+Math.cos(a)*RX,y=CY+Math.sin(a)*RY;C(x,y,8.5,'#a87038',INK,0.8);spiral(x,y,7,1.8,'#5e3a1a',1.1,k%2?1:-1,a)}
richEdge(KQ1(g),g,{path:d=>{g.beginPath();g.ellipse(CX,CY,RX-d,RY-d,0,0,TAU)},pts:[...Array(20)].map((_,k)=>{const a=k/20*TAU+0.15;return[CX+Math.cos(a)*RX,CY+Math.sin(a)*RY]}),wood:['#9a6630','#b88044','#7a4c22'],hw:14,out:(x,y)=>((x-CX)/(RX+40))**2+((y-CY)/(RY+40))**2>1,cols:['#3f8a34','#64a840','#8cc456','#2f6f2c'],seed:512});
// branches: they leave the ring, taper, fork and fork again, and vanish into the leaves
const tips=[];
const branch=(x,y,a,len,w,d)=>{const bend=(R()-0.5)*0.5,mx=x+Math.cos(a+bend)*len*0.5,my=y+Math.sin(a+bend)*len*0.5,ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len;
  const nx=-Math.sin(a),ny=Math.cos(a),w2=w*0.62;
  const quad=(ww,ww2,col)=>{g.beginPath();g.moveTo(x+nx*ww,y+ny*ww);g.quadraticCurveTo(mx+nx*(ww+ww2)/2,my+ny*(ww+ww2)/2,ex+nx*ww2,ey+ny*ww2);g.lineTo(ex-nx*ww2,ey-ny*ww2);g.quadraticCurveTo(mx-nx*(ww+ww2)/2,my-ny*(ww+ww2)/2,x-nx*ww,y-ny*ww);g.closePath();g.fillStyle=col;g.fill()};
  quad(w/2+1.2,w2/2+1.2,INK);quad(w/2,w2/2,'#9a6630');
  g.strokeStyle='#c08a4a';g.lineWidth=Math.max(0.6,w*0.18);g.beginPath();g.moveTo(x+nx*w*0.18,y+ny*w*0.18);g.quadraticCurveTo(mx,my,ex,ey);g.stroke();
  if(d<=0||w<1.6){tips.push([ex,ey,a]);return}
  const n=R()<0.35?3:2;for(let k=0;k<n;k++)branch(ex,ey,a+(k-(n-1)/2)*(0.5+R()*0.3)+(R()-0.5)*0.2,len*(0.62+R()*0.15),w2,d-1)};
s=404;for(let k=0;k<11;k++){const a=k/11*TAU+0.2,x=CX+Math.cos(a)*(RX+12),y=CY+Math.sin(a)*(RY+12);branch(x,y,a+(R()-0.5)*0.4,30+R()*16,9,3)}
for(const[x,y,a]of tips){for(let k=0;k<5;k++)leaf(x,y,9+R()*6,a+(R()-0.5)*2.4,['#3f7f30','#5a9a3a','#77b048'][k%3]);if(R()<0.7)for(let k=0;k<3;k++)blossom(x+(R()-0.5)*10,y+(R()-0.5)*10,2.6+R()*1.4,R()<0.35?'#ffffff':'#f2a8ba','#d8a040')}
// blossom clusters thrown over the boughs and the ring
s=777;for(let i=0;i<70;i++){const a=R()*TAU,rr=RX+(R()-0.3)*40;const x=CX+Math.cos(a)*rr,y=CY+Math.sin(a)*rr;for(let k=0;k<3;k++)blossom(x+(R()-0.5)*12,y+(R()-0.5)*10,2.8+R()*1.8,R()<0.35?'#ffffff':'#f2a8ba','#d8a040')}
for(let i=0;i<40;i++){const a=R()*TAU;leaf(CX+Math.cos(a)*(RX+14),CY+Math.sin(a)*(RY+14),12,a+(R()-0.5),'#4a8a3a')}
}
if(on('top')){
/* petals drifting through the window */
s=50;for(let i=0;i<22;i++){const x=180+(R()*280+t*12)%280,y=40+R()*230+Math.sin(t+i)*5;g.save();g.translate(x,y);g.rotate(R()*3+t);E(0,0,2.6,1.4,0,R()<0.4?'#ffffff':'#f4b8c6');g.restore()}
}
}
/* ====== Chapter II, The Hall: four pages in the insular style ====== */
/* the frame's shadow falling into the picture (drawn before the wood) */
const edgeShadow=(g,o)=>{g.save();o.path(0);g.closePath();g.clip();for(let i=0;i<26;i++){o.path(0);g.strokeStyle='rgba(18,8,6,0.022)';g.lineWidth=26+i*2.3;g.stroke()}g.restore()};
const KQ1=g=>KH(g);
/* grain in the wood, light on its upper side, carved bosses, and the nearest leaves over the hedge */
const richEdge=(K,g,o)=>{const{path,pts,wood,hw=11,apex=null,out,cols,seed=512,thorn=false,gold=true}=o,{TAU,INK,P,C,R,leaf,blossom,RG,triskele}=K;const lt=mixc(wood[1],'#fff0c0',0.45),dk=mixc(wood[2],'#0a0402',0.5);
  g.save();if(apex){g.beginPath();g.rect(0,0,640,364);g.ellipse(apex[0],apex[1],46,30,0,0,TAU);g.clip('evenodd')}for(let d=-hw;d<=hw;d+=1.4){path(d);const e=d/hw;g.globalAlpha=e<-0.5?0.4:e>0.55?0.55:0.42;g.strokeStyle=e<-0.5?lt:e>0.55?dk:Math.round(d*5)%2?wood[2]:lt;g.lineWidth=0.8;g.setLineDash([30+d,3,17,4]);g.lineDashOffset=d*13;g.stroke()}g.restore();
  pts.forEach(([x,y],i)=>{if(apex&&Math.abs(x-apex[0])<44&&y<apex[1]+48)return;C(x,y,8.4,RG(x-3,y-3,1,11,[0,lt],[0.6,wood[0]],[1,dk]),INK,1);C(x,y,6.8,null,dk,0.6);triskele(x,y,2.6,dk,1.2,i);triskele(x-0.3,y-0.3,2.6,gold?'#f6cf8c':lt,0.6,i);C(x,y,1,gold?'#f4c45a':lt)});
  if(apex){const[x,y]=apex;C(x,y,11.5,gold?RG(x-4,y-4,1,14,[0,'#ffe9a8'],[0.5,'#d9a238'],[1,'#7a4f14']):RG(x-4,y-4,1,14,[0,lt],[0.6,wood[0]],[1,dk]),INK,1.1);triskele(x,y,4,dk,1.2,-1.57);C(x,y,1.6,'#c8303a',INK,0.5)}
  K.st.s=seed;for(let i=0;i<170;i++){const x=R()*640,y=R()*364,l=11+R()*8,a=R()*TAU,c=cols[Math.floor(R()*cols.length)],f=R();if(!out(x,y))continue;g.save();g.translate(1.4,2);leaf(x,y,l,a,'rgba(5,14,8,0.42)',false);g.restore();leaf(x,y,l,a,c);if(!thorn&&i%5===0)blossom(x+3,y-3,3.4,o.fl?o.fl[i%2]:(f<0.6?'#f9b7c8':'#fff'),'#e3a52e')}
  g.save();g.fillStyle=RG(320,182,250,410,[0,'rgba(6,14,10,0)'],[1,'rgba(6,14,10,0.5)']);g.fillRect(0,0,640,364);g.restore()};
/* the hall's wall: withies really woven through the posts, ivy climbing in it. tone: the colour of the hour over it */
const wickerWall=(K,g,tone=null,ivy=true)=>{const{P,C,E,R,INK,LG,RG,inside,leaf,blossom}=K;
  g.fillStyle='#4a2f18';g.fillRect(0,0,640,364);const D=x=>`M${x-6} 370 C${x-4} 240 ${x-7} 120 ${x-5} -10 L${x+5} -10 C${x+7} 120 ${x+4} 240 ${x+6} 370 Z`;
  const post=(x,i)=>{P(D(x),LG(x-7,0,x+7,0,[0,'#4c2e17'],[0.35,'#8d6238'],[0.6,'#a5774a'],[1,'#54341b']),INK,0.9);inside(D(x),()=>{K.st.s=900+i*17;for(let k=0;k<7;k++){const o=-5+k*1.7;g.beginPath();g.moveTo(x+o,-5);for(let y=0;y<370;y+=14)g.lineTo(x+o+Math.sin(y*0.05+k*2+i)*0.8,y);g.strokeStyle=k%2?'rgba(40,22,8,0.45)':'rgba(230,180,120,0.25)';g.lineWidth=0.5;g.stroke()}for(let k=0;k<3;k++)E(x+(R()-0.5)*4,R()*330,1.7,3,0,'#4a2c14','#c08a54',0.5)})};
  const xs=[];for(let x=10;x<660;x+=44)xs.push(x);xs.forEach(post);const wy=(x,y,ph)=>y+Math.sin((x+ph*44)/44*Math.PI)*5;
  for(let y=18,r=0;y<300;y+=16,r++){const ph=r%2,line=(o,c,w,al=1)=>{g.beginPath();for(let x=-10;x<=660;x+=4){const yy=wy(x,y,ph)+o;x<-6?g.moveTo(x,yy):g.lineTo(x,yy)}g.strokeStyle=c;g.lineWidth=w;g.globalAlpha=al;g.stroke();g.globalAlpha=1};
    line(2.6,'#1a0d04',8,0.4);line(0,INK,7.4);line(0,['#a5753f','#b98a52','#9a6a3a'][r%3],5.9);line(-1.5,'#e3b87c',1.3,0.75);line(1.7,'#5d3a1c',1.5,0.7);line(0.2,'#7c5228',0.4,0.8);line(-0.6,'#d6a566',0.35,0.7);
    xs.forEach((x,i)=>{if((i+r)%2)return;const yy=wy(x,y,ph);g.save();g.beginPath();g.rect(x-7.4,yy-6,14.8,12);g.clip();post(x,i);g.restore();for(const d of[-1,1]){g.fillStyle=LG(x+d*6.4,0,x+d*13,0,[0,'rgba(20,9,2,0.6)'],[1,'rgba(20,9,2,0)']);g.fillRect(d>0?x+6.4:x-13,yy-3.4,6.6,6.8)}})}
  if(ivy){K.st.s=77;const vine=(x0,y0,len,a0,cv)=>{let x=x0,y=y0,a=a0;const pts=[[x,y]];for(let i=0;i<len;i++){a+=Math.sin(i*0.5+x0)*cv;x+=Math.cos(a)*5;y+=Math.sin(a)*5;pts.push([x,y])}for(const[c,w]of[[INK,2.5],['#5f7d34',1.5]]){g.beginPath();pts.forEach(([p,q],i)=>i?g.lineTo(p,q):g.moveTo(p,q));g.strokeStyle=c;g.lineWidth=w;g.stroke()}
    pts.forEach(([p,q],i)=>{if(i%2)return;const s=i/2%2?1:-1;leaf(p,q,7+R()*4,a0+s*(0.9+R()*0.5),['#3f7f30','#5a9a3a','#7fb64e','#4f8a30'][Math.floor(R()*4)]);if(R()<0.22)blossom(p-s*3,q+2,2.4,R()<0.5?'#fff':'#f7bccb','#e0b23a')})};
    vine(92,300,46,-1.5,0.16);vine(118,60,40,0.5,0.14);vine(166,44,34,1.0,0.17);vine(392,302,40,-1.7,0.13);vine(556,300,38,-1.5,0.12);vine(300,20,24,1.1,0.2)}
  g.save();g.globalCompositeOperation='multiply';g.fillStyle=RG(250,190,60,340,[0,'#fff'],[0.55,'#e8c79a'],[1,'#6f4a2c']);g.fillRect(0,0,640,364);if(tone){g.fillStyle=tone;g.fillRect(0,0,640,364)}g.restore()};
function K2(g){const K=KH(g);const{TAU,INK,SKIN,R,P,C,E,spiral,leaf,blossom}=K;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* a window cut through a wall of leaves, edged with living wood. kind: 'arch' (pointed) or 'oval' */
const archPath=(o,x0,x1,ys,yt)=>{const cx=(x0+x1)/2;o.beginPath();o.moveTo(x0,420);o.lineTo(x0,ys);o.bezierCurveTo(x0,ys-(ys-yt)*0.55,cx-(x1-x0)*0.12,yt+8,cx,yt);o.bezierCurveTo(cx+(x1-x0)*0.12,yt+8,x1,ys-(ys-yt)*0.55,x1,ys);o.lineTo(x1,420)};
const frame=(o)=>{const{kind='arch',x0=150,x1=490,ys=150,yt=14,cx=320,cy=182,rx=200,ry=168,night=false,seed=300}=o;
  const SC=g.getTransform().a||1,F=mk(640*SC,364*SC),f=F.getContext('2d');f.scale(SC,SC);
  const cols=night?['#0f2e22','#16402c','#1f5534','#2b6a3e','#123626']:['#2f6a2a','#3f7f30','#5a9a3a','#77b048','#2a5a24'];
  f.fillStyle=night?'#0b2219':'#244f22';f.fillRect(0,0,640,364);K.st.s=seed;const KF=KH(f);KF.st.s=seed;
  for(let i=0;i<1300;i++){const x=R()*660-10,y=R()*380-10;KF.leaf(x,y,9+R()*7,R()*TAU,cols[Math.floor(R()*5)],R()<0.5)}
  for(let i=0;i<90;i++)KF.spiral(R()*640,R()*364,4+R()*6,1.6,night?'rgba(150,200,170,0.35)':'rgba(200,235,150,0.55)',0.9,R()<0.5?1:-1,R()*TAU);
  for(let i=0;i<110;i++){const x=R()*640,y=R()*364,n=2+Math.floor(R()*3);for(let k=0;k<n;k++)KF.blossom(x+(R()-0.5)*10,y+(R()-0.5)*8,2.3+R()*1.5,night?(R()<0.5?'#e8e2f4':'#c8d8f0'):(R()<0.3?'#ffffff':'#f2a8ba'),night?'#d8c870':'#d8a040')}
  f.globalCompositeOperation='destination-out';if(kind==='arch'){archPath(f,x0,x1,ys,yt);f.closePath();f.fill()}else{f.beginPath();f.ellipse(cx,cy,rx,ry,0,0,TAU);f.fill()}
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(F,0,0);g.restore();
  const EP=d=>{if(kind==='arch')archPath(g,x0+d,x1-d,ys,yt+d);else{g.beginPath();g.ellipse(cx,cy,rx-d,ry-d,0,0,TAU)}};edgeShadow(g,{path:EP});
  // the wooden edge, with spirals carved in it
  const edge=()=>{if(kind==='arch')archPath(g,x0,x1,ys,yt);else{g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,TAU)}};
  const wood=night?['#5a3a22','#7a5030','#3e2614']:['#9a6630','#b88044','#7a4c22'];
  g.lineJoin='round';edge();g.strokeStyle=INK;g.lineWidth=28;g.stroke();edge();g.strokeStyle=wood[0];g.lineWidth=25;g.stroke();edge();g.strokeStyle=wood[1];g.lineWidth=8;g.stroke();
  g.strokeStyle=wood[2];g.lineWidth=0.8;for(const d of[-9,-3,3,9]){g.save();g.translate(d*0.02*0,0);g.restore()}
  // spirals along the edge
  const pts=[];if(kind==='arch'){for(let y=340;y>ys;y-=34){pts.push([x0,y]);pts.push([x1,y])}for(let k=1;k<8;k++){const f2=k/8,u=1-f2;const lx=u*u*u*x0+3*u*u*f2*x0+3*u*f2*f2*((x0+x1)/2-(x1-x0)*0.12)+f2*f2*f2*((x0+x1)/2);const ly=u*u*u*ys+3*u*u*f2*(ys-(ys-yt)*0.55)+3*u*f2*f2*(yt+8)+f2*f2*f2*yt;pts.push([lx,ly]);pts.push([x0+x1-lx,ly])}}
  else for(let k=0;k<22;k++){const a=k/22*TAU+0.1;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}
  pts.forEach(([x,y],i)=>{C(x,y,7.5,wood[0],INK,0.8);spiral(x,y,6,1.8,wood[2],1,i%2?1:-1,i)});
  if(kind==='arch'){// a knot at the apex where the two trees meet
    const ax=(x0+x1)/2,ay=yt;for(const d of[-1,1]){const s0=`M${ax} ${ay+4} C${ax+d*30} ${ay-30} ${ax+d*60} ${ay+10} ${ax+d*26} ${ay+26} C${ax+d*8} ${ay+34} ${ax-d*8} ${ay+14} ${ax} ${ay+4}`;P(s0,null,INK,9);P(s0,null,wood[0],6.5);P(s0,null,wood[1],2)}
    C(ax,ay+4,10,wood[0],INK,1);K.triskeleC?0:spiral(ax,ay+4,8,2,wood[2],1.4)}
  richEdge(K,g,{path:EP,pts,wood,apex:kind==='arch'?[(x0+x1)/2,yt+4]:null,out:(x,y)=>kind==='arch'?x<x0-24||x>x1+24:((x-cx)/(rx+30))**2+((y-cy)/(ry+30))**2>1,cols:night?['#1f5534','#2b6a3e','#3a7a4a','#164028']:['#3f8a34','#64a840','#8cc456','#2f6f2c'],fl:night?['#e8e2f4','#c8d8f0']:null,seed:seed+3,gold:!night});
  // short boughs out into the leaves, ending in sprigs
  K.st.s=seed+7;const tips=[];const br=(x,y,a,len,w,d)=>{const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len,mx=x+Math.cos(a+(R()-0.5)*0.5)*len*0.5,my=y+Math.sin(a+(R()-0.5)*0.5)*len*0.5;
    P(`M${x} ${y} Q${mx} ${my} ${ex} ${ey}`,null,INK,w+2.4);P(`M${x} ${y} Q${mx} ${my} ${ex} ${ey}`,null,wood[0],w);if(d<=0||w<1.4){tips.push([ex,ey,a]);return}
    for(let k=0;k<2;k++)br(ex,ey,a+(k-0.5)*(0.6+R()*0.3),len*0.68,w*0.62,d-1)};
  const starts=pts.filter((_,i)=>i%3===0);for(const[x,y]of starts){const a=kind==='arch'?(x<320?Math.PI+(R()-0.5)*0.8:(R()-0.5)*0.8)+(y<ys?-0.6*(x<320?-1:1):0):Math.atan2(y-cy,x-cx)+(R()-0.5)*0.4;br(x,y,a,26+R()*12,6,2)}
  for(const[x,y,a]of tips){for(let k=0;k<4;k++)leaf(x,y,8+R()*5,a+(R()-0.5)*2.2,night?cols[2+k%2]:['#3f7f30','#5a9a3a','#77b048'][k%3]);for(let k=0;k<2;k++)blossom(x+(R()-0.5)*8,y+(R()-0.5)*8,2.4,night?'#e8e2f4':(R()<0.4?'#ffffff':'#f2a8ba'),night?'#d8c870':'#d8a040')}};
/* a flame, Kells-fashion: layered tongues that end in curls */
const fire=(x,y,s,t)=>{g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,y-30*s,0,x,y-30*s,170*s);gl.addColorStop(0,'rgba(255,170,70,0.55)');gl.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=gl;g.fillRect(x-200*s,y-220*s,400*s,330*s);g.restore();
  for(const[a,l]of[[-0.5,44],[0.45,40],[-0.1,46]]){g.save();g.translate(x,y-4*s);g.rotate(a);P(`M${-l*s/2} -3 L${l*s/2} -3 L${l*s/2} 3 L${-l*s/2} 3 Z`,'#5a3a22',INK,1);g.restore()}
  // tongues of flame side by side, each its own height and sway, outer red to inner gold
  const layers=[['#b8341a',1,1,INK],['#e8741e',0.78,0.8,null],['#f6b83a',0.55,0.6,null],['#fff0b0',0.32,0.38,null]];
  const tg=[[-0.62,0.55,0],[-0.3,0.82,1.3],[0,1,2.1],[0.32,0.76,3.4],[0.6,0.5,4.2]];
  for(const[col,wk,hk,ol]of layers)for(const[dx,hh,ph]of tg){const h=78*s*hk*hh*(1+0.12*Math.sin(t*6.5+ph*1.7)),w=12*s*wk*(0.7+hh*0.5),bx=x+dx*30*s*wk,lean=Math.sin(t*2.6+ph)*7*s*hh;
    P(`M${bx-w} ${y-1} C${bx-w*1.25} ${y-h*0.38} ${bx-w*0.2+lean*0.5} ${y-h*0.66} ${bx+lean} ${y-h} C${bx+w*0.45+lean*0.6} ${y-h*0.6} ${bx+w*1.25} ${y-h*0.38} ${bx+w} ${y-1} Z`,col,ol,0.9);
    if(wk===1&&hh>0.7)spiral(bx+lean+3*s,y-h+6*s,4*s,1.3,col,1.6*s,dx<0?-1:1)}
  for(let i=0;i<26;i++){const f=((t*0.55+i*0.137)%1),sx=x+Math.sin(i*2.3+t*2)*20*s*f+(i%5-2)*4*s,sy=y-40*s-f*130*s;g.globalAlpha=1-f;C(sx,sy,1.4*s,i%3?'#ffd070':'#fff4c0');g.globalAlpha=1}};
const fireflies=(n,t,box,col='255,240,170',seed=5)=>{K.st.s=seed;for(let i=0;i<n;i++){const x=box[0]+R()*box[2]+Math.sin(t*0.7+i)*12,y=box[1]+R()*box[3]+Math.cos(t*0.9+i*1.3)*8,tw=0.4+0.6*Math.abs(Math.sin(t*2+i));
  g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,y,0,x,y,6);gl.addColorStop(0,`rgba(${col},${0.9*tw})`);gl.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gl;g.fillRect(x-6,y-6,12,12);g.restore()}};
/* ---- figures for chapter II: tall, slender, seen from behind or as small far figures; never a face ---- */
const HAIRS=['#6a2a14','#1e1410','#d8b060','#4a2a18','#b0501e','#2a1a12','#e0c890','#5a3018','#8a4a20','#1a1210','#c07030','#3a2010'];
const WF=[['#ffffff','#ffe46a','#c070e0'],['#ff9ac0','#ffffff','#5a8af0'],['#ffe46a','#e8435a','#ffffff'],['#c070e0','#ffffff','#ff9a2a']];
const arm2=(sx,sy,hx,hy,col,w=2.6,droop=6)=>{const ex=(sx+hx)/2,ey=(sy+hy)/2+droop,d=`M${sx} ${sy} Q${ex} ${ey+droop*0.5} ${hx} ${hy}`;P(d,null,INK,w+1.6);P(d,null,col,w)};
/* a dancer facing the fire: back = we see her back (near side of the ring); flow = which way the ring carries her */
const ringDancer=(x,y,s,i,t,back,lh,rh,flow,warm)=>{g.save();g.translate(x,y);g.scale(s,s);const n=i%12,hc=HAIRS[n],sw=flow*4+Math.sin(t*3+i)*2,hd=-flow*6+Math.sin(t*2.6+i*1.3)*2.4,L=[(lh[0]-x)/s,(lh[1]-y)/s],Rr=[(rh[0]-x)/s,(rh[1]-y)/s];
  E(0,1,17,2.8,0,'rgba(0,0,0,0.28)');
  const hairS=()=>{const c=hd*1.5/42;g.save();g.transform(1,0,c,1,c*90,0);sprite(g,'dh'+n+(back?'b':'f'),-14,-100,14,-40,(K,o)=>{const d='M-5.6 -90 C-7 -80 -8.4 -66 -6.4 -48 C-2 -44 2 -44 6.4 -48 C8.4 -66 7 -80 5.6 -90 C3 -95 -3 -95 -5.6 -90 Z',l=mixc(hc,'#ffe0a0',0.35),k0=mixc(hc,'#000000',0.45);K.P(d,hc,INK,0.8);K.inside(d,()=>{for(let k=0;k<20;k++){const u=-1+k*0.105;K.P(`M${u*3} -94 C${u*8} -82 ${u*9} -64 ${u*6.4} -44`,null,k%3?k0:l,0.45)}});if(back){K.plait(u=>[Math.sin(u*4)*0.5,-84+u*34],8,1.7,1.5,l,['#e8435a','#5a8af0','#2fc873','#ffd24a'][n%4],'#1a0d06')}});g.restore()};
  if(!back)hairS();
  E(-4,-0.6,2.6,1.4,0,'#7a4a2a',INK,0.5);E(4,-0.6,2.6,1.4,0,'#7a4a2a',INK,0.5);
  g.save();g.transform(1,0,-sw/56,1,-sw,0);sprite(g,'dg'+n+(back?1:0)+(warm?1:0),-28,-84,28,6,(K,o)=>{const d='M-6 -76 C-8 -66 -6 -60 -5 -56 C-10 -40 -16 -16 -21 0 C-8 3 8 3 21 0 C16 -16 10 -40 5 -56 C6 -60 8 -66 6 -76 C2 -79 -2 -79 -6 -76 Z',base=['#fff4e2','#fbe3d8','#eef2dc','#e6ecf6','#fdeccb','#f3e2f0'][n%6],trim=['#2f7d4e','#a02c3c','#3a5fae','#c07a1e','#7a3f8e','#1f7f86'][(n*5)%6];K.P(d,K.LG(0,-76,0,0,[0,mixc(base,'#ffffff',0.3)],[1,mixc(base,warm?'#d89a5a':'#8a90b0',0.38)]),INK,0.9);
    K.inside(d,()=>{for(let k=0;k<8;k++){const u=(k+0.5)/8,x0=-5+10*u,x1=-21+42*u;K.P(`M${x0} -56 C${x0+(x1-x0)*0.3} -40 ${x1} -16 ${x1} 3`,null,k%2?'rgba(110,70,40,0.35)':'rgba(255,255,255,0.7)',k%2?0.7:1.6)}K.P('M-24 -7 Q0 -2.6 24 -7 L24 0 Q0 5 -24 0 Z',trim);for(let k=0;k<11;k++)K.C(-19+k*3.8,-2.6+Math.sin(k/10*Math.PI)*2,0.9,'#f4d67e');K.P('M-24 -7 Q0 -2.6 24 -7',null,'#f0c75c',0.9)});K.P(d,null,INK,0.9);K.P('M-5.4 -57 Q0 -55 5.4 -57',null,trim,2.4);K.P('M-5.4 -58.2 Q0 -56.2 5.4 -58.2',null,'#f0c75c',0.6)});g.restore();
  P(`M-2 -79 L2 -79 L1.8 -83 L-1.8 -83 Z`,SKIN);
  for(const[q,h]of[[-1,L],[1,Rr]]){arm2(q*5.6,-73.6,h[0],h[1],'#fff4e4',2.8,5);E(h[0],h[1],1.9,1.6,0,'#f2d3b4',INK,0.5)}
  if(back)hairS();
  sprite(g,'df'+n+(back?'b':'f'),-14,-106,14,-76,(K,o)=>{const l=mixc(hc,'#ffe0a0',0.3);if(!back){K.E(0,-86,5.2,6.4,0,'#f6d6b8',INK,0.7);K.P('M-5.8 -86 C-6.4 -93 -2 -95 0 -95 C2 -95 6.4 -93 5.8 -86 C4 -90 2 -91 0 -91 C-2 -91 -4 -90 -5.8 -86 Z',hc,INK,0.6);for(const e of[-2.1,2.1])K.P(`M${e-1} -85.6 Q${e} -86.8 ${e+1} -85.6`,null,'#2a140a',0.6);K.P('M-1.5 -82.4 Q0 -81.2 1.5 -82.4',null,'#b0404a',0.7);for(const e of[-3.3,3.3])K.C(e,-83.6,1.1,'rgba(236,110,90,0.4)')}else K.P('M-5.6 -88 C-5 -95 5 -95 5.6 -88',null,l,0.8);
    for(let k=0;k<9;k++)K.leaf(-6+k*1.5,-92-Math.sin(k/8*Math.PI)*1.4,4,-1.57+(k-4)*0.24,k%2?'#5a9a3a':'#3f7f30',false);for(let k=0;k<5;k++)K.blossom(-5.4+k*2.7,-92.6-Math.sin(k/4*Math.PI)*1.4,1.7,WF[n%4][k%3],'#c08a2a')});
  g.restore()};
/* the king from behind: a red cloak worked with gold, a fur collar, his hair and crown; one arm out to her, and then his face is turned to her */
const kingBack=(x,y,s,o={})=>{const{hand=null,t=0,face=hand?1:0,crowned=true}=o;g.save();g.translate(x,y);g.scale(s,s);const fl=1+Math.sin(t*2)*0.035;E(0,1,32,4.4,0,'rgba(0,0,0,0.32)');
  sprite(g,'kfeet',-20,-20,20,4,(K)=>{for(const q of[-1,1]){K.P(`M${q*9-4.4} -5 C${q*9-7} -1 ${q*9-6} 1.6 ${q*9} 1.6 C${q*9+6} 1.6 ${q*9+7} -1 ${q*9+4.4} -5 L${q*9+4} -16 L${q*9-4} -16 Z`,'#5e3a20',INK,0.8)}});
  if(hand)K.sleeve(13,-117,(hand[0]-x)/s,(hand[1]-y)/s,{c1:'#3f7a68',c2:'#17362f',band:'#7a1f22',w:5,droop:5,bell:5,k:1.12,skin:'#e9bd96'});
  g.save();g.scale(fl,1);sprite(g,'cloak',-46,-138,46,2,FIG.cloak);g.restore();sprite(g,'collar',-22,-138,22,-108,FIG.collar);sprite(g,'brooch',8,-128,24,-108,FIG.brooch);
  g.save();if(face>0)g.scale(-1,1);sprite(g,'khead'+(face?1:0)+(crowned?'c':''),-22,-166,22,-118,(K,o)=>FIG.kingHead(K,o,face?1:0,crowned));g.restore();g.restore()};
/* Brigid from behind: a white gown with a hem of knotwork, long copper hair with the green ribbon plaited in it, a wreath. face: -1 left, 0 away, 1 right */
const queenBack=(x,y,s,o={})=>{const{hand=null,hand2=null,t=0,flow=0,arms=true,face=hand&&!hand2?-1:hand2&&!hand?1:0}=o;g.save();g.translate(x,y);g.scale(s,s);
  const sw=Math.sin(t*1.7)*3+flow*6,hd=Math.sin(t*2.2)*3-flow*6;E(0,1,32,4.4,0,'rgba(0,0,0,0.3)');
  if(arms){if(!hand&&!hand2)sprite(g,'rest',-24,-120,24,-64,FIG.restArms);else for(const[h,q]of[[hand,-1],[hand2,1]]){if(h)K.sleeve(q*10,-111,(h[0]-x)/s,(h[1]-y)/s,{droop:7});else{g.save();g.beginPath();g.rect(q<0?-26:0,-124,26,64);g.clip();sprite(g,'rest',-24,-120,24,-64,FIG.restArms);g.restore()}}}
  g.save();g.transform(1,0,-sw/90,1,-sw,0);sprite(g,'gown',-42,-124,42,10,FIG.gown);g.restore();
  const c=hd*1.55/74;g.save();g.transform(1,0,c,1,c*134,0);sprite(g,'qhair',-18,-144,18,-36,FIG.hair);g.restore();
  g.save();if(face>0)g.scale(-1,1);sprite(g,'qhead'+(face?1:0),-24,-162,24,-98,(K,o)=>{FIG.head(K,o,face?1:0);FIG.wreath(K)});g.restore();g.restore()};
return Object.assign({},K,{mk,archPath,frame,fire,fireflies,ringDancer,kingBack,queenBack,arm2})}

/* ---------- i. A king came to my hall of trees, its rafters living wood ---------- */
function ch2Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K2(g),{TAU,INK,R,P,C,E,spiral,leaf,blossom}=K;K.st.s=31;
if(on('back')){
  let gr=g.createLinearGradient(0,0,0,364);gr.addColorStop(0,'#c8d88a');gr.addColorStop(0.55,'#f0e4a0');gr.addColorStop(1,'#a8c860');g.fillStyle=gr;g.fillRect(0,0,640,364);
  // the wood itself, rows of round crowns going back and back
  K.wood(40,214,0.7);
  g.save();g.globalCompositeOperation='screen';gr=g.createRadialGradient(320,176,4,320,176,170);gr.addColorStop(0,'rgba(255,250,210,0.95)');gr.addColorStop(1,'rgba(255,250,210,0)');g.fillStyle=gr;g.fillRect(0,0,640,364);g.restore();
  K.light(250,50,0.4);
  P('M0 218 C200 206 440 206 640 218 L640 364 L0 364 Z','#8ab84a',INK,0.8);K.grass(700,220,364);P('M306 206 L334 206 L460 364 L180 364 Z',K.LG(0,206,0,364,[0,'#e6f0a0'],[1,'#a2cc5a']));K.st.s=36;for(let i=0;i<46;i++){const f=Math.pow(R(),0.8),y=212+f*150,w=(14+f*126)*0.86,x=320+(R()-0.5)*2*w;E(x,y,(3+R()*3)*(0.5+f*1.4),(1.4+R())*(0.5+f*1.4),0,['#d8cfa8','#c4bc98','#e4dcba'][i%3],INK,0.5)}K.grass(260,216,364,200,440);
  for(let i=0;i<90;i++){const f=Math.pow(R(),1.6),y=208+f*156,hw=16+f*150,x=320+(R()-0.5)*2*hw;blossom(x,y,1.2+f*2.6,R()<0.6?'#ffffff':'#f2a8ba','#e0b23a')}
  // the throne of roots; Brigid on it, small and far, in white
  for(const d of[-1,1]){const s0=`M${320+d*4} 208 C${320+d*14} 194 ${320+d*22} 182 ${320+d*16} 166 C${320+d*12} 158 ${320+d*20} 154 ${320+d*24} 160`;P(s0,null,INK,6);P(s0,null,'#7a4e2c',4.4);spiral(320+d*25,158,4,1.4,'#7a4e2c',2,d)}
  P('M306 206 C304 196 308 190 320 190 C332 190 336 196 334 206 Z','#7a4e2c',INK,1);
  {g.save();g.translate(320,208);g.scale(0.62,0.62);const SK='#f2dcc2',HR='#b4501c';
   // her hair falling behind her to the seat
   P('M-9 -84 C-16 -74 -18 -56 -17 -40 C-12 -38 -8 -44 -7 -56 Z M9 -84 C16 -74 18 -56 17 -40 C12 -38 8 -44 7 -56 Z',HR,INK,0.9);
   // the gown, seated: shoulders, a narrow waist, the lap, the skirt to her feet
   const dc=g.createLinearGradient(0,-70,0,0);dc.addColorStop(0,'#fbf6ea');dc.addColorStop(1,'#e2d6be');
   P('M-10 -68 C-11 -60 -9 -54 -8 -50 C-16 -46 -20 -36 -20 -26 C-22 -14 -23 -6 -24 0 L24 0 C23 -6 22 -14 20 -26 C20 -36 16 -46 8 -50 C9 -54 11 -60 10 -68 C5 -71 -5 -71 -10 -68 Z',dc,INK,1.1);
   P('M-20 -26 C-8 -22 8 -22 20 -26 M-8 -22 L-12 -2 M0 -21 L0 -2 M8 -22 L12 -2',null,'#c8bc9e',0.9);P('M-23 -1 L23 -1',null,'#d9b04a',2);
   P('M-8 -50 Q0 -48 8 -50',null,'#3f8f58',2.2);
   E(-8,2,4,2,0,SK,INK,0.6);E(8,2,4,2,0,SK,INK,0.6);
   // her arms along the arms of the throne
   for(const d of[-1,1]){P(`M${d*9} -66 C${d*15} -60 ${d*17} -52 ${d*19} -42`,null,INK,6);P(`M${d*9} -66 C${d*15} -60 ${d*17} -52 ${d*19} -42`,null,'#f6f0e2',4.4);E(d*20,-40,3,2.4,0,SK,INK,0.6)}
   // neck and face (no features), her hair framing it and falling over her shoulders, the ribbon in it
   P('M-2.6 -74 L2.6 -74 L2.6 -68 L-2.6 -68 Z',SK,INK,0.6);E(0,-80,6,7.6,0,SK,INK,0.9);
   P('M-7 -80 C-8 -90 -2 -92 0 -92 C2 -92 8 -90 7 -80 C6 -86 3 -88 0 -88 C-3 -88 -6 -86 -7 -80 Z',HR,INK,0.8);
   P('M-6.4 -80 C-8 -72 -9 -64 -8 -54 M6.4 -80 C8 -72 9 -64 8 -54',null,HR,3.4);P('M7 -76 C8 -70 9 -62 8 -56',null,'#2bbf6a',1.2);
   // her crown: leaves, and three points of gold
   for(let k=0;k<9;k++)leaf(-8+k*2,-90,7,-1.57+(k-4)*0.24,k%2?'#5a9a3a':'#3f7f30');for(const k of[-4,0,4])P(`M${k-2} -92 L${k} -99 L${k+2} -92 Z`,'#e0b840',INK,0.5);
   g.restore()}
  // the 'hall': real trees, not columns — each its own, leaning in, their boughs meeting overhead
  const trees=[[150,0.62,-0.08],[492,0.6,0.1],[232,0.42,-0.05],[410,0.44,0.07],[276,0.3,-0.03],[366,0.32,0.04]].sort((a,b)=>a[1]-b[1]);
  for(const[x,k,lean]of trees){const bot=212+180*k,top=200-170*k,w=30*k,side=x<320?1:-1,tx=x+lean*200*k;
    P(`M${x-w/2} ${bot} C${x-w*0.4} ${(top+bot)/2} ${tx-w*0.5} ${top+30*k} ${tx-w*0.3} ${top} L${tx+w*0.3} ${top} C${tx+w*0.5} ${top+30*k} ${x+w*0.4} ${(top+bot)/2} ${x+w/2} ${bot} Z`,'#7a5432',INK,1);
    g.strokeStyle='rgba(60,40,20,0.6)';g.lineWidth=0.8;for(let j=1;j<3;j++){g.beginPath();g.moveTo(x-w/2+w*j/3,bot);g.quadraticCurveTo(x-w/2+w*j/3+2,(top+bot)/2,tx-w*0.3+w*0.6*j/3,top);g.stroke()}
    spiral(x+(tx-x)*0.4,(top+bot)/2,w*0.32,1.6,'rgba(60,40,20,0.8)',1);
    for(const[ex,d]of[[k*30,2],[-k*20,2]]){K.st.s=Math.floor(x*7+ex);}
    // boughs: a long one reaching over the path, shorter ones out to the side, all forking
    const tips=[];const br=(x0,y0,a,len,ww,d)=>{const ex=x0+Math.cos(a)*len,ey=y0+Math.sin(a)*len,mx=x0+Math.cos(a+(R()-0.5)*0.5)*len*0.5,my=y0+Math.sin(a+(R()-0.5)*0.5)*len*0.5;
      P(`M${x0} ${y0} Q${mx} ${my} ${ex} ${ey}`,null,INK,ww+2);P(`M${x0} ${y0} Q${mx} ${my} ${ex} ${ey}`,null,'#7a5432',ww);if(d<=0||ww<1.2){tips.push([ex,ey,a]);return}
      for(let j=0;j<2;j++)br(ex,ey,a+(j-0.5)*(0.5+R()*0.3),len*0.7,ww*0.65,d-1)};
    br(tx,top+4,side>0?-0.45:-Math.PI+0.45,150*k,w*0.5,3);br(tx,top+10,side>0?-Math.PI+0.6:-0.6,70*k,w*0.35,2);br(tx,top,-1.57+side*0.2,80*k,w*0.35,2);
    const lobes=tips.map(([px,py])=>[px+(R()-0.5)*10*k,py-4*k,(12+20*k)*(0.75+R()*0.45)]);
    for(const[lx,ly,lr]of lobes)E(lx,ly,lr+1.6,lr*0.82+1.6,0,INK);
    for(const[lx,ly,lr]of lobes){E(lx,ly,lr,lr*0.82,0,'#3f7f30');E(lx-lr*0.18,ly-lr*0.2,lr*0.72,lr*0.56,0,'#5a9a3a');E(lx-lr*0.3,ly-lr*0.32,lr*0.4,lr*0.3,0,'#7ab448')}
    for(const[lx,ly,lr]of lobes){g.save();g.beginPath();g.ellipse(lx,ly,lr,lr*0.82,0,0,TAU);g.clip();g.strokeStyle='rgba(30,60,20,0.45)';g.lineWidth=0.7;
      for(let j=0;j<9;j++){const a2=-Math.PI+j/8*Math.PI;g.beginPath();g.moveTo(lx,ly+lr*0.5);g.quadraticCurveTo(lx+Math.cos(a2)*lr*0.4,ly+lr*0.1,lx+Math.cos(a2)*lr*0.95,ly+Math.sin(a2)*lr*0.8);g.stroke()}
      for(let j=0;j<10;j++){const a2=R()*TAU,d2=Math.sqrt(R())*lr;E(lx+Math.cos(a2)*d2,ly+Math.sin(a2)*d2*0.82,2.4,1.3,a2,'rgba(150,200,100,0.7)')}g.restore();
      for(let j=0;j<7;j++){const a2=-Math.PI*0.1-R()*Math.PI*0.8-0.1;leaf(lx+Math.cos(a2)*lr*0.95,ly+Math.sin(a2)*lr*0.78,6+5*k,a2+(R()-0.5)*0.6,j%2?'#4f8a30':'#6aa63e')}
      if(R()<0.5)blossom(lx+(R()-0.5)*lr,ly+(R()-0.5)*lr*0.6,2+1.6*k,'#ffffff','#e0b23a')}}
}
if(on('live')){
  K.fireflies(30,t,[60,30,520,250]);
  const f=Math.min(1,t/9);K.kingBack(330,356-f*16,1-f*0.12,{t});
  K.st.s=8;for(let i=0;i<18;i++){const x0=R()*640,sp=8+R()*10,y=((R()*400+t*sp)%400)-20,x=x0+Math.sin(t+i)*14;g.save();g.translate(x,y);g.rotate(t*2+i);E(0,0,2.4,1.3,0,i%3?'#f4b8c6':'#ffffff');g.restore()}
}
if(on('front'))K.frame({kind:'arch',x0:96,x1:544,ys:120,yt:10,seed:310});
}
/* ---------- ii. we danced until the petals fell. I thought we always would. ---------- */
function ch2Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K2(g),{TAU,INK,R,P,C,E,spiral,leaf,blossom}=K;K.st.s=41;
const CX=320,CY=226,RX=150,RY=40,N=12;
if(on('back')){
  let gr=g.createLinearGradient(0,0,0,364);gr.addColorStop(0,'#0e2430');gr.addColorStop(0.6,'#1d4a46');gr.addColorStop(1,'#2a5a3a');g.fillStyle=gr;g.fillRect(0,0,640,364);
  for(const[r,a]of[[70,0.06],[50,0.1],[34,0.16]])C(320,58,r,`rgba(240,236,200,${a})`);C(320,58,24,'#f4ecc8',INK,1);spiral(320,58,14,1.6,'rgba(200,190,150,0.6)',1);
  for(let i=0;i<40;i++)C(R()*640,R()*140,0.8+R()*0.8,`rgba(255,255,230,${0.4+R()*0.5})`);
  for(let x=-20;x<680;x+=46)K.crown(x+(R()-0.5)*10,122+R()*16,28+R()*8,'#1d3e36','#2f5a4c','#2a3a30',200);
  for(let x=0;x<680;x+=58)K.crown(x+(R()-0.5)*14,158+R()*16,30+R()*8,'#25503e','#3a6a52','#33463a',204);
  P('M0 196 C160 188 480 188 640 196 L640 364 L0 364 Z','#2f5e36',INK,0.8);K.grass(900,200,364,0,640,['rgba(130,180,150,0.4)','rgba(4,16,12,0.5)','rgba(80,130,100,0.45)']);
  gr=g.createRadialGradient(CX,CY,10,CX,CY,270);gr.addColorStop(0,'rgba(240,170,80,0.55)');gr.addColorStop(1,'rgba(240,170,80,0)');g.fillStyle=gr;g.fillRect(0,170,640,194);
  for(const a of[-2.7,-2.1,-1.5,-0.95,-0.4,0.3,2.85]){const x=CX+Math.cos(a)*262,y=CY+Math.sin(a)*74+6;P(`M${x-9} ${y} Q${x-11} ${y-28} ${x-2} ${y-38} Q${x+9} ${y-32} ${x+9} ${y} Z`,'#5e6660',INK,1);spiral(x,y-18,5,1.4,'rgba(200,220,240,0.6)',1)}
  for(let i=0;i<30;i++){const a=i/30*TAU,x=CX+Math.cos(a)*196,y=CY+8+Math.sin(a)*56;P(`M${x-3} ${y} L${x-2} ${y-4} L${x+2} ${y-4} L${x+3} ${y} Z`,'#e8dcc4',INK,0.5);P(`M${x-5} ${y-4} Q${x} ${y-10} ${x+5} ${y-4} Z`,i%3?'#c8503a':'#e8c070',INK,0.6)}
  for(let i=0;i<70;i++){const a=R()*TAU,d=0.5+R()*0.6;blossom(CX+Math.cos(a)*270*d,CY+30+Math.sin(a)*84*d,1.6+R(),'#f0f0ff','#e8d060')}
}
if(on('live')){
  /* the ring, facing the fire, hand in hand, turning slowly to the left */
  const ws=[...Array(N)].map((_,i)=>{const a=i/N*TAU+t*0.14,d=(Math.sin(a)+1)/2,s=0.74+0.24*d;return{i,a,s,x:CX+Math.cos(a)*RX,y:CY+Math.sin(a)*RY,back:Math.sin(a)>0}});
  const sh=w=>[w.x,w.y-74*w.s];
  const hands=ws.map((w,i)=>{const p=ws[(i+N-1)%N],n=ws[(i+1)%N],mid=(a,b)=>{const A=sh(a),B=sh(b);return[(A[0]+B[0])/2,(A[1]+B[1])/2+8]};const hp=mid(w,p),hn=mid(w,n);return hp[0]<hn[0]?[hp,hn]:[hn,hp]});
  const order=ws.map((w,i)=>i).sort((a,b)=>ws[a].y-ws[b].y);
  let fired=false;for(const i of order){const w=ws[i];if(!fired&&w.y>CY+2){K.fire(CX,CY+6,0.9,t);fired=true}
    const flow=-Math.sin(w.a)>0?1:-1;K.ringDancer(w.x,w.y,w.s,i,t,w.back,hands[i][0],hands[i][1],(w.back?-1:1)*0.8,true)}
  if(!fired)K.fire(CX,CY+6,0.9,t);
  /* Brigid and the king in front of us, from behind, hand in hand, swaying to it */
  const sway=Math.sin(t*1.6),hx=236+sway*2,hy=262;
  K.kingBack(192+sway*2,358,0.98,{hand:[hx-4,hy],t});
  K.queenBack(280+sway*3,358,0.98,{hand:[hx+4,hy+1],hand2:[322+sway*4,282],t,flow:0.4*sway});
  K.fireflies(26,t,[40,110,560,200],'255,240,170',6);
  K.st.s=9;const n=Math.floor(14+t*3);for(let i=0;i<n;i++){const x0=R()*640,sp2=10+R()*12,y=((R()*400+t*sp2)%400)-20,x=x0+Math.sin(t*0.8+i)*16;g.save();g.translate(x,y);g.rotate(t*2+i);E(0,0,2.6,1.4,0,i%3?'#f4c8d6':'#ffffff');g.restore()}
}
if(on('front'))K.frame({kind:'arch',x0:80,x1:560,ys:150,yt:12,night:true,seed:320});
}
/* ---------- iii. One. I had one. I cannot hear her name, not yet, not now ---------- */
/* The same page as ch2Page3: every position is the original's; only the drawing is richer. */
function ch2Page3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K2(g),{TAU,INK,SKIN,R,P,C,E,spiral,leaf,blossom}=K;K.st.s=51;
const WX0=404,WX1=540,WYs=150,WYt=58;
const LG=(x0,y0,x1,y1,...s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([o,c])=>q.addColorStop(o,c));return q};
const RG=(x,y,r0,r1,...s)=>{const q=g.createRadialGradient(x,y,r0,x,y,r1);s.forEach(([o,c])=>q.addColorStop(o,c));return q};
const inside=(d,fn)=>{g.save();g.clip(typeof d==='string'?new Path2D(d):d);fn();g.restore()};
const glow=(x,y,r,c,a,mode='screen')=>{g.save();g.globalCompositeOperation=mode;g.fillStyle=RG(x,y,0,r,[0,`rgba(${c},${a})`],[1,`rgba(${c},0)`]);g.fillRect(x-r,y-r,2*r,2*r);g.restore()};
/* a two-strand plait along a curve f(u), u 0..1: truly over and under */
const plait=(f,n,amp,w,c1,c2,ink=INK,phase=0.52)=>{const N=(u)=>{const[a,b]=f(u-0.002),[c,d]=f(u+0.002),l=Math.hypot(c-a,d-b)||1;return[-(d-b)/l,(c-a)/l]};
  const M=Math.round(n*1.5),seg=(k,q)=>{g.beginPath();for(let i=0;i<=8;i++){const kk=Math.max(0,Math.min(M,k-0.53+i/8*1.06)),[x,y]=f(kk/M),[nx,ny]=N(kk/M),o=Math.sin(kk*Math.PI/3+q*TAU/3+phase)*amp;i?g.lineTo(x+nx*o,y+ny*o):g.moveTo(x+nx*o,y+ny*o)}};
  g.lineCap='butt';g.lineJoin='round';for(let k=0;k<=M;k++)for(const q of[0,1,2].sort((a,b)=>Math.sin(2*(k*Math.PI/3+a*TAU/3+phase))-Math.sin(2*(k*Math.PI/3+b*TAU/3+phase)))){seg(k,q);g.strokeStyle=ink;g.lineWidth=w+0.9;g.stroke();seg(k,q);g.strokeStyle=q===1?c2:c1;g.lineWidth=w;g.stroke()}g.lineCap='round'};
if(on('back')){
  /* ---- the wall: withies really woven through the posts ---- */
  g.fillStyle='#4a2f18';g.fillRect(0,0,640,364);
  const postD=x=>`M${x-6} 370 C${x-4} 240 ${x-7} 120 ${x-5} -10 L${x+5} -10 C${x+7} 120 ${x+4} 240 ${x+6} 370 Z`;
  const post=(x,i)=>{P(postD(x),LG(x-7,0,x+7,0,[0,'#4c2e17'],[0.35,'#8d6238'],[0.6,'#a5774a'],[1,'#54341b']),INK,0.9);
    inside(postD(x),()=>{K.st.s=900+i*17;for(let k=0;k<7;k++){const o=-5+k*1.7;g.beginPath();g.moveTo(x+o,-5);for(let y=0;y<370;y+=14)g.lineTo(x+o+Math.sin(y*0.05+k*2+i)*0.8,y);g.strokeStyle=k%2?'rgba(40,22,8,0.45)':'rgba(230,180,120,0.25)';g.lineWidth=0.5;g.stroke()}
      for(let k=0;k<3;k++){const y=R()*330;E(x+(R()-0.5)*4,y,1.7,3,0,'#4a2c14','#c08a54',0.5)}})};
  const xs=[];for(let x=10;x<660;x+=44)xs.push(x);xs.forEach(post);
  const wy=(x,y,ph)=>y+Math.sin((x+ph*44)/44*Math.PI)*5;
  for(let y=18,r=0;y<300;y+=16,r++){const ph=r%2;const line=(o,c,w,al=1)=>{g.beginPath();for(let x=-10;x<=660;x+=4){const yy=wy(x,y,ph)+o;x<-6?g.moveTo(x,yy):g.lineTo(x,yy)}g.strokeStyle=c;g.lineWidth=w;g.globalAlpha=al;g.stroke();g.globalAlpha=1};
    line(2.6,'#1a0d04',8,0.4);line(0,INK,7.4);line(0,['#a5753f','#b98a52','#9a6a3a'][r%3],5.9);line(-1.5,'#e3b87c',1.3,0.75);line(1.7,'#5d3a1c',1.5,0.7);line(0.2,'#7c5228',0.4,0.8);line(-0.6,'#d6a566',0.35,0.7);
    // where the post comes in front, it is drawn again over the withy
    xs.forEach((x,i)=>{if((i+r)%2)return;const yy=wy(x,y,ph);g.save();g.beginPath();g.rect(x-7.4,yy-6,14.8,12);g.clip();post(x,i);g.restore();
      for(const d of[-1,1]){g.fillStyle=LG(x+d*6.4,0,x+d*13,0,[0,'rgba(20,9,2,0.6)'],[1,'rgba(20,9,2,0)']);g.fillRect(d>0?x+6.4:x-13,yy-3.4,6.6,6.8)}})}
  // the wall is alive: ivy climbing in it, leaves with a midrib, small blossoms
  K.st.s=77;const ivyLeaf=(x,y,l,a,c)=>{leaf(x,y,l,a,c);g.strokeStyle='rgba(230,250,190,0.55)';g.lineWidth=0.45;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l*0.85,y+Math.sin(a)*l*0.85);g.stroke()};
  const vine=(x0,y0,len,a0,cv,n)=>{let x=x0,y=y0,a=a0;const pts=[[x,y]];for(let i=0;i<len;i++){a+=Math.sin(i*0.5+x0)*cv;x+=Math.cos(a)*5;y+=Math.sin(a)*5;pts.push([x,y])}
    for(const[c,w]of[[INK,2.5],['#5f7d34',1.5]]){g.beginPath();pts.forEach(([p,q],i)=>i?g.lineTo(p,q):g.moveTo(p,q));g.strokeStyle=c;g.lineWidth=w;g.stroke()}
    pts.forEach(([p,q],i)=>{if(i%n)return;const s=i/n%2?1:-1;ivyLeaf(p,q,7+R()*4,a0+s*(0.9+R()*0.5),['#3f7f30','#5a9a3a','#7fb64e','#4f8a30'][Math.floor(R()*4)]);if(R()<0.22)blossom(p-s*3,q+2,2.4,R()<0.5?'#fff':'#f7bccb','#e0b23a')})};
  vine(92,300,46,-1.5,0.16,2);vine(118,60,40,0.5,0.14,2);vine(166,44,34,1.0,0.17,2);vine(392,302,40,-1.7,0.13,2);vine(556,300,38,-1.5,0.12,2);vine(300,20,24,1.1,0.2,2);
  // light and dark over the wall: deep in the corners, warm in the middle
  g.save();g.globalCompositeOperation='multiply';g.fillStyle=RG(250,190,60,340,[0,'#fff'],[0.55,'#e8c79a'],[1,'#6f4a2c']);g.fillRect(0,0,640,310);g.restore();
  /* ---- the window ---- */
  const win=()=>{K.archPath(g,WX0,WX1,WYs,WYt);g.lineTo(WX1,260);g.lineTo(WX0,260);g.closePath()};
  win();g.save();g.clip();
  g.fillStyle=LG(0,WYt,0,260,[0,'#f7d98a'],[0.35,'#fff0bd'],[0.62,'#fdf6cf'],[1,'#cfe59a']);g.fillRect(WX0,0,140,270);
  g.save();g.translate(500,96);for(let k=0;k<24;k++){g.rotate(TAU/24);P(`M-1.6 -20 L0 ${k%2?-34:-46} L1.6 -20 Z`,'rgba(255,250,215,0.65)')}g.restore();
  glow(500,96,80,'255,245,190',0.9);C(500,96,16,RG(495,91,1,18,[0,'#fffdf0'],[1,'#ffdf7e']),'#cf9a2c',1.2);spiral(500,96,11,2.4,'#dba73a',1.1);
  for(const[y,c,a,p]of[[176,'#b9cf9e',9,0],[190,'#9cc07e',7,2],[204,'#83b062',5,4]]){let d=`M${WX0-5} 270 `;for(let x=WX0-5;x<=WX1+5;x+=5)d+=`L${x} ${y+Math.sin(x*0.05+p)*a} `;P(d+`L${WX1+5} 270 Z`,c,'rgba(40,60,25,0.45)',0.6)}
  g.fillStyle=LG(0,170,0,232,[0,'rgba(255,250,215,0)'],[0.5,'rgba(255,250,215,0.75)'],[1,'rgba(255,250,215,0)']);g.fillRect(WX0,170,140,62);
  P(`M${WX0} 236 C430 226 500 232 ${WX1} 226 L${WX1} 270 L${WX0} 270 Z`,'#79ac4c','#3d5f22',0.7);
  P('M452 262 C462 250 486 246 478 238 C472 233 490 230 496 229 C488 234 500 240 494 247 C488 254 484 258 486 262 Z','#cfe9ee','#5f8f96',0.7);
  // the same four trees, with bark, boughs and light in their crowns
  K.st.s=205;for(let x=WX0-20,i=0;x<WX1+30;x+=34,i++){const cx=x+(R()-0.5)*8,cy=170+R()*20,r=23+R()*5;
    P(`M${cx-2.6} 250 C${cx-1.6} 226 ${cx-2} 206 ${cx-1.4} ${cy} L${cx+1.4} ${cy} C${cx+2} 206 ${cx+1.6} 226 ${cx+2.8} 250 Z`,LG(cx-3,0,cx+3,0,[0,'#4b321a'],[1,'#a17a4c']),INK,0.6);
    P(`M${cx} ${cy+24} L${cx-9} ${cy+9} M${cx} ${cy+20} L${cx+8} ${cy+6}`,null,'#5a3e22',1.2);
    E(cx,cy,r,r*0.86,0,RG(cx+6,cy-9,2,r*1.25,[0,'#b6da68'],[0.5,'#6fae40'],[1,'#33702a']),'#23491b',0.8);
    g.save();g.beginPath();g.ellipse(cx,cy,r,r*0.86,0,0,TAU);g.clip();for(let k=0;k<95;k++){const a=R()*TAU,d=Math.sqrt(R())*r,lx=cx+Math.cos(a)*d,ly=cy+Math.sin(a)*d*0.86,li=(lx-cx)-(ly-cy);leaf(lx,ly,3.6,R()*TAU,li>8?'#cbe77e':li>-8?'#82bb48':'#3f7d2f',false)}g.restore();
    for(let k=0;k<5;k++)blossom(cx+(R()-0.5)*r*1.4,cy+(R()-0.5)*r,1.5,'#fff','#f0c050')}
  for(const[x,y,s]of[[446,104,1],[458,112,0.75],[436,116,0.65]])P(`M${x-6*s} ${y-2*s} Q${x-3*s} ${y-5*s} ${x} ${y} Q${x+3*s} ${y-5*s} ${x+6*s} ${y-2*s}`,null,'#4a3a2a',1.1*s);
  g.restore();
  win();g.strokeStyle=INK;g.lineWidth=16;g.stroke();g.strokeStyle='#6a4426';g.lineWidth=13.4;g.stroke();
  g.save();for(let d=-6;d<=6;d+=1.5){K.archPath(g,WX0+d,WX1-d,WYs,WYt+d);g.strokeStyle=d>3?'rgba(255,214,140,0.55)':d<-4?'rgba(25,12,4,0.6)':(d*2)%2?'rgba(190,135,80,0.6)':'rgba(50,28,12,0.55)';g.lineWidth=0.7;g.setLineDash([26,3,14,2]);g.lineDashOffset=d*9;g.stroke()}g.restore();
  P(`M${WX0-13} 254 L${WX1+13} 254 L${WX1+10} 266 L${WX0-10} 266 Z`,LG(0,253,0,267,[0,'#d2a066'],[0.4,'#94643a'],[1,'#573519']),INK,1);
  plait(u=>[WX0-6+u*148,260.3],22,2.1,1.2,'#f0cd84','#d9a95c','#3a2110');
  for(const[x,y]of[[WX0,240],[WX1,240],[WX0,190],[WX1,190],[WX0+18,98],[WX1-18,98],[472,WYt]]){C(x,y,6.4,RG(x-2,y-2,0.5,8,[0,'#c08a54'],[1,'#5f3b1e']),INK,0.8);spiral(x,y,4.8,1.8,'#f0c98a',0.9)}
  // a wren on the sill, singing
  g.save();g.translate(430,253);P('M-7 -5 L-13 -12 L-10 -4 Z','#7a4e28',INK,0.7);P('M-8 -4 C-7 -11 1 -13 5 -11 C8 -15 14 -13 13 -9 C13 -4 6 0 0 0 C-4 0 -7 -1 -8 -4 Z',LG(0,-14,0,0,[0,'#9a6434'],[1,'#ecd2a0']),INK,0.8);P('M-5 -6 C-1 -9 4 -7 4 -3 C0 -2 -4 -3 -5 -6 Z','#6e4422',INK,0.5);P('M12.6 -11 L17 -12.4 L13.4 -9.8 L16 -8.6 L12.8 -8.6 Z','#d9a040',INK,0.4);C(10,-10.6,0.8,'#120a04');P('M0 0 L0 2 M3 0 L3 2',null,INK,0.7);g.restore();
  /* ---- the floor: moss, flowers, and the window's light lying on it ---- */
  const fl='M0 300 C200 290 440 292 640 300 L640 364 L0 364 Z';P(fl,LG(0,292,0,364,[0,'#6d8d3a'],[0.4,'#86a94a'],[1,'#4c6c2a']),INK,0.9);
  inside(fl,()=>{K.st.s=414;for(let i=0;i<900;i++){const x=60+R()*520,y=294+R()*70,h=2+R()*3.4*(y-280)/60;P(`M${x} ${y} q${(R()-0.5)*2.4} ${-h*0.6} ${(R()-0.5)*4} ${-h}`,null,['rgba(190,214,110,0.6)','rgba(52,82,28,0.55)','rgba(122,158,66,0.7)'][i%3],0.7)}
    g.save();g.globalCompositeOperation='screen';for(let m=0;m<10;m++){const e=m*1.8-8;P(`M${418-e} ${297-e*0.3} L${532+e} ${298-e*0.3} L${470+e*1.4} ${351+e*0.5} L${346-e*1.4} ${351+e*0.5} Z`,'rgba(255,236,150,0.04)')}g.restore();
    for(let i=0;i<34;i++){const x=80+R()*480,y=303+R()*50;if(x>180&&x<330&&y>322)continue;P(`M${x} ${y+5} L${x} ${y}`,null,'#3f6a26',0.8);blossom(x,y,2+R()*1.3,['#fff','#f7b9cb','#ffe48a','#cdb8f2'][i%4],'#d99a2c')}
    for(const[x,y,s]of[[104,338,1],[115,343,0.7],[392,312,0.7],[540,330,0.9]]){P(`M${x-1.8*s} ${y} L${x-1.3*s} ${y-7*s} L${x+1.3*s} ${y-7*s} L${x+1.8*s} ${y} Z`,'#f5ead2',INK,0.6);P(`M${x-6*s} ${y-6*s} C${x-5*s} ${y-13*s} ${x+5*s} ${y-13*s} ${x+6*s} ${y-6*s} Q${x} ${y-4*s} ${x-6*s} ${y-6*s} Z`,'#c23a2a',INK,0.7);for(const o of[-3,0.4,3])C(x+o*s,y-(o?7.6:9.8)*s,0.8*s,'#fff')}});
  g.fillStyle=LG(0,286,0,302,[0,'rgba(25,12,4,0)'],[0.75,'rgba(25,12,4,0.5)'],[1,'rgba(25,12,4,0)']);g.fillRect(70,286,500,16);
  // shafts from the window
  g.save();g.globalCompositeOperation='screen';for(const[a,b,o]of[[100,118,0.26],[142,166,0.32],[196,226,0.24]])for(let m=0;m<10;m++){const e=m*1.7-6;P(`M${WX0+8} ${a-e*0.6} L${WX0+8} ${b+e*0.6} L110 ${b+118+e*1.6} L110 ${a+104-e*1.6} Z`,LG(WX0,0,120,0,[0,`rgba(255,232,160,${o/10})`],[1,'rgba(255,232,160,0)']))}g.restore();
  glow(230,200,220,'255,196,104',0.34);
}
if(on('live')){
  K.fireflies(26,t,[120,60,260,190],'255,232,150',12);
  const BX=228,BY=348,br=Math.sin(t*1.4)*1.2,t5=t*0.5,bx=BX-22,by=BY-96+br;
  // long soft shadows, away from the window
  g.save();g.globalCompositeOperation='multiply';for(const[x,y,r]of[[222,350,48],[270,354,56]]){g.save();g.translate(x,y);g.scale(1,0.17);g.fillStyle=RG(-10,0,4,r,[0,'rgba(40,45,15,0.85)'],[1,'rgba(40,45,15,0)']);g.fillRect(-90,-70,180,140);g.restore()}g.restore();
  glow(bx-6,by,60,'255,250,220',0.55+0.15*Math.sin(t*1.5));
  K.queenBack(BX,BY,1.05,{t:t5,face:-1,arms:false});
  /* ======== the child on her forearm ======== */
  const sw2=`M${bx+14} ${by-6} C${bx+6} ${by-14} ${bx-16} ${by-14} ${bx-24} ${by-8} C${bx-30} ${by-2} ${bx-26} ${by+8} ${bx-16} ${by+9} C${bx-4} ${by+10} ${bx+10} ${by+8} ${bx+16} ${by+2} Z`;
  P(sw2,LG(0,by-13,0,by+10,[0,'#fffdf4'],[1,'#d9c8a6']),INK,1.1);
  inside(sw2,()=>{for(let k=-1;k<5;k++){const x=bx-20+k*8;P(`M${x} ${by+12} C${x+3} ${by+2} ${x+7} ${by-6} ${x+13} ${by-15}`,null,'#a98c5e',3.6);P(`M${x} ${by+12} C${x+3} ${by+2} ${x+7} ${by-6} ${x+13} ${by-15}`,null,k%2?'#fbf1da':'#8fcf9e',2.7);P(`M${x-1.2} ${by+12} C${x+1.8} ${by+2} ${x+5.8} ${by-6} ${x+11.8} ${by-15}`,null,'#e6b84c',0.5)}g.fillStyle=LG(0,by-2,0,by+10,[0,'rgba(110,70,30,0)'],[1,'rgba(110,70,30,0.35)']);g.fillRect(bx-32,by-2,50,14)});
  const hx=bx-28,hy=by-6;
  E(hx+0.8,hy+0.3,9.2,8.8,0,'#f8efdc',INK,1);plait(u=>{const a=0.9+u*TAU;return[hx+0.8+Math.cos(a)*8.1,hy+0.3+Math.sin(a)*7.7]},20,0.8,0.7,'#e6b84c','#5aa86e','#7a5a20');
  E(hx-0.6,hy+0.4,6.4,6.2,0,RG(hx-2.5,hy-1.5,0.5,8,[0,'#ffeedd'],[1,'#efc3a0']),INK,0.7);
  P(`M${hx-5.6} ${hy-2.4} C${hx-4} ${hy-7.6} ${hx+3} ${hy-7.8} ${hx+4.8} ${hy-3} C${hx+2.6} ${hy-4.4} ${hx+1} ${hy-3.6} ${hx-0.4} ${hy-4.6} C${hx-1.8} ${hy-3} ${hx-4} ${hy-3.6} ${hx-5.6} ${hy-2.4} Z`,'#d2662a','#7e3010',0.6);
  for(const d of[-3.1,1.9])P(`M${hx+d-1.3} ${hy+0.4} Q${hx+d} ${hy+1.7} ${hx+d+1.3} ${hy+0.4}`,null,'#4a2412',0.7);
  C(hx-0.8,hy+2.3,0.5,'#d99878');P(`M${hx-2} ${hy+3.9} Q${hx-0.7} ${hy+5} ${hx+0.7} ${hy+3.9}`,null,'#b0503e',0.65);C(hx-4.2,hy+2.6,1.4,'rgba(240,120,100,0.4)');C(hx+3,hy+2.6,1.4,'rgba(240,120,100,0.4)');
  P(`M${bx+10} ${by+6} C${bx+18} ${by+18} ${bx+12+Math.sin(t*2)*2} ${by+30} ${bx+20+Math.sin(t*2)*3} ${by+44}`,null,INK,3.2);P(`M${bx+10} ${by+6} C${bx+18} ${by+18} ${bx+12+Math.sin(t*2)*2} ${by+30} ${bx+20+Math.sin(t*2)*3} ${by+44}`,null,'#2fc873',2.1);
  // her sleeve, wide at the wrist, and the hand under the child's head
  const sl=`M213 229 C204 234 203 250 206 ${by+7} C200 ${by+9} 190 ${by+9} ${bx-22} ${by+5} L${bx-21} ${by+11} C${bx-19} ${by+22} ${bx-10} ${by+33} ${bx-1} ${by+36+Math.sin(t)} C${bx+3} ${by+26} ${bx+10} ${by+18} ${bx+14} ${by+8} C${bx+19} ${by-4} 226 238 222 230 Z`;
  K.hand(bx-24,by+6.6,Math.PI,1.05,'#f2d3b4',-1);
  P(sl,LG(bx-20,by-20,bx+18,by+30,[0,'#fffaf0'],[1,'#d8c6a4']),INK,1.1);
  inside(sl,()=>{for(const o of[0,5,10,15])P(`M${212+o*0.3} 232 C${206+o*0.5} ${by-4} ${bx+6+o*0.2} ${by+10} ${bx-14+o} ${by+30}`,null,'rgba(120,90,55,0.4)',0.7);
    const cf=`M${bx-22} ${by+7} C${bx-20} ${by+22} ${bx-10} ${by+33} ${bx-1} ${by+36+Math.sin(t)}`;P(cf,null,'#2f6b45',8);P(cf,null,'#e6b84c',1.4);plait(u=>{const a=u;const q=(p0,p1,p2,p3)=>(1-a)**3*p0+3*(1-a)**2*a*p1+3*(1-a)*a*a*p2+a**3*p3;return[q(bx-20,bx-18,bx-8.6,bx+0.4),q(by+7,by+20.6,by+31,by+33.6)]},12,1.3,0.8,'#f4d67e','#dca63c','#173a24')});
  P(sl,null,INK,1.1);
  /* the king close beside her, his hand on her shoulder */
  const KX=284,lean=Math.sin(t*0.9)*0.8;g.save();g.translate(2*KX,0);g.scale(-1,1);K.kingBack(KX,352,1.08,{t:t*0.3,hand:[2*KX-(243+lean),229]});g.restore();
  // warm light on the three of them, and petals in the air
  glow(250,240,165,'255,222,140',0.26);glow(hx,hy,26,'255,240,200',0.3);
  K.st.s=303;for(let i=0;i<16;i++){const px=110+R()*300+Math.sin(t+i)*8,py=60+((R()*230+t*9)%230);const ra=R()*TAU+t;if(px>165&&px<335&&py>175)continue;g.save();g.translate(px,py);g.rotate(ra);P('M0 0 C2 -3 5 -2 5 0 C5 2 2 3 0 0 Z',i%3?'#fbd0da':'#fff',"rgba(120,60,70,0.5)",0.3);g.restore()}
}
if(on('front')){
  K.frame({kind:'arch',x0:70,x1:570,ys:130,yt:8,seed:330});
}
}
/* ---------- iv. I only hear the cradle-song I sang beneath the bough ---------- */
function ch2Page4(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K2(g),{TAU,INK,SKIN,R,P,C,E,spiral,leaf,blossom}=K;K.st.s=61;
const HX=330,HY=80,RL=196,WX0=430,WX1=552,WYs=150,WYt=46;
if(on('back')){
  // the woven wall of the hall at night
  wickerWall(K,g,'#6a5f86');K.st.s=62;
  // the window, the moon, the wood outside
  K.archPath(g,WX0,WX1,WYs,WYt);g.lineTo(WX1,250);g.lineTo(WX0,250);g.closePath();g.save();g.clip();
  let gr=g.createLinearGradient(0,WYt,0,250);gr.addColorStop(0,'#0c1e2c');gr.addColorStop(1,'#1a3a38');g.fillStyle=gr;g.fillRect(WX0,0,WX1-WX0,260);
  C(506,86,15,'#f4ecc8',INK,0.8);spiral(506,86,8,1.5,'rgba(200,190,150,0.6)',1);for(let i=0;i<14;i++)C(WX0+R()*(WX1-WX0),WYt+R()*70,0.8,'rgba(255,255,230,0.7)');
  for(let x=WX0-20;x<WX1+30;x+=32)K.crown(x+(R()-0.5)*8,170+R()*16,22+R()*6,'#13302a','#22443a','#1a2a24',252);g.restore();
  K.archPath(g,WX0,WX1,WYs,WYt);g.lineTo(WX1,250);g.lineTo(WX0,250);g.closePath();g.strokeStyle=INK;g.lineWidth=16;g.stroke();g.strokeStyle='#4a3020';g.lineWidth=13;g.stroke();g.strokeStyle='#6a4a2c';g.lineWidth=4;g.stroke();
  // moonlight falling in across the floor toward the cradle
  g.save();g.globalCompositeOperation='screen';gr=g.createLinearGradient(500,120,300,320);gr.addColorStop(0,'rgba(200,220,255,0.28)');gr.addColorStop(1,'rgba(200,220,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(WX0+6,110);g.lineTo(WX1-6,110);g.lineTo(380,340);g.lineTo(230,340);g.closePath();g.fill();g.restore();
  P('M0 300 C200 292 440 294 640 300 L640 364 L0 364 Z','#2a3a24',INK,0.8);K.grass(700,302,364,0,640,['rgba(130,180,150,0.4)','rgba(4,16,12,0.5)','rgba(80,130,100,0.45)']);
  // the living beam the cradle hangs from
  const b='M-20 56 C80 46 200 84 300 80 C360 78 400 70 430 64';P(b,null,INK,26);P(b,null,'#5a3a22',22);P(b,null,'#7a5030',7);
  for(const[x,y]of[[60,54],[160,72],[250,80]])spiral(x,y,7,1.8,'#3e2614',1.2);
  for(let i=0;i<24;i++){const x=R()*420,y=56+Math.sin(x/120)*16+(R()-0.5)*26;leaf(x,y,10+R()*5,R()*TAU,['#1f5534','#2b6a3e'][i%2])}
}
if(on('live')){
  const a=Math.sin(t*1.4)*0.07;
  /* warm light where the fireflies gather */
  const cx=HX+Math.sin(a)*RL,cy=HY+Math.cos(a)*RL-14;
  g.save();g.globalCompositeOperation='screen';let gl=g.createRadialGradient(cx,cy,0,cx,cy,110);gl.addColorStop(0,`rgba(255,220,140,${0.25+0.25*Math.min(1,t/8)})`);gl.addColorStop(1,'rgba(255,220,140,0)');g.fillStyle=gl;g.fillRect(cx-120,cy-120,240,240);g.restore();
  /* the cradle on its two plaited vines */
  g.save();g.translate(HX,HY);g.rotate(a);
  for(const d of[-1,1]){const x0=d*10,x1=d*40,vine=`M${x0} 0 C${x0+d*8} ${RL*0.35} ${x1-d*6} ${RL*0.7} ${x1} ${RL-8}`;P(vine,null,INK,4.4);P(vine,null,'#6a5a30',3);g.setLineDash([3,3]);P(vine,null,'#9a8a50',1.4);g.setLineDash([]);
    for(let k=1;k<7;k++){const f=k/7,vx=x0+(x1-x0)*f+d*Math.sin(f*Math.PI)*4,vy=RL*f-6;leaf(vx,vy,7,d>0?0.4:Math.PI-0.4,'#3f7f30');if(k%2)blossom(vx-d*3,vy+3,1.8,'#e8e4f8','#e0d070')}}
  C(0,2,5,'#6a5a30',INK,0.8);
  P(`M-46 ${RL-10} C-44 ${RL+20} 44 ${RL+20} 46 ${RL-10} Z`,'#b88a4a',INK,1.1);
  g.strokeStyle='#8a6030';g.lineWidth=0.8;for(let k=-40;k<=40;k+=6){g.beginPath();g.moveTo(k,RL-10);g.lineTo(k*0.8,RL+12);g.stroke()}
  for(let r2=0;r2<3;r2++){g.beginPath();g.moveTo(-44,RL-3+r2*5);g.quadraticCurveTo(0,RL+5+r2*5,44,RL-3+r2*5);g.stroke()}
  // the blanket heaped in it, and one small hand reaching up for a firefly
  P(`M-42 ${RL-10} C-30 ${RL-22} -10 ${RL-24} 4 ${RL-18} C18 ${RL-24} 34 ${RL-20} 42 ${RL-10} Z`,'#f6efe0',INK,0.8);{const D=`M-42 ${RL-10} C-30 ${RL-22} -10 ${RL-24} 4 ${RL-18} C18 ${RL-24} 34 ${RL-20} 42 ${RL-10} Z`;K.inside(D,()=>{for(let k=0;k<9;k++){const q=`M${-44+k*11} ${RL-8} C${-40+k*11} ${RL-14} ${-37+k*11} ${RL-20} ${-32+k*11} ${RL-26}`;P(q,null,k%2?'#8fcf9e':'#f2c9a0',3);P(q,null,'#e6b84c',0.5)}})}
  const hr=Math.sin(t*1.1)*3;P(`M-6 ${RL-20} C-7 ${RL-28} ${-5+hr} ${RL-34} ${-4+hr} ${RL-38}`,null,INK,3.6);P(`M-6 ${RL-20} C-7 ${RL-28} ${-5+hr} ${RL-34} ${-4+hr} ${RL-38}`,null,'#f6efe0',2.4);E(-4+hr,RL-40,2.4,2.6,0,'#f2dcc2',INK,0.6);
  P(`M40 ${RL-8} C48 ${RL+2} ${44+Math.sin(t*2)*2} ${RL+12} ${50+Math.sin(t*2)*3} ${RL+22}`,null,'#2bbf6a',1.6);
  g.restore();
  const rim=[HX+Math.sin(a)*RL-Math.cos(a)*44,HY+Math.cos(a)*RL-6+Math.sin(a)*44];
  /* Brigid seated on a low stump, from behind and a little to the side, turned to the cradle */
  const BX=232,BY=334,hd=Math.sin(t*1.2)*1.6;
  P(`M${BX-16} ${BY+4} L${BX-15} ${BY-24} C${BX-6} ${BY-28} ${BX+6} ${BY-28} ${BX+15} ${BY-24} L${BX+16} ${BY+4} Z`,'#4a3020',INK,1);spiral(BX,BY-10,5,1.5,'#2e1c10',1);
  // the back, drawn first so the skirt closes over the waist: narrow at the waist, round shoulders
  const TX=BX-3;
  P(`M${TX-9} ${BY-30} C${TX-10} ${BY-44} ${TX-12} ${BY-58} ${TX-14} ${BY-68} C${TX-14} ${BY-74} ${TX-9} ${BY-77} ${TX-3} ${BY-77} L${TX+3} ${BY-77} C${TX+9} ${BY-77} ${TX+15} ${BY-74} ${TX+15} ${BY-68} C${TX+13} ${BY-58} ${TX+11} ${BY-44} ${TX+11} ${BY-30} Z`,'#f6f0e2',INK,1);
  P(`M${TX-6} ${BY-60} C${TX-4} ${BY-52} ${TX-4} ${BY-46} ${TX-5} ${BY-40}`,null,'rgba(150,130,100,0.6)',0.9);
  // skirt: over the lap to the knees, then falling to the floor; behind, over the stump
  {const sk=g.createLinearGradient(BX-20,BY-44,BX+50,BY+6);sk.addColorStop(0,'#f8f2e6');sk.addColorStop(1,'#d8ccb4');
  P(`M${BX-12} ${BY-44} C${BX-20} ${BY-30} ${BX-26} ${BY-12} ${BX-24} ${BY+3} C${BX-14} ${BY+7} ${BX-2} ${BY+5} ${BX+8} ${BY+2} C${BX+20} ${BY+8} ${BX+38} ${BY+8} ${BX+54} ${BY+3} C${BX+48} ${BY-4} ${BX+42} ${BY-14} ${BX+42} ${BY-24} C${BX+42} ${BY-32} ${BX+36} ${BY-36} ${BX+28} ${BY-35} C${BX+16} ${BY-34} ${BX+4} ${BY-40} ${BX-12} ${BY-44} Z`,sk,INK,1.1)}
  {const D=`M${BX-12} ${BY-44} C${BX-20} ${BY-30} ${BX-26} ${BY-12} ${BX-24} ${BY+3} C${BX-14} ${BY+7} ${BX-2} ${BY+5} ${BX+8} ${BY+2} C${BX+20} ${BY+8} ${BX+38} ${BY+8} ${BX+54} ${BY+3} C${BX+48} ${BY-4} ${BX+42} ${BY-14} ${BX+42} ${BY-24} C${BX+42} ${BY-32} ${BX+36} ${BY-36} ${BX+28} ${BY-35} C${BX+16} ${BY-34} ${BX+4} ${BY-40} ${BX-12} ${BY-44} Z`;K.sprigs(D,[[BX-14,BY-30],[BX,BY-28],[BX+14,BY-26],[BX+30,BY-24],[BX-18,BY-16],[BX-3,BY-15],[BX+12,BY-14],[BX+34,BY-13]]);K.hem(D,u=>{const X=[-26,-12,0,8,22,40,56],Y=[0,2.4,1,-1.4,2.2,2.2,0],q=Math.min(5.999,u*6),i=Math.floor(q),f=q-i,e=f*f*(3-2*f);return[BX+X[i]+(X[i+1]-X[i])*f,BY+Y[i]+(Y[i+1]-Y[i])*e-1.6]},17,7.4)}
  P(`M${BX+4} ${BY-38} C${BX+14} ${BY-30} ${BX+24} ${BY-30} ${BX+34} ${BY-32} M${BX+36} ${BY-26} C${BX+34} ${BY-14} ${BX+38} ${BY-4} ${BX+44} ${BY+5} M${BX+26} ${BY-30} C${BX+24} ${BY-16} ${BX+26} ${BY-4} ${BX+28} ${BY+6} M${BX-14} ${BY-30} C${BX-16} ${BY-18} ${BX-16} ${BY-6} ${BX-12} ${BY+5}`,null,'rgba(150,130,100,0.7)',0.9);
  E(BX+56,BY+3,3.2,1.6,0,'#e8c8a8',INK,0.5);
  // the sash where the bodice meets the skirt
  P(`M${TX-10} ${BY-44} Q${TX} ${BY-41} ${TX+11} ${BY-44}`,null,'#3f8f58',2.4);
  // her arm to the cradle: shoulder, elbow, hand on the rim
  K.sleeve(TX+10,BY-69,rim[0]+1,rim[1]+1,{droop:10,bell:9,w:4.4,k:1});
  // a short neck, set between the shoulders
  P(`M${TX-2.6} ${BY-75} L${TX-2.2} ${BY-82} L${TX+3.2} ${BY-82} L${TX+3.6} ${BY-75} Z`,SKIN,INK,0.6);
  // the head turned toward the child: the lost profile shows past the hair, brow, nose, lips and chin
  g.save();g.translate(TX+1,BY-88);g.rotate(0.12);
  P('M3 -7 C6 -7 8 -5 8.4 -2 C8.6 -0.6 9.8 0.4 9.6 1.4 C9.4 2.2 8.6 2.4 8.4 2.8 C8.8 3.4 8.6 4.2 8.2 4.6 C8.4 5.4 8 6.6 6.8 7.6 C5.4 8.8 3.4 9 2 8.4 Z',SKIN,INK,0.8);
  E(3.4,1.6,1.3,2,0.2,'#e6c8aa',INK,0.4);
  P('M3 -9.4 C-4 -11 -9.2 -6 -8.6 1 C-8.2 6 -4.6 9.6 1.4 9.4 C3.6 6 4.6 3 3.6 0.4 C5.6 -2 6.6 -5 6 -7.6 C5.2 -9 4.2 -9.4 3 -9.4 Z','#b4501c',INK,0.9);
  K.comb('M3 -9.4 C-4 -11 -9.2 -6 -8.6 1 C-8.2 6 -4.6 9.6 1.4 9.4 C3.6 6 4.6 3 3.6 0.4 C5.6 -2 6.6 -5 6 -7.6 C5.2 -9 4.2 -9.4 3 -9.4 Z',15,u=>`M${2+u*3} -10 C${-9+u*14} -6 ${-9+u*13} 3 ${-5+u*8} 11`);P('M5.8 -1.4 Q6.8 -0.6 7.8 -1.2',null,INK,0.6);C(6.2,2.6,1.1,'rgba(232,120,96,0.45)');P('M7.4 4.4 L8.3 4.2',null,'#b5443a',0.7);
  for(let k=0;k<9;k++)leaf(-7+k*1.9,-9.6+Math.abs(k-4)*0.4,6.6,-1.57+(k-4)*0.2,k%2?'#5a9a3a':'#3f7f30');for(let k=0;k<5;k++)blossom(-5.6+k*3,-10.6+Math.abs(k-2)*0.5,2,k%2?'#f9b4c6':'#fff','#e8b030');
  g.restore();
  // her hair falls down her back to the waist, the ribbon plaited into it
  P(`M${TX-6} ${BY-84} C${TX-9} ${BY-74} ${TX-8+hd} ${BY-62} ${TX-7+hd*1.3} ${BY-48} C${TX-3+hd*1.4} ${BY-44} ${TX+3+hd*1.4} ${BY-44} ${TX+6+hd*1.3} ${BY-48} C${TX+7+hd} ${BY-62} ${TX+7} ${BY-74} ${TX+4} ${BY-84} Z`,'#b4501c',INK,1);
  K.comb(`M${TX-6} ${BY-84} C${TX-9} ${BY-74} ${TX-8+hd} ${BY-62} ${TX-7+hd*1.3} ${BY-48} C${TX-3+hd*1.4} ${BY-44} ${TX+3+hd*1.4} ${BY-44} ${TX+6+hd*1.3} ${BY-48} C${TX+7+hd} ${BY-62} ${TX+7} ${BY-74} ${TX+4} ${BY-84} Z`,16,u=>`M${TX-5+u*9} ${BY-85} C${TX-9+u*16} ${BY-74} ${TX-8+u*15+hd} ${BY-60} ${TX-6+u*12+hd*1.4} ${BY-43}`);K.plait(u=>[TX-0.6+hd*1.2*u+Math.sin(u*4)*0.6,BY-81+u*33],8,1.9,1.8,'#d8692a','#2fc873','#3a1606');if(0)P(`M${TX} ${BY-82} C${TX+1+hd*0.3} ${BY-70} ${TX-1+hd*0.8} ${BY-58} ${TX+hd*1.2} ${BY-48}`,null,'#2bbf6a',1.4);
  /* the song */
  const sx=BX+8,sy=BY-90;
  for(let i=0;i<9;i++){const f=((t*0.16+i/9)%1),u=1-f,qx=(sx+cx)/2+10,qy=Math.min(sy,cy)-50;const x=u*u*sx+2*u*f*qx+f*f*cx+Math.sin(f*9+i)*8,y=u*u*sy+2*u*f*qy+f*f*cy;
    g.save();g.globalAlpha=Math.sin(f*Math.PI);g.globalCompositeOperation='screen';spiral(x,y,5+f*3,1.6,'rgba(200,255,220,0.95)',1.4,i%2?1:-1,t+i);g.restore()}
  K.st.s=17;for(let i=0;i<28;i++){const x0=R()*640,y0=80+R()*220,f=Math.min(1,t/10)*(0.5+R()*0.5),ang=t*0.8+i,x=x0+(cx+Math.cos(ang)*34-x0)*f,y=y0+(cy-10+Math.sin(ang)*16-y0)*f,tw=0.5+0.5*Math.abs(Math.sin(t*2+i));
    g.save();g.globalCompositeOperation='screen';const gl2=g.createRadialGradient(x,y,0,x,y,6);gl2.addColorStop(0,`rgba(230,255,170,${0.9*tw})`);gl2.addColorStop(1,'rgba(230,255,170,0)');g.fillStyle=gl2;g.fillRect(x-6,y-6,12,12);g.restore()}
}
if(on('front'))K.frame({kind:'arch',x0:70,x1:570,ys:130,yt:8,night:true,seed:340});
}
/* ---------- the land's face of chapter II: the same moment, seen wide ---------- */
/* a little girl from behind, crouched at the water's edge, one hand in it */
function aineAtSpring(K,g,x,y,s,t){const{INK,P,E,C}=K;g.save();g.translate(x,y);g.scale(s,s);
  E(0,1,14,3,0,'rgba(0,0,0,0.25)');
  P('M-11 0 C-12 -10 -9 -20 -6 -26 C-2 -29 2 -29 6 -26 C9 -20 12 -10 11 0 C4 3 -4 3 -11 0 Z','#f4ecda',INK,1);
  {const D='M-11 0 C-12 -10 -9 -20 -6 -26 C-2 -29 2 -29 6 -26 C9 -20 12 -10 11 0 C4 3 -4 3 -11 0 Z';K.folds(D,['M-3 -24 C-6 -14 -7 -6 -6 2','M3 -24 C6 -14 7 -6 6 2','M0 -24 L0 2'],0.5);K.hem(D,u=>[-12+24*u,-2+Math.sin(u*Math.PI)*2],8,4.6)}
  const r=Math.sin(t*2)*1.5;K.sleeve(5,-22,18+r,-3,{w:2.2,droop:-3,bell:2.6,k:0.6});
  g.save();g.translate(0,-33);g.scale(0.95,0.95);sprite(g,'chd',-13,-13,13,22,FIG.childHead);g.restore();
  g.restore()}
const LAND2_SKY=(K,g)=>{const{C,R}=K;let gr=g.createLinearGradient(0,0,0,240);gr.addColorStop(0,'#0e2430');gr.addColorStop(1,'#2a5a4a');g.fillStyle=gr;g.fillRect(0,0,640,364);K.st.s=5;for(let i=0;i<50;i++)C(R()*640,R()*170,0.7+R()*0.8,`rgba(255,255,230,${0.3+R()*0.5})`)};
const LAND2_BANDS=(KK,ys=[196,226,262,300,334])=>{[['#2f5e46','dots','rgba(180,230,190,0.3)'],['#2a5a3c','waves','rgba(180,230,190,0.3)'],['#24503a','loops','rgba(180,230,190,0.28)'],['#2f6040','chevrons','rgba(180,230,190,0.3)'],['#264e36','scales','rgba(180,230,190,0.28)']].forEach(([f,p,pc],i)=>KK.band(KK.curve(ys[i],5+i,i*1.7+3,0.014),f,p,pc))};
/* a well of stone, its water glowing or gone dark (life 1 .. 0) */
const well=(K,g,x,y,s,life,t)=>{const{INK,P,E,C,spiral}=K;g.save();g.translate(x,y);g.scale(s,s);
  E(0,4,30,7,0,'rgba(0,0,0,0.3)');P('M-26 0 L-26 -18 L26 -18 L26 0 C14 6 -14 6 -26 0 Z','#7a7e78',INK,1.1);
  for(let k=0;k<4;k++)P(`M${-26+k*13} -18 L${-26+k*13} 0`,null,'rgba(40,40,40,0.4)',0.8);P('M-26 -9 C-14 -5 14 -5 26 -9',null,'rgba(40,40,40,0.4)',0.8);
  E(0,-18,26,7,0,'#8a8e88',INK,1.1);E(0,-18,19,4.6,0,life>0.05?`rgb(${Math.round(20+40*life)},${Math.round(60+110*life)},${Math.round(70+100*life)})`:'#0a0608',INK,0.8);
  if(life>0.05){g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(0,-20,0,0,-20,40);gl.addColorStop(0,`rgba(150,240,220,${0.45*life})`);gl.addColorStop(1,'rgba(150,240,220,0)');g.fillStyle=gl;g.fillRect(-40,-60,80,80);g.restore();spiral(0,-18,8,1.4,`rgba(220,255,250,${0.6*life})`,0.8,1,t)}
  else{P('M-12 -18 L-4 -16 L2 -20 L10 -17',null,'#3a2a2a',1)}
  P('M-22 -18 L-22 -44 M22 -18 L22 -44 M-26 -44 L26 -44',null,INK,4);P('M-22 -18 L-22 -44 M22 -18 L22 -44 M-26 -44 L26 -44',null,'#6a4a30',2.6);
  g.restore()};
/* i. Behind the hall a spring ran clear where one small daughter played. */
function ch2Land1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KO(g),{INK,P,E,C,R,spiral}=K;
const hall=(lay)=>{g.save();g.beginPath();g.ellipse(320,128,170,104,0,0,Math.PI*2);g.clip();g.translate(320,128);g.scale(0.5,0.5);g.translate(-320,-206);ch2Page2(g,lay==='live'?t:0,lay);g.restore()};
if(on('back')){LAND2_SKY(K,g);LAND2_BANDS(K);hall('back');
  g.save();g.beginPath();g.ellipse(320,128,170,104,0,0,Math.PI*2);g.strokeStyle=INK;g.lineWidth=9;g.stroke();g.strokeStyle='#5a3a22';g.lineWidth=6;g.stroke();g.restore();
  // the spring behind the hall: a pool in the grass, a stream running off out of the picture
  E(196,300,74,20,0,'#2a7a8a',INK,1.1);g.save();g.beginPath();g.ellipse(196,300,74,20,0,0,Math.PI*2);g.clip();K.pattern('waves',280,'rgba(220,250,250,0.55)');g.restore();
  P('M262 306 C320 316 360 330 420 334 C480 338 560 352 650 360 L650 372 C560 366 480 352 420 348 C350 344 310 332 256 316 Z','#2a7a8a',INK,0.9);
  for(const[x,y]of[[124,292],[262,292],[150,318],[240,318]])for(let k=0;k<5;k++)K.leaf(x+(k-2)*4,y,8,-1.57+(k-2)*0.35,k%2?'#4f8a30':'#3f7a2a');
  for(const[x,y]of[[474,268],[150,246]])well(K,g,x,y,0.66,1,0)}
if(on('live')){hall('live');
  g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(196,300,0,196,300,90);gl.addColorStop(0,`rgba(160,240,230,${0.25+0.08*Math.sin(t*1.4)})`);gl.addColorStop(1,'rgba(160,240,230,0)');g.fillStyle=gl;g.fillRect(100,220,200,160);g.restore();
  for(let k=0;k<3;k++){const f=((t*0.5+k/3)%1);E(262,302,4+f*20,1.2+f*5,0,null,`rgba(230,255,255,${0.7*(1-f)})`,0.9)}
  g.save();g.translate(290,298);g.scale(-1,1);aineAtSpring(K,g,0,0,1.1,t);g.restore();
  K.st.s=4;for(let i=0;i<16;i++){const x=R()*640,y=170+R()*190+Math.sin(t+i)*6,tw=0.4+0.6*Math.abs(Math.sin(t*2+i));g.save();g.globalCompositeOperation='screen';const g2=g.createRadialGradient(x,y,0,x,y,6);g2.addColorStop(0,`rgba(230,255,170,${0.8*tw})`);g2.addColorStop(1,'rgba(230,255,170,0)');g.fillStyle=g2;g.fillRect(x-6,y-6,12,12);g.restore()}}
if(on('front'))K.frame({x0:80,x1:560,ys:150,yt:12,seed:350,pal:'day'});
}
/* ii. The land was counting even then each well, as it decayed. */
function ch2Land2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KO(g),{INK,P,E,C,R,spiral}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
const wells=[[150,236,0.62,1.5],[262,280,0.8,4],[420,250,0.7,6.5],[520,316,0.95,9]];
if(on('back')){LAND2_SKY(K,g);K.sky(470,150,['#1a3a44','#22484e','#2e5a5a','#3a6a62','#4a7a6a','#5a8a70']);C(470,150,18,'#f2efe4',INK,1);LAND2_BANDS(K,[188,220,256,296,334]);
  for(const[x,gy,h,sd]of[[70,232,70,3],[590,238,80,4]])K.otree(x,gy,h,h*0.55,'leaves','#2f5e3a','rgba(170,220,150,0.4)');
  // the standing stone the land keeps its count on
  P('M330 336 L370 336 L366 276 L354 262 L338 274 Z','#6e7670',INK,1.3);K.tri(350,286,8,'rgba(220,230,220,0.7)',1)}
if(on('live')){
  // one by one the wells go dark, and a mark is cut in the stone for each
  wells.forEach(([x,y,s,at],i)=>{const life=1-ez((t-at)/1.6);well(K,g,x,y,s,life,t);if(life<0.02){const tx=342+i*7;P(`M${tx} 300 L${tx+2} 322`,null,'#f0f0e8',2);P(`M${tx} 300 L${tx+2} 322`,null,'rgba(255,255,255,0.5)',0.6)}});
  // the dark comes up under them, in fine veins
  const f=ez(t/10);K.st.s=12;for(let k=0;k<9;k++){const x0=30+k*72,len=30+f*90;g.beginPath();g.moveTo(x0,364);let x=x0,y=364;for(let j=0;j<8;j++){x+=(R()-0.5)*16;y-=len/8;g.lineTo(x,y)}g.strokeStyle='rgba(10,6,8,0.8)';g.lineWidth=1.6;g.stroke()}
  K.st.s=8;for(let i=0;i<10;i++){const x=((R()*700+t*14)%700)-30,y=200+R()*150;g.save();g.translate(x,y);g.rotate(t+i);K.leaf(-3,0,6,0,i%2?'#8a5a2a':'#6a4a2a',false);g.restore()}}
if(on('front'))K.frame({x0:80,x1:560,ys:150,yt:12,seed:360,pal:'day'});
}
/* ====== Prologue: seven pages ====== */
const K0CACHE={};
function K0(g){const K=K2(g);const{TAU,INK,SKIN,R,P,C,E,spiral,leaf,blossom}=K;
const PALS={
 day:{base:'#244f22',leaves:['#2f6a2a','#3f7f30','#5a9a3a','#77b048','#2a5a24'],sp:'rgba(220,235,150,0.55)',fl:['#ffffff','#f2a8ba'],mid:'#d8a040',wood:['#9a6630','#b88044','#7a4c22'],thorn:false},
 grey:{base:'#3a423e',leaves:['#56605a','#68726a','#7a847a','#8a948a','#4a524e'],sp:'rgba(220,225,220,0.4)',fl:['#d8dcd8','#c0c6c2'],mid:'#a0a49c',wood:['#7a746a','#948e82','#5e584e'],thorn:false},
 horror:{base:'#120a10',leaves:['#1e1418','#2a1620','#1a2218','#301a22','#160e12'],sp:'rgba(140,40,50,0.5)',fl:null,mid:null,wood:['#3a1e26','#5a2a30','#24121a'],thorn:true}};
const frame=(o)=>{const{x0=80,x1=560,ys=150,yt=12,seed=300,pal='day'}=o,Q=PALS[pal];
  const SC=g.getTransform().a||1,F=K.mk(640*SC,364*SC),f=F.getContext('2d');f.scale(SC,SC);
  f.fillStyle=Q.base;f.fillRect(0,0,640,364);const KF=KH(f);KF.st.s=seed;const r=KF.R;
  for(let i=0;i<1300;i++){const x=r()*660-10,y=r()*380-10;KF.leaf(x,y,9+r()*7,r()*TAU,Q.leaves[Math.floor(r()*5)],r()<0.5)}
  for(let i=0;i<90;i++)KF.spiral(r()*640,r()*364,4+r()*6,1.6,Q.sp,0.9,r()<0.5?1:-1,r()*TAU);
  if(Q.thorn){for(let i=0;i<160;i++){const x=r()*640,y=r()*364,a=r()*TAU;f.save();f.translate(x,y);f.rotate(a);f.beginPath();f.moveTo(-3,0);f.lineTo(0,-8);f.lineTo(3,0);f.closePath();f.fillStyle=r()<0.5?'#5a1a24':'#7a2228';f.fill();f.restore()}}
  else for(let i=0;i<110;i++){const x=r()*640,y=r()*364,n=2+Math.floor(r()*3);for(let k=0;k<n;k++)KF.blossom(x+(r()-0.5)*10,y+(r()-0.5)*8,2.3+r()*1.5,Q.fl[r()<0.5?0:1],Q.mid)}
  f.globalCompositeOperation='destination-out';K.archPath(f,x0,x1,ys,yt);f.closePath();f.fill();
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(F,0,0);g.restore();
  const EP=d=>K.archPath(g,x0+d,x1-d,ys,yt+d);edgeShadow(g,{path:EP});const W=Q.wood;g.lineJoin='round';const edge=()=>K.archPath(g,x0,x1,ys,yt);
  edge();g.strokeStyle=INK;g.lineWidth=28;g.stroke();edge();g.strokeStyle=W[0];g.lineWidth=25;g.stroke();edge();g.strokeStyle=W[1];g.lineWidth=8;g.stroke();
  const pts=[];for(let y=340;y>ys;y-=34){pts.push([x0,y]);pts.push([x1,y])}for(let k=1;k<8;k++){const f2=k/8,u=1-f2;const lx=u*u*u*x0+3*u*u*f2*x0+3*u*f2*f2*((x0+x1)/2-(x1-x0)*0.12)+f2*f2*f2*((x0+x1)/2);const ly=u*u*u*ys+3*u*u*f2*(ys-(ys-yt)*0.55)+3*u*f2*f2*(yt+8)+f2*f2*f2*yt;pts.push([lx,ly]);pts.push([x0+x1-lx,ly])}
  pts.forEach(([x,y],i)=>{C(x,y,7.5,W[0],INK,0.8);spiral(x,y,6,1.8,W[2],1,i%2?1:-1,i)});
  const ax=(x0+x1)/2,ay=yt;for(const d of[-1,1]){const s0=`M${ax} ${ay+4} C${ax+d*30} ${ay-30} ${ax+d*60} ${ay+10} ${ax+d*26} ${ay+26} C${ax+d*8} ${ay+34} ${ax-d*8} ${ay+14} ${ax} ${ay+4}`;P(s0,null,INK,9);P(s0,null,W[0],6.5);P(s0,null,W[1],2)}
  C(ax,ay+4,10,W[0],INK,1);spiral(ax,ay+4,8,2,W[2],1.4);
  richEdge(K,g,{path:EP,pts,wood:W,apex:[ax,ay+4],out:(x,y)=>x<x0-24||x>x1+24,cols:Q.leaves.slice(1,4),fl:Q.fl,thorn:Q.thorn,seed:seed+3,gold:pal==='day'});
  K.st.s=seed+7;const tips=[];const br=(x,y,a,len,w,d)=>{const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len,mx=x+Math.cos(a+(R()-0.5)*0.5)*len*0.5,my=y+Math.sin(a+(R()-0.5)*0.5)*len*0.5;
    P(`M${x} ${y} Q${mx} ${my} ${ex} ${ey}`,null,INK,w+2.4);P(`M${x} ${y} Q${mx} ${my} ${ex} ${ey}`,null,W[0],w);if(d<=0||w<1.4){tips.push([ex,ey,a]);return}for(let k=0;k<2;k++)br(ex,ey,a+(k-0.5)*(0.6+R()*0.3),len*0.68,w*0.62,d-1)};
  pts.filter((_,i)=>i%3===0).forEach(([x,y])=>{const a=(x<320?Math.PI+(R()-0.5)*0.8:(R()-0.5)*0.8)+(y<ys?-0.6*(x<320?-1:1):0);br(x,y,a,26+R()*12,6,2)});
  for(const[x,y,a]of tips){for(let k=0;k<4;k++)leaf(x,y,8+R()*5,a+(R()-0.5)*2.2,Q.leaves[1+k%3]);if(Q.fl)for(let k=0;k<2;k++)blossom(x+(R()-0.5)*8,y+(R()-0.5)*8,2.4,Q.fl[k%2],Q.mid);else for(let k=0;k<2;k++){g.save();g.translate(x+(R()-0.5)*8,y+(R()-0.5)*8);g.rotate(R()*TAU);P('M-3 0 L0 -8 L3 0 Z','#7a2228',INK,0.5);g.restore()}}};
/* a spiral-crowned tree, the way the old books draw them */
const spiralTree=(x,y,h,r,o={})=>{const{col='#3f7f30',col2='#5a9a3a',line='#c8b060',trunk='#6a4426',lobes=9,seed=5}=o;K.st.s=seed;
  P(`M${x-r*0.1} ${y} C${x-r*0.06} ${y-h*0.4} ${x-r*0.12} ${y-h*0.7} ${x-r*0.06} ${y-h} L${x+r*0.06} ${y-h} C${x+r*0.12} ${y-h*0.7} ${x+r*0.06} ${y-h*0.4} ${x+r*0.1} ${y} Z`,trunk,INK,0.9);
  const L=[[0,0,r*0.62]];for(let i=0;i<lobes;i++){const a=i/lobes*TAU+R()*0.4,d=r*(0.42+R()*0.12);L.push([Math.cos(a)*d,Math.sin(a)*d*0.85,r*(0.32+R()*0.14)])}
  const cy=y-h-r*0.55;const LL=L.slice(1).sort((a,b)=>a[1]-b[1]);LL.splice(Math.floor(LL.length/2),0,L[0]);for(const[dx,dy,lr]of LL){C(x+dx,cy+dy,lr+1.4,INK);C(x+dx,cy+dy,lr,R()<0.5?col:col2);spiral(x+dx,cy+dy,lr*0.8,1.8,line,Math.max(0.7,lr*0.045),R()<0.5?1:-1,R()*TAU)}};
/* rays fanning from a point */
const rays=(x,y,n,len,a0,a1,col,w,rot=0)=>{g.save();g.globalCompositeOperation='screen';for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/(n-1)+rot,ww=w*(i%2?0.6:1);g.beginPath();g.moveTo(x+Math.cos(a-ww)*10,y+Math.sin(a-ww)*10);g.lineTo(x+Math.cos(a-ww*0.3)*len,y+Math.sin(a-ww*0.3)*len);g.lineTo(x+Math.cos(a+ww*0.3)*len,y+Math.sin(a+ww*0.3)*len);g.lineTo(x+Math.cos(a+ww)*10,y+Math.sin(a+ww)*10);g.closePath();g.fillStyle=col;g.fill()}g.restore()};
const spiralSun=(x,y,r,col='#f4d070',ring='#e0a840')=>{for(const[rr,a]of[[r*2.4,0.08],[r*1.7,0.14]])C(x,y,rr,`rgba(255,230,150,${a})`);C(x,y,r,col,INK,1.2);for(let k=1;k<5;k++)C(x,y,r*k/5,null,ring,1);spiral(x,y,r*0.9,3,ring,1.4)};
/* rolling patterned hills */
const hills=(bands,y0,cols,seed=3)=>{K.st.s=seed;for(let b=0;b<bands;b++){const y=y0+b*((364-y0)/bands),c=cols[b%cols.length];
  P(`M-10 ${y+10} C160 ${y-12+R()*10} 300 ${y+16} 460 ${y-4} C540 ${y-14} 600 ${y} 650 ${y-6} L650 370 L-10 370 Z`,c,INK,0.9);
  g.strokeStyle='rgba(255,255,220,0.28)';g.lineWidth=0.8;for(let i=0;i<14;i++){const x=R()*640,yy=y+14+R()*16;spiral(x,yy,3+R()*3,1.4,'rgba(255,255,220,0.35)',0.8)}}};
/* the elk, side on (facing dir) */
const elk=(x,y,s,dir,o={})=>{const{t=0,head=0}=o;g.save();g.translate(x,y);g.scale(s*dir,s);const HIDE='#7a4e30',HD='#5a3620',PALE='#e8dcc0';
  const leg=(hx,hy,kx,ky,fx,fy,c)=>{const d=`M${hx} ${hy} L${kx} ${ky} L${fx} ${fy}`;P(d,null,INK,6.2);P(d,null,c,4.6);E(fx,fy+1,3,1.8,0,'#2a1a10')};
  leg(-34,-56,-42,-26,-38,0,HD);leg(26,-56,30,-24,26,0,HD);
  P(`M-46 -66 C-50 -88 -20 -96 10 -94 C34 -94 46 -84 44 -64 C40 -52 20 -48 -6 -48 C-26 -48 -42 -50 -46 -66 Z`,HIDE,INK,1.2);
  P(`M-40 -54 C-20 -50 10 -50 38 -56`,null,HD,1);spiral(-30,-74,8,1.6,'#9a6a44',1.2,1,Math.PI);spiral(24,-76,7,1.5,'#9a6a44',1.1,-1);
  leg(-28,-56,-34,-28,-28,0,HIDE);leg(32,-56,38,-28,36,0,HIDE);
  E(-48,-80,4,6,0.4,'#e8dcc0',INK,0.8);
  g.save();g.translate(34,-86);g.rotate(head);
  P(`M0 4 C6 -14 12 -30 18 -40 L34 -34 C28 -22 22 -4 18 12 Z`,HIDE,INK,1.1);P(`M4 0 C10 -10 14 -20 18 -30`,null,'#9a6a44',2);
  P(`M16 -42 C20 -50 34 -50 40 -44 C46 -40 52 -36 54 -32 C54 -28 50 -26 46 -28 C38 -28 28 -30 22 -34 Z`,HIDE,INK,1.1);E(53,-31,1.8,1.4,0,'#1a1008');P(`M30 -44 C32 -46 35 -46 36 -44`,null,INK,1);
  P(`M22 -48 C18 -54 14 -56 10 -56 C14 -52 16 -48 20 -44 Z`,HIDE,INK,0.8);
  const ant=(sx)=>{const d=`M${26} -50 C${26+sx*4} -66 ${20+sx*10} -80 ${14+sx*18} -94`;P(d,null,INK,4.4);P(d,null,PALE,3);
    for(const[f,l,a]of[[0.3,14,-1.2],[0.55,16,-0.9],[0.78,14,-0.6],[0.95,10,-0.3]]){const px=26+(14+sx*18-26)*f+sx*2,py=-50-44*f,ex=px+Math.cos(a+(sx>0?0.4:-0.2))*l*sx*0.6-l*0.3,ey=py-l;P(`M${px} ${py} Q${px-2} ${py-l*0.6} ${ex} ${ey}`,null,INK,3.4);P(`M${px} ${py} Q${px-2} ${py-l*0.6} ${ex} ${ey}`,null,PALE,2)}};
  g.save();g.translate(26,-50);g.scale(1.5,1.5);g.translate(-26,50);ant(-1.3);ant(1);g.restore();g.restore();g.restore()};
/* Brigid reborn: green hair that turns to leaves, a gown of leaves; from behind */
const greenQueenBack=(x,y,s,o={})=>{const{t=0,wind=0,arm=null,mossHem=0,dull=false}=o;g.save();g.translate(x,y);g.scale(s,s);
  const HR=dull?'#7f8c78':'#4f8a3a',HRD=dull?'#5e6a58':'#2f6a2a',GW=dull?'#8a9484':'#5e9a42',GWD=dull?'#6a7466':'#3f7a2e';const sw=Math.sin(t*1.6)*3,hd=Math.sin(t*2)*4+wind*16;
  K.arm2(-10,-112,-17,-66,GW,4,3);E(-17,-64,2.8,3.2,0,SKIN,INK,0.7);
  if(arm){const h=[(arm[0]-x)/s,(arm[1]-y)/s];K.arm2(10,-112,h[0],h[1],GW,4,6);E(h[0],h[1],3.2,2.8,0,SKIN,INK,0.7)}
  P(`M-9 -116 C-11 -104 -9 -96 -8 -90 C-16 -60 ${-28-sw} -24 ${-34-sw} 0 C-12 4 12 4 ${34-sw} -2 C${26-sw} -26 16 -60 8 -90 C9 -96 11 -104 9 -116 C3 -120 -3 -120 -9 -116 Z`,GW,INK,1.1);
  g.strokeStyle=GWD;g.lineWidth=0.9;for(let k=-3;k<=3;k++){g.beginPath();g.moveTo(k*1.2,-110);g.quadraticCurveTo(k*3,-60,k*9-sw*0.5,-2);g.stroke();for(let j=0;j<6;j++){const yy=-96+j*15,xx=k*(1.4+j*1.1);g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+(k<0?-3:3),yy-5);g.stroke()}}
  if(mossHem>0){for(let k=0;k<14;k++){const xx=-34+k*5,ll=6+mossHem*10*Math.abs(Math.sin(k*1.7));P(`M${xx} -2 C${xx-3} ${4} ${xx+2} ${ll*0.5} ${xx-1} ${ll}`,null,'#6a4a2a',2)}for(let k=0;k<10;k++)E(-30+k*6.6,-1,4,2.4,0,'#4a8a30',INK,0.4)}
  if(!dull){g.save();g.transform(1,0,-sw/90,1,-sw,0);sprite(g,'ggown',-40,-122,40,8,(K,o)=>{const D='M-9 -116 C-11 -104 -9 -96 -8 -90 C-16 -60 -28 -24 -34 0 C-12 4 12 4 34 -2 C26 -26 16 -60 8 -90 C9 -96 11 -104 9 -116 C3 -120 -3 -120 -9 -116 Z';K.inside(D,()=>{K.st.s=31;for(let y=-104;y<4;y+=7){const f=Math.max(0,(y+90)/90),w=9+26*f,n=Math.round(3+w/4.4);for(let k=0;k<n;k++){const u=((k+(Math.round(y/7)%2?0.5:0))/n-0.5)*2;K.leaf(u*w,y-3,8+f*4,1.57+u*0.35,['#4f8a36','#6aa63e','#86bd4c','#3f7a2e'][Math.floor(K.R()*4)])}}for(let k=0;k<16;k++)K.blossom(-32+k*4.3,-3+Math.sin(k/15*Math.PI)*3,2.2,k%3?'#fff':'#f9b4c6','#e8b030');o.fillStyle=K.LG(-20,0,34,0,[0,'rgba(255,255,200,0.12)'],[0.5,'rgba(10,30,10,0)'],[1,'rgba(6,24,10,0.45)']);o.fillRect(-40,-122,80,130)});K.P(D,null,INK,1.1);K.P('M-8.6 -91 Q0 -88 8.6 -91',null,INK,3.6);K.P('M-8.6 -91 Q0 -88 8.6 -91',null,'#e6b84c',2.2)});g.restore()}
  // hair: long, green, streaming, ending in leaves
  const tip=[10+hd*1.6,-56+Math.abs(hd)*0.6];
  P(`M-9 -134 C-13 -118 ${-13+hd*0.6} -96 ${-10+hd*1.2} -70 C${-6+hd*1.5} -58 ${6+hd*1.6} -56 ${12+hd*1.5} -66 C${14+hd} -96 13 -120 9 -134 C4 -140 -4 -140 -9 -134 Z`,HR,INK,1);
  g.strokeStyle=HRD;g.lineWidth=0.8;for(const d of[-4,0,4]){g.beginPath();g.moveTo(d,-130);g.quadraticCurveTo(d+hd*0.5,-100,d*1.4+hd*1.4,-64);g.stroke()}
  if(!dull)K.comb(`M-9 -134 C-13 -118 ${-13+hd*0.6} -96 ${-10+hd*1.2} -70 C${-6+hd*1.5} -58 ${6+hd*1.6} -56 ${12+hd*1.5} -66 C${14+hd} -96 13 -120 9 -134 C4 -140 -4 -140 -9 -134 Z`,24,u=>`M${-7+u*14} -136 C${-13+u*26} -118 ${-13+u*26+hd*0.8} -92 ${-10+u*21+hd*1.5} -58`,['#8ed060','#2a5c26','#6ab048','#b8ea80','#3a7a30'],0.6);
  for(let k=0;k<8;k++){const a=Math.PI/2+(k-3.5)*0.3+hd*0.03;leaf(tip[0]-8+k*3+hd*0.2,tip[1]-4+Math.abs(k-3.5)*2,8,a+(hd>0?-0.6:0.6),k%2?'#5a9a3a':'#3f7f30')}
  for(let k=0;k<5;k++)spiral(-8+k*4+hd*(0.6+k*0.15),-100+k*9,3,1.3,'#8ac060',0.8,k%2?1:-1);
  E(0,-138,8,9.6,0,HR,INK,0.9);
  for(let k=0;k<9;k++)leaf(-9+k*2.25,-145,8,-1.57+(k-4)*0.2,k%2?'#5a9a3a':'#3f7f30');for(const k of[-6,0,6])P(`M${k-2} -146 L${k} -154 L${k+2} -146 Z`,'#e0b840',INK,0.6);
  g.restore()};
const orb=(x,y,r,a,inner)=>{g.save();g.globalAlpha=a;g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,y,0,x,y,r*2.2);gl.addColorStop(0,'rgba(255,245,200,0.6)');gl.addColorStop(1,'rgba(255,245,200,0)');g.fillStyle=gl;g.fillRect(x-r*2.4,y-r*2.4,r*4.8,r*4.8);g.restore();
  C(x,y,r,'rgba(250,244,220,0.85)',INK,0.9);C(x,y,r*0.86,null,'rgba(200,170,110,0.6)',0.8);g.save();g.translate(x,y);g.scale(r/14,r/14);inner&&inner();g.restore();E(x-r*0.4,y-r*0.45,r*0.22,r*0.12,-0.6,'rgba(255,255,255,0.9)');g.restore()};
const ribbonIcon=()=>{P('M0 -8 C-6 -8 -6 0 0 2 C6 0 6 -8 0 -8 Z',null,INK,3.4);P('M0 -8 C-6 -8 -6 0 0 2 C6 0 6 -8 0 -8 Z',null,'#3f8f58',2);P('M0 2 L-5 10 M0 2 L5 10',null,INK,3.4);P('M0 2 L-5 10 M0 2 L5 10',null,'#3f8f58',2)};
const fireIcon=()=>{P('M-6 8 C-8 0 -2 -4 0 -10 C2 -4 8 0 6 8 Z','#e8741e',INK,0.8);P('M-3 8 C-4 3 -1 0 0 -4 C1 0 4 3 3 8 Z','#f6c83a')};
const doorIcon=()=>{P('M-6 10 L-6 -4 C-6 -11 6 -11 6 -4 L6 10 Z','#7a5032',INK,0.9);P('M-2 10 L-2 -8 M2 10 L2 -8',null,'#5a3a22',0.8);C(3.6,2,0.9,'#d9b04a')};
const shoesIcon=()=>{for(const d of[-1,1]){P(`M${d*5-5} 4 C${d*5-6} -2 ${d*5-2} -4 ${d*5+1} -2 L${d*5+5} 4 Z`,'#8a5a36',INK,0.8)}};
const flowerIcon=()=>{for(let k=0;k<5;k++){const a=k/5*TAU-1.57;E(Math.cos(a)*4.5,Math.sin(a)*4.5,3.6,2.4,a,'#ffffff',INK,0.6)}C(0,0,2,'#e8c040')};
return Object.assign({},K,{frame,spiralTree,rays,spiralSun,hills,elk,greenQueenBack,orb,ribbonIcon,fireIcon,doorIcon,shoesIcon,flowerIcon})}
/* ====== Prologue, four scenes: ornamented landscape ====== */
function KO(g){const K=K0(g);const{TAU,INK,SKIN,R,P,C,E,spiral,leaf,blossom}=K;
const curve=(y,amp,ph,fr)=>[...Array(34)].map((_,i)=>{const x=-10+i*20;return[x,y+Math.sin(x*fr+ph)*amp+Math.sin(x*fr*2.3+ph*1.7)*amp*0.35]});
const tri=(x,y,r,col,lw)=>{for(let k=0;k<3;k++){const a=k*2.0944-1.5708,cx=x+Math.cos(a)*r*0.5,cy=y+Math.sin(a)*r*0.5;g.beginPath();for(let i=0;i<=30;i++){const th=i/30*2.4*Math.PI,rho=r*0.5*(1-th/(2.7*Math.PI)),ph=a+Math.PI+th;const px=cx+Math.cos(ph)*rho,py=cy+Math.sin(ph)*rho;i?g.lineTo(px,py):g.moveTo(px,py)}g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.stroke()}};
/* fill a region with one of the ornaments */
const pattern=(pat,y0,col,x0=-10,x1=650,y1=372)=>{g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1;let row=0;
  const rows=(dy,fn)=>{for(let y=y0;y<y1;y+=dy,row++)fn(y,row)};
  if(pat==='spirals')rows(18,(y,r)=>{for(let x=x0+(r%2)*11;x<x1;x+=22)spiral(x,y,5,1.5,col,1,r%2?1:-1)});
  if(pat==='waves')rows(9,(y,r)=>{g.beginPath();g.moveTo(x0,y);for(let x=x0;x<x1;x+=12)g.quadraticCurveTo(x+6,y-5,x+12,y);g.stroke()});
  if(pat==='dots')rows(12,(y,r)=>{for(let x=x0+(r%2)*6;x<x1;x+=12){if(r%3===1){g.beginPath();g.arc(x,y,3,0,TAU);g.stroke()}else{g.beginPath();g.arc(x,y,1.5,0,TAU);g.fill()}}});
  if(pat==='chevrons')rows(11,(y,r)=>{g.beginPath();g.moveTo(x0,y);for(let x=x0;x<x1;x+=12){g.lineTo(x+6,y-4);g.lineTo(x+12,y)}g.stroke()});
  if(pat==='loops')rows(15,(y,r)=>{for(let x=x0+(r%2)*5;x<x1;x+=10){g.beginPath();g.arc(x,y,6,0,TAU);g.stroke()}});
  if(pat==='leaves')rows(12,(y,r)=>{for(let x=x0+(r%2)*7;x<x1;x+=14){const a=(x/14+r)%2?-0.6:0.6;g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(-5,0);g.quadraticCurveTo(0,-3,5,0);g.quadraticCurveTo(0,3,-5,0);g.fill();g.restore()}});
  if(pat==='scales')rows(8,(y,r)=>{for(let x=x0+(r%2)*6;x<x1;x+=12){g.beginPath();g.arc(x,y,6,Math.PI,TAU);g.stroke()}});
  if(pat==='triskeles')rows(26,(y,r)=>{for(let x=x0+(r%2)*16;x<x1;x+=32)tri(x,y,10,col,1)})};
/* one band of land: its own colour, its own ornament */
const band=(pts,fill,pat,pcol,edge='#1d1610')=>{g.save();g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineTo(650,372);g.lineTo(-10,372);g.closePath();g.fillStyle=fill;g.fill();g.clip();
  const ymin=Math.min(...pts.map(p=>p[1]));pattern(pat,ymin+6,pcol);g.restore();
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=edge;g.lineWidth=1.3;g.stroke();g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y+3):g.moveTo(x,y+3));g.strokeStyle='rgba(255,250,210,0.35)';g.lineWidth=1;g.stroke()};
/* the sky in rings round the sun, every other ring beaded */
const sky=(sx,sy,cols)=>{for(let k=18;k>=1;k--){const r=k*34;C(sx,sy,r,cols[k%cols.length]);if(k%2===0){const n=Math.floor(r*TAU/16);g.fillStyle='rgba(255,250,220,0.35)';for(let i=0;i<n;i++){const a=i/n*TAU;g.beginPath();g.arc(sx+Math.cos(a)*(r-17),sy+Math.sin(a)*(r-17),1.4,0,TAU);g.fill()}}
  else{g.strokeStyle='rgba(255,250,220,0.22)';g.lineWidth=1;g.beginPath();g.arc(sx,sy,r-8,0,TAU);g.stroke();g.beginPath();g.arc(sx,sy,r-26,0,TAU);g.stroke()}}};
/* rays with rippling edges and a curl at each tip */
const orays=(sx,sy,n,len,rot,col,curl)=>{g.save();g.globalCompositeOperation='screen';for(let i=0;i<n;i++){const a=i/n*TAU+rot,w=i%2?0.035:0.06,L=len*(i%2?0.8:1);g.beginPath();
  for(let j=0;j<=12;j++){const f=j/12,rr=24+f*L,aa=a-w*(1-f*0.5)+Math.sin(f*10+i)*0.012;j?g.lineTo(sx+Math.cos(aa)*rr,sy+Math.sin(aa)*rr):g.moveTo(sx+Math.cos(aa)*rr,sy+Math.sin(aa)*rr)}
  for(let j=12;j>=0;j--){const f=j/12,rr=24+f*L,aa=a+w*(1-f*0.5)+Math.sin(f*10+i)*0.012;g.lineTo(sx+Math.cos(aa)*rr,sy+Math.sin(aa)*rr)}g.closePath();g.fillStyle=col;g.fill();
  if(curl){const tx=sx+Math.cos(a)*(24+L),ty=sy+Math.sin(a)*(24+L);spiral(tx,ty,5,1.4,'rgba(255,245,200,0.7)',1.2,i%2?1:-1,a)}}g.restore()};
/* the sun: rings of gold, a beaded rim, a triskele at its heart */
const osun=(x,y,r)=>{for(const[rr,a]of[[r*2.2,0.1],[r*1.6,0.16]])C(x,y,rr,`rgba(255,236,160,${a})`);C(x,y,r+3,INK);
  for(let k=5;k>=1;k--)C(x,y,r*k/5,k%2?'#f6d27a':'#eab44e');const n=24;for(let i=0;i<n;i++){const a=i/n*TAU;C(x+Math.cos(a)*(r-4),y+Math.sin(a)*(r-4),1.8,'#fff0b8')}tri(x,y,r*0.6,'#b07a20',1.6)};
/* a tree whose crown covers the top of its trunk; each tree its own ornament */
const otree=(x,gy,h,r,pat,col,pcol,o={})=>{const{trunk='#5e3c22',lean=0}=o,cx=x+lean*h,cy=gy-h;
  P(`M${x-r*0.16} ${gy+2} C${x-r*0.1} ${gy-h*0.4} ${cx-r*0.12} ${cy+r*0.2} ${cx-r*0.07} ${cy} L${cx+r*0.07} ${cy} C${cx+r*0.12} ${cy+r*0.2} ${x+r*0.1} ${gy-h*0.4} ${x+r*0.16} ${gy+2} Z`,trunk,INK,1);
  g.strokeStyle='rgba(30,16,8,0.5)';g.lineWidth=0.7;for(let k=-1;k<=1;k++){g.beginPath();g.moveTo(x+k*r*0.06,gy);g.quadraticCurveTo(x+k*r*0.05,gy-h*0.5,cx+k*r*0.04,cy+r*0.3);g.stroke()}
  const N=11,shape=()=>{g.beginPath();for(let i=0;i<=N*8;i++){const a=i/(N*8)*TAU,b=1+0.07*Math.abs(Math.sin(a*N/2*1));const rx=r*b,ry=r*0.86*b;i?g.lineTo(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry):g.moveTo(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry)}g.closePath()};
  shape();g.fillStyle=col;g.fill();g.save();shape();g.clip();pattern(pat,cy-r,pcol,cx-r-10,cx+r+10,cy+r);
  g.globalCompositeOperation='multiply';const sh=g.createLinearGradient(cx,cy-r,cx,cy+r);sh.addColorStop(0,'rgba(255,255,255,1)');sh.addColorStop(1,'rgba(150,170,130,1)');g.fillStyle=sh;g.fillRect(cx-r-4,cy-r-4,r*2+8,r*2+8);g.restore();
  shape();g.strokeStyle=INK;g.lineWidth=1.3;g.stroke()};
const PATS=['loops','dots','spirals','waves','leaves','chevrons','scales','triskeles'];
/* the land seen from where she stands: sky, sun, seven bands each with its own ornament, woods, a river, two near trees */
const landscape=(o={})=>{const{sx=320,sy=196,seed=1,trees=true}=o;K.st.s=seed;
  sky(sx,sy,['#3f8a8a','#4f9a94','#6aaa96','#8ab896','#b0c890','#d4d488','#ecd690']);
  osun(sx,sy,30);
  const bands=[[196,4,'#5e8a6a','loops','rgba(220,240,200,0.4)'],[208,6,'#4f8a50','dots','rgba(230,250,190,0.5)'],[224,7,'#6a9a48','spirals','rgba(240,250,190,0.45)'],[244,8,'#5a8a3a','waves','rgba(230,245,180,0.5)'],[268,9,'#78a848','leaves','rgba(40,80,20,0.45)'],[296,10,'#4f8434','chevrons','rgba(230,245,180,0.45)'],[326,8,'#689a3a','scales','rgba(30,70,20,0.45)']];
  bands.forEach(([y,amp,fill,pat,pc],i)=>{band(curve(y,amp,i*1.7+seed,0.012+i*0.002),fill,pat,pc);
    if(trees&&i===1)for(let x=20;x<640;x+=26)if(Math.abs(x-sx)>40)otree(x+R()*8,y+6,10,8,'dots','#3f6a40','rgba(220,240,190,0.5)');
    if(trees&&i===3)for(let x=0;x<660;x+=48)if(Math.abs(x-sx)>70)otree(x+R()*12,y+10,18,15,['spirals','leaves','scales'][Math.floor(x/48)%3],['#3f7a34','#4f8a3a','#2f6a2e'][Math.floor(x/48)%3],'rgba(220,245,170,0.5)')});
  // the river winding toward us from under the sun
  g.save();g.beginPath();g.moveTo(sx-6,200);g.bezierCurveTo(sx-40,232,sx+60,250,sx+10,276);g.bezierCurveTo(sx-50,306,sx+40,330,sx-40,372);g.lineTo(sx+60,372);g.bezierCurveTo(sx+110,330,sx+30,306,sx+60,276);g.bezierCurveTo(sx+100,250,sx+10,232,sx+6,200);g.closePath();
  g.fillStyle='#3a8a9a';g.fill();g.clip();pattern('waves',196,'rgba(230,250,250,0.55)');g.restore();
  g.beginPath();g.moveTo(sx-6,200);g.bezierCurveTo(sx-40,232,sx+60,250,sx+10,276);g.bezierCurveTo(sx-50,306,sx+40,330,sx-40,372);g.moveTo(sx+60,372);g.bezierCurveTo(sx+110,330,sx+30,306,sx+60,276);g.bezierCurveTo(sx+100,250,sx+10,232,sx+6,200);g.strokeStyle=INK;g.lineWidth=1.2;g.stroke();
  // two near trees framing the view
  if(trees){otree(120,352,120,74,'leaves','#3f7f30','rgba(170,220,110,0.55)',{lean:0.05});otree(532,356,110,68,'spirals','#4a8a36','rgba(210,240,150,0.5)',{lean:-0.06})}};
/* a sinuous green ribbon through a list of points */
const silk=(pts,t,glow=1)=>{if(pts.length<2)return;g.save();g.globalCompositeOperation='screen';for(let i=0;i<pts.length;i+=3){const[x,y]=pts[i],gl=g.createRadialGradient(x,y,0,x,y,14);gl.addColorStop(0,`rgba(170,255,190,${0.35*glow})`);gl.addColorStop(1,'rgba(170,255,190,0)');g.fillStyle=gl;g.fillRect(x-14,y-14,28,28)}g.restore();
  g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=INK;g.lineWidth=4.6;g.stroke();g.strokeStyle='#2bbf6a';g.lineWidth=3;g.stroke();g.strokeStyle='rgba(220,255,230,0.7)';g.lineWidth=0.8;g.stroke()};
/* the maw: ragged lips, rings of teeth going down into the dark, strings of spittle */
const maw=(x,y,s,open,t)=>{g.save();g.translate(x,y);g.scale(s,s);K.st.s=13;
  const W=120,H=58+open*26;const lip=(sc)=>{g.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU,j=1+0.08*Math.sin(a*7+1)+0.05*Math.sin(a*13)+(i%5===0?0.05:0);const px=Math.cos(a)*W*sc*j,py=Math.sin(a)*H*sc*j*(Math.sin(a)>0?1.1:1);i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath()};
  lip(1.18);g.fillStyle='#2a0a10';g.fill();g.strokeStyle=INK;g.lineWidth=2;g.stroke();
  lip(1.06);g.fillStyle='#8a1a24';g.fill();g.strokeStyle='#5a0e16';g.lineWidth=1.4;g.stroke();
  g.strokeStyle='rgba(30,4,8,0.6)';g.lineWidth=1;for(let i=0;i<40;i++){const a=i/40*TAU;g.beginPath();g.moveTo(Math.cos(a)*W*1.02,Math.sin(a)*H*1.02);g.lineTo(Math.cos(a)*W*1.16,Math.sin(a)*H*1.16);g.stroke()}
  // the gums, then the dark going down
  lip(0.98);const th=g.createRadialGradient(0,0,0,0,0,W);th.addColorStop(0,'#000');th.addColorStop(0.5,'#1a0408');th.addColorStop(0.85,'#4a0a12');th.addColorStop(1,'#6a1018');g.fillStyle=th;g.fill();
  // fangs: long, hooked, uneven, set round the rim; a second, smaller row deeper in; a third, tiny, at the throat
  const fang=(a,sc,len,bw,hook)=>{const bx=Math.cos(a)*W*sc,by=Math.sin(a)*H*sc,dx=-Math.cos(a),dy=-Math.sin(a)*H/W,nx=-dy,ny=dx,tl=len,
      tx=bx+dx*tl+nx*hook*tl*0.45,ty=by+dy*tl*1.9+ny*hook*tl*0.45,ax=Math.cos(a-bw)*W*sc,ay=Math.sin(a-bw)*H*sc,cx2=Math.cos(a+bw)*W*sc,cy2=Math.sin(a+bw)*H*sc;
    g.beginPath();g.moveTo(ax,ay);g.bezierCurveTo(ax+dx*tl*0.5,ay+dy*tl*0.5,tx-nx*2,ty-ny*2,tx,ty);g.bezierCurveTo(tx+nx*1,ty+ny*1,cx2+dx*tl*0.3,cy2+dy*tl*0.3,cx2,cy2);g.closePath();
    const tg=g.createLinearGradient(bx,by,tx,ty);tg.addColorStop(0,'#9a8a6a');tg.addColorStop(0.4,'#e6dcc0');tg.addColorStop(1,'#fbf6e8');g.fillStyle=tg;g.fill();g.strokeStyle=INK;g.lineWidth=1;g.stroke();
    g.strokeStyle='rgba(80,60,40,0.5)';g.lineWidth=0.6;g.beginPath();g.moveTo(bx+dx*4,by+dy*4);g.lineTo(bx+dx*tl*0.4+nx*2,by+dy*tl*0.4+ny*2);g.stroke()};
  for(let i=0;i<20;i++){const a=i/20*TAU+0.08,ln=[18,34,24,46,20,30,52,22,28,40][i%10]*(1+open*0.25);fang(a,0.66,ln*0.55,0.07,((i*3)%3-1)*0.5)}
  for(let i=0;i<16;i++){const a=i/16*TAU,ln=[26,44,22,54,30,40,58,24][i%8]*(1+open*0.3),bw=[0.13,0.1,0.15,0.09][i%4];fang(a,0.97,ln,bw,((i*7)%3-1)*0.6)}
  // the throat
  spiral(0,0,H*0.2,2.2,'rgba(140,20,30,0.7)',1.4,1,t*0.5);
  // spittle strings across the opening
  g.strokeStyle='rgba(230,220,200,0.55)';g.lineWidth=1;for(let i=0;i<5;i++){const xa=-W*0.7+i*W*0.35,sag=H*0.6*(0.6+0.4*Math.sin(t*1.3+i));g.beginPath();g.moveTo(xa,-H*0.85);g.quadraticCurveTo(xa+12,sag,xa+24,H*0.9);g.stroke()}
  g.restore()};
const slitEye=(x,y,r,open)=>{g.save();g.translate(x,y);g.scale(1,Math.max(0.05,open));P(`M${-r} 0 C${-r*0.5} ${-r*0.75} ${r*0.5} ${-r*0.75} ${r} 0 C${r*0.5} ${r*0.75} ${-r*0.5} ${r*0.75} ${-r} 0 Z`,'#f0d020',INK,1);E(0,0,r*0.13,r*0.55,0,'#120606');g.restore()};
/* the elk from behind with Brigid riding, an arm raised */
const rider=(EX,EY,t,hand,wind)=>{const PALE='#efe4c8',HIDE='#7a4e30',HD='#5a3620';
  for(const d of[-1,1]){const L=`M${EX+d*15} ${EY-62} C${EX+d*19} ${EY-40} ${EX+d*17} ${EY-18} ${EX+d*15} ${EY}`;P(L,null,INK,10);P(L,null,HD,8);E(EX+d*15,EY+1,5,2.4,0,'#2a1a10')}
  P(`M${EX-32} ${EY-80} C${EX-34} ${EY-106} ${EX-22} ${EY-120} ${EX} ${EY-122} C${EX+22} ${EY-120} ${EX+34} ${EY-106} ${EX+32} ${EY-80} C${EX+30} ${EY-58} ${EX+14} ${EY-52} ${EX} ${EY-52} C${EX-14} ${EY-52} ${EX-30} ${EY-58} ${EX-32} ${EY-80} Z`,HIDE,INK,1.2);
  E(EX,EY-72,10,12,0,PALE,INK,0.8);spiral(EX-18,EY-90,6,1.5,'#9a6a44',1.1,1);spiral(EX+18,EY-90,6,1.5,'#9a6a44',1.1,-1);
  P(`M${EX-12} ${EY-120} C${EX-12} ${EY-138} ${EX-8} ${EY-152} ${EX} ${EY-154} C${EX+8} ${EY-152} ${EX+12} ${EY-138} ${EX+12} ${EY-120} Z`,HIDE,INK,1);
  E(EX,EY-158,9,8,0,HIDE,INK,1);for(const d of[-1,1])P(`M${EX+d*6} ${EY-162} C${EX+d*16} ${EY-168} ${EX+d*20} ${EY-164} ${EX+d*22} ${EY-160} C${EX+d*16} ${EY-158} ${EX+d*10} ${EY-158} ${EX+d*6} ${EY-158} Z`,HIDE,INK,0.8);
  // antlers: a main beam sweeping out and up, tines rising from it
  for(const d of[-1,1]){const beam=t2=>{const f=t2;return[EX+d*(6+f*64+Math.sin(f*2.6)*8),EY-164-f*62+f*f*10]};
    g.beginPath();for(let i=0;i<=20;i++){const[px,py]=beam(i/20);i?g.lineTo(px,py):g.moveTo(px,py)}g.strokeStyle=INK;g.lineWidth=6.4;g.lineCap='round';g.stroke();g.strokeStyle=PALE;g.lineWidth=4.4;g.stroke();
    for(const[f,l,a]of[[0.22,16,-0.25],[0.45,22,-0.12],[0.68,22,0.05],[0.88,18,0.2],[1,14,0.45]]){const[px,py]=beam(f),ang=-Math.PI/2+d*a,ex=px+Math.cos(ang)*l,ey=py+Math.sin(ang)*l;
      const tn=`M${px} ${py} Q${px+Math.cos(ang-d*0.3)*l*0.6} ${py+Math.sin(ang-d*0.3)*l*0.6} ${ex} ${ey}`;P(tn,null,INK,4.6);P(tn,null,PALE,2.8)}}
  P(`M${EX-14} ${EY-120} C${EX-26} ${EY-106} ${EX-34} ${EY-88} ${EX-36} ${EY-66} C${EX-30} ${EY-62} ${EX-24} ${EY-66} ${EX-20} ${EY-62} C${EX-14} ${EY-60} ${EX-10} ${EY-66} ${EX-6} ${EY-64} C${EX} ${EY-60} ${EX+6} ${EY-64} ${EX+10} ${EY-62} C${EX+16} ${EY-60} ${EX+22} ${EY-66} ${EX+28} ${EY-62} C${EX+32} ${EY-86} ${EX+26} ${EY-106} ${EX+14} ${EY-120} Z`,'#5e9a42',INK,1.1);
  g.strokeStyle='#3f7a2e';g.lineWidth=0.9;for(let k=-3;k<=3;k++){g.beginPath();g.moveTo(EX+k*5,EY-116);g.quadraticCurveTo(EX+k*8,EY-92,EX+k*11,EY-64);g.stroke()}
  g.save();g.beginPath();g.rect(0,0,640,EY-114);g.clip();K.greenQueenBack(EX,EY-32,0.92,{t,wind,arm:hand});g.restore()};
/* the elk seen from behind and a little from the left, walking away up toward the horizon; Brigid astride him */
const rider2=(t,wind)=>{const HIDE='#7a4e30',HD='#5e3a22',HL='#9a6a44',PALE='#efe4c8',GW='#5e9a42',GWD='#3f7a2e',HR='#4f8a3a';const st=Math.sin(t*1.1)*1.5;
  const leg=(pts,c,w)=>{const d='M'+pts.map(p=>p.join(' ')).join(' L');P(d,null,INK,w+1.8);P(d,null,c,w);const f=pts[pts.length-1];P(`M${f[0]-3} ${f[1]} L${f[0]+3} ${f[1]} L${f[0]+2} ${f[1]+4} L${f[0]-3} ${f[1]+4} Z`,'#2a1a10',INK,0.6)};
  // far legs, darker
  leg([[226,322],[218,346],[222,364]],HD,8);leg([[300,292],[304,322],[302,350]],HD,7);
  // the far antler, behind the head
  const antler=(bx,by,d,sc)=>{const beam=f=>[bx+d*(f*30+Math.sin(f*3)*6)*sc+f*8*sc,by-f*70*sc+f*f*14*sc];g.beginPath();for(let i=0;i<=20;i++){const[px,py]=beam(i/20);i?g.lineTo(px,py):g.moveTo(px,py)}g.strokeStyle=INK;g.lineWidth=6*sc;g.lineCap='round';g.stroke();g.strokeStyle=PALE;g.lineWidth=4*sc;g.stroke();
    for(const[f,l,a]of[[0.18,16,-0.3],[0.42,20,-0.55],[0.66,18,-0.75],[0.86,14,-0.95],[1,12,-1.2]]){const[px,py]=beam(f),ex=px+Math.cos(a)*l*sc+4*sc,ey=py+Math.sin(a)*l*sc;const tn=`M${px} ${py} Q${px+(ex-px)*0.3} ${py+(ey-py)*0.8} ${ex} ${ey}`;P(tn,null,INK,4.4*sc);P(tn,null,PALE,2.6*sc)}};
  antler(332,184,1,0.9);
  // body: long, the rump nearest us, the back sloping up to the withers
  P(`M180 296 C176 276 186 262 204 260 C230 256 262 250 286 246 C300 244 312 252 314 266 C316 282 308 296 296 300 C276 306 252 312 232 322 C214 330 194 328 186 318 C182 312 180 304 180 296 Z`,HIDE,INK,1.3);
  P(`M232 318 C252 308 276 302 296 298`,null,HD,1.2);P(`M196 268 C204 286 206 304 200 322`,null,HD,1);spiral(206,290,9,1.6,HL,1.3,1,Math.PI);spiral(286,268,7,1.5,HL,1.1,-1);
  // the pale rump patch and the short tail
  P(`M182 290 C180 278 186 268 196 268 C200 280 200 300 194 312 C186 308 182 300 182 290 Z`,PALE,INK,0.9);P(`M188 274 C186 282 188 290 192 292`,null,'#c8b898',2);
  // near legs: hock behind, cannon, hoof; foreleg straight with a knee
  leg([[198,320],[192,342],[184,352],[188,372]],HIDE,9.5);leg([[288,298],[292,326],[290,356]],HIDE,8.4);
  // neck rising to the head, mane along it
  P(`M282 252 C290 230 300 214 314 200 C320 196 330 198 334 204 C326 216 316 234 308 262 Z`,HIDE,INK,1.2);P(`M286 248 C294 230 304 214 316 202`,null,HD,3);
  // head, from behind: the ears, a glimpse of the long face going away
  P(`M316 204 C314 192 322 184 332 186 C344 188 354 196 358 204 C356 210 348 210 340 208 C330 208 322 210 316 204 Z`,HIDE,INK,1.1);E(356,204,2,1.6,0,'#1a1008');
  P(`M318 192 C310 184 306 178 304 174 C310 176 318 182 322 188 Z`,HIDE,INK,0.8);P(`M332 186 C334 178 338 172 342 170 C342 176 338 184 336 188 Z`,HD,INK,0.8);
  antler(322,186,-1,1);
  /* Brigid astride: the gown falls over his side, her back to us, one arm raised high */
  const HX=246,HY=262,hd=Math.sin(t*2)*3+wind*14;
  // her hair streams off to the left in the wind, ending in leaves
  P(`M${HX-4} ${HY-70} C${HX-14} ${HY-62} ${HX-24+hd*0.4} ${HY-50} ${HX-40+hd} ${HY-46} C${HX-50+hd*1.2} ${HY-44} ${HX-56+hd*1.4} ${HY-38} ${HX-60+hd*1.5} ${HY-30} C${HX-44+hd} ${HY-30} ${HX-26+hd*0.5} ${HY-32} ${HX-12} ${HY-40} C${HX-6} ${HY-44} ${HX-2} ${HY-56} ${HX-4} ${HY-70} Z`,HR,INK,1);
  for(let k=0;k<6;k++)leaf(HX-58+hd*1.5+k*4,HY-32+k*1.2,7,Math.PI+(k-2.5)*0.35,k%2?'#5a9a3a':'#3f7f30');
  g.strokeStyle='#2f6a2a';g.lineWidth=0.8;for(let k=0;k<3;k++){g.beginPath();g.moveTo(HX-6,HY-64+k*6);g.quadraticCurveTo(HX-24+hd*0.5,HY-50+k*4,HX-48+hd*1.2,HY-40+k*3);g.stroke()}
  // the gown over his flank, hem of leaves, a bare foot below it
  P(`M${HX-12} ${HY-6} C${HX-22} ${HY+8} ${HX-26} ${HY+28} ${HX-22} ${HY+48} C${HX-14} ${HY+50} ${HX-6} ${HY+46} ${HX+2} ${HY+48} C${HX+10} ${HY+44} ${HX+16} ${HY+30} ${HX+18} ${HY+12} C${HX+18} ${HY+4} ${HX+14} ${HY-4} ${HX+10} ${HY-6} Z`,GW,INK,1.1);
  g.strokeStyle=GWD;g.lineWidth=0.9;for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(HX+k*3,HY-4);g.quadraticCurveTo(HX+k*5-4,HY+20,HX+k*6-4,HY+46);g.stroke()}
  for(let k=0;k<7;k++)leaf(HX-22+k*4,HY+48,5,1.2+(k%2)*0.4,k%2?'#5a9a3a':'#3f7f30');E(HX-6,HY+54,3,2,0.3,SKIN,INK,0.6);
  // her back: narrow at the waist, wider at the shoulders
  P(`M${HX-9} ${HY-48} C${HX-8} ${HY-36} ${HX-6} ${HY-22} ${HX-7} ${HY-4} L${HX+9} ${HY-4} C${HX+8} ${HY-22} ${HX+9} ${HY-36} ${HX+11} ${HY-48} C${HX+5} ${HY-53} ${HX-4} ${HY-53} ${HX-9} ${HY-48} Z`,GW,INK,1);
  g.strokeStyle=GWD;for(let k=-1;k<=1;k++){g.beginPath();g.moveTo(HX+k*4,HY-48);g.lineTo(HX+k*3,HY-6);g.stroke()}P(`M${HX-7} ${HY-12} Q${HX+1} ${HY-10} ${HX+9} ${HY-12}`,null,'#d9b04a',1.6);
  // left arm down along her side, hand resting on his withers
  K.arm2(HX-8,HY-46,HX+20,HY-8,GW,3.4,10);E(HX+20,HY-8,2.6,2.2,0,SKIN,INK,0.6);
  // neck and head, turned a little toward the horizon
  P(`M${HX-2.4} ${HY-50} L${HX-2} ${HY-58} L${HX+3} ${HY-58} L${HX+3} ${HY-50} Z`,SKIN,INK,0.6);
  g.save();g.translate(HX+1,HY-66);g.rotate(0.18);E(0,0,7,8.4,0,HR,INK,0.9);E(5.6,1.4,1.8,4.2,0.2,SKIN);
  for(let k=0;k<9;k++)leaf(-8+k*2,-6,7,-1.57+(k-4)*0.2,k%2?'#5a9a3a':'#3f7f30');for(const k of[-4,1,6])P(`M${k-2} -8 L${k} -15 L${k+2} -8 Z`,'#e0b840',INK,0.5);g.restore();
  // the raised arm, the ribbon in her hand
  const hand=[HX+28,HY-124+Math.sin(t*1.5)*2];P(`M${HX+9} ${HY-46} L${HX+20} ${HY-80} L${hand[0]} ${hand[1]}`,null,INK,5.2);P(`M${HX+9} ${HY-46} L${HX+20} ${HY-80} L${hand[0]} ${hand[1]}`,null,GW,3.8);E(hand[0],hand[1],2.8,3,0,SKIN,INK,0.6);
  return hand};
return Object.assign({},K,{curve,tri,pattern,band,sky,orays,osun,otree,landscape,silk,maw,slitEye,rider,rider2,PATS})}
const KOC={};
keep(()=>{for(const k in KOC)delete KOC[k];SPR.clear();kept7.clear()});
function landCache(g,key,draw){const SC=g.getTransform().a||1,k=key+SC;if(!KOC[k]){const c=document.createElement('canvas');c.width=640*SC;c.height=364*SC;const o=c.getContext('2d');o.scale(SC,SC);draw(o);KOC[k]=c}return KOC[k]}
const blitCache=(g,c)=>{g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,0);g.restore()};
/* 1. the land, as she will first see it */
function pro1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KO(g),{TAU,INK,R,E,spiral}=K;
if(on('back'))K.landscape({seed:1});
if(on('live')){K.orays(320,196,16,420,t*0.04,'rgba(255,240,190,0.22)',true);
  K.st.s=8;for(let i=0;i<22;i++){const x0=R()*640,sp=8+R()*10,y=((R()*400+t*sp)%400)-20,x=x0+Math.sin(t*0.7+i)*16;g.save();g.translate(x,y);g.rotate(t*1.5+i);E(0,0,2.4,1.3,0,i%3?'#f4c8d6':'#ffffff');g.restore()}
  for(let i=0;i<4;i++){const x=((i*170+t*20)%760)-60,y=80+i*16+Math.sin(t*2+i)*4,w=Math.sin(t*6+i)*3;K.P(`M${x-6} ${y+w} Q${x-3} ${y-2} ${x} ${y} Q${x+3} ${y-2} ${x+6} ${y+w}`,null,INK,1.2)}}
if(on('front')){K.blades(70,370,38,['#3f7a2a','#4f8a30','#2f6a24']);K.frame({x0:80,x1:560,ys:150,yt:12,seed:410,pal:'day'})}
}
/* 2. she grows up out of the ground, and the ribbon comes down to her */
function pro2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KO(g),{TAU,INK,R,P,C,E,spiral,leaf}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
const BX=320,BY=322;
if(on('back')){K.sky(320,150,['#3f8a8a','#4f9a94','#6aaa96','#8ab896','#b0c890','#d4d488','#ecd690']);K.osun(320,150,26);
  [[226,6,'#4f8a50','dots','rgba(230,250,190,0.5)'],[250,8,'#6a9a48','spirals','rgba(240,250,190,0.45)'],[280,9,'#5a8a3a','loops','rgba(230,245,180,0.45)'],[312,8,'#78a848','leaves','rgba(40,80,20,0.45)'],[338,6,'#4f8434','scales','rgba(230,245,180,0.4)']].forEach(([y,a,f,p,pc],i)=>K.band(K.curve(y,a,i*2.1,0.014),f,p,pc));
  K.otree(126,340,130,78,'scales','#3f7f30','rgba(200,240,150,0.5)',{lean:0.08});K.otree(520,344,120,72,'triskeles','#4a8a36','rgba(220,245,170,0.5)',{lean:-0.06});
  // the hollow of moss and water she rises from
  E(BX,BY+2,74,13,0,'#3a8a8a',INK,1.1);g.save();g.beginPath();g.ellipse(BX,BY+2,74,13,0,0,TAU);g.clip();K.pattern('waves',BY-12,'rgba(230,250,245,0.6)');g.restore()}
if(on('live')){const rise=ez(t/5),reach=ez((t-5.6)/1.8),f=Math.min(1,Math.max(0,(t-3)/6));
  K.orays(320,150,14,380,t*0.05,'rgba(255,245,200,0.2)',true);
  g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(BX,230,0,BX,230,150);gl.addColorStop(0,`rgba(220,255,200,${0.25+0.15*Math.sin(t*1.3)})`);gl.addColorStop(1,'rgba(220,255,200,0)');g.fillStyle=gl;g.fillRect(BX-160,80,320,280);g.restore();
  const hx=BX+16+reach*14,hy=BY-62-reach*112;
  g.save();g.beginPath();g.rect(0,0,640,BY+2);g.clip();K.greenQueenBack(BX,BY+(1-rise)*70,1.0,{t,mossHem:1-rise*0.5,arm:[hx,hy+(1-rise)*70]});g.restore();
  P(`M${BX-60} ${BY+3} C${BX-30} ${BY-6} ${BX+30} ${BY-6} ${BX+60} ${BY+3} C${BX+30} ${BY+12} ${BX-30} ${BY+12} ${BX-60} ${BY+3} Z`,'#4a8a30',INK,1);for(let k=0;k<14;k++)leaf(BX-54+k*8.4,BY+2,7,-1.57+(k%2?0.4:-0.4),k%2?'#5a9a3a':'#3f7f30');
  // the ribbon, falling out of the light in long curls, into her hand
  const lead=ff=>[hx+90*(1-ff)*Math.sin(ff*7)+(1-ff)*40,-20+(hy+20)*ff];
  if(f<1){const pts=[];for(let k=0;k<26;k++){const ff=f-k*0.018;if(ff<0)break;const[x,y]=lead(ff);pts.push([x+Math.sin(t*4+k*0.5)*3,y])}K.silk(pts,t)}
  else{const pts=[];for(let k=0;k<26;k++)pts.push([hx+Math.sin(t*3+k*0.35)*k*0.9+k*0.8,hy+k*3.4]);K.silk(pts,t,1.4);
    g.save();g.globalCompositeOperation='screen';const g2=g.createRadialGradient(hx,hy,0,hx,hy,60);g2.addColorStop(0,`rgba(190,255,200,${0.5+0.2*Math.sin(t*2)})`);g2.addColorStop(1,'rgba(190,255,200,0)');g.fillStyle=g2;g.fillRect(hx-60,hy-60,120,120);g.restore()}
  K.st.s=9;for(let i=0;i<20;i++){const x0=200+R()*240,ff=((t*0.08+R())%1),x=x0+Math.sin(t+i)*10,y=330-ff*260;g.save();g.globalAlpha=Math.sin(ff*Math.PI);E(x,y,2.2,1.2,t+i,i%2?'#ffffff':'#f6e6a6');g.restore()}}
if(on('front')){K.blades(60,370,34,['#3f7a2a','#4f8a30','#2f6a24']);K.frame({x0:80,x1:560,ys:150,yt:12,seed:420,pal:'day'})}
}
/* 3. the dark spreads over the land, and out of it a maw */
function pro3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KO(g),{TAU,INK,R,P,C,E,spiral}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
if(on('back')){}
if(on('live')){const f=ez(t/6),m=ez((t-4.5)/4),eo=ez((t-7)/1.5);
  blitCache(g,landCache(g,'land1',o=>KO(o).landscape({seed:1})));
  // the colour drains out of it, the sky goes to blood
  g.save();g.globalCompositeOperation='saturation';g.fillStyle=`rgba(128,128,128,${f*0.85})`;g.fillRect(0,0,640,364);g.restore();
  g.save();g.globalCompositeOperation='multiply';let gr=g.createLinearGradient(0,0,0,220);gr.addColorStop(0,`rgba(160,20,24,${f})`);gr.addColorStop(1,`rgba(200,60,40,${f*0.6})`);g.fillStyle=gr;g.fillRect(0,0,640,210);g.fillStyle=`rgba(60,50,60,${f*0.7})`;g.fillRect(0,196,640,170);g.restore();
  // the sun goes black, a ring of fire round it
  if(f>0.2){const a=Math.min(1,(f-0.2)*1.5);g.save();g.globalAlpha=a;for(let k=0;k<22;k++){const an=k/22*TAU+t*0.1,l=40+Math.sin(t*5+k*2)*5;P(`M${320+Math.cos(an-0.1)*30} ${196+Math.sin(an-0.1)*30} L${320+Math.cos(an)*l} ${196+Math.sin(an)*l} L${320+Math.cos(an+0.1)*30} ${196+Math.sin(an+0.1)*30} Z`,k%2?'#f05a1e':'#f6a030')}C(320,196,31,'#0a0608',INK,1);K.tri(320,196,18,'#5a1a1a',1.4);g.restore()}
  // the rot spills out from the horizon like ink, with branching veins over every band of land
  K.st.s=31;const blots=[[320,206,0,46],[262,222,0.15,34],[384,226,0.2,38],[206,252,0.35,40],[440,258,0.4,44],[300,268,0.5,36],[150,292,0.6,40],[510,296,0.65,42],[360,318,0.75,46],[230,330,0.85,40]];
  g.fillStyle='rgba(8,4,6,0.96)';for(const[bx,by,d,br]of blots){const ff=Math.max(0,Math.min(1,(f-d)/0.45));if(ff<=0)continue;g.beginPath();for(let i=0;i<=36;i++){const a=i/36*TAU,n=1+0.28*Math.sin(a*5+bx)+0.14*Math.sin(a*11+by)+0.1*Math.sin(a*3+t*0.4);g.lineTo(bx+Math.cos(a)*br*ff*n*1.5,by+Math.sin(a)*br*ff*n*0.6)}g.closePath();g.fill()}
  const vein=(x,y,a,len,w,d)=>{if(len<5)return;const ex=x+Math.cos(a)*len,ey=y+Math.abs(Math.sin(a))*len*0.6;P(`M${x} ${y} L${ex} ${ey}`,null,'rgba(8,4,6,0.95)',w);if(d>0){vein(ex,ey,a-0.35-R()*0.3,len*0.72,w*0.7,d-1);vein(ex,ey,a+0.35+R()*0.3,len*0.72,w*0.7,d-1)}};
  for(let k=0;k<11;k++)vein(320,200,0.15+k/10*(Math.PI-0.3),20+f*90,3.4,4);
  // eyes open in the dark
  for(const[x,y,r,o]of[[180,226,8,0],[230,250,6,0.4],[452,232,9,0.8],[400,262,6,1.2],[270,286,7,0.6],[520,270,8,1.0],[140,300,7,1.4],[360,300,6,0.2]]){const op=ez((t-6-o)/0.8)*((t+o*3)%4<0.12?0.1:1);if(op>0)K.slitEye(x,y,r,op)}
  // the maw rises out of it
  if(m>0){g.save();g.beginPath();g.rect(0,0,640,236+m*120);g.clip();K.maw(320,236-m*70,0.25+m*0.95,0.4+0.4*Math.sin(t*0.9),t);g.restore()}
}
if(on('front'))K.frame({x0:80,x1:560,ys:150,yt:12,seed:440,pal:'horror'});
}
/* 4. she stands on the last green rise with the elk beside her; the land ahead is sick, but far off the light comes up */
function pro4(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KO(g),{TAU,INK,SKIN,R,P,C,E,spiral,leaf,blossom}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
const roadC=f=>{const y=364-f*164,x=320+Math.sin(f*7.5)*(1-f)*60;return[x,y,(1-f)*52+2]};
const roadPath=()=>{g.beginPath();for(let i=0;i<=40;i++){const[x,y,w]=roadC(i/40);i?g.lineTo(x-w,y):g.moveTo(x-w,y)}for(let i=40;i>=0;i--){const[x,y,w]=roadC(i/40);g.lineTo(x+w,y)}g.closePath()};
if(on('back')){K.landscape({seed:4,sy:200,trees:false});
  // the sickness on the land: the colour half gone, black rot in pools and veins, grey bare ground with dead trees; a little green left
  g.save();g.globalCompositeOperation='saturation';g.fillStyle='rgba(128,128,128,0.5)';g.fillRect(0,214,640,150);g.globalCompositeOperation='multiply';const dk=g.createLinearGradient(0,200,0,364);dk.addColorStop(0,'rgba(90,80,96,0.75)');dk.addColorStop(1,'rgba(70,60,70,0.55)');g.fillStyle=dk;g.fillRect(0,200,640,164);g.restore();
  // the sick land: bare earth where the grass has died, with cracks in it
  K.st.s=44;const bare=[[96,262,46],[176,300,40],[226,236,30],[420,240,34],[478,292,48],[560,258,40],[140,336,34],[520,338,40],[372,276,24]];
  for(const[x,y,rx]of bare){g.beginPath();for(let k=0;k<=28;k++){const a=k/28*TAU,n=1+0.18*Math.sin(a*5+x)+0.08*Math.sin(a*11+y);g.lineTo(x+Math.cos(a)*rx*n,y+Math.sin(a)*rx*0.32*n)}g.closePath();g.fillStyle='#6e6152';g.fill();g.strokeStyle='rgba(40,30,24,0.8)';g.lineWidth=1;g.stroke();
    g.save();g.clip();K.pattern('chevrons',y-rx*0.4,'rgba(50,38,30,0.35)',x-rx-4,x+rx+4,y+rx*0.4);g.restore();
    for(let k=0;k<3;k++){const a=R()*Math.PI,l=rx*0.6;P(`M${x} ${y} l${Math.cos(a)*l*0.5} ${Math.sin(a)*l*0.12} l${Math.cos(a+0.6)*l*0.4} ${Math.sin(a+0.6)*l*0.1}`,null,'rgba(30,20,16,0.7)',0.9)}
    for(let k=0;k<6;k++){const lx=x+(R()-0.5)*rx*1.6,ly=y+(R()-0.5)*rx*0.5;leaf(lx,ly,4,R()*TAU,R()<0.5?'#8a5a2a':'#6a4a2a',false)}}
  // dead trees: black, twisted, no leaves, the branches clawing up
  const dead=(x,gy,h,sd)=>{K.st.s=sd;P(`M${x-h*0.06} ${gy} C${x-h*0.03} ${gy-h*0.4} ${x-h*0.08} ${gy-h*0.7} ${x-h*0.02} ${gy-h} L${x+h*0.02} ${gy-h} C${x+h*0.05} ${gy-h*0.6} ${x+h*0.03} ${gy-h*0.3} ${x+h*0.07} ${gy} Z`,'#1c1418',INK,0.8);
    const br=(x0,y0,a,len,w,d)=>{const bend=(R()-0.5)*0.7,ex=x0+Math.cos(a)*len,ey=y0+Math.sin(a)*len,mx=x0+Math.cos(a+bend)*len*0.55,my=y0+Math.sin(a+bend)*len*0.55;P(`M${x0} ${y0} Q${mx} ${my} ${ex} ${ey}`,null,'#1c1418',w);if(d>0&&len>3){br(ex,ey,a-0.5-R()*0.3,len*0.66,w*0.66,d-1);br(ex,ey,a+0.4+R()*0.3,len*0.66,w*0.66,d-1)}else spiral(ex,ey,1.6,1.2,'#1c1418',0.6,R()<0.5?1:-1)};
    for(const[f,a]of[[1,-1.57],[0.82,-2.3],[0.7,-0.8],[0.9,-1.2],[0.6,-2.0]])br(x,gy-h*f,a+(R()-0.5)*0.3,h*0.34,Math.max(1,h*0.04),3);
    for(const d of[-1,1])P(`M${x+d*h*0.04} ${gy} q${d*h*0.08} ${2} ${d*h*0.14} ${5}`,null,'#1c1418',Math.max(1,h*0.03))};
  for(const[x,gy,h,sd]of[[100,262,74,1],[150,252,50,2],[214,240,36,3],[64,300,96,4],[430,244,40,5],[500,296,82,6],[568,262,62,7],[606,312,98,8],[236,304,58,9]])dead(x,gy,h,sd);
  K.otree(130,352,118,72,'leaves','#3f7f30','rgba(170,220,110,0.55)',{lean:0.05});
  // the old road to the light
  roadPath();g.fillStyle='#a89c80';g.fill();g.strokeStyle=INK;g.lineWidth=1.2;g.stroke();g.save();roadPath();g.clip();K.pattern('dots',196,'rgba(80,70,50,0.35)');g.restore()}
if(on('live')){const f=ez((t-1.5)/8);
  // the sun coming up under the cloud
  K.orays(320,200,16,380,t*0.05,'rgba(255,236,170,0.26)',true);
  g.save();g.globalCompositeOperation='screen';const gs=g.createRadialGradient(320,200,0,320,200,110);gs.addColorStop(0,`rgba(255,230,150,${0.35+0.15*Math.sin(t)})`);gs.addColorStop(1,'rgba(255,230,150,0)');g.fillStyle=gs;g.fillRect(200,90,240,220);g.restore();
  // green comes back along the road as the ribbon shines: grass, then flowers, step by step toward the light
  const n=Math.floor(f*70);K.st.s=3;for(let i=0;i<n;i++){const ff=i/70*0.9,[rx,ry,rw]=roadC(ff),side=i%2?1:-1,x=rx+side*(rw+4+R()*12*(1-ff)),y=ry+(R()-0.5)*4;
    leaf(x,y,6-ff*3,-1.57+(R()-0.5),'#5a9a3a');if(i%3==0)blossom(x+2,y-3,2.4-ff*1.2,i%2?'#ffffff':'#f2a8ba','#e0b23a')}
  // eyes in the dark wood, watching her
  for(const[x,y,r,o]of[[226,246,3.4,0],[422,256,4,1.3],[512,262,5,0.6],[586,236,4,1.8],[560,290,4.4,2.7],[452,226,3.4,3.3],[612,272,3.6,0.9]]){const ph=(t+o*1.7)%5,op=ph<0.15?Math.abs(ph-0.075)/0.075:1;g.save();g.globalCompositeOperation='screen';const ge=g.createRadialGradient(x,y,0,x,y,r*3);ge.addColorStop(0,'rgba(240,200,40,0.35)');ge.addColorStop(1,'rgba(240,200,40,0)');g.fillStyle=ge;g.fillRect(x-r*3,y-r*3,r*6,r*6);g.restore();K.slitEye(x-r*1.4,y,r,op);K.slitEye(x+r*1.4,y,r,op)}
  K.st.s=66;for(let i=0;i<12;i++){const x=((R()*700+t*(18+R()*10))%700)-30,y=200+R()*150+Math.sin(t*1.3+i)*6;g.save();g.translate(x,y);g.rotate(t*1.5+i);leaf(-3,0,6,0,i%2?'#8a5a2a':'#6a4a2a',false);g.restore()}
  // the elk on the rise beside her, side on, dark against the dawn, the light along his edge
  g.save();g.translate(452,338);g.scale(-1,1);
  const DK='#2a1c14',rim='rgba(255,226,150,0.45)';
  const lg=(d,w)=>{P(d,null,INK,w+1.4);P(d,null,DK,w)};
  lg('M-46 -52 C-50 -40 -54 -30 -52 -24 L-46 0',6);lg('M36 -50 L38 -24 L40 0',5);
  const body='M-60 -64 C-62 -80 -52 -88 -32 -88 C-4 -90 18 -94 36 -100 C50 -102 60 -94 62 -80 C64 -64 58 -52 48 -48 C22 -44 -18 -44 -40 -46 C-54 -48 -60 -56 -60 -64 Z';
  P(body,DK,INK,1.2);
  lg('M-38 -50 C-42 -38 -46 -28 -44 -22 L-38 0',7);lg('M46 -50 L47 -24 L48 0',6);
  for(const[x]of[[-46],[40],[-38],[48]])P(`M${x-3} 0 L${x+3} 0 L${x+2} 3 L${x-3} 3 Z`,'#120a06');
  P('M38 -98 C50 -112 60 -124 72 -130 L86 -120 C78 -108 66 -86 58 -62 Z',DK,INK,1.1);
  P('M46 -60 C42 -68 40 -76 44 -84',null,DK,8);
  P('M70 -134 C80 -140 92 -136 104 -120 C110 -112 108 -104 100 -104 C92 -106 82 -112 72 -118 Z',DK,INK,1.1);E(100,-108,1.6,1.2,0,'#000');
  P('M76 -132 L66 -146 L80 -136 Z',DK,INK,0.8);
  // antlers: two beams sweeping back and up, tines forward
  for(const[ox,sc]of[[0,1],[6,0.86]]){const bx=78+ox,by=-136;const beam=f2=>[bx-f2*46*sc+Math.sin(f2*3)*6,by-f2*64*sc];
    g.beginPath();for(let i=0;i<=20;i++){const[px,py]=beam(i/20);i?g.lineTo(px,py):g.moveTo(px,py)}g.strokeStyle=INK;g.lineWidth=6*sc;g.lineCap='round';g.stroke();g.strokeStyle=DK;g.lineWidth=4.4*sc;g.stroke();
    for(const[f2,l]of[[0.15,16],[0.38,20],[0.6,18],[0.8,15],[1,12]]){const[px,py]=beam(f2),ex=px+l*0.55,ey=py-l*0.85;P(`M${px} ${py} Q${px+l*0.15} ${py-l*0.6} ${ex} ${ey}`,null,INK,4.4*sc);P(`M${px} ${py} Q${px+l*0.15} ${py-l*0.6} ${ex} ${ey}`,null,DK,2.8*sc)}}
  // rim light on the side facing the sun (his front, which is to our left after the flip)
  g.globalCompositeOperation='screen';P('M36 -100 C50 -102 60 -94 62 -80 C64 -64 58 -52 48 -48',null,rim,1.6);P('M86 -120 C78 -108 66 -86 58 -62',null,rim,1.4);P('M104 -120 C110 -112 108 -104 100 -104',null,rim,1.4);
  g.restore();
  // Brigid standing on the rise, from behind, the ribbon held up
  const hand=[300,146+Math.sin(t*1.4)*2];
  g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(hand[0],hand[1],0,hand[0],hand[1],120);gl.addColorStop(0,`rgba(200,255,210,${0.55+0.2*Math.sin(t*2)})`);gl.addColorStop(1,'rgba(200,255,210,0)');g.fillStyle=gl;g.fillRect(hand[0]-120,hand[1]-120,240,240);g.restore();
  K.orays(hand[0],hand[1],14,120+f*80,-t*0.07,'rgba(210,255,215,0.22)',false);
  K.greenQueenBack(262,336,1.02,{t,wind:-0.5-0.2*Math.sin(t*1.2),arm:hand});
  const pts=[];for(let k=0;k<30;k++)pts.push([hand[0]+k*3+Math.sin(t*3+k*0.4)*k*0.5,hand[1]-k*0.6+Math.sin(t*2.4+k*0.3)*k*0.9]);K.silk(pts,t,1.6);
  K.st.s=8;for(let i=0;i<16;i++){const ff=((t*0.1+R())%1),a=R()*TAU,x=hand[0]+Math.cos(a)*ff*220,y=hand[1]+Math.sin(a)*ff*150;g.save();g.globalAlpha=1-ff;g.translate(x,y);g.rotate(t+i);E(0,0,2.4,1.3,0,i%3?'#f4c8d6':'#ffffff');g.restore()}}
if(on('front')){K.band(K.curve(336,5,1.1,0.02),'#4f8434','leaves','rgba(170,220,110,0.5)');K.blades(60,372,30,['#3f7a2a','#4f8a30','#2f6a24']);K.frame({x0:80,x1:560,ys:150,yt:12,seed:470,pal:'day'})}
}
/* ====== Chapter III, Never again ====== */
function K3(g){const K=KO(g);const{TAU,INK,SKIN,R,P,C,E,spiral,leaf}=K;
const SNOW=['#e8eef0','#dfe7ea','#d4dde2','#c8d2d8'];
const winterSky=(sx,sy)=>{K.sky(sx,sy,['#5a6a7a','#6a7a88','#7e8c98','#95a2aa','#adb8bc','#c4cccc','#d6dad4']);for(const[rr,a]of[[60,0.12],[40,0.2]])C(sx,sy,rr,`rgba(255,250,235,${a})`);C(sx,sy,22,'#f2efe4',INK,1);K.tri(sx,sy,12,'#c8c2b0',1.2)};
const snowBands=(y0,seed)=>{[[0,5,'#e8eef0','dots','rgba(150,170,190,0.45)'],[22,6,'#dfe7ea','waves','rgba(140,160,180,0.4)'],[50,7,'#d4dde2','scales','rgba(130,150,170,0.4)'],[84,6,'#e4eaec','loops','rgba(140,160,180,0.4)'],[118,5,'#d8e0e4','chevrons','rgba(130,150,170,0.4)']].forEach(([dy,a,f,p,pc],i)=>K.band(K.curve(y0+dy,a,i*1.9+seed,0.013),f,p,pc))};
/* a bare winter tree, black, with lace branches and a little snow on them */
const bare=(x,gy,h,sd,col='#2a2428')=>{K.st.s=sd;P(`M${x-h*0.05} ${gy} C${x-h*0.03} ${gy-h*0.4} ${x-h*0.06} ${gy-h*0.7} ${x-h*0.02} ${gy-h} L${x+h*0.02} ${gy-h} C${x+h*0.05} ${gy-h*0.6} ${x+h*0.03} ${gy-h*0.3} ${x+h*0.06} ${gy} Z`,col,INK,0.8);
  const br=(x0,y0,a,len,w,d)=>{const bend=(R()-0.5)*0.6,ex=x0+Math.cos(a)*len,ey=y0+Math.sin(a)*len,mx=x0+Math.cos(a+bend)*len*0.55,my=y0+Math.sin(a+bend)*len*0.55;P(`M${x0} ${y0} Q${mx} ${my} ${ex} ${ey}`,null,col,w);
    if(w>1.2)P(`M${x0} ${y0-w*0.4} Q${mx} ${my-w*0.5} ${ex} ${ey-w*0.4}`,null,'rgba(245,248,250,0.85)',w*0.45);if(d>0&&len>3){br(ex,ey,a-0.45-R()*0.3,len*0.68,w*0.66,d-1);br(ex,ey,a+0.4+R()*0.3,len*0.68,w*0.66,d-1)}};
  for(const[f,a]of[[1,-1.57],[0.82,-2.25],[0.7,-0.85],[0.9,-1.2],[0.6,-1.95]])br(x,gy-h*f,a+(R()-0.5)*0.3,h*0.36,Math.max(1,h*0.045),4)};
/* a Celtic cross: the ring, the knotwork shaft, a boss with a spiral */
const cross=(x,gy,h,stone='#8a9096')=>{const w=h*0.13,arm=h*0.3,cy=gy-h*0.72,rr=h*0.2,dark='#5e6468';
  P(`M${x-w*1.5} ${gy} L${x+w*1.5} ${gy} L${x+w*1.2} ${gy-h*0.1} L${x-w*1.2} ${gy-h*0.1} Z`,dark,INK,1);
  C(x,cy,rr,null,INK,w*0.5+2.4);C(x,cy,rr,null,stone,w*0.5);
  P(`M${x-w/2} ${gy-h*0.1} L${x-w/2} ${cy+w/2} L${x-arm} ${cy+w/2} L${x-arm} ${cy-w/2} L${x-w/2} ${cy-w/2} L${x-w/2} ${gy-h} L${x+w/2} ${gy-h} L${x+w/2} ${cy-w/2} L${x+arm} ${cy-w/2} L${x+arm} ${cy+w/2} L${x+w/2} ${cy+w/2} L${x+w/2} ${gy-h*0.1} Z`,stone,INK,1.2);
  C(x,cy,w*0.42,dark,INK,0.8);spiral(x,cy,w*0.34,1.6,'#c8ccd0',0.9);
  g.save();g.beginPath();g.rect(x-w/2+1.5,cy+w/2+2,w-3,gy-h*0.1-cy-w/2-4);g.clip();K.pattern('loops',cy+w/2,'rgba(40,44,48,0.55)',x-w,x+w,gy);g.restore();
  P(`M${x-arm} ${cy-w/2-1} L${x+arm} ${cy-w/2-1} M${x-w/2} ${gy-h-1} L${x+w/2} ${gy-h-1}`,null,'rgba(250,252,255,0.9)',2.2)};
const candle=(x,y,s,t,out=0)=>{P(`M${x-3*s} ${y} L${x-3*s} ${y-12*s} L${x+3*s} ${y-12*s} L${x+3*s} ${y} Z`,'#f2ead0',INK,0.8);P(`M${x} ${y-12*s} L${x} ${y-14*s}`,null,INK,1);
  if(out>=1){g.strokeStyle='rgba(200,200,210,0.6)';g.lineWidth=1;g.beginPath();g.moveTo(x,y-15*s);g.bezierCurveTo(x+4,y-22*s,x-4,y-28*s,x+2,y-36*s);g.stroke();return}
  const f=Math.sin(t*9+x)*0.6*s,fl=(1-out);g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,y-17*s,0,x,y-17*s,26*s);gl.addColorStop(0,`rgba(255,200,110,${0.55*fl})`);gl.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=gl;g.fillRect(x-28*s,y-44*s,56*s,56*s);g.restore();
  P(`M${x} ${y-14*s} C${x-3.6*s} ${y-17*s} ${x-1.6*s+f} ${y-22*s} ${x+f} ${y-25*s*fl-14*s*(1-fl)} C${x+1.6*s+f} ${y-22*s} ${x+3.6*s} ${y-17*s} ${x} ${y-14*s} Z`,'#f6b83a',INK,0.6);P(`M${x} ${y-15*s} C${x-1.4*s} ${y-17*s} ${x+f*0.5} ${y-20*s} ${x+f*0.5} ${y-21*s} C${x+1.4*s} ${y-18*s} ${x+1.4*s} ${y-16*s} ${x} ${y-15*s} Z`,'#fff4c0')};
const snowfall=(t,n=70,seed=3,box=[0,0,640,364])=>{K.st.s=seed;for(let i=0;i<n;i++){const sp=10+R()*16,x0=box[0]+R()*box[2],y=((R()*box[3]+t*sp)%box[3])+box[1],x=x0+Math.sin(t*0.8+i)*8,r=0.8+R()*1.6;C(x,y,r,'rgba(255,255,255,0.9)')}};
/* the king kneeling, from behind: the red cloak spread on the snow, his head bowed */
const kingKneel=(x,gy,s,t)=>{g.save();g.translate(x,gy);g.scale(s,s);const fl=Math.sin(t*1.4)*2;
  E(0,2,50,6,0,'rgba(60,70,90,0.25)');
  g.save();g.scale(1+fl*0.012,1);sprite(g,'kkneel',-66,-116,66,8,(K,o)=>{const{P,C,LG,inside,plait,triskele}=K,d='M-12 -84 C-26 -64 -40 -34 -56 -2 C-30 6 30 6 54 -2 C40 -32 26 -64 12 -84 C6 -88 -6 -88 -12 -84 Z';P(d,LG(-50,0,50,0,[0,'#a02c2c'],[0.4,'#7f1f24'],[0.75,'#561118'],[1,'#a8564a']),INK,1.3);
    inside(d,()=>{for(let k=0;k<13;k++){const u=-0.92+k*0.153;P(`M${u*11} -84 C${u*24} -60 ${u*42} -28 ${u*55} 4`,null,k%2?'rgba(25,2,6,0.65)':'rgba(240,120,96,0.22)',k%2?0.9:4)}for(const[y,n,w]of[[-54,2,20],[-36,3,44],[-20,4,66]])for(let k=0;k<n;k++)triskele(((k+0.5)/n-0.5)*w,y,2.2,'#dca63c',0.65,k+n);P('M-64 -12 Q0 2 64 -12 L64 2 Q0 14 -64 2 Z','#22403a');plait(u=>[-58+116*u,-6+Math.sin(u*Math.PI)*7],30,3.4,1.9,'#f8da82',GOLD2,'#0e211d');for(const y of[-13,1])P(`M-64 ${y} Q0 ${y+14} 64 ${y}`,null,'#f0c75c',1.5)});P(d,null,INK,1.3);
    o.translate(0,42);FIG.collar(K,o);o.translate(0,6);FIG.kingHead(K,o,0,false)});g.restore();
  // snow settling on his shoulders
  for(const q of[-1,1])P(`M${q*17.4} -80 C${q*15} -83.6 ${q*13} -85 ${q*10.6} -85.6`,null,'rgba(250,252,255,0.92)',2.2);
  g.restore()};
const crownDown=(x,y,s)=>{g.save();g.translate(x,y);g.scale(s,s);E(0,2,13,3,0,'rgba(60,70,90,0.25)');P('M-11 0 L-11 -6 L-7 -3 L-4 -10 L-1 -4 L2 -10 L5 -3 L8 -8 L11 -6 L11 0 Z','#d9b04a',INK,0.9);E(0,0,11,2.6,0,'#b8902e',INK,0.7);C(2,-10,1.4,'#c83030');g.restore()};
const mourner=(x,y,s,ph)=>{g.save();g.translate(x,y);g.scale(s,s);E(0,1,7,1.6,0,'rgba(60,70,90,0.25)');P('M-6 0 C-7 -14 -5 -26 -2 -32 C0 -35 3 -34 4 -30 C6 -20 7 -10 7 0 Z','#2a2a34',INK,0.8);E(1,-34,3.6,4,0,'#2a2a34',INK,0.7);const st=Math.sin(ph)*2;P(`M-2 0 L${-2-st} 3 M3 0 L${3+st} 3`,null,INK,1.4);g.restore()};
return Object.assign({},K,{winterSky,snowBands,bare,cross,candle,snowfall,kingKneel,crownDown,mourner})}

/* i. His mother died at winter's end. */
function ch3Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K3(g),{TAU,INK,R,P,C,E}=K;
if(on('back')){K.winterSky(470,150);K.snowBands(214,2);
  for(const[x,gy,h,sd]of[[90,236,96,1],[150,230,64,2],[540,232,88,3],[600,240,104,4],[470,226,52,5]])K.bare(x,gy,h,sd);
  // the old graves in their rows
  for(const[x,y,h]of[[196,262,26],[236,256,22],[400,258,24],[444,264,28],[488,272,22],[160,286,30]])K.cross(x,y,h,'#9aa0a4');
  // the fresh grave, the dark earth heaped, the new cross and the candles
  P('M262 312 C272 296 368 296 380 312 C366 318 276 318 262 312 Z','#4a3a30',INK,1);P('M270 306 C290 300 350 300 372 306',null,'rgba(245,248,250,0.8)',2);
  K.cross(320,306,92,'#8a9096')}
if(on('live')){K.candle(292,318,1,t);K.candle(350,318,1,t);
  // the mourners going away down the hill, one by one, smaller
  for(let i=0;i<4;i++){const f=Math.min(1,Math.max(0,(t-i*0.8)/12)),x=380+f*170+i*14,y=300-f*56+i*4,s=1-f*0.5;g.save();g.globalAlpha=1-f*0.6;K.mourner(x,y,s,t*3+i);g.restore()}
  K.snowfall(t,80,3)}
if(on('front')){K.blades(40,370,22,['#a8b4b8','#c4ced2','#90a0a6']);K.frame({x0:80,x1:560,ys:150,yt:12,seed:510,pal:'grey'})}
}
/* ii. My king knelt in the snow, and knew that he would die like her, as all the living go. */
function ch3Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K3(g),{TAU,INK,SKIN,R,P,C,E}=K;
if(on('back')){K.winterSky(520,130);K.snowBands(232,5);
  for(const[x,gy,h,sd]of[[110,250,120,6],[560,246,110,7]])K.bare(x,gy,h,sd);
  P('M190 330 C206 304 330 302 350 330 C330 338 210 338 190 330 Z','#4a3a30',INK,1);P('M200 322 C226 314 316 314 342 322',null,'rgba(245,248,250,0.8)',2.4);
  K.cross(270,322,160,'#8a9096')}
if(on('live')){K.candle(222,336,1.3,t);K.candle(318,336,1.3,t);
  K.kingKneel(270,356,1.05,t);K.crownDown(338,352,1.1);
  // his breath in the cold
  for(let i=0;i<3;i++){const f=((t*0.35+i/3)%1);g.save();g.globalAlpha=(1-f)*0.6;E(270-f*8,252-f*30,6+f*12,4+f*6,0,'rgba(250,252,255,1)');g.restore()}
  // Brigid behind him, in white; her hand out, not quite touching
  K.queenBack(452,358,0.92,{hand:[414,262+Math.sin(t*0.8)*2],t:t*0.6,flow:-0.2});
  K.snowfall(t,90,7)}
if(on('front')){K.blades(40,370,22,['#a8b4b8','#c4ced2','#90a0a6']);K.frame({x0:80,x1:560,ys:150,yt:12,seed:520,pal:'grey'})}
}
/* the eye that opens in the dark: lids in bands of red and gold, thorn-lashes, spiral corners, a gold iris in rings, a slit */
function bigEye(K,g,x,y,r,open,t){const{TAU,INK,P,C,E,spiral}=K;if(open<=0.01)return;
  const lid=(k,o)=>{g.beginPath();g.moveTo(x-r*k,y);g.bezierCurveTo(x-r*k*0.5,y-r*0.78*k*o,x+r*k*0.5,y-r*0.78*k*o,x+r*k,y);g.bezierCurveTo(x+r*k*0.5,y+r*0.62*k*o,x-r*k*0.5,y+r*0.62*k*o,x-r*k,y);g.closePath()};
  g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,y,0,x,y,r*2.6);gl.addColorStop(0,`rgba(220,60,30,${0.4*open})`);gl.addColorStop(1,'rgba(220,60,30,0)');g.fillStyle=gl;g.fillRect(x-r*3,y-r*3,r*6,r*6);g.restore();
  // the outer lids: a band of dark red, beaded with gold, and a band of black thorns
  lid(1.5,Math.max(0.25,open));g.fillStyle='#1a080c';g.fill();g.strokeStyle=INK;g.lineWidth=1.4;g.stroke();
  lid(1.32,Math.max(0.22,open));g.fillStyle='#6a1018';g.fill();
  const bead=(k,o,n,rad,col)=>{for(let i=0;i<=n;i++){const f=i/n,u=1-f;for(const sg of[-1,1]){const cy=sg<0?-r*0.78*k*o:r*0.62*k*o;const bx=u*u*u*(x-r*k)+3*u*u*f*(x-r*k*0.5)+3*u*f*f*(x+r*k*0.5)+f*f*f*(x+r*k),by=y+3*u*u*f*cy+3*u*f*f*cy;C(bx,by,rad,col)}}};
  bead(1.22,Math.max(0.2,open),22,r*0.035,'#e0b84a');
  // thorn-lashes on the upper lid, curving up and out
  for(let i=1;i<14;i++){const f=i/14,u=1-f,k=1.5,o=Math.max(0.25,open),cy=-r*0.78*k*o,bx=u*u*u*(x-r*k)+3*u*u*f*(x-r*k*0.5)+3*u*f*f*(x+r*k*0.5)+f*f*f*(x+r*k),by=y+3*u*u*f*cy+3*u*f*f*cy;
    const a=-Math.PI/2+(f-0.5)*1.6,l=r*(0.22+0.14*Math.sin(f*Math.PI));P(`M${bx-3} ${by} Q${bx+Math.cos(a)*l*0.5-2} ${by+Math.sin(a)*l*0.6} ${bx+Math.cos(a+0.25)*l} ${by+Math.sin(a+0.25)*l} Q${bx+Math.cos(a)*l*0.4+2} ${by+Math.sin(a)*l*0.5} ${bx+3} ${by} Z`,'#120608',INK,0.6)}
  // spirals at the corners
  spiral(x-r*1.62,y,r*0.2,1.8,'#e0b84a',1.6,-1,0);spiral(x+r*1.62,y,r*0.2,1.8,'#e0b84a',1.6,1,Math.PI);
  // the eye itself
  lid(1.0,open);g.save();g.clip();const ir=g.createRadialGradient(x,y,0,x,y,r*0.9);ir.addColorStop(0,'#fff2a0');ir.addColorStop(0.45,'#f0c020');ir.addColorStop(0.85,'#c06a10');ir.addColorStop(1,'#5a1a08');g.fillStyle='#2a0a06';g.fillRect(x-r*1.1,y-r,r*2.2,r*2);
  C(x,y,r*0.86,ir);for(let k=1;k<5;k++)C(x,y,r*0.86*k/5,null,'rgba(120,50,10,0.45)',1);
  for(let k=0;k<24;k++){const a=k/24*TAU+t*0.05;P(`M${x+Math.cos(a)*r*0.3} ${y+Math.sin(a)*r*0.3} L${x+Math.cos(a)*r*0.82} ${y+Math.sin(a)*r*0.82}`,null,'rgba(150,70,10,0.35)',0.8)}
  K.tri(x,y,r*0.42,'rgba(130,40,10,0.45)',1.2);
  const pw=r*(0.1+0.05*Math.sin(t*0.7));P(`M${x} ${y-r*0.8} C${x-pw} ${y-r*0.3} ${x-pw} ${y+r*0.3} ${x} ${y+r*0.8} C${x+pw} ${y+r*0.3} ${x+pw} ${y-r*0.3} ${x} ${y-r*0.8} Z`,'#0a0204');
  E(x-r*0.32,y-r*0.3,r*0.12,r*0.07,-0.5,'rgba(255,255,240,0.85)');g.restore();
  lid(1.0,open);g.strokeStyle=INK;g.lineWidth=2;g.stroke()}
/* iii. He swore he'd never die like that, and something heard, below. */
function ch3Page3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K3(g),{TAU,INK,SKIN,R,P,C,E,spiral}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
const KX=270,KY=356;
if(on('back')){K.winterSky(520,130);K.snowBands(232,5);
  for(const[x,gy,h,sd]of[[110,250,120,6],[560,246,110,7]])K.bare(x,gy,h,sd);
  P('M190 330 C206 304 330 302 350 330 C330 338 210 338 190 330 Z','#4a3a30',INK,1);P('M200 322 C226 314 316 314 342 322',null,'rgba(245,248,250,0.8)',2.4);
  K.cross(270,322,160,'#8a9096')}
if(on('live')){const rot=ez((t-0.6)/8),dark=ez((t-2)/7),op=ez((t-7.5)/3.5);
  // the dark gathers on the left, away from her
  g.save();const dg=g.createLinearGradient(0,0,KX+60,0);dg.addColorStop(0,`rgba(10,6,10,${0.96*dark})`);dg.addColorStop(0.55,`rgba(10,6,10,${0.8*dark})`);dg.addColorStop(1,'rgba(10,6,10,0)');g.fillStyle=dg;g.fillRect(0,0,KX+60,364);g.restore();
  // the snow blackens round where he kneels, and the rot creeps off to the left in fine veins
  K.st.s=77;const blots=[[KX-10,348,0,40],[KX-50,340,0.12,30],[KX-90,350,0.25,34],[KX-128,334,0.38,28],[KX-160,346,0.5,36],[KX-196,326,0.62,26],[KX-224,342,0.75,30],[KX-150,304,0.7,20],[KX-100,316,0.45,18]];
  for(const[bx,by,d,br]of blots){const ff=Math.max(0,Math.min(1,(rot-d)/0.3));if(ff<=0)continue;g.fillStyle='rgba(12,6,10,0.92)';g.beginPath();for(let i=0;i<=30;i++){const a=i/30*TAU,n=1+0.28*Math.sin(a*6+bx)+0.12*Math.sin(a*13+by);g.lineTo(bx+Math.cos(a)*br*ff*n*1.5,by+Math.sin(a)*br*ff*n*0.32)}g.fill();
    for(let k=0;k<5;k++){const a=Math.PI*(0.65+R()*0.7),l=br*ff*(1.2+R());const ex=bx+Math.cos(a)*l*1.4,ey=by+Math.sin(a)*l*0.3;P(`M${bx} ${by} Q${(bx+ex)/2+(R()-0.5)*8} ${(by+ey)/2} ${ex} ${ey}`,null,'rgba(12,6,10,0.85)',1.1);if(R()<0.5)P(`M${ex} ${ey} l${-6-R()*6} ${(R()-0.5)*3}`,null,'rgba(12,6,10,0.8)',0.8)}}
  // the snow on the bare tree goes grey, then the tree is only a shadow
  // the candles: the one on the dark side goes out
  K.candle(222,336,1.3,t,t>5.5?1:0);K.candle(318,336,1.3,t);
  K.kingKneel(KX,KY,1.05,t);K.crownDown(338,352,1.1);
  for(let i=0;i<3;i++){const f=((t*0.35+i/3)%1);g.save();g.globalAlpha=(1-f)*0.6*(1-dark*0.6);E(270-f*8,252-f*30,6+f*12,4+f*6,0,'rgba(250,252,255,1)');g.restore()}
  K.queenBack(452,358,0.92,{hand:[414,262+Math.sin(t*0.8)*2],t:t*0.6,flow:-0.2});
  // out of the dark on the left, an eye opens
  bigEye(K,g,170,182,30,op,t);
  K.snowfall(t,90,7)}
if(on('front')){K.blades(40,370,22,['#a8b4b8','#c4ced2','#90a0a6']);K.frame({x0:80,x1:560,ys:150,yt:12,seed:530,pal:'grey'})}
}
/* ====== Chapter IV, The cup ====== */
function K4(g){const K=K3(g);const{TAU,INK,SKIN,R,P,C,E,spiral,leaf,blossom}=K;
/* the hall at night: the woven wall, an arched window with the moon, a floor of moss */
const hallNight=(seed,moon=1,dawn=0)=>{K.st.s=seed;
  wickerWall(K,g,dawn?'#b09a92':'#625a80');K.st.s=seed+3;
  const WX0=440,WX1=548,WYs=150,WYt=50;
  K.archPath(g,WX0,WX1,WYs,WYt);g.lineTo(WX1,240);g.lineTo(WX0,240);g.closePath();g.save();g.clip();
  const gr=g.createLinearGradient(0,WYt,0,240);
  if(dawn){gr.addColorStop(0,'#8a9ab0');gr.addColorStop(0.6,'#e0b890');gr.addColorStop(1,'#f0d0a0')}else{gr.addColorStop(0,'#0a1a28');gr.addColorStop(1,'#16323a')}
  g.fillStyle=gr;g.fillRect(WX0,0,WX1-WX0,250);
  if(moon)C(510,92,14,'#f4ecc8',INK,0.8);
  // tall round trees, close together, their tops up to the top of the window
  for(let x=WX0-14;x<WX1+24;x+=24)K.crown(x+(R()-0.5)*8,74+R()*16,24+R()*6,dawn?'#24443a':'#0e2a24',dawn?'#335240':'#1c3c34','#1a2a24',242);
  for(let x=WX0-26;x<WX1+30;x+=22)K.crown(x+(R()-0.5)*8,128+R()*14,24+R()*6,dawn?'#2a4a3a':'#12302a',dawn?'#3a5a44':'#22443a','#1a2a24',242);
  for(let x=WX0-20;x<WX1+30;x+=26)K.crown(x+(R()-0.5)*8,180+R()*12,22+R()*6,dawn?'#2f5240':'#143428',dawn?'#40624a':'#244a3c','#1a2a24',242);g.restore();
  K.archPath(g,WX0,WX1,WYs,WYt);g.lineTo(WX1,240);g.lineTo(WX0,240);g.closePath();g.strokeStyle=INK;g.lineWidth=15;g.stroke();g.strokeStyle='#4a3020';g.lineWidth=12;g.stroke();g.strokeStyle='#6a4a2c';g.lineWidth=4;g.stroke();
  // light through the window, across the floor
  g.save();g.globalCompositeOperation='screen';const lg=g.createLinearGradient(500,120,300,330);lg.addColorStop(0,dawn?'rgba(255,210,150,0.32)':'rgba(190,210,255,0.24)');lg.addColorStop(1,'rgba(200,220,255,0)');g.fillStyle=lg;g.beginPath();g.moveTo(WX0+6,112);g.lineTo(WX1-6,112);g.lineTo(400,350);g.lineTo(230,350);g.closePath();g.fill();g.restore();
  P('M0 296 C200 288 440 290 640 296 L640 364 L0 364 Z',dawn?'#3a4a2c':'#24331f',INK,0.8);
  K.grass(700,298,364,0,640,dawn?undefined:['rgba(130,180,150,0.4)','rgba(4,16,12,0.5)','rgba(80,130,100,0.45)']);
  for(let i=0;i<40;i++){const x=R()*640,y=300+R()*60;P(`M${x} ${y} l${(R()-0.5)*4} ${-4-R()*5}`,null,dawn?'#5a7a40':'#3a5a30',1.2)}};
/* a chest of dark wood with a band of knots; open, its lid back */
const chest=(x,y,s,open)=>{g.save();g.translate(x,y);g.scale(s,s);
  E(0,2,40,5,0,'rgba(0,0,0,0.35)');
  if(open){P('M-34 -34 L34 -34 L30 -62 L-30 -62 Z','#3a2414',INK,1.1);K.pattern&&0;P('M-28 -58 L28 -58',null,'#c89a3a',1.4)}
  P('M-36 0 L36 0 L36 -34 L-36 -34 Z','#4a2e1a',INK,1.2);
  P('M-36 -24 L36 -24 M-36 -10 L36 -10',null,'#2a180c',1);
  for(let k=-30;k<=30;k+=10)spiral(k,-17,3.4,1.5,'#c89a3a',0.9,k%20?1:-1);
  P('M-36 -34 L36 -34',null,'#c89a3a',1.6);
  if(open){P('M-32 -34 L32 -34 L30 -30 L-30 -30 Z','#140a06')}
  g.restore()};
/* the black cup: a plain bowl on a foot, a band of red knotwork, a crack that opens */
const cup=(x,y,s,crack=0,glow=0,gold=false)=>{g.save();g.translate(x,y);g.scale(s,s);
  if(gold){P('M-7 0 L7 0 L3.4 -5 L-3.4 -5 Z','#c8962a',INK,0.8);P('M-1.8 -5 L1.8 -5 L1.8 -9 L-1.8 -9 Z','#d9b04a',INK,0.6);
    P('M-12 -21 C-12 -12 -6 -9 0 -9 C6 -9 12 -12 12 -21 Z','#e0b040',INK,1.1);E(0,-21,12,2.8,0,glow>0?'#2bff7a':'#7a5a1a',INK,0.8);
    P('M-11.4 -16.5 C-6 -14.5 6 -14.5 11.4 -16.5',null,'#8a5a10',1.2);for(let k=-9;k<=9;k+=3)C(k,-15.2,0.8,'#fff0b0');
    P('M-9 -19 C-8 -14 -5 -11 -2 -10.4',null,'rgba(255,250,220,0.8)',1.2);
    if(glow>0){g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(0,-22,0,0,-22,34);gl.addColorStop(0,`rgba(80,255,140,${0.7*glow})`);gl.addColorStop(1,'rgba(80,255,140,0)');g.fillStyle=gl;g.fillRect(-36,-56,72,72);g.restore()}
    g.restore();return}
  if(glow>0){g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(0,-10,0,0,-10,30);gl.addColorStop(0,`rgba(90,255,140,${0.5*glow})`);gl.addColorStop(1,'rgba(90,255,140,0)');g.fillStyle=gl;g.fillRect(-32,-42,64,64);g.restore()}
  P('M-6 0 L6 0 L3 -5 L-3 -5 Z','#141014',INK,0.8);P('M-1.6 -5 L1.6 -5 L1.6 -9 L-1.6 -9 Z','#141014',INK,0.6);
  P('M-11 -20 C-11 -12 -6 -9 0 -9 C6 -9 11 -12 11 -20 Z','#16121a',INK,1);E(0,-20,11,2.6,0,'#0a080c',INK,0.8);
  P('M-10.4 -16 C-6 -14 6 -14 10.4 -16',null,'#8a2228',1.6);for(let k=-8;k<=8;k+=4)C(k,-14.6,0.7,'#d9b04a');
  if(crack>0){const c=Math.min(1,crack);g.strokeStyle='#e8f0e0';g.lineWidth=0.8;g.beginPath();g.moveTo(2,-20);g.lineTo(3+c*1,-17);g.lineTo(1.5,-14.5);g.lineTo(3,-12*c-0*(1-c)-(1-c)*5);g.stroke();
    g.strokeStyle=INK;g.lineWidth=0.5;g.stroke()}
  g.restore()};
const knife=(x,y,s,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);P('M0 -1.6 L16 -0.6 L18 0 L16 0.8 L0 1.4 Z','#c8ccd0',INK,0.6);P('M-9 -1.8 L0 -1.8 L0 1.8 L-9 1.8 Z','#5a3a1e',INK,0.6);P('M0 -3 L0 3',null,'#d9b04a',1.6);g.restore()};
/* the hound lying by the hearth: a long grey shape in profile, head up or down, hackles */
const hound=(x,y,s,up=0,bristle=0)=>{g.save();g.translate(x,y);g.scale(s,s);
  E(0,2,34,4,0,'rgba(0,0,0,0.3)');
  P('M-30 0 C-34 -6 -30 -14 -18 -16 C-4 -18 10 -18 20 -14 C26 -12 28 -6 26 0 Z','#6a6a70',INK,1);
  // the tail along the floor
  P('M-30 -4 C-40 -2 -46 2 -50 0',null,INK,4);P('M-30 -4 C-40 -2 -46 2 -50 0',null,'#6a6a70',2.6);
  // forelegs stretched out
  P('M18 -2 L38 -1 M14 0 L34 1',null,INK,4);P('M18 -2 L38 -1 M14 0 L34 1',null,'#7a7a80',2.4);
  // the head: down on the paws, or raised and turned to the dark
  const hy=-12-up*12,hx=26+up*2;
  P(`M16 -14 C${hx-6} ${hy-2} ${hx} ${hy-4} ${hx+4} ${hy-2} L${hx+14} ${hy+2} C${hx+15} ${hy+4} ${hx+12} ${hy+6} ${hx+6} ${hy+6} C${hx} ${hy+7} 22 -6 18 -6 Z`,'#6a6a70',INK,1);
  P(`M${hx+1} ${hy-2} L${hx-2} ${hy-11} L${hx+5} ${hy-3} Z`,'#56565c',INK,0.8);
  C(hx+14,hy+2,1.3,'#141014');
  if(bristle>0)for(let k=0;k<9;k++){const bx=-18+k*4.4,by=-17+Math.abs(k-4)*0.2;P(`M${bx} ${by} l${-1} ${-4*bristle}`,null,INK,1.4)}
  g.restore()};
/* the faithful dog: black, spirals in its coat, a yellow eye; calm, or growling with its back up */
const dog=(x,y,s,t,calm,look=0,flip=1)=>{const sh=calm?0:Math.sin(t*40)*0.4;g.save();g.translate(x+sh,y);g.scale(s*flip,s);
  E(0,1,17,3.4,0,'rgba(0,0,0,0.3)');const c='#17151c',d='#0c0b10';
  P('M-10 -9 L-13 0 M8 -9 L11 0',null,INK,3);P('M-10 -9 L-13 0 M8 -9 L11 0',null,d,1.6);
  const wag=calm?Math.sin(t*14)*5:0;const tl=`M-14 -16 C-20 -20 ${-22+wag} -26 ${-18+wag} -28 C${-16+wag} -28 ${-15+wag} -26 ${-17+wag} -25`;P(tl,null,INK,3.2);P(tl,null,c,1.8);
  P('M-15 -13 C-16 -19 -8 -21 0 -20 C8 -20 13 -18 13 -14 C13 -9 8 -7 2 -7 C-5 -7 -12 -7 -14 -9 Z',c,INK,1.3);
  if(!calm)for(let i=0;i<9;i++){const x0=-11+i*2.6,h=2.5+1.2*Math.sin(i*1.7)+0.8*Math.sin(t*30+i);P(`M${x0} -19.5 L${x0+1} ${-19.5-h} L${x0+2} -19.5`,c,INK,0.8)}
  P('M-12 -9 L-14 0 M10 -9 L12 0',null,INK,3.4);P('M-12 -9 L-14 -1 M10 -9 L12 -1',null,c,1.8);
  {const cx=-1.5,cy=-13.6,col='#8a9ac8';E(cx,cy,5.6,4.6,0,null,col,0.45);
    for(let i=0;i<3;i++){const a=i*TAU/3-Math.PI/2,sx=cx+Math.cos(a)*2.2,sy=cy+Math.sin(a)*1.8;K.spiral(sx,sy,1.7,1.5,col,0.5,1,a+2.2)}
    for(let i=0;i<3;i++){const a=i*TAU/3-Math.PI/2+1.05;P(`M${cx} ${cy} Q${cx+Math.cos(a)*1.6} ${cy+Math.sin(a)*1.4} ${cx+Math.cos(a+0.9)*3.6} ${cy+Math.sin(a+0.9)*3}`,null,col,0.45)}}
  g.save();g.translate(10,-14);g.rotate(-look*0.35);g.translate(-10,14);
  P('M10 -16 C14 -19 19 -18 22 -15 L28 -13 C29 -11 28 -9 26 -9 L20 -9 C16 -9 12 -11 10 -13 Z',c,INK,1.2);
  if(!calm){P('M20 -11 L27 -11',null,'#b0202a',1.4);P('M20.5 -11.6 l0.7 1.4 l0.7 -1.4 l0.7 1.4 l0.7 -1.4 l0.7 1.4 l0.7 -1.4 l0.7 1.4',null,'#ffffff',0.7)}
  P('M11.6 -16.6 L10.2 -27 L16.2 -18.4 Z',c,INK,0.9);P('M14.4 -17.4 L15 -26.4 L18.6 -17.6 Z',c,INK,0.9);P('M12.4 -18.4 L11.4 -24 L14.2 -19.2 Z','#3a2a36');E(18,-15.5,1.2,0.9,0,'#ffc83a');g.restore();
  g.restore()};
/* a bed with a canopy: four carved posts, a cloth roof hung with leaves, curtains drawn back */
const canopyBed=(x,y,w,s=1)=>{g.save();g.translate(x,y);g.scale(s,s);const h=150,hw=w/2;
  E(0,4,hw+10,6,0,'rgba(0,0,0,0.35)');
  // the back posts and the canopy cloth
  for(const px of[-hw+6,hw-6]){P(`M${px-4} 0 L${px-4} ${-h} L${px+4} ${-h} L${px+4} 0 Z`,'#4a2e1a',INK,1);for(let k=1;k<6;k++)K.spiral?0:0}
  P(`M${-hw-8} ${-h} C${-hw/2} ${-h-18} ${hw/2} ${-h-18} ${hw+8} ${-h} L${hw+8} ${-h+16} C${hw/2} ${-h+4} ${-hw/2} ${-h+4} ${-hw-8} ${-h+16} Z`,'#2c5a3a',INK,1.2);
  for(let i=0;i<9;i++){const fx=-hw+i*w/8;P(`M${fx-6} ${-h+12} Q${fx} ${-h+24} ${fx+6} ${-h+12}`,'#2c5a3a',INK,0.8);leaf(fx,-h+20,6,1.6,'#3f7f30')}
  K.pattern?0:0;P(`M${-hw-6} ${-h+4} C${-hw/2} ${-h-10} ${hw/2} ${-h-10} ${hw+6} ${-h+4}`,null,'#d9b04a',1.6);K.plait(u=>[-hw-4+(w+8)*u,-h+8-Math.sin(u*Math.PI)*13],Math.round(w/10),2,1.2,GOLD1,GOLD2,'#123020');
  // the curtains, drawn back to the posts and tied
  for(const sgn of[-1,1]){const px=sgn*(hw-6);P(`M${px} ${-h+14} C${px-sgn*26} ${-h+60} ${px-sgn*12} ${-h+100} ${px} ${-h+110} C${px+sgn*6} ${-h+80} ${px+sgn*6} ${-h+40} ${px+sgn*4} ${-h+14} Z`,'#8a2f36',INK,1);for(const e of[6,11,16])P(`M${px} ${-h+16} C${px-sgn*e} ${-h+56} ${px-sgn*e*0.5} ${-h+92} ${px} ${-h+108}`,null,'rgba(40,4,12,0.55)',0.8);P(`M${px-sgn*8} ${-h+84} L${px+sgn*4} ${-h+86}`,null,'#d9b04a',2)}
  // the bed itself: a frame of dark wood, white linen, a fur at the foot
  P(`M${-hw} 0 L${hw} 0 L${hw} -24 L${-hw} -24 Z`,'#4a2e1a',INK,1.2);for(let k=-hw+14;k<hw;k+=22)K.spiral?0:0;
  P(`M${-hw+4} -24 C${-hw+4} -40 ${hw-4} -40 ${hw-4} -24 Z`,'#f2ecdc',INK,1);{const D=`M${-hw} 0 L${hw} 0 L${hw} -24 L${-hw} -24 Z`;K.plait(u=>[-hw+6+(w-12)*u,-12],Math.round(w/11),3,1.7,'#c89a5e','#a8763e','#22120a');for(const y of[-21,-3])P(`M${-hw+2} ${y} L${hw-2} ${y}`,null,'#b8864e',1);for(const px of[-hw+6,hw-6])for(let k=0;k<5;k++)K.spiral(px,-h+26+k*22,2.6,1.4,'#c8965a',0.8,k%2?1:-1)}
  P(`M${hw-46} -26 C${hw-40} -38 ${hw-8} -38 ${hw-4} -26 Z`,'#8a6a4a',INK,0.8);
  g.restore()};
/* Brigid in profile, facing right: white gown, copper hair down her back, the leaf crown; only the line of the face */
const queenSide=(x,y,s,t)=>{g.save();g.translate(x,y);g.scale(s,s);const sw=Math.sin(t*1.2)*1.5;
  E(0,1,26,4,0,'rgba(0,0,0,0.28)');
  const dc=g.createLinearGradient(0,-120,0,0);dc.addColorStop(0,'#fbf6ea');dc.addColorStop(1,'#e2d6be');
  P(`M-6 -112 C-12 -100 -12 -92 -10 -86 C-18 -56 ${-30-sw} -22 ${-34-sw} 0 C-14 4 14 4 ${26-sw*0.5} 0 C20 -26 12 -58 10 -86 C12 -94 10 -104 6 -112 C2 -117 -2 -117 -6 -112 Z`,dc,INK,1.1);
  P(`M${-33-sw} -2 C-12 2 12 2 ${25-sw*0.5} -2`,null,'#d9b04a',2);for(let k=0;k<9;k++)leaf(-30-sw+k*6.2,-5,5,-1.5,'#5a9a3a');
  P('M-9 -88 Q0 -85 9 -88',null,'#3f8f58',2);
  // the head in profile, tilted to rest on his shoulder: forehead, nose, lips, chin, no features
  g.save();g.translate(1,-124);g.rotate(0.22);
  P('M2 -9 C6 -9 9 -6 9.4 -2 C9.6 -0.6 10.8 0.2 10.6 1.2 C10.4 2 9.6 2.2 9.4 2.6 C9.8 3.2 9.6 4 9.2 4.4 C9.4 5.2 9 6.4 7.8 7.4 C6.4 8.6 4 9 2 8.6 Z',SKIN,INK,0.8);
  P('M2 -10.4 C-6 -12 -11 -6 -10.4 1 C-10 6 -6 9.6 0 9.6 C2.6 6.4 3.4 3 2.6 0.4 C4.6 -2 5.6 -5.2 5 -7.8 C4.2 -9.6 3 -10.4 2 -10.4 Z','#b4501c',INK,0.9);
  for(let k=0;k<9;k++)leaf(-8+k*2.1,-10.4+Math.abs(k-4)*0.4,7,-1.57+(k-4)*0.2,k%2?'#5a9a3a':'#3f7f30');
  g.restore();
  // the hair down her back, the ribbon in it
  P(`M-4 -128 C-12 -116 -14 -98 ${-12-sw} -70 C${-8-sw} -64 ${-2-sw} -64 ${0-sw} -70 C-2 -96 -2 -114 2 -126 Z`,'#b4501c',INK,1);
  P(`M-5 -122 C-8 -106 -8 -90 ${-7-sw} -70`,null,'#2bbf6a',1.4);
  g.restore()};
/* Brigid asleep on a bed of leaves, her back to us: the white gown, the copper hair spread out */
const sleeper=(x,y,s,t,bed=true,hang=false)=>{g.save();g.translate(x,y);g.scale(s,s);const br=Math.sin(t*1.2)*0.6;
  if(bed){P('M-70 6 C-70 -10 70 -12 76 4 C60 14 -60 14 -70 6 Z','#2c4a26',INK,1);for(let k=0;k<26;k++)leaf(-64+k*5.4,2+Math.sin(k)*3,7,-1.6+Math.sin(k*1.7)*0.6,k%2?'#3f7f30':'#2f6a2a')}
  P(`M-52 0 C-52 ${-14-br} -20 ${-22-br} 8 ${-20-br} C30 -18 50 -14 58 -4 C52 2 -40 4 -52 0 Z`,'#f4ecda',INK,1);
  P(`M-30 ${-14-br} C-10 ${-19-br} 20 -18 44 -10`,null,'rgba(150,130,100,0.5)',1);
  // her head at the left, turned away, hair spread over the leaves
  if(hang){// asleep with her head at the edge: all we see is her hair, covering her head and sliding off the bed
    const hs=Math.sin(t*0.9)*0.035;g.save();g.translate(-58,-14);g.rotate(hs);g.translate(58,14);
    E(-58,-12,9,8,0,'#b4501c',INK,0.9);
    P('M-68 -12 C-68 -20 -62 -22 -57 -21 C-51 -20 -48 -15 -48 -8 C-47 2 -46 14 -42 35 C-45 39 -50 36 -54 40 C-58 37 -64 41 -70 38 C-66 28 -64 18 -66 8 C-68 2 -68 -6 -68 -12 Z','#b4501c',INK,1);
    for(const[a,b]of[[-63,-64],[-58,-58],[-53,-50]])P(`M${a} -16 C${a-1} 0 ${b+1} 20 ${b} 34`,null,'#8a3010',0.8);
    P('M-60 -18 C-61 0 -60 18 -61 30',null,'rgba(245,150,80,0.55)',0.9);
    // the green ribbon, tied round the hair where it falls over the edge, its two ends hanging
    P('M-67.6 6 C-62 8 -54 8 -46.8 5',null,INK,3.4);P('M-67.6 6 C-62 8 -54 8 -46.8 5',null,'#2bbf6a',2.2);
    E(-56,7.4,2.4,2,0,'#2bbf6a',INK,0.7);
    P('M-57 9 C-58 14 -60 18 -59 23 M-55 9 C-54 14 -53 17 -54.4 22',null,INK,2.4);P('M-57 9 C-58 14 -60 18 -59 23 M-55 9 C-54 14 -53 17 -54.4 22',null,'#2bbf6a',1.3);g.restore()}
  else{E(-58,-12,9,8,0,'#b4501c',INK,0.9);P('M-50 -16 C-40 -22 -26 -20 -18 -12 C-30 -10 -42 -8 -50 -8 Z','#b4501c',INK,0.8);
  P('M-64 -6 C-74 -2 -80 6 -84 4 M-60 -4 C-68 2 -70 8 -76 8',null,'#b4501c',2.4);for(let k=0;k<9;k++)P(`M${-64+k*0.8} ${-18+k*1.3} C${-52} ${-22+k*1.7} ${-36} ${-19+k*1.4} ${-20} ${-13+k*0.5}`,null,k%3?'rgba(110,38,10,0.65)':'#ffb468',0.6);P('M-56 -14 C-48 -16 -40 -14 -32 -10',null,INK,2.6);P('M-56 -14 C-48 -16 -40 -14 -32 -10',null,'#2fc873',1.5);}
  g.restore()};
/* the cradle on its stand of bent willow */
const cradle=(x,y,s)=>{g.save();g.translate(x,y);g.scale(s,s);E(0,2,22,3,0,'rgba(0,0,0,0.3)');
  P('M-20 0 C-26 -20 -18 -30 -16 -32 M20 0 C26 -20 18 -30 16 -32',null,INK,3.2);P('M-20 0 C-26 -20 -18 -30 -16 -32 M20 0 C26 -20 18 -30 16 -32',null,'#8a6a3a',2);
  P('M-22 -24 C-20 -8 20 -8 22 -24 Z','#b88a4a',INK,1);for(let k=-16;k<=16;k+=6)P(`M${k} -22 L${k*0.9} -12`,null,'#7a5428',1);
  P('M-18 -24 C-10 -30 10 -30 18 -24',null,'#f4ecda',3);leaf(-8,-26,6,-2,'#3f7f30');blossom(4,-27,1.8,'#ffffff','#e8c040');
  g.restore()};
/* the earth in section: bands of pattern going down, more and more broken and green with rot */
const strata=(x0,x1,y0,rot)=>{const rows=[['loops','#5a3e26','rgba(220,180,120,0.4)'],['dots','#4a3220','rgba(210,170,110,0.4)'],['scales','#3a2a1c','rgba(200,160,100,0.35)'],['chevrons','#2e2218','rgba(140,200,110,0.4)'],['spirals','#22201a','rgba(120,220,110,0.45)'],['waves','#161a12','rgba(110,255,120,0.5)']];
  rows.forEach(([p,f,pc],i)=>{const y=y0+i*34,w=(i/rows.length)*rot;const pts=[...Array(34)].map((_,k)=>{const x=-10+k*20;return[x,y+Math.sin(x*0.03+i*1.3)*(3+w*10)+Math.sin(x*0.11+i)*w*6]});K.band(pts,f,p,pc)})};
return Object.assign({},K,{hallNight,chest,cup,knife,hound,sleeper,cradle,strata,dog,canopyBed,queenSide})}

/* the king's crown, small, on a bowed head */
function crownOn(K,g,x,y,s){const{INK,P,C}=K;g.save();g.translate(x,y);g.scale(s,s);P('M-9.6 0 L9.6 0 L9.6 -4 L6.4 -2 L4.2 -7 L1.2 -2 L-1.6 -7 L-4.6 -2 L-9.6 -4 Z','#d9b04a',INK,0.7);C(1.2,-7,1,'#c83030');g.restore()}
/* i. He took a knife, he took a cup, */
function ch4Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K4(g),{TAU,INK,SKIN,R,P,C,E}=K;
if(on('back')){K.hallNight(41);K.canopyBed(214,336,200,1.2)}
if(on('live')){K.sleeper(214,296,1.0,t,false,true);K.cradle(352,322,0.74);K.chest(432,338,1.0,1);
  // the dog at the foot of the bed lifts its head, slowly, and looks up at him, glad
  const up=Math.min(1,Math.max(0,(t-5)/3));K.dog(326,350,2.9,t,true,0.5+up*0.5);
  // he takes the cup from the chest; the knife lies ready on its lid
  const lift=Math.min(1,Math.max(0,(t-1.5)/4));
  K.knife(436,309,1,-0.12);K.cup(452,300-lift*16,1.05,0,0,true);
  // the candle stands on the sill before him
  K.candle(470,238,0.8,t);
  // his arm comes out from under the cloak, only a little bent, to the cup
  const hx=459,hy=290-lift*16,ex=474,ey=270,sx=486,sy=256;
  const seg=(x0,y0,x1,y1,w0,w1)=>{const l=Math.hypot(x1-x0,y1-y0),nx=-(y1-y0)/l,ny=(x1-x0)/l;P(`M${x0+nx*w0} ${y0+ny*w0} L${x1+nx*w1} ${y1+ny*w1} L${x1-nx*w1} ${y1-ny*w1} L${x0-nx*w0} ${y0-ny*w0} Z`,'#24363a',INK,1);C(x1,y1,w1,'#24363a')};
  seg(sx,sy,ex,ey,5,4.4);C(ex,ey,4.3,'#24363a');seg(ex,ey,hx+3,hy,4.4,3.2);
  K.kingBack(506,352,0.98,{t});
  // the hand, closed round the stem
  P(`M${hx+4} ${hy-3.4} C${hx+1} ${hy-5} ${hx-3.6} ${hy-4.4} ${hx-4.4} ${hy-1.4} C${hx-5} ${hy+1.6} ${hx-3} ${hy+4.4} ${hx+0.6} ${hy+4.2} C${hx+3} ${hy+4} ${hx+4.6} ${hy+2} ${hx+4} ${hy-3.4} Z`,SKIN,INK,0.8);
  P(`M${hx-3.6} ${hy-0.6} L${hx-1} ${hy-0.2} M${hx-3.4} ${hy+1.8} L${hx-1} ${hy+2}`,null,'rgba(90,50,30,0.5)',0.6)}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:541,pal:'grey'})}
}
/* ii. he went below the light; */
function ch4Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K4(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
// we stand at the top of the stair and look down it: a true perspective, so the treads fall away below us,
// the risers face away and are never seen, and the walls show the steps' saw-tooth dropping into the dark.
const VX=320,YH=60,F=170,EYE=1.7,RH=0.18,TD=0.28,Z0=1.2,W=1.2,HC=2.5,N=26;
const X=(x,z)=>VX+F*x/z,Y=(y,z)=>YH+F*(EYE-y)/z;
const shade=(z,base)=>{const k=Math.max(0.04,Math.min(1,1.3-z*0.13));return`rgb(${Math.round(base[0]*k)},${Math.round(base[1]*k)},${Math.round(base[2]*k)})`};
if(on('back')){g.fillStyle='#050406';g.fillRect(0,0,640,364);
  // the ceiling, level, far above the falling steps
  for(let j=N;j>=-3;j--){const za=Z0+j*TD,zb=za+TD;if(za<=0.2)continue;
    P(`M${X(-W,za)} ${Y(HC,za)} L${X(W,za)} ${Y(HC,za)} L${X(W,zb)} ${Y(HC,zb)} L${X(-W,zb)} ${Y(HC,zb)} Z`,shade(za,[46,40,36]),INK,0.6)}
  // far to near: each step's two walls (down to the saw-tooth), then its tread
  for(let j=N;j>=-4;j--){const za=Z0+j*TD,zb=za+TD,y=-j*RH,yn=-(j+1)*RH;if(zb<=0.25)continue;const zA=Math.max(za,0.25);
    for(const sg of[-1,1]){const x=sg*W;
      // the wall above this step: from the tread edge (and the drop of the riser at its far end) up to the ceiling
      P(`M${X(x,za)} ${Y(y,za)} L${X(x,zb)} ${Y(y,zb)} L${X(x,zb)} ${Y(yn,zb)} L${X(x,zb+0.001)} ${Y(HC,zb)} L${X(x,za)} ${Y(HC,za)} Z`,shade(za,[78,66,56]),INK,0.9);
      // a course of stone along the wall
      P(`M${X(x,za)} ${Y(1.2-j*RH*0.0,za)} L${X(x,zb)} ${Y(1.2,zb)}`,null,'rgba(0,0,0,0.3)',0.7);
      // the saw-tooth: the tread's edge, then the riser dropping away
      P(`M${X(x,za)} ${Y(y,za)} L${X(x,zb)} ${Y(y,zb)} L${X(x,zb)} ${Y(yn,zb)}`,null,'rgba(10,6,6,0.95)',Math.max(1,4/za))}
    // the tread, with a pale nosing at its far edge, the last thing lit before the drop
    P(`M${X(-W,za)} ${Y(y,za)} L${X(W,za)} ${Y(y,za)} L${X(W,zb)} ${Y(y,zb)} L${X(-W,zb)} ${Y(y,zb)} Z`,shade(za,[168,148,122]),INK,0.9);
    {P(`M${X(-W,zb)} ${Y(y,zb)+1.2} L${X(W,zb)} ${Y(y,zb)+1.2}`,null,'rgba(255,240,210,0.55)',Math.max(0.8,3/zb));P(`M${X(-W,zb)} ${Y(y,zb)} L${X(W,zb)} ${Y(y,zb)}`,null,'rgba(0,0,0,0.85)',Math.max(0.8,2.6/zb))}}
  // carved on every edge: a running scroll, curl after curl, along each step's lip and along the walls' corners
  const run=(x0,y0,x1,y1,r0,r1,n,ph)=>{const pts=[];for(let i=0;i<=n;i++){const u=i/n,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u,r=r0+(r1-r0)*u,l=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/l,ny=(x1-x0)/l,sd=i%2?1:-1;pts.push([x+nx*r*0.55*sd,y+ny*r*0.55*sd,r,sd])}
    for(const col of['rgba(20,14,10,0.9)','rgba(225,205,165,0.28)']){const off=col[5]==='2'&&col[6]==='0'?0:0.6;let d=`M${pts[0][0]+off} ${pts[0][1]-off}`;
      for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];d+=` C${a[0]+(b[0]-a[0])*0.5} ${a[1]-a[3]*a[2]*0.9-off} ${b[0]-(b[0]-a[0])*0.5} ${b[1]-b[3]*b[2]*0.9-off} ${b[0]+off} ${b[1]-off}`}
      P(d,null,col,Math.max(0.6,pts[0][2]*0.24));
      pts.forEach(([x,y,r,sd],i)=>{if(r>0.8)K.spiral(x+off,y-off,r*0.66,1.5,col,Math.max(0.5,r*0.2),sd,ph+i)})}};
  for(let j=-3;j<14;j++){const zb=Z0+(j+1)*TD,y=-j*RH;if(zb<0.3)continue;const yy=Y(y,zb)+F*0.045/zb,xl=X(-W,zb)+F*0.06/zb,xr=X(W,zb)-F*0.06/zb,r=F*0.05/zb;run(xl,yy,xr,yy,r,r,Math.max(4,Math.round((xr-xl)/(r*2.8))),j)}
  // one band under the ceiling, level; one along each wall that falls with the stair, like a rail
  const hAt=(hh,z)=>hh===null?0.95-((z-Z0)/TD)*RH:hh;
  for(const sg of[-1,1])for(const hh of[HC-0.12,null]){const za=0.55,zb2=7,n=46;
    for(let k=0;k<n;k++){const u0=k/n,u1=(k+1)/n,z0=za*Math.pow(zb2/za,u0),z1=za*Math.pow(zb2/za,u1);run(X(sg*W*0.985,z0),Y(hAt(hh,z0),z0),X(sg*W*0.985,z1),Y(hAt(hh,z1),z1),F*0.05/z0,F*0.05/z1,1,k)}}
  // the dark creeps along the walls and the ceiling, square with the shaft, thickening as it goes down
  for(let z=0.7;z<10;z+=0.18){const fy=-((z-Z0)/TD)*RH,x0=X(-W,z),y0=Y(HC,z),w=2*F*W/z,h=Y(fy,z)-y0,b=Math.min(w,h)*0.22;
    g.strokeStyle=`rgba(0,0,0,${Math.min(0.28,0.08+z*0.03)})`;g.lineWidth=b;g.strokeRect(x0+b/2,y0+b/2,w-b,h-b)}
  for(let z=2.2;z<10;z+=0.3){const fy=-((z-Z0)/TD)*RH;g.fillStyle='rgba(0,0,0,0.12)';g.fillRect(X(-W,z),Y(HC,z),2*F*W/z,Y(fy,z)-Y(HC,z)+2)}
  g.fillStyle='rgba(0,0,0,0.2)';g.fillRect(0,0,640,364);
}
if(on('live')){
  // he goes down with his candle, a step at a time
  const f=Math.min(1,t/12),j=1+f*8,z=Z0+(j+0.5)*TD,y=Y(-Math.floor(j)*RH-(j%1)*RH,z),s=1.96/z;
  g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(VX+16*s,y-96*s,0,VX+16*s,y-96*s,120*s+30);gl.addColorStop(0,'rgba(255,200,110,0.6)');gl.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=gl;g.fillRect(VX-200,y-260,400,320);g.restore();
  K.kingBack(VX,y,s,{hand:[VX+22*s,y-100*s],t});K.candle(VX+22*s,y-100*s,s*1.5,t);
  // below him in the dark, three eyes open, one by one
  for(const[x,y2,r,at]of[[236,178,10,3],[408,166,12,5.5],[362,118,8,8]]){const op=ez((t-at)/1.5);if(op>0)bigEye(K,g,x,y2,r,op,t)}}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:542,pal:'grey'})}
}
/* iii. He begged it not to let him die. It filled the cup with night. */
function ch4Page3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K4(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
const KX=320,KY=356,MY=118;
if(on('back')){g.fillStyle='#08060a';g.fillRect(0,0,640,364);
  K.st.s=9;for(let i=0;i<16;i++){const a=i/16*TAU,x=KX+Math.cos(a)*230,y=330+Math.sin(a)*26;E(x,y,16,7,0,'#16121a',INK,1)}
  P('M0 330 C200 318 440 318 640 330 L640 364 L0 364 Z','#120e14',INK,1);
  K.knife(370,344,1,0.2)}
if(on('live')){const op=ez((t-0.6)/3),pour=ez((t-5)/5),crack=ez((t-10)/3);
  // the mouth from below opens in the dark above him
  if(op>0){g.save();g.globalAlpha=op;K.maw(KX,MY,0.62,op,t);g.restore()}
  // he kneels as he knelt in the snow, his crown on, and holds the cup up to it
  K.kingKneel(KX,KY,0.95,t);crownOn(K,g,KX,KY-94,0.95);
  const cx=KX+2,cy=234,lip=MY+46,lb=MY+68;
  for(const d of[-1,1]){P(`M${KX+d*12} 282 C${KX+d*16} 270 ${cx+d*10} 262 ${cx+d*8} ${cy+4}`,null,INK,7);P(`M${KX+d*12} 282 C${KX+d*16} 270 ${cx+d*10} 262 ${cx+d*8} ${cy+4}`,null,'#7a1f22',5);E(cx+d*7.6,cy+3,2.5,2.7,0,'#e9bd96',INK,0.65);P(`M${cx+d*6} ${cy+2.2} l${d*3} 0 M${cx+d*6} ${cy+3.8} l${d*3} 0`,null,'rgba(120,70,40,0.7)',0.4)}
  // it seeps out between the lower teeth, runs over the lip, hangs, and falls straight down into the cup
  const rim=cy-14;
  if(pour>0){g.save();g.globalAlpha=pour;
    const glow=g.createRadialGradient(cx,rim-20,2,cx,rim-20,70);glow.addColorStop(0,'rgba(60,255,120,0.35)');glow.addColorStop(1,'rgba(60,255,120,0)');g.save();g.globalCompositeOperation='screen';g.fillStyle=glow;g.fillRect(cx-80,rim-100,160,140);g.restore();
    const goo=(d,w)=>{P(d,null,'#0a5a24',w+2.2);P(d,null,'#2bff7a',w);P(d,null,'rgba(225,255,235,0.85)',Math.max(0.6,w*0.28))};
    // three runs: a pool between two teeth, a thick tongue over the lip, then a thin thread falling plumb
    for(const[ox,w,ph]of[[-7,3.2,0],[3,4.4,1.7],[11,2.6,3.1]]){const x0=KX+ox;
      // out between two teeth, over the lip, and then straight down: a stream, thinning as it falls
      const up=`M${x0} ${lip} C${x0+1.4} ${lip+6} ${x0+0.6} ${lb-6} ${x0+0.6} ${lb}`,dn=`M${x0+0.6} ${lb} L${x0+0.6} ${rim-1}`;
      goo(up+` L${x0+0.6} ${rim-1}`,w*0.72);
      g.save();g.setLineDash([2.5,7]);g.lineDashOffset=-(t*46+ph*10);P(up+` L${x0+0.6} ${rim-1}`,null,'rgba(235,255,240,0.9)',Math.max(0.7,w*0.3));g.restore()}
    // drops that gather on the tips of the other teeth and let go
    const tear=(x,y,r)=>P(`M${x} ${y-r*2.4} C${x+r*0.4} ${y-r*1.2} ${x+r} ${y-r*0.6} ${x+r} ${y} C${x+r} ${y+r*0.8} ${x-r} ${y+r*0.8} ${x-r} ${y} C${x-r} ${y-r*0.6} ${x-r*0.4} ${y-r*1.2} ${x} ${y-r*2.4} Z`,'#2bff7a','#0a5a24',0.8);
    for(const[ox,ph]of[[-22,0],[-16,0.5],[20,0.25],[26,0.75]]){const x0=KX+ox,c=((t*0.5+ph)%1),hang=Math.min(1,c/0.6),fall=c<0.6?0:(c-0.6)/0.4,r=1.2+hang*1.1,yy=lb-6+hang*(r*2.4)+fall*fall*(rim-lb+20);tear(x0,yy,r)}
    // where the threads land: a small splash on the cup's surface
    for(let k=0;k<5;k++){const a=t*4+k*1.3;E(cx+Math.cos(a)*6,rim-3-Math.abs(Math.sin(a*1.7))*4,1.1,1.1,0,'#9affc4')}
    g.restore()}
  K.cup(cx,cy+10,1.15,crack,pour,true);
  g.save();const dg=g.createRadialGradient(KX,200,120,KX,200,380);dg.addColorStop(0,'rgba(8,4,8,0)');dg.addColorStop(1,'rgba(8,4,8,0.9)');g.fillStyle=dg;g.fillRect(0,0,640,364);g.restore()}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:543,pal:'horror'})}
}
/* iv. he climbed back up, and something looked out of his eyes all night. */
function ch4Page4(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K4(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
if(on('back')){K.hallNight(44,0,1);
  // the mouth of the stair in the floor, behind them
  P('M440 344 C456 336 520 336 536 344 C520 352 456 352 440 344 Z','#0a0608',INK,1)}
if(on('live')){const sh=ez((t-2)/4),eyes=ez((t-6)/3);const KX=424,KY=352;
  // the dawn comes in from the right: his shadow runs from his feet across the floor and up the wall to the left. It has his crown, and eyes.
  g.save();g.globalAlpha=0.72*sh;
  const SX=228;
  P(`M${KX-26} ${KY} L${KX+22} ${KY} L${SX+48} 298 L${SX-48} 298 Z`,'#0a0608');
  P(`M${SX-48} 298 C${SX-44} 250 ${SX-42} 200 ${SX-40} 168 C${SX-39} 150 ${SX-30} 144 ${SX-12} 141 C${SX-8} 139 ${SX-7} 136 ${SX-7} 132 L${SX+7} 132 C${SX+7} 136 ${SX+8} 139 ${SX+12} 141 C${SX+30} 144 ${SX+39} 150 ${SX+40} 168 C${SX+42} 200 ${SX+44} 250 ${SX+48} 298 Z`,'#0a0608');
  E(SX,119,14,17,0,'#0a0608');
  P(`M${SX-10} 107 L${SX-10} 97 L${SX-7.5} 102 L${SX-5} 97 L${SX-2.5} 102 L${SX} 97 L${SX+2.5} 102 L${SX+5} 97 L${SX+7.5} 102 L${SX+10} 97 L${SX+10} 107 Z`,'#0a0608');
  g.restore();
  if(eyes>0){bigEye(K,g,222,118,4,eyes,t);bigEye(K,g,234,118,4,eyes,t)}
  // he stands facing the window; she holds him from the front, in profile: an arm round his neck, the other round his side,
  // her head against his shoulder. She is turned to him, away from the wall.
  // her head rests on his shoulder: she stands in front of him, so we see only the top of her head over it
  const nb=Math.sin(t*1.1),HX=KX+17,HY=KY-148+nb*0.6;
  g.save();g.translate(HX,HY);g.rotate(0.3+nb*0.05);
  C(0,0,10,'#c8501e',INK,1.1);
  for(const a of[-0.9,-0.4,0.1,0.6])P(`M${Math.cos(a-1.57)*3} ${Math.sin(a-1.57)*3} Q${Math.cos(a-1.57)*8} ${Math.sin(a-1.57)*8-1} ${Math.cos(a-1.4)*9.6} ${Math.sin(a-1.4)*9.6}`,null,'#8a3010',0.8);
  for(let k=0;k<7;k++){const a=-2.6+k*0.36;E(Math.cos(a)*9.6,Math.sin(a)*9.6,1.4,2.6,a,'#3e8a2e',INK,0.5)}
  g.restore();
  K.kingBack(KX,KY,1.1,{t,face:-1});
  const arm=(d,hx,hy,ang)=>{K.hand(hx+Math.cos(ang)*2.4,hy+Math.sin(ang)*2.4,ang,1.15);P(d,null,INK,6.4);P(d,null,'#f8f0de',5);g.save();g.translate(hx,hy);g.rotate(ang);P('M-3 -3 L-3 3',null,'#2f6b45',2.6);P('M-1.4 -2.9 L-1.4 2.9',null,'#e6b84c',1.1);g.restore()};
  // one arm comes over his left shoulder and lies across the back of his neck
  arm(`M${KX-21} ${KY-127} C${KX-17} ${KY-133} ${KX-9} ${KY-133} ${KX-3} ${KY-130}`,KX-1,KY-129.4,0.25);
  // the other comes round his right side and holds him across the back
  arm(`M${KX+23} ${KY-128} C${KX+21} ${KY-118} ${KX+14} ${KY-111} ${KX+2} ${KY-108}`,KX,KY-107.6,Math.PI-0.2);
  // the dog sees him for what he is: it growls at him, its back up
  K.dog(214,356,3.8,t,false,0.3)}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:544,pal:'grey'})}
}

/* ===================== Book V: the first blossom ===================== */
function K5(g){const K=K4(g);const{TAU,INK,SKIN,R,P,C,E,leaf,blossom,spiral}=K;
/* a petal, white flushed with pink */
const petal=(x,y,r,a,col='#fbe4ea')=>{g.save();g.translate(x,y);g.rotate(a);P(`M0 ${-r} C${r*0.9} ${-r*0.8} ${r*0.9} ${r*0.5} 0 ${r} C${-r*0.9} ${r*0.5} ${-r*0.9} ${-r*0.8} 0 ${-r} Z`,col,'rgba(150,70,90,0.7)',0.5);P(`M0 ${-r*0.6} L0 ${r*0.6}`,null,'rgba(220,120,150,0.5)',0.4);g.restore()};
/* the child from behind: a white dress, copper hair, the green ribbon; one arm can reach for a point */
const aineBack=(x,y,s,t,reach=null)=>{g.save();g.translate(x,y);g.scale(s,s);const sw=Math.sin(t*1.9)*1.6;
  E(0,1,15,3,0,'rgba(0,0,0,0.25)');
  P('M-3.4 -2 L-3.6 -14 M3.4 -2 L3.6 -14',null,INK,3.4);P('M-3.4 -2 L-3.6 -14 M3.4 -2 L3.6 -14',null,'#f2dcc2',2);
  const dc=g.createLinearGradient(0,-44,0,-10);dc.addColorStop(0,'#fbf6ea');dc.addColorStop(1,'#e6dcc4');
  P(`M-6 -42 C-8 -32 ${-12-sw} -20 ${-14-sw} -12 C-6 -9 6 -9 ${14-sw} -12 C${12-sw} -20 8 -32 6 -42 C3 -45 -3 -45 -6 -42 Z`,dc,INK,1);
  P(`M${-13.6-sw} -12.6 C-6 -10 6 -10 ${13.6-sw} -12.6`,null,'#3f8f58',1.6);
  // the arms: the left down, the right reaching if asked
  P('M-5 -40 C-9 -34 -10 -28 -9 -22',null,INK,3.6);P('M-5 -40 C-9 -34 -10 -28 -9 -22',null,'#fbf6ea',2.4);E(-9,-21.4,1.7,1.5,0,'#f2dcc2',INK,0.5);
  if(reach){const[rx,ry]=[(reach[0]-x)/s,(reach[1]-y)/s];const mx=(5+rx)/2+4,my=(-40+ry)/2;P(`M5 -40 Q${mx} ${my} ${rx} ${ry}`,null,INK,3.6);P(`M5 -40 Q${mx} ${my} ${rx} ${ry}`,null,'#fbf6ea',2.4);E(rx,ry,1.9,1.6,0,'#f2dcc2',INK,0.5)}
  else{P('M5 -40 C9 -34 10 -28 9 -22',null,INK,3.6);P('M5 -40 C9 -34 10 -28 9 -22',null,'#fbf6ea',2.4);E(9,-21.4,1.7,1.5,0,'#f2dcc2',INK,0.5)}
  sprite(g,'chead5',-13,-66,13,-26,(K,o)=>{o.translate(0,-49);o.scale(1.04,1.04);FIG.childHead(K,o)});
  const rb=Math.sin(t*2.6)*2.4;P(`M0 -49 C-1 -42 ${-1+rb} -36 ${-3+rb*1.4} -30 M0 -49 C2 -43 ${3+rb} -37 ${4+rb*1.5} -32`,null,'#2bbf6a',1.3);
  g.restore()};
/* Brigid kneeling in profile, facing right; her palm laid on the ground at (px,py) */
const kneelSide=(x,y,s,t,palm)=>{g.save();g.translate(x,y);g.scale(s,s);const br=Math.sin(t*1.3)*0.8;
  E(4,1,36,4,0,'rgba(0,0,0,0.28)');
  const dc=g.createLinearGradient(0,-80,0,0);dc.addColorStop(0,'#fbf6ea');dc.addColorStop(1,'#e2d6be');
  // the gown spread on the ground, the back bent forward over her knees
  P(`M-36 0 C-38 -16 -30 -34 -18 -44 C-12 -54 -2 -66 8 ${-70+br} C14 -71 18 -66 16 -60 C12 -46 18 -30 30 -14 C34 -8 36 -3 36 0 C12 4 -14 4 -36 0 Z`,dc,INK,1.1);
  {const D=`M-36 0 C-38 -16 -30 -34 -18 -44 C-12 -54 -2 -66 8 ${-70+br} C14 -71 18 -66 16 -60 C12 -46 18 -30 30 -14 C34 -8 36 -3 36 0 C12 4 -14 4 -36 0 Z`;
   K.folds(D,['M-14 -42 C-24 -30 -28 -14 -27 4','M-8 -44 C-14 -28 -14 -12 -12 4','M0 -46 C0 -28 4 -12 6 4','M8 -48 C12 -28 20 -12 24 4','M4 -66 C-2 -58 -8 -50 -10 -44'],0.8);K.sprigs(D,[[-22,-24],[-8,-28],[6,-28],[-26,-13],[-12,-15],[2,-15],[15,-14]]);K.hem(D,u=>[-38+76*u,-4.6+Math.sin(u*Math.PI)*3.6],17,8)}
  P('M-15 -41 C-6 -38.6 2 -40.6 10 -46',null,INK,4);P('M-15 -41 C-6 -38.6 2 -40.6 10 -46',null,'#2f7d4e',2.8);P('M-15 -41 C-6 -38.6 2 -40.6 10 -46',null,'#eec459',0.7);
  // the arm: from the shoulder down to the hand flat on the earth
  const[hx,hy]=[(palm[0]-x)/s,(palm[1]-y)/s];K.sleeve(10,-63,hx,hy-1.4,{droop:-3,bell:6,w:4.2,k:1.1});
  // her head bowed toward her hand: the line of the face, no more; hair down her back
  g.save();g.translate(14,-80+br);g.rotate(0.5);
  {const D='M-9 -2 C-12 10 -14 26 -22 42 C-16 44 -8 40 -4 30 C-2 20 0 10 2 4 Z';P(D,'#b64f1b',INK,1);K.comb(D,20,u=>`M${-8+u*10} -3 C${-11+u*11} 12 ${-13+u*9} 26 ${-23+u*20} 45`);K.plait(u=>[-3.4-u*8.4-Math.sin(u*2)*1.4,3+u*29],7,1.8,1.7,'#d8692a','#2fc873','#3a1606')}
  E(0,0,8,9.4,0,'#c4571e',INK,0.9);g.save();g.beginPath();g.ellipse(0,0,8,9.4,0,0,TAU);g.clip();for(let k=0;k<15;k++)P(`M${1+k*0.3} -10 C${-9+k*1.1} -6 ${-10+k*1.2} 4 ${-7+k*0.9} 11`,null,k%3?'rgba(110,38,10,0.65)':'#ffb468',0.5);g.restore();
  P('M6 -4.6 C8.2 -3 8.6 0 8.3 2 C8.6 3.4 10.2 4.6 10.2 5.4 C10 6.2 9 6.2 8.7 6.4 C9.2 7.2 9 7.8 8.4 8 C8.6 9.6 7 11 4.6 10.8 C3.6 7 3.8 -1 6 -4.6 Z','#f7dcc0',INK,0.8);P('M6 1.6 Q7 2.6 8 1.8',null,INK,0.7);C(6.4,5,1.2,'rgba(232,120,96,0.4)');
  for(let k=0;k<8;k++)leaf(-8+k*2.2,-8.4,7,-1.57+(k-4)*0.22,k%2?'#5a9a3a':'#3f7f30');for(let k=0;k<3;k++)blossom(-4+k*4,-10,1.6,'#ffffff','#e8c040');
  
  g.restore();g.restore()};
/* a willow: a leaning trunk, its long strands hanging, catkins in them; black can climb it from the roots */
const willow=(x,y,h,t,dark=0,wilt=0,rot=0)=>{const lean=10+rot*8;
  const trunk=`M${x-16} ${y} C${x-10} ${y-h*0.4} ${x-6+lean*0.5} ${y-h*0.75} ${x-10+lean} ${y-h} L${x+12+lean} ${y-h} C${x+12+lean*0.5} ${y-h*0.7} ${x+10} ${y-h*0.4} ${x+18} ${y} Z`;
  const brk=Math.max(0,Math.min(1,(rot-0.45)/0.55)),hh=h*(1-0.45*brk);
  g.save();if(brk>0){g.beginPath();g.moveTo(x-40,y+6);g.lineTo(x+60,y+6);g.lineTo(x+60,y-hh);
    for(let k=0;k<=8;k++){const fx=x+44-k*10,jag=(k%2?-1:1)*(4+k%3*3)*brk;g.lineTo(fx+lean*(hh/h),y-hh+jag)}g.lineTo(x-40,y-hh);g.closePath();g.clip()}
  P(trunk,rot>0?`rgb(${Math.round(106-48*rot)},${Math.round(82-36*rot)},${Math.round(54-20*rot)})`:'#6a5236',INK,1.2);if(rot>0.5)P(`M${x+2} ${y-4} L${x+6+lean*0.3} ${y-h*0.45} L${x+1+lean*0.5} ${y-h*0.6}`,null,'rgba(110,255,120,0.7)',1.2);g.strokeStyle='#4a3824';g.lineWidth=0.9;for(let k=0;k<3;k++){g.beginPath();g.moveTo(x-8+k*8,y-2);g.bezierCurveTo(x-4+k*6,y-h*0.4,x-2+k*5+lean*0.5,y-h*0.7,x-6+k*7+lean,y-h);g.stroke()}
  spiral(x+2,y-h*0.5,5,1.6,'#4a3824',1);
  // the black, climbing in veins
  if(dark>0){K.st.s=77;g.save();g.beginPath();g.moveTo(x-20,y+2);g.lineTo(x+22,y+2);g.lineTo(x+22+lean,y-h*dark);g.lineTo(x-20+lean,y-h*dark);g.clip();
    for(let k=0;k<5;k++){let vx=x-9+k*4.5,vy=y;g.beginPath();g.moveTo(vx,vy);for(let j=0;j<10;j++){vy-=h/10;vx+=(R()-0.5)*5+lean/10;g.lineTo(vx,vy)}g.strokeStyle='#0a0608';g.lineWidth=1.8;g.stroke();g.strokeStyle='rgba(120,255,140,0.35)';g.lineWidth=0.5;g.stroke()}g.restore()}
  g.restore();
  if(brk>0){// the splintered top of what is left
    const tx=x+lean*(hh/h);for(let k=0;k<6;k++){const sx=tx-12+k*5,sh=(5+(k*7)%9)*brk;P(`M${sx-2.4} ${y-hh+2} L${sx} ${y-hh-sh} L${sx+2.4} ${y-hh+2} Z`,'#5a4a36',INK,0.7)}
    P(`M${tx-8} ${y-hh*0.6} L${tx-20} ${y-hh*0.75}`,null,INK,3);P(`M${tx-8} ${y-hh*0.6} L${tx-20} ${y-hh*0.75}`,null,'#5a4a36',1.8)}
  if(brk>=1)return;g.save();g.globalAlpha=1-brk;
  // the boughs and the hanging strands
  K.st.s=31;const tops=[];for(let i=0;i<14;i++){const a=-Math.PI+0.25+i/13*(Math.PI-0.5),r=(46+R()*22)*h/80;tops.push([x+lean+Math.cos(a)*r,y-h-10+Math.sin(a)*r*0.55,R()])}
  for(const[bx,by]of tops){const d=`M${x+lean} ${y-h+4} Q${(x+lean+bx)/2} ${by-14} ${bx} ${by}`;P(d,null,INK,3.4);P(d,null,'#6a5236',2.2)}
  K.st.s=32;for(let i=0;i<46;i++){if(i>46*(1-rot*0.85))break;const tp=tops[i%tops.length],ox=(R()-0.5)*20,sx=tp[0]+ox,sy=tp[1]+R()*6,len=(h*0.75+R()*30)*(1-wilt*0.15),sw=Math.sin(t*1.1+i*0.7)*4*(1-wilt);
    const ex=sx+sw+(sx-x-lean)*0.08,ey=sy+len;const d=`M${sx} ${sy} C${sx+2} ${sy+len*0.4} ${ex-2} ${sy+len*0.7} ${ex} ${ey}`;
    const lc=wilt>0?`rgb(${Math.round(80+60*wilt)},${Math.round(140-40*wilt)},${Math.round(60-10*wilt)})`:'#5a9a3a';
    P(d,null,'rgba(30,50,20,0.8)',1.5);P(d,null,lc,0.9);
    const n=Math.floor(len/7);for(let k=1;k<n;k++){const f=k/n;if(R()<wilt*0.85)continue;const px=sx+(ex-sx)*f*f+sw*0.3*f,py=sy+len*f;leaf(px,py,5,1.57+(k%2?0.5:-0.5),R()<0.5?lc:(wilt>0?'#8a8a3a':'#77b048'),false);
      if(k%4===2&&R()<1-wilt)E(px+1,py+2,1.4,3,0.2,'#f0e08a','rgba(120,100,30,0.6)',0.4)}}g.restore()};
return Object.assign({},K,{petal,aineBack,kneelSide,willow})}

/* the orchard behind the hall, in spring */
function roundWood(K,g,ground,seed,y0=null){K.st.s=seed;K.wood(y0===null?ground-170:y0,ground,0.85)}
function orchardBack(K,g,seed){const{INK,P,C,E,R}=K;
  const sk=g.createLinearGradient(0,0,0,230);sk.addColorStop(0,'#bcdcd6');sk.addColorStop(1,'#f4ecc8');g.fillStyle=sk;g.fillRect(0,0,640,364);
  roundWood(K,g,236,seed,70);
  const gr=g.createLinearGradient(0,226,0,364);gr.addColorStop(0,'#77b048');gr.addColorStop(1,'#4f8a30');P('M-10 236 C160 226 480 226 650 236 L650 372 L-10 372 Z',gr,INK,1);
  K.st.s=seed+1;K.grass(1100,240,364);K.flowers(170,240,364)}
/* i. A blossom fell, the first to fall in a hundred years of spring; */
function ch5Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K5(g),{TAU,INK,SKIN,R,P,C,E}=K;
if(on('back')){orchardBack(K,g,551);K.tree(384,322,118,57)}
if(on('live')){
  // the grass moves in the wind
  K.st.s=552;for(let i=0;i<140;i++){const x=R()*660-10,y=290+R()*80,hh=12+R()*14,lean=Math.sin(t*1.6+x*0.03)*4+3;P(`M${x-1.4} ${y} Q${x+lean*0.4} ${y-hh*0.6} ${x+lean} ${y-hh} Q${x+lean*0.4+0.6} ${y-hh*0.5} ${x+1.4} ${y} Z`,i%3?'#3f7f30':'#2f6a2a','rgba(20,40,12,0.6)',0.5)}
  // mother and child under the tree; the child reaches up
  const f=Math.min(1,Math.max(0,(t-1)/10)),px=318+Math.sin(f*7)*20*(1-f*0.6)-f*20,py=150+f*128,reachUp=Math.min(1,Math.max(0,(t-3)/3));
  K.queenBack(252,350,0.95,{t,hand2:[272,305]});
  K.aineBack(280,350,1.05,t,[294+reachUp*4,300-reachUp*18]);
  // one petal lets go and turns as it falls
  K.petal(px,py,5,t*2.4,'#f7c8d4');
  g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(px,py,0,px,py,10);gl.addColorStop(0,'rgba(255,240,245,0.9)');gl.addColorStop(1,'rgba(255,240,245,0)');g.fillStyle=gl;g.fillRect(px-12,py-12,24,24);g.restore()}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:551,pal:'day'})}
}

/* ii. and where it fell, the earth was bare, and did not grow a thing. */
function ch5Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K5(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
const BX=372,BY=318,BR=118;
if(on('back')){orchardBack(K,g,571);
  K.tree(BX+18,BY+4,124,57);
  // the bare place under the tree
  g.save();g.translate(BX,BY);g.scale(1,0.22);K.st.s=572;g.beginPath();for(let i=0;i<=48;i++){const a=i/48*TAU,j=BR*(0.92+0.08*Math.sin(a*5+1)+0.04*Math.sin(a*11));i?g.lineTo(Math.cos(a)*j,Math.sin(a)*j):g.moveTo(Math.cos(a)*j,Math.sin(a)*j)}g.closePath();
  const eg=g.createRadialGradient(0,0,0,0,0,BR);eg.addColorStop(0,'#0e0a08');eg.addColorStop(0.85,'#1e1610');eg.addColorStop(1,'#3a2c1c');g.fillStyle=eg;g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke();g.restore();
  for(let k=0;k<9;k++){const a=k/9*TAU;P(`M${BX+Math.cos(a)*14} ${BY+Math.sin(a)*3} L${BX+Math.cos(a+0.15)*60} ${BY+Math.sin(a+0.15)*12} L${BX+Math.cos(a)*100} ${BY+Math.sin(a)*20}`,null,'rgba(70,50,30,0.8)',1.2)}}
if(on('live')){
  // far off at the edge of the wood, the king stands and watches
  const kw=ez((t-6)/2);if(kw>0){g.save();g.globalAlpha=kw*0.9;const kx=156,ky=246;g.translate(kx,ky);g.scale(1.5,1.5);g.translate(-kx,-ky);
    P(`M${kx-6} ${ky} C${kx-5} ${ky-8} ${kx-3} ${ky-16} ${kx-2.4} ${ky-19} L${kx+2.4} ${ky-19} C${kx+3} ${ky-16} ${kx+5} ${ky-8} ${kx+6} ${ky} Z`,'#5a1a1c',INK,0.6);
    C(kx,ky-22,2.8,'#2a1a10',INK,0.5);P(`M${kx-2.6} ${ky-24} L${kx-2.6} ${ky-26.6} L${kx-1.3} ${ky-25.2} L${kx} ${ky-27} L${kx+1.3} ${ky-25.2} L${kx+2.6} ${ky-26.6} L${kx+2.6} ${ky-24} Z`,'#d9b04a');g.restore()}
  // she lays her hand on it; shoots come up at its edge and fall over again
  K.st.s=573;for(let i=0;i<12;i++){const a=Math.PI*0.6+i/11*Math.PI*0.9,sx=BX+Math.cos(a)*(BR-6),sy=BY+Math.sin(a)*(BR-6)*0.22,ph=((t*0.35+i*0.13)%1),up=Math.sin(Math.min(1,ph/0.5)*Math.PI/2),wl=ph>0.5?(ph-0.5)/0.5:0;if(t<3)continue;
    const h=(11+R()*9)*up,bend=wl*h*0.9,col=wl>0?`rgb(${Math.round(90+70*wl)},${Math.round(160-50*wl)},${Math.round(60)})`:'#77c048';
    P(`M${sx} ${sy} Q${sx+bend*0.3} ${sy-h*0.7} ${sx+bend} ${sy-h+bend*0.6}`,null,INK,2.2);P(`M${sx} ${sy} Q${sx+bend*0.3} ${sy-h*0.7} ${sx+bend} ${sy-h+bend*0.6}`,null,col,1.2);if(up>0.6&&wl<0.4)K.leaf(sx+bend,sy-h+bend*0.6,3.6,-1.2,col)}
  const lay=ez((t-1)/2.5);K.aineBack(236,346,0.95,t);
  K.kneelSide(286,344,0.95,t,[300+lay*24,326+lay*-6])}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:553,pal:'day'})}
}

/* ---------- the land's face of chapter V: the willow by the ford, the black coming up round it ---------- */
const WX=300,WY=300;
function fordLand(K,g,t,dim=0){const{INK,P,C,E,R}=K;
  const sk=g.createLinearGradient(0,0,0,220);sk.addColorStop(0,'#3a6a6a');sk.addColorStop(1,'#cfe0c0');g.fillStyle=sk;g.fillRect(0,0,640,364);
  K.sky(470,110,['#5a8a80','#6a9a88','#7aaa90','#8ab898','#9ac6a0','#aad2a8']);C(470,110,16,'#f8f2dc',INK,1);
  roundWood(K,g,214,591,56);
  // the land in its bands, the old way
  [['#4a8a36','dots','rgba(210,240,170,0.35)',212],['#3f7f30','waves','rgba(210,240,170,0.3)',240],['#4f8a30','loops','rgba(210,240,170,0.3)',286],['#3a7a2c','chevrons','rgba(210,240,170,0.3)',326]].forEach(([f,p,pc,y],i)=>K.band(K.curve(y,4+i,i*1.3+2,0.012),f,p,pc));
  // the river, wide and shallow, crossing the land; the ford of stepping stones over it
  const wg=g.createLinearGradient(0,248,0,276);wg.addColorStop(0,'#5aa8b8');wg.addColorStop(1,'#3a8aa0');
  P('M-10 252 C140 244 300 250 420 256 C520 260 600 254 650 250 L650 270 C600 276 520 282 420 278 C300 272 140 268 -10 274 Z',wg,INK,1.2);
  g.strokeStyle='rgba(230,250,255,0.6)';g.lineWidth=0.9;for(let k=0;k<10;k++){const x=((k*70+t*12)%700)-30,y=258+(k%3)*5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+8,y-2,x+16,y);g.stroke()}
  for(const[x,y,r]of[[412,272,9],[436,266,8],[458,261,7],[478,257,6]])E(x,y,r,r*0.4,0,'#9a9e96',INK,0.8)}
/* the land rotting round the tree: grass gone grey and brown, mould, and in the middle a pit with teeth round its lip, eyes opening in the rot */
function rotLand(K,g,cx,cy,rr,rp,t,eyes,seed){const{INK,P,R,TAU,E,C}=K;
  const blob=(r,sd,sq=0.34)=>{g.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU,j=r*(0.86+0.1*Math.sin(a*4+sd)+0.06*Math.sin(a*9+sd*2));const x=cx+Math.cos(a)*j,y=cy+Math.sin(a)*j*sq;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()};
  g.save();g.beginPath();g.rect(-10,214,660,160);g.clip();
  if(rr>2){blob(rr,seed);const rg=g.createRadialGradient(cx,cy,0,cx,cy,rr);rg.addColorStop(0,'#2a2018');rg.addColorStop(0.6,'#4a3e2a');rg.addColorStop(0.9,'#6a6040');rg.addColorStop(1,'rgba(110,110,70,0.7)');g.fillStyle=rg;g.fill();
    g.save();blob(rr,seed);g.clip();K.st.s=seed+1;
    for(let i=0;i<Math.floor(rr*1.4);i++){const a=R()*TAU,d=Math.sqrt(R())*rr,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*0.34,h=5+R()*7,l=(R()-0.5)*h;P(`M${x} ${y} Q${x+l*0.3} ${y-h*0.5} ${x+l} ${y-h*0.4}`,null,R()<0.5?'#7a6a40':'#5a4a30',1)}
    for(let i=0;i<Math.floor(rr*0.25);i++){const a=R()*TAU,d=Math.sqrt(R())*rr*0.9,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*0.34,r=1.5+R()*3;E(x,y,r,r*0.5,0,'rgba(200,210,180,0.55)','rgba(60,60,40,0.6)',0.4)}
    g.restore();blob(rr,seed);g.strokeStyle='rgba(30,24,16,0.7)';g.lineWidth=1.6;g.stroke()}
  // the pit, and the teeth round it
  if(rp>2){blob(rp,seed+3,0.4);const pg=g.createRadialGradient(cx,cy,0,cx,cy,rp);pg.addColorStop(0,'#000');pg.addColorStop(0.7,'#0a0406');pg.addColorStop(1,'#3a0a10');g.fillStyle=pg;g.fill();g.strokeStyle='#5a1018';g.lineWidth=3;g.stroke();g.strokeStyle=INK;g.lineWidth=1.2;g.stroke();
    const n=Math.max(6,Math.round(rp/4));for(let i=0;i<n;i++){const a=i/n*TAU+0.1,j=rp*0.92,bx=cx+Math.cos(a)*j,by=cy+Math.sin(a)*j*0.4,len=(6+((i*7)%5)*2)*Math.min(1,rp/40),tx=cx+Math.cos(a)*(j-len),ty=cy+Math.sin(a)*(j-len)*0.4-(Math.sin(a)>0?len*0.5:-len*0.2),w=0.16;
      const ax=cx+Math.cos(a-w)*j,ay=cy+Math.sin(a-w)*j*0.4,bx2=cx+Math.cos(a+w)*j,by2=cy+Math.sin(a+w)*j*0.4;
      P(`M${ax} ${ay} Q${(ax+tx)/2} ${(ay+ty)/2-1} ${tx} ${ty} Q${(bx2+tx)/2} ${(by2+ty)/2-1} ${bx2} ${by2} Z`,'#efe6cc',INK,0.8)}
    g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(cx,cy,0,cx,cy,rp*0.6);gl.addColorStop(0,`rgba(90,255,120,${0.25+0.1*Math.sin(t*2)})`);gl.addColorStop(1,'rgba(90,255,120,0)');g.fillStyle=gl;g.fillRect(cx-rp,cy-rp,rp*2,rp*2);g.restore()}
  g.restore();
  // eyes open in the rot
  for(const[x,y,r,at]of eyes){const op=Math.max(0,Math.min(1,(t-at)/1.4));if(op>0)bigEye(K,g,x,y,r,op,t)}}
/* iii. The willow by the ford drank black so blossoms could not grow. */
function ch5Page3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K5(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
if(on('back')){fordLand(K,g,0)}
if(on('live')){const pierce=ez((t-2)/1),spread=ez((t-3)/9),pit=ez((t-5)/4),dk=ez((t-4)/5),wl=ez((t-6)/4),rot=ez((t-10)/4.5);
  // the river goes dark downstream
  if(spread>0){g.save();g.beginPath();g.moveTo(-10,252);g.bezierCurveTo(140,244,300,250,420,256);g.bezierCurveTo(520,260,600,254,650,250);g.lineTo(650,270);g.bezierCurveTo(600,276,520,282,420,278);g.bezierCurveTo(300,272,140,268,-10,274);g.closePath();g.clip();
    const x1=WX+spread*360;const dg=g.createLinearGradient(WX,0,x1,0);dg.addColorStop(0,'rgba(30,20,14,0.85)');dg.addColorStop(0.8,'rgba(30,20,14,0.6)');dg.addColorStop(1,'rgba(30,20,14,0)');g.fillStyle=dg;g.fillRect(WX,240,x1-WX,44);g.restore()}
  // the land rots round it, a pit with teeth opens at its foot, eyes open in the rot
  rotLand(K,g,WX+6,WY+6,spread*270,pit*76,t,[[WX-100,WY+16,9,6],[WX+112,WY+22,10,7.5],[WX-180,WY+36,11,9],[WX+196,WY+42,11,10.5],[WX-30,WY+50,9,12]],5);
  K.willow(WX,WY,104,t,pierce*0.08+dk*0.92,wl,rot);
  // the long tooth that came up first, at the tree's foot
  const th=pierce*38;if(th>1)P(`M${WX+16} ${WY+8} C${WX+15} ${WY+8-th*0.5} ${WX+18} ${WY+8-th*0.85} ${WX+22} ${WY+8-th} C${WX+23} ${WY+8-th*0.6} ${WX+25} ${WY+8-th*0.3} ${WX+26} ${WY+8} Z`,'#efe6cc',INK,1);
  if(pierce>0&&t<5){g.save();g.globalCompositeOperation='screen';const fl=1-ez((t-3)/1.6);const gl=g.createRadialGradient(WX+20,WY-10,0,WX+20,WY-10,60);gl.addColorStop(0,`rgba(120,255,140,${0.7*fl})`);gl.addColorStop(1,'rgba(120,255,140,0)');g.fillStyle=gl;g.fillRect(WX-40,WY-70,130,130);g.restore()}
  // catkins and leaves let go and fall
  K.st.s=583;for(let i=0;i<22;i++){const st0=6+R()*7,ph=t-st0;if(ph<0)continue;const sx=WX-50+R()*120,sy=WY-150+R()*90,fall=Math.min(1,ph/2.4),y=sy+(WY+8+R()*20-sy)*fall*fall,x=sx+Math.sin(ph*3+i)*6;
    if(i%2)E(x,y,1.6,3.2,0.6+ph,fall>=1?'#4a4a30':'#d8c870','rgba(60,50,20,0.7)',0.5);else K.leaf(x,y,5,ph*2,fall>=1?'#3a3a24':'#8a8a3a',false)}}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:583,pal:'day'})}
}

/* ===================== Book VI: the voice below ===================== */
function K6(g){const K=K5(g);const{TAU,INK,SKIN,R,P,C,E,spiral}=K;
/* a mouth opening in the floor: lips of torn boards, a ring of teeth, green light from below */
const floorMouth=(cx,cy,r,t,sq=0.36)=>{if(r<2)return;
  const lip=(rr,sd)=>{g.beginPath();for(let i=0;i<=56;i++){const a=i/56*TAU,j=rr*(0.9+0.07*Math.sin(a*5+sd)+0.04*Math.sin(a*11+sd));const x=cx+Math.cos(a)*j,y=cy+Math.sin(a)*j*sq;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()};
  // splintered boards round it
  lip(r*1.22,2);g.fillStyle='rgba(20,12,8,0.55)';g.fill();
  lip(r,1);const pg=g.createRadialGradient(cx,cy,0,cx,cy,r);pg.addColorStop(0,'#000');pg.addColorStop(0.65,'#0a0406');pg.addColorStop(1,'#4a0c14');g.fillStyle=pg;g.fill();g.strokeStyle='#6a1420';g.lineWidth=3.4;g.stroke();g.strokeStyle=INK;g.lineWidth=1.2;g.stroke();
  g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(cx,cy,0,cx,cy,r*0.7);gl.addColorStop(0,`rgba(90,255,120,${0.35+0.12*Math.sin(t*2.2)})`);gl.addColorStop(1,'rgba(90,255,120,0)');g.fillStyle=gl;g.fillRect(cx-r,cy-r,r*2,r*2);g.restore();
  const n=Math.max(8,Math.round(r/3.6));for(let i=0;i<n;i++){const a=i/n*TAU+0.12,j=r*0.93,len=(6+((i*7)%5)*2.2)*Math.min(1.3,r/40),w=0.15,tx=cx+Math.cos(a)*(j-len),ty=cy+Math.sin(a)*(j-len)*sq-(Math.sin(a)>0?len*0.45:-len*0.2);
    const ax=cx+Math.cos(a-w)*j,ay=cy+Math.sin(a-w)*j*sq,bx=cx+Math.cos(a+w)*j,by=cy+Math.sin(a+w)*j*sq;
    P(`M${ax} ${ay} Q${(ax+tx)/2} ${(ay+ty)/2-1} ${tx} ${ty} Q${(bx+tx)/2} ${(by+ty)/2-1} ${bx} ${by} Z`,'#efe6cc',INK,0.8)}};
/* the voice: rings that rise and widen and fade, warm or green */
const voice=(x,y,t,col,n=5,rise=60,sp=0.5)=>{for(let k=0;k<n;k++){const f=((t*sp+k/n)%1),yy=y-f*rise,r=6+f*30;g.save();g.globalAlpha=(1-f)*0.85;
  g.beginPath();g.ellipse(x,yy,r,r*0.34,0,Math.PI*1.05,Math.PI*1.95);g.strokeStyle=col;g.lineWidth=2.4;g.stroke();
  spiral(x+r*0.92,yy-r*0.12,3+f*3,1.4,col,1,1,f*4);spiral(x-r*0.92,yy-r*0.12,3+f*3,1.4,col,1,-1,f*4);g.restore()}};
/* the king kneeling in profile, facing right, leaning in; one hand on the bed's edge */
const kingKneelSide=(x,y,s,t,hand)=>{g.save();g.translate(x,y);g.scale(s,s);const br=Math.sin(t*1.2)*0.7;
  E(2,1,34,4,0,'rgba(0,0,0,0.28)');
  const cg=g.createLinearGradient(0,-80,0,0);cg.addColorStop(0,'#9a2a2a');cg.addColorStop(1,'#6a1a1c');
  P(`M-34 0 C-36 -18 -28 -36 -16 -48 C-10 -58 -2 -68 8 ${-72+br} C14 -73 20 -68 18 -62 C14 -48 18 -32 28 -16 C32 -8 34 -3 34 0 C12 4 -14 4 -34 0 Z`,cg,INK,1.1);
  {const D=`M-34 0 C-36 -18 -28 -36 -16 -48 C-10 -58 -2 -68 8 ${-72+br} C14 -73 20 -68 18 -62 C14 -48 18 -32 28 -16 C32 -8 34 -3 34 0 C12 4 -14 4 -34 0 Z`;K.inside(D,()=>{for(const[a,b]of[['M0 -62 C-16 -44 -26 -20 -26 4',1],['M4 -62 C-6 -40 -12 -18 -11 4',1],['M10 -62 C4 -40 4 -18 5 4',1],['M14 -56 C10 -36 18 -16 22 4',1]]){P(a,null,'rgba(25,2,6,0.6)',0.9)}for(const[x,y]of[[-3,-46],[7,-44],[-14,-31],[-1,-30],[12,-29],[-22,-17],[-7,-16],[8,-16],[21,-15]]){K.triskele(x,y,1.9,'#dca63c',0.6,x);C(x,y,0.6,'#f8dc8c')}});K.hem(D,u=>[-36+72*u,-4.8+Math.sin(u*Math.PI)*3.6],15,8.6,{band:'#22403a',ink:'#0e211d'})}
  {const D=`M-3 ${-67+br} C0 ${-75+br} 18 ${-76+br} 21 ${-66+br} C20 ${-59+br} 4 ${-56+br} -3 ${-67+br} Z`;P(D,'#efe2c4',INK,0.9);K.st.s=5;K.inside(D,()=>{for(let i=0;i<46;i++){const q=-2+K.R()*22,w=-73+br+K.R()*14;P(`M${q} ${w} l${(K.R()-0.5)*1.6} 2.6`,null,i%2?'#fffaf0':'#b3946a',0.5)}});P(D,null,INK,0.9)}
  const[hx,hy]=[(hand[0]-x)/s,(hand[1]-y)/s];K.sleeve(14,-60,hx+3,hy-1,{c1:'#3f7a68',c2:'#17362f',band:'#7a1f22',w:4.6,droop:9,bell:4,k:1.12,skin:'#e9bd96'});
  // his head bowed toward her: hair, the line of the face and nose, the crown
  g.save();g.translate(18,-82+br);g.rotate(0.42);
  sprite(g,'kheadK',-16,-34,16,18,(K,o)=>{o.scale(-1,1);o.translate(0,140);FIG.kingHead(K,o,1,true)});
  g.restore();g.restore()};
return Object.assign({},K,{floorMouth,voice,kingKneelSide})}

/* i. A voice came up through root and stone and said my name, his way, */
function ch6Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K6(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
const MX=360,MY=332;
if(on('back')){K.hallNight(61,1,0);K.canopyBed(200,336,170,1.05)}
if(on('live')){const op=ez((t-1)/4);
  K.sleeper(200,298,0.9,t,false,false);
  // the floor opens: a mouth in the boards
  K.floorMouth(MX,MY,8+op*56,t);
  // and it speaks: the voice rises out of it, gold, the colour of his voice
  if(t>3.5)K.voice(MX,MY-8,t-3.5,'rgba(255,214,120,1)',5,110,0.42);
  // eyes in the dark under the floor
  for(const[x,y,r,at]of[[MX-22,MY-2,5,6],[MX+20,MY+3,5.4,7.5]]){const o=ez((t-at)/1.2);if(o>0)bigEye(K,g,x,y,r,o,t)}
  // the dog stands between the mouth and the bed and growls at it
  K.dog(498,354,2.6,t,false,0.25,-1);
  // she has sat up in the bed, to hear it
  }
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:561,pal:'grey'})}
}

/* ii. the way he said it every dawn. */
function ch6Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K6(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
if(on('back')){K.hallNight(62,0,1);K.canopyBed(310,336,210,1.2)}
if(on('live')){
  K.sleeper(310,296,1.04,t,false,false);
  // a morning that was: he kneels at her bedside, as he did every dawn, and says her name into her hair
  K.kingKneelSide(204,352,1.0,t,[244,300]);
  const say=ez((t-2)/2);if(say>0)K.voice(240,262,t-2,'rgba(250,215,120,0.95)',4,44,0.35);
  // it is remembered: the warm haze of it, the edges gone soft
  g.save();g.globalCompositeOperation='screen';const hz=g.createRadialGradient(320,250,40,320,250,320);hz.addColorStop(0,'rgba(255,220,150,0.28)');hz.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=hz;g.fillRect(0,0,640,364);g.restore();
  const vg=g.createRadialGradient(320,220,140,320,220,380);vg.addColorStop(0,'rgba(60,40,20,0)');vg.addColorStop(1,'rgba(60,40,20,0.55)');g.fillStyle=vg;g.fillRect(0,0,640,364);
  K.st.s=621;for(let i=0;i<24;i++){const x=R()*640,y=R()*364,f=(t*0.08+R())%1;C(x,y-f*30,0.8+R()*1.4,`rgba(255,235,180,${0.6*(1-f)})`)}}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:562,pal:'day'})}
}

/* iii. He'd gone. It meant to stay. */
function ch6Page3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K6(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
const MX=392,MY=330;
if(on('back')){K.hallNight(63,0,1);K.canopyBed(196,336,170,1.05)}
if(on('live')){const op=ez((t-0.5)/5);
  // his side of the bed is empty; his crown lies on the floor where he left it
  crownOn(K,g,512,356,1.5);
  // the mouth stays, and grows, and looks
  K.floorMouth(MX,MY,44+op*34,t);
  if(t>2)K.voice(MX,MY-8,t-2,'rgba(120,255,150,0.9)',5,70,0.4);
  for(const[x,y,r,at]of[[MX-30,MY-2,6,3],[MX+28,MY+4,6.4,4],[MX,MY+12,5,6]]){const o=ez((t-at)/1.2);if(o>0)bigEye(K,g,x,y,r,o,t)}
  // she stands between it and her daughter, arms out; the child holds on to her skirt; the dog growls beside them
  K.aineBack(196,352,1.0,t);
  K.queenBack(244,354,1.0,{t,hand:[204,268],hand2:[284,268]});
  K.dog(298,358,2.5,t,false,0.2,1)}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:563,pal:'grey'})}
}

/* ===================== Book VII: too many teeth ===================== */
function K7(g){const K=K6(g);const{TAU,INK,SKIN,R,P,C,E,spiral}=K;
/* a row of teeth along a curve: too many, too long, and not quite white */
const teeth=(x0,y0,x1,y1,n,len,down=1,col='#efe6cc')=>{for(let i=0;i<n;i++){const f=(i+0.5)/n,x=x0+(x1-x0)*f,y=y0+(y1-y0)*f+Math.sin(f*Math.PI)*len*0.4*down,w=(x1-x0)/n*0.55,l=len*(0.7+((i*7)%5)/8);
  P(`M${x-w} ${y} L${x+w*0.1} ${y+l*down} L${x+w} ${y} Z`,col,'rgba(20,10,8,0.9)',0.6)}};
/* a lord at the table, seen against the fire: a black shape, a rim of firelight, no face.
   raise: 0…1 a bone lifted to the mouth; laugh: 0…1 the head thrown back; fang: 0…1 the teeth that show in the dark of him */
const lord=(x,y,s,t,o={})=>{const{raise=0,laugh=0,fang=0,crown=false,side=1,hunch=0.5}=o;g.save();g.globalAlpha=1;g.translate(x,y);g.scale(s,s);
  const ink='#0c0608',rim='rgba(255,150,60,0.85)';
  // hunched over the table: shoulders high, the head pushed forward and down
  P(`M-26 0 C-27 -14 -24 -28 -14 ${-36+hunch*6} C-8 ${-40+hunch*4} 8 ${-40+hunch*4} 14 ${-36+hunch*6} C24 -28 27 -14 26 0 Z`,ink,rim,1.1);
  const jerk=Math.sin(t*23+x)*raise*0.8;
  const hx=laugh*2*side+jerk,hy=-44+hunch*8-laugh*4;g.save();g.translate(hx,hy);g.rotate(-laugh*0.4*side+hunch*0.1*side);
  E(0,0,9.5,11,0,ink,rim,1);
  if(crown)P('M-8 -7 L-8.6 -15 L-4 -10 L0 -17 L4 -10 L8.6 -15 L8 -7 Z','#1a0e08','rgba(255,190,80,0.9)',1);
  // the mouth opening in the dark of him, and what is in it
  if(fang>0||laugh>0||raise>0.5){const m=2+laugh*6+raise*2;P(`M-7 3 Q0 ${3+m*2} 7 3 Q0 ${3+m*0.5} -7 3 Z`,'#4a0608','rgba(255,90,60,0.7)',0.6);
    if(fang>0){g.save();g.globalAlpha=Math.min(1,fang*1.4);teeth(-7,3.2,7,3.2,8,3+fang*6,1);teeth(-6.2,3+m*1.6,6.2,3+m*1.6,7,2+fang*5,-1);g.restore()}}
  g.restore();
  // the arm: a great bone, raw meat on it, lifted and torn at
  if(raise>0){const ax=14*side,ay=-28,hx2=hx+(8-raise*3)*side,hy2=hy+16-raise*10;P(`M${ax} ${ay} Q${ax+12*side} ${ay+8} ${hx2} ${hy2}`,null,ink,7);P(`M${ax} ${ay} Q${ax+12*side} ${ay+8} ${hx2} ${hy2}`,null,rim,0.8);
    g.save();g.translate(hx2,hy2);g.rotate(-0.7*side);P('M-3 -14 C-7 -16 -7 -20 -3 -20 C0 -19 1 -16 1 -13 L1 13 C4 14 5 18 1 18 C-2 18 -3 15 -3 14 Z','#e8dcc4',INK,0.7);
    P('M-8 -6 C-10 2 -6 10 1 10 C6 8 7 -2 3 -8 C0 -11 -5 -10 -8 -6 Z','#9a1418','#3a0608',0.7);E(-2,-2,2.4,3.4,0.3,'#d86060');
    const dr=((t*1.3+x*0.01)%1);E(-3,10+dr*30,1.2,1.8+dr,0,'rgba(140,10,14,'+(1-dr)+')');g.restore()}
  g.restore()};
/* the shadow a lord throws on the wall behind him: huge, and its jaw opens wider than a man's can */
const wallShadow=(x,y,s,t,open)=>{g.save();g.translate(x,y);g.scale(s,s);g.globalAlpha=0.82;const ink='#050203';
  P('M-40 40 C-40 10 -30 -6 -14 -12 L14 -12 C30 -6 40 10 40 40 Z',ink);
  g.save();g.translate(0,-30);g.rotate(-open*0.2);
  P(`M-18 6 C-22 -10 -14 -26 0 -27 C14 -26 22 -10 18 6 C10 ${8} -10 ${8} -18 6 Z`,ink);
  // the jaw drops, too far
  P(`M-16 6 C-14 ${12+open*22} 14 ${12+open*22} 16 6 Z`,ink);
  if(open>0.1){g.globalAlpha=0.9;teeth(-15,7,15,7,9,4+open*6,1,'rgba(230,220,200,0.85)');teeth(-13,6+open*20,13,6+open*20,8,3+open*5,-1,'rgba(230,220,200,0.85)')}
  g.restore();g.restore()};
/* Brigid running, in profile, to the left, the child held to her: the gown and her hair streaming back */
const runner=(x,y,s,t,ghost=1)=>{g.save();g.translate(x,y);g.scale(s,s);const ph=t*9,bob=Math.abs(Math.sin(ph))*3;g.translate(0,-bob);g.globalAlpha=ghost;
  if(ghost===1)E(6,bob+1,30,3.6,0,'rgba(0,0,0,0.4)');
  g.rotate(-0.12);
  // hair, long, streaming back in many strands
  for(let k=0;k<16;k++){const w=Math.sin(t*8+k*0.4)*5,y0=-106+k*1.35,len=54+k*2.4+(k%3)*5;const d=`M-2 ${y0} C${16} ${y0-6+w*0.3} ${len*0.6} ${y0+4+w} ${len} ${y0+10+w*1.6}`;P(d,null,INK,3);P(d,null,['#b64f1b','#d9702a','#93380f','#f0923e'][k%4],2);P(d,null,'rgba(255,200,130,0.5)',0.4)}
  // the gown, blown back, the legs under it in stride
  const st=Math.sin(ph)*12;const dc=g.createLinearGradient(0,-90,0,0);dc.addColorStop(0,'#fbf6ea');dc.addColorStop(1,'#d8ccb2');
  const fl=Math.sin(t*6)*7;
  P(`M-6 -86 C-14 -60 -22 -30 ${-30-st*0.6} 0 L${-12-st} 0 C-5 -18 4 -18 ${12+st} 0 L${56+fl} -10 C${70+fl} -20 ${62+fl} -26 ${52+fl} -24 C36 -44 20 -66 8 -88 Z`,dc,INK,1.1);
  for(const[a0,a1]of[[0,-60],[14,-50],[28,-34]])P(`M${a0} ${a1} C${a0+12} ${a1+16} ${a0+26} ${a1+30} ${a0+40+fl} ${a1+44}`,null,'rgba(120,100,70,0.4)',0.9);
  {const D=`M-6 -86 C-14 -60 -22 -30 ${-30-st*0.6} 0 L${-12-st} 0 C-5 -18 4 -18 ${12+st} 0 L${56+fl} -10 C${70+fl} -20 ${62+fl} -26 ${52+fl} -24 C36 -44 20 -66 8 -88 Z`;if(ghost===1){K.folds(D,[`M-2 -70 C-8 -46 -16 -22 ${-22-st*0.6} 2`,`M4 -70 C6 -44 14 -20 ${24+st*0.6} -2`,`M6 -76 C18 -52 34 -32 ${50+fl} -14`],0.9);K.sprigs(D,[[-8,-52],[2,-50],[12,-48],[-14,-32],[-1,-32],[13,-31],[27,-29],[-20,-16],[21,-14],[37,-16]],1.1);K.hem(D,u=>[-32-st*0.6+u*20-st*0.4*u,-4],6,8);K.hem(D,u=>[10+st+u*(50+fl-st),-4-u*11],12,8)}}
  if(0)P(`M${-29-st*0.6} -2 L${-12-st} -2 M${12+st} -2 L${55+fl} -11`,null,'#3f8f58',1.8);
  // the child, held high against her, looking back over her mother's shoulder: copper hair, the ribbon flying
  E(-10,-72,11,14,0.25,'#f4ecda',INK,1);if(ghost===1)K.plait(u=>[-19+u*17,-62+Math.sin(u*3)*2],6,1.2,0.9,GOLD1,GOLD2,'#173a24');
  g.save();g.translate(-5,-92);g.rotate(0.3);g.scale(0.92,0.92);sprite(g,'chd',-13,-13,13,22,FIG.childHead);g.restore();
  const rb=Math.sin(t*8)*5;for(const o of[0,6]){const d=`M-2 -95 C14 ${-98+rb+o} 30 ${-92+rb+o} 48 ${-98+rb*1.4+o}`;P(d,null,INK,3.4);P(d,null,'#2bbf6a',2)}
  // her arms round the child
  K.hand(-15,-55,0.5,1.05);P('M-2 -84 C-24 -82 -30 -64 -19 -57',null,INK,7.4);P('M-2 -84 C-24 -82 -30 -64 -19 -57',null,'#fbf4e4',5.8);P('M-21.6 -53.6 L-17.6 -60',null,INK,3);P('M-21.6 -53.6 L-17.6 -60',null,'#e6b84c',1.7);
  // her head bent forward, in profile: the line of the face, no more
  g.save();g.translate(-6,-104);g.rotate(-0.3);E(0,0,8.4,9.8,0,'#c4571e',INK,0.9);K.st.s=4;g.save();g.beginPath();g.ellipse(0,0,8.4,9.8,0,0,TAU);g.clip();for(let k=0;k<14;k++)P(`M-5 ${-9+k*0.6} C2 ${-11+k*1.5} 6 ${-8+k*1.5} 10 ${-6+k*1.4}`,null,k%3?'rgba(110,38,10,0.6)':'#ffb468',0.5);g.restore();P('M-6.6 -4 C-8.6 -2 -8.8 1 -8.2 3 L-10.6 5.6 L-8.2 6.6 C-8.4 9 -7.2 10.6 -5.2 11 C-4.2 7 -4.2 -1 -6.6 -4 Z',SKIN,INK,0.8);
  for(let k=0;k<7;k++)K.leaf(-6+k*2.2,-9,7,-1.57+(k-3)*0.25,k%2?'#5a9a3a':'#3f7f30');for(let k=0;k<4;k++)K.blossom(-4.6+k*3,-10,2,k%2?'#f9b4c6':'#fff','#e8b030');P('M-7.6 1 Q-6.6 2 -5.4 1.2',null,INK,0.7);g.restore();
  g.restore()};

/* a lord at the table as a man: shoulders, a neck, a head with a jaw, arms on the board; black against the fire, eyes that catch the light.
   pose: "feed" (bent down into the meat like a beast, tearing), "laugh" (upright, head back, jaw open), "still" (upright, looking at us) */
const man=(x,y,s,t,o={})=>{const{pose='still',k=0,crown=false,grin=0,fang=0,eyes=1,look=0,blood=1}=o;g.save();g.globalAlpha=1;g.translate(x,y);g.scale(s,s);
  const ink='#0c0608',rim='rgba(255,140,55,0.9)';
  const feed=pose==='feed',lau=pose==='laugh'?Math.max(0,Math.sin(t*3.2+k*1.3)):0;
  const tear=feed?Math.max(0,Math.sin(t*6+k*2.1)):0;
  // the arms on the board, elbows out
  P(`M-26 -44 C-38 -36 -42 -18 -40 -2 L-24 -2 C-26 -14 -24 -26 -18 -34 Z`,ink,rim,1);
  P(`M26 -44 C38 -36 42 -18 40 -2 L24 -2 C26 -14 24 -26 18 -34 Z`,ink,rim,1);
  if(feed){P('M-40 -2 C-30 2 -14 2 -6 -2',null,ink,7);P('M40 -2 C30 2 14 2 6 -2',null,ink,7);P('M-12 0 l-3 4 M-8 0 l-1 5 M12 0 l3 4 M8 0 l1 5',null,'rgba(255,140,55,0.7)',1.2)}
  // the body: hunched high over the board when it feeds
  if(feed)P(`M-30 0 C-35 -22 -32 -40 -24 ${-48-tear*3} C-14 ${-58-tear*3} 14 ${-58-tear*3} 24 ${-48-tear*3} C32 -40 35 -22 30 0 Z`,ink,rim,1.1);
  else P('M-28 0 C-29 -22 -30 -40 -24 -48 C-17 -54 -8 -56 0 -56 C8 -56 17 -54 24 -48 C30 -40 29 -22 28 0 Z',ink,rim,1.1);
  // the head: bowed down in front of the chest into the meat, or up
  let hx=0,hy=-74,rot=0;
  if(feed){hy=-30+tear*6;hx=Math.sin(t*9+k)*2.4;rot=Math.sin(t*7+k)*0.15}
  if(pose==='laugh'){hy=-74-lau*4;rot=-lau*0.35*(k%2?1:-1)}
  if(pose==='still')rot=look*-0.04;
  g.save();g.translate(hx,hy);g.rotate(rot);
  if(!feed)P('M-6 8 L-6 16 L6 16 L6 8 Z',ink,rim,0.8);
  if(feed){
    // seen from above as it bends: the crown of the head, the hair, the jaw down in the meat
    P('M-11 -6 C-12 -16 12 -16 11 -6 C12 4 6 12 0 13 C-6 12 -12 4 -11 -6 Z',ink,rim,1);
    for(const a of[-7,-3,1,5])P(`M${a} -12 C${a-1} -6 ${a+1} 0 ${a} 6`,null,'rgba(255,140,55,0.25)',0.8);
    if(eyes){bigEye(K,g,-4.6,5,2.6,1,t+k);bigEye(K,g,4.6,5,2.6,1,t+k+0.4)}
    teeth(-6,12,6,12,6,3+tear*2,1);
    // it tears, and the blood spurts from the mouth
    if(blood)for(let d=0;d<11;d++){const p=((t*1.4+d*0.091+k*0.37)%1),ang=-Math.PI/2+(d-5)*0.3,v=26+(d%3)*8;const bx=Math.cos(ang)*v*p*1.2,by=12+Math.sin(ang)*v*p+70*p*p;
      E(bx,by,2.4*(1-p*0.4),3.2*(1-p*0.4),ang,`rgba(170,6,12,${1-p})`)}
  } else {
    // a long head with a jaw: no face but the eyes, and whatever the mouth does
    P('M-11 -12 C-12 -24 12 -24 11 -12 C12 0 9 10 0 13 C-9 10 -12 0 -11 -12 Z',ink,rim,1);
    P('M-11 -14 C-14 -8 -14 2 -12 6 M11 -14 C14 -8 14 2 12 6',null,'rgba(255,140,55,0.4)',1);
    if(crown)P('M-10 -18 L-11 -29 L-5 -22 L0 -31 L5 -22 L11 -29 L10 -18 Z','#1a0e08','rgba(255,190,80,0.95)',1.1);
    if(eyes){bigEye(K,g,-4.6+look,-8,2.7,1,t+k);bigEye(K,g,4.6+look,-8,2.7,1,t+k+0.4)}
    const open=pose==='laugh'?lau:grin;
    if(open>0.02&&pose!=='laugh'){// the grin: from ear to ear, lips drawn back off too many teeth, wet
      const w=5+open*9,m=open*7;P(`M${-w-1} 1 Q0 ${3+m*2.2} ${w+1} 1 Q0 ${4+m*0.2} ${-w-1} 1 Z`,'#2a0204','#7a0c10',1);
      g.save();g.globalAlpha=Math.min(1,open*1.6+fang);teeth(-w,2.2,w,2.2,Math.round(8+w),3+open*4.4,1);teeth(-w*0.85,1+m*1.9,w*0.85,1+m*1.9,Math.round(7+w),2.4+open*3.6,-1);g.restore();
      P(`M${-w-1} 1 C${-w-3} -1 ${-w-3} -3 ${-w-2} -4 M${w+1} 1 C${w+3} -1 ${w+3} -3 ${w+2} -4`,null,'rgba(255,90,60,0.6)',0.8);
      const dr=(t*0.7)%1;E(-w*0.4,3+m*2+dr*10,0.8,1.2+dr,0,`rgba(200,190,170,${0.8-dr*0.8})`)}
    else if(open>0.02){const m=open*9,w=8;P(`M${-w} 3 Q0 ${3+m*1.6} ${w} 3 Q0 ${3+m*0.4} ${-w} 3 Z`,'#3a0408','rgba(255,90,60,0.8)',0.6);
      g.save();g.globalAlpha=Math.min(1,open*1.6+fang);teeth(-w,3.2,w,3.2,Math.round(5+w),2+open*3+fang*3,1);if(pose==='laugh')teeth(-w*0.9,3+m*1.25,w*0.9,3+m*1.25,Math.round(4+w),2+open*3,-1);g.restore()}
  }
  g.restore();g.restore()};
/* ominous signs on the wall, dark red: hooked spirals, broken knots, strokes like ogham cut across */
const signs=(x,y,s,t,seed)=>{K.st.s=seed;g.save();g.translate(x,y);g.scale(s,s);const col=`rgba(170,16,26,${0.7+0.2*Math.sin(t*2+seed)})`;g.shadowColor='rgba(255,40,30,0.6)';g.shadowBlur=6;
  spiral(0,0,12,2.2,col,2.2,1,0);spiral(16,10,8,1.8,col,2,-1,1);spiral(-16,10,8,1.8,col,2,-1,2);
  P('M-26 -18 L26 -18 M-20 -18 l-6 -10 M-8 -18 l-4 -12 M4 -18 l4 -12 M16 -18 l6 -10',null,col,2.2);
  P('M-30 24 L-18 34 L-6 24 L6 34 L18 24 L30 34',null,col,2);
  g.restore()};
return Object.assign({},K,{teeth,lord,wallShadow,runner,man,signs})}

/* the feasting hall at night: the great hearth behind the table, the table across the front */
function feastBack(K,g,t,seed){const{INK,P,C,E,R}=K;K.st.s=seed;
  g.fillStyle='#0a0606';g.fillRect(0,0,640,364);
  // the back wall: woven living wood, dark
  for(let y=20;y<250;y+=26)for(let x=-20;x<660;x+=40){P(`M${x} ${y} C${x+10} ${y-8} ${x+30} ${y+8} ${x+40} ${y}`,null,'#2a1a12',7);P(`M${x} ${y} C${x+10} ${y-8} ${x+30} ${y+8} ${x+40} ${y}`,null,'#3a2418',4)}
  // the fire lights the wall, all along
  const wl=g.createRadialGradient(320,240,20,320,200,360);wl.addColorStop(0,'rgba(255,140,50,0.42)');wl.addColorStop(0.55,'rgba(160,50,20,0.22)');wl.addColorStop(1,'rgba(40,10,6,0.05)');g.fillStyle=wl;g.fillRect(0,0,640,300);
  // the hearth: a great arch of fire behind the head of the table
  P('M250 250 L250 140 C250 100 390 100 390 140 L390 250 Z','#140a06',INK,2);
  const fg=g.createRadialGradient(320,230,10,320,200,160);fg.addColorStop(0,'rgba(255,170,60,0.9)');fg.addColorStop(0.3,'rgba(200,70,20,0.55)');fg.addColorStop(1,'rgba(120,20,10,0)');g.fillStyle=fg;g.fillRect(120,60,400,260);
  // the floor
  P('M-10 290 L650 290 L650 372 L-10 372 Z','#1a0e0a',INK,1)}
function fire(K,g,t,x,y,w){const{P}=K;for(let k=0;k<9;k++){const f=k/8,fx=x-w/2+f*w,h=(30+Math.sin(t*9+k*1.7)*10+Math.sin(t*5.3+k)*8)*(1-Math.abs(f-0.5)*1.2);
  P(`M${fx-8} ${y} C${fx-6} ${y-h*0.5} ${fx+Math.sin(t*7+k)*4} ${y-h*0.8} ${fx+Math.sin(t*6+k)*5} ${y-h} C${fx+4} ${y-h*0.6} ${fx+8} ${y-h*0.3} ${fx+8} ${y} Z`,k%2?'rgba(255,140,40,0.9)':'rgba(255,210,90,0.85)')}}
function feastTable(K,g,t,meatN=4){const{INK,P,C,E,R}=K;
  const tg=g.createLinearGradient(0,258,0,320);tg.addColorStop(0,'#3a2212');tg.addColorStop(1,'#120804');P('M40 258 L600 258 L640 330 L0 330 Z',tg,INK,1.4);
  P('M40 258 L600 258',null,'rgba(255,150,60,0.6)',1.4);g.translate(0,8);
  // the bread nobody touches, in the light at the front
  for(const x of[120,236,404,520]){E(x,262,15,7,0,'#c8904a',INK,0.9);P(`M${x-9} 259 l5 -2 M${x-2} 258 l5 -2 M${x+5} 259 l5 -2`,null,'#8a5a2a',0.9)}
  // the platters of raw meat
  for(const x of[172,300,348,468].slice(0,meatN)){E(x,268,22,7,0,'#6a6a70',INK,1);E(x,264,15,6,0,'#8a1418','#3a0608',0.8);E(x-4,262,6,2.4,0.2,'#c84a4a');P(`M${x+6} 262 C${x+10} 258 ${x+14} 258 ${x+16} 262`,null,'#e8dcc4',2.2)}
  // goblets
  for(const x of[146,268,378,494]){P(`M${x-5} 248 L${x+5} 248 L${x+2} 256 L${x+1} 262 L${x+4} 264 L${x-4} 264 L${x-1} 262 L${x-2} 256 Z`,'#8a7040',INK,0.7)}g.translate(0,-8)}

/* heaps of rotten meat on the board: grey-green and purple, maggots in them, flies over them */
function rotHeap(K,g,x,y,s,t,seed){const{P,E,C,R,INK}=K;K.st.s=seed;g.save();g.translate(x,y);g.scale(s,s);
  for(let k=0;k<7;k++){const ox=(R()-0.5)*26,oy=(R()-0.5)*6-k*0.8,rx=6+R()*7,ry=3+R()*3;E(ox,oy,rx,ry,R()-0.5,['#5a2a30','#6a4a38','#4a5236','#7a2428','#3e3a2a'][k%5],'rgba(10,4,4,0.9)',0.6)}
  for(let k=0;k<5;k++){const ox=(R()-0.5)*24,oy=-2+(R()-0.5)*5;E(ox,oy,2.4,1,R(),'#8a1418')}
  for(let k=0;k<9;k++){const ox=(R()-0.5)*26+Math.sin(t*2+k)*0.8,oy=-3+(R()-0.5)*6;E(ox,oy,1.1,0.5,R()*3,'#e8e0c8')}
  for(let k=0;k<4;k++){const a=t*(3+k)+k*2,r=10+k*3;C(Math.cos(a)*r,-14-k*3+Math.sin(a*1.7)*4,0.9,'#1a1010')}
  g.restore()}
/* the hall turned wrong, painted like a bad dream: walls that lean and break into sharp planes, light painted on in shards,
   a window like a torn mouth, and the old signs cut dark red into all of it */
function wrongHall(K,g,t,seed){const{P,R,INK}=K;K.st.s=seed;
  // the planes of the wall: leaning slabs, black and blood-brown, sharp-edged
  const cols=['#1a0a0a','#2a0e0e','#140608','#341210','#200a0c'];
  for(let k=0;k<9;k++){const x=-40+k*84+(R()-0.5)*20,w=70+R()*30,l1=(R()-0.5)*90,l2=(R()-0.5)*60;
    P(`M${x} 300 L${x+l1} ${20+R()*30} L${x+w+l2} ${10+R()*40} L${x+w} 300 Z`,cols[k%5],'rgba(120,20,20,0.6)',1.4)}
  // shards of light painted on the walls, as if the light itself were crooked
  for(let k=0;k<6;k++){const x=R()*640,y=20+R()*140,w=10+R()*18,h=60+R()*90,lean=(R()-0.5)*50;P(`M${x} ${y} L${x+w} ${y+8} L${x+w*0.6+lean} ${y+h} L${x-w*0.3+lean} ${y+h-10} Z`,'rgba(255,170,90,0.16)','rgba(255,190,120,0.25)',0.6)}
  // a window like a torn mouth, high on the wall
  P('M440 40 L500 30 L520 70 L498 118 L470 96 L446 120 L430 80 Z','#2a0608','#6a1418',2);P('M446 56 L496 48 L506 76 L486 104 L470 88 L452 106 L442 80 Z','#7a1014');
  // the signs, cut dark red, with a dull light in the cuts
  for(const[x,y,sc,sd]of[[70,90,1.0,1],[196,54,0.8,2],[330,120,0.7,6],[580,96,1.0,4],[300,30,0.6,5],[560,200,0.6,7],[60,210,0.7,8]])K.signs(x,y,sc,t,seed+sd);
  // the floor in zigzags
  for(let k=0;k<14;k++){const x=k*50-10;P(`M${x} 300 L${x+25} 330 L${x+50} 300`,null,'rgba(120,20,20,0.35)',2)}}
function rotTable(K,g,t,x0,x1,heaps){const{P,E,INK}=K;
  const tg=g.createLinearGradient(0,262,0,330);tg.addColorStop(0,'#3a2212');tg.addColorStop(1,'#120804');P(`M${x0} 262 L${x1} 262 L${x1+30} 330 L${x0-24} 330 Z`,tg,INK,1.4);
  P(`M${x0} 262 L${x1} 262`,null,'rgba(255,150,60,0.6)',1.4);
  heaps.forEach((x,k)=>{rotHeap(K,g,x,270,1.15,t,731+k);P(`M${x+4} 272 C${x+6} 280 ${x+3} 290 ${x+5} ${296+Math.min(20,t*1.6)}`,null,'#6a0c10',2)});
  // the bread nobody touches, in the light at the front
  for(const x of[x0+30,x1-40]){E(x,276,14,6.4,0,'#c8904a',INK,0.9);P(`M${x-8} 273 l5 -2 M${x-1} 272 l5 -2 M${x+6} 273 l5 -2`,null,'#8a5a2a',0.9)}}
/* she watches from the dark at the edge of the hall: the only white thing in it, giving light */
function watcher(K,g,t,x,y,s){g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,y-70*s,0,x,y-70*s,90*s);gl.addColorStop(0,'rgba(240,250,255,0.35)');gl.addColorStop(1,'rgba(240,250,255,0)');g.fillStyle=gl;g.fillRect(x-100*s,y-170*s,200*s,200*s);g.restore();K.queenSide(x,y,s,t)}

/* i. The lords stopped eating bread. They ate the meat raw from the bone, */
function ch7Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K7(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
if(on('back')){feastBack(K,g,0,711);wrongHall(K,g,0,711)}
if(on('live')){fire(K,g,t,380,262,120);
  // they feed like beasts: bent down over the board, the face in the meat, tearing; the blood spurts
  [[214,0,1.05],[268,1,0.92],[324,2,1.1],[438,3,1.0],[494,4,1.12],[550,5,0.94]].forEach(([x,k,sc])=>K.man(x,264,sc,t,{pose:'feed',k}));
  // the king alone does not eat: he sits up and looks out of the picture
  K.man(380,262,1.3,t,{pose:'still',crown:true});
  rotTable(K,g,t,150,600,[214,268,324,438,494,550])}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:711,pal:'horror'})}
}

/* ii. and laughed across the table, and */
function ch7Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K7(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
if(on('back')){feastBack(K,g,0,712);wrongHall(K,g,0,712)}
if(on('live')){
  // their shadows on the wall, crooked, laughing wider than a man can
  const jaw=(k)=>Math.max(0,Math.sin(t*3.2+k*1.3))*ez((t-1)/3);
  for(const[x,sc,k,sk]of[[206,2.0,0,-0.45],[300,2.3,1,0.35],[470,2.3,2,-0.3],[560,2.0,3,0.5]]){g.save();g.translate(x,190);g.transform(1,0,sk,1,0,0);g.rotate(sk*0.25);K.wallShadow(0,0,sc,t,jaw(k)*(0.6+ez((t-5)/4)*0.7));g.restore()}
  fire(K,g,t,380,262,120);
  // the others go on feeding, the blood spurting
  [[214,0,1.05],[268,1,0.92],[324,2,1.1],[438,3,1.0],[494,4,1.12],[550,5,0.94]].forEach(([x,k,sc])=>K.man(x,264,sc,t+3,{pose:'feed',k}));
  // the king looks at her; and he grins, wider and wider, all teeth
  const gr=ez((t-2)/5);K.man(380,262,1.3,t,{pose:'still',crown:true,grin:0.3+gr*0.7,fang:gr,look:-2.2});
  rotTable(K,g,t+20,150,600,[214,268,324,438,494,550]);
  // she stands before them, the only white thing in the hall, and we see her from behind
  g.save();g.globalCompositeOperation='screen';const ql=g.createRadialGradient(268,290,0,268,290,120);ql.addColorStop(0,'rgba(240,250,255,0.38)');ql.addColorStop(1,'rgba(240,250,255,0)');g.fillStyle=ql;g.fillRect(140,160,260,210);g.restore();
  K.queenBack(268,360,1.0,{t:t*0.5})}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:712,pal:'horror'})}
}

/* iii. their teeth were not their own. — and she runs */
/** the last few pictures of a moving figure: drawn again only when its time has moved on */
const kept7=new Map();
function keep7(g,id,t,x,y,w,h,only,draw){
  const m=g.getTransform(),z=Math.max(1,Math.round(Math.hypot(m.a,m.b)*4)/4);if(id==='her')h=214;
  let k=kept7.get(id);if(!k||k.z!==z){k={z,at:0,ring:Array.from({length:only?1:12},()=>{const c=document.createElement('canvas');c.width=Math.ceil(w*z);c.height=Math.ceil(h*z);return{c,t:NaN}})};kept7.set(id,k)}
  let cur=k.ring[k.at];
  if(cur.t!==t){k.at=(k.at+1)%k.ring.length;cur=k.ring[k.at];cur.t=t;const q=cur.c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,cur.c.width,cur.c.height);q.setTransform(z,0,0,z,-x*z,-y*z);draw(q)}
  return{c:cur.c,ago:d=>{let b=null,e=0.05;for(const r of k.ring){const o=Math.abs(t-d-r.t);if(o<e&&r!==cur){e=o;b=r.c}}return b}}}
function ch7Page3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=K7(g),{TAU,INK,SKIN,R,P,C,E}=K;const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
if(on('back')){g.fillStyle='#080406';g.fillRect(0,0,640,364)}
if(on('live')){
  const sp=t*260;
  // the passage rushes past, and it is wrong: posts lean, wedges of dark cut across, the signs run along the walls
  const fl=g.createLinearGradient(0,280,0,364);fl.addColorStop(0,'#1c100a');fl.addColorStop(1,'#0e0806');P('M-10 284 L650 284 L650 372 L-10 372 Z',fl);
  for(let k=-1;k<9;k++){const x=((k*110+sp)%990+990)%990-180,lean=((k*37)%7-3)*14;P(`M${x-12} 284 L${x+lean-8} 24 L${x+lean+10} 24 L${x+12} 284 Z`,'#24140e','#5a1418',1.2);
    P(`M${x-12} 284 L${x+lean-8} 24`,null,'rgba(160,30,30,0.35)',1);
    if(k%2===0){const ty=150;P(`M${x+10} ${ty} l14 -4`,null,'#4a3020',3);const f=Math.sin(t*14+k)*2;P(`M${x+24} ${ty-18+f} C${x+30} ${ty-10} ${x+30} ${ty-4} ${x+24} ${ty-2} C${x+18} ${ty-4} ${x+18} ${ty-10} ${x+24} ${ty-18+f} Z`,'#ffb050');
      g.save();g.globalCompositeOperation='screen';const lg=g.createRadialGradient(x+24,ty-8,0,x+24,ty-8,70);lg.addColorStop(0,'rgba(255,160,60,0.4)');lg.addColorStop(1,'rgba(255,160,60,0)');g.fillStyle=lg;g.fillRect(x-50,ty-80,150,150);g.restore()}
    else K.signs(x+lean*0.5+40,90+(k%3)*40,0.7,t,740+k);
    P(`M${x+20} ${240} L${x+70} ${200} L${x+60} ${262} Z`,'rgba(10,2,4,0.5)')}
  // a key-pattern frieze along the foot of the wall, rushing by
  for(let k=0;k<30;k++){const x=((k*28+sp*1.1)%840)-100;P(`M${x} 280 l0 -12 l18 0 l0 8 l-8 0 l0 -4`,null,'rgba(150,20,28,0.7)',1.8)}
  for(let k=0;k<14;k++){const x=((k*53+sp*1.4)%700)-30;P(`M${x} ${290+(k*13)%60} l${-30-(k%3)*14} 0`,null,'rgba(255,200,140,0.18)',1.2)}
  // behind, the hall's door: firelight, the lords risen from the table, eyes and teeth, their shadows coming along the floor after her
  const dx=520,dw=90;const dg=g.createRadialGradient(dx,200,10,dx,200,140);dg.addColorStop(0,'rgba(255,150,50,0.95)');dg.addColorStop(1,'rgba(120,30,10,0)');g.fillStyle=dg;g.fillRect(dx-dw-40,40,dw*2+80,250);
  P(`M${dx-dw/2} 284 L${dx-dw/2} 120 C${dx-dw/2} 90 ${dx+dw/2} 90 ${dx+dw/2} 120 L${dx+dw/2} 284`,null,'#0a0606',8);
  g.save();g.beginPath();g.rect(-10,284,660,90);g.clip();const sl=g.createRadialGradient(dx,300,10,dx,300,420);sl.addColorStop(0,'rgba(255,140,50,0.7)');sl.addColorStop(0.5,'rgba(200,80,30,0.3)');sl.addColorStop(1,'rgba(120,30,10,0)');g.save();g.translate(dx,300);g.scale(1,0.3);g.translate(-dx,-300);g.fillStyle=sl;g.fillRect(dx-440,200,880,200);g.restore();g.restore();
  // the lords in the doorway, small and far: twelve pictures a second are enough for them
  {const m=keep7(g,'lords',Math.floor(t*12)/12,430,130,210,170,1,q=>{const k7=K7(q);[[494,0],[528,1],[562,2]].forEach(([x,k])=>k7.man(x,284,1.05,Math.floor(t*12)/12,{pose:'laugh',k,fang:1}))});g.drawImage(m.c,430,130,210,170)}
  const reach=ez(t/6);
  for(const[x0,w]of[[494,1],[528,1.3],[560,0.9]]){const len=140+reach*200;g.save();g.globalAlpha=0.92;P(`M${x0-14} 286 L${x0-len} ${300+w*20} L${x0-len+10} ${330+w*14} L${x0+12} 290 Z`,'#030102');
    g.save();g.translate(x0-len+14,312+w*16);g.rotate(Math.PI/2);K.wallShadow(0,0,0.55,t,0.8+0.2*Math.sin(t*5+x0));g.restore();g.restore()}
  // she runs, the child held to her
  // she is drawn once a frame; her two fading echoes are the pictures of a moment ago, not drawn again
  {const now=keep7(g,'her',t,170,150,330,364,0,q=>K7(q).runner(270,350,1.35,t));for(const[dt,dx,a]of[[0.12,30,0.18],[0.06,15,0.3]]){const e=now.ago(dt);if(e){g.save();g.globalAlpha=a;g.drawImage(e,170+dx,150,330,214);g.restore()}}g.drawImage(now.c,170,150,330,214)}
  const vg=g.createRadialGradient(260,220,90,260,220,400);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,0.75)');g.fillStyle=vg;g.fillRect(0,0,640,364)}
if(on('front')){K.frame({x0:80,x1:560,ys:150,yt:12,seed:713,pal:'horror'})}
}


/* ================= chapter III · The court: the golden time. Day, sun, the court around them, the daughter born ================= */
function KC(g){const K=K2(g);const{TAU,INK,SKIN,R,P,C,E,spiral,leaf,blossom}=K;
  /* a golden morning behind living wood: sky, sun, the far wood in leaf */
  const day=(horizon=196)=>{const{LG,halo,grass,cloud}=K;g.fillStyle=LG(0,0,0,horizon,[0,'#ffd97e'],[0.6,'#fff0b8'],[1,'#fdf8d8']);g.fillRect(0,0,640,364);
    g.save();g.translate(320,70);for(let k=0;k<32;k++){g.rotate(TAU/32);P(`M-3 -34 L-7 ${k%2?-150:-230} L7 ${k%2?-150:-230} L3 -34 Z`,'rgba(255,252,220,0.28)')}g.restore();halo(320,70,150,'255,246,190',0.7);C(320,70,28,K.RG(312,62,2,32,[0,'#fffdf0'],[1,'#ffdc74']),'#cf9a2c',1.4);C(320,70,23,null,'rgba(207,154,44,0.6)',0.8);spiral(320,70,18,2.6,'#dba73a',1.5);
    cloud(196,96,0.8,'rgba(255,255,244,0.85)','rgba(214,170,90,0.7)');cloud(452,88,0.7,'rgba(255,255,244,0.8)','rgba(214,170,90,0.7)');
    for(const[dy,c]of[[-66,'#c3d79c'],[-50,'#a9c880']]){let d=`M-5 ${horizon+4}`;for(let x=-5;x<=645;x+=10)d+=` L${x} ${horizon+dy+Math.sin(x*0.013+dy)*10}`;P(d+` L645 ${horizon+4} Z`,c,'rgba(60,80,30,0.35)',0.6)}
    for(let x=-20;x<680;x+=46)K.crown(x+(R()-0.5)*10,horizon-74+R()*16,28+R()*8,'#8ab848','#a6cf5e','#7a5a36',horizon);
    g.fillStyle=LG(0,horizon-60,0,horizon,[0,'rgba(255,246,190,0)'],[1,'rgba(255,246,190,0.5)']);g.fillRect(0,horizon-60,640,60);
    for(let x=0;x<680;x+=58)K.crown(x+(R()-0.5)*14,horizon-38+R()*16,30+R()*8,'#5f9e38','#86bd4c','#5a3e22',horizon+4);
    P(`M0 ${horizon} C160 ${horizon-8} 480 ${horizon-8} 640 ${horizon} L640 364 L0 364 Z`,LG(0,horizon,0,364,[0,'#b9d468'],[0.35,'#94c052'],[1,'#5c8c34']),INK,0.8);
    grass(1100,horizon+4,364);
    for(let i=0;i<100;i++){const x=R()*640,y=horizon+10+R()*(354-horizon),f=(y-horizon)/(364-horizon),k=0.7+f*0.7;P(`M${x} ${y+4*k} L${x} ${y}`,null,'#4a7a2a',0.7);blossom(x,y,(1.7+R())*k,['#fff','#f7b9cb','#ffe48a','#cdb8f2','#fff'][i%5],'#d99a2c')}};
  /* bunting: little flags on a cord, swinging */
  const bunting=(x0,y0,x1,y1,sag,t)=>{const n=14,pts=[];for(let i=0;i<=n;i++){const f=i/n;pts.push([x0+(x1-x0)*f,y0+(y1-y0)*f+Math.sin(f*Math.PI)*sag])}
    g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=INK;g.lineWidth=1.2;g.stroke();
    const cols=['#e8435a','#ffe46a','#5a8af0','#ffffff','#2bbf6a','#c070e0'];for(let i=0;i<n;i++){const[x,y]=pts[i],[x2,y2]=pts[i+1],mx=(x+x2)/2,sw=Math.sin(t*2.4+i)*2;P(`M${x+2} ${y} L${x2-2} ${y2} L${mx+sw} ${(y+y2)/2+13} Z`,cols[i%6],INK,0.7);C(mx+sw*0.35,(y+y2)/2+4.4,1.5,['#ffe46a','#e8435a','#ffffff','#e8435a','#ffe46a','#ffffff'][i%6]);P(`M${x+3} ${y+2} L${x2-3} ${y2+2}`,null,'rgba(255,255,255,0.6)',0.8)}};
  /* the swaddled child, held: a white bundle and a small copper head */
  const bundle=(x,y,s=1,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);K.halo(0,0,42,'255,250,210',0.6);sprite(g,'baby',-32,-16,20,14,FIG.baby);g.restore()};
  /* a young apple tree, growing from nothing to full blossom as g goes 0 → 1 */
  const youngTree=(x,y,gw,t,seed)=>{if(gw<=0)return;g.save();g.translate(x,y);g.scale(gw,gw);K.st.s=seed;
    const z=Math.max(1,Math.round(gw*2)/2);sprite(g,'yt'+seed,-34,-78,34,6,(K,o)=>{const{P,C,E,R,leaf,blossom,RG,LG,spiral}=K;K.st.s=seed;P('M-4.4 1 C-2.2 -12 -3 -28 -1.4 -42 L1.4 -42 C3 -28 2.2 -12 4.4 1 C2 -0.4 -2 -0.4 -4.4 1 Z',LG(-4,0,4,0,[0,'#4c2e16'],[0.6,'#a07444'],[1,'#5e3c1e']),INK,0.9);const b='M0 -24 C-6 -30 -10 -32 -14 -38 M0 -30 C5 -34 9 -38 12 -44 M0 -36 C-1 -42 0 -48 1 -54';P(b,null,INK,2.6);P(b,null,'#8a6038',1.5);spiral(0,-14,1.6,1.3,'#3e2412',0.6);
      const L=[[-13,-44,13],[12,-47,13.5],[0,-58,15],[-6,-52,11],[7,-55,11],[0,-44,11]];for(const[x,y,q]of L)C(x,y,q+0.9,INK);for(const[x,y,q]of L)C(x,y,q,RG(x+q*0.3,y-q*0.4,1,q*1.15,[0,'#b8dc6c'],[0.5,'#6fae40'],[1,'#33702a']));
      for(let i=0;i<150;i++){const l=L[i%6],a=R()*TAU,d=Math.sqrt(R())*l[2]*0.95,x=l[0]+Math.cos(a)*d,y=l[1]+Math.sin(a)*d;leaf(x,y,3.4,R()*TAU,(x-l[0])-(y-l[1])>3?'#cbe77e':i%2?'#82bb48':'#3f7d2f',false)}for(let i=0;i<44;i++){const l=L[i%6],a=R()*TAU,d=Math.sqrt(R())*l[2]*0.85;blossom(l[0]+Math.cos(a)*d,l[1]+Math.sin(a)*d,1.7+R()*1.1,R()<0.4?'#fff':'#f6b2c4','#d8a040')}});
    g.restore();if(gw<1){g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,y-20,0,x,y-20,40);gl.addColorStop(0,`rgba(255,236,140,${(0.6*(1-gw)).toFixed(3)})`);gl.addColorStop(1,'rgba(255,236,140,0)');g.fillStyle=gl;g.fillRect(x-44,y-64,88,88);g.restore()}};
  /* petals falling from above, thick */
  const petals=(t,n,seed)=>{K.st.s=seed;for(let i=0;i<n;i++){const x0=R()*640,sp=12+R()*14,y=((R()*400+t*sp)%400)-20,x=x0+Math.sin(t*0.8+i)*16;g.save();g.translate(x,y);g.rotate(t*2+i);E(0,0,2.6,1.4,0,i%3?'#f4c8d6':(i%5?'#ffffff':'#ffe46a'));g.restore()}};
  const gold=(x,y,r,a)=>{g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,y,0,x,y,r);gl.addColorStop(0,`rgba(255,226,140,${a})`);gl.addColorStop(1,'rgba(255,226,140,0)');g.fillStyle=gl;g.fillRect(x-r,y-r,r*2,r*2);g.restore()};
  return Object.assign({},K,{day,bunting,bundle,youngTree,petals,gold})}

/* ---------- i. Our hall grew loud with harp and song, with friends from every glen ---------- */
function ch3cPage1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KC(g),{TAU,INK,R,P,C,E,spiral,leaf,blossom}=K;K.st.s=71;
const CX=320,CY=246,RX=150,RY=38,N=12;
if(on('back')){K.day(200);
  // an apple tree in blossom in the middle of the green, the ring goes round it
  K.youngTree(CX,CY+4,1.5,0,72);}
if(on('live')){
  K.bunting(40,96,600,96,30,t);
  const ws=[...Array(N)].map((_,i)=>{const a=i/N*TAU+t*0.22,d=(Math.sin(a)+1)/2,s=0.7+0.24*d;return{i,a,s,x:CX+Math.cos(a)*RX,y:CY+Math.sin(a)*RY,back:Math.sin(a)>0}});
  const sh=w=>[w.x,w.y-74*w.s];
  const hands=ws.map((w,i)=>{const p=ws[(i+N-1)%N],n=ws[(i+1)%N],mid=(a,b)=>{const A=sh(a),B=sh(b);return[(A[0]+B[0])/2,(A[1]+B[1])/2+8]};const hp=mid(w,p),hn=mid(w,n);return hp[0]<hn[0]?[hp,hn]:[hn,hp]});
  const order=ws.map((w,i)=>i).sort((a,b)=>ws[a].y-ws[b].y);
  for(const i of order){const w=ws[i];K.ringDancer(w.x,w.y-Math.abs(Math.sin(t*3+i))*2,w.s,i,t,w.back,hands[i][0],hands[i][1],(w.back?-1:1)*0.8,true)}
  /* the two of them in front, from behind, hand in hand, laughing into it */
  const sway=Math.sin(t*2),hx=262+sway*2,hy=272;
  K.kingBack(220+sway*2,360,0.96,{hand:[hx-4,hy],t});
  K.queenBack(304+sway*3,360,0.96,{hand:[hx+4,hy+1],hand2:[344+sway*4,262],t,flow:0.4*sway});
  K.gold(320,200,240,0.25);
  K.petals(t,22,8);
}
if(on('front'))K.frame({kind:'arch',x0:80,x1:560,ys:150,yt:12,seed:340});
}
/* ---------- ii. and in the spring a daughter came, and spring came in again ---------- */
function ch3cPage2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KC(g),{TAU,INK,R,P,C,E,spiral,leaf,blossom}=K;K.st.s=81;
if(on('back')){K.day(190);}
if(on('live')){
  K.bunting(20,80,620,86,26,t);
  // the court in a half ring before them, facing us, arms up, cheering
  const fans=[[150,250],[208,236],[268,228],[372,228],[432,236],[490,250],[110,282],[530,282]];
  fans.forEach(([x,y],i)=>{const up=Math.abs(Math.sin(t*3.2+i*1.1)),s=0.74,hy=y-(96+up*10)*s;K.ringDancer(x,y-up*3,s,i+2,t,false,[x-11*s,hy],[x+11*s,hy-up*4],0,true)});
  // Brigid lifts the child up to them; the king close at her side, his hand on her shoulder
  const lift=Math.sin(Math.min(1,t/3)*Math.PI/2),bx=318,by=352,cy=by-150-lift*40;
  const KX=374;g.save();g.translate(2*KX,0);g.scale(-1,1);K.kingBack(KX,354,1.06,{t:t*0.3,hand:[2*KX-(bx+12),by-120]});g.restore();
  K.queenBack(bx,by,1.06,{hand:[bx-14,cy+8],hand2:[bx+14,cy+8],t});
  K.bundle(bx+2,cy,1.15,0);
  K.gold(bx,cy,90+10*Math.sin(t*2),0.55);
  K.petals(t,46,12);
  K.fireflies(18,t,[120,120,400,180],'255,236,150',14);
}
if(on('front'))K.frame({kind:'arch',x0:70,x1:570,ys:130,yt:8,seed:350});
}
/* ---------- iii. I drew the old signs in the grass the way my mother knew; and where I drew, an apple tree for every sign there grew ---------- */
function ch3cPage3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KC(g),{TAU,INK,R,P,C,E,spiral,leaf,blossom}=K;K.st.s=91;
const SIGNS=[[150,300,0.6],[250,262,2.4],[400,262,4.2],[500,300,6.0],[324,226,7.8]];
const ez=x=>x<0?0:x>1?1:x*x*(3-2*x);
if(on('back')){K.day(200);}
if(on('live')){
  // each sign is drawn in light in the grass, stroke by stroke; then a tree comes up out of it
  for(const[x,y,t0]of SIGNS){const d=ez((t-t0)/1.4),gw=ez((t-t0-1.2)/2);
    g.save();g.translate(x,y);g.scale(1,0.42);g.lineCap='round';
    const stroke=(path,f)=>{if(f<=0)return;const p=new Path2D(path);g.setLineDash([200*f,400]);g.strokeStyle='rgba(255,230,120,0.95)';g.lineWidth=4;g.stroke(p);g.strokeStyle='rgba(255,255,230,0.9)';g.lineWidth=1.6;g.stroke(p)};
    stroke('M-24 -24 L24 24',d*2);stroke('M24 -24 L-24 24',d*2-0.6);stroke('M-30 0 C-30 -30 30 -30 30 0 C30 30 -30 30 -30 0',d*1.6-0.5);
    g.setLineDash([]);g.restore();
    if(d>0)K.gold(x,y,46*(1-gw*0.6),0.5*d);
    K.youngTree(x,y,gw*1.1,t,x)}
  // Brigid in front, the child on her arm, the king beside her; behind them two of the court watching
  const bx=300,by=358;K.kingBack(250,356,1.0,{t:t*0.3,hand:[bx-12,by-118]});
  K.queenBack(bx,by,1.02,{hand2:[bx+20,by-104],t});
  K.bundle(bx+26,by-112,0.95,-0.3);
  K.petals(t,24,15);
  K.fireflies(16,t,[60,180,520,140],'255,236,150',16);
}
if(on('front'))K.frame({kind:'arch',x0:80,x1:560,ys:150,yt:12,seed:360});
}


/* ================= chapter IX · His eyes, and X · To see the sea: the flight ================= */
function KF(g){const K=KC(g);const{TAU,INK,R,P,C,E,spiral,leaf,blossom}=K;
  /* night over the hills: deep blue, stars, a thin moon */
  const night=(horizon=200,t=0)=>{const{LG,halo,grass}=K;g.fillStyle=LG(0,0,0,horizon,[0,'#070d20'],[0.6,'#16264a'],[1,'#34506a']);g.fillRect(0,0,640,364);
    K.st.s=901;for(let i=0;i<150;i++){const x=R()*640,y=R()*horizon*0.95;C(x,y,0.4+R()*0.8,`rgba(255,250,220,${(0.35+R()*0.6).toFixed(2)})`)}for(let i=0;i<12;i++){const x=60+R()*520,y=16+R()*horizon*0.6,q=2.4+R()*2.4;P(`M${x} ${y-q} L${x+q*0.22} ${y-q*0.22} L${x+q} ${y} L${x+q*0.22} ${y+q*0.22} L${x} ${y+q} L${x-q*0.22} ${y+q*0.22} L${x-q} ${y} L${x-q*0.22} ${y-q*0.22} Z`,'#fff6d4');halo(x,y,8,'190,210,255',0.5)}
    for(const[y,a]of[[horizon*0.32,0.1],[horizon*0.5,0.13]])for(let i=0;i<5;i++)spiral(90+i*120,y+Math.sin(i*2)*12,20,2.2,`rgba(150,185,235,${a+0.06})`,1.6,i%2?1:-1,i);
    halo(424,62,90,'220,228,255',0.55);C(424,62,16,K.RG(419,57,1,18,[0,'#fffdf0'],[1,'#e6dcae']),'rgba(20,20,40,0.8)',0.8);spiral(424,62,10,1.8,'rgba(170,160,120,0.7)',1);
    const h=(dy,c,s2)=>{let d='M-5 370';for(let x=-5;x<=645;x+=8)d+=` L${x} ${horizon+dy+Math.sin(x*0.011+s2)*16+Math.sin(x*0.03+s2*2)*4}`;P(d+' L645 370 Z',c,'rgba(6,10,18,0.8)',0.8)};h(-34,'#22384a',1);
    for(let x=-10;x<660;x+=24+R()*18){const y=horizon-20+Math.sin(x*0.011+2.4)*16;E(x,y-6,9+R()*5,8+R()*4,0,'#14262c','rgba(4,8,14,0.8)',0.6)}
    P(`M0 ${horizon} C120 ${horizon-40} 220 ${horizon-30} 330 ${horizon-12} C430 ${horizon+4} 540 ${horizon-36} 640 ${horizon-20} L640 364 L0 364 Z`,LG(0,horizon-36,0,364,[0,'#2c4a3e'],[0.4,'#1d3630'],[1,'#0e1e1c']),INK,0.9);
    grass(900,horizon+6,364,0,640,['rgba(130,170,140,0.35)','rgba(4,14,12,0.5)','rgba(80,120,100,0.4)'])};
  /* a sheep, side on: f = facing (1 right, -1 left) */
  const sheep=(x,y,s=1,f=1,t=0,i=0)=>{g.save();g.translate(x,y);g.scale(s*f,s);E(0,5.4,16,2.6,0,'rgba(0,0,0,0.34)');
    sprite(g,'sheep',-20,-24,18,10,(K)=>{const{P,C,E,spiral,INK,RG}=K;for(const x of[-8,-3,5,9])P(`M${x-1.2} -1 L${x-1} 5.6 L${x+1.2} 5.6 L${x+1.2} -1 Z`,'#2a2622',INK,0.5);const L=[[-10,-8,6],[-6,-12,6],[0,-13,6.4],[6,-12,6],[9,-7,5],[-7,-4,5.6],[0,-3.6,6],[6,-4,5.4],[-1,-8,7]];for(const[x,y,r]of L)C(x,y,r+0.8,INK);for(const[x,y,r]of L)C(x,y,r,RG(x+1.6,y-2.4,0.5,r*1.2,[0,'#fffdf2'],[0.6,'#e8dfc8'],[1,'#b3a588']));L.forEach(([x,y,r],k)=>spiral(x,y,r*0.62,1.7,'rgba(140,118,84,0.75)',0.6,k%2?1:-1,k));P('M-15 -9 C-18 -9 -18 -4 -15.4 -4 Z','#efe6d0',INK,0.6)});
    const nod=Math.sin(t*1.3+i)*1.2;g.save();g.translate(0,nod);sprite(g,'shead',6,-20,24,0,(K)=>{const{P,C,E,INK}=K;P('M10 -13 C13 -15.4 17 -14 18.6 -10 C20 -6.6 19 -4.6 16.6 -4.6 C13.4 -4.8 11 -8 10 -13 Z','#3a322c',INK,0.7);P('M11.4 -12.6 C9 -13.4 7.6 -11.6 8 -10 C9.6 -9.4 11 -10.4 11.4 -12.6 Z','#4a3e36',INK,0.5);for(const[x,y,r]of[[11,-14.4,2.4],[13.4,-15.4,2.2]])C(x,y,r,'#efe6d0',INK,0.4);C(15.4,-10,0.9,'#f4d27a');C(15.6,-10,0.45,'#120a06');P('M17.4 -6.4 L18.8 -6.8',null,'#120a06',0.5)});g.restore();g.restore()};
  /* a dry-stone wall running across the picture */
  const wall=(y,x0=0,x1=640,h=26)=>{K.st.s=y;g.fillStyle='rgba(6,10,14,0.5)';g.fillRect(x0,y,x1-x0,6);P(`M${x0} ${y} L${x1} ${y} L${x1} ${y-h+2} L${x0} ${y-h+2} Z`,'#1c2026');const n=Math.max(3,Math.round(h/9)),rh=(h-3)/n;for(let row=0;row<n;row++){let x=x0-R()*10;while(x<x1){const w=12+R()*13,b=y-row*rh,q=rh-0.8,j=()=>(R()-0.5)*1.4;P(`M${x+1.4} ${b-q*0.5+j()} C${x+1} ${b-q+j()} ${x+w*0.3} ${b-q-0.4} ${x+w*0.6} ${b-q+j()} C${x+w-1} ${b-q} ${x+w} ${b-q*0.6} ${x+w-0.6} ${b-q*0.3} C${x+w} ${b} ${x+w*0.5} ${b+0.4} ${x+w*0.3} ${b} C${x+1} ${b} ${x+1} ${b-q*0.2} ${x+1.4} ${b-q*0.5} Z`,['#7a7c82','#66686e','#868274','#5c6470'][Math.floor(R()*4)],INK,0.7);if(R()<0.22)spiral(x+w/2,b-q/2,q*0.26,1.3,'rgba(220,226,236,0.4)',0.6);x+=w}}
    let x=x0-6;while(x<x1){const w=8+R()*7;P(`M${x} ${y-h+3} L${x+1.5} ${y-h-4-R()*2} L${x+w-1.5} ${y-h-4-R()*2} L${x+w} ${y-h+3} Z`,R()<0.5?'#8c8e92':'#74767c',INK,0.7);x+=w}for(let i=0;i<26;i++){const mx=x0+R()*(x1-x0),my=y-R()*h;E(mx,my,3+R()*5,1.4+R()*1.4,0,'rgba(96,140,84,0.5)')}for(let i=0;i<60;i++){const mx=x0+R()*(x1-x0);P(`M${mx} ${y+3} q${(R()-0.5)*4} -5 ${(R()-0.5)*7} ${-6-R()*6}`,null,'rgba(70,110,84,0.8)',0.9)}};
  /* the child from behind, walking: white dress, copper hair, a green ribbon */
  const childBack=(x,y,s=1,t=0,hand=null)=>{g.save();g.translate(x,y);g.scale(s,s);const st=Math.sin(t*6)*2,sw=Math.sin(t*2.2)*0.8;E(0,1,10,2.2,0,'rgba(0,0,0,0.3)');
    for(const q of[-1,1]){P(`M${q*2.6} -10 L${q*2.6+q*st*0.2} -1`,null,INK,2.8);P(`M${q*2.6} -10 L${q*2.6+q*st*0.2} -1`,null,'#f2d3b4',1.7);E(q*2.7+q*st*0.2,-0.4,2,1.3,0,'#6a4024',INK,0.5)}
    if(hand){const h=[(hand[0]-x)/s,(hand[1]-y)/s],q=h[0]<0?-1:1;K.sleeve(q*3.4,-28.4,h[0],h[1],{w:2,droop:2.4,bell:2.4,k:0.52});if(q<0)P('M4 -29 C6.6 -26 7 -22 6 -18.6',null,INK,3),P('M4 -29 C6.6 -26 7 -22 6 -18.6',null,'#fbf3e2',1.9);}
    else for(const q of[-1,1]){const d=`M${q*4} -29 C${q*6.6} -26 ${q*7.4} -22 ${q*7} -18.4`;P(d,null,INK,3);P(d,null,'#fbf3e2',1.9);C(q*7,-17.6,1.1,'#f2d3b4',INK,0.4)}
    g.save();g.transform(1,0,-sw/22,1,-sw*1.4,0);sprite(g,'cdress',-12,-34,12,-4,FIG.childDress);g.restore();
    sprite(g,'chead',-10,-48,10,-20,(K,o)=>{o.translate(0,-36);o.scale(0.76,0.76);FIG.childHead(K,o)});
    const rb=Math.sin(t*2.6)*1.6,d=`M-0.4 -34 C-1 -28 ${-1.6+rb} -24 ${-2.6+rb} -19 M0.4 -34 C1.4 -29 ${2+rb} -25 ${3+rb} -20`;P(d,null,INK,1.9);P(d,null,'#2fc873',1.1);g.restore()};
  /* two yellow eyes in the dark, blinking now and then */
  const eyes=(x,y,s,t)=>{const bl=Math.max(0,Math.sin(t*0.7)-0.93)*14,op=Math.max(0.06,1-bl);
    for(const dx of[-1,1]){const ex=x+dx*22*s;g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(ex,y,0,ex,y,40*s);gl.addColorStop(0,'rgba(255,190,60,0.5)');gl.addColorStop(1,'rgba(255,190,60,0)');g.fillStyle=gl;g.fillRect(ex-40*s,y-40*s,80*s,80*s);g.restore();
      g.save();g.translate(ex,y);g.scale(s,s*op);P('M-15 0 Q0 -10.4 15 0 Q0 10.4 -15 0 Z','#1a0e06',INK,1);const el='M-14 0 Q0 -9 14 0 Q0 9 -14 0 Z';P(el,K.RG(0,0,1,13,[0,'#fff2a0'],[0.45,'#ffc83a'],[1,'#b8580e']),INK,0.8);K.inside(el,()=>{for(let k=0;k<26;k++){const a=k/26*TAU;P(`M${Math.cos(a)*2.6} ${Math.sin(a)*3} L${Math.cos(a)*12} ${Math.sin(a)*8}`,null,k%2?'rgba(150,60,8,0.5)':'rgba(255,250,190,0.5)',0.5)}g.fillStyle='rgba(40,10,0,0.35)';g.beginPath();g.ellipse(0,-7,15,4.4,0,0,TAU);g.fill()});E(0,0,1.7,6.4,0,'#140a04');C(-3,-2.6,1.2,'rgba(255,255,240,0.95)');g.restore()}};
  /* the sea at dawn */
  const dawn=(horizon=150,t=0)=>{const{LG,halo,cloud}=K;g.fillStyle=LG(0,0,0,horizon,[0,'#3c3f78'],[0.4,'#b0628a'],[0.72,'#f0906e'],[1,'#ffdf9c']);g.fillRect(0,0,640,364);
    g.save();g.beginPath();g.rect(0,0,640,horizon);g.clip();g.translate(320,horizon);for(let k=0;k<28;k++){g.rotate(TAU/28);P(`M-2 -34 L-9 ${k%2?-190:-300} L9 ${k%2?-190:-300} L2 -34 Z`,'rgba(255,236,180,0.16)')}g.restore();halo(320,horizon,170,'255,226,150',0.75);
    for(const[x,y,q,c]of[[170,0.46,1.1,'#f6b48e'],[470,0.4,1.2,'#f0a08a'],[250,0.7,0.7,'#ffd2a0'],[410,0.72,0.75,'#ffd2a0'],[320,0.26,0.9,'#c87a98']])cloud(x,horizon*y,q,c,'rgba(150,60,80,0.45)');
    g.save();g.beginPath();g.rect(0,0,640,horizon);g.clip();C(320,horizon,30,K.RG(314,horizon-10,2,36,[0,'#fffef2'],[1,'#ffd978']),'#d98a3a',1.2);C(320,horizon,25,null,'rgba(217,138,58,0.6)',0.8);spiral(320,horizon-4,16,2,'rgba(217,138,58,0.8)',1.3);g.restore();
    for(const[x,y,q]of[[214,0.62,1],[232,0.7,0.7],[446,0.56,0.9]])P(`M${x-6*q} ${horizon*y-2*q} Q${x-3*q} ${horizon*y-5*q} ${x} ${horizon*y} Q${x+3*q} ${horizon*y-5*q} ${x+6*q} ${horizon*y-2*q}`,null,'#4a2a3a',1.1*q);
    g.fillStyle=LG(0,horizon,0,364,[0,'#f0b088'],[0.14,'#c08a94'],[0.45,'#5a7fae'],[1,'#234e78']);g.fillRect(0,horizon,640,364-horizon);
    g.save();g.beginPath();g.rect(0,horizon,640,364);g.clip();K.st.s=77;for(let row=0;row<20;row++){const y=horizon+3+row*row*0.42+row*3,w=9+row*2.4,h=1+row*0.34;if(y>366)break;g.beginPath();for(let x=-20+(row%2)*w/2;x<660;x+=w){g.moveTo(x,y);g.quadraticCurveTo(x+w*0.5,y-h*2,x+w,y)}g.strokeStyle=row%2?'rgba(255,238,206,0.32)':'rgba(16,36,70,0.3)';g.lineWidth=0.7+row*0.04;g.stroke()}
    for(let k=0;k<26;k++){const yy=horizon+3+k*6.4,w=(40-k*1.1)*(0.6+R()*0.7),x=320+(R()-0.5)*(8+k*1.4);P(`M${x-w} ${yy} Q${x} ${yy-1.8} ${x+w} ${yy} Q${x} ${yy+1.8} ${x-w} ${yy} Z`,`rgba(255,240,190,${(0.8-k*0.02).toFixed(2)})`)}g.restore()};
  return Object.assign({},K,{night,sheep,wall,childBack,eyes,dawn})}

/* ---------- IX.i  We fled the hall that night, and hid among the hill-farm sheep ---------- */
function ch9Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KF(g),{TAU,INK,R,P,C,E}=K;K.st.s=911;
if(on('back')){K.night(190,0);
  // the hall far behind on its hill, every window still lit for the feast
  P('M70 196 L70 140 L96 118 L122 140 L122 196 Z M122 196 L122 150 L190 150 L190 196 Z M190 196 L190 132 L208 116 L226 132 L226 196 Z','#141c24',INK,1);
  for(const[x,y]of[[84,158],[104,158],[136,166],[156,166],[176,166],[202,150],[214,170]])P(`M${x} ${y} l7 0 l0 10 l-7 0 Z`,'#ffc860',INK,0.5);
  // the path down the hill
  P('M150 200 C200 240 300 260 360 364 L420 364 C360 260 230 232 164 200 Z','#3a4434',null);}
if(on('live')){
  for(const[x,y]of[[84,158],[136,166],[202,150]]){g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x+4,y+5,0,x+4,y+5,26+3*Math.sin(t*3+x));gl.addColorStop(0,'rgba(255,190,90,0.5)');gl.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=gl;g.fillRect(x-30,y-30,70,70);g.restore()}
  // she runs down the path with the child in her arms, looking back
  const run=Math.min(1,t/12),x=300+run*60,y=300+run*50;
  const qs=0.9+run*0.15;K.queenBack(x,y,qs,{t:t*2,flow:Math.sin(t*5)*0.6,hand2:[x+16*qs,y-118*qs]});
  // the child's head over her shoulder, asleep
  g.save();g.translate(x+13*qs,y-124*qs);g.rotate(0.35);g.scale(0.82*qs,0.82*qs);sprite(g,'chd',-13,-13,13,22,FIG.childHead);g.restore();P(`M${x+6*qs} ${y-118*qs} C${x+14*qs} ${y-112*qs} ${x+22*qs} ${y-114*qs} ${x+24*qs} ${y-120*qs}`,null,'#f8f2e4',3*qs);
  // far below, the first sheep on the hill
  K.sheep(520,250,0.9,-1,t,1);K.sheep(560,262,0.8,-1,t,2);K.sheep(486,268,0.85,1,t,3);
}
if(on('front'))K.frame({kind:'oval',rx:270,ry:170,night:true,seed:910});
}
/* ---------- IX.ii  the wall was old, the dark was wide, my daughter fell asleep ---------- */
function ch9Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KF(g),{TAU,INK,R,P,C,E}=K;K.st.s=921;
if(on('back')){K.night(170,0);K.wall(250,0,640,34);}
if(on('live')){
  // the sheep pressed round them for warmth, breathing
  [[150,286,1.2,1],[210,300,1.3,-1],[440,292,1.25,1],[500,286,1.2,-1],[110,316,1.35,1],[540,318,1.4,-1]].forEach(([x,y,s,f],i)=>K.sheep(x,y+Math.sin(t*1.2+i)*0.8,s,f,t,i));
  // Brigid sits against the wall, facing us; the child, four or five years old, asleep in her lap
  const x=320,y=318,br=Math.sin(t*1.4)*0.8;E(x,y+4,48,8,0,'rgba(0,0,0,0.3)');
  sprite(g,'lap',270,212,370,326,(K,o)=>{const{P,C,E,INK,LG,RG,leaf,blossom,inside}=K,x=320,y=318;
    const H=`M${x-12} ${y-90} C${x-22} ${y-76} ${x-25} ${y-52} ${x-24} ${y-26} L${x+24} ${y-26} C${x+25} ${y-52} ${x+22} ${y-76} ${x+12} ${y-90} C${x+6} ${y-98} ${x-6} ${y-98} ${x-12} ${y-90} Z`;P(H,'#b64f1b',INK,1);K.comb(H,44,u=>`M${x-5+u*10} ${y-98} C${x-20+u*40} ${y-82} ${x-24+u*48} ${y-54} ${x-25+u*50} ${y-24}`);
    const D=`M${x-37} ${y} C${x-38} ${y-28} ${x-22} ${y-60} ${x-9} ${y-64} C${x-4} ${y-61} ${x+4} ${y-61} ${x+9} ${y-64} C${x+22} ${y-60} ${x+38} ${y-28} ${x+37} ${y} C${x+14} ${y+4} ${x-14} ${y+4} ${x-37} ${y} Z`;P(D,LG(x-36,0,x+36,0,[0,'#fffaf0'],[0.5,'#f2e8d2'],[1,'#c4b394']),INK,1.1);
    K.folds(D,[-1,1].flatMap(q=>[`M${x+q*10} ${y-50} C${x+q*22} ${y-34} ${x+q*30} ${y-16} ${x+q*31} ${y+4}`,`M${x+q*4} ${y-22} C${x+q*8} ${y-14} ${x+q*12} ${y-6} ${x+q*13} ${y+4}`,`M${x+q*14} ${y-26} C${x+q*20} ${y-16} ${x+q*22} ${y-6} ${x+q*22} ${y+4}`]),0.7);K.sprigs(D,[[x-26,y-16],[x-15,y-13],[x+16,y-13],[x+27,y-16],[x,y-12],[x-25,y-32],[x+27,y-33]]);K.hem(D,u=>[x-39+78*u,y-5+Math.sin(u*Math.PI)*3.4],17,8);
    P(`M${x-8} ${y-63.4} C${x-4} ${y-59} ${x+4} ${y-59} ${x+8} ${y-63.4}`,null,INK,3.2);P(`M${x-8} ${y-63.4} C${x-4} ${y-59} ${x+4} ${y-59} ${x+8} ${y-63.4}`,null,'#e6b84c',2);
    // neck and face, eyes closed over the child
    P(`M${x-3} ${y-71} L${x+3} ${y-71} L${x+3.6} ${y-62.6} C${x+1} ${y-60.6} ${x-1} ${y-60.6} ${x-3.6} ${y-62.6} Z`,'#ecc8a4',INK,0.7);
    o.save();o.translate(x,y-80);o.rotate(0.12);P('M-8 -4 C-8.6 4 -5 10.6 0 10.8 C5 10.6 8.6 4 8 -4 C7 -11 -7 -11 -8 -4 Z',RG(-2,-2,1,13,[0,'#ffeedd'],[0.7,'#f4cfae'],[1,'#d9a37c']),INK,0.9);
    for(const q of[-1,1]){P(`M${q*3.6-1.9} 0.4 Q${q*3.6} 2.4 ${q*3.6+1.9} 0.4`,null,'#2a120a',0.8);for(const e of[-1.4,0,1.4])P(`M${q*3.6+e} ${1.5-Math.abs(e)*0.25} l${e*0.25} 0.9`,null,'#2a120a',0.35);P(`M${q*3.6-2} -2.6 Q${q*3.6} -3.8 ${q*3.6+2} -2.6`,null,'#8a3a12',0.6);C(q*4.8,4,1.8,'rgba(236,116,92,0.32)')}P('M0 0.6 C0.8 2.4 1 3.4 0 4',null,'#b9805a',0.6);P('M-2 6.6 Q0 5.8 2 6.6 Q0 8.4 -2 6.6 Z','#c4584a','#7e2a22',0.35);
    const F='M-9.4 6 C-11 -4 -8 -12.6 0 -12.8 C8 -12.6 11 -4 9.4 6 C8.6 0 6.4 -5.6 0 -8 C-6.4 -5.6 -8.6 0 -9.4 6 Z';P(F,'#c4571e',INK,0.9);K.comb(F,22,u=>u<0.5?`M0 -13 C${-3-u*10} -9 ${-7-u*4} -3 ${-10+u} 7`:`M0 -13 C${3+(1-u)*10} -9 ${7+(1-u)*4} -3 ${10-(1-u)} 7`);o.translate(0,133.4);FIG.wreath(K,17,18.6,-143.4);o.restore();
    // two plaits over her shoulders
    for(const q of[-1,1])K.plait(u=>[x+q*(9+u*7+Math.sin(u*3)*1.6),y-74+u*(q<0?34:20)],q<0?8:5,2,1.9,'#d8692a','#2fc873','#3a1606');
    // the child, four or five, curled in her lap
    const B=`M${x-24} ${y-15} C${x-22} ${y-32} ${x+2} ${y-44} ${x+15} ${y-40} C${x+22} ${y-30} ${x+12} ${y-12} ${x-6} ${y-8} C${x-14} ${y-7} ${x-22} ${y-9} ${x-24} ${y-15} Z`;P(B,LG(x-20,y-40,x+10,y-8,[0,'#fffaf0'],[1,'#d8c8a6']),INK,1);K.folds(B,[`M${x+6} ${y-38} C${x-4} ${y-32} ${x-12} ${y-22} ${x-13} ${y-6}`,`M${x+12} ${y-36} C${x+4} ${y-28} ${x-3} ${y-18} ${x-4} ${y-6}`],0.6);K.hem(B,u=>[x-22+u*5,y-28+u*22],6,5);for(const q of[0,4.6])P(`M${x-24-q*0.5} ${y-12+q*0.6} c-4 -0.4 -6.6 0.6 -7 2.4 c1 1.4 5 1.4 7.4 0.6 Z`,'#7a4a2a',INK,0.6);
    o.save();o.translate(x+12,y-47);o.rotate(-0.5);P('M-7.6 -1 C-8 6 -4 8.6 0 8.4 C5 8.4 8 5 7.6 -1 C7 -9 -7 -9 -7.6 -1 Z',RG(-2,0,1,10,[0,'#ffeedd'],[1,'#eebd98']),INK,0.8);for(const q of[-1,1]){P(`M${q*2.9-1.3} 2 Q${q*2.9} 3.4 ${q*2.9+1.3} 2`,null,'#3a1a0c',0.65);C(q*4,4.6,1.3,'rgba(240,120,100,0.4)')}P('M-1 6 Q0 6.8 1 6',null,'#b0503e',0.55);
    const G='M-8.2 3 C-10 -9 -4 -10.6 0 -10.6 C4 -10.6 10 -9 8.2 3 C7 -1.6 5 -4 0 -4.6 C-3 -3.6 -6.4 -2 -8.2 3 Z';P(G,'#d2662a',INK,0.8);K.comb(G,18,u=>u<0.5?`M0 -11 C${-5} -8 -8 -4 ${-9+u*3} 4`:`M0 -11 C5 -8 8 -4 ${9-(1-u)*3} 4`,undefined,0.45);P('M6 -7 c-1 -5 5 -5 1.4 0.4 c5 -2.6 5.4 3 -0.6 1.2 Z','#2fc873',INK,0.6);o.restore();
    P(`M${x+19} ${y-49} C${x+25} ${y-43} ${x+19} ${y-37} ${x+25} ${y-29}`,null,INK,2.6);P(`M${x+19} ${y-49} C${x+25} ${y-43} ${x+19} ${y-37} ${x+25} ${y-29}`,null,'#2fc873',1.6);
    // her arms round her
    for(const[q,a]of[[1,`M${x+15} ${y-57} C${x+30} ${y-46} ${x+30} ${y-30} ${x+14} ${y-23}`],[-1,`M${x-15} ${y-57} C${x-31} ${y-44} ${x-28} ${y-24} ${x-7} ${y-22}`]]){const h=q<0?[x-4,y-21.6,0.1]:[x+11,y-21.4,Math.PI-0.1];K.hand(h[0],h[1],h[2],1.05,'#f2d3b4',q<0?1:-1);P(a,null,INK,8.6);P(a,null,q<0?'#fbf4e4':'#e4d6b8',7);const e=q<0?[x-9,y-22.4]:[x+16,y-23.6];P(`M${e[0]} ${e[1]-4} L${e[0]+q*0.4} ${e[1]+4.4}`,null,INK,3);P(`M${e[0]} ${e[1]-3.8} L${e[0]+q*0.4} ${e[1]+4.2}`,null,'#e6b84c',1.7);P(`M${e[0]+q*2.6} ${e[1]-4} L${e[0]+q*2.8} ${e[1]+4}`,null,'#2f6b45',2.2)}});
  K.fireflies(10,t,[120,190,400,60],'220,230,255',10);
}
if(on('front'))K.frame({kind:'oval',rx:270,ry:170,night:true,seed:920});
}
/* ---------- IX.iii  and all night long, out of the wood, two lights that did not blink ---------- */
function ch9Page3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KF(g),{TAU,INK,R,P,C,E}=K;K.st.s=931;
if(on('back')){K.night(150,0);
  // the wood beyond the wall: black trunks, close together
  for(let i=0;i<22;i++){const x=i*31+R()*16-10,w=10+R()*10;P(`M${x} 260 L${x+2} 60 L${x+w-2} 60 L${x+w} 260 Z`,'#0c1216',INK,0.6)}
  for(let x=-30;x<680;x+=52)K.crown(x+R()*10,70+R()*16,40+R()*10,'#0e1a1c','#0a1214','#0c1216',140);
  K.wall(300,0,640,40);}
if(on('live')){
  // the eyes, low in the wood, coming no nearer; they only watch
  K.eyes(320+Math.sin(t*0.25)*14,170,1.5+Math.min(0.4,t*0.03),t);
  // the sheep huddle tight against the wall, heads turned to the wood
  [[120,330,1.3,1],[176,342,1.4,1],[236,336,1.3,1],[404,338,1.35,-1],[462,334,1.3,-1],[520,344,1.45,-1]].forEach(([x,y,s,f],i)=>K.sheep(x+Math.sin(t*9+i)*0.6,y,s,f,t,i));
}
if(on('front'))K.frame({kind:'oval',rx:270,ry:170,night:true,seed:930});
}
/* ---------- X.i  We're going on a journey, love. We're going to see the sea ---------- */
function ch10Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KF(g),{TAU,INK,R,P,C,E}=K;K.st.s=1011;
if(on('back')){K.dawn(140,0);
  // the land runs down to the sea; the road between the fields
  P('M0 200 C160 176 480 176 640 200 L640 364 L0 364 Z',K.LG(0,178,0,364,[0,'#a8b862'],[0.4,'#6f9a48'],[1,'#3f6a30']),INK,0.8);K.grass(1000,190,364);for(let i=0;i<60;i++){const x=R()*640,y=196+R()*160;K.blossom(x,y,1.6+R()*1.6,['#fff','#f7b9cb','#ffe48a'][i%3],'#d99a2c')}
  P('M300 186 C290 240 240 300 180 364 L460 364 C400 300 350 240 340 186 Z',K.LG(0,186,0,364,[0,'#f2dcae'],[1,'#b0935f']),INK,0.8);K.st.s=1015;for(let i=0;i<70;i++){const f=Math.pow(R(),0.8),y=192+f*170,w=(18+f*118)*0.8,x=320+(R()-0.5)*2*w;E(x,y,(2+R()*3)*(0.5+f*1.3),(1+R())*(0.5+f*1.3),0,['#d8c49a','#c0a878','#e8d8b0'][i%3],'rgba(70,46,20,0.7)',0.5)}K.grass(220,190,364,180,300);K.grass(220,190,364,340,470);}
if(on('live')){
  // the two of them, from behind, hand in hand, walking towards the light
  const w=Math.min(1,t/14),y=352-w*20,s=1.05-w*0.15;
  const hy=y-62*s;
  K.queenBack(300,y,s,{t:t*1.4,hand2:[328,hy]});
  K.childBack(346,y,s*1.9,t,[328,hy]);
  K.fireflies(14,t,[0,140,640,60],'255,236,190',12);
}
if(on('front'))K.frame({kind:'arch',x0:70,x1:570,ys:140,yt:10,seed:1010});
}
/* ---------- X.ii  He found us at the bridge. He smiled with teeth that were not his. We leapt. ---------- */
function ch10Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KF(g),{TAU,INK,R,P,C,E}=K;K.st.s=1021;
if(on('back')){K.dawn(120,0);
  // a river gorge, and the old bridge across it, broken in the middle
  P('M0 220 L640 220 L640 364 L0 364 Z',K.LG(0,220,0,364,[0,'#6a86a4'],[0.4,'#3a5f80'],[1,'#132f4a']),null);for(let row=0;row<11;row++){const y=232+row*(8+row*0.7),w=16+row*4;g.beginPath();for(let x=-20+(row%2)*w/2;x<660;x+=w){g.moveTo(x,y);g.quadraticCurveTo(x+w/2,y-4-row*0.5,x+w,y)}g.strokeStyle=row%2?'rgba(225,240,250,0.4)':'rgba(6,24,44,0.45)';g.lineWidth=0.9;g.stroke()}for(const[x,y,q]of[[250,300,13],[390,286,11],[330,336,15],[214,346,10],[440,338,12]])K.spiral(x,y,q,2,'rgba(230,244,252,0.5)',1.2);
  P('M0 160 C80 170 120 200 150 364 L0 364 Z M640 160 C560 170 520 200 490 364 L640 364 Z','#4a6a3a',INK,1);K.st.s=1023;for(const[x0,x1]of[[0,150],[490,640]])K.grass(260,172,364,x0?x0+30:0,x0?640:112);for(let i=0;i<26;i++){const q=i%2,f=R(),x=q?640-(60+f*88):60+f*88,y=190+f*170;E(q?x+R()*20:x-R()*20,y,5+R()*7,4+R()*4,0,['#7a7c78','#8e8a7e','#666a6a'][i%3],INK,0.8)}
  const span=(x0,x1)=>{P(`M${x0} 206 L${x1} 206 L${x1} 228 L${x0} 228 Z`,'#9a948a',INK,1.2);K.st.s=x0;for(let x=x0;x<x1-8;x+=13)for(const q of[0,1])P(`M${x+q*6} ${218+q*5} L${Math.min(x1,x+12+q*6)} ${218+q*5} L${Math.min(x1,x+12+q*6)} ${223+q*5} L${x+q*6} ${223+q*5} Z`,R()<0.5?'#a8a296':'#857f74','rgba(30,24,20,0.7)',0.6);for(let i=0;i<9;i++)E(x0+R()*(x1-x0),207,6+R()*8,1.8,0,'rgba(96,140,70,0.8)');for(let i=0;i<8;i++){const x=x0+R()*(x1-x0),l=8+R()*16;P(`M${x} 228 q3 ${l*0.5} 0 ${l}`,null,'#4f7a3a',1.2);for(let j=1;j<4;j++)K.leaf(x+1,228+l*j/4,5,j%2?0.5:2.6,'#5f9040')}for(let x=x0+4;x<x1-6;x+=12)P(`M${x} 210 l9 0 l0 6 l-9 0 Z`,'#8a847a',INK,0.5)};
  span(60,300);span(352,590);P('M300 206 l-6 8 l6 6 l-4 8 M352 206 l5 7 l-5 7 l6 8',null,INK,1.4);}
if(on('live')){
  // him, at the far end of the bridge: dark, the crown, the eyes, and the smile with its teeth
  const kx=96,ky=206;g.save();g.translate(kx,ky);g.scale(1.6,1.6);
  P('M-8 0 C-9 -12 -6 -25 0 -26 C6 -25 9 -12 8 0 Z','#1a1620',INK,1);E(0,-30,4.4,4.8,0,'#1a1620');
  P('M-4.6 -33 L-4.6 -38.4 L-2.4 -35.8 L0 -39.4 L2.4 -35.8 L4.6 -38.4 L4.6 -33 Z','#c89a2a',INK,0.6);
  E(-1.7,-30.4,1,0.75,0,'#ffc83a');E(1.7,-30.4,1,0.75,0,'#ffc83a');P('M-2.6 -27.4 L2.6 -27.4 L2 -26.2 L1.2 -27 L0.4 -26 L-0.4 -27 L-1.2 -26 L-2 -27 Z','#f4efe2');g.restore();
  // the two of them at the broken edge, hand in hand, about to leap
  const lean=Math.min(1,Math.max(0,(t-6)/4));
  K.queenBack(262+lean*6,206,0.62,{t,hand2:[279+lean*6,168]});
  K.childBack(294+lean*8,206,1.15,t,[279+lean*6,168]);
  // the water below, falling stones
  for(let k=0;k<3;k++){const f=(t*0.5+k/3)%1;E(300+k*4,228+f*90,2.4,2,0,`rgba(140,130,120,${(1-f).toFixed(2)})`)}
}
if(on('front'))K.frame({kind:'arch',x0:60,x1:580,ys:130,yt:8,seed:1020});
}
/* ---------- X.iii  that we were holding hands ---------- */
function ch10Page3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KF(g),{TAU,INK,R,P,C,E}=K;K.st.s=1031;
if(on('back')){K.dawn(150,0);}
if(on('live')){
  // the two of them on the shore, small against the light of the sea, hand in hand; the ribbon going out on the wind
  P('M0 300 C200 290 440 290 640 300 L640 364 L0 364 Z','#e4cc9c',INK,0.8);K.st.s=1033;for(let i=0;i<50;i++){const x=R()*640,y=306+R()*54;E(x,y,1.4+R()*2.4,0.8+R()*1.2,0,['#c8ae7c','#f4e4bc','#b8a07a'][i%3])}for(const[x,y]of[[250,330],[392,322],[430,336]])K.spiral(x,y,4,1.8,'#a8845a',1.1);P('M0 303 C200 293 440 293 640 303',null,'rgba(255,255,250,0.8)',2);
  K.gold(320,230,200,0.45+0.1*Math.sin(t*1.5));
  const y=312,hx=322,hy=y-50;
  K.queenBack(296,y,0.82,{t,hand2:[hx,hy]});
  K.childBack(346,y,1.5,t,[hx,hy]);
  E(hx,hy,3,2.6,0,'#e8c6a0',INK,0.7);
  const sw=Math.sin(t*2)*6;P(`M346 ${y-60} C370 ${y-70+sw} 400 ${y-56-sw} 440 ${y-66+sw}`,null,'#2bbf6a',2.2);
  K.petals(t,18,31);
}
if(on('front'))K.frame({kind:'oval',rx:260,ry:168,seed:1030});
}


/* ================= chapter XI · Her name, and XII · Where she went (two ends) ================= */
function KE(g){const K=KF(g);const{TAU,INK,R,P,C,E}=K;
  /* a fire that never ends at night: tall, soft, never still */
  const fire=(x,y,s,t)=>{K.halo(x,y-20*s,150*s,'255,180,80',0.5+0.05*Math.sin(t*7));for(let k=0;k<11;k++){const a=k/11*TAU;if(Math.sin(a)<0)E(x+Math.cos(a)*30*s,y+Math.sin(a)*7*s,5*s,3.4*s,0,'#6e6a68',INK,0.8)}K.fire(x,y,s*0.92,t);for(let k=0;k<11;k++){const a=k/11*TAU;if(Math.sin(a)>=0)E(x+Math.cos(a)*30*s,y+Math.sin(a)*7*s,5.4*s,3.8*s,0,k%2?'#7c7672':'#66625e',INK,0.8)}};
  /* the child seen from behind, sitting */
  const childSit=(x,y,s=1)=>{g.save();g.translate(x,y);g.scale(s,s);E(0,1,13,2.6,0,'rgba(0,0,0,0.34)');sprite(g,'csit',-15,-40,15,4,(K,o)=>{const{P,C,INK,LG,plait,inside}=K,d='M-12 0 C-12 -8 -7.4 -18 -4.4 -20.6 C-2 -22 2 -22 4.4 -20.6 C7.4 -18 12 -8 12 0 C5 2 -5 2 -12 0 Z';P(d,LG(-12,0,12,0,[0,'#fffaf0'],[1,'#d8c6a4']),INK,0.9);inside(d,()=>{for(let k=0;k<7;k++){const u=-0.86+k*0.29;P(`M${u*4} -20 C${u*7} -12 ${u*11} -6 ${u*12} 2`,null,'rgba(110,80,50,0.4)',0.5)}P('M-14 -4 Q0 0 14 -4 L14 1 Q0 5 -14 1 Z','#2f6b45');plait(u=>[-12+24*u,-1+Math.sin(u*Math.PI)*1.7],9,1,0.7,GOLD1,GOLD2,'#173a24')});P(d,null,INK,0.9);o.translate(0,-27);o.scale(0.78,0.78);FIG.childHead(K,o)});g.restore()};
  /* a man kneeling, from behind: the king come back, no crown on him */
  const kneel=(x,y,s=1)=>{g.save();g.translate(x,y);g.scale(s,s);E(0,1,26,4.4,0,'rgba(0,0,0,0.34)');sprite(g,'kneel',-28,-86,28,6,(K,o)=>{const{P,C,INK,LG,plait,inside,triskele}=K,d='M-24 0 C-26 -18 -20 -44 -13 -50 C-6 -54 6 -54 13 -50 C20 -44 26 -18 24 0 C10 3 -10 3 -24 0 Z';P(d,LG(-24,0,24,0,[0,'#3f5a34'],[0.5,'#5c7c46'],[1,'#c99a52']),INK,1.1);inside(d,()=>{for(let k=0;k<9;k++){const u=-0.9+k*0.225;P(`M${u*12} -50 C${u*18} -34 ${u*23} -16 ${u*24} 4`,null,k%2?'rgba(16,26,8,0.5)':'rgba(220,240,170,0.25)',k%2?0.8:2)}P('M-28 -9 Q0 -4 28 -9 L28 1 Q0 6 -28 1 Z','#22331a');plait(u=>[-25+50*u,-4.4+Math.sin(u*Math.PI)*3],15,2,1.2,GOLD1,GOLD2,'#121c0c');triskele(-9,-28,2,'#dcb24c',0.6);triskele(9,-28,2,'#dcb24c',0.6,1)});P(d,null,INK,1.1);o.translate(0,76);FIG.collar(K,o);o.translate(0,4);FIG.kingHead(K,o,0,false)});g.restore()};
  /* a running stream across the page, with its ripples */
  const stream=(y0,y1,t)=>{const d=`M0 ${y0} C200 ${y0-10} 440 ${y0+10} 640 ${y0} L640 ${y1} C440 ${y1+10} 200 ${y1-10} 0 ${y1} Z`;P(d,K.LG(0,y0,0,y1,[0,'#a8d4cc'],[0.2,'#5a9ab4'],[1,'#1f4e74']),INK,1.2);
    K.inside(d,()=>{for(let row=0;row<9;row++){const y=y0+8+row*((y1-y0)/9),w=18+row*3,o=(t*(10+row*1.4))%w;g.beginPath();for(let x=-w+o;x<650;x+=w){g.moveTo(x,y);g.quadraticCurveTo(x+w*0.5,y-3-row*0.3,x+w,y)}g.strokeStyle=row%2?'rgba(235,250,255,0.42)':'rgba(10,40,70,0.3)';g.lineWidth=0.9;g.stroke()}K.st.s=1101;for(let i=0;i<9;i++){const yy=y0+16+R()*(y1-y0-30),x=((R()*760+t*26)%760)-60;K.spiral(x,yy,5+R()*4,1.7,'rgba(240,252,255,0.6)',1,1,t*0.6+i)}for(let i=0;i<8;i++){const x=R()*640,yy=y0+(y1-y0)*(0.3+R()*0.6);E(x,yy,7+R()*4,2.6,0,'#4f9a4a',INK,0.7);if(i%2)K.blossom(x+2,yy-2,3,'#fff','#f0b840')}for(let i=0;i<16;i++)E(R()*640,i%2?y0+2:y1-2,6+R()*7,3.4,0,['#8a8a84','#a09a8c'][i%2],INK,0.7)})};
  const reeds=(x,y,n,t,seed)=>{K.st.s=seed;for(let i=0;i<n;i++){const xx=x+R()*60-30,h=40+R()*40,sw=Math.sin(t*1.3+i)*4;P(`M${xx} ${y} Q${xx+sw/2} ${y-h/2} ${xx+sw} ${y-h}`,null,'#4a6a2a',2);if(R()<0.4)E(xx+sw,y-h-6,2.4,7,0,'#6a4a22',INK,0.6)}};
  /* a standing ogham stone; lit: how many of its notches glow */
  const ogham=(x,y,h,n,lit,side)=>{P(`M${x-12} ${y} L${x-10} ${y-h} Q${x} ${y-h-10} ${x+10} ${y-h} L${x+12} ${y} Z`,'#7a7a72',INK,1.2);P(`M${x} ${y-4} L${x} ${y-h+4}`,null,'#5a5a54',1.4);
    for(let k=0;k<n;k++){const yy=y-14-k*9,on=k<lit;if(on){g.save();g.globalCompositeOperation='screen';const gl=g.createRadialGradient(x,yy,0,x,yy,16);gl.addColorStop(0,'rgba(255,220,120,0.7)');gl.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=gl;g.fillRect(x-16,yy-16,32,32);g.restore()}
      P(`M${x} ${yy} l${side*10} ${-3}`,null,on?'#ffe08a':'#4a4a44',on?2.6:1.6)}};
  return Object.assign({},K,{fire,childSit,kneel,stream,reeds,ogham})}

/* ---------- XI.i  Her name: I lost it in the stream like ribbon from her hair ---------- */
function ch11Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KE(g),{TAU,INK,R,P,C,E}=K;K.st.s=1111;
if(on('back')){K.day(150);}
if(on('live')){
  K.stream(200,300,t);
  K.reeds(80,214,10,t,1);K.reeds(560,300,9,t,2);
  // the green ribbon, drifting with the water, slowly out of reach
  const f=(t*0.07)%1,x=60+f*540,y=246+Math.sin(t*1.2)*6;
  g.save();g.translate(x,y);g.rotate(Math.sin(t*0.9)*0.3);P(`M-26 0 C-14 ${-8+Math.sin(t*3)*3} 0 ${8+Math.sin(t*3+1)*3} 14 0 C20 -4 26 2 30 0`,null,'#1a5a30',6);P(`M-26 0 C-14 ${-8+Math.sin(t*3)*3} 0 ${8+Math.sin(t*3+1)*3} 14 0 C20 -4 26 2 30 0`,null,'#2bbf6a',3.6);g.restore();
  // Brigid on the bank, reaching after it
  K.queenBack(150,352,0.92,{t,hand2:[196,300]});
  K.petals(t,14,4);
}
if(on('front'))K.frame({kind:'arch',x0:70,x1:570,ys:140,yt:10,seed:1110});
}
/* ---------- XI.ii  I have it now. I'll hold it tight. Her name was Áine. There. ---------- */
function ch11Page2(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KE(g),{TAU,INK,R,P,C,E}=K;K.st.s=1121;
if(on('back')){K.day(170);P('M0 196 C200 186 440 186 640 196 L640 364 L0 364 Z',K.LG(0,190,0,364,[0,'#a9cb60'],[0.4,'#82b04c'],[1,'#50802f']),INK,0.8);K.grass(1000,196,364);for(let i=0;i<70;i++){const x=R()*640,y=204+R()*156;K.blossom(x,y,2+R()*1.4,['#fff','#f7b9cb','#ffe48a'][i%3],'#d99a2c')}}
if(on('live')){
  // four old stones in a half ring; their notches light one after another, spelling her name
  const lit=Math.floor(Math.max(0,t-1.5)/0.6);
  [[150,290,96,4,1],[250,262,110,5,-1],[390,262,110,3,1],[490,290,96,4,-1]].forEach(([x,y,h,n,sd],i)=>{const before=[0,4,9,12][i];K.ogham(x,y,h,n,Math.max(0,Math.min(n,lit-before)),sd)});
  // Brigid in the middle, the ribbon held to her heart
  const x=320,y=356;K.queenBack(x,y,1,{t,hand:[x-6,y-108],hand2:[x+6,y-108]});
  P(`M${x-6} ${y-108} C${x-14} ${y-96} ${x-8} ${y-80} ${x-16} ${y-64}`,null,'#2bbf6a',3);
  if(lit>=16)K.gold(x,y-120,90+8*Math.sin(t*2),0.5);
  K.petals(t,20,6);
}
if(on('front'))K.frame({kind:'arch',x0:70,x1:570,ys:150,yt:12,seed:1120});
}
/* ---------- XII.i  I followed where her ribbon went, beyond the last of light ---------- */
function ch12Page1(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KE(g),{TAU,INK,R,P,C,E}=K;K.st.s=1211;
if(on('back')){let gr=g.createLinearGradient(0,0,0,364);gr.addColorStop(0,'#1a1430');gr.addColorStop(0.6,'#5a3a5a');gr.addColorStop(1,'#a0604a');g.fillStyle=gr;g.fillRect(0,0,640,364);
  for(let x=-20;x<680;x+=40)K.crown(x+R()*10,120+R()*30,30+R()*10,'#2a2046','#4a3a72','#1c1630',300);
  for(let x=0;x<680;x+=62)K.crown(x+R()*14,176+R()*20,26+R()*8,'#35265a','#5a4486','#241a3c',304);P('M0 302 C200 294 440 294 640 302 L640 364 L0 364 Z',K.LG(0,296,0,364,[0,'#4a3454'],[1,'#17101f']),INK,0.9);K.grass(900,302,364,0,640,['rgba(190,150,200,0.35)','rgba(8,4,14,0.55)','rgba(110,84,130,0.5)']);for(const[x,y,q]of[[120,338,1],[134,344,0.7],[300,322,0.7],[430,342,1],[444,336,0.7],[520,326,0.8]]){K.halo(x,y-6*q,22*q,'90,255,190',0.45);P(`M${x-1.8*q} ${y} L${x-1.3*q} ${y-8*q} L${x+1.3*q} ${y-8*q} L${x+1.8*q} ${y} Z`,'#d8f4e4',INK,0.6);P(`M${x-6*q} ${y-7*q} C${x-5*q} ${y-14*q} ${x+5*q} ${y-14*q} ${x+6*q} ${y-7*q} Q${x} ${y-5*q} ${x-6*q} ${y-7*q} Z`,'#4fc9a0',INK,0.7)}}
if(on('live')){
  // the ribbon goes ahead through the dark branches, glowing; she follows it
  const pts=[];for(let i=0;i<=40;i++){const f=i/40;pts.push([200+f*300+Math.sin(f*9+t*1.5)*24,330-f*230+Math.sin(f*6+t)*10])}
  g.save();g.globalCompositeOperation='screen';g.strokeStyle='rgba(60,255,140,0.35)';g.lineWidth=12;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();
  g.strokeStyle=INK;g.lineWidth=5.4;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.strokeStyle='#2fc873';g.lineWidth=3.8;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  g.strokeStyle='rgba(230,255,240,0.75)';g.lineWidth=0.9;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y-0.8):g.moveTo(x,y-0.8));g.stroke();
  K.queenBack(200,356,0.9,{t,flow:0.3,face:1});
  K.fireflies(20,t,[60,60,520,220],'160,255,190',21);
}
if(on('front'))K.frame({kind:'arch',x0:70,x1:570,ys:140,yt:10,night:true,seed:1210});
}
/* ---------- XII.ii  and found her sitting by a fire that never ends at night ---------- */
const ch12Fire=(end)=>function(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KE(g),{TAU,INK,R,P,C,E}=K;K.st.s=1221;
if(on('back')){K.night(230,0);}
if(on('live')){
  K.fire(320,300,1.2,t);
  K.childSit(286,318,1.5);
  // she comes up to it; in the end where he came back, he is already there, kneeling, his crown laid in the grass
  const near=Math.min(1,t/6);K.queenBack(420-near*40,352,0.95,{t});
  if(end==='together'){K.kneel(220,330,1.1);P('M190 336 L190 330 L194 333 L198 328 L202 333 L206 330 L206 336 Z','#c89a2a',INK,0.7)}
}
if(on('front'))K.frame({kind:'oval',rx:270,ry:170,night:true,seed:1220});
};
const ch12aPage2=ch12Fire('together'),ch12bPage2=ch12Fire('alone');
/* ---------- XII.iii (together)  our daughter runs beneath the boughs, and we are whole again ---------- */
function ch12aPage3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KE(g),{TAU,INK,R,P,C,E}=K;K.st.s=1231;
if(on('back')){K.day(200);K.youngTree(320,250,2.6,0,77);}
if(on('live')){
  // the three of them under the tree; she runs round it, laughing
  const a=t*0.9,cx=320+Math.cos(a)*120,cy=300+Math.sin(a)*26;
  K.kingBack(274,356,1,{t:t*0.3,hand:[302,250]});
  K.queenBack(330,356,1,{t,hand:[312,250]});
  K.childBack(cx,cy,1.6,t);
  K.petals(t,40,9);K.gold(320,240,200,0.3);
}
if(on('front'))K.frame({kind:'arch',x0:70,x1:570,ys:140,yt:10,seed:1230});
}
/* ---------- XII.iii (alone)  each spring I bring is Áine's spring. She's in the green of things ---------- */
function ch12bPage3(g,t,layer){const LY=layer||'all',on=n=>LY==='all'||LY===n;const K=KE(g),{TAU,INK,R,P,C,E}=K;K.st.s=1241;
if(on('back')){K.dawn(170,0);P('M0 220 C200 206 440 206 640 220 L640 364 L0 364 Z',K.LG(0,208,0,364,[0,'#b4c06a'],[0.4,'#7ea64c'],[1,'#467430']),INK,0.8);K.grass(1000,218,364);for(let i=0;i<90;i++){const x=R()*640,y=228+R()*130;K.blossom(x,y,1.8+R()*1.6,['#fff','#f7b9cb','#ffe48a','#cdb8f2'][i%4],'#d99a2c')}
  for(let x=-10;x<200;x+=36)K.crown(x,250+R()*10,34,'#5e9a3a','#4f8a30','#5a3e22',300);}
if(on('live')){
  // she stands alone at the edge of the wood; the wind goes through the grass in green ribbons, and a doe comes out to her
  K.queenBack(300,350,1,{t,flow:0.5*Math.sin(t)});
  for(let i=0;i<5;i++){const f=(t*0.15+i/5)%1,y=200+i*28;g.strokeStyle=`rgba(43,191,106,${(0.6*(1-f)).toFixed(2)})`;g.lineWidth=2.4;g.beginPath();g.moveTo(f*700-60,y);g.quadraticCurveTo(f*700,y-14,f*700+60,y);g.stroke()}
  K.doe(470,330,-1,t*2,1.1);
  K.petals(t,24,12);
}
if(on('front'))K.frame({kind:'arch',x0:70,x1:570,ys:150,yt:12,seed:1240});
}

export { KC, KE };
export type PageFn = (g: CanvasRenderingContext2D, t: number, layer?: string) => void;
export { ch11Page1, ch11Page2, ch12Page1, ch12aPage2, ch12bPage2, ch12aPage3, ch12bPage3, ch9Page1, ch9Page2, ch9Page3, ch10Page1, ch10Page2, ch10Page3, ch3cPage1, ch3cPage2, ch3cPage3, ch2Land1, ch2Land2, ch3Page1, ch3Page2, ch3Page3, ch4Page1, ch4Page2, ch4Page3, ch4Page4, ch5Page1, ch5Page2, ch5Page3, ch6Page1, ch6Page2, ch6Page3, ch7Page1, ch7Page2, ch7Page3, kellsPage1, kellsPage2, kellsPage3, ch2Page1, ch2Page2, ch2Page3, ch2Page4, pro1, pro2, pro3, pro4 };
