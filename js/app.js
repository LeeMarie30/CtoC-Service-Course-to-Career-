/* CtoC: Course to Career — 프론트엔드
 * 화면: home → dept → liked → dis → load → jobs(직업 + 강의 추천) → plan (트랙 2: dept → t2 → load …)
 * 디자인: Figma '과목에서 찾은 진로, 다크 에디션'
 */
// ---- 데이터 불러오기 (data/*.json) ----
// no-cache: 데이터 파일을 바꿔 올리면 브라우저가 바로 새 파일을 받아요(바뀌지 않았으면 저장본 사용)
const loadJSON=f=>fetch(`data/${f}.json`,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(f);return r.json()});
let cat,jobsData,sim,masc,cat1=null,sim1=null;
try{[cat,jobsData,sim,masc]=await Promise.all(['catalog','jobs','similarity','mascots'].map(loadJSON))}
catch(e){document.getElementById('app').innerHTML='<p class="empty">데이터를 불러오지 못했어요. README의 “로컬에서 실행하기”를 확인해 주세요.</p>';throw e}
// 2026-1(추천 강의) 데이터: 없으면 2026-2 데이터로 대신해요
try{[cat1,sim1]=await Promise.all(['catalog_2026_1','similarity_2026_1'].map(loadJSON))}catch(e){cat1=sim1=null}
const SIM_METHOD=sim.method||'';
const SEM=(c,s)=>({ver:c.version,depts:c.depts,courses:c.courses,acts:c.acts,dtop:c.deptTopActs,top:s.top});
const D2=SEM(cat,sim),D1=cat1&&sim1?SEM(cat1,sim1):D2;
// 입력(들은 수업, 관심 있는 수업의 활동)은 2026-2(IN=D2), 직업 추천 화면의 강의 추천과 수강 계획은 2026-1(D1)
const DATA={groups:cat.groups,jobs:jobsData.jobs,depts:D2.depts,dtop:D2.dtop,top:D2.top};
const IMG={c:masc.common,d:masc.dept};
const $=s=>document.querySelector(s);
// 조사 고르기: 앞 글자에 받침이 있으면 a(을/이/은), 없으면 b(를/가/는)
const jo=(w,a,b)=>{w=String(w).trim();const ch=w.charCodeAt(w.length-1);let bat;
 if(ch>=0xAC00&&ch<=0xD7A3)bat=(ch-0xAC00)%28>0;
 else if(/[0-9]$/.test(w))bat=/[013678]$/.test(w);
 else bat=/[lmnrbkpt]$/i.test(w);
 return bat?a:b};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const M=n=>IMG.c[n]||IMG.c['기본'];
const DM=d=>IMG.d[d]||M('기본');
const GICON=['🔍','✏️','🛠️','🎤','💬','🧪'],GBG=['var(--skysoft)','var(--psoft)','var(--mintsoft)','rgba(255,140,170,.14)','rgba(243,200,106,.14)','rgba(140,200,255,.14)'];
const GN=DATA.groups;
const J=DATA.jobs;
let A=D2.acts,C=D2.courses,IN=D2;
function useTrack(t){IN=D2;A=IN.acts;C=IN.courses;DATA.depts=IN.depts;DATA.dtop=IN.dtop;DATA.top=IN.top}
const RC=D1.courses,RA=D1.acts,RD=D1.depts; // 추천 강의(2026-1)
// inverse index job -> [[act,sim]] (2026-1 강의 활동)
const JI=J.map(()=>[]);D1.top.forEach((l,a)=>l.forEach(([j,s])=>JI[j].push([a,s])));
const simOf=(a,j)=>{const l=DATA.top[a];for(const x of l)if(x[0]===j)return x[1];return 0};
const jobAct=(a,j)=>{for(const x of DATA.top[a])if(x[0]===j)return J[j].a[x[2]]||'';return ''};
const PLAN_KEY='ctoc_plan_rec2026-1_kure_1204'; // 과목 번호가 바뀌면 키도 바꿔요(예전 저장본이 다른 과목을 가리키지 않게)
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const S={view:'home',track:1,dept:null,q:'',liked:new Set(),dis:{},disFocus:null,t2:{},t2Focus:null,off:new Set(),job:null,taken:new Set(),plan:store.get(PLAN_KEY,[]).filter(p=>p&&RC[p.i])};
const courseIdx=d=>C.map((c,i)=>[c,i]).filter(([c])=>c.d===d).map(([,i])=>i);
const weeks=w=>{if(!w)return'';const n=w.split(/[,\s]+/).map(Number).filter(x=>x>0);if(!n.length)return'';if(n.length===1)return n[0]+'주차';const s=[...new Set(n)].sort((a,b)=>a-b);const r=s.every((x,i)=>!i||x===s[i-1]+1);return r?`${s[0]}–${s.at(-1)}주차`:s.slice(0,3).join(', ')+'주차'};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),1800)};
const ICON={search:'<svg width="20" height="20" viewBox="0 0 20 20"><circle cx="9" cy="9" r="6" fill="none" stroke="#8a879a" stroke-width="2"/><path d="M13.5 13.5L17 17" stroke="#8a879a" stroke-width="2" stroke-linecap="round"/></svg>',
chev:'<svg width="14" height="14" viewBox="0 0 14 14"><path d="M5 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
go:'<svg width="14" height="14" viewBox="0 0 14 14"><path d="M5 3l4 4-4 4" fill="none" stroke="#1b1730" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
check:'<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7.3l2.6 2.6L11 4.5" fill="none" stroke="#1b1730" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
x:'<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
info:'<svg width="16" height="16" viewBox="0 0 18 18" style="flex:none;margin-top:2px"><circle cx="9" cy="9" r="8" fill="none" stroke="#7f7c8f" stroke-width="1.6"/><path d="M9 8v4.5" stroke="#7f7c8f" stroke-width="1.8" stroke-linecap="round"/><circle cx="9" cy="5.5" r="1.1" fill="#7f7c8f"/></svg>',
book:'<svg width="24" height="24" viewBox="0 0 26 26"><path d="M4 6.5c3-1.5 6-1.5 9 .5v13c-3-2-6-2-9-.5zM22 6.5c-3-1.5-6-1.5-9 .5v13c3-2 6-2 9-.5z" fill="none" stroke="#c9bfff" stroke-width="2" stroke-linejoin="round"/></svg>',
spark:'<svg width="24" height="24" viewBox="0 0 26 26"><path d="M13 3l2.2 6.3L21.5 11.5l-6.3 2.2L13 20l-2.2-6.3L4.5 11.5l6.3-2.2z" fill="none" stroke="#c9bfff" stroke-width="2" stroke-linejoin="round"/></svg>'};
const PROG={home:0,dept:.17,liked:.34,dis:.5,t2:.4,load:.6,jobs:.8,plan:1};
function go(v){S.view=v;closeDrawer();render();window.scrollTo({top:0,behavior:'instant'})}
// status는 HTML(호출하는 쪽에서 esc 처리). guide가 있으면 '막힌 버튼' 대신 눌렀을 때 무엇이 빠졌는지 안내
function bar(status,nextLabel,onNext,onBack,disabled,guide){const b=$('#bar');b.hidden=false;$('#status').innerHTML=status;const n=$('#next');n.textContent=nextLabel;
 const g=!!(disabled&&guide);n.disabled=!!disabled&&!g;n.classList.toggle('wait',g);g?n.setAttribute('aria-disabled','true'):n.removeAttribute('aria-disabled');n.onclick=g?guide:onNext;$('#back').onclick=onBack}
