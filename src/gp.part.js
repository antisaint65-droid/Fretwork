/* ===================== GUITAR PRO IMPORT (gp3, gp4, gp5, gpx, gp) ===================== */
var GP=(function(){
"use strict";
const Q=960,WHOLE=3840;
/* ---------- binary reader ---------- */
function R(u8){this.b=u8;this.p=0;this.dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);}
R.prototype={
  need(n){if(this.p+n>this.b.length)throw new Error("The file ended early. It may be damaged.");},
  skip(n){this.need(n);this.p+=n;},
  u8(){this.need(1);return this.b[this.p++];},
  i8(){const v=this.u8();return v>127?v-256:v;},
  bool(){return this.u8()!==0;},
  i16(){this.need(2);const v=this.dv.getInt16(this.p,true);this.p+=2;return v;},
  i32(){this.need(4);const v=this.dv.getInt32(this.p,true);this.p+=4;return v;},
  f64(){this.need(8);const v=this.dv.getFloat64(this.p,true);this.p+=8;return v;},
  str(n){this.need(n);let s="";for(let i=0;i<n;i++)s+=String.fromCharCode(this.b[this.p+i]);this.p+=n;return s;},
  bss(count){const size=this.u8();return this.str(count).slice(0,size);},
  iss(){const n=this.i32();return n>0?this.str(n):"";},
  ibss(){const n=this.i32();if(n<=0)return "";return this.bss(n-1);}
};
const VERSIONS={"FICHIER GUITAR PRO v3.00":[3,0,0],"FICHIER GUITAR PRO v4.00":[4,0,0],"FICHIER GUITAR PRO v4.06":[4,0,6],"FICHIER GUITAR PRO L4.06":[4,0,6],
  "CLIPBOARD GUITAR PRO 4.0 [c6]":[4,0,6],"FICHIER GUITAR PRO v5.00":[5,0,0],"FICHIER GUITAR PRO v5.10":[5,1,0],"CLIPBOARD GP 5.0":[5,0,0],"CLIPBOARD GP 5.1":[5,1,0],"CLIPBOARD GP 5.2":[5,2,0]};
const TUPLETS={3:[3,2],5:[5,4],6:[6,4],7:[7,4],9:[9,8],10:[10,8],11:[11,8],12:[12,8],13:[13,8]};
function parseBinary(u8){
  const r=new R(u8);const ver=r.bss(30);const vt=VERSIONS[ver];
  if(!vt)throw new Error("This Guitar Pro version isn't supported ("+ver.trim()+").");
  const major=vt[0],v500=major===5&&vt[1]===0,gt500=major===5&&!v500,clip=ver.startsWith("CLIPBOARD");
  const song={title:"",artist:"",tempo:120,mbars:[],tracks:[]};
  const info=(n)=>{const a=[];for(let i=0;i<n;i++)a.push(r.ibss());const c=r.i32();for(let i=0;i<c;i++)r.ibss();return a;};
  const lyrics=()=>{const t=r.i32();const lines=[];for(let i=0;i<5;i++){const bar=r.i32();const tx=r.iss();if(tx&&tx.trim())lines.push({bar,text:tx});}if(lines.length&&t>0)song.lyr={track:t-1,lines};};
  if(major===3){const a=info(8);song.title=a[0];song.artist=a[2];song.album=a[3]||"";r.bool();song.tempo=r.i32();r.i32();}
  else if(major===4){if(clip)r.skip(16);const a=info(8);song.title=a[0];song.artist=a[2];song.album=a[3]||"";r.bool();lyrics();song.tempo=r.i32();r.i32();r.i8();}
  else{if(clip)r.skip(28);const a=info(9);song.title=a[0];song.artist=a[2];song.album=a[3]||"";lyrics();
    if(gt500){r.i32();r.i32();r.skip(11);}
    r.skip(28);r.i16();for(let i=0;i<10;i++)r.ibss();
    r.ibss();song.tempo=r.i32();if(gt500)r.bool();r.i8();r.i32();}
  r.skip(64*12);
  if(major===5){r.skip(38);r.i32();}
  const mCount=r.i32(),tCount=r.i32();
  if(!(mCount>=0&&mCount<20000&&tCount>=0&&tCount<200))throw new Error("This file doesn't look like a valid Guitar Pro file.");
  // measure headers
  let prev=null;
  for(let n=0;n<mCount;n++){
    if(major===5&&prev)r.skip(1);
    const fl=r.u8();const h={num:prev?prev.num:4,den:prev?prev.den:4,open:!!(fl&4),jumps:0,alt:0,tempos:[]};
    if(fl&1)h.num=r.i8();if(fl&2)h.den=r.i8();
    let close=-1;if(fl&8)close=r.i8();
    if(major<5){
      if(fl&16){const v=r.u8();let ex=0;for(let k=song.mbars.length-1;k>=0;k--){if(song.mbars[k].open)break;ex|=song.mbars[k].alt;}h.alt=((1<<v)-1)^ex;}
      if(fl&32){h.marker=r.ibss();r.skip(4);}
      if(fl&64){r.i8();r.i8();}
      h.jumps=close>0?close:0;
    }else{
      if(fl&32){h.marker=r.ibss();r.skip(4);}
      if(fl&64){r.i8();r.i8();}
      if(fl&16)h.alt=r.u8();
      if(close>-1)close-=1;
      h.jumps=close>0?close:0;
      if(fl&3)r.skip(4);
      if(!(fl&16))r.skip(1);
      r.u8();
    }
    if(!(h.num>0))h.num=4;if(!(h.den>0))h.den=4;
    song.mbars.push(h);prev=h;
  }
  // tracks
  for(let t=0;t<tCount;t++){
    if(major===5&&(t===0||v500))r.skip(1);
    const fl=r.u8();const name=r.bss(40);const sc=r.i32();const tun=[];for(let i=0;i<7;i++){const v=r.i32();if(i<sc)tun.push(v);}
    r.i32();const ch=r.i32()-1;r.i32();r.i32();const capo=r.i32();r.skip(4);
    if(major===5){r.i16();r.u8();r.u8();r.u8();r.i32();r.i32();r.i32();r.skip(12);r.i32();r.i32();r.i32();if(v500){r.i16();r.skip(1);}else r.i32();
      if(gt500){r.skip(4);r.ibss();r.ibss();}}
    song.tracks.push({name:name.trim(),tuning:tun.slice().reverse(),capo:capo>0&&capo<24?capo:0,drum:!!(fl&1)||ch===9,sc,bars:[]});
  }
  if(major===5)r.skip(v500?2:1);
  // measures
  const readBend=()=>{r.i8();r.i32();const c=r.i32();let mx=0;for(let i=0;i<c;i++){r.i32();const v=r.i32();r.bool();if(v>mx)mx=v;}return mx;};
  const readChord=(sc)=>{const nf=r.bool();
    if(!nf){r.ibss();const ff=r.i32();if(ff)r.skip(24);return;}
    if(major===3){r.bool();r.skip(3);r.skip(20);r.bool();r.bss(22);r.skip(12);r.i32();r.skip(24);r.i32();r.skip(24);r.skip(7);r.skip(1);}
    else{r.bool();r.skip(3);r.u8();r.u8();r.u8();r.i32();r.i32();r.bool();r.bss(22);r.u8();r.u8();r.u8();r.i32();r.skip(28);r.u8();r.skip(15);r.skip(7);r.skip(1);r.skip(7);r.bool();}};
  const readBeatEffects=()=>{
    if(major===3){const f1=r.u8();if(f1&0x20){const f2=r.u8();if(f2===0)r.i32();else r.i32();}if(f1&0x40){r.i8();r.i8();}}
    else{const f1=r.i8(),f2=r.i8();if(f1&0x20)r.i8();if(f2&4)readBend();if(f1&0x40){r.i8();r.i8();}if(f2&2)r.i8();}};
  const readMix=(bar,off,barLen)=>{
    let tempo=-1;
    if(major<5){r.i8();const v=[];for(let i=0;i<6;i++)v.push(r.i8());tempo=r.i32();v.forEach(x=>{if(x>=0)r.i8();});if(tempo>=0)r.i8();if(major===4)r.i8();}
    else{r.i8();r.i32();r.i32();r.i32();if(v500){r.i16();r.skip(1);}else r.i32();if(v500)r.skip(1);
      const v=[];for(let i=0;i<6;i++)v.push(r.i8());r.ibss();tempo=r.i32();v.forEach(x=>{if(x>=0)r.i8();});if(tempo>=0){r.i8();if(gt500)r.bool();}
      r.i8();r.i8();if(gt500){r.ibss();r.ibss();}}
    if(tempo>0&&bar)bar.tempos.push({ratio:off/barLen,bpm:tempo});};
  const readNoteEffects=()=>{const fx={};
    if(major===3){const f=r.u8();if(f&1)fx.b=readBend();if(f&2)fx.h=1;if(f&4)fx.sl=1;if(f&16){r.i8();r.u8();r.u8();r.i8();}return fx;}
    const f1=r.i8(),f2=r.i8();if(f1&1)fx.b=readBend();if(f1&2)fx.h=1;
    if(f1&16){if(major===4){r.i8();r.u8();r.u8();r.i8();}else{r.u8();r.u8();r.u8();r.u8();r.u8();}}
    if(f2&2)fx.pm=1;if(f2&64)fx.v=1;
    if(f2&4)r.i8();if(f2&8){fx.sl=1;if(major===4)r.i8();else r.u8();}
    if(f2&16){fx.hm=1;const ht=r.i8();if(major===5){if(ht===2){r.u8();r.i8();r.u8();}else if(ht===3)r.u8();}}
    if(f2&32){r.i8();r.i8();}return fx;};
  const readBeat=(trk,list,off,bar,barLen)=>{
    const fl=r.u8();let status=1;if(fl&0x40)status=r.u8();
    const dv=r.i8();let time=WHOLE/Math.pow(2,dv+2);if(fl&1)time*=1.5;if(fl&0x20){const tu=TUPLETS[r.i32()];if(tu)time=time*tu[1]/tu[0];}
    if(fl&2)readChord(trk.sc);if(fl&4)r.ibss();if(fl&8)readBeatEffects();if(fl&0x10)readMix(bar,off,barLen);
    const sf=r.u8();const notes=[];
    for(let num=1;num<=trk.sc;num++){if(!(sf&(1<<(7-num))))continue;
      const nf=r.u8();let type=-1,fret=null,fx=null;
      if(major<5){if(nf&0x20)type=r.u8();if(nf&1){r.i8();r.i8();}if(nf&0x10)r.i8();if(nf&0x20)fret=r.i8();if(nf&0x80){r.i8();r.i8();}if(nf&8)fx=readNoteEffects();}
      else{if(nf&0x20)type=r.u8();if(nf&0x10)r.i8();if(nf&0x20)fret=r.i8();if(nf&0x80){r.i8();r.i8();}if(nf&1)r.f64();r.u8();if(nf&8)fx=readNoteEffects();}
      if(type===1||type===2||type===3)notes.push({s:trk.sc-num,fret:fret==null?0:Math.max(0,fret),tie:type===2,dead:type===3,fx});}
    if(major===5){const f2=r.i16();if(f2&2048)r.u8();}
    if(status===0)return 0;
    if(status!==2&&notes.length)list.push({off,dur:time,notes});
    return time;};
  for(let m=0;m<mCount;m++){const h=song.mbars[m];const barLen=h.num*WHOLE/h.den;
    for(const trk of song.tracks){const list=[];
      const voices=major===5?2:1;for(let v=0;v<voices;v++){const nb=r.i32();if(nb<0||nb>2000)throw new Error("This file doesn't look like a valid Guitar Pro file.");let off=0;for(let k=0;k<nb;k++)off+=readBeat(trk,list,off,h,barLen);}
      if(major===5&&r.p<r.b.length)r.u8();
      trk.bars.push(list);}}
  song.tracks.forEach(t=>{delete t.sc;});
  return song;
}
/* ---------- tiny XML parser ---------- */
function parseXml(src){
  const root={name:"#root",attrs:{},kids:[],text:""};const stack=[root];let i=0;const n=src.length;
  const dec=s=>s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,d)=>String.fromCharCode(+d)).replace(/&amp;/g,"&");
  while(i<n){const lt=src.indexOf("<",i);if(lt<0)break;
    if(lt>i){stack[stack.length-1].text+=dec(src.slice(i,lt));}
    if(src.startsWith("<![CDATA[",lt)){const e=src.indexOf("]]>",lt);stack[stack.length-1].text+=src.slice(lt+9,e<0?n:e);i=e<0?n:e+3;continue;}
    if(src.startsWith("<!--",lt)){const e=src.indexOf("-->",lt);i=e<0?n:e+3;continue;}
    if(src[lt+1]==="?"||src[lt+1]==="!"){const e=src.indexOf(">",lt);i=e<0?n:e+1;continue;}
    const gt=src.indexOf(">",lt);if(gt<0)break;let body=src.slice(lt+1,gt);i=gt+1;
    if(body[0]==="/"){if(stack.length>1)stack.pop();continue;}
    const self=body.endsWith("/");if(self)body=body.slice(0,-1);
    const m=/^([^\s]+)/.exec(body);const el={name:m?m[1]:"",attrs:{},kids:[],text:""};
    body.replace(/([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/g,(_,k,__,a,b)=>{el.attrs[k]=dec(a!=null?a:b);return "";});
    stack[stack.length-1].kids.push(el);if(!self)stack.push(el);}
  return root;}
const kid=(el,name)=>el?el.kids.find(k=>k.name===name):undefined;
const kids=(el,name)=>el?el.kids.filter(k=>k.name===name):[];
const txt=(el)=>el?el.text.trim():"";
const ids=s=>String(s||"").trim().split(/\s+/).filter(Boolean);
function propOf(el,name){const ps=kid(el,"Properties");return ps?ps.kids.find(p=>p.name==="Property"&&p.attrs.name===name):undefined;}
const NV={Long:16*Q,DoubleWhole:8*Q,Whole:4*Q,Half:2*Q,Quarter:Q,Eighth:Q/2,"16th":Q/4,"32nd":Q/8,"64th":Q/16,"128th":Q/32,"256th":Q/64};
function parseGpif(xml){
  const doc=parseXml(xml);const G=kid(doc,"GPIF");if(!G)throw new Error("This file doesn't contain a Guitar Pro score.");
  const song={title:"",artist:"",tempo:120,mbars:[],tracks:[]};
  const sc=kid(G,"Score");song.title=txt(kid(sc,"Title"));song.artist=txt(kid(sc,"Artist"));song.album=txt(kid(sc,"Album"));
  const map=(sec,tag)=>{const m=new Map();kids(kid(G,sec),tag).forEach(e=>m.set(e.attrs.id,e));return m;};
  const bars=map("Bars","Bar"),voices=map("Voices","Voice"),beats=map("Beats","Beat"),notes=map("Notes","Note"),rhythms=map("Rhythms","Rhythm");
  // tracks: one entry in MasterBar/Bars per staff
  const tEls=kids(kid(G,"Tracks"),"Track");let flat=0;const tInfo=[];
  tEls.forEach(te=>{const staves=kids(kid(te,"Staves"),"Staff");const nStaves=Math.max(1,staves.length);
    const tunProp=(staves[0]&&propOf(staves[0],"Tuning"))||propOf(te,"Tuning");const capoProp=(staves[0]&&propOf(staves[0],"CapoFret"))||propOf(te,"CapoFret");
    const tuning=tunProp?ids(txt(kid(tunProp,"Pitches"))).map(Number):[];const capo=capoProp?parseInt(txt(kid(capoProp,"Fret")),10)||0:0;
    const isetType=txt(kid(kid(te,"InstrumentSet"),"Type"));const drum=/drum/i.test(isetType)||!tuning.length;
    if(!song.lyr){const ly=kid(te,"Lyrics");if(ly){const lines=kids(ly,"Line").map(l=>({bar:(parseInt(txt(kid(l,"Offset")),10)||0)+1,text:txt(kid(l,"Text"))})).filter(l=>l.text&&l.text.trim());if(lines.length)song.lyr={track:tInfo.length,lines};}}
    tInfo.push({flat,track:{name:txt(kid(te,"Name"))||"Track "+(tInfo.length+1),tuning,capo,drum,bars:[]}});flat+=nStaves;});
  // master bars
  const mbEls=kids(kid(G,"MasterBars"),"MasterBar");
  mbEls.forEach(mb=>{const tm=txt(kid(mb,"Time")).split("/");const h={num:parseInt(tm[0],10)||4,den:parseInt(tm[1],10)||4,open:false,jumps:0,alt:0,tempos:[]};
    const rp=kid(mb,"Repeat");if(rp){if(String(rp.attrs.start).toLowerCase()==="true")h.open=true;if(String(rp.attrs.end).toLowerCase()==="true"){const c=parseInt(rp.attrs.count,10);h.jumps=Math.max(1,(isNaN(c)?2:c)-1);}}
    const ae=kid(mb,"AlternateEndings");if(ae)ids(txt(ae)).forEach(x=>{const v=parseInt(x,10);if(v>0)h.alt|=1<<(v-1);});
    const sec=kid(mb,"Section");if(sec){const tx=txt(kid(sec,"Text"))||txt(kid(sec,"Letter"));if(tx)h.marker=tx;}
    song.mbars.push(h);const barIds=ids(txt(kid(mb,"Bars")));const barLen=h.num*WHOLE/h.den;
    tInfo.forEach(ti=>{const bid=barIds[ti.flat];const list=[];const bar=bars.get(bid);
      if(bar){ids(txt(kid(bar,"Voices"))).forEach(vid=>{if(vid==="-1")return;const vo=voices.get(vid);if(!vo)return;let off=0;
        ids(txt(kid(vo,"Beats"))).forEach(bId=>{const be=beats.get(bId);if(!be)return;if(kid(be,"GraceNotes"))return;
          const rh=rhythms.get((kid(be,"Rhythm")||{attrs:{}}).attrs.ref);let time=Q;
          if(rh){time=NV[txt(kid(rh,"NoteValue"))]||Q;const dot=kid(rh,"AugmentationDot");const dc=dot?parseInt(dot.attrs.count,10)||0:0;if(dc===1)time*=1.5;else if(dc>=2)time*=1.75;
            const tp=kid(rh,"PrimaryTuplet");if(tp){const nu=parseInt(tp.attrs.num,10),de=parseInt(tp.attrs.den,10);if(nu>0&&de>0)time=time*de/nu;}}
          const ns=[];ids(txt(kid(be,"Notes"))).forEach(nId=>{const ne=notes.get(nId);if(!ne)return;const sp=propOf(ne,"String"),fp=propOf(ne,"Fret");if(!sp||!fp)return;
            const tie=kid(ne,"Tie");const dead=!!propOf(ne,"Muted");const fx={};if(propOf(ne,"Bended")){const bd=propOf(ne,"BendDestinationValue"),bm=propOf(ne,"BendMiddleValue");fx.b=Math.max(parseFloat(txt(kid(bd,"Float")))||0,parseFloat(txt(kid(bm,"Float")))||0)||100;}
            if(propOf(ne,"Slide"))fx.sl=1;if(propOf(ne,"HopoOrigin"))fx.h=1;if(propOf(ne,"PalmMuted"))fx.pm=1;if(propOf(ne,"HarmonicType")||propOf(ne,"HarmonicFret"))fx.hm=1;if(kid(ne,"Vibrato"))fx.v=1;
            ns.push({s:parseInt(txt(kid(sp,"String")),10)||0,fret:parseInt(txt(kid(fp,"Fret")),10)||0,tie:!!(tie&&String(tie.attrs.destination).toLowerCase()==="true"),dead,fx:Object.keys(fx).length?fx:null});});
          if(ns.length){const it={off,dur:time,notes:ns};const bl=kid(be,"Lyrics");if(bl){const l0=kids(bl,"Line")[0];const tx=l0?txt(l0).trim():"";if(tx)it.ly=tx;}list.push(it);}off+=time;});});}
      ti.track.bars.push(list);});});
  // tempo automations
  const autos=kids(kid(kid(G,"MasterTrack"),"Automations"),"Automation");let firstTempo=null;
  autos.forEach(a=>{if(txt(kid(a,"Type"))!=="Tempo")return;const bi=parseInt(txt(kid(a,"Bar")),10)||0;const pos=parseFloat(txt(kid(a,"Position")))||0;const parts=ids(txt(kid(a,"Value")));
    let bpm=parseFloat(parts[0]);const ref=parts.length>1?parseInt(parts[1],10):1;const refs=[1,.5,1,1.5,2,3];bpm*=refs[ref>=1&&ref<=5?ref:2];if(!(bpm>0))return;
    if(bi===0&&pos===0&&firstTempo==null){firstTempo=bpm;return;}if(song.mbars[bi])song.mbars[bi].tempos.push({ratio:Math.max(0,Math.min(1,pos)),bpm});});
  if(firstTempo)song.tempo=firstTempo;
  song.tracks=tInfo.map(t=>t.track);return song;}
/* ---------- containers: zip (.gp) and BCFZ/BCFS (.gpx) ---------- */
async function unzipEntry(u8,want,inflateRaw){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);let eocd=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-66000);i--){if(dv.getUint32(i,true)===0x06054b50){eocd=i;break;}}
  if(eocd<0)throw new Error("This .gp file looks damaged.");
  const cnt=dv.getUint16(eocd+10,true);let p=dv.getUint32(eocd+16,true);
  for(let k=0;k<cnt;k++){if(dv.getUint32(p,true)!==0x02014b50)break;const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nlen=dv.getUint16(p+28,true),xlen=dv.getUint16(p+30,true),clen=dv.getUint16(p+32,true),lho=dv.getUint32(p+42,true);
    let name="";for(let i=0;i<nlen;i++)name+=String.fromCharCode(u8[p+46+i]);p+=46+nlen+xlen+clen;
    if(!want(name))continue;const ln=dv.getUint16(lho+26,true),lx=dv.getUint16(lho+28,true);const data=u8.subarray(lho+30+ln+lx,lho+30+ln+lx+csize);
    if(method===0)return data;if(method===8)return await inflateRaw(data);throw new Error("Unsupported compression in this .gp file.");}
  throw new Error("No score found inside this .gp file.");}
