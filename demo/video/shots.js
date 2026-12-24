/* ---------- 연출 모음 ----------
 * video-shotcraft(https://github.com/Vincentwei1021/video-shotcraft, Apache-2.0)의 레시피 문서를 참고해
 * 이 필름의 캔버스와 증빙 자료에 맞게 새로 구현했다. 제목의 괄호가 참고한 레시피 이름이다. */

/* ---------- 소개: 썼다 지우고 고쳐 쓰는 제목 (typewriter-moves) ---------- */
const PLAIN='사람이 매번 봅니다',PITCH='스스로 점검합니다',DRAFT=keystrokes(PLAIN),FINAL=keystrokes(PITCH);
// 망설임 없이 치고, 멈춰서 깜박이고, 지운 뒤 더 빠르게 고쳐 쓴다
const TYPE=(()=>{const a=1.2,b=a+DRAFT.length*2*F,c=b+20*F,d=c+PLAIN.length*2.4*F,e=d+FINAL.length*1.5*F;return{a,b,c,d,e}})();
function headline(t){if(t<TYPE.b)return DRAFT[Math.floor(clamp((t-TYPE.a)/(TYPE.b-TYPE.a))*(DRAFT.length-1))];if(t<TYPE.c)return PLAIN;
 if(t<TYPE.d)return PLAIN.slice(0,PLAIN.length-Math.floor((t-TYPE.c)/(TYPE.d-TYPE.c)*PLAIN.length));return FINAL[Math.floor(clamp((t-TYPE.d)/(TYPE.e-TYPE.d))*(FINAL.length-1))]}
function drawOpen(t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);const p=seg(t,.2,.8,out);fade(p,()=>text('서버 상태를',100,430+(1-p)*40,124,C.white,{w:700}));
 if(t>.9){const s=headline(t),blink=x=>Math.floor((t-x)/(4*F))%2===0,busy=t<TYPE.b||(t>=TYPE.c&&t<TYPE.e);text(s,100,590,124,C.white,{w:700});if(busy||(t<TYPE.c?blink(TYPE.b):t<TYPE.e+16*F&&blink(TYPE.e)))box(112+width(s,124,{w:700}),530,12,116,3,C.white)}
 fade(seg(t,TYPE.e+.3,TYPE.e+.8),()=>text('B4-1 수행 과정과 결과',104,730,40,C.pale,{w:500}));fade(seg(t,TYPE.e+.5,TYPE.e+1.1),()=>rack([],-1,t,{dark:1}))}

/* ---------- 둘러보기: 완성한 서버 위를 낮게 날며 훑는다 (graze-face-tour) ---------- */
const TOUR_H=66,PATH=[[0,{px:420,py:480,rx:58,rz:-22,s:2.2}],[3,{px:1120,py:500,rx:56,rz:-13,s:2.1}],[6,{px:900,py:700,rx:55,rz:10,s:2}],[9,{px:760,py:980,rx:50,rz:14,s:1.85}],[11.2,{px:860,py:745,rx:10,rz:0,s:.86}],[13.4,{px:860,py:745,rx:7,rz:0,s:.87}]];
/** 지점마다 멈추지 않도록 이웃한 지점의 기울기를 이어서 지난다 */
function flight(t){const i=Math.max(0,PATH.findIndex((k,j)=>j+1===PATH.length-1||t<PATH[j+1][0])),n=PATH.length-1,k=j=>PATH[Math.max(0,Math.min(n,j))];
 const h=k(i+1)[0]-k(i)[0],u=clamp((t-k(i)[0])/h),u2=u*u,u3=u2*u,slope=(j,f)=>j===0||j===n?0:(k(j+1)[1][f]-k(j-1)[1][f])/(k(j+1)[0]-k(j-1)[0]);
 return Object.fromEntries(Object.keys(PATH[0][1]).map(f=>[f,(2*u3-3*u2+1)*k(i)[1][f]+(u3-2*u2+u)*h*slope(i,f)+(3*u2-2*u3)*k(i+1)[1][f]+(u3-u2)*h*slope(i+1,f)]))}