function noBar(){$('#bar').hidden=true}
function render(){
 $('#prog').style.width=(PROG[S.view]||0)*100+'%';$('#planCnt').textContent=S.plan.length;
 ({home,dept,liked,dis,t2,load,jobs,plan})[S.view]();
}
/* ---------- home */
function home(){noBar();
 $('#app').innerHTML=`<section class="hero"><div>
 <div class="hello">👋 안녕하세요, 성신의 진로 친구 수룡이에요</div>
 <h1>들었던 수업 속에<br>나와 맞는 진로가 숨어 있어요</h1>
 <p class="lead">과목 이름보다 수업에서 직접 해 본 활동에 집중해요. 수룡이가 그 활동을 하는 직업과, 다음 학기에 들으면 좋을 과목을 함께 찾아드릴게요.</p>
 <button class="path" data-t="1" style="margin-top:26px"><span class="ic">${ICON.book}</span><span><b>수강한 전공 과목이 있어요</b><small>좋았던 수업과 피하고 싶었던 수업으로 찾아볼게요</small></span><span class="go">${ICON.go}</span></button>
 <button class="path" data-t="2"><span class="ic">${ICON.spark}</span><span><b>아직 전공 수업을 듣지 못했어요</b><small>관심 학과 수업의 활동으로 미리 찾아볼게요</small></span><span class="go">${ICON.go}</span></button>
 <p class="cap" style="margin-top:18px">진로를 먼저 정하지 않아도 괜찮아요 :)</p></div>
 <div class="vis"><div class="stage"><div class="orb"></div><div class="arc"></div><div class="ring"></div>
 <img class="m" src="${M('책읽기')}" alt="책을 읽는 수룡이">
 <span class="fl b float" style="right:4%;top:6%">나한테 맞는 일은 뭘까?</span>
 <span class="fl l float d2" style="left:-2%;top:40%">♡ 발표하기</span>
 <span class="fl l float d3" style="right:-3%;top:68%">♡ 서비스 기획하기</span>
 <span class="fl p float" style="left:6%;bottom:4%">UX 디자인 컨설턴트</span></div></div></section>
 <h2 style="font-size:22px;margin:24px 0 0">수룡이는 이렇게 찾아요</h2>
 <div class="steps">${[['책읽기','수업 고르기','좋았던 수업과 피하고 싶었던 수업을 골라요','rgba(243,200,106,.12)'],['치어리딩','활동 살펴보기','수업에서 한 활동을 수룡이가 정리해요','var(--skysoft)'],['아이디어','진로와 과목 발견','비슷한 활동을 하는 직업과 다음 과목을 만나요','var(--psoft)']].map(([m,a,b,bg])=>`<div class="step"><div class="art" style="background:${bg}"><img src="${M(m)}" alt=""></div><div><b>${a}</b><p>${b}</p></div></div>`).join('')}</div>`;
 document.querySelectorAll('.path').forEach(b=>b.onclick=()=>{const t=+b.dataset.t;if(t!==S.track){S.dept=null;S.liked.clear();S.dis={};S.t2={};S.taken.clear()}S.track=t;useTrack(t);S.q='';go('dept')});
}
/* ---------- dept */
function dept(){
 const cho=s=>{const c=s.charCodeAt(0);return c<0xAC00?99:Math.floor((c-0xAC00)/588)};
 const groups=[['ㄱ – ㅁ',k=>k<=6],['ㅂ – ㅅ',k=>k>6&&k<=10],['ㅇ – ㅎ, 영문',k=>k>10]];
 const di=S.dept;
 function dlHtml(){const q=S.q.trim();const ds=DATA.depts.map((d,i)=>[d,i]).filter(([d])=>!q||d.includes(q));return `${groups.map(([g,f])=>{const l=ds.filter(([d])=>f(cho(d)));return l.length?`<div class="sec-h">${g}</div><div class="chips">${l.map(([d,i])=>`<button class="chip ${i===di?'sel':''}" data-d="${i}">${esc(d)}</button>`).join('')}</div>`:''}).join('')||'<p class="empty">찾는 학과가 없어요</p>'}`}
 const top=di==null?[]:DATA.dtop[di].slice(0,4);
 const avail=di==null?0:courseIdx(di).filter(i=>C[i].a.length).length;
 $('#app').innerHTML=`<div class="two"><div>
 <h1>${S.track===1?'어느 학과 수업을 들었나요?':'어느 학과가 궁금한가요?'}</h1>
 <p class="lead">${S.track===1?'전공 수업을 들은 학과를 골라 주세요. 복수전공이라면 한 학과씩 살펴볼 수 있어요.':'관심 있는 학과를 골라 주세요. 그 학과 수업에서 하는 활동을 보여드릴게요.'}</p>
 <label class="search" style="margin-top:22px">${ICON.search}<input id="q" placeholder="학과 이름으로 찾기" value="${esc(S.q)}" aria-label="학과 검색"></label>
 <div id="dl">${dlHtml()}</div>
 </div><div class="panel prev sticky">${di==null?`<div class="art"><img src="${M('안내')}" alt=""></div><h2>학과를 골라 주세요</h2><p class="c">학과마다 다른 수룡이가 기다리고 있어요</p>`:
 `<div class="art"><img src="${DM(DATA.depts[di])}" alt=""></div><h2>${esc(DATA.depts[di])}</h2><p class="c">${esc(DATA.depts[di])} 수룡이가 함께할게요</p><hr>
 ${top.length?`<p class="cap" style="margin:0 0 10px">이 학과 수업에서 자주 하는 활동</p><div class="chips">${top.map(a=>`<span class="chip">${esc(A[a][0])}</span>`).join('')}</div>`:'<p class="cap">이 학과는 강의계획서에 수업 활동 정보가 없어요. 다른 학과의 활동으로 둘러볼 수 있어요.</p>'}`}</div></div>`;
 const bindD=()=>document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{S.dept=+b.dataset.d;S.liked.clear();S.dis={};S.disFocus=null;S.t2={};S.t2Focus=null;dept()});bindD();
 const qi=$('#q');qi.oninput=()=>{S.q=qi.value;$('#dl').innerHTML=dlHtml();bindD()};
 const ok=di!=null&&avail>0;
 if(di!=null&&!avail&&S.track===1) bar('이 학과는 고를 수 있는 수업이 없어요','활동으로 둘러보기',()=>{S.track=2;useTrack(2);S.dept=null;S.liked.clear();S.dis={};go('dept')},()=>go('home'));
 else bar(di==null?'학과를 골라 주세요':`${esc(DATA.depts[di])}${jo(DATA.depts[di],'을','를')} 골랐어요`,S.track===1?'이 학과 수업 고르기':'이 학과 활동 보기',()=>go(S.track===1?'liked':'t2'),()=>go('home'),!ok);
}
/* ---------- course card */
function card(i,state,mark){const c=C[i];const a=c.a;
 const show=a.slice(0,3).map(x=>`<span class="chip">${esc(A[x[0]][0])}</span>`).join('')+(a.length>3?`<span class="chip mut">+${a.length-3}</span>`:'');
 return `<div class="cc ${state} ${mark==='focus'?'focus':''}" data-c="${i}" role="button" tabindex="0"><div class="t"><div><h3>${esc(c.n)}</h3><div class="meta">${esc(c.t||'전공')}</div></div><span class="ck">${state==='liked'?ICON.check:state==='dis'?'<span style="color:#2a1510">'+ICON.x+'</span>':''}</span></div><div class="chips">${show}</div><button class="more" data-all="${i}">수업 활동 모두 보기 ${ICON.chev}</button>${mark==='need'?`<button class="needb" data-f="${i}"><i></i>이유 고르기 ${ICON.chev}</button>`:''}</div>`}
