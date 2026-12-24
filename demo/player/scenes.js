/* 장면별 무대 그리기. 상태(s)만으로 HTML을 만들고, 움직임은 player.js가 앞 화면과 비교해 붙인다.
 * data-k: 같은 물체를 이어서 움직이는 이름, data-from: 새로 생길 때 출발하는 물체, data-at: 볼 곳 표시의 기준 */
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const cls=(...a)=>a.filter(Boolean).join(' ');
const ICON={ok:'<path d="M4 12.5l5 5L20 6.5"/>',fail:'<path d="M6 6l12 12M18 6L6 18"/>',warn:'<path d="M12 4v10M12 19.5v.1"/>',move:'<path d="M4 12h15M13 6l6 6-6 6"/>',input:'<path d="M5 6l6 6-6 6M13 18h7"/>',skip:'<path d="M6 12h12"/>',wait:'<circle cx="12" cy="12" r="8"/>'};
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const short=u=>u.replace('agent-','');

function gate(s){
  const token=v=>`<div class="${cls('chip',v.ok===true?'ok-c':v.ok===false?'fail-c':'go-c')}" data-k="v:${v.id}" data-from="cmd">${v.ok==null?'':icon(v.ok?'ok':'fail')}<span>${esc(v.who)} :${v.port}</span></div>`;
  return `<div class="cols3">
  <div class="pane" data-at="conf"><h3>SSH 설정</h3><dl class="kv"><dt>Port</dt><dd>${esc(s.port)}</dd><dt>PermitRootLogin</dt><dd>${esc(s.root)}</dd></dl></div>
  <div class="pane" data-at="fw"><h3>방화벽 UFW</h3>${s.fw?`<div class="chips"><div class="chip">그 외 차단</div>${s.fw.map(p=>`<div class="chip ok-c" data-k="fw:${p}" data-from="cmd">${p}/tcp</div>`).join('')}</div>`:'<p class="none">1-2에서 확인합니다.</p>'}</div>
  <div class="pane" data-at="sshd"><h3>sshd</h3>${s.listen?`<div class="chip ok-c" data-k="listen" data-from="cmd">${s.listen} LISTEN</div>`:'<p class="none">아직 확인 전입니다.</p>'}</div></div>
  <div class="pane" data-at="visits"><h3>들어오는 요청</h3><div class="lanes" style="position:relative">${s.visits.length?'<div class="wall"></div>':''}
  <div class="lane head"><span>바깥</span><span>방화벽</span><span>서버 안</span></div>
  ${s.visits.map(v=>`<div class="lane">${[0,1,2].map(i=>`<div>${v.stop===i?token(v):i===2&&v.result&&v.stop<2?`<span class="note" style="background:var(--zone);padding:0 10px">${esc(v.result)}</span>`:''}</div>`).join('')}</div>`).join('')||'<p class="none" style="text-align:center;margin-top:20px;position:relative">아직 요청이 없습니다.</p>'}</div></div>`}

const FOLDERS=[['upload_files','common','공유 폴더'],['api_keys','core','키 폴더'],['logs','core','로그 폴더']],USERS=['agent-admin','agent-dev','agent-test'];
function access(s){
  const chips=(list,g)=>list.map(u=>`<div class="chip" data-k="${g}:${u}" data-from="${g==='u'?'cmd':'u:'+u}">${short(u)}</div>`).join('')||'<p class="none">비어 있음</p>';
  const cell=(u,[f,g])=>{const k=u+'/'+f,t=s.tests[k],allow=s[g].includes(u);
    if(t!==undefined)return`<td class="tried ${t?'ok-c':'fail-c'}" ${s.now===k?`data-k="t:${k}" data-from="cmd"`:''}>${icon(t?'ok':'fail')} ${t?'성공':'거부'}</td>`;
    return s.acl?`<td class="rule">${allow?'읽기, 쓰기':'차단'}</td>`:'<td></td>'};
  return `<div class="cols3"><div class="pane" data-at="users"><h3>계정</h3><div class="chips">${chips(s.users,'u')}</div></div>
  <div class="pane" data-at="common"><h3>agent-common <small>함께 쓰기</small></h3><div class="chips">${chips(s.common,'common')}</div></div>
  <div class="pane" data-at="core"><h3>agent-core <small>키와 로그</small></h3><div class="chips">${chips(s.core,'core')}</div></div></div>
  <div class="pane" data-at="matrix"><h3>폴더 권한 <small>회색은 규칙, 색칠한 칸은 직접 시험한 결과</small></h3><table><thead><tr><th></th>${FOLDERS.map(([f,g,n])=>`<th scope="col">${f==='logs'?'agent-app 로그':f}<small>${n}${s.acl?', '+g:''}</small></th>`).join('')}</tr></thead><tbody>${USERS.map(u=>`<tr><th scope="row">${short(u)}</th>${FOLDERS.map(f=>cell(u,f)).join('')}</tr>`).join('')}</tbody></table></div>`}

