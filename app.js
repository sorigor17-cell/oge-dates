const DATA = window.DATA;
const SUPABASE_URL = "";
const SUPABASE_KEY = "";
const KEY = "oge_dates_trainer_v1";
let S = loadState();
let currentMode = "dashboard";
let fc = {i:null, flip:false, dir:"d2e"};
let qz = {i:null, opts:[], correct:"", done:false, sel:null};
let multi = {century:18, opts:[], correct:new Set(), sel:new Set(), done:false};
let inp = {i:null, done:false, ok:false};
let tf = {i:null, isTrue:true, event:"", done:false, ok:false};
let match = {items:[], left:[], right:[], sel:null, solved:new Set()};
let sortState = {list:[], checked:false, ok:false};
let daily = {queue:[], idx:0, correct:0, done:false, opts:[]};
let deferredPrompt = null;

function defaultState(){return {xp:0,streak:0,lastDay:null,stats:{},achievements:[],daily:{date:null,done:0},user:null,token:null}}
function loadState(){try{return JSON.parse(localStorage.getItem(KEY))||defaultState()}catch(e){return defaultState()}}
function save(){localStorage.setItem(KEY,JSON.stringify(S))}
function today(){return new Date().toISOString().slice(0,10)}
function itemKey(i){return DATA[i][0]+"|"+DATA[i][1].slice(0,40)}
function getStat(i){return S.stats[itemKey(i)]||{correct:0,wrong:0,box:0}}
function setStat(i,st){S.stats[itemKey(i)]=st}
function level(){return Math.floor(S.xp/100)+1}
function yearOf(d){const m=String(d).match(/\d{3,4}/);return m?+m[0]:0}
function centuryOf(i){const y=yearOf(DATA[i][0]);return y?Math.floor((y-1)/100)+1:0}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function sample(arr,n){return shuffle(arr).slice(0,n)}
function normDate(s){return String(s).toLowerCase().replace(/\s/g,"").replace(/[–—-]/g,"–").replace(/г\.?/g,"")}

function addXP(n){S.xp+=n;save();renderTop();checkAch()}
function touchStreak(){const t=today();if(S.lastDay===t)return;const y=new Date();y.setDate(y.getDate()-1);const ys=y.toISOString().slice(0,10);S.streak=(S.lastDay===ys)?S.streak+1:1;S.lastDay=t;save();renderTop()}
function mark(i,ok){touchStreak();const st=getStat(i);if(ok){st.correct++;st.box=Math.min(5,st.box+1)}else{st.wrong++;st.box=0}setStat(i,st);save();addXP(ok?10:2);renderTop()}
function checkAch(){const total=Object.values(S.stats).reduce((a,s)=>a+s.correct,0);const add=id=>{if(!S.achievements.includes(id)){S.achievements.push(id);save()}};if(total>=1)add("first");if(total>=10)add("ten");if(total>=100)add("hundred");if(S.streak>=3)add("streak3");if(level()>=5)add("lvl5");if(Object.keys(S.stats).length>=50)add("explorer")}
function renderTop(){document.getElementById("xp").textContent=S.xp;document.getElementById("lvl").textContent=level();document.getElementById("streak").textContent=S.streak}

const MODES = [
["dashboard","Дашборд","🏠"],["cards","Карточки","🃏"],["quiz","Тест","✅"],
["multi","Выбор нескольких","☑️"],["input","Ввод даты","⌨️"],["tf","Верно/неверно","⚖️"],
["match","Сопоставление","🔗"],["timeline","Лента времени","🗺️"],["sort","Сортировка","📊"],
["daily","Челлендж дня","🔥"],["mistakes","Ошибки","🛠️"],["achievements","Достижения","🏆"],
["account","Аккаунт/облако","☁️"]
];
function renderNav(){document.getElementById("nav").innerHTML=MODES.map(([id,name,ico])=>`<button class="${currentMode===id?"active":""}" onclick="showMode('${id}')"><span>${ico}</span>${name}</button>`).join("")}
function showMode(id){currentMode=id;renderNav();render();window.scrollTo({top:0,behavior:"smooth"})}

function render(){
  const v=document.getElementById("view");
  const f={dashboard:renderDashboard,cards:renderCards,quiz:renderQuiz,multi:renderMulti,input:renderInput,tf:renderTF,match:renderMatch,timeline:renderTimeline,sort:renderSort,daily:renderDaily,mistakes:renderMistakes,achievements:renderAchievements,account:renderAccount}[currentMode];
  v.innerHTML=f?f():renderDashboard();
  renderTop();
}

