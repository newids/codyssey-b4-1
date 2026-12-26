/* ---------- 항목 4. 응용과 장애 대응 ---------- */
/* 가운데 monitor.sh에 바꿀 곳 네 군데가 이어진다 (integration-hub-map) */
BODY['4-1']=(t,b)=>{note('plan',1820,206);const hub={x:700,y:430,w:520,h:200},nodes=[
  {n:'프로세스와 로그',x:100,y:250,at:b[0],how:'환경 변수',rows:[['AGENT_APP_NAME','nginx'],['AGENT_LOG_DIR','/var/log/nginx']]},
  {n:'포트',x:1260,y:250,at:b[1],how:'검사 추가',rows:[['AGENT_PORT','80'],['추가할 검사','443']]},
  {n:'임계값',x:100,y:620,at:b[2],how:'상수 수정',rows:[['CPU_THRESHOLD','20 → 새 값'],['MEM_THRESHOLD','10 → 새 값']]},
  {n:'응답 확인',x:1260,y:620,at:b[3],how:'기능 추가',rows:[['curl','HTTP 200'],['access.log','5xx 응답 수']]}];
 nodes.forEach((d,i)=>{const left=d.x<700,ny=d.y+130,c=curve([left?hub.x:hub.x+hub.w,hub.y+(i<2?60:140)],[left?hub.x-50:hub.x+hub.w+50,hub.y+(i<2?60:140)],[left?d.x+610:d.x-50,ny],[left?d.x+560:d.x,ny]);strokePath(c,seg(t,d.at,d.at+.5),C.main,6);
  rise(t,d.at+.3,()=>{card(d.x,d.y,560,262,22,C.white,C.main,3);text(d.n,d.x+32,d.y+48,36,C.ink,{w:700});pill(d.how,d.x+440,d.y+48,26,i%3===0&&i<1?'ok':'warn',{width:190});d.rows.forEach(([k,v],j)=>rise(t,d.at+.8+j*.5,()=>{box(d.x+24,d.y+96+j*76,512,64,12,C.bg);label(k,d.x+44,d.y+129+j*76,27,260,C.mute,{mono:1});label(v,d.x+516,d.y+129+j*76,28,250,C.main,{mono:1,w:600,a:'right'})}))})});
 rise(t,b[0]-.3,()=>{card(hub.x,hub.y,hub.w,hub.h,26,C.main);text('monitor.sh',960,508,58,C.white,{mono:1,w:600,a:'center'});text('바꿀 곳 네 군데',960,572,34,C.pale,{w:600,a:'center'})});
 rise(t,b[0]+2,()=>label('nginx는 master PID 기준',960,690,30,520,C.mute,{w:600,a:'center'}));rise(t,b[1]+2,()=>label('UFW 허용 포트도 함께 변경',960,740,30,520,C.mute,{w:600,a:'center'}))};
HITS['4-1']=[0,1,2,3].flatMap(i=>[[i,0,'move'],[i,.4,'pop',i],[i,.8,'blip',i],[i,1.3,'blip',i+1]]);

/* 확인할 일을 한 장씩 눌러 쌓는다 (list-stack-press) */
BODY['4-2']=(t,b)=>{const small=seg(t,b[1]-.3,b[1]+.2);
 rise(t,b[0]-.2,()=>{term(100,250,1720,DATA.stuck.map((s,i)=>({s,at:b[0]+i*.45,c:/FAIL/.test(s)?'#ff9aa0':/exit/.test(s)?C.white:undefined,w:/FAIL|exit/.test(s)?600:500})),t,{size:26})});note('box',1820,218);
 const top=504;
 during(t,b[1],b[2],()=>[['앱이 초기화 중이거나 멈춤','아직 포트를 열지 못함'],['다른 프로세스가 선점','앱은 못 열어도 monitor.sh 포트 검사는 통과한다'],['환경 변수가 잘못됨','다른 포트로 실행'],['권한이나 설정 오류','포트 열기 실패']].forEach(([a,d],i)=>rise(t,b[1]+.2+i*.7,()=>{const x=100+(i%2)*875,y=top+Math.floor(i/2)*206;card(x,y,845,180,20,C.warnT,C.warn,2);text(a,x+40,y+70,40,C.warn,{w:700});label(d,x+40,y+128,32,760,C.ink)})));
 const steps=[['1. 포트','ss -tlnp','그 PID가 연 포트, 15034를 쓰는 다른 프로세스'],['2. 앱 로그','grep -i bind','bind 실패, Address already in use'],['3. 환경 변수','/proc/PID/environ','실행할 때의 AGENT_PORT 값'],['4. 상태','ps, top','멈춰 있는지, CPU를 쓰고 있는지']];
 if(t>=b[2])steps.forEach(([a,c,d],i)=>{const at=b[2]+i*.75,p=seg(t,at,at+.38,fall);if(p<=0)return;const press=pulse(t,at+.38,at+.44,at+.7)*7,y=lerp(980,top+i*78,p)+press;fade(p*2,()=>{card(100,y,1720,66,14,C.white,C.main,2);text(a,136,y+34,32,C.main,{w:700});label(c,400,y+34,30,420,C.ink,{mono:1,w:600});label(d,860,y+34,30,930,C.mute)})});
 rise(t,b[3],()=>{box(100,830,1720,78,16,C.main);label('서버 안에서 LISTEN이 안 보이면 방화벽이 아니라 앱의 문제',960,870,38,1660,C.white,{w:700,a:'center'})})};