function gpxFiles(u8){
  const hdr=String.fromCharCode(u8[0],u8[1],u8[2],u8[3]);let data;
  if(hdr==="BCFS")data=u8.subarray(4);
  else if(hdr==="BCFZ"){let pos=4,cur=0,bit=8;const rb=()=>{if(bit>=8){if(pos>=u8.length)throw "eof";cur=u8[pos++];bit=0;}const v=(cur>>(7-bit))&1;bit++;return v;};
    const bits=n=>{let v=0;for(let i=n-1;i>=0;i--)v|=rb()<<i;return v;};const bitsR=n=>{let v=0;for(let i=0;i<n;i++)v|=rb()<<i;return v;};
    const lenB=[bits(8),bits(8),bits(8),bits(8)];const expected=(lenB[3]<<24)|(lenB[2]<<16)|(lenB[1]<<8)|lenB[0];const out=new Uint8Array(expected);let o=0;
    try{while(o<expected){if(rb()===1){const ws=bits(4);const off=bitsR(ws);const size=bitsR(ws);const src=o-off;const n=Math.min(off,size);for(let i=0;i<n&&o<expected;i++)out[o++]=out[src+i];}
      else{const size=bitsR(2);for(let i=0;i<size&&o<expected;i++)out[o++]=bits(8);}}}catch(e){if(e!=="eof")throw e;}
    data=out.subarray(4,o);}
  else throw new Error("This .gpx file isn't in a format Fretwork can read.");
  const gi=(o)=>(data[o+3]<<24)|(data[o+2]<<16)|(data[o+1]<<8)|data[o];const files={};const SEC=0x1000;let off=SEC;
  while(off+3<data.length){if(gi(off)===2){let name="";for(let i=0;i<127;i++){const c=data[off+4+i];if(!c)break;name+=String.fromCharCode(c);}
      const size=gi(off+0x8c);const parts=[];let sc=0;while(true){const sector=gi(off+0x94+4*sc++);if(sector===0||sc>100000)break;parts.push(data.subarray(sector*SEC,sector*SEC+SEC));}
      const buf=new Uint8Array(Math.min(size,parts.length*SEC));let w=0;for(const pt of parts){const n=Math.min(pt.length,buf.length-w);buf.set(pt.subarray(0,n),w);w+=n;if(w>=buf.length)break;}files[name]=buf;}
    off+=SEC;}
  return files;}