function masteredCount(){return DATA.filter((_,i)=>getStat(i).box>=2).length}
function renderDashboard(){
  const m=masteredCount(),p=Math.round(m/DATA.length*100);
  return `<div class="card"><h1>Быстрое повторение перед ОГЭ</h1><p class="muted">Все даты из файла. Режимы переключай слева. Прогресс сохраняется автоматически.</p>
  <div class="statgrid"><div class="stat"><div class="muted">Всего дат</div><div class="big">${DATA.length}</div></div><div class="stat"><div class="muted">Освоено</div><div class="big">${m}</div></div><div class="stat"><div class="muted">XP</div><div class="big">${S.xp}</div></div><div class="stat"><div class="muted">Уровень</div><div class="big">${level()}</div></div></div>
  <div style="margin-top:14px"><div class="row"><b>Прогресс</b><span class="muted">${p}%</span></div><div class="bar"><i style="width:${p}%"></i></div></div>
  <h2 style="margin-top:22px">Режимы</h2><div class="grid modes">${MODES.filter(x=>x[0]!=="dashboard").map(([id,name,ico])=>`<button class="mode-card" onclick="showMode('${id}')"><span class="ico">${ico}</span><b>${name}</b><span class="muted small">Открыть режим</span></button>`).join("")}</div></div>`;
}

function nextCard(){fc.i=Math.floor(Math.random()*DATA.length);fc.flip=false}
function renderCards(){
  if(fc.i==null)nextCard();
  const [d,e]=DATA[fc.i];const q=fc.dir==="d2e"?d:e,a=fc.dir==="d2e"?e:d;
  return `<div class="card"><div class="row" style="justify-content:space-between"><h1>Карточки</h1><button class="secondary" onclick="fc.dir=fc.dir==='d2e'?'e2d':'d2e';render()">${fc.dir==="d2e"?"Дата → событие":"Событие → дата"}</button></div>
  <div class="flashcard ${fc.flip?"flip":""}" onclick="fc.flip=!fc.flip;render()"><div><div class="q">${q}</div>${fc.flip?`<div class="a">${a}</div>`:`<div class="muted" style="margin-top:12px">Нажми, чтобы показать ответ</div>`}</div></div>
  <div class="row" style="margin-top:14px"><button class="ok" onclick="mark(${fc.i},true);nextCard();render()">Знаю +10 XP</button><button class="bad" onclick="mark(${fc.i},false);nextCard();render()">Повторить +2 XP</button><button class="secondary" onclick="nextCard();render()">Другая карточка</button></div></div>`;
}

function newQuiz(){const i=Math.floor(Math.random()*DATA.length);const others=sample(DATA.map((_,k)=>k).filter(k=>k!==i),3);qz={i,opts:shuffle([DATA[i][1],...others.map(k=>DATA[k][1])]),correct:DATA[i][1],done:false,sel:null}}
function renderQuiz(){
  if(qz.i==null)newQuiz();
  return `<div class="card"><h1>Тест: дата → событие</h1><div class="big">${DATA[qz.i][0]}</div>
  <div class="options">${qz.opts.map((o,k)=>{let cls="option";if(qz.done){if(o===qz.correct)cls+=" correct";else if(k===qz.sel)cls+=" wrong"}return `<button class="${cls}" onclick="answerQuiz(${k})">${o}</button>`}).join("")}</div>
  ${qz.done?`<div class="row" style="margin-top:14px"><b>${qz.opts[qz.sel]===qz.correct?"Верно!":"Ошибка."}</b><button onclick="newQuiz();render()">Следующий вопрос</button></div>`:""}</div>`;
}
function answerQuiz(k){if(qz.done)return;qz.sel=k;qz.done=true;mark(qz.i,qz.opts[k]===qz.correct);render()}