const ZONE=[{n:'방화벽',x:100,y:330,w:600,h:240},{n:'계정',x:730,y:330,w:890,h:240},{n:'앱 부팅',x:100,y:600,w:1520,h:190},{n:'monitor.log',x:100,y:820,w:1520,h:380}];
const FLYERS=[...['20022/tcp','15034/tcp'].map((s,i)=>({x:130+i*280,y:420,w:260,h:110,land:1.3+i*.35,draw(n){box(n.x,n.y,n.w,n.h,14,C.main);text(s,n.x+130,n.y+42,34,C.white,{mono:1,w:600,a:'center'});text('허용',n.x+130,n.y+82,24,C.pale,{a:'center'})}})),
 ...PERSON.map((p,i)=>({x:760+i*280,y:420,w:260,h:110,land:2.9+i*.35,draw(n){box(n.x,n.y,n.w,n.h,14,C.white,C.main,3);text(p.id,n.x+130,n.y+38,34,C.ink,{mono:1,w:600,a:'center'});text(p.groups.join(', '),n.x+130,n.y+80,24,C.mute,{a:'center'})}})),
 ...BOOTNAME.map((s,i)=>({x:130+i*296,y:674,w:276,h:90,land:5.1+i*.3,draw(n){box(n.x,n.y,n.w,n.h,14,C.tint,C.main,2);check(n.x+38,n.y+43,12,1,C.main);text(s,n.x+68,n.y+47,29,C.ink,{w:600})}})),
 ...DATA.rows.map((r,i)=>({x:130,y:888+i*58,w:1460,h:50,land:7.7+i*.3,draw(n){box(n.x,n.y,n.w,n.h,10,C.white,C.line);text(r.line,n.x+24,n.y+26,29,C.ink,{mono:1})}}))];
function drawTour(t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);
 view({...flight(t),sx:960,sy:lerp(560,430,seg(t,9,11.2)),d:1500},()=>{shadow(outline(60,290,1600,950,30),40,.5);box(60,290,1600,950,30,C.bg);
  ZONE.forEach(z=>{box(z.x,z.y,z.w,z.h,18,C.white,C.line);text(z.n,z.x+30,z.y+44,32,C.ink,{w:700})});
  const air=FLYERS.map(n=>({...n,z:(1-fall(clamp((t-n.land+1.15)/1.15)))*TOUR_H}));air.forEach(n=>{if(n.z>.5)ground(n.x,n.y,n.w,n.h,12,n.z,TOUR_H)});air.forEach(n=>raise(n.z,()=>n.draw(n)))});
 farBlur(520,9*(1-seg(t,9.4,11)));const g=ctx.createLinearGradient(0,850,0,965);g.addColorStop(0,'rgba(7,56,42,0)');g.addColorStop(1,'rgba(7,56,42,.94)');ctx.fillStyle=g;ctx.fillRect(0,850,W,230)}

