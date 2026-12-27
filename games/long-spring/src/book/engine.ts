// @ts-nocheck
/**
 * The book player: a page of parchment in a knotwork border; each painting is first drawn in pencil,
 * then washed in with colour, comes alive, and is rubbed out again before the page turns.
 * The verses are written in under it as the voice reads them. One instance per book shown.
 */
import { keep } from "../care";
import type { Book } from "./books";

/* the parts every book shares are made once */
let SHARED = null;
keep(() => { SHARED = null; });
function shared() {
  if (SHARED) return SHARED;
/* ================= the book ================= */
  const BW=960,BH=640,PX=160,PY=70,PW=640,PH=364;
  const INK='#2d2014',GREEN='#2f7a46',GOLD='#b8913e';
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  let rs=12345;const rnd=()=>{rs=(rs*16807)%2147483647;return(rs-1)/2147483646};
  /* the pencil drawing under each painting: its edges, in sepia ink */
  function sketch(src){const w=src.width,h=src.height,d=src.getContext('2d').getImageData(0,0,w,h).data,L=new Float32Array(w*h);
    for(let i=0;i<w*h;i++)L[i]=d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11;
    const c=mk(w,h),o=c.getContext('2d'),id=o.createImageData(w,h),q=id.data;
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;
      const gx=L[i-w+1]+2*L[i+1]+L[i+w+1]-L[i-w-1]-2*L[i-1]-L[i+w-1],gy=L[i+w-1]+2*L[i+w]+L[i+w+1]-L[i-w-1]-2*L[i-w]-L[i-w+1];
      const m=Math.min(1,Math.hypot(gx,gy)/220),sh=Math.max(0,(150-L[i])/150)*0.22;
      const a=Math.min(1,m*0.95+sh);q[i*4]=58;q[i*4+1]=40;q[i*4+2]=26;q[i*4+3]=a*255}
    o.putImageData(id,0,0);return c}
  /* each painting is three layers: a still back, the moving figures, a still front; only the middle is redrawn */
  function Live(fn){const L2=()=>{const c=mk(PW*2,PH*2),x=c.getContext('2d');return[c,x]};
    const[B,bx]=L2();bx.scale(2,2);fn(bx,0,'back');const[F,fx]=L2();fx.scale(2,2);fn(fx,0,'front');const[L,lx]=L2();
    const o={last:-1,col:L,render(ta){if(Math.abs(ta-o.last)<1e-4)return L;o.last=ta;lx.setTransform(1,0,0,1,0,0);lx.clearRect(0,0,L.width,L.height);lx.drawImage(B,0,0);
      lx.setTransform(2,0,0,2,0,0);fn(lx,ta,'live');lx.setTransform(1,0,0,1,0,0);lx.drawImage(F,0,0);lx.setTransform(2,0,0,2,0,0);fn(lx,ta,'top');lx.setTransform(1,0,0,1,0,0);return L},
      snap(){const c=mk(L.width,L.height);c.getContext('2d').drawImage(L,0,0);return sketch(c)}};
    o.render(0);o.sk0=o.snap();o.skE=null;return o}
  /* paper grain, pressed into the paint */
  const GRAIN=(()=>{const c=mk(PW*2,PH*2),o=c.getContext('2d'),id=o.createImageData(c.width,c.height),q=id.data;for(let i=0;i<q.length;i+=4){const v=225+rnd()*30;q[i]=v;q[i+1]=v-4;q[i+2]=v-12;q[i+3]=255}o.putImageData(id,0,0);return c})();
  /* ---- the brush: soft, a little ragged ---- */
  const BR=(()=>{const c=mk(64,64),o=c.getContext('2d');const gr=o.createRadialGradient(32,32,4,32,32,31);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(0.55,'rgba(0,0,0,0.9)');gr.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=gr;o.fillRect(0,0,64,64);
    o.globalCompositeOperation='destination-out';for(let i=0;i<90;i++){const a=rnd()*6.283,d=18+rnd()*13;o.fillStyle=`rgba(0,0,0,${0.3+rnd()*0.6})`;o.beginPath();o.arc(32+Math.cos(a)*d,32+Math.sin(a)*d,1+rnd()*3,0,6.283);o.fill()}return c})();
  /* strokes become a flat list of brush stamps, so any moment can be redrawn exactly */
  function stampsOf(strokes){const out=[];for(const s of strokes){const n=Math.max(2,Math.ceil(s.len/(s.w*0.22)));for(let i=0;i<=n;i++){const f=i/n,bend=Math.sin(f*Math.PI)*s.bow;out.push([s.x+Math.cos(s.a)*s.len*f-Math.sin(s.a)*bend,s.y+Math.sin(s.a)*s.len*f+Math.cos(s.a)*bend,s.w*(0.75+0.25*Math.sin(f*Math.PI))])}}return out}
  function sketchStrokes(){const st=[];for(let y=-6;y<PH+20;y+=34)for(let x=-6;x<PW+20;x+=34){const a=rnd()*6.283;st.push({x:x+(rnd()-0.5)*14-Math.cos(a)*22,y:y+(rnd()-0.5)*14-Math.sin(a)*22,a,len:44+rnd()*20,w:30+rnd()*12,bow:(rnd()-0.5)*16,k:Math.hypot(x-PW/2,(y-PH/2)*1.6)+rnd()*120})}
    st.sort((p,q)=>p.k-q.k);return stampsOf(st)}
  function washStrokes(){const st=[];for(let y=-4;y<PH+16;y+=15){let x=-30-rnd()*30;while(x<PW+20){const len=110+rnd()*120;st.push({x,y:y+(rnd()-0.5)*10,a:(rnd()-0.5)*0.25,len,w:40+rnd()*16,bow:(rnd()-0.5)*14,k:x*0.8+y*1.1+rnd()*160});x+=len*0.62}}
    st.sort((p,q)=>p.k-q.k);return stampsOf(st)}
  function eraseStrokes(){const st=[];for(let y=-6;y<PH+20;y+=30)for(let x=-6;x<PW+20;x+=40){const a=-0.5+(rnd()-0.5)*0.6;st.push({x:x-30,y:y+20,a,len:70+rnd()*40,w:40+rnd()*16,bow:(rnd()-0.5)*20,k:(PW-x)*0.6+y*0.9+rnd()*220})}st.sort((p,q)=>p.k-q.k);return stampsOf(st)}
  /* each page keeps two masks (pencil, paint) that grow stamp by stamp, and are rubbed away the same way */
  function Page(pic){const m={pic,S:mk(PW,PH),C:mk(PW,PH),ss:sketchStrokes(),cs:washStrokes(),es:eraseStrokes(),n:[0,0,0,0]};return m}
  function stampTo(c,list,a,b,op){const o=c.getContext('2d');o.globalCompositeOperation=op;for(let i=a;i<b;i++){const[x,y,w]=list[i];o.drawImage(BR,x-w/2,y-w/2,w,w)}o.globalCompositeOperation='source-over'}
  function setMasks(pg,pS,pC,eC,eS){const want=[Math.round(pS*pg.ss.length),Math.round(pC*pg.cs.length),Math.round(eC*pg.es.length),Math.round(eS*pg.es.length)];
    if(want.some((v,i)=>v<pg.n[i])){pg.S.getContext('2d').clearRect(0,0,PW,PH);pg.C.getContext('2d').clearRect(0,0,PW,PH);pg.n=[0,0,0,0]}
    stampTo(pg.S,pg.ss,pg.n[0],want[0],'source-over');stampTo(pg.C,pg.cs,pg.n[1],want[1],'source-over');
    stampTo(pg.C,pg.es,pg.n[2],want[2],'destination-out');stampTo(pg.S,pg.es,pg.n[3],want[3],'destination-out');pg.n=want}
  /* a soft, ragged watercolour edge, so the painting bleeds into the paper */
  const EDGE=(()=>{const c=mk(PW,PH),o=c.getContext('2d');o.fillStyle='#000';o.beginPath();const N=140;for(let i=0;i<=N;i++){const a=i/N*6.283,cx=Math.cos(a),cy=Math.sin(a);const sq=Math.pow(Math.pow(Math.abs(cx),5)+Math.pow(Math.abs(cy),5),-1/5);const n=1-0.035*(Math.sin(a*7+1)+Math.sin(a*13+2)*0.6+Math.sin(a*29)*0.4)-rnd()*0.02;const x=PW/2+cx*sq*(PW/2-6)*n,y=PH/2+cy*sq*(PH/2-6)*n;i?o.lineTo(x,y):o.moveTo(x,y)}o.fill();
    const b=mk(PW,PH),bo=b.getContext('2d');bo.filter='blur(5px)';bo.drawImage(c,0,0);return bo.filter==='blur(5px)'?b:c})();
  const W1=mk(PW*2,PH*2),W2=mk(PW*2,PH*2);
  function layer(wc,img,mask,grain){const o=wc.getContext('2d');o.globalCompositeOperation='source-over';o.clearRect(0,0,wc.width,wc.height);o.drawImage(img,0,0);
    if(grain){o.globalCompositeOperation='multiply';o.globalAlpha=0.55;o.drawImage(GRAIN,0,0);o.globalAlpha=1}
    o.globalCompositeOperation='destination-in';o.drawImage(mask,0,0,wc.width,wc.height);o.drawImage(EDGE,0,0,wc.width,wc.height);o.globalCompositeOperation='source-over'}
  /* ---- the Celtic frame ---- */
  function triskele(g,x,y,R,col,lw,rot=0){g.save();g.translate(x,y);g.rotate(rot);g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';
    for(let k=0;k<3;k++){const ak=k*2.0944-1.5708,cx=Math.cos(ak)*R*0.5,cy=Math.sin(ak)*R*0.5;g.beginPath();
      for(let i=0;i<=80;i++){const th=i/80*2.6*Math.PI,rho=R*0.5*(1-th/(2.9*Math.PI)),ph=ak+Math.PI+th;const px=cx+Math.cos(ph)*rho,py=cy+Math.sin(ph)*rho;i?g.lineTo(px,py):g.moveTo(px,py)}g.stroke()}g.restore()}
  function medallion(g,x,y,R){g.save();g.beginPath();g.arc(x,y,R+3,0,6.283);g.fillStyle='#1c1410';g.fill();g.beginPath();g.arc(x,y,R,0,6.283);const gr=g.createRadialGradient(x-6,y-6,2,x,y,R);gr.addColorStop(0,'#2f6a44');gr.addColorStop(1,'#163824');g.fillStyle=gr;g.fill();
    g.strokeStyle=GOLD;g.lineWidth=1.6;g.beginPath();g.arc(x,y,R-3,0,6.283);g.stroke();triskele(g,x,y,R*0.78,'#1c1410',4.2);triskele(g,x,y,R*0.78,'#d8b25a',2.2);g.restore()}
  function plait(g,x0,y0,x1,y1){const L=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/L,uy=(y1-y0)/L,nx=-uy,ny=ux,n=Math.max(2,Math.round(L/16)),amp=6.5;
    const pt=(s,sg)=>{const o=sg*amp*Math.sin(Math.PI*n*s/L);return[x0+ux*s+nx*o,y0+uy*s+ny*o]};
    const strand=(sg,a,b,col)=>{g.lineCap='butt';const path=()=>{g.beginPath();for(let s=a;s<=b+0.01;s+=1.5){const p=pt(Math.min(s,b),sg);s===a?g.moveTo(...p):g.lineTo(...p)}};path();g.strokeStyle='#1c1410';g.lineWidth=7.4;g.stroke();path();g.strokeStyle=col;g.lineWidth=4.2;g.stroke();path();g.strokeStyle='rgba(255,255,255,0.22)';g.lineWidth=1.2;g.stroke()};
    const cA='#3f8f58',cB='#c49a44';strand(1,0,L,cA);strand(-1,0,L,cB);
    const step=L/n,dl=step*0.36;for(let j=1;j<n;j++){const c=j*step;j%2?strand(1,c-dl,c+dl,cA):strand(-1,c-dl,c+dl,cB)}}
  const BG=(()=>{const c=mk(BW*2,BH*2),g=c.getContext('2d');g.scale(2,2);
    const gr=g.createRadialGradient(BW/2,BH/2,120,BW/2,BH/2,620);gr.addColorStop(0,'#f5ecd4');gr.addColorStop(0.7,'#ead9b2');gr.addColorStop(1,'#cdb284');g.fillStyle=gr;g.fillRect(0,0,BW,BH);
    for(let i=0;i<14;i++){const x=rnd()*BW,y=rnd()*BH,R=40+rnd()*120,s=g.createRadialGradient(x,y,0,x,y,R);s.addColorStop(0,'rgba(150,110,60,0.06)');s.addColorStop(1,'rgba(150,110,60,0)');g.fillStyle=s;g.fillRect(x-R,y-R,R*2,R*2)}
    g.lineWidth=0.6;for(let i=0;i<2600;i++){const x=rnd()*BW,y=rnd()*BH,a=rnd()*6.283,l=2+rnd()*7;g.strokeStyle=`rgba(${rnd()<0.5?'120,90,50':'255,250,235'},${0.06+rnd()*0.08})`;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
    g.strokeStyle='#5a4426';g.lineWidth=1.2;g.strokeRect(13,13,BW-26,BH-26);
    const m=31,R=21;plait(g,m+R+2,m,BW-m-R-2,m);plait(g,m+R+2,BH-m,BW-m-R-2,BH-m);plait(g,m,m+R+2,m,BH-m-R-2);plait(g,BW-m,m+R+2,BW-m,BH-m-R-2);
    g.strokeStyle='#1c1410';g.lineWidth=1.4;g.strokeRect(49,49,BW-98,BH-98);g.strokeStyle=GOLD;g.lineWidth=1;g.strokeRect(53,53,BW-106,BH-106);
    for(const[x,y]of[[m,m],[BW-m,m],[m,BH-m],[BW-m,BH-m]])medallion(g,x,y,R);
    /* a thin ruled border round the painting, and little knots at the folio */
    
    return c})();
  /* ---- the ribbon bookmark, hanging over the top edge ---- */
  function bookmark(g,t){const x=852,sw=Math.sin(t*1.3)*3,len=148;g.save();
    g.fillStyle='rgba(0,0,0,0.18)';g.beginPath();g.moveTo(x+3,0);g.lineTo(x+27,0);g.quadraticCurveTo(x+27+sw,len*0.6,x+27+sw*1.6,len+4);g.lineTo(x+15+sw*1.6,len-8);g.lineTo(x+3+sw*1.6,len+4);g.quadraticCurveTo(x+3+sw,len*0.6,x+3,0);g.fill();
    g.beginPath();g.moveTo(x,0);g.lineTo(x+22,0);g.quadraticCurveTo(x+22+sw,len*0.6,x+22+sw*1.6,len);g.lineTo(x+11+sw*1.6,len-11);g.lineTo(x+sw*1.6,len);g.quadraticCurveTo(x+sw,len*0.6,x,0);g.closePath();
    const gr=g.createLinearGradient(x,0,x+22,0);gr.addColorStop(0,'#1e8a4a');gr.addColorStop(0.45,'#2fc070');gr.addColorStop(1,'#167a40');g.fillStyle=gr;g.fill();g.strokeStyle='#123a22';g.lineWidth=1.2;g.stroke();
    g.clip();const gy=((t*60)%320)-60;const sh=g.createLinearGradient(0,gy-30,0,gy+30);sh.addColorStop(0,'rgba(255,255,255,0)');sh.addColorStop(0.5,'rgba(220,255,230,0.45)');sh.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sh;g.fillRect(x-10,0,50,len+10);g.restore()}
  /* ---- words, written on as the voice says them ---- */
  function writeLine(g,text,y,p,alpha,big){if(p<=0||alpha<=0)return;g.save();g.globalAlpha=alpha;g.textBaseline='alphabetic';
    const fBody='italic 25px "LS Fell", Georgia, serif',fCap='40px "LS Uncial", Georgia, serif';
    const cap=big?text[0]:'',rest=big?text.slice(1):text;g.font=fCap;const wc=cap?g.measureText(cap).width+2:0;g.font=fBody;const wr=g.measureText(rest).width,x0=BW/2-(wc+wr)/2;
    g.beginPath();g.rect(x0-30,y-50,(wc+wr+60)*p,80);g.clip();
    if(cap){g.font=fCap;g.fillStyle=GREEN;g.fillText(cap,x0,y+3);g.lineWidth=0.8;g.strokeStyle=GOLD;g.strokeText(cap,x0,y+3)}
    g.font=fBody;g.fillStyle=INK;g.fillText(rest,x0+wc,y);g.restore()}
  function folio(g,n,a){g.save();g.globalAlpha=a;g.font='italic 17px "LS Fell", Georgia, serif';g.fillStyle='#5a4426';g.textAlign='center';g.fillText(n,BW/2,574);
    g.strokeStyle='#5a4426';g.lineWidth=0.8;for(const s of[-1,1]){g.beginPath();g.moveTo(BW/2+s*16,569);g.quadraticCurveTo(BW/2+s*40,560,BW/2+s*64,569);g.stroke()}g.restore()}
  
  SHARED = { BW, BH, PX, PY, PW, PH, INK, GREEN, GOLD, mk, rnd, sketch, Live, GRAIN, BR, Page, setMasks, EDGE, layer, W1, W2, medallion, BG, bookmark, writeLine, folio };
  return SHARED;
}