function newMulti(){const c=shuffle([16,17,18,19])[0];const correctIdx=DATA.map((_,i)=>i).filter(i=>centuryOf(i)===c);const wrongIdx=DATA.map((_,i)=>i).filter(i=>centuryOf(i)!==c);const chosen=[...sample(correctIdx,Math.min(3,correctIdx.length)),...sample(wrongIdx,2)];const opts=shuffle(chosen);multi={century:c,opts,correct:new Set(opts.filter(i=>centuryOf(i)===c)),sel:new Set(),done:false}}
function renderMulti(){
  if(!multi.opts.length)newMulti();
  return `<div class="card"><h1>Выбери все события ${multi.century} века</h1>
  <div class="options">${multi.opts.map(idx=>{const sel=multi.sel.has(idx);let cls="option";if(sel)cls+=" correct";if(multi.done&&multi.correct.has(idx))cls+=" correct";if(multi.done&&sel&&!multi.correct.has(idx))cls+=" wrong";return `<button class="${cls}" onclick="toggleMulti(${idx})">${DATA[idx][0]} — ${DATA[idx][1]}</button>`}).join("")}</div>
  <div class="row" style="margin-top:14px">${multi.done?`<b>${[...multi.sel].every(i=>multi.correct.has(i))&&multi.sel.size===multi.correct.size?"Верно!":"Есть ошибки."}</b><button onclick="newMulti();render()">Новый вопрос</button>`:`<button onclick="checkMulti()">Проверить</button>`}</div></div>`;
}
function toggleMulti(idx){if(multi.done)return;multi.sel.has(idx)?multi.sel.delete(idx):multi.sel.add(idx);render()}
function checkMulti(){multi.done=true;multi.opts.forEach(i=>mark(i,multi.correct.has(i)===multi.sel.has(i)));render()}

function newInput(){inp={i:Math.floor(Math.random()*DATA.length),done:false,ok:false}}
function renderInput(){
  if(inp.i==null)newInput();
  return `<div class="card"><h1>Ввод даты</h1><div class="big">${DATA[inp.i][1]}</div>
  <div class="row" style="margin-top:14px"><input type="text" id="dateInput" placeholder="Например: 1380" style="max-width:240px"><button onclick="checkInput()">Проверить</button></div>
  ${inp.done?`<div style="margin-top:14px"><b>${inp.ok?"Верно!":"Правильный ответ: "+DATA[inp.i][0]}</b><br><button class="secondary" onclick="newInput();render()">Следующее</button></div>`:""}</div>`;
}
function checkInput(){const val=document.getElementById("dateInput").value;inp.done=true;inp.ok=normDate(val)===normDate(DATA[inp.i][0]);mark(inp.i,inp.ok);render()}

function newTF(){const i=Math.floor(Math.random()*DATA.length);const isTrue=Math.random()>0.5;let event=DATA[i][1];if(!isTrue){const j=Math.floor(Math.random()*DATA.length);event=DATA[j][1]}tf={i,isTrue,event,done:false,ok:false}}
function renderTF(){
  if(tf.i==null)newTF();
  return `<div class="card"><h1>Верно или неверно?</h1><div class="big">${DATA[tf.i][0]}</div><div style="font-size:20px;margin-top:10px">${tf.event}</div>
  ${tf.done?`<div style="margin-top:14px"><b>${tf.ok?"Верно!":"Ошибка. Правильное событие: "+DATA[tf.i][1]}</b><br><button class="secondary" onclick="newTF();render()">Дальше</button></div>`:`<div class="row" style="margin-top:14px"><button class="ok" onclick="answerTF(true)">Верно</button><button class="bad" onclick="answerTF(false)">Неверно</button></div>`}</div>`;
}
function answerTF(ans){tf.done=true;tf.ok=(ans===tf.isTrue);mark(tf.i,tf.ok);render()}

function newMatch(){const idx=sample(DATA.map((_,i)=>i),4);match={items:idx,left:shuffle(idx),right:shuffle(idx),sel:null,solved:new Set()}}
function renderMatch(){
  if(!match.items.length)newMatch();
  return `<div class="card"><h1>Сопоставь дату и событие</h1><div class="match"><div>${match.left.map(i=>`<button class="${match.sel===i?"sel":""} ${match.solved.has(i)?"solved":""}" onclick="selectMatchLeft(${i})" ${match.solved.has(i)?"disabled":""}>${DATA[i][0]}</button>`).join("")}</div><div>${match.right.map(i=>`<button class="${match.solved.has(i)?"solved":""}" onclick="tryMatchRight(${i})" ${match.solved.has(i)?"disabled":""}>${DATA[i][1]}</button>`).join("")}</div></div>
  ${match.solved.size===4?`<div class="row" style="margin-top:14px"><b>Готово!</b><button onclick="newMatch();render()">Новый набор</button></div>`:""}</div>`;
}
function selectMatchLeft(i){if(match.solved.has(i))return;match.sel=i;render()}
function tryMatchRight(i){if(match.sel===null||match.solved.has(i))return;const ok=match.sel===i;mark(match.sel,ok);if(ok)match.solved.add(i);match.sel=null;render()}