/* ---------- Step 5. cron: 로그 줄이 날아와 쌓이며 더미를 누른다 (list-stack-press) ---------- */
const CUE=i=>[3.3,4.3,6,7.6,9.6][i],FLY=22*F;
function digitRoll(from,to,p,cx,cy,size,color){const lh=size*1.1,pos=from+(to-from)*p,i=Math.floor(pos);ctx.save();ctx.beginPath();ctx.rect(cx-size,cy-lh/2,size*2,lh);ctx.clip();for(const j of[i,i+1])text(String(j),cx,cy+(j-pos)*lh,size,color,{mono:1,w:600,a:'center'});ctx.restore()}
function drawCron(t){const rows=DATA.rows,landed=rows.filter((r,i)=>t>=CUE(i)).length,press=rows.reduce((s,r,i)=>s+(i&&t>CUE(i)?10*pulse(t,CUE(i),CUE(i)+4*F,CUE(i)+10*F):0),0);
 fade(seg(t,.4,.8),()=>{['분','시','일','월','요일'].forEach((n,i)=>{const k=1+.06*pulse(t,1+i*.12,1.1+i*.12,1.35+i*.12),x=100+i*104;ctx.save();ctx.translate(x+46,290);ctx.scale(k,k);box(-46,-52,92,104,14,C.white,C.main,3);text('*',0,2,56,C.main,{mono:1,w:600,a:'center'});text(n,0,33,20,C.mute,{a:'center'});ctx.restore()});text('매분 monitor.sh 실행',650,290,36,C.ink,{w:600})});
 rows.forEach((r,i)=>{const c=CUE(i),q=clamp((t-c+FLY)/FLY);if(q<=0)return;const p=out(q),z=1-p,y=388+i*104+z*620+(t>=c?press:0),k=1+.06*z,cron=r.by==='cron';
  ctx.save();ctx.translate(595,y+45);ctx.rotate((i%2?1:-1)*2.2*z*Math.PI/180);ctx.scale(k,k);card(-495,-45,990,90,16,C.white,C.line,2,.4+z*2);const lit=seg(t,c+.1,c+.33,out);
  if(cron)box(-465,-26,228*lit,52,8,C.tint);text(r.time,-455,1,38,cron?C.main:C.ink,{mono:1,w:600});text('CPU '+r.cpu.toFixed(1)+'%',-196,1,30,C.ink,{mono:1});text('MEM '+r.mem.toFixed(1)+'%',44,1,30,C.ink,{mono:1});box(300,-25,168,50,25,cron?C.main:C.bg);text(r.by,384,1,25,cron?C.white:C.mute,{a:'center',w:600});
  const sweep=seg(t,CUE(4)+.7,CUE(4)+1.3,x=>x);if(sweep>0&&sweep<1){ctx.beginPath();ctx.roundRect(-495,-45,990,90,16);ctx.clip();const x=lerp(-900,900,sweep)-i*28,g=ctx.createLinearGradient(x-150,0,x+150,40);g.addColorStop(0,'rgba(80,190,140,0)');g.addColorStop(.5,'rgba(80,190,140,.3)');g.addColorStop(1,'rgba(80,190,140,0)');ctx.fillStyle=g;ctx.fillRect(-495,-45,990,90)}ctx.restore()});
 const a=seg(t,1.7,2.1,out),roll=landed?seg(t,CUE(landed-1),CUE(landed-1)+8*F,out):0;fade(a,()=>{const k=lerp(.9,1,a);ctx.save();ctx.translate(1300,600);ctx.scale(k,k);text('monitor.log',0,-140,30,C.mute,{mono:1,a:'center'});digitRoll(Math.max(0,landed-1),landed,landed?roll:0,0,0,190,landed>4?C.main:C.ink);text('줄',0,140,34,C.mute,{a:'center',w:600});ctx.restore()})}