const utf8=u8=>{try{return new TextDecoder("utf-8").decode(u8);}catch(e){let s="";for(let i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);return s;}};
async function parseSong(u8,inflateRaw){
  const head=String.fromCharCode(u8[0],u8[1],u8[2],u8[3]);
  if(u8[0]===0x50&&u8[1]===0x4b){const x=await unzipEntry(u8,n=>/score\.gpif$/i.test(n),inflateRaw);return parseGpif(utf8(x));}
  if(head==="BCFZ"||head==="BCFS"){const f=gpxFiles(u8);const k=Object.keys(f).find(n=>/score\.gpif$/i.test(n));if(!k)throw new Error("No score found inside this .gpx file.");return parseGpif(utf8(f[k]));}
  if(/^\s*<\?xml|^\s*<GPIF/.test(utf8(u8.subarray(0,200))))return parseGpif(utf8(u8));
  return parseBinary(u8);}
/* ---------- timeline: repeats, ties, tempo changes ---------- */
function expandOrder(mbars){const out=[];let i=0,start=0,pass=1,guard=0;const done={};
  while(i<mbars.length&&guard++<20000){const h=mbars[i];
    if(h.open&&i!==start){start=i;pass=1;}
    if(h.alt&&!(h.alt&(1<<(pass-1)))){i++;continue;}
    out.push(i);
    if(h.jumps>0){const c=done[i]||0;if(c<h.jumps){done[i]=c+1;pass++;i=start;continue;}done[i]=0;}
    i++;}
  return out;}