function renderTimeline(){const sorted=[...DATA.keys()].sort((a,b)=>yearOf(DATA[a][0])-yearOf(DATA[b][0]));return `<div class="card"><h1>Лента времени</h1><p class="muted">Даты по возрастанию.</p><div class="timeline">${sorted.map(i=>`<div class="tl-item"><b>${DATA[i][0]}</b> — ${DATA[i][1]}</div>`).join("")}</div></div>`}

function newSort(){const idx=sample(DATA.map((_,i)=>i),5);sortState={list:shuffle(idx),checked:false,ok:false}}
function renderSort(){
  if(!sortState.list.length)newSort();
  return `<div class="card"><h1>Расставь события по порядку</h1><p class="muted">Нажимай стрелки, чтобы менять порядок.</p>
  <div class="sort-list">${sortState.list.map((i,k)=>`<div class="sort-item"><span>${DATA[i][1]}</span><span><button class="ghost" onclick="moveSort(${k},-1)">↑</button> <button class="ghost" onclick="moveSort(${k},1)">↓</button></span></div>`).join("")}</div>
  <div class="row" style="margin-top:14px"><button onclick="checkSort()">Проверить</button><button class="secondary" onclick="newSort();render()">Новый набор</button></div>
  ${sortState.checked?`<div style="margin-top:12px"><b>${sortState.ok?"Верно!":"Порядок неверный. Правильно: "+[...sortState.list].sort((a,b)=>yearOf(DATA[a][0])-yearOf(DATA[b][0])).map(i=>DATA[i][0]).join(" → ")}</b></div>`:""}</div>`;
}
function moveSort(k,dir){const j=k+dir;if(j<0||j>=sortState.list.length)return;[sortState.list[k],sortState.list[j]]=[sortState.list[j],sortState.list[k]];render()}
function checkSort(){sortState.checked=true;sortState.ok=sortState.list.every((v,k,arr)=>k===0||yearOf(DATA[arr[k-1]][0])<=yearOf(DATA[v][0]));sortState.list.forEach(i=>mark(i,sortState.ok));render()}

function initDaily(){const t=today();if(S.daily.date!==t){S.daily={date:t,done:0};save();daily={queue:[],idx:0,correct:0,done:false,opts:[]}}if(!daily.queue.length&&!daily.done){daily={queue:sample(DATA.map((_,i)=>i),10),idx:0,correct:0,done:false,opts:[]}}}
function renderDaily(){
  initDaily();
  if(daily.idx>=daily.queue.length||daily.done){return `<div class="card"><h1>Челлендж дня</h1><div class="big">${daily.correct}/10</div><p class="muted">Результат дня сохранён.</p><button onclick="daily={queue:[],idx:0,correct:0,done:false,opts:[]};render()">Начать заново</button></div>`}
  const i=daily.queue[daily.idx];
  if(!daily.opts.length){const others=sample(DATA.map((_,k)=>k).filter(k=>k!==i),3);daily.opts=shuffle([DATA[i][1],...others.map(k=>DATA[k][1])])}
  return `<div class="card"><h1>Челлендж дня ${daily.idx+1}/10</h1><div class="big">${DATA[i][0]}</div><div class="options">${daily.opts.map((o,k)=>`<button class="option" onclick="answerDaily(${k})">${o}</button>`).join("")}</div></div>`;
}
function answerDaily(k){const i=daily.queue[daily.idx];const ok=daily.opts[k]===DATA[i][1];if(ok)daily.correct++;mark(i,ok);daily.idx++;daily.opts=[];if(daily.idx>=daily.queue.length){daily.done=true;S.daily.done=daily.correct;save();addXP(20)}render()}

function renderMistakes(){const list=DATA.map((_,i)=>i).filter(i=>getStat(i).wrong>0);return `<div class="card"><h1>Работа над ошибками</h1>${list.length?`<p class="muted">Даты, где были ошибки.</p><div class="grid">${list.map(i=>`<div class="ach"><div><b>${DATA[i][0]}</b><br>${DATA[i][1]}<br><span class="muted small">Ошибок: ${getStat(i).wrong}</span></div></div>`).join("")}</div>`:`<p class="muted">Ошибок пока нет. Отлично!</p>`}</div>`}