/* ---------- 로그 회전: 10MB가 되면 이름을 바꿔 옮기고 가장 오래된 파일을 지운다 ---------- */
// 10MB가 된 파일을 옮기는 시각, 가장 오래된 파일을 지우는 시각
const TURN=3.6,DROP=7.3,slotAt=i=>({x:100+(i%5)*280,y:500+Math.floor(i/5)*200});
function drawRotate(t){const{before,after}=DATA.rotate,moved=after[1],stamp=n=>n.replace('monitor.','').replace('.log','').split('_');
 const size=10*seg(t,.8,2.9,x=>x),fresh=t>TURN+.8,sz=fresh?0:size,full=!fresh&&size>=10;
 fade(seg(t,.3,.7),()=>{text('monitor.log',100,286,38,C.ink,{mono:1,w:600});box(100,322,1380,56,28,C.white,full?C.warn:C.line,full?4:2);if(sz>.2)box(104,326,Math.max(48,1372*sz/10),48,24,full?C.warn:C.main);text(fresh?'새 파일':size.toFixed(1)+'MB / 10MB',1480,286,36,full?C.warn:C.mute,{mono:1,w:600,a:'right'});text('보관본 최대 9개',100,452,30,C.mute,{w:600});text('컨테이너에서 재현한 기록',1480,452,26,C.mute,{a:'right'})});
 const shift=seg(t,TURN+.1,TURN+.9),names=before.slice(1),tile=(n,x,y,al,look,z=0)=>fade(al,()=>{const[d,h]=stamp(n);card(x,y,260,170,18,look==='old'?C.redT:look==='new'?C.warnT:C.white,look==='old'?C.red:look==='new'?C.warn:C.line,3,1+z);const ink=look==='old'?C.red:look==='new'?C.warn:C.ink;text(d.slice(4,6)+'월 '+d.slice(6)+'일',x+130,y+66,38,ink,{w:700,a:'center'});text(h==='000000'?'monitor.….log':'방금 옮김',x+130,y+118,24,look?ink:C.mute,{mono:h==='000000',a:'center',w:500})});
 names.forEach((n,i)=>{const a=slotAt(i),b=slotAt(i+1),last=i===names.length-1,drop=last?seg(t,DROP,DROP+.6,fall):0,wrapRow=Math.floor(i/5)!==Math.floor((i+1)/5),x=wrapRow?(shift<.5?a.x+shift*120:b.x-(1-shift)*120):lerp(a.x,b.x,shift),y=wrapRow?(shift<.5?a.y:b.y):b.y,turn=wrapRow?Math.abs(1-2*shift):1;tile(n,x,y+drop*300,seg(t,.5+i*.05,.9+i*.05)*(1-drop)*turn,last&&t>DROP-.4?'old':'')});
 const m=seg(t,TURN,TURN+.8);if(m>0)tile(moved,lerp(700,100,m),lerp(270,500,m),seg(m,0,.3),t<TURN+3.2?'new':'',2*(1-m));
 fade(seg(t,DROP+1.4,DROP+1.9),()=>{const b=slotAt(9);text('현재 1개 + 보관 9개',b.x+130,b.y+66,25,C.main,{w:700,a:'center'});text('= 최대 10개',b.x+130,b.y+110,32,C.main,{w:700,a:'center'})})}

/* ---------- 연결: 할 일 목록이 뒤집혀 하나의 서버가 된다 (integration-hub-map) ---------- */
const FLIP=1.7,FLIP_LEN=35*F,JOIN=FLIP+FLIP_LEN+.12,PIPE=JOIN+12*F,HUB={x:960,y:500,w:600,h:380};
const ROLES=['두 포트만 열기','역할별 권한','15034에서 실행','상태 점검과 기록','매분 자동 실행'],SPOTS=[[290,320],[290,690],[960,860],[1630,690],[1630,320]];
const GLYPH=[(x,y,c)=>{box(x-20,y-4,40,28,6,null,c,4);ctx.beginPath();ctx.arc(x,y-5,12,Math.PI,0);ctx.lineWidth=4;ctx.strokeStyle=c;ctx.stroke()},(x,y,c)=>{[[-11,-8],[12,-8]].forEach(([a,b])=>{ctx.beginPath();ctx.arc(x+a,y+b,8,0,7);ctx.fillStyle=c;ctx.fill();box(x+a-11,y+4,22,18,8,c)})},
 (x,y,c)=>{line(x-20,y-14,x-6,y,c,5);line(x-6,y,x-20,y+14,c,5);line(x+2,y+16,x+22,y+16,c,5)},(x,y,c)=>{[[-24,0,-12,0],[-12,0,-5,-17],[-5,-17,5,17],[5,17,12,0],[12,0,24,0]].forEach(q=>line(x+q[0],y+q[1],x+q[2],y+q[3],c,4))},(x,y,c)=>{ctx.beginPath();ctx.arc(x,y,22,0,7);ctx.lineWidth=4;ctx.strokeStyle=c;ctx.stroke();line(x,y,x,y-13,c,4);line(x,y,x+10,y+5,c,4)}];