function build(song,ti){
  const tr=song.tracks[ti];const order=expandOrder(song.mbars);let tick=0;const tp=[{tick:0,bpm:song.tempo>0?song.tempo:120}];
  const evs=new Map();const last={};const barTicks=[];const secs=[];
  for(const mi of order){const mb=song.mbars[mi];const L=mb.num*WHOLE/mb.den;barTicks.push(tick);
    mb.tempos.forEach(t=>tp.push({tick:tick+t.ratio*L,bpm:t.bpm}));
    for(const b of (tr.bars[mi]||[])){const at=tick+b.off;
      for(const n of b.notes){if(n.dead)continue;if(n.tie){const pv=last[n.s];if(pv)pv.end=Math.max(pv.end,at+b.dur);continue;}
        let e=evs.get(at);if(!e){e={tick:at,end:at+b.dur,notes:{},fx:null};evs.set(at,e);}e.end=Math.max(e.end,at+b.dur);e.notes[n.s]=n.fret;last[n.s]=e;
        if(n.fx&&Object.keys(n.fx).length){if(!e.fx)e.fx={};e.fx[n.s]=n.fx;}}}
    if(mb.marker)secs.push({tick:barTicks[barTicks.length-1],name:String(mb.marker).trim()});
    tick+=L;}
  tp.sort((a,b)=>a.tick-b.tick);const bpm0=tp[0].bpm;
  const secAt=t=>{let s=0;for(let i=0;i<tp.length;i++){const a=tp[i],nx=tp[i+1];const end=nx?Math.min(nx.tick,t):t;if(end>a.tick)s+=(end-a.tick)/Q*60/a.bpm;if(!nx||nx.tick>=t)break;}return s;};
  const beatOf=t=>Math.round(secAt(t)*bpm0/60*10000)/10000;
  const sorted=[...evs.values()].sort((a,b)=>a.tick-b.tick);const fx=sorted.map(e=>e.fx);
  const ev=sorted.map(e=>{const b=beatOf(e.tick);const row=[b,Math.max(.05,Math.round((beatOf(e.end)-b)*10000)/10000)];Object.keys(e.notes).forEach(s=>{row.push(+s,e.notes[s]);});return row;});
  const first=song.mbars[0]||{num:4,den:4};
  const lyr=lyricTimes(song,order,beatOf);
  const out={bpm:Math.round(bpm0),bpb:Math.max(1,Math.round(first.num*4/first.den)),total:beatOf(tick),bars:barTicks.map(beatOf),ev};
  if(fx.some(Boolean))out.fx=fx;const sc=secs.filter(s=>s.name).map(s=>({beat:beatOf(s.tick),name:s.name}));if(sc.length)out.secs=sc;if(lyr.length)out.lyr=lyr;return out;}