function naCard(i){return `<div class="cc na"><h3>${esc(C[i].n)}</h3><div class="meta">수업 활동 정보가 없어 추천에 쓸 수 없어요</div></div>`}
function bindCards(onPick,onX){document.querySelectorAll('.cc[data-c]').forEach(el=>{const i=+el.dataset.c;el.onclick=e=>{if(e.target.closest('[data-all],[data-f]'))return;if(onX&&e.target.closest('.ck')&&el.classList.contains('dis')){onX(i);return}onPick(i)};el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onPick(i)}}});document.querySelectorAll('[data-all]').forEach(b=>b.onclick=e=>{e.stopPropagation();openDrawer(+b.dataset.all)})}
/* ---------- liked */
function liked(){const di=S.dept;const all=courseIdx(di);const q=S.q2||'';
 const na=all.filter(i=>!C[i].a.length);
 const lres=()=>{const q=(S.q2||'').trim();const av=all.filter(i=>C[i].a.length&&(!q||C[i].n.includes(q)));return `<div class="grid3" style="margin-top:26px">${av.map(i=>card(i,S.liked.has(i)?'liked':'')).join('')||'<p class="empty">찾는 과목이 없어요</p>'}</div>`};
 $('#app').innerHTML=`<div class="row"><div style="flex:1"><span class="tag">${esc(DATA.depts[di])}</span><h1 style="margin-top:12px">어떤 수업이 좋았나요?</h1><p class="lead">즐겁게 들었던 수업을 모두 골라 주세요. 수업에서 한 활동을 바탕으로 진로를 찾아요.${IN.ver?` <span class="ex">*${esc(IN.ver)} 개설 과목 기준</span>`:''}</p></div>
 <label class="search" style="width:280px;height:46px">${ICON.search}<input id="q2" placeholder="과목 이름으로 찾기" value="${esc(q)}" aria-label="과목 검색"></label></div>
 <div id="lres">${lres()}</div>
 ${na.length?`<div class="note">${ICON.info} 아래 과목은 강의계획서에 수업 활동 정보가 없어 추천에 쓸 수 없어요</div><div class="grid3">${na.map(naCard).join('')}</div>`:''}`;
 const pick=i=>{S.liked.has(i)?S.liked.delete(i):S.liked.add(i);delete S.dis[i];liked()};bindCards(pick);
 const qi=$('#q2');qi.oninput=()=>{S.q2=qi.value;$('#lres').innerHTML=lres();bindCards(pick)};
 bar(S.liked.size?`좋았던 수업 ${S.liked.size}개를 골랐어요`:'좋았던 수업을 하나 이상 골라 주세요','다음',()=>{S.q2='';go('dis')},()=>go('dept'),!S.liked.size);
}
/* ---------- 이유 고르기 (트랙1 피하고 싶었던 수업, 트랙2 끌리지 않는 활동 공통) */
const MOBILE=()=>matchMedia('(max-width:980px)').matches;
// 안내 머리말: [이름]의 [○○ 이유]를 골라 주세요
const eul=w=>jo(w,'을','를');
function askHead(name,what,done,josa='의',need='이유를 골라야 넘어갈 수 있어요'){return `<div class="ask ${done?'ok':''}"><img src="${M(done?'응원':'질문')}" alt=""><div>
 <span class="badge">${done?'✓ 다 골랐어요':'<i></i>'+need}</span>
 <p><mark>${esc(name)}</mark>${josa} <b>${what}</b>${eul(what)} ${done?'골랐어요':'골라 주세요'}</p></div></div>`}
function reasonTabs(ids,f,nameOf,needOf,label){if(ids.length<2)return'';
 return `<div class="rtabs"><span class="cap">${label} ${ids.length}개를 골랐어요. 눌러서 오갈 수 있어요</span><div class="chips">${ids.map(k=>`<button class="rtab ${k===f?'on':''} ${needOf(k)?'need':''}" data-f="${k}">${needOf(k)?'<i></i>':'✓ '}${esc(nameOf(k))}</button>`).join('')}</div></div>`}
