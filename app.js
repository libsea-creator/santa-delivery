const app=document.querySelector('#app'),homeLink=document.querySelector('#homeLink');
const shuffle=(a)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const seen={lost:[],delivery:[]};let current=null,mode=null,selected=null,picks=[],attempts=0;
// 진행 기록은 현재 브라우저 탭에만 저장합니다.
const completion={lost:false,delivery:false};
try {const saved=JSON.parse(sessionStorage.getItem('santa-quiz-v2')||'{}');completion.lost=saved.lost===true;completion.delivery=saved.delivery===true;} catch(e){}
function saveProgress(){try {sessionStorage.setItem('santa-quiz-v2',JSON.stringify(completion))}catch(e){}}
function allDone(){return completion.lost&&completion.delivery}
function progressText(){return '분실물 센터 '+(completion.lost?'✓ 완료':'미완료')+' · 오배송 '+(completion.delivery?'✓ 완료':'미완료')}
function navigate(markup){app.innerHTML=markup;app.focus({preventScroll:true});window.scrollTo(0,0)}
function home(){mode=null;homeLink.hidden=true;if(allDone()){showFinal();return;}navigate(`<section class="hero"><span class="tag">산타의 비밀 서고</span><span class="decor" aria-hidden="true">✳ ❄</span><h1>산타의<br>배송 사고 센터</h1><p>비상! 분실물과 오배송이 발견됐어요.<br>산타를 도와 두 가지 사건을 모두 해결해 주세요.</p></section><section class="paper"><h2>어떤 사건을 해결할까요?</h2><p class="muted">두 미션을 각각 한 번 성공하면 최종 참여 인증을 받을 수 있어요.</p><div class="ticket" role="status"><b>진행 상황: ${Number(completion.lost)+Number(completion.delivery)} / 2 완료</b><p>${progressText()}</p></div><button class="mission" data-mode="lost" ${completion.lost?"disabled":""}><span class="emblem" aria-hidden="true">🔎</span><span><strong>산타의 분실물 센터</strong><small>${completion.lost?"✓ 미션 완료":"단서를 보고 물건의 주인 맞히기"}</small></span></button><button class="mission" data-mode="delivery" ${completion.delivery?"disabled":""}><span class="emblem" aria-hidden="true">🎁</span><span><strong>산타의 오배송</strong><small>${completion.delivery?"✓ 미션 완료":"선물 세 개를 올바른 주인에게 연결하기"}</small></span></button><p class="note">로그인이나 개인정보 입력 없이 바로 참여할 수 있습니다.</p></section>`);app.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>start(b.dataset.mode))}
function start(m){if(completion[m]){home();return;}mode=m;homeLink.hidden=false;const bank=m==='lost'?lost:delivery;if(seen[m].length===bank.length)seen[m]=[];const available=bank.map((_,i)=>i).filter(i=>!seen[m].includes(i));const index=shuffle(available)[0];seen[m].push(index);selected=null;picks=[];attempts=0;current={index,data:bank[index]};if(m==='lost'){current.options=shuffle([current.data[3],...current.data[4]]);renderLost()}else{current.gifts=shuffle(current.data);current.people=shuffle(current.data.map(x=>x[1]));picks=['','',''];renderDelivery()}}
function caseNo(){return (mode==='lost'?'L':'D')+'-'+String(current.index+1).padStart(2,'0')}
function renderLost(){const [item,place,clue]=current.data;navigate(`<section class="paper"><div class="kicker">분실물 센터 · 사건 ${caseNo()}</div><h2>이 물건의 주인은 누구일까요?</h2><div class="ticket"><div class="label">분실물</div><h2>${esc(item)}</h2><p><b>발견 장소:</b> ${esc(place)}</p><p><b>단서:</b> ${esc(clue)}</p></div><div class="options" role="group" aria-label="정답 선택">${current.options.map((x,i)=>`<button class="option" data-i="${i}" aria-pressed="false"><span class="letter">${'ABCD'[i]}</span>${esc(x)}</button>`).join('')}</div><button class="action" id="check" disabled>정답 확인</button><div class="feedback" id="feedback" role="status"></div><button class="action secondary" id="new">다른 문제 풀기</button></section>`);app.querySelectorAll('.option').forEach(b=>b.onclick=()=>{selected=Number(b.dataset.i);app.querySelectorAll('.option').forEach(z=>z.setAttribute('aria-pressed',String(z===b)));document.querySelector('#check').disabled=false;document.querySelector('#feedback').textContent=''});document.querySelector('#check').onclick=()=>{if(selected===null)return;attempts++;if(current.options[selected]===current.data[3])success();else document.querySelector('#feedback').textContent='아직 주인을 찾지 못했어요. 단서를 다시 읽고 도전해 보세요!'};document.querySelector('#new').onclick=()=>start(mode)}
function renderDelivery(){navigate(`<section class="paper"><div class="kicker">산타의 오배송 · 사건 ${caseNo()}</div><h2>선물을 올바르게 배달하세요!</h2><p class="muted">작품 속 인물에게 어울리는 가상의 선물이에요. 각 선물의 주인을 한 명씩 선택하세요.</p>${current.gifts.map((g,i)=>`<div class="gift"><label for="gift${i}">🎁 ${esc(g[0])}</label><select id="gift${i}" data-i="${i}"><option value="">받을 사람 선택</option>${current.people.map((p,j)=>`<option value="${j}">${esc(p)}</option>`).join('')}</select></div>`).join('')}<button class="action" id="check" disabled>배송 완료하기</button><div class="feedback" id="feedback" role="status"></div><button class="action secondary" id="new">다른 문제 풀기</button></section>`);app.querySelectorAll('select').forEach(s=>s.onchange=()=>{picks[Number(s.dataset.i)]=s.value;app.querySelectorAll('select').forEach(t=>t.classList.remove('wrong','right'));document.querySelector('#feedback').textContent='';document.querySelector('#check').disabled=!picks.every(v=>v!=='')});document.querySelector('#check').onclick=()=>{attempts++;let correct=0;current.gifts.forEach((g,i)=>{const ok=current.people[Number(picks[i])]===g[1];if(ok)correct++;document.querySelector('#gift'+i).className=ok?'right':'wrong'});if(correct===3)success();else document.querySelector('#feedback').textContent=correct+' / 3개 배송 성공! 잘못 배달된 선물을 다시 선택해 주세요.'};document.querySelector('#new').onclick=()=>start(mode)}
function success(){
  const done=mode;
  if(done!=='lost'&&done!=='delivery')return;
  if(completion[done])return;
  completion[done]=true;
  saveProgress();
  if(allDone()){showFinal();return;}
  homeLink.hidden=true;
  const remaining=done==='lost'?'delivery':'lost';
  const name=done==='lost'?'분실물 센터':'오배송';
  const nextName=remaining==='lost'?'분실물 센터':'오배송';
  navigate(`<section class="paper success"><h2>🎉 ${name} 성공!</h2><p>첫 번째 미션을 완료했어요.</p><div class="ticket"><b>진행 상황: 1 / 2 완료</b><p>${progressText()}</p></div><p>나머지 미션까지 성공하면 최종 참여 인증을 받을 수 있어요.</p><button class="action" id="nextMission">${nextName} 도전하기</button><button class="action secondary" id="home">처음으로 돌아가기</button></section>`);
  document.querySelector('#nextMission').onclick=()=>start(remaining);
  document.querySelector('#home').onclick=home;
}
function showFinal(){
  if(!allDone())return;
  mode=null;homeLink.hidden=true;
  navigate(`<section class="paper success"><div class="stamp" aria-hidden="true"><span>✓</span>해결 완료</div><h2>모든 사건 해결 완료!</h2><p>산타의 배송을 도와줘서 고마워요.</p><div class="ticket"><b>미션 2 / 2 완료</b><p>✓ 산타의 분실물 센터</p><p>✓ 산타의 오배송</p></div><div class="certificate">최종 참여 인증 완료!<small>도서부원에게 이 화면을 보여주세요.</small></div><p class="note">배송 사고 센터 참여 인증용 화면입니다.</p><button class="action secondary" id="reset">새로 시작하기</button></section>`);
  document.querySelector('#reset').onclick=()=>{if(window.confirm('두 미션의 완료 기록을 지우고 처음부터 시작할까요?')){completion.lost=false;completion.delivery=false;seen.lost=[];seen.delivery=[];saveProgress();home();}};
}
homeLink.onclick=home;home();
