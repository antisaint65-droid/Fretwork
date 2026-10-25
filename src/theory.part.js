
/* ===================== THEORY (pure, no DOM) ===================== */
var Theory=(function(){
"use strict";
const OPEN=[40,45,50,55,59,64]; // low E .. high e
const NOTES=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const ALT={"Db":1,"Eb":3,"Gb":6,"Ab":8,"Bb":10,"Cb":11,"Fb":4,"E#":5,"B#":0};
function pcOf(n){if(n in ALT)return ALT[n];return NOTES.indexOf(n);}
const IVN={0:"1",1:"b2",2:"2",3:"b3",4:"3",5:"4",6:"b5",7:"5",8:"b6",9:"6",10:"b7",11:"7"};
const TYPES={
  "":{n:"major",iv:[0,4,7]}, "m":{n:"minor",iv:[0,3,7]}, "7":{n:"dominant 7",iv:[0,4,7,10]},
  "maj7":{n:"major 7",iv:[0,4,7,11]}, "m7":{n:"minor 7",iv:[0,3,7,10]}, "sus2":{n:"sus2",iv:[0,2,7]},
  "sus4":{n:"sus4",iv:[0,5,7]}, "add9":{n:"add 9",iv:[0,4,7,14]}, "6":{n:"6",iv:[0,4,7,9]},
  "m6":{n:"minor 6",iv:[0,3,7,9]}, "9":{n:"dominant 9",iv:[0,4,7,10,14]}, "maj9":{n:"major 9",iv:[0,4,7,11,14]},
  "m9":{n:"minor 9",iv:[0,3,7,10,14]}, "7sus4":{n:"7 sus4",iv:[0,5,7,10]}, "dim":{n:"diminished",iv:[0,3,6]},
  "dim7":{n:"diminished 7",iv:[0,3,6,9]}, "m7b5":{n:"half-diminished",iv:[0,3,6,10]}, "aug":{n:"augmented",iv:[0,4,8]},
  "5":{n:"power chord",iv:[0,7]}, "mmaj7":{n:"minor-major 7",iv:[0,3,7,11]}, "add11":{n:"add 11",iv:[0,4,7,17]},
  "11":{n:"11",iv:[0,7,10,14,17]}, "13":{n:"13",iv:[0,4,10,21]}
};
const TYPE_ORDER=["","m","7","maj7","m7","sus2","sus4","add9","6","m6","9","maj9","m9","7sus4","dim","dim7","m7b5","aug","5","mmaj7","add11","11","13"];
const ALIAS={"maj":"","M":"","major":"","min":"m","mi":"m","-":"m","minor":"m","°":"dim","o":"dim","+":"aug","#5":"aug","sus":"sus4","M7":"maj7","Maj7":"maj7","ma7":"maj7","Δ":"maj7","Δ7":"maj7","j7":"maj7",
  "min7":"m7","mi7":"m7","-7":"m7","ø":"m7b5","ø7":"m7b5","m7(b5)":"m7b5","min7b5":"m7b5","°7":"dim7","o7":"dim7","add2":"add9","2":"sus2","4":"sus4","sus7":"7sus4","7sus":"7sus4","dom7":"7",
  "M9":"maj9","Maj9":"maj9","min9":"m9","-9":"m9","min6":"m6","-6":"m6","mM7":"mmaj7","m(maj7)":"mmaj7","minmaj7":"mmaj7","69":"6","6/9":"6","add4":"add11","7#9":"7","7b9":"7","9sus4":"7sus4","m11":"m7","maj13":"maj7","m13":"m7","7b5":"7","aug7":"7","+7":"7","sus2sus4":"sus2","5th":"5"};
const CURATED={
  "E":{f:[0,2,2,1,0,0],g:[0,2,3,1,0,0]}, "Em":{f:[0,2,2,0,0,0],g:[0,2,3,0,0,0]}, "A":{f:[-1,0,2,2,2,0],g:[0,0,1,2,3,0]},
  "Am":{f:[-1,0,2,2,1,0],g:[0,0,2,3,1,0]}, "D":{f:[-1,-1,0,2,3,2],g:[0,0,0,1,3,2]}, "Dm":{f:[-1,-1,0,2,3,1],g:[0,0,0,2,3,1]},
  "G":{f:[3,2,0,0,0,3],g:[2,1,0,0,0,3]}, "C":{f:[-1,3,2,0,1,0],g:[0,3,2,0,1,0]}, "E7":{f:[0,2,0,1,0,0],g:[0,2,0,1,0,0]},
  "A7":{f:[-1,0,2,0,2,0],g:[0,0,2,0,3,0]}, "B7":{f:[-1,2,1,2,0,2],g:[0,2,1,3,0,4]}, "D7":{f:[-1,-1,0,2,1,2],g:[0,0,0,2,1,3]},
  "G7":{f:[3,2,0,0,0,1],g:[3,2,0,0,0,1]}, "C7":{f:[-1,3,2,3,1,0],g:[0,3,2,4,1,0]}, "Fmaj7":{f:[-1,-1,3,2,1,0],g:[0,0,3,2,1,0]},
  "Cadd9":{f:[-1,3,2,0,3,0],g:[0,2,1,0,3,0]}, "Asus2":{f:[-1,0,2,2,0,0],g:[0,0,1,2,0,0]}, "Asus4":{f:[-1,0,2,2,3,0],g:[0,0,1,2,3,0]},
  "Dsus2":{f:[-1,-1,0,2,3,0],g:[0,0,0,1,3,0]}, "Dsus4":{f:[-1,-1,0,2,3,3],g:[0,0,0,1,3,4]}, "Esus4":{f:[0,2,2,2,0,0],g:[0,2,3,4,0,0]},
  "F":{f:[1,3,3,2,1,1],g:[1,3,4,2,1,1],barre:{fret:1,from:0,to:5}}, "Bm":{f:[-1,2,4,4,3,2],g:[0,1,3,4,2,1],barre:{fret:2,from:1,to:5}},
  "Am7":{f:[-1,0,2,0,1,0],g:[0,0,2,0,1,0]}, "Em7":{f:[0,2,0,0,0,0],g:[0,2,0,0,0,0]}, "Cmaj7":{f:[-1,3,2,0,0,0],g:[0,3,2,0,0,0]},
  "Dmaj7":{f:[-1,-1,0,2,2,2],g:[0,0,0,1,2,3]}, "Amaj7":{f:[-1,0,2,1,2,0],g:[0,0,2,1,3,0]}, "Dm7":{f:[-1,-1,0,2,1,1],g:[0,0,0,2,1,1]},
  "E5":{f:[0,2,2,-1,-1,-1],g:[0,1,2,0,0,0]}, "A5":{f:[-1,0,2,2,-1,-1],g:[0,0,1,2,0,0]}
};
const SCALES=[
  ["Major (Ionian)",[0,2,4,5,7,9,11]],["Natural minor (Aeolian)",[0,2,3,5,7,8,10]],["Minor pentatonic",[0,3,5,7,10]],["Major pentatonic",[0,2,4,7,9]],
  ["Blues",[0,3,5,6,7,10]],["Major blues",[0,2,3,4,7,9]],["Dorian",[0,2,3,5,7,9,10]],["Mixolydian",[0,2,4,5,7,9,10]],["Phrygian",[0,1,3,5,7,8,10]],
  ["Lydian",[0,2,4,6,7,9,11]],["Locrian",[0,1,3,5,6,8,10]],["Harmonic minor",[0,2,3,5,7,8,11]],["Melodic minor",[0,2,3,5,7,9,11]],
  ["Phrygian dominant",[0,1,4,5,7,8,10]],["Whole tone",[0,2,4,6,8,10]],["Chromatic",[0,1,2,3,4,5,6,7,8,9,10,11]]
];
function midiName(m){return NOTES[((m%12)+12)%12]+(Math.floor(m/12)-1);}
function parseChord(raw){
  if(!raw)return null;const s=String(raw).trim().replace(/♯/g,"#").replace(/♭/g,"b");
  const m=/^([A-G])([#b]?)([^\/\s]*)(?:\/([A-G][#b]?))?$/.exec(s);if(!m)return null;
  const root=pcOf(m[1]+m[2]);if(root<0)return null;let q=m[3]||"";
  if(!(q in TYPES)){if(q in ALIAS)q=ALIAS[q];else{const q2=q.replace(/[()]/g,"");if(q2 in TYPES)q=q2;else if(q2 in ALIAS)q=ALIAS[q2];else return null;}}
  let bass=null;if(m[4]){bass=pcOf(m[4]);if(bass<0)return null;if(bass===root)bass=null;}
  const rootName=m[1]+m[2];
  return {root,type:q,bass,rootName,name:rootName+q+(bass!=null?"/"+m[4]:""),key:NOTES[root]+q+(bass!=null?"/"+NOTES[bass]:"")};
}
function chordPcs(p){const s=new Set(TYPES[p.type].iv.map(i=>(p.root+i)%12));if(p.bass!=null)s.add(p.bass);return [...s];}
function chordTitle(p){return p.rootName+" "+TYPES[p.type].n+(p.bass!=null?" over "+NOTES[p.bass]:"");}
function fingerize(f,barre){
  const g=[0,0,0,0,0,0];const notes=[];f.forEach((x,i)=>{if(x>0)notes.push({i,x});});if(!notes.length)return g;
  const minF=Math.min(...notes.map(n=>n.x));let next=1;
  if(barre){notes.forEach(n=>{if(n.x===barre.fret&&n.i>=barre.from&&n.i<=barre.to)g[n.i]=1;});next=2;}
  notes.filter(n=>!g[n.i]).sort((a,b)=>a.x-b.x||a.i-b.i).forEach(n=>{let want=n.x-minF+1;if(barre)want=Math.max(want,2);const fg=Math.min(4,Math.max(next,want));g[n.i]=fg;next=fg+1;});
  return g;
}
const vcache={};
function voicings(p,tun){tun=tun||OPEN;const std=tun.every((m,i)=>m===OPEN[i]);const ck=p.key+"@"+tun.join(",");
  if(vcache[ck])return vcache[ck];
  const iv=TYPES[p.type].iv;const pcs=new Set(chordPcs(p));
  const req=new Set();iv.forEach(i=>{const pc=(p.root+i)%12;if(i===7&&iv.length>=4)return;if((i===14||i===21||i===17)&&false)return;req.add(pc);});
  if(p.type==="11"||p.type==="13"){req.clear();req.add(p.root);iv.slice(-2).forEach(i=>req.add((p.root+i)%12));}
  const bassPc=p.bass!=null?p.bass:p.root;if(p.bass!=null)req.add(p.bass);
  const fifth=(p.root+7)%12;const minStr=p.type==="5"?2:(req.size>=4?4:3);
  const cands=[];const seen=new Set();
  for(let base=0;base<=12;base++){
    const lo=base===0?1:base,hi=lo+3;
    const opts=tun.map(o=>{const a=[-1];if(base<=3&&pcs.has(o%12))a.push(0);for(let f=lo;f<=hi;f++)if(pcs.has((o+f)%12))a.push(f);return a;});
    const cur=[0,0,0,0,0,0];
    (function rec(i){if(i===6){test(cur.slice());return;}for(const f of opts[i]){cur[i]=f;rec(i+1);}})(0);
  }
  function test(v){
    const key=v.join(",");if(seen.has(key))return;seen.add(key);
    const first=v.findIndex(x=>x>=0);if(first<0)return;
    for(let i=first;i<6;i++)if(v[i]<0)return;
    const sounded=6-first;if(sounded<minStr)return;
    if((tun[first]+v[first])%12!==bassPc)return;
    const have=new Set();for(let i=first;i<6;i++)have.add((tun[i]+v[i])%12);for(const q of req)if(!have.has(q))return;
    const fr=v.filter(x=>x>0);const minF=fr.length?Math.min(...fr):0,maxF=fr.length?Math.max(...fr):0;
    if(maxF-minF>3)return;
    let fingers=fr.length,barre=null;
    if(fr.length>4){
      const at=[];v.forEach((x,i)=>{if(x===minF)at.push(i);});
      if(at.length>=2){const from=at[0],to=at[at.length-1];let ok=true;for(let i=from;i<=to;i++)if(v[i]<minF)ok=false;
        if(ok){barre={fret:minF,from,to};fingers=1+fr.length-at.length;}}
    }
    if(fingers>4)return;
    const opens=v.filter(x=>x===0).length;
    let sc=minF*0.9-sounded*1.1+(maxF-minF)*0.35;
    if(maxF<=4)sc-=opens*0.45;else sc+=opens*1.6;
    if(fingers===4)sc+=0.5;if(barre)sc+=0.8;if(first<=1)sc-=0.4;
    if(pcs.has(fifth)&&!have.has(fifth))sc+=0.4;
    cands.push({f:v,barre,pos:fr.length?minF:0,score:sc});
  }
  cands.sort((a,b)=>a.score-b.score);
  const out=[];const cur=std?CURATED[p.key]:null;
  if(cur)out.push({f:cur.f,g:cur.g,barre:cur.barre||null,pos:Math.min(...cur.f.filter(x=>x>0).concat([99]))});
  for(const c of cands){if(out.length>=4)break;
    if(cur&&c.f.join()===cur.f.join())continue;
    if(out.some(o=>Math.abs((o.pos===99?0:o.pos)-c.pos)<2))continue;
    out.push({f:c.f,g:fingerize(c.f,c.barre),barre:c.barre,pos:c.pos});}
  if(!out.length&&cands.length){const c=cands[0];out.push({f:c.f,g:fingerize(c.f,c.barre),barre:c.barre,pos:c.pos});}
  out.forEach(o=>o.tun=tun);vcache[ck]=out;return out;
}
/* ---- ASCII tab + chord sheet parser ---- */
const TABCH=/^[-0-9|hpbrxXs\/\\~.*()<>^=tTvV\s]+$/;
function stripLabel(line){const m=/^\s*([A-Ga-g][#b]?)?\s*(\|\||\||:)?/.exec(line);return {label:m&&m[1]?m[1]:"",body:line.slice(m?m[0].length:0)};}
function isTabLine(line){
  if(!line||line.trim().length<6)return false;const {body}=stripLabel(line);const b=body.replace(/\s+$/,"");if(b.length<5)return false;
  if(!TABCH.test(b))return false;const dashes=(b.match(/-/g)||[]).length;return dashes>=4&&dashes/b.length>=0.35;
}
function parseTab(text){
  const lines=String(text||"").replace(/\r/g,"").split("\n");
  const events=[];let tOff=0;let blocks=0;let i=0;let labels=null;const segs=[];
  while(i<lines.length){
    if(!isTabLine(lines[i])){i++;continue;}
    let j=i;while(j<lines.length&&isTabLine(lines[j]))j++;
    const grp=lines.slice(i,j);i=j;
    for(let k=0;k+6<=grp.length;k+=6){
      if(!labels)labels=grp.slice(k,k+6).map(l=>stripLabel(l).label);
      const rows=grp.slice(k,k+6).map(l=>stripLabel(l).body.replace(/\s+$/,""));
      const maxLen=Math.max(...rows.map(r=>r.length));let t=0;blocks++;
      const isDig=(r,c)=>c>=0&&c<rows[r].length&&rows[r][c]>="0"&&rows[r][c]<="9";
      const bounds=[0];
      for(let c=0;c<maxLen;c++){
        let anyDig=false,anyBar=false;for(let r=0;r<6;r++){if(isDig(r,c))anyDig=true;if(rows[r][c]==="|")anyBar=true;}
        if(!anyDig&&anyBar){bounds.push(t);continue;}
        const notes=[];
        for(let r=0;r<6;r++){
          if(isDig(r,c)&&!isDig(r,c-1)){let s=rows[r][c];if(isDig(r,c+1)){const two=+(s+rows[r][c+1]);if(two<=24)s=String(two);}
            const fret=+s;const strIdx=5-r;notes.push({row:r,s:strIdx,fret,m:OPEN[strIdx]+fret});}
        }
        if(notes.length)events.push({t:tOff+t,notes});
        t++;
      }
      bounds.push(t);
      const bs=[...new Set(bounds)].sort((a,b)=>a-b);
      for(let q=1;q<bs.length;q++){const a=bs[q-1],b=bs[q];if(b-a>=3)segs.push({a:tOff+a,b:tOff+b});}
      tOff+=t+3;
    }
  }
  return {events,length:tOff,blocks,labels,segs};
}
/* ---- rhythm: turn tab columns into beats using bar lines, tempo and time signature ---- */
function tabRhythm(parsed,text){
  const ev=parsed.events;const src=String(text||"");
  const prose=src.replace(/\r/g,"").split("\n").filter(l=>!isTabLine(l)).join("\n");
  let bpb=4;const ts=/(?:^|[\s(])([2-7]|9|12)\s*\/\s*(4|8)(?=[\s),.]|$)/m.exec(prose);if(ts)bpb=+ts[1];
  let bpm=0;const tm=/(?:tempo|bpm)\s*[:=]?\s*(\d{2,3})/i.exec(prose)||/(\d{2,3})\s*bpm/i.exec(prose)||/[♩q]\s*=\s*(\d{2,3})/i.exec(prose);
  if(tm)bpm=+tm[1];if(!(bpm>=30&&bpm<=300))bpm=0;
  let segs=(parsed.segs||[]).slice();
  const widths=segs.map(s=>s.b-s.a).sort((a,b)=>a-b);const med=widths.length?widths[Math.floor(widths.length/2)]:0;
  if(med>0&&segs.length>1){const out=[];segs.forEach(s=>{const w=s.b-s.a;const n=Math.max(1,Math.round(w/med));if(n>1){for(let q=0;q<n;q++)out.push({a:s.a+w*q/n,b:s.a+w*(q+1)/n});}else out.push(s);});segs=out;}
  if(segs.length<=1||!ev.length){
    const gaps=[];for(let q=1;q<ev.length;q++){const g=ev[q].t-ev[q-1].t;if(g>0&&g<=8)gaps.push(g);}
    const cnt={};gaps.forEach(g=>cnt[g]=(cnt[g]||0)+1);let unit=2,best=0;for(const g in cnt)if(cnt[g]>best){best=cnt[g];unit=+g;}
    const cpb=unit*2;const t0=ev.length?ev[0].t:0;ev.forEach(e=>{e.beat=Math.round(((e.t-t0)/cpb)*4)/4;});
  }else{
    const evAt=new Set(ev.map(e=>e.t));const segOf=e=>{let si=segs.findIndex(s=>e.t>=s.a&&e.t<s.b);if(si<0){si=segs.findIndex(s=>e.t<s.b);if(si<0)si=segs.length-1;}return si;};
    const inSeg={};ev.forEach(e=>{const si=segOf(e);(inSeg[si]=inSeg[si]||[]).push(e.t);});
    const segW=segs.map((s,si)=>{const lead=(!evAt.has(Math.round(s.a))&&(s.b-s.a)>=5)?1:0;let w=Math.max(1,(s.b-s.a)-lead);const ts=inSeg[si]||[];
      if(ts.length>=3){const g=[];for(let q=1;q<ts.length;q++)g.push(ts[q]-ts[q-1]);if(g.every(x=>x===g[0])){const nw=g[0]*ts.length;if(Math.abs(nw-w)<=0.35*w)w=nw;}}
      return {lead,w};});
    ev.forEach(e=>{const si=segOf(e);
      const s=segs[si];const lead=segW[si].lead;const w=segW[si].w;
      const x=Math.max(0,Math.min(1,(e.t-s.a-lead)/w))*bpb;const g4=Math.round(x*4)/4,g3=Math.round(x*3)/3;
      const q=Math.abs(g4-x)<=Math.abs(g3-x)+0.02?g4:g3;e.bar=si;e.beat=si*bpb+Math.min(q,bpb-0.0625);});
    const first=Math.floor(ev[0].beat/bpb)*bpb;ev.forEach(e=>e.beat-=first);
  }
  for(let q=1;q<ev.length;q++)if(ev[q].beat<=ev[q-1].beat)ev[q].beat=ev[q-1].beat+0.125;
  for(let q=0;q<ev.length;q++){const nx=ev[q+1];ev[q].dur=nx?Math.min(nx.beat-ev[q].beat,bpb):Math.min(2,bpb);}
  const last=ev[ev.length-1];const total=last?Math.ceil((last.beat+last.dur)/bpb)*bpb:bpb;
  return {bpm:bpm||90,bpmFound:!!bpm,bpb,total};
}
function parseChordSheet(text){
  const out=[];const lines=String(text||"").replace(/\r/g,"").split("\n");
  for(const line of lines){
    if(isTabLine(line))continue;
    const br=line.match(/\[([^\]\s]{1,10})\]/g);
    if(br){let any=false;br.forEach(b=>{const p=parseChord(b.slice(1,-1));if(p){out.push(p.name);any=true;}});if(any)continue;}
    const toks=line.trim().split(/\s+/).filter(t=>t&&!/^(\||x\d+|\d+x|\(x?\d+\)|[-–—:|.,]+|N\.?C\.?)$/i.test(t));
    if(!toks.length||toks.length>16)continue;
    const ps=toks.map(t=>parseChord(t.replace(/[(),*]/g,"")));
    if(ps.every(Boolean))ps.forEach(p=>out.push(p.name));
  }
  return out;
}
/* ---- rebuild monospaced text from PDF text runs (pdf.js items) ---- */
function pdfItemsToText(pages){
  const out=[];
  for(const raw of pages){
    const its=raw.filter(i=>i&&typeof i.str==="string"&&i.str.length&&isFinite(i.x)&&isFinite(i.y));
    if(!its.length)continue;
    const widths=(arr)=>arr.filter(i=>i.str.length>=2&&i.w>0).map(i=>i.w/i.str.length).sort((a,b)=>a-b);
    let cws=widths(its.filter(i=>/--/.test(i.str)));if(cws.length<3)cws=widths(its);
    const cw=cws.length?cws[Math.floor(cws.length/2)]:5;
    const tabItems=its.filter(i=>/--/.test(i.str));
    const minX=Math.min(...(tabItems.length?tabItems:its).map(i=>i.x),...its.map(i=>i.x));
    its.sort((a,b)=>b.y-a.y||a.x-b.x);
    const lines=[];
    for(const it of its){const L=lines[lines.length-1];const tol=Math.max(1.5,(it.h||cw*1.7)*0.4);
      if(L&&Math.abs(L.y-it.y)<=tol)L.items.push(it);else lines.push({y:it.y,h:it.h||cw*1.7,items:[it]});}
    const gaps=[];for(let k=1;k<lines.length;k++)gaps.push(lines[k-1].y-lines[k].y);
    const sg=gaps.slice().sort((a,b)=>a-b);const lineGap=sg.length?sg[Math.floor(sg.length*0.3)]:12;
    lines.forEach((L,k)=>{
      if(k>0&&lines[k-1].y-L.y>lineGap*1.7)out.push("");
      L.items.sort((a,b)=>a.x-b.x);let s="",prev=null;
      for(const it of L.items){const col=Math.max(0,Math.round((it.x-minX)/cw));const touching=prev&&it.x-(prev.x+prev.w)<cw*0.35;
        if(!touching&&col>s.length)s+=" ".repeat(col-s.length);s+=it.str;prev=it;}
      out.push(s.replace(/\s+$/,""));
    });
    out.push("");
  }
  return out.join("\n").replace(/\n{3,}/g,"\n\n");
}
/* ---- tunings ---- */
const TUNINGS=[["Standard","E A D G B E"],["Half step down","Eb Ab Db Gb Bb Eb"],["Whole step down","D G C F A D"],["C# standard","C# F# B E G# C#"],["C standard","C F Bb Eb G C"],["B standard","B E A D F# B"],
  ["Drop D","D A D G B E"],["Double drop D","D A D G B D"],["Drop C#","C# G# C# F# A# D#"],["Drop C","C G C F A D"],["Drop B","B F# B E G# C#"],["Drop A","A E A D F# B"],
  ["Open G","D G D G B D"],["Open D","D A D F# A D"],["Open E","E B E G# B E"],["Open A","E A E A C# E"],["Open C","C G C G C E"],["Open D minor","D A D F A D"],["Open G minor","D G D G Bb D"],["DADGAD","D A D G A D"]];
function fitTuning(pcs){return pcs.map((pc,i)=>{const b=OPEN[i];let best=null;for(let m=b-8;m<=b+4;m++){if(((m%12)+12)%12!==pc)continue;if(best===null||Math.abs(m-b)<Math.abs(best-b))best=m;}return best;});}
const TUN_PRESETS=TUNINGS.map(([name,notes])=>({name,notes,tun:fitTuning(notes.split(/\s+/).map(pcOf))}));
function sameTuning(a,b){return !!a&&!!b&&a.length===6&&a.every((m,i)=>m===b[i]);}
function uniformShift(t){if(!t)return 0;const k=t[0]-OPEN[0];return t.every((m,i)=>m-OPEN[i]===k)?k:null;}
function tuningName(t){const p=TUN_PRESETS.find(q=>sameTuning(q.tun,t));return p?p.name:t.map(m=>NOTES[((m%12)+12)%12]).join(" ");}
function tuningNotes(t){const p=TUN_PRESETS.find(q=>sameTuning(q.tun,t));return p?p.notes:t.map(m=>NOTES[((m%12)+12)%12]).join(" ");}
function normNote(x){if(!x)return null;let n=String(x).replace(/♯/g,"#").replace(/♭/g,"b");n=n[0].toUpperCase()+n.slice(1);const pc=pcOf(n);return pc<0?null:pc;}
function presetT(name){const p=TUN_PRESETS.find(q=>q.name===name);return p?{tun:p.tun.slice(),name:p.name}:null;}
function shiftStd(k,name){return {tun:OPEN.map(m=>m+k),name};}
function tuningFromPhrase(s,strict){
  if(/double[\s-]*drop[\s-]*d\b/i.test(s))return presetT("Double drop D");
  let m=/\bdrop(?:ped)?[\s-]*([A-Ga-g](?:#|b|♯|♭)?)(?![a-z])/i.exec(s);
  if(m){const pc=normNote(m[1]);if(pc!=null){let k=((pc-2)%12+12)%12;if(k>5)k-=12;const t=OPEN.map(x=>x+k);t[0]-=2;return {tun:t,name:"Drop "+NOTES[pc]};}}
  if(/\bdadgad\b/i.test(s))return presetT("DADGAD");
  m=/\bopen[\s-]*([A-G](?:#|b)?)(\s*m(?:in(?:or)?)?\b)?/i.exec(s);
  if(m){const pc=normNote(m[1]);if(pc!=null){const r=presetT("Open "+NOTES[pc]+(m[2]?" minor":""))||presetT("Open "+NOTES[pc]);if(r)return r;}}
  if(/(half|1\/2|½)[\s-]*(a[\s-]*)?step[\s-]*down|down[\s-]*(a[\s-]*)?(half|1\/2|½)[\s-]*step|\b(e♭|eb|d#)[\s-]*(standard|tuning)\b|tuned[\s-]*down[\s-]*(a[\s-]*)?half/i.test(s))return shiftStd(-1,"Half step down");
  if(/(whole|full|1)[\s-]*step[\s-]*down|down[\s-]*(a[\s-]*)?(whole|full)[\s-]*step|\bd[\s-]*standard\b/i.test(s))return shiftStd(-2,"Whole step down");
  if(/\b(c#|db|c♯|d♭)[\s-]*standard\b/i.test(s))return shiftStd(-3,"C# standard");
  if(/\bc[\s-]*standard\b/i.test(s))return shiftStd(-4,"C standard");
  if(/\bb[\s-]*standard\b/i.test(s))return shiftStd(-5,"B standard");
  if(strict&&/\b(e[\s-]*)?standard\b/i.test(s))return shiftStd(0,"Standard");
  return null;
}
function tuningFromNotes(rest){
  const toks=(rest.match(/[A-G](?:#|b|♯|♭)?/g)||[]);if(toks.length<6||toks.length>7)return null;
  const six=toks.slice(0,6).map(normNote);if(six.some(x=>x==null))return null;
  const a=fitTuning(six),b=fitTuning(six.slice().reverse());const cost=t=>t.reduce((s,m,i)=>s+Math.abs(m-OPEN[i]),0);
  const t=cost(b)<cost(a)?b:a;return {tun:t,name:tuningName(t)};
}
function detectTuning(text,labels){
  const t=String(text||"");let capo=0;
  if(!/no\s*capo/i.test(t)){const cm=/\bcapo\b\s*(?:[:=\-–]|on|at)?\s*(?:the\s*)?(?:fret\s*)?(\d{1,2})/i.exec(t)||/(\d{1,2})(?:st|nd|rd|th)?\s*fret\s*capo/i.exec(t);if(cm)capo=Math.min(12,+cm[1]);}
  const lines=t.replace(/\r/g,"").split("\n");let r=null;
  for(const line of lines){const m=/tun(?:ing|ed)\b\s*[:\-–=]?\s*(.*)$/i.exec(line);if(!m)continue;const rest=m[1].trim();
    r=tuningFromPhrase(line,true)||tuningFromNotes(rest);if(r)break;}
  if(!r){for(const line of lines.slice(0,14)){if(isTabLine(line))continue;r=tuningFromPhrase(line,false);if(r)break;}}
  if(!r&&labels&&labels.length===6&&labels.every(Boolean)){const pcs=labels.slice().reverse().map(normNote);
    if(pcs.every(x=>x!=null)){const t=fitTuning(pcs);const ok=t.every((m,i)=>m>=OPEN[i]-7&&m<=OPEN[i]+2)&&t.every((m,i)=>!i||m>t[i-1]);if(ok&&!sameTuning(t,OPEN))r={tun:t,name:tuningName(t)};}}
  return {tuning:r?r.tun:null,name:r?r.name:"Standard",capo};
}
return {tabRhythm,TUN_PRESETS,fitTuning,sameTuning,uniformShift,tuningName,tuningNotes,detectTuning,pdfItemsToText,OPEN,NOTES,IVN,TYPES,TYPE_ORDER,SCALES,CURATED,pcOf,midiName,parseChord,chordPcs,chordTitle,voicings,fingerize,parseTab,parseChordSheet,isTabLine};
})();