// 다음 버튼을 눌렀는데 이유가 비어 있으면: 그 자리로 데려가 흔들어 알려 줌
function nudge(redraw,setFocus){setFocus();redraw();
 requestAnimationFrame(()=>{const el=[...document.querySelectorAll('.reason.need')].find(e=>e.offsetParent!==null);if(!el)return;
  (MOBILE()?(document.querySelector('.cc.focus,.ac.focus')||el):el).scrollIntoView({behavior:'smooth',block:MOBILE()?'start':'center'});el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')});
 if(!MOBILE())toast($('#status').textContent.replace(/^‘[^’]*’(의|에서) /,''))}
// 모바일: 방금 고른 카드 바로 아래 이유 칸이 화면에 보이도록
function followReason(){if(!S._scroll)return;S._scroll=false;if(!MOBILE())return;
 requestAnimationFrame(()=>{const card=document.querySelector('.cc.focus,.ac.focus'),el=document.querySelector('.reason.inl');if(!card||!el)return;
  const top=card.getBoundingClientRect().top,bot=el.getBoundingClientRect().bottom,bar=$('#bar').offsetHeight||0;
  if(top<70||bot>innerHeight-bar-8)card.scrollIntoView({behavior:'smooth',block:'start'})})}
/* ---------- disliked */
const disIds=()=>Object.keys(S.dis).map(Number);
// 이유가 없거나, '활동이 안 맞았어요'인데 활동을 하나도 안 골랐으면 아직 미완료
const disDone=i=>{const d=S.dis[i];return !!d.r&&(d.r!=='act'||d.acts.size>0)};
const disPend=()=>disIds().filter(i=>!disDone(i));
function dis(){const di=S.dept;const list=courseIdx(di).filter(i=>C[i].a.length&&!S.liked.has(i));
 if(S.disFocus!=null&&!S.dis[S.disFocus])S.disFocus=disPend()[0]??disIds().at(-1)??null;
 const f=S.disFocus,pend=disPend(),fNeed=f!=null&&!disDone(f);
 const names=[...S.liked].map(i=>C[i].n).join(', ');
 const panel=f==null?'':reasonPanel(f);
 $('#app').innerHTML=`<div class="two" style="margin-top:0"><div>
 <div class="row"><div style="flex:1"><h1>피하고 싶었던 수업도 있었나요?</h1><p class="lead">알려주시면 나와 맞지 않는 활동은 덜 추천해 드려요.<br>없다면 건너뛰어도 괜찮아요.</p></div><button class="chip" id="skip" style="border:1px solid var(--line2);background:none;padding:9px 14px">없어요, 건너뛸게요</button></div>
 <div class="grid2 flow" style="margin-top:22px">${list.map(i=>card(i,S.dis[i]?'dis':'',S.dis[i]?(i===f?'focus':!disDone(i)?'need':''):'')+(i===f?`<div class="panel reason inl ${fNeed?'need':''} ${S._scroll?'enter':''}">${panel}</div>`:'')).join('')}</div>
 <div class="hint">♡ 좋았던 수업으로 고른 ${esc(names)}${jo(names,'은','는')} 목록에서 뺐어요</div></div>
 ${f==null?'<div class="side-slot"></div>':`<div class="panel reason side sticky ${fNeed?'need':''} ${S._scroll?'enter':''}" id="rp">${panel}</div>`}</div>`;
 bindCards(i=>{if(S.dis[i]&&i!==S.disFocus){S.disFocus=i}else if(S.dis[i]){delete S.dis[i];S.disFocus=null}else{S.dis[i]={r:null,acts:new Set()};S.disFocus=i}S._scroll=true;dis()},
  i=>{delete S.dis[i];if(S.disFocus===i)S.disFocus=null;dis()});
 $('#skip').onclick=()=>{S.dis={};startLoad()};
 bindReason();followReason();
 const n=disIds().length,pick=Object.values(S.dis).reduce((s,d)=>s+(d.r==='act'?d.acts.size:0),0);
 const first=pend.includes(f)?f:pend[0];
 bar(pend.length?`<em class="warn">${S.dis[first].r==='act'?`‘${esc(C[first].n)}’에서 안 맞았던 활동을 골라 주세요`:`‘${esc(C[first].n)}’의 이유를 골라 주세요`}</em>`:n?`피하고 싶었던 수업 ${n}개${pick?`, 피하고 싶은 활동 ${pick}개`:''}를 골랐어요`:'없다면 바로 진로를 찾아도 돼요',
  '나와 맞는 진로 찾기',startLoad,()=>go('liked'),pend.length>0,()=>nudge(dis,()=>{if(!disPend().includes(S.disFocus))S.disFocus=disPend()[0]}));
}
function reasonPanel(i){const d=S.dis[i];const c=C[i];const actNeed=d.r==='act'&&!d.acts.size;
 const opts=[['act','수업에서 한 활동이 안 맞았어요','예: 발표, 토론, 실습'],['topic','다루는 주제가 안 끌렸어요','예: 고전 문학, 경제 정책, 인체 구조'],['other','다른 이유예요','과제량, 강의 방식, 시간표 등']];
 const head=actNeed?askHead(c.n,'안 맞았던 활동',false,'에서','활동을 골라야 넘어갈 수 있어요'):askHead(c.n,'피하고 싶은 이유',disDone(i));
 return `${reasonTabs(disIds(),i,k=>C[k].n,k=>!disDone(k),'피하고 싶었던 수업')}${head}<p class="cap" style="margin:0">하나만 골라 주세요</p>
 ${opts.map(([k,t,h])=>`<button class="opt ${d.r===k?'on':''}" data-r="${k}"><span class="rd"></span><span><b>${t}</b><small>${h}</small></span></button>${k==='act'&&d.r==='act'?`<div class="pickbox ${actNeed?'need':''}"><b>어떤 활동이 안 맞았나요?</b><p class="cap" style="margin:-6px 0 10px">하나 이상 골라 주세요. 고른 활동은 다른 수업에서도 덜 추천해요.</p><div class="chips">${c.a.map(([a])=>`<button class="chip ${d.acts.has(a)?'pick':''}" data-pa="${a}">${d.acts.has(a)?'✕ ':''}${esc(A[a][0])}</button>`).join('')}</div><p class="cap" style="margin:10px 0 0">이 수업에서만 힘들었다면 ‘다른 이유예요’를 골라 주세요.</p></div>`:''}`).join('')}
 <button class="lnk rmf" data-rmf>이 수업은 선택 취소할게요</button>`}
function bindReason(){const i=S.disFocus;if(i==null)return;
 document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{S.dis[i].r=b.dataset.r;dis()});
 document.querySelectorAll('[data-pa]').forEach(b=>b.onclick=()=>{const a=+b.dataset.pa,s=S.dis[i].acts;s.has(a)?s.delete(a):s.add(a);dis()});
 document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{S.disFocus=+b.dataset.f;S._scroll=true;dis()});
 document.querySelectorAll('[data-rmf]').forEach(b=>b.onclick=()=>{delete S.dis[i];S.disFocus=null;dis()});}
