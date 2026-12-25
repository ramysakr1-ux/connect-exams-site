/* THE TEACHER'S PAGE (Ramy, 25 Dec 2026: "let's build both"). me.html sends a teacher here. One class: its code, its
   students, the tests given. A test shows who chose what, the correct answer and the explanation; one switch lets the
   students see them too. Each page is an address after the #: give, <test>, <test>/students, <test>/<student>.
   The questions and the marking are the test's own: its page is opened out of sight and asked for its answer rows, so the
   tallies are always the ones in a student's report. One student's answers are that same report, opened in the test. */
const LOCAL=/^(127\.0\.0\.1|(.+\.)?localhost)$/.test(location.hostname);
const CX_STORE=(LOCAL&&window.CX_STORE_TEST)||'https://script.google.com/macros/s/AKfycbz5ESCtTg6kIDNCf7ynt1fB0tOSVusgOUiMub9-wEZunwQ2uTw2wzz1vmbHxzbvpG-eyA/exec';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let KEY='',DEV='';try{KEY=localStorage.getItem('cx-me')||'';DEV=localStorage.getItem('cx-device')||''}catch(e){}
function call(op,body){
 return fetch(CX_STORE,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(Object.assign({op,key:KEY,device:DEV},body||{})),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
  .then(r=>r.json()).then(j=>{if(j&&j.ok===true)return j.result;throw new Error(j&&j.error||'')});
}
const TESTS=Array.from({length:30},(_,i)=>{const n=i+1,mock=n%2===0;return {id:n===1?'practice':n===2?'mock':'t'+n,mock,name:(mock?'Full mock test ':'Practice test ')+n}});
const testOf=id=>TESTS.find(t=>t.id===id);
const day=iso=>{const d=new Date(iso);if(isNaN(d))return '';return d.toDateString()===new Date().toDateString()?'today':d.toLocaleDateString('en-US',{month:'long',day:'numeric'})};
const band=b=>Number(b).toFixed(1);
const L='ABCDEFGHIJ';
const SAVED="That wasn't saved. Try again in a moment.";
let ME={},CLASS=null,removing=false,renaming=false,drawn=0;
const students=()=>CLASS.students||[];
const given=()=>Object.keys(CLASS.tests||{}).filter(testOf).sort((a,b)=>String(CLASS.tests[b].at).localeCompare(String(CLASS.tests[a].at)));
const onTest=(s,t)=>(s.tests||{})[t]||{};
const finished=(s,t)=>/^(Done|Being marked)/.test(onTest(s,t).status||'');
const count=t=>students().filter(s=>finished(s,t)).length;
const people=n=>n+(n===1?' student':' students');
const link=(to,text,cls)=>'<a class="'+cls+'" href="#'+to+'">'+text+'</a>';

/* ---- one test: its two pages and everybody's records ---- */
let HELD={};   // test id -> promise of {recs, rl, ws, qs, rows}
function shellName(t,part){return t==='mock'?part+'-44.json':t==='t4'?part+'-45.json':(t==='practice'?'t1':t)+'-'+part+'-shell.json'}
const shells={};
function shell(t,part){const k=t+'-'+part;return shells[k]||(shells[k]=call('exams_class_file',{test:t,file:shellName(t,part)})
 .then(r=>r.data.replace(/cx-audio:\d+/g,'')).catch(e=>{delete shells[k];throw e}))}
function mount(html,cls){return new Promise((ok,no)=>{
 const f=document.createElement('iframe'),url=URL.createObjectURL(new Blob([html],{type:'text/html'}));
 f.className=cls;f.src=url+'#cx-report';f.onload=()=>{URL.revokeObjectURL(url);ok(f)};f.onerror=no;(cls==='rep'?$('repbox'):document.body).appendChild(f);
})}
/* put at the end of the test's page, as window.cxAsk: collect() there is the report's own list of rows. Without a record it lists every question
   once: Module 1, then both forms of Module 2. */
const ASK=`(rec=>{
 const set=(resp,route)=>[[RESP,resp],[ROUTE,route]].forEach(([to,from])=>{Object.keys(to).forEach(k=>delete to[k]);Object.assign(to,from||{})});
 const rows=()=>SEC.flatMap(s=>collect(s).map(r=>({id:r.id,sec:s.name,task:r.task,ok:r.ok,typed:!!r.typed,mine:r.mine,right:r.right,options:r.options,stem:r.stem,why:r.explain,
  said:r.item&&(r.item.script||r.type==='cr')?scriptHtml(r.item):''})));
 if(rec){set(rec.resp,rec.route);return rows()}
 const all=['upper','lower'].flatMap(stage=>{set({},Object.fromEntries(SEC.map(s=>[s.key,{stage}])));return rows()});
 return all.filter((r,i)=>all.findIndex(x=>x.id===r.id)===i);
})`;
function openTest(t){return HELD[t]||(HELD[t]=(async()=>{
 const [recs,html]=await Promise.all([call('exams_class_report',{test:t}),shell(t,'rl')]);
 const at=html.lastIndexOf('</body>'),f=await mount(html.slice(0,at)+'<script>window.cxAsk='+ASK+'<\/script>'+html.slice(at),'');f.hidden=true;
 try{
  const ask=f.contentWindow.cxAsk,list=recs.students||[];
  return {recs:list,qs:ask(null),rows:Object.fromEntries(list.filter(s=>s.rl).map(s=>[s.id,ask(s.rl)]))};
 }finally{f.remove()}
})().catch(e=>{delete HELD[t];throw e}))}

/* ---- the pages ---- */
function head(title,sub,right){return '<div class="head"><div><h1 tabindex="-1">'+title+'</h1>'+(sub?'<p class="sub">'+sub+'</p>':'')+'</div>'+(right||'')+'</div>'}
function home(){
 const name=CLASS.name||'My class',cut=name.lastIndexOf(' '),n=students().length,ts=given();
 const title=renaming?'<form class="name" id="nameF"><label for="nm">Class name</label><input class="field" id="nm" maxlength="60" autocomplete="off" value="'+esc(name)+'"><button class="btn" type="submit">Save</button><button class="ghost" type="button" id="nameNo">Cancel</button></form><p class="err" id="nameE" role="alert"></p>'
  :'<h1 tabindex="-1">'+(cut>0?esc(name.slice(0,cut))+' <em>'+esc(name.slice(cut+1))+'</em>':'<em>'+esc(name)+'</em>')+'</h1><p class="sub">'+people(n)+' <button class="link" type="button" id="rename" style="margin-left:10px">Rename the class</button></p>';
 let h=ME.name?'':'<form class="card name" id="meF" style="margin-bottom:22px"><label for="fn">What is your name? Your students will see it.</label><input class="field" id="fn" autocomplete="name" maxlength="40"><button class="btn" type="submit">Save</button><p class="err" id="meE" role="alert"></p></form>';
 h+='<div class="head"><div>'+title+'</div>'+link('give','Give a test','btn')+'</div><div class="grid"><div class="stack">';
 h+=ts.map(t=>{const x=CLASS.tests[t];return '<a class="test" href="#'+t+'"><span><b>'+testOf(t).name+'</b><span class="s">'+(n?count(t)+' of '+n+' finished.':'No students yet.')+' <span style="white-space:nowrap">Given '+day(x.at)+'</span></span></span><span class="pill '+(x.open?'p-ok">Answers open':'p-new">Answers hidden')+'</span></a>'}).join('')
  ||'<div class="card"><b>No tests yet</b><p class="sub">Give a practice test or a mock test to the whole class.</p></div>';
 h+='</div><div class="card"><h2>Students</h2><div class="sub">Class code</div><div class="code">'+esc(CLASS.code)+'</div><button class="ghost" type="button" id="copy">Copy the code</button><p class="sub">New students type it on their own page.'+(CLASS.seats?' '+CLASS.used+' of '+CLASS.seats+' places used.':'')+'</p>';
 if(n)h+='<ul class="list">'+students().map(s=>'<li>'+esc(s.name||'No name yet')+(removing?'<button class="ghost" type="button" data-remove="'+esc(s.id)+'" aria-label="Remove '+esc(s.name||'this student')+'">Remove</button>':ts.length?'<span>'+ts.filter(t=>finished(s,t)).length+' of '+ts.length+(ts.length===1?' test':' tests')+' done</span>':'')+'</li>').join('')+'</ul><button class="link" type="button" id="removing">'+(removing?'Finish removing':'Remove a student')+'</button>';
 if(Object.values(ME).some(t=>t&&t.parts&&Object.keys(t.parts).length))h+='<p class="sub"><a class="link" href="me#own">Your own tests and reports</a></p>';
 return h+'</div></div>';
}
function give(){
 const left=mock=>TESTS.filter(t=>t.mock===mock&&!(CLASS.tests||{})[t.id]);
 const list=mock=>left(mock).map(t=>'<label class="pick"><input type="radio" name="t" value="'+t.id+'">'+t.name+'</label>').join('');
 const col=(title,mock)=>'<div role="radiogroup" aria-label="'+title+'"><h2>'+title+'</h2>'+(list(mock)?'<div class="picks">'+list(mock)+'</div>':'<p class="sub">Your class has all of these.</p>')+'</div>';
 return link('','Back to the class','back')+head('Give a test')+'<form id="giveF"><div class="two">'+col('Practice tests',false)+col('Mock tests',true)
  +'</div><div class="card after"><b>Students will see their score.</b><p class="sub">The answers and explanations stay with you until you turn them on.</p></div><p class="err" id="giveE" role="alert" style="margin:0 0 12px"></p><button class="btn" type="submit">Give it to the class</button></form>';
}
function release(t){const on=!!CLASS.tests[t].open;
 return '<div><b>'+(on?'Students can see the answers and explanations':'Only you can see the answers and explanations')+'</b><p>'+(on?'Turn it off to hide them again.':'Students see their score. Turn it on when you are ready.')+'</p><p class="err" id="swE" role="alert"></p></div><button class="sw" type="button" role="switch" id="sw" aria-checked="'+on+'" aria-label="Students see the answers and explanations">'+(on?'On':'Off')+'<i></i></button>'}
function testPage(t,view,d){
 const n=students().length,tab=(to,text,on)=>'<a href="#'+to+'"'+(on?' aria-current="page"':'')+'>'+text+'</a>';
 return link('','Back to the class','back')+head(testOf(t).name,n?count(t)+' of '+n+(n===1?' student has':' students have')+' finished.':'No students yet.')+'<div class="release" id="rel">'+release(t)+'</div><nav class="tabs" aria-label="'+testOf(t).name+'">'+tab(t,'Questions',!view)+tab(t+'/students','Students',!!view)+'</nav>'
  +(view?table(t):d?questions(d):'<p class="state">Opening the questions…</p>');
}
function questions(d){
 const names=Object.fromEntries(students().map(s=>[s.id,s.name||'No name yet']));
 const rows=d.recs.filter(s=>d.rows[s.id]&&names[s.id]).map(s=>({name:names[s.id],by:Object.fromEntries(d.rows[s.id].map(r=>[r.id,r]))}));
 /* Module 2 differs between students: a question counts only the students who had it */
 const list=d.qs.map((q,i)=>{const had=rows.filter(s=>s.by[q.id]).map(s=>({name:s.name,r:s.by[q.id]}));return {q,i,had,ok:had.filter(x=>x.r.ok).length}});
 list.sort((a,b)=>(a.had.length?a.ok/a.had.length:2)-(b.had.length?b.ok/b.had.length:2)||a.i-b.i);
 const blank=r=>r.mine===undefined||r.mine==='';
 return '<p class="sub" style="margin:0 0 12px">'+(rows.length?'Reading and Listening answers from '+people(rows.length)+'. The questions the class missed most come first.':'No answers yet. These are the questions in the test.')+'</p>'+list.map(({q,had,ok})=>{
  const opt=(text,right,who)=>'<div class="opt'+(right?' r':'')+'"><span>'+text+(right?' <b>Correct</b>':'')+'</span><span class="n">'+esc(who.join(', '))+'</span></div>';
  const chose=v=>had.filter(x=>!x.r.ok&&x.r.mine===v).map(x=>x.name);
  const wrong=[...new Set(had.filter(x=>!x.r.ok&&!blank(x.r)).map(x=>x.r.mine))],none=had.filter(x=>!x.r.ok&&blank(x.r)).map(x=>x.name);
  const body=q.typed?opt(esc(q.right),true,[])+wrong.map(w=>opt(esc(w),false,chose(w))).join(''):q.options.map((o,j)=>opt(L[j]+'. '+o,j===q.right,chose(j))).join('');
  return '<article class="q"><div class="m"><span>'+esc(q.sec)+'. '+q.task+'</span><b>'+(had.length?ok+' of '+had.length+' right':'No answers yet')+'</b></div><div class="stem">'+q.stem+'</div>'+body+(none.length?opt('Left blank',false,none):'')
   +'<p class="why"><b>Why:</b> '+q.why+'</p>'+(q.said?'<details class="said"><summary>What was said</summary>'+q.said+'</details>':'')+'</article>'}).join('');
}
function table(t){
 if(!students().length)return '<p class="state">No students yet. Give your students the class code.</p>';
 const SK=['Reading','Listening','Writing','Speaking'];
 return '<table><thead><tr><th scope="col">Student</th>'+SK.map(k=>'<th scope="col">'+k+'</th>').join('')+'<th scope="col" aria-label="Answers"></th></tr></thead><tbody>'+students().map(s=>{
  const x=onTest(s,t),b=x.bands||{},has=k=>b[k]!==''&&b[k]!=null,name=esc(s.name||'No name yet')+(x.own?' <span class="pill">Self-study</span>':'');
  if(!SK.some(has))return '<tr><td class="nm">'+name+'</td><td class="st" colspan="5"><span class="pill">'+esc(x.status&&x.status!=='Locked'?x.status:'Not started')+'</span></td></tr>';
  const cell=k=>'<td class="b" data-l="'+k+'">'+(has(k)?band(b[k]):'<span aria-label="No score yet">–</span>')+'</td>';
  const ws=has('Writing')||has('Speaking')?cell('Writing')+cell('Speaking'):'<td colspan="2" data-l="Writing and Speaking"><span class="pill">'+(x.status==='Being marked'?'Being marked':'Not finished')+'</span></td>';
  return '<tr><td class="nm">'+name+'</td>'+cell('Reading')+cell('Listening')+ws+'<td class="go"><a class="ghost" href="#'+t+'/'+encodeURIComponent(s.id)+'" aria-label="Answers from '+esc(s.name)+'">Answers</a></td></tr>'}).join('')+'</tbody></table>';
}
/* one student: the report the student gets, inside the test's own page, as tall as it is */
async function onePage(t,id,part,tick){
 const s=students().find(x=>x.id===id),d=await openTest(t);if(tick!==drawn)return;
 const rec=d.recs.find(x=>x.id===id)||{},has=['rl','ws'].filter(k=>rec[k]),p=has.includes(part)?part:has[0],to=t+'/'+encodeURIComponent(id);
 const NAMES={rl:'Reading and Listening',ws:'Writing and Speaking'};
 $('one').innerHTML=(has.length>1?'<nav class="tabs" aria-label="Parts">'+has.map(k=>'<a href="#'+to+(k==='ws'?'/ws':'')+'"'+(k===p?' aria-current="page"':'')+'>'+NAMES[k]+'</a>').join('')+'</nav>':'')
  +(p?'<p class="state" id="wait">Opening the answers…</p><div id="repbox"></div>':'<p class="state">No answers yet.</p>');
 if(!p)return;
 const html=await shell(t,p);if(tick!==drawn)return;
 const f=await mount(html,'rep');if(tick!==drawn){f.remove();return}
 f.title=NAMES[p]+', '+(s?s.name:'')+', '+testOf(t).name;
 const doc=f.contentDocument,st=doc.createElement('style');
 st.textContent='html,body{background:transparent!important}body{min-height:0!important;padding-bottom:0!important}body>footer,.againrow,#again{display:none!important}.wrap{padding-left:0!important;padding-right:0!important;max-width:none!important}.screen{padding-top:6px!important}';
 doc.head.appendChild(st);dress();
 const fit=()=>{f.style.height=Math.ceil(doc.body.getBoundingClientRect().height)+'px'};
 new f.contentWindow.ResizeObserver(fit).observe(doc.body);
 f.contentWindow.postMessage({cx:'report',rec:rec[p],next:false,retrySpeaking:false},'*');
 for(let i=0;i<40&&!doc.querySelector('#sc-results.on');i++)await new Promise(r=>setTimeout(r,50));
 if(tick!==drawn)return;
 if(!doc.querySelector('#sc-results.on')){f.remove();throw new Error()}
 fit();$('wait').remove();f.classList.add('on');
}
/* the test's page follows light and dark, as in test.html */
function dress(){const f=document.querySelector('iframe.rep'),d=f&&f.contentDocument;if(!d)return;const r=d.documentElement;
 r.setAttribute('data-page','exam');r.setAttribute('data-theme',window.cxThemeDark&&cxThemeDark()?'dark':'light');
 if(!d.getElementById('cx-dark')){const l=d.createElement('link');l.id='cx-dark';l.rel='stylesheet';l.href=location.origin+'/dark.css?v=2';d.head.appendChild(l)}}
document.addEventListener('cx-theme',dress);

/* ---- drawing and doing ---- */
function put(html){const m=$('main');m.innerHTML=html;m.classList.remove('fade');void m.offsetWidth;m.classList.add('fade')}
const problem=e=>/another browser|link doesn|locked|ready/.test(e&&e.message||'')?esc(e.message):"This didn't open. Check your connection and reload the page.";
function draw(){
 const tick=++drawn,[a,b,c]=location.hash.slice(1).split('/'),t=testOf(a)&&(CLASS.tests||{})[a]?a:'';
 if(a==='give')put(give());
 else if(!t){put(home());HELD={}}
 else if(b&&b!=='students'){
  let id='';try{id=decodeURIComponent(b)}catch(e){}
  const s=students().find(x=>x.id===id);if(!s){location.replace('#'+t+'/students');return}
  put(link(t+'/students','Back to '+testOf(t).name,'back')+head(esc(s.name||'No name yet'),testOf(t).name)+'<div id="one"><p class="state">Opening the answers…</p></div>');
  onePage(t,id,c==='ws'?'ws':'rl',tick).catch(e=>{if(tick===drawn)$('one').innerHTML='<p class="state">'+problem(e)+'</p>'});
 }else{
  put(testPage(t,b,null));
  if(!b)openTest(t).then(d=>{if(tick===drawn)document.querySelector('main>.state').outerHTML=questions(d)}).catch(e=>{if(tick===drawn)document.querySelector('main>.state').innerHTML=problem(e)});
 }
}
function refresh(){return call('exams_class').then(r=>{CLASS=r})}
window.addEventListener('hashchange',()=>{removing=renaming=false;draw();scrollTo(0,0);const h=document.querySelector('h1');if(h)h.focus({preventScroll:true});
 if(!location.hash.slice(1))refresh().then(()=>{if(!location.hash.slice(1)&&!renaming&&!removing&&!$('ask').open)draw()}).catch(()=>{})});
const busy=(box,on)=>box.querySelectorAll('button,input').forEach(x=>x.disabled=on);
function act(box,err,op,body,then){busy(box,true);err.textContent='';call(op,body).then(then).catch(e=>{busy(box,false);err.textContent=e.message||SAVED})}
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
 if(f.id==='nameF'){const v=$('nm').value.trim();if(!v){$('nameE').textContent='Type a name for the class.';return}
  act(f,$('nameE'),'exams_class_save',{name:v},()=>{CLASS.name=v;renaming=false;draw();$('rename').focus()})}
 if(f.id==='meF'){const v=$('fn').value.trim();if(!v){$('meE').textContent='Type your name.';return}
  act(f,$('meE'),'exams_me_save',{name:v},r=>{ME.name=r&&r.name||v;who();draw()})}
 if(f.id==='giveF'){const x=f.querySelector(':checked');if(!x){$('giveE').textContent='Choose a test first.';return}
  act(f,$('giveE'),'exams_class_give',{test:x.value},()=>refresh().catch(()=>{(CLASS.tests=CLASS.tests||{})[x.value]={at:new Date().toISOString(),open:false}}).then(()=>{location.hash=''}))}
});
let leaving='';
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='rename'){renaming=true;draw();$('nm').focus();$('nm').select()}
 else if(b.id==='nameNo'){renaming=false;draw();$('rename').focus()}
 else if(b.id==='copy')navigator.clipboard.writeText(CLASS.code).then(()=>{b.textContent='Copied';setTimeout(()=>{b.textContent='Copy the code'},2000)}).catch(()=>{});
 else if(b.id==='removing'){removing=!removing;draw();$('removing').focus()}
 else if(b.dataset.remove){leaving=b.dataset.remove;const s=students().find(x=>x.id===leaving);$('askH').textContent='Remove '+(s.name||'this student')+' from the class?';$('askE').textContent='';$('ask').showModal();$('askNo').focus()}
 else if(b.id==='askNo')$('ask').close();
 else if(b.id==='askYes')act($('ask'),$('askE'),'exams_class_remove',{id:leaving},r=>{CLASS=r;busy($('ask'),false);$('ask').close();removing=removing&&students().length>0;draw()});
 else if(b.id==='sw'){const t=location.hash.slice(1).split('/')[0],on=!CLASS.tests[t].open;
  act($('rel'),$('swE'),'exams_class_open',{test:t,open:on},()=>{CLASS.tests[t].open=on;if($('rel')&&location.hash.slice(1).split('/')[0]===t){$('rel').innerHTML=release(t);$('sw').focus({preventScroll:true})}})}
});
function who(){$('who').hidden=!ME.name;$('whoN').textContent=ME.name||'';$('whoA').textContent=(ME.name||'').charAt(0).toUpperCase()}
const fail=t=>put('<p class="state">'+t+'</p>');
if(!KEY)location.replace('me');
else call('exams_me').then(r=>{ME=r;if(r.role!=='teacher'){location.replace('me');return}
 return refresh().then(()=>{who();draw()})}).catch(e=>{
 if(/another browser|link doesn/.test(e.message||''))location.replace('me');   /* the student's page says what to do */
 else fail("Your class didn't open. Check your connection and reload the page.")});
