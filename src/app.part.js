(function(){
/* ---------- fonts: the Fretwork name, the interface, and the notes ---------- */
const FONTS=Object.assign({brand:'"Six Caps"',ui:'"Sofia Sans"',note:'"Atkinson Hyperlegible Next"'},window.FW_FONTS||{});
const FN=FONTS.note+", Inter, sans-serif",FBR=FONTS.brand+", Inter, sans-serif";
{const r=document.documentElement.style;r.setProperty("--sans",FONTS.ui+", Inter, -apple-system, system-ui, sans-serif");r.setProperty("--brand",FONTS.brand+", Inter, sans-serif");r.setProperty("--note",FONTS.note+", Inter, sans-serif");}
"use strict";
const T=Theory,NOTES=T.NOTES,STD=T.OPEN;let OPEN=STD.slice();
{const vo=T.voicings;T.voicings=function(p,tun){const base=vo.apply(this,arguments);if(!p||p.type!=="5"||p.bass!=null)return base;const t=tun||STD;if(!T.sameTuning(t,STD))return base;
  const fe=((p.root-4)%12+12)%12,fa=((p.root-9)%12+12)%12;const out=[];
  if(fe<=8)out.push(fe===0?{f:[0,2,2,-1,-1,-1],g:[0,1,2,0,0,0],barre:null,pos:0,tun:t}:{f:[fe,fe+2,fe+2,-1,-1,-1],g:[1,3,4,0,0,0],barre:null,pos:fe,tun:t});
  if(fa<=8)out.push(fa===0?{f:[-1,0,2,2,-1,-1],g:[0,0,1,2,0,0],barre:null,pos:0,tun:t}:{f:[-1,fa,fa+2,fa+2,-1,-1],g:[0,1,3,4,0,0],barre:null,pos:fa,tun:t});
  out.sort((a,b)=>a.pos-b.pos);return out.concat(base);};}
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let toastT;function toast(msg,ms){const t=$("toast");t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms||3800);}
const ICON_PLAY='<path d="M8 5l11 7-11 7z"/>',ICON_PAUSE='<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>';

/* ================= storage ================= */
let S={done:{},best:{},days:[],tabs:[],progs:[],vol:0.85};
try{const r=localStorage.getItem("fretwork.v1");if(r)S=Object.assign(S,JSON.parse(r));}catch(e){}
["tabs","progs","days"].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[];});
if(!Number.isFinite(S.vol))S.vol=0.85;
/* older saves: if the chosen part stays silent for a long stretch (a solo-only lead track), switch to the main guitar part */
S.tabs.forEach(t=>{try{if(t.kind!=="gp"||t.tiPicked||!t.gp||!t.gp.tracks||t.gp.tracks.length<2)return;t.tiPicked=1;const cur=t.gp.tracks[t.ti||0];const p=pickTrack(t.gp.tracks);if(p===(t.ti||0)||!cur||!cur.ev||!cur.ev.length)return;
  const late=cur.ev[0][0]/Math.max(1,cur.total||1);const pe=t.gp.tracks[p].ev;if(late>.12&&pe&&pe.length&&pe[0][0]<cur.ev[0][0]){t.ti=p;delete t.tuning;delete t.capo;delete t.bpm;}}catch(e){}});
if(Array.isArray(S.tuning)&&S.tuning.length===6&&S.tuning.every(n=>Number.isFinite(n)))OPEN=S.tuning.slice();
/* ---------- lefty mode: the highway, neck, chord charts and fretboards mirror for left-handed players ---------- */
let LEFTY=!!S.lefty;
{const C2=CanvasRenderingContext2D.prototype,of=C2.fillText,os=C2.strokeText,odi=C2.drawImage;
  const flipAlign=a=>a==="left"||a==="start"?"right":a==="right"||a==="end"?"left":a;
  /* the canvases are mirrored on screen, so each piece of text is drawn mirrored in place to read normally */
  const txt=orig=>function(t,x,y,mw){if(!LEFTY)return orig.apply(this,arguments);this.save();this.translate(x,y);this.scale(-1,1);this.textAlign=flipAlign(this.textAlign);if(mw==null)orig.call(this,t,0,0);else orig.call(this,t,0,0,mw);this.restore();};
  C2.fillText=txt(of);C2.strokeText=txt(os);
  /* photos (album art) stay the right way round */
  C2.drawImage=function(img){if(!LEFTY||!(img instanceof HTMLImageElement))return odi.apply(this,arguments);const a=arguments;let dx,dw;if(a.length===3){dx=a[1];dw=img.naturalWidth;}else if(a.length===5){dx=a[1];dw=a[3];}else{dx=a[5];dw=a[7];}
    const cx=dx+dw/2;this.save();this.translate(cx,0);this.scale(-1,1);this.translate(-cx,0);odi.apply(this,a);this.restore();};}
function leftyApply(){LEFTY=!!S.lefty;document.body.classList.toggle("lefty",LEFTY);if(typeof HW!=="undefined"){HW.stage=null;HW.w=0;}if(typeof NK!=="undefined"){NK.w=0;NK.base=null;}
  const c=$("leftyChip");if(c){c.setAttribute("aria-pressed",LEFTY?"true":"false");c.textContent=LEFTY?"Left-handed: on":"Left-handed: off";}
  document.querySelectorAll(".fbscroll").forEach(el=>{requestAnimationFrame(()=>{el.scrollLeft=LEFTY?el.scrollWidth:0;});});}
let SV=0;function save(){SV++;try{localStorage.setItem("fretwork.v1",JSON.stringify(S));}catch(e){toast("Couldn't save. Your browser storage may be full or blocked.");}}
const dkey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function logDay(){const t=dkey(new Date());if(!S.days.includes(t)){S.days.push(t);if(S.days.length>400)S.days=S.days.slice(-400);save();}renderStats();}
function streak(){const set=new Set(S.days);const d=new Date();if(!set.has(dkey(d)))d.setDate(d.getDate()-1);let n=0;while(set.has(dkey(d))){n++;d.setDate(d.getDate()-1);}return n;}
function strShort(si,tun){tun=tun||OPEN;return (si===0?"low ":si===5?"high ":"")+NOTES[tun[si]%12];}
function strName(si){return strShort(si)+" ("+["6th","5th","4th","3rd","2nd","1st"][si]+")";}

/* ================= audio: koa acoustic voice ================= */
let ctx=null,toneIn=null,master=null,clickBus=null;const bufs={};
function makeBodyIR(c){const sr=c.sampleRate,len=Math.floor(sr*.45),b=c.createBuffer(2,len,sr);
  const modes=[[98,1,.16],[188,1.15,.12],[232,.7,.09],[385,.55,.06],[510,.42,.05],[690,.32,.04],[1050,.24,.03],[1650,.18,.02],[2600,.12,.012],[4100,.07,.008]];
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);d[0]=1;
    for(const [f,a,dec] of modes){const ff=f*(ch?1.012:.994),ph=Math.random()*6.283;for(let i=1;i<len;i++){const t=i/sr;d[i]+=a*.06*Math.exp(-t/dec)*Math.sin(6.2832*ff*t+ph);}}
    for(let i=1;i<len;i++){const t=i/sr;d[i]+=(Math.random()*2-1)*.02*Math.exp(-t/.02);}}
  return b;}
function makeRoomIR(c){const sr=c.sampleRate,len=Math.floor(sr*1.5),b=c.createBuffer(2,len,sr);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<len;i++){const t=i/sr;lp+=.35*((Math.random()*2-1)-lp);d[i]=lp*Math.exp(-t/.38)*(t<.012?t/.012:1);}}
  return b;}
function ac(){
  if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;comp.connect(ctx.destination);
    master=ctx.createGain();master.gain.value=S.vol;
    const hp=ctx.createBiquadFilter();hp.type="highpass";hp.frequency.value=72;
    const shelf=ctx.createBiquadFilter();shelf.type="highshelf";shelf.frequency.value=3800;shelf.gain.value=2.5;
    const pres=ctx.createBiquadFilter();pres.type="peaking";pres.frequency.value=2200;pres.Q.value=1;pres.gain.value=1.5;
    const mix=ctx.createGain();toneIn=ctx.createGain();
    const dry=ctx.createGain();dry.gain.value=.55;toneIn.connect(dry);dry.connect(mix);
    try{const body=ctx.createConvolver();body.buffer=makeBodyIR(ctx);const bg=ctx.createGain();bg.gain.value=.7;toneIn.connect(body);body.connect(bg);bg.connect(mix);
      const room=ctx.createConvolver();room.buffer=makeRoomIR(ctx);const rg=ctx.createGain();rg.gain.value=.14;master.connect(room);room.connect(rg);rg.connect(comp);}catch(e){dry.gain.value=1;}
    mix.connect(hp);hp.connect(pres);pres.connect(shelf);shelf.connect(master);master.connect(comp);
    clickBus=ctx.createGain();clickBus.gain.value=.9;clickBus.connect(comp);}
  if(ctx.state==="suspended")ctx.resume();return ctx;}
function ksBuf(midi,variant){
  const sr=ctx.sampleRate,f=440*Math.pow(2,(midi-69)/12),Nf=sr/f,N=Math.max(4,Math.floor(Nf+.5));
  const T60=Math.max(1.2,Math.min(8,7.5-(midi-40)*.12))*(variant?.78:1),len=Math.floor(sr*Math.min(5,T60*.9));
  const buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0),ring=new Float32Array(N);
  const br=variant?.4:.62;let lp=0;for(let i=0;i<N;i++){lp+=br*((Math.random()*2-1)-lp);ring[i]=lp;}
  const P=Math.max(1,Math.round(N*(variant?.19:.12))),ex=ring.slice();for(let i=0;i<N;i++)ring[i]=ex[i]-.86*ex[(i-P+N)%N];
  let mean=0;for(let i=0;i<N;i++)mean+=ring[i];mean/=N;for(let i=0;i<N;i++)ring[i]-=mean;
  const g=Math.pow(10,-3/(T60*f));let p=0;
  for(let i=0;i<len;i++){const a=ring[p],b=ring[(p+1)%N];ring[p]=g*.5*(a+b);d[i]=a;p=(p+1)%N;}
  if(!variant&&midi<56){const n=Math.min(len,Math.floor(sr*.07));for(let i=0;i<n;i++)d[i]+=.22*Math.sin(6.2832*f*i/sr)*Math.exp(-i/(sr*.018));}
  let mx=0;for(let i=0;i<Math.min(len,N*10);i++)mx=Math.max(mx,Math.abs(d[i]));if(mx>0)for(let i=0;i<len;i++)d[i]/=mx*1.3;
  return {buf,rate:(N-.5)/Nf};}
let pickBuf=null;
function makePick(){const sr=ctx.sampleRate,n=Math.floor(sr*.014),b=ctx.createBuffer(1,n,sr),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(sr*.0025));return b;}
function pluck(midi,t,vol,dur,pan){const c=ac();if(!pickBuf)pickBuf=makePick();const a=bufs[midi]||(bufs[midi]=[ksBuf(midi,0),ksBuf(midi,1)]);
  const out=c.createGain();const v=vol*1.8*(.9+Math.random()*.15);const hold=Math.max(.08,dur);out.gain.setValueAtTime(v,t);out.gain.setTargetAtTime(0,t+hold,.09);
  if(c.createStereoPanner){const pn=c.createStereoPanner();pn.pan.value=Math.max(-.6,Math.min(.6,pan||0));out.connect(pn);pn.connect(toneIn);}else out.connect(toneIn);
  const lpf=c.createBiquadFilter();lpf.type="lowpass";lpf.frequency.value=2400+7000*Math.min(1,vol/.45);lpf.Q.value=.4;lpf.connect(out);
  const s1=c.createBufferSource();s1.buffer=a[0].buf;s1.playbackRate.value=a[0].rate;const g1=c.createGain();g1.gain.value=.8;s1.connect(g1);g1.connect(lpf);
  const s2=c.createBufferSource();s2.buffer=a[1].buf;s2.playbackRate.value=a[1].rate*1.0007;const g2=c.createGain();g2.gain.value=.32;s2.connect(g2);g2.connect(lpf);
  const pk=c.createBufferSource();pk.buffer=pickBuf;const bp=c.createBiquadFilter();bp.type="bandpass";bp.frequency.value=3200+Math.random()*900;bp.Q.value=.9;const pg=c.createGain();pg.gain.value=.09*Math.min(1,vol/.4);pk.connect(bp);bp.connect(pg);pg.connect(out);
  const end=t+hold+.8;s1.start(t);s2.start(t);pk.start(t);s1.stop(end);s2.stop(end);
  return {stop(){try{s1.stop();s2.stop();}catch(e){}}};}
function click(t,accent){const c=ac(),o=c.createOscillator(),g=c.createGain();o.type="triangle";o.frequency.value=accent?1750:1200;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(accent?.5:.3,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.05);o.connect(g);g.connect(clickBus);o.start(t);o.stop(t+.07);}
function strumV(v,t,vol,dur,off){off=off||0;const tu=v.tun||OPEN;let k=0;const n=v.f.filter(f=>f>=0).length;
  v.f.forEach((fr,i)=>{if(fr<0)return;const gap=.012+k*.0025+Math.random()*.004;pluck(tu[i]+fr+off,t+k*gap,vol*(1-.05*k)*(.92+Math.random()*.12),dur,(i-2.5)*.14);k++;});}
function voicingOf(name){const p=T.parseChord(name);if(!p)return null;const vs=T.voicings(p,OPEN);return vs[0]||null;}

/* ================= microphone ================= */
const GATE=.008;const Mic={on:false,an:null,td:null,fd:null,timer:null,subs:new Set(),stream:null,prev:-1};
const TRIADS=[];for(let r=0;r<12;r++){TRIADS.push([r,(r+4)%12,(r+7)%12]);TRIADS.push([r,(r+3)%12,(r+7)%12]);}
function chromaCos(ch,pcs){let dot=0,n=0;for(let i=0;i<12;i++)n+=ch[i]*ch[i];if(!n)return 0;pcs.forEach(p=>dot+=ch[p]);return dot/(Math.sqrt(n)*Math.sqrt(pcs.length));}
function chordMatch(ch,pcs){const c=chromaCos(ch,pcs);let best=0;TRIADS.forEach(tr=>{const v=chromaCos(ch,tr);if(v>best)best=v;});return {score:c,ok:c>=.62&&c>=best*.9};}
function yin(buf,sr){const W=2048,minTau=Math.floor(sr/1300),maxTau=Math.floor(sr/70),off=buf.length-W-maxTau-1;const d=new Float32Array(maxTau+1);
  for(let tau=1;tau<=maxTau;tau++){let s=0;for(let i=0;i<W;i++){const x=buf[off+i]-buf[off+i+tau];s+=x*x;}d[tau]=s;}
  let run=0;d[0]=1;for(let tau=1;tau<=maxTau;tau++){run+=d[tau];d[tau]=run?d[tau]*tau/run:1;}
  let tau=-1;for(let t=minTau;t<maxTau;t++){if(d[t]<.15){while(t+1<maxTau&&d[t+1]<d[t])t++;tau=t;break;}}
  if(tau<2)return 0;const a=d[tau-1],b=d[tau],c=d[tau+1];const den=a+c-2*b;const sh=den?(a-c)/(2*den):0;return sr/(tau+sh);}
function micTick(){const an=Mic.an,td=Mic.td;an.getFloatTimeDomainData(td);
  let s=0;for(let i=td.length-2048;i<td.length;i++)s+=td[i]*td[i];const rms=Math.sqrt(s/2048);
  const fr={rms,f:0,midi:0,note:-1,cents:0,stable:false};
  if(rms>GATE){const f=yin(td,ctx.sampleRate);if(f>60&&f<1400){fr.f=f;fr.midi=69+12*Math.log2(f/440);fr.note=Math.round(fr.midi);fr.cents=(fr.midi-fr.note)*100;}}
  fr.stable=fr.note>=0&&fr.note===Mic.prev;Mic.prev=fr.note;
  let ch=null;fr.chroma=()=>{if(ch)return ch;ch=new Float32Array(12);an.getFloatFrequencyData(Mic.fd);const bw=ctx.sampleRate/an.fftSize;
    const k0=Math.ceil(75/bw),k1=Math.floor(1400/bw);for(let k=k0;k<=k1;k++){const db=Mic.fd[k];if(db<-95)continue;const mag=Math.pow(10,db/20);const m=69+12*Math.log2(k*bw/440);ch[((Math.round(m)%12)+12)%12]+=mag*mag;}
    for(let i=0;i<12;i++)ch[i]=Math.sqrt(ch[i]);return ch;};
  Mic.subs.forEach(fn=>{try{fn(fr);}catch(e){console.error(e);}});}
async function micStart(){if(Mic.on)return true;
  if(!window.isSecureContext||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast("The mic only works when Fretwork is opened from your https link.",6000);return false;}
  try{const c=ac();Mic.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    const src=c.createMediaStreamSource(Mic.stream);Mic.an=c.createAnalyser();Mic.an.fftSize=8192;Mic.an.smoothingTimeConstant=.2;src.connect(Mic.an);
    Mic.td=new Float32Array(Mic.an.fftSize);Mic.fd=new Float32Array(Mic.an.frequencyBinCount);Mic.on=true;Mic.timer=setInterval(micTick,50);micUI();return true;}
  catch(e){toast(e&&e.name==="NotAllowedError"?(window.self!==window.top?"The mic is blocked inside this preview. Open your installed app or your GitHub Pages link.":"Microphone access was blocked. Allow it for this site in your browser settings."):"Couldn't start the mic: "+(e&&e.message||e),6000);micUI();return false;}}
function micStop(){if(!Mic.on)return;clearInterval(Mic.timer);Mic.stream.getTracks().forEach(t=>t.stop());Mic.on=false;micUI();
  Mic.subs.forEach(fn=>{try{fn({rms:0,f:0,note:-1,off:true,chroma:()=>new Float32Array(12)});}catch(e){}});}
function micUI(){try{if($("tzDome"))tzMicUI();}catch(e){}$("pMic").textContent=Mic.on?"Turn mic off":"Turn mic on";$("tnMic").textContent=Mic.on?"Stop":"Listen";
  $("tpMicBtn").classList.toggle("on",Mic.on);$("hwMicBtn").setAttribute("aria-pressed",Mic.on?"true":"false");}
async function needMic(){return Mic.on?true:micStart();}
$("pMic").addEventListener("click",()=>Mic.on?micStop():micStart());
function makeGate(){return {armed:true,minR:1,n:-1,feed(fr){if(this.armed)return true;this.minR=Math.min(this.minR,fr.rms);
  if(fr.rms>Math.max(this.minR*1.8,GATE*1.6))this.armed=true;else if(fr.note>=0&&fr.note!==this.n&&fr.stable)this.armed=true;else if(fr.rms<GATE)this.minR=Math.min(this.minR,GATE);return this.armed;},
  fire(n){this.armed=false;this.minR=1;this.n=n;}};}
function noteOK(fr,target){if(fr.note<0)return false;const d=fr.note-target;return d===0||((d===12||d===-12)&&fr.stable);}

/* ================= small chord diagram ================= */
function chordCard(name,opts){opts=opts||{};const v=opts.v||voicingOf(name);const b=document.createElement(opts.static?"div":"button");b.className="chord"+(opts.sm?" sm":"");
  b.innerHTML='<div class="cname">'+esc(opts.label||name)+'</div>'+(v?diagramSVG(v):'<div class="small muted">No shape</div>')+(opts.static?"":'<div class="hint">Tap to strum</div>');
  if(!opts.static&&v){b.type="button";b.setAttribute("aria-label","Strum "+name);b.addEventListener("click",()=>{const c=ac();strumV(v,c.currentTime+.02,.32,2.2);});}
  return b;}

/* ================= neck SVG (scales, fretboard) ================= */
const FW=50,OX=40,FRETS=15,RY=26,TY=22;
/* ---------- realistic wood, frets, strings ---------- */
function woodCanvas(w,h,dpr,seed,vertical){const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr));const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");const img=g.createImageData(W,H);const d=img.data;
  let s=seed||7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const G=256,grid=new Float32Array(G*G);for(let i=0;i<G*G;i++)grid[i]=rnd();
  const nz=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,x0=xi&255,x1=(xi+1)&255,y0=(yi&255)*G,y1=((yi+1)&255)*G;const a=grid[y0+x0],b=grid[y0+x1],c2=grid[y1+x0],e=grid[y1+x1];const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return a+(b-a)*u+(c2-a)*v+(a-b-c2+e)*u*v;};
  const k=1/dpr;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let X=x*k,Y=y*k;if(vertical){const t=X;X=Y;Y=t;}
    const n=nz(X*.006,Y*.09)*.55+nz(X*.02,Y*.35)*.3+nz(X*.08,Y*1.6)*.15;const gr=.5+.5*Math.sin(Y*.55+n*16);let t=.48*n+.52*gr*gr;
    const pore=nz(X*.9,Y*.05);if(pore>.86)t*=.35;if(rnd()<.004)t*=.4;const red=n>.6?(n-.6)*40:0;const i=(y*W+x)*4;d[i]=20+t*46+red;d[i+1]=15+t*31;d[i+2]=14+t*27;d[i+3]=255;}
  g.putImageData(img,0,0);return c;}
function pearl(g,x,y,r){const p=g.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);p.addColorStop(0,"#FFFDF6");p.addColorStop(.45,"#EDE6F2");p.addColorStop(.75,"#D6E6DE");p.addColorStop(1,"#B9C6C0");
  g.fillStyle="rgba(0,0,0,.35)";g.beginPath();g.arc(x+.6,y+.9,r,0,6.283);g.fill();g.fillStyle=p;g.beginPath();g.arc(x,y,r,0,6.283);g.fill();}
function drawString(g,x0,x1,y,th,wound){g.fillStyle="rgba(0,0,0,.42)";g.fillRect(x0,y+th*.6+1.6,x1-x0,Math.max(1,th*.7));
  const sg=g.createLinearGradient(0,y-th/2,0,y+th/2);
  if(wound){sg.addColorStop(0,"#3E4246");sg.addColorStop(.35,"#E3E6E9");sg.addColorStop(.55,"#9AA0A6");sg.addColorStop(1,"#33373B");}
  else{sg.addColorStop(0,"#6B7076");sg.addColorStop(.4,"#FBFCFD");sg.addColorStop(.6,"#C5CAD0");sg.addColorStop(1,"#5C6166");}
  g.fillStyle=sg;g.fillRect(x0,y-th/2,x1-x0,th);
  if(wound){g.strokeStyle="rgba(18,20,23,.45)";g.lineWidth=.5;g.beginPath();for(let x=x0;x<x1;x+=1.5){g.moveTo(x,y-th/2);g.lineTo(x+th*.55,y+th/2);}g.stroke();}}
function nkBase(){const w=NK.w,h=NK.h,dpr=NK.dpr;const c=document.createElement("canvas");c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);const g=c.getContext("2d");g.scale(dpr,dpr);
  const y0=NK.top-16,y1=NK.bot+16,bw=NK.endX-NK.nutX;
  const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#140204");bg.addColorStop(.5,"#3A0710");bg.addColorStop(1,"#0E0203");g.fillStyle=bg;g.fillRect(0,0,w,h);
  const hs=g.createLinearGradient(0,y0,0,y1);hs.addColorStop(0,"#0A0A0B");hs.addColorStop(.5,"#1A1B1D");hs.addColorStop(1,"#0A0A0B");g.fillStyle=hs;g.fillRect(0,y0-4,NK.nutX,y1-y0+8);
  g.drawImage(woodCanvas(bw,y1-y0,dpr,11,false),NK.nutX,y0,bw,y1-y0);
  const lg=g.createLinearGradient(0,y0,0,y1);lg.addColorStop(0,"rgba(255,225,190,.14)");lg.addColorStop(.18,"rgba(255,225,190,.03)");lg.addColorStop(.8,"rgba(0,0,0,.06)");lg.addColorStop(1,"rgba(0,0,0,.4)");g.fillStyle=lg;g.fillRect(NK.nutX,y0,bw,y1-y0);
  const sideL=g.createLinearGradient(NK.endX-30,0,NK.endX,0);sideL.addColorStop(0,"rgba(0,0,0,0)");sideL.addColorStop(1,"rgba(0,0,0,.35)");g.fillStyle=sideL;g.fillRect(NK.endX-30,y0,30,y1-y0);
  g.fillStyle="#0C0908";g.fillRect(NK.nutX,y0-3,bw,3);g.fillRect(NK.nutX,y1,bw,3);g.fillStyle="rgba(0,0,0,.35)";g.fillRect(NK.nutX,y0,bw,1);g.fillRect(NK.nutX,y1-1,bw,1);
  const mid=(NK.top+NK.bot)/2,sp=(NK.bot-NK.top)/5;
  const inl=(f,y)=>{if(f>NK.maxF)return;const x=(nkFx(f-1)+nkFx(f))/2;pearl(g,x,y,Math.max(3,Math.min(6,(nkFx(f)-nkFx(f-1))*.17)));};
  [3,5,7,9,15,17,19,21].forEach(f=>inl(f,mid));[12,24].forEach(f=>{inl(f,mid-sp);inl(f,mid+sp);});
  for(let f=1;f<=NK.maxF;f++){const x=nkFx(f);g.fillStyle="rgba(0,0,0,.38)";g.fillRect(x+1.2,y0,2.6,y1-y0);
    const fg=g.createLinearGradient(x-1.6,0,x+1.6,0);fg.addColorStop(0,"#6E6963");fg.addColorStop(.45,"#FBF9F5");fg.addColorStop(.7,"#B9B3AC");fg.addColorStop(1,"#57524D");g.fillStyle=fg;g.fillRect(x-1.6,y0-3,3.2,y1-y0+6);}
  const ng=g.createLinearGradient(NK.nutX-7,0,NK.nutX,0);ng.addColorStop(0,"#CFC1A6");ng.addColorStop(.5,"#F6EEDD");ng.addColorStop(1,"#BFAF92");g.fillStyle=ng;g.fillRect(NK.nutX-7,y0-4,7,y1-y0+8);
  const thick=[2.9,2.4,2,1.6,1.15,.9];for(let s=0;s<6;s++)drawString(g,2,w-2,nkY(s),thick[s],s<=3);
  for(let s=0;s<6;s++){const y=nkY(s);g.fillStyle="#C7B8AD";g.font="700 10px JetBrains Mono, monospace";g.textAlign="left";g.fillText(NOTES[TP.tun[s]%12],4,y-5);}
  g.fillStyle="#8D7D72";g.font="600 10px JetBrains Mono, monospace";g.textAlign="center";
  [1,3,5,7,9,12,15,17,19,21,24].forEach(f=>{if(f<=NK.maxF)g.fillText(String(f),(nkFx(f-1)+nkFx(f))/2,h-8);});
  const vg=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.35)");g.fillStyle=vg;g.fillRect(0,0,w,h);
  return c;}
/* SVG wood used by the neck views and chord diagrams */
function woodDefs(id,vertical){return '<filter id="'+id+'" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="'+(vertical?'0.11 0.006':'0.006 0.11')+'" numOctaves="4" seed="9"/><feColorMatrix type="matrix" values="0.2 0 0 0 0.07  0.14 0 0 0 0.052  0.12 0 0 0 0.047  0 0 0 0 1"/></filter>'+
  '<linearGradient id="'+id+'L" x1="0" y1="0" x2="'+(vertical?1:0)+'" y2="'+(vertical?0:1)+'"><stop offset="0" stop-color="#FFE1BE" stop-opacity=".14"/><stop offset=".2" stop-color="#FFE1BE" stop-opacity=".02"/><stop offset=".85" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>'+
  '<radialGradient id="'+id+'P" cx=".35" cy=".35"><stop offset="0" stop-color="#FFFDF6"/><stop offset=".5" stop-color="#ECE5F1"/><stop offset=".8" stop-color="#D4E5DC"/><stop offset="1" stop-color="#B7C4BE"/></radialGradient>'+
  '<linearGradient id="'+id+'W" x1="0" y1="0" x2="'+(vertical?1:0)+'" y2="'+(vertical?0:1)+'"><stop offset="0" stop-color="#3E4246"/><stop offset=".35" stop-color="#E3E6E9"/><stop offset=".55" stop-color="#9AA0A6"/><stop offset="1" stop-color="#33373B"/></linearGradient>'+
  '<linearGradient id="'+id+'S" x1="0" y1="0" x2="'+(vertical?1:0)+'" y2="'+(vertical?0:1)+'"><stop offset="0" stop-color="#6B7076"/><stop offset=".4" stop-color="#FBFCFD"/><stop offset=".6" stop-color="#C5CAD0"/><stop offset="1" stop-color="#5C6166"/></linearGradient>'+
  '<linearGradient id="'+id+'F" x1="0" y1="0" x2="'+(vertical?0:1)+'" y2="'+(vertical?1:0)+'"><stop offset="0" stop-color="#6E6963"/><stop offset=".45" stop-color="#FBF9F5"/><stop offset=".7" stop-color="#B9B3AC"/><stop offset="1" stop-color="#57524D"/></linearGradient>'+
  '<pattern id="'+id+'H" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate('+(vertical?-35:55)+')"><rect width="1" height="3" fill="#15171A" fill-opacity=".4"/></pattern>';}
let boardSeq=0;
function boardSVG(mark){const bid="fbw"+(++boardSeq);const W=OX+FRETS*FW+12,H=TY+5*RY+40;const yOf=si=>TY+(5-si)*RY;const y0=TY-12,y1=TY+5*RY+12;
  let s='<svg class="fb" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><defs>'+woodDefs(bid,false)+'</defs>';
  s+='<defs><linearGradient id="'+bid+'R" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120204"/><stop offset=".5" stop-color="#3A0710"/><stop offset="1" stop-color="#0E0203"/></linearGradient></defs><rect x="0" y="0" width="'+W+'" height="'+H+'" fill="url(#'+bid+'R)"/><rect x="0" y="'+(y0-4)+'" width="'+OX+'" height="'+(y1-y0+8)+'" fill="#0C0C0D"/>';
  s+='<rect x="'+OX+'" y="'+y0+'" width="'+(FRETS*FW)+'" height="'+(y1-y0)+'" filter="url(#'+bid+')"/><rect x="'+OX+'" y="'+y0+'" width="'+(FRETS*FW)+'" height="'+(y1-y0)+'" fill="url(#'+bid+'L)"/>';
  s+='<rect x="'+OX+'" y="'+(y0-2)+'" width="'+(FRETS*FW)+'" height="2" fill="#000" fill-opacity=".55"/><rect x="'+OX+'" y="'+y1+'" width="'+(FRETS*FW)+'" height="2" fill="#000" fill-opacity=".55"/>';
  const pr=(x,y)=>'<circle cx="'+(x+.6)+'" cy="'+(y+.9)+'" r="6" fill="#000" fill-opacity=".35"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="url(#'+bid+'P)"/>';
  [3,5,7,9,15].forEach(f=>s+=pr(OX+(f-.5)*FW,TY+2.5*RY));s+=pr(OX+11.5*FW,TY+1.5*RY)+pr(OX+11.5*FW,TY+3.5*RY);
  for(let f=1;f<=FRETS;f++){const x=OX+f*FW;s+='<rect x="'+(x+1.2)+'" y="'+y0+'" width="2.6" height="'+(y1-y0)+'" fill="#000" fill-opacity=".38"/><rect x="'+(x-1.6)+'" y="'+(y0-3)+'" width="3.2" height="'+(y1-y0+6)+'" fill="url(#'+bid+'F)"/>';}
  s+='<rect x="'+(OX-7)+'" y="'+(y0-4)+'" width="7" height="'+(y1-y0+8)+'" fill="#EDE3CE"/>';
  const th=[2.9,2.4,2,1.6,1.15,.9];
  for(let si=0;si<6;si++){const y=yOf(si),t=th[si];s+='<rect x="2" y="'+(y+t*.6+1.6)+'" width="'+(W-4)+'" height="'+Math.max(1,t*.7)+'" fill="#000" fill-opacity=".42"/><rect x="2" y="'+(y-t/2)+'" width="'+(W-4)+'" height="'+t+'" fill="url(#'+bid+(si<=3?'W':'S')+')"/>'+(si<=3?'<rect x="2" y="'+(y-t/2)+'" width="'+(W-4)+'" height="'+t+'" fill="url(#'+bid+'H)"/>':'')+
    '<text class="snm" x="2" y="'+(y-5)+'">'+NOTES[OPEN[si]%12]+'</text>';}
  [0,3,5,7,9,12,15].forEach(f=>s+='<text class="fnum" text-anchor="middle" x="'+(f?OX+(f-.5)*FW:OX-14)+'" y="'+(TY+5*RY+30)+'">'+f+'</text>');
  for(let si=0;si<6;si++)for(let f=0;f<=FRETS;f++){const x=f?OX+(f-.5)*FW:OX-16,y=yOf(si);const m=mark(si,f);
    s+='<g data-s="'+si+'" data-f="'+f+'"><rect class="hz" x="'+(x-FW/2+1)+'" y="'+(y-RY/2)+'" width="'+(FW-2)+'" height="'+RY+'"/>';
    if(m){s+='<circle class="'+m.cls+'" cx="'+x+'" cy="'+y+'" r="11"/>';if(m.label)s+='<text class="nl'+(m.cls==="root"||m.cls==="target"?" onr":(m.cls==="tone"||m.cls==="live")?" on":"")+'" x="'+x+'" y="'+(y+3.5)+'" text-anchor="middle">'+m.label+'</text>';}
    s+='</g>';}
  return s+'</svg>';}
function bigChordSVG(v){const fr=v.f.filter(x=>x>0);const maxF=fr.length?Math.max(...fr):0,minF=fr.length?Math.min(...fr):0;const start=maxF<=4?1:minF;
  const X=i=>58+i*41,Y=j=>66+j*74;let s='<svg viewBox="0 0 320 450" aria-hidden="true"><defs>'+woodDefs("bcw",true)+'<radialGradient id="bd" cx=".4" cy=".35"><stop offset="0" stop-color="#9AFCF2"/><stop offset="1" stop-color="#14C4B2"/></radialGradient></defs>';
  s+='<rect x="36" y="58" width="248" height="392" filter="url(#bcw)"/><rect x="36" y="58" width="248" height="392" fill="url(#bcwL)"/><rect x="33" y="58" width="3" height="392" fill="#000" fill-opacity=".5"/><rect x="284" y="58" width="3" height="392" fill="#000" fill-opacity=".5"/>';
  [3,5,7,9].forEach(f=>{const j=f-start;if(j>=0&&j<5)s+='<circle cx="161" cy="'+(Y(j)+37+1)+'" r="9" fill="#000" fill-opacity=".35"/><circle cx="160" cy="'+(Y(j)+37)+'" r="9" fill="url(#bcwP)"/>';});
  for(let j=1;j<=5;j++)s+='<rect x="36" y="'+(Y(j)+1.5)+'" width="248" height="3" fill="#000" fill-opacity=".35"/><rect x="33" y="'+(Y(j)-2)+'" width="254" height="4" fill="url(#bcwF)"/>';
  if(start===1)s+='<rect x="32" y="50" width="256" height="15" rx="2" fill="#EDE3CE"/><rect x="32" y="62" width="256" height="3" fill="#000" fill-opacity=".25"/>';else s+='<text x="6" y="'+(Y(0)+42)+'" fill="#8A979E" font-family="JetBrains Mono, monospace" font-size="15" font-weight="700">'+start+'fr</text>';
  const tw=[3.6,3.1,2.6,2.1,1.6,1.3];for(let i=0;i<6;i++){const x=X(i),t=tw[i];s+='<rect x="'+(x+t*.6+2)+'" y="56" width="'+Math.max(1,t*.7)+'" height="394" fill="#000" fill-opacity=".4"/><rect x="'+(x-t/2)+'" y="50" width="'+t+'" height="400" fill="url(#bcw'+(i<=3?'W':'S')+')"/>'+(i<=3?'<rect x="'+(x-t/2)+'" y="50" width="'+t+'" height="400" fill="url(#bcwH)"/>':'');}
  if(v.barre){const y=Y(v.barre.fret-start)+37;s+='<g class="fdot" data-g="1"><rect x="'+(X(v.barre.from)-20)+'" y="'+(y-19)+'" width="'+(X(v.barre.to)-X(v.barre.from)+40)+'" height="38" rx="19" fill="url(#bd)" stroke="#06403A" stroke-opacity=".4"/><text x="'+X(v.barre.from)+'" y="'+(y+7)+'" text-anchor="middle" fill="#02110F" font-family="Inter, sans-serif" font-size="19" font-weight="800">1</text></g>';}
  v.f.forEach((f,i)=>{const x=X(i);if(f<0)s+='<g stroke="#8A979E" stroke-width="2.6" stroke-linecap="round"><line x1="'+(x-7)+'" y1="22" x2="'+(x+7)+'" y2="36"/><line x1="'+(x+7)+'" y1="22" x2="'+(x-7)+'" y2="36"/></g>';
    else if(f===0)s+='<circle cx="'+x+'" cy="29" r="8" fill="none" stroke="#8A979E" stroke-width="2.6"/>';
    else{if(v.barre&&f===v.barre.fret&&i>=v.barre.from&&i<=v.barre.to)return;const y=Y(f-start)+37;s+='<g class="fdot" data-g="'+((v.g&&v.g[i])||0)+'" data-s="'+i+'"><circle cx="'+(x+1.5)+'" cy="'+(y+2.5)+'" r="20" fill="#000" fill-opacity=".35"/><circle cx="'+x+'" cy="'+y+'" r="20" fill="url(#bd)"/>'+(v.g&&v.g[i]?'<text x="'+x+'" y="'+(y+7)+'" text-anchor="middle" fill="#02110F" font-family="Inter, sans-serif" font-size="19" font-weight="800">'+v.g[i]+'</text>':'')+'</g>';}});
  return s+'</svg>';}
function diagramSVG(v,hl){hl=hl||{};const bad=new Set(hl.bad||[]);const fr=v.f.filter(x=>x>0);const maxF=fr.length?Math.max(...fr):0,minF=fr.length?Math.min(...fr):0;const start=maxF<=4?1:minF;
  const X=i=>22+i*17,Y=j=>30+j*24;let s='<svg viewBox="0 0 126 132" aria-hidden="true">';
  for(let j=0;j<=4;j++)s+='<line class="dg-line" x1="22" x2="107" y1="'+Y(j)+'" y2="'+Y(j)+'"/>';
  for(let i=0;i<6;i++)s+='<line class="dg-str" x1="'+X(i)+'" x2="'+X(i)+'" y1="30" y2="126"'+(bad.has(i)?' style="stroke:#FF6B5B;stroke-width:3"':'')+'/>';
  if(start===1)s+='<line class="dg-nut" x1="21" x2="108" y1="30" y2="30"/>';else s+='<text class="dg-fr" x="0" y="46">'+start+'fr</text>';
  if(v.barre){const y=30+(v.barre.fret-start+.5)*24;s+='<rect class="dg-dot" x="'+(X(v.barre.from)-8)+'" y="'+(y-7.5)+'" width="'+(X(v.barre.to)-X(v.barre.from)+16)+'" height="15" rx="7.5"/><text class="dg-fn" x="'+X(v.barre.from)+'" y="'+(y+3.5)+'" text-anchor="middle">1</text>';}
  v.f.forEach((f,i)=>{const x=X(i);const col=bad.has(i)?' style="stroke:#FF6B5B"':'';
    if(f<0)s+='<line class="dg-x" x1="'+(x-4)+'" y1="11" x2="'+(x+4)+'" y2="19"'+col+'/><line class="dg-x" x1="'+(x+4)+'" y1="11" x2="'+(x-4)+'" y2="19"'+col+'/>';
    else if(f===0)s+='<circle class="dg-mark" cx="'+x+'" cy="15" r="4.5"'+col+'/>';
    else{if(v.barre&&f===v.barre.fret&&i>=v.barre.from&&i<=v.barre.to)return;const y=30+(f-start+.5)*24;s+='<circle class="dg-dot" cx="'+x+'" cy="'+y+'" r="7.5"'+(bad.has(i)?' style="fill:#FF6B5B"':'')+'/>';if(v.g&&v.g[i])s+='<text class="dg-fn" x="'+x+'" y="'+(y+3.5)+'" text-anchor="middle">'+v.g[i]+'</text>';}});
  return s+'</svg>';}
/* small neck picture the tutor uses: marks [{s,f,cls:'target'|'played'|'ok'|'tone'|'root',label}] */
function miniNeckSVG(marks,tun){tun=tun||OPEN;const fs=marks.map(m=>m.f);let lo=Math.max(0,Math.min(...fs)-1),hi=Math.max(lo+4,Math.max(...fs)+1);if(hi-lo>8)lo=hi-8;
  const FWm=38,ox=lo===0?30:12,W=ox+(hi-lo)*FWm+10,ty=16,ry=15,H=ty+5*ry+30;const yOf=s=>ty+(5-s)*ry;const xOf=f=>f===0?ox-15:ox+(f-lo-.5)*FWm;const id="mn"+Math.floor(Math.random()*1e6);
  let s='<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="max-width:'+W+'px;display:block" aria-hidden="true"><defs>'+woodDefs(id,false)+'</defs><rect x="'+ox+'" y="'+(ty-8)+'" width="'+((hi-lo)*FWm)+'" height="'+(5*ry+16)+'" filter="url(#'+id+')" rx="2"/><rect x="'+ox+'" y="'+(ty-8)+'" width="'+((hi-lo)*FWm)+'" height="'+(5*ry+16)+'" fill="url(#'+id+'L)"/>';
  [3,5,7,9,12,15,17].forEach(f=>{if(f>lo&&f<=hi)s+='<circle cx="'+xOf(f)+'" cy="'+(ty+2.5*ry)+'" r="4" fill="url(#'+id+'P)"/>';});
  for(let f=lo+1;f<=hi;f++){const x=ox+(f-lo)*FWm;s+='<rect x="'+(x-1.3)+'" y="'+(ty-9)+'" width="2.6" height="'+(5*ry+18)+'" fill="url(#'+id+'F)"/>';}
  if(lo===0)s+='<rect x="'+(ox-5)+'" y="'+(ty-10)+'" width="5" height="'+(5*ry+20)+'" fill="#EDE3CE"/>';
  for(let si=0;si<6;si++){const y=yOf(si),t=[2.4,2,1.7,1.4,1,.8][si];s+='<rect x="0" y="'+(y-t/2)+'" width="'+W+'" height="'+t+'" fill="url(#'+id+(si<=3?'W':'S')+')"/>';}
  for(let f=lo+1;f<=hi;f++)if([3,5,7,9,12,15].includes(f))s+='<text x="'+xOf(f)+'" y="'+(H-6)+'" text-anchor="middle" fill="#8A979E" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">'+f+'</text>';
  const col={target:"#F4A25B",played:"#FF6B5B",ok:"#46D37E",tone:"#8A6247",root:"#FF4D1F"};
  marks.forEach(m=>{const x=xOf(m.f),y=yOf(m.s);s+='<circle cx="'+x+'" cy="'+y+'" r="9" fill="'+(col[m.cls]||"#F4A25B")+'" stroke="#0D1011" stroke-width="1.5"/>'+(m.label?'<text x="'+x+'" y="'+(y+3.5)+'" text-anchor="middle" fill="#1A0D06" font-family="Inter, sans-serif" font-size="9" font-weight="800">'+m.label+'</text>':'');});
  return s+'</svg>';}
function wireBoard(el){el.addEventListener("click",e=>{const g=e.target.closest("[data-f]");if(!g)return;const c=ac();pluck(OPEN[+g.dataset.s]+(+g.dataset.f),c.currentTime+.01,.45,1.6);});}

/* ================= navigation ================= */
const VIEWS=["learn","songs","tools","profile"];let curView="learn";const stack=[];
function showOld(v){curView=v;if(v==="songs"&&window.npPollSoon)setTimeout(window.npPollSoon,50);VIEWS.forEach(n=>{$("v-"+n).hidden=n!==v;});
  document.querySelectorAll(".nav button").forEach(b=>{if(b.dataset.v===v)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
  if(v!=="tools")stopTone();if(v==="profile")renderStats();window.scrollTo(0,0);}
document.querySelectorAll(".nav button").forEach(b=>b.addEventListener("click",()=>{closeAllScreens();show(b.dataset.v);}));
const onClose={};
let pushedDepth=0;
function openScreen(id){const el=$(id);if(!el.hidden&&stack[stack.length-1]===id)return;el.hidden=false;el.scrollTop=0;stack.push(id);el.style.zIndex=String(50+stack.length);document.body.classList.add("in-screen");try{history.pushState({scr:id},"");pushedDepth++;}catch(e){}if(onOpen[id])onOpen[id]();}
const onOpen={};
function hideTop(){const id=stack.pop();if(!id)return;$(id).hidden=true;document.body.classList.toggle("in-screen",stack.length>0);if(onClose[id])onClose[id]();}
function closeScreen(){if(!stack.length)return;if(pushedDepth>0){pushedDepth--;try{history.back();return;}catch(e){}}hideTop();}
function closeAllScreens(){while(stack.length)hideTop();pushedDepth=0;}
window.addEventListener("popstate",()=>{if(!$("sheetBg").hidden)closeSheet();if(stack.length)hideTop();});
document.querySelectorAll("[data-back]").forEach(b=>b.addEventListener("click",closeScreen));
document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openScreen(b.dataset.open)));
let openSheetId=null;
function openSheet(id){openSheetId=id;$("sheetBg").hidden=false;$(id).hidden=false;}
function closeSheet(){if(!openSheetId)return;$(openSheetId).hidden=true;$("sheetBg").hidden=true;openSheetId=null;}
$("sheetBg").addEventListener("click",closeSheet);
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeSheet));

/* ================= learn ================= */
const LESSONS=[
  {t:"Tune your guitar",m:3,goal:"Get all six strings in tune before every session.",tips:["Open strings from thickest to thinnest: E A D G B E.","In the Tuner, tap the light to start listening, pluck one string and let it ring. Turn its peg until the light in the middle turns green.","Tighten to raise the pitch, loosen to lower it."],acts:[["Open the tuner",()=>{closeAllScreens();show("tools");}]]},
  {t:"Your first chord: Em",m:5,chords:["Em"],goal:"Ring all six strings cleanly on E minor.",tips:["Middle finger on the A string, 2nd fret. Ring finger on the D string, 2nd fret.","Press just behind the fret wire, on your fingertips, with a curved hand.","Use Practice & Detect to hear if every string rings."],acts:[["Practice Em",()=>openChord("Em")]]},
  {t:"Add A minor",m:5,chords:["Am"],goal:"Play Am with the low E string silent.",tips:["Same middle and ring finger shape as Em, moved over one string.","Add your index finger on the B string, 1st fret.","Start your strum from the A string."],acts:[["Practice Am",()=>openChord("Am")]]},
  {t:"Switch Em and Am",m:8,chords:["Em","Am"],goal:"Change between two chords in time.",tips:["Move middle and ring fingers together as one shape.","In the Chord Drill, 30 clean switches a minute is a strong target.","Then play along at 60 to 70 BPM. Slow and clean beats fast and messy."],acts:[["Drill Em ⇄ Am",()=>openTrainer("Em","Am")],["Play Two-Chord Rock",()=>openAlong("rock")]]},
  {t:"G, C and D",m:10,chords:["G","C","D"],goal:"Learn the three chords behind thousands of songs.",tips:["C skips the low E string. D skips the two lowest strings.","Build each shape slowly, then strum once and check every string.","Short daily sessions build calluses safely. Rest if it aches."],acts:[["Drill C ⇄ D",()=>openTrainer("C","D")]]},
  {t:"Campfire Loop",m:8,chords:["G","C","D"],goal:"Play G, C, G, D on loop without stopping.",tips:["G to C is the hardest change here. Drill it on its own first.","Strum on every beat and lean into beat one.","If you miss a change, keep strumming and catch the next one."],acts:[["Drill G ⇄ C",()=>openTrainer("G","C")],["Play Campfire Loop",()=>openAlong("campfire")]]},
  {t:"Read your first tab",m:8,goal:"Play the melody of Ode to Joy from tab.",tips:["Each line is a string. The top line is the thin high E.","Numbers are frets. 0 means play the string open.","Watch the light on the neck: it lands on each note and the ring shows how long to hold it."],acts:[["Open Ode to Joy",()=>openSong("ode")]]},
  {t:"Fmaj7 and Pop Four",m:10,chords:["Fmaj7"],goal:"Play C, G, Am, Fmaj7, the classic pop progression.",tips:["Fmaj7 is a friendly step toward the full F barre chord.","Leave the high E string open and skip the two low strings.","From C to Fmaj7, your ring and middle fingers each shift over one string."],acts:[["Play Pop Four",()=>openAlong("pop")]]},
  {t:"Learn the neck",m:10,goal:"Find any natural note on the low E and A strings.",tips:["The musical alphabet is A B C D E F G. B to C and E to F are one fret apart; every other pair is two frets.","Learn the low E string first, then the A string.","Play Find the note until you can answer in under 3 seconds."],acts:[["Open the fretboard",()=>openScreen("s-neck")]]},
  {t:"A minor pentatonic",m:12,goal:"Play the most-used soloing scale in rock and blues.",tips:["Start with your index finger on the 5th fret of the low E string. That's A, the root.","Use one finger per fret across frets 5 to 8.","Practice with mic walks you up and back down, one note at a time."],acts:[["Open the scale",()=>openScale(9,"Minor pentatonic",5)]]},
  {t:"12-bar blues in E",m:12,chords:["E7","A7","B7"],goal:"Get through all 12 bars of a blues.",tips:["Four bars of E7, two of A7, two of E7, then B7, A7, E7, B7.","B7 uses all four fingers. Learn it slowly.","Then improvise over it with the E minor pentatonic scale."],acts:[["Drill E7 ⇄ B7",()=>openTrainer("E7","B7")],["Play the blues",()=>openAlong("blues")]]},
  {t:"Play a song you love",m:15,goal:"Import a tab and play along with it.",tips:["On the Find a tab page, type the artist and song and tap Search. The best match goes on top.","Tap Get, and the song opens in Song Master, ready to play.","Start on Level: Easy, use Wait mode on riffs, and slow the speed down before you speed up."],acts:[["Find a song",()=>{closeAllScreens();show("songs");}]]}
];
const MODULES=[
  {t:"Intro to Guitar",l:[0,1,2],art:"strings"},{t:"Core Chords",l:[3,4,5],art:"dots"},{t:"Intro to Tabs",l:[6,11],art:"tab"},
  {t:"Strumming & Rhythm",l:[7,10],art:"wave"},{t:"Know the Neck",l:[8,9],art:"neck"}];
const ART={
  strings:'<svg viewBox="0 0 200 140" preserveAspectRatio="xMaxYMid slice"><g stroke-width="1.6" opacity=".75">'+[0,1,2,3,4,5].map(i=>'<path stroke="'+["#FF2E4D","#FFD21F","#2A9DFF","#FF8A1F","#2EE06A","#C24BFF"][i]+'" d="M0 '+(30+i*16)+' Q100 '+(26+i*16)+' 200 '+(34+i*16)+'"/>').join("")+'</g><circle cx="150" cy="70" r="42" fill="none" stroke="currentColor" stroke-width="2" opacity=".35"/></svg>',
  dots:'<svg viewBox="0 0 200 140" preserveAspectRatio="xMaxYMid slice"><g stroke="rgba(255,255,255,.55)" opacity=".5">'+[0,1,2,3,4,5].map(i=>'<line x1="'+(70+i*22)+'" y1="0" x2="'+(70+i*22)+'" y2="140"/>').join("")+[0,1,2,3].map(j=>'<line x1="60" x2="200" y1="'+(20+j*34)+'" y2="'+(20+j*34)+'"/>').join("")+'</g><g fill="currentColor"><circle cx="114" cy="37" r="9"/><circle cx="136" cy="71" r="9"/><circle cx="158" cy="71" r="9"/></g></svg>',
  tab:'<svg viewBox="0 0 200 140" preserveAspectRatio="xMaxYMid slice"><g stroke="rgba(255,255,255,.55)" opacity=".45">'+[0,1,2,3,4,5].map(i=>'<line x1="40" x2="200" y1="'+(25+i*18)+'" y2="'+(25+i*18)+'"/>').join("")+'</g><g fill="currentColor" font-family="monospace" font-size="15" font-weight="700"><text x="80" y="66">3</text><text x="112" y="48">5</text><text x="140" y="84">2</text><text x="170" y="30">0</text></g></svg>',
  wave:'<svg viewBox="0 0 200 140" preserveAspectRatio="xMaxYMid slice"><path d="M40 70 Q60 20 80 70 T120 70 T160 70 T200 70" fill="none" stroke="currentColor" stroke-width="3" opacity=".6"/><path d="M40 90 Q60 60 80 90 T120 90 T160 90 T200 90" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".35"/></svg>',
  theory:'<svg viewBox="0 0 200 140" preserveAspectRatio="xMaxYMid slice"><g fill="none" stroke="currentColor" opacity=".55"><circle cx="150" cy="70" r="52" stroke-width="2"/><circle cx="150" cy="70" r="30" stroke-width="1.4"/></g><g fill="currentColor" font-family="Inter, sans-serif" font-size="13" font-weight="700" text-anchor="middle" opacity=".8"><text x="150" y="30">C</text><text x="190" y="74">A</text><text x="150" y="118">F♯</text><text x="110" y="74">E♭</text></g></svg>',
  neck:'<svg viewBox="0 0 200 140" preserveAspectRatio="xMaxYMid slice"><rect x="30" y="30" width="190" height="80" fill="#1C1214" opacity=".6"/><g stroke="rgba(255,255,255,.6)" opacity=".55">'+[0,1,2,3,4].map(i=>'<line x1="'+(50+i*38)+'" x2="'+(50+i*38)+'" y1="30" y2="110"/>').join("")+'</g><g fill="currentColor"><circle cx="69" cy="50" r="7"/><circle cx="107" cy="70" r="7"/><circle cx="145" cy="90" r="7"/></g></svg>'};
const MODCOL=["#64D2FF","#FF9F0A","#30D158","#BF5AF2","#FF375F","#0A84FF","#FF453A","#FFD60A","#66D4CF","#5E5CE6","#FF9F0A"];
const CHECK='<svg viewBox="0 0 24 24" width="18" height="18" style="stroke:#fff;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"><path d="M5 12l5 5 9-10"/></svg>';
function renderModules(){const box=$("modules");box.innerHTML="";const nextLesson=nextLessonIdx();const total=LESSONS.filter((_,i)=>S.done[i]).length;const pct=Math.round(100*total/LESSONS.length);const C=2*Math.PI*34;
  const hero=document.createElement("div");hero.className="jhero";
  hero.innerHTML='<svg viewBox="0 0 84 84" class="jring"><circle cx="42" cy="42" r="34" class="bg"/><circle cx="42" cy="42" r="34" class="fg" stroke-dasharray="'+C+'" stroke-dashoffset="'+(C*(1-Math.max(.02,pct/100)))+'"/><text x="42" y="48" text-anchor="middle">'+pct+'%</text></svg>'+
    '<div><div class="lbl">Your journey</div><b>'+total+' of '+LESSONS.length+' lessons</b><span>'+MODULES.length+' modules · '+(streak()?"🔥 "+streak()+" day streak":"Start a streak today")+'</span></div>';
  box.appendChild(hero);
  const car=document.createElement("div");car.className="mcar";const dots=document.createElement("div");dots.className="mdots";const prev=document.createElement("div");prev.className="mprev";
  box.appendChild(car);box.appendChild(dots);box.appendChild(prev);
  MODULES.forEach((M,mi)=>{const done=M.l.filter(i=>S.done[i]).length;const mp=Math.round(100*done/M.l.length);const active=M.l.includes(nextLesson);const mins=M.l.reduce((a,i)=>a+(LESSONS[i].m||0),0);
    const b=document.createElement("button");b.className="mod"+(active?" active":"")+(mp===100?" complete":"");b.type="button";b.style.setProperty("--acc",MODCOL[mi%MODCOL.length]);
    b.innerHTML='<div class="glow"></div><div class="art">'+ART[M.art]+'</div><div class="mtop"><span class="mnum">'+String(mi+1).padStart(2,"0")+'</span>'+(mp===100?'<span class="check">'+CHECK+'</span>':active?'<span class="upnext">Up next</span>':'')+'</div>'+
      '<h3>'+esc(M.t)+'</h3><div class="st">'+M.l.length+' lessons · '+mins+' min'+(done&&mp<100?' · '+mp+'%':'')+(mp===100?' · Completed':'')+'</div><div class="pb"><i style="width:'+Math.max(mp,active?4:0)+'%"></i></div>';
    b.addEventListener("click",()=>{if(JC.i!==mi){jcGo(mi);return;}openModule(mi);});car.appendChild(b);
    const d=document.createElement("button");d.type="button";d.setAttribute("aria-label",M.t);d.addEventListener("click",()=>jcGo(mi));dots.appendChild(d);});
  const start=Math.max(0,MODULES.findIndex(M=>M.l.includes(nextLesson)));JC.i=-1;
  let tm=0;car.addEventListener("scroll",()=>{clearTimeout(tm);tm=setTimeout(jcSettle,70);jcTilt();},{passive:true});
  requestAnimationFrame(()=>{jcGo(JC.want!=null?JC.want:start,true);JC.want=null;});
  $("jBar").style.width=(100*total/LESSONS.length)+"%";$("jCount").textContent=total+" of "+LESSONS.length+" Lessons";$("streakPill").innerHTML="<b>"+streak()+"</b> day streak";}
/* module carousel: swipe through modules, the lessons of the one in front show below */
const JC={i:-1,want:null};
function jcCards(){return [...document.querySelectorAll("#modules .mcar .mod")];}
function jcGo(i,instant){const car=document.querySelector("#modules .mcar");const c=jcCards()[i];if(!car||!c)return;car.scrollTo({left:c.offsetLeft-(car.clientWidth-c.offsetWidth)/2,behavior:instant?"auto":"smooth"});if(instant)jcSettle();}
function jcTilt(){const car=document.querySelector("#modules .mcar");if(!car)return;const mid=car.scrollLeft+car.clientWidth/2;
  jcCards().forEach(c=>{const d=(c.offsetLeft+c.offsetWidth/2-mid)/c.offsetWidth;const a=Math.min(1,Math.abs(d));c.style.transform="scale("+(1-a*.08)+")";c.style.opacity=String(1-a*.45);});}
function jcSettle(){const car=document.querySelector("#modules .mcar");if(!car)return;const mid=car.scrollLeft+car.clientWidth/2;let best=0,bd=1e9;jcCards().forEach((c,k)=>{const d=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(d<bd){bd=d;best=k;}});jcTilt();
  if(best===JC.i)return;JC.i=best;document.querySelectorAll("#modules .mdots button").forEach((d,k)=>d.classList.toggle("on",k===best));jcCards().forEach((c,k)=>c.classList.toggle("front",k===best));
  const M=MODULES[best];const acc=MODCOL[best%MODCOL.length];const nx=nextLessonIdx();const pv=document.querySelector("#modules .mprev");pv.style.setProperty("--acc",acc);
  pv.innerHTML='<div class="row" style="justify-content:space-between;align-items:baseline"><b>'+esc(M.t)+'</b><span class="small muted">Swipe for more</span></div>'+M.l.map(i=>{const L=LESSONS[i];
    return '<button type="button" class="prow'+(S.done[i]?" done":"")+(i===nx?" next":"")+'" data-i="'+i+'"><i>'+(S.done[i]?CHECK:ORDER().indexOf(i)+1)+'</i><div><div class="t">'+esc(L.t)+'</div><div class="m">'+L.m+' min'+(S.done[i]?" · Done":i===nx?" · Up next":"")+'</div></div></button>';}).join("")+
    '<button type="button" class="btn w mopen">Open '+esc(M.t)+'</button>';
  pv.querySelectorAll(".prow").forEach(r=>r.addEventListener("click",()=>{JC.open=+r.dataset.i;openModule(best);}));pv.querySelector(".mopen").addEventListener("click",()=>openModule(best));
  const sc=$("s-journey");if(sc)sc.style.setProperty("--acc",acc);}
let curModule=0;
function openModule(mi){curModule=mi;JC.want=mi;renderModuleLessons();JC.open=null;openScreen("s-module");const o=document.querySelector("#modLessons .lesson[open]");if(o&&o!==document.querySelector("#modLessons .lesson"))setTimeout(()=>o.scrollIntoView({block:"start",behavior:"smooth"}),120);}
function renderModuleLessons(){const M=MODULES[curModule];const acc=MODCOL[curModule%MODCOL.length];$("modTitle").textContent=M.t;const box=$("modLessons");box.innerHTML="";box.style.setProperty("--acc",acc);$("s-module").style.setProperty("--acc",acc);
  const nextIdx=nextLessonIdx();const done=M.l.filter(i=>S.done[i]).length;
  const hero=document.createElement("div");hero.className="mhero";hero.innerHTML='<div class="glow"></div><div class="art">'+ART[M.art]+'</div><div class="lbl">Module '+(curModule+1)+' of '+MODULES.length+'</div><h2>'+esc(M.t)+'</h2><span>'+done+' of '+M.l.length+' lessons done</span><div class="pb"><i style="width:'+Math.round(100*done/M.l.length)+'%"></i></div>';box.appendChild(hero);
  M.l.forEach(i=>{const L=LESSONS[i];const d=document.createElement("details");d.className="lesson"+(S.done[i]?" done":"")+(i===nextIdx?" next":"");if(JC.open!=null?i===JC.open:(i===nextIdx||M.l.length===1))d.open=true;
    d.innerHTML='<summary><div class="lnum">'+(S.done[i]?CHECK:ORDER().indexOf(i)+1)+'</div><div><div class="ltitle">'+esc(L.t)+'</div><div class="lmeta">'+L.m+' min · '+(S.done[i]?"Done":i===nextIdx?"Up next":"Not started")+'</div></div><svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary>';
    const body=document.createElement("div");body.className="lbody";body.innerHTML='<div class="lgoal"><div class="lbl">Goal</div><div>'+esc(L.goal)+'</div></div><ul class="ltips">'+L.tips.map(t=>"<li>"+esc(t)+"</li>").join("")+"</ul>";
    if(L.chords){const dg=document.createElement("div");dg.className="row lchords";L.chords.forEach(c=>dg.appendChild(chordCard(c,{sm:true})));body.appendChild(dg);}
    const acts=document.createElement("div");acts.className="lacts";(L.acts||[]).forEach(([lab,fn],k)=>{const b=document.createElement("button");b.className="btn "+(k===0?"w":"g");b.textContent=lab;b.addEventListener("click",fn);acts.appendChild(b);});
    const mk=document.createElement("button");mk.className="btn mark"+(S.done[i]?" undo":"");mk.innerHTML=S.done[i]?"Mark not done":CHECK+" Mark lesson done";
    mk.addEventListener("click",()=>{if(S.done[i])delete S.done[i];else{S.done[i]=true;logDay();}save();renderModules();renderModuleLessons();if(typeof renderToday==="function")renderToday();});
    acts.appendChild(mk);body.appendChild(acts);d.appendChild(body);box.appendChild(d);});}

/* ================= songs list + import ================= */
function odeText(){const E=[0,0],F=[0,1],G=[0,3],D=[1,3],C=[1,1];const line=[E,E,F,G,G,F,E,D,C,C,D,E].map(n=>[n[0],n[1],1]);
  const mel=line.concat([[0,0,1.5],[1,3,.5],[1,3,2]],line,[[1,3,1.5],[1,1,.5],[1,1,2]]);const rows=[[],[],[],[],[],[]];let beat=0;const CPB=4;
  mel.forEach(n=>{if(beat>0&&beat%4===0)rows.forEach(r=>r.push("|"));const cols=Math.round(n[2]*CPB);for(let c=0;c<cols;c++)rows.forEach((r,ri)=>r.push(c===0&&ri===n[0]?String(n[1]):"-"));beat+=n[2];});
  return "Tempo: 100\n"+["e","B","G","D","A","E"].map((l,i)=>l+"|-"+rows[i].join("")+"-|").join("\n");}
const BUILTIN=[{id:"ode",title:"Ode to Joy",text:odeText(),builtin:true}];
/* ---------- the full course: new lessons (old ones keep their place so progress is safe) ---------- */
const openRT=id=>{RT.pat=STRUMS.find(s=>s.id===id)||STRUMS[0];rtBuild();openScreen("s-strum");};
LESSONS.push(
  {t:"Meet your guitar",m:4,goal:"Know the parts of the guitar and how to hold it.",tips:["Headstock and tuning pegs at the top, then the neck with its metal frets, then the body. The strings run from the pegs to the bridge.","Sit up straight. The guitar's waist rests on your right leg (left leg if you play left-handed), body tilted slightly back so you can see the top.","Hold the pick between your thumb and the side of your index finger, with just the tip showing. Grip it firmly, but keep your wrist loose."],acts:[["Hear the open strings",()=>{closeAllScreens();show("tools");}]]},
  {t:"Your fretting hand",m:6,goal:"Press notes cleanly with each finger.",tips:["Fingers are numbered: 1 index, 2 middle, 3 ring, 4 pinky. Tabs and chord charts use these numbers.","Press with your fingertip just behind the fret wire, not on top of it and not in the middle of the gap.","The spider: on the low E string, play frets 1, 2, 3, 4 with fingers 1, 2, 3, 4. Then move to the next string. Go slowly, and make every note ring."],acts:[["Open the fretboard",()=>openScreen("s-neck")]]},
  {t:"Strum in time",m:6,goal:"Keep a steady down strum on every beat.",tips:["Strum from your elbow and wrist, not your shoulder. Brush across the strings, don't dig in.","Count 1, 2, 3, 4 out loud. One down strum on each number.","In the Rhythm Trainer, aim for mostly green at 60 to 70 BPM. Tap Calibrate first."],acts:[["Rhythm Trainer: quarter notes",()=>openRT("q")]]},
  {t:"Down and up",m:6,goal:"Add up strums between the beats.",tips:["Down on the numbers, up on the \"ands\": 1 & 2 & 3 & 4 &.","Your arm never stops: down, up, down, up, like a pendulum. That's the secret to good rhythm.","Up strums only need to hit the top three or four strings."],acts:[["Rhythm Trainer: eighth notes",()=>openRT("e")]]},
  {t:"E and A major",m:8,chords:["E","A"],goal:"Play two bright major chords and switch between them.",tips:["E major is Em with your index finger added on the G string, 1st fret.","A major: three fingers in a row on the 2nd fret of the D, G and B strings. Skip the low E string.","Can't fit three fingers? Angle them slightly, or use fingers 2, 1, 3."],acts:[["Drill E ⇄ A",()=>openTrainer("E","A")],["Practice A",()=>openChord("A")]]},
  {t:"D major",m:8,chords:["D"],goal:"Play D cleanly with the two low strings silent.",tips:["The triangle: index on G 2nd fret, middle on high E 2nd fret, ring on B 3rd fret.","Strum only the four thinnest strings, starting from the D string.","A, D and E are the three chords behind countless rock and country songs."],acts:[["Drill A ⇄ D",()=>openTrainer("A","D")],["Play Three-Chord Jam",()=>openAlong("threechord")]]},
  {t:"The Old Faithful strum",m:8,goal:"Learn the strum pattern behind thousands of songs.",tips:["Down, down-up, up-down-up: D - D U - U D U.","The gaps are where your arm still moves but misses the strings. Don't stop the pendulum.","Get it on one chord first, then use it in Campfire Loop."],acts:[["Rhythm Trainer: Old Faithful",()=>openRT("of")],["Play Campfire Loop",()=>openAlong("campfire")]]},
  {t:"Daily chord changes",m:6,goal:"Build fast, clean changes with one minute a day.",tips:["Pick two chords, set a 60 second timer, and switch as many times as you can. Write down your best.","Do 2 or 3 pairs a day. G ⇄ C, C ⇄ D and Em ⇄ G cover most beginner songs.","Look for anchor fingers that stay put or slide, and move all fingers together as one shape."],acts:[["Drill G ⇄ C",()=>openTrainer("G","C")],["Drill Em ⇄ G",()=>openTrainer("Em","G")]]},
  {t:"Learn songs with Song Master",m:6,goal:"Use the tools that make any song learnable.",tips:["Start on Level: Easy. Turn on the mic and Auto level, and notes get added as you improve.","Wait mode pauses until you play each note. Speed slows the song without changing the pitch.","Loop section repeats the hard part. Nail it slow, then speed it up."],acts:[["Open Ode to Joy",()=>openSong("ode")]]},
  {t:"Your first riff",m:8,goal:"Play a single-note riff on the low strings.",tips:["Riffs are short, catchy note patterns, the backbone of rock.","Use one finger per fret: index for fret 2, ring for fret 3, pinky for fret 5.","Pick with short down strokes and let each note ring into the next."],acts:[["Play Riff School",()=>openSong("riff")]]},
  {t:"Power chords",m:10,chords:["E5","A5","G5"],goal:"Play the two-finger chords that drive rock music.",tips:["Index on the root note on the low E or A string. Ring finger two frets up, on the next string.","Only strum those two or three strings. Let your index finger's underside lightly touch the rest to mute them.","The same shape works anywhere on the neck. Move it, and the chord changes."],acts:[["Drill E5 ⇄ A5",()=>openTrainer("E5","A5")],["Play Power Rock",()=>openAlong("power")]]},
  {t:"Palm muting",m:8,goal:"Get the chunky, tight rock sound.",tips:["Rest the side of your picking hand lightly on the strings, right where they meet the bridge.","Too far forward and the notes die completely. Too far back and they ring open. Slide until it chugs.","Use all downstrokes: the Rock drive pattern."],acts:[["Rhythm Trainer: Rock drive",()=>openRT("rock")],["Play Power Rock",()=>openAlong("power")]]},
  {t:"Moving power chords",m:10,chords:["G5","C5","D5"],goal:"Slide one shape around the neck to make new chords.",tips:["Keep your hand locked in the shape and move your whole arm.","Root on the low E string: fret 3 is G, fret 5 is A. Root on the A string: fret 3 is C, fret 5 is D.","Lift slightly as you slide so the strings don't squeak, then press again."],acts:[["Play Punk Drive",()=>openAlong("punk")]]},
  {t:"Barre chords: F",m:12,chords:["F"],goal:"Play a full F major barre chord.",tips:["Start with Fmaj7 or a mini F (index across B and high E at fret 1) to build strength.","For the full barre, lay your index finger flat across all six strings at fret 1, rolled slightly onto its bony side.","Pull back gently with your arm instead of squeezing hard with your thumb. It takes weeks, so be patient."],acts:[["Practice F",()=>openChord("F")],["Drill C ⇄ F",()=>openTrainer("C","F")]]},
  {t:"Barre chords: Bm",m:12,chords:["Bm"],goal:"Play B minor, the barre chord that shows up everywhere.",tips:["Index finger barres strings 1 to 5 at fret 2. Skip the low E string.","Middle on the B string 3rd fret, ring and pinky on the D and G strings at fret 4.","G, D, Em and Bm together play hundreds of songs."],acts:[["Practice Bm",()=>openChord("Bm")],["Drill G ⇄ Bm",()=>openTrainer("G","Bm")]]},
  {t:"Moveable barre shapes",m:10,chords:["F#m","Bm"],goal:"Understand how one shape makes every chord.",tips:["The E-shape barre has its root on the low E string. The A-shape barre has its root on the A string.","Slide the F shape up two frets and it becomes G. Up two more, A. The shape stays, the name changes.","Learn the notes on the low E and A strings (Know the Neck), and you can play any major or minor chord."],acts:[["Open the fretboard",()=>openScreen("s-neck")]]},
  {t:"Fingerpicking basics",m:8,chords:["C"],goal:"Pick strings with your thumb and fingers.",tips:["Your thumb (p) plays the three bass strings. Index (i) plays G, middle (m) plays B, ring (a) plays high E.","Rest your pinky lightly on the guitar's top for support if it helps.","Pluck by curling your fingers toward your palm, not by pulling up and away."],acts:[["Practice C",()=>openChord("C")]]},
  {t:"Arpeggio picking",m:10,chords:["C","Am","G"],goal:"Play chords one string at a time.",tips:["Hold the whole chord shape down, then pick its strings one by one.","Thumb on the bass note, then i, m, a, and back down.","Arpeggio Study plays C, Am, G, C. Start on Easy and use Wait mode."],acts:[["Play Arpeggio Study",()=>openSong("arp")]]},
  {t:"Hammer-ons, pull-offs, slides",m:10,goal:"Connect notes smoothly without picking every one.",tips:["Hammer-on: pick a note, then slam another finger down on a higher fret to sound the next note.","Pull-off: with both fingers down, pick, then flick the higher finger off sideways to sound the lower note.","Slide: pick, then keep pressure on as you slide your finger to the new fret."],acts:[["Play Legato Licks",()=>openSong("legato")]]},
  {t:"Bends and vibrato",m:10,goal:"Make notes sing like a lead guitarist.",tips:["Bend: push the string toward the ceiling with your ring finger, with the 1st and 2nd fingers behind it helping.","Bend until it sounds like the note two frets higher. Check it by playing that note first.","Vibrato: small, even wiggles of a bend, coming from your wrist."],acts:[["Open the scale",()=>openScale(9,"Minor pentatonic",5)]]},
  {t:"Improvise over the blues",m:12,goal:"Make up your own lead lines.",tips:["Put on the 12-bar blues, then play notes from the E minor pentatonic scale over it.","Short phrases with space between them sound better than nonstop notes.","Land on E when the chord goes back to E7. It sounds like coming home."],acts:[["Jam: blues in E",()=>{S.jam={genre:"blues"};save();openScreen("s-jam");}],["E minor pentatonic",()=>openScale(4,"Minor pentatonic",0)]]},
  {t:"Keys and their chords",m:8,goal:"See why certain chords sound good together.",tips:["A key is a family of chords. In G: G, Am, Bm, C, D and Em.","The I, IV, V and vi chords (G, C, D, Em in G) make up a huge share of popular music.","Fifties Doo-Wop is G, Em, C, D. That's I, vi, IV, V."],acts:[["Circle of fifths",()=>openTheory("circle")],["Play Fifties Doo-Wop",()=>openAlong("fifties")]]},
  {t:"Using a capo",m:6,goal:"Play songs in any key with the chords you know.",tips:["A capo clamps across all strings and acts like a new nut.","Capo 2 plus a G shape sounds like A. Same fingers, higher key.","When a tab says Capo 3, put the capo just behind fret 3 and play the shapes as written."]},
  {t:"Your practice routine",m:5,goal:"Practice in a way that makes you improve fast.",tips:["15 to 20 minutes a day beats two hours once a week.","Warm up with the spider for 2 minutes, do 2 minutes of chord changes, 5 of strumming, then spend the rest on a song you love.","Always start slow, and only speed up once it's clean. Slow and clean is how fast gets built."],acts:[["Rhythm Trainer",()=>openScreen("s-strum")],["Chord Drill",()=>openTrainer("G","C")]]});
LESSONS.push(
  {t:"The 12 notes",m:6,goal:"Learn the chromatic scale: every note in music.",tips:["There are only 12 notes: C, C♯, D, D♯, E, F, F♯, G, G♯, A, A♯, B. Then they repeat.","On guitar, each fret is one note higher, a half step. Twelve frets up, you're back to the same note, an octave higher.","B to C and E to F are only a half step apart. Every other pair of neighbors has a sharp or flat in between."],acts:[["Open the 12 notes",()=>openTheory("notes")]]},
  {t:"The circle of fifths",m:8,goal:"See how all 12 keys fit together.",tips:["Start at C at the top: no sharps or flats. Each step clockwise goes up a fifth and adds one sharp: G has 1, D has 2, A has 3.","Counter-clockwise adds flats: F has 1, B♭ has 2, E♭ has 3.","A key's two neighbors are its IV and V chords. With the key itself, that's the three most important chords in most songs."],acts:[["Open the circle of fifths",()=>openTheory("circle")]]},
  {t:"Scales: whole and half steps",m:6,goal:"Build a major and a minor scale from the 12 notes.",tips:["A half step is 1 fret. A whole step is 2 frets.","Major scale: W W H W W W H. Start on any note, follow the pattern, and you get that note's major scale.","Natural minor: W H W W H W W. Same notes as its relative major, starting somewhere else."],acts:[["Open scales",()=>openTheory("scales")]]},
  {t:"How chords are built",m:6,goal:"Understand what makes a chord major, minor or a 7th.",tips:["Triads use the 1st, 3rd and 5th notes of a scale.","Major: 4 half steps then 3. Minor: 3 then 4. That one note makes the mood.","Add the 7th for a richer sound. A power chord is just the root and the 5th."],acts:[["Open chords",()=>openTheory("chords")]]});
MODULES.length=0;MODULES.push(
  {t:"Music Theory",l:[36,37,38,39,33],art:"theory"},{t:"Getting Started",l:[12,0,13],art:"strings"},{t:"First Chords",l:[1,2,3,16,17],art:"dots"},{t:"Strumming & Rhythm",l:[14,15,18,19],art:"wave"},
  {t:"Core Chords",l:[4,5,7],art:"dots"},{t:"Tabs & Songs",l:[6,20,21,11],art:"tab"},{t:"Rock Guitar",l:[22,23,24],art:"wave"},
  {t:"Barre Chords",l:[25,26,27],art:"dots"},{t:"Fingerpicking",l:[28,29],art:"strings"},{t:"Lead Guitar",l:[8,9,30,31,10,32],art:"neck"},{t:"Capo & Practice",l:[34,35],art:"tab"});
const ORDER=()=>MODULES.flatMap(M=>M.l);
function nextLessonIdx(){const o=ORDER().find(i=>!S.done[i]);return o==null?-1:o;}
/* built-in practice tabs */
function mkTab(bpm,seq){const rows=[[],[],[],[],[],[]];let beat=0;const CPB=4;seq.forEach(n=>{if(beat>0&&Math.abs(beat%4)<1e-6)rows.forEach(r=>r.push("|"));const notes=Array.isArray(n[0])?n[0]:[[n[0],n[1]]];const len=Array.isArray(n[0])?n[1]:n[2];
  const cols=Math.round(len*CPB);for(let c=0;c<cols;c++)rows.forEach((r,ri)=>{const hit=c===0&&notes.find(x=>x[0]===ri);r.push(hit?String(hit[1]):"-");if(hit&&hit[1]>9&&c===0)r.push("");});beat+=len;});
  return "Tempo: "+bpm+"\n"+["e","B","G","D","A","E"].map((l,i)=>l+"|-"+rows[i].join("")+"-|").join("\n");}
{const E=f=>[5,f,.5],A=f=>[4,f,.5];const bar=[E(0),E(0),E(3),E(0),E(5),E(0),E(3),E(0)];
 BUILTIN.push({id:"riff",title:"Riff School",builtin:true,text:mkTab(90,[...bar,...bar,A(0),A(0),A(2),A(0),A(3),A(0),A(2),A(0),E(0),E(0),E(3),E(0),E(5),E(3),[5,0,1]])});
 const ar=fs=>fs.map(([r,f])=>[r,f,.5]);
 BUILTIN.push({id:"arp",title:"Arpeggio Study",builtin:true,text:mkTab(70,[...ar([[4,3],[3,2],[2,0],[1,1],[0,0],[1,1],[2,0],[3,2]]),...ar([[4,0],[3,2],[2,2],[1,1],[0,0],[1,1],[2,2],[3,2]]),...ar([[5,3],[4,2],[3,0],[2,0],[1,0],[2,0],[3,0],[4,2]]),...ar([[4,3],[3,2],[2,0],[1,1]]),[[[4,3],[3,2],[2,0],[1,1],[0,0]],2]])});
 const l=(r,f,d)=>[r,f,d||.5];
 BUILTIN.push({id:"legato",title:"Legato Licks",builtin:true,text:mkTab(76,[l(1,5),l(1,8),l(1,5),l(2,7),l(2,5),l(2,7),[2,5,1],l(3,5),l(3,7),l(3,5),l(4,7),l(4,5),l(4,7),[4,5,1],l(2,5),l(2,7),l(2,9),l(2,7),l(1,5),l(1,8),[1,5,1],l(3,7),l(3,5),l(4,7),l(4,5),[5,5,2]])});}
const allTabs=()=>BUILTIN.concat(S.tabs);
const SONGS=[
  {id:"rock",name:"Two-Chord Rock",chords:["Em","Am"],bpc:4,bpm:66},{id:"campfire",name:"Campfire Loop",chords:["G","C","G","D"],bpc:4,bpm:72},
  {id:"pop",name:"Pop Four",chords:["C","G","Am","Fmaj7"],bpc:4,bpm:76},{id:"descent",name:"Minor Descent",chords:["Am","G","Fmaj7","E"],bpc:4,bpm:70},
  {id:"fifties",name:"Fifties Doo-Wop",chords:["G","Em","C","D"],bpc:4,bpm:80},{id:"blues",name:"12-Bar Blues in E",chords:["E7","E7","E7","E7","A7","A7","E7","E7","B7","A7","E7","B7"],bpc:4,bpm:84}];
SONGS.push({id:"threechord",name:"Three-Chord Jam",chords:["A","D","E","A"],bpc:4,bpm:72},{id:"power",name:"Power Rock",chords:["E5","G5","A5","G5"],bpc:4,bpm:92},{id:"punk",name:"Punk Drive",chords:["G5","C5","D5","C5"],bpc:4,bpm:100});
const allSongs=()=>SONGS.concat(S.progs);
const TAB_IC='<svg viewBox="0 0 24 24"><path d="M3 6h18M3 10h18M3 14h18M3 18h18"/></svg>',CH_IC='<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>';
function renderSongLists(){const tl=$("tabList");tl.innerHTML="";if(!S.tabs.length)tl.innerHTML='<div class="small muted">No songs yet. Find a tab and it shows up here.</div>';allTabs().forEach(t=>{if(t.builtin)return;if(t.kind==="gp"){const tr=t.gp.tracks[t.ti||0]||t.gp.tracks[0];const b=document.createElement("button");b.className="srow";b.type="button";
      b.innerHTML='<div class="ic">'+TAB_IC+'</div><div><div class="t">'+esc(t.title)+'</div><div class="m">'+(tabDiffFor(t)?DIFFS[tabDiffFor(t).level]+" · ":"")+'Guitar Pro · '+esc(tr.name||"Guitar")+" · "+tr.ev.length+' notes · '+esc(T.tuningName(t.tuning||tr.tuning))+'</div></div><span class="muted">›</span>';b.addEventListener("click",()=>openSong(t.id));tl.appendChild(b);return;}
    const p=T.parseTab(t.text);const det=T.detectTuning(t.text,p.labels);const tun=(Array.isArray(t.tuning)&&t.tuning.length===6)?t.tuning:(det.tuning||STD);
    const b=document.createElement("button");b.className="srow";b.type="button";b.innerHTML='<div class="ic">'+TAB_IC+'</div><div><div class="t">'+esc(t.title)+'</div><div class="m">'+(t.builtin?"Built in · ":"")+p.events.length+' notes · '+esc(T.tuningName(tun))+'</div></div><span class="muted">›</span>';
    b.addEventListener("click",()=>openSong(t.id));tl.appendChild(b);});
  const pl=$("progList");pl.innerHTML="";allSongs().forEach(s=>{const b=document.createElement("button");b.className="srow";b.type="button";const uniq=[...new Set(s.chords)];
    b.innerHTML='<div class="ic">'+CH_IC+'</div><div><div class="t">'+esc(s.name)+'</div><div class="m">'+esc(uniq.slice(0,6).join(" · "))+(uniq.length>6?" …":"")+'</div></div><span class="muted">›</span>';
    b.addEventListener("click",()=>openAlong(s.id));pl.appendChild(b);});}
const slug=s=>String(s||"").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/&/g," and ").replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
function updFind(){const ar=$("gpArtist").value.trim(),so=$("gpSong").value.trim();
  $("gpOpen").href=ar&&so?"https://gprotab.net/en/tabs/"+slug(ar)+"/"+slug(so):ar?"https://gprotab.net/en/tabs/"+slug(ar):"https://gprotab.net/";}
$("gpArtist").addEventListener("input",updFind);$("gpSong").addEventListener("input",updFind);updFind();
/* Reaching GProTab. Browsers stop apps from reading other websites directly, so every route is tried AT THE SAME TIME
   and the first one that brings back a real answer wins. Nothing waits on a slow route. */
const ROUTES=[
  {n:"direct",bin:true,u:u=>u},
  {n:"jina",bin:false,u:u=>"https://r.jina.ai/"+u,h:{"X-Return-Format":"html"}},
  {n:"codetabs",bin:true,u:u=>"https://api.codetabs.com/v1/proxy/?quest="+encodeURIComponent(u)},
  {n:"allorigins",bin:true,u:u=>"https://api.allorigins.win/raw?url="+encodeURIComponent(u)},
  {n:"corsproxy",bin:true,u:u=>"https://corsproxy.io/?url="+encodeURIComponent(u)},
  {n:"cors.lol",bin:true,u:u=>"https://api.cors.lol/?url="+encodeURIComponent(u)}];
const gpAborts=new Set();const gpAbort=()=>{[...gpAborts].forEach(f=>f());};
/* Inside the Android app there's a direct line to the internet that websites can't block, so it goes first. */
const NATIVE=window.FretworkNative||null;const nativeWait={};let nativeSeq=0;
window.__fwNative=(id,ok,data)=>{const w=nativeWait[id];if(!w)return;delete nativeWait[id];ok?w.res(data):w.rej(new Error(data||"native"));};
function nativeFetch(url,binary){return new Promise((res,rej)=>{const id="n"+(++nativeSeq);nativeWait[id]={res:b64=>{const bin=atob(b64);const u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);res(binary?u8:new TextDecoder().decode(u8));},rej};
  try{NATIVE.fetch(id,url);}catch(e){delete nativeWait[id];rej(e);}setTimeout(()=>{if(nativeWait[id]){delete nativeWait[id];rej(new Error("timeout"));}},20000);});}
async function fetchAnyNative(url,binary,ok,limit){if(NATIVE){try{const out=await nativeFetch(url,binary);if(ok(out))return out;}catch(e){}}return fetchRelays(url,binary,ok,limit);}
async function fetchRelays(url,binary,ok,limit){const pref=ROUTES.find(r=>r.n===S.relay&&(!binary||r.bin));if(pref){const c=new AbortController();const tm=setTimeout(()=>c.abort(),7000);try{const res=await fetch(pref.u(url),{signal:c.signal,cache:"no-store",headers:pref.h||{}});if(res.ok){const out=binary?new Uint8Array(await res.arrayBuffer()):await res.text();if(ok(out)){clearTimeout(tm);return out;}}}catch(e){}clearTimeout(tm);}return fetchRace(url,binary,ok,limit);}
function fetchRace(url,binary,ok,limit){const outer=new AbortController();const subs=[];
  const routes=ROUTES.filter(r=>!binary||r.bin);
  const tries=routes.map(r=>{const c=new AbortController();subs.push(c);
    return fetch(r.u(url),{signal:c.signal,cache:"no-store",headers:r.h||{}}).then(async res=>{if(!res.ok)throw new Error("HTTP "+res.status);
      const out=binary?new Uint8Array(await res.arrayBuffer()):await res.text();if(!ok(out))throw new Error("bad");if(S.relay!==r.n){S.relay=r.n;save();}return out;});});
  const stop=()=>subs.forEach(c=>{try{c.abort();}catch(e){}});
  const timer=new Promise((_,rej)=>{const t=setTimeout(()=>rej(new Error("timeout")),limit||20000);outer.signal.addEventListener("abort",()=>{clearTimeout(t);rej(new Error("cancelled"));});});
  const kill=()=>outer.abort();gpAborts.add(kill);
  return Promise.race([Promise.any(tries),timer]).finally(()=>{stop();gpAborts.delete(kill);});}
const htmlOk=t=>typeof t==="string"&&/\/en\/tabs\//.test(t);
const decodeHtml=s=>String(s).replace(/&amp;/g,"&").replace(/&#0?39;|&apos;|&#x27;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\-]/g,"\\$&");
/* works on the page's HTML and on the plain-text copy some routes return */
function grabLinks(html,pathRe){const out=[];const seen=new Set();let m;
  const a=new RegExp('href="(?:https?://gprotab\\.net)?'+pathRe+'"[^>]*>([\\s\\S]*?)</a>',"g");
  while((m=a.exec(html))){const k=m.slice(1,-1).join("/");if(seen.has(k))continue;const name=decodeHtml(m[m.length-1].replace(/<[^>]+>/g,""));if(name){seen.add(k);out.push({k:m.slice(1,-1),name});}}
  const md=new RegExp('\\[([^\\]]+)\\]\\((?:https?://gprotab\\.net)?'+pathRe+'\\)',"g");
  while((m=md.exec(html))){const k=m.slice(2).join("/");if(seen.has(k))continue;const name=decodeHtml(m[1]);if(name){seen.add(k);out.push({k:m.slice(2),name});}}
  return out;}
function parseSongs(html,artist){return grabLinks(html,"/en/tabs/"+reEsc(artist)+"/([^\"?#/)\\s]+)").map(x=>({artist,song:x.k[0],name:x.name}));}
function parseArtists(html){return grabLinks(html,"/en/tabs/([a-z0-9-]+)").map(x=>({slug:x.k[0],name:x.name}));}
const words=s=>slug(s).split("-").filter(Boolean);const squash=s=>slug(s).replace(/-/g,"");
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(!m||!n)return m||n;let prev=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur;}return prev[n];}
/* close-enough artist match: forgives a letter or two, "the", and word order */
function artistScore(q,a){const qs=squash(q).replace(/^the/,""),ns=squash(a.name).replace(/^the/,""),ss=squash(a.slug).replace(/^the/,"");if(!qs)return 0;
  if(ns===qs||ss===qs)return 100;if(matches(q,a.name+" "+a.slug))return 80;
  const d=Math.min(lev(qs,ns),lev(qs,ss),lev(qs,ns.slice(0,qs.length)));const allow=qs.length<5?1:qs.length<9?2:3;return d<=allow?60-d*10:0;}
const matches=(q,text)=>{const w=words(text);const qs=words(q);if(!qs.length)return true;return qs.every(x=>w.some(y=>y.startsWith(x)))||squash(text).includes(squash(q));};
function songFilter(list,q){const qs=squash(q);return list.filter(s=>matches(q,s.name+" "+s.song)).map(s=>({s,r:squash(s.name)===qs?0:squash(s.name).startsWith(qs)?1:2})).sort((a,b)=>a.r-b.r||a.s.name.length-b.s.name.length).map(x=>x.s);}
function gpRow(title,meta,btn,fn){const r=document.createElement("div");r.className="srow";r.innerHTML='<div class="ic">'+TAB_IC+'</div><div><div class="t">'+esc(title)+'</div><div class="m">'+esc(meta)+'</div></div>';
  const b=document.createElement("button");b.className="btn small";b.textContent=btn;b.addEventListener("click",()=>fn(b));r.appendChild(b);return r;}
function gpUnreachable(box,url,why){box.innerHTML='<div class="card pad small"><b>'+(why==="cancelled"?"Search stopped.":"GProTab didn't answer.")+'</b><div class="muted">'+(why==="cancelled"?"":"The site may be blocking apps right now. ")+''+(NATIVE?'Tap Open GProTab, find the song and tap its Download button. It comes straight into Fretwork.':'Tap Open GProTab, download the song there, then open your Downloads, long-press the file and Share it to Fretwork. It opens straight in Song Master.')+'</div><div class="row"><button class="btn small" data-retry>Try again</button><a class="btn ghost small" target="_blank" rel="noopener" href="'+esc(url||"https://gprotab.net/")+'">Open GProTab</a></div></div>';
  box.querySelector("[data-retry]").addEventListener("click",gpSearch);}
let gpTick=null;
function gpBusy(box,text){clearInterval(gpTick);const t0=Date.now();box.innerHTML='<div class="card pad small row" style="align-items:center;justify-content:space-between"><span><span class="gpBusyT"></span> <span class="muted gpSecs"></span></span><button class="btn ghost small" data-cancel>Cancel</button></div>';
  box.querySelector(".gpBusyT").textContent=text;box.querySelector("[data-cancel]").addEventListener("click",gpAbort);
  const s=box.querySelector(".gpSecs");gpTick=setInterval(()=>{const n=Math.round((Date.now()-t0)/1000);s.textContent=n+"s";},500);}
function gpIdle(){clearInterval(gpTick);gpTick=null;}
function gpShowSongs(box,list,artistName){box.innerHTML="";if(!list.length){box.innerHTML='<div class="small muted">No songs matched. Try fewer words, or leave the song box empty to see everything by this artist.</div>';return;}
  const head=document.createElement("div");head.className="small muted";head.textContent=list.length+" song"+(list.length>1?"s":"")+(artistName?" by "+artistName:"")+". Tap Get to add one.";box.appendChild(head);
  list.slice(0,80).forEach(s=>box.appendChild(gpRow(s.name,artistName||s.artist.replace(/-/g," "),"Get",b=>gpGetSong(s.artist,s.song,s.name,(artistName||s.artist.replace(/-/g," ")),b))));}
const gpCache={};
async function gpPage(url){if(gpCache[url])return gpCache[url];const h=await fetchAnyNative(url,false,htmlOk,20000);gpCache[url]=h;return h;}
async function gpLoadArtist(box,aSlug,aName,songQ){gpBusy(box,"Loading songs…");
  try{const html=await gpPage("https://gprotab.net/en/tabs/"+aSlug);gpIdle();let list=parseSongs(html,aSlug);if(songQ)list=songFilter(list,songQ);gpShowSongs(box,list,aName);}
  catch(e){gpIdle();gpUnreachable(box,"https://gprotab.net/en/tabs/"+aSlug,e&&e.message);}}
let gpRun=0;
async function gpSearch(){const ar=$("gpArtist").value.trim(),so=$("gpSong").value.trim();const box=$("gpResults");
  if(!ar){box.innerHTML='<div class="small muted">Type an artist name first.</div>';$("gpArtist").focus();return;}
  gpAbort();const run=++gpRun;$("gpSearchBtn").disabled=true;gpBusy(box,"Searching GProTab…");
  const aSlug=slug(ar);const letter=/^[a-z]/.test(aSlug)?aSlug[0]:"09";
  /* ask for the artist's page and the A–Z artist list together, so a misspelled artist doesn't cost a second wait */
  const pArtist=gpPage("https://gprotab.net/en/tabs/"+aSlug).then(h=>{const l=parseSongs(h,aSlug);if(!l.length)throw new Error("none");return l;});
  const pIndex=gpPage("https://gprotab.net/en/artists/"+letter);pIndex.catch(()=>{});
  const showArtists=(artists)=>{box.innerHTML="";if(!artists.length){box.innerHTML='<div class="small muted">No artist on GProTab matches "'+esc(ar)+'". Check the spelling.</div>';return;}
    if(artists.length===1||(artists[0].sc>=80&&!(artists[1]&&artists[1].sc>=80))||(artists[0].sc>artists[1].sc&&artists[0].sc>=50)){gpLoadArtist(box,artists[0].slug,artists[0].name,so);return;}
    const head=document.createElement("div");head.className="small muted";head.textContent="Pick the artist:";box.appendChild(head);
    artists.slice(0,30).forEach(a=>box.appendChild(gpRow(a.name,"Artist","Songs",()=>gpLoadArtist(box,a.slug,a.name,so))));};
  const showSongs=list=>{gpIdle();if(so)list=songFilter(list,so);gpShowSongs(box,list,ar);};
  try{const first=await Promise.any([pArtist.then(l=>({l})),pIndex.then(i=>({i}))]).catch(e=>({err:(e.errors||[]).map(x=>x&&x.message).find(m=>m==="cancelled")||"fail"}));
    if(run!==gpRun)return;
    if(first.l){showSongs(first.l);return;}
    if(first.err){gpIdle();gpUnreachable(box,"https://gprotab.net/en/tabs/"+aSlug,first.err);return;}
    const artists=parseArtists(first.i).map(a=>({...a,sc:artistScore(ar,a)})).filter(a=>a.sc>0).sort((x,y)=>y.sc-x.sc);
    if(artists.some(a=>a.slug===aSlug)){let list=null;try{list=await pArtist;}catch(e){}if(run!==gpRun)return;
      if(list){showSongs(list);return;}gpIdle();gpLoadArtist(box,aSlug,ar,so);return;}
    gpIdle();showArtists(artists);}
  finally{if(run===gpRun){$("gpSearchBtn").disabled=false;}}}
$("gpSearchBtn").addEventListener("click",()=>fwQuery());$("fwQ").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("fwQ").blur();fwQuery();}});
[$("gpArtist"),$("gpSong")].forEach(i=>i.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();fwSearch();}}));
const gpFileOk=u8=>u8&&u8.length>64&&(looksGp(u8,"x")||(u8[0]===0x50&&u8[1]===0x4b));
async function gpGetSong(aSlug,sSlug,name,artistName,btn){const msg=$("impMsg");msg.classList.remove("good");const page="https://gprotab.net/en/tabs/"+aSlug+"/"+sSlug;
  if(btn){btn.disabled=true;btn.textContent="Getting…";}msg.textContent="Downloading "+name+"…";
  try{let u8;try{u8=await fetchAnyNative(page+"?download",true,gpFileOk,25000);}catch(e){u8=await fetchAnyNative(page+"?read",true,gpFileOk,15000);}
    await importGp(u8,name+" - "+artistName);if(btn){btn.textContent="Added ✓";}}
  catch(e){if(btn){btn.disabled=false;btn.textContent="Get";}msg.textContent=(e&&/Guitar Pro|supported|damaged|ended early/.test(e.message)?e.message:"Couldn't download it in the app. Tap below to download it, then share the file from your Downloads to Fretwork.");
    const a=document.createElement("a");a.className="btn ghost small";a.href=page+"?download";a.target="_blank";a.rel="noopener";a.textContent="Download in browser";msg.appendChild(document.createElement("br"));msg.appendChild(a);}}
function gpDownloadUrl(raw){const hit=/https?:\/\/(?:www\.)?gprotab\.net\/\S+/i.exec(String(raw||""));if(!hit)return null;let u;try{u=new URL(hit[0]);}catch(e){return null;}
  const inner=u.searchParams.get("url");if(/tab-reader/.test(u.pathname)&&inner){try{u=new URL(inner.replace(/%3F/gi,"?"),"https://gprotab.net");}catch(e){return null;}}
  const m=/^\/[a-z]{2}\/tabs\/([^\/]+)\/([^\/?#]+)/.exec(u.pathname);if(!m)return null;return {artist:m[1],song:m[2]};}
$("gpGet").addEventListener("click",()=>{const info=gpDownloadUrl($("gpLink").value);if(!info){$("impMsg").textContent="Paste the link of a song page on gprotab.net. It looks like gprotab.net/en/tabs/artist/song.";return;}
  gpGetSong(info.artist,info.song,info.song.replace(/-/g," "),info.artist.replace(/-/g," "),$("gpGet"));$("gpLink").value="";});
/* ---------- search every free Guitar Pro site at once ---------- */
const anyHtml=t=>typeof t==="string"&&t.length>400&&/<a\s|\]\(http/i.test(t);
const gpoSlug=s=>String(s||"").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/&/g,"and").replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");
const gtLetter=s=>{const c=(s||"").charAt(0);return /[a-z]/.test(c)?c.charCodeAt(0)-96:27;};
/* names to try for an artist: as typed, without "The", and surname-first for people */
function artistVariants(ar){const w=words(ar);const out=[w.join("-")];if(w[0]==="the"&&w.length>1)out.push(w.slice(1).join("-"));if(w.length===2)out.push([w[1],w[0]].join("-"));return [...new Set(out)].filter(Boolean);}
const linksIn=(html,re)=>{const out=[];const seen=new Set();let m;while((m=re.exec(html))){const key=m[1];if(seen.has(key))continue;seen.add(key);out.push(m);}return out;};
const strip=s=>decodeHtml(String(s||"").replace(/<[^>]+>/g,""));
async function fetchFile(url){return fetchAnyNative(url,true,gpFileOk,25000);}
const SRC_GET={
  gpt:async page=>{try{return await fetchFile(page+"?download");}catch(e){return fetchFile(page+"?read");}},
  gtp:async page=>{const h=await fetchAnyNative(page,false,anyHtml,20000);const m=/\/tabs\/download\/(\d+)\.html/.exec(h);if(!m)throw new Error("no file link");return fetchFile("https://gtptabs.com/tabs/download/"+m[1]+".html");},
  gpo:page=>fetchFile(page+"download/")};
const SOURCES=[
  {id:"gpt",name:"GProTab",site:"https://gprotab.net/",
   async find(ar,so){const tryArtist=async a=>{try{const h=await gpPage("https://gprotab.net/en/tabs/"+a);return parseSongs(h,a);}catch(e){return [];}};
     let list=[],aName=ar;for(const v of artistVariants(ar)){list=await tryArtist(v);if(list.length)break;}
     if(!list.length){const a0=slug(ar);const letter=/^[a-z]/.test(a0)?a0[0]:"09";const idx=await gpPage("https://gprotab.net/en/artists/"+letter);const best=parseArtists(idx).map(a=>({...a,sc:artistScore(ar,a)})).filter(a=>a.sc>=50).sort((x,y)=>y.sc-x.sc)[0];
       if(best){aName=best.name;list=await tryArtist(best.slug);}}
     return list.map(s=>({title:s.name,artist:aName,page:"https://gprotab.net/en/tabs/"+s.artist+"/"+s.song,get:()=>SRC_GET.gpt("https://gprotab.net/en/tabs/"+s.artist+"/"+s.song)}));}},
  {id:"gtp",name:"GtpTabs",site:"https://gtptabs.com/",
   async find(ar,so){const page=async a=>{const L=gtLetter(a);try{const h=await fetchAnyNative("https://gtptabs.com/tabs/"+L+"/"+a+".html",false,anyHtml,20000);
         const re=new RegExp('href="(?:https?://gtptabs\\.com)?(/tabs/'+L+'/'+reEsc(a)+'/[^"#?]+\\.html)"[^>]*>([\\s\\S]*?)</a>',"g");return linksIn(h,re).map(m=>({path:m[1],title:strip(m[2])})).filter(x=>x.title);}catch(e){return [];}};
     let songs=[],aName=ar;for(const v of artistVariants(ar)){songs=await page(v);if(songs.length)break;}
     if(!songs.length){const firsts=[...new Set(artistVariants(ar).map(v=>v[0]))];for(const c of firsts){const L=gtLetter(c);let idx;try{idx=await fetchAnyNative("https://gtptabs.com/tabs/"+L+"/",false,anyHtml,20000);}catch(e){continue;}
         const arts=linksIn(idx,new RegExp('href="(?:https?://gtptabs\\.com)?/tabs/'+L+'/([a-z0-9-]+)\\.html"[^>]*>([\\s\\S]*?)</a>',"g")).map(m=>({slug:m[1],name:strip(m[2])}));
         const best=arts.map(a=>({...a,sc:Math.max(artistScore(ar,a),artistScore(ar,{name:a.name.split(/\s+/).reverse().join(" "),slug:a.slug}))})).filter(a=>a.sc>=50).sort((x,y)=>y.sc-x.sc)[0];
         if(best){aName=best.name;songs=await page(best.slug);if(songs.length)break;}}}
     return songs.map(s=>({title:s.title,artist:aName,page:"https://gtptabs.com"+s.path,get:()=>SRC_GET.gtp("https://gtptabs.com"+s.path)}));}},
  {id:"gpo",name:"GuitarProTabs.org",site:"https://guitarprotabs.org/",
   async find(ar,so){const pages=async a=>{const L=/[a-z]/.test(a[0])?a[0]:"0";const base="https://guitarprotabs.org/"+L+"/"+a+"/";let first;try{first=await fetchAnyNative(base+"1/",false,anyHtml,20000);}catch(e){return [];}
         const re=()=>new RegExp('href="(?:https?://guitarprotabs\\.org)?(/'+L+'/'+reEsc(a)+'/([^"/]+)_(\\d+)/)"[^>]*>([\\s\\S]*?)</a>',"g");let max=1;let m;const pr=new RegExp('/'+L+'/'+reEsc(a)+'/(\\d+)/',"g");while((m=pr.exec(first)))max=Math.max(max,+m[1]);max=Math.min(max,25);
         const rest=await Promise.all(Array.from({length:max-1},(_,i)=>fetchAnyNative(base+(i+2)+"/",false,anyHtml,20000).catch(()=>"")));
         const out=[];const seen=new Set();[first,...rest].forEach(h=>{linksIn(h,re()).forEach(x=>{if(seen.has(x[1]))return;seen.add(x[1]);const t=strip(x[4]);if(t)out.push({path:x[1],title:t});});});return out;};
     let songs=[],aName=ar;for(const v of artistVariants(ar).map(v=>v.replace(/-/g,"_"))){songs=await pages(v);if(songs.length)break;}
     if(!songs.length){const a0=gpoSlug(ar);const L=/[a-z]/.test(a0[0])?a0[0]:"0";const idx=await Promise.all(Array.from({length:12},(_,i)=>fetchAnyNative("https://guitarprotabs.org/"+L+"/"+(i+1)+"/",false,anyHtml,20000).catch(()=>"")));
       const arts=[];idx.forEach(h=>linksIn(h,new RegExp('href="(?:https?://guitarprotabs\\.org)?/'+L+'/([a-z0-9_]+)/1/"[^>]*>([\\s\\S]*?)</a>',"g")).forEach(m=>arts.push({slug:m[1],name:strip(m[2])})));
       const best=arts.map(a=>({...a,sc:artistScore(ar,{name:a.name,slug:a.slug.replace(/_/g,"-")})})).filter(a=>a.sc>=50).sort((x,y)=>y.sc-x.sc)[0];if(best){aName=best.name;songs=await pages(best.slug);}}
     return songs.map(s=>({title:s.title,artist:aName,page:"https://guitarprotabs.org"+s.path,get:()=>fetchFile("https://guitarprotabs.org"+s.path+"download/")}));}}];
/* some sites hand out zip files: pull the Guitar Pro file out of them */
async function unzipGp(u8){let p=0;const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  while(p+30<u8.length&&dv.getUint32(p,true)===0x04034b50){const method=dv.getUint16(p+8,true),csize=dv.getUint32(p+18,true),nlen=dv.getUint16(p+26,true),xlen=dv.getUint16(p+28,true);
    const name=new TextDecoder().decode(u8.subarray(p+30,p+30+nlen));const start=p+30+nlen+xlen;const data=u8.subarray(start,start+csize);
    if(/\.(gp|gp3|gp4|gp5|gpx|gtp)$/i.test(name))return {name,u8:method===0?data:await inflateRaw(data)};p=start+csize;}
  return null;}
let msRun=0;
function msRow(r,src){const row=msRow0(r,src);row._r=r;row._src=src;return row;}
function msRow0(r,src){const row=gpRow(r.title,(r.artist||"")+" · "+src.name,"Get",async b=>{const msg=$("impMsg");msg.classList.remove("good");b.disabled=true;b.textContent="Getting…";msg.textContent="Downloading "+r.title+" from "+src.name+"…";
    try{let u8=r.info&&r.info.u8?r.info.u8:await r.get();if(u8[0]===0x50&&u8[1]===0x4b){let isGp7=false;try{await GP.parseSong(u8,inflateRaw);isGp7=true;}catch(e){}if(!isGp7){const z=await unzipGp(u8);if(!z)throw new Error("That download had no Guitar Pro file in it.");u8=z.u8;}}
      await importGp(u8,r.title+" - "+(r.artist||""));b.textContent="Added ✓";if(FWF&&FWF.tuning&&!/^standard/i.test(FWF.tuning))setTimeout(()=>toast("This song is played in "+FWF.tuning+(FWF.capo?", capo "+FWF.capo:"")+". Check the tuning before you start.",5000),1500);if(TP.tab&&NP.targetKey){TP.tab.syncKey=NP.targetKey;save();}tuneHeadsUp();}
    catch(e){b.disabled=false;b.textContent="Get";msg.textContent=(e&&/Guitar Pro|supported|damaged|ended early|no Guitar Pro/.test(e.message)?e.message:"Couldn't download it from "+src.name+". Try another result, or open it in your browser.");
      const a=document.createElement("a");a.className="btn ghost small";a.href=r.page;a.target="_blank";a.rel="noopener";a.textContent="Open on "+src.name;msg.appendChild(document.createElement("br"));msg.appendChild(a);}});return row;}
/* ---------- song facts from Gemini + Google Search: key, tuning, capo, tempo, other names ---------- */
let FWF=null;
async function aiFacts(artist,title){if(!aiOn("facts")||!title)return null;const a=aiS();a.facts=a.facts||{};const k=songKey(title,artist);const c=a.facts[k];if(c&&Date.now()-c.at<60*864e5)return c;
  const j=await gem("facts",[{text:'Look up the song "'+title+'" by "'+artist+'" on the web. How is it played on guitar in the original studio recording? Reply with ONLY this JSON, no other text: '+
    '{"title":"official title","artist":"official artist name","alt_titles":["other names or spellings people use, up to 4"],"alt_artists":["other spellings of the artist, up to 3"],"tuning":"Standard, Half step down, Whole step down, Drop D, Drop C#, Open G, or another name","capo":0,"key":"like E minor","bpm":120,"duration_sec":240,"note":"one short useful fact for a guitarist learning it"}'}],{json:true,max:400,temp:.2,timeout:15000});
  const f={title:String(j.title||title),artist:String(j.artist||artist),alt:(j.alt_titles||[]).map(String).filter(Boolean).slice(0,4),altA:(j.alt_artists||[]).map(String).filter(Boolean).slice(0,3),tuning:String(j.tuning||""),capo:+j.capo||0,key:String(j.key||""),bpm:+j.bpm||0,dur:+j.duration_sec||0,note:String(j.note||""),at:Date.now()};
  a.facts[k]=f;const ks=Object.keys(a.facts);if(ks.length>150)delete a.facts[ks[0]];save();return f;}
function factsCard(f){const d=document.createElement("div");d.className="factcard";
  d.innerHTML='<div class="lbl">Song facts</div><div class="fchips">'+[f.key&&"Key "+f.key,f.tuning&&f.tuning,f.capo?"Capo "+f.capo:"No capo",f.bpm&&f.bpm+" BPM",f.dur&&fmtDur(f.dur)].filter(Boolean).map(x=>"<span>"+esc(x)+"</span>").join("")+'</div>'+(f.note?'<div class="small muted">'+esc(f.note)+'</div>':'');return d;}
const tunNorm=s=>String(s||"").toLowerCase().replace(/e standard|standard tuning|e-standard/,"standard").replace(/\(.*\)/,"").replace(/[^a-z#]/g,"");
/* nothing found? make the tab from the recording instead */
function makeItCard(ar,so,some){const d=document.createElement("div");d.className="makeit"+(some?" small":"");const ai=typeof aiOn==="function"&&aiOn("chordrec");const yt=ytCan();const song=fwSong(ar,so);
  if(yt&&labOk())ytFind(song).catch(()=>{});
  d.innerHTML='<div class="mi-top"><span class="mi-ic"><svg viewBox="0 0 24 24"><path d="M12 3v12M6 9l6 6 6-6M5 21h14"/></svg></span><div><b>'+(some?"Not the right song?":"Can't find it?")+' Make it!</b><span>Fretwork can build a tab of “'+esc(so)+'” from the song itself.</span></div></div>'+
    '<div class="mi-opts"><button class="mi-opt" data-k="lab"><b>Full tab</b><span>'+(yt?'Plays the song from YouTube right here and records it, then the lab writes the notes. The song\'s length, plus 5 to 10 minutes.':'Your lab pulls out the guitar and writes the notes. About 5 to 10 minutes.')+(labOk()?'':' Needs the tab lab set up.')+'</span></button>'+
    '<button class="mi-opt" data-k="chords"><b>Chords only</b><span>'+(ai?'Gemini':'Fretwork')+' listens to 40 seconds and writes out the chords. Ready in about a minute.</span></button>'+
    '<button class="mi-opt wide" data-k="ug"><b>Start from a text tab'+(tabFor(song)?' ✓':'')+'</b><span>'+(tabFor(song)?'Got it. The full tab will use its frets and tuning.':'Find the song on Ultimate Guitar and send the tab here. Fretwork uses its frets and tuning, and the full tab gets the real rhythm.')+'</span></button></div>'+
    '<div class="tiny muted">'+(yt?'Fretwork finds the studio version on YouTube for you. Keep the video on screen while it plays.':'Play the song out loud from Spotify or YouTube, phone near the speaker. A song file you own works even better for the full tab.')+'</div>';
  d.querySelector('[data-k="lab"]').addEventListener("click",()=>{if(!labOk()){toast("Set up the tab lab first. You only do it once.",3500);openLabSetup();return;}
    if(yt){ytMake(song);return;}
    $("labTitle").value=so;$("labArtist").value=ar;labUI();const mw=$("moreWays");if(mw)mw.open=true;const sec=$("labMain");if(sec)sec.scrollIntoView({behavior:"smooth",block:"start"});
    toast("Play the song out loud, then tap Record with the mic (or choose a file you own).",4000);});
  d.querySelector('[data-k="ug"]').addEventListener("click",()=>{TABIN.want=song;ugOpen((npMainArtist(ar)+" "+so).trim());});
  d.querySelector('[data-k="chords"]').addEventListener("click",()=>{const t={title:so,artist:ar};if(ai){aiChordChart(t);toast("Play the song out loud now. Recording for 40 seconds…",3500);}
    else{chordChartToggle(t);toast("Listening. Play the song out loud, then tap Stop and save chart on the Listening now card.",5000);}});
  return d;}
/* ---------- text tabs sent from Ultimate Guitar (you pick the tab; Fretwork keeps it for you) ---------- */
const TABIN={want:null};
const isTabText=t=>String(t||"").split(/\n/).filter(l=>(l.match(/-/g)||[]).length>=6&&/^\s*[A-Ga-g]?[#b]?\s*[|:]?\s*[-0-9]/.test(l)).length>=6;
function tabFor(x){const T=S.labTabs||{};return x&&T[songKey(x.title,x.artist)]||null;}
function ugOpen(q){if(NATIVE&&NATIVE.openUg){try{NATIVE.openUg(q);return;}catch(e){}}
  window.open("https://www.ultimate-guitar.com/search.php?search_type=title&value="+encodeURIComponent(q),"_blank","noopener");toast("Open the tab, copy it, and paste it under Other ways to add a tab.",5000);}
window.fretworkTabIn=async json=>{let o={};try{o=JSON.parse(json);}catch(e){return;}
  let text=String(o.text||"").replace(/\[\/?(tab|ch)\]/g,"").replace(/\r/g,"");const want=TABIN.want;TABIN.want=null;
  const title=String(o.title||(want&&want.title)||"").trim(),artist=String(o.artist||(want&&want.artist)||"").trim();
  if(o.tuning&&!/tuning\s*[:=]/i.test(text))text="Tuning: "+o.tuning+"\n"+text;if(+o.capo&&!/capo/i.test(text))text="Capo "+o.capo+"\n"+text;
  const tabby=isTabText(text);
  /* keep it for the lab: a lab tab of this song gets rewritten with the tab's frets */
  if(tabby&&title){S.labTabs=S.labTabs||{};S.labTabs[songKey(title,artist)]=text.slice(0,60000);const ks=Object.keys(S.labTabs);if(ks.length>40)delete S.labTabs[ks[0]];save();}
  const job=(S.labJobs||[]).find(j=>songKey(j.title,j.artist)===songKey(title,artist)&&j.via!=="relay"&&["ready","done"].includes(j.st));
  $("impTitle").value=[title,artist].filter(Boolean).join(" · ");$("impText").value=text;
  if(job&&tabby&&labOwn()){await labMergeTab(job,text);return;}
  if(doImport()){if(tabby&&title)toast(labOk()?"Tab saved. Tap Full tab and Fretwork will line it up with the real rhythm.":"Tab added.",4500);}
  if(FWS.sel&&squash(npClean(FWS.sel.title))===squash(npClean(title))){const mi=document.querySelector(".makeit");if(mi){const nm=makeItCard(FWS.sel.artist?npMainArtist(FWS.sel.artist):artist,npClean(FWS.sel.title),mi.classList.contains("small"));mi.replaceWith(nm);}}};
async function labMergeTab(j,text){try{toast("Lining the tab up with your recording of “"+j.title+"”…",3500);
    let sha;try{const cur=await gh("/contents/jobs/"+j.id+"/tab.txt");if(cur)sha=cur.sha;}catch(e){}
    await gh("/contents/jobs/"+j.id+"/tab.txt",{method:"PUT",body:Object.assign({message:"text tab "+j.id,content:b64txt(text)},sha?{sha}:{})});
    await gh("/contents/jobs/"+j.id+"/redo",{method:"PUT",body:{message:"redo "+j.id,content:b64txt(String(Date.now()))}});
    j.st="queued";j.at=Date.now();j.redo=1;j.redoAt=Date.now();j.fromTab=1;save();labJobsUI();labPollSoon();
    const sec=$("labSec");if(sec)setTimeout(()=>sec.scrollIntoView({behavior:"smooth",block:"center"}),300);}
  catch(e){toast("Couldn't send the tab to the lab: "+(e.message||e),5000);}}
/* ---------- one search box: find the exact song first (Apple, then Deezer), then its tabs ---------- */
const FWS={sel:null,run:0,list:[],more:false,artist:""};
function jsonp(url){return new Promise(res=>{const cb="__fwJ"+Date.now()+Math.floor(Math.random()*1e5);const sc=document.createElement("script");let fin=false;
  const done=v=>{if(fin)return;fin=true;try{delete window[cb];}catch(e){}sc.remove();res(v);};window[cb]=d=>done(d);sc.onerror=()=>done(null);setTimeout(()=>done(null),9000);sc.src=url+"&callback="+cb;document.head.appendChild(sc);});}
async function getJson(url,jp){let d=null;if(NATIVE){try{d=JSON.parse(await nativeFetch(url,false));}catch(e){}}
  if(!d){try{const r=await fetch(url);if(r.ok)d=await r.json();}catch(e){}}if(!d&&jp)d=await jsonp(jp);return d;}
const bigArt=u=>String(u||"").replace(/\/\d+x\d+(bb)?\./,"/600x600bb.");
async function songSearch(q){const t=encodeURIComponent(q.trim().replace(/\s+/g," "));const it="https://itunes.apple.com/search?term="+t+"&entity=song&limit=15";
  let d=await getJson(it,it);let out=(d&&d.results||[]).filter(r=>r.trackName).map(r=>({title:r.trackName,artist:r.artistName||"",album:r.collectionName||"",dur:(r.trackTimeMillis||0)/1000,img:bigArt(r.artworkUrl100),thumb:r.artworkUrl100||"",src:"Apple"}));
  if(!out.length){const dz="https://api.deezer.com/search?q="+t+"&limit=15";d=await getJson(dz,dz+"&output=jsonp");
    out=(d&&d.data||[]).map(r=>({title:r.title||"",artist:r.artist&&r.artist.name||"",album:r.album&&r.album.title||"",dur:r.duration||0,img:r.album&&(r.album.cover_xl||r.album.cover_big)||"",thumb:r.album&&r.album.cover_medium||"",src:"Deezer"})).filter(r=>r.title);}
  const seen=new Set();return out.filter(x=>{const k=songKey(x.title,x.artist);if(seen.has(k))return false;seen.add(k);return true;}).slice(0,10);}
/* the song being searched, with its length and album art when we know them */
function fwSong(ar,so){const s=FWS.sel;if(s&&squash(npClean(s.title))===squash(so))return s;return {title:so,artist:ar,album:"",dur:(NP.targetQ===squash(ar+so)&&NP.target)||(FWF&&FWF.dur)||0,img:""};}
async function fwQuery(){const q=$("fwQ").value.trim();const box=$("fwSongs");if(!q){$("fwQ").focus();return;}const run=++FWS.run;FWS.more=false;
  box.innerHTML='<div class="small muted">Looking up “'+esc(q)+'”…</div>';$("gpResults").innerHTML="";$("gpSearchBtn").disabled=true;
  let list=[];try{list=await songSearch(q);}catch(e){}if(run!==FWS.run)return;$("gpSearchBtn").disabled=false;FWS.list=list;FWS.artist="";
  if(!list.length){box.innerHTML="";const by=/^(.+?)\s+by\s+(.+)$/i.exec(q),dash=/^(.+?)\s+[-–]\s+(.+)$/.exec(q);let ar=q,so="";if(by){so=by[1];ar=by[2];}else if(dash){ar=dash[1];so=dash[2];}
    FWS.sel=so?{title:so,artist:ar,album:"",dur:0,img:""}:null;$("gpArtist").value=ar;$("gpSong").value=so;updFind();fwSearch();return;}
  /* just an artist's name? show their songs to pick from, and every tab by them */
  if(squash(q)===squash(npMainArtist(list[0].artist))){FWS.artist=npMainArtist(list[0].artist);FWS.sel=null;fwSongsUI();$("gpArtist").value=FWS.artist;$("gpSong").value="";updFind();fwSearch();return;}
  fwSongsUI();fwSelect(list[0]);}
function fwSongsUI(){const box=$("fwSongs");box.innerHTML="";const L=FWS.list;if(!L.length)return;
  const h=document.createElement("div");h.className="small muted";h.textContent=FWS.artist?"Songs by "+FWS.artist+". Pick one, or see every tab below.":L.length>1?"Not this one? Pick the right song.":"";if(h.textContent)box.appendChild(h);
  const show=FWS.artist||FWS.more?L:L.slice(0,1).concat(L.slice(1).filter(x=>x===FWS.sel));
  show.forEach(x=>{const r=document.createElement("button");r.type="button";r.className="srow song"+(x===FWS.sel?" sel":"");
    r.innerHTML=(x.thumb||x.img?'<img class="npimg" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'" src="'+esc(x.thumb||x.img)+'">':'<div class="ic">'+TAB_IC+'</div>')+'<div><div class="t">'+esc(x.title)+'</div><div class="m">'+esc([x.artist,x.album,fmtDur(x.dur)].filter(Boolean).join(" · "))+'</div></div>'+(x===FWS.sel?'<span class="selmark">✓</span>':'<span class="muted">›</span>');
    r.addEventListener("click",()=>{if(x===FWS.sel)return;FWS.artist="";fwSelect(x);});box.appendChild(r);});
  if(!FWS.artist&&L.length>1&&!FWS.more){const m=document.createElement("button");m.type="button";m.className="chip";m.textContent="Other songs ("+(L.length-1)+")";m.addEventListener("click",()=>{FWS.more=true;fwSongsUI();});box.appendChild(m);}}
function fwSelect(x){FWS.sel=x;FWS.more=false;fwSongsUI();const a=npMainArtist(x.artist),so=npClean(x.title)||x.title;$("gpArtist").value=a;$("gpSong").value=so;
  NP.target=x.dur||0;NP.targetQ=squash(a+so);NP.targetKey=songKey(x.title,x.artist);updFind();fwSearch();}
/* ---------- Make a tab from YouTube: Fretwork finds the studio version, plays it in a Chrome panel and records just its sound ---------- */
const ytCan=()=>!!(NATIVE&&NATIVE.ytRecord);
const YTC={};
async function ytCheck(id,s){const u="https://www.youtube.com/oembed?format=json&url="+encodeURIComponent("https://www.youtube.com/watch?v="+id);let d=null;try{d=await getJson(u);}catch(e){}
  if(!d||!d.title)return "";const t=squash(d.title),want=squash(npClean(s.title));return want&&t.includes(want.slice(0,Math.max(4,Math.min(want.length,14))))?d.title:"";}
function ytFind(s){const k=songKey(s.title,s.artist);if(YTC[k])return YTC[k];
  YTC[k]=(async()=>{const c=S.ytc&&S.ytc[k];if(c&&Date.now()-c.at<90*864e5)return c;if(!aiOn("ytfind"))return null;let hit=null;
    try{const j=await gem("ytfind",[{text:'Find the YouTube video of the original studio recording of "'+s.title+'" by "'+s.artist+'"'+(s.album?' (from the album "'+s.album+'")':'')+(s.dur?', about '+fmtDur(s.dur)+' long':'')+'. Best is the official audio upload: the artist\'s "- Topic" channel ("Provided to YouTube") or an "Official Audio" video. Avoid live versions, covers, karaoke, and music videos with extra scenes or a long intro. Reply with ONLY this JSON: {"video_id":"the 11-character video id","title":"the video title","channel":"the channel name"}'}],{json:true,max:200,temp:.1,timeout:20000});
      const m=String(j.video_id||"").match(/[A-Za-z0-9_-]{11}/);if(m){const t=await ytCheck(m[0],s);if(t)hit={id:m[0],title:t,at:Date.now()};}}catch(e){}
    if(hit){S.ytc=S.ytc||{};S.ytc[k]=hit;const ks=Object.keys(S.ytc);if(ks.length>200)delete S.ytc[ks[0]];save();}else delete YTC[k];return hit;})();
  return YTC[k];}
const ytUrl=(hit,s)=>hit?"https://m.youtube.com/watch?v="+hit.id:"https://m.youtube.com/results?search_query="+encodeURIComponent((npMainArtist(s.artist)+" "+npClean(s.title)).trim()+" official audio");
const YTR={on:false,s:null,url:"",poll:0,handling:false,seen:false};
async function ytMake(s){if(YTR.on){ytBar();return;}if(!labOk()){openLabSetup();return;}
  toast("Getting the song ready…",1800);const hit=await Promise.race([ytFind(s).catch(()=>null),sleep(6000).then(()=>null)]);
  const L=S.npLast,sp=x=>x&&/spotify/i.test(x.app||"");const resume=sp(NP.cur)||(sp(L)&&Date.now()-(L.at||0)<12*3600e3);
  YTR.url=ytUrl(hit,s);let r="bad";try{r=NATIVE.ytRecord(JSON.stringify({url:YTR.url,dur:Math.round((s.dur||0)*1000),title:s.title,resume}));}catch(e){}
  if(r){toast(r==="old"?"Recording from YouTube needs Android 10 or newer. Use Other ways to add a tab instead.":r==="busy"?"Already recording a song.":"Couldn't start the recording.",4500);return;}
  YTR.on=true;YTR.s=s;YTR.seen=false;S.ytPending={s,url:YTR.url,at:Date.now()};save();ytBar();
  if(!hit)setTimeout(()=>{if(YTR.on)toast("Tap the studio version of the song in YouTube. Fretwork records once it plays.",5000);},1500);}
function ytBar(){let b=$("ytBar");if(!b){b=document.createElement("div");b.id="ytBar";b.className="ytbar";b.setAttribute("role","status");
    b.innerHTML='<div class="ytart"></div><div class="ytmid"><b class="ytt"></b><span class="yts"></span><div class="ytlvl"><i></i></div></div><div class="ytbtns"><button class="btn small" id="ytStop">Stop &amp; send</button><button class="chip" id="ytOpen">Show video</button><button class="chip" id="ytCancel">Cancel</button></div>';
    document.body.appendChild(b);$("ytStop").addEventListener("click",()=>{try{NATIVE.recStop(false);}catch(e){}b.querySelector(".yts").textContent="Saving…";});
    $("ytCancel").addEventListener("click",()=>{try{NATIVE.recStop(true);}catch(e){}YTR.on=false;S.ytPending=null;save();ytBarHide();toast("Recording cancelled",1800);});
    $("ytOpen").addEventListener("click",()=>{try{NATIVE.openPanelUrl(YTR.url||(S.ytPending&&S.ytPending.url)||"");}catch(e){}});}
  const s=YTR.s||{};b.hidden=false;document.body.classList.add("ytrec");b.querySelector(".ytt").textContent="Recording “"+(s.title||"the song")+"”";b.querySelector(".ytart").innerHTML=s.img||s.thumb?'<img alt="" src="'+esc(s.thumb||s.img)+'">':"";
  clearInterval(YTR.poll);YTR.poll=setInterval(ytTick,500);ytTick();}
function ytBarHide(){clearInterval(YTR.poll);YTR.poll=0;document.body.classList.remove("ytrec");const b=$("ytBar");if(b)b.hidden=true;}
function ytTick(){const b=$("ytBar");if(!b||!YTR.on)return;let st={};try{st=JSON.parse(NATIVE.recStatus()||"{}");}catch(e){}const s=YTR.s||{};
  if(st.state==="rec"||st.state==="save")YTR.seen=true;
  const tot=s.dur?" / "+fmtDur(s.dur):"";const txt=st.state==="save"?"Saving the song…":st.state==="rec"?(st.note==="muted"?"No sound: the video is muted. Tap Show video, then its speaker icon · ":st.note==="song"?"Recording the song · ":st.note==="sound"?"Hearing sound · ":"Waiting for the video to play · ")+fmtDur((st.ms||0)/1000)+tot:YTR.seen?"Finishing…":"Tap Share screen (or Start now) to begin";
  b.querySelector(".yts").textContent=txt;b.querySelector(".ytlvl i").style.width=Math.min(100,Math.round(Math.sqrt(st.level||0)*260))+"%";
  $("ytStop").hidden=st.state!=="rec";$("ytOpen").hidden=st.state!=="rec"||document.visibilityState!=="visible";
  if(YTR.seen&&st.state==="idle"&&!YTR.handling)setTimeout(()=>window.fretworkRecDone(),300);}
window.fretworkRecDone=async()=>{if(!NATIVE||YTR.handling)return;let r=null;try{r=JSON.parse(NATIVE.recResult()||"null");}catch(e){}
  const P=S.ytPending;const s=YTR.s||(P&&P.s)||null;if(!r){let st={};try{st=JSON.parse(NATIVE.recStatus()||"{}");}catch(e){}if(st.state==="idle"&&YTR.seen){YTR.on=false;ytBarHide();}return;}
  YTR.handling=true;YTR.on=false;ytBarHide();
  try{try{NATIVE.recClear();}catch(e){}S.ytPending=null;save();
    if(!r.ok){let tr="";try{tr=NATIVE.recTrace?NATIVE.recTrace():"";}catch(e){}labReport("recording","error: "+r.err+"\n"+navigator.userAgent+"\n"+tr);const m={denied:"Android needs your OK to record. Tap Full tab again and choose Share screen.",mic:"Android counts recording the phone's own sound as using the mic, so Fretwork needs that permission. Tap Full tab again and allow it.",silent:"Fretwork couldn't hear YouTube. If the video opened in the YouTube app instead of the panel, try again. Or use Other ways to add a tab."}[r.err]||r.err||"The recording didn't work.";toast(m,7000);return;}
    const res=await fetch("/__rec/latest.m4a?t="+(r.at||Date.now()),{cache:"no-store"});if(!res.ok)throw new Error("the recording wasn't saved");const blob=await res.blob();if(blob.size<20000)throw new Error("the recording came out empty");
    LAB.blob=new Blob([blob],{type:"audio/mp4"});LAB.ext="m4a";LAB.name="YouTube recording · "+fmtDur((r.ms||0)/1000);LAB.img=s&&(s.img||s.thumb)||"";
    if(s){$("labTitle").value=npClean(s.title)||s.title;$("labArtist").value=npMainArtist(s.artist||"");}
    if(s&&s.dur&&r.ms&&Math.abs(r.ms/1000-s.dur)>Math.max(20,s.dur*.15))toast("Heads up: the recording is "+fmtDur(r.ms/1000)+" but the song is "+fmtDur(s.dur)+". It may be a different version.",5000);
    await labSend();}
  catch(e){toast("Couldn't send the recording: "+(e.message||e),5000);}
  finally{YTR.handling=false;}};
/* crash and recording reports go to the private lab repo, so they can be read and fixed */
async function labReport(kind,text){if(!text)return false;try{if(labOwn()){const ts=new Date().toISOString().replace(/[:.]/g,"-");await gh("/contents/reports/"+ts+"-"+kind+".txt",{method:"PUT",body:{message:kind+" report",content:b64txt(text)}});return true;}}catch(e){}return false;}
function crashSheet(text,sent){let d=$("crashBox");if(!d){d=document.createElement("div");d.id="crashBox";d.className="crashbox";document.body.appendChild(d);}
  d.innerHTML='<div class="crashin"><b>Fretwork closed unexpectedly</b><div class="small muted">'+(sent?"The report went to your lab, so it can be fixed. You don't need to do anything.":"Copy this report and send it so it can be fixed.")+'</div><textarea class="field mono" id="crashTxt" readonly></textarea><div class="row"><button class="btn small" id="crashCopy">Copy report</button><button class="btn small ghost" id="crashClose">Close</button></div></div>';
  $("crashTxt").value=text;$("crashClose").addEventListener("click",()=>d.remove());
  $("crashCopy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(text);toast("Copied",1500);}catch(e){const t=$("crashTxt");t.focus();t.select();toast("Selected. Tap Copy.",2000);}});}
/* the recording diary from the last try: send it once if it never reached the end */
setTimeout(async()=>{if(!NATIVE||!NATIVE.recTrace)return;let tr="";try{tr=NATIVE.recTrace();}catch(e){}if(!tr||/finish \{"ok":true/.test(tr))return;
  const h=tr.length+":"+tr.slice(0,40);if(S.traceSent===h)return;let st="";try{st=NATIVE.recStatus();}catch(e){}if(/"rec"|"save"/.test(st))return;
  if(await labReport("unfinished",navigator.userAgent+"\nstatus "+st+"\n"+tr)){S.traceSent=h;save();toast("Sent the recording report so it can be fixed.",3000);}},4000);
setTimeout(async()=>{if(!NATIVE||!NATIVE.lastCrash)return;let c="";try{c=NATIVE.lastCrash();}catch(e){}if(!c)return;const sent=await labReport("crash",c);crashSheet(c,sent);},2500);
function openLabSetup(){openProfile();setTimeout(()=>{const c=$("labCard");if(c){c.scrollIntoView({behavior:"smooth",block:"center"});c.classList.add("flash");setTimeout(()=>c.classList.remove("flash"),1600);}},350);}
/* a screen recording or other video: pull out just the sound, so it's small enough to send */
async function videoToWav(f){const buf=await f.arrayBuffer();const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;const probe=new OAC(2,1,22050);
  const ab=await new Promise((res,rej)=>{const p=probe.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej);});const ch=ab.duration>420?1:Math.min(2,ab.numberOfChannels);
  const n=ab.length,sr=ab.sampleRate;const out=new DataView(new ArrayBuffer(44+n*ch*2));const w=(o,str)=>{for(let i=0;i<str.length;i++)out.setUint8(o+i,str.charCodeAt(i));};
  w(0,"RIFF");out.setUint32(4,36+n*ch*2,true);w(8,"WAVE");w(12,"fmt ");out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,ch,true);out.setUint32(24,sr,true);out.setUint32(28,sr*ch*2,true);out.setUint16(32,ch*2,true);out.setUint16(34,16,true);w(36,"data");out.setUint32(40,n*ch*2,true);
  const L=ab.getChannelData(0),R=ab.numberOfChannels>1?ab.getChannelData(1):L;let o=44;
  for(let i=0;i<n;i++){if(ch===1){const v=Math.max(-1,Math.min(1,(L[i]+R[i])/2));out.setInt16(o,v*32767,true);o+=2;}else{out.setInt16(o,Math.max(-1,Math.min(1,L[i]))*32767,true);out.setInt16(o+2,Math.max(-1,Math.min(1,R[i]))*32767,true);o+=4;}}
  return new Blob([out.buffer],{type:"audio/wav"});}
async function fwSearch(){const ar=$("gpArtist").value.trim(),so=npClean($("gpSong").value.trim())||$("gpSong").value.trim();const box=$("gpResults");
  if(!ar){box.innerHTML='<div class="small muted">Type an artist name first.</div>';$("gpArtist").focus();return;}
  gpAbort();const run=++msRun;box.innerHTML="";const t0=Date.now();FWF=null;
  const head=document.createElement("div");head.className="small muted";box.appendChild(head);
  const factsP=so&&typeof aiOn==="function"&&aiOn("facts")?aiFacts(ar,so).catch(()=>null):Promise.resolve(null);
  factsP.then(f=>{if(f&&run===msRun){FWF=f;box.insertBefore(factsCard(f),head.nextSibling);}});
  const secs=SOURCES.map(src=>{const s=document.createElement("div");s.className="mssec";s.innerHTML='<div class="mshead"><b>'+esc(src.name)+'</b><span class="muted small">Searching…</span></div><div class="slist"></div>';box.appendChild(s);return {src,el:s,n:0,done:false};});
  const links=document.createElement("div");links.className="small muted";const q=encodeURIComponent((ar+" "+so).trim());
  links.innerHTML='Not there? Look on <a target="_blank" rel="noopener" href="https://www.ultimate-guitar.com/search.php?search_type=title&value='+q+'&type=500">Ultimate Guitar</a> (free account needed for Guitar Pro files), <a target="_blank" rel="noopener" href="https://www.songsterr.com/?pattern='+q+'">Songsterr</a> or <a target="_blank" rel="noopener" href="https://www.911tabs.com/search.php?search='+q+'&type=guitar_pro">911tabs</a>, then share the file to Fretwork.';
  box.appendChild(links);
  const tick=setInterval(()=>{if(run!==msRun){clearInterval(tick);return;}const left=secs.filter(s=>!s.done).length;head.textContent=left?"Searching "+SOURCES.length+" sites… "+Math.round((Date.now()-t0)/1000)+"s":"";},500);
  $("gpSearchBtn").disabled=true;
  await Promise.all(secs.map(async S0=>{let list=[];let err=false;try{list=await S0.src.find(ar,so);}catch(e){err=true;}if(run!==msRun)return;
    if(so)list=songFilter(list.map(r=>Object.assign(r,{name:r.title,song:r.title})),so);S0.done=true;S0.n=list.length;
    const st=S0.el.querySelector(".mshead span"),ul=S0.el.querySelector(".slist");
    st.textContent=err?"Couldn't reach it":list.length?list.length+" found":"Not found";if(!list.length)S0.el.classList.add("empty");
    list.slice(0,so?12:40).forEach(r=>ul.appendChild(msRow(r,S0.src)));}));
  if(run!==msRun)return;
  {const f=await Promise.race([factsP,sleep(7000).then(()=>null)]);if(run!==msRun)return;
    if(f&&so){const seen=new Set([...box.querySelectorAll(".srow")].map(x=>x._r&&x._r.page).filter(Boolean));const exact=[...box.querySelectorAll(".srow .t")].some(t=>squash(t.textContent)===squash(so));
      const titles=[...new Set([f.title,...f.alt].filter(x=>x&&squash(x)!==squash(so)))];const artists=[...new Set([f.artist,...f.altA].filter(x=>x&&squash(x)!==squash(ar)))];
      if(!exact&&(titles.length||artists.length)){head.textContent="Trying other names for the song…";
        await Promise.all(secs.map(async S0=>{const tries=[];artists.forEach(a2=>tries.push([a2,so]));(artists.length?artists:[ar]).concat([ar]).forEach(a2=>titles.forEach(t2=>tries.push([a2,t2])));
          for(const [a2,t2] of tries.slice(0,4)){let list=[];try{list=await S0.src.find(a2,t2);}catch(e){continue;}if(run!==msRun)return;
            list=songFilter(list.map(r=>Object.assign(r,{name:r.title,song:r.title})),t2).filter(r=>!seen.has(r.page));list.forEach(r=>seen.add(r.page));
            const ul=S0.el.querySelector(".slist");list.slice(0,6).forEach(r=>{ul.appendChild(msRow(r,S0.src));S0.n++;});if(list.length){S0.el.classList.remove("empty");S0.el.querySelector(".mshead span").textContent=S0.n+" found";}}}));}}}
  if(run!==msRun)return;clearInterval(tick);$("gpSearchBtn").disabled=false;
  /* best matches first: sites with exact title hits move up */
  const sq=squash(so);secs.sort((a,b)=>{const ex=s=>so&&[...s.el.querySelectorAll(".srow .t")].some(t=>squash(t.textContent)===sq)?1:0;return (ex(b)-ex(a))||(b.n-a.n);}).forEach(s=>box.insertBefore(s.el,links));
  if(so){const rows=[...box.querySelectorAll(".srow")].filter(x=>x._r);rows.sort((a,b)=>matchScore(b._r.title,so,null,0)-matchScore(a._r.title,so,null,0));const top=rows.slice(0,10);
    if(top.length){head.textContent="Checking which version fits best…";const target=(NP.target&&NP.targetQ===squash(ar+so)?NP.target:0)||(FWF&&FWF.dur)||0;
      await Promise.all(top.map(async row=>{try{const u8=await row._r.get();const info=await tabInfo(u8);row._r.info=info;if(info){row.querySelector(".m").textContent=(row._r.artist||"")+" · "+row._src.name+" · "+infoText(info);row._score=matchScore(row._r.title,so,info,target);}}catch(e){}}));
      if(run!==msRun)return;const best=top.filter(r=>r._score!=null).sort((a,b)=>b._score-a._score)[0];
      if(best){const bs=document.createElement("div");bs.className="mssec best";bs.innerHTML='<div class="mshead"><b>Best match</b><span class="muted small">'+(target?"Closest to the recording":"Most complete version")+'</span></div><div class="slist"></div>';bs.querySelector(".slist").appendChild(best);box.insertBefore(bs,head.nextSibling);}}}
  const total=secs.reduce((a,s)=>a+s.n,0);head.textContent=total?total+" match"+(total>1?"es":"")+" across "+secs.filter(s=>s.n).length+" site"+(secs.filter(s=>s.n).length>1?"s":"")+". Tap Get to add one.":(so?"No tab of this song on the free sites yet.":"Nothing found. Check the spelling of the artist's name.");
  if(so){const exact=[...box.querySelectorAll(".srow .t")].some(t=>squash(t.textContent)===squash(so));if(!total||!exact)box.insertBefore(makeItCard(ar,so,!!total),head.nextSibling);}}

$("impBtn").addEventListener("click",()=>doImport());
function doImport(){const text=$("impText").value;const title=$("impTitle").value.trim()||[$("gpSong").value.trim(),$("gpArtist").value.trim()].filter(Boolean).join(" · ")||"Untitled tab";const msg=$("impMsg");msg.classList.remove("good");
  if(!text.trim()){msg.textContent="Paste a tab or chord sheet into the box first.";return false;}
  const p=T.parseTab(text);const chords=T.parseChordSheet(text);const det=T.detectTuning(text,p.labels);const rh=T.tabRhythm(p,text);const parts=[];let tabId=null;
  if(p.events.length>=3){tabId="t"+Date.now();S.tabs.push({id:tabId,title,text,tuning:det.tuning,capo:det.capo,bpm:rh.bpmFound?rh.bpm:null});parts.push(p.events.length+" notes");}
  if(chords.length>=2){const id="p"+Date.now();S.progs.push({id,name:title,chords:chords.slice(0,96),bpc:4,bpm:rh.bpmFound?rh.bpm:80,tuning:det.tuning,capo:det.capo});parts.push(chords.length+" chords for play-along");}
  if(!parts.length){msg.textContent="Couldn't find tab lines or chords. A tab needs six lines that start like e|--- and B|---. Chord sheets need chord names on their own lines.";return false;}
  save();msg.classList.add("good");msg.textContent="Added "+esc(title)+": "+parts.join(" and ")+". Tuning: "+det.name+(det.capo?", capo "+det.capo:"")+".";$("impText").value="";$("impTitle").value="";renderSongLists();
  if(tabId)openSong(tabId);return true;}
const PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";let pdfLoad=null;
function loadPdfJs(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);if(pdfLoad)return pdfLoad;
  pdfLoad=new Promise((res,rej)=>{const sc=document.createElement("script");sc.src=PDFJS;
    sc.onload=()=>{if(!window.pdfjsLib){pdfLoad=null;rej(new Error("The PDF reader didn't start."));return;}window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS.replace("pdf.min.js","pdf.worker.min.js");res(window.pdfjsLib);};
    sc.onerror=()=>{pdfLoad=null;rej(new Error("Couldn't download the PDF reader. Connect to the internet and try again."));};document.head.appendChild(sc);});return pdfLoad;}
async function pdfToText(buf){const lib=await loadPdfJs();const doc=await lib.getDocument({data:new Uint8Array(buf)}).promise;const pages=[];
  for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const tc=await pg.getTextContent();pages.push(tc.items.filter(it=>"str" in it).map(it=>({str:it.str,x:it.transform[4],y:it.transform[5],w:it.width,h:it.height||Math.abs(it.transform[3])})));}
  return T.pdfItemsToText(pages);}
function niceTitle(name){return String(name||"").replace(/\.[^.]+$/,"").replace(/[_]+/g," ").replace(/\s*\(\d+\)$/,"").trim();}
async function inflateRaw(u8){if(typeof DecompressionStream==="undefined")throw new Error("Your browser is too old to open .gp files. Update Chrome and try again.");
  const st=new Blob([u8]).stream().pipeThrough(new DecompressionStream("deflate-raw"));return new Uint8Array(await new Response(st).arrayBuffer());}
function looksGp(u8,name){if(/\.(gp|gp3|gp4|gp5|gpx)$/i.test(name||""))return true;const h=String.fromCharCode.apply(null,Array.from(u8.subarray(0,31)));
  return /^.?(FICHIER GUITAR PRO|CLIPBOARD G)/.test(h)||h.startsWith("BCFZ")||h.startsWith("BCFS")||(u8[0]===0x50&&u8[1]===0x4b&&/\.gp$/i.test(name||""));}
async function importGp(u8,name){const msg=$("impMsg");const song=await GP.parseSong(u8,inflateRaw);const fw=GP.toFretwork(song);
  if(!fw.tracks.length){msg.textContent="This Guitar Pro file has no 6-string guitar tracks with notes. Bass, drum and 7-string tracks aren't supported yet.";return;}
  const title=(fw.title||niceTitle(name)||"Guitar Pro song")+(fw.artist?" · "+fw.artist:"");
  const ti=pickTrack(fw.tracks);
  const id="g"+Date.now();S.tabs.push({id,title,kind:"gp",gp:fw,ti,tiPicked:1});save();renderSongLists();
  msg.classList.add("good");msg.textContent="Added "+title+": "+fw.tracks.length+" guitar track"+(fw.tracks.length>1?"s":"")+" with exact rhythm"+(fw.skipped?" ("+fw.skipped+" other tracks skipped)":"")+".";openSong(id);}
async function importBlob(blob,name){const msg=$("impMsg");msg.classList.remove("good");closeAllScreens();show("songs");setTimeout(()=>$("importSec").scrollIntoView({behavior:"smooth"}),50);msg.textContent="Reading "+(name||"file")+"…";
  try{let text;const isPdf=/pdf/i.test(blob.type||"")||/\.pdf$/i.test(name||"");
    if(!isPdf){const u8=new Uint8Array(await blob.arrayBuffer());if(looksGp(u8,name)){await importGp(u8,name);return;}}
    if(isPdf){text=await pdfToText(await blob.arrayBuffer());if(!text.replace(/\s/g,"").length){msg.textContent="This PDF has no readable text. It's probably notation drawn as a picture, like an Official or Pro tab. Try the regular Tab version.";return;}}
    else text=await blob.text();
    $("impText").value=text;if(!$("impTitle").value.trim())$("impTitle").value=niceTitle(name);
    if(!doImport())msg.textContent="Read the file, but couldn't find tab lines or chords in it. The text is in the box so you can check it, then tap Add pasted tab.";}
  catch(e){msg.textContent=(e&&e.message)?e.message:"Couldn't read that file.";}}
$("impFile").addEventListener("change",e=>{const f=e.target.files&&e.target.files[0];if(f)importBlob(f,f.name);e.target.value="";});
/* The Android app hands over files you open or share to it, and songs downloaded from GProTab inside it. */
window.fretworkOpenFile=(name,b64)=>{try{const bin=atob(b64);const u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);importBlob(new Blob([u8]),name||"file");}catch(e){}};
window.fretworkOpenText=(t)=>{const gl=gpDownloadUrl(t);if(gl){gpGetSong(gl.artist,gl.song,gl.song.replace(/-/g," "),gl.artist.replace(/-/g," "),null);return;}show("songs");$("impText").value=t;if(!doImport())$("impMsg").textContent="Couldn't find tab lines or chords in what you shared.";};
async function checkShared(){if(!/[?&]shared=1/.test(location.search)||!("caches" in window))return;try{history.replaceState(null,"",location.pathname);}catch(e){}
  try{const c=await caches.open("fretwork-share");const fr=await c.match("./shared-file");const tr=await c.match("./shared-text");await c.delete("./shared-file");await c.delete("./shared-text");
    if(fr){await importBlob(await fr.blob(),decodeURIComponent(fr.headers.get("x-name")||"shared file"));return;}
    if(tr){const d=await tr.json();const txt=((d.text||"")+"").trim();show("songs");
      const gl=gpDownloadUrl(txt+" "+(d.url||""));if(gl){gpGetSong(gl.artist,gl.song,gl.song.replace(/-/g," "),gl.artist.replace(/-/g," "),null);return;}
      if(/^https?:\/\/\S+$/.test(txt)){$("impMsg").textContent="That was a link, not the tab itself. Download the tab's file and share that instead.";return;}
      if(txt){$("impText").value=txt;$("impTitle").value=(d.title||"").trim();if(!doImport())$("impMsg").textContent="Couldn't find tab lines or chords in what you shared.";}}}catch(e){}}

/* ================= song master ================= */
const CW=14,TPAD=40,TROW=22,TTOP=26;
const TP={tab:null,parsed:null,rh:null,tun:STD.slice(),capo:0,bpm:90,speed:1,playing:false,mode:null,t0:0,next:0,timer:null,pos:0,loop:false,guide:true,hits:0,done:0,wi:0,gate:makeGate(),hold:0,jumpAt:0,raf:0,els:[],cur:-1,evBeat:[],evCol:[],cpb:4};
const SPEEDS=[.5,.75,1,1.25];
const spb=()=>60/(TP.bpm*TP.speed);
const curBeat=()=>TP.playing&&ctx?(ctx.currentTime-TP.t0)/spb():TP.pos;
const tvLag=()=>REC.on?0:S.tv?(S.tvLag==null?.2:S.tvLag/1000):0;
const visBeat=()=>TP.playing&&ctx?(ctx.currentTime+tvLag()-TP.t0)/spb():TP.pos;
function guideVol(){return Math.max(0,Math.min(1,+$("tpVol").value/100));}
function fmtT(beats){const s=Math.max(0,beats*60/(TP.bpm*TP.speed));return Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");}
function openSong(id){selectTab(id);openScreen("s-song");const t=S.tabs.find(x=>x.id===id);if(t&&t.lab)labAttach(t);}
const GPCPB=7;
function selectTab(id){if(typeof REC!=="undefined"&&REC.on)recStop();if(typeof labDetach==="function")labDetach();tpStop();setTimeout(()=>{if(typeof ytShow==="function"&&!$("s-song").hidden)ytShow(TP.tab);},60);TP.secA=TP.secB=null;if($("tpSecChip"))$("tpSecChip").hidden=true;const t=allTabs().find(x=>x.id===id)||BUILTIN[0];TP.tab=t;
  if(t.kind==="gp"){const tr=t.gp.tracks[t.ti||0]||t.gp.tracks[0];
    const events=tr.ev.map((a,ei)=>{const fxr=tr.fx&&tr.fx[ei];const notes=[];for(let k=2;k<a.length;k+=2)notes.push({s:a[k],fret:a[k+1],row:5-a[k],m:0,fx:fxr?fxr[a[k]]||null:null});notes.sort((x,y)=>x.row-y.row);return {beat:a[0],dur:a[1],t:a[0]*GPCPB,notes};});
    TP.parsed={events,length:Math.ceil(tr.total*GPCPB)+6,blocks:1,labels:null,segs:tr.bars.map((b,i)=>({a:b*GPCPB,b:(i+1<tr.bars.length?tr.bars[i+1]:tr.total)*GPCPB}))};
    TP.rh={bpm:tr.bpm,bpmFound:true,bpb:tr.bpb,total:tr.total,exact:true};TP.barBeats=tr.bars;TP.secs=tr.secs||null;TP.lyr=tr.lyr||null;
    TP.tun=(Array.isArray(t.tuning)&&t.tuning.length===6)?t.tuning.slice():tr.tuning.slice();TP.capo=Number.isFinite(t.capo)?t.capo:(tr.capo||0);}
  else{TP.parsed=T.parseTab(t.text);TP.rh=T.tabRhythm(TP.parsed,t.text);TP.barBeats=null;TP.secs=null;TP.lyr=null;
    const det=T.detectTuning(t.text,TP.parsed.labels);TP.tun=(Array.isArray(t.tuning)&&t.tuning.length===6)?t.tuning.slice():(det.tuning||STD.slice());TP.capo=Number.isFinite(t.capo)?t.capo:(det.capo||0);}
  const trSel=$("tpTrack");trSel.innerHTML="";$("tpTrackWrap").hidden=t.kind!=="gp";
  if(t.kind==="gp")t.gp.tracks.forEach((tr,i)=>{const o=new Option((tr.name||"Track "+(i+1))+" · "+tr.ev.length+" notes",String(i));if(i===(t.ti||0))o.selected=true;trSel.add(o);});
  TP.bpm=Number.isFinite(t.bpm)&&t.bpm>0?t.bpm:TP.rh.bpm;TP.pos=0;TP.wi=0;TP.cur=-1;
  TP.full=TP.parsed.events;TP.parsed.events=simplifyEvents(TP.full,diffLevel());
  applyTabPitch();$("tpTitle").textContent=t.title;$("tpDel").hidden=!!t.builtin;buildSheet();renderTabTune();nkPrep();diffUI();
  $("tpSeek").max=String(TP.rh.total);$("tpSeek").value="0";$("tpTimeB").textContent=fmtT(TP.rh.total);$("tpTimeA").textContent="0:00";
  $("tpBpm").value=String(TP.bpm);$("tpBpmOut").textContent=TP.bpm+" BPM";
  $("tpRhythmNote").textContent=TP.rh.exact?"Exact rhythm and tempo changes from the Guitar Pro file. Tempo here sets the starting speed.":TP.rh.bpmFound?"Tempo read from the tab.":"No tempo in this tab, so it starts at 90 BPM. Set it to match the song.";
  $("tpStatus").classList.remove("good");$("tpStatus").textContent=TP.parsed.events.length?TP.parsed.events.length+" notes · "+(TP.barBeats?TP.barBeats.length:Math.round(TP.rh.total/TP.rh.bpb))+" bars · "+TP.bpm+" BPM"+(TP.rh.exact?" · exact rhythm":""):"No tab lines found in this one.";}
/* ---------- adaptive difficulty: songs start simple and fill in as you get better ---------- */
const DIFF_NAMES=["","Easy","Medium","Hard","Full song"];
const DIFF_INFO=["","One note every two beats, single notes only","One note per beat, up to two strings","Most notes, chords up to three strings","Every note as written"];
function simplifyEvents(full,lvl){if(lvl>=4||!full.length)return full;const win=lvl===1?2:lvl===2?1:.5,maxN=lvl===1?1:lvl===2?2:3;const out=[];let lastWin=-1;
  for(const e of full){const w=Math.floor(e.beat/win+1e-6);if(w===lastWin)continue;lastWin=w;
    const low=e.notes.slice().sort((a,b)=>a.s-b.s).slice(0,maxN);const keep=e.notes.filter(n=>low.includes(n));
    const nx=full.find(x=>x.beat>=(w+1)*win-1e-6);const dur=Math.max(e.dur,Math.min(win,(nx?nx.beat:e.beat+win)-e.beat));
    out.push(Object.assign({},e,{dur:lvl<=2?dur:e.dur,notes:keep.map(n=>Object.assign({},n)),hit:false,miss:false}));}
  return out;}
function diffLevel(){const t=TP.tab;if(!t)return 4;if(Number.isFinite(t.diff))return t.diff;return myLevel()===0&&!t.builtin?2:4;}
function diffApply(lvl,quiet){const t=TP.tab;if(!t||!TP.full)return;lvl=Math.max(1,Math.min(4,lvl));if(!t.builtin){t.diff=lvl;if(S.tabs.includes(t))save();}
  TP.parsed.events=simplifyEvents(TP.full,lvl);applyTabPitch();buildSheet();nkPrep();HW.prep=null;TP.cur=-1;TP.done=Math.max(0,idxAt(curBeat()-1e-6)+1);diffUI();
  if(!quiet)toast(DIFF_NAMES[lvl]+": "+DIFF_INFO[lvl],2200);}
function diffUI(){const c=$("tpDiffChip");if(!c)return;const l=diffLevel();c.textContent="Level: "+DIFF_NAMES[l];$("tpAdaptChip").setAttribute("aria-pressed",S.adapt===false?"false":"true");}
/* after each run with the mic on: add notes when you're nailing it, take some away when it's a struggle */
function diffAdapt(pct){if(S.adapt===false||!TP.tab||TP.done<10)return "";const l=diffLevel();
  if(pct>=85&&l<4){diffApply(l+1,true);return " You've got this level, so I added more notes: now "+DIFF_NAMES[l+1]+".";}
  if(pct<45&&l>1){diffApply(l-1,true);return " That was a lot, so I simplified it to "+DIFF_NAMES[l-1]+". Nail this, and the notes come back.";}
  return "";}
function tabStr(si){return strShort(si,TP.tun);}
function applyTabPitch(){(TP.full||[]).concat(TP.parsed.events).forEach(e=>e.notes.forEach(n=>{n.m=TP.tun[n.s]+n.fret+TP.capo;}));}
function renderTabTune(){const name=T.tuningName(TP.tun);const same=T.sameTuning(TP.tun,OPEN);
  $("nkBadge").textContent=name+(TP.capo?" · Capo "+TP.capo:"");
  $("tpTuneWarn").hidden=same;if(!same){$("tpTuneWarnTxt").textContent="This tab is in "+name+" ("+T.tuningNotes(TP.tun)+"). Your guitar is set to "+T.tuningName(OPEN)+".";$("tpTuneMatch").textContent="Tune my guitar to "+name;}
  const sel=$("tpTunSel");sel.innerHTML="";let found=false;
  T.TUN_PRESETS.forEach((q,i)=>{const o=new Option(q.name+" ("+q.notes+")","p"+i);if(T.sameTuning(q.tun,TP.tun)){o.selected=true;found=true;}sel.add(o);});
  if(!found){const o=new Option("As written: "+T.tuningNotes(TP.tun),"keep");o.selected=true;sel.add(o,0);}
  $("tpCapo").value=String(TP.capo);}
function saveTabProp(){if(TP.tab&&!TP.tab.builtin){const t=S.tabs.find(x=>x.id===TP.tab.id);if(t){t.tuning=TP.tun.slice();t.capo=TP.capo;t.bpm=TP.bpm;save();}}}
(function(){const c=$("tpCapo");for(let i=0;i<=12;i++)c.add(new Option(i?"Capo "+i:"No capo",String(i)));})();
$("tpTrack").addEventListener("change",e=>{const t=TP.tab;if(!t||t.kind!=="gp")return;const st=S.tabs.find(x=>x.id===t.id);if(st){st.ti=+e.target.value;st.tiPicked=1;delete st.tuning;delete st.capo;delete st.bpm;save();}closeSheet();selectTab(t.id);nkPrep();renderSongLists();});
$("tpTunSel").addEventListener("change",e=>{const v=e.target.value;if(v[0]==="p"){tpStop();TP.tun=T.TUN_PRESETS[+v.slice(1)].tun.slice();saveTabProp();applyTabPitch();buildSheet();renderTabTune();nkPrep();}});
$("tpCapo").addEventListener("change",e=>{tpStop();TP.capo=+e.target.value;saveTabProp();applyTabPitch();renderTabTune();});
$("tpBpm").addEventListener("input",e=>{const nb=+e.target.value;$("tpBpmOut").textContent=nb+" BPM";if(TP.playing){const b=curBeat();TP.bpm=nb;TP.t0=ctx.currentTime-b*spb();}else TP.bpm=nb;$("tpTimeB").textContent=fmtT(TP.rh.total);});
$("tpBpm").addEventListener("change",saveTabProp);
$("tpVol").addEventListener("input",e=>{$("tpVolOut").textContent=e.target.value+"%";});
$("tpTuneMatch").addEventListener("click",()=>{setTuning(TP.tun);closeAllScreens();show("tools");});
$("tpMore").addEventListener("click",()=>openSheet("optSheet"));
$("tpDel").addEventListener("click",()=>{if(!TP.tab||TP.tab.builtin)return;const b=$("tpDel");if(b.dataset.confirm!=="1"){b.dataset.confirm="1";b.textContent="Tap again to delete";setTimeout(()=>{b.dataset.confirm="";b.textContent="Delete this tab";},3000);return;}
  S.tabs=S.tabs.filter(t=>t.id!==TP.tab.id);save();b.dataset.confirm="";b.textContent="Delete this tab";closeSheet();closeScreen();renderSongLists();toast("Tab deleted.");});
// tab strip
function buildSheet(){const ev=TP.parsed.events;const len=Math.max(TP.parsed.length,10);const sh=$("tpSheet");sh.style.width=(TPAD+len*CW+400)+"px";let h="";
  for(let r=0;r<6;r++){const y=TTOP+r*TROW;h+='<div class="sl" style="top:'+y+'px;left:0;right:0"></div><div class="sn" style="top:'+y+'px">'+(r===0?NOTES[TP.tun[5]%12].toLowerCase():NOTES[TP.tun[5-r]%12])+'</div>';}
  (TP.parsed.segs||[]).forEach(s=>{h+='<div class="bar" style="left:'+(TPAD+s.a*CW-CW*.5)+'px"></div>';});
  ev.forEach((e,i)=>e.notes.forEach(n=>{h+='<div class="tn" data-e="'+i+'" style="left:'+(TPAD+e.t*CW)+'px;top:'+(TTOP+n.row*TROW)+'px">'+n.fret+'</div>';}));
  sh.innerHTML=h;TP.els=ev.map(()=>[]);sh.querySelectorAll(".tn").forEach(el=>TP.els[+el.dataset.e].push(el));
  TP.evBeat=ev.map(e=>e.beat);TP.evCol=ev.map(e=>e.t);
  const g=[];for(let i=1;i<ev.length;i++){const db=ev[i].beat-ev[i-1].beat;if(db>0)g.push((ev[i].t-ev[i-1].t)/db);}g.sort((a,b)=>a-b);TP.cpb=g.length?g[Math.floor(g.length/2)]:4;}
const evCls=(i,c,on)=>TP.els[i]&&TP.els[i].forEach(el=>el.classList.toggle(c,on));
function idxAt(beat){const b=TP.evBeat;let lo=0,hi=b.length-1,ans=-1;while(lo<=hi){const m=(lo+hi)>>1;if(b[m]<=beat+1e-6){ans=m;lo=m+1;}else hi=m-1;}return ans;}
function colAt(beat){const b=TP.evBeat,c=TP.evCol;if(!b.length)return 0;if(beat<=b[0])return c[0]-(b[0]-beat)*TP.cpb;const i=idxAt(beat);if(i>=b.length-1)return c[b.length-1]+(beat-b[b.length-1])*TP.cpb;
  const u=(beat-b[i])/(b[i+1]-b[i]);return c[i]+u*(c[i+1]-c[i]);}
function evText(e){return e.notes.map(n=>tabStr(n.s)+" string, fret "+n.fret).join(" + ");}
// playback
function setPlayIcons(){const on=TP.playing;$("tpPlayIc").innerHTML=on?ICON_PAUSE:ICON_PLAY;$("tpMiniPlay").innerHTML='<svg viewBox="0 0 24 24">'+(on?ICON_PAUSE:ICON_PLAY)+'</svg>';
  $("tpWaitChip").setAttribute("aria-pressed",TP.mode==="wait"?"true":"false");}
function tpSched(){const ev=TP.parsed.events,s=spb(),lag=tvLag();while(TP.next<ev.length){const e=ev[TP.next];const t=TP.t0+e.beat*s-lag;if(t>ctx.currentTime+.15)break;
  const gv=guideVol();if(TP.guide&&gv>0&&t>=ctx.currentTime-.02)e.notes.forEach((n,k)=>pluck(n.m,t+k*.014,(e.notes.length>2?.26:.46)*gv,Math.max(.15,e.dur*s*.95)));TP.next++;}}
function tpPlay(){const ev=TP.parsed.events;if(!ev.length){toast("This tab has no notes to play.");return;}if(TP.mode==="wait")tpStop();
  const c=ac();if(TP.pos>=TP.rh.total-.01)TP.pos=0;if(TP.secB!=null&&(TP.pos<TP.secA-1e-6||TP.pos>=TP.secB))TP.pos=TP.secA;const s=spb(),bpb=TP.rh.bpb;const now=c.currentTime+.12;
  for(let k=0;k<bpb;k++)click(now+k*s,k===0);TP.t0=now+bpb*s+tvLag()-TP.pos*s;TP.next=Math.max(0,idxAt(TP.pos-1e-6)+1);if(TP.evBeat[TP.next-1]!==undefined&&TP.evBeat[TP.next-1]>=TP.pos-1e-6)TP.next--;
  TP.done=TP.next;TP.hits=0;for(let i=TP.next;i<ev.length;i++){ev[i].hit=false;ev[i].miss=false;evCls(i,"hit",false);evCls(i,"miss",false);}
  TP.playing=true;TP.mode="play";TP.timer=setInterval(tpSched,25);Mic.subs.add(tpMicTimed);setPlayIcons();logDay();
  $("tpStatus").classList.remove("good");$("tpStatus").textContent=Mic.on?(TP.guide&&guideVol()>0?"Play along. Use headphones so the mic only hears you.":"Play along. Notes turn green when the mic hears them."):"Watch the light and play along.";}
function tpPause(){if(!TP.playing)return;TP.pos=Math.max(0,Math.min(TP.rh.total,curBeat()));TP.playing=false;TP.mode=null;clearInterval(TP.timer);Mic.subs.delete(tpMicTimed);setPlayIcons();}
function tpStop(){tpPause();if(TP.mode==="wait"){Mic.subs.delete(tpMicWait);}TP.mode=null;$("nkHint").hidden=true;
  if(TP.parsed)TP.parsed.events.forEach((e,i)=>evCls(i,"cur",false));TP.cur=-1;setPlayIcons();}
function tpRestartAt(b){const was=TP.playing;tpPause();TP.pos=Math.max(0,Math.min(TP.rh.total,b));if(was)tpPlay();}
$("tpPlay").addEventListener("click",()=>{if(TP.playing){tpPause();tpCoachSummary();}else tpPlay();});
$("tpMiniPlay").addEventListener("click",()=>TP.playing?tpPause():tpPlay());
function barStarts(){if(TP.barBeats)return TP.barBeats;const out=[];for(let b=0;b<TP.rh.total;b+=TP.rh.bpb)out.push(b);return out;}
$("tpPrevBar").addEventListener("click",()=>{const bl=barStarts(),b=curBeat();let i=0;for(let k=0;k<bl.length;k++)if(bl[k]<b-.25)i=k;tpRestartAt(bl[i]||0);});
$("tpNextBar").addEventListener("click",()=>{const bl=barStarts(),b=curBeat();const nx=bl.find(x=>x>b+.01);if(nx!=null)tpRestartAt(nx);});
$("tpBack").addEventListener("click",()=>{if(TP.mode==="wait"){TP.wi=0;tpWaitShow(-1);return;}tpRestartAt(0);});
$("tpFwd").addEventListener("click",()=>{const list=S.tabs.length?S.tabs:allTabs();const i=list.findIndex(t=>TP.tab&&t.id===TP.tab.id);const nx=list[(i+1)%list.length];selectTab(nx.id);});
$("tpLoop").addEventListener("click",()=>{TP.loop=!TP.loop;$("tpLoop").classList.toggle("on",TP.loop);toast(TP.loop?"Loop on":"Loop off",1500);});
$("tpSpeed").addEventListener("click",()=>{if(REC.on&&REC.audio){const i=(SPEEDS.indexOf(REC.rate||1)+1)%SPEEDS.length;REC.rate=SPEEDS[i];REC.audio.playbackRate=REC.rate;REC.audio.preservesPitch=true;$("tpSpeed").textContent=REC.rate+"x";$("hwSpeed").textContent=REC.rate+"x";return;}if(REC.on&&ytReady()){const i=(SPEEDS.indexOf(REC.rate||1)+1)%SPEEDS.length;REC.rate=SPEEDS[i];try{YT2.player.setPlaybackRate(REC.rate);}catch(e){}$("tpSpeed").textContent=REC.rate+"x";$("hwSpeed").textContent=REC.rate+"x";return;}const i=(SPEEDS.indexOf(TP.speed)+1)%SPEEDS.length;const b=curBeat();TP.speed=SPEEDS[i];$("tpSpeed").textContent=TP.speed+"x";if(TP.playing)TP.t0=ctx.currentTime-b*spb();$("tpTimeB").textContent=fmtT(TP.rh.total);});
$("tpGuideChip").addEventListener("click",()=>{TP.guide=!TP.guide;$("tpGuideChip").setAttribute("aria-pressed",TP.guide?"true":"false");});
$("tpSeek").addEventListener("input",e=>{const b=+e.target.value;if(TP.playing)tpRestartAt(b);else{TP.pos=b;}});
$("tpMicBtn").addEventListener("click",()=>Mic.on?micStop():micStart());
$("tpWaitChip").addEventListener("click",tpWait);
// mic scoring while playing
function evMatches(fr,e){if(e.notes.length===1)return noteOK(fr,e.notes[0].m)&&fr.stable;
  const pcs=[...new Set(e.notes.map(n=>n.m%12))];if(fr.note>=0&&fr.stable&&pcs.includes(fr.note%12)&&e.notes.length<=2)return true;return chordMatch(fr.chroma(),pcs).score>=.7;}
function tpMicTimed(fr){if(!TP.playing||fr.rms<GATE*1.4)return;const ev=TP.parsed.events,s=spb(),now=ctx.currentTime;let matched=false;
  for(let i=TP.done;i<ev.length;i++){const e=ev[i];const dt=TP.t0+e.beat*s-now;if(dt>.15)break;if(e.hit||dt<-.4)continue;if(evMatches(fr,e)){e.hit=true;TP.hits++;evCls(i,"hit",true);tpCoachHit(i,now);matched=true;break;}}
  if(!matched)tpCoachWrongFrame(fr);}
// wait mode
function previewEv(e){if(!e)return;const gv=guideVol();const c=ac();const t=c.currentTime+.05;TP.gate.fire(e.notes[0].m);TP.hold=t+.45;if(gv<=0||!TP.guide)return;
  e.notes.forEach((n,k)=>pluck(n.m,t+k*.03,(e.notes.length>2?.28:.48)*gv,.5));}
function tpWaitShow(prev){const ev=TP.parsed.events;TP.jumpAt=performance.now();TP.prevWi=prev;
  if(TP.wi>=ev.length){$("tpStatus").textContent="Finished! You played all "+ev.length+" notes.";$("tpStatus").classList.add("good");const c=ac();click(c.currentTime+.01,true);click(c.currentTime+.15,true);logDay();tpStop();return;}
  const e=ev[TP.wi];TP.pos=e.beat;$("tpStatus").classList.remove("good");$("tpStatus").textContent="Note "+(TP.wi+1)+" of "+ev.length+": "+evText(e);
  $("nkHint").hidden=false;$("nkHint").textContent="Waiting for you";if($("tpPreview").checked)previewEv(e);}
function tpMicWait(fr){if(TP.mode!=="wait")return;if(fr.off){tpStop();return;}const armed=TP.gate.feed(fr);if(TP.hold&&ctx.currentTime<TP.hold)return;if(!armed||fr.rms<GATE*1.4)return;
  const e=TP.parsed.events[TP.wi];if(!e)return;if(evMatches(fr,e)){TP.gate.fire(fr.note);evCls(TP.wi,"cur",false);evCls(TP.wi,"hit",true);TP.wi++;TP.waitWrong=0;tpWaitShow(TP.wi-1);}
  else if(fr.stable&&fr.note>=0&&e.notes.length===1){TP.gate.fire(fr.note);TP.waitWrong++;const c=coachNote(e.notes[0],fr.note,TP.tun,"");tutorSay(c.text,{visual:c.visual,mood:"warn",key:"waitwrong",cooldown:TP.waitWrong>2?2500:4000});}}
async function tpWait(){if(REC.on){toast("Turn off Play with recording to use Wait mode.",2500);return;}if(TP.mode==="wait"){tpStop();return;}if(!TP.parsed.events.length){toast("This tab has no notes to play.");return;}
  if(!(await needMic()))return;tpPause();TP.parsed.events.forEach((e,i)=>{evCls(i,"hit",false);evCls(i,"miss",false);});
  TP.mode="wait";TP.wi=Math.max(0,idxAt(TP.pos-1e-6)+1);if(TP.wi>0&&TP.evBeat[TP.wi-1]>=TP.pos-1e-6)TP.wi--;if(TP.wi>=TP.parsed.events.length)TP.wi=0;
  TP.hold=0;TP.gate=makeGate();Mic.subs.add(tpMicWait);setPlayIcons();tpWaitShow(TP.wi-1);}
$("tpPreview").addEventListener("change",()=>{});

/* ---------- neck canvas with the bouncing light ---------- */
const NK={w:0,h:0,dpr:1,g:null,base:null,maxF:12,nutX:34,endX:0,top:0,bot:0};
function nkPrep(){let mx=0;if(TP.parsed)TP.parsed.events.forEach(e=>e.notes.forEach(n=>{if(n.fret>mx)mx=n.fret;}));NK.maxF=Math.min(24,Math.max(12,mx+1));NK.base=null;nkLayout();}
function nkLayout(){const cv=$("neckCv");const w=Math.max(260,cv.clientWidth||340);const h=Math.round(Math.max(160,Math.min(220,w*.52)));const dpr=Math.min(2.5,window.devicePixelRatio||1);
  if(w===NK.w&&h===NK.h&&NK.base)return;NK.w=w;NK.h=h;NK.dpr=dpr;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.height=h+"px";NK.g=cv.getContext("2d");
  NK.nutX=36;NK.endX=w-10;NK.top=50;NK.bot=h-30;NK.base=nkBase();}
const nkFx=f=>{const k=1-Math.pow(2,-(NK.maxF+.6)/12);return NK.nutX+(NK.endX-NK.nutX)*(1-Math.pow(2,-f/12))/k;};
const nkNoteX=f=>f===0?NK.nutX-17:nkFx(f)-(nkFx(f)-nkFx(f-1))*.45;
const nkY=s=>NK.top+(5-s)*(NK.bot-NK.top)/5;
function nkOrb(g,x,y,label,rem,glow){const r=g.createRadialGradient(x,y,0,x,y,30);r.addColorStop(0,"rgba(255,190,120,"+(.65*glow)+")");r.addColorStop(1,"rgba(255,120,40,0)");g.fillStyle=r;g.beginPath();g.arc(x,y,30,0,6.283);g.fill();
  const core=g.createRadialGradient(x-3,y-3,1,x,y,12);core.addColorStop(0,"#FFE6C4");core.addColorStop(1,"#F4A25B");g.fillStyle=core;g.beginPath();g.arc(x,y,11,0,6.283);g.fill();
  if(rem!=null){g.strokeStyle="rgba(255,255,255,.15)";g.lineWidth=3;g.beginPath();g.arc(x,y,16,0,6.283);g.stroke();g.strokeStyle="#FF7A3D";g.lineCap="round";g.beginPath();g.arc(x,y,16,-Math.PI/2,-Math.PI/2+6.283*Math.max(0,rem));g.stroke();g.lineCap="butt";}
  if(label!=null){g.fillStyle="#2A1408";g.font="800 11px "+FN;g.textAlign="center";g.textBaseline="middle";g.fillText(String(label),x,y+.5);g.textBaseline="alphabetic";}}
function nkGhost(g,x,y,label,a){g.fillStyle="rgba(20,12,8,"+(.75*a)+")";g.strokeStyle="rgba(244,162,91,"+a+")";g.lineWidth=2;g.beginPath();g.arc(x,y,10,0,6.283);g.fill();g.stroke();
  g.fillStyle="rgba(243,230,219,"+a+")";g.font="700 10px "+FN;g.textAlign="center";g.textBaseline="middle";g.fillText(String(label),x,y+.5);g.textBaseline="alphabetic";}
function nkRing(g,s,x,rem,t){const y=nkY(s);g.strokeStyle="rgba(255,150,70,"+(.75*rem)+")";g.lineWidth=2.6;g.beginPath();const amp=1.6*rem;for(let xx=x;xx<=NK.w-4;xx+=4){const yy=y+Math.sin(xx*.35+t*.06)*amp;if(xx===x)g.moveTo(xx,yy);else g.lineTo(xx,yy);}g.stroke();}
const evPts=e=>e.notes.slice().sort((a,b)=>a.s-b.s).map(n=>({x:nkNoteX(n.fret),y:nkY(n.s),f:n.fret,s:n.s}));
function nkDraw(){if(!NK.base||!TP.parsed)return;const g=NK.g,dpr=NK.dpr,ev=TP.parsed.events;g.setTransform(dpr,0,0,dpr,0,0);g.drawImage(NK.base,0,0,NK.w,NK.h);if(!ev.length)return;
  const now=performance.now();let ci,from=null,u=1,rem=null;
  if(TP.mode==="wait"){ci=Math.min(TP.wi,ev.length-1);const a=Math.min(1,(now-TP.jumpAt)/320);u=a;if(TP.prevWi>=0&&a<1)from=ev[TP.prevWi];rem=null;}
  else{const b=visBeat();const i=idxAt(b);if(i<0){ci=0;rem=null;}else{const e=ev[i],nx=ev[i+1];const s=spb();const tNow=b*s,tNext=nx?nx.beat*s:Infinity;const fl=nx?Math.min(.3,(tNext-e.beat*s)*.55):0;
      if(nx&&tNow>tNext-fl){ci=i+1;from=e;u=Math.max(0,Math.min(1,(tNow-(tNext-fl))/fl));rem=null;}else{ci=i;rem=Math.max(0,1-(b-e.beat)/Math.max(.05,e.dur));}}}
  for(let k=3;k>=1;k--){const e=ev[ci+k];if(!e)continue;const a=[0,.85,.55,.3][k];evPts(e).forEach(p=>nkGhost(g,p.x,p.y,p.f,a));}
  const cur=evPts(ev[ci]);
  if(from&&u<1){const fp=evPts(from);const eu=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
    cur.forEach((p,k)=>{const q=fp[Math.min(k,fp.length-1)];const dx=p.x-q.x;const H=20+Math.min(40,Math.abs(dx)*.18+Math.abs(p.y-q.y)*.3);
      for(let tr=4;tr>=1;tr--){const uu=Math.max(0,eu-tr*.07);const x=q.x+dx*uu,y=q.y+(p.y-q.y)*uu-Math.sin(Math.PI*uu)*H;g.fillStyle="rgba(255,160,90,"+(.18*(5-tr)/4)+")";g.beginPath();g.arc(x,y,7-tr,0,6.283);g.fill();}
      const x=q.x+dx*eu,y=q.y+(p.y-q.y)*eu-Math.sin(Math.PI*eu)*H;nkOrb(g,x,y,null,null,.8);});}
  else{const playingNow=(TP.mode==="play"&&rem!=null&&rem>0);cur.forEach(p=>{if(playingNow)nkRing(g,p.s,p.x,rem,now);
      const pulse=TP.mode==="wait"?.75+.25*Math.sin(now/180):1;nkOrb(g,p.x,p.y,p.f,TP.mode==="play"?rem:null,pulse);});}}
// frame loop while the song screen is open
/* long silence before the next guitar note: offer to skip ahead */
function skipUI(ev,b){const el=$("tpSkip");if(!el)return;let show=false,nb=0;if(ev.length&&TP.mode!=="wait"){const i=idxAt(b)+1;if(i<ev.length){nb=ev[i].beat;const prevEnd=i>0?ev[i-1].beat+ev[i-1].dur:-1e9;show=nb-Math.max(b,0)>8&&(nb-Math.max(b,0))*spb()>7&&(b>prevEnd||i===0);}}
  if(!show){if(!el.hidden)el.hidden=true;return;}const sec=Math.round((nb-b)*spb());const txt="Guitar starts in "+(sec>=60?fmtDur(sec):sec+" s")+" · Skip ›";if(el.textContent!==txt)el.textContent=txt;el.dataset.b=String(nb);if(el.hidden)el.hidden=false;}
function tpFrame(){if($("s-song").hidden){TP.raf=0;if(typeof REC!=="undefined"&&REC.audio&&!REC.audio.paused)REC.audio.pause();return;}if(REC.on)recFrame();nkLayout();const ev=TP.parsed?TP.parsed.events:[];let b=curBeat();
  if(!REC.on&&TP.playing&&b>TP.rh.total+.25){tpCoachSummary();if(TP.loop){tpPause();TP.pos=0;tpPlay();b=curBeat();}else{const h=TP.hits,d=TP.done;tpPause();TP.pos=0;b=0;
      $("tpStatus").textContent=Mic.on&&d?"Done: "+h+" of "+d+" notes hit ("+Math.round(100*h/d)+"%).":"Finished. Press play to go again.";}}
  if(TP.playing){const s=spb(),now=ctx.currentTime;const jumped=TP.done<ev.length&&TP.t0+ev[TP.done].beat*s-now<-2;if(jumped){TP.done=Math.max(TP.done,idxAt(b-1e-6)+1);}for(let i=TP.done;i<ev.length;i++){const dt=TP.t0+ev[i].beat*s-now;if(dt>-.4)break;if(Mic.on&&!ev[i].hit){ev[i].miss=true;evCls(i,"miss",true);tpCoachMiss(i);}TP.done=i+1;}
    if(!REC.on&&TP.secB!=null&&b>=TP.secB){tpCoachSummary();tpPause();TP.pos=TP.secA;tpPlay();b=curBeat();}}
  skipUI(ev,b);
  const ci=TP.mode==="wait"?TP.wi:(b>=0?idxAt(b):-1);const showCur=ci>=0&&ci<ev.length&&(TP.mode==="wait"||(b<=ev[ci].beat+ev[ci].dur));
  if(TP.cur!==(showCur?ci:-1)){if(TP.cur>=0)evCls(TP.cur,"cur",false);TP.cur=showCur?ci:-1;if(TP.cur>=0)evCls(TP.cur,"cur",true);}
  const viewBeat=TP.mode==="wait"&&ev[TP.wi]?ev[TP.wi].beat:Math.max(visBeat(),ev.length?Math.min(0,ev[0].beat):0);
  const stripW=$("tpStrip").clientWidth;const winX=stripW*.42;$("tpSheet").style.transform="translateX("+(winX-(TPAD+colAt(viewBeat)*CW))+"px)";
  if(document.activeElement!==$("tpSeek"))$("tpSeek").value=String(Math.max(0,Math.min(TP.rh.total,b)));$("tpTimeA").textContent=fmtT(Math.max(0,b));
  if(HW.view==="hw")hwDraw();else nkDraw();TP.raf=requestAnimationFrame(tpFrame);}
onOpen["s-song"]=()=>{setTimeout(spBarStart,300);hwOpen();keepAwake(true);try{if(S.tv&&native()&&native().setLandscape)native().setLandscape(true);}catch(e){}NK.w=0;HW.w=0;hwSetView(HW.view);setTimeout(hwAuto,350);nkPrep();if(!TP.raf)TP.raf=requestAnimationFrame(tpFrame);setTimeout(tpCoachIntro,600);};
onClose["s-song"]=()=>{keepAwake(false);try{if(native()&&native().setLandscape)native().setLandscape(false);}catch(e){}if(HW.full)hwFull(false);tpStop();TP.secA=TP.secB=null;$("tpSecChip").hidden=true;};
window.addEventListener("resize",()=>{if(!$("s-song").hidden){NK.w=0;nkLayout();}});
/* ---------- album art behind the highway ---------- */
const ALB={img:null,key:null,album:""};
function artMeta(){const t=TP.tab;if(!t)return {title:"",artist:""};if(t.kind==="gp")return {title:t.gp.title||"",artist:t.gp.artist||""};return {title:t.title||"",artist:""};}
/* null = couldn't reach the lookup, "" = no match */
async function artLookup(artist,title){const term=encodeURIComponent((artist+" "+title).trim().replace(/\s+/g," "));const url="https://itunes.apple.com/search?term="+term+"&entity=song&limit=1";let data=null;
  if(window.FretworkNative){try{data=JSON.parse(await nativeFetch(url,false));}catch(e){}}
  if(!data){try{const r=await fetch(url);if(r.ok)data=await r.json();}catch(e){}}
  if(!data){data=await new Promise(res=>{const cb="__fwIt"+Date.now();const sc=document.createElement("script");let fin=false;const done=v=>{if(fin)return;fin=true;try{delete window[cb];}catch(e){}sc.remove();res(v);};
    window[cb]=d=>done(d);sc.onerror=()=>done(null);setTimeout(()=>done(null),9000);sc.src=url+"&callback="+cb;document.head.appendChild(sc);});}
  if(!data)return null;const r=data.results&&data.results[0];if(!r||!r.artworkUrl100)return "";return {url:r.artworkUrl100.replace(/\/\d+x\d+(bb)?\./,"/600x600bb."),album:r.collectionName||""};}
function artFor(){const t=TP.tab;const key=t?t.id:null;if(ALB.key===key)return;ALB.key=key;ALB.img=null;ALB.album=t&&t.gp&&t.gp.album||"";
  if(!t||t.kind!=="gp")return;const m=artMeta();if(!m.title)return;
  const use=u=>{if(!u)return;const im=new Image();im.onload=()=>{if(ALB.key===key){ALB.img=im;if(window.onAlb)window.onAlb();}};im.src=u;};
  if(t.art!==undefined){use(t.art);if(t.artAlbum)ALB.album=t.artAlbum;return;}
  artLookup(m.artist,m.title).then(res=>{if(res===null){ALB.key=null;return;}const tt=S.tabs.find(x=>x.id===key);if(tt){tt.art=res?res.url:"";tt.artAlbum=res?res.album:"";save();}
    if(ALB.key===key){if(res&&res.album)ALB.album=res.album;use(res&&res.url);}});}
function hwVinyl(g,cx,cy,R,t){g.save();g.translate(cx,cy);g.rotate(t/1800);
  const d=g.createRadialGradient(0,0,R*.1,0,0,R);d.addColorStop(0,"#1a1a1a");d.addColorStop(1,"#050505");g.fillStyle=d;g.beginPath();g.arc(0,0,R,0,6.283);g.fill();
  for(let r=R*.42;r<R*.97;r+=R*.035){g.strokeStyle="rgba(255,255,255,"+(.03+.03*Math.sin(r))+")";g.lineWidth=1;g.beginPath();g.arc(0,0,r,0,6.283);g.stroke();}
  const sh=g.createLinearGradient(-R,-R,R,R);sh.addColorStop(.35,"rgba(255,255,255,0)");sh.addColorStop(.5,"rgba(255,255,255,.10)");sh.addColorStop(.65,"rgba(255,255,255,0)");g.fillStyle=sh;g.beginPath();g.arc(0,0,R,0,6.283);g.fill();
  const lb=g.createRadialGradient(0,0,0,0,0,R*.36);lb.addColorStop(0,"#5CF3E3");lb.addColorStop(1,"#0E8C84");g.fillStyle=lb;g.beginPath();g.arc(0,0,R*.36,0,6.283);g.fill();
  g.fillStyle="#000";g.beginPath();g.arc(0,0,R*.035,0,6.283);g.fill();g.restore();
  const m=artMeta();const ini=(m.title||"F").split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0].toUpperCase()).join("");g.fillStyle="rgba(0,20,18,.85)";g.font="900 "+Math.round(R*.2)+"px "+FN;g.textAlign="center";g.textBaseline="middle";g.fillText(ini,cx,cy+1);g.textBaseline="alphabetic";}
function hwArtBg(g,w,h,t,pulse){g.fillStyle="#000";g.fillRect(0,0,w,h);const land=HW.land;
  const S0=land?Math.min(h*.34,w*.2):Math.min(w*.34,h*.26);const cx=w/2+Math.sin(t/4300)*8-(HW.camX-HW.camW/2)*.8,cy=(land?HW.hor+S0*.02:HW.hor+S0*.08)+Math.cos(t/5100)*4;
  let r=g.createRadialGradient(cx,cy,S0*.3,cx,cy,S0*1.5);r.addColorStop(0,"rgba(255,255,255,"+(.20+.06*pulse)+")");r.addColorStop(.4,"rgba(255,255,255,.07)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,w,h);
  const x=cx-S0/2,y=cy-S0/2,rad=S0*.07;g.save();g.shadowColor="rgba(255,255,255,.6)";g.shadowBlur=46;rr(g,x,y,S0,S0,rad);g.fillStyle="#0b0b0b";g.fill();g.restore();
  g.save();rr(g,x,y,S0,S0,rad);g.clip();if(ALB.img)g.drawImage(ALB.img,x,y,S0,S0);else{g.fillStyle="#0b0b0b";g.fillRect(x,y,S0,S0);hwVinyl(g,cx,cy,S0*.42,t);}
  const gl=g.createLinearGradient(x,y,x+S0,y+S0);gl.addColorStop(0,"rgba(255,255,255,.10)");gl.addColorStop(.4,"rgba(255,255,255,0)");g.fillStyle=gl;g.fillRect(x,y,S0,S0);
  /* glass badge with the song and artist */
  const m=artMeta();const bh=S0*.2,by=y+S0-bh-S0*.05,bx=x+S0*.05,bw=S0*.9;g.fillStyle="rgba(10,10,10,.45)";rr(g,bx,by,bw,bh,bh*.3);g.fill();g.strokeStyle="rgba(255,255,255,.28)";g.lineWidth=1;g.stroke();
  g.textAlign="left";g.fillStyle="#fff";g.font="800 "+Math.max(10,Math.round(bh*.36))+"px "+FN;const fit=(s,mw)=>{s=String(s||"");while(s.length>1&&g.measureText(s).width>mw)s=s.slice(0,-2)+"…";return s;};
  g.fillText(fit(m.title,bw-bh*.5),bx+bh*.25,by+bh*.45);g.fillStyle="rgba(255,255,255,.65)";g.font="600 "+Math.max(9,Math.round(bh*.27))+"px "+FN;g.fillText(fit([m.artist,ALB.album].filter(Boolean).join(" · ")||"Fretwork",bw-bh*.5),bx+bh*.25,by+bh*.82);g.restore();
  g.strokeStyle="rgba(255,255,255,.3)";g.lineWidth=1;rr(g,x,y,S0,S0,rad);g.stroke();}
/* karaoke lines: sung words light up */
function hwLyrPrep(){const L=TP.lyr;HW.lyrLines=[];if(!L||!L.length)return;let cur=null;L.forEach((tk,i)=>{const pv=L[i-1];const brk=!cur||cur.l!==tk.l||(pv&&tk.k!=null&&pv.k!=null&&tk.k<=pv.k)||(pv&&tk.beat-pv.beat>8)||(i-cur.a>=12&&!pv.j);if(brk){cur={l:tk.l,a:i,b:i};HW.lyrLines.push(cur);}else cur.b=i;});}
function hwLyrics(g,vb,x,y,maxW,land){const L=TP.lyr,LN=HW.lyrLines;if(!L||!L.length||!LN||!LN.length)return y;let li=0;
  for(let k=0;k<LN.length;k++){if(L[LN[k].a].beat<=vb+.5)li=k;else break;}const ln=LN[li];if(ln&&L[ln.b].beat+1<vb&&LN[li+1]&&L[LN[li+1].a].beat-vb<3)li++;
  [LN[li],LN[li+1]].forEach((line,row)=>{if(!line)return;const fs=row?(land?14:13):(land?19:17);g.font=(row?"600 ":"800 ")+fs+"px "+FN;const parts=[];
    for(let i=line.a;i<=line.b;i++){const s=L[i].t+(L[i].j?"":" ");parts.push({s,w:g.measureText(s).width,on:L[i].beat<=vb+.02});}
    let off=0;if(!row){const tot=parts.reduce((a,p)=>a+p.w,0);if(tot>maxW){let upto=0;for(const p of parts){if(!p.on)break;upto+=p.w;}off=Math.max(0,Math.min(tot-maxW,upto-maxW*.5));}}
    g.save();g.beginPath();g.rect(x,y-fs-4,maxW,fs+10);g.clip();let px=x-off;g.textAlign="left";
    parts.forEach(p=>{g.fillStyle=row?"rgba(255,255,255,.35)":p.on?"#FFFFFF":"rgba(255,255,255,.4)";if(p.on&&!row){g.shadowColor="rgba(255,255,255,.6)";g.shadowBlur=8;}else g.shadowBlur=0;g.fillText(p.s,px,y);px+=p.w;});g.restore();y+=fs+8;});
  return y;}
/* ---------- 3D note highway for Song Master (concert-stage style) ---------- */
const SCOL=["#FF1F3D","#FFD21A","#1E9BFF","#FF8A12","#25E05C","#C247FF"]; /* low E … high e */
const SRGB=SCOL.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
const rgba=(s,a)=>"rgba("+SRGB[s][0]+","+SRGB[s][1]+","+SRGB[s][2]+","+a+")";
const rgbaD=(s,f,a)=>"rgba("+(SRGB[s][0]*f|0)+","+(SRGB[s][1]*f|0)+","+(SRGB[s][2]*f|0)+","+a+")";
const HW={w:0,h:0,dpr:1,g:null,view:"hw",camX:6,camW:7,lo:1,hi:5,vb:0,last:0,fx:[],fxBeat:-1,full:false,hudT:0,ph:null,
  stage:null,crowd:null,prep:null,streak:0,best:0,scored:0,pops:[],playT:0,was:false,startBeat:0,banner:null,secIdx:-1,arcs:[],lastBar:-1};
try{HW.view=localStorage.getItem("fw-view")||"hw";}catch(e){}
const LOOK=3.1;
const ease3=t=>1-Math.pow(1-Math.max(0,Math.min(1,t)),3);
function hwLayout(){const cv=$("hwCv");const box=$("nkBox");const w=Math.max(240,Math.round(box.clientWidth||340));
  const h=HW.full?Math.max(200,Math.round(box.clientHeight)):Math.round(Math.max(240,Math.min(window.innerHeight*.5,w*.92)));const dpr=Math.min(2,window.devicePixelRatio||1);
  if(w===HW.w&&h===HW.h&&HW.g)return;HW.w=w;HW.h=h;HW.dpr=dpr;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.height=h+"px";HW.g=cv.getContext("2d");HW.stage=null;}
function hwGeo(){const w=HW.w,h=HW.h,land=w>h*1.2;HW.land=land;HW.top=land?44:34;HW.hor=h*(land?.24:.22);HW.hit=h*(land?.78:.82);HW.sh=h*(land?.29:.24);HW.cx=w/2;HW.fw=w/HW.camW;HW.persp=(1/.27-1)/LOOK;}
const strH=s=>.1+.9*(5-s)/5;
function hwP(x,y,z){const k=1/(1+Math.max(-.2,z)*HW.persp);const fy=HW.hor+(HW.hit-HW.hor)*k;return [HW.cx+(x-HW.camX)*HW.fw*k,fy-y*HW.sh*k,k];}
function rr(g,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function hwChordName(e){if(e.notes.length<3)return null;if(e._cn!==undefined)return e._cn;const ch=new Array(12).fill(0);let bass=null,lo=999;
  e.notes.forEach(n=>{const m=n.m||(TP.tun[n.s]+(TP.capo||0)+n.fret);ch[m%12]+=1;if(m<lo){lo=m;bass=m%12;}});let nm=null;try{const r=identifyChord(ch,bass);if(r&&r.best&&r.best.score>.8)nm=r.best.name;}catch(err){}e._cn=nm;return nm;}
/* one pass over the song: repeated chords, slide targets, hammer-ons/pull-offs, phrases */
function hwPrepare(){const ev=TP.parsed.events;let prevKey=null,prevBeat=-99;
  ev.forEach(e=>{e._cn=undefined;if(e.notes.length<2){e._rep=false;return;}const key=e.notes.map(n=>n.s+":"+n.fret).sort().join(",");e._rep=key===prevKey&&e.beat-prevBeat<=4.01;prevKey=key;prevBeat=e.beat;});
  const nextOn={};for(let i=ev.length-1;i>=0;i--){const e=ev[i];e.notes.forEach(n=>{const nx=nextOn[n.s];n._slideTo=null;if(nx&&n.fx&&n.fx.sl)n._slideTo=nx.fret;if(nx&&n.fx&&n.fx.h&&nx.note.fret!==n.fret)nx.note._hopo=nx.note.fret>n.fret?"h":"p";});
    e.notes.forEach(n=>{nextOn[n.s]={note:n};});}
  const bl=barStarts(),tot=TP.rh.total||1;let ph=[];
  if(TP.secs&&TP.secs.length){ph=TP.secs.map((s,i)=>({a:s.beat,b:i+1<TP.secs.length?TP.secs[i+1].beat:tot,name:s.name})).filter(p=>p.b>p.a+1e-6);if(ph.length&&ph[0].a>.01)ph.unshift({a:0,b:ph[0].a,name:null});}
  if(!ph.length){const step=bl.length>64?8:4;for(let j=0;j<bl.length;j+=step)ph.push({a:bl[j],b:j+step<bl.length?bl[j+step]:tot,name:null});}
  ph.forEach(p=>p.n=0);let j=0;ev.forEach(e=>{while(j+1<ph.length&&ph[j+1].a<=e.beat+1e-6)j++;if(ph[j])ph[j].n+=e.notes.length;});
  hwLyrPrep();artFor();
  HW.prep={src:TP.parsed,ph,tot,mx:Math.max(1,...ph.map(p=>p.n/Math.max(.5,p.b-p.a)))};HW.streak=0;HW.scored=0;HW.secIdx=-1;HW.banner=null;HW.pops=[];}
/* ---------- the venue behind the highway ---------- */
function hwStage(){const w=HW.w,h=HW.h,dpr=HW.dpr,land=HW.land;const c=document.createElement("canvas");c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);const g=c.getContext("2d");g.scale(dpr,dpr);
  let bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#021A17");bg.addColorStop(.38,"#06302A");bg.addColorStop(.62,"#03140F");bg.addColorStop(1,"#010504");g.fillStyle=bg;g.fillRect(0,0,w,h);
  let r=g.createRadialGradient(w*.5,h*.26,0,w*.5,h*.26,Math.max(w,h)*.6);r.addColorStop(0,"rgba(60,220,180,.32)");r.addColorStop(.5,"rgba(20,120,100,.10)");r.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=r;g.fillRect(0,0,w,h);
  /* lighting truss */
  const ty=h*.05;g.fillStyle="#020908";g.fillRect(0,ty-5,w,10);g.strokeStyle="rgba(120,200,180,.12)";g.lineWidth=1;g.beginPath();for(let x=0;x<w;x+=14){g.moveTo(x,ty-5);g.lineTo(x+7,ty+5);g.lineTo(x+14,ty-5);}g.stroke();
  /* crowd, lit from the stage */
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const cy=HW.hor+h*.02;HW.crowd=[];
  for(let row=2;row>=0;row--)for(let x=-10;x<w+10;x+=(land?9:8)+rnd()*5){HW.crowd.push({x,y:HW.hor-h*.035-row*h*.02+rnd()*3,r:(land?4.2:3.6)+(2-row)*.9+rnd()*1.4,arm:rnd()<.1?(rnd()<.5?-1:1):0,ph:rnd()*6.28,row});}
  /* speaker stacks at the sides */
  const cw=land?w*.15:w*.24,chh=cw*1.05;HW.woofers=[];
  [-1,1].forEach(side=>{const x0=side<0?-cw*.28:w-cw*.72;for(let k=0;k<2;k++){const y0=h*.2+k*(chh+4);
      const cg=g.createLinearGradient(x0,0,x0+cw,0);cg.addColorStop(0,"#06100E");cg.addColorStop(.5,"#0B1A17");cg.addColorStop(1,"#050C0B");g.fillStyle=cg;rr(g,x0,y0,cw,chh,6);g.fill();
      g.strokeStyle="rgba(90,220,200,.18)";g.lineWidth=1.5;g.stroke();
      g.save();rr(g,x0+5,y0+5,cw-10,chh-10,4);g.clip();g.strokeStyle="rgba(140,230,210,.05)";g.lineWidth=1;g.beginPath();for(let d=-chh;d<cw+chh;d+=4){g.moveTo(x0+d,y0);g.lineTo(x0+d+chh,y0+chh);g.moveTo(x0+d+chh,y0);g.lineTo(x0+d,y0+chh);}g.stroke();g.restore();
      const wx=x0+cw/2,wy=y0+chh*.56,wr=cw*.34;const wg=g.createRadialGradient(wx,wy,wr*.1,wx,wy,wr);wg.addColorStop(0,"#0E2A26");wg.addColorStop(.35,"#04100E");wg.addColorStop(.8,"#081816");wg.addColorStop(1,"#1B3F39");
      g.fillStyle=wg;g.beginPath();g.arc(wx,wy,wr,0,6.283);g.fill();for(let q=1;q<=4;q++){g.strokeStyle="rgba(110,240,220,"+(.05+q*.025)+")";g.lineWidth=1;g.beginPath();g.arc(wx,wy,wr*q/4.3,0,6.283);g.stroke();}
      g.fillStyle="#020706";g.beginPath();g.arc(wx,y0+chh*.16,cw*.07,0,6.283);g.fill();HW.woofers.push({x:wx,y:wy,r:wr,side,x0,y0,cw,chh});}});
  return c;}
function hwBg(g,w,h,t,pulse){g.drawImage(HW.stage,0,0,w,h);
  /* fog drifting across */
  for(let i=0;i<3;i++){const fx=((t/18000+i*.37)%1.3-.15)*w,fy=h*(.3+.12*i);const r=g.createRadialGradient(fx,fy,0,fx,fy,w*.4);r.addColorStop(0,"rgba(90,230,200,.09)");r.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=r;g.fillRect(0,0,w,h);}
  /* moving stage beams */
  const ty=h*.05;for(let i=0;i<5;i++){const lx=w*(.1+.2*i),sw=Math.sin(t/2600+i*1.7)*.35;const L=h*.9;const ex=lx+Math.sin(sw)*L,ey=ty+Math.cos(sw)*L;const wd=L*.16;
    const bg2=g.createLinearGradient(lx,ty,ex,ey);const col=i%2?"120,255,210":"90,190,255";bg2.addColorStop(0,"rgba("+col+","+(.16+.10*pulse)+")");bg2.addColorStop(1,"rgba("+col+",0)");g.fillStyle=bg2;
    const nx=Math.cos(sw)*wd,ny=-Math.sin(sw)*wd;g.beginPath();g.moveTo(lx-2,ty);g.lineTo(lx+2,ty);g.lineTo(ex+nx,ey+ny);g.lineTo(ex-nx,ey-ny);g.closePath();g.fill();
    g.fillStyle="rgba(200,255,240,"+(.55+.4*pulse)+")";g.beginPath();g.arc(lx,ty+6,3,0,6.283);g.fill();}
  /* the crowd bobs on the beat */
  const cr=HW.crowd;for(let k=0;k<cr.length;k++){const p=cr[k];const bob=Math.max(0,Math.sin(t/260+p.ph))*2+pulse*(p.row===0?3:2);const y=p.y-bob;
    g.fillStyle=["#05201C","#041713","#03100D"][p.row];g.beginPath();g.ellipse(p.x,y+p.r*1.9,p.r*1.7,p.r*1.2,0,0,6.283);g.fill();g.beginPath();g.arc(p.x,y,p.r,0,6.283);g.fill();
    if(p.arm){g.strokeStyle=g.fillStyle;g.lineWidth=p.r*.55;g.lineCap="round";g.beginPath();g.moveTo(p.x+p.arm*p.r*.9,y+p.r*1.3);g.lineTo(p.x+p.arm*p.r*1.6,y-p.r*(1.6+pulse*.6));g.stroke();g.lineCap="butt";}
    if(p.row===0){g.strokeStyle="rgba(120,245,215,.28)";g.lineWidth=1;g.beginPath();g.arc(p.x,y,p.r,3.5,5.9);g.stroke();}}
  /* woofers thump */
  HW.woofers.forEach(o=>{const r=g.createRadialGradient(o.x,o.y,o.r*.2,o.x,o.y,o.r*1.25);r.addColorStop(0,"rgba(100,255,230,"+(.05+.28*pulse)+")");r.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=r;g.beginPath();g.arc(o.x,o.y,o.r*1.25,0,6.283);g.fill();
    g.strokeStyle="rgba(140,255,235,"+(.2+.5*pulse)+")";g.lineWidth=1.6;g.beginPath();g.arc(o.x,o.y,o.r*(.96+.04*pulse),0,6.283);g.stroke();});}
function hwBolt(g,x1,y1,x2,y2,amp,seed,alpha){let s=seed;const rnd=()=>((s=(s*16807)%2147483647)/2147483647)-.5;const n=10,dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,px=-dy/L,py=dx/L;
  const pts=[[x1,y1]];for(let i=1;i<n;i++){const t=i/n,o=rnd()*amp*2;pts.push([x1+dx*t+px*o,y1+dy*t+py*o]);}pts.push([x2,y2]);
  const path=()=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));};
  g.strokeStyle="rgba(80,200,255,"+(.25*alpha)+")";g.lineWidth=7;path();g.stroke();g.strokeStyle="rgba(150,230,255,"+(.6*alpha)+")";g.lineWidth=2.4;path();g.stroke();g.strokeStyle="rgba(255,255,255,"+(.9*alpha)+")";g.lineWidth=1;path();g.stroke();}
/* neon glow sprites: drawn once per string color, then stamped with additive blending (much cheaper than shadowBlur on phones) */
const GLOW={};
function hwGlowSpr(s){const k=s==null?"w":s;if(GLOW[k])return GLOW[k];const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");
  const col=s==null?[255,255,255]:SRGB[s];const r=x.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,"rgba("+col+",1)");r.addColorStop(.22,"rgba("+col+",.55)");r.addColorStop(.55,"rgba("+col+",.16)");r.addColorStop(1,"rgba("+col+",0)");
  x.fillStyle=r;x.fillRect(0,0,128,128);return GLOW[k]=c;}
function hwGlowAt(g,s,x,y,rx,ry,a){if(a<=.004||rx<1)return;const ga=g.globalAlpha,op=g.globalCompositeOperation;g.globalCompositeOperation="lighter";g.globalAlpha=ga*Math.min(1,a);g.drawImage(hwGlowSpr(s),x-rx,y-ry,rx*2,ry*2);g.globalAlpha=ga;g.globalCompositeOperation=op;}
const rgbaL=(s,f,a)=>"rgba("+(SRGB[s][0]+(255-SRGB[s][0])*f|0)+","+(SRGB[s][1]+(255-SRGB[s][1])*f|0)+","+(SRGB[s][2]+(255-SRGB[s][2])*f|0)+","+a+")";
/* a note gem: dark contour for contrast, solid neon body, glossy top, hot white rim */
function hwTile(g,x,y,w,h,s,a,lit,shape,miss){const rim=Math.max(1.5,h*.16);
  const path=()=>{if(shape==="harm"){g.beginPath();g.moveTo(x,y-h*.95);g.lineTo(x+w*.36,y);g.lineTo(x,y+h*.95);g.lineTo(x-w*.36,y);g.closePath();}else rr(g,x-w/2,y-h/2,w,h,Math.min(h*.32,7));};
  path();g.lineWidth=rim+3;g.strokeStyle="rgba(0,0,0,"+(.6*a)+")";g.stroke();
  const body=g.createLinearGradient(0,y-h/2,0,y+h/2);const m=miss?.45:1;
  if(lit){body.addColorStop(0,"rgba(255,255,255,"+a+")");body.addColorStop(.5,rgbaL(s,.55,a));body.addColorStop(1,rgba(s,a));}
  else{body.addColorStop(0,rgbaL(s,.35,.95*a*m));body.addColorStop(.5,rgba(s,.92*a*m));body.addColorStop(1,rgbaD(s,.5,.95*a*m));}
  g.fillStyle=body;g.fill();
  const sh=g.createLinearGradient(0,y-h/2,0,y);sh.addColorStop(0,"rgba(255,255,255,"+(.5*a)+")");sh.addColorStop(1,"rgba(255,255,255,0)");g.save();g.clip();g.fillStyle=sh;g.fillRect(x-w/2,y-h/2,w,h*.48);g.restore();
  path();g.lineWidth=rim;g.strokeStyle=rgbaL(s,.45,a*m);g.stroke();g.lineWidth=Math.max(.7,rim*.32);g.strokeStyle="rgba(255,255,255,"+(.8*a*m)+")";g.stroke();}
const fmtBend=b=>{const t=Math.round(b/50)/2;const w=Math.floor(t),f=t-w;return (w?String(w):"")+(f?"½":"")||"¼";};
function hwPop(text,dim){HW.pops.push({t:performance.now(),text,dim:!!dim});if(HW.pops.length>3)HW.pops.shift();}
function hwOpen(){HW.prep=null;HW.playT=performance.now();HW.was=false;HW.fx=[];}
/* ---------- 3D highway (Rocksmith-style): angled camera, narrow lane, metal fret posts, glass gems, haze that builds with the song ---------- */
const H3={tex:null,cam:{mid:6,lo:4,hi:8,zoom:1.22,tLo:4,tHi:8,vLo:4,vHi:8},puff:[],emb:[],fwl:{},flash:[],sparks:[],em:[]};
const ZS=8.4,ZMAX3=LOOK*ZS; /* world units per second of song, and how far ahead we see */
const strY=s=>.14+.22*(5-s); /* low E on top */
const TOPY3=strY(0)+.2;
function h3Noise(seed,w,h,cells,periodicX){let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const oct=[];
  for(let o=0;o<4;o++){const nx=cells[0]<<o,ny=cells[1]<<o;const grid=[];for(let i=0;i<(nx+1)*(ny+1);i++)grid.push(rnd());if(periodicX)for(let y=0;y<=ny;y++)grid[y*(nx+1)+nx]=grid[y*(nx+1)];oct.push({nx,ny,grid});}
  const sm=t=>t*t*(3-2*t);const out=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0,a=.55,t=0;for(const L of oct){const fx=x/w*L.nx,fy=y/h*L.ny,ix=fx|0,iy=fy|0,tx=sm(fx-ix),ty=sm(fy-iy),k=L.nx+1;
      const A=L.grid[iy*k+ix],B=L.grid[iy*k+ix+1],C=L.grid[(iy+1)*k+ix],D=L.grid[(iy+1)*k+ix+1];v+=a*((A*(1-tx)+B*tx)*(1-ty)+(C*(1-tx)+D*tx)*ty);t+=a;a*=.5;}out[y*w+x]=v/t;}
  return out;}
function h3Cloud(seed,base,hot){const S=160,n=h3Noise(seed,S,S,[5,5]);const c=document.createElement("canvas");c.width=c.height=S;const x=c.getContext("2d");const im=x.createImageData(S,S);
  for(let i=0;i<S*S;i++){const px=i%S,py=i/S|0,dx=(px/S-.5)*2,dy=(py/S-.5)*2,f=Math.max(0,1-Math.sqrt(dx*dx+dy*dy));let a=Math.max(0,(n[i]-.36)/.42);a=Math.min(1,a*a*1.5)*f*f*(3-2*f);
    const h2=Math.min(1,Math.pow(Math.max(0,n[i]-.5)*2.2,1.6));for(let k=0;k<3;k++)im.data[i*4+k]=base[k]+(hot[k]-base[k])*h2;im.data[i*4+3]=a*255;}x.putImageData(im,0,0);return c;}
function h3Strip(seed,s){const w=512,h=40,n=h3Noise(seed,w,h,[16,2],true);const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");const im=x.createImageData(w,h);const C=SRGB[s];
  for(let i=0;i<w*h;i++){const py=i/w|0,dy=(py/(h-1)-.5)*2,fall=Math.exp(-dy*dy*3.5);const a=Math.min(1,(.4+.8*Math.max(0,n[i]-.35))*fall);for(let k=0;k<3;k++)im.data[i*4+k]=C[k]+(255-C[k])*.2*fall;im.data[i*4+3]=a*255;}
  x.putImageData(im,0,0);return c;}
function h3Tex(){if(H3.tex)return H3.tex;H3.tex={fire:[h3Cloud(7,[150,80,30],[255,235,170]),h3Cloud(19,[170,95,35],[255,245,200]),h3Cloud(31,[120,70,40],[255,220,150])],
  neb:[h3Cloud(43,[30,70,160],[120,190,255]),h3Cloud(57,[25,55,140],[140,200,255])],strip:[0,1,2,3,4,5].map(s=>h3Strip(101+s*17,s))};return H3.tex;}
const H3G={};function h3Glow(g,col,x,y,rx,ry,a){if(a<=.004||rx<.5)return;let c=H3G[col];if(!c){c=document.createElement("canvas");c.width=c.height=64;const x2=c.getContext("2d");const r=x2.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,"rgba("+col+",1)");r.addColorStop(.25,"rgba("+col+",.5)");r.addColorStop(1,"rgba("+col+",0)");x2.fillStyle=r;x2.fillRect(0,0,64,64);H3G[col]=c;}
  const ga=g.globalAlpha,op=g.globalCompositeOperation;g.globalCompositeOperation="lighter";g.globalAlpha=ga*Math.min(1,a);g.drawImage(c,x-rx,y-ry,rx*2,ry*2);g.globalAlpha=ga;g.globalCompositeOperation=op;}
const sCol=s=>SRGB[s].join(",");
/* the camera sits on a line through the fret window; zoom slides it smoothly in and out along that line */
const V3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}};
function h3CamSet(w,h,land){const K=H3.cam,m=K.mid,z=K.zoom;const D=land?[2.3,3.7,-6.6]:[.9,3.9,-6.9];const pv=[m,.6,0];const C=[pv[0]+D[0]*z,pv[1]+D[1]*z,pv[2]+D[2]*z],T=[m+(land?1.55:.7),-.1,8];
  const f=V3.norm(V3.sub(T,C)),r=V3.norm(V3.cross([0,1,0],f)),u=V3.cross(f,r);const roll=land?-.045:-.02,cr=Math.cos(roll),sr=Math.sin(roll);
  Object.assign(K,{C,f,r:[r[0]*cr+u[0]*sr,r[1]*cr+u[1]*sr,r[2]*cr+u[2]*sr],u:[u[0]*cr-r[0]*sr,u[1]*cr-r[1]*sr,u[2]*cr-r[2]*sr],F:land?Math.min(w*1.02,h*1.85):Math.min(w*1.4,h*1.35),cx:w*(land?.59:.55),cy:h*(land?.34:.47)});}
function P3(x,y,z){const K=H3.cam;const d=V3.sub([x,y,z],K.C);const zc=Math.max(.15,V3.dot(d,K.f));return[K.cx+K.F*V3.dot(d,K.r)/zc,K.cy-K.F*V3.dot(d,K.u)/zc,K.F/zc];}
function poly3(g,pts){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();}
/* a critically damped spring: glides to its target with no jerks and no overshoot */
function spring3(o,k,target,w,dt){const v=o[k+"V"]||0;const a=w*w*(target-o[k])-2*w*v;o[k+"V"]=v+a*dt;o[k]+=o[k+"V"]*dt;}
function arcPts3(a,b,disp,levels){let pts=[a,b];for(let l=0;l<levels;l++){const out=[pts[0]];for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i];const dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy)||1;const o=(Math.random()-.5)*2*disp;out.push([(p[0]+q[0])/2-dy/L*o,(p[1]+q[1])/2+dx/L*o]);out.push(q);}pts=out;disp*=.55;}return pts;}
/* the venue behind it all: a dark room and a blue cloud far off, then fiery haze that rolls in from the sides.
   How much haze and how bright follows how far into the song you are; how fast it moves follows the tempo. */
function h3Venue(g,w,h,T,pulse,E,TF,dt){const X=h3Tex();
  /* the static room is painted once per size */
  if(!H3.bg||H3.bg.w!==w||H3.bg.h!==h){const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));const x=c.getContext("2d");
    const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#11141c");bg.addColorStop(.55,"#191b24");bg.addColorStop(1,"#07080b");x.fillStyle=bg;x.fillRect(0,0,w,h);
    x.fillStyle="rgba(255,255,255,.022)";for(let i=0;i<9;i++)x.fillRect(w*(.05+i*.115),0,w*.035,h*.6);H3.bg={c,w,h};}
  g.drawImage(H3.bg.c,0,0,w,h);
  /* the haze is soft, so it's painted at a third of the size and scaled up: same look, far less work */
  const q3=3,hw=Math.max(1,Math.ceil(w/q3)),hh=Math.max(1,Math.ceil(h/q3));if(!H3.hc||H3.hc.width!==hw||H3.hc.height!==hh){H3.hc=document.createElement("canvas");H3.hc.width=hw;H3.hc.height=hh;}
  const c=H3.hc.getContext("2d");c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,hw,hh);c.globalCompositeOperation="lighter";
  const S=Math.max(hw,hh);
  X.neb.forEach((t,i)=>{const sz=S*(.55+.25*E)*(1+.05*Math.sin(T*.2*TF+i));c.globalAlpha=(.12+.5*E)*(.9+.15*pulse);c.setTransform(1,0,0,1,hw*(.5+(i?.07:-.06)*Math.sin(T*.05*TF+i)),hh*(.08+.02*i));c.rotate(T*.02*TF*(i?-1:1));c.drawImage(t,-sz/2,-sz/2,sz,sz);});
  c.setTransform(1,0,0,1,0,0);
  H3.em=[];[-1,1].forEach(side=>[.25,.55].forEach(y=>H3.em.push({x:side<0?-w*.06:w*1.06,y:h*y,side,w:w*.16,h:h*.3})));
  const want=Math.round(6+26*E),PF=H3.puff;
  while(PF.length<want){const s=H3.em[(Math.random()*H3.em.length)|0];PF.push({x:s.x+s.side*-s.w*.35,y:s.y-s.h*.2+(Math.random()-.5)*s.h*.6,vx:-s.side*(.05+Math.random()*.06),vy:-(.01+Math.random()*.03),age:0,life:5+Math.random()*4,sz:.5+Math.random()*.6,rot:Math.random()*6.3,vr:(Math.random()-.5)*.3,tex:(Math.random()*3)|0});}
  if(PF.length>want+6)PF.splice(0,PF.length-want-6);
  const M=Math.min(w,h);
  for(let i=PF.length-1;i>=0;i--){const q=PF[i];q.age+=dt*TF/q.life;if(q.age>=1){PF.splice(i,1);continue;}
    q.x+=q.vx*w*dt*TF*(1-.5*q.age);q.y+=q.vy*h*dt*TF;q.rot+=q.vr*dt*TF;q.vx*=Math.pow(.92,dt*TF);
    const sz=M*q.sz*(.55+1.05*q.age)*(1+.04*pulse)/q3;c.globalAlpha=Math.sin(Math.PI*q.age)*(.16+.46*E);c.setTransform(1,0,0,1,q.x/q3,q.y/q3);c.rotate(q.rot);c.drawImage(X.fire[q.tex],-sz/2,-sz/2,sz,sz);
    if(Math.random()<E*.35*TF*dt*10)H3.emb.push({x:q.x+(Math.random()-.5)*sz*q3*.6,y:q.y+(Math.random()-.5)*sz*q3*.5,t:0,life:.4+Math.random()*.7});}
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  /* embers: a soft glow in the haze layer and a crisp spark on top */
  for(let i=H3.emb.length-1;i>=0;i--){const p=H3.emb[i];p.t+=dt*TF;if(p.t>p.life){H3.emb.splice(i,1);continue;}p.a=Math.sin(Math.PI*p.t/p.life);p.y-=8*dt*TF;c.fillStyle="rgba(255,200,120,"+(.5*p.a)+")";c.fillRect(p.x/q3-1,p.y/q3-1,2,2);}
  if(H3.emb.length>200)H3.emb.splice(0,H3.emb.length-200);
  g.save();g.globalCompositeOperation="lighter";g.drawImage(H3.hc,0,0,w,h);H3.emb.forEach(p=>{g.fillStyle="rgba(255,240,200,"+p.a+")";g.fillRect(p.x-1,p.y-1,2,2);});g.restore();}
const GF3=[[[0,1,2,3],"front"],[[5,4,7,6],"back"],[[3,2,6,7],"top"],[[0,1,5,4],"bottom"],[[1,5,6,2],"side"],[[4,0,3,7],"side"]];
/* a note gem: small, bright, glassy 3D block that tilts and turns a little as it flies in, then settles square as it lands */
function h3Gem(g,n,e,Z,now,pulse,a,lit,missed,isCur){const near=Math.max(0,Math.min(1,1-Z/(ZS*.55)));const hw=.3,hh=.065,hd=.11,sw=1+.05*pulse*(1-near);
  const k=1-near*near,roll=.16*Math.sin(e.beat*2.3+now/700)*k,yaw=.22*Math.sin(e.beat*1.7+n.s+now/900)*k,pitch=.12*k;
  const cr=Math.cos(roll),sr=Math.sin(roll),cyw=Math.cos(yaw),syw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);const cx=n.fret-.5,cy=strY(n.s),cz=Z;
  const W3=(dx,dy,dz)=>{dx*=sw;dy*=sw;dz*=sw;const x=dx*cr-dy*sr,y=dx*sr+dy*cr;const x2=x*cyw+dz*syw,z2=-x*syw+dz*cyw;const y2=y*cp-z2*sp,z3=y*sp+z2*cp;return P3(cx+x2,cy+y2,cz+z3);};
  const C=[W3(-hw,-hh,-hd),W3(hw,-hh,-hd),W3(hw,hh,-hd),W3(-hw,hh,-hd),W3(-hw,-hh,hd),W3(hw,-hh,hd),W3(hw,hh,hd),W3(-hw,hh,hd)];const ctr=P3(cx,cy,cz),sc=ctr[2];const col=sCol(n.s),m=missed?.4:1;
  const fl=P3(cx,0,cz),bt=P3(cx,cy-hh,cz);g.strokeStyle=rgba(n.s,.5*a);g.lineWidth=Math.max(1,sc*.014);g.beginPath();g.moveTo(bt[0],bt[1]);g.lineTo(fl[0],fl[1]);g.stroke();
  h3Glow(g,col,fl[0],fl[1],sc*.3,sc*.05,.45*a);h3Glow(g,col,ctr[0],ctr[1],sc*.6,sc*.3,((lit?1:.45+.2*pulse)+(isCur?.3+.25*Math.sin(now/150):0))*a*m);
  const faces=GF3.map(([ix,kind])=>{const q=ix.map(i=>C[i]);const ar=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);return{q,kind,ar};}).filter(f=>f.ar<0);
  const lw=Math.max(1,sc*.012);let fr=null;
  faces.forEach(f=>{poly3(g,f.q);if(f.kind==="front"||f.kind==="back"){fr=f.kind==="front"?f:fr;g.fillStyle=lit&&!missed?rgbaL(n.s,.6,a):rgbaL(n.s,.12,.7*a*m);}
    else if(f.kind==="top")g.fillStyle=rgbaL(n.s,.5,.8*a*m);else g.fillStyle=rgba(n.s,.55*a*m);g.fill();g.lineWidth=lw;g.strokeStyle=rgbaL(n.s,.55,a*m);g.stroke();});
  if(fr){const q=fr.q;/* glossy upper half of the glass */g.fillStyle="rgba(255,255,255,"+(.28*a*m)+")";g.beginPath();g.moveTo(q[3][0],q[3][1]);g.lineTo(q[2][0],q[2][1]);g.lineTo((q[2][0]+q[1][0])/2,(q[2][1]+q[1][1])/2);g.lineTo((q[3][0]+q[0][0])/2,(q[3][1]+q[0][1])/2);g.closePath();g.fill();
    poly3(g,q);g.lineWidth=Math.max(1.6,sc*.03);g.strokeStyle="rgba(255,255,255,"+(.75*a*m)+")";g.stroke();}
  if(harmOf(n)&&fr){g.strokeStyle="rgba(255,255,255,"+a+")";g.lineWidth=1.5;const p=ctr;g.beginPath();g.moveTo(p[0],p[1]-sc*.1);g.lineTo(p[0]+sc*.08,p[1]);g.lineTo(p[0],p[1]+sc*.1);g.lineTo(p[0]-sc*.08,p[1]);g.closePath();g.stroke();}
  return {sc,top:P3(cx,cy+hh+.1,cz-hd),right:P3(cx+hw+.06,cy,cz)};}
const harmOf=n=>!!(n.fx&&n.fx.hm);
function hwDraw(){if(!TP.parsed)return;hwLayout();hwGeo();if(!HW.prep||HW.prep.src!==TP.parsed)hwPrepare();artFor();
  const g=HW.g,w=HW.w,h=HW.h,dpr=HW.dpr;g.setTransform(dpr,0,0,dpr,0,0);const now=performance.now();const dt=Math.min(.1,(now-(HW.last||now))/1000);HW.last=now;
  const ev=TP.parsed.events,s=spb(),land=HW.land,K=H3.cam;
  let target=visBeat();if(TP.mode==="wait"&&ev[TP.wi])target=ev[TP.wi].beat;
  if(TP.playing||Math.abs(target-HW.vb)>8)HW.vb=target;else HW.vb+=(target-HW.vb)*Math.min(1,dt*9);const vb=HW.vb;
  if(TP.playing&&!HW.was){HW.playT=REC.on?now-2000:now;HW.startBeat=REC.on?vb:vb+(TP.rh.bpb||4);H3.flash=[];if(TP.done<HW.scored||TP.done===TP.next){HW.scored=TP.done;HW.streak=0;}}HW.was=TP.playing;
  const beatPh=((vb%1)+1)%1,active=TP.playing||TP.mode==="wait";const pulse=active?Math.exp(-beatPh*5):.15;
  if(TP.done<HW.scored)HW.scored=TP.done;
  if(Mic.on&&TP.mode==="play"){for(;HW.scored<TP.done;HW.scored++){const e=ev[HW.scored];if(!e)break;if(e.hit){HW.streak++;if(HW.streak>HW.best)HW.best=HW.streak;if([10,25,50,100,150,200,300].includes(HW.streak))hwPop(HW.streak+" note streak");}else{if(HW.streak>=10)hwPop("Streak ended",1);HW.streak=0;}}}else HW.scored=TP.done;
  /* what's on the highway right now (z in seconds ahead, Z in world units) */
  const iNow=Math.max(0,idxAt(vb-1e-6));const items=[];for(let i=Math.max(0,iNow-3);i<ev.length;i++){const e=ev[i];const z=(e.beat-vb)*s;if(z>LOOK)break;const zEnd=z+Math.max(.08,e.dur*s);if(zEnd<-.35)continue;items.push({e,i,z,zEnd,Z:z*ZS,ZE:zEnd*ZS});}
  /* camera: only re-aim when upcoming notes leave the current frets, then glide there on springs */
  let lo=99,hi=-1,busy=0,vl=99,vh=-1;items.forEach(it=>{it.e.notes.forEach(n=>{const fs=[n.fret,n._slideTo!=null?n._slideTo:n.fret].filter(f=>f>0);fs.forEach(f=>{vl=Math.min(vl,f-1);vh=Math.max(vh,f);if(it.z>-.05&&it.z<1.4){lo=Math.min(lo,f);hi=Math.max(hi,f);}});});if(it.z>0&&it.z<2.2)busy+=it.e.notes.length;});
  if(hi>=0&&(lo-1<K.tLo-.01||hi>K.tHi+.01||hi-lo<K.tHi-K.tLo-3.5)){K.tLo=lo-1;K.tHi=Math.max(hi,lo+3);}
  /* after a jump (start over, skip, seek) cut straight to the new spot instead of sliding across the neck */
  if(Math.abs(vb-(HW.camB??vb))>4){if(hi>=0){K.tLo=lo-1;K.tHi=Math.max(hi,lo+3);}["lo","hi","mid","vLo","vHi"].forEach(k=>{K[k+"V"]=0;});K.lo=K.tLo;K.hi=K.tHi;K.mid=(K.tLo+K.tHi)/2;if(vh>=0){K.vLo=Math.min(vl,K.tLo);K.vHi=Math.max(vh,K.tHi);}H3.flash=[];H3.sparks=[];H3.fwl={};}
  HW.camB=vb;
  const sdt=Math.min(dt,1/30);spring3(K,"lo",K.tLo,2.4,sdt);spring3(K,"hi",K.tHi,2.4,sdt);spring3(K,"mid",(K.tLo+K.tHi)/2,1.3,sdt);
  if(vh>=0){spring3(K,"vLo",Math.min(vl,K.tLo),1.8,sdt);spring3(K,"vHi",Math.max(vh,K.tHi),1.8,sdt);}
  spring3(K,"zoom",Math.max(.95,Math.min(1.5,1.22+.07*(K.tHi-K.tLo-4)-.14*Math.min(1,busy/7))),.75,sdt);h3CamSet(w,h,land);
  const aL=K.lo,aH=K.hi;
  /* the haze builds over the song and moves at its tempo */
  const tot3=HW.prep.tot||1,prog=Math.max(0,Math.min(1,vb/tot3)),bld=Math.min(1,prog*1.5),E=Math.min(1,.06+.9*bld*bld*(3-2*bld));const TF=Math.max(.5,Math.min(1.8,(60/Math.max(.2,s))/110));
  HW.hT=(HW.hT||0)+dt*(active?1:.3);h3Venue(g,w,h,HW.hT,pulse,E,TF,dt*(active?1:.3));
  const intro=ease3((now-HW.playT)/950);g.save();g.globalAlpha=.25+.75*intro;g.translate(0,(1-intro)*h*.18);
  /* the lane: a dark slab with cyan lane lines, only as wide as the notes need */
  const L0=Math.min(aL,K.vLo)-.6,R0=Math.max(aH,K.vHi)+.6;
  {const a=P3(L0,0,0),b=P3(R0,0,0),c=P3(R0,0,ZMAX3),d=P3(L0,0,ZMAX3);g.fillStyle="rgba(4,8,14,.55)";poly3(g,[a,b,c,d]);g.fill();const fg=g.createLinearGradient(0,d[1],0,a[1]);fg.addColorStop(0,"rgba(10,30,50,0)");fg.addColorStop(.2,"rgba(10,32,52,.75)");fg.addColorStop(1,"rgba(8,26,42,.95)");g.fillStyle=fg;g.fill();}
  for(let f=Math.ceil(L0);f<=R0;f++){const a=P3(f,0,0),b=P3(f,0,ZMAX3);const inA=f>=aL-.01&&f<=aH+.01;const lg=g.createLinearGradient(b[0],b[1],a[0],a[1]);lg.addColorStop(0,"rgba(60,220,230,0)");lg.addColorStop(.35,"rgba(60,220,230,"+(inA?.55:.25)+")");lg.addColorStop(1,"rgba(90,235,240,"+(inA?.9:.4)+")");g.strokeStyle=lg;g.lineWidth=inA?1.8:1.1;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}
  [L0,R0].forEach(x=>{const a=P3(x,0,0),b=P3(x,.12,0),c=P3(x,.12,ZMAX3),d=P3(x,0,ZMAX3);g.fillStyle="rgba(40,140,170,.25)";poly3(g,[a,b,c,d]);g.fill();const eg=g.createLinearGradient(c[0],c[1],b[0],b[1]);eg.addColorStop(0,"rgba(100,230,240,0)");eg.addColorStop(1,"rgba(100,230,240,.7)");g.strokeStyle=eg;g.lineWidth=1.4;g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.stroke();});
  const bpb=TP.rh.bpb||4;for(let b=Math.ceil(vb);(b-vb)*s<LOOK;b++){if(b<0)continue;const Z=(b-vb)*s*ZS;const a=P3(L0,.01,Z),c=P3(R0,.01,Z);const bar=(b%bpb)===0;g.strokeStyle="rgba(110,220,240,"+((bar?.35:.12)*Math.min(1,(ZMAX3-Z)/6))+")";g.lineWidth=bar?2:1;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(c[0],c[1]);g.stroke();}
  /* sustain trails: bends rise, slides slant, vibrato wobbles */
  items.forEach(it=>{const long=it.zEnd-it.z>=.3;it.e.notes.forEach(n=>{const sl=n._slideTo!=null;if(!long&&!sl)return;const fx=n.fx||{};
    const x0=n.fret?n.fret-.5:(aL+aH)/2,x1=sl?(n._slideTo?n._slideTo-.5:x0):x0,y0=strY(n.s);const rise=fx.b?Math.min(.3,fx.b/100*.15):0;const z1=Math.max(0,it.Z),z2=Math.min(ZMAX3,Math.max(it.Z+1.5,it.ZE));if(z2<=z1)return;
    const tA=(z1-it.Z)/Math.max(.01,it.ZE-it.Z);const hw=n.fret?.09:.35;const L=[],R=[];for(let q=0;q<=14;q++){const u=tA+(1-tA)*q/14;const Z=it.Z+(it.ZE-it.Z)*u;if(Z<z1-1e-6||Z>z2+1e-6)continue;
      const x=x0+(x1-x0)*u,y=y0+rise*Math.min(1,u*2.5)+(fx.v?Math.sin(u*28)*.025:0);L.push(P3(x-hw,y,Z));R.push(P3(x+hw,y,Z));}
    if(L.length<2)return;const sg=g.createLinearGradient(L[L.length-1][0],L[L.length-1][1],L[0][0],L[0][1]);sg.addColorStop(0,rgba(n.s,.08));sg.addColorStop(1,rgba(n.s,.55));g.fillStyle=sg;g.beginPath();L.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));for(let i=R.length-1;i>=0;i--)g.lineTo(R[i][0],R[i][1]);g.closePath();g.fill();
    g.save();g.globalCompositeOperation="lighter";g.lineCap="round";g.strokeStyle=rgbaL(n.s,.6,.6);g.lineWidth=Math.max(1.5,Math.abs(L[0][0]-R[0][0])*.3);g.beginPath();L.forEach((p,i)=>{const mx=(p[0]+R[i][0])/2,my=(p[1]+R[i][1])/2;i?g.lineTo(mx,my):g.moveTo(mx,my);});g.stroke();g.restore();});});
  /* notes and chord frames, far to near */
  g.textAlign="center";
  for(let k=items.length-1;k>=0;k--){const it=items[k],e=it.e,z=it.z,Z=it.Z;if(z<-.02)continue;const fade=Math.min(1,(LOOK-z)/.45);const isCur=TP.mode==="wait"&&it.i===TP.wi;const lit=z<.06||isCur;const missed=Mic.on&&TP.mode==="play"&&e.miss;const a=missed?fade*.4:fade;
    const frets=e.notes.filter(n=>n.fret>0).map(n=>n.fret);
    if(e.notes.length>=2){const fl=frets.length?Math.min(...frets)-1:aL,fh=frets.length?Math.max(...frets):aH;const p0=P3(fl,-.04,Z),p1=P3(fh,-.04,Z),p2=P3(fh,TOPY3,Z),p3=P3(fl,TOPY3,Z);
      g.fillStyle="rgba(150,235,255,"+((e._rep?.1:.06)*fade)+")";poly3(g,[p0,p1,p2,p3]);g.fill();g.strokeStyle="rgba(200,250,255,"+(.65*fade)+")";g.lineWidth=Math.max(1.2,p0[2]*.02);g.stroke();
      const cn=hwChordName(e);if(cn&&!e._rep&&z<LOOK*.55){const fs=Math.round(Math.max(12,p3[2]*.28));g.save();g.textAlign="right";g.font="800 "+fs+"px "+FN;g.lineWidth=4;g.strokeStyle="rgba(0,0,0,"+(.6*fade)+")";g.strokeText(cn,p3[0]-6,(p3[1]+p0[1])/2+fs*.35);g.fillStyle="rgba(240,252,255,"+fade+")";g.fillText(cn,p3[0]-6,(p3[1]+p0[1])/2+fs*.35);g.restore();}
      if(e._rep)continue;}
    e.notes.forEach(n=>{const fx=n.fx||{};
      if(n.fret===0){const y=strY(n.s);const p=P3(aL+.1,y,Z),q=P3(aH-.1,y,Z),pb=P3(aL+.1,y-.05,Z);const hh=Math.max(4,Math.abs(pb[1]-p[1])*2);h3Glow(g,sCol(n.s),(p[0]+q[0])/2,(p[1]+q[1])/2,Math.abs(q[0]-p[0])*.6,hh*3,(lit?.9:.45)*a);
        g.beginPath();g.moveTo(p[0],p[1]-hh/2);g.lineTo(q[0],q[1]-hh/2);g.lineTo(q[0],q[1]+hh/2);g.lineTo(p[0],p[1]+hh/2);g.closePath();g.fillStyle=lit?"rgba(255,255,255,"+a+")":rgbaL(n.s,.35,.85*a);g.fill();g.lineWidth=1.5;g.strokeStyle=rgbaL(n.s,.5,a);g.stroke();return;}
      const r=h3Gem(g,n,e,Z,now,pulse,a,lit,missed,isCur);
      if(r.sc>30){const fs=Math.round(Math.max(11,r.sc*.2));g.font="900 "+fs+"px "+FN;g.textAlign="center";g.lineWidth=3;g.strokeStyle="rgba(0,0,0,"+(.75*a)+")";g.strokeText(String(n.fret),r.top[0],r.top[1]);g.fillStyle="rgba(255,215,90,"+a+")";g.fillText(String(n.fret),r.top[0],r.top[1]);
        let tx=r.right[0]+3,ty=r.right[1];g.textAlign="left";g.font="800 "+Math.round(fs*.72)+"px "+FN;g.fillStyle="rgba(255,255,255,"+a+")";
        if(fx.b){g.fillText("↑"+fmtBend(fx.b),tx,ty);tx+=g.measureText("↑"+fmtBend(fx.b)).width+4;}
        if(n._hopo){g.fillStyle=rgbaL(n.s,.4,a);g.fillText(n._hopo==="h"?"H":"P",tx,ty);tx+=fs*.7;}
        if(fx.pm){g.fillStyle="rgba(230,240,245,"+(.9*a)+")";g.fillText("PM",tx,ty);}
        g.textAlign="center";}});}
  /* the fretboard at the hit line: inlay dots, metal fret posts that light up around the next note, fret numbers */
  const lit={},on=[0,0,0,0,0,0],ring=[0,0,0,0,0,0];
  items.forEach(it=>{const zz=TP.mode==="wait"?(it.i===TP.wi?.01:9):it.z;it.e.notes.forEach(n=>{if(zz>0&&zz<.6){const k=1-zz/.6;if(n.fret>0){lit[n.fret-1]=Math.max(lit[n.fret-1]||0,k*.8);lit[n.fret]=Math.max(lit[n.fret]||0,k*.8);}on[n.s]=Math.max(on[n.s],k);}if(it.z<=0&&it.zEnd>0)ring[n.s]=Math.max(ring[n.s],Math.min(1,it.zEnd/.6));});});
  const bL=Math.max(0,Math.floor(K.mid-10)),bR=Math.min(24,Math.ceil(K.mid+10));
  [3,5,7,9,15,17,19,21].forEach(f=>{if(f<bL||f>bR)return;const p=P3(f-.5,(strY(2)+strY(3))/2,0);h3Glow(g,"230,190,90",p[0],p[1],p[2]*.14,p[2]*.14,.25);g.fillStyle="rgba(210,180,90,.45)";g.beginPath();g.arc(p[0],p[1],p[2]*.07,0,6.283);g.fill();});
  if(12>=bL&&12<=bR)[[1,2],[3,4]].forEach(([s1,s2])=>{const p=P3(11.5,(strY(s1)+strY(s2))/2,0);g.fillStyle="rgba(210,180,90,.45)";g.beginPath();g.arc(p[0],p[1],p[2]*.06,0,6.283);g.fill();});
  for(let f=bL;f<=bR;f++){const a=P3(f,-.12,0),b=P3(f,TOPY3+.22,0);const pw=Math.max(1.6,a[2]*.025);const inA=f>=aL-.01&&f<=aH+.01;const al=f===0?1:inA?.9:.55;
    const mg=g.createLinearGradient(a[0]-pw,0,a[0]+pw,0);mg.addColorStop(0,"rgba(60,45,35,"+al+")");mg.addColorStop(.4,f===0?"rgba(240,236,228,1)":"rgba(205,185,160,"+al+")");mg.addColorStop(1,"rgba(55,40,30,"+al+")");
    g.strokeStyle=mg;g.lineWidth=f===0?pw*2.2:pw;g.lineCap="round";g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.fillStyle="rgba(215,200,180,"+al+")";g.beginPath();g.arc(b[0],b[1],pw*.9,0,6.283);g.fill();
    const hit=H3.fwl[f];let k=lit[f]||0,hk=0;if(hit){const u=(now-hit)/800;if(u>=1)delete H3.fwl[f];else hk=(1-u)*(1-u);}k=Math.max(k,hk);
    if(k>.02){g.save();g.globalCompositeOperation="lighter";g.strokeStyle="rgba(255,70,110,"+(.28*k)+")";g.lineWidth=pw*7;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.strokeStyle="rgba(255,150,170,"+(.75*k)+")";g.lineWidth=pw*2.6;g.stroke();g.strokeStyle="rgba(255,255,255,"+k+")";g.lineWidth=pw*1.1;g.stroke();
      if(hk>.05){const n2=2+Math.round(hk*4);for(let i=0;i<n2;i++){const u0=Math.random(),u1=Math.min(1,u0+.06+Math.random()*.12);const p=[a[0]+(b[0]-a[0])*u0,a[1]+(b[1]-a[1])*u0],q=[a[0]+(b[0]-a[0])*u1,a[1]+(b[1]-a[1])*u1];
        const pts=arcPts3(p,q,pw*2.4,4);g.strokeStyle="rgba(255,170,200,"+(.75*hk)+")";g.lineWidth=Math.max(1,pw*.6);g.beginPath();pts.forEach((pp,j)=>j?g.lineTo(pp[0],pp[1]):g.moveTo(pp[0],pp[1]));g.stroke();g.strokeStyle="rgba(255,255,255,"+(.9*hk)+")";g.lineWidth=Math.max(.6,pw*.25);g.stroke();}}
      g.restore();}}
  g.lineCap="butt";g.textAlign="center";g.textBaseline="middle";
  for(let f=Math.max(1,bL);f<=bR;f++){const p=P3(f-.5,-.42,0);if(p[0]<-30||p[0]>w+30)continue;const fs=Math.round(Math.max(10,Math.min(40,p[2]*.32)));const inA=f-.5>aL&&f-.5<aH;g.font="900 "+fs+"px "+FN;
    if(inA){h3Glow(g,"255,190,40",p[0],p[1],fs*.9,fs*.7,.35);g.fillStyle="#FFC93A";}else g.fillStyle="rgba(60,170,160,.55)";g.fillText(String(f),p[0],p[1]);}
  g.textBaseline="alphabetic";
  /* strings: thin and quiet; the one about to be played wakes up with a soft colored haze */
  {const X=h3Tex();const x0=K.mid-15,x1=K.mid+15;HW.ant=HW.ant||[0,0,0,0,0,0];
    for(let si=0;si<6;si++){HW.ant[si]+=(Math.max(on[si],ring[si])-HW.ant[si])*Math.min(1,dt*10);const kk=HW.ant[si];const y=strY(si);const A=P3(x0,y,0),B=P3(x1,y,0);const ang=Math.atan2(B[1]-A[1],B[0]-A[0]),len=Math.hypot(B[0]-A[0],B[1]-A[1]);const sc=P3(K.mid,y,0)[2];
      g.save();g.translate(A[0],A[1]);g.rotate(ang);
      if(kk>.03){g.globalCompositeOperation="lighter";g.globalAlpha=.75*kk;const th=sc*.32;const off=((HW.hT*30*(1+si*.1))%512+512)%512;const tile=len/3;for(let i=-1;i<4;i++)g.drawImage(X.strip[si],i*tile-off/512*tile,-th/2,tile+1,th);g.globalAlpha=1;g.globalCompositeOperation="source-over";}
      const amp=ring[si]*1.8;g.strokeStyle=rgbaL(si,.15*kk,.42+.5*kk);g.lineWidth=Math.max(1.1,sc*.014)*(1+kk*.6);g.beginPath();for(let x=0;x<=len;x+=(amp?14:len)){const yy=amp?Math.sin(x*.18+now*.05)*amp*Math.sin(Math.PI*x/len):0;x?g.lineTo(x,yy):g.moveTo(x,yy);}g.stroke();g.restore();}}
  /* finger badges for what's about to be played */
  {const span=Math.max(1,Math.round(aH)-Math.round(aL));const fr=land?10:9;g.font="900 "+(land?13:12)+"px "+FN;g.textAlign="center";g.textBaseline="middle";
    items.forEach(it=>{const zz=TP.mode==="wait"?(it.i===TP.wi?0:9):it.z;if(zz>.55||zz<-.05)return;const a=1-Math.max(0,zz)/.55;it.e.notes.forEach(n=>{if(!n.fret)return;const fi=Math.max(1,Math.min(4,n.fret-Math.round(aL)-(span>4?Math.floor((span-4)/2):0)));const p=P3(n.fret-.2,strY(n.s),0);
      const bx=p[0]+fr,by=p[1];g.fillStyle="rgba(0,0,0,"+(.75*a)+")";g.beginPath();g.arc(bx,by,fr,0,6.283);g.fill();g.lineWidth=1.5;g.strokeStyle=rgba(n.s,a);g.stroke();g.fillStyle="rgba(255,255,255,"+a+")";g.fillText(String(fi),bx,by+.5);});});g.textBaseline="alphabetic";}
  /* a note landing: its fret posts flare with static, the string blooms, sparks fly */
  if(TP.playing&&Math.abs(vb-(HW.fxBeat||0))<2){const lastB=HW.fxBeat;for(let i=Math.max(0,iNow-2);i<ev.length;i++){const e=ev[i];if(e.beat>vb)break;if(e.beat<=lastB)continue;if(e._rep&&!e.hit)continue;
      e.notes.forEach(n=>{if(n.fret>0){H3.fwl[n.fret-1]=now;H3.fwl[n.fret]=now;}const p=P3(n.fret?n.fret-.5:(aL+aH)/2,strY(n.s),0);H3.flash.push({x:p[0],y:p[1],t:now,s:n.s,sc:p[2],hit:!!e.hit});
        const nP=e.hit?18:12;for(let q=0;q<nP;q++){const an=-Math.PI*(.08+.84*Math.random()),sp=((e.hit?200:140)+Math.random()*300)*p[2]/90;H3.sparks.push({x:p[0],y:p[1],vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,t:now,life:400+Math.random()*400,s:n.s,w:Math.random()<.3});}});}
    HW.fxBeat=vb;if(H3.sparks.length>360)H3.sparks.splice(0,H3.sparks.length-360);if(H3.flash.length>40)H3.flash.splice(0,H3.flash.length-40);}else HW.fxBeat=vb;
  H3.flash=H3.flash.filter(f=>now-f.t<520);H3.flash.forEach(f=>{const u=(now-f.t)/520,big=f.hit?1.3:1;h3Glow(g,"255,255,255",f.x,f.y,f.sc*(.35+.4*u)*big,f.sc*(.2+.2*u)*big,(1-u)*(1-u));h3Glow(g,sCol(f.s),f.x,f.y,f.sc*(.8+.6*u)*big,f.sc*(.28+.2*u),.85*(1-u));});
  if(H3.sparks.length){g.save();g.globalCompositeOperation="lighter";g.lineCap="round";
    H3.sparks=H3.sparks.filter(q=>{const age=now-q.t;if(age>q.life)return false;q.vy+=1000*dt;q.vx*=Math.pow(.35,dt);q.x+=q.vx*dt;q.y+=q.vy*dt;const a=1-age/q.life;g.strokeStyle=q.w?"rgba(255,255,255,"+a+")":rgbaL(q.s,.45,a);g.lineWidth=q.w?1.4:2;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*.03,q.y-q.vy*.03);g.stroke();return true;});g.restore();}
  if(TP.mode==="wait"&&ev[TP.wi]){ev[TP.wi].notes.forEach(n=>{const p=P3(n.fret?n.fret-.5:(aL+aH)/2,strY(n.s),0);const pu=.5+.5*Math.sin(now/170);g.strokeStyle=rgba(n.s,.5+.5*pu);g.lineWidth=2.5;g.beginPath();g.arc(p[0],p[1],p[2]*.22+pu*6,0,6.283);g.stroke();});}
  g.restore();
  /* song map across the top: one block per section */
  let stR=0,stB=0;{const st=$("ytStage");if(HW.full&&st&&!st.hidden){const a=st.getBoundingClientRect(),c=$("hwCv").getBoundingClientRect();stR=a.right-c.left;stB=a.bottom-c.top;}}
  let bwid=land?w*.4:w-28,pad=(w-bwid)/2;if(land&&stR&&pad<stR+16){pad=stR+16;bwid=Math.max(120,Math.min(w*.4,w-pad-70));}
  const P=HW.prep,bw=bwid,by=(!land&&stB?stB+8:land?12:8),bh=land?15:13,tot=P.tot;
  P.ph.forEach((p,j)=>{const x0=pad+bw*p.a/tot,x1=pad+bw*p.b/tot,ww=Math.max(1,x1-x0-3);const dens=Math.min(1,(p.n/Math.max(.5,p.b-p.a))/P.mx);const cur=vb>=p.a&&vb<p.b,done=vb>=p.b;
    g.fillStyle=done?"rgba(205,60,255,.95)":cur?"rgba(120,40,170,.85)":"rgba(90,30,130,"+(.35+.35*dens)+")";g.fillRect(x0,by,ww,bh);
    if(cur){const fr=(vb-p.a)/(p.b-p.a);g.fillStyle="rgba(235,110,255,.95)";g.fillRect(x0,by,ww*fr,bh);g.strokeStyle="#FFB0FF";g.lineWidth=1.5;g.strokeRect(x0-.5,by-.5,ww+1,bh+1);}
    g.fillStyle="rgba(255,255,255,.08)";g.fillRect(x0,by,ww,2);});
  g.fillStyle="rgba(255,255,255,.12)";g.fillRect(pad,by+bh+4,bw,2);g.fillStyle="#FF9A1F";g.fillRect(pad,by+bh+4,bw*Math.max(0,Math.min(1,vb/tot)),2);
  /* lyrics and song info, top left */
  {const hasL=TP.lyr&&TP.lyr.length;const lx=land?(stR?stR+16:16):14,ly=land?(hasL?32:26):(hasL?P3(H3.cam.mid,-.42,0)[1]+(HW.full?34:26):by+bh+22),mw=land?w*.27:w-28;let yy=hwLyrics(g,vb,lx,ly,mw,land);const m=artMeta();
    if(land||!hasL){g.textAlign="left";g.font="700 "+(land?12:11)+"px "+FN;g.fillStyle="rgba(255,255,255,.62)";let s=[m.title,m.artist].filter(Boolean).join(" · ");while(s.length>2&&g.measureText(s).width>mw)s=s.slice(0,-2)+"…";g.fillText(s,lx,yy+(TP.lyr&&TP.lyr.length?2:0));}}
  /* section banner */
  const pi=P.ph.findIndex(p=>vb>=p.a&&vb<p.b);if(pi!==HW.secIdx){if(HW.secIdx!==-1&&(TP.playing||TP.mode==="wait")&&P.ph[pi]&&P.ph[pi].name)HW.banner={t:now,name:P.ph[pi].name};HW.secIdx=pi;}
  if(HW.banner){const u=(now-HW.banner.t)/2400;if(u>1)HW.banner=null;else{const inn=ease3(u/.18),out=u>.8?1-(u-.8)/.2:1;const x=-w*.4+(w*.4+(land?18:14))*inn;const y=h*(land?.5:.4);g.save();g.globalAlpha=out;
      g.font="400 "+(land?64:50)+"px "+FBR;g.textAlign="left";const tw=g.measureText(HW.banner.name).width;const bgx=g.createLinearGradient(x-20,0,x+tw+60,0);bgx.addColorStop(0,"rgba(0,0,0,0)");bgx.addColorStop(.15,"rgba(0,20,18,.65)");bgx.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=bgx;g.fillRect(x-20,y-(land?46:36),tw+80,land?62:50);
      g.fillStyle="#EFFFFC";g.shadowColor="#3FF5E6";g.shadowBlur=18;g.fillText(HW.banner.name,x,y);g.shadowBlur=0;g.fillStyle="#3FF5E6";g.fillRect(x,y+8,Math.min(tw,140),3);g.restore();}}
  /* streak and accuracy */
  if(Mic.on&&TP.mode==="play"&&TP.done>0){const acc=Math.round(100*TP.hits/TP.done);g.textAlign="right";g.font="900 "+(land?30:24)+"px "+FN;g.fillStyle="#fff";g.shadowColor="#000";g.shadowBlur=8;g.fillText(acc+"%",w-pad,by+bh+(land?44:36));
    g.font="800 "+(land?13:11)+"px "+FN;g.fillStyle=HW.streak>=10?"#7DF9FF":"rgba(220,235,240,.85)";g.fillText(HW.streak+" note streak",w-pad,by+bh+(land?62:52));g.shadowBlur=0;g.textAlign="center";}
  HW.pops=HW.pops.filter(p=>now-p.t<1900);HW.pops.forEach((p,i)=>{const u=(now-p.t)/1900;const sc=1+.35*(1-ease3(u/.2));const a=u<.75?1:1-(u-.75)/.25;g.save();g.translate(w/2,h*(land?.3:.28)+i*34);g.scale(sc,sc);g.globalAlpha=a;
    g.font="900 "+(land?34:26)+"px "+FN;g.textAlign="center";g.lineWidth=6;g.strokeStyle="rgba(0,0,0,.6)";g.strokeText(p.text,0,0);g.fillStyle=p.dim?"#B9C6CC":"#7DF9FF";g.shadowColor=p.dim?"#000":"#00E5FF";g.shadowBlur=20;g.fillText(p.text,0,0);g.restore();});
  /* count-in */
  if(TP.playing){const left=HW.startBeat-vb;if(left>0&&left<=(TP.rh.bpb||4)+.01){const n=Math.ceil(left-1e-6),fr=n-left;const sc=1.5-.5*ease3(fr*2.5),a=1-Math.max(0,fr-.6)/.4;g.save();g.translate(w/2,h*.45);g.scale(sc,sc);g.globalAlpha=Math.max(0,a);
      g.font="900 "+(land?110:84)+"px "+FN;g.textAlign="center";g.textBaseline="middle";g.fillStyle="#EFFFFC";g.shadowColor="#3FF5E6";g.shadowBlur=30;g.fillText(String(n),0,0);g.restore();}}
  /* paused */
  if(!TP.playing&&TP.mode!=="wait"&&vb>.05&&vb<tot-.05){g.fillStyle="rgba(0,0,0,.28)";g.fillRect(0,0,w,h);}
  const vg=g.createRadialGradient(w/2,h*.55,Math.min(w,h)*.38,w/2,h*.55,Math.max(w,h)*.8);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.6)");g.fillStyle=vg;g.fillRect(0,0,w,h);
  hwHudSync();}
/* ---------- switching views and going full screen ---------- */
function hwSetView(v){HW.view=v;try{localStorage.setItem("fw-view",v);}catch(e){}const hw=v==="hw";$("nkBox").classList.toggle("hwv",hw);$("hwCv").hidden=!hw;$("neckCv").hidden=hw;$("nkBadge").hidden=hw;$("hwFullBtn").hidden=!hw;
  $("tpViewChip").textContent=hw?"Highway view":"Neck view";$("tpViewChip").setAttribute("aria-pressed","true");HW.w=0;NK.w=0;if(!hw&&HW.full)hwFull(false);}
$("tpViewChip").addEventListener("click",()=>hwSetView(HW.view==="hw"?"neck":"hw"));
const native=()=>window.FretworkNative||null;
function hwFull(on,fromTap){const box=$("nkBox");if(on===HW.full)return;
  if(on){const r=box.getBoundingClientRect();const ph=document.createElement("div");ph.style.height=r.height+"px";ph.className="nkph";box.parentNode.insertBefore(ph,box);HW.ph=ph;
    box.style.transition="none";Object.assign(box.style,{position:"fixed",left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px",zIndex:"96",margin:"0"});box.classList.add("full");void box.offsetWidth;
    HW.full=true;document.body.classList.add("hw-full");HW.w=0;
    requestAnimationFrame(()=>{box.style.transition="left .5s cubic-bezier(.2,.8,.2,1),top .5s cubic-bezier(.2,.8,.2,1),width .5s cubic-bezier(.2,.8,.2,1),height .5s cubic-bezier(.2,.8,.2,1),border-radius .5s";
      Object.assign(box.style,{left:"0px",top:"0px",width:window.innerWidth+"px",height:window.innerHeight+"px",borderRadius:"0px"});});
    try{if(native()&&native().setImmersive)native().setImmersive(true);}catch(e){}
    if(fromTap&&document.documentElement.requestFullscreen&&!document.fullscreenElement){document.documentElement.requestFullscreen({navigationUI:"hide"}).then(()=>{try{screen.orientation.lock("landscape").catch(()=>{});}catch(e){}}).catch(()=>{});}
    hwHudShow();}
  else{const ph=HW.ph;const r=ph?ph.getBoundingClientRect():{left:0,top:0,width:window.innerWidth,height:300};HW.full=false;document.body.classList.remove("hw-full");
    Object.assign(box.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px",borderRadius:"22px"});
    const done=()=>{box.removeEventListener("transitionend",done);clearTimeout(HW.tEnd);if(HW.full)return;box.classList.remove("full");box.removeAttribute("style");if(HW.ph){HW.ph.remove();HW.ph=null;}HW.w=0;};
    box.addEventListener("transitionend",done);HW.tEnd=setTimeout(done,650);
    try{if(native()&&native().setImmersive)native().setImmersive(false);}catch(e){}
    if(document.fullscreenElement&&document.exitFullscreen){try{screen.orientation.unlock();}catch(e){}document.exitFullscreen().catch(()=>{});}}}
window.addEventListener("resize",()=>{if(HW.full){const box=$("nkBox");box.style.width=window.innerWidth+"px";box.style.height=window.innerHeight+"px";}HW.w=0;});
const landMQ=window.matchMedia("(orientation: landscape)");
const songOpen=()=>!$("s-song").hidden&&stack[stack.length-1]==="s-song";
function hwAuto(){if(!songOpen()||HW.view!=="hw")return;const wide=landMQ.matches&&window.innerHeight<600;if(wide&&!HW.full)hwFull(true);else if(!landMQ.matches&&HW.full)hwFull(false);}
landMQ.addEventListener?landMQ.addEventListener("change",()=>setTimeout(hwAuto,60)):landMQ.addListener(()=>setTimeout(hwAuto,60));
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&HW.full&&!landMQ.matches)hwFull(false);});
$("hwFullBtn").addEventListener("click",()=>hwFull(true,true));
/* controls that float over the full-screen highway */
function hwRailAria(){const on=$("hwHud").classList.contains("show");const t=$("hwTab");t.setAttribute("aria-expanded",String(on));t.setAttribute("aria-label",on?"Hide controls":"Show controls");}
function hwHudHide(){HW.pin=false;clearTimeout(HW.hudT);$("hwHud").classList.remove("show");hwRailAria();}
function hwHudShow(){const hud=$("hwHud");hud.classList.add("show");hwRailAria();clearTimeout(HW.hudT);HW.hudT=setTimeout(()=>{if(!HW.pin&&(TP.playing||TP.mode==="wait"))hwHudHide();},3200);}
$("hwTab").addEventListener("click",e=>{e.stopPropagation();if($("hwHud").classList.contains("show"))hwHudHide();else{HW.pin=true;hwHudShow();}});
function hwHudSync(){if(!HW.full)return;const tt=$("tpTitle").textContent;if($("hwTitle").textContent!==tt)$("hwTitle").textContent=tt;const pl=TP.playing;const ic=$("hwPlay");if(ic.dataset.on!==String(pl)){ic.dataset.on=String(pl);ic.innerHTML='<svg viewBox="0 0 24 24">'+(pl?ICON_PAUSE:ICON_PLAY)+'</svg>';}
  $("hwSpeed").textContent=((REC.on&&REC.audio)?REC.rate||1:TP.speed)+"x";$("hwWait").setAttribute("aria-pressed",TP.mode==="wait"?"true":"false");$("hwMic").setAttribute("aria-pressed",Mic.on?"true":"false");
  $("hwScore").hidden=true;}
$("hwCv").addEventListener("click",()=>{if(!HW.full)return;const hud=$("hwHud");if(hud.classList.contains("show")&&(TP.playing||TP.mode==="wait"))hwHudHide();else hwHudShow();});
$("hwExit").addEventListener("click",()=>hwFull(false));
$("hwPlay").addEventListener("click",()=>{$("tpPlay").click();hwHudShow();});
$("hwSpeed").addEventListener("click",()=>{$("tpSpeed").click();hwHudShow();});
$("hwWait").addEventListener("click",()=>{$("tpWaitChip").click();hwHudShow();});
$("hwMic").addEventListener("click",()=>{$("tpMicBtn").click();hwHudShow();});

/* iPhone: Fretwork installs from Safari's Share menu */
(()=>{const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  if(!ios||navigator.standalone||window.matchMedia("(display-mode: standalone)").matches)return;let seen=false;try{seen=!!localStorage.getItem("fw-ios-tip");}catch(e){}if(seen)return;
  setTimeout(()=>{toast("To install Fretwork on iPhone: tap the Share button in Safari, then Add to Home Screen.",9000);try{localStorage.setItem("fw-ios-tip","1");}catch(e){}},1500);})();
/* ---------- TV mode (Smart View / screen mirroring) ---------- */
let wakeLk=null;
async function keepAwake(on){try{if(native()&&native().keepAwake)native().keepAwake(on);}catch(e){}
  try{if(on){if(!wakeLk&&navigator.wakeLock){wakeLk=await navigator.wakeLock.request("screen");wakeLk.addEventListener("release",()=>{wakeLk=null;});}}else if(wakeLk){await wakeLk.release();wakeLk=null;}}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&songOpen())keepAwake(true);});
function tvUI(){const on=!!S.tv;$("tpTvChip").setAttribute("aria-pressed",on?"true":"false");$("tpTvRow").hidden=!on;const v=S.tvLag==null?200:S.tvLag;$("tpTvLag").value=String(v);$("tpTvOut").textContent=v+" ms";}
function tvRetime(fn){const was=TP.playing;if(was)tpPause();fn();if(was)tpPlay();}
$("tpTvChip").addEventListener("click",()=>{tvRetime(()=>{S.tv=!S.tv;save();});tvUI();
  try{if(native()&&native().setLandscape)native().setLandscape(!!S.tv);}catch(e){}
  if(S.tv){if(HW.view!=="hw")hwSetView("hw");hwFull(true,true);toast("TV mode on. Start Smart View and turn your phone sideways.",3500);}});
$("tpTvLag").addEventListener("input",e=>{$("tpTvOut").textContent=e.target.value+" ms";});
$("tpTvLag").addEventListener("change",e=>{tvRetime(()=>{S.tvLag=+e.target.value;save();});});
tvUI();

/* ================= play-along ================= */
const PX=46;const P={song:SONGS[0],bpm:66,playing:false,start:0,next:0,nextT:0,timer:null,raf:null,lastChord:null,cur:-1,hit:false,hits:0,total:0,streakM:0};
const track=$("track");
function chordAt(b){const s=P.song,L=s.chords.length*s.bpc,k=((b%L)+L)%L;return s.chords[Math.floor(k/s.bpc)];}
function songVoicing(name){const p=T.parseChord(name);if(!p)return null;const s=P.song;const capo=s.capo||0;const k=s.tuning?T.uniformShift(s.tuning):0;
  if(k===null){const v=T.voicings(p,s.tuning)[0];return v?{v,off:capo,shift:capo}:null;}
  if(k!==0){const v=T.voicings(p,STD)[0];return v?{v,off:k+capo,shift:k+capo}:null;}
  const v=T.voicings(p,OPEN)[0];return v?{v,off:capo,shift:capo}:null;}
function buildTrack(){track.innerHTML="";const s=P.song;let x=0;for(let copy=0;copy<4;copy++){s.chords.forEach((c,ci)=>{const d=document.createElement("div");d.className="blk";d.dataset.i=ci;d.style.left=x+"px";d.style.width=(s.bpc*PX-5)+"px";d.textContent=c;
  for(let k=1;k<s.bpc;k++){const t=document.createElement("i");t.style.left=(k*PX-1)+"px";d.appendChild(t);}track.appendChild(d);x+=s.bpc*PX;});}}
function renderChips(){const box=$("songChips");box.innerHTML="";allSongs().forEach(s=>{const b=document.createElement("button");b.className="chip";b.textContent=s.name;b.setAttribute("aria-pressed",s===P.song?"true":"false");b.addEventListener("click",()=>selectSong(s.id));box.appendChild(b);});}
function selectSong(id){stopPlay();P.song=allSongs().find(s=>s.id===id)||SONGS[0];P.bpm=P.song.bpm;$("bpm").value=P.bpm;$("bpmOut").textContent=P.bpm+" BPM";$("alTitle").textContent=P.song.name;P.lastChord=null;renderChips();buildTrack();$("hwScore").textContent="";drawPlayer();}
function openAlong(id){selectSong(id);openScreen("s-along");}
function setNow(name,next,label){if(P.lastChord!==name){P.lastChord=name;const dg=$("nowDg");dg.innerHTML="";const sv=songVoicing(name);dg.appendChild(chordCard(name,{static:true,v:sv?sv.v:null}));$("nowName").textContent=name;}$("nextName").textContent=next;$("nowLabel").textContent=label;}
function blkEls(idx){const n=P.song.chords.length;const els=track.children;return [els[idx],els[n+idx]].filter(Boolean);}
function drawPlayer(){const s=P.song,L=s.chords.length*s.bpc,n=s.chords.length;const hw=$("highway").clientWidth||340;const phx=Math.round(hw*.25);
  const pos=P.playing&&ctx?(ctx.currentTime-P.start)*P.bpm/60:-0.001;const loopPos=((pos%L)+L)%L;track.style.transform="translateX("+(phx-(loopPos+L)*PX)+"px)";const curIdx=Math.floor(loopPos/s.bpc);
  const beatsEl=document.querySelectorAll("#beats span");
  if(pos<0){const cnt=Math.ceil(-pos);setNow(s.chords[0],s.chords[1%n],P.playing?"Count-in: "+cnt:"Up first");beatsEl.forEach((e,i)=>{e.className=P.playing&&i===((4-cnt)%4+4)%4?"on":"";});track.querySelectorAll(".blk.now").forEach(e=>e.classList.remove("now"));}
  else{const nb=Math.floor(pos);const absBlk=Math.floor(pos/s.bpc);
    if(absBlk!==P.cur){if(P.cur>=0&&Mic.on){P.total++;if(P.hit)P.hits++;else blkEls(P.cur%n).forEach(e=>e.classList.add("miss"));$("hwScore").textContent="Hits "+P.hits+" / "+P.total;}
      P.cur=absBlk;P.hit=false;P.streakM=0;track.querySelectorAll(".blk.now").forEach(e=>e.classList.remove("now"));blkEls(curIdx).forEach(e=>{e.classList.remove("hit","miss");e.classList.add("now");});}
    setNow(chordAt(nb),s.chords[(curIdx+1)%n],"Play now");const bi=nb%4;beatsEl.forEach((e,i)=>{e.className=i===bi?(i===0?"on one":"on"):"";});}
  if(P.playing)P.raf=requestAnimationFrame(drawPlayer);}
function hwMic(fr){if(!P.playing||P.cur<0||P.hit||fr.rms<GATE*1.5)return;const name=P.song.chords[P.cur%P.song.chords.length];const p=T.parseChord(name);if(!p)return;
  const sv=songVoicing(name);const sh=sv?sv.shift:0;const m=chordMatch(fr.chroma(),T.chordPcs(p).map(x=>((x+sh)%12+12)%12));if(m.ok){P.streakM++;if(P.streakM>=2){P.hit=true;blkEls(P.cur%P.song.chords.length).forEach(e=>{e.classList.remove("now");e.classList.add("hit");});}}else P.streakM=0;}
function sched(){const spb2=60/P.bpm;while(P.nextT<ctx.currentTime+.12){const b=P.next;if($("clickOn").checked)click(P.nextT,((b%4)+4)%4===0);
  if(b>=0&&$("strumOn").checked){const sv=songVoicing(chordAt(b));if(sv)strumV(sv.v,P.nextT,b%P.song.bpc===0?.26:.14,spb2*.95,sv.off);}P.next++;P.nextT=P.start+P.next*spb2;}}
function startPlay(){const c=ac();const s=60/P.bpm;const t0=c.currentTime+.15;P.start=t0+4*s;P.next=-4;P.nextT=t0;P.playing=true;P.lastChord=null;P.cur=-1;P.hits=0;P.total=0;
  track.querySelectorAll(".blk").forEach(e=>e.classList.remove("hit","miss","now"));$("hwScore").textContent=Mic.on?"Listening…":"";Mic.subs.add(hwMic);P.timer=setInterval(sched,25);sched();$("playBtn").textContent="Stop";logDay();drawPlayer();}
function stopPlay(){if(!P.playing)return;P.playing=false;Mic.subs.delete(hwMic);clearInterval(P.timer);cancelAnimationFrame(P.raf);$("playBtn").textContent="Play";P.lastChord=null;
  if(P.total)$("hwScore").textContent="Last run: "+P.hits+" / "+P.total+" chords ("+Math.round(100*P.hits/P.total)+"%)";drawPlayer();}
$("playBtn").addEventListener("click",()=>P.playing?stopPlay():startPlay());
$("bpm").addEventListener("input",e=>{const nb=+e.target.value;$("bpmOut").textContent=nb+" BPM";if(P.playing){const now=ctx.currentTime;const pos=(now-P.start)*P.bpm/60;P.bpm=nb;P.start=now-pos*60/nb;P.nextT=P.start+P.next*60/nb;}else P.bpm=nb;});
$("hwMicBtn").addEventListener("click",()=>Mic.on?micStop():micStart());
onOpen["s-along"]=()=>requestAnimationFrame(drawPlayer);onClose["s-along"]=()=>stopPlay();

/* ================= chord drill ================= */
const TR={a:"Em",b:"Am",count:0,end:0,timer:null,state:null,st:0,pending:null};
const DRILL=["Em","Am","E","A","D","Dm","G","C","F","Fmaj7","Cadd9","Asus2","E7","A7","B7","D7","G7","C7","Bm","Am7","Em7"];
DRILL.forEach(n=>{$("tA").add(new Option(n,n));$("tB").add(new Option(n,n));});
const pairKey=()=>[TR.a,TR.b].sort().join("-");
function setPair(a,b){stopTrainer(false);TR.a=a;TR.b=b;$("tA").value=a;$("tB").value=b;const dg=$("tDg");dg.innerHTML="";dg.appendChild(chordCard(a));dg.appendChild(chordCard(b));
  TR.count=0;$("tCount").textContent="0";$("tClock").textContent="1:00";const best=S.best[pairKey()];$("tBest").textContent=best?"Best: "+best+" changes":"Best: none yet";}
$("tA").addEventListener("change",()=>setPair($("tA").value,TR.b));$("tB").addEventListener("change",()=>setPair(TR.a,$("tB").value));
function trTick(){const left=Math.max(0,TR.end-performance.now());const sec=Math.ceil(left/1000);$("tClock").textContent=Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");if(left<=0)stopTrainer(true);}
function trMic(fr){if(!TR.timer||fr.rms<GATE*1.5)return;const ch=fr.chroma();const ma=chordMatch(ch,T.chordPcs(T.parseChord(TR.a))),mb=chordMatch(ch,T.chordPcs(T.parseChord(TR.b)));
  let w=null;if(ma.ok&&ma.score>mb.score+.03)w="a";else if(mb.ok&&mb.score>ma.score+.03)w="b";const cards=$("tDg").children;cards[0].classList.toggle("match",w==="a");cards[1].classList.toggle("match",w==="b");
  if(!w){TR.st=0;return;}if(w===TR.pending)TR.st++;else{TR.pending=w;TR.st=1;}if(TR.st===2&&w!==TR.state){if(TR.state)addChange();TR.state=w;}}
function addChange(){TR.count++;$("tCount").textContent=TR.count;}
function stopTrainer(finished){if(!TR.timer)return;clearInterval(TR.timer);TR.timer=null;Mic.subs.delete(trMic);$("tTap").disabled=true;$("tStart").textContent="Start 60 seconds";[...$("tDg").children].forEach(c=>c.classList.remove("match"));
  if(finished){const c=ac();click(c.currentTime+.01,true);click(c.currentTime+.18,true);const k=pairKey();const prev=S.best[k]||0;if(TR.count>prev){S.best[k]=TR.count;save();$("tBest").textContent="New best: "+TR.count+" changes";}else $("tBest").textContent=TR.count+" changes · Best: "+prev;logDay();
    tutorSay(TR.count>=30?TR.count+" changes. That's a solid "+TR.a+" to "+TR.b+" switch. Try it in a song now.":TR.count>=15?TR.count+" changes. Getting there. Find a finger that stays put or slides between the two shapes and use it as an anchor.":TR.count+" changes. Slow it right down: lift all fingers together, hover, and land them as one shape.",{mood:TR.count>=30?"good":"tip",visual:'<div style="display:flex;gap:8px;max-width:240px">'+[TR.a,TR.b].map(n=>{const v=voicingOf(n);return v?'<div style="flex:1">'+diagramSVG(v)+'</div>':"";}).join("")+'</div>'});}}
$("tStart").addEventListener("click",()=>{if(TR.timer){stopTrainer(false);setPair(TR.a,TR.b);return;}ac();TR.count=0;TR.state=null;TR.pending=null;TR.st=0;$("tCount").textContent="0";TR.end=performance.now()+60000;TR.timer=setInterval(trTick,100);
  if(Mic.on)Mic.subs.add(trMic);$("tTap").disabled=false;$("tStart").textContent="Stop";click(ctx.currentTime+.01,true);});
$("tTap").addEventListener("click",()=>{if(TR.timer)addChange();});
function openTrainer(a,b){setPair(a,b);openScreen("s-drill");}
onClose["s-drill"]=()=>stopTrainer(false);

/* ================= chord finder ================= */
const CH={p:null,vi:0,checking:false,st:0,bad:0};
const FING=["","index","middle","ring","pinky"];
function showChord(name){const p=T.parseChord(name);if(!p){toast("Try a chord name like C, F#m7, Bbmaj7, Dsus4 or G/B.");return false;}
  CH.p=p;CH.vi=0;chCheckStop();$("chPickLbl").textContent=p.name+" "+T.TYPES[p.type].n.replace(/^major$/,"Major").replace(/^minor$/,"Minor");renderChordView();renderChPicker();return true;}
function renderChordView(){const vs=T.voicings(CH.p,OPEN);const box=$("chShapes");box.innerHTML="";
  if(!vs.length){$("chBig").innerHTML='<p class="muted">No playable shape found in this tuning.</p>';$("chFingers").textContent="";$("chTips").textContent="";return;}
  vs.forEach((v,i)=>{const b=document.createElement("button");b.className="chip";b.textContent=i===0?"Shape 1":"Shape "+(i+1)+" · "+(v.pos||"open")+(v.pos?"fr":"");b.setAttribute("aria-pressed",i===CH.vi?"true":"false");b.addEventListener("click",()=>{CH.vi=i;renderChordView();strumCur();});box.appendChild(b);});
  const v=vs[CH.vi]||vs[0];$("chBig").innerHTML=bigChordSVG(v);
  const lines=[];if(v.barre)lines.push("1 · Index finger lies flat across strings "+(6-v.barre.from)+" to "+(6-v.barre.to)+" at fret "+v.barre.fret);
  v.f.forEach((f,i)=>{if(f>0&&v.g[i]&&!(v.barre&&f===v.barre.fret&&i>=v.barre.from&&i<=v.barre.to))lines.push(v.g[i]+" · "+FING[v.g[i]][0].toUpperCase()+FING[v.g[i]].slice(1)+" on the "+strShort(i)+" string, fret "+f);});
  const opens=v.f.map((f,i)=>f===0?strShort(i):null).filter(Boolean),mutes=v.f.map((f,i)=>f<0?strShort(i):null).filter(Boolean);
  if(opens.length)lines.push("Open: "+opens.join(", "));if(mutes.length)lines.push("Don't play: "+mutes.join(", "));
  $("chFingers").innerHTML=lines.map(l=>"<div>"+esc(l)+"</div>").join("");
  const tips=["Keep your thumb behind the neck, roughly behind your middle finger.","Arch your fingers so each fingertip presses down without touching the next string."];
  const first=v.f.findIndex(f=>f>=0);if(first>0)tips.push("Start your strum from the "+strShort(first)+" string.");if(v.barre)tips.push("Roll your index finger slightly onto its side for the barre, just behind the fret.");
  $("chTips").innerHTML=tips.map(t=>"<div>"+esc(t)+"</div>").join("");}
/* show me how: fingers land one at a time, each with its instruction and its note */
let chShowT=[];async function chShowMe(){chShowT.forEach(clearTimeout);chShowT=[];const vs=T.voicings(CH.p,OPEN);const v=vs[CH.vi]||vs[0];if(!v)return;
  const box=$("chBig");const dots=[...box.querySelectorAll(".fdot")];const lines=[...$("chFingers").children];const fingers=[...new Set(dots.map(d=>+d.dataset.g))].sort((a,b)=>(a||9)-(b||9));
  dots.forEach(d=>{d.classList.remove("land");d.classList.add("wait");});lines.forEach(l=>l.classList.remove("hl"));const c=ac();let k=0;
  fingers.forEach(g=>{chShowT.push(setTimeout(()=>{dots.filter(d=>+d.dataset.g===g).forEach(d=>{d.classList.remove("wait");d.classList.add("land");const si=+d.dataset.s;if(Number.isFinite(si)&&v.f[si]>0)pluck(OPEN[si]+v.f[si],ac().currentTime+.02,.3,1.2);});
      lines.forEach(l=>l.classList.toggle("hl",new RegExp("^"+g+" ·").test(l.textContent)));},400+k*1100));k++;});
  chShowT.push(setTimeout(()=>{lines.forEach(l=>l.classList.remove("hl"));strumCur();},400+k*1100+300));}
function strumCur(){const vs=T.voicings(CH.p,OPEN);const v=vs[CH.vi]||vs[0];if(v){const c=ac();strumV(v,c.currentTime+.02,.34,2.4);}}
$("chBig").addEventListener("click",strumCur);$("chMore").addEventListener("click",strumCur);
function renderChPicker(){const r=$("chRoots");r.innerHTML="";NOTES.forEach((n,i)=>{const b=document.createElement("button");b.className="chip";b.textContent=n;b.setAttribute("aria-pressed",CH.p&&CH.p.root===i?"true":"false");b.addEventListener("click",()=>showChord(n+(CH.p?CH.p.type:"")));r.appendChild(b);});
  const t=$("chTypes");t.innerHTML="";T.TYPE_ORDER.forEach(q=>{const b=document.createElement("button");b.className="chip";b.textContent=q===""?"major":q;b.setAttribute("aria-pressed",CH.p&&CH.p.type===q&&CH.p.bass==null?"true":"false");b.addEventListener("click",()=>showChord(NOTES[CH.p?CH.p.root:0]+q));t.appendChild(b);});}
$("chPickBtn").addEventListener("click",()=>openSheet("chSheet"));
$("chGo").addEventListener("click",()=>{const v=$("chSearch").value.trim();if(v&&showChord(v))closeSheet();});
$("chSearch").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("chGo").click();}});
function chMic(fr){if(!CH.checking)return;if(fr.off){chCheckStop();return;}const m=$("chMeter");if(fr.rms<GATE*1.3){m.firstChild.style.width="0";m.className="meter";CH.st=0;return;}
  const r=chordMatch(fr.chroma(),T.chordPcs(CH.p));m.firstChild.style.width=Math.max(0,Math.min(100,(r.score-.3)/.55*100))+"%";
  if(r.ok){CH.st++;if(CH.st>=3){m.className="meter ok";$("chStatus").textContent="Sounds like "+CH.p.name+". Nice!";$("chStatus").classList.add("good");}}
  else{CH.st=0;m.className="meter";$("chStatus").classList.remove("good");$("chStatus").textContent="Not quite. Check each string rings and none are muted by accident.";}
  if(r.ok){CH.bad=0;if(CH.st===3)tutorSay("That's a clean "+CH.p.name+". Nice!",{mood:"good",key:"chgood",cooldown:20000});}
  else if(++CH.bad>=24){CH.bad=0;const vs=T.voicings(CH.p,OPEN);const d=chordDiagnose(fr.chroma(),CH.p,vs[CH.vi]||vs[0]);if(d)tutorSay(d.text,{visual:d.visual,mood:"warn",key:"chbad",cooldown:7000});}}
async function chCheck(){if(CH.checking){chCheckStop();return;}if(!(await needMic()))return;CH.checking=true;CH.st=0;Mic.subs.add(chMic);$("chPractice").textContent="Stop listening";$("chPractice").classList.add("on");$("chStatus").textContent="Listening… strum "+CH.p.name+" and hold it.";}
function chCheckStop(){CH.checking=false;Mic.subs.delete(chMic);$("chPractice").textContent="Practice & Detect";$("chPractice").classList.remove("on");$("chStatus").classList.remove("good");}
$("chPractice").addEventListener("click",chCheck);$("chShow").addEventListener("click",chShowMe);
function openChord(n){showChord(n);openScreen("s-chord");}
onClose["s-chord"]=()=>chCheckStop();

/* ================= scales ================= */
const SC={root:9,type:2,pos:-1,labels:"note",prac:false,seq:[],idx:0,gate:makeGate(),live:-1,hold:0};
T.SCALES.forEach((s,i)=>$("scType").add(new Option(s[0],i)));$("scPos").add(new Option("Whole neck",-1));for(let f=0;f<=12;f++)$("scPos").add(new Option("Frets "+f+"–"+(f+4),f));
function scaleWindow(){if(SC.pos>=0)return [SC.pos,SC.pos+4];const rf=((NOTES.indexOf(NOTES[SC.root])-OPEN[0])%12+12)%12;return [rf,rf+4];}
function scaleSeq(){const iv=T.SCALES[SC.type][1];const pcs=new Set(iv.map(i=>(SC.root+i)%12));const [lo,hi]=scaleWindow();const seen=new Set();const up=[];
  for(let si=0;si<6;si++)for(let f=lo;f<=hi;f++){const m=OPEN[si]+f;if(pcs.has(m%12)&&!seen.has(m)){seen.add(m);up.push({si,f,m});}}
  up.sort((a,b)=>a.m-b.m);let st=up.findIndex(n=>n.m%12===SC.root);if(st<0)st=0;const asc=up.slice(st);return asc.concat(asc.slice(0,-1).reverse());}
function renderScale(){const [name,iv]=T.SCALES[SC.type];const pcs=new Map(iv.map(i=>[(SC.root+i)%12,i]));
  $("scTitle").textContent=NOTES[SC.root]+" "+name.replace(/ \(.*\)/,"").toLowerCase();$("scFormula").textContent=iv.map(i=>NOTES[(SC.root+i)%12]).join(" ")+"   ·   "+iv.map(i=>T.IVN[i]).join(" ");
  const [lo,hi]=SC.pos>=0?[SC.pos,SC.pos+4]:[0,15];const tgt=SC.prac?SC.seq[SC.idx]:null;
  $("scBoard").innerHTML=boardSVG((si,f)=>{const m=OPEN[si]+f,pc=m%12;if(tgt&&tgt.si===si&&tgt.f===f)return {cls:"target",label:SC.labels==="note"?NOTES[pc]:T.IVN[pcs.get(pc)]};
    if(SC.live>=0&&m===SC.live)return {cls:"live",label:NOTES[pc]};if(!pcs.has(pc))return null;const inWin=f>=lo&&f<=hi;return {cls:inWin?(pc===SC.root?"root":"tone"):"dim",label:SC.labels==="note"?NOTES[pc]:T.IVN[pcs.get(pc)]};});
  const r=$("scRoots");r.innerHTML="";NOTES.forEach((n,i)=>{const b=document.createElement("button");b.className="chip";b.textContent=n;b.setAttribute("aria-pressed",SC.root===i?"true":"false");b.addEventListener("click",()=>{SC.root=i;scStop();renderScale();});r.appendChild(b);});}
$("scType").addEventListener("change",e=>{SC.type=+e.target.value;scStop();renderScale();});
$("scPos").addEventListener("change",e=>{SC.pos=+e.target.value;scStop();renderScale();if(SC.pos>=0)$("scBoard").scrollLeft=Math.max(0,OX+(SC.pos-1)*FW);});
document.querySelectorAll("#scLabels button").forEach(b=>b.addEventListener("click",()=>{SC.labels=b.dataset.l;document.querySelectorAll("#scLabels button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));renderScale();}));
$("scHear").addEventListener("click",()=>{const c=ac();scaleSeq().forEach((n,i)=>pluck(n.m,c.currentTime+.05+i*.32,.44,.4));});
function scStatusFor(t){return "Note "+(SC.idx+1)+" of "+SC.seq.length+": "+NOTES[t.m%12]+" on the "+strShort(t.si)+" string, fret "+t.f;}
function scPreviewNext(){if(!SC.prac||!$("scPreview").checked)return;const t=SC.seq[SC.idx];if(!t)return;const c=ac();const at=c.currentTime+.05;SC.gate.fire(t.m);SC.hold=at+.45;pluck(t.m,at,.45,.5);}
function scMic(fr){if(fr.off){scStop();return;}if(SC.prac&&SC.hold&&ctx.currentTime<SC.hold){SC.gate.feed(fr);return;}
  const live=fr.note>=0&&fr.stable?fr.note:-1;let redraw=false;if(live!==SC.live){SC.live=live;redraw=true;}
  if(SC.prac&&SC.gate.feed(fr)){const t=SC.seq[SC.idx];if(t&&fr.stable&&fr.note>=0&&!noteOK(fr,t.m)){SC.gate.fire(fr.note);const c=coachNote({s:t.si,fret:t.f,m:t.m},fr.note,OPEN,"");tutorSay(c.text,{visual:c.visual,mood:"warn",key:"scwrong",cooldown:4000});}
    else if(t&&noteOK(fr,t.m)&&fr.stable){SC.gate.fire(fr.note);SC.idx++;redraw=true;
    if(SC.idx>=SC.seq.length){$("scStatus").textContent="Done! Up and back down the whole box. Try it faster.";$("scStatus").classList.add("good");const c=ac();click(c.currentTime+.01,true);logDay();SC.prac=false;$("scPractice").textContent="Practice with mic";}
    else{$("scStatus").textContent=scStatusFor(SC.seq[SC.idx]);scPreviewNext();}}}
  if(redraw)renderScale();}
async function scPractice(){if(SC.prac){scStop();return;}if(!(await needMic()))return;SC.seq=scaleSeq();SC.idx=0;SC.prac=true;SC.hold=0;SC.gate=makeGate();Mic.subs.add(scMic);$("scPractice").textContent="Stop practice";$("scStatus").classList.remove("good");
  $("scStatus").textContent=scStatusFor(SC.seq[0]);renderScale();$("scBoard").scrollLeft=Math.max(0,OX+(scaleWindow()[0]-1)*FW);scPreviewNext();}
function scStop(){if(SC.prac||Mic.subs.has(scMic)){SC.prac=false;Mic.subs.delete(scMic);SC.live=-1;$("scPractice").textContent="Practice with mic";renderScale();}}
$("scPractice").addEventListener("click",scPractice);wireBoard($("scBoard"));
function openScale(root,typeName,pos){SC.root=root;SC.type=Math.max(0,T.SCALES.findIndex(s=>s[0]===typeName));$("scType").value=SC.type;SC.pos=pos;$("scPos").value=pos;scStop();renderScale();openScreen("s-scales");setTimeout(()=>{$("scBoard").scrollLeft=Math.max(0,OX+(pos-1)*FW);},60);}
onClose["s-scales"]=()=>scStop();


/* scale steps: color a note by where it sits in the key (1 = root, 3 = third, 5 = fifth …) */
const DEG=[[1,"1"],[2,"♭2"],[2,"2"],[3,"♭3"],[3,"3"],[4,"4"],[4,"♯4"],[5,"5"],[6,"♭6"],[6,"6"],[7,"♭7"],[7,"7"]];
const DEG_NAME={1:"root",2:"2nd",3:"3rd",4:"4th",5:"5th",6:"6th",7:"7th"};
const SPEC=["#2DBE4A", "#16C6B6", "#2F6BFF", "#4B3BD6", "#8A2BE2", "#8E0E1E", "#E3202D", "#FF4D1F", "#FF8A1C", "#FFB81C", "#F2E62B", "#A8DE2E"];
const DGC=["","#1FE0CC","#6F9BFF","#FFD21F","#B48CFF","#FF7F50","#4FD27F","#FF6FAE"];
function degMark(root,ivs,pc,lab){const iv=((pc-root)%12+12)%12;if(!ivs.includes(iv))return null;const d=DEG[iv];return {cls:S.colMode==="spec"?"sp"+pc:"dg"+d[0],label:lab==="d"?d[1]:NOTES[pc]};}
function colSeg(id,redraw){const el=$(id);el.querySelectorAll("button").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.c===(S.colMode==="spec"?"spec":"deg")?"true":"false");if(!b.wired){b.wired=1;b.addEventListener("click",()=>{S.colMode=b.dataset.c;save();redraw();});}});}
function degLegend(el,root,ivs){el.innerHTML=ivs.map(iv=>{const d=DEG[iv];return '<span><i style="background:'+(S.colMode==="spec"?SPEC[(root+iv)%12]:DGC[d[0]])+'"></i>'+esc(NOTES[(root+iv)%12])+' <em>'+d[1]+(d[0]===1?" root":"")+'</em></span>';}).join("");
  }
/* ================= fretboard + quiz ================= */
const FB={live:-1,quiz:false,target:-1,score:0,gate:makeGate(),t:0};
function renderNeck(){const mode=$("fbShow").value;$("fbBoard").innerHTML=boardSVG((si,f)=>{const m=OPEN[si]+f,pc=m%12;if(FB.live>=0&&m===FB.live)return {cls:"live",label:NOTES[pc]};if(mode==="none")return null;if(mode==="nat"&&NOTES[pc].length>1)return null;return {cls:"n",label:NOTES[pc]};});}
$("fbShow").addEventListener("change",renderNeck);
function fbMic(fr){if(fr.off){FB.live=-1;renderNeck();return;}if($("fbLive").checked){const live=fr.note>=0&&fr.stable?fr.note:-1;if(live!==FB.live){FB.live=live;renderNeck();}}
  if(FB.quiz&&FB.gate.feed(fr)&&fr.note>=0&&fr.stable&&fr.note%12===FB.target){FB.gate.fire(fr.note);FB.score++;$("qzScore").textContent=FB.score;$("qzStatus").textContent="Yes! "+NOTES[FB.target]+" in "+((performance.now()-FB.t)/1000).toFixed(1)+" s.";$("qzStatus").classList.add("good");setTimeout(nextQ,700);}}
function syncFbSub(){if($("fbLive").checked||FB.quiz)Mic.subs.add(fbMic);else{Mic.subs.delete(fbMic);if(FB.live>=0){FB.live=-1;renderNeck();}}}
$("fbLive").addEventListener("change",async e=>{if(e.target.checked&&!(await needMic())){e.target.checked=false;return;}syncFbSub();});
function nextQ(){if(!FB.quiz)return;const nat=[0,2,4,5,7,9,11];let n;do{n=FB.score<10?nat[Math.floor(Math.random()*7)]:Math.floor(Math.random()*12);}while(n===FB.target);FB.target=n;FB.t=performance.now();$("qzNote").textContent=NOTES[n];$("qzStatus").classList.remove("good");$("qzStatus").textContent="Play "+NOTES[n]+" anywhere on the neck.";}
async function qzStart(){if(FB.quiz){qzStop();return;}if(!(await needMic()))return;FB.quiz=true;FB.score=0;FB.target=-1;FB.gate=makeGate();$("qzScore").textContent="0";$("qzStart").textContent="Stop";$("qzSkip").disabled=false;syncFbSub();nextQ();}
function qzStop(){if(!FB.quiz)return;FB.quiz=false;$("qzStart").textContent="Start";$("qzSkip").disabled=true;$("qzNote").textContent="–";if(FB.score)logDay();$("qzStatus").textContent=FB.score?"You found "+FB.score+" notes. Start again to beat it.":"Play the named note anywhere on the neck. Needs the mic.";syncFbSub();}
$("qzStart").addEventListener("click",qzStart);$("qzSkip").addEventListener("click",nextQ);wireBoard($("fbBoard"));
onClose["s-neck"]=()=>{qzStop();$("fbLive").checked=false;syncFbSub();};

/* ================= song writer: tap notes on the fretboard, build sections, line them up, practice or save as .gp5 ================= */
const WR={sid:null,cur:0,len:960,dot:false,undo:[],sheet:null,play:null,delArm:0,songArm:0};
const WR_NAMES=["Intro","Verse","Pre-chorus","Chorus","Bridge","Solo","Breakdown","Outro"];
const WR_LENS={3840:"Whole",2880:"Dotted half",1920:"Half",1440:"Dotted quarter",960:"Quarter",720:"Dotted 8th",480:"8th",360:"Dotted 16th",240:"16th"};
const WR_SHORT={3840:"1",2880:"½.",1920:"½",1440:"¼.",960:"¼",720:"⅛.",480:"⅛",360:"16.",240:"16"};
const WR_CHORDS=["C","D","Dm","E","Em","F","G","A","Am","B7","E5","A5"];
const wrId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
if(!Array.isArray(S.writes))S.writes=[];
function wrNewSong(){const n=S.writes.length+1;const sec={id:wrId(),name:"Intro",beats:[{d:960,n:{}}]};
  const s={id:wrId(),title:"My song "+n,bpm:90,num:4,tun:OPEN.slice(),secs:[sec],order:[sec.id],at:Date.now()};S.writes.push(s);S.wrCur=s.id;WR.sid=sec.id;WR.cur=0;WR.undo=[];save();return s;}
function wrSong(){let s=S.writes.find(x=>x.id===S.wrCur);if(!s)s=S.writes[S.writes.length-1]||wrNewSong();S.wrCur=s.id;return s;}
function wrSec(){const s=wrSong();let sec=s.secs.find(x=>x.id===WR.sid);if(!sec){sec=s.secs[0];WR.sid=sec.id;WR.cur=0;}if(!sec.beats.length)sec.beats.push({d:WR.len,n:{}});WR.cur=Math.max(0,Math.min(WR.cur,sec.beats.length-1));return sec;}
const wrTun=()=>{const t=wrSong().tun;return Array.isArray(t)&&t.length===6?t:OPEN;};
const wrSecTicks=sec=>sec.beats.reduce((a,b)=>a+b.d,0);
const wrBars=sec=>{const L=wrSong().num*960;return Math.max(1,Math.ceil(wrSecTicks(sec)/L));};
function wrSnap(){const s=wrSong();WR.undo.push(JSON.stringify({s:{title:s.title,bpm:s.bpm,num:s.num,key:s.key||null,secs:s.secs,order:s.order},sid:WR.sid,cur:WR.cur}));if(WR.undo.length>60)WR.undo.shift();$("wrUndo").disabled=false;}
function wrCommit(){const s=wrSong();s.at=Date.now();save();wrRender();}
function wrUndo(){const u=WR.undo.pop();if(!u)return;const o=JSON.parse(u);Object.assign(wrSong(),o.s);WR.sid=o.sid;WR.cur=o.cur;wrCommit();$("wrUndo").disabled=!WR.undo.length;}
const wrPc=(si,f)=>NOTES[(wrTun()[si]+f)%12];
/* ---------- drawing ---------- */
function wrRenderPick(){const cur=wrSong(),sel=$("wrPick");sel.innerHTML="";S.writes.slice().sort((a,b)=>(b.at||0)-(a.at||0)).forEach(s=>sel.add(new Option(s.title||"Untitled",s.id)));sel.add(new Option("＋ New song","new"));sel.value=cur.id;}
function wrGuessKey(s){const cnt=new Array(12).fill(0);const tun=wrTun();let first=-1;s.secs.forEach(sec=>sec.beats.forEach(b=>Object.keys(b.n).forEach(si=>{const pc=(tun[si]+b.n[si])%12;cnt[pc]++;if(first<0)first=pc;})));
  if(!cnt.some(Boolean))return null;let best=null;[["major",[0,2,4,5,7,9,11]],["minor",[0,2,3,5,7,8,10]]].forEach(([m,iv])=>{for(let r=0;r<12;r++){let sc=0;cnt.forEach((c,pc)=>{const i=((pc-r)+12)%12;sc+=iv.includes(i)?c:-c*1.5;});sc+=cnt[r]*.6+cnt[(r+7)%12]*.2+(r===first?.5:0);if(!best||sc>best.sc)best={r,m,sc};}});return {r:best.r,m:best.m};}
const wrKeyName=k=>NOTES[k.r]+" "+k.m;
function wrRenderKey(){const s=wrSong(),sel=$("wrKey");sel.innerHTML="";sel.add(new Option("Key: off (no colors)","off"));const g=wrGuessKey(s);sel.add(new Option(g?"Guess from my notes ("+wrKeyName(g)+")":"Guess from my notes","guess"));
  ["major","minor"].forEach(m=>{for(let r=0;r<12;r++)sel.add(new Option("Key: "+NOTES[r]+" "+m,r+":"+m));});sel.value=s.key?s.key.r+":"+s.key.m:"off";
  document.querySelectorAll("#wrLab button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.l===(S.wrLab||"n")?"true":"false"));$("wrLab").style.opacity=s.key?"1":".4";}
$("wrKey").addEventListener("change",e=>{const s=wrSong(),v=e.target.value;wrSnap();if(v==="off")s.key=null;else if(v==="guess"){const g=wrGuessKey(s);if(!g){toast("Tap some notes first, then I can guess the key.");s.key=s.key||null;}else{s.key=g;toast("Sounds like "+wrKeyName(g)+".",2200);}}
  else{const [r,m]=v.split(":");s.key={r:+r,m};}wrCommit();});
document.querySelectorAll("#wrLab button").forEach(b=>b.addEventListener("click",()=>{S.wrLab=b.dataset.l;save();wrRender(true);}));
function wrRenderMeta(){const s=wrSong();wrRenderKey();$("wrBpm").textContent=s.bpm;document.querySelectorAll("#wrTime button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.n===s.num?"true":"false"));
  const box=$("wrTun");const same=T.sameTuning(wrTun(),OPEN);box.hidden=same;
  if(!same){box.innerHTML='<span>Written in <b>'+esc(T.tuningName(wrTun()))+'</b>. Your guitar is set to '+esc(T.tuningName(OPEN))+'.</span><button class="btn small" id="wrTunGo">Switch</button>';$("wrTunGo").addEventListener("click",()=>{setTuning(wrTun());wrRender();});}}
function wrRenderSecs(){const s=wrSong(),box=$("wrSecs");box.innerHTML="";
  s.secs.forEach(sec=>{const b=document.createElement("button");b.className="chip wrsec";b.type="button";b.setAttribute("aria-pressed",sec.id===WR.sid?"true":"false");
    b.innerHTML=esc(sec.name)+'<i>'+wrBars(sec)+(wrBars(sec)===1?" bar":" bars")+'</i>';b.addEventListener("click",()=>{if(WR.sid!==sec.id){WR.sid=sec.id;WR.cur=0;wrRender();}});box.appendChild(b);});
  const add=document.createElement("button");add.className="chip wrnew";add.type="button";add.textContent="＋ Section";add.addEventListener("click",()=>wrAsk("section"));box.appendChild(add);
  $("wrSecDel").disabled=s.secs.length<2;}
function wrRenderBoard(){const sec=wrSec(),bt=sec.beats[WR.cur],pv=sec.beats[WR.cur-1];
  const k=wrSong().key,lab=S.wrLab||"n",tun=wrTun();const ivs=k?(k.m==="minor"?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]):null;
  const nm=(si,f)=>{const pc=(tun[si]+f)%12;return lab==="d"&&k?DEG[((pc-k.r)%12+12)%12][1]:NOTES[pc];};
  const el=$("wrBoard"),sc=el.scrollLeft;el.innerHTML=boardSVG((si,f)=>{if(bt&&bt.n[si]===f)return {cls:"wsel",label:nm(si,f)};if(pv&&pv.n[si]===f)return {cls:"wprev",label:nm(si,f)};
    return k?degMark(k.r,ivs,(tun[si]+f)%12,lab):null;});el.scrollLeft=sc;
  const lg=$("wrLegend");lg.hidden=!k;if(k)degLegend(lg,k.r,ivs);$("wrCol").hidden=!k;colSeg("wrCol",()=>wrRender(true));
  const key=WR.sid+":"+WR.cur;if(WR.seen===key)return;WR.seen=key;const fs=bt?Object.values(bt.n):[];if(!fs.length||!el.clientWidth)return;
  const lo=OX+(Math.min(...fs)-1)*FW,hi=OX+Math.max(...fs)*FW;const vl=LEFTY?el.scrollWidth-el.clientWidth-el.scrollLeft:el.scrollLeft;
  if(lo<vl||hi>vl+el.clientWidth){const want=Math.max(0,Math.min(lo-20,hi-el.clientWidth+20));el.scrollLeft=LEFTY?el.scrollWidth-el.clientWidth-want:want;}}
function wrRenderStrip(keepScroll){const s=wrSong(),sec=wrSec(),L=s.num*960;const RW=17,TOP=22,H=TOP+5*RW+34;let x=10;const cols=[];
  let pos=0;sec.beats.forEach((b,i)=>{const w=Math.round(34+Math.log2(b.d/240)*9);cols.push({x,w,b,i,pos});x+=w;pos+=b.d;});const W=x+46;
  let g='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">';
  cols.forEach(c=>{g+='<rect class="col'+(c.i===WR.cur?" sel":"")+'" data-i="'+c.i+'" x="'+(c.x+1)+'" y="4" width="'+(c.w-2)+'" height="'+(H-8)+'" rx="8"/>';});
  for(let k=0;k<6;k++){const y=TOP+k*RW;g+='<line class="ln" x1="4" x2="'+(x+2)+'" y1="'+y+'" y2="'+y+'"/>';}
  g+='<line class="bl" x1="'+(10)+'" x2="10" y1="'+TOP+'" y2="'+(TOP+5*RW)+'"/>';
  cols.forEach(c=>{const end=c.pos+c.b.d;if(end%L===0||Math.floor(end/L)>Math.floor(c.pos/L))g+='<line class="bl" x1="'+(c.x+c.w)+'" x2="'+(c.x+c.w)+'" y1="'+TOP+'" y2="'+(TOP+5*RW)+'"/>';
    const cx=c.x+c.w/2;const ks=Object.keys(c.b.n);
    if(c.b.c)g+='<text class="cn" x="'+cx+'" y="14">'+esc(c.b.c)+'</text>';
    if(!ks.length)g+='<text class="rest" x="'+cx+'" y="'+(TOP+2.5*RW+4)+'">rest</text>';
    ks.forEach(si=>{const y=TOP+(5-si)*RW;const t=String(c.b.n[si]);const w=t.length>1?17:11;g+='<rect class="fbg" x="'+(cx-w/2)+'" y="'+(y-7)+'" width="'+w+'" height="14"/><text class="fn" x="'+cx+'" y="'+y+'">'+t+'</text>';});
    g+='<text class="dl" x="'+cx+'" y="'+(H-10)+'">'+WR_SHORT[c.b.d]+'</text>';});
  g+='<rect class="add" data-add="1" x="'+(x+8)+'" y="'+(TOP-6)+'" width="30" height="'+(5*RW+12)+'" rx="8"/><text class="addt" x="'+(x+23)+'" y="'+(TOP+2.5*RW)+'" pointer-events="none">+</text></svg>';
  const el=$("wrStrip");el.innerHTML=g;const c=cols[WR.cur];if(c&&!keepScroll){const want=c.x+c.w/2-el.clientWidth/2;el.scrollLeft=Math.max(0,want);}
  const bar=Math.floor((c?c.pos:0)/L)+1,beatIn=((c?c.pos:0)%L)/960+1;
  $("wrInfo").textContent=sec.name+" · bar "+bar+" of "+wrBars(sec)+", beat "+(Math.round(beatIn*100)/100)+" · "+(WR_LENS[c?c.b.d:960]||"")+(c&&!Object.keys(c.b.n).length?" rest":"");}
function wrRenderLen(){const b=wrSec().beats[WR.cur];const d=b?b.d:WR.len;const dotted=!!WR_LENS[d]&&/Dotted/.test(WR_LENS[d]);const base=dotted?d/1.5:d;WR.len=base;WR.dot=dotted;
  document.querySelectorAll("#wrLen button").forEach(x=>x.setAttribute("aria-pressed",+x.dataset.d===base?"true":"false"));$("wrDot").setAttribute("aria-pressed",dotted?"true":"false");$("wrDot").disabled=base===3840;}
function wrRenderOrder(){const s=wrSong(),box=$("wrOrder");box.innerHTML="";
  if(!s.order.length)box.innerHTML='<div class="small muted">Nothing lined up yet.</div>';
  s.order.forEach((id,i)=>{const sec=s.secs.find(x=>x.id===id);if(!sec)return;const r=document.createElement("div");r.className="worow";r.dataset.i=i;
    r.innerHTML='<span class="n">'+(i+1)+'</span><span class="t">'+esc(sec.name)+'<small>'+wrBars(sec)+(wrBars(sec)===1?" bar":" bars")+'</small></span><button data-a="up" aria-label="Move up"'+(i?"":" disabled")+'>↑</button><button data-a="dn" aria-label="Move down"'+(i<s.order.length-1?"":" disabled")+'>↓</button><button data-a="rm" aria-label="Remove">✕</button>';
    r.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{wrSnap();const a=b.dataset.a;if(a==="rm")s.order.splice(i,1);else{const j=a==="up"?i-1:i+1;[s.order[i],s.order[j]]=[s.order[j],s.order[i]];}wrCommit();}));box.appendChild(r);});
  const add=$("wrAdd");add.innerHTML="";s.secs.forEach(sec=>{const b=document.createElement("button");b.className="chip";b.type="button";b.textContent="＋ "+sec.name;b.addEventListener("click",()=>{wrSnap();s.order.push(sec.id);wrCommit();});add.appendChild(b);});
  const bars=s.order.reduce((a,id)=>{const sec=s.secs.find(x=>x.id===id);return a+(sec?wrBars(sec):0);},0);const secs=Math.round(bars*s.num*60/s.bpm);
  $("wrPlaySong").textContent=bars?"Hear the song ("+Math.floor(secs/60)+":"+String(secs%60).padStart(2,"0")+")":"Hear the song";}
function wrRender(keepScroll){if($("fbWrite").hidden)return;wrRenderPick();wrRenderMeta();wrRenderSecs();wrRenderBoard();wrRenderStrip(keepScroll);wrRenderLen();wrRenderOrder();}
/* ---------- editing ---------- */
function wrPlayBeat(b){if(!b)return;const c=ac(),tun=wrTun();Object.keys(b.n).forEach((si,k)=>pluck(tun[si]+b.n[si],c.currentTime+.01+k*.012,.42,1.4));}
$("wrBoard").addEventListener("click",e=>{const g=e.target.closest("[data-f]");if(!g)return;const si=+g.dataset.s,f=+g.dataset.f;const sec=wrSec();const b=sec.beats[WR.cur];wrSnap();
  if(b.n[si]===f)delete b.n[si];else{b.n[si]=f;const c=ac();pluck(wrTun()[si]+f,c.currentTime+.01,.45,1.4);}delete b.c;
  wrCommit();});
$("wrStrip").addEventListener("click",e=>{const t=e.target;if(t.dataset.add){wrAddBeat();return;}if(t.dataset.i==null)return;WR.cur=+t.dataset.i;wrRender(true);wrPlayBeat(wrSec().beats[WR.cur]);});
function wrAddBeat(){const sec=wrSec();wrSnap();sec.beats.splice(WR.cur+1,0,{d:WR.dot?WR.len*1.5:WR.len,n:{}});WR.cur++;wrCommit();}
$("wrNext").addEventListener("click",()=>{const sec=wrSec();if(WR.cur<sec.beats.length-1){WR.cur++;wrRender();wrPlayBeat(sec.beats[WR.cur]);}else wrAddBeat();});
$("wrPrev").addEventListener("click",()=>{if(WR.cur>0){WR.cur--;wrRender();wrPlayBeat(wrSec().beats[WR.cur]);}});
function wrSetLen(){const b=wrSec().beats[WR.cur];const d=WR.dot&&WR.len<3840?WR.len*1.5:WR.len;if(b&&b.d!==d){wrSnap();b.d=d;wrCommit();}else wrRender(true);}
document.querySelectorAll("#wrLen button").forEach(x=>x.addEventListener("click",()=>{WR.len=+x.dataset.d;if(WR.len===3840)WR.dot=false;wrSetLen();}));
$("wrDot").addEventListener("click",()=>{WR.dot=!WR.dot;wrSetLen();});
$("wrClear").addEventListener("click",()=>{const b=wrSec().beats[WR.cur];if(!b||!Object.keys(b.n).length)return;wrSnap();b.n={};delete b.c;wrCommit();});
$("wrDel").addEventListener("click",()=>{const sec=wrSec();wrSnap();sec.beats.splice(WR.cur,1);if(!sec.beats.length)sec.beats.push({d:WR.len,n:{}});WR.cur=Math.min(WR.cur,sec.beats.length-1);wrCommit();});
$("wrUndo").addEventListener("click",wrUndo);
/* chords: drop a whole shape onto the beat */
function wrChord(name){const p=T.parseChord(String(name||"").trim());if(!p){toast("Couldn't read that chord. Try one like Am, G7 or F#m.");return false;}
  const v=(T.voicings(p,wrTun())||[])[0];if(!v){toast("No shape found for "+name+" in this tuning.");return false;}
  const b=wrSec().beats[WR.cur];wrSnap();b.n={};v.f.forEach((f,si)=>{if(f>=0&&f<=FRETS)b.n[si]=f;});b.c=String(name).trim();
  wrCommit();const c=ac();strumV(Object.assign({},v,{tun:wrTun()}),c.currentTime+.02,.32,2.2);return true;}
$("wrChordBtn").addEventListener("click",()=>{const box=$("wrChord");box.hidden=!box.hidden;$("wrChordBtn").setAttribute("aria-pressed",box.hidden?"false":"true");if(!box.hidden){const ch=$("wrChordChips");ch.innerHTML="";
  WR_CHORDS.forEach(n=>{const b=document.createElement("button");b.className="chip";b.type="button";b.textContent=n;b.addEventListener("click",()=>wrChord(n));ch.appendChild(b);});}});
$("wrChordGo").addEventListener("click",()=>{if(wrChord($("wrChordIn").value))$("wrChordIn").value="";});
$("wrChordIn").addEventListener("keydown",e=>{if(e.key==="Enter")$("wrChordGo").click();});
/* song settings */
function wrBpm(d){const s=wrSong();s.bpm=Math.max(40,Math.min(240,s.bpm+d));$("wrBpm").textContent=s.bpm;}
[["wrBpmM",-1],["wrBpmP",1]].forEach(([id,d])=>{const el=$(id);let t1=0,t2=0;const end=()=>{clearTimeout(t1);clearInterval(t2);if(t1||t2){t1=t2=0;wrCommit();}};
  el.addEventListener("pointerdown",()=>{wrBpm(d);t1=setTimeout(()=>{t2=setInterval(()=>wrBpm(d*2),90);},420);});["pointerup","pointerleave","pointercancel"].forEach(ev=>el.addEventListener(ev,end));});
document.querySelectorAll("#wrTime button").forEach(b=>b.addEventListener("click",()=>{const s=wrSong();if(s.num===+b.dataset.n)return;wrSnap();s.num=+b.dataset.n;wrCommit();}));
$("wrPick").addEventListener("change",e=>{wrStop();if(e.target.value==="new")wrNewSong();else S.wrCur=e.target.value;WR.sid=null;WR.cur=0;WR.undo=[];$("wrUndo").disabled=true;save();wrRender();});
/* the naming sheet: song title, new section, rename section */
function wrAsk(kind){const s=wrSong(),sec=wrSec();WR.sheet=kind;const chips=$("wrShChips");chips.innerHTML="";let val="",title="";
  if(kind==="song"){title="Song name";val=s.title;}
  else{title=kind==="section"?"New section":"Rename section";
    const used=new Set(s.secs.map(x=>x.name));val=kind==="rename"?sec.name:(WR_NAMES.find(n=>!used.has(n))||"Verse 2");
    WR_NAMES.forEach(n=>{const b=document.createElement("button");b.className="chip";b.type="button";b.textContent=n;b.addEventListener("click",()=>{$("wrShIn").value=wrUnique(n,kind==="rename"?sec.id:null);});chips.appendChild(b);});}
  if(kind==="song"){const d=document.createElement("button");d.className="chip";d.type="button";d.style.color="var(--bad)";d.textContent="Delete this song";
    d.addEventListener("click",()=>{if(Date.now()-WR.songArm>4000){WR.songArm=Date.now();d.textContent="Tap again to delete";return;}wrStop();S.writes=S.writes.filter(x=>x.id!==s.id);const tb=S.tabs.findIndex(t=>t.id==="w"+s.id);delete S.wrCur;closeSheet();WR.sid=null;WR.undo=[];save();wrRender();toast("Song deleted"+(tb>=0?". Its Song Master copy is still in your songs.":"."));});chips.appendChild(d);}
  $("wrShTitle").textContent=title;$("wrShIn").value=kind==="section"?wrUnique(val,null):val;openSheet("wrSheet");setTimeout(()=>{$("wrShIn").focus();$("wrShIn").select();},80);}
function wrUnique(name,selfId){const s=wrSong();const taken=n=>s.secs.some(x=>x.id!==selfId&&x.name.toLowerCase()===n.toLowerCase());if(!taken(name))return name;let k=2;while(taken(name+" "+k))k++;return name+" "+k;}
$("wrShOk").addEventListener("click",()=>{const v=$("wrShIn").value.trim().slice(0,40);if(!v){$("wrShIn").focus();return;}const s=wrSong();wrSnap();
  if(WR.sheet==="song")s.title=v;
  else if(WR.sheet==="rename")wrSec().name=wrUnique(v,WR.sid);
  else{const sec={id:wrId(),name:wrUnique(v,null),beats:[{d:WR.len,n:{}}]};s.secs.push(sec);s.order.push(sec.id);WR.sid=sec.id;WR.cur=0;}
  closeSheet();wrCommit();});
$("wrShIn").addEventListener("keydown",e=>{if(e.key==="Enter")$("wrShOk").click();});
$("wrRename").addEventListener("click",()=>wrAsk("song"));
$("wrSecRen").addEventListener("click",()=>wrAsk("rename"));
$("wrSecDup").addEventListener("click",()=>{const s=wrSong(),sec=wrSec();wrSnap();const cp=JSON.parse(JSON.stringify(sec));cp.id=wrId();cp.name=wrUnique(sec.name.replace(/\s+\d+$/,""),null);s.secs.splice(s.secs.indexOf(sec)+1,0,cp);WR.sid=cp.id;WR.cur=0;wrCommit();toast("Copied to "+cp.name+". Add it to the song order when you're ready.",3000);});
$("wrSecDel").addEventListener("click",()=>{const s=wrSong(),sec=wrSec();if(s.secs.length<2)return;
  if(Date.now()-WR.delArm>4000){WR.delArm=Date.now();$("wrSecDel").textContent="Tap again";setTimeout(()=>{$("wrSecDel").textContent="Delete";},4000);return;}
  WR.delArm=0;$("wrSecDel").textContent="Delete";wrSnap();s.secs=s.secs.filter(x=>x.id!==sec.id);s.order=s.order.filter(id=>id!==sec.id);WR.sid=null;WR.cur=0;wrCommit();toast(sec.name+" deleted. Undo brings it back.",2600);});
/* ---------- playback ---------- */
function wrStop(){const P=WR.play;if(!P)return;WR.play=null;cancelAnimationFrame(P.raf);P.srcs.forEach(x=>{try{x.stop();}catch(e){}});$("wrPlaySec").textContent="Hear section";wrRenderOrder();$("wrPlaySong").classList.remove("on");
  document.querySelectorAll("#wrStrip .col.play").forEach(x=>x.classList.remove("play"));}
function wrPlay(ids,btn){if(WR.play){const same=WR.play.btn===btn;wrStop();if(same)return;}const s=wrSong(),tun=wrTun(),c=ac();const spt=60/s.bpm/960;const L=s.num*960;
  const t0=c.currentTime+.12;let t=0;const marks=[];const srcs=[];
  ids.forEach((id,oi)=>{const sec=s.secs.find(x=>x.id===id);if(!sec)return;let pos=0;
    sec.beats.forEach((b,bi)=>{const at=t0+(t+pos)*spt;marks.push({at,sid:sec.id,bi,oi});const ks=Object.keys(b.n);
      ks.forEach((si,k)=>{const src=pluck(tun[si]+b.n[si],at+(ks.length>2?k*.012:0),ks.length>2?.32:.45,Math.min(3,b.d*spt*1.02));if(src)srcs.push(src);});pos+=b.d;});
    t+=Math.ceil(Math.max(1,pos)/L)*L;});
  const endAt=t0+t*spt;WR.play={srcs,btn,raf:0};btn.textContent="Stop";
  let last=-1;const tick=()=>{if(!WR.play)return;const now=c.currentTime;if(now>endAt+.2){wrStop();return;}let k=-1;for(let i=0;i<marks.length&&marks[i].at<=now;i++)k=i;
    if(k!==last&&k>=0){last=k;const m=marks[k];if(m.sid===WR.sid){document.querySelectorAll("#wrStrip .col").forEach(x=>x.classList.toggle("play",+x.dataset.i===m.bi));}
      else document.querySelectorAll("#wrStrip .col.play").forEach(x=>x.classList.remove("play"));
      document.querySelectorAll("#wrOrder .worow").forEach(r=>r.classList.toggle("play",ids.length>1&&+r.dataset.i===m.oi));}
    WR.play.raf=requestAnimationFrame(tick);};tick();}
$("wrPlaySec").addEventListener("click",()=>wrPlay([wrSec().id],$("wrPlaySec")));
$("wrPlaySong").addEventListener("click",()=>{const s=wrSong();if(!s.order.length){toast("Add sections to the song order first.");return;}wrPlay(s.order,$("wrPlaySong"));});
/* ---------- Guitar Pro: lay the song out in bars (long notes tie across bar lines), then write a .gp5 ---------- */
const WR_PIECES=[3840,2880,1920,1440,960,720,480,360,240,180,120];
function wrPieces(t){const out=[];for(const d of WR_PIECES){while(t>=d){out.push(d);t-=d;}}return out;}
function wrSpec(s){const L=s.num*960;const bars=[];
  (s.order.length?s.order:s.secs.map(x=>x.id)).forEach(id=>{const sec=s.secs.find(x=>x.id===id);if(!sec)return;const first=bars.length;let pos=0;
    const need=Math.max(1,Math.ceil(wrSecTicks(sec)/L));for(let i=0;i<need;i++)bars.push({beats:[]});bars[first].marker=sec.name;
    sec.beats.forEach(b=>{let left=b.d,head=true;const ks=Object.keys(b.n);
      while(left>0){const room=L-pos%L;const take=Math.min(left,room);const bar=bars[first+Math.floor(pos/L)];
        wrPieces(take).forEach(d=>{bar.beats.push({d,text:head&&b.c?b.c:undefined,notes:ks.map(si=>({s:+si,fret:b.n[si],tie:!head}))});head=false;});
        pos+=take;left-=take;}});});
  return {title:s.title||"Untitled",artist:"",music:"",tempo:s.bpm,tuning:wrTun().slice(),num:s.num,bars};}
function wrBytes(){const s=wrSong();const has=s.secs.some(x=>x.beats.some(b=>Object.keys(b.n).length));if(!has){toast("Tap some notes on the fretboard first.");return null;}
  if(!s.order.length){toast("Add sections to the song order first.");return null;}return GP.writeGp5(wrSpec(s));}
$("wrPractice").addEventListener("click",()=>{wrStop();const u8=wrBytes();if(!u8)return;const s=wrSong();let fw;
  try{fw=GP.toFretwork(GP.parseBinary(u8));}catch(e){toast("Couldn't build the song: "+(e.message||e));return;}if(!fw.tracks.length){toast("Tap some notes on the fretboard first.");return;}
  const id="w"+s.id;const title=s.title||"My song";let t=S.tabs.find(x=>x.id===id);
  if(t){t.title=title;t.gp=fw;t.ti=0;}else{t={id,title,kind:"gp",gp:fw,ti:0,tiPicked:1,mine:1};S.tabs.push(t);}
  save();renderSongLists();openSong(id);});
async function saveBytes(u8,name,mime){const N=window.FretworkNative;
  if(N&&typeof N.isApp==="function"){if(typeof N.saveFile!=="function")return {ok:false,old:true};let bin="";for(let i=0;i<u8.length;i+=8192)bin+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));
    const where=N.saveFile(name,btoa(bin),mime||"application/octet-stream");return {ok:!!where,where};}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([u8],{type:mime||"application/octet-stream"}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);return {ok:true,where:"your Downloads"};}
$("wrSave").addEventListener("click",async()=>{const u8=wrBytes();if(!u8)return;const s=wrSong();const name=(slug(s.title)||"my-song")+".gp5";const msg=$("wrSaveMsg");
  const r=await saveBytes(u8,name,"application/octet-stream");
  msg.textContent=r.ok?"Saved "+name+" to "+r.where+". Open it in Fretwork, Guitar Pro or any tab app.":r.old?"Saving files needs the newest Fretwork app. Practice in Song Master works now.":"Couldn't save the file. Try again.";});
/* ---------- switching between Explore and Write ---------- */
function fbModeSet(m){S.fbMode=m;save();const w=m==="write";$("fbExplore").hidden=w;$("fbWrite").hidden=!w;
  document.querySelectorAll("#fbMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m?"true":"false"));
  if(w){qzStop();$("fbLive").checked=false;syncFbSub();wrRender();}else wrStop();}
document.querySelectorAll("#fbMode button").forEach(b=>b.addEventListener("click",()=>fbModeSet(b.dataset.m)));
fbModeSet(S.fbMode==="write"?"write":"explore");
document.querySelectorAll('[data-open="s-neck"]').forEach(b=>b.addEventListener("click",()=>setTimeout(()=>wrRender(),0)));
{const c0=onClose["s-neck"];onClose["s-neck"]=()=>{c0();wrStop();};}

/* ================= tuner (meter style) ================= */
const FLATS=["C","D<small>♭</small>","D","E<small>♭</small>","E","F","G<small>♭</small>","G","A<small>♭</small>","A","B<small>♭</small>","B"];
const noteHTML=n=>FLATS[((n%12)+12)%12]+"<sub>"+(Math.floor(n/12)-1)+"</sub>";
const TU={hist:[],idx:-1,timer:null,src:null,quiet:0,near:-1,ok:-1};
const TZ={zoom:false};const TZA=64;
const refHz=()=>S.ref||440;const refOff=()=>12*Math.log2(refHz()/440);
function tzTicks(){const R=TZ.zoom?10:50;const P={x:180,y:206},sa=Math.sin(TZA*Math.PI/180),ca=Math.cos(TZA*Math.PI/180);
  let s='<path d="M'+(P.x-150*sa).toFixed(1)+' '+(P.y-150*ca).toFixed(1)+' A150 150 0 0 1 '+(P.x+150*sa).toFixed(1)+' '+(P.y-150*ca).toFixed(1)+'" fill="none" stroke="#fff" stroke-width="2"/>';
  for(let k=-50;k<=50;k+=2){const a=k/50*TZA*Math.PI/180;const major=k%50===0,mid=k%10===0;const r1=150,r2=major?188:mid?174:162;
    s+='<line class="tk" stroke-width="'+(major?2.4:mid?2:1.4)+'" x1="'+(P.x+Math.sin(a)*r1).toFixed(1)+'" y1="'+(P.y-Math.cos(a)*r1).toFixed(1)+'" x2="'+(P.x+Math.sin(a)*r2).toFixed(1)+'" y2="'+(P.y-Math.cos(a)*r2).toFixed(1)+'"/>';}
  const lab=(k,txt)=>{const a=k/50*TZA*Math.PI/180;const r=k===0?197:124;return '<text text-anchor="middle" x="'+(P.x+Math.sin(a)*r).toFixed(1)+'" y="'+(P.y-Math.cos(a)*r+8).toFixed(1)+'">'+txt+'</text>';};
  s+=lab(0,"0")+lab(-43,"-"+R)+lab(43,"+"+R);$("tzTicks").innerHTML=s;$("tzZoom").setAttribute("aria-pressed",TZ.zoom?"true":"false");}
function tzNeedle(c,on){const R=TZ.zoom?10:50;const a=Math.max(-1.06,Math.min(1.06,c/R))*TZA;$("tzNeedle").style.transform="rotate("+a+"deg)";$("tzNeedle").setAttribute("stroke",on?"#12B5CB":"rgba(18,181,203,.35)");}
function tzDots(state){["L","C","R"].forEach(k=>$("tzDot"+k).classList.toggle("lit",state===k));}
function tzIdle(){tzNeedle(0,false);tzDots("");$("tzNote").innerHTML="–";$("tzNote").classList.remove("ok");$("tzFlat").innerHTML="";$("tzSharp").innerHTML="";
  $("tzReadC").textContent=Mic.on?"Pluck a string":"Tap the light to listen";$("tzHz").textContent="";$("tzCents").textContent="0.0 cent";TU.near=-1;TU.ok=-1;pegUI();
  $("tnHint").textContent=Mic.on?"":"Or tap a string below to hear it";}
function tzMicUI(){$("tzDome").classList.toggle("off",!Mic.on);if(!Mic.on)tzIdle();else $("tzReadC").textContent="Pluck a string";}
/* the strings, low to high, as round buttons over the fretboard */
function renderHead(){const b=$("tzBoard");if(!b)return;const xs=[10,26,42,58,74,90];let h='<div class="nut"></div>';
  OPEN.forEach((m,i)=>{h+='<div class="str'+(i<3?" w":"")+'" style="left:'+xs[i]+'%;width:'+(6.5-i*.7).toFixed(1)+'px"></div>';});
  OPEN.forEach((m,i)=>{h+='<button class="sb" data-s="'+i+'" style="left:'+xs[i]+'%" aria-label="Play '+esc(strName(i))+'">'+noteHTML(m)+'</button>';});
  b.innerHTML=h;b.querySelectorAll(".sb").forEach(x=>x.addEventListener("click",()=>{const s=+x.dataset.s;if(TU.idx===s)stopTone();else playTone(s);}));pegUI();}
function pegUI(){const b=$("tzBoard");if(!b)return;b.querySelectorAll(".sb").forEach(x=>{const s=+x.dataset.s;x.classList.toggle("on",s===TU.idx);x.classList.toggle("near",s===TU.near&&s!==TU.ok);x.classList.toggle("ok",s===TU.ok);});}
function tzPanel(){const i=T.TUN_PRESETS.findIndex(q=>T.sameTuning(q.tun,OPEN));$("tzNum").textContent=i>=0?String(i+1):"C";$("tzTunName").textContent=T.tuningName(OPEN);}
function tunerMic(fr){if(curView!=="tools"||stack.length)return;const k=3-2.4*((S.sens==null?50:S.sens)/100);
  if(fr.off||fr.f<=0||fr.rms<GATE*k){TU.quiet++;if(TU.quiet>12)tzIdle();return;}
  TU.quiet=0;TU.hist.push(fr.midi-refOff());if(TU.hist.length>5)TU.hist.shift();const m=TU.hist.slice().sort((a,b)=>a-b)[Math.floor(TU.hist.length/2)];
  const n=Math.round(m),cents=(m-n)*100;let si=0;OPEN.forEach((o,i)=>{if(Math.abs(o-m)<Math.abs(OPEN[si]-m))si=i;});const diff=m-OPEN[si];const onTarget=n===OPEN[si];const ok=onTarget&&Math.abs(cents)<3;
  tzNeedle(cents,true);tzDots(Math.abs(cents)<3?"C":cents<0?"L":"R");$("tzNote").innerHTML=noteHTML(n);$("tzNote").classList.toggle("ok",ok);$("tzFlat").innerHTML=noteHTML(n-1);$("tzSharp").innerHTML=noteHTML(n+1);
  $("tzReadC").textContent=(cents>=0?"+":"")+cents.toFixed(1)+" cent";$("tzCents").textContent=Math.abs(cents).toFixed(1)+" cent";$("tzHz").textContent=fr.f.toFixed(1)+" Hz";
  TU.near=Math.abs(diff)<=1.5?si:-1;TU.ok=ok?si:-1;pegUI();
  $("tnHint").textContent=Math.abs(diff)>1.5?"Closest string: "+strName(si)+". "+(diff>0?"Loosen":"Tighten")+" it toward "+NOTES[OPEN[si]%12]+".":ok?strName(si)+" string is in tune":!onTarget?strName(si)+": "+(diff>0?"loosen":"tighten")+" it to "+NOTES[OPEN[si]%12]:strName(si)+": "+(cents>0?"loosen it slightly":"tighten it slightly");
  if(TU.hist.length>=5&&ok)tutorSay(strName(si)+" is in tune."+(si<5?" Next, the "+strName(si+1)+" string.":" All done when the others are green too."),{mood:"good",key:"tok"+si,cooldown:20000});}
Mic.subs.add(tunerMic);
$("tzDome").addEventListener("click",async()=>{if(Mic.on)micStop();else await micStart();tzMicUI();});
$("tnMic").addEventListener("click",()=>Mic.on?micStop():micStart());
$("tzZoom").addEventListener("click",()=>{TZ.zoom=!TZ.zoom;tzTicks();});
$("tzMenu").addEventListener("click",()=>{$("tzMenuBox").hidden=!$("tzMenuBox").hidden;});
function tzRefUI(){$("tzRefV").textContent="A4 = "+refHz()+" Hz";$("tzRef").textContent=refHz()+" Hz";}
[["tzRefM",-1],["tzRefP",1]].forEach(([id,d])=>$(id).addEventListener("click",()=>{S.ref=Math.max(430,Math.min(450,refHz()+d));if(S.ref===440)delete S.ref;save();tzRefUI();}));
/* left side of the slider is "+" (more sensitive), like a hardware tuner */
const tzSensUI=()=>$("tzSens").style.setProperty("--v",$("tzSens").value+"%");
$("tzSens").value=String(100-(S.sens==null?50:S.sens));tzSensUI();
$("tzSens").addEventListener("input",e=>{S.sens=100-(+e.target.value);tzSensUI();});$("tzSens").addEventListener("change",()=>save());
$("tzEdit").addEventListener("click",()=>{$("tunCustom").hidden=!$("tunCustom").hidden;});
tzTicks();tzRefUI();tzIdle();
function playTone(i){stopTone();TU.idx=i;pegUI();const go=()=>{const c=ac();TU.src=pluck(OPEN[i]+refOff(),c.currentTime+.02,.5,1.9);};go();TU.timer=setInterval(go,2200);}
function stopTone(){clearInterval(TU.timer);TU.timer=null;if(TU.src){try{TU.src.stop();}catch(e){}}TU.idx=-1;pegUI();}
function renderTunerSel(){const sel=$("tunSel");sel.innerHTML="";let found=false;
  T.TUN_PRESETS.forEach((q,i)=>{const o=new Option(q.name,String(i));if(T.sameTuning(q.tun,OPEN)){o.selected=true;found=true;}sel.add(o);});
  const c=new Option("Custom…","custom");if(!found)c.selected=true;sel.add(c);$("tunNotes").textContent="Low to high: "+T.tuningNotes(OPEN);
  const box=$("tunCustom");box.hidden=found;box.innerHTML="";
  for(let i=0;i<6;i++){const s=document.createElement("select");s.className="field";s.style.width="auto";s.setAttribute("aria-label","String "+(6-i));NOTES.forEach((n,pc)=>s.add(new Option(n,String(pc))));s.value=String(OPEN[i]%12);
    s.addEventListener("change",()=>{setTuning(T.fitTuning([...box.querySelectorAll("select")].map(x=>+x.value)));});box.appendChild(s);}}
$("tunSel").addEventListener("change",e=>{const v=e.target.value;if(v==="custom"){$("tunCustom").hidden=false;return;}setTuning(T.TUN_PRESETS[+v].tun);});
{const r0=renderTunerSel;renderTunerSel=function(){r0();tzPanel();$("tunCustom").hidden=true;};}
function setTuning(t,quiet){OPEN=t.slice();if(T.sameTuning(OPEN,STD))delete S.tuning;else S.tuning=OPEN.slice();save();
  stopTone();renderHead();renderTunerSel();if(CH.p)renderChordView();renderScale();renderNeck();setPair(TR.a,TR.b);P.lastChord=null;if(TP.parsed)renderTabTune();renderStats();
  if(!quiet)toast("Your guitar is set to "+T.tuningName(OPEN)+". The tuner, chords and scales now follow it.");}

/* ================= metronome ================= */
const M={bpm:90,bpb:4,on:false,next:0,nt:0,timer:null,taps:[],q:[],raf:0};
function mUI(){$("mBpm").textContent=M.bpm;$("mSlider").value=M.bpm;const d=$("mDots");if(d.children.length!==M.bpb){d.innerHTML="";for(let i=0;i<M.bpb;i++){const s=document.createElement("span");if(i===0)s.className="acc";d.appendChild(s);}}}
function mSet(b){M.bpm=Math.max(30,Math.min(240,Math.round(b)));mUI();}
$("mMinus").addEventListener("click",()=>mSet(M.bpm-1));$("mPlus").addEventListener("click",()=>mSet(M.bpm+1));$("mSlider").addEventListener("input",e=>mSet(+e.target.value));
document.querySelectorAll("#mBeats button").forEach(b=>b.addEventListener("click",()=>{M.bpb=+b.dataset.b;document.querySelectorAll("#mBeats button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));$("mDots").innerHTML="";mUI();}));
$("mTap").addEventListener("click",()=>{const t=performance.now();M.taps=M.taps.filter(x=>t-x<2500);M.taps.push(t);if(M.taps.length>=2){const g=[];for(let i=1;i<M.taps.length;i++)g.push(M.taps[i]-M.taps[i-1]);mSet(60000/(g.reduce((a,b)=>a+b,0)/g.length));}});
function mSched(){while(M.nt<ctx.currentTime+.12){click(M.nt,M.next%M.bpb===0);M.q.push({t:M.nt,b:M.next%M.bpb});M.next++;M.nt+=60/M.bpm;}}
function mDraw(){if(!M.on)return;const now=ctx.currentTime;while(M.q.length>1&&M.q[1].t<=now)M.q.shift();const cur=M.q.length&&M.q[0].t<=now?M.q[0].b:-1;[...$("mDots").children].forEach((s,i)=>s.classList.toggle("on",i===cur));M.raf=requestAnimationFrame(mDraw);}
function mStart(){const c=ac();M.on=true;M.next=0;M.nt=c.currentTime+.08;M.q=[];M.timer=setInterval(mSched,25);mSched();$("mStart").textContent="Stop";logDay();mDraw();}
function mStop(){M.on=false;clearInterval(M.timer);cancelAnimationFrame(M.raf);$("mStart").textContent="Start";[...$("mDots").children].forEach(s=>s.classList.remove("on"));}
$("mStart").addEventListener("click",()=>M.on?mStop():mStart());onClose["s-metro"]=mStop;

/* ================= ear trainer ================= */
const INT={1:"Minor 2nd",2:"Major 2nd",3:"Minor 3rd",4:"Major 3rd",5:"Perfect 4th",6:"Tritone",7:"Perfect 5th",8:"Minor 6th",9:"Major 6th",10:"Minor 7th",11:"Major 7th",12:"Octave"};
const LEVELS=[[4,5,7,12],[2,3,4,5,7,9,12],[1,2,3,4,5,6,7,8,9,10,11,12]];
const E={level:0,ans:null,root:52,score:0,total:0,locked:false};
function eChoices(){const box=$("eChoices");box.innerHTML="";LEVELS[E.level].forEach(i=>{const b=document.createElement("button");b.textContent=INT[i];b.dataset.i=i;b.addEventListener("click",()=>eAnswer(i,b));box.appendChild(b);});}
function ePlayCur(){const c=ac();const t=c.currentTime+.05;pluck(E.root,t,.5,.7);pluck(E.root+E.ans,t+.75,.5,.7);pluck(E.root,t+1.6,.4,1.2);pluck(E.root+E.ans,t+1.6,.4,1.2);}
function eNew(){const L=LEVELS[E.level];E.ans=L[Math.floor(Math.random()*L.length)];E.root=45+Math.floor(Math.random()*14);E.locked=false;[...$("eChoices").children].forEach(b=>b.className="");$("eStatus").textContent="Which interval was that?";$("eStatus").classList.remove("good");ePlayCur();}
function eAnswer(i,b){if(E.ans==null){eNew();return;}if(E.locked)return;E.locked=true;E.total++;const right=i===E.ans;if(right)E.score++;b.classList.add(right?"right":"wrong");
  if(!right){const rb=[...$("eChoices").children].find(x=>+x.dataset.i===E.ans);if(rb)rb.classList.add("right");}
  $("eStatus").textContent=right?"Correct!":"That was a "+INT[E.ans]+".";$("eStatus").classList.toggle("good",right);$("eScore").textContent=E.score+" / "+E.total;$("ePlay").textContent="Next interval";if(E.total%5===0)logDay();}
$("ePlay").addEventListener("click",()=>{if(E.ans!=null&&!E.locked){ePlayCur();return;}eNew();$("ePlay").textContent="Play it again";});
document.querySelectorAll("#eLevel button").forEach(b=>b.addEventListener("click",()=>{E.level=+b.dataset.l;document.querySelectorAll("#eLevel button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));E.ans=null;eChoices();$("ePlay").textContent="Play interval";$("eStatus").textContent="";}));

/* ================= profile ================= */
function renderStats(){const done=LESSONS.filter((_,i)=>S.done[i]).length;const best=Object.entries(S.best).filter(([k])=>!/^strum:/.test(k)).reduce((a,[,b])=>Math.max(a,b),0);if(typeof renderProgress==="function")try{renderProgress();}catch(e){}
  $("stats").innerHTML='<div class="stat"><b>'+streak()+'</b><span>Day streak</span></div><div class="stat"><b>'+done+'/'+LESSONS.length+'</b><span>Lessons done</span></div><div class="stat"><b>'+(S.tabs.length+S.progs.length)+'</b><span>Songs added</span></div><div class="stat"><b>'+best+'</b><span>Best chord changes</span></div>';
  $("pTun").textContent=T.tuningName(OPEN)+" · "+T.tuningNotes(OPEN);$("streakPill").innerHTML="<b>"+streak()+"</b> day streak";}
$("pVol").value=String(Math.round(S.vol*100));$("pVolOut").textContent=Math.round(S.vol*100)+"%";
$("pVol").addEventListener("input",e=>{S.vol=+e.target.value/100;$("pVolOut").textContent=e.target.value+"%";if(master)master.gain.value=S.vol;});$("pVol").addEventListener("change",save);
$("pTest").addEventListener("click",()=>{const c=ac();const v=voicingOf("G");if(v)strumV(v,c.currentTime+.03,.32,2.6);});
$("pTunBtn").addEventListener("click",()=>show("tools"));

/* ================= on-screen coaching (shown in each screen's status line) ================= */
const STATUS_OF={"s-song":"tpStatus","s-chord":"chStatus","s-scales":"scStatus","s-drill":"tBest","v-tools":"tnHint"};
function tutorSay(text,o){o=o||{};const top=stack.length?stack[stack.length-1]:"v-"+curView;const id=o.status||STATUS_OF[top];if(!id||!$(id))return false;
  const now=performance.now();if(o.key){const k="_say_"+o.key;if(now-(tutorSay[k]||0)<(o.cooldown||4000))return false;tutorSay[k]=now;}
  const el=$(id);el.textContent=text;el.classList.toggle("good",o.mood==="good");
  if(id==="tpStatus"){const a=$("tpAct");a.innerHTML="";(o.actions||[]).slice(0,2).forEach(x=>{const btn=document.createElement("button");btn.className="btn small";btn.textContent=x.label;btn.addEventListener("click",()=>{a.innerHTML="";x.fn();});a.appendChild(btn);});}
  if(o.visual&&id!=="tnHint"){const v=$(id+"Vis");if(v){v.innerHTML=o.visual;v.hidden=false;clearTimeout(tutorSay._vt);tutorSay._vt=setTimeout(()=>{v.hidden=true;},9000);}}
  if(!o.noVoice&&typeof voiceSay==="function")try{voiceSay(text,{mood:o.mood,important:!!o.important});}catch(e){}
  return true;}
/* ---------- listening helpers ---------- */
const CHORD_TYPES=[["",[0,4,7],0],["m",[0,3,7],0],["7",[0,4,7,10],.035],["maj7",[0,4,7,11],.035],["m7",[0,3,7,10],.035],["sus2",[0,2,7],.03],["sus4",[0,5,7],.03],["5",[0,7],.06],["dim",[0,3,6],.05]];
function identifyChord(ch,bassPc){let best=null,second=null;for(let r=0;r<12;r++)for(const [q,iv,pen] of CHORD_TYPES){const pcs=iv.map(i=>(r+i)%12);let sc=chromaCos(ch,pcs)-pen;if(bassPc===r)sc+=.035;const c={name:NOTES[r]+q,root:r,q,pcs,score:sc};
  if(!best||sc>best.score){second=best;best=c;}else if(!second||sc>second.score)second=c;}return {best,second};}
const KP_MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],KP_MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
function pearson(a,b){const n=a.length;let ma=0,mb=0;for(let i=0;i<n;i++){ma+=a[i];mb+=b[i];}ma/=n;mb/=n;let num=0,da=0,db=0;for(let i=0;i<n;i++){const x=a[i]-ma,y=b[i]-mb;num+=x*y;da+=x*x;db+=y*y;}return da&&db?num/Math.sqrt(da*db):0;}
function estimateKey(acc){let best=null,second=null;for(let r=0;r<12;r++)for(const [mode,prof] of [["major",KP_MAJ],["minor",KP_MIN]]){const rot=[];for(let i=0;i<12;i++)rot.push(prof[(i-r+12)%12]);const c=pearson(acc,rot);const k={r,mode,c};if(!best||c>best.c){second=best;best=k;}else if(!second||c>second.c)second=k;}return {best,second};}
const MAJ_SCALE=[0,2,4,5,7,9,11],MIN_SCALE=[0,2,3,5,7,8,10];
function keyChords(k){const sc=k.mode==="major"?MAJ_SCALE:MIN_SCALE;const q=k.mode==="major"?["","m","m","","","m","dim"]:["m","dim","","m","m","",""];return sc.map((iv,i)=>NOTES[(k.r+iv)%12]+q[i]);}
function bestPos(midi,near){let best=null;for(let s=0;s<6;s++){const f=midi-OPEN[s];if(f<0||f>15)continue;const d=near==null?f:Math.abs(f-near);if(!best||d<best.d)best={s,f,d};}return best;}
/* wrong-note coaching shared by the tab player and scales */
function coachNote(target,played,tun,where){tun=tun||OPEN;const diff=played-target.m;
  const same=target.fret+diff;const pp=(same>=0&&same<=22&&Math.abs(diff)<=5)?{s:target.s,f:same}:(function(){let b=null;for(let s=0;s<6;s++){const f=played-tun[s];if(f<0||f>22)continue;const d=Math.abs(f-target.fret)+Math.abs(s-target.s)*2;if(!b||d<b.d)b={s,f,d};}return b||{s:target.s,f:Math.max(0,same)};})();
  const strn=si=>strShort(si,tun);let text;
  if(diff%12===0)text="Right note, wrong octave"+(where?" in "+where:"")+". The tab wants "+NOTES[target.m%12]+" on the "+strn(target.s)+" string, fret "+target.fret+".";
  else if(pp.s===target.s&&Math.abs(diff)<=5)text="You played "+NOTES[((played%12)+12)%12]+(where?" in "+where:"")+". It should be "+NOTES[target.m%12]+": same string, "+Math.abs(diff)+" fret"+(Math.abs(diff)>1?"s":"")+" "+(diff>0?"lower":"higher")+" (fret "+target.fret+").";
  else text="You played "+NOTES[((played%12)+12)%12]+(where?" in "+where:"")+". The tab wants "+NOTES[target.m%12]+" on the "+strn(target.s)+" string, fret "+target.fret+".";
  return {text,visual:miniNeckSVG([{s:pp.s,f:pp.f,cls:"played",label:NOTES[((played%12)+12)%12]},{s:target.s,f:target.fret,cls:"target",label:NOTES[target.m%12]}],tun)};}
function barOf(beat){const bl=barStarts();let i=0;for(let k=0;k<bl.length;k++)if(bl[k]<=beat+1e-6)i=k;return i;}
/* ---------- tab player coaching ---------- */
function tpCoachReset(){TP.tim=[];TP.missBar={};TP.wrong={};TP.waitWrong=0;}
tpCoachReset();
function tpCoachWrongFrame(fr){if(!fr.stable||fr.note<0)return;const ev=TP.parsed.events,s=spb(),now=ctx.currentTime;
  for(let i=TP.done;i<ev.length;i++){const e=ev[i];const dt=TP.t0+e.beat*s-now;if(dt>.15)break;if(e.hit||dt<-.4||e.notes.length!==1)continue;if(!noteOK(fr,e.notes[0].m))TP.wrong[i]=fr.note;}}
function tpCoachMiss(i){const e=TP.parsed.events[i];const b=barOf(e.beat);TP.missBar[b]=(TP.missBar[b]||0)+1;
  if(TP.wrong[i]!=null&&e.notes.length===1){const c=coachNote(e.notes[0],TP.wrong[i],TP.tun,"bar "+(b+1));tutorSay(c.text,{visual:c.visual,mood:"warn",key:"tpwrong",cooldown:5500});}}
function tpCoachHit(i,now){const e=TP.parsed.events[i];const sched=TP.t0+e.beat*spb();TP.tim.push(now-.06-sched);}
function tpCoachSummary(){if(!Mic.on||TP.done<8)return;const pct=Math.round(100*TP.hits/TP.done);let t="That run: "+TP.hits+" of "+TP.done+" notes ("+pct+"%).";runLog(pct);const adapted=diffAdapt(pct);
  if(TP.tim.length>=6){const avg=TP.tim.reduce((a,b)=>a+b,0)/TP.tim.length;if(avg<-.07)t+=" You're rushing a little, landing about "+Math.round(-avg*1000)+" ms early. Wait for the light to land.";else if(avg>.09)t+=" You're dragging a bit, about "+Math.round(avg*1000)+" ms late. Look one note ahead.";else t+=" Your timing is right on.";}
  const bars=Object.entries(TP.missBar).sort((a,b)=>b[1]-a[1]);const acts=[];
  if(bars.length&&pct<92){const b=+bars[0][0];const a=Math.max(0,b),z=a+1;t+=" Bars "+(a+1)+"–"+(z+1)+" gave you the most trouble.";acts.push({label:"Loop bars "+(a+1)+"–"+(z+1)+" at 75%",fn:()=>setSection(a,z,.75)});}
  else if(pct>=92&&TP.speed<1.25)acts.push({label:"Try it faster",fn:()=>{const i=SPEEDS.indexOf(TP.speed);TP.speed=SPEEDS[Math.min(SPEEDS.length-1,i+1)];$("tpSpeed").textContent=TP.speed+"x";tpPlay();}});
  const ai=typeof aiOn==="function"&&aiOn("tips");tutorSay(t+adapted,{mood:pct>=85?"good":"tip",actions:acts,noVoice:ai,important:true});if(ai)aiRunTip(t+adapted,pct);tpCoachReset();}
function setSection(a,z,speed){const bl=barStarts();TP.secA=bl[a]||0;TP.secB=bl[z+1]!=null?bl[z+1]:TP.rh.total;TP.secLabel="Bars "+(a+1)+"–"+(z+1);if(speed){TP.speed=speed;$("tpSpeed").textContent=speed+"x";}
  $("tpSecChip").hidden=false;$("tpSecChip").textContent=TP.secLabel+" ✕";if(stack[stack.length-1]!=="s-song")openScreen("s-song");tpPause();TP.pos=TP.secA;tpPlay();}
$("tpSecChip").addEventListener("click",()=>{TP.secA=TP.secB=null;$("tpSecChip").hidden=true;toast("Section loop off",1500);});
function tpCoachIntro(){if(!TP.parsed||!TP.parsed.events.length)return;const name=T.tuningName(TP.tun);
  if(!T.sameTuning(TP.tun,OPEN))tutorSay("Heads up: this one's in "+name+" ("+T.tuningNotes(TP.tun)+"). Tune to it first.",{mood:"tip",key:"tpintro"+TP.tab.id,cooldown:60000,actions:[{label:"Tune to "+name,fn:()=>{setTuning(TP.tun);closeAllScreens();show("tools");}}]});
  else if(TP.capo)tutorSay("Put a capo on fret "+TP.capo+" for this one.",{key:"tpintro"+TP.tab.id,cooldown:60000});
  else if(TP.bpm>=130)tutorSay("This one's quick at "+TP.bpm+" BPM. Start at 0.75x and use Wait mode for tricky bits.",{key:"tpintro"+TP.tab.id,cooldown:60000,actions:[{label:"Set 0.75x",fn:()=>{TP.speed=.75;$("tpSpeed").textContent="0.75x";}}]});}
/* ---------- chord coaching ---------- */
function chordDiagnose(ch,p,v){const pcs=T.chordPcs(p);let mx=0;for(let i=0;i<12;i++)mx=Math.max(mx,ch[i]);if(!mx)return null;
  const strOf=pc=>v.f.map((f,i)=>f>=0&&((OPEN[i]+f)%12===pc)?i:-1).filter(i=>i>=0);
  const missing=pcs.filter(pc=>ch[pc]<mx*.2);const extra=[];for(let pc=0;pc<12;pc++)if(!pcs.includes(pc)&&ch[pc]>mx*.6)extra.push(pc);
  if(missing.length){const pc=missing[0];const ss=strOf(pc);if(!ss.length)return null;return {text:"I can't hear the "+NOTES[pc]+" note in your "+p.name+" chord. That's your "+ss.map(i=>strShort(i)).join(" and ")+" string"+(ss.length>1?"s":"")+". Press firmly just behind the fret and arch your fingers so nothing touches "+(ss.length>1?"them":"it")+".",visual:'<div style="max-width:140px">'+diagramSVG(v,{bad:ss})+'</div>'};}
  if(extra.length){const mutes=v.f.map((f,i)=>f<0?i:-1).filter(i=>i>=0);return {text:"I'm hearing "+NOTES[extra[0]]+", which isn't in "+p.name+". Check for a finger on the wrong fret"+(mutes.length?", or skip the strings marked X":"")+".",visual:'<div style="max-width:140px">'+diagramSVG(v,{bad:mutes})+'</div>'};}
  return null;}
/* ================= song builder ================= */
const MOODS=[
  {id:"happy",name:"Happy",root:7,scale:[0,2,4,5,7,9,11],sname:"major scale",chords:[[0,""],[5,""],[7,""],[9,"m"],[2,"m"]],tip:"Bright and open. Ending a phrase on the root note feels like coming home."},
  {id:"sad",name:"Sad",root:9,scale:[0,2,3,5,7,8,10],sname:"natural minor",chords:[[0,"m"],[8,""],[3,""],[10,""],[5,"m"]],tip:"Minor and heartfelt. Moving from the i chord to the VI chord gives a bittersweet lift."},
  {id:"dreamy",name:"Dreamy",root:0,scale:[0,2,4,6,7,9,11],sname:"Lydian",chords:[[0,"maj7"],[2,""],[7,"maj7"],[9,"m7"],[4,"m7"]],tip:"The raised 4th makes it float. Let notes ring into each other and use maj7 chords."},
  {id:"dark",name:"Dark",root:4,scale:[0,1,3,5,7,8,10],sname:"Phrygian",chords:[[0,"m"],[1,""],[5,"m"],[8,""],[10,"m"]],tip:"The flat 2nd is tense. Rock between the root and the note one fret above it."},
  {id:"bluesy",name:"Bluesy",root:4,scale:[0,3,5,6,7,10],sname:"blues scale",chords:[[0,"7"],[5,"7"],[7,"7"]],tip:"Lean on the flat 5th for grit, then resolve to the root or the 5th."},
  {id:"chill",name:"Chill",root:2,scale:[0,2,4,7,9],sname:"major pentatonic",chords:[[0,""],[10,""],[5,""],[2,"m7"]],tip:"Pentatonic notes never clash. Leave space between phrases."},
  {id:"mysterious",name:"Mysterious",root:2,scale:[0,2,3,5,7,9,10],sname:"Dorian",chords:[[0,"m7"],[5,""],[3,""],[10,""]],tip:"Minor with a hopeful 6th. Alternate the i and IV chords."},
  {id:"epic",name:"Epic",root:4,scale:[0,2,3,5,7,8,10],sname:"minor scale",chords:[[0,"5"],[8,"5"],[10,"5"],[3,"5"],[5,"5"]],tip:"Power chords on the low strings. Climb from the VI to the VII to the root for a big lift."}];
const PART_NAMES=["Intro","Verse","Chorus","Bridge","Solo","Outro"];
if(!Array.isArray(S.builds))S.builds=[];
const SB={song:null,live:null,rec:false,t0:0,pend:null,pendN:0,cur:null,lastR:0,onset:false,quiet:0,lastPos:null,timer:null,playQ:[],playStart:0,playIdx:-1,saveT:0,hl:-1};
const moodOf=()=>MOODS.find(m=>m.id===SB.song.mood)||MOODS[0];
/* the scale: the mood's own, or one picked from the Scale menu */
const sbScale=()=>{const k=SB.song.scale;const sc=k!=null&&T.SCALES[k];return sc?{ivs:sc[1],name:sc[0].replace(/\s*\(.*\)/,"")}:{ivs:moodOf().scale,name:moodOf().sname};};
const scalePcs=()=>sbScale().ivs.map(i=>(SB.song.root+i)%12);
const moodChords=()=>moodOf().chords.map(([iv,q])=>NOTES[(SB.song.root+iv)%12]+q);
function sbNew(){const m=MOODS[0];return {id:"b"+Date.now(),title:"",mood:m.id,root:m.root,bpm:90,parts:[{name:"Verse",ev:[]}],pi:0,updated:Date.now()};}
function sbSave(){clearTimeout(SB.saveT);SB.saveT=setTimeout(()=>{SB.song.updated=Date.now();const i=S.builds.findIndex(x=>x.id===SB.song.id);const has=SB.song.parts.some(p=>p.ev.length)||SB.song.title;
  if(!has)return;if(i>=0)S.builds[i]=SB.song;else S.builds.unshift(SB.song);save();$("sbSaved").textContent="Saved";setTimeout(()=>$("sbSaved").textContent="",1500);},400);}
const curPart=()=>SB.song.parts[SB.song.pi]||SB.song.parts[0];
function sbPos(midi){const last=SB.lastPos;let best=null;for(let s=0;s<6;s++){const f=midi-OPEN[s];if(f<0||f>15)continue;const d=last?Math.abs(f-last.f)+Math.abs(s-last.s)*.6:f+(s<2?.5:0);if(!best||d<best.d)best={s,f,d};}
  if(best)SB.lastPos={s:best.s,f:best.f};return best?{s:best.s,f:best.f}:{s:0,f:Math.max(0,midi-OPEN[0])};}
function sbRenderBoard(){const sc=scalePcs(),root=SB.song.root,l=SB.live;const ev=curPart().ev;const hlE=SB.hl>=0?ev[SB.hl]:null;
  $("sbBoard").innerHTML=boardSVG((si,f)=>{const m=OPEN[si]+f,pc=m%12;
    if(hlE&&hlE.k==="n"&&hlE.s===si&&hlE.f===f)return {cls:"target",label:NOTES[pc]};
    if(l){if(l.type==="note"&&m===l.midi)return {cls:sc.includes(pc)?"live":"out",label:NOTES[pc]};if(l.type==="chord"&&l.pcs.includes(pc))return {cls:sc.includes(pc)?"live":"out",label:NOTES[pc]};}
    if(S.sbDeg){const ivs=sbScale().ivs;return degMark(root,ivs,pc,S.sbLab);}
    if(sc.includes(pc))return {cls:pc===root?"root":"tone",label:NOTES[pc]};return null;});
  const lg=$("sbLegend");lg.hidden=!S.sbDeg;$("sbCol").hidden=!S.sbDeg;colSeg("sbCol",sbRenderBoard);$("sbLegendOld").hidden=!!S.sbDeg;$("sbLab").hidden=!S.sbDeg;$("sbDeg").checked=!!S.sbDeg;
  document.querySelectorAll("#sbLab button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.l===(S.sbLab||"n")?"true":"false"));if(S.sbDeg)degLegend(lg,root,sbScale().ivs);}
$("sbDeg").addEventListener("change",e=>{S.sbDeg=e.target.checked;save();sbRenderBoard();});
document.querySelectorAll("#sbLab button").forEach(b=>b.addEventListener("click",()=>{S.sbLab=b.dataset.l;save();sbRenderBoard();}));
function sbLive(){const l=SB.live,sc=scalePcs();
  if(!l){$("sbMode").textContent=SB.rec?"Recording":Mic.on?"Listening":"Ready";$("sbName").textContent="–";$("sbSub").textContent="Notes that fit: "+sc.map(p=>NOTES[p]).join(" ");$("sbDg").innerHTML="";$("sbFit").textContent="";sbRenderBoard();return;}
  if(l.type==="note"){const fits=sc.includes(l.midi%12);$("sbMode").textContent=SB.rec?"Recording · note":"Note";$("sbName").textContent=T.midiName(l.midi);$("sbSub").textContent=(l.cents>=0?"+":"")+Math.round(l.cents)+" cents";$("sbDg").innerHTML="";
    $("sbFit").textContent=fits?"Fits the "+moodOf().name.toLowerCase()+" mood":"Outside the mood. Try "+NOTES[[1,11].map(d=>(l.midi+d)%12).find(p=>sc.includes(p))??sc[0]]+" instead";$("sbFit").className="small "+(fits?"good-t":"bad-t");}
  else{const out=l.pcs.filter(p=>!sc.includes(p));$("sbMode").textContent=SB.rec?"Recording · chord":"Chord";$("sbName").textContent=l.name;$("sbSub").textContent=l.pcs.map(p=>NOTES[p]).join(" ");const v=voicingOf(l.name);$("sbDg").innerHTML=v?'<div style="width:88px">'+diagramSVG(v)+'</div>':"";
    $("sbFit").textContent=out.length?"Has "+out.map(p=>NOTES[p]).join(", ")+", outside the mood":"Fits the "+moodOf().name.toLowerCase()+" mood";$("sbFit").className="small "+(out.length?"bad-t":"good-t");}
  sbRenderBoard();}
function sbRenderStrip(){const box=$("sbStrip");box.innerHTML="";const ev=curPart().ev;
  if(!ev.length){box.innerHTML='<div class="small muted">Empty. Record with the mic, tap the neck, or tap a chord above to add to '+esc(curPart().name)+'.</div>';}
  ev.forEach((e,i)=>{const b=document.createElement("button");b.className="evchip"+(e.k==="c"?" ch":"")+(i===SB.playIdx?" on":"");b.innerHTML=e.k==="c"?esc(e.name):esc(NOTES[e.m%12])+'<small>'+["E","A","D","G","B","e"][e.s]+(e.f)+'</small>';
    b.addEventListener("click",()=>{sbAudition(e);SB.hl=i;sbRenderBoard();});box.appendChild(b);});
  box.scrollLeft=box.scrollWidth;$("sbCount").textContent=ev.length?ev.length+" event"+(ev.length>1?"s":"")+" · "+Math.max(0,(ev[ev.length-1].t-ev[0].t)).toFixed(1)+" s":"";}
function sbRenderParts(){const box=$("sbParts");box.innerHTML="";SB.song.parts.forEach((p,i)=>{const b=document.createElement("button");b.className="chip";b.textContent=p.name+(p.ev.length?" · "+p.ev.length:"");b.setAttribute("aria-pressed",i===SB.song.pi?"true":"false");
    b.addEventListener("click",()=>{SB.song.pi=i;SB.hl=-1;sbRenderParts();sbRenderStrip();sbRenderBoard();});box.appendChild(b);});
  const add=document.createElement("button");add.className="chip";add.textContent="+ Part";add.addEventListener("click",()=>{const used=SB.song.parts.map(p=>p.name);const name=PART_NAMES.find(n=>!used.includes(n))||"Part "+(SB.song.parts.length+1);
    SB.song.parts.push({name,ev:[]});SB.song.pi=SB.song.parts.length-1;sbRenderParts();sbRenderStrip();sbSave();});box.appendChild(add);}
function sbRender(){$("sbTitle").value=SB.song.title||"";const mb=$("sbMoods");mb.innerHTML="";MOODS.forEach(m=>{const b=document.createElement("button");b.className="chip";b.textContent=m.name;b.setAttribute("aria-pressed",m.id===SB.song.mood?"true":"false");
    b.addEventListener("click",()=>{const had=SB.song.parts.some(p=>p.ev.length);SB.song.mood=m.id;delete SB.song.scale;if(!had)SB.song.root=m.root;sbRender();sbSave();});mb.appendChild(b);});
  $("sbMoodTip").textContent=NOTES[SB.song.root]+" "+sbScale().name+". "+(SB.song.scale!=null?"Your own scale. The chords still follow the "+moodOf().name.toLowerCase()+" mood.":moodOf().tip);
  const rb=$("sbRoots");rb.innerHTML="";NOTES.forEach((n,i)=>{const b=document.createElement("button");b.className="chip";b.textContent=n;b.setAttribute("aria-pressed",i===SB.song.root?"true":"false");b.addEventListener("click",()=>{SB.song.root=i;sbRender();sbSave();});rb.appendChild(b);});
  const cb=$("sbChords");cb.innerHTML="";moodChords().forEach(n=>{const b=document.createElement("button");b.className="chip";b.textContent=n;b.addEventListener("click",()=>{const v=voicingOf(n);if(v){const c=ac();strumV(v,c.currentTime+.02,.32,2);}sbAdd({k:"c",name:n},2);});cb.appendChild(b);});
  const ss=$("sbScale");ss.innerHTML="";ss.add(new Option("Mood's scale ("+moodOf().sname+")","mood"));T.SCALES.forEach((q,i)=>ss.add(new Option(q[0],String(i))));ss.value=SB.song.scale!=null&&T.SCALES[SB.song.scale]?String(SB.song.scale):"mood";
  const ts=$("sbTun");ts.innerHTML="";let hit=false;T.TUN_PRESETS.forEach((q,i)=>{const o=new Option(q.name,String(i));if(!hit&&T.sameTuning(q.tun,OPEN)){o.selected=true;hit=true;}ts.add(o);});if(!hit){const o=new Option(T.tuningName(OPEN),"cur");o.selected=true;ts.add(o);}
  $("sbBpm").value=String(SB.song.bpm);$("sbBpmOut").textContent=SB.song.bpm+" BPM";sbRenderParts();sbRenderStrip();sbLive();}
$("sbScale").addEventListener("change",e=>{const v=e.target.value;if(v==="mood")delete SB.song.scale;else SB.song.scale=+v;sbRender();sbSave();});
$("sbTun").addEventListener("change",e=>{const v=e.target.value;if(v==="cur")return;setTuning(T.TUN_PRESETS[+v].tun);SB.lastPos=null;sbRender();});
function sbAdd(e,beats){const ev=curPart().ev;if(ev.length>=600){toast("This part is full. Add a new part.");return;}
  const step=(beats||.5)*60/SB.song.bpm;e.t=e.t!=null?e.t:(ev.length?ev[ev.length-1].t+step:0);ev.push(e);SB.hl=-1;sbRenderStrip();sbRenderParts();sbSave();}
function sbAudition(e){const c=ac();if(e.k==="n")pluck(e.m,c.currentTime+.02,.45,1.2,(e.s-2.5)*.12);else{const v=voicingOf(e.name);if(v)strumV(v,c.currentTime+.02,.32,1.8);}}
$("sbBoard").addEventListener("click",ev=>{const g=ev.target.closest("[data-f]");if(!g)return;const s=+g.dataset.s,f=+g.dataset.f,m=OPEN[s]+f;const c=ac();pluck(m,c.currentTime+.01,.45,1.4,(s-2.5)*.12);
  if($("sbWrite").checked){SB.lastPos={s,f};sbAdd({k:"n",m,s,f},.5);SB.hl=curPart().ev.length-1;sbRenderBoard();}});
$("sbTitle").addEventListener("input",e=>{SB.song.title=e.target.value;sbSave();});
$("sbBpm").addEventListener("input",e=>{SB.song.bpm=+e.target.value;$("sbBpmOut").textContent=SB.song.bpm+" BPM";sbSave();});
$("sbUndo").addEventListener("click",()=>{const ev=curPart().ev;if(ev.length){ev.pop();sbRenderStrip();sbRenderParts();sbSave();}});
$("sbClear").addEventListener("click",()=>{const b=$("sbClear");if(b.dataset.c!=="1"){b.dataset.c="1";b.textContent="Tap again to clear";setTimeout(()=>{b.dataset.c="";b.textContent="Clear part";},2500);return;}
  b.dataset.c="";b.textContent="Clear part";curPart().ev=[];SB.lastPos=null;sbRenderStrip();sbRenderParts();sbSave();});
/* listening */
function sbMic(fr){if(fr.off){sbStopRec();return;}
  if(fr.rms<GATE*1.3){SB.quiet++;if(SB.quiet>24&&SB.live){SB.live=null;SB.cur=null;sbLive();}SB.lastR=fr.rms;return;}
  SB.quiet=0;if(fr.rms>SB.lastR*1.7&&fr.rms>GATE*2.2)SB.onset=true;SB.lastR=fr.rms;
  const ch=fr.chroma();let tot=0,mx=0;for(let i=0;i<12;i++){tot+=ch[i];if(ch[i]>mx)mx=ch[i];}const share=tot?mx/tot:0;
  const id=identifyChord(ch,fr.note>=0?fr.note%12:null);const isNote=fr.note>=0&&fr.stable&&(share>.4||id.best.score<.7);let label=null,info=null;
  if(isNote){label="n"+fr.note;info={type:"note",midi:fr.note,cents:fr.cents};}
  else if(id.best.score>=.72&&id.best.score-id.second.score>.012){label="c"+id.best.name;info={type:"chord",name:id.best.name,pcs:id.best.pcs,root:id.best.root};}
  if(!label)return;if(label===SB.pend)SB.pendN++;else{SB.pend=label;SB.pendN=1;}
  if(SB.pendN<3)return;if(label===SB.cur&&!SB.onset)return;SB.onset=false;SB.cur=label;SB.live=info;sbLive();
  if(SB.rec){const t=(performance.now()-SB.t0)/1000;if(info.type==="note"){const p=sbPos(info.midi);sbAdd({k:"n",m:info.midi,s:p.s,f:p.f,t});}else sbAdd({k:"c",name:info.name,t});}}
async function sbListen(on){if(on){if(!(await needMic()))return false;Mic.subs.add(sbMic);}else Mic.subs.delete(sbMic);sbLive();return true;}
async function sbRec(){if(SB.rec){sbStopRec();return;}sbStopPlay();if(!(await sbListen(true)))return;const ev=curPart().ev;
  SB.t0=performance.now()-(ev.length?(ev[ev.length-1].t+1)*1000:0);SB.rec=true;SB.cur=null;SB.lastPos=null;$("sbRec").textContent="Stop recording";$("sbRec").classList.add("on");sbLive();
  if($("sbClick").checked){const c=ac();const s=60/SB.song.bpm;SB.clickT=c.currentTime+.05;SB.clickN=0;SB.clickTimer=setInterval(()=>{while(SB.clickT<ctx.currentTime+.12){click(SB.clickT,SB.clickN%4===0);SB.clickN++;SB.clickT+=60/SB.song.bpm;}},25);}
  logDay();}
function sbStopRec(){SB.rec=false;clearInterval(SB.clickTimer);$("sbRec").textContent="Record with mic";$("sbRec").classList.remove("on");sbLive();sbSave();}
/* playback */
function sbPlayList(list){sbStopPlay();if(!list.length){toast("Nothing to play yet.");return;}const c=ac();SB.playQ=list;SB.playStart=c.currentTime+.15;let next=0;
  SB.timer=setInterval(()=>{const now=ctx.currentTime;while(next<list.length&&SB.playStart+list[next].T<now+.15){const e=list[next],nx=list[next+1];const at=SB.playStart+e.T;const dur=Math.min(2.5,Math.max(.25,(nx?nx.T-e.T:1.5)));
      if(e.k==="n")pluck(e.m,at,.42,dur,(e.s-2.5)*.12);else{const v=voicingOf(e.name);if(v)strumV(v,at,.3,dur);}next++;}
    let idx=-1;for(let i=0;i<list.length;i++)if(SB.playStart+list[i].T<=now)idx=i;
    const pi=idx>=0?list[idx].pi:-1;if(pi===SB.song.pi&&list[idx].ei!==SB.playIdx){SB.playIdx=list[idx].ei;SB.hl=SB.playIdx;sbRenderStrip();sbRenderBoard();}
    if(next>=list.length&&now>SB.playStart+list[list.length-1].T+1.5)sbStopPlay();},25);
  $("sbPlayPart").textContent="Stop";$("sbPlaySong").textContent="Stop";}
function sbStopPlay(){if(SB.timer){clearInterval(SB.timer);SB.timer=null;}SB.playIdx=-1;$("sbPlayPart").textContent="Play part";$("sbPlaySong").textContent="Play song";sbRenderStrip();}
function sbListFor(parts){const out=[];let off=0;parts.forEach(({p,pi})=>{if(!p.ev.length)return;const t0=p.ev[0].t;p.ev.forEach((e,ei)=>out.push(Object.assign({},e,{T:off+(e.t-t0),pi,ei})));off+=(p.ev[p.ev.length-1].t-t0)+1.2;});return out;}
$("sbPlayPart").addEventListener("click",()=>{if(SB.timer){sbStopPlay();return;}sbPlayList(sbListFor([{p:curPart(),pi:SB.song.pi}]));});
$("sbPlaySong").addEventListener("click",()=>{if(SB.timer){sbStopPlay();return;}sbPlayList(sbListFor(SB.song.parts.map((p,pi)=>({p,pi}))));});
$("sbRec").addEventListener("click",sbRec);
$("sbListen").addEventListener("change",async e=>{if(!(await sbListen(e.target.checked)))e.target.checked=false;});
/* send to Song Master */
$("sbExport").addEventListener("click",()=>{const list=sbListFor(SB.song.parts.map((p,pi)=>({p,pi})));if(!list.length){toast("Add some notes or chords first.");return;}
  const bpm=SB.song.bpm,spb=60/bpm;const rows=[];let lastB=-1;
  list.forEach(e=>{let b=Math.round(e.T/spb*4)/4;if(b<=lastB)b=lastB+.25;lastB=b;const r=[b,0];
    if(e.k==="n")r.push(e.s,e.f);else{const v=voicingOf(e.name);if(v)v.f.forEach((f,s)=>{if(f>=0)r.push(s,f);});}if(r.length>2)rows.push(r);});
  rows.forEach((r,i)=>{const nx=rows[i+1];r[1]=nx?Math.min(4,nx[0]-r[0]):2;});
  const last=rows[rows.length-1];const total=Math.ceil((last[0]+last[1])/4)*4;const bars=[];for(let b=0;b<total;b+=4)bars.push(b);
  const title=(SB.song.title||"My song")+" (my song)";const gp={title,artist:"",tracks:[{name:"Guitar",tuning:OPEN.slice(),capo:0,ev:rows,bpm,bpb:4,total,bars}],skipped:0};
  let t=S.tabs.find(x=>x.bid===SB.song.id);if(t){t.gp=gp;t.title=title;t.ti=0;delete t.tuning;delete t.capo;delete t.bpm;}else{t={id:"t"+Date.now(),title,kind:"gp",gp,ti:0,bid:SB.song.id};S.tabs.push(t);}
  save();renderSongLists();sbSave();openSong(t.id);});
/* my songs */
function sbRenderList(){const box=$("sbList");box.innerHTML="";if(!S.builds.length){box.innerHTML='<div class="small muted">No saved songs yet. Songs save automatically as you build them.</div>';return;}
  S.builds.slice().sort((a,b)=>b.updated-a.updated).forEach(s=>{const n=s.parts.reduce((a,p)=>a+p.ev.length,0);const m=MOODS.find(x=>x.id===s.mood)||MOODS[0];const r=document.createElement("div");r.className="srow";
    r.innerHTML='<div class="ic">'+CH_IC+'</div><div><div class="t">'+esc(s.title||"Untitled song")+'</div><div class="m">'+esc(m.name+" · "+NOTES[s.root]+" · "+s.parts.length+" part"+(s.parts.length>1?"s":"")+" · "+n+" events")+'</div></div>';
    const g=document.createElement("div");g.className="row";g.style.flexWrap="nowrap";const o=document.createElement("button");o.className="btn small";o.textContent="Open";o.addEventListener("click",()=>{SB.song=s;SB.lastPos=null;closeSheet();sbRender();});
    const d=document.createElement("button");d.className="btn ghost small";d.textContent="✕";d.setAttribute("aria-label","Delete "+(s.title||"song"));d.addEventListener("click",()=>{if(d.dataset.c!=="1"){d.dataset.c="1";d.textContent="Delete?";setTimeout(()=>{d.dataset.c="";d.textContent="✕";},2500);return;}
      S.builds=S.builds.filter(x=>x.id!==s.id);save();if(SB.song&&SB.song.id===s.id){SB.song=sbNew();sbRender();}sbRenderList();});
    g.appendChild(o);g.appendChild(d);r.appendChild(g);box.appendChild(r);});}
$("sbListBtn").addEventListener("click",()=>{sbRenderList();openSheet("sbSheet");});
$("sbNewBtn").addEventListener("click",()=>{SB.song=sbNew();SB.lastPos=null;closeSheet();sbRender();$("sbTitle").focus();});
onOpen["s-build"]=()=>{if(!SB.song)SB.song=S.builds.length?S.builds.slice().sort((a,b)=>b.updated-a.updated)[0]:sbNew();sbRender();};
onClose["s-build"]=()=>{if(SB.rec)sbStopRec();sbStopPlay();Mic.subs.delete(sbMic);$("sbListen").checked=false;SB.live=null;};

/* ================= install + offline ================= */
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installCard").hidden=false;});
window.addEventListener("appinstalled",()=>{$("installCard").hidden=true;deferredInstall=null;toast("Fretwork is installed. Open it from your home screen.");});
$("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();try{await deferredInstall.userChoice;}catch(e){}deferredInstall=null;$("installCard").hidden=true;});
if("serviceWorker" in navigator&&!window.FretworkNative&&location.protocol==="https:"&&window.self===window.top&&!/claude\.ai|claudeusercontent/.test(location.hostname)){navigator.serviceWorker.register("sw.js").catch(()=>{});}
document.addEventListener("visibilitychange",()=>{if(document.hidden){tpPause();stopPlay();mStop();}});

/* ================= songs you listen to: sync, best match, learn list, difficulty, chord charts ================= */
const npClean=s=>String(s||"").replace(/\s*[\(\[][^\)\]]*(remaster|live|version|edit|mono|stereo|feat\.?|with |mix|demo|acoustic session)[^\)\]]*[\)\]]/ig,"").replace(/\s+-\s+.*(remaster|live|version|edit|mix).*$/i,"").trim();
const npMainArtist=s=>String(s||"").split(/,|&| feat\.? | ft\.? | x /i)[0].trim();
const songKey=(t,a)=>squash(npClean(t))+"|"+squash(npMainArtist(a));
const fmtDur=s=>s>0?Math.floor(s/60)+":"+String(Math.round(s%60)).padStart(2,"0"):"";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* ---------- difficulty ---------- */
const DIFFS=["Beginner","Intermediate","Advanced"];
function tabDifficulty(tr){const ev=tr&&tr.ev;if(!ev||ev.length<4)return null;const sp=60/(tr.bpm||120);let act=0;for(let i=1;i<ev.length;i++)act+=Math.min(2,Math.max(0,ev[i][0]-ev[i-1][0])*sp);act=Math.max(act,1);
  const nps=ev.length/act;let maxF=0,chordN=0,tech=0;const fr=ev.map(a=>{const fs=[];for(let k=2;k<a.length;k+=2)if(a[k+1]>0)fs.push(a[k+1]);if(a.length>5)chordN++;return fs;});
  fr.forEach(fs=>fs.forEach(f=>{if(f>maxF)maxF=f;}));const spans=[];for(let i=0;i+3<fr.length;i++){const w=fr[i].concat(fr[i+1],fr[i+2],fr[i+3]);if(w.length)spans.push(Math.max(...w)-Math.min(...w));}
  spans.sort((a,b)=>a-b);const span=spans.length?spans[Math.floor(spans.length*.9)]:0;(tr.fx||[]).forEach(o=>{if(o)Object.values(o).forEach(x=>{if(x&&(x.b||x.sl||x.h))tech++;});});
  const score=nps*.9+Math.max(0,span-3)*.45+(maxF>12?.8:maxF>7?.3:0)+tech/ev.length*5+chordN/ev.length*.6;
  return {score:Math.round(score*10)/10,level:score<2.4?0:score<4.4?1:2};}
const myLevel=()=>S.level!=null?S.level:(LESSONS.filter((_,i)=>S.done[i]).length>=10?1:0);
const DIFFC=new Map();
function tabDiffFor(t){if(!t||t.kind!=="gp")return null;if(DIFFC.has(t.id))return DIFFC.get(t.id);const d=tabDifficulty(t.gp.tracks[t.ti||0]||t.gp.tracks[0]);DIFFC.set(t.id,d);return d;}
/* ---------- look inside a downloaded file: length, tuning, part, difficulty ---------- */
/* pick the guitar part to show: the one that plays the most of the song, starting early (not a solo-only lead track) */
function pickTrack(tracks){if(!tracks||!tracks.length)return 0;const bad=/bass|drum|key|piano|organ|synth|vocal|voice|string ens/i;let idx=tracks.map((t,i)=>i).filter(i=>!bad.test(tracks[i].name||""));if(!idx.length)idx=tracks.map((t,i)=>i);
  const maxN=Math.max(1,...idx.map(i=>(tracks[i].ev||[]).length));let best=idx[0],bs=-1e9;
  idx.forEach(i=>{const t=tracks[i],ev=t.ev||[];if(!ev.length)return;const tot=Math.max(1,t.total||ev[ev.length-1][0]+4);const first=ev[0][0]/tot;const nm=t.name||"";
    const sc=ev.length/maxN-1.6*first+(/rhythm|hetfield|main|gtr ?1|guitar ?1\b/i.test(nm)?.15:0)-(/lead|solo/i.test(nm)?.1:0)-(/acoustic|clean/i.test(nm)?.05:0);if(sc>bs){bs=sc;best=i;}});return best;}
async function tabInfo(u8){if(u8[0]===0x50&&u8[1]===0x4b){let gp7=false;try{await GP.parseSong(u8,inflateRaw);gp7=true;}catch(e){}if(!gp7){const z=await unzipGp(u8);if(!z)return null;u8=z.u8;}}
  let fw;try{fw=GP.toFretwork(await GP.parseSong(u8,inflateRaw));}catch(e){return null;}if(!fw.tracks.length)return null;const ti=pickTrack(fw.tracks);const tr=fw.tracks[ti];
  const q=tabQuality(fw,tr);
  return {u8,ti,dur:tr.total*60/(tr.bpm||120),tuning:T.tuningName(tr.tuning),std:T.sameTuning(tr.tuning,STD),capo:tr.capo||0,part:/lead|solo/i.test(tr.name)?"Lead":/rhythm/i.test(tr.name)?"Rhythm":"",tracks:fw.tracks.length,diff:tabDifficulty(tr),...q};}
/* how complete a tab is: how much of the song the guitar part covers, when it starts, whether the whole band is written out */
function tabQuality(fw,tr){const ev=tr.ev||[],tot=Math.max(1,tr.total||1),bpb=tr.bpb||4,spb0=60/(tr.bpm||120);const win=new Set();ev.forEach(e=>win.add(Math.floor(e[0]/(bpb*2))));
  const nWin=Math.max(1,Math.ceil(tot/(bpb*2)));let anyWin=new Set();fw.tracks.forEach(t=>(t.ev||[]).forEach(e=>anyWin.add(Math.floor(e[0]/(bpb*2)))));
  const cover=Math.min(1,anyWin.size/nWin),part=Math.min(1,win.size/Math.max(1,anyWin.size));return {cover,partCover:part,firstAt:ev.length?ev[0][0]*spb0:0,notes:ev.length,band:(fw.skipped||0)>0,gtrs:fw.tracks.length};}
function infoText(i){if(!i)return "";const full=i.cover>=.8?"Full song":i.cover>=.5?"Most of the song":i.cover!=null?"Parts only":"";
  return [full,fmtDur(i.dur),i.std?"":i.tuning,i.capo?"Capo "+i.capo:"",i.diff?DIFFS[i.diff.level]:"",i.band?"Full band":"",i.part].filter(Boolean).join(" · ");}
function matchScore(title,want,info,target){const a=squash(title),b=squash(want);let sc=a===b?3:a.startsWith(b)?2:a.includes(b)?1:0;if(/\b(live|acoustic|cover|bass|drum|backing)\b/i.test(title)&&!/\b(live|acoustic|cover)\b/i.test(want))sc-=.6;
  if(info){if(target>0&&info.dur>0)sc+=3*Math.max(0,1-Math.abs(info.dur-target)/25);if(info.part)sc+=.3;if(info.std)sc+=.25;if(info.tracks>1)sc+=.2;
    if(FWF&&FWF.tuning&&info.tuning){if(tunNorm(FWF.tuning)===tunNorm(info.tuning)||(/standard/.test(tunNorm(FWF.tuning))&&info.std))sc+=.6;}
    if(info.cover!=null){sc+=1.4*info.cover+.8*(info.partCover==null?info.cover:info.partCover);if(info.notes<80)sc-=1;if(info.band)sc+=.4;if(info.gtrs>=2)sc+=.2;if(info.dur>0&&info.firstAt>Math.max(45,info.dur*.35))sc-=1;}}return sc;}
/* ---------- Songs to learn ---------- */
function learnFind(k){return (S.learn||[]).find(x=>x.k===k);}
function rememberHeard(t){if(!t||!t.title)return;const k=songKey(t.title,t.artist);S.heard=S.heard||[];if(learnFind(k)||S.heard.some(x=>x.k===k))return;
  S.heard.unshift({k,title:npClean(t.title),artist:npMainArtist(t.artist),album:t.album||"",img:t.img||"",dur:t.dur||0,at:Date.now(),st:"new"});if(S.heard.length>60)S.heard.length=60;save();}
function learnLater(t){const k=songKey(t.title,t.artist);S.learn=S.learn||[];if(learnFind(k)){toast("Already on your list",1500);return;}const h=(S.heard||[]).find(x=>x.k===k);
  S.learn.unshift(h?Object.assign({},h,{at:Date.now()}):{k,title:npClean(t.title),artist:npMainArtist(t.artist),album:t.album||"",img:t.img||"",dur:t.dur||0,at:Date.now(),st:"new"});
  if(h)S.heard=S.heard.filter(x=>x.k!==k);save();renderLearn();toast("Saved to Songs to learn",1600);bgCheckSoon();}
async function silentFind(title,artist,target){const found=[];await Promise.all(SOURCES.map(async src=>{try{let list=await src.find(artist,title);list=songFilter(list.map(r=>Object.assign(r,{name:r.title,song:r.title})),title);list.slice(0,6).forEach(r=>found.push({r,src}));}catch(e){}}));
  found.sort((x,y)=>matchScore(y.r.title,title,null,0)-matchScore(x.r.title,title,null,0));let best=null,bs=-9;
  await Promise.all(found.slice(0,6).map(async f=>{try{const u8=await SRC_GET[f.src.id](f.r.page);const info=await tabInfo(u8);const sc=matchScore(f.r.title,title,info,target);if(info&&sc>bs){bs=sc;best={site:f.src.id,siteName:f.src.name,page:f.r.page,title:f.r.title,artist:f.r.artist,info:{dur:info.dur,tuning:info.tuning,std:info.std,capo:info.capo,part:info.part,diff:info.diff,cover:info.cover,partCover:info.partCover,band:info.band,firstAt:info.firstAt,notes:info.notes,gtrs:info.gtrs}};}}catch(e){}}));
  return {n:found.length,best};}
let bgBusy=false,bgT=0;
async function bgCheck(){if(bgBusy||document.hidden||stack.includes("s-song"))return;const items=[...(S.learn||[]),...(S.heard||[])].filter(x=>x.st==="new"||(x.st==="none"&&Date.now()-(x.checked||0)>7*864e5));const it=items[0];if(!it)return;
  bgBusy=true;it.st="checking";renderLearn();try{const res=await silentFind(it.title,it.artist,it.dur);it.n=res.n;it.best=res.best;it.st=res.best?"found":"none";}catch(e){it.st="new";}it.checked=Date.now();bgBusy=false;save();renderLearn();}
function bgCheckSoon(){clearTimeout(bgT);bgT=setTimeout(bgCheck,1500);}
setInterval(bgCheck,75000);
async function learnGet(it,btn){if(!it.best){npFind(it.title,it.artist,it.dur);return;}if(btn){btn.disabled=true;btn.textContent="Getting…";}
  try{let u8=await SRC_GET[it.best.site](it.best.page);const info=await tabInfo(u8);if(!info)throw new Error("bad");await importGp(info.u8,it.best.title+" - "+(it.best.artist||it.artist));const t=TP.tab;if(t){t.syncKey=it.k;save();}tuneHeadsUp();}
  catch(e){toast("Couldn't download it. Try Find for other versions.",3500);if(btn){btn.disabled=false;btn.textContent="Learn";}}}
function learnRow(it,removable){const r=document.createElement("div");r.className="srow lrow";const d=it.best&&it.best.info;
  const meta=it.st==="checking"?"Looking for tabs…":it.st==="found"?(it.n+" tab"+(it.n>1?"s":"")+" · "+[d&&d.diff?DIFFS[d.diff.level]:"",d&&!d.std?d.tuning:""].filter(Boolean).join(" · ")):it.st==="none"?"No tab yet · try a chord chart":"Not checked yet";
  r.innerHTML=(it.img?'<img class="npimg" alt="" src="'+esc(it.img)+'">':'<div class="ic">'+TAB_IC+'</div>')+'<div><div class="t">'+esc(it.title)+'</div><div class="m">'+esc(it.artist)+" · "+esc(meta)+'</div></div>';
  const b=document.createElement("button");b.className="btn small";b.textContent=it.st==="found"?"Learn":"Find";b.addEventListener("click",()=>learnGet(it,b));r.appendChild(b);
  if(removable){const x=document.createElement("button");x.className="lx";x.setAttribute("aria-label","Remove");x.textContent="✕";x.addEventListener("click",()=>{S.learn=S.learn.filter(y=>y!==it);save();renderLearn();});r.appendChild(x);}
  if(!it.img&&!it.imgTried){it.imgTried=true;artLookup(it.artist,it.title).then(res=>{if(res&&res.url){it.img=res.url;save();const ic=r.querySelector(".ic");if(ic)ic.outerHTML='<img class="npimg" alt="" src="'+esc(res.url)+'">';}}).catch(()=>{});}
  return r;}
function renderLearn(){const box=$("learnBox");if(!box)return;box.innerHTML="";const lvl=myLevel();
  const sec=(title,items,rm)=>{if(!items.length)return;const h=document.createElement("div");h.className="lhead";h.textContent=title;box.appendChild(h);items.forEach(it=>box.appendChild(learnRow(it,rm)));};
  const all=[...(S.learn||[]),...(S.heard||[])];
  sec("You can play these now",all.filter(it=>it.st==="found"&&it.best&&it.best.info&&it.best.info.diff&&it.best.info.diff.level<=lvl).slice(0,4),false);
  sec("Saved for later",(S.learn||[]).slice(0,12),true);
  const heardFound=(S.heard||[]).filter(it=>it.st==="found");if(heardFound.length){sec(heardFound.length+" song"+(heardFound.length>1?"s":"")+" you've listened to "+(heardFound.length>1?"have":"has")+" tabs",heardFound.slice(0,6),false);}
  const dd=box.closest("details");if(dd)dd.hidden=!box.children.length;}
/* ---------- tuning heads-up after a song comes in ---------- */
function tuneHeadsUp(){if(!TP.tab)return;if(!T.sameTuning(TP.tun,OPEN)||TP.capo){toast("Heads up: this tab is in "+T.tuningName(TP.tun)+(TP.capo?" with a capo on fret "+TP.capo:"")+". Tap “Tune my guitar” first.",5000);}}
/* ---------- play along with the real recording ---------- */
const REC={on:false,pos0:0,t0:0,playing:false,dur:0,key:"",src:"",lastB:0,poll:0,guideWas:true,align:false};
function recAvailable(){return !!REC.audio||ytReady()||ytAppMode();}
async function recPoll(){if(REC.audio){const a=REC.audio;recSet(a.currentTime*1000,!a.paused&&!a.ended);REC.dur=a.duration||0;REC.key="";REC.src="the recording";return true;}
  if(ytReady()){ytSample();return true;}
  if(ytAppMode())return ytAppPoll();
  return false;}
function recSet(posMs,playing){const now=performance.now();const est=REC.pos0+(REC.playing?(now-REC.t0)*(REC.rate||1):0);const d=posMs-est;
  if(REC.seekT&&now-REC.seekT<2000&&Math.abs(d)>1500){REC.playing=playing;return;}
  if(REC.playing&&playing&&Math.abs(d)<150){REC.pos0=est+d*.25;}else REC.pos0=posMs;REC.t0=now;REC.playing=playing;}
const recPos=()=>REC.audio?REC.audio.currentTime:(REC.pos0+(REC.playing?(performance.now()-REC.t0)*(REC.rate||1):0))/1000;
async function recCmd(a,ms){if(REC.audio){const el=REC.audio;if(a==="seek")el.currentTime=Math.max(0,ms/1000);else if(a==="play")el.play().catch(()=>{});else if(a==="pause")el.pause();setTimeout(recPoll,50);return;}
  const P=ytReady()?YT2.player:null;if(P){try{if(a==="seek")P.seekTo(Math.max(0,ms/1000),true);else if(a==="play")P.playVideo();else if(a==="pause")P.pauseVideo();}catch(e){}}
  else if(ytAppMode()){try{window.FretworkNative.transport(a,ms||0);}catch(e){}}
  if(a==="seek"){REC.pos0=ms;REC.t0=performance.now();REC.seekT=performance.now();}else{REC.pos0=recPos()*1000;REC.t0=performance.now();REC.playing=a==="play";}setTimeout(recPoll,350);}
function recOffset(){return TP.tab&&Number.isFinite(TP.tab.syncOff)?TP.tab.syncOff:0;}
function recSaveOffset(v){if(!TP.tab)return;TP.tab.syncOff=Math.round(v*100)/100;if(S.tabs.includes(TP.tab))save();recUI();}
/* sync points: pairs of [time in the recording (s), beat in the tab]. One point lines the tab up;
   more points bend it to follow a band that speeds up or slows down. */
function recPts(){const t=TP.tab;return t&&Array.isArray(t.syncPts)?t.syncPts:[];}
function recSynced(){return recPts().length>0||(TP.tab&&Number.isFinite(TP.tab.syncOff));}
function recSeg(P,i,s,clamp){const [t0,b0]=P[i],[t1,b1]=P[i+1];let k=(b1-b0)/Math.max(.05,t1-t0);if(clamp)k=Math.max(.8/s,Math.min(1.25/s,k));return k;}
function recToBeat(t){const s=spb(),P=recPts();if(!P.length)return (t-recOffset())/s;if(P.length===1)return P[0][1]+(t-P[0][0])/s;
  if(t<=P[0][0])return P[0][1]+(t-P[0][0])*recSeg(P,0,s,true);const L=P.length-1;if(t>=P[L][0])return P[L][1]+(t-P[L][0])*recSeg(P,L-1,s,true);
  let i=0;while(t>P[i+1][0])i++;return P[i][1]+(t-P[i][0])*recSeg(P,i,s,false);}
function beatToRec(b){const s=spb(),P=recPts();if(!P.length)return recOffset()+b*s;if(P.length===1)return P[0][0]+(b-P[0][1])*s;
  if(b<=P[0][1])return P[0][0]+(b-P[0][1])/recSeg(P,0,s,true);const L=P.length-1;if(b>=P[L][1])return P[L][0]+(b-P[L][1])/recSeg(P,L-1,s,true);
  let i=0;while(b>P[i+1][1])i++;return P[i][0]+(b-P[i][1])/recSeg(P,i,s,false);}
function recSavePts(P){if(!TP.tab)return;delete TP.tab.syncAuto;TP.tab.syncPts=P.map(([t,b])=>[Math.round(t*1000)/1000,Math.round(b*1000)/1000]);delete TP.tab.syncOff;if(REC.key)TP.tab.syncKey=REC.key;if(S.tabs.includes(TP.tab))save();recUI();}
/* add a point; drop old ones close by or ones that would make time run backwards */
function recAddPt(t,b,reset){let P=reset?[]:recPts().slice();if(!reset&&!TP.tab.syncPts&&Number.isFinite(TP.tab.syncOff)){const s=spb();P=[[recOffset(),0]];}
  P=P.filter(([pt,pb])=>Math.abs(pt-t)>=3&&!(pt<t&&pb>=b)&&!(pt>t&&pb<=b));P.push([t,b]);P.sort((x,y)=>x[0]-y[0]);recSavePts(P);}
/* nudge the notes sooner or later right here (d seconds, + = later) */
function recNudge(d){if(!TP.tab)return;const t=recPos(),b=recToBeat(t);if(recPts().length<=1&&!REC.playing){const P=recPts();if(P.length)recSavePts([[P[0][0]+d,P[0][1]]]);else recSaveOffset(recOffset()+d);}
  else recAddPt(t,b-d/spb());toast(d>0?"Notes "+Math.abs(d)+" s later":"Notes "+Math.abs(d)+" s sooner",900);}
function recReset(){if(!TP.tab)return;delete TP.tab.syncPts;delete TP.tab.syncOff;delete TP.tab.syncAuto;if(REC.on&&!REC.audio)recAutoMap();if(S.tabs.includes(TP.tab))save();recUI();toast("Started over: lined up by song length again",1800);}
/* "the guitar starts now": the tab's first note is happening at this moment */
function recTapFirst(){const ev=TP.parsed.events;if(!ev.length)return;recAddPt(recPos()-.04,ev[0].beat,true);toast("Synced: first note is now",1600);}
/* double-tap the highway the moment you hear the note that's at the line */
function recTapHere(){if(!REC.on||!TP.parsed||!TP.parsed.events.length)return;const t=recPos()-.04,b=recToBeat(t);const ev=TP.parsed.events;
  if(!recSynced()){recAddPt(t,ev[0].beat,true);toast("Synced: first note is now",1600);return;}
  let best=null,bd=1e9;for(const e of ev){const d=Math.abs(e.beat-b);if(d<bd){bd=d;best=e;}if(e.beat>b+8)break;}if(!best||bd>8)return;
  recAddPt(t,best.beat);hwFlashSync();toast("Synced here",900);}
function hwFlashSync(){const el=$("nkBox");if(!el)return;el.classList.remove("synced");void el.offsetWidth;el.classList.add("synced");}
/* note grid of the tab for matching against what the mic hears */
function recGrid(){const s=spb();if(REC.grid&&REC.grid.tab===TP.parsed&&REC.grid.s===s)return REC.grid;const ev=TP.parsed.events,step=.05,tot=TP.rh.total*s,N=Math.ceil(tot/step)+2,G=new Float32Array(N*12);
  ev.forEach(e=>{const a=Math.floor(e.beat*s/step),z=Math.min(N-1,Math.ceil((e.beat+Math.max(e.dur,.3))*s/step));e.notes.forEach(n=>{const pc=((n.m%12)+12)%12;for(let k=a;k<=z;k++)G[k*12+pc]+=1;});});
  for(let k=0;k<N;k++){let n=0;for(let i=0;i<12;i++)n+=G[k*12+i]*G[k*12+i];n=Math.sqrt(n);if(n)for(let i=0;i<12;i++)G[k*12+i]/=n;}REC.grid={tab:TP.parsed,s,G,N,step,tot};return REC.grid;}
/* score how well the heard frames fit the tab if the recording were shifted by d seconds */
function recScore(frames,d,map){const g=recGrid(),s=g.s;let sc=0,cnt=0;for(const f of frames){const k=Math.round(map(f.t-d)*s/g.step);if(k<0||k>=g.N)continue;let x=0;for(let i=0;i<12;i++)x+=f.c[i]*g.G[k*12+i];sc+=x;cnt++;}return cnt<frames.length*.6?null:sc/cnt;}
function recSearch(frames,lo,hi,map){let best=-1,bd=0;const sc=[];for(let d=lo;d<=hi;d+=.05){const v=recScore(frames,d,map);if(v==null)continue;sc.push(v);if(v>best){best=v;bd=d;}}
  const mean=sc.reduce((a,b)=>a+b,0)/Math.max(1,sc.length);return {best,d:bd,mean,n:sc.length};}
const chromaFrame=fr=>{const ch=fr.chroma();let n=0;for(let i=0;i<12;i++)n+=ch[i]*ch[i];n=Math.sqrt(n)||1;return {t:recPos(),c:Array.from(ch,x=>x/n)};};
/* listen through the mic and slide the tab until it matches the recording */
async function recAutoAlign(){if(REC.align)return;if(!REC.playing){toast("Play the video out loud (not on headphones), then tap Auto-align.",4000);return;}if(!(await needMic()))return;
  REC.align=true;const btn=$("tpRecAuto");const frames=[];const sub=fr=>{if(fr.rms<GATE*1.2)return;frames.push(chromaFrame(fr));};
  Mic.subs.add(sub);for(let k=10;k>0;k--){btn.textContent="Listening… "+k;await sleep(1000);}Mic.subs.delete(sub);btn.textContent="Matching…";await sleep(30);REC.align=false;
  if(frames.length<20){btn.textContent="Auto-align";toast("Couldn't hear the song. Turn the volume up, or tap when the guitar comes in.",4500);return;}
  const g=recGrid(),tm=(frames[0].t+frames[frames.length-1].t)/2;let r;
  /* already synced: only look nearby, so a repeated chorus can't fool it */
  if(recSynced())r=recSearch(frames,-6,6,recToBeat);
  if(!r||r.best-r.mean<.08){
    /* search near where the song's length says we should be, never the whole song: a riff that repeats would fool it */
    const lenMap=recLenMap(),base=t=>recLenBeat(t,lenMap);r=recSearch(frames,-15,15,base);
    if(r.best-r.mean>=.1){btn.textContent="Auto-align";recAddPt(tm,base(tm-r.d),true);toast("Aligned with the recording",1800);return;}}
  else{btn.textContent="Auto-align";recAddPt(tm,recToBeat(tm-r.d));toast("Aligned with the recording",1800);return;}
  btn.textContent="Auto-align";toast("Couldn't match it. Turn the volume up, or tap when the guitar comes in.",4500);}
/* ---------- Learn the timing: listen to the whole song once, then line up the entire tab in order (dynamic time warping).
   Matching the whole song start to finish means a repeated riff can't be matched to the wrong repeat. ---------- */
const LR={on:false,frames:[],sub:null,timer:0};const LRSTEP=.2;
function lrTabFrames(){const g=recGrid(),k=Math.round(LRSTEP/g.step),n=Math.floor(g.N/k),F=[];
  for(let i=0;i<n;i++){const v=new Float32Array(12);for(let a=0;a<k;a++){const o=(i*k+a)*12;for(let c=0;c<12;c++)v[c]+=g.G[o+c];}let m=0;for(let c=0;c<12;c++)m+=v[c]*v[c];m=Math.sqrt(m);if(m)for(let c=0;c<12;c++)v[c]/=m;F.push(m?v:null);}
  return {F,s:g.s};}
/* audio frames into 0.2 s bins; quiet bins are dropped but keep their times */
function lrAudioFrames(frames){const bins=new Map();frames.forEach(f=>{const b=Math.floor(f.t/LRSTEP);let v=bins.get(b);if(!v){v=new Float32Array(12);bins.set(b,v);}for(let c=0;c<12;c++)v[c]+=f.c[c];});
  const keys=[...bins.keys()].sort((a,b)=>a-b),A=[],T=[];keys.forEach(b=>{const v=bins.get(b);let m=0;for(let c=0;c<12;c++)m+=v[c]*v[c];m=Math.sqrt(m);if(!m)return;for(let c=0;c<12;c++)v[c]/=m;A.push(v);T.push((b+.5)*LRSTEP);});return {A,T};}
/* subsequence DTW: the recording (rows) must be matched in order, but may start and end anywhere in the tab (columns) */
function lrSolve(A,F){const R=A.length,C=F.length;if(R<20||C<20)return null;const dir=new Uint8Array(R*C);let prev=new Float32Array(C),cur=new Float32Array(C);const pen=.15;
  const cost=(i,j)=>{const f=F[j];if(!f)return .6;let d=0;const a=A[i];for(let c=0;c<12;c++)d+=a[c]*f[c];return 1-d;};
  for(let j=0;j<C;j++)prev[j]=cost(0,j);
  for(let i=1;i<R;i++){for(let j=0;j<C;j++){const c=cost(i,j);let best=prev[j]+c+pen,d=1;if(j>0){const dg=prev[j-1]+c;if(dg<=best){best=dg;d=0;}const hz=cur[j-1]+c+pen;if(hz<best){best=hz;d=2;}}cur[j]=best;dir[i*C+j]=d;}const t=prev;prev=cur;cur=t;}
  let j=0,bv=Infinity;for(let k=0;k<C;k++)if(prev[k]<bv){bv=prev[k];j=k;}
  const path=new Int32Array(R);let i=R-1;while(i>=0){path[i]=j;const d=dir[i*C+j];if(i===0)break;if(d===0){i--;j--;}else if(d===1)i--;else j--;if(j<0)j=0;}
  return {path,score:bv/R};}
function lrFinish(){if(!LR.on)return;LR.on=false;clearInterval(LR.timer);if(LR.sub)Mic.subs.delete(LR.sub);const btn=$("tpRecLearn");if(btn)btn.textContent="Learn the timing";
  const {A,T}=lrAudioFrames(LR.frames);LR.frames=[];if(A.length<150){toast("Not enough of the song was heard. Play at least a minute out loud, then try again.",4500);return;}
  if(btn)btn.textContent="Working it out…";setTimeout(()=>{try{const tb=lrTabFrames(),r=lrSolve(A,tb.F);if(btn)btn.textContent="Learn the timing";
      if(!r||r.score>.55){toast("Couldn't match the song to this tab. It may be a different version or arrangement.",5000);return;}
      /* one sync point about every 4 seconds, taken from a smoothed path, always moving forward */
      const P=[];let lastB=-1;for(let i=0;i<A.length;i+=20){const lo=Math.max(0,i-5),hi=Math.min(A.length-1,i+5);const js=[];for(let k=lo;k<=hi;k++)js.push(r.path[k]);js.sort((a,b)=>a-b);
        const b=(js[js.length>>1]+.5)*LRSTEP/tb.s;if(b>lastB+.25){P.push([T[i],b]);lastB=b;}}
      if(P.length<2){toast("Couldn't match the song to this tab.",4000);return;}
      recSavePts(P);TP.tab.syncLearn=1;if(REC.key)TP.tab.syncKey=REC.key;save();recUI();toast("Learned the timing for this song ("+P.length+" sync points). It stays lined up from now on.",4500);}
    catch(e){if(btn)btn.textContent="Learn the timing";toast("Something went wrong working it out.",3500);}},60);}
async function lrToggle(){if(LR.on){lrFinish();return;}if(!REC.on){await recToggle();if(!REC.on)return;}if(!(await needMic()))return;
  LR.on=true;LR.frames=[];LR.sub=fr=>{if(!REC.on||!REC.playing||fr.rms<GATE*1.2)return;LR.frames.push(chromaFrame(fr));};Mic.subs.add(LR.sub);
  $("tpRecLearn").textContent="Learning… tap when done";toast("Play the whole song out loud from the start. It finishes by itself at the end, or tap Learning when you've played enough.",5500);
  clearInterval(LR.timer);LR.timer=setInterval(()=>{if(!LR.on)return;if(REC.dur&&recPos()>=REC.dur-1.5)lrFinish();},1000);}
window.fwLearnTest=(A,F)=>lrSolve(A,F);
/* keep in sync: keeps listening and gently corrects drift */
const RF={on:false,frames:[],timer:0,sub:null};
async function recFollowToggle(){if(RF.on){recFollowStop();S.keepSync=false;save();return;}S.keepSync=true;save();if(!(await needMic()))return;RF.on=true;RF.frames=[];
  RF.sub=fr=>{if(!REC.on||!REC.playing||fr.rms<GATE*1.2)return;RF.frames.push(chromaFrame(fr));};Mic.subs.add(RF.sub);
  clearInterval(RF.timer);RF.timer=setInterval(recFollowStep,4000);recUI();toast(recSynced()?"Keeping it in sync":"Tap when the guitar starts first, then it'll keep it in sync",2500);}
function recFollowStop(){RF.on=false;clearInterval(RF.timer);if(RF.sub)Mic.subs.delete(RF.sub);RF.frames=[];recUI();}
function recFollowStep(){if(!REC.on||!REC.playing||!recSynced()){RF.frames=[];return;}const now=recPos();RF.frames=RF.frames.filter(f=>f.t>now-8&&f.t<=now+.5);if(RF.frames.length<40)return;
  const r=recSearch(RF.frames,-1,1,recToBeat);const here=recScore(RF.frames,0,recToBeat);if(here==null||r.n<10)return;
  if(r.best-r.mean<.06||r.best-here<.03||Math.abs(r.d)<.07)return;const tm=(RF.frames[0].t+RF.frames[RF.frames.length-1].t)/2;recAddPt(tm,recToBeat(tm-r.d*.7));RF.frames=[];}
async function recToggle(){if(REC.on){recStop();return;}if(!recAvailable()){toast("Pick the song's YouTube video above first.",3500);return;}
  const ok=await recPoll();if(!ok){toast("Start the video, then try again.",3500);return;}tpStop();ac();REC.on=true;REC.guideWas=TP.guide;TP.guide=false;TP.speed=1;$("tpSpeed").textContent="1x";
  $("tpGuideChip").setAttribute("aria-pressed","false");clearInterval(REC.poll);REC.poll=setInterval(recPoll,REC.audio?100:window.FretworkNative?300:2000);REC.lastB=-1;TP.done=0;TP.hits=0;HW.streak=0;
  const reset=recSanity();
  if(!reset&&TP.tab&&REC.key&&TP.tab.syncKey&&TP.tab.syncKey!==REC.key&&!recMatchesTab())toast("That video looks like a different song than this tab.",3500);
  else if(!REC.audio&&recAutoMap())toast("Lined up with the video. If it's off, tap the gold sparkle, or double-tap the highway when you hear a note hit the line.",4500);
  if(S.keepSync&&!RF.on&&!REC.audio)recFollowToggle();recUI();}
/* where the tab should be from the song's length alone: start with the track, stretched to end with it when the lengths are close */
function recLenMap(){const s=spb(),tot=TP.rh.total,dur=REC.dur||0,tabDur=tot*s;if(dur>20&&tabDur>20){const r=dur/tabDur;if(r>.86&&r<1.16)return[[0,0],[tabDur*r,tot]];}return[[0,0]];}
function recLenBeat(t,P){const s=spb();if(P.length<2)return t/s;return P[0][1]+(t-P[0][0])*(P[1][1]-P[0][1])/Math.max(.05,P[1][0]-P[0][0]);}
/* saved sync points that are badly off (set against another recording, or a riff matched in the wrong place) get thrown out */
function recSanity(){const t=TP.tab;if(!t||REC.audio||!TP.parsed)return false;const pts=recPts();if(!pts.length&&!Number.isFinite(t.syncOff))return false;
  const other=REC.key&&t.syncKey&&t.syncKey!==REC.key;const L=recLenMap();const now=recPos();const exp=recLenBeat(now,L),got=recToBeat(now);const s=spb();
  const off=Math.abs(got-exp)*s;const lenOk=L.length>1;
  if(other||(lenOk&&off>30)||(!lenOk&&now<60&&off>45)){delete t.syncPts;delete t.syncOff;delete t.syncAuto;if(S.tabs.includes(t))save();return true;}return false;}
/* first time with a song: line the tab up with Spotify's track by itself.
   The tab starts when the song starts, stretched so it ends when the track ends (if the lengths are close). */
function recAutoMap(){const t=TP.tab;if(!t||recSynced()||!TP.parsed||!TP.parsed.events.length)return false;const dur=REC.dur||0;const s=spb();const tot=TP.rh.total;
  const endB=tot;/* the whole song, not just this part (another guitar may play the ending) */const tabDur=endB*s;let P;
  if(dur>20&&tabDur>20){const r=dur/tabDur;P=r>.86&&r<1.16?[[0,0],[Math.min(dur,tabDur*r),endB]]:[[0,0]];}else P=[[0,0]];
  recSavePts(P);t.syncAuto=1;if(REC.key)t.syncKey=REC.key;save();return true;}
function recStop(){REC.on=false;if(RF.on&&!S.keepSync)recFollowStop();if(REC.audio)REC.audio.pause();clearInterval(REC.poll);TP.guide=REC.guideWas;$("tpGuideChip").setAttribute("aria-pressed",TP.guide?"true":"false");if(TP.playing){TP.playing=false;TP.mode=null;Mic.subs.delete(tpMicTimed);}TP.pos=Math.max(0,TP.pos);setPlayIcons();recUI();}
function recFrame(){if(!REC.audio&&ytReady())ytSample();const s=spb();const c=ac();const b=recToBeat(recPos());
  if(REC.playing&&!TP.playing){TP.playing=true;TP.mode="play";TP.done=Math.max(0,idxAt(b-1e-6)+1);TP.hits=0;Mic.subs.add(tpMicTimed);setPlayIcons();}
  else if(!REC.playing&&TP.playing){TP.playing=false;TP.mode=null;Mic.subs.delete(tpMicTimed);setPlayIcons();}
  if(b<REC.lastB-.75){TP.done=Math.max(0,idxAt(b-1e-6)+1);TP.parsed.events.forEach((e,i)=>{if(i>=TP.done){e.hit=false;e.miss=false;}});}REC.lastB=b;
  TP.t0=c.currentTime-b*s;TP.pos=Math.max(0,Math.min(TP.rh.total,b));
  if(TP.playing&&TP.secB!=null&&b>=TP.secB)recCmd("seek",Math.max(0,(beatToRec(TP.secA)-1.5)*1000));
  const st=$("tpRecStat");if(st)st.textContent="Tab "+fmtDur(TP.rh.total*s)+" · track "+(REC.dur?fmtDur(REC.dur):"?")+" · tab at "+fmtDur(Math.max(0,b)*s)+" · "+(REC.playing?"Following ":"Paused in ")+(REC.src||"the video")+" · "+fmtDur(recPos())+(TP.tab&&TP.tab.syncAuto?" · lined up by song length":recPts().length>1?" · "+recPts().length+" sync points":recSynced()?" · synced":" · not synced yet")+(RF.on?" · keeping in sync":"");}
function recUI(){const on=REC.on;if(!on&&RF.on)recFollowStop();if($("tpRecFollow"))$("tpRecFollow").setAttribute("aria-pressed",RF.on?"true":"false");["hwRecE","hwRecL"].forEach(id=>{if($(id))$(id).hidden=!on;});$("tpRecChip").setAttribute("aria-pressed",on?"true":"false");$("tpRecRow").hidden=!on;$("hwRec").setAttribute("aria-pressed",on?"true":"false");}
/* section loop: the part you're in */
function loopSection(){if(TP.secB!=null){TP.secA=TP.secB=null;$("tpSecChip").hidden=true;toast("Loop off",1200);return;}const P=HW.prep;const b=TP.pos;let a=0,z=TP.rh.total,label="This section";
  const ph=P&&P.ph.find(p=>b>=p.a&&b<p.b);if(ph){a=ph.a;z=ph.b;label=ph.name||"This section";}TP.secA=a;TP.secB=z;$("tpSecChip").hidden=false;$("tpSecChip").textContent="Loop: "+label+" ✕";
  if(REC.on)recCmd("seek",Math.max(0,(beatToRec(a)-1.5)*1000));else{tpPause();TP.pos=a;tpPlay();}toast("Looping "+label,1500);}
/* ---------- chord chart from the recording ---------- */
const CC={on:false,frames:[],t0:0,sub:null,timer:0};
async function chordChartToggle(t){if(CC.on){chordChartStop(true);return;}if(typeof aiOn==="function"&&aiOn("chordrec")){aiChordChart(t);return;}if(!(await needMic()))return;await recPoll();CC.on=true;CC.frames=[];CC.meta=t;CC.t0=performance.now();CC.useRec=REC.src!==""&&REC.playing;
  CC.sub=fr=>{if(fr.rms<GATE*1.3)return;const ch=fr.chroma();const id=identifyChord(ch,fr.note>=0?fr.note%12:null);CC.frames.push({t:CC.useRec?recPos():(performance.now()-CC.t0)/1000,name:id.best.name,sc:id.best.score});};
  Mic.subs.add(CC.sub);clearInterval(CC.timer);CC.timer=setInterval(()=>{if(CC.useRec)recPoll();const last=CC.frames[CC.frames.length-1];const el=$("ccLive");if(el)el.textContent="Listening · "+(last?last.name:"…")+" · "+fmtDur(CC.useRec?recPos():(performance.now()-CC.t0)/1000);},500);ccUI();}
function chordChartStop(keep){Mic.subs.delete(CC.sub);clearInterval(CC.timer);CC.on=false;ccUI();if(!keep)return;const segs=chordSegments(CC.frames);if(segs.length<2){toast("Not enough to make a chart. Play the song out loud and listen for at least 20 seconds.",4500);return;}
  const bpm=120,bps=bpm/60,ev=[];segs.forEach(sg=>{const v=voicingOf(sg.name);if(!v)return;const row=[];v.f.forEach((f,i)=>{if(f>=0)row.push(i,f);});if(!row.length)return;
    for(let t=sg.t0;t<sg.t1-.2;t+=1){ev.push([Math.round(t*bps*1000)/1000,Math.min(2,(sg.t1-t)*bps)].concat(row));}});
  if(!ev.length){toast("Couldn't turn those chords into shapes.",3000);return;}const total=Math.ceil(ev[ev.length-1][0]+4);const bars=[];for(let b=0;b<total;b+=4)bars.push(b);
  const m=CC.meta||{};const title=npClean(m.title||"My recording")+" (chords)";const gp={title,artist:npMainArtist(m.artist||""),album:m.album||"",tracks:[{name:"Chords",tuning:OPEN.slice(),capo:0,ev,bpm,bpb:4,total,bars}]};
  const id="c"+Date.now();S.tabs.push({id,title:title+(gp.artist?" · "+gp.artist:""),kind:"gp",gp,ti:0,syncKey:m.title?songKey(m.title,m.artist):"",syncOff:CC.useRec?0:undefined});save();renderSongLists();toast("Chord chart saved: "+segs.length+" chord changes",2500);openSong(id);}
function chordSegments(fr){if(!fr.length)return [];fr.sort((a,b)=>a.t-b.t);const segs=[];const W=.6;let i=0;
  for(let t=fr[0].t;t<fr[fr.length-1].t;t+=W/2){const win=fr.filter(f=>f.t>=t&&f.t<t+W&&f.sc>.72);if(win.length<3)continue;const votes={};win.forEach(f=>votes[f.name]=(votes[f.name]||0)+f.sc);const top=Object.entries(votes).sort((a,b)=>b[1]-a[1])[0];
    if(top[1]<win.length*.35)continue;const last=segs[segs.length-1];if(last&&last.name===top[0]&&t-last.t1<1.2)last.t1=t+W;else segs.push({name:top[0],t0:t,t1:t+W});}
  const out=[];segs.forEach(s=>{if(s.t1-s.t0<.9&&out.length){out[out.length-1].t1=s.t1;return;}const last=out[out.length-1];if(last&&last.name===s.name)last.t1=s.t1;else out.push(Object.assign({},s));});return out;}
function ccUI(){const b=$("ccBtn");if(b)b.textContent=CC.on?"Stop and save chart":"Make a chord chart";const l=$("ccLive");if(l)l.hidden=!CC.on;}

{const p0=tpPlay,pa0=tpPause,r0=tpRestartAt;
  tpPlay=function(){if(REC.on){recCmd("play");return;}return p0();};
  tpPause=function(){if(REC.on){if(REC.playing)recCmd("pause");return;}return pa0();};
  tpRestartAt=function(b){if(REC.on){recCmd("seek",Math.max(0,beatToRec(b)*1000));return;}return r0(b);};}
$("tpRecChip").addEventListener("click",recToggle);$("hwRec").addEventListener("click",()=>{recToggle();hwHudShow();});
$("tpLoopSec").addEventListener("click",loopSection);$("hwLoop").addEventListener("click",()=>{loopSection();hwHudShow();});
$("tpRecTap").addEventListener("click",recTapFirst);$("tpRecLearn").addEventListener("click",lrToggle);$("tpRecAuto").addEventListener("click",recAutoAlign);
[["tpRecM1",-1],["tpRecM01",-.1],["tpRecP01",.1],["tpRecP1",1]].forEach(([id,d])=>$(id).addEventListener("click",()=>recNudge(d)));
$("tpRecReset").addEventListener("click",recReset);$("tpRecFollow").addEventListener("click",recFollowToggle);
$("hwRecE").addEventListener("click",()=>{recNudge(-.1);hwHudShow();});$("hwRecL").addEventListener("click",()=>{recNudge(.1);hwHudShow();});
{let lastTap=0;$("hwCv").addEventListener("pointerdown",()=>{const n=performance.now();if(REC.on&&n-lastTap<350){recTapHere();lastTap=0;}else lastTap=n;});}
$("tpSkip").addEventListener("click",()=>{const nb=+$("tpSkip").dataset.b;if(!Number.isFinite(nb))return;const bpb=(TP.rh&&TP.rh.bpb)||4;tpRestartAt(Math.max(0,nb-bpb));if(!TP.playing&&!REC.on)tpPlay();});
/* ---------- Lab: isolate the guitar and draft a tab on your private GitHub ---------- */
const IDB={db:null};
function idb(){if(IDB.db)return Promise.resolve(IDB.db);return new Promise((res,rej)=>{const r=indexedDB.open("fretwork-lab",1);r.onupgradeneeded=()=>r.result.createObjectStore("audio");r.onsuccess=()=>{IDB.db=r.result;res(r.result);};r.onerror=()=>rej(r.error);});}
async function idbPut(k,v){const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction("audio","readwrite");tx.objectStore("audio").put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});}
async function idbGet(k){const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction("audio","readonly");const q=tx.objectStore("audio").get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>rej(q.error);});}
const LAB={rec:null,chunks:[],blob:null,ext:"",t0:0,timer:0,poll:0};
/* the shared lab relay (Shaun's Cloudflare Worker); friends join with an invite code */
const LAB_RELAY="";
const labOwn=()=>!!(S.lab&&S.lab.token&&S.lab.repo);
const labGuest=()=>!labOwn()&&!!(S.labInvite&&S.labInvite.code&&(S.labInvite.url||LAB_RELAY));
const labOk=()=>labOwn()||labGuest();
const relayUrl=()=>(S.labInvite&&S.labInvite.url)||LAB_RELAY;
async function relay(path,o){o=o||{};const r=await fetch(relayUrl()+path,{method:o.method||"GET",cache:"no-store",headers:Object.assign({"X-Invite":S.labInvite.code},o.headers||{}),body:o.body});
  if(o.raw&&r.ok)return new Uint8Array(await r.arrayBuffer());let j={};try{j=await r.json();}catch(e){}
  if(r.status===403&&/invite/i.test(j.error||"")){S.labInvite=null;save();labUI();}if(!r.ok){const e=new Error(j.error||"The lab said "+r.status);e.status=r.status;throw e;}return j;}
async function labJoin(){const code=$("labInvite").value.trim().toUpperCase();const msg=$("labSetupMsg");if(!code){toast("Type the invite code you were sent.",2500);return;}if(!LAB_RELAY){msg.textContent="The shared lab isn't switched on yet.";return;}
  msg.textContent="Checking…";S.labInvite={code};try{const j=await relay("/ping");save();$("labInvite").value="";msg.textContent="";toast("You're in! You can make "+j.limit+" tabs a day.",3000);labUI();}
  catch(e){S.labInvite=null;msg.textContent=e.status===403?"That code didn't work. Check it with the person who sent it.":"Couldn't reach the lab. Check your internet.";}}
async function gh(path,opt){opt=opt||{};const r=await fetch("https://api.github.com/repos/"+S.lab.repo+path,{method:opt.method||"GET",cache:"no-store",
    headers:Object.assign({Authorization:"Bearer "+S.lab.token,Accept:opt.raw?"application/vnd.github.raw+json":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},opt.body?{"Content-Type":"application/json"}:{}),body:opt.body?JSON.stringify(opt.body):undefined});
  if(r.status===404)return null;if(!r.ok){const t=await r.text().catch(()=>"");const e=new Error("GitHub said "+r.status+(t?": "+t.slice(0,120):""));e.status=r.status;throw e;}return opt.raw?new Uint8Array(await r.arrayBuffer()):r.status===204?{}:r.json();}
const b64of=blob=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(",")[1]);fr.onerror=()=>rej(fr.error);fr.readAsDataURL(blob);});
const b64txt=s=>btoa(unescape(encodeURIComponent(s)));
function labUI(){if(!$("labCard"))return;const ok=labOk();$("labSetup").hidden=ok;$("labOn").hidden=!ok;$("labMain").hidden=!ok;$("labNeed").hidden=ok;$("labInviteBox").hidden=!LAB_RELAY&&!(S.labInvite&&S.labInvite.url);if(!LAB_RELAY)$("labOwnBox").open=true;
  $("labWho").textContent=ok?(labOwn()?"Connected to "+S.lab.repo:"Using the shared lab with your invite code"):"";$("labWho2").textContent=ok&&labGuest()?"Shared lab":"";
  const np=NP.cur;if(np&&np.title&&!$("labTitle").value&&!/chrome|browser/i.test(np.app||"")){$("labTitle").value=npClean(np.title);$("labArtist").value=npMainArtist(np.artist||"");}
  $("labSend").disabled=!LAB.blob;$("labRecBtn").textContent=LAB.rec?"Stop recording":"Record with the mic";$("labRecBtn").classList.toggle("rec",!!LAB.rec);
  $("labHave").textContent=LAB.blob?(LAB.name||"Recording")+" · "+(LAB.blob.size/1048576).toFixed(1)+" MB ready to send":"";labJobsUI();}
async function labConnect(){const token=$("labToken").value.trim();if(!token){toast("Paste the key from GitHub first.",3000);return;}const msg=$("labSetupMsg");msg.textContent="Checking…";
  try{const u=await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+token}});let login=u.ok?(await u.json()).login:"";if(!login)login="antisaint65-droid";
    const name=($("labRepo").value.trim()||"fretwork-lab").replace(/^.*\//,"");const repo=login+"/"+name;
    const r=await fetch("https://api.github.com/repos/"+repo,{headers:{Authorization:"Bearer "+token}});if(!r.ok){msg.textContent=r.status===404?"Couldn't find "+repo+". Check the repo name, and that the key was made for that repo.":"GitHub said "+r.status+". Check the key.";return;}
    const j=await r.json();if(!j.private){msg.textContent=repo+" is public. Make it private first (Settings → Danger Zone → Change visibility) so your recordings stay private.";return;}
    S.lab={token,repo};save();$("labToken").value="";msg.textContent="";toast("Lab connected",1800);labUI();}catch(e){msg.textContent="Couldn't reach GitHub. Check your internet.";}}
async function labRecord(){if(LAB.rec){LAB.rec.stop();return;}if(!(await needMic()))return;
  const types=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus","audio/webm"];const mt=types.find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||"";
  let rec;try{rec=new MediaRecorder(Mic.stream,mt?{mimeType:mt,audioBitsPerSecond:160000}:undefined);}catch(e){toast("This phone can't record here: "+(e.message||e),4000);return;}
  LAB.chunks=[];LAB.blob=null;LAB.rec=rec;LAB.t0=Date.now();rec.ondataavailable=e=>{if(e.data&&e.data.size)LAB.chunks.push(e.data);};
  rec.onstop=()=>{clearInterval(LAB.timer);const type=rec.mimeType||mt||"audio/webm";LAB.blob=new Blob(LAB.chunks,{type});LAB.ext=/mp4/.test(type)?"m4a":/ogg/.test(type)?"ogg":"webm";LAB.name="Recording "+fmtDur((Date.now()-LAB.t0)/1000);LAB.rec=null;labUI();};
  rec.start(1000);LAB.timer=setInterval(()=>{$("labHave").textContent="Recording… "+fmtDur((Date.now()-LAB.t0)/1000)+" (play the whole song out loud)";},500);labUI();
  toast("Recording. Play the song out loud, then tap Stop.",3000);}
async function labFile(f){if(!f)return;const vid=/^video\//.test(f.type||"")||/\.(mp4|mov|3gp|mkv|m4v)$/i.test(f.name||"");
  if(vid){if(f.size>300*1048576){toast("That video is over 300 MB. Record a shorter one, or at a lower quality.",4500);return;}$("labHave").textContent="Pulling the sound out of the video…";
    try{LAB.blob=await videoToWav(f);LAB.ext="wav";LAB.name=niceTitle(f.name)+" (sound only)";}catch(e){$("labHave").textContent="";toast("Couldn't find any sound in that video. If it's a screen recording, set the recorder to record media sound.",6000);return;}}
  else{if(f.size>60*1048576){toast("That file is over 60 MB. Pick a smaller one.",3500);return;}LAB.blob=f;LAB.name=f.name;LAB.ext=(f.name.match(/\.([a-z0-9]{2,4})$/i)||[,"mp3"])[1].toLowerCase();}
  if(LAB.blob.size>40*1048576&&labGuest()){LAB.blob=null;toast("That's too long to send to the shared lab (40 MB max).",4500);labUI();return;}
  LAB.img="";if(!$("labTitle").value)$("labTitle").value=niceTitle(f.name).replace(/^\d+\s*[-.]?\s*/,"");labUI();}
/* the song's tuning and capo, from Gemini's song facts, so the lab writes the tab the way it's really played */
async function labTuning(title,artist){if(!artist||!title||typeof aiOn!=="function"||!aiOn("facts"))return {};let f=null;try{f=await Promise.race([aiFacts(artist,title),sleep(9000).then(()=>null)]);}catch(e){}
  /* only send a tuning we're sure is special; otherwise the lab works it out from the notes */
  if(!f||!f.tuning||/^(e\s*)?standard/i.test(f.tuning)&&!(+f.capo))return {};
  return {tuning:/^(e\s*)?standard/i.test(f.tuning)?"Standard":String(f.tuning).slice(0,40),capo:Math.max(0,Math.min(12,+f.capo||0))};}
async function labSend(){if(!LAB.blob||!labOk())return;const title=$("labTitle").value.trim()||"My recording",artist=$("labArtist").value.trim();let id="j"+Date.now().toString(36);
  const btn=$("labSend");btn.disabled=true;btn.textContent="Sending…";const tun=await labTuning(title,artist);
  if(labGuest()){try{const b=await b64of(LAB.blob);const j=await relay("/job?title="+encodeURIComponent(title)+"&artist="+encodeURIComponent(artist)+"&ext="+LAB.ext+(tun.tuning?"&tuning="+encodeURIComponent(tun.tuning)+"&capo="+(tun.capo||0):""),{method:"POST",body:b,headers:{"X-Len":String(b.length),"Content-Type":"text/plain"}});id=j.id;
      await idbPut(id+":full",LAB.blob);S.labJobs=S.labJobs||[];S.labJobs.unshift(Object.assign({id,title,artist,at:Date.now(),st:"queued",via:"relay",img:LAB.img||""},tun));save();LAB.blob=null;LAB.img="";$("labTitle").value="";$("labArtist").value="";
      toast("Sent. It takes about 5 to 10 minutes."+(j.left!=null?" "+j.left+" left today.":""),3500);labPollSoon();}
    catch(e){toast(e.message||"Couldn't send it.",5000);}btn.textContent="Make the tab";labUI();return;}
  try{await gh("/contents/jobs/"+id+"/job.json",{method:"PUT",body:{message:"job "+id,content:b64txt(JSON.stringify(Object.assign({title,artist},tun)))}});
    {const tt=(S.labTabs||{})[songKey(title,artist)];if(tt)await gh("/contents/jobs/"+id+"/tab.txt",{method:"PUT",body:{message:"text tab "+id,content:b64txt(tt)}});}
    await gh("/contents/jobs/"+id+"/input."+LAB.ext,{method:"PUT",body:{message:"input "+id,content:await b64of(LAB.blob)}});
    await idbPut(id+":full",LAB.blob);S.labJobs=S.labJobs||[];S.labJobs.unshift(Object.assign({id,title,artist,at:Date.now(),st:"queued",img:LAB.img||""},tun));save();LAB.blob=null;LAB.img="";$("labTitle").value="";$("labArtist").value="";
    toast("Sent. It takes about 5 to 10 minutes.",3500);labPollSoon();}
  catch(e){toast("Couldn't send it: "+(e.message||e),5000);}btn.textContent="Make the tab";labUI();}
const LABST={queued:"Waiting for GitHub…",separating:"Pulling out the guitar…",transcribing:"Writing the tab…",ready:"Ready",error:"Didn't work",done:"Added to your songs"};
function labJobsUI(){const box=$("labJobs");if(!box)return;const L=(S.labJobs||[]).slice(0,8);box.innerHTML="";if($("labSec"))$("labSec").hidden=!L.length;
  L.forEach(j=>{const row=document.createElement("div");row.className="srow";const mins=Math.max(0,Math.round((Date.now()-j.at)/60000));
    const tn=j.tuning&&!/^(e\s*)?standard$/i.test(j.tuning)?" · "+j.tuning+(j.capo?" capo "+j.capo:""):"";
    row.innerHTML=(j.img?'<img class="npimg" alt="" onerror="this.style.visibility=\'hidden\'" src="'+esc(j.img)+'">':'<div class="ic">'+TAB_IC+'</div>')+'<div><div class="t">'+esc(j.title)+'</div><div class="m">'+esc((j.artist?j.artist+" · ":"")+(LABST[j.st]||j.st)+tn+(j.st==="queued"||j.st==="separating"||j.st==="transcribing"?" · "+mins+" min":"")+(j.err?" · "+j.err:""))+'</div></div>';
    const b=document.createElement("button");b.className="btn small"+(j.st==="ready"?"":" ghost");
    if(j.st==="ready"){b.textContent="Get";b.addEventListener("click",()=>labImport(j,b));}else if(j.st==="done"){b.textContent="Open";b.addEventListener("click",()=>{if(j.tab&&S.tabs.some(t=>t.id===j.tab))openSong(j.tab);});}
    else if(j.st==="error"){b.textContent="Remove";b.addEventListener("click",()=>{S.labJobs=S.labJobs.filter(x=>x!==j);save();labJobsUI();});}else{b.textContent="Check";b.addEventListener("click",async()=>{b.disabled=true;b.textContent="Checking…";const was=j.st;try{await labPoll();}catch(e){}
      const mins=Math.max(0,Math.round((Date.now()-j.at)/60000));if(j.st===was&&j.st!=="ready")toast((LABST[j.st]||"Working on it")+" "+mins+" min so far. A song usually takes 3 to 5 minutes. It checks by itself every 20 seconds, too.",4500);labJobsUI();});}
    row.appendChild(b);box.appendChild(row);
    if(j.via!=="relay"&&labOwn()&&(j.st==="done"||j.st==="ready")){const c=document.createElement("button");c.className="chip tunchip";c.textContent="Wrong tuning? Change it";c.addEventListener("click",()=>labTunePanel(j,c));box.appendChild(c);}});}
const LAB_TUNINGS=["Standard","Half step down","Whole step down","Drop D","Drop C#","Drop C","DADGAD","Open G","Open D","Open E","Open C","Double drop D"];
function labTunePanel(j,anchor){const old=$("tunPanel");if(old){old.remove();if(old._j===j)return;}const d=document.createElement("div");d.id="tunPanel";d._j=j;d.className="tunpanel";
  const opts=[...new Set([j.tuning,...LAB_TUNINGS].filter(Boolean))];
  d.innerHTML='<div class="small muted">Rewrite the tab for another tuning. It uses the guitar part the lab already pulled out, so it only takes a few minutes.</div><div class="row" style="flex-wrap:nowrap"><select class="field" id="tunSel">'+opts.map(o=>'<option'+(o===(j.tuning||"Standard")?" selected":"")+'>'+esc(o)+'</option>').join("")+'</select><select class="field" id="tunCapo" style="max-width:120px">'+Array.from({length:8},(_,i)=>'<option value="'+i+'"'+(i===(j.capo||0)?" selected":"")+'>'+(i?"Capo "+i:"No capo")+'</option>').join("")+'</select></div><div class="row"><button class="btn small" id="tunGo">Rewrite the tab</button></div>';
  anchor.after(d);$("tunGo").addEventListener("click",()=>labRedo(j,$("tunSel").value,+$("tunCapo").value,$("tunGo")));}
async function labRedo(j,tuning,capo,btn){btn.disabled=true;btn.textContent="Sending…";
  try{const cur=await gh("/contents/jobs/"+j.id+"/job.json");let meta={};try{meta=JSON.parse(decodeURIComponent(escape(atob(String(cur.content).replace(/\s/g,"")))));}catch(e){}
    const same=(meta.tuning||"Standard")===tuning&&(+meta.capo||0)===capo;
    if(!same){meta.tuning=tuning;meta.capo=capo;await gh("/contents/jobs/"+j.id+"/job.json",{method:"PUT",body:{message:"tuning "+j.id,content:b64txt(JSON.stringify(meta)),sha:cur.sha}});
      await gh("/contents/jobs/"+j.id+"/redo",{method:"PUT",body:{message:"redo "+j.id,content:b64txt(String(Date.now()))}});}
    j.tuning=tuning;j.capo=capo;j.st="queued";j.at=Date.now();j.redo=1;j.redoAt=same?0:Date.now();save();const p=$("tunPanel");if(p)p.remove();labJobsUI();labPollSoon();toast("Rewriting it in "+tuning+". A few minutes.",3500);}
  catch(e){btn.disabled=false;btn.textContent="Rewrite the tab";toast("Couldn't send it: "+(e.message||e),4500);}}
async function labPoll(){if(!labOk())return;const open=(S.labJobs||[]).filter(j=>["queued","separating","transcribing"].includes(j.st));if(!open.length){clearInterval(LAB.poll);LAB.poll=0;return;}
  for(const j of open){if(j.via==="relay"){try{const r=await relay("/status?id="+encodeURIComponent(j.id));j.st=r.st==="error"?"error":r.st||j.st;if(r.st==="error")j.err="the recording couldn't be turned into a tab";if(j.st==="ready")toast("“"+j.title+"” is ready. Tap Get.",4000);}catch(e){}continue;}
    try{const out=await gh("/contents/jobs/"+j.id+"/out");const names=(out||[]).map(f=>f.name);
      let fresh=true;if(j.redo&&names.includes("meta.json")){try{const m=JSON.parse(new TextDecoder().decode(await gh("/contents/jobs/"+j.id+"/out/meta.json",{raw:true})));fresh=j.redoAt?(+m.made||0)*1000>j.redoAt-120000:(m.tuning||"Standard")===(j.tuning||"Standard")&&(+m.capo||0)===(+j.capo||0);}catch(e){fresh=false;}}
      if(names.includes("meta.json")&&fresh){j.st="ready";delete j.redo;delete j.redoAt;}else if(names.includes("error.txt")){j.st="error";try{const t=new TextDecoder().decode(await gh("/contents/jobs/"+j.id+"/out/error.txt",{raw:true}));j.err=/no audio|Invalid data|could not/i.test(t)?"the recording couldn't be read":"see error.txt in your lab repo";}catch(e){}}
      else{const st=await gh("/contents/jobs/"+j.id+"/status.json",{raw:true});if(st){try{j.st=JSON.parse(new TextDecoder().decode(st)).stage||j.st;}catch(e){}}}
      if(j.st==="ready")toast("“"+j.title+"” is ready"+(j.fromTab?", lined up with your text tab":"")+". Tap Get.",4000);}catch(e){if(e.status===401){toast("The lab key stopped working. Connect again.",4000);S.lab=null;save();labUI();return;}}}
  save();labJobsUI();}
/* one lab tab per song: once a newer copy is in your songs, older finished copies (and their tabs and audio) go away */
async function idbDel(k){try{const db=await idb();db.transaction("audio","readwrite").objectStore("audio").delete(k);}catch(e){}}
function labDedupe(){const L=S.labJobs||[];if(!L.length)return false;const nk=j=>squash(npClean(j.title));const busy=j=>["queued","separating","transcribing"].includes(j.st);
  const has=id=>id&&S.tabs.some(t=>t.id===id);const rank=j=>[j.got||0,j.at||0];const better=(a,b)=>{const x=rank(a),y=rank(b);return x[0]!==y[0]?x[0]>y[0]:x[1]>y[1];};
  /* the copy you fetched last is the keeper: one per song name */
  const keep={};L.forEach(j=>{if(j.st!=="done"||!has(j.tab))return;const k=nk(j);if(!keep[k]||better(j,keep[k]))keep[k]=j;});
  const drop=L.filter(j=>{const k=keep[nk(j)];return k&&j!==k&&!busy(j)&&!(j.st==="ready"&&better(j,k));});
  const keepIds=new Set(Object.values(keep).map(j=>j.id)),keepTabs=new Set(Object.values(keep).map(j=>j.tab));
  const before=S.tabs.length;
  drop.forEach(j=>{["full","guitar","backing"].forEach(x=>idbDel(j.id+":"+x));});
  const left=L.filter(j=>!drop.includes(j)),leftIds=new Set(left.map(j=>j.id));
  /* old lab copies in Song Master: same song name, made by a lab job that's gone */
  S.tabs=S.tabs.filter(t=>{if(keepTabs.has(t.id)||!t.lab)return true;if(leftIds.has(t.lab)&&!drop.some(j=>j.tab===t.id))return true;const nm=squash(npClean(String(t.title||"").split(" · ")[0]));return !keep[nm];});
  if(!drop.length&&S.tabs.length===before)return false;S.labJobs=left;return true;}
function labPollSoon(){labPoll();if(!LAB.poll)LAB.poll=setInterval(labPoll,20000);}
async function labImport(j,btn){btn.disabled=true;btn.textContent="Getting…";
  try{const p="/contents/jobs/"+j.id+"/out/";const get=n=>j.via==="relay"?relay("/file?id="+encodeURIComponent(j.id)+"&name="+n,{raw:true}).catch(()=>null):gh(p+n,{raw:true});
    const [gp5,meta,gtr,bk]=await Promise.all([get("tab.gp5"),get("meta.json"),get("guitar.mp3"),get("backing.mp3")]);if(!gp5||!meta)throw new Error("the tab isn't there yet");
    const m=JSON.parse(new TextDecoder().decode(meta));if(m.tuning){j.tuning=m.tuning;j.capo=+m.capo||0;}if(gtr)await idbPut(j.id+":guitar",new Blob([gtr],{type:"audio/mpeg"}));if(bk)await idbPut(j.id+":backing",new Blob([bk],{type:"audio/mpeg"}));
    if(j.tab){const oi=S.tabs.findIndex(t=>t.id===j.tab);if(oi>=0)S.tabs.splice(oi,1);}
    const before=S.tabs.length;await importGp(gp5,j.title+(j.artist?" - "+j.artist:""));const t=S.tabs[S.tabs.length-1];
    if(t&&S.tabs.length>before){t.lab=j.id;t.title=j.title+(j.artist?" · "+j.artist:"");if(Array.isArray(m.syncPts)&&m.syncPts.length)t.syncPts=m.syncPts;t.tiPicked=1;j.tab=t.id;}
    j.st="done";j.got=Date.now();labDedupe();save();labJobsUI();renderSongLists();if(t)openSong(t.id);toast("Draft tab added. It's a starting point: fix notes as you learn it.",4500);if(t&&gtr&&typeof aiOn==="function"&&aiOn("labcheck"))setTimeout(()=>labAiCheck(t,gtr),4800);}
  catch(e){btn.disabled=false;btn.textContent="Get";toast("Couldn't download it: "+(e.message||e),4500);}}
/* Song Master: play the recording (full, guitar only, or without guitar) and the tab follows it */
const LABP={el:null,id:null,mode:"full",urls:{}};
async function labAttach(t){labDetach();if(!t||!t.lab)return;const id=t.lab;const blobs={};for(const k of ["full","guitar","backing"]){try{const b=await idbGet(id+":"+k);if(b)blobs[k]=b;}catch(e){}}
  if(!Object.keys(blobs).length)return;LABP.id=id;Object.entries(blobs).forEach(([k,b])=>LABP.urls[k]=URL.createObjectURL(b));LABP.mode=blobs.full?"full":Object.keys(blobs)[0];
  const a=new Audio(LABP.urls[LABP.mode]);a.preload="auto";a.preservesPitch=true;LABP.el=a;REC.audio=a;REC.rate=1;$("tpLabRow").hidden=false;labModeUI();
  a.addEventListener("ended",()=>{recPoll();});if(!REC.on)recToggle();}
function labDetach(){if(LABP.el){LABP.el.pause();LABP.el.src="";}Object.values(LABP.urls).forEach(u=>URL.revokeObjectURL(u));LABP.urls={};LABP.el=null;LABP.id=null;if(typeof REC!=="undefined"){REC.audio=null;REC.rate=1;}if($("tpLabRow"))$("tpLabRow").hidden=true;}
function labMode(k){const a=LABP.el;if(!a||!LABP.urls[k])return;const t=a.currentTime,pl=!a.paused;LABP.mode=k;a.src=LABP.urls[k];a.playbackRate=REC.rate||1;a.preservesPitch=true;
  a.addEventListener("loadedmetadata",()=>{a.currentTime=t;if(pl)a.play().catch(()=>{});},{once:true});labModeUI();}
function labModeUI(){document.querySelectorAll("#tpLabRow [data-lm]").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.lm===LABP.mode?"true":"false");b.hidden=!LABP.urls[b.dataset.lm];});}
$("labConnect").addEventListener("click",labConnect);$("labRecBtn").addEventListener("click",labRecord);$("labFile").addEventListener("change",e=>{labFile(e.target.files[0]);e.target.value="";});
$("labSend").addEventListener("click",labSend);$("labForget").addEventListener("click",()=>{S.lab=null;S.labInvite=null;save();labUI();});$("labJoin").addEventListener("click",labJoin);$("ugBtn").addEventListener("click",()=>{const x=FWS.sel;TABIN.want=x||null;ugOpen(x?(npMainArtist(x.artist)+" "+npClean(x.title)).trim():$("fwQ").value.trim()||"");});$("labGoSetup").addEventListener("click",openLabSetup);
document.querySelectorAll("#tpLabRow [data-lm]").forEach(b=>b.addEventListener("click",()=>labMode(b.dataset.lm)));
setTimeout(()=>{if(NATIVE&&NATIVE.recResult){let pend="",st={};try{pend=NATIVE.recResult();st=JSON.parse(NATIVE.recStatus()||"{}");}catch(e){}
    if(pend){YTR.s=S.ytPending&&S.ytPending.s;window.fretworkRecDone();}else if(st.state&&st.state!=="idle"&&S.ytPending){YTR.on=true;YTR.seen=true;YTR.s=S.ytPending.s;YTR.url=S.ytPending.url;ytBar();}else if(S.ytPending){S.ytPending=null;save();}}},1200);
setTimeout(()=>{if(labDedupe()){save();renderSongLists();}labUI();if((S.labJobs||[]).some(j=>["queued","separating","transcribing"].includes(j.st)))labPollSoon();},0);
$("tpDiffChip").addEventListener("click",()=>{if(!TP.tab)return;const l=diffLevel();diffApply(l>=4?1:l+1);});
$("tpAdaptChip").addEventListener("click",()=>{S.adapt=S.adapt===false;save();diffUI();toast(S.adapt===false?"Level stays where you set it":"Level adjusts as you play (with the mic on)",2200);});
/* ---------- backup: your songs, progress and settings, saved to your private lab (or a file) ---------- */
function backupData(){const o=JSON.parse(JSON.stringify(S));if(o.lab)delete o.lab.token;if(o.ai)delete o.ai.key;delete o.sp;return JSON.stringify({app:"Fretwork",v:1,at:Date.now(),S:o});}
async function backupSave(quiet){const data=backupData();const btn=$("bkSave");
  if(labOk()){try{if(btn&&!quiet){btn.disabled=true;btn.textContent="Saving…";}const cur=await gh("/contents/backups/fretwork-backup.json");
      await gh("/contents/backups/fretwork-backup.json",{method:"PUT",body:{message:"Fretwork backup",content:b64txt(data),sha:cur&&cur.sha||undefined}});
      S.lastBackup=Date.now();save();bkUI();if(!quiet)toast("Backed up to your private lab",2200);}
    catch(e){if(!quiet)toast("Couldn't back up: "+(e.message||e),4000);}if(btn){btn.disabled=false;btn.textContent="Back up now";}return;}
  const r=await saveBytes(new TextEncoder().encode(data),"fretwork-backup-"+dkey(new Date())+".json","application/json");
  if(!r.ok){toast(r.old?"Saving files needs the newest Fretwork app.":"Couldn't save the backup file.",3500);return;}
  S.lastBackup=Date.now();save();bkUI();toast("Backup file saved to "+r.where,2500);}
let bkArm=0;
async function backupRestore(fromFile){let txt=null;
  if(fromFile)txt=await fromFile.text();
  else{if(!labOk()){toast("Connect your lab first (Find a tab page), or restore from a file.",3500);return;}
    if(Date.now()-bkArm>4000){bkArm=Date.now();$("bkRestore").textContent="Tap again to replace this phone's data";setTimeout(()=>{$("bkRestore").textContent="Restore";},4000);return;}
    try{const u=await gh("/contents/backups/fretwork-backup.json",{raw:true});if(!u){toast("No backup in your lab yet.",3000);return;}txt=new TextDecoder().decode(u);}catch(e){toast("Couldn't get the backup: "+(e.message||e),4000);return;}}
  let o;try{o=JSON.parse(txt);}catch(e){toast("That isn't a Fretwork backup.",3000);return;}if(!o||o.app!=="Fretwork"||!o.S){toast("That isn't a Fretwork backup.",3000);return;}
  const keepLab=S.lab,keepSp=S.sp,keepAi=S.ai;S=Object.assign({},o.S);if(keepLab)S.lab=keepLab;if(keepSp)S.sp=keepSp;if(keepAi&&keepAi.key){S.ai=Object.assign({},S.ai||{},{key:keepAi.key,models:keepAi.models});}["tabs","progs","days"].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[];});
  save();toast("Restored from "+new Date(o.at).toLocaleDateString()+". Reopening…",2000);setTimeout(()=>location.reload(),1200);}
function bkUI(){const el=$("bkWhen");if(!el)return;el.textContent=(S.lastBackup?"Last backup: "+new Date(S.lastBackup).toLocaleString():"No backup yet.")+(labOk()?" Saved to your private lab, automatically once a day.":" Connect your lab on the Find a tab page for automatic backups.");}
$("bkSave").addEventListener("click",()=>backupSave(false));$("bkRestore").addEventListener("click",()=>backupRestore(null));
$("bkFile").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";if(f)backupRestore(f);});
setTimeout(()=>{bkUI();if(labOk()&&Date.now()-(S.lastBackup||0)>864e5)backupSave(true);},4000);
/* ---------- rhythm trainer: strum patterns with timing feedback ---------- */
/* strum patterns: one bar each. sub = slots per beat (2 eighths, 3 triplets, 4 sixteenths).
   D down, U up, X muted chuck (rest the strumming hand on the strings and strike), - keep the arm moving but miss the strings */
const STRUMS=[
  {id:"q",name:"Quarter notes",p:"D-D-D-D-",tip:"One down strum on every click. Count 1, 2, 3, 4 out loud."},
  {id:"e",name:"Eighth notes",p:"DUDUDUDU",tip:"Down on the numbers, up on the \"ands\". Keep your arm moving down and up the whole time, like a pendulum."},
  {id:"of",name:"Old Faithful",p:"D-DU-UDU",tip:"The strum in thousands of songs. Keep your arm swinging on the empty spots too, just miss the strings."},
  {id:"pop",name:"Pop push",p:"D-DU-U-U",tip:"The ups land between the beats and push the song forward. Feel it, don't rush it."},
  {id:"rock",name:"Rock drive",p:"DDDDDDDD",tip:"All downstrokes, eighth notes. This is how most punk and metal rhythm is played. Keep it tight and even."},
  /* break the rut */
  {id:"skank",rut:1,name:"Off-beat only",p:"-U-U-U-U",tip:"Reggae and ska: only the ups, never on the beat. Your arm still swings down on every number, it just misses. It feels backwards at first. That's the point."},
  {id:"chuck",rut:1,name:"Muted chuck",p:"DUXUDUXU",tip:"On 2 and 4, rest the side of your strumming hand on the strings as you strike: a dry chuck like a snare drum (the orange ×). Funk, pop and acoustic rock all use it."},
  {id:"funk",rut:1,sub:4,name:"Sixteenth funk",p:"D-XU-UD-XU-UDUXU",tip:"Sixteenth notes: count 1 e & a. Your hand moves twice as fast but stays relaxed, and only touches the strings where the arrows are. Start slow, around 60."},
  {id:"gallop",rut:1,sub:4,name:"Gallop",p:"D-DUD-DUD-DUD-DU",tip:"The metal gallop: one long, two short, like a horse running. Mute lightly with your palm near the bridge. Keep the two short ones even."},
  {id:"shuffle",rut:1,sub:3,name:"Shuffle",p:"D-UD-UD-UD-U",tip:"Blues and swing: each beat splits into three, and you play the first and the last. Long-short, long-short. Say \"hump-ty, dump-ty\"."},
  {id:"waltz",rut:1,beats:3,name:"Waltz 3/4",p:"D-DUDU",tip:"Three beats to a bar. Count 1, 2, 3 and lean into the 1. It feels like it's missing a beat until it clicks."},
  {id:"five",rut:1,beats:5,name:"Odd 5/4",p:"D-DUD-DU-U",tip:"Five beats to a bar, like \"Take Five\" and many prog songs. Count out loud: 1 2 3, 4 5. The bar ends where your 4/4 habit wants to keep going."},
  {id:"mix",rut:1,name:"Mix it up",mix:["of","skank","chuck","pop"],p:"D-DU-UDU",tip:"The pattern changes every 2 bars: Old Faithful, off-beat, muted chuck, pop push. Read ahead and switch without stopping."}];
const stSub=p=>p.sub||(p.p.length%3===0&&!p.beats&&p.p.length===12?3:2);
const stBeats=p=>p.beats||Math.round(p.p.length/stSub(p));
const RT={pat:STRUMS[0],bpm:70,on:false,t0:0,raf:0,timer:0,next:0,nextT:0,res:{},errs:[],extra:0,bars:8,lastE:0,eh:[],lastOn:0,cal:false,calErr:[],drop:false,back:false,ladder:false};
const rtLat=()=>Number.isFinite(S.rhythmLat)?S.rhythmLat:.06;
const rtN=()=>RT.pat.p.length,rtSub=()=>stSub(RT.pat),rtSD=()=>60/RT.bpm/rtSub();
/* which pattern plays in a given bar ("Mix it up" changes every 2 bars) */
function rtPatAt(bar){const p=RT.pat;if(!p.mix||bar<0)return p;const id=p.mix[Math.floor(bar/2)%p.mix.length];return STRUMS.find(s=>s.id===id)||p;}
function rtCnt(i){const sub=rtSub(),b=Math.floor(i/sub)+1,r=i%sub;if(!r)return String(b);return sub===2?"&":sub===3?(r===1?"ta":"la"):["","e","&","a"][r];}
function rtDraw(pat){const box=$("rtPat");const p=pat.p,sub=rtSub();box.style.setProperty("--n",p.length);box.classList.toggle("dense",p.length>10);
  box.innerHTML=[...p].map((c,i)=>'<div class="rslot'+(i%sub?" off":" beat")+'" data-i="'+i+'"><span class="arr'+(c==="X"?" x":"")+'">'+(c==="D"?"↓":c==="U"?"↑":c==="X"?"×":"")+'</span><span class="cnt">'+rtCnt(i)+'</span></div>').join("");RT.shown=pat.id;}
function rtBuild(){rtDraw(rtPatAt(0));$("rtTip").textContent=RT.pat.tip;$("rtBest").textContent=S.best["strum:"+RT.pat.id]?"Best on time: "+S.best["strum:"+RT.pat.id]+"%":"";
  document.querySelectorAll("#rtChips .chip,#rtChips2 .chip").forEach(b=>b.setAttribute("aria-pressed",b.dataset.id===RT.pat.id?"true":"false"));}
function rtSlotT(k){return RT.t0+k*rtSD();} /* k = slot index from the start */
function rtSched(){const c=ac(),sd=rtSD(),sub=rtSub(),n=rtN(),beats=stBeats(RT.pat);while(RT.nextT<c.currentTime+.12){const k=RT.next;const bar=Math.floor(k/n);
    if(k%sub===0){const cnt=k<0;const bi=((k/sub)%beats+beats)%beats;const silent=!cnt&&((RT.drop&&bar%2===1)||(RT.back&&bi%2===0));if(!silent)click(RT.nextT,bi===0);}RT.next++;RT.nextT=RT.t0+RT.next*sd;}}
function rtStart(cal){const c=ac();RT.cal=!!cal;RT.on=true;RT.res={};RT.errs=[];RT.extra=0;RT.calErr=[];RT.eh=[];const sd=rtSD(),n=rtN();RT.t0=c.currentTime+.2+n*sd;RT.next=-n;RT.nextT=RT.t0-n*sd;
  if(cal&&rtSub()!==2){RT.pat=STRUMS[0];rtBuild();}
  clearInterval(RT.timer);RT.timer=setInterval(rtSched,25);rtSched();$("rtGo").textContent="Stop";$("rtSum").textContent=cal?"Strum down once on every click…":"Count-in…";needMic().then(ok=>{if(!ok)rtStop();});
  cancelAnimationFrame(RT.raf);RT.raf=requestAnimationFrame(rtFrame);rtDraw(rtPatAt(0));}
function rtStop(done){RT.on=false;clearInterval(RT.timer);cancelAnimationFrame(RT.raf);$("rtGo").textContent="Start";document.querySelectorAll(".rslot.now").forEach(e=>e.classList.remove("now"));
  if(RT.cal){if(RT.calErr.length>=5){const m=RT.calErr.slice().sort((a,b)=>a-b)[Math.floor(RT.calErr.length/2)];S.rhythmLat=Math.max(0,Math.min(.4,rtLat()+m));save();$("rtSum").textContent="Calibrated. Your phone's delay is about "+Math.round(S.rhythmLat*1000)+" ms. Timing scores are now accurate.";}else $("rtSum").textContent="Didn't hear enough strums to calibrate. Strum a bit harder, close to the phone.";RT.cal=false;return;}
  if(!done)return;rtSummary();}
function rtSummary(){const want=Object.keys(RT.res).length,slots=rtWanted();const good=RT.errs.filter(e=>Math.abs(e)<=.05).length,ok=RT.errs.filter(e=>Math.abs(e)>.05&&Math.abs(e)<=.1).length;
  const pct=slots?Math.round(100*good/slots):0;const avg=RT.errs.length?RT.errs.reduce((a,b)=>a+b,0)/RT.errs.length:0;
  let t=pct+"% right on time · "+ok+" close · "+(slots-want)+" missed"+(RT.extra?" · "+RT.extra+" extra":"")+". ";
  t+=RT.errs.length<4?"":Math.abs(avg)<.025?"Your timing is centered.":avg<0?"You're rushing about "+Math.round(-avg*1000)+" ms. Let the click lead.":"You're dragging about "+Math.round(avg*1000)+" ms. Get your arm moving a bit sooner.";
  const k="strum:"+RT.pat.id;if(pct>(S.best[k]||0))S.best[k]=pct;save();logDay();
  /* speed ladder: a clean run moves you up 5 BPM and goes again */
  if(RT.ladder&&pct>=85&&RT.bpm<160){RT.bpm+=5;$("rtBpm").value=String(Math.min(+$("rtBpm").max,RT.bpm));$("rtBpmOut").textContent=RT.bpm+" BPM";$("rtSum").textContent=t+" Clean! Up to "+RT.bpm+" BPM, next round in 3…";
    setTimeout(()=>{if(!RT.on&&!$("s-strum").hidden)rtStart(false);},3000);}
  else{if(RT.ladder&&pct<85)t+=" The ladder stops here: your top clean speed is "+RT.bpm+" BPM.";else if(pct>=85&&RT.bpm<140)t+=" Great. Try "+(RT.bpm+10)+" BPM.";else if(pct<50&&RT.bpm>50)t+=" Try it slower, around "+(RT.bpm-10)+" BPM.";$("rtSum").textContent=t;}
  $("rtBest").textContent="Best on time: "+(S.best[k]||0)+"%";}
function rtWanted(){let n=0;for(let b=0;b<RT.bars;b++){const p=rtPatAt(b).p;for(let i=0;i<p.length;i++)if(p[i]!=="-")n++;}return n;}
function rtFrame(){if(!RT.on)return;const c=ac(),sd=rtSD(),n=rtN();const k=Math.floor((c.currentTime-RT.t0)/sd+.5);const slot=((k%n)+n)%n;const bar=Math.floor(k/n);
  const pa=rtPatAt(Math.max(0,bar));if(RT.shown!==pa.id){rtDraw(pa);if(RT.pat.mix)$("rtTip").textContent="Now: "+pa.name;}
  document.querySelectorAll(".rslot").forEach((el,i)=>el.classList.toggle("now",k>=0&&i===slot));
  if(!RT.cal&&k>=0)$("rtBar").textContent="Bar "+Math.min(RT.bars,bar+1)+" of "+RT.bars+(RT.drop?" · clicks drop out every other bar":RT.back?" · click on 2 and 4":"");else if(k<0)$("rtBar").textContent="Get ready: "+Math.ceil(-k/rtSub());
  if(Mic.on&&Mic.an){const N=Mic.td.length;Mic.an.getFloatTimeDomainData(Mic.td);let e=0;for(let i=N-512;i<N;i++)e+=Mic.td[i]*Mic.td[i];e=Math.sqrt(e/512);
    const base=RT.eh.length?RT.eh.reduce((a,b)=>a+b,0)/RT.eh.length:e;RT.eh.push(e);if(RT.eh.length>10)RT.eh.shift();
    if(e>GATE*2.5&&e>base*2.2&&c.currentTime-RT.lastOn>Math.min(.11,sd*.6)){RT.lastOn=c.currentTime;rtOnset(c.currentTime-512/c.sampleRate/2-rtLat());}}
  const end=RT.cal?2*n:RT.bars*n;if(k>=end+1){rtStop(true);return;}RT.raf=requestAnimationFrame(rtFrame);}
function rtOnset(t){const sd=rtSD(),n=rtN(),sub=rtSub();const k=Math.round((t-RT.t0)/sd);if(k<0)return;const err=t-rtSlotT(k);
  if(RT.cal){const kq=Math.round((t-RT.t0)/(sub*sd));const eq=t-rtSlotT(kq*sub);if(kq>=0&&Math.abs(eq)<.25)RT.calErr.push(eq);return;}if(k>=RT.bars*n)return;const i=k%n;const p=rtPatAt(Math.floor(k/n)).p;const el=document.querySelector('.rslot[data-i="'+i+'"]');
  const tol=Math.min(.15,sd*.5);if(p[i]==="-"||Math.abs(err)>tol){RT.extra++;if(el){el.classList.remove("good","ok","bad");void el.offsetWidth;el.classList.add("bad");}return;}
  if(RT.res[k])return;RT.res[k]=err;RT.errs.push(err);const a=Math.abs(err);if(el){el.classList.remove("good","ok","bad");void el.offsetWidth;el.classList.add(a<=.05?"good":a<=.1?"ok":"bad");}
  $("rtLive").textContent=a<=.05?"On time":err<0?Math.round(-err*1000)+" ms early":Math.round(err*1000)+" ms late";}
const rtChip=s=>'<button class="chip" data-id="'+s.id+'">'+esc(s.name)+'</button>';
$("rtChips").innerHTML=STRUMS.filter(s=>!s.rut).map(rtChip).join("");$("rtChips2").innerHTML=STRUMS.filter(s=>s.rut).map(rtChip).join("");
document.querySelectorAll("#rtChips .chip,#rtChips2 .chip").forEach(b=>b.addEventListener("click",()=>{if(RT.on)rtStop();RT.pat=STRUMS.find(s=>s.id===b.dataset.id);
  if(RT.pat.sub===4&&RT.bpm>80){RT.bpm=60;$("rtBpm").value="60";$("rtBpmOut").textContent="60 BPM";}rtBuild();}));
$("rtBpm").addEventListener("input",e=>{RT.bpm=+e.target.value;$("rtBpmOut").textContent=RT.bpm+" BPM";});
$("rtGo").addEventListener("click",()=>RT.on?rtStop():rtStart(false));$("rtCal").addEventListener("click",()=>{if(RT.on)rtStop();RT.bpm=Math.max(60,Math.min(90,RT.bpm));rtStart(true);});
$("rtDrop").addEventListener("click",()=>{RT.drop=!RT.drop;if(RT.drop)RT.back=false;$("rtDrop").setAttribute("aria-pressed",RT.drop?"true":"false");$("rtBack").setAttribute("aria-pressed",RT.back?"true":"false");});
$("rtBack").addEventListener("click",()=>{RT.back=!RT.back;if(RT.back)RT.drop=false;$("rtBack").setAttribute("aria-pressed",RT.back?"true":"false");$("rtDrop").setAttribute("aria-pressed",RT.drop?"true":"false");});
$("rtLadder").addEventListener("click",()=>{RT.ladder=!RT.ladder;$("rtLadder").setAttribute("aria-pressed",RT.ladder?"true":"false");toast(RT.ladder?"Speed ladder on: every clean run (85%+) goes up 5 BPM":"Speed ladder off",2500);});
onClose["s-strum"]=()=>rtStop();rtBuild();
/* ---------- practice time, daily plan and progress ---------- */
S.mins=S.mins||{};
setInterval(()=>{if(document.hidden)return;const busy=(TP.playing||TP.mode==="wait")||P.playing||RT.on||!!TR.timer||(Mic.on&&stack.length>0);if(!busy)return;const k=dkey(new Date());S.mins[k]=(S.mins[k]||0)+.5;
  const ks=Object.keys(S.mins).sort();if(ks.length>120)delete S.mins[ks[0]];if(Math.round(S.mins[k]*2)%4===0)save();if(S.mins[k]>=1)logDay();},30000);
function runLog(pct){const t=TP.tab;if(!t||t.builtin||!S.tabs.includes(t))return;t.runs=t.runs||[];t.runs.push([Date.now(),pct,diffLevel()]);if(t.runs.length>40)t.runs=t.runs.slice(-40);save();}
/* today's plan: warm-up, changes, rhythm, the next lesson and a song */
function planItems(){const ni=nextLessonIdx();const L=ni>=0?LESSONS[ni]:null;const items=[];
  items.push({k:"warm",min:2,t:"Warm up: the spider",d:"Frets 1-2-3-4 on each string, slow and clean.",go:()=>openScreen("s-neck")});
  const pairs=[["Em","Am"],["G","C"],["C","D"],["E","A"],["A","D"],["G","D"],["Em","G"],["C","F"],["G","Bm"]];const known=new Set(LESSONS.filter((_,i)=>S.done[i]).flatMap(l=>l.chords||[]));
  const can=pairs.filter(p=>p.every(c=>known.has(c)));const pair=(can.length?can:[pairs[0]]).sort((a,b)=>(S.best[[a[0],a[1]].sort().join("-")]||0)-(S.best[[b[0],b[1]].sort().join("-")]||0))[0];
  items.push({k:"chg",min:2,t:"Chord changes: "+pair[0]+" ⇄ "+pair[1],d:(S.best[[pair[0],pair[1]].sort().join("-")]?"Beat your best of "+S.best[[pair[0],pair[1]].sort().join("-")]+".":"One minute, count every clean switch."),go:()=>openTrainer(pair[0],pair[1])});
  const strum=STRUMS.find(s=>(S.best["strum:"+s.id]||0)<80)||STRUMS[STRUMS.length-1];items.push({k:"rhy",min:3,t:"Rhythm: "+strum.name,d:S.best["strum:"+strum.id]?"Best "+S.best["strum:"+strum.id]+"% on time. Aim for 80%.":"Strum along and watch for green.",go:()=>openRT(strum.id)});
  if(L)items.push({k:"les",min:L.m||8,t:"Lesson: "+L.t,d:L.goal,go:()=>{const mi=Math.max(0,MODULES.findIndex(M=>M.l.includes(ni)));openModule(mi);}});
  const songs=S.tabs.filter(t=>t.kind==="gp"||t.text);const song=songs.slice().sort((a,b)=>((b.runs||[]).slice(-1)[0]||[0])[0]-((a.runs||[]).slice(-1)[0]||[0])[0])[0];
  items.push(song?{k:"song",min:6,t:"Song: "+song.title.split(" · ")[0],d:(song.runs&&song.runs.length?"Last run "+song.runs[song.runs.length-1][1]+"%. Loop the bars that trip you up.":"Start on Easy with Wait mode."),go:()=>openSong(song.id)}:{k:"song",min:6,t:"Find a song you love",d:"Search it on the Find a tab page.",go:()=>show("songs")});
  return items;}
const PLANIC={warm:'<path d="M5 19V5M10 19V9M15 19V7M20 19V11"/>',chg:'<path d="M7 7h11l-3-3M17 17H6l3 3"/>',rhy:'<path d="M7 4v12M7 16l-3-3M7 16l3-3M17 20V8M17 8l-3 3M17 8l3 3"/>',les:'<path d="M4 5h7a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H4zM20 5h-4a2 2 0 0 0-2 2"/>',song:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'};
const PLANCOL={warm:"#FF9F0A",chg:"#64D2FF",rhy:"#30D158",les:"#BF5AF2",song:"#FF375F"};
function renderPlan(){const box=$("planBox");if(!box)return;const k=dkey(new Date());S.plan=S.plan&&S.plan.d===k?S.plan:{d:k,done:{}};const items=planItems();const tot=items.reduce((a,i)=>a+i.min,0);const dn=items.filter(i=>S.plan.done[i.k]).length;
  const mins=Math.round(S.mins[k]||0);const keep=box.querySelector(".pcar");const keepLeft=keep?keep.scrollLeft:null;
  box.innerHTML='<div class="row" style="justify-content:space-between"><span class="lbl">Today\'s practice · about '+tot+' min</span><span class="lbl" style="color:#64D2FF">'+dn+' of '+items.length+(mins?' · '+mins+' min played':'')+'</span></div><div class="pcar"></div><div class="mdots pdots"></div>';
  const car=box.querySelector(".pcar"),dots=box.querySelector(".pdots");
  items.forEach((it,n)=>{const done=!!S.plan.done[it.k];const c=document.createElement("div");c.className="pcard"+(done?" done":"");c.style.setProperty("--acc",PLANCOL[it.k]||"#64D2FF");
    c.innerHTML='<div class="glow"></div><div class="ptop"><span class="pic"><svg viewBox="0 0 24 24">'+(PLANIC[it.k]||"")+'</svg></span><span class="pstep">'+(n+1)+' of '+items.length+' · '+it.min+' min</span><button class="pchk" aria-label="Mark done">'+(done?CHECK:"")+'</button></div>'+
      '<b>'+esc(it.t)+'</b><span class="pd">'+esc(it.d)+'</span><button class="btn '+(done?"g":"w")+' pgo">'+(done?"Do it again":"Start")+'</button>';
    c.querySelector(".pchk").addEventListener("click",e=>{e.stopPropagation();S.plan.done[it.k]=!S.plan.done[it.k];save();if(S.plan.done[it.k])logDay();renderPlan();});
    c.querySelector(".pgo").addEventListener("click",()=>{S.plan.done[it.k]=true;save();logDay();renderPlan();it.go();});car.appendChild(c);
    const d=document.createElement("button");d.type="button";d.setAttribute("aria-label",it.t);d.addEventListener("click",()=>pcGo(n));dots.appendChild(d);});
  if(dn===items.length){const c=document.createElement("div");c.className="pcard alldone";c.style.setProperty("--acc","#30D158");c.innerHTML='<div class="glow"></div><div class="ptop"><span class="pic"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></span></div><b>All done today</b><span class="pd">Great session. Come back tomorrow to keep your streak going.</span>';car.appendChild(c);const d=document.createElement("button");d.type="button";dots.appendChild(d);}
  let tm=0;car.addEventListener("scroll",()=>{clearTimeout(tm);tm=setTimeout(pcSettle,70);pcTilt();},{passive:true});
  const first=items.findIndex(i=>!S.plan.done[i.k]);requestAnimationFrame(()=>{if(keepLeft!=null&&!(dn===items.length)){car.scrollLeft=keepLeft;pcSettle();setTimeout(()=>pcGo(first<0?items.length:first),250);}else pcGo(first<0?items.length:first,true);});}
function pcCards(){return [...document.querySelectorAll("#planBox .pcard")];}
function pcGo(i,instant){const car=document.querySelector("#planBox .pcar");const c=pcCards()[Math.max(0,Math.min(i,pcCards().length-1))];if(!car||!c)return;car.scrollTo({left:c.offsetLeft-(car.clientWidth-c.offsetWidth)/2,behavior:instant?"auto":"smooth"});if(instant)pcSettle();}
function pcTilt(){const car=document.querySelector("#planBox .pcar");if(!car)return;const mid=car.scrollLeft+car.clientWidth/2;pcCards().forEach(c=>{const d=Math.min(1,Math.abs((c.offsetLeft+c.offsetWidth/2-mid)/c.offsetWidth));c.style.transform="scale("+(1-d*.07)+")";c.style.opacity=String(1-d*.4);});}
function pcSettle(){const car=document.querySelector("#planBox .pcar");if(!car)return;const mid=car.scrollLeft+car.clientWidth/2;let best=0,bd=1e9;pcCards().forEach((c,k)=>{const d=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(d<bd){bd=d;best=k;}});pcTilt();
  document.querySelectorAll("#planBox .pdots button").forEach((d,k)=>d.classList.toggle("on",k===best));}
/* progress in Profile: the last 4 weeks, and how each song is coming along */
function renderProgress(){const box=$("progBox");if(!box)return;const days=new Set(S.days);const today=new Date();let cells="";let tot=0,act=0;
  for(let i=27;i>=0;i--){const d=new Date(today);d.setDate(d.getDate()-i);const k=dkey(d);const m=S.mins[k]||0;tot+=m;if(days.has(k)||m)act++;const lv=m>=20?4:m>=10?3:m>=3?2:(days.has(k)||m)?1:0;cells+='<i class="hm l'+lv+'" title="'+k+': '+Math.round(m)+' min"></i>';}
  let h='<div class="row" style="justify-content:space-between"><b>Last 4 weeks</b><span class="small muted">'+act+' days · '+Math.round(tot)+' min</span></div><div class="heat">'+cells+'</div>';
  const songs=S.tabs.filter(t=>t.runs&&t.runs.length).sort((a,b)=>b.runs[b.runs.length-1][0]-a.runs[a.runs.length-1][0]).slice(0,5);
  if(songs.length){h+='<b style="margin-top:6px">Your songs</b>';songs.forEach(t=>{const r=t.runs.slice(-12);const W=110,H=30;const pts=r.map((x,i)=>(r.length===1?W/2:i*W/(r.length-1)).toFixed(1)+","+(H-2-(x[1]/100)*(H-4)).toFixed(1)).join(" ");
      const last=r[r.length-1],first=r[0];h+='<div class="sprog"><div><div class="t">'+esc(t.title.split(" · ")[0])+'</div><div class="small muted">'+DIFF_NAMES[last[2]||4]+' · last '+last[1]+'%'+(r.length>1?' · '+(last[1]>=first[1]?'up ':'down ')+Math.abs(last[1]-first[1])+' pts':'')+'</div></div><svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'"><polyline points="'+pts+'" fill="none" stroke="#64D2FF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';});}
  else h+='<div class="small muted">Play a song with the mic on, and your scores show up here.</div>';h+='<button class="btn g" id="weekBtn2">Weekly check-in with your teacher</button>';box.innerHTML=h;const wb=$("weekBtn2");if(wb)wb.addEventListener("click",()=>askWeekly());}
/* ---------- Jam mode: a backing band you can shape by genre, key, tempo and sound ---------- */
const PROGS={
  blues12:{n:"12-bar blues",c:["I7","I7","I7","I7","IV7","IV7","I7","I7","V7","IV7","I7","V7"]},
  i4v:{n:"I – IV – V",c:["I","I","IV","V"]},pop:{n:"I – V – vi – IV",c:["I","V","vi","IV"]},doowop:{n:"I – vi – IV – V",c:["I","vi","IV","V"]},
  rock:{n:"I – ♭VII – IV – I",c:["I","bVII","IV","I"]},mrock:{n:"i – ♭VI – ♭VII – i",c:["i","bVI","bVII","i"]},metal:{n:"i5 – ♭VI5 – ♭VII5 – i5",c:["i5","bVI5","bVII5","i5"]},
  funk:{n:"i7 – IV7 vamp",c:["i7","i7","IV7","IV7"]},reggae:{n:"i – iv",c:["i","i","iv","iv"]},jazz:{n:"ii7 – V7 – Imaj7",c:["ii7","V7","Imaj7","Imaj7"]},
  lofi:{n:"IVmaj7 – iii7 – ii7 – Imaj7",c:["IVmaj7","iii7","ii7","Imaj7"]},one:{n:"One chord",c:["I"]},minone:{n:"One minor chord",c:["i"]}};
const D=s=>[...s].map(c=>c==="x"?1:c==="o"?.45:0);
const GENRES=[
  {id:"blues",n:"Blues",bpm:88,key:4,prog:"blues12",scale:"Blues",swing:.33,kit:"acoustic",bass:"electric",chords:"clean",
   K:D("x.......x......."),S:D("....x.......x..."),H:D("x.x.x.x.x.x.x.x."),C:[[0,3],[4,3],[8,3],[12,3]],B:{0:0,2:4,4:7,6:9,8:10,10:9,12:7,14:4}},
  {id:"rock",n:"Rock",bpm:112,key:9,prog:"rock",scale:"Minor pentatonic",swing:0,kit:"rock",bass:"electric",chords:"dist",
   K:D("x.....x.x......."),S:D("....x.......x..."),H:D("x.x.x.x.x.x.x.x."),C:[[0,6],[6,2],[8,8]],B:{0:0,2:0,4:0,6:0,8:0,10:0,12:0,14:0}},
  {id:"pop",n:"Pop",bpm:100,key:7,prog:"pop",scale:"Major pentatonic",swing:0,kit:"electronic",bass:"synth",chords:"piano",
   K:D("x......x..x....."),S:D("....x.......x..."),H:D("x.x.x.x.x.x.x.x."),C:[[0,6],[6,2],[8,4],[12,4]],B:{0:0,6:0,8:0,12:7}},
  {id:"funk",n:"Funk",bpm:104,key:4,prog:"funk",scale:"Dorian",swing:.12,kit:"acoustic",bass:"synth",chords:"clean",
   K:D("x..x..x...x..x.."),S:D("....x..o.o..x..o"),H:D("xxxxxxxxxxxxxxxx"),C:[[2,1],[5,1],[9,1],[11,1],[14,1]],B:{0:0,3:12,6:0,7:10,10:0,13:7,14:12}},
  {id:"metal",n:"Metal",bpm:140,key:4,prog:"metal",scale:"Natural minor (Aeolian)",swing:0,kit:"rock",bass:"electric",chords:"dist",
   K:D("xxxxxxxxxxxxxxxx"),S:D("....x.......x..."),H:D("x.x.x.x.x.x.x.x."),C:[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]],B:{0:0,2:0,4:0,6:0,8:0,10:0,12:0,14:0},mute:true},
  {id:"reggae",n:"Reggae",bpm:76,key:9,prog:"reggae",scale:"Natural minor (Aeolian)",swing:.1,kit:"acoustic",bass:"upright",chords:"organ",
   K:D("........x......."),S:D("........x......."),H:D("..x...x...x...x."),C:[[2,1],[6,1],[10,1],[14,1]],B:{0:0,3:0,6:7,8:0,12:10}},
  {id:"country",n:"Country",bpm:116,key:7,prog:"i4v",scale:"Major pentatonic",swing:0,kit:"brushes",bass:"upright",chords:"clean",
   K:D("x.......x......."),S:D("....x.......x..."),H:D("x.xxx.xxx.xxx.xx"),C:[[4,3],[12,3]],B:{0:0,8:7}},
  {id:"bossa",n:"Bossa nova",bpm:120,key:0,prog:"jazz",scale:"Major (Ionian)",swing:0,kit:"brushes",bass:"upright",chords:"piano",
   K:D("x..xx..xx..xx..x"),S:D("x..x..x...x..x.."),H:D("x.x.x.x.x.x.x.x."),C:[[0,2],[3,2],[6,2],[10,2],[13,2]],B:{0:0,6:7,8:7,14:0},rim:true},
  {id:"lofi",n:"Lo-fi",bpm:80,key:0,prog:"lofi",scale:"Major (Ionian)",swing:.28,kit:"electronic",bass:"synth",chords:"pad",
   K:D("x......x..x....."),S:D("....x.......x..."),H:D("x.x.x.x.x.x.x.x."),C:[[0,16]],B:{0:0,10:7,12:0}},
  {id:"slowblues",n:"Slow blues",bpm:62,key:9,prog:"blues12",scale:"Minor pentatonic",swing:.33,kit:"brushes",bass:"electric",chords:"organ",
   K:D("x.......x......."),S:D("....x.......x..."),H:D("x.x.x.x.x.x.x.x."),C:[[0,8],[8,8]],B:{0:0,4:7,8:9,12:7}}];
const KITS={acoustic:"Acoustic kit",rock:"Big rock kit",electronic:"Electronic (808)",brushes:"Brushes",off:"No drums"};
const BASSES={electric:"Electric bass",synth:"Synth bass",upright:"Upright bass",off:"No bass"};
const KEYSND={clean:"Clean guitar",dist:"Distorted guitar",piano:"Electric piano",organ:"Organ",pad:"Synth pad",off:"No chords"};
const JM={g:GENRES[0],on:false,timer:0,raf:0,t0:0,step:0,nextT:0,bus:null,noise:null,cur:-1};
function jamSet(){S.jam=S.jam||{};return S.jam;}
function jamCfg(){const j=jamSet();const g=JM.g;return {key:j.key!=null?j.key:g.key,prog:j.prog||g.prog,bpm:j.bpm||g.bpm,kit:j.kit||g.kit,bass:j.bass||g.bass,chords:j.chords||g.chords,scale:j.scale||g.scale,
  vd:j.vd!=null?j.vd:.8,vb:j.vb!=null?j.vb:.8,vc:j.vc!=null?j.vc:.7};}
/* turn I, bVII, ii7, i5 … into a chord name in the chosen key */
const ROMAN={I:0,II:2,III:4,IV:5,V:7,VI:9,VII:11};
function romanChord(r,key){const m=/^(b?)([iIvV]+)(maj7|7|5)?$/.exec(r);if(!m)return NOTES[key];const up=m[2]===m[2].toUpperCase();const off=ROMAN[m[2].toUpperCase()]-(m[1]?1:0);const root=NOTES[((key+off)%12+12)%12];
  const q=m[3]==="5"?"5":m[3]==="maj7"?"maj7":m[3]==="7"?(up?"7":"m7"):(up?"":"m");return root+q;}
function jamChords(){const c=jamCfg();return PROGS[c.prog].c.map(r=>romanChord(r,c.key));}
function jamBus(){const c=ac();if(JM.bus&&JM.bus.context===c)return JM.bus;const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(c.destination);
  const mk=v=>{const g=c.createGain();g.gain.value=v;g.connect(comp);return g;};JM.bus={context:c,comp,d:mk(1),b:mk(1),k:mk(1)};
  const n=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;JM.noise=n;jamVol();return JM.bus;}
function jamVol(){if(!JM.bus)return;const c=jamCfg();JM.bus.d.gain.value=c.vd;JM.bus.b.gain.value=c.vb;JM.bus.k.gain.value=c.vc;}
function env(g,t,a,peak,dec,end){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec);if(end)g.gain.setValueAtTime(0,t+a+dec+.01);}
function noiseHit(t,dur,type,freq,q,vol,out){const c=ac();const s=c.createBufferSource();s.buffer=JM.noise;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q||.7;const g=c.createGain();
  env(g,t,.002,vol,dur);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+dur+.05);}
function toneHit(t,type,f0,f1,dur,vol,out,a){const c=ac();const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur*.6);const g=c.createGain();env(g,t,a||.002,vol,dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.05);}
function drum(kit,part,t,v){const out=JM.bus.d;if(kit==="off"||v<=0)return;
  if(part==="K"){if(kit==="electronic"){toneHit(t,"sine",85,38,.75,.95*v,out);}else if(kit==="brushes")toneHit(t,"sine",110,55,.22,.5*v,out);else{toneHit(t,"sine",kit==="rock"?130:150,48,kit==="rock"?.4:.3,.95*v,out);noiseHit(t,.02,"highpass",3000,.7,.25*v,out);}}
  else if(part==="S"){if(JM.g.rim&&kit!=="electronic"){toneHit(t,"triangle",820,0,.05,.35*v,out);noiseHit(t,.03,"bandpass",2500,3,.25*v,out);return;}
    if(kit==="electronic"){[0,.012,.024].forEach(d=>noiseHit(t+d,.12,"bandpass",1400,1.2,.55*v,out));}
    else if(kit==="brushes")noiseHit(t,.28,"lowpass",3500,.5,.32*v,out);
    else{noiseHit(t,kit==="rock"?.22:.16,"bandpass",kit==="rock"?1800:2200,.9,.7*v,out);toneHit(t,"triangle",200,150,.1,.4*v,out);}}
  else if(part==="H"){if(kit==="brushes")noiseHit(t,.09,"highpass",5000,.5,.12*v,out);else noiseHit(t,kit==="electronic"?.035:.05,"highpass",kit==="electronic"?9000:7000,.7,.22*v,out);}}
const mf=m=>440*Math.pow(2,(m-69)/12);
function bassNote(tone,m,t,dur,v){const out=JM.bus.b;if(tone==="off")return;const c=ac();const f=mf(m);const g=c.createGain();const lp=c.createBiquadFilter();lp.type="lowpass";
  if(tone==="synth"){lp.frequency.setValueAtTime(1800,t);lp.frequency.exponentialRampToValueAtTime(300,t+.18);lp.Q.value=6;}else lp.frequency.value=tone==="upright"?520:800;
  const o=c.createOscillator();o.type=tone==="upright"?"triangle":tone==="synth"?"square":"sawtooth";o.frequency.value=f;const o2=c.createOscillator();o2.type="sine";o2.frequency.value=f;
  const d=Math.max(.08,Math.min(dur,1.6));g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5*v,t+(tone==="upright"?.02:.006));g.gain.setValueAtTime(.42*v,t+d*.7);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(out);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05);}
function closeVoice(name){const p=T.parseChord(name);if(!p)return [];const pcs=T.chordPcs(p);const root=48+((p.root-0)%12);const out=[root<52?root+12:root];pcs.forEach(pc=>{if(pc===p.root%12)return;let m=out[0];while(m%12!==pc)m++;out.push(m);});return out;}
function distOut(){const c=ac();if(JM.dist&&JM.dist.context===c)return JM.dist.node;const ws=c.createWaveShaper();const k=new Float32Array(2048);for(let i=0;i<2048;i++){const x=i/1024-1;k[i]=Math.tanh(x*9);}ws.curve=k;
  const lp=c.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3200;const g=c.createGain();g.gain.value=.22;ws.connect(lp);lp.connect(g);g.connect(JM.bus.k);JM.dist={context:c,node:ws};return ws;}
function chordHit(tone,name,t,dur,v){if(tone==="off")return;const c=ac();const p=T.parseChord(name);if(!p)return;
  if(tone==="clean"){const vo=voicingOf(name);if(vo)strumV(vo,t,.22*v*jamCfg().vc,Math.min(dur,2.4));return;}
  if(tone==="dist"){const r=40+((p.root-4)%12+12)%12;const ns=[r,r+7,r+12];const ws=distOut();const g=c.createGain();const d=JM.g.mute?Math.min(dur,.14):dur;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.8*v,t+.004);g.gain.setValueAtTime(.7*v,t+d*.8);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(ws);
    ns.forEach((m,i)=>{const o=c.createOscillator();o.type="sawtooth";o.frequency.value=mf(m)*(1+(i-1)*.002);o.connect(g);o.start(t);o.stop(t+d+.05);});return;}
  const ms=closeVoice(name);const out=JM.bus.k;ms.forEach(m=>{const f=mf(m);const g=c.createGain();g.connect(out);
    if(tone==="piano"){const o=c.createOscillator();o.type="sine";o.frequency.value=f;const o2=c.createOscillator();o2.type="sine";o2.frequency.value=f*2;const g2=c.createGain();env(g2,t,.003,.25*v,.5);o2.connect(g2);g2.connect(g);
      env(g,t,.004,.22*v,Math.max(.4,dur*1.1));o.connect(g);o.start(t);o2.start(t);o.stop(t+dur*1.2+.3);o2.stop(t+.6);}
    else if(tone==="organ"){[1,2,3].forEach((h,i)=>{const o=c.createOscillator();o.type="sine";o.frequency.value=f*h;const gg=c.createGain();gg.gain.value=[.5,.3,.18][i];o.connect(gg);gg.connect(g);o.start(t);o.stop(t+dur+.08);});
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16*v,t+.01);g.gain.setValueAtTime(.16*v,t+Math.max(.02,dur-.04));g.gain.exponentialRampToValueAtTime(.0001,t+dur+.06);}
    else{const lp=c.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1300;lp.connect(g);[-7,7].forEach(cn=>{const o=c.createOscillator();o.type="sawtooth";o.frequency.value=f*Math.pow(2,cn/1200);o.connect(lp);o.start(t);o.stop(t+dur+.6);});
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.09*v,t+.3);g.gain.setValueAtTime(.09*v,t+Math.max(.31,dur-.1));g.gain.exponentialRampToValueAtTime(.0001,t+dur+.5);}});}
/* the band: 16 steps per bar, scheduled a little ahead */
function jamStepT(k){const c=jamCfg();const s16=60/c.bpm/4;let t=JM.t0+k*s16;const sw=JM.g.swing;if(sw){if(JM.g.id==="funk"||JM.g.id==="lofi"){if(k%2===1)t+=sw*s16;}else if(k%4===2)t+=sw*2*s16*.5;}return t;}
function jamSched(){const c=ac(),cf=jamCfg(),g=JM.g,chords=jamChords();const s16=60/cf.bpm/4;
  while(jamStepT(JM.step)<c.currentTime+.12){const k=JM.step,t=jamStepT(k);if(k<0){if(k%4===0)click(t,k===-16);JM.step++;continue;}
    const st=k%16,bar=Math.floor(k/16),ch=chords[bar%chords.length];
    drum(cf.kit,"K",t,g.K[st]);drum(cf.kit,"S",t,g.S[st]);drum(cf.kit,"H",t,g.H[st]*(st%4===0?1:.75));
    if(st===0&&bar%4===0&&cf.kit!=="off"&&cf.kit!=="brushes")noiseHit(t,1.1,"highpass",4500,.5,.18,JM.bus.d);
    const bs=Object.keys(g.B).map(Number).sort((a,b)=>a-b);if(st in g.B){const nx=bs.find(x=>x>st);const dur=((nx!=null?nx:16)-st)*s16*.92;const p=T.parseChord(ch);const r=28+((p.root-4)%12+12)%12;let iv=g.B[st];if(iv===4&&/m/.test(ch.replace("maj","")))iv=3;bassNote(cf.bass,r+iv,t,dur,1);}
    g.C.forEach(([s0,len])=>{if(s0===st)chordHit(cf.chords,ch,t,len*s16*.95,1);});JM.step++;}}
function jamStart(){const c=ac();jamBus();jamVol();const cf=jamCfg();JM.t0=c.currentTime+.15+16*(60/cf.bpm/4);JM.step=-16;JM.on=true;JM.cur=-1;clearInterval(JM.timer);JM.timer=setInterval(jamSched,25);jamSched();
  $("jmGo").textContent="Stop";cancelAnimationFrame(JM.raf);JM.raf=requestAnimationFrame(jamFrame);logDay();}
function jamStop(){JM.on=false;clearInterval(JM.timer);cancelAnimationFrame(JM.raf);if($("jmGo"))$("jmGo").textContent="Start jamming";JM.cur=-1;jamNow();}
function jamFrame(){if(!JM.on)return;const c=ac(),cf=jamCfg();const k=Math.floor((c.currentTime-JM.t0)/(60/cf.bpm/4));const bar=Math.floor(k/16);
  if(k<0)$("jmBeat").textContent="Count-in "+(4-Math.floor((k+16)/4));else $("jmBeat").textContent="Bar "+(bar%jamChords().length+1)+" of "+jamChords().length+" · beat "+(Math.floor((k%16)/4)+1);
  const ci=k<0?-1:bar%jamChords().length;if(ci!==JM.cur){JM.cur=ci;jamNow();}JM.raf=requestAnimationFrame(jamFrame);}
function jamNow(){const chords=jamChords();const i=JM.cur<0?0:JM.cur;const now=chords[i],nx=chords[(i+1)%chords.length];$("jmNow").textContent=now;$("jmNext").textContent=chords.length>1?"Next: "+nx:"";
  $("jmProg").innerHTML=chords.map((c,k)=>'<span class="'+(JM.on&&k===JM.cur?"on":"")+'">'+esc(c)+'</span>').join("");jamBoard(now);}
function jamBoard(chord){const cf=jamCfg();const sc=T.SCALES.find(s=>s[0]===cf.scale)||T.SCALES[2];const p=T.parseChord(chord);const minor=/m/.test(chord.replace("maj",""));
  /* the scale starts on the song's key */
  const root=cf.key;
  const pcs=new Set(sc[1].map(i=>(root+i)%12));const ct=p?new Set(T.chordPcs(p).map(x=>((x%12)+12)%12)):new Set();
  $("jmBoard").innerHTML=boardSVG((si,f)=>{const m=OPEN[si]+f,pc=m%12;if(!pcs.has(pc))return null;return {cls:pc===root?"root":ct.has(pc)&&JM.on?"target":"tone",label:NOTES[pc]};});
  $("jmScaleName").textContent=NOTES[root]+" "+sc[0].replace(/ \(.*\)/,"").toLowerCase()+(JM.on?" · chord tones of "+chord+" glow":"");}
function jamUI(){const cf=jamCfg();document.querySelectorAll("#jmGenres .chip").forEach(b=>b.setAttribute("aria-pressed",b.dataset.g===JM.g.id?"true":"false"));
  document.querySelectorAll("#jmKeys .chip").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.k===cf.key?"true":"false"));
  $("jmProgSel").value=cf.prog;$("jmBpm").value=cf.bpm;$("jmBpmOut").textContent=cf.bpm+" BPM";$("jmKit").value=cf.kit;$("jmBass").value=cf.bass;$("jmChd").value=cf.chords;$("jmScale").value=cf.scale;
  $("jmVd").value=Math.round(cf.vd*100);$("jmVb").value=Math.round(cf.vb*100);$("jmVc").value=Math.round(cf.vc*100);jamNow();}
function jamGenre(id){JM.g=GENRES.find(g=>g.id===id)||GENRES[0];const j=jamSet();["key","prog","bpm","kit","bass","chords","scale"].forEach(k=>delete j[k]);j.genre=JM.g.id;save();jamUI();}
{$("jmGenres").innerHTML=GENRES.map(g=>'<button class="chip" data-g="'+g.id+'">'+esc(g.n)+'</button>').join("");$("jmKeys").innerHTML=NOTES.map((n,i)=>'<button class="chip" data-k="'+i+'">'+n+'</button>').join("");
  Object.entries(PROGS).forEach(([k,p])=>$("jmProgSel").add(new Option(p.n,k)));Object.entries(KITS).forEach(([k,n])=>$("jmKit").add(new Option(n,k)));Object.entries(BASSES).forEach(([k,n])=>$("jmBass").add(new Option(n,k)));
  Object.entries(KEYSND).forEach(([k,n])=>$("jmChd").add(new Option(n,k)));T.SCALES.slice(0,14).forEach(s=>$("jmScale").add(new Option(s[0],s[0])));
  document.querySelectorAll("#jmGenres .chip").forEach(b=>b.addEventListener("click",()=>jamGenre(b.dataset.g)));
  document.querySelectorAll("#jmKeys .chip").forEach(b=>b.addEventListener("click",()=>{jamSet().key=+b.dataset.k;save();jamUI();}));
  [["jmProgSel","prog"],["jmKit","kit"],["jmBass","bass"],["jmChd","chords"],["jmScale","scale"]].forEach(([id,k])=>$(id).addEventListener("change",e=>{jamSet()[k]=e.target.value;save();jamUI();}));
  $("jmBpm").addEventListener("input",e=>{const c=ac();const old=jamCfg().bpm;const nb=+e.target.value;if(JM.on){const k=(c.currentTime-JM.t0)/(60/old/4);JM.t0=c.currentTime-k*(60/nb/4);}jamSet().bpm=nb;$("jmBpmOut").textContent=nb+" BPM";});
  $("jmBpm").addEventListener("change",()=>save());
  [["jmVd","vd"],["jmVb","vb"],["jmVc","vc"]].forEach(([id,k])=>$(id).addEventListener("input",e=>{jamSet()[k]=+e.target.value/100;jamVol();}));["jmVd","jmVb","jmVc"].forEach(id=>$(id).addEventListener("change",()=>save()));
  $("jmGo").addEventListener("click",()=>JM.on?jamStop():jamStart());onClose["s-jam"]=()=>jamStop();onOpen["s-jam"]=()=>{JM.g=GENRES.find(g=>g.id===(S.jam&&S.jam.genre))||JM.g;jamUI();};}
$("leftyChip").addEventListener("click",()=>{S.lefty=!S.lefty;save();leftyApply();toast(S.lefty?"Left-handed: the highway, neck and chord charts are mirrored":"Right-handed layout",2400);});leftyApply();
/* ---------- Music Theory: the 12 notes, the circle of fifths, scales and chords, all tappable ---------- */
const FLATN=["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B♭","B"];
const TH={tab:"notes",key:0,flats:false,minor:false,sel:-1,chord:"maj",scale:"major"};
const thName=pc=>(TH.flats?FLATN:NOTES)[((pc%12)+12)%12].replace("#","♯");
/* spell notes the way the key does: flat keys use flats (F, B♭, E♭, A♭, D♭), lowered 3rds and 7ths use flats too */
const FLATKEYS=new Set([5,10,3,8,1]);const keyNm=(k,pc)=>((FLATKEYS.has(k)?FLATN:NOTES)[((pc%12)+12)%12]).replace("#","♯");
const ivNm=(k,iv)=>(iv===3||iv===10)&&!FLATKEYS.has(k)&&![4,11,6,1].includes(k)?FLATN[(k+iv)%12]:keyNm(k,k+iv);
const thPlay=(ms,gap)=>{const c=ac();ms.forEach((m,i)=>pluck(m,c.currentTime+.03+i*(gap||0),.32,1.4));};
function thPiano(hl,label){const W=[0,2,4,5,7,9,11],B=[1,3,6,8,10];const kw=100/7;let s='<svg viewBox="0 0 700 220" class="piano" aria-label="Piano keyboard">';
  W.forEach((pc,i)=>{const on=hl.has(pc);s+='<g class="pk w'+(on?" on":"")+'" data-pc="'+pc+'"><rect x="'+(i*100+2)+'" y="2" width="96" height="214" rx="10"/><text x="'+(i*100+50)+'" y="196" text-anchor="middle">'+(label?label(pc):thName(pc))+'</text></g>';});
  const bx={1:68,3:168,6:368,8:468,10:568};B.forEach(pc=>{const on=hl.has(pc);s+='<g class="pk b'+(on?" on":"")+'" data-pc="'+pc+'"><rect x="'+bx[pc]+'" y="2" width="64" height="132" rx="8"/><text x="'+(bx[pc]+32)+'" y="116" text-anchor="middle">'+(label?label(pc):thName(pc))+'</text></g>';});
  return s+'</svg>';}
function thString(hl,label){let s='<svg viewBox="0 0 700 92" class="gstr" aria-label="Low E string, frets 0 to 12">';const X=f=>18+f*55;
  s+='<rect x="18" y="30" width="664" height="34" rx="6" class="wood"/><line x1="18" y1="47" x2="682" y2="47" class="str"/>';for(let f=1;f<=12;f++)s+='<line x1="'+(X(f)-27)+'" y1="30" x2="'+(X(f)-27)+'" y2="64" class="fret"/>';
  for(let f=0;f<=12;f++){const pc=(4+f)%12;const on=hl.has(pc);s+='<g class="gn'+(on?" on":"")+'" data-f="'+f+'"><circle cx="'+X(f)+'" cy="47" r="15"/><text x="'+X(f)+'" y="52" text-anchor="middle">'+(label?label(pc):thName(pc))+'</text><text x="'+X(f)+'" y="86" text-anchor="middle" class="fn">'+f+'</text></g>';}
  return s+'</svg>';}
/* circle of fifths */
const COF=[0,7,2,9,4,11,6,1,8,3,10,5];
const ACC=["","1♯","2♯","3♯","4♯","5♯","6♯ / 6♭","5♭","4♭","3♭","2♭","1♭"];
function cofSVG(){const R1=150,R2=104,R3=64,cx=160,cy=160;const sel=TH.key;const si=COF.indexOf(sel);const fam=new Set([si,(si+1)%12,(si+11)%12]);let s='<svg viewBox="0 0 320 320" class="cof" aria-label="Circle of fifths">';
  const arc=(r0,r1,a0,a1)=>{const p=(r,a)=>[cx+r*Math.sin(a),cy-r*Math.cos(a)];const [x0,y0]=p(r1,a0),[x1,y1]=p(r1,a1),[x2,y2]=p(r0,a1),[x3,y3]=p(r0,a0);return "M"+x0+" "+y0+" A"+r1+" "+r1+" 0 0 1 "+x1+" "+y1+" L"+x2+" "+y2+" A"+r0+" "+r0+" 0 0 0 "+x3+" "+y3+"Z";};
  COF.forEach((pc,i)=>{const a0=(i-.5)*Math.PI/6,a1=(i+.5)*Math.PI/6,am=i*Math.PI/6;const cls=(i===si?" sel":fam.has(i)?" fam":"");
    const lab=["C","G","D","A","E","B","F♯","D♭","A♭","E♭","B♭","F"][i];const mlab=["Am","Em","Bm","F♯m","C♯m","G♯m","D♯m","B♭m","Fm","Cm","Gm","Dm"][i];
    s+='<g class="cs'+cls+'" data-i="'+i+'"><path d="'+arc(R2,R1,a0,a1)+'" class="outer"/><path d="'+arc(R3,R2,a0,a1)+'" class="inner"/>'+
      '<text x="'+(cx+(R1+R2)/2*Math.sin(am))+'" y="'+(cy-(R1+R2)/2*Math.cos(am)+7)+'" text-anchor="middle" class="maj">'+lab+'</text>'+
      '<text x="'+(cx+(R2+R3)/2*Math.sin(am))+'" y="'+(cy-(R2+R3)/2*Math.cos(am)+5)+'" text-anchor="middle" class="min">'+mlab+'</text></g>';});
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(R3-4)+'" class="hub"/><text x="'+cx+'" y="'+(cy-6)+'" text-anchor="middle" class="hk">'+keyNm(sel,sel)+'</text><text x="'+cx+'" y="'+(cy+18)+'" text-anchor="middle" class="ha">'+(ACC[si]||"no ♯ or ♭")+'</text>';
  return s+'</svg>';}
const MAJ=[0,2,4,5,7,9,11],NMIN=[0,2,3,5,7,8,10];const QUAL=["","m","m","","","m","dim"],ROMN=["I","ii","iii","IV","V","vi","vii°"];
function keyChords(k){return MAJ.map((iv,i)=>({name:keyNm(k,k+iv)+QUAL[i],play:NOTES[(k+iv)%12]+QUAL[i],rn:ROMN[i]}));}
function thRender(){document.querySelectorAll("#thTabs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.t===TH.tab?"true":"false"));const box=$("thBody");const k=TH.key;let h="";
  if(TH.tab==="notes"){const hl=TH.sel>=0?new Set([TH.sel]):new Set();
    h='<p>Music uses just <b>12 notes</b>. After the 12th, they repeat higher up. Playing all 12 in a row is the <b>chromatic scale</b>.</p>'+
      '<div class="thcard">'+thPiano(hl)+'</div><div class="thcard"><div class="thscroll">'+thString(hl)+'</div><div class="small muted">The low E string, frets 0 to 12. Fret 12 is E again, one octave higher.</div></div>'+
      '<div class="row"><button class="btn" id="thChrom">Play the chromatic scale</button><button class="chip" id="thFlat" aria-pressed="'+TH.flats+'">'+(TH.flats?"Showing flats (♭)":"Showing sharps (♯)")+'</button></div>'+
      '<ul class="thlist"><li>From one fret to the next is a <b>half step</b>. Two frets is a <b>whole step</b>.</li><li>Sharp (♯) means one half step up, flat (♭) one half step down. C♯ and D♭ are the same note with two names.</li><li>B to C and E to F have no note between them. That\'s why the piano has no black key there.</li><li>Tap any key or fret to hear it.</li></ul>';}
  else if(TH.tab==="circle"){const ch=keyChords(k);const si=COF.indexOf(k);
    h='<p>The <b>circle of fifths</b> puts all 12 keys in order. Each step clockwise is five notes up and adds one sharp. Counter-clockwise adds a flat.</p>'+
      '<div class="thcard cofwrap">'+cofSVG()+'</div>'+
      '<div class="thkey"><b>Key of '+keyNm(k,k)+' major</b><span>'+(ACC[si]?ACC[si]+" in the key signature":"No sharps or flats")+' · relative minor: '+keyNm(k,k+9)+'m</span></div>'+
      '<div class="small muted">Chords in this key (tap to hear):</div><div class="thchords">'+ch.map((c,i)=>'<button class="thc'+([0,3,4].includes(i)?" big":"")+'" data-c="'+esc(c.play)+'"><em>'+c.rn+'</em>'+esc(c.name)+'</button>').join("")+'</div>'+
      '<div class="row"><button class="btn" id="thI4V">Play I – IV – V – I</button><button class="btn ghost" id="thJam">Jam in '+keyNm(k,k)+'</button></div>'+
      '<ul class="thlist"><li>The keys next to each other share the most chords. The highlighted neighbors of your key are its IV and V chords.</li><li>The inside ring shows each key\'s relative minor: same notes, different home note.</li><li>Tap any key on the circle to explore it.</li></ul>';}
  else if(TH.tab==="scales"){const iv=TH.scale==="major"?MAJ:NMIN;const hl=new Set(iv.map(x=>(k+x)%12));const steps=iv.slice(1).concat(12).map((x,i)=>x-iv[i]===2?"W":"H");
    h='<p>A <b>scale</b> picks 7 of the 12 notes using a pattern of whole (W) and half (H) steps.</p>'+
      '<div class="seg" id="thScaleSeg"><button type="button" data-s="major" aria-pressed="'+(TH.scale==="major")+'">Major</button><button type="button" data-s="minor" aria-pressed="'+(TH.scale==="minor")+'">Natural minor</button></div>'+
      '<div class="thsteps">'+steps.map(st=>'<span class="'+st+'">'+st+'</span>').join("")+'</div>'+
      '<div class="thcard">'+thPiano(hl,pc=>keyNm(k,pc))+'</div><div class="thcard thscroll">'+thString(hl,pc=>keyNm(k,pc))+'</div>'+
      '<div class="small muted">'+keyNm(k,k)+' '+(TH.scale==="major"?"major":"minor")+': '+iv.map(x=>TH.scale==="major"?keyNm(k,k+x):ivNm(k,x===8?8:x)).join("  ")+'</div>'+
      '<div class="row"><button class="btn" id="thScalePlay">Play it</button><button class="btn ghost" id="thScaleOpen">See it on the whole neck</button></div>'+
      '<ul class="thlist"><li>Major sounds bright and happy: W W H W W W H.</li><li>Minor sounds darker: W H W W H W W.</li><li>Change the key on the circle of fifths tab, and the scale moves with it.</li></ul>';}
  else{const Q={maj:[0,4,7],min:[0,3,7],"7":[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],"5":[0,7]};const NM={maj:"",min:"m","7":"7",maj7:"maj7",m7:"m7","5":"5"};const iv=Q[TH.chord];const hl=new Set(iv.map(x=>(k+x)%12));
    const IVL={0:"R",3:"♭3",4:"3",7:"5",10:"♭7",11:"7"};const lbl=pc=>IVL[((pc-k)%12+12)%12]||thName(pc);
    h='<p>A <b>chord</b> is three or more notes played together. Most are built by stacking every other note of the scale: the <b>root</b>, the <b>3rd</b> and the <b>5th</b>.</p>'+
      '<div class="chiprow" id="thChordSeg">'+[["maj","Major"],["min","Minor"],["7","Dominant 7"],["maj7","Major 7"],["m7","Minor 7"],["5","Power chord"]].map(([q,n])=>'<button class="chip" data-q="'+q+'" aria-pressed="'+(TH.chord===q)+'">'+n+'</button>').join("")+'</div>'+
      '<div class="thcard">'+thPiano(hl,pc=>hl.has(pc)?lbl(pc):thName(pc))+'</div>'+
      '<div class="thkey"><b>'+keyNm(k,k)+NM[TH.chord]+'</b><span>'+iv.map(x=>ivNm(k,x)).join(" – ")+'</span></div>'+
      '<div class="row"><button class="btn" id="thChordPlay">Hear it</button><button class="btn ghost" id="thChordOpen">How to play it</button></div>'+
      '<ul class="thlist"><li>Major: root + 4 half steps + 3 half steps. Bright.</li><li>Minor: root + 3 + 4. The lowered (♭) 3rd makes it sad.</li><li>Power chords skip the 3rd, so they\'re neither major nor minor. That\'s why they sound so good with distortion.</li></ul>';}
  box.innerHTML=h;thWire();}
function thWire(){const k=TH.key;const box=$("thBody");
  box.querySelectorAll(".pk").forEach(g=>g.addEventListener("click",()=>{const pc=+g.dataset.pc;TH.sel=pc;thPlay([60+pc]);if(TH.tab==="notes")thRender();}));
  box.querySelectorAll(".gn").forEach(g=>g.addEventListener("click",()=>{const f=+g.dataset.f;TH.sel=(4+f)%12;thPlay([40+f]);if(TH.tab==="notes")thRender();}));
  const on=(id,fn)=>{const e=$(id);if(e)e.addEventListener("click",fn);};
  on("thChrom",()=>{const c=ac();for(let i=0;i<=12;i++){pluck(52+i,c.currentTime+.05+i*.28,.3,.9);setTimeout(()=>{TH.sel=(4+i)%12;if(TH.tab==="notes")thRender();},50+i*280);}});
  on("thFlat",()=>{TH.flats=!TH.flats;thRender();});
  box.querySelectorAll(".cs").forEach(g=>g.addEventListener("click",()=>{TH.key=COF[+g.dataset.i];const c=ac();strumV(voicingOf(NOTES[TH.key]),c.currentTime+.02,.26,1.6);thRender();}));
  box.querySelectorAll(".thc").forEach(b=>b.addEventListener("click",()=>{const v=voicingOf(b.dataset.c);if(v)strumV(v,ac().currentTime+.02,.28,1.8);}));
  on("thI4V",()=>{const ch=keyChords(k);const c=ac();[0,3,4,0].forEach((i,n)=>{const v=voicingOf(ch[i].play);if(v)strumV(v,c.currentTime+.05+n*1.1,.26,1.2);});});
  on("thJam",()=>{S.jam=Object.assign(S.jam||{},{key:k,prog:"i4v"});save();openScreen("s-jam");});
  box.querySelectorAll("#thScaleSeg button").forEach(b=>b.addEventListener("click",()=>{TH.scale=b.dataset.s;thRender();}));
  on("thScalePlay",()=>{const iv=TH.scale==="major"?MAJ:NMIN;const base=48+k;const c=ac();iv.concat(12).forEach((x,i)=>pluck(base+x,c.currentTime+.05+i*.32,.3,.9));});
  on("thScaleOpen",()=>openScale(k,TH.scale==="major"?"Major (Ionian)":"Natural minor (Aeolian)",-1));
  box.querySelectorAll("#thChordSeg .chip").forEach(b=>b.addEventListener("click",()=>{TH.chord=b.dataset.q;thRender();}));
  const cname=()=>NOTES[k]+({maj:"",min:"m","7":"7",maj7:"maj7",m7:"m7","5":"5"})[TH.chord];
  on("thChordPlay",()=>{const v=voicingOf(cname());if(v)strumV(v,ac().currentTime+.02,.28,2);});on("thChordOpen",()=>openChord(cname()));}
function openTheory(tab){TH.tab=tab||TH.tab;TH.sel=-1;openScreen("s-theory");thRender();}
document.querySelectorAll("#thTabs button").forEach(b=>b.addEventListener("click",()=>{TH.tab=b.dataset.t;TH.sel=-1;thRender();}));
onOpen["s-theory"]=()=>thRender();
/* =================== AI Teacher: each person links their own free Gemini key =================== */
const AIF=[
  {id:"tips",n:"Spoken coaching tips",d:"Natural, friendly tips after each run, in plain words.",m:"lite",cost:"Light",lim:60},
  {id:"ask",n:"Ask your teacher",d:"Ask anything about guitar and get a real answer for your level.",m:"lite",cost:"Light",lim:40},
  {id:"coach",n:"Weekly check-in and goal plans",d:"A summary of your week and a plan for what to work on.",m:"lite",cost:"Light",lim:6},
  {id:"ytfind",n:"Find songs on YouTube",d:"Finds the clean studio version on YouTube when you make a tab, so you don't have to search.",m:"flash",cost:"Light",lim:30,search:true},
  {id:"facts",n:"Song facts and smarter search",d:"Looks up key, tuning, capo and version, and searches other names for the song.",m:"flash",cost:"Medium",lim:25,search:true},
  {id:"hand",n:"Hand and posture check",d:"Looks at one photo of your hands and tells you what to fix.",m:"flash",cost:"Medium",lim:10},
  {id:"listen",n:"Listen to me play",d:"Hears a short clip for buzzing, muted strings and uneven strumming.",m:"flash",cost:"Medium",lim:10},
  {id:"tabphoto",n:"Photo of a tab",d:"Turns a picture of a tab or chord sheet into a playable tab.",m:"flash",cost:"Medium",lim:6},
  {id:"labcheck",n:"Lab tab check",d:"Labels song sections, names the chords and adds an easy chords part to lab tabs.",m:"flash",cost:"Heavy",lim:4},
  {id:"sync",n:"Line up tabs with the song",d:"Hears 15 seconds of the song and lines the tab up with what's playing, even when a riff repeats.",m:"flash",cost:"Light",lim:20},
  {id:"chordrec",n:"Chord chart from a recording",d:"Writes out the chords from 40 seconds of a song playing out loud.",m:"flash",cost:"Heavy",lim:5}];
const AIM={lite:"Flash-Lite",flash:"Flash"};
function aiS(){S.ai=S.ai||{};S.ai.f=S.ai.f||{tips:true,ask:true,coach:true,facts:true};if(S.ai.f.ytfind===undefined)S.ai.f.ytfind=true;if(S.ai.f.sync===undefined)S.ai.f.sync=true;S.ai.voice=S.ai.voice||{on:false,name:"am_michael",talk:"normal"};return S.ai;}
const aiLinked=()=>!!(S.ai&&S.ai.key&&S.ai.models);
const aiOn=id=>aiLinked()&&!!aiS().f[id];
function aiUse(id,add){const a=aiS();const d=dkey(new Date());if(!a.use||a.use.d!==d)a.use={d,c:{}};if(add){a.use.c[id]=(a.use.c[id]||0)+1;save();}return a.use.c[id]||0;}
/* pick the newest stable models this key can use (the "latest" names follow Google's updates by themselves) */
function aiPick(names){const ok=names.filter(n=>/gemini/.test(n)&&!/tts|image|live|embed|audio|robot|computer|learnlm|gemma|aqa|vision|thinking/.test(n));
  const ver=n=>{const m=/gemini-(\d+(?:\.\d+)?)/.exec(n);return m?parseFloat(m[1]):0;};const stable=n=>!/preview|exp/.test(n);
  const best=(test,latest)=>{if(ok.includes(latest))return latest;const c=ok.filter(test);c.sort((a,b)=>(stable(b)-stable(a))||(ver(b)-ver(a))||(a.length-b.length));return c[0]||null;};
  const lite=best(n=>/flash-lite/.test(n),"gemini-flash-lite-latest"),flash=best(n=>/flash/.test(n)&&!/lite/.test(n),"gemini-flash-latest");return {lite:lite||flash,flash:flash||lite};}
async function aiLink(key){const msg=$("aiMsg");msg.classList.remove("good");msg.textContent="Checking your key…";
  try{let names=[],tok="";for(let i=0;i<4;i++){const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200"+(tok?"&pageToken="+tok:""),{headers:{"x-goog-api-key":key}});
      if(!r.ok){msg.textContent=r.status===400||r.status===401||r.status===403?"Google didn't accept that key. Copy it again from AI Studio. New keys start with AQ., older ones with AIza.":"Google said "+r.status+". Try again in a minute.";return;}
      const j=await r.json();(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes("generateContent")).forEach(m=>names.push(String(m.name).replace(/^models\//,"")));tok=j.nextPageToken;if(!tok)break;}
    const mods=aiPick(names);if(!mods.flash){msg.textContent="That key works, but no Gemini Flash model is available on it.";return;}
    const a=aiS();a.key=key;a.models=mods;a.linkedAt=Date.now();save();$("aiKey").value="";msg.classList.add("good");msg.textContent="Linked. Using "+mods.lite+" and "+mods.flash+".";aiUI();toast("Gemini linked",1800);}
  catch(e){msg.textContent="Couldn't reach Google. Check your internet and try again.";}}
class AIErr extends Error{constructor(m,k){super(m);this.kind=k;}}
/* one call to Gemini; parts are {text} or {inline_data:{mime_type,data}} */
async function gem(id,parts,o){o=o||{};const F=AIF.find(f=>f.id===id);if(!aiOn(id))throw new AIErr("off","off");if(aiUse(id)>=F.lim)throw new AIErr("You've used today's "+F.n.toLowerCase()+" ("+F.lim+"). It resets tomorrow.","limit");
  const a=aiS();const model=a.models[o.model||F.m]||a.models.flash;const body={contents:(o.history||[]).concat([{role:"user",parts}]),generationConfig:{temperature:o.temp==null?.6:o.temp,maxOutputTokens:o.max||600}};
  if(o.system)body.systemInstruction={parts:[{text:o.system}]};if(o.json&&!F.search)body.generationConfig.responseMimeType="application/json";if(F.search&&o.search!==false)body.tools=[{google_search:{}}];
  /* Google's servers are often briefly overloaded on free keys: retry a couple of times, then try the other model */
  const other=model===a.models.flash?a.models.lite:a.models.flash;const plan=[model,model,other&&other!==model?other:model];let r,lastSt=0;
  for(let k=0;k<plan.length;k++){if(k)await sleep(k===1?1500:4000);const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),o.timeout||45000);
    try{r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+plan[k]+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":a.key},body:JSON.stringify(body),signal:ctl.signal});}
    catch(e){if(k<plan.length-1&&e.name!=="AbortError")continue;throw new AIErr(e.name==="AbortError"?"Gemini took too long. Try again.":"Couldn't reach Gemini. Check your internet.","net");}finally{clearTimeout(tm);}
    lastSt=r.status;if(![500,502,503,504].includes(r.status))break;}
  if(r.status===429)throw new AIErr("Your free Gemini limit is used up for now. It resets soon, usually by tomorrow.","quota");
  if(r.status===400||r.status===401||r.status===403){const t=await r.text().catch(()=>"");if(r.status===401||/API key|API_KEY|permission|credential/i.test(t))throw new AIErr("Gemini didn't accept your key. Link it again in AI Teacher settings.","key");throw new AIErr("Gemini couldn't handle that request.","bad");}
  if(!r.ok)throw new AIErr(r.status===503?"Google's Gemini servers are busy right now (tried 3 times). Try again in a few minutes.":"Gemini had a problem ("+r.status+"). Try again in a minute.","err");
  const j=await r.json();const txt=((j.candidates||[])[0]||{}).content;const out=txt&&txt.parts?txt.parts.map(p=>p.text||"").join("").trim():"";if(!out)throw new AIErr("Gemini didn't answer that one.","empty");aiUse(id,true);aiUI(true);
  if(o.json){const m=out.replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/,"");const s0=m.indexOf("{"),s1=m.lastIndexOf("}");try{return JSON.parse(m.slice(s0,s1+1));}catch(e){throw new AIErr("Gemini's answer came back garbled. Try again.","parse");}}return out;}
function aiCtx(){const ni=nextLessonIdx();const L=ni>=0?LESSONS[ni]:null;const done=LESSONS.filter((_,i)=>S.done[i]).length;
  return "Student profile: "+["Beginner","Intermediate","Advanced"][myLevel()]+" guitarist, "+done+" of "+LESSONS.length+" lessons done"+(L?", next lesson: \""+L.t+"\"":"")+", tuning "+T.tuningName(OPEN)+(S.lefty?", left-handed":"")+", practice streak "+streak()+" days"+(TP.tab&&!TP.tab.builtin?", working on \""+TP.tab.title+"\"":"")+".";}
const AISYS="You are a warm, encouraging, expert guitar teacher inside the Fretwork app. Talk like a real teacher sitting next to the student: plain words, short sentences, no jargon unless you explain it. Be specific and practical. Never mention being an AI model or Gemini. Don't write song lyrics.";
const aiErrMsg=e=>e&&e.kind&&e.kind!=="off"?e.message:"";
/* ---------- settings screen ---------- */
function aiUI(light){const card=$("aiState");if(card)card.textContent=aiLinked()?"Linked · "+AIF.filter(f=>aiS().f[f.id]).length+" features on":"Not linked yet";if(light&&$("s-ai").hidden)return;
  const a=aiS();$("aiLinkBox").hidden=aiLinked();$("aiLinked").hidden=!aiLinked();if(aiLinked())$("aiWho").textContent="Using "+a.models.lite+" (light jobs) and "+a.models.flash+" (photos, audio, web search).";
  const box=$("aiFeat");box.innerHTML="";AIF.forEach(f=>{const on=!!a.f[f.id];const row=document.createElement("button");row.type="button";row.className="aifrow"+(on?" on":"");
    row.innerHTML='<div><b>'+esc(f.n)+'</b><span>'+esc(f.d)+'</span><em>Gemini '+AIM[f.m]+(f.search?' with Google Search':'')+' · '+f.cost+' use · '+aiUse(f.id)+' of '+f.lim+' today</em></div><i class="tog"></i>';
    row.addEventListener("click",()=>{a.f[f.id]=!a.f[f.id];save();aiUI();});box.appendChild(row);});
  const v=a.voice;$("aiVoiceOn").setAttribute("aria-pressed",v.on?"true":"false");$("aiVoiceOn").textContent=v.on?"Voice: on":"Voice: off";voiceList();
  document.querySelectorAll("#aiTalk button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.t===v.talk?"true":"false"));vUI();}
$("aiLinkBtn").addEventListener("click",()=>{const k=$("aiKey").value.trim();if(!k){toast("Paste your key first.",2000);return;}aiLink(k);});
$("aiUnlink").addEventListener("click",()=>{const a=aiS();delete a.key;delete a.models;save();aiUI();toast("Gemini unlinked from this phone",2000);});
$("aiVoiceOn").addEventListener("click",()=>{const v=aiS().voice;v.on=!v.on;save();aiUI();if(v.on)voiceLoad(true);});
const VOICES=[["am_michael","Michael","Warm and friendly"],["am_adam","Adam","Deep and calm"],["am_eric","Eric","Bright and clear"],["am_liam","Liam","Young and easygoing"],["am_onyx","Onyx","Low and smooth"],["am_puck","Puck","Playful and upbeat"]];
let vSample=null;
function voiceList(){const box=$("aiVoices");if(!box)return;const cur=aiS().voice.name||"am_michael";box.innerHTML="";
  VOICES.forEach(([id,n,d])=>{const r=document.createElement("div");r.className="vrow"+(id===cur?" on":"");r.dataset.v=id;
    r.innerHTML='<button class="vplay" aria-label="Play a sample of '+n+'"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></button><div><b>'+n+'</b><span>'+d+'</span></div><i class="vsel">'+(id===cur?CHECK:"")+'</i>';
    r.querySelector(".vplay").addEventListener("click",e=>{e.stopPropagation();voiceSample(id,r);});r.addEventListener("click",()=>{aiS().voice.name=id;save();voiceList();voiceSample(id,box.querySelector('[data-v="'+id+'"]'));});box.appendChild(r);});}
/* a short recorded sample of each voice, so you can hear it before downloading anything */
function voiceSample(id,row){try{if(vSample){vSample.pause();vSample=null;}}catch(e){}document.querySelectorAll(".vrow.playing").forEach(x=>x.classList.remove("playing"));
  const a=new Audio("voices/"+id+".mp3");vSample=a;if(row)row.classList.add("playing");a.onended=a.onerror=()=>{if(row)row.classList.remove("playing");};a.play().catch(()=>{if(row)row.classList.remove("playing");toast("Couldn't play the sample. Check your internet.",2500);});}
document.querySelectorAll("#aiTalk button").forEach(b=>b.addEventListener("click",()=>{aiS().voice.talk=b.dataset.t;save();aiUI();}));
$("aiVoiceTest").addEventListener("click",()=>{voiceSay("Hey, I'm your Fretwork teacher. I'll keep quiet while you play, and chime in when there's something worth saying.",{force:true});});
$("aiVoiceGet").addEventListener("click",()=>voiceLoad(true));
$("aiOpen").addEventListener("click",()=>openScreen("s-ai"));onOpen["s-ai"]=()=>aiUI();
/* =================== the voice: Kokoro, a natural voice that runs on the phone =================== */
const VOICE={tts:null,loading:null,src:null,el:null,q:null,speaking:false,last:0,lastTxt:"",timer:0,fallback:false};
function vUI(){const el=$("aiVoiceState");if(!el)return;el.textContent=VOICE.tts?"Natural voice ready on this phone.":VOICE.loading?"Downloading the voice… (one time, about 90 MB)":S.ai&&S.ai.voiceGot?"Natural voice will load when needed.":"The natural voice is a one-time download of about 90 MB. Until then, the app uses your phone's built-in voice when it can.";
  $("aiVoiceGet").hidden=!!VOICE.tts||!!VOICE.loading;}
function voiceLoad(manual){if(VOICE.tts)return Promise.resolve(VOICE.tts);if(VOICE.loading)return VOICE.loading;
  VOICE.loading=(async()=>{try{const mod=await import("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.0/+esm");const tts=await mod.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX",{dtype:"q8",device:"wasm"});
      VOICE.tts=tts;aiS().voiceGot=1;save();if(manual)toast("Natural voice ready",1800);return tts;}
    catch(e){if(manual)toast("Couldn't download the voice. Check your internet and try again.",3500);return null;}finally{VOICE.loading=null;vUI();}})();vUI();return VOICE.loading;}
const voiceText=t=>String(t||"").replace(/\*\*?|__|`|#+ /g,"").replace(/\s*[•\-]\s+/g,". ").replace(/\s+/g," ").replace(/(\d+)–(\d+)/g,"$1 to $2").replace(/ms\b/g,"milliseconds").replace(/♯/g," sharp").replace(/♭/g," flat").replace(/[⇄→]/g," to ").trim();
/* it only talks when you're not playing: never during a song, the trainers or a jam */
function busyPlaying(){return (typeof TP!=="undefined"&&TP.playing&&TP.mode)||(typeof RT!=="undefined"&&RT.on)||(typeof P!=="undefined"&&P.playing)||(typeof JM!=="undefined"&&JM.on)||(typeof TR!=="undefined"&&!!TR.timer);}
function voiceSay(text,o){o=o||{};const v=aiS().voice;if(!v.on&&!o.force)return;const t=voiceText(text);if(!t)return;
  const talk=v.talk;if(!o.force&&!o.answer){if(talk==="quiet"&&!o.important)return;if(talk!=="chatty"&&o.mood==="good"&&!o.important&&Math.random()<.6)return;
    if(t===VOICE.lastTxt&&Date.now()-VOICE.last<90000)return;if(Date.now()-VOICE.last<(talk==="chatty"?8000:talk==="normal"?20000:45000)&&!o.important)return;}
  VOICE.q={t,at:Date.now(),o};clearInterval(VOICE.timer);VOICE.timer=setInterval(voicePump,300);voicePump();}
function voicePump(){const q=VOICE.q;if(!q){clearInterval(VOICE.timer);return;}if(Date.now()-q.at>25000){VOICE.q=null;return;}if(VOICE.speaking)return;if(busyPlaying()&&!q.o.force)return;
  VOICE.q=null;voiceSpeak(q.t);}
async function voiceSpeak(t){VOICE.speaking=true;VOICE.last=Date.now();VOICE.lastTxt=t;let tts=VOICE.tts;if(!tts&&(S.ai&&S.ai.voiceGot))tts=await voiceLoad(false);
  try{if(tts){const sents=t.match(/[^.!?]+[.!?]*/g)||[t];const c=ac();for(const sn of sents){if(!VOICE.speaking)break;const au=await tts.generate(sn.trim(),{voice:aiS().voice.name||"am_michael"});if(!VOICE.speaking)break;
        const buf=c.createBuffer(1,au.audio.length,au.sampling_rate);buf.copyToChannel(au.audio,0);const s=c.createBufferSource();s.buffer=buf;const g=c.createGain();g.gain.value=.95;s.connect(g);g.connect(c.destination);VOICE.src=s;
        await new Promise(res=>{s.onended=res;s.start();});}}
    else if(window.speechSynthesis&&window.SpeechSynthesisUtterance){await new Promise(res=>{const u=new SpeechSynthesisUtterance(t);const male=speechSynthesis.getVoices().find(x=>/en[-_]US/i.test(x.lang)&&/male|guy|david|alex|daniel|fred|tom/i.test(x.name))||speechSynthesis.getVoices().find(x=>/^en/i.test(x.lang));
        if(male)u.voice=male;u.rate=1.02;u.onend=res;u.onerror=res;speechSynthesis.speak(u);});}}
  catch(e){}VOICE.speaking=false;VOICE.src=null;}
function voiceStop(){VOICE.q=null;if(VOICE.speaking){VOICE.speaking=false;try{VOICE.src&&VOICE.src.stop();}catch(e){}try{window.speechSynthesis&&speechSynthesis.cancel();}catch(e){}}}
/* you start playing → it stops talking */
["tpMiniPlay","hwPlay","rtGo","jmGo","playBtn","tStart"].forEach(id=>{const e=$(id);if(e)e.addEventListener("click",voiceStop,true);});
/* after a run: Gemini turns the numbers into one natural spoken tip */
function aiRunTip(summary,pct){gem("tips",[{text:aiCtx()+"\nSong: "+(TP.tab?TP.tab.title:"")+", level "+DIFF_NAMES[diffLevel()]+", speed "+TP.speed+"x.\nWhat the app measured on that run: "+summary+
  "\nGive ONE coaching tip to say out loud: at most 2 short sentences, specific to this run. If it went great, a short genuine compliment plus what to try next. No lists, no emojis."}],{system:AISYS,max:110,temp:.85,timeout:12000})
  .then(t=>{if(!stack.includes("s-song"))return;$("tpStatus").textContent=t;voiceSay(t,{important:true,mood:pct>=85?"good":"tip"});})
  .catch(e=>{voiceSay(summary,{important:true});});}
/* ---------- Ask your teacher: a chat that knows your level, your lesson and your song ---------- */
const ASK={hist:[],busy:false};
function mdLite(t){const lines=esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").split(/\n+/);let h="",list=null;
  lines.forEach(l=>{const m=/^\s*(?:(\d+)[.)]|[-*•])\s+(.*)$/.exec(l);if(m){const tag=m[1]?"ol":"ul";if(list!==tag){if(list)h+="</"+list+">";h+="<"+tag+">";list=tag;}h+="<li>"+m[2]+"</li>";}else{if(list){h+="</"+list+">";list=null;}if(l.trim())h+="<p>"+l+"</p>";}});
  if(list)h+="</"+list+">";return h;}
function askBubble(who,html,cls){const d=document.createElement("div");d.className="abub "+who+(cls?" "+cls:"");d.innerHTML=html;$("askLog").appendChild(d);d.scrollIntoView({block:"end",behavior:"smooth"});return d;}
function askUI(){const ok=aiOn("ask");$("askNeed").hidden=ok;$("askMain").hidden=!ok;if(ok&&!$("askLog").children.length)askBubble("t","<p>Hey! Ask me anything about guitar: a chord that buzzes, how to practice, what to learn next, how to get a certain sound. I know where you are in the course.</p>");}
function weekStats(){const d=new Date();const days=[];let mins=0;for(let i=6;i>=0;i--){const x=new Date(d);x.setDate(x.getDate()-i);const m=Math.round((S.mins||{})[dkey(x)]||0);mins+=m;days.push(m);}
  const songs=S.tabs.filter(t=>t.runs&&t.runs.length).map(t=>{const r=t.runs.filter(x=>x[0]>Date.now()-7*864e5);return r.length?t.title.split(" · ")[0]+": "+r.length+" runs, best "+Math.max(...r.map(x=>x[1]))+"%, last "+r[r.length-1][1]+"%":"";}).filter(Boolean);
  const chg=Object.entries(S.best).filter(([k])=>!/^strum:/.test(k)).map(([k,v])=>k.replace("-"," ⇄ ")+" "+v);const rh=Object.entries(S.best).filter(([k])=>/^strum:/.test(k)).map(([k,v])=>(STRUMS.find(s=>"strum:"+s.id===k)||{name:k}).name+" "+v+"% on time");
  return "Last 7 days practice minutes (oldest to today): "+days.join(", ")+" (total "+mins+"). Songs: "+(songs.join("; ")||"none played with the mic")+". Best chord changes per minute: "+(chg.join(", ")||"none yet")+". Rhythm bests: "+(rh.join(", ")||"none yet")+".";}
async function askSend(q,o){o=o||{};q=String(q||"").trim();if(!q||ASK.busy)return;$("askIn").value="";askBubble("u","<p>"+esc(o.show||q)+"</p>");const key=q.toLowerCase().replace(/\s+/g," ");
  const a=aiS();a.cache=a.cache||{};const hit=!o.fresh&&a.cache[key]&&Date.now()-a.cache[key][1]<7*864e5;
  if(hit){const ans=a.cache[key][0];askBubble("t",mdLite(ans));ASK.hist.push({role:"user",parts:[{text:q}]},{role:"model",parts:[{text:ans}]});voiceSay(ans,{answer:true});return;}
  ASK.busy=true;const wait=askBubble("t","<p class=\"dots3\"><i></i><i></i><i></i></p>","wait");
  try{const ans=await gem(o.feature||"ask",[{text:(o.extra?o.extra+"\n\n":"")+q}],{system:AISYS+" "+aiCtx()+" Keep answers under 130 words unless the student asks for more detail. Use a short numbered list for steps. You can suggest app tools by name: Rhythm Trainer, Chord Drill, Jam Mode, Music Theory, Song Master levels, Wait mode, Loop section.",history:ASK.hist.slice(-8),max:700,temp:.7});
    wait.remove();askBubble("t",mdLite(ans));ASK.hist.push({role:"user",parts:[{text:q}]},{role:"model",parts:[{text:ans}]});if(!o.fresh){a.cache[key]=[ans,Date.now()];const ks=Object.keys(a.cache);if(ks.length>80)delete a.cache[ks[0]];save();}voiceSay(ans,{answer:true});}
  catch(e){wait.remove();askBubble("t","<p>"+esc(aiErrMsg(e)||"Turn on Ask your teacher in AI Teacher settings.")+"</p>","err");}ASK.busy=false;}
function askWeekly(){if(!aiOn("coach")){toast("Turn on Weekly check-in in AI Teacher settings.",3000);openScreen("s-ai");return;}openScreen("s-ask");
  askSend("Give me my weekly check-in: what went well, what to focus on next week, and a simple plan for next week's practice.",{feature:"coach",fresh:true,extra:weekStats(),show:"How did my week go?"});}
$("askGo").addEventListener("click",()=>askSend($("askIn").value));$("askIn").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();askSend($("askIn").value);}});
document.querySelectorAll("#askSug button").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.w){askWeekly();return;}if(b.dataset.g){$("askIn").value=b.dataset.g;$("askIn").focus();return;}askSend(b.textContent);}));
$("askNeedGo").addEventListener("click",()=>openScreen("s-ai"));onOpen["s-ask"]=()=>askUI();onClose["s-ask"]=()=>voiceStop();
$("tpAsk").addEventListener("click",()=>openScreen("s-ask"));$("weekBtn").addEventListener("click",askWeekly);
/* ---------- photos and short recordings for Gemini (small, so they barely use your allowance) ---------- */
function pickImage(){return new Promise(res=>{const i=document.createElement("input");i.type="file";i.accept="image/*";i.setAttribute("capture","environment");i.style.display="none";document.body.appendChild(i);
  i.addEventListener("change",()=>{const f=i.files&&i.files[0];i.remove();res(f||null);});i.click();setTimeout(()=>{if(document.body.contains(i)&&!i.files.length){}},60000);});}
async function imgPart(file,max){const url=URL.createObjectURL(file);try{const img=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=url;});
    const sc=Math.min(1,(max||1024)/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    return {inline_data:{mime_type:"image/jpeg",data:c.toDataURL("image/jpeg",.82).split(",")[1]}};}finally{URL.revokeObjectURL(url);}}
async function recordClip(sec,tick){if(!(await needMic()))return null;const types=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus","audio/webm"];const mt=types.find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||"";
  const rec=new MediaRecorder(Mic.stream,mt?{mimeType:mt}:undefined);const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};const done=new Promise(r=>rec.onstop=r);rec.start(500);
  for(let k=sec;k>0;k--){if(tick)tick(k);await sleep(1000);}rec.stop();await done;return new Blob(chunks,{type:rec.mimeType||mt||"audio/webm"});}
/* Gemini takes WAV: squeeze the clip to 16 kHz mono so it stays small */
async function wavPart(blob,maxSec){const buf=await blob.arrayBuffer();const au=await ac().decodeAudioData(buf.slice(0));const sr=16000;const len=Math.min(au.duration,maxSec||45);
  const off=new OfflineAudioContext(1,Math.ceil(len*sr),sr);const s=off.createBufferSource();s.buffer=au;s.connect(off.destination);s.start(0);const r=await off.startRendering();const d=r.getChannelData(0);
  let pk=0;for(let i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]));const g=pk>0?.9/pk:1;const out=new DataView(new ArrayBuffer(44+d.length*2));const w=(o,str)=>{for(let i=0;i<str.length;i++)out.setUint8(o+i,str.charCodeAt(i));};
  w(0,"RIFF");out.setUint32(4,36+d.length*2,true);w(8,"WAVE");w(12,"fmt ");out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true);out.setUint32(24,sr,true);out.setUint32(28,sr*2,true);out.setUint16(32,2,true);out.setUint16(34,16,true);w(36,"data");out.setUint32(40,d.length*2,true);
  for(let i=0;i<d.length;i++)out.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]*g))*32767,true);
  const bytes=new Uint8Array(out.buffer);let bin="";for(let i=0;i<bytes.length;i+=32768)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));return {inline_data:{mime_type:"audio/wav",data:btoa(bin)}};}
function aiNeed(id){if(aiOn(id))return true;const F=AIF.find(f=>f.id===id);toast(aiLinked()?"Turn on "+F.n+" in AI Teacher settings.":"Link your free Gemini key in AI Teacher settings first.",3500);openScreen("s-ai");return false;}
function aiSay(statusId,text,mood){const el=$(statusId);if(el){el.textContent=text;el.classList.toggle("good",mood==="good");}voiceSay(text,{answer:true});}
/* hand and posture check */
async function handCheck(where){if(!aiNeed("hand"))return;const st=where==="chord"?"chStatus":"tpStatus";const f=await pickImage();if(!f)return;$(st).textContent="Looking at your hand…";
  let ctx="";if(where==="chord"&&CH.p){const vs=T.voicings(CH.p,OPEN);const v=vs[CH.vi]||vs[0];ctx="They are trying to play "+CH.p.name+". The shape: "+[...$("chFingers").children].map(x=>x.textContent).join("; ")+".";}
  else if(TP.tab)ctx="They are working on the song \""+TP.tab.title+"\".";
  try{const t=await gem("hand",[{text:aiCtx()+" "+ctx+(S.lefty?" The student is left-handed.":"")+"\nThis photo shows the student's hands on the guitar. Check the fretting hand (finger placement relative to the frets, arched fingers, thumb position, wrist angle) and, if visible, posture and picking hand. Say the single most important thing to fix and how, then one thing they're doing well. Max 3 short sentences, spoken style. If the photo doesn't show hands on a guitar clearly, say what to change about the photo."},await imgPart(f,1024)],{system:AISYS,max:200,temp:.5});
    aiSay(st,t);}catch(e){$(st).textContent=aiErrMsg(e)||"Couldn't check that photo.";}}
/* listen to me play */
async function listenCheck(where){if(!aiNeed("listen"))return;const st=where==="chord"?"chStatus":"tpStatus";const sec=where==="chord"?6:12;
  if(where!=="chord"&&TP.playing&&!REC.on)tpPause();
  const blob=await recordClip(sec,k=>{$(st).textContent=(where==="chord"?"Strum "+(CH.p?CH.p.name:"the chord")+" now… ":"Play now… ")+k;});if(!blob)return;$(st).textContent="Listening back…";
  let ctx="";if(where==="chord"&&CH.p)ctx="They are strumming "+CH.p.name+" ("+T.chordPcs(CH.p).map(x=>NOTES[x%12]).join(" ")+") over and over.";
  else if(TP.tab&&TP.parsed){const ev=TP.parsed.events;const i=Math.max(0,idxAt(TP.pos));const near=ev.slice(i,i+16).map(e=>e.notes.map(n=>strShort(n.s,TP.tun)+n.fret).join("+")).join(" ");ctx="They are playing part of \""+TP.tab.title+"\" in "+T.tuningName(TP.tun)+". The notes around here (string+fret): "+near+".";}
  try{const t=await gem("listen",[{text:aiCtx()+" "+ctx+"\nThis is a short recording of the student playing (there may be some background sound). Listen for buzzing, muted or dead strings, uneven strumming or timing, notes that don't ring, and pick noise. Say the one most important thing to fix and exactly how, then one thing that sounded good. Max 3 short sentences, spoken style. If you can't hear guitar clearly, say so and suggest holding the phone closer."},await wavPart(blob,sec+1)],{system:AISYS,max:200,temp:.5});
    aiSay(st,t);}catch(e){$(st).textContent=aiErrMsg(e)||"Couldn't check that recording.";}}
/* photo of a tab or chord sheet */
async function tabPhoto(){if(!aiNeed("tabphoto"))return;const f=await pickImage();if(!f)return;const msg=$("impMsg");msg.classList.remove("good");msg.textContent="Reading the tab from your photo…";
  try{const j=await gem("tabphoto",[{text:"This is a photo of a guitar tab or chord sheet. Transcribe it. Reply with ONLY JSON: {\"title\":\"song title if shown, else empty\",\"artist\":\"if shown\",\"tab\":\"the tablature as plain text, six lines per system starting e| B| G| D| A| E|, keep the spacing so notes line up, blank line between systems\",\"chords\":\"if it's a chord sheet: the chord names in order, one line per bar like | G | C | D | G |, no lyrics\"}. Never include lyrics."},await imgPart(f,1600)],{json:true,max:2500,temp:.1,timeout:60000});
    const text=[j.tab,j.chords].filter(x=>x&&String(x).trim()).join("\n\n");if(!text){msg.textContent="Couldn't find a tab in that photo. Try a flatter, closer shot with good light.";return;}
    $("impTitle").value=[j.title,j.artist].filter(Boolean).join(" · ")||"Tab from a photo";$("impText").value=text;if(!doImport())msg.textContent+=" You can fix the text in the box and tap Add pasted tab.";}
  catch(e){msg.textContent=aiErrMsg(e)||"Couldn't read that photo.";}}
$("chHand").addEventListener("click",()=>handCheck("chord"));$("chListen").addEventListener("click",()=>listenCheck("chord"));
$("tpHand").addEventListener("click",()=>handCheck("song"));$("tpListen").addEventListener("click",()=>listenCheck("song"));$("tabPhoto").addEventListener("click",tabPhoto);
/* ---------- Gemini on recordings: chord charts and lab tab checks ---------- */
const b64u8=u8=>{let bin="";for(let i=0;i<u8.length;i+=32768)bin+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(bin);};
const CHORDJSON='{"key":"like E minor","bpm":120,"tuning":"Standard or the tuning you hear","sections":[{"name":"Intro, Verse, Chorus, Bridge, Solo or Outro","start":0.0}],"chords":[{"start":0.0,"end":2.0,"chord":"Em"}]}';
function aiSegs(j,offset){return (j.chords||[]).map(c=>({name:String(c.chord||"").replace(/\s+/g,"").replace(/maj$/,""),t0:(+c.start||0)+(offset||0),t1:(+c.end||0)+(offset||0)})).filter(s=>s.name&&s.name!=="N"&&s.name!=="N.C."&&s.t1>s.t0+.25&&T.parseChord(s.name));}
/* chord chart from 40 seconds of a song playing out loud */
async function aiChordChart(t){if(!aiNeed("chordrec"))return;await recPoll().catch(()=>{});const useRec=REC.src!==""&&REC.playing;const start=useRec?recPos():0;CC.on=true;ccUI();
  const blob=await recordClip(40,k=>{const el=$("ccLive");if(el){el.hidden=false;el.textContent="Recording for Gemini… "+k+" s (play the song out loud)";}});CC.on=false;ccUI();if(!blob)return;
  toast("Working out the chords…",3000);
  try{const j=await gem("chordrec",[{text:"This is about 40 seconds of a song playing in a room, recorded on a phone. Work out the chord progression a guitarist would play. Times are seconds from the start of this clip. Reply with ONLY JSON like "+CHORDJSON+". Use simple chord names (G, Em, C, D7, F#m). No lyrics."},await wavPart(blob,41)],{json:true,max:2000,temp:.2,timeout:60000});
    const segs=aiSegs(j,start);if(segs.length<2){toast("Couldn't hear clear chords. Turn the music up and try again.",4000);return;}chordTabFrom(segs,t||CC.meta||{},useRec,j);}
  catch(e){toast(aiErrMsg(e)||"Couldn't make the chart.",4000);}}
/* make a playable chord tab from chord times (shared by the mic chart and Gemini) */
function chordTabFrom(segs,m,useRec,extra){const bpm=120,bps=bpm/60,ev=[];segs.forEach(sg=>{const v=voicingOf(sg.name);if(!v)return;const row=[];v.f.forEach((f,i)=>{if(f>=0)row.push(i,f);});if(!row.length)return;
    for(let t=sg.t0;t<sg.t1-.2;t+=1){ev.push([Math.round(t*bps*1000)/1000,Math.min(2,(sg.t1-t)*bps)].concat(row));}});
  if(!ev.length){toast("Couldn't turn those chords into shapes.",3000);return;}const total=Math.ceil(ev[ev.length-1][0]+4);const bars=[];for(let b=0;b<total;b+=4)bars.push(b);
  const secs=extra&&extra.sections?extra.sections.map(s=>({beat:Math.max(0,(+s.start||0)*bps),name:String(s.name||"")})).filter(s=>s.name):undefined;
  const title=npClean(m.title||"My recording")+" (chords)";const tr={name:"Chords",tuning:OPEN.slice(),capo:0,ev,bpm,bpb:4,total,bars};if(secs&&secs.length)tr.secs=secs;
  const gp={title,artist:npMainArtist(m.artist||""),album:m.album||"",tracks:[tr]};
  const id="c"+Date.now();S.tabs.push({id,title:title+(gp.artist?" · "+gp.artist:""),kind:"gp",gp,ti:0,syncKey:m.title?songKey(m.title,m.artist):"",syncOff:useRec?0:undefined});save();renderSongLists();toast("Chord chart saved: "+segs.length+" chord changes",2500);openSong(id);}
/* lab tab check: sections, chord names and an easy chords part, from the isolated guitar */
function ptsBeat(P,sec,bpm){const s=60/(bpm||120);if(!P||!P.length)return sec/s;if(P.length===1)return P[0][1]+(sec-P[0][0])/s;let i=0;while(i<P.length-2&&sec>P[i+1][0])i++;const [t0,b0]=P[i],[t1,b1]=P[i+1];return b0+(sec-t0)*(b1-b0)/Math.max(.05,t1-t0);}
async function labAiCheck(t,gtr){if(!aiOn("labcheck")||!t||!t.gp||!gtr)return;if(gtr.length>14*1048576){toast("That recording is too long for the Gemini check.",3000);return;}toast("Gemini is checking the tab: sections and chords…",3500);
  try{const j=await gem("labcheck",[{text:"This is the isolated guitar track of a song (it may have a little bleed from other instruments). Times are seconds from the start of this audio. Label the song sections and work out the chord a rhythm guitarist would play for each part. Reply with ONLY JSON like "+CHORDJSON+". No lyrics."},{inline_data:{mime_type:"audio/mp3",data:b64u8(gtr)}}],{json:true,max:4000,temp:.2,timeout:90000});
    const tr0=t.gp.tracks[0];const P=t.syncPts;const bpm=tr0.bpm||120;const secs=(j.sections||[]).map(s=>({beat:Math.max(0,ptsBeat(P,+s.start||0,bpm)),name:String(s.name||"")})).filter(s=>s.name).sort((a,b)=>a.beat-b.beat);
    if(secs.length)t.gp.tracks.forEach(tr=>tr.secs=secs);
    const segs=aiSegs(j,0);const ev=[];segs.forEach(sg=>{const v=voicingOf(sg.name);if(!v)return;const row=[];v.f.forEach((f,i)=>{if(f>=0)row.push(i,f);});const b0=ptsBeat(P,sg.t0,bpm),b1=ptsBeat(P,sg.t1,bpm);
      for(let b=Math.ceil(b0*2)/2;b<b1-.25;b+=2)ev.push([Math.round(b*1000)/1000,Math.min(2,b1-b)].concat(row));});
    if(ev.length>=4&&!t.gp.tracks.some(x=>x.name==="Easy chords"))t.gp.tracks.push({name:"Easy chords",tuning:STD.slice(),capo:0,ev,bpm:tr0.bpm,bpb:tr0.bpb||4,total:Math.max(tr0.total,Math.ceil(ev[ev.length-1][0]+4)),bars:tr0.bars});
    if(j.tuning&&!/^standard/i.test(j.tuning))t.aiTuning=String(j.tuning);save();
    if(TP.tab&&TP.tab.id===t.id)selectTab(t.id);toast((secs.length?"Added "+secs.length+" section labels":"Checked")+(ev.length>=4?" and an Easy chords part (pick it in ••• → Track)":"")+".",5000);}
  catch(e){toast(aiErrMsg(e)||"The Gemini check didn't work this time.",4000);}}
/* ---------- YouTube: search it from Song Master, play it on a screen in the venue, and the tab follows the video's exact time ----------
   The player is YouTube's own embedded player: always fully visible and never covered (YouTube's rules), at least 200 x 200. */
const YT2={api:null,ready:false,player:null,vid:null,title:"",ch:"",lastT:-1};
const ytKey=()=>S.yt&&S.yt.key||"";
const ytReady=()=>!!(YT2.player&&YT2.ready&&YT2.vid);
/* in the Android app the video plays in the YouTube app itself: your account, so YouTube Premium means no ads and it keeps playing in the background */
const ytAppMode=()=>!!(window.FretworkNative&&window.FretworkNative.ytApp&&TP.tab&&TP.tab.yt);
const ytSameVideo=(title,v)=>{const a=squash(npClean(title||"")),b=squash(npClean(v&&v.title||""));return !!a&&!!b&&(a===b||a.includes(b)||b.includes(a));};
function ytAppPoll(){let r="";try{r=window.FretworkNative.nowPlaying();}catch(e){}if(!r||r==="perm"){REC.src="";return false;}let o;try{o=JSON.parse(r);}catch(e){return false;}
  if(!/youtube/i.test(o.app||"")||!ytSameVideo(o.title,TP.tab.yt))return false;
  recSet(o.pos||0,!!o.playing);REC.dur=(o.dur||0)/1000||TP.tab.yt.dur||0;REC.key="yt:"+TP.tab.yt.id;REC.title=o.title||"";REC.artist=o.artist||"";REC.src="YouTube";return true;}
const unent=x=>{const t=document.createElement("textarea");t.innerHTML=String(x||"");return t.value;};
async function ytApi(path,params){if(!ytKey())throw new Error("Link a YouTube key in Profile first.");const u="https://www.googleapis.com/youtube/v3/"+path+"?"+new URLSearchParams(Object.assign({key:ytKey()},params));
  let r;try{r=await fetch(u);}catch(e){throw new Error("Couldn't reach YouTube. Check your internet.");}const j=await r.json().catch(()=>({}));
  if(!r.ok){const why=(((j.error||{}).errors||[])[0]||{}).reason||"";throw new Error(/quota/i.test(why)?"You've used today's 100 YouTube searches. They reset tomorrow.":r.status===400||r.status===403?"YouTube didn't accept the key. Check it in Profile.":"YouTube said "+r.status+". Try again in a minute.");}return j;}
const isoDur=v=>{const m=/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(v||"")||[];return (+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0);};
async function ytSearch(q){const j=await ytApi("search",{part:"snippet",type:"video",videoEmbeddable:"true",maxResults:"12",q});const ids=(j.items||[]).map(i=>i.id&&i.id.videoId).filter(Boolean);if(!ids.length)return[];
  const d=await ytApi("videos",{part:"contentDetails,status,snippet",id:ids.join(",")});
  const out=(d.items||[]).filter(v=>!v.status||v.status.embeddable!==false).map(v=>({id:v.id,title:unent(v.snippet.title),ch:unent(v.snippet.channelTitle),dur:isoDur(v.contentDetails&&v.contentDetails.duration),img:((v.snippet.thumbnails||{}).medium||(v.snippet.thumbnails||{}).default||{}).url||""}));
  /* the album version first: official audio ("Artist - Topic"), then official uploads; covers, lessons and live takes last */
  const sc=v=>(/ - Topic$/.test(v.ch)?4:0)+(/official (audio|video)|remaster|audio/i.test(v.title)?1:0)-(/\b(live|cover|lesson|tutorial|karaoke|reaction|how to play|guitar|bass|drum|slowed|sped up|8d|instrumental)\b/i.test(v.title)?3:0);
  return out.sort((a,b)=>sc(b)-sc(a));}
function ytLoadApi(){if(YT2.api)return YT2.api;YT2.api=new Promise(res=>{if(window.YT&&window.YT.Player){res();return;}const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{if(prev)try{prev();}catch(e){}res();};
  const sc=document.createElement("script");sc.src="https://www.youtube.com/iframe_api";sc.onerror=()=>{YT2.api=null;toast("Couldn't load YouTube. Check your internet.",3500);};document.head.appendChild(sc);});return YT2.api;}
/* read the player's time; between its updates the clock keeps counting so the notes glide */
function ytSample(){const P=YT2.player;if(!P||!YT2.ready)return;let t=0,st=-1,dur=0;try{t=P.getCurrentTime()||0;st=P.getPlayerState();dur=P.getDuration()||0;}catch(e){return;}
  const playing=st===1;REC.dur=dur;REC.key="yt:"+YT2.vid;REC.title=YT2.title;REC.artist=YT2.ch;REC.src="the video";if(t!==YT2.lastT||playing!==REC.playing){YT2.lastT=t;recSet(t*1000,playing);}}
async function ytOpen(v){const t=TP.tab;if(!t||!v)return;if(t.yt&&t.yt.id!==v.id){delete t.syncPts;delete t.syncOff;delete t.syncAuto;delete t.syncGem;}
  t.yt={id:v.id,title:v.title,ch:v.ch,dur:v.dur};if(S.tabs.includes(t))save();$("ytSearchBox").hidden=true;
  if(ytAppMode()){ytAppOpen(0);spBarTick();return;}await ytShow(t);}
function ytAppOpen(ms){const v=TP.tab&&TP.tab.yt;if(!v)return;try{window.FretworkNative.ytApp(v.id,ms||0);}catch(e){}
  toast("Opening it in YouTube. Once it plays, Fretwork comes back by itself and the tab follows. If it doesn't, just swipe back.",5000);}
/* put the tab's video on the stage (or take it away) */
async function ytShow(t){const v=t&&t.yt;const stage=$("ytStage");if(v&&window.FretworkNative&&window.FretworkNative.ytApp){stage.hidden=true;spBarTick();return;}if(!v){if(YT2.player){try{YT2.player.stopVideo();}catch(e){}}stage.hidden=true;YT2.vid=null;if(REC.on&&!REC.audio)recStop();spBarTick();HW.w=0;return;}
  YT2.title=v.title;YT2.ch=v.ch;stage.hidden=false;HW.w=0;
  if(YT2.player&&YT2.ready){if(YT2.vid!==v.id){YT2.vid=v.id;YT2.lastT=-1;try{YT2.player.cueVideoById(v.id);}catch(e){}}spBarTick();return;}
  YT2.vid=v.id;await ytLoadApi();if(YT2.player){spBarTick();return;}
  YT2.player=new window.YT.Player("ytPlayer",{videoId:v.id,width:"100%",height:"100%",playerVars:{playsinline:1,rel:0,modestbranding:1,origin:location.origin},
    events:{onReady:()=>{YT2.ready=true;spBarTick();},
      onStateChange:e=>{/* the tab follows the video by itself as soon as it plays */if(e.data===1&&!REC.on&&TP.tab&&TP.tab.yt){recToggle();}ytSample();spBarTick();},
      onError:e=>{const c=e&&e.data;toast(c===101||c===150||c===153?"This video can't play inside apps. Pick another one.":"YouTube couldn't play that video. Pick another one.",4500);$("ytSearchBox").hidden=false;}}});}
async function ytDoSearch(){const q=$("ytQ").value.trim();if(!q)return;const box=$("ytResults");box.innerHTML='<div class="small muted">Searching YouTube…</div>';
  try{const list=await ytSearch(q);box.innerHTML="";if(!list.length){box.innerHTML='<div class="small muted">Nothing that can play inside apps. Try other words.</div>';return;}
    list.forEach(v=>{const b=document.createElement("button");b.type="button";b.className="ytres";b.innerHTML=(v.img?'<img alt="" src="'+esc(v.img)+'">':'<span></span>')+'<span><b>'+esc(v.title)+'</b><span class="tiny muted">'+esc(v.ch)+(v.dur?" · "+fmtDur(v.dur):"")+'</span></span>';
      b.addEventListener("click",()=>ytOpen(v));box.appendChild(b);});}
  catch(e){box.innerHTML='<div class="small" style="color:#FF8A80">'+esc(e.message||e)+'</div>';}}
function ytSearchOpen(){const box=$("ytSearchBox");if(!ytKey()){toast("Link a free YouTube key in Profile first.",3000);openProfileCard("ytCard");return;}
  box.hidden=!box.hidden;if(!box.hidden){const m=artMeta();const q=$("ytQ");if(!q.value)q.value=[m.title,m.artist].filter(Boolean).join(" ")||String(TP.tab&&TP.tab.title||"").replace(" · "," ");if(!$("ytResults").children.length)ytDoSearch();q.focus();}}
function openProfileCard(id){try{show("me");}catch(e){}setTimeout(()=>{const c=$(id);if(c){c.scrollIntoView({behavior:"smooth",block:"center"});c.classList.add("flash");setTimeout(()=>c.classList.remove("flash"),1600);}},400);}
const SPB={timer:0,auto:{}};
function spBarStart(){clearInterval(SPB.timer);SPB.timer=setInterval(spBarTick,1000);if(TP.tab)ytShow(TP.tab);spBarTick();}
function spBarStop(){clearInterval(SPB.timer);SPB.timer=0;}
/* the YouTube bar is the one set of controls while a video is picked; the small play pill only appears without it */
function spBarTick(){if($("s-song").hidden){spBarStop();return;}const t=TP.tab,v=t&&t.yt,has=!!v&&!REC.audio;
  $("ytBtns").hidden=!has;$("tpPill").hidden=has;$("ytFind").textContent=v?"Change":"Search";
  if(REC.audio){$("spT").textContent="Playing the lab recording";$("spA").textContent="Use the Your recording buttons below";return;}
  if(!v){$("spT").textContent="Play the song from YouTube";$("spA").textContent=ytKey()?"Search for it and the tab follows the video":"Link a free YouTube key in Profile to start";$("spGem").hidden=true;return;}
  if(ytAppMode()){const ok=REC.on||ytAppPoll();if(!REC.on&&ok&&REC.playing)recToggle();}
  else if(ytReady())ytSample();$("spT").textContent=v.title;$("spA").textContent=(v.ch||"")+" · "+(fmtDur(Math.max(0,(ytReady()||(ytAppMode()&&REC.src==="YouTube"))?recPos():0))||"0:00")+(v.dur?" / "+fmtDur(v.dur):"")+(REC.on?" · following":"");
  if(ytAppMode()&&!REC.on&&!REC.playing)$("spA").textContent=(v.ch||"")+" · tap play to open it in YouTube";
  $("spPP").innerHTML=REC.playing?'<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>';$("spPP").setAttribute("aria-label",REC.playing?"Pause":"Play");
  $("spGem").hidden=!(REC.on&&aiOn("sync"));}
$("spPP").addEventListener("click",async()=>{if(ytAppMode()){if(!ytAppPoll()){ytAppOpen(0);return;}recCmd(REC.playing?"pause":"play");if(!REC.on&&!REC.playing)setTimeout(()=>{if(!REC.on)recToggle();},600);setTimeout(spBarTick,400);return;}
  if(!ytReady()){toast("The video is still loading.",1500);return;}ytSample();if(REC.playing)recCmd("pause");else{if(!REC.on)await recToggle();recCmd("play");}setTimeout(spBarTick,300);});
$("spBack").addEventListener("click",()=>{recCmd("seek",0);toast("Back to the start",1000);setTimeout(spBarTick,300);});
$("spRew").addEventListener("click",()=>{recCmd("seek",Math.max(0,(recPos()-10)*1000));setTimeout(spBarTick,300);});
$("spFwd").addEventListener("click",()=>{recCmd("seek",(recPos()+10)*1000);setTimeout(spBarTick,300);});
$("ytFind").addEventListener("click",ytSearchOpen);$("ytGo").addEventListener("click",ytDoSearch);$("ytQ").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();ytDoSearch();}});
/* Profile: link a free YouTube key */
function ytUI(){const on=!!ytKey();$("ytState").textContent=on?"Linked":"Not linked yet";$("ytLinkBox").hidden=on;$("ytOn").hidden=!on;}
$("ytLink").addEventListener("click",async()=>{const k=$("ytKeyIn").value.trim();const msg=$("ytMsg");msg.classList.remove("good");if(!/^AIza[0-9A-Za-z_\-]{30,}$/.test(k)){msg.textContent="That doesn't look like a YouTube key. It starts with AIza.";return;}
  msg.textContent="Checking your key…";const keep=S.yt;S.yt={key:k};try{await ytApi("videos",{part:"id",id:"jNQXAC9IVRw"});$("ytKeyIn").value="";save();msg.classList.add("good");msg.textContent="Linked.";ytUI();toast("YouTube linked",1800);}
  catch(e){S.yt=keep;msg.textContent=/didn't accept/.test(e.message)?"YouTube didn't accept that key. Make sure YouTube Data API v3 is turned on for it, then copy it again.":e.message;}});
$("ytUnlink").addEventListener("click",()=>{S.yt=null;save();ytUI();toast("YouTube unlinked",1500);});ytUI();
/* ---------- Sync with Gemini: it hears a bit of the song and says where in the tab we are ----------
   Gemini gives the rough spot (lyrics first, then the riff and section), then the chroma matcher
   tightens it within a couple of seconds, so a repeated riff can't fool it. */
const sec1=t=>(Math.round(t*10)/10)+"s";
function gsTimeline(){const s=spb(),ev=TP.parsed.events,out={secs:[],lyr:[],notes:[]};
  (TP.secs||[]).forEach(x=>out.secs.push(sec1(x.beat*s)+" "+x.name));
  if(TP.lyr&&TP.lyr.length){if(!HW.lyrLines||!HW.lyrLines.length)hwLyrPrep();(HW.lyrLines||[]).forEach(ln=>{let t="";for(let i=ln.a;i<=ln.b;i++){const k=TP.lyr[i];t+=(t&&!(TP.lyr[i-1]&&TP.lyr[i-1].j)?" ":"")+String(k.t||"").trim();}
    t=t.replace(/\s+/g," ").trim();if(t)out.lyr.push({t:TP.lyr[ln.a].beat*s,text:t});});}
  const bars=TP.barBeats&&TP.barBeats.length?TP.barBeats:Array.from({length:Math.ceil(TP.rh.total/(TP.rh.bpb||4))},(_,i)=>i*(TP.rh.bpb||4));
  for(let i=0;i<bars.length;i+=2){const b0=bars[i],b1=bars[i+2]!=null?bars[i+2]:TP.rh.total;const names=[];
    ev.forEach(e=>{if(e.beat<b0||e.beat>=b1||!e.notes.length)return;const lo=e.notes.reduce((a,n)=>n.m<a.m?n:a,e.notes[0]);const nm=NOTES[((lo.m%12)+12)%12]+(e.notes.length>=3?"(chord)":"");if(names[names.length-1]!==nm)names.push(nm);});
    if(names.length)out.notes.push(sec1(b0*s)+" "+names.slice(0,10).join(" "));}
  return out;}
const gsWords=x=>String(x||"").toLowerCase().replace(/[^a-z0-9' ]/g," ").split(/\s+/).filter(w=>w.length>1);
function gsMatchLine(words,lines){const hw=gsWords(words).slice(0,6);if(hw.length<2)return [];const res=[];
  lines.forEach(L=>{const lw=gsWords(L.text);let hit=0;hw.forEach((w,i)=>{if(lw.slice(Math.max(0,i-2),i+4).includes(w))hit++;});if(hit/hw.length>=.6)res.push(L);});return res;}
async function gemSync(){if(!TP.tab||!TP.parsed||!TP.parsed.events.length)return;if(!aiNeed("sync"))return;
  if(!REC.on){await recToggle();if(!REC.on)return;}
  await recPoll().catch(()=>{});if(!REC.playing){toast("Play the video out loud (not on headphones), then tap again.",4000);return;}
  if(GS.busy)return;GS.busy=true;const btns=[$("spGem"),$("tpRecGem")];btns.forEach(b=>b&&b.classList.add("busy"));const tb=$("tpRecGem");
  const frames=[];const sub=fr=>{if(fr.rms<GATE*1.2)return;frames.push(chromaFrame(fr));};
  try{const SEC=15;const clipStart=recPos();
    const recP=recordClip(SEC,k=>{if(tb)tb.textContent="Listening… "+k;if(k===SEC)toast("Listening to the song for 15 seconds…",2500);});Mic.subs.add(sub);
    const blob=await recP;Mic.subs.delete(sub);if(!blob)return;if(tb)tb.textContent="Asking Gemini…";
    const tl=gsTimeline(),s=spb(),tabDur=TP.rh.total*s,m=artMeta();
    const prompt="You are lining up a guitar tab with a recording of \""+(m.title||TP.tab.title)+"\""+(m.artist?" by "+m.artist:"")+". The audio is "+SEC+" seconds recorded through a phone mic while the song played out loud (expect room noise).\n"+
      "TAB TIMELINE, in seconds from the start of the tab:\n"+(tl.secs.length?"Sections: "+tl.secs.join("; ")+"\n":"")+
      (tl.lyr.length?"Sung lines from the tab file:\n"+tl.lyr.map(l=>sec1(l.t)+" "+l.text).join("\n")+"\n":"")+
      "Guitar notes, two bars per line (lowest note of each hit):\n"+tl.notes.join("\n")+"\n"+
      "The tab is "+fmtDur(tabDur)+" long and the track is "+(REC.dur?fmtDur(REC.dur):"unknown")+"; the track was at "+sec1(clipStart)+" when the clip started, but the tab may be shifted from the track by up to a minute.\n"+
      "1) List the sung words you hear, with the second in the clip where each line starts (just the first few words of each line).\n"+
      "2) Work out the moment in the TAB TIMELINE that matches the START of the clip. Use the lyrics first if any are sung, then the riff, section and note pattern. Riffs repeat, so use everything to pick the right repeat.\n"+
      "Reply with ONLY JSON: {\"tab_time_at_clip_start\": seconds or null, \"confidence\": 0 to 1, \"heard\": [{\"t\": seconds into clip, \"words\": \"first few words\"}], \"where\": \"short description, like second verse or main riff\"}";
    const j=await gem("sync",[{text:prompt},await wavPart(blob,SEC+1)],{json:true,max:3000,temp:.1,timeout:60000,system:"You line up guitar tabs with recordings. Be precise about times. Never write out full song lyrics; a few words per line is enough."});
    /* sung lines are the most precise anchor: every match gives an estimate of where the clip started in the tab */
    let est=Number.isFinite(+j.tab_time_at_clip_start)?+j.tab_time_at_clip_start:null;const conf=+j.confidence||0;const ests=[];
    (j.heard||[]).forEach(h=>{const cands=gsMatchLine(h.words,tl.lyr);if(!cands.length||!Number.isFinite(+h.t))return;
      const pick=cands.map(L=>L.t-+h.t).sort((a,b)=>Math.abs(a-(est??clipStart))-Math.abs(b-(est??clipStart)))[0];if(est==null||Math.abs(pick-est)<25)ests.push(pick);});
    let T0=null,how="";if(ests.length){ests.sort((a,b)=>a-b);T0=ests[ests.length>>1];how="lyrics";}else if(est!=null&&conf>=.35){T0=est;how=j.where||"the riff";}
    if(T0==null){toast("Gemini couldn't tell where we are. Turn the song up, or try during a part with singing.",4500);return;}
    /* tighten it with the notes the mic heard, only a couple of seconds either way */
    const base=t=>(T0+(t-clipStart))/s;let d=0;if(frames.length>=30){const r=recSearch(frames,-2.5,2.5,base);if(r.n>10&&r.best-r.mean>=.06)d=r.d;}
    const tm=(frames.length?(frames[0].t+frames[frames.length-1].t)/2:clipStart+SEC/2),b=(T0+(tm-d-clipStart))/s;
    const tot=TP.rh.total,r=REC.dur?REC.dur/tabDur:0;
    if(TP.tab.syncAuto||!recPts().length){const P=[[tm,b]];if(r>.86&&r<1.16&&b<tot-1)P.push([tm+(tot-b)*s*r,tot]);recSavePts(P);}else recAddPt(tm,b);
    TP.tab.syncGem=1;save();recUI();toast("Lined up"+(how==="lyrics"?" by the lyrics":j.where?" ("+j.where+")":"")+(d?", fine-tuned by ear":"")+".",3500);}
  catch(e){toast(aiErrMsg(e)||"Couldn't line it up this time.",4000);}
  finally{Mic.subs.delete(sub);GS.busy=false;btns.forEach(b=>b&&b.classList.remove("busy"));if(tb)tb.textContent="Sync with Gemini";}}
const GS={busy:false};
$("spGem").addEventListener("click",gemSync);$("tpRecGem").addEventListener("click",gemSync);
/* one-tap connect on Android: ask once, and confirm when access is switched on */
function spConnectPrompt(){return;const n=window.FretworkNative;if(!n||!n.nowPlaying)return;let r="";try{r=n.nowPlaying();}catch(e){}if(r!=="perm"){if(!S.npHad){S.npHad=1;save();}return;}if(S.npAsked&&!S.npHad)return;delete S.npHad;
  S.npAsked=1;save();const sh=$("spConnect2");sh.hidden=false;$("sheetBg").hidden=false;openSheetId="spConnect2";}
$("spAllow").addEventListener("click",()=>{closeSheet();S.npWaiting=1;try{window.FretworkNative.openNowPlayingSettings();}catch(e){}});
document.addEventListener("visibilitychange",()=>{if(document.hidden||!S.npWaiting)return;const n=window.FretworkNative;let r="";try{r=n&&n.nowPlaying?n.nowPlaying():"perm";}catch(e){}
  if(r!=="perm"){delete S.npWaiting;save();toast("Connected to Spotify. Play a song and it shows up in Find a tab.",3500);try{npPoll(true);}catch(e){}}});
function lvlUI(){document.querySelectorAll("#lvlRow .chip").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.l===myLevel()?"true":"false"));}
document.querySelectorAll("#lvlRow .chip").forEach(b=>b.addEventListener("click",()=>{S.level=+b.dataset.l;save();lvlUI();renderLearn();}));lvlUI();
/* ---------- small print lives behind little "i" buttons ---------- */
function infoShow(btn,text){let p=$("infoPop");if(!p){p=document.createElement("div");p.id="infoPop";p.className="infopop";p.hidden=true;document.body.appendChild(p);
    document.addEventListener("click",()=>{p.hidden=true;});document.addEventListener("scroll",()=>{p.hidden=true;},true);}
  if(!p.hidden&&p._b===btn){p.hidden=true;return;}p._b=btn;p.textContent=text;p.hidden=false;const r=btn.getBoundingClientRect();const w=Math.min(300,innerWidth-24);p.style.width=w+"px";
  p.style.left=Math.min(innerWidth-w-12,Math.max(12,r.left+r.width/2-w/2))+"px";const below=r.bottom+10;p.style.top=below+"px";if(below+p.offsetHeight>innerHeight-12)p.style.top=Math.max(12,r.top-10-p.offsetHeight)+"px";}
function infoBtn(text){const b=document.createElement("button");b.type="button";b.className="ib";b.setAttribute("aria-label","More info");b.textContent="i";b.addEventListener("click",e=>{e.stopPropagation();e.preventDefault();infoShow(b,text);});return b;}
function infoize(help,anchor,extra){if(!help||!anchor)return;const t=(help.textContent.trim()+(extra?" "+extra:"")).replace(/\s+/g," ");anchor.appendChild(infoBtn(t));help.remove();}
function tidyHelp(){const q=s=>document.querySelector(s);
  infoize(q("#installCard .small.muted"),q("#installCard b"));
  infoize(q('label[for="gpArtist"]'),$("gpSearchBtn").parentElement);
  {const lab=q('label[for="impFile"]'),pp=q("#importSec p.small.muted");const row=$("impFile").parentElement;const btn=row.querySelector("label.btn");if(btn)btn.textContent="Open a file";
    if(lab&&pp){infoize(lab,row,pp.textContent.trim());pp.remove();}}
  {const lab=q('label[for="impTitle"]');if(lab){const d=document.createElement("details");d.className="drop";d.innerHTML="<summary>Paste tab text</summary>";lab.parentNode.insertBefore(d,lab);lab.remove();
    const body=document.createElement("div");body.className="dropbody";[$("impTitle"),$("impText"),$("impBtn").parentElement].forEach(el=>body.appendChild(el));d.appendChild(body);}}
  document.querySelectorAll('#profBody .card').forEach(c=>{const b=c.querySelector(":scope > b"),h=c.querySelector(":scope > .small.muted:not([id])");if(b&&h)infoize(h,b);});
  infoize(q("#tpRecRow > .tiny.muted:not([id])"),q("#tpRecRow b"));
  infoize(q("#tpTvRow > .tiny.muted:not([id])"),q("#tpTvRow b"));
  ["#s-neck","#s-ear"].forEach(id=>{const sc=q(id);if(!sc)return;infoize(sc.querySelector("p.muted.small"),sc.querySelector(".stitle .big"));});
  document.querySelectorAll("#importSec details:not(.drop)").forEach(d=>{d.classList.add("drop");const s=d.querySelector("summary");if(s){s.className="";s.removeAttribute("style");}const r=s&&s.nextElementSibling;if(r){r.style.margin="0 12px 12px";}});
  const pc=$("progCount");if(pc)pc.textContent=allSongs().length+" songs";}
/* ---------- one section per page: swipe or tap Next ---------- */
const PAGES=[
  {id:"today",view:"learn",title:"Today",glow:[["#FF9F0A",-80,180,340,.33],["#FF375F",230,420,300,.26]]},
  {id:"find",view:"songs",title:"Find a tab",glow:[["#BF5AF2",-15,150,420,.36],["#0A84FF",250,420,260,.32]]},
  {id:"play",view:"songs",title:"Song Master",glow:[["#64D2FF",10,200,380,.28],["#0A84FF",240,520,240,.22]]},
  {id:"tune",view:"tools",title:"Tuner",glow:[["#30D158",15,230,360,.3]]},
  {id:"tools",view:"tools",title:"Tools",glow:[["#FF9F0A",-40,240,320,.24],["#BF5AF2",230,480,300,.3]]}];
const DECK={i:0,els:{}};
const CHEV='<svg width="18" height="18" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function deckKick(id){if(id==="today")return streak()?"🔥 "+streak()+" day streak":"Your practice for today";
  if(id==="find")return $("npSrc").textContent?"Listening now · "+$("npSrc").textContent:"Search 3 free Guitar Pro sites";if(id==="play")return TP.tab&&!TP.tab.builtin?TP.tab.title:"Your songs";
  if(id==="tune")return T.tuningName(OPEN)+" · "+OPEN.map(m=>NOTES[m%12]).join(" ");if(id==="tools")return "Chords, scales, Song Builder and more";return "Settings and stats";}
function buildDeck(){const deck=document.createElement("div");deck.className="deck";deck.id="deck";document.body.insertBefore(deck,document.body.firstChild);
  /* fixed on top of the background: the logo, the date, the page dots and your profile */
  const hd=document.createElement("header");hd.className="dhead";hd.id="dhead";
  hd.innerHTML='<div class="dtop"><div class="brandmark">FRETWORK</div><div class="dots">'+PAGES.map((P,k)=>'<button data-go="'+k+'" aria-label="'+esc(P.title)+'"></button>').join("")+'</div><button class="avatar" id="dAvatar" aria-label="Profile"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></button></div><div class="ddate" id="dDate"></div>';
  document.body.insertBefore(hd,deck.nextSibling);hd.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>deckGo(+b.dataset.go)));$("dAvatar").addEventListener("click",openProfile);
  /* only the cards move: each page is a glow and one glass card with its title inside */
  PAGES.forEach((P,i)=>{const pg=document.createElement("section");pg.className="pg";pg.dataset.p=P.id;pg.setAttribute("aria-label",P.title);
    pg.innerHTML=P.glow.map(([c,x,y,s,o])=>'<div class="amb" style="background:'+c+';left:'+x+'px;top:'+y+'px;width:'+s+'px;height:'+s+'px;opacity:'+o+'"></div>').join("")+
      '<div class="gcard"><div class="gin"><div class="ctitle"><div class="kick"></div><h1 class="ptitle">'+esc(P.title)+'</h1></div></div></div>';
    deck.appendChild(pg);DECK.els[P.id]=pg.querySelector(".gin");});
  /* profile opens from the button at the top right */
  const ps=document.createElement("section");ps.className="screen";ps.id="s-profile";ps.hidden=true;
  ps.innerHTML='<div class="wrap"><header class="shead"><button class="circ" data-back aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><div class="stitle"><div class="eyebrow">Settings and stats</div><div class="big">Profile</div></div><span></span></header><div class="sbody" id="profBody"></div></div>';
  document.body.appendChild(ps);ps.querySelector("[data-back]").addEventListener("click",closeScreen);DECK.els.me=$("profBody");
  const put=(id,el)=>{if(el)DECK.els[id].appendChild(el);};
  /* today */
  put("today",$("installCard"));const tb=document.createElement("div");tb.id="todayBox";tb.className="todaybox";put("today",tb);const pl=document.createElement("div");pl.id="planBox";pl.className="planbox";put("today",pl);
  /* listening now */
  $("npCard").hidden=true;
  /* song master */
  const pb=document.createElement("div");pb.id="playBox";pb.className="playbox";put("play",pb);
  put("play",$("tabList").parentElement);
  {const pw=$("progList").parentElement;const d=document.createElement("details");d.className="drop";d.innerHTML='<summary>Chord play-along<span class="lbl" id="progCount"></span></summary>';d.appendChild($("progList"));pw.remove();put("play",d);}
  /* tuner, find, tools, profile */
  put("tune",document.querySelector("#v-tools .tuner"));put("find",$("labSec"));put("find",$("importSec"));put("tools",document.querySelector("#v-tools .tools"));
  [...$("v-profile").children].filter(c=>!c.matches("h1")).forEach(c=>put("me",c));
  {const lc=$("labCard"),ac=$("aiCard");if(lc&&ac)ac.after(lc);else put("me",lc);
    const yc=$("ytCard");if(yc&&lc)lc.after(yc);}
  {const lb=$("learnBox");if(lb){const d=document.createElement("details");d.className="drop";d.id="learnDrop";d.innerHTML='<summary>Songs to learn</summary>';d.appendChild(lb);put("play",d);}}
  /* the whole journey lives on its own screen now */
  const jb=$("journeyBody");jb.appendChild($("modules"));jb.appendChild(document.querySelector("#v-learn .jfoot"));
  /* swipe anywhere on the card: a sideways swipe moves the pages, up and down still scrolls the card */
  {let SW=null;const skip='.pcar,.mcar,input[type="range"],textarea,select,.fbscroll,.thscroll,.chiprow,canvas,.tzboard';
    deck.addEventListener("touchstart",e=>{if(e.touches.length!==1||e.target.closest(skip)){SW=null;return;}const t=e.touches[0];SW={x:t.clientX,y:t.clientY,t:performance.now(),l:deck.scrollLeft,m:null,lx:t.clientX,lt:performance.now(),v:0};},{passive:true});
    deck.addEventListener("touchmove",e=>{if(!SW)return;const t=e.touches[0];const dx=t.clientX-SW.x,dy=t.clientY-SW.y;
      if(!SW.m){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;SW.m=Math.abs(dx)>Math.abs(dy)*.9?"h":"v";if(SW.m==="h"){deck.style.scrollSnapType="none";deck.classList.add("drag");}}
      if(SW.m!=="h")return;e.preventDefault();const now=performance.now();SW.v=(t.clientX-SW.lx)/Math.max(1,now-SW.lt);SW.lx=t.clientX;SW.lt=now;
      const w=deck.clientWidth,max=(PAGES.length-1)*w;let nl=SW.l-dx;if(nl<0)nl=nl/3;if(nl>max)nl=max+(nl-max)/3;deck.scrollLeft=nl;},{passive:false});
    const end=()=>{if(!SW)return;const s0=SW;SW=null;if(s0.m!=="h")return;const w=deck.clientWidth;const from=Math.round(s0.l/w);let i=Math.round(deck.scrollLeft/w);
      if(Math.abs(s0.v)>.35)i=from+(s0.v<0?1:-1);i=Math.max(0,Math.min(PAGES.length-1,Math.max(from-1,Math.min(from+1,i))));
      deck.classList.remove("drag");deck.scrollTo({left:i*w,behavior:"smooth"});setTimeout(()=>{deck.style.scrollSnapType="";deckSettle();},420);};
    deck.addEventListener("touchend",end);deck.addEventListener("touchcancel",end);}
  let tm=0,raf=0;deck.addEventListener("scroll",()=>{clearTimeout(tm);tm=setTimeout(deckSettle,90);if(!raf)raf=requestAnimationFrame(()=>{raf=0;deckParallax();});},{passive:true});
  idle(()=>PAGES.forEach(P=>pageRender(P.id)));
  window.addEventListener("resize",()=>{deck.scrollLeft=DECK.i*deck.clientWidth;});
  $("dDate").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});
  deckSettle(true);}
function openProfile(){openScreen("s-profile");pageRender("me",true);}
function deckGo(i,instant){const deck=$("deck");deck.scrollTo({left:i*deck.clientWidth,behavior:instant?"auto":"smooth"});if(instant)deckSettle();}
function deckSettle(force){const deck=$("deck");const i=Math.max(0,Math.min(PAGES.length-1,Math.round(deck.scrollLeft/Math.max(1,deck.clientWidth))));if(i===DECK.i&&!force)return;
  const prev=PAGES[DECK.i];DECK.i=i;const P=PAGES[i];curView=P.view;if(prev&&prev.id==="tune"&&P.id!=="tune")stopTone();
  document.querySelectorAll(".pg").forEach((pg,k)=>{pg.classList.toggle("cur",k===i);pg.querySelector(".kick").textContent=deckKick(PAGES[k].id);});document.querySelectorAll("#dhead .dots button").forEach((b,k)=>b.classList.toggle("on",k===i));
  const dd=$("dDate");if(dd)dd.textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});
  pageRender(P.id);if(P.id==="find")setTimeout(()=>{if(PAGES[DECK.i].id==="find"){npPoll(true);bgCheckSoon();}},350);if(P.id==="tune")pegUI();
  /* get the pages on either side ready while you're not touching anything */
  idle(()=>{[i-1,i+1].forEach(k=>{if(PAGES[k])pageRender(PAGES[k].id);});});}
/* each page only rebuilds when something changed since it was last drawn */
const PR={};const idle=fn=>(window.requestIdleCallback?requestIdleCallback(fn,{timeout:900}):setTimeout(fn,200));
function pageRender(id,force){const k=SV+"|"+(id==="play"?(TP.tab&&TP.tab.id)+(ALB.img?1:0):"")+"|"+(id==="today"?dkey(new Date()):"");if(!force&&PR[id]===k)return;PR[id]=k;
  try{if(id==="today")renderToday();else if(id==="play")renderPlay();else if(id==="find")renderLearn();else if(id==="me")renderStats();}catch(e){}}
/* depth while swiping: driven by the scroll position, so it follows your finger */
function deckParallax(){const deck=$("deck");if(!deck)return;const w=deck.clientWidth||1,x=deck.scrollLeft/w;
  document.querySelectorAll(".pg").forEach((pg,k)=>{const d=k-x;if(Math.abs(d)>1.2)return;const a=Math.min(1,Math.abs(d));const c=pg.querySelector(".gcard");
    if(c){c.style.transform="translate3d(0,0,0) scale("+(1-a*.05)+")";c.style.opacity=String(1-a*.25);}
    pg.querySelectorAll(".amb").forEach((g,j)=>{g.style.transform="translate3d("+(d*w*(j?.35:.25))+"px,0,0)";});});}
/* old view names still work: they jump to the matching page */
function show(v){if(v==="profile"){openProfile();return;}const id={learn:"today",songs:"find",tools:"tune"}[v]||"today";const i=PAGES.findIndex(p=>p.id===id);curView=v;if($("deck"))deckGo(i,Math.abs(i-DECK.i)>2);}
function renderToday(){const box=$("todayBox");if(!box)return;const ni=nextLessonIdx();const done=LESSONS.filter((_,i)=>S.done[i]).length;const pct=Math.round(100*done/LESSONS.length);
  const li=ni>=0?ni:LESSONS.length-1;const L=LESSONS[li];const mi=Math.max(0,MODULES.findIndex(M=>M.l.includes(li)));const M=MODULES[mi];const pos=M.l.indexOf(li)+1;const st=streak();
  const best=Object.values(S.best).reduce((a,b)=>Math.max(a,b),0);const C=2*Math.PI*78;
  box.innerHTML='<div class="row" style="justify-content:space-between"><span class="lbl">'+(ni<0?"Every lesson done":esc(M.t)+" · Lesson "+pos+" of "+M.l.length)+'</span><span class="lbl" style="color:#FF9F0A">'+(st?"🔥 "+st+" day"+(st>1?"s":""):"Start a streak")+'</span></div>'+
    '<div class="htitle">'+esc(L.t)+'</div><p class="lbl2">'+esc(L.goal||"")+'</p>'+
    '<div class="ring"><svg viewBox="0 0 190 190"><defs><linearGradient id="trg" x1="0" x2="1"><stop offset="0" stop-color="#FF9F0A"/><stop offset="1" stop-color="#FF375F"/></linearGradient></defs><circle cx="95" cy="95" r="78" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="14"/>'+
      '<circle cx="95" cy="95" r="78" fill="none" stroke="url(#trg)" stroke-width="14" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+(C*(1-Math.max(.02,pct/100)))+'" transform="rotate(-90 95 95)"/>'+
      '<text x="95" y="98" text-anchor="middle" class="rnum">'+pct+'%</text><text x="95" y="124" text-anchor="middle" class="rlbl">of your journey</text></svg></div>'+
    '<div class="row" style="gap:10px;flex-wrap:nowrap"><div class="inner stat2"><div class="lbl">Lessons</div><b>'+done+' of '+LESSONS.length+'</b></div><div class="inner stat2"><div class="lbl">Best score</div><b>'+(best?best+"%":"–")+'</b></div></div>'+
    '<button class="btn w" id="todayGo">'+(ni<0?"Review lessons":L.m?"Continue lesson · "+L.m+" min":"Continue lesson")+'</button><button class="btn g" id="todayAll">All lessons</button>';
  $("todayGo").addEventListener("click",()=>openModule(mi));try{renderPlan();}catch(e){}$("todayAll").addEventListener("click",()=>{renderModules();openScreen("s-journey");});}
function renderPlay(){const box=$("playBox");if(!box)return;const t=TP.tab;if(!t||t.builtin||!S.tabs.length){box.innerHTML='<div class="phero"><div class="vinyl"><span>♪</span></div><div><div class="ptl">No song yet</div><div class="lbl">Find a tab and it opens here.</div></div></div><button class="btn w" id="playFind">Find a tab</button>';$("playFind").addEventListener("click",()=>deckGo(PAGES.findIndex(p=>p.id==="find")));return;}artFor();const m=artMeta();
  const sub=t.kind==="gp"?[m.artist,(t.gp.tracks[t.ti||0]||{}).name].filter(Boolean).join(" · "):"Built in · "+((TP.parsed&&TP.parsed.events.length)||0)+" notes";
  const ini=(m.title||t.title||"F").split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0].toUpperCase()).join("");
  box.innerHTML='<div class="phero">'+(ALB.img?'<img alt="" src="'+esc(ALB.img.src)+'">':'<div class="vinyl"><span>'+esc(ini)+'</span></div>')+'<div><div class="ptl">'+esc(m.title||t.title)+'</div><div class="lbl">'+esc(sub)+'</div></div></div>'+
    '<button class="btn w" id="playGo"><svg width="14" height="16" viewBox="0 0 14 16"><path d="M0 0l14 8-14 8z" fill="#000"/></svg>Open Song Master</button>';
  $("playGo").addEventListener("click",()=>openSong(t.id));}
window.onAlb=()=>pageRender("play",true);
/* ================= init ================= */
renderModules();renderSongLists();renderChips();buildTrack();setPair("Em","Am");selectTab(S.tabs.length?S.tabs[S.tabs.length-1].id:"ode");renderHead();renderTunerSel();showChord("C");
$("scType").value=SC.type;renderScale();renderNeck();eChoices();mUI();renderStats();micUI();setPlayIcons();
/* ---------- guided tour: walks through the whole app, one spotlight at a time ---------- */
const TOUR_STEPS=[
  {t:"Welcome to Fretwork",b:"A quick tour of everything in the app. It takes about 3 minutes, and you can leave any time with Skip. You can take it again from your Profile.",hero:true},
  {p:"today",s:"#dhead .dots",t:"Your pages",b:"Fretwork has five pages. Swipe the card left or right to move between them, or tap a dot to jump to one. Your profile is the button at the top right."},
  {p:"today",s:"#todayBox .ring",t:"Today",b:"Your progress through the lessons. Do a little each day to build a streak."},
  {p:"today",s:"#todayGo",t:"Continue your lesson",b:"Tap this to pick up where you left off. All lessons opens the full course: 40 lessons, starting with music theory (the 12 notes and the circle of fifths) and going all the way to soloing."},
  {p:"today",s:"#planBox",t:"Today's practice",b:"A short plan made for you each day: a warm-up, chord changes, rhythm, your next lesson and a song. Tap one to start it. Tick them off as you go."},
  {p:"find",s:"#gpSearchBtn",up:"#fwQ",t:"Search for any song",b:"Type a song, an artist, or both. Fretwork finds the exact song with its album art, then checks 3 free Guitar Pro sites and puts the best tab on top. When a song plays in Spotify, it shows up here too."},
  {p:"find",s:"#moreWays summary",t:"Other ways to add a tab",b:"Open a Guitar Pro file, take a photo of a tab, paste tab text, or turn your own recording into a tab."},
  {p:"find",s:"#fwQ",t:"No tab anywhere? Make it",b:"When a song has no tab, tap Make it. Fretwork plays the song from YouTube right in the app, records it, and the tab lab writes a draft tab in a few minutes."},
  {p:"play",s:"#tabList",t:"Your songs",b:"Every tab you add lands here. Tap one to open it in Song Master."},
  {song:1,s:"#nkBox",t:"The highway",b:"Notes fly toward you, Rocksmith style. Each lane is a string, and the number on a note is the fret to press. Play it when it reaches the line."},
  {song:1,s:"#tpMiniPlay",up:".pill",t:"Play and pause",b:"Play hears the song with the notes. The side buttons jump back or forward one bar."},
  {song:1,s:"#tpStrip",t:"The tab",b:"The classic tab view scrolls along with the highway. Lines are strings, numbers are frets."},
  {song:1,s:"#hwFullBtn",t:"Full screen",b:"Tap here, or turn your phone sideways, for the big full-screen highway. Tap the screen to show the buttons again."},
  {song:1,s:"#tpDiffChip",up:"#tpAdaptChip",t:"Song level",b:"New to a song? Start on Easy: just the main notes. With the mic on and Auto level, Fretwork adds notes when you're nailing it and takes some away when it's a struggle."},
  {song:1,s:"#tpWaitChip",t:"Wait mode",b:"The song pauses on each note until you play it, so you can learn at your own pace. It needs the mic."},
  {song:1,s:"#tpSpeed",t:"Speed",b:"Slow the song down to learn tricky parts, then speed it back up."},
  {song:1,s:"#tpLoopSec",t:"Loop a section",b:"Repeats the part you're in, like the chorus or a solo, until you've got it."},
  {song:1,s:"#tpRecChip",t:"Play with the real song",b:"Pick the song's YouTube video above and press play. The notes follow the video. If they're off, double-tap the highway when you hear a note hit the line."},
  {song:1,s:"#tpTvChip",t:"TV mode",b:"Watching on your TV with Smart View? This makes up for the TV's delay, while your phone's mic keeps listening to you."},
  {song:1,s:"#tpMore",t:"Song settings",b:"Pick which guitar part to show, and see the tuning and capo the song needs."},
  {p:"tune",s:".tzmeterwrap",t:"Tuner",b:"Tap the light to start listening, then pluck a string. The needle shows how far off you are. Green in the middle means in tune."},
  {p:"tune",s:"#tzBoard",t:"Hear each string",b:"Tap a string to hear the note it should be. It turns green when you match it."},
  {p:"tune",s:".tzpanel",t:"Other tunings",b:"Tap SELECT for tunings like Drop D or half step down. Fretwork warns you if a song needs a different one."},
  {p:"tools",s:".pg[data-p='tools'] .gin",t:"Tools",b:"Music Theory shows the 12 notes, the circle of fifths, scales and chords, and you can tap everything to hear it. Jam Mode gives you a backing band in any style: blues, rock, metal, funk, reggae and more, with your choice of key, tempo, drums and sounds. Plus the Rhythm Trainer, Chord Drill, Ear Trainer, scales and the Song Builder."},
  {p:"me",s:"#progBox",t:"Your progress",b:"Your last four weeks of practice, and how your score on each song is climbing."},
  {p:"me",s:"#lvlRow",t:"Your level",b:"Set how much you can play, and Fretwork suggests songs that fit."},
  {p:"me",s:"#aiCard",t:"Your AI teacher",b:"Link your own free Gemini key, and Fretwork can talk you through tips in a natural voice, answer your questions, check a photo of your hands, listen to you play and more. You choose exactly which features it uses."},
  {p:"me",s:"#leftyCard",t:"Left-handed?",b:"Turn this on and the highway, neck, chord charts and fretboards all mirror to match a left-handed guitar."},
  {p:"me",s:"#pMic",t:"Microphone",b:"Lets Fretwork hear you play. The sound is checked on your phone and never sent anywhere."},
  {p:"me",s:"#bkCard",t:"Backup",b:"Keeps your songs and progress safe. With your lab connected, it backs up on its own once a day."},
  {p:"me",s:"#tourCard",t:"See this again",b:"Come back here any time to take the tour again."},
  {t:"You're ready to play",b:"Find a song you love, open it in Song Master, and start slow. Have fun with it.",hero:true,last:true}];
const TOUR={i:-1,el:null,busy:false,openedSong:false};
function tourBuild(){if(TOUR.el)return;const el=document.createElement("div");el.className="tour";el.id="tour";el.innerHTML=
  '<div class="tspot"></div><div class="tcard" role="dialog" aria-live="polite"><div class="tbar"><i></i></div><div class="ttop"><span class="tbrand">FRETWORK</span><span class="tnum"></span><button class="tskip">Skip</button></div>'+
  '<h3 class="ttl"></h3><p class="tbody"></p><div class="tbtns"><button class="tback">Back</button><button class="tnext">Next</button></div></div>';
  document.body.appendChild(el);TOUR.el=el;el.querySelector(".tnext").addEventListener("click",()=>tourGo(TOUR.i+1));el.querySelector(".tback").addEventListener("click",()=>tourGo(TOUR.i-1));
  el.querySelector(".tskip").addEventListener("click",tourEnd);el.addEventListener("click",e=>{if(e.target===el||e.target.classList.contains("tspot"))tourGo(TOUR.i+1);});
  window.addEventListener("resize",()=>{if(TOUR.i>=0)tourPlace();});}
function tourStart(){tourBuild();if(stack.length)while(stack.length)hideTop();TOUR.el.classList.add("on");document.body.classList.add("touring");tourGo(0);}
function tourEnd(){setTimeout(spConnectPrompt,900);if(!TOUR.el)return;TOUR.el.classList.remove("on");document.body.classList.remove("touring");if(TOUR.openedSong&&stack.includes("s-song"))closeScreen();if(stack.includes("s-profile"))closeScreen();TOUR.openedSong=false;TOUR.i=-1;S.tourDone=1;save();deckGo(0);}
const tsleep=ms=>new Promise(r=>setTimeout(r,ms));
function tourTarget(st){if(!st.s)return null;for(const q of st.s.split(",")){const e=document.querySelector(q.trim());if(e&&e.offsetParent!==null&&e.getBoundingClientRect().width>0)return e;}return null;}
async function tourGo(i){if(TOUR.busy)return;if(i<0)return;if(i>=TOUR_STEPS.length){tourEnd();return;}TOUR.busy=true;const st=TOUR_STEPS[i];const card=TOUR.el.querySelector(".tcard");card.classList.add("swap");
  try{if(st.song){if(!stack.includes("s-song")){const t=S.tabs[S.tabs.length-1];openSong(t?t.id:"ode");TOUR.openedSong=true;await tsleep(450);}}
    else if(st.p==="me"){if(stack.includes("s-song")){closeScreen();await tsleep(350);}if(!stack.includes("s-profile")){openProfile();await tsleep(450);}}
    else{if(stack.includes("s-song")){closeScreen();await tsleep(350);}if(stack.includes("s-profile")){closeScreen();await tsleep(350);}if(st.p){const k=PAGES.findIndex(P=>P.id===st.p);if(k!==DECK.i){deckGo(k);await tsleep(560);}}}
    const tg=tourTarget(st);if(tg){const sc=tg.closest(".gin,.screen");if(sc){tg.scrollIntoView({block:"center",behavior:"smooth"});await tsleep(380);}}
  }catch(e){}
  TOUR.i=i;TOUR.el.querySelector(".ttl").textContent=st.t;TOUR.el.querySelector(".tbody").textContent=st.b;TOUR.el.querySelector(".tnum").textContent=st.hero?"":(i)+" of "+(TOUR_STEPS.length-2);
  TOUR.el.querySelector(".tbar i").style.width=Math.round(100*i/(TOUR_STEPS.length-1))+"%";TOUR.el.querySelector(".tback").style.visibility=i>0&&!st.last?"visible":"hidden";
  TOUR.el.querySelector(".tnext").textContent=i===0?"Start the tour":st.last?"Let's play":"Next";TOUR.el.querySelector(".tskip").hidden=!!st.last;TOUR.el.classList.toggle("hero",!!st.hero);
  tourPlace();card.classList.remove("swap");TOUR.busy=false;setTimeout(()=>{if(TOUR.i===i)tourPlace();},450);}
function tourPlace(){const st=TOUR_STEPS[TOUR.i];if(!st)return;const spot=TOUR.el.querySelector(".tspot"),card=TOUR.el.querySelector(".tcard");const W=innerWidth,H=innerHeight;const tg=tourTarget(st);
  if(!tg||st.hero){spot.style.cssText="left:"+(W/2)+"px;top:"+(H/2)+"px;width:0;height:0;opacity:1";card.style.top="";card.style.bottom="";card.classList.add("mid");return;}
  card.classList.remove("mid");let r=tg.getBoundingClientRect();if(st.up){const u=document.querySelector(st.up);if(u&&u.offsetParent!==null){const a=u.getBoundingClientRect();r={left:Math.min(r.left,a.left),top:Math.min(r.top,a.top),right:Math.max(r.right,a.right),bottom:Math.max(r.bottom,a.bottom)};}}
  const pad=8,l=Math.max(6,r.left-pad),t=Math.max(6,r.top-pad),w=Math.min(W-12,(r.right-r.left)+pad*2),h=Math.min(H*.62,(r.bottom-r.top)+pad*2);
  const rad=Math.min(28,Math.max(14,h/2));spot.style.cssText="left:"+l+"px;top:"+t+"px;width:"+w+"px;height:"+h+"px;border-radius:"+rad+"px;opacity:1";
  const below=t+h/2<H*.5;if(below){card.style.top=Math.min(H-card.offsetHeight-16,t+h+16)+"px";card.style.bottom="";}else{card.style.top="";card.style.bottom=Math.max(16,H-t+16)+"px";}}
buildDeck();tidyHelp();if(S.tourDone)setTimeout(spConnectPrompt,2500);
$("tourBtn").addEventListener("click",tourStart);if(!S.tourDone)setTimeout(()=>{if(!S.tourDone&&!stack.length)tourStart();},1600);
setTimeout(checkShared,300);
/* ---------- what you're listening to: the phone's now playing (app) or a Spotify login (website) ---------- */
const NP={timer:0,last:null,recentAt:0};
const spRedirect=()=>location.origin+location.pathname;
const b64url=u8=>btoa(String.fromCharCode.apply(null,Array.from(u8))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
function npFind(title,artist,dur){const t=NP.cur&&songKey(NP.cur.title,NP.cur.artist)===songKey(title,artist)?NP.cur:null;
  const x={title,artist,album:t&&t.album||"",dur:dur||(t&&t.dur)||0,img:t&&t.img||"",thumb:t&&t.img||""};$("fwQ").value=(npClean(title)+" "+npMainArtist(artist)).trim();
  FWS.list=[x];FWS.artist="";show("songs");setTimeout(()=>$("importSec").scrollIntoView({behavior:"smooth",block:"start"}),60);fwSelect(x);
  if(!x.img)artLookup(artist||"",title).then(r=>{if(r&&r.url&&FWS.sel===x){x.img=x.thumb=r.url;fwSongsUI();}}).catch(()=>{});}
function npRow(t,label){const r=document.createElement("div");r.className="srow";r.innerHTML=(t.img?'<img class="npimg" alt="" src="'+esc(t.img)+'">':'<div class="ic">'+TAB_IC+'</div>')+'<div><div class="t">'+esc(t.title)+'</div><div class="m">'+esc([t.artist,t.album].filter(Boolean).join(" · "))+'</div></div>';
  const b=document.createElement("button");b.className="btn small";b.textContent=label||"Find tab";b.addEventListener("click",()=>npFind(t.title,t.artist));r.appendChild(b);return r;}
const NPART={};
function npArt(t,box){const k=(t.artist||"")+"|"+t.title;const set=u=>{if(u&&box.isConnected)box.innerHTML='<img alt="" src="'+esc(u)+'">';};if(k in NPART){set(NPART[k]);return;}NPART[k]="";
  artLookup(t.artist||"",t.title).then(r=>{if(r===null){delete NPART[k];return;}NPART[k]=r&&r.url?r.url:"";set(NPART[k]);});}
function npShow(t,src,note){NP.cur=t&&t.title?t:NP.cur;if($("npCard"))$("npCard").classList.toggle("npnone",!(t&&t.title)&&!note);if(t&&t.title&&t.playing!==false)rememberHeard(t);const body=$("npBody");$("npSrc").textContent=src;const key=t&&t.title?t.title+"|"+t.artist+"|"+(t.playing!==false):"none|"+(note||"");
  const kk=document.querySelector('.pg[data-p="find"] .kick');if(kk)kk.textContent=src?"Listening now · "+src:"Search 3 free Guitar Pro sites";if(NP.key===key&&body.firstChild)return;NP.key=key;body.innerHTML="";
  if(t&&t.title){const h=document.createElement("div");h.className="nphero";h.innerHTML='<div class="npart">'+(t.img?'<img alt="" src="'+esc(t.img)+'">':'<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>')+'</div><div class="npt">'+esc(t.title)+'</div><div class="nps">'+esc([t.artist,t.album].filter(Boolean).join(" · "))+(t.playing===false?" · paused":"")+'</div>';
    const b=document.createElement("button");b.className="btn w";b.textContent="Learn this song";b.addEventListener("click",()=>npFind(t.title,t.artist,t.dur));h.appendChild(b);
    const row=document.createElement("div");row.className="row nprow";row.innerHTML='<button class="btn g" id="npLater">Learn later</button><button class="btn g" id="ccBtn">Make a chord chart</button>';h.appendChild(row);
    const live=document.createElement("div");live.id="ccLive";live.className="lbl";live.hidden=true;h.appendChild(live);body.appendChild(h);
    h.querySelector(".npart").addEventListener("click",()=>openSpotify());h.querySelector(".npart").setAttribute("role","button");h.querySelector(".npart").title="Open Spotify";row.querySelector("#npLater").addEventListener("click",()=>learnLater(t));row.querySelector("#ccBtn").addEventListener("click",()=>chordChartToggle(t));ccUI();if(!t.img)npArt(t,h.querySelector(".npart"));}
  else{const d=document.createElement("div");d.className="npempty";d.innerHTML='<div class="npart"><svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg></div>';const p=document.createElement("p");p.className="lbl2";p.textContent=note||"Nothing playing right now. Start a song in Spotify and it shows up here.";d.appendChild(p);body.appendChild(d);}}
/* ---- the phone's media session (Fretwork app on Android) ---- */
function npPhone(){const n=window.FretworkNative;if(!n||!n.nowPlaying)return false;let r="";try{r=n.nowPlaying();}catch(e){}
  if(r==="perm"){$("npSrc").textContent="";$("npCard").classList.remove("npnone");$("npBody").innerHTML='<div class="small">Let Fretwork see what\'s playing on your phone. It reads the song name from Spotify or any music app. No Spotify login or Premium needed.</div><div class="tiny muted">On Android 13 and newer: if the switch is greyed out, open Settings › Apps › Fretwork › ⋮ › Allow restricted settings first.</div>';
    const b=document.createElement("button");b.className="btn small";b.textContent="Allow access";b.addEventListener("click",()=>{try{n.openNowPlayingSettings();}catch(e){}});$("npBody").appendChild(b);return true;}
  let t=null;try{t=r?JSON.parse(r):null;}catch(e){}if(t){t.dur=(t.dur||0)/1000;}const app=t&&t.app?(/spotify/i.test(t.app)?"Spotify":/youtube/i.test(t.app)?"YouTube Music":"your music app"):"";
  if(t&&(YTR.on||/chrome|browser|firefox|opera|edge|brave/i.test(t.app||""))){if(S.npLast){npShowLast();return true;}t=null;}
  if(t&&t.title){const L=S.npLast;if(!L||L.title!==t.title||L.artist!==t.artist){S.npLast={title:t.title,artist:t.artist,album:t.album||"",dur:t.dur||0,app:t.app||"",at:Date.now()};save();}}
  if(!t&&S.npLast){npShowLast();return true;}
  npShow(t,t?"From "+app:"");return true;}
/* Spotify went quiet: keep the last song on screen, with a button to start it again without leaving Fretwork */
function npShowLast(){const L=S.npLast;if($("npCard"))$("npCard").classList.remove("npnone");const body=$("npBody");$("npSrc").textContent="Last played";const kk=document.querySelector('.pg[data-p="find"] .kick');if(kk)kk.textContent="Last played · paused";const key="last|"+L.title;if(NP.key===key&&body.firstChild)return;NP.key=key;NP.cur=Object.assign({},L,{playing:false});
  body.innerHTML='<div class="nphero idle"><div class="npart"><svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg></div><div class="npt">'+esc(L.title)+'</div><div class="nps">'+esc([L.artist,L.album].filter(Boolean).join(" · "))+' · paused</div>'+
    '<div class="row nprow"><button class="btn w" id="npResume"><svg width="14" height="16" viewBox="0 0 14 16"><path d="M0 0l14 8-14 8z" fill="#000"/></svg> Resume in Spotify</button><button class="btn g" id="npOpenSp">Open Spotify</button></div><button class="btn g" id="npLearnLast">Learn this song</button></div>';
  npArt(L,body.querySelector(".npart"));body.querySelector(".npart").addEventListener("click",()=>openSpotify());
  $("npResume").addEventListener("click",()=>spResume());$("npOpenSp").addEventListener("click",()=>openSpotify());$("npLearnLast").addEventListener("click",()=>npFind(L.title,L.artist,L.dur));}
/* wake Spotify back up: a play key reaches the last music app, even after it has gone quiet */
async function spResume(){const n=window.FretworkNative;let ok=false;try{if(n&&n.mediaKey)ok=n.mediaKey("play");}catch(e){}
  if(!ok){try{if(n&&n.transport&&REC.title){n.transport("play",0);ok=true;}}catch(e){}}
  if(!ok){openSpotify();return;}toast("Resuming Spotify…",1500);for(let i=0;i<6;i++){await sleep(700);NP.key="";npPoll(true);try{if(await recPoll()&&REC.playing)break;}catch(e){}}}
/* ---- Spotify login (website / iPhone) ---- */
async function spLogin(){const id=$("spClient").value.trim();if(!/^[0-9a-z]{32}$/i.test(id)){toast("Paste the Client ID from your Spotify app. It's 32 letters and numbers.",5000);return;}S.spClient=id;save();
  if(!window.crypto||!crypto.subtle){toast("Open Fretwork from its https link to connect Spotify.");return;}
  const v=b64url(crypto.getRandomValues(new Uint8Array(48)));const ch=b64url(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))));try{localStorage.setItem("fw-sp-v",v);}catch(e){}
  location.href="https://accounts.spotify.com/authorize?"+new URLSearchParams({response_type:"code",client_id:id,scope:"user-read-currently-playing user-read-recently-played user-read-playback-state user-modify-playback-state",code_challenge_method:"S256",code_challenge:ch,redirect_uri:spRedirect(),state:"fw"}).toString();}
function spSave(j){S.sp={access:j.access_token,refresh:j.refresh_token||(S.sp&&S.sp.refresh)||"",exp:Date.now()+(j.expires_in||3600)*1000-60000};save();}
async function spCallback(){const q=new URLSearchParams(location.search);if(q.get("state")!=="fw")return;const code=q.get("code");try{history.replaceState(null,"",location.pathname);}catch(e){}
  if(!code){toast("Spotify didn't connect"+(q.get("error")?" ("+q.get("error")+")":"")+".",5000);return;}let v="";try{v=localStorage.getItem("fw-sp-v")||"";}catch(e){}
  try{const r=await fetch("https://accounts.spotify.com/api/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"authorization_code",code,redirect_uri:spRedirect(),client_id:S.spClient||"",code_verifier:v})});
    const j=await r.json();if(!j.access_token){toast("Spotify said no: "+(j.error_description||j.error||"unknown error"),6000);return;}spSave(j);show("songs");toast("Spotify connected",2500);npPoll(true);}catch(e){toast("Couldn't reach Spotify. Check your connection.");}}
async function spToken(){if(!S.sp)return null;if(Date.now()<S.sp.exp)return S.sp.access;if(!S.sp.refresh)return null;
  try{const r=await fetch("https://accounts.spotify.com/api/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"refresh_token",refresh_token:S.sp.refresh,client_id:S.spClient||""})});const j=await r.json();if(!j.access_token)return null;spSave(j);return S.sp.access;}catch(e){return null;}}
async function spGet(path){const t=await spToken();if(!t)return {err:"auth"};let r;try{r=await fetch("https://api.spotify.com/v1"+path,{headers:{Authorization:"Bearer "+t}});}catch(e){return {err:"net"};}
  if(r.status===204)return {};if(r.status===401){S.sp.exp=0;save();return {err:"auth"};}if(!r.ok)return {err:r.status};try{return await r.json();}catch(e){return {};}}
const spTrack=it=>it&&it.name?{dur:(it.duration_ms||0)/1000,title:it.name,artist:(it.artists||[]).map(a=>a.name).join(", "),album:it.album&&it.album.name,img:it.album&&it.album.images&&it.album.images.length?it.album.images[it.album.images.length-1].url:""}:null;
async function npSpotify(force){const now=await spGet("/me/player/currently-playing");
  if(now.err){if(now.err==="auth"){$("npSrc").textContent="";npShow(null,"","Spotify signed out. Tap Connect Spotify to sign in again.");spUI();return;}
    npShow(null,"Spotify",now.err===403?"Spotify blocked this. In your Spotify developer dashboard, add your Spotify account under User Management.":"Couldn't reach Spotify right now.");return;}
  const t=spTrack(now.item);if(t)t.playing=!!now.is_playing;npShow(t,"From Spotify");
  if(force||Date.now()-NP.recentAt>60000){NP.recentAt=Date.now();const rec=await spGet("/me/player/recently-played?limit=10");const box=$("npRecent");box.innerHTML="";
    if(rec.items&&rec.items.length){const seen=new Set();const h=document.createElement("div");h.className="small muted";h.textContent="Recently played";box.appendChild(h);
      rec.items.forEach(x=>{const tr=spTrack(x.track);if(!tr)return;const k=tr.title+"|"+tr.artist;if(seen.has(k)||seen.size>=6)return;seen.add(k);box.appendChild(npRow(tr));});}}}
function spUI(){$("spRow").hidden=!!window.FretworkNative;const on=!!(S.sp&&S.sp.refresh);$("spConnect").textContent=on?"Disconnect Spotify":"Connect Spotify";$("spSetup").hidden=on||!!window.FretworkNative&&!S.spWeb;$("spClient").value=S.spClient||"";$("spRedir").textContent=spRedirect();}
async function npPoll(force){return;if(curView!=="songs"||stack.length)return;if($("deck")&&PAGES[DECK.i].id!=="find"&&!force)return;if(npPhone())return;if(S.sp&&S.sp.refresh){await npSpotify(force);return;}
  $("npSrc").textContent="";$("npBody").innerHTML='<div class="small muted">Connect Spotify in Profile to see what you\'re playing and find its tab in one tap.</div>';$("npRecent").innerHTML="";$("npCard").classList.add("npnone");}
$("spConnect").addEventListener("click",()=>{if(S.sp&&S.sp.refresh){S.sp=null;save();spUI();npPoll(true);toast("Spotify disconnected",2000);return;}spLogin();});
setInterval(()=>npPoll(false),6000);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")npPoll(false);});
spUI();spCallback();
window.npPollSoon=()=>npPoll(true);
})();