/* ---------- track 2 */
const t2Dis=()=>Object.keys(S.t2).map(Number).filter(a=>S.t2[a].s==='dis');
const t2Pend=()=>t2Dis().filter(a=>!S.t2[a].r);
function t2(){const di=S.dept;const tops=DATA.dtop[di];
 if(S.t2Focus!=null&&S.t2[S.t2Focus]?.s!=='dis')S.t2Focus=t2Pend()[0]??null;
 const f=S.t2Focus,pend=t2Pend(),fNeed=f!=null&&!S.t2[f].r;
 const where=a=>{const n=courseIdx(di).filter(i=>C[i].a.some(x=>x[0]===a)).map(i=>C[i].n);return n.slice(0,2).join(', ')+(n.length>2?' 등':'')+'에서 해요'};
 const byG={};tops.forEach(a=>(byG[A[a][1]] ||= []).push(a));
 const panel=f==null?'':t2Reason(f);
 $('#app').innerHTML=`<div class="two" style="margin-top:0"><div><span class="tag">${esc(DATA.depts[di])}</span><h1 style="margin-top:12px">어떤 활동을 해보고 싶나요?</h1><p class="lead">${esc(DATA.depts[di])} 수업에서 자주 하는 활동이에요. 경험이 없어도 괜찮아요. 마음이 가는 대로 골라 주세요.</p>
 ${Object.keys(byG).sort().map(g=>`<div class="sec-h" style="font-size:14px;color:var(--sub);font-weight:700">${GN[g]}</div><div class="grid2 flow">${byG[g].map(a=>{const st=S.t2[a]?.s||'';const nd=st==='dis'&&!S.t2[a].r&&a!==f;
  return `<div class="ac ${st} ${a===f?'focus':''}"><div><h3>${esc(A[a][0])}</h3><div class="w">${esc(where(a))}</div></div><div class="tg"><button class="l" data-l="${a}">♡ 해보고 싶어요</button><button class="d" data-x="${a}">✕ 끌리지 않아요</button></div>${nd?`<button class="needb" data-f="${a}"><i></i>이유 고르기 ${ICON.chev}</button>`:''}</div>`+(a===f?`<div class="panel reason inl ${fNeed?'need':''} ${S._scroll?'enter':''}">${panel}</div>`:'')}).join('')}</div>`).join('')}</div>
 ${f==null?'<div class="side-slot"></div>':`<div class="panel reason side sticky ${fNeed?'need':''} ${S._scroll?'enter':''}">${panel}</div>`}</div>`;
 document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{const a=+b.dataset.l;S.t2[a]?.s==='like'?delete S.t2[a]:S.t2[a]={s:'like'};t2()});
 document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const a=+b.dataset.x;if(S.t2[a]?.s==='dis'){delete S.t2[a];if(S.t2Focus===a)S.t2Focus=null}else{S.t2[a]={s:'dis',r:null};S.t2Focus=a;S._scroll=true}t2()});
 document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{S.t2Focus=+b.dataset.f;S._scroll=true;t2()});
 document.querySelectorAll('[data-r2]').forEach(b=>b.onclick=()=>{S.t2[f].r=b.dataset.r2;t2()});
 document.querySelectorAll('[data-rmf]').forEach(b=>b.onclick=()=>{delete S.t2[f];S.t2Focus=null;t2()});
 followReason();
 const L=Object.values(S.t2).filter(x=>x.s==='like').length,X=t2Dis().length;const first=pend.includes(f)?f:pend[0];
 bar(pend.length?`<em class="warn">‘${esc(A[first][0])}’의 이유를 골라 주세요</em>`:L?`해보고 싶은 활동 ${L}개${X?`, 끌리지 않는 활동 ${X}개`:''}를 골랐어요`:'해보고 싶은 활동을 하나 이상 골라 주세요',
  '나와 맞는 진로 찾기',startLoad,()=>go('dept'),!L||pend.length>0,pend.length?()=>nudge(t2,()=>{if(!t2Pend().includes(S.t2Focus))S.t2Focus=t2Pend()[0]}):null);
}
function t2Reason(a){const r=S.t2[a].r;const o=[['act','이런 활동은 하고 싶지 않아요','활동 자체가 끌리지 않을 때'],['topic','주제가 안 끌려요','예: 공간, 패션, 브랜드'],['unsure','잘 모르겠어요, 어려워 보여요','괜찮아요. 해 보면 달라질 수도 있어요']];
 return `${reasonTabs(t2Dis(),a,k=>A[k][0],k=>!S.t2[k].r,'끌리지 않는 활동')}${askHead(A[a][0],'끌리지 않는 이유',!!r)}<p class="cap" style="margin:0">하나만 골라 주세요</p>${o.map(([k,t,h])=>`<button class="opt ${r===k?'on':''}" data-r2="${k}"><span class="rd"></span><span><b>${t}</b><small>${h}</small></span></button>`).join('')}
 <button class="lnk rmf" data-rmf>이 활동은 선택 취소할게요</button>`}
/* ---------- scoring */
function signals(){const pos=new Map(),neg=new Map();const add=(m,a,w)=>m.set(a,(m.get(a)||0)+w);
 if(S.track===1){for(const i of S.liked){const a=C[i].a;a.forEach(([x])=>add(pos,x,1/Math.sqrt(a.length)))}
  for(const [i,d] of Object.entries(S.dis)){const a=C[i].a;if(d.r==='act')d.acts.forEach(x=>add(neg,x,1));if(d.r==='topic')a.forEach(([x])=>add(neg,x,.35/Math.sqrt(a.length)))}}
 else{for(const [a,v] of Object.entries(S.t2)){if(v.s==='like')add(pos,+a,1);if(v.s==='dis'){if(v.r==='act')add(neg,+a,1);if(v.r==='topic')add(neg,+a,.35)}}}
 for(const a of neg.keys())if(neg.get(a)>=1)pos.delete(a); // explicit dislike wins
 for(const a of S.off)pos.delete(a);
 return {pos,neg}}
