/* ---------- 효과음 목록. 화면과 같은 상수에서 시각을 얻으므로 연출을 고쳐도 소리가 따라온다. ----------
 * index.html은 소리를 내지 않는다. record_guide.py가 film.cues를 읽어 sound.py로 소리를 만든다.
 * t: 영상 전체 기준 시각(초), kind: sound.py의 효과음 이름, n: 음 높이 순서, g: 크기 배율 */
const CUES=(()=>{const list=[];
 const on=(name,fn)=>{const s=SCENES.find(x=>x.name===name);fn((t,kind,n=0,g=1)=>list.push({t:s.at+t,kind,n,g}),s)};
 const typing=(add,a,dur,chars)=>{const n=Math.max(1,Math.min(chars,Math.round(dur/.075)));for(let i=0;i<n;i++)add(a+dur*i/n,'key',i)};
 SCENES.forEach(s=>{if(s.wipe)list.push({t:s.at,kind:'whoosh',n:0,g:1});
  // 단계를 마치면 랙의 칸이 차오르고, 켜질 때마다 한 음씩 올라간다
  if(s.active>=0){list.push({t:s.at+s.dur-1.7,kind:'move',n:0,g:.7},{t:s.at+s.dur-.95,kind:'dock',n:s.active*2,g:1})}});
 on('소개',add=>{typing(add,TYPE.a,TYPE.b-TYPE.a,DRAFT.length);typing(add,TYPE.c,TYPE.d-TYPE.c,PLAIN.length);typing(add,TYPE.d,TYPE.e-TYPE.d,FINAL.length);add(TYPE.e+.1,'chime',2)});
 on('Step 1',add=>{[CONF.port,CONF.root].forEach((t,i)=>{add(t,'move',0,.6);add(t+.5,'blip',2+i)});for(let i=0;i<8;i++)add(CONF.wall+.35+i*.1,'thud',i,.45);
  REQ.forEach((r,i)=>{add(r.t,'pop',i);const wall=r.stop==='wall',hit=r.t+(wall?.85:1.35);add(hit,r.stop?'thud':'ok',0,wall?1.2:1);if(r.stop)add(r.t+1.5,'error')})});
 on('Step 2',add=>{PERSON.forEach((p,i)=>add(1.3+i*.15,'thud',i,.7));[0,1].forEach(i=>add(GROUP_AT+i*.8,'pop',i*2));
  TRY.forEach(q=>{add(q.t,'move',0,.8);add(q.t+.8,q.ok?'ok':'error');add(q.t+1.8,'thud',0,.7)})});
 on('Step 3',add=>{add(PILL_POP,'pop',0);typing(add,PILL_POP+.3,PILL_END-PILL_POP-.4,APP.length);add(PILL_END+.1,'blip',3);
  DATA.boot.forEach((c,i)=>{add(BOOT(i),'blip',i,.6);add(BOOT(i)+.4,'chime',i,.6)});add(READY,'shimmer');add(LISTEN,'blip',5)});
 on('Step 4',add=>{NODES.forEach((n,i)=>{add(RUN(i),'blip',i,.5);add(RUN(i)+.45,i===3?'warn':'ok')});typing(add,RUN(4)+.3,.9,12);add(OFF,'drop');add(OFF+1.1,'error',0,1.2);add(OFF+2,'thud',0,1.2)});
 on('둘러보기',add=>FLYERS.forEach((f,i)=>add(f.land,'thud',i,.9)));
 on('Step 5',add=>{for(let i=0;i<5;i++)add(1.05+i*.12,'blip',i,.7);
  DATA.rows.forEach((r,i)=>{add(CUE(i)-.45,'move',0,.6);add(CUE(i),'thud',i,1.2);if(r.by==='cron'){add(CUE(i)+.12,'blip',i+1);[-1.6,-1.1].forEach((d,k)=>add(CUE(i)+d,'clock',k))}});add(CUE(4)+.7,'shimmer')});
 on('로그 회전',add=>{add(1.7,'riser');add(2.9,'warn');add(TURN,'move');add(TURN+.8,'thud',2);add(DROP,'drop');add(DROP+1.5,'chime',3)});
 on('연결',add=>{add(FLIP-.1,'whoosh',0,.8);for(let i=0;i<5;i++)add(JOIN+i*.03,'pop',i,.6);add(PIPE+.35,'shimmer')});
 on('결과',add=>{DATA.proofs.forEach((p,i)=>add(PROOF(i)+.1,'chime',i,.6));add(PROOF(7)+.7,'shimmer')});
 on('요약',add=>CUT.forEach((c,i)=>{if(i)add(c-.25,'whoosh',0,.6);add(c+.75,'pop',i*2)}));
 on('완성',add=>{for(let i=0;i<5;i++)add(.3+i*.12,'pop',i,.7);ROLL_AT.forEach((a,i)=>add(a,'move',i,.8));add(ROLL_AT[2]+ROLL_LEN*.8,'shimmer')});
 return list.sort((a,b)=>a.t-b.t)})();
/** 끝말이 멈추는 시각. 음악의 마지막 마디가 여기서 시작한다. */
const FINALE=LAST.at+ROLL_AT[2]+ROLL_LEN*.8;