const ACH=[["first","Первый шаг","1 правильный ответ"],["ten","Десятка","10 правильных ответов"],["hundred","Сотня","100 правильных ответов"],["streak3","Серия 3","3 дня подряд"],["lvl5","Уровень 5","Набрать 400 XP"],["explorer","Исследователь","50 дат в работе"]];
function renderAchievements(){return `<div class="card"><h1>Достижения</h1><div class="grid">${ACH.map(([id,name,desc])=>`<div class="ach ${S.achievements.includes(id)?"done":""}"><div style="font-size:22px">${S.achievements.includes(id)?"🏆":"🔒"}</div><div><b>${name}</b><br><span class="muted small">${desc}</span></div></div>`).join("")}</div></div>`}

function renderAccount(){
  const cloud=SUPABASE_URL&&SUPABASE_KEY;
  return `<div class="card"><h1>Аккаунт и облако</h1><p class="muted">Прогресс хранится локально. Для синхронизации подключи Supabase.</p>
  ${cloud?`<div class="account"><input type="email" id="cloudEmail" placeholder="email"><input type="password" id="cloudPass" placeholder="пароль"><div class="row"><button onclick="cloudSignUp()">Регистрация</button><button onclick="cloudSignIn()">Войти</button><button class="secondary" onclick="cloudSave()">Сохранить в облако</button><button class="secondary" onclick="cloudLoad()">Загрузить из облака</button></div><div id="cloudMsg" class="small muted"></div></div>`:`<div class="stat"><b>Облако не настроено.</b><br><span class="muted small">Пока используй экспорт/импорт.</span></div>`}
  <div class="row" style="margin-top:14px"><button class="secondary" onclick="exportProgress()">Экспорт прогресса</button><button class="secondary" onclick="document.getElementById('importFile').click()">Импорт</button><input type="file" id="importFile" accept="application/json" style="display:none" onchange="importProgress(event)"><button class="ghost" onclick="if(confirm('Сбросить прогресс?')){localStorage.removeItem(KEY);S=defaultState();render();}">Сбросить</button></div></div>`;
}
function exportProgress(){const blob=new Blob([JSON.stringify(S,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="oge-dates-progress.json";a.click()}
function importProgress(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{S=JSON.parse(r.result);save();render()}catch(err){alert("Ошибка файла")}};r.readAsText(f)}
async function cloudSignUp(){const email=document.getElementById("cloudEmail").value,password=document.getElementById("cloudPass").value;const res=await fetch(`${SUPABASE_URL}/auth/v1/signup`,{method:"POST",headers:{apikey:SUPABASE_KEY,"Content-Type":"application/json"},body:JSON.stringify({email,password})});const data=await res.json();document.getElementById("cloudMsg").textContent=data.error_description||"Проверь почту / войди."}
async function cloudSignIn(){const email=document.getElementById("cloudEmail").value,password=document.getElementById("cloudPass").value;const res=await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:"POST",headers:{apikey:SUPABASE_KEY,"Content-Type":"application/json"},body:JSON.stringify({email,password})});const data=await res.json();if(data.access_token){S.token=data.access_token;S.user=data.user;save();document.getElementById("cloudMsg").textContent="Вошёл: "+data.user.email}else document.getElementById("cloudMsg").textContent=data.error_description||"Ошибка входа"}
async function cloudSave(){if(!S.token)return alert("Сначала войди");const res=await fetch(`${SUPABASE_URL}/rest/v1/progress`,{method:"POST",headers:{apikey:SUPABASE_KEY,Authorization:`Bearer ${S.token}`,"Content-Type":"application/json",Prefer:"resolution=merge-duplicates"},body:JSON.stringify({user_id:S.user.id,data:S})});document.getElementById("cloudMsg").textContent=res.ok?"Сохранено в облако":"Ошибка сохранения"}
async function cloudLoad(){if(!S.token)return alert("Сначала войди");const res=await fetch(`${SUPABASE_URL}/rest/v1/progress?user_id=eq.${S.user.id}&select=data`,{headers:{apikey:SUPABASE_KEY,Authorization:`Bearer ${S.token}`}});const arr=await res.json();if(arr[0]?.data){S={...S,...arr[0].data,token:S.token,user:S.user};save();render();document.getElementById("cloudMsg").textContent="Загружено"}else document.getElementById("cloudMsg").textContent="В облаке пока нет данных"}

window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;document.getElementById("installBtn").style.display="inline-block"});
document.getElementById("installBtn").onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();deferredPrompt=null;document.getElementById("installBtn").style.display="none"};
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js"))}

renderNav();renderTop();render();