const sm = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const lin = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

function titlePage(S, ctx, title, a, a2) {
  const { BW, GREEN, GOLD, INK } = S;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = "center";
  ctx.fillStyle = "#5a4426";
  ctx.font = 'italic 22px "LS Fell", Georgia, serif';
  ctx.fillText(title.over, BW / 2, 196);
  if (title.num) {
    ctx.fillStyle = GREEN;
    ctx.font = '72px "LS Uncial", Georgia, serif';
    ctx.fillText(title.num, BW / 2, 292);
    ctx.lineWidth = 1;
    ctx.strokeStyle = GOLD;
    ctx.strokeText(title.num, BW / 2, 292);
  }
  ctx.fillStyle = INK;
  ctx.font = '46px "LS Uncial", Georgia, serif';
  ctx.fillText(title.name, BW / 2, title.num ? 360 : 330);
  if (title.sub) {
    ctx.fillStyle = "#5a4426";
    ctx.font = 'italic 21px "LS Fell", Georgia, serif';
    ctx.fillText(title.sub, BW / 2, title.num ? 396 : 366);
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = a2;
  S.medallion(ctx, BW / 2, 456, 32);
  ctx.restore();
}

export function fontsReady(): Promise<unknown> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  return Promise.race([
    Promise.all([document.fonts.load('40px "LS Uncial"'), document.fonts.load('italic 25px "LS Fell"')]),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
}

/** just the title page of a book, still: the card at the start of a chapter */
export function drawTitle(cv: HTMLCanvasElement, book: Book) {
  const S = shared();
  cv.width = S.BW * 2;
  cv.height = S.BH * 2;
  const ctx = cv.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.drawImage(S.BG, 0, 0, S.BW, S.BH);
  titlePage(S, ctx, book.title, 1, 1);
  S.bookmark(ctx, 0);
}

/** one page of a book, finished and still: the painting, its verses, the folio (for the Book of Memories) */
export function drawPage(cv: HTMLCanvasElement, book: Book, i: number) {
  const S = shared();
  const { BW, BH, PX, PY, PW, PH } = S;
  cv.width = BW * 2;
  cv.height = BH * 2;
  const ctx = cv.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.drawImage(S.BG, 0, 0, BW, BH);
  const p = book.pages[i];
  const LV = S.Live(p.paint);
  LV.render(p.dur - 3.6);
  const w = S.mk(PW * 2, PH * 2), o = w.getContext("2d");
  o.drawImage(LV.col, 0, 0);
  o.globalCompositeOperation = "multiply";
  o.globalAlpha = 0.55;
  o.drawImage(S.GRAIN, 0, 0);
  o.globalAlpha = 1;
  o.globalCompositeOperation = "destination-in";
  o.drawImage(S.EDGE, 0, 0, w.width, w.height);
  ctx.drawImage(w, PX, PY, PW, PH);
  p.lines.forEach(([, txt], k) => S.writeLine(ctx, txt, p.lines.length > 2 ? 476 + k * 32 : 486 + k * 38, 1, 1, k === 0 && i === 0));
  S.folio(ctx, p.folio, 1);
  S.bookmark(ctx, 0);
}

/** the pictures move faster than they were painted for: a page is about eight seconds, and nobody waits for the words */
const RATE = 1.65;

export type BookOpts = {
  /** draw still pictures and no brushwork */
  reduced: boolean;
  /** open on the title page (false: start with the first painting) */
  withTitle: boolean;
  /** a page's verses begin: read them */
  onVerse?: (text: string, page: number) => void;
  /** the page changed */
  onPage?: (page: number, count: number) => void;
  /** asked before a page is rubbed out and at the very end: true keeps the book waiting (the voice is still reading) */
  hold?: () => boolean;
  onEnd?: () => void;
};

export function createBook(cv: HTMLCanvasElement, book: Book, o: BookOpts) {
  const S = shared();
  const { BW, BH, PX, PY, PW, PH } = S;
  cv.width = BW * 2;
  cv.height = BH * 2;
  const ctx = cv.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const RM = o.reduced;
  const PAGES = [];
  if (o.withTitle) PAGES.push({ title: true, D: 4.2 });
  for (const p of book.pages) PAGES.push({ D: p.dur, folio: p.folio, lines: p.lines, paint: p.paint });
  PAGES[PAGES.length - 1].last = true;
  let acc = 0;
  for (const p of PAGES) {
    p.t0 = acc;
    acc += p.D;
  }
  const DUR = acc;
  const first = PAGES.findIndex((p) => !p.title);
  // the paintings are made as they are needed, so the first page comes up at once
  const pic = (p) => {
    if (!p.pg) p.pg = S.Page(S.Live(p.paint));
    return p.pg;
  };
  const motes = [...Array(22)].map(() => ({ x: S.rnd() * PW, y: S.rnd() * PH, s: 0.3 + S.rnd() * 0.7, ph: S.rnd() * 6.28 }));
  const pageAt = (T) => {
    let i = 0;
    for (let k = 0; k < PAGES.length; k++) if (T >= PAGES[k].t0) i = k;
    return i;
  };
  let read = -1;
  let shownPage = -1;

  function frame(T) {
    const i = pageAt(T), p = PAGES[i], u = T - p.t0;
    if (i !== shownPage) {
      shownPage = i;
      o.onPage?.(i, PAGES.length);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.drawImage(S.BG, 0, 0, BW, BH);
    const out = p.last ? 0 : sm((u - (p.D - 1.4)) / 1.0);
    if (p.title) titlePage(S, ctx, book.title, (RM ? 1 : sm((u - 0.3) / 1.2)) * (1 - out), (RM ? 1 : sm((u - 1.2) / 1.4)) * (1 - out));
    else {
      const pg = pic(p);
      let pS, pC, eC, eS;
      if (RM) { pS = pC = 1; eC = eS = 0; }
      else {
        pS = sm((u - 0.1) / 1.1);
        pC = lin((u - 0.6) / 1.5);
        eC = p.last ? 0 : lin((u - (p.D - 1.4)) / 0.7);
        eS = p.last ? 0 : lin((u - (p.D - 1.0)) / 0.7);
      }
      const LV = pg.pic, ta = RM ? 6 : Math.max(0, u - 2.1), endAt = p.D - 1.5;
      LV.render(p.last ? ta : Math.min(ta, endAt - 2.1));
      let sk = LV.sk0;
      if (!p.last && u >= endAt) {
        if (!LV.skE) LV.skE = LV.snap();
        sk = LV.skE;
      }
      S.setMasks(pg, pS, pC, eC, eS);
      const skOn = !(pC >= 1 && eC <= 0);
      if (skOn) S.layer(S.W1, sk, pg.S, false);
      S.layer(S.W2, LV.col, pg.C, true);
      const z = RM ? 1 : 1 + 0.035 * sm(u / p.D);
      ctx.save();
      ctx.translate(PX + PW / 2, PY + PH / 2);
      ctx.scale(z, z);
      ctx.translate(-PW / 2, -PH / 2);
      if (skOn) ctx.drawImage(S.W1, 0, 0, PW, PH);
      ctx.drawImage(S.W2, 0, 0, PW, PH);
      const ma = pC * (1 - eC);
      if (ma > 0.3 && !RM) {
        ctx.globalCompositeOperation = "lighter";
        for (const m of motes) {
          const y = (m.y - T * 8 * m.s + PH * 4) % PH, x = m.x + Math.sin(T * 0.6 + m.ph) * 10, tw = 0.5 + 0.5 * Math.sin(T * 2 + m.ph);
          const gr = ctx.createRadialGradient(x, y, 0, x, y, 3.5);
          gr.addColorStop(0, `rgba(255,240,190,${0.55 * tw * ma})`);
          gr.addColorStop(1, "rgba(255,240,190,0)");
          ctx.fillStyle = gr;
          ctx.fillRect(x - 4, y - 4, 8, 8);
        }
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
      if (u >= p.lines[0][0] && read !== i) {
        read = i;
        o.onVerse?.(p.lines.map((l) => l[1]).join(" "), i);
      }
      p.lines.forEach(([t0, txt], k) => {
        const pr = RM ? 1 : lin((u - t0) / Math.max(1.1, txt.length / 40));
        S.writeLine(ctx, txt, p.lines.length > 2 ? 476 + k * 32 : 486 + k * 38, pr, 1 - out, k === 0 && i === first);
      });
      S.folio(ctx, p.folio, (RM ? 1 : sm((u - 2.5) / 1)) * (1 - out));
    }
    S.bookmark(ctx, RM ? 0 : T);
  }

  let T = 0, last = 0, run = true, raf = 0, ended = false;
  const loop = (ts) => {
    raf = 0;
    if (!run) return;
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    let nT = T + dt * RATE;
    const p = PAGES[pageAt(T)];
    // wait for the voice before rubbing a page out, and before closing the book
    const gate = p.last ? DUR - 0.001 : p.t0 + p.D - 1.45;
    if (T <= gate && nT > gate && o.hold?.()) nT = gate;
    T = nT;
    if (T >= DUR) {
      T = DUR - 0.001;
      frame(T);
      if (!ended) {
        ended = true;
        run = false;
        o.onEnd?.();
      }
      return;
    }
    frame(T);
    raf = requestAnimationFrame(loop);
  };
  const kick = () => {
    if (!raf && run) {
      last = 0;
      raf = requestAnimationFrame(loop);
    }
  };
  const go = (t) => {
    T = Math.max(0, Math.min(DUR - 0.001, t));
    read = -1;
    frame(T);
  };
  frame(0);
  kick();
  return {
    pages: PAGES.length,
    play() { run = true; kick(); },
    pause() { run = false; },
    get running() { return run; },
    next() {
      const i = pageAt(T);
      if (i < PAGES.length - 1) go(PAGES[i + 1].t0);
      else { T = DUR; ended = true; run = false; o.onEnd?.(); }
    },
    prev() {
      const i = pageAt(T), p = PAGES[i];
      go(T - p.t0 > 1.5 || i === 0 ? p.t0 : PAGES[i - 1].t0);
    },
    seek: go,
    destroy() {
      run = false;
      if (raf) cancelAnimationFrame(raf);
    },
  };
}