function rankJobs(){const {pos,neg}=signals();const sc=new Float64Array(J.length),wsum=[...pos.values()].reduce((s,x)=>s+x,0)||1;
 for(const [a,w] of pos)for(const [j,s] of DATA.top[a])sc[j]+=w*s/100;
 for(const [a,w] of neg)for(const [j,s] of DATA.top[a])sc[j]-=w*s/100*1.2;
 const r=[...sc].map((s,j)=>[j,s/wsum]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,5);
 return r.map(([j])=>{const pr=[...pos.keys()].map(a=>[a,simOf(a,j)*(pos.get(a))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([a])=>[a,jobAct(a,j)]);return {j,pr}})}
function contrib(){const {pos}=signals0();return [...pos.keys()]}
function signals0(){const o=S.off;S.off=new Set();const r=signals();S.off=o;return r}
// 들은 수업(2026-2)과 이름이 같은 2026-1 강의는 빼요. 피한 활동은 활동 문구로 맞춰요
function rankCourses(j){const {neg}=signals();const heard=new Set([...S.liked,...Object.keys(S.dis).map(Number)].map(i=>C[i].n));
 const avoid=new Set([...neg].filter(([,w])=>w>=1).map(([a])=>A[a][0]));const best=new Map();
 for(const [a,s] of JI[j])best.set(a,s);
 const out=[];RC.forEach((c,i)=>{if(S.taken.has(i)||heard.has(c.n)||!c.a.length)return;if(c.a.some(([a])=>avoid.has(RA[a][0])))return;const ss=c.a.map(([a])=>best.get(a)||0).sort((x,y)=>y-x);const s=ss[0]+.5*(ss[1]||0);if(s>0)out.push([i,s])});
 out.sort((a,b)=>b[1]-a[1]);const seen=new Set(),res=[];for(const [i,s] of out){const k=RC[i].n;if(seen.has(k))continue;seen.add(k);res.push(i);if(res.length===5)break}
 return res.map(i=>({i,acts:RC[i].a.map(([a])=>a).sort((x,y)=>(best.get(y)||0)-(best.get(x)||0)).slice(0,3)}))}
/* ---------- loading */
function startLoad(){S.off=new Set();S.open=null;S.reflAll=false;go('load')}
function load(){noBar();const st=[['질문','좋았던 수업의 활동을 모았어요'],['노트북과탐색','직업에서 하는 일과 비교하고 있어요'],['안내','다음 학기 과목을 고르고 있어요']];let k=0;
 const draw=()=>{$('#app').innerHTML=`<div class="load"><div class="art"><img src="${M(st[k][0])}" alt="생각하는 수룡이"></div><div><h1>수룡이가 나와 닮은 직업을 찾고 있어요</h1><p class="lead">잠깐만 기다려 주세요</p><div class="lst">${st.map((s,i)=>`<div class="${i<k?'':i===k?'on':'todo'}"><span class="dot ${i<k?'ok':i===k?'spin':''}"></span>${s[1]}</div>`).join('')}</div></div></div>`};
 draw();const t=setInterval(()=>{k++;if(k>=3){clearInterval(t);if(S.view==='load')go('jobs');return}if(S.view!=='load'){clearInterval(t);return}draw()},900)}
/* ---------- jobs (직업 결과 + 강의 추천을 한 화면에) */
const MODEL_NAME=(sim.model||'').includes('KURE')?'KURE-v1':(sim.model||'').includes('bge')?'BGE-M3':'';
const inPlan=i=>S.plan.some(p=>p.i===i);
function togglePlan(i,job,acts){const k=S.plan.findIndex(p=>p.i===i);if(k>=0){S.plan.splice(k,1);toast('수강 계획에서 뺐어요')}else{S.plan.push({i,job,acts});toast('수강 계획에 담았어요')}store.set(PLAN_KEY,S.plan);$('#planCnt').textContent=S.plan.length}
function relLine(j){const r=J[j].r||[];if(!r.length)return'';return `<div class="rel"><span class="rl">관련 직업</span><div class="rjs">${r.map(n=>`<span>${esc(n)}</span>`).join('')}</div></div>`}
function crsTab(j,recs,cnt,jobNames){
 return `<p class="cap" style="margin:0 0 10px">${esc(J[j].n)}${jo(J[j].n,'이','가')} 하는 일과 비슷한 활동을 하는 강의예요 <span class="ex">*${esc(D1.ver||'2026-1')} 개설 과목 기준</span></p>
 <ol class="crs">${recs.map(({i,acts},k)=>{const c=RC[i],a=inPlan(i),n=cnt.get(i)||1;return `<li class="${a?'added':''} ${n>1?'multi':''}"><span class="n">${k+1}</span><div class="b">
  <div class="chips"><span class="tag">${esc(RD[c.d])}</span><span class="chip mut">${esc(c.t||'전공')}</span>${n>1?`<span class="chip hot" title="${esc(jobNames(i).join(', '))}에서 함께 추천">추천된 다른 직업에서도 이 수업을 추천하고 있어요!</span>`:''}</div>
  <h3>${esc(c.n)}</h3><div class="chips">${acts.map(x=>`<span class="chip">${esc(RA[x][0])}</span>`).join('')}</div></div>
  <div class="f"><button class="x" data-taken="${i}">이미 들었어요</button><button class="btn sm ${a?'saved':'sec'}" data-add="${i}" data-j="${j}">${a?'✓ 담았어요':'+ 담기'}</button></div></li>`}).join('')||'<p class="empty">추천할 강의를 찾지 못했어요</p>'}</ol>`}
function jobs(){const all=contrib();const R=rankJobs();const {neg}=signals();const avoid=[...neg].filter(([,w])=>w>=.3).map(([a])=>a);
 const liked=S.reflAll?all:all.slice(0,8);S.open ||= new Set(R.length?[R[0].j]:[]);
 // 직업마다 강의 1~5위, 여러 직업에서 겹친 강의 세기
 const recs=new Map(R.map(r=>[r.j,rankCourses(r.j)]));const by=new Map();
 for(const [j,l] of recs)for(const {i} of l){(by.get(i)||by.set(i,[]).get(i)).push(j)}
 const cnt=new Map([...by].map(([i,l])=>[i,l.length]));const jobNames=i=>(by.get(i)||[]).map(j=>J[j].n);
 const multi=[...by].filter(([,l])=>l.length>1).sort((a,b)=>b[1].length-a[1].length);
 const P=S.plan;
 $('#app').innerHTML=`<div class="row" style="align-items:center"><div style="flex:1"><h1 class="dl">이런 직업과 잘 맞아요</h1><p class="lead">${S.track===1?`${IN.ver?esc(IN.ver)+' ':''}좋았던 수업에서 한 활동`:'해보고 싶은 활동'}과 비슷한 일을 하는 직업이에요. 직업을 누르면 들어 볼 강의 1~5위가 열려요.</p></div><img class="hdart" src="${M('아이디어')}" alt="" style="width:140px"></div>
 <div class="two jl"><div>
 <div class="panel refl"><div class="row"><b style="flex:1">이렇게 반영했어요</b><span class="cap">칩을 누르면 빼거나 다시 넣을 수 있어요</span></div>
 <div class="r"><b style="color:var(--p)">✓ ${S.track===1?'좋았던 활동':'해보고 싶은 활동'}</b><div class="chips">${liked.map(a=>`<button class="chip like ${S.off.has(a)?'off':''}" data-off="${a}">${esc(A[a][0])}</button>`).join('')}${all.length>8?`<button class="chip more8" id="reflMore" aria-expanded="${!!S.reflAll}">${S.reflAll?'접기':`+${all.length-8}`}</button>`:''}</div></div>
 ${avoid.length?`<div class="r"><b style="color:var(--coral)">✕ 피한 활동</b><div class="chips">${avoid.slice(0,8).map(a=>`<span class="chip dis">${esc(A[a][0])}</span>`).join('')}</div></div>`:''}</div>
 ${R.length?R.map((r,k)=>{const j=J[r.j],o=S.open.has(r.j),nm=(recs.get(r.j)||[]).filter(x=>(cnt.get(x.i)||1)>1).length;
  return `<article class="job ${k?'':'top'} ${o?'open':''}"><div class="rk">${k+1}</div><div class="i">
  <div class="jh" data-tog="${r.j}" role="button" tabindex="0" aria-expanded="${o}"><h2>${esc(j.n)}</h2> <span class="chip mut" style="vertical-align:4px;margin-left:6px">${esc(j.dm||'직업')}</span>${relLine(r.j)}</div>
  <p class="ds">${esc(j.ds)}</p>${r.pr.length?`<div class="pairs"><span class="cap">강의의 활동이 직업의 활동과 이렇게 연결됐어요</span>${r.pr.map(([a,t])=>`<div class="p"><span class="chip like">${esc(A[a][0])}</span><span class="to"><span class="arrow">→</span>${esc(t)}</span></div>`).join('')}</div>`:''}
  <button class="jtog" data-tog="${r.j}" aria-expanded="${o}">${o?'접기':'강의 추천 1~5위 보기'}${nm&&!o?` <span class="chip hot">공통 추천 강의 ${nm}개</span>`:''}<span class="cv">${ICON.chev}</span></button>
  ${o?`<div class="jdrop">${crsTab(r.j,recs.get(r.j)||[],cnt,jobNames)}</div>`:''}
  </div></article>`}).join(''):`<div class="panel empty" style="margin-top:16px">반영할 활동이 없어요. 칩을 다시 켜 주세요.</div>`}
 ${multi.length?`<section class="multi"><h2>공통 추천 강의</h2><p class="cap" style="margin:4px 0 14px">위 직업 중 두 곳 이상에서 1~5위에 든 강의예요</p>
  <div class="grid2">${multi.map(([i,l])=>{const c=RC[i],a=inPlan(i);return `<div class="rc ${a?'added':''}"><div class="chips"><span class="tag">${esc(RD[c.d])}</span><span class="chip mut">${esc(c.t||'전공')}</span></div><h2>${esc(c.n)}</h2><p class="cap" style="margin:0">${l.map(j=>esc(J[j].n)).join(', ')}</p><div class="f"><button class="x" data-taken="${i}">이미 들었어요</button><button class="btn sm ${a?'saved':'sec'}" data-add="${i}" data-j="${l[0]}">${a?'✓ 담았어요':'+ 담기'}</button></div></div>`}).join('')}</div></section>`:''}
 <div class="foot">${ICON.info}<span>${SIM_METHOD==='lexical-placeholder'?'지금 결과는 활동 문구의 글자 유사도로 계산한 임시 추천이에요.':`수업 활동과 직업 활동 문장의 의미가 얼마나 비슷한지(${MODEL_NAME||'문장 임베딩'})로 찾았어요. 잘 맞을 확률이 아니라 비슷한 정도예요.`} 강의 추천은 2026년 1학기 개설 과목 기준이에요. 다음 학기 개설 여부와 수강 조건은 수강신청 시스템에서 꼭 확인해 주세요.</span></div>
 <p style="margin-top:16px;color:var(--sub)">마음에 드는 직업이 없나요? <button class="lnk" id="redo">선택 다시 하기</button></p></div>
 <aside class="panel mine sticky"><div class="row" style="align-items:center"><b style="flex:1">내가 고른 강의</b><span class="chip ${P.length?'like':'mut'}">${P.length}</span></div>
 ${P.length?`<div class="ml">${P.map((p,k)=>{const c=RC[p.i];return `<div class="mi"><div><h3>${esc(c.n)}</h3><p>${esc(RD[c.d])}<i class="sep"></i>${esc(p.job)}</p></div><button class="xbtn" data-rm="${k}" aria-label="빼기">${ICON.x}</button></div>`}).join('')}</div>`
 :`<div class="ph"><img src="${M('고민')}" alt=""><p>직업을 눌러 강의를 담아 보세요. 담은 강의가 여기에 모여요.</p></div>`}
 <button class="btn pri" id="toPlan" ${P.length?'':'disabled'} style="width:100%;margin-top:14px">수강 계획 보기</button></aside></div>`;
 document.querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{const a=+b.dataset.off;S.off.has(a)?S.off.delete(a):S.off.add(a);jobs()});
 const rm=$('#reflMore');if(rm)rm.onclick=()=>{S.reflAll=!S.reflAll;jobs()};
 const tog=j=>{S.open.has(j)?S.open.delete(j):S.open.add(j);jobs()};
 document.querySelectorAll('[data-tog]').forEach(b=>{b.onclick=()=>tog(+b.dataset.tog);b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tog(+b.dataset.tog)}}});
 document.querySelectorAll('[data-taken]').forEach(b=>b.onclick=()=>{S.taken.add(+b.dataset.taken);toast('들은 강의는 빼고 다시 골랐어요');jobs()});
 document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const i=+b.dataset.add,j=+b.dataset.j;const r=(recs.get(j)||[]).find(x=>x.i===i);togglePlan(i,J[j].n,r?r.acts:RC[i].a.slice(0,3).map(([a])=>a));jobs()});
 document.querySelectorAll('.mine [data-rm]').forEach(b=>b.onclick=()=>{S.plan.splice(+b.dataset.rm,1);store.set(PLAN_KEY,S.plan);$('#planCnt').textContent=S.plan.length;jobs()});
 $('#toPlan').onclick=()=>go('plan');
 $('#redo').onclick=()=>go(S.track===1?'liked':'t2');
 if(MOBILE())bar(P.length?`강의 ${P.length}개를 담았어요`:'직업을 눌러 강의를 담아 보세요','수강 계획 보기',()=>go('plan'),()=>go(S.track===1?'dis':'t2'),!P.length);else noBar();
}
/* ---------- plan */
function plan(){const P=S.plan;const js=[...new Set(P.map(p=>p.job).filter(Boolean))];const job=js.length===1?js[0]:null;
 const acts=[...new Set(P.flatMap(p=>p.acts))].slice(0,8);
 noBar();
 $('#app').innerHTML=`<section class="phero"><div><div class="k">나의 수강 계획</div><h1>${P.length?`${job?esc(job)+jo(job,'을','를')+' 향해<br>':''}다음 학기 ${P.length}과목을 담았어요`:'아직 담은 과목이 없어요'}</h1></div><img src="${M('학사모와학위증')}" alt="학사모를 쓴 수룡이"></section>
 <div class="plan"><div class="panel" style="padding:6px 24px">${P.length?P.map((p,k)=>{const c=RC[p.i];return `<div class="prow"><div><div class="chips"><span class="tag">${esc(RD[c.d])}</span><span class="chip mut">${esc(c.t||'전공')}</span></div><h3>${esc(c.n)}</h3><p>${p.job?`${esc(p.job)} 추천<i class="sep"></i>`:''}${p.acts.map(a=>esc(RA[a][0])).join(', ')}</p></div><button class="xbtn" data-rm="${k}" aria-label="계획에서 빼기" style="color:var(--sub)">${ICON.x}</button></div>`}).join(''):`<div class="ph"><img src="${M('고민')}" alt=""><p>직업 결과에서 과목을 담아 보세요</p></div>`}</div>
 <div style="display:flex;flex-direction:column;gap:14px">${acts.length?`<div class="panel"><b>이 계획으로 해 볼 수 있는 활동</b><div class="chips" style="margin-top:12px">${acts.map(a=>`<span class="chip">${esc(RA[a][0])}</span>`).join('')}</div></div>`:''}
 <button class="btn pri" id="save" ${P.length?'':'disabled'}>계획 저장하기</button><button class="btn sec" id="more">다른 직업도 살펴보기</button>
 ${js.length?`<div class="panel pjobs"><b>강의를 추천한 직업</b><div class="chips">${js.map(n=>`<span class="chip jtag">${esc(n)}</span>`).join('')}</div></div>`:''}</div></div>
 <div class="foot">${ICON.info}<span>2026년 1학기 개설 과목 기준이에요. 다음 학기 개설 여부는 수강신청 시스템에서 직접 확인해 주세요 :)</span></div>`;
 document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{P.splice(+b.dataset.rm,1);store.set(PLAN_KEY,P);render()});
 $('#save').onclick=()=>{const txt='나의 수강 계획 (CtoC)\n'+(js.length?`관심 직업: ${js.join(', ')}\n`:'')+P.map(p=>`- ${RC[p.i].n} [${RD[RC[p.i].d]}, ${RC[p.i].t}]`).join('\n');
  try{const u=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));const a=document.createElement('a');a.href=u;a.download='나의_수강계획.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),500);toast('수강 계획을 저장했어요')}catch(e){navigator.clipboard?.writeText(txt);toast('수강 계획을 복사했어요')}};
 $('#more').onclick=()=>go(S.liked.size||Object.keys(S.t2).length?'jobs':'home');
}
/* ---------- drawer */
function openDrawer(i){const c=C[i];const by={};c.a.forEach(([a,w,g])=>(by[g??A[a][1]] ||= []).push([a,w]));
 const liked=S.view==='liked';const on=liked?S.liked.has(i):!!S.dis[i];
 $('#drawer').innerHTML=`<div class="bd"><div class="row" style="align-items:center"><span class="tag" style="flex:none">${esc(DATA.depts[c.d])}</span><span class="chip mut" style="flex:none;margin-left:6px">${esc(c.t||'전공')}</span><span class="sp" style="flex:1"></span><button class="xbtn" id="dx" aria-label="닫기" style="color:var(--sub)">${ICON.x}</button></div>
 <h2 style="font-size:24px;margin:18px 0 2px">${esc(c.n)}</h2><p class="lead" style="font-size:14px">이 수업에서는 이런 활동을 해요</p>
 ${Object.keys(by).sort().map(g=>`<div class="grp"><div class="gh"><span class="gi" style="background:${GBG[g]}">${GICON[g]}</span>${GN[g]}</div><div class="list">${by[g].map(([a,w])=>`<div>${esc(A[a][0])}<span>${weeks(w)}</span></div>`).join('')}</div></div>`).join('')}
 <p class="cap" style="margin-top:16px">강의계획서에 적힌 수업 내용을 바탕으로 정리했어요.</p></div>
 ${S.view==='liked'||S.view==='dis'?`<div class="ft"><button class="btn pri" style="width:100%" id="dok">${on?'선택 취소하기':liked?'✓ 이 수업이 좋았어요':'✕ 이 수업은 피하고 싶었어요'}</button></div>`:''}`;
 $('#drawer').classList.add('on');$('#drawer').setAttribute('aria-hidden','false');$('#scrim').classList.add('on');
 $('#dx').onclick=closeDrawer;const ok=$('#dok');if(ok)ok.onclick=()=>{if(liked){on?S.liked.delete(i):S.liked.add(i)}else{if(on){delete S.dis[i]}else{S.dis[i]={r:null,acts:new Set()};S.disFocus=i}}closeDrawer();render()}}
function closeDrawer(){$('#drawer').classList.remove('on');$('#drawer').setAttribute('aria-hidden','true');$('#scrim').classList.remove('on')}
$('#scrim').onclick=closeDrawer;document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
$('#logo').onclick=$('#svc').onclick=()=>go('home');$('#planBtn').onclick=()=>go('plan');
useTrack(S.track);render();