/* lyrics: each syllable lands on the next beat with notes in the lyrics track */
function lyricTimes(song,order,beatOf){let L=song.lyr;const map=new Map();
  /* lyrics stored on each beat (newer .gp files) win over the old five-line block */
  const bt=song.tracks.findIndex(t=>t.bars.some(bar=>(bar||[]).some(b=>b.ly)));
  if(bt>=0){L={track:bt,lines:[]};song.tracks[bt].bars.forEach((bar,mi)=>(bar||[]).forEach(b=>{if(!b.ly)return;const m=/^(.*?)(-?)$/.exec(b.ly.replace(/\s+/g," ").trim());map.set(mi+":"+b.off,{t:m[1],j:m[2]==="-",l:Math.floor(mi/4),k:map.size});}));}
  if(!L||!song.tracks[L.track])return [];const tr=song.tracks[L.track];
  L.lines.forEach((blk,bi)=>{const toks=[];String(blk.text).replace(/\[[^\]]*\]/g," ").split(/\r?\n/).forEach((ln,li)=>{const re=/([^\s-]+)(-?)/g;let m;while((m=re.exec(ln))){toks.push({t:m[1].replace(/\+/g," ").replace(/_/g," "),j:m[2]==="-",l:bi*100+li,k:toks.length});}});
    let k=0;for(let mi=Math.max(0,blk.bar-1);mi<song.mbars.length&&k<toks.length;mi++){for(const b of (tr.bars[mi]||[])){if(k>=toks.length)break;if(!b.notes.some(n=>!n.tie&&!n.dead))continue;const key=mi+":"+b.off;if(!map.has(key))map.set(key,toks[k]);k++;}}});
  if(!map.size)return [];const out=[];let tick=0;for(const mi of order){const mb=song.mbars[mi];const len=mb.num*WHOLE/mb.den;for(const b of (tr.bars[mi]||[])){const t=map.get(mi+":"+b.off);if(t)out.push({beat:beatOf(tick+b.off),t:t.t,j:t.j?1:0,l:t.l,k:t.k});}tick+=len;}
  return out;}