HITS['4-2']=[[0,.9,'ok'],[0,1.35,'error'],[1,.2,'pop',0],[1,.9,'pop',1],[1,1.6,'pop',2],[1,2.3,'pop',3],...[0,1,2,3].map(i=>[2,.38+i*.75,'thud',i]),[3,.1,'dock',4]];

/* 단기와 중기가 필름처럼 옆으로 이어진다 (word-relay-filmstrip) */
BODY['4-3']=(t,b)=>{const move=seg(t,b[2]-.25,b[2]+.45),at=(k,fn)=>{const x=(k-move)*1920;if(Math.abs(x)<1900){ctx.save();ctx.translate(x,0);fn();ctx.restore()}};
 at(0,()=>{rise(t,b[0]-.2,()=>{text('단기',100,262,72,C.main,{w:700});text('지금 공간을 되찾고 원인을 멈춘다',270,268,36,C.mute,{w:600})});
  chain(t,[['커진 곳 찾기','df -h, du -sh',b[0]+.4],['오래된 로그 옮기기','압축 또는 이동',b[0]+1.2],['급증 원인 멈추기','반복되는 줄 확인',b[0]+2]],330,140);
  [['rm','파일을 연 프로세스가 붙잡고 있으면 공간이 그대로',0],['truncate','같은 파일의 내용만 비워 공간이 바로 돌아옴',1]].forEach(([c,d,ok],i)=>rise(t,b[1]+.2+i*1.3,()=>{if(!i)note('idea',1820,268);const y=530+i*190,free=ok?1-seg(t,b[1]+2.2,b[1]+2.9):1;card(100,y,1720,164,20,C.white,ok?C.main:C.red,3);text(c,150,y+58,46,ok?C.main:C.red,{mono:1,w:600});label(d,150,y+118,30,900,C.mute,{w:600});text('디스크',1130,y+46,26,C.mute);box(1130,y+70,540,54,27,C.bg,C.line);box(1130,y+70,540*lerp(.18,.94,free),54,27,ok&&free<1?C.main:C.warn);mark(1750,y+84,30,P(t,b[1]+(ok?2.7:.9),.6),!!ok)}));});
 at(1,()=>{text('중기',100,262,72,C.main,{w:700});text('보존 정책을 자동으로 돌린다',270,268,36,C.mute,{w:600});const y=430;line(160,y,1760,y,C.line,10);line(160,y,160+1600*seg(t,b[2]+.5,b[2]+3),y,C.main,10);
  [[0,'기록','*.log'],[7,'압축해서 보관','*.log.gz'],[30,'삭제','rm']].forEach(([d,a,c],i)=>{const x=[160,660,1760][i];rise(t,b[2]+.5+i*1,()=>{ctx.beginPath();ctx.arc(x,y,20,0,7);ctx.fillStyle=i===2?C.red:C.main;ctx.fill();const al={a:i===0?'left':i===2?'right':'center'},tx=i===0?140:i===2?1780:x;text(['마지막 기록','7일 뒤','압축하고 30일 뒤'][i],tx,y-56,38,C.ink,{w:700,...al});text(a,tx,y+60,34,i===2?C.red:C.main,{w:700,...al})})});
  rise(t,b[2]+2.6,()=>{term(100,540,1720,[{s:DATA.retention[0]},{s:DATA.retention[1]}],t,{size:26});source('VM에서 실행한 기록. 그때는 7일 지난 로그가 없었다. cron이 매일 03시에 실행한다.',100,696,{mono:0})});
  rise(t,b[3],()=>{[['디스크 80% 경고','구현함','ok'],['경고를 알림으로 연결','앞으로 할 일','warn'],['로그 전용 파티션','앞으로 할 일','warn']].forEach(([a,s,tone],i)=>rise(t,b[3]+i*.6,()=>{const x=100+i*587;card(x,744,546,160,20,C.white,tone==='ok'?C.main:C.line,2);label(a,x+273,796,36,500,C.ink,{w:700,a:'center'});pill(s,x+273,860,28,tone)}))})})};
HITS['4-3']=[[0,.4,'pop',0],[0,1.2,'pop',1],[0,2,'pop',2],[1,.9,'error'],[1,2.7,'ok'],[2,-.2,'whoosh'],[2,.5,'blip',0],[2,1.5,'blip',2],[2,2.5,'drop'],[3,0,'ok'],[3,.6,'pop',1],[3,1.2,'pop',2]];
