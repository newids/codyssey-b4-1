/* ---------- 장면 순서와 녹화용 창구. record_evaluation.py가 window.film을 읽는다. ---------- */
const DRAW={intro:drawIntro,outro:drawOutro},SCENES=DATA.scenes,LAST=SCENES[SCENES.length-1],DURATION=LAST.start+LAST.dur,WIPE=.5;
const drawScene=(s,t)=>(DRAW[s.id]||drawItem)(s,t);
const sceneAt=t=>{let i=0;while(i+1<SCENES.length&&SCENES[i+1].start<=t)i++;return i};
function render(t){t=clamp(t/DURATION)*DURATION;t=Math.min(DURATION-1e-4,t);const i=sceneAt(t),s=SCENES[i],l=t-s.start,p=i?seg(l,0,WIPE):1;
 if(p<1){drawScene(SCENES[i-1],SCENES[i-1].dur-1e-4);ctx.save();ctx.beginPath();ctx.rect(0,H*(1-p),W,H*p);ctx.clip();drawScene(s,l);ctx.restore()}else drawScene(s,l)}
/* 효과음은 화면과 같은 시각표에서 계산한다 */
const CUES=SCENES.flatMap(s=>{const add=(t,kind,n=0,g=1)=>({t:s.start+t,kind,n,g});
 if(s.id==='intro')return[...[...FIRST].map((_,i)=>add(T0+(i+1)*.13,'key',i)),...[...FIRST].map((_,i)=>add(T1+i*.07,'key',i)),...[...SECOND].map((_,i)=>add(T2+(i+1)*.11,'key',i)),add(T3,'chime',2),...GROUP.map((_,i)=>add(T3-.5+i*.15,'pop',i))];
 if(s.id==='outro')return[add(0,'whoosh'),...ROLL.map((a,i)=>add(a,'move',i)),add(ROLL[1]+ROLLED*.8,'shimmer'),...[0,1,2].map(i=>add(3.05+i*.2,'pop',i))];
 return[add(0,'whoosh',0,.7),add(.35,'pop',+s.id[2]-1),add(s.q-SHUT,'move'),...HITS[s.id].map(([k,d,kind,n])=>add(s.lines[k].at+d,kind,n,.85))]}).sort((a,b)=>a.t-b.t);
const FINALE=LAST.start+ROLL[1]+ROLLED*.8;
const GLYPHS=[...new Set(document.scripts[0].textContent)].join('');
const ready=Promise.race([Promise.all([400,500,600,700].map(w=>document.fonts.load(w+' 40px "IBM Plex Sans KR"',GLYPHS)).concat([400,500,600].map(w=>document.fonts.load(w+' 40px "IBM Plex Mono"',GLYPHS)))).catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);
window.film={duration:DURATION,scenes:SCENES.map(s=>({name:s.id,at:s.start,dur:s.dur,q:s.q,lines:s.lines.map(l=>l.at)})),cues:CUES,finale:FINALE,render,ready};
render(0);