function toFretwork(song){
  const tracks=[];song.tracks.forEach((t,i)=>{if(t.drum||t.tuning.length!==6)return;const b=build(song,i);if(!b.ev.length)return;const o={name:t.name,tuning:t.tuning.slice(),capo:t.capo,ev:b.ev,bpm:b.bpm,bpb:b.bpb,total:b.total,bars:b.bars};if(b.fx)o.fx=b.fx;if(b.secs)o.secs=b.secs;if(b.lyr)o.lyr=b.lyr;tracks.push(o);});
  return {title:song.title,artist:song.artist,album:song.album||"",tracks,skipped:song.tracks.length-tracks.length};}
/* ---------- writer: Guitar Pro 5 (.gp5) for songs written in Fretwork ---------- */
/* spec: {title, artist, tempo, tuning (MIDI, low string first), num (beats per bar, quarter-note beats),
   bars: [{marker, beats: [{text (chord name), d (ticks: 3840 whole … 240 sixteenth, dotted allowed), notes: [{s (0 = low string), fret, tie}]}]}]} */
function writeGp5(spec){
  const out=[];const u8=v=>out.push(v&255),i8=u8;const i16=v=>{u8(v);u8(v>>8);};const i32=v=>{u8(v);u8(v>>8);u8(v>>16);u8(v>>24);};
  const enc=s=>{const b=[];for(const ch of String(s||"")){const c=ch.codePointAt(0);b.push(c<256?c:63);}return b;};
  const bss=(s,n)=>{const b=enc(s).slice(0,n);u8(b.length);for(let i=0;i<n;i++)u8(i<b.length?b[i]:0);};
  const ibss=s=>{const b=enc(s).slice(0,255);i32(b.length+1);u8(b.length);b.forEach(u8);};
  const zero=n=>{for(let i=0;i<n;i++)u8(0);};
  const tun=(spec.tuning||[40,45,50,55,59,64]).slice();const sc=tun.length;const num=Math.max(1,Math.min(32,spec.num||4));
  bss("FICHIER GUITAR PRO v5.10",30);
  [spec.title||"Untitled",spec.subtitle||"",spec.artist||"",spec.album||"","",spec.music||"","","",""].forEach(ibss);i32(0);
  i32(0);for(let i=0;i<5;i++){i32(1);i32(0);}                       // lyrics: none
  i32(100);i32(0);zero(11);                                          // master volume, equalizer
  [210,297,10,10,15,10,100].forEach(i32);u8(255);u8(1);              // page setup
  ["%title%","%subtitle%","%artist%","%album%","Words by %words%","Music by %music%","Words & Music by %WORDSMUSIC%","Copyright %copyright%","All Rights Reserved - International Copyright Secured","Page %N%/%P%"].forEach(ibss);
  ibss("Moderate");i32(Math.round(spec.tempo||100));u8(0);i8(0);i32(0);
  for(let c=0;c<64;c++){i32(c%16===9?-1:25);i8(c%16===9?13:13);i8(8);zero(4);zero(2);}
  for(let i=0;i<19;i++)i16(-1);i32(0);
  const bars=spec.bars.length?spec.bars:[{beats:[]}];
  i32(bars.length);i32(1);
  bars.forEach((b,i)=>{if(i)zero(1);let fl=i?0:0x43;if(b.marker)fl|=0x20;u8(fl);if(fl&1)i8(num);if(fl&2)i8(4);
    if(fl&0x20){ibss(b.marker);u8(255);u8(0);u8(0);u8(0);}if(fl&0x40){i8(0);i8(0);}if(fl&3)[2,2,2,2].forEach(u8);zero(1);u8(0);});
  zero(1);u8(8);bss(spec.track||"Guitar",40);i32(sc);for(let i=0;i<7;i++)i32(i<sc?tun[sc-1-i]:0);
  i32(1);i32(1);i32(2);i32(24);i32(spec.capo||0);u8(255);u8(0);u8(0);u8(0);
  i16(0x43);u8(0);u8(0);u8(0);i32(0);i32(0);i32(100);zero(12);i32(-1);i32(-1);i32(-1);i32(-1);zero(4);ibss("");ibss("");
  zero(1);
  const DUR={3840:[-2,0],2880:[-1,1],1920:[-1,0],1440:[0,1],960:[0,0],720:[1,1],480:[1,0],360:[2,1],240:[2,0],180:[3,1],120:[3,0]};
  const barLen=num*960;
  bars.forEach(b=>{let beats=(b.beats||[]).filter(x=>DUR[x.d]);let used=beats.reduce((a,x)=>a+x.d,0);
    if(used<barLen){const fill=[];let left=barLen-used;[3840,1920,960,480,240,120].forEach(d=>{while(left>=d){fill.push({d,notes:[]});left-=d;}});beats=beats.concat(fill);}
    i32(beats.length);
    beats.forEach(bt=>{const ns=(bt.notes||[]).filter(n=>n.s>=0&&n.s<sc).sort((a,c)=>c.s-a.s);const dv=DUR[bt.d];
      let fl=dv[1]?1:0;if(bt.text)fl|=4;if(!ns.length)fl|=0x40;u8(fl);if(fl&0x40)u8(2);i8(dv[0]);if(fl&4)ibss(bt.text);
      let mask=0;ns.forEach(n=>{mask|=1<<(7-(sc-n.s));});u8(mask);
      ns.forEach(n=>{u8(0x20);u8(n.tie?2:1);i8(n.tie?0:Math.max(0,Math.min(29,n.fret|0)));u8(0);});
      i16(0);});
    i32(0);u8(0);});
  return new Uint8Array(out);}
return {parseSong,parseBinary,parseGpif,gpxFiles,build,toFretwork,expandOrder,writeGp5};
})();
if(typeof module!=="undefined")module.exports=GP;