const PIPES=SPOTS.map(([x,y])=>{if(x===HUB.x)return curve([x,y-60],[x,y-90],[x,HUB.y+HUB.h/2+40],[x,HUB.y+HUB.h/2]);const d=x<HUB.x?1:-1,a=[x+d*190,y],b=[HUB.x-d*HUB.w/2,HUB.y+(y<HUB.y?-70:70)];return curve(a,[a[0]+d*100,a[1]],[b[0]-d*100,b[1]],b)});
function hubFront(){box(HUB.x-300,HUB.y-190,600,380,26,C.white,C.line,3);text('수행 가이드',HUB.x-252,HUB.y-134,36,C.ink,{w:700});text('5단계',HUB.x+252,HUB.y-134,34,C.main,{w:700,a:'right'});PARTS.forEach((f,i)=>{const y=HUB.y-76+i*50;box(HUB.x-252,y-15,30,30,8,C.main);check(HUB.x-237,y-2,8,1);text(f,HUB.x-200,y+1,30,C.ink,{w:500})})}
function hubBack(t){box(HUB.x-300,HUB.y-190,600,380,26,C.main);text('서버 운영 환경',HUB.x,HUB.y-46,70,C.white,{w:700,a:'center'});text('Ubuntu 26.04 LTS',HUB.x,HUB.y+38,32,C.pale,{mono:1,a:'center'});fade(seg(t,PIPE+.4,PIPE+.8),()=>{box(HUB.x-140,HUB.y+92,280,56,28,C.white);text('다섯 단계 연결됨',HUB.x,HUB.y+121,27,C.main,{w:600,a:'center'})})}
function drawHub(t){const turn=seg(t,FLIP,FLIP+FLIP_LEN,p=>1-Math.pow(1-p,3))*180,ry=turn-7*pulse(t,FLIP-.45,FLIP-.12,FLIP+.05);
 PIPES.forEach(p=>{const g=seg(t,PIPE,PIPE+10*F,out);strokePath(p,g,C.tint,20);strokePath(p,g,C.main,8)});fade(seg(t,PIPE+.35,PIPE+.6),()=>PIPES.forEach((p,i)=>strokePath(p,1,C.white,5,[16,74],-(t*140+i*31))));
 const breath=1+.012*Math.sin((t-PIPE)*2.4)*seg(t,PIPE+.5,PIPE+1.2);view({px:HUB.x,py:HUB.y,sx:HUB.x,sy:HUB.y,ry:ry>90?ry-180:ry,d:1700,s:lerp(.94,1,seg(t,.2,.7,out))*breath},()=>fade(seg(t,.2,.6),()=>{shadow(outline(HUB.x-290,HUB.y-160,580,370,26),34,.24);if(ry>90)hubBack(t);else hubFront()}));
 // 카드가 옆면을 보이는 순간에만 짧게 빛난다
 const edge=FLIP+FLIP_LEN*(1-Math.cbrt(.5));fade(pulse(t,edge-F,edge+F,edge+4*F),()=>{const g=ctx.createRadialGradient(HUB.x,HUB.y,0,HUB.x,HUB.y,300);g.addColorStop(0,'rgba(120,230,180,.95)');g.addColorStop(1,'rgba(120,230,180,0)');ctx.save();ctx.translate(HUB.x,0);ctx.scale(.22,1);ctx.translate(-HUB.x,0);ctx.fillStyle=g;ctx.fillRect(HUB.x-320,HUB.y-320,640,640);ctx.restore()});
 const pop=clamp((t-JOIN)/(10*F)),k=pop<=0?0:1+2.2*Math.pow(pop-1,3)+1.2*Math.pow(pop-1,2);if(k>0)SPOTS.forEach(([x,y],i)=>fade(seg(t,JOIN,JOIN+.1),()=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);card(-190,-60,380,120,22,C.white,C.line);box(-170,-38,76,76,18,C.tint);GLYPH[i](-132,0,C.main);text(PARTS[i],-74,-17,31,C.ink,{w:700});text(ROLES[i],-74,23,25,C.mute);ctx.restore()}))}