function boot(s){
  return `<div class="cols2 split"><div class="pane" data-at="boot"><h3>Boot Sequence <small>${s.done} / 5 통과</small></h3><ol class="checks">${s.checks.map((c,i)=>{const on=i<s.done;return`<li class="${on?'on':''}"><span>${i+1}/5</span><div>${esc(c.name)}<small>${on?esc(c.detail):'대기 중'}</small></div>${on?`<div class="chip go-c" data-k="b:${i}">${icon('ok')}OK</div>`:''}</li>`}).join('')}</ol></div>
  <div class="side">  <div class="pane" data-at="ready"><h3>앱 상태</h3>${s.ready?`<p class="big" style="color:var(--ok)" data-k="ready">Agent READY</p>`:'<p class="none">시작 전입니다.</p>'}</div>
  <div class="pane" data-at="listen"><h3>열린 포트</h3>${s.listen?`<p class="big" data-k="lis" data-from="cmd">${esc(s.listen)}</p>`:'<p class="none">아직 확인 전입니다.</p>'}</div>
  <div class="pane" data-at="env"><h3>환경 변수 <small>agent-env.sh</small></h3>${s.env.length?`<ul class="env">${s.env.map(([k,v])=>`<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul>`:'<p class="none">아직 확인 전입니다.</p>'}</div></div></div>`}

const LIMIT={cpu:20,mem:10,disk:80};
function monitor(s){
  const say={ok:'정상',warn:'경고',fail:'실패',skip:'건너뜀','':'대기'};
  const node=(k,n,d)=>`<li class="${cls('node',s[k]&&s[k]!=='skip'?s[k]+'-c':s[k])}" data-at="${k==='log'?'lognode':k}">${icon(s[k]||'wait')}<span>${n}</span><small>${s[k]==='ok'&&d||say[s[k]]}</small></li>`;
  const gauge=(n,k)=>{const v=s[k],over=v>LIMIT[k];return`<div class="gauge"><span>${n}</span><div class="track"><i class="${over?'over':''}" data-w="${v||0}" data-bar="${k}" style="width:${v||0}%"></i><u style="left:${LIMIT[k]}%"></u><em style="left:${LIMIT[k]}%">기준 ${LIMIT[k]}%</em></div><b style="${over?'color:var(--warn)':''}">${v==null?'-':v+'%'}</b></div>`};
  return `<div class="pane" data-at="flow"><h3>monitor.sh <small>앞 단계가 실패하면 바로 끝납니다</small></h3><ol class="flow">${node('proc','프로세스',s.pid?'PID '+s.pid:'')}${node('port','포트 15034','LISTEN')}${node('fw','방화벽','켜짐')}${node('res','자원 수집','')}${node('log','로그 기록','완료')}</ol></div>
  <div class="cols2 split"><div class="pane gauges" data-at="gauges"><h3>자원 사용률</h3>${gauge('CPU','cpu')}${gauge('메모리','mem')}${gauge('디스크','disk')}</div>
  <div class="pane" data-at="exit"><h3>종료 번호</h3>${s.exit==null?'<p class="none">실행 중이 아니거나 진행 중입니다.</p>':`<p class="exit" data-k="exit" style="color:var(--${s.exit?'fail':'ok'})">exit ${s.exit}</p><p class="note" style="margin-top:10px">${s.exit?'장애로 판단':'정상 종료'}</p>`}</div></div>
  <div class="pane" data-at="log"><h3>monitor.log <small>${s.exit===1?'실패하면 이 파일에는 쓰지 않습니다':'마지막 줄'}</small></h3>${s.last?`<p class="logline" data-k="last" data-from="cmd">${esc(s.last)}</p>`:`<p class="none">${s.log==='ok'?'한 줄을 덧붙였습니다.':'이번 실행에서 쓴 줄이 없습니다.'}</p>`}</div>`}

function log(s){
  const lit=p=>s.part===p?'lit':'';
  const row=r=>`<li class="${s.hot.includes(r.time)?'hot':''}" data-k="r:${r.time}" data-from="cmd"><span class="${lit('time')}">[${r.date} ${r.time}]</span> <span class="${lit('values')||lit('pid')}">PID:${r.pid}</span> <span class="${lit('values')}">CPU:${r.cpu.toFixed(1)}% MEM:${r.mem.toFixed(1)}% DISK_USED:${r.disk}%</span></li>`;
  const cron=s.job||s.count!=null?`<div class="cols2"><div class="pane" data-at="job"><h3>cron 예약 <small>agent-admin</small></h3><ol class="stars">${['분','시','일','월','요일'].map(n=>`<li>*<small>${n}</small></li>`).join('')}</ol></div>
  <div class="pane" data-at="count"><h3>monitor.log 줄 수 <small>${s.clock?esc(s.clock):''}</small></h3>${s.count==null?'<p class="none">아직 세지 않았습니다.</p>':`<p class="count" data-k="n:${s.count}">${s.count}</p>`}</div></div>`:'';
  return `${cron}<div class="pane" data-at="rows"><h3>/var/log/agent-app/monitor.log</h3>${s.rows.length?`<ol class="${cls('rows',s.part&&'part')}">${s.rows.map(row).join('')}</ol>`:'<p class="none">아직 읽지 않았습니다.</p>'}</div>`}

function rotate(s){
  const slots=Array.from({length:10},(_,i)=>s.files[i]);
  return `<div class="pane" data-at="files"><h3>/var/log/agent-app <small>파일 ${s.files.length}개, 최대 10개</small></h3><ol class="files">${slots.map(f=>f?`<li class="${cls(f==='monitor.log'?(s.full?'warn-c':'ok-c'):f===s.moved&&'warn-c')}" data-k="f:${f}" ${f===s.moved?'data-from="f:monitor.log"':f==='monitor.log'?'data-from="cmd"':''}>${esc(f)}<span>${f==='monitor.log'?(s.full?'10MB':'쓰는 중'):f===s.moved?'방금 옮김':''}</span></li>`:'<li class="empty">빈자리</li>').join('')}</ol></div>
  <div class="cols2"><div class="pane"><h3>크기 기준</h3><p class="big">10MB</p><p class="note">쓰기 직전에 확인</p></div><div class="pane"><h3>전체 용량</h3><p class="big">${s.limit?'최대 약 100MB':'10MB x 10개'}</p><p class="note">현재 1개와 보관본 9개</p></div></div>`}

function report(s){
  const max=30,bar=r=>`<div class="range"><span>${r.name}</span><div class="track"><i data-bar="${r.name}" data-w="${(r.max-r.min)/max*100}" style="left:${r.min/max*100}%;width:${(r.max-r.min)/max*100}%"></i><u style="left:${r.avg/max*100}%"></u><em class="up" style="left:${r.avg/max*100}%">평균 ${r.avg}%</em><em style="left:${(r.max+r.min)/2/max*100}%">${r.min===r.max?r.min+'%로 일정':s.peak?`최대 ${r.max}% (${r.maxAt})`:`${r.min}% ~ ${r.max}%`}</em></div></div>`;
  return `<div class="pane" data-at="samples"><h3>읽은 줄</h3>${s.samples==null?'<p class="none">시작 전입니다.</p>':`<p class="count" data-k="samples">${s.samples}</p>`}</div>
  <div class="pane" data-at="stats"><h3>사용률 통계 <small>눈금 0~${max}%</small></h3>${s.stats.map(bar).join('')||'<p class="none">아직 계산하지 않았습니다.</p>'}</div>`}

function retention(s){
  const chip=i=>s.stage===i?`<div class="chip ${i===2?'fail-c':'ok-c'}" data-k="old" data-from="cmd">${esc(s.file)}<small style="font-family:var(--sans)">${i===2?'삭제 대상':esc(s.days)}</small></div>`:'';
  return `<div class="pane" data-at="retention"><h3>로그의 일생 <small>매일 03:00에 확인</small></h3><ol class="stages">${[['로그 폴더','/var/log/agent-app','7일이 지나면 압축'],['보관 폴더','…/agent-app/archive','30일이 지나면 삭제'],['삭제','디스크 공간 회수','']].map(([n,p,d],i)=>`<li><b>${n}</b><span class="note">${p}</span>${chip(i)}${d?`<span class="note">${d}</span>`:''}</li>`).join('')}</ol></div>`}
const SCENES={gate,access,boot,monitor,log,rotate,report,retention};