/* ---------- 결과: 필수 증거 8가지 ---------- */
const PROOF=i=>1+i*.75;
function drawProofs(t){const n=DATA.proofs.filter((p,i)=>t>=PROOF(i)+.3).length;
 DATA.proofs.forEach((p,i)=>{const x=100+(i%2)*700,y=236+Math.floor(i/2)*150,a=seg(t,.2+i*.05,.6+i*.05,out),on=seg(t,PROOF(i),PROOF(i)+.35,out);fade(a,()=>{card(x,y+(1-a)*30,680,130,18,on>.5?C.tint:C.white,on>.5?C.main:C.line,2,.6);ctx.beginPath();ctx.arc(x+58,y+65,30,0,7);ctx.fillStyle=mix(C.line,C.main,on);ctx.fill();check(x+58,y+61,14,seg(t,PROOF(i)+.1,PROOF(i)+.4));text(p.name,x+112,y+44,33,C.ink,{w:700});fade(on,()=>{const s=p.line,z=Math.min(25,25*540/width(s,25,{mono:1}));text(s,x+112,y+90,z,C.mute,{mono:1})})})});
 fade(seg(t,.6,1),()=>{text('필수 증거',100,884,34,C.mute,{w:600});text(n+' / 8',270,882,50,n===8?C.main:C.ink,{mono:1,w:600})})}

/* ---------- 요약: 증거 화면이 한 칸씩 넘어가고 동사가 바뀐다 (word-relay-filmstrip) ---------- */
const VERBS=['막습니다','알립니다','기록합니다'],NOTES=['방화벽과 sshd가 두 번 거릅니다.','장애는 exit 1, 주의는 경고입니다.','매분 같은 형식으로 남깁니다.'],CUT=[0,2.9,5.8],REEL={x:100,w:820,h:460,gap:90,cy:540};
const FRAMES=[{dark:1,draw(){[['❯ ssh -p 20022 root@192.168.64.2',C.white],["root@192.168.64.2's password:",'#a9bdb3'],[DATA.denied,'#ff9aa1']].forEach(([s,c],i)=>text(s,50,140+i*88,32,c,{mono:1,w:600}))}},
 {draw(){[['ok','프로세스와 포트','정상'],['warn','메모리 '+DATA.run.mem+'%','경고'],['fail','앱 종료','exit 1']].forEach(([k,a,b],i)=>{const y=54+i*124,[bg,fg]=LOOK[k];box(44,y,732,104,18,bg);text(a,84,y+53,38,C.ink,{w:600});text(b,736,y+53,40,fg,{w:700,a:'right'})})}},
 {dark:1,draw(){DATA.rows.slice(-3).forEach((r,i)=>{const y=110+i*112;text(r.time,50,y,42,'#a8e6c8',{mono:1,w:600});text('CPU:'+r.cpu.toFixed(1)+'% MEM:'+r.mem.toFixed(1)+'%',300,y,32,C.white,{mono:1})})}}];
/** 글자가 가려진 칸 아래에서 하나씩 올라오고, 다음 말이 오기 전에 먼저 위로 빠진다 */
function relay(word,x,y,size,color,start,end,t){const h=size*1.3,leave=seg(t,end-8*F,end,p=>p*p);ctx.save();ctx.beginPath();ctx.rect(x-10,y-h/2,900,h);ctx.clip();[...word].forEach((ch,i)=>{const p=seg(t,start+i*1.6*F,start+(i*1.6+16)*F,out);if(p>0&&leave<1)text(ch,x+width(word.slice(0,i),size,{w:700}),y+(1-p)*h-leave*h,size,mix(color,C.mute,seg(t,end-14*F,end-6*F)),{w:700})});ctx.restore()}
function drawRelay(t){ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);const n=CUT.filter(c=>t>=c).length-1,pos=CUT.reduce((s,c,i)=>s+(i?seg(t,c-8*F,c+10*F):0),0);
 fade(seg(t,.05,.5),()=>FRAMES.forEach((f,i)=>{const d=Math.min(1,Math.abs(i-pos)),y=REEL.cy+(i-pos)*(REEL.h+REEL.gap),k=1-.06*d;if(Math.abs(i-pos)>1.6)return;ctx.save();ctx.translate(REEL.x+REEL.w/2,y);ctx.scale(k,k);ctx.translate(-REEL.w/2,-REEL.h/2);card(0,0,REEL.w,REEL.h,26,f.dark?C.ink:C.white,f.dark?null:C.line,2,1.7*(1-d));f.draw();fade(.68*d,()=>box(-3,-3,REEL.w+6,REEL.h+6,28,C.bg));ctx.restore()}));
 const start=n?CUT[n]+7*F:.7,end=CUT[n+1]??1e3,near=CUT.slice(1).reduce((m,c)=>t>=c-8*F&&t<c+26*F?(t<c?1-seg(t,c-8*F,c-2*F):seg(t,c+10*F,c+26*F)):m,seg(t,.6,1.1));line(REEL.x+REEL.w+10,REEL.cy,lerp(REEL.x+REEL.w+10,990,near),REEL.cy,C.main,4);
 fade(seg(t,.3,.8),()=>text('이 서버는',1030,REEL.cy-78,84,C.mute,{w:500}));relay(VERBS[n],1030,REEL.cy+62,126,C.main,start,end,t);
 fade(seg(t,start,start+.3)*(1-seg(t,end-10*F,end-2*F)),()=>{text((n+1)+' / '+VERBS.length,1034,REEL.cy-190,30,C.main,{mono:1,w:600});text(NOTES[n],1034,REEL.cy+196,34,C.ink)})}

/* ---------- 완성: 끝말이 세로로 굴러 답에 멈춘다 (vertical-word-roll-blur-cycle) ---------- */
const REELWORDS=['방화벽 규칙','권한 체계','관제 스크립트','서버 운영 환경'],ROLL_AT=[1.5,2.55,3.6],ROLL_LEN=.62;
function wordRoll(t,x,y,size){const row=size*1.32,at=q=>ROLL_AT.reduce((s,a)=>s+settle(clamp((q-a)/ROLL_LEN)),0),pos=at(t),speed=Math.abs(at(t+F)-at(t))*14;ctx.save();ctx.beginPath();ctx.rect(x-10,y-row*1.5,900,row*3);ctx.clip();
 REELWORDS.forEach((w,i)=>{const d=Math.abs(i-pos);if(d>2)return;const last=i===REELWORDS.length-1,rest=last?1:1-seg(t,ROLL_AT[2]+1.1,ROLL_AT[2]+1.7),a=(d<1?1-.65*d:Math.max(.08,.35-.27*(d-1)))*rest;blurY(w,x,y+(i-pos)*row,size,mix(C.pale,C.white,clamp(1-2.4*d)),a,(d<1?9*d:9+5*(d-1))+speed)});ctx.restore()}
function drawEnd(t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);fade(seg(t,.2,.7),()=>{text('직접 만든',100,540,120,C.white,{w:700});wordRoll(t,100+width('직접 만든',120,{w:700})+40,540,120);rack([1,1,1,1,1],-1,t,{dark:1})});fade(seg(t,5,5.6),()=>text('이제 1분마다 스스로 상태를 남깁니다.',104,730,40,C.pale,{w:500}))}
