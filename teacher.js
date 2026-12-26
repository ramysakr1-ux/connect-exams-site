/* THE TEACHER'S PAGE (Ramy, 25 Dec 2026: "let's build both"). me.html sends a teacher here. The first page is My students,
   one card each, and each student has a page (teacher-home.js, 26 Dec 2026). This file has the store, the tests given to
   everyone (#group), and one student's answers. A practice test is given in pieces (pieces.js): Reading, Listening, and Writing and Speaking.
   A mock is given whole. Each piece has its own switch that lets the students see its answers and explanations. Each page is an address after the #:
   group, give, <test>, <test>/listening, <test>/students, <test>/<student>, <test>/<student>/<piece>.
   The questions and the marking are the test's own: its page is opened out of sight and asked for its answer rows, so the
   tallies are always the ones in a student's report. One student's answers are that same report, opened in the test. */
const LOCAL=/^(127\.0\.0\.1|(.+\.)?localhost)$/.test(location.hostname);
const CX_STORE=(LOCAL&&window.CX_STORE_TEST)||'https://script.google.com/macros/s/AKfycbz5ESCtTg6kIDNCf7ynt1fB0tOSVusgOUiMub9-wEZunwQ2uTw2wzz1vmbHxzbvpG-eyA/exec';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let KEY='',DEV='';try{KEY=localStorage.getItem('cx-me')||'';DEV=localStorage.getItem('cx-device')||''}catch(e){}
/* THE NEWEST LINK OPENED IN THIS BROWSER IS THE ONE (26 Dec 2026). A new link opened in another tab becomes the link
   in use, and the one this page loaded with stops working. So when the store says the link doesn't work, the key kept in
   this browser is read again, and if it is another one the same call is sent once more with it. */
function newerKey(){let k='';try{k=localStorage.getItem('cx-me')||''}catch(e){}if(!/^[a-f0-9]{64}$/.test(k)||k===KEY)return false;KEY=k;return true}
function call(op,body,again){
 return fetch(CX_STORE,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(Object.assign({op,key:KEY,device:DEV},body||{})),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
  .then(r=>r.json()).catch(()=>null)   /* no connection, or no answer that can be read: the page's own words, never the browser's */
  .then(j=>{if(j&&j.ok===true)return j.result;if(!again&&/link doesn/.test(j&&j.error||'')&&newerKey())return call(op,body,true);throw new Error(j&&j.error||'')});
}
const TESTS=Array.from({length:30},(_,i)=>{const n=i+1,mock=n%2===0;return {id:n===1?'practice':n===2?'mock':'t'+n,mock,name:(mock?'Full mock test ':'Practice test ')+n}});
const testOf=id=>TESTS.find(t=>t.id===id);
const day=iso=>{const d=new Date(iso);if(isNaN(d))return '';return d.toDateString()===new Date().toDateString()?'today':d.toLocaleDateString('en-US',{month:'long',day:'numeric'})};
const EST=window.cxEst;   /* the bands and their words, as the student's page has them (tests/score-estimate.js) */
const L='ABCDEFGHIJ';
const SAVED="That wasn't saved. Try again in a moment.";
let ME={},CLASS=null,removing=false,renaming=false,drawn=0;
const students=()=>CLASS.students||[];
const given=()=>Object.keys(CLASS.tests||{}).filter(testOf).sort((a,b)=>String(CLASS.tests[b].at).localeCompare(String(CLASS.tests[a].at)));
const onTest=(s,t)=>(s.tests||{})[t]||{};
const NAME=cxPieces.names;
const pieces=t=>{const k=((CLASS.tests||{})[t]||{}).skills||{};return cxPieces.order.filter(p=>k[p])};
const onPiece=(s,t,p)=>(onTest(s,t).skills||{})[p]||{};
const count=(t,p)=>students().filter(s=>cxPieces.done(onPiece(s,t,p))).length;
const finished=(s,t)=>pieces(t).every(p=>cxPieces.done(onPiece(s,t,p)));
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
 const rows=only=>SEC.filter(s=>!only||only[s.key]).flatMap(s=>collect(s).map(r=>({id:r.id,sec:s.name,task:r.task,ok:r.ok,typed:!!r.typed,mine:r.mine,right:r.right,options:r.options,stem:r.stem,why:r.explain,
  said:r.item&&(r.item.script||r.type==='cr')?scriptHtml(r.item):''})));
 if(rec){set(rec.resp,rec.route);return rows(rec.route||{})}
 const all=['upper','lower'].flatMap(stage=>{set({},Object.fromEntries(SEC.map(s=>[s.key,{stage}])));return rows()});
 return all.filter((r,i)=>all.findIndex(x=>x.id===r.id)===i);
})`;
/* THE TEXT BESIDE THE ANSWERS (26 Dec 2026), for the teacher only: the activities ask for it, and a student's report does not
   print it. Under each Reading question, the passage, the notice or the paragraph with its gaps; above the email and the
   post, the task. It is put at the end of the test's page as window.cxTexts and drawn from the test's own data, after the report. */
const TEXTS=`(kind=>{
 const box=(label,html,cls,open)=>{const d=document.createElement('details');d.className=cls;d.open=!!open;d.innerHTML='<summary>'+label+'</summary>'+html;return d};
 if(kind==='ws'){
  const put=(name,html)=>{const h=[...document.querySelectorAll('#sc-results h3')].find(x=>name.test(x.textContent)&&x.parentNode.querySelector('.mine'));if(h)h.after(box('The task',html,'cx-sample',true))};
  const e=SW.email,d=SW.discussion,say=(n,x)=>'<p><b>'+esc(n)+':</b> '+esc(x)+'</p>';
  put(/^Write an Email/,e.scenario+'<p><b>Write an email to '+esc(e.addressee)+'. In your email, do the following.</b></p><ol>'+e.bullets.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ol>');
  put(/Academic Discussion/,say(d.professorName,d.professorPost)+d.students.map(s=>say(s.name,s.text)).join(''));
  return;
 }
 const text=(t,d)=>{
  if(t==='cw'){const c=cw(d);return '<p>'+esc(c.first)+' '+c.parts.map(p=>typeof p==='string'?esc(p):esc(p.lead)+'<b style="white-space:nowrap">'+esc(p.item.shown)+' _'.repeat(p.item.miss)+'</b>'+esc(p.tail)).join('')+'</p>'}
  const top='<h4>'+d.title+'</h4>',msg=m=>'<div class="msg"><span class="who">'+(m.from||m.author)+'</span><span class="what">'+m.text+'</span></div>';
  if(t==='ac')return top+d.paras.map(p=>'<p>'+p+'</p>').join('');
  return top+(d.subtype==='chain'?d.messages.map(msg).join(''):d.subtype==='post'?msg(d.post)+(d.post.comments||[]).map(msg).join(''):d.body);
 };
 const missed=[...document.querySelectorAll('#key .kc-no')],again=[...document.querySelectorAll('#cxWrong .kc-no')];
 SEC.forEach(sec=>collect(sec).forEach(r=>{if(!/^(cw|dl|ac)$/.test(r.type))return;
  const q=document.getElementById('k-'+r.id);[q,again[missed.indexOf(q)]].forEach(x=>{if(x)x.appendChild(box('The text',text(r.type,r.item),'said'))})}));
})`;
/* one: a student's id, when the test is read for that student alone (cxHome.solo) */
function openTest(t,one){if(one){const k=t+'/'+one;return HELD[k]||(HELD[k]=call('exams_class_report',{test:t,student:one}).then(r=>({recs:r.students||[]})).catch(e=>{delete HELD[k];throw e}))}
 return HELD[t]||(HELD[t]=(async()=>{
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
 const name=CLASS.name||'My class',n=students().length,ts=given();
 const title=renaming?'<form class="name" id="nameF"><label for="nm">Class name</label><input class="field" id="nm" maxlength="60" autocomplete="off" value="'+esc(name)+'"><button class="btn" type="submit">Save</button><button class="ghost" type="button" id="nameNo">Cancel</button></form><p class="err" id="nameE" role="alert"></p>'
  :'<p class="sub">'+esc(name)+' · '+people(n)+' <button class="link" type="button" id="rename" style="margin-left:10px">Rename the class</button></p>';
 let h=link('','Back to my students','back');
 h+='<div class="head"><div><h1 tabindex="-1">Tests for everyone</h1>'+title+'</div>'+link('give','Give a test to everyone','btn')+'</div><div class="grid"><div class="stack">';
 h+=ts.map(t=>{const x=CLASS.tests[t];const ps=pieces(t),on=ps.filter(p=>x.skills[p].open).length;return '<a class="test" href="#'+t+'"><span><b>'+testOf(t).name+'</b><span class="s ps">'+ps.map(p=>'<span>'+NAME[p]+(n?': '+count(t,p)+' of '+n+' finished':'')+'</span>').join('')+'</span><span class="s">'+(n?'':'No students yet. ')+'<span style="white-space:nowrap">Given '+day(x.at)+'</span></span></span><span class="pill '+(on===0?'p-new">Answers hidden':on===ps.length?'p-ok">Answers open':'">Some answers open')+'</span></a>'}).join('')
  ||'<div class="card"><b>No tests yet</b><p class="sub">Give a practice test or a mock test to all your students.</p></div>';
 h+='</div><div class="card"><h2>Students</h2><div class="sub">Class code</div><div class="code">'+esc(CLASS.code)+'</div><button class="ghost" type="button" id="copy">Copy the code</button><p class="sub">New students type it on their own page.'+(CLASS.seats?' '+CLASS.used+' of '+CLASS.seats+' places used.':'')+'</p>';
 if(n)h+='<ul class="list">'+students().map(s=>'<li>'+esc(s.name||'No name yet')+(removing?'<button class="ghost" type="button" data-remove="'+esc(s.id)+'" aria-label="Remove '+esc(s.name||'this student')+'">Remove</button>':ts.length?'<span>'+ts.filter(t=>finished(s,t)).length+' of '+ts.length+(ts.length===1?' test':' tests')+' done</span>':'')+'</li>').join('')+'</ul><button class="link" type="button" id="removing">'+(removing?'Finish removing':'Remove a student')+'</button>';
 return h+'</div></div>';
}
/* the same form gives a test to everyone, or to one student: one is {s: the student, tests: what they have now} */
function give(one){
 const has=id=>cxPieces.order.filter(p=>one&&(((one.tests[id]||{}).skills||{})[p]));
 const left=mock=>TESTS.filter(t=>t.mock===mock&&(one?has(t.id).length<3:!(CLASS.tests||{})[t.id]));
 const list=mock=>left(mock).map(t=>{const h=has(t.id);return '<label class="pick"><input type="radio" name="t" value="'+t.id+'" data-has="'+h.join(' ')+'"><span>'+t.name+(h.length?'<small>Given: '+h.map(p=>NAME[p]).join(', ')+'</small>':'')+'</span></label>'}).join('');
 const col=(title,mock)=>'<div role="radiogroup" aria-label="'+title+'"><h2>'+title+'</h2>'+(list(mock)?'<div class="picks">'+list(mock)+'</div>':'<p class="sub">'+(one?cxHome.fill('{name} has all of these.',one.s):'Your students have all of these.')+'</p>')+'</div>';
 const top=one?link('s/'+encodeURIComponent(one.s.id),cxHome.fill('Back to {name}',one.s),'back')+head(cxHome.fill('Give {name} a test',one.s)):link('group','Back to tests for everyone','back')+head('Give a test to everyone');
 return top+'<form id="giveF"'+(one?' data-one="1"':'')+'><div class="two">'+col('Practice tests',false)+col('Mock tests',true)
  +'</div><p class="card after" id="wholeT" hidden>A mock is taken from start to finish, like the real test.</p><fieldset class="card after" id="partsT" hidden><legend>What will they take?</legend><div class="kinds">'+cxPieces.order.map(p=>'<label class="pick"><input type="checkbox" name="p" value="'+p+'" checked><span>'+NAME[p]+'<small hidden>Given already</small></span></label>').join('')+'</div></fieldset><div class="card after"><b>'+(one?cxHome.fill('{name} will see the score.',one.s):'Students will see their score.')+'</b><p class="sub">The answers and explanations stay with you until you turn them on.</p></div><p class="err" id="giveE" role="alert" style="margin:0 0 12px"></p><button class="btn" type="submit">'+(one?cxHome.fill('Give it to {name}',one.s):'Give it to everyone')+'</button></form>';
}
/* one row for each piece: how many finished, and its switch; a piece not given yet has a Give button instead */
function release(t){const n=students().length,k=CLASS.tests[t].skills||{};
 return '<p class="rh">Students always see their score. Turn on the answers and explanations when you are ready.</p>'+cxPieces.order.map(p=>{const x=k[p],on=!!(x&&x.open);
  return '<div class="rr" data-row="'+p+'"><div><b>'+NAME[p]+'</b><p>'+(x?(n?count(t,p)+' of '+n+' finished':'No students yet'):'Not given yet')+'</p></div>'
   +(x?'<button class="sw" type="button" role="switch" data-open="'+p+'" aria-checked="'+on+'" aria-label="'+NAME[p]+': students see the answers and explanations"><span>'+(on?'Answers open':'Answers hidden')+'</span><i></i></button>'
    :'<button class="ghost" type="button" data-give="'+p+'" aria-label="Give '+NAME[p]+' to everyone">Give</button>')+'<p class="err" role="alert"></p></div>'}).join('')}
const asked=(t,view)=>{const had=pieces(t).filter(p=>p!=='ws');return had.includes(view)?view:had[0]||''};   /* the questions on the page */
function testPage(t,view){
 const n=students().length,tab=(to,text,on)=>'<a href="#'+to+'"'+(on?' aria-current="page"':'')+'>'+text+'</a>',list=view==='students',p=asked(t,view);
 return link('group','Back to tests for everyone','back')+head(testOf(t).name,n?people(n)+' in the class.':'No students yet.')+'<div class="release" id="rel">'+release(t)+'</div><nav class="tabs" aria-label="'+testOf(t).name+'">'+tab(t,'Questions',!list)+tab(t+'/students','Students',list)+'</nav>'
  +(list?table(t):p?'<nav class="tabs two-tabs" aria-label="Questions">'+pieces(t).filter(x=>x!=='ws').map(x=>tab(t+'/'+x,NAME[x],x===p)).join('')+'</nav><p class="state">Opening the questions…</p>'
   :'<p class="state">Writing and Speaking answers are under <a href="#'+t+'/students">Students</a>.</p>');
}
function questions(d,p){
 const names=Object.fromEntries(students().map(s=>[s.id,s.name||'No name yet']));
 const rows=d.recs.filter(s=>names[s.id]&&(d.rows[s.id]||[]).some(r=>r.sec===NAME[p])).map(s=>({name:names[s.id],by:Object.fromEntries(d.rows[s.id].map(r=>[r.id,r]))}));
 /* Module 2 differs between students: a question counts only the students who had it */
 const list=d.qs.filter(q=>q.sec===NAME[p]).map((q,i)=>{const had=rows.filter(s=>s.by[q.id]).map(s=>({name:s.name,r:s.by[q.id]}));return {q,i,had,ok:had.filter(x=>x.r.ok).length}});
 list.sort((a,b)=>(a.had.length?a.ok/a.had.length:2)-(b.had.length?b.ok/b.had.length:2)||a.i-b.i);
 const blank=r=>r.mine===undefined||r.mine==='';
 return '<p class="sub" style="margin:0 0 12px">'+(rows.length?NAME[p]+' answers from '+people(rows.length)+'. The questions the class missed most come first.':'No answers yet. These are the questions in the test.')+'</p>'+list.map(({q,had,ok})=>{
  const opt=(text,right,who)=>'<div class="opt'+(right?' r':'')+'"><span>'+text+(right?' <b>Correct</b>':'')+'</span><span class="n">'+esc(who.join(', '))+'</span></div>';
  const chose=v=>had.filter(x=>!x.r.ok&&x.r.mine===v).map(x=>x.name);
  const wrong=[...new Set(had.filter(x=>!x.r.ok&&!blank(x.r)).map(x=>x.r.mine))],none=had.filter(x=>!x.r.ok&&blank(x.r)).map(x=>x.name);
  const body=q.typed?opt(esc(q.right),true,[])+wrong.map(w=>opt(esc(w),false,chose(w))).join(''):q.options.map((o,j)=>opt(L[j]+'. '+o,j===q.right,chose(j))).join('');
  return '<article class="q"><div class="m"><span>'+q.task+'</span><b>'+(had.length?ok+' of '+had.length+' right':'No answers yet')+'</b></div><div class="stem">'+q.stem+'</div>'+body+(none.length?opt('Left blank',false,none):'')
   +'<p class="why"><b>Why:</b> '+q.why+'</p>'+(q.said?'<details class="said"><summary>What was said</summary>'+q.said+'</details>':'')+'</article>'}).join('');
}
/* the pieces of a test with answers to read: finished, and marked if it is Writing and Speaking */
const answered=(s,t)=>pieces(t).filter(p=>cxPieces.done(onPiece(s,t,p))&&onPiece(s,t,p).state!=='Being marked');
function table(t){
 if(!students().length)return '<p class="state">No students yet. Give your students your code.</p>';
 const SK=['Reading','Listening','Writing','Speaking'];
 const given=pieces(t),word=x=>'<span class="w">'+x+'</span>';
 return '<table><thead><tr><th scope="col">Student</th>'+SK.map(k=>'<th scope="col">'+k+'</th>').join('')+'<th scope="col" aria-label="Answers"></th></tr></thead><tbody>'+students().map(s=>{
  const x=onTest(s,t),name=esc(s.name||'No name yet')+(x.own?' <span class="pill">Self-study</span>':'');
  const cells=(p,ks)=>{const y=onPiece(s,t,p),b=y.bands||{},has=k=>EST.has(b[k])||y.low;   /* low: finished, below the chance line */
   if(!given.includes(p)||!ks.some(has))return '<td'+(ks.length>1?' colspan="2"':'')+' data-l="'+ks.join(' and ')+'">'+word(given.includes(p)?esc(y.state||'Not started'):'Not given')+'</td>';
   return ks.map(k=>'<td class="b" data-l="'+k+'">'+(EST.has(b[k])?EST.text(b[k]):has(k)?'<span class="lo">'+EST.lowText()+'</span>':'<span aria-label="No score yet">–</span>')+'</td>').join('')};
  const open=answered(s,t).length;
  return '<tr><td class="nm">'+name+'</td>'+cells('reading',['Reading'])+cells('listening',['Listening'])+cells('ws',['Writing','Speaking'])+'<td class="go">'+(open?'<a class="ghost" href="#'+t+'/'+encodeURIComponent(s.id)+'" aria-label="Answers from '+esc(s.name)+'">Answers</a>':'')+'</td></tr>'}).join('')+'</tbody></table>';
}
/* one student: the report the student gets, inside the test's own page, as tall as it is */
async function onePage(t,id,part,tick){
 const s=students().find(x=>x.id===id),one=cxHome.solo(t,id,part),d=await openTest(t,one?id:'');if(tick!==drawn)return;
 const rec=d.recs.find(x=>x.id===id)||{},has=(one?cxPieces.order:pieces(t)).filter(k=>k==='ws'?rec.ws:rec.rl&&(rec.rl.route||{})[k]),p=has.includes(part)?part:has[0],to=t+'/'+encodeURIComponent(id);
 $('one').innerHTML=(has.length?'<nav class="tabs" aria-label="Parts">'+has.map(k=>'<a href="#'+to+'/'+k+'"'+(k===p?' aria-current="page"':'')+'>'+NAME[k]+'</a>').join('')+'</nav>':'')
  +(p?'<p class="state" id="wait">Opening the answers…</p><div id="repbox"></div>':'<p class="state">No answers yet.</p>');
 if(!p)return;
 const kind=p==='ws'?'ws':'rl',[page,est]=await Promise.all([shell(t,kind),cxScoreFix.source()]),drawnPage=cxPieces.page(cxScoreFix.fixed(page,kind,est,true),{piece:p,view:true}),end=drawnPage.lastIndexOf('</body>'),html=drawnPage.slice(0,end)+'<script>window.cxTexts='+TEXTS+'<\/script>'+drawnPage.slice(end);if(tick!==drawn)return;
 const f=await mount(html,'rep');if(tick!==drawn){f.remove();return}
 f.title=NAME[p]+', '+(s?s.name:'')+', '+testOf(t).name;
 const doc=f.contentDocument,names=window.cxStudentName,name=names&&s?names.first(s.name):'',st=doc.createElement('style');
 st.textContent='html,body{background:transparent!important}body{min-height:0!important;padding-bottom:0!important}body>footer,.againrow,#again{display:none!important}.wrap{padding-left:0!important;padding-right:0!important;max-width:none!important}.screen{padding-top:6px!important}h1,.lab,.cx-coach{overflow-wrap:anywhere}';
 doc.head.appendChild(st);dress();
 const fit=()=>{f.style.height=Math.ceil(doc.body.getBoundingClientRect().height)+'px'};
 new f.contentWindow.ResizeObserver(fit).observe(doc.body);
 const own=cxPieces.record(rec[kind],p);
 f.contentWindow.postMessage({cx:'report',rec:name?names.record(own,name):own,next:false,retrySpeaking:false},'*');
 for(let i=0;i<40&&!doc.querySelector('#sc-results.on');i++)await new Promise(r=>setTimeout(r,50));
 if(tick!==drawn)return;
 if(!doc.querySelector('#sc-results.on')){f.remove();throw new Error()}
 doc.querySelectorAll('h1').forEach(h=>{if(h.textContent.trim()==='Your results')h.textContent='Your student’s results'});
 try{f.contentWindow.cxTexts(kind)}catch(e){console.warn('Connect exams: the texts were not put beside the answers.')}   /* the answers are there either way */
 if(name)names.heads(doc,name);   /* the student's first name, on this screen only (tests/student-name.js) */
 fit();$('wait').remove();f.classList.add('on');
}
/* the test's page follows light and dark, as in test.html */
function dress(){const f=document.querySelector('iframe.rep'),d=f&&f.contentDocument;if(!d)return;const r=d.documentElement;
 r.setAttribute('data-page','exam');r.setAttribute('data-theme',window.cxThemeDark&&cxThemeDark()?'dark':'light');
 if(!d.getElementById('cx-dark')){const l=d.createElement('link');l.id='cx-dark';l.rel='stylesheet';l.href=location.origin+'/dark.css?v=3';d.head.appendChild(l)}}
document.addEventListener('cx-theme',dress);

/* ---- drawing and doing ---- */
function put(html){const m=$('main');m.innerHTML=html;m.classList.remove('fade');void m.offsetWidth;m.classList.add('fade')}
const problem=e=>/another browser|link doesn|locked|ready/.test(e&&e.message||'')?esc(e.message):"This didn't open. Check your connection and reload the page.";
let was='',CAME='';   /* the address before this one, and the student's page that one student's answers were opened from */
function draw(){
 const tick=++drawn,[a,b,c]=location.hash.slice(1).split('/'),test=testOf(a),t=test&&(CLASS.tests||{})[a]?a:'';
 cxHome.leave(a);
 if(a==='group'){put(home());HELD={};return}
 if(a==='give'){put(give());return}
 if(test&&b&&b!=='students'&&!NAME[b]){
  let id='';try{id=decodeURIComponent(b)}catch(e){}
  const s=students().find(x=>x.id===id);if(!s&&t){location.replace('#'+t+'/students');return}
  if(s){
   const me='s/'+encodeURIComponent(id),old=was.split('/');
   if(old[0]!==a||old[1]!==b)CAME=was===me||was===me+'/tests'?was:'';   /* going from part to part keeps it */
   const back=CAME===me?link(me,cxHome.fill('Back to {name}',s),'back'):CAME||!t?link(me+'/tests',cxHome.fill('Back to {name}’s tests',s),'back'):link(t+'/students','Back to '+testOf(t).name,'back');
   put(back+head(esc(s.name||'No name yet'),test.name)+'<div id="one"><p class="state">Opening the answers…</p></div>');
   onePage(a,id,c,tick).catch(e=>{if(tick===drawn)$('one').innerHTML='<p class="state">'+problem(e)+'</p>'});return;
  }
 }
 if(!t){HELD={};cxHome.draw(a,b,c);return}
 put(testPage(t,b));const p=asked(t,b);
 if(b!=='students'&&p)openTest(t).then(d=>{if(tick===drawn)document.querySelector('main>.state').outerHTML=questions(d,p)}).catch(e=>{if(tick===drawn)document.querySelector('main>.state').innerHTML=problem(e)});
}
/* the store's answer about everybody. home is what My students is drawn from: a store without it is older than this page */
function took(r){if(!r.home&&CLASS)r.home=CLASS.home;CLASS=r;ME=(r.home||{}).me||{};cxHome.stale()}
function refresh(){return call('exams_class',{home:true}).then(took)}
/* drawn again with newer facts: the keyboard's place is kept */
function again(){const at=document.activeElement,id=at&&at.id,to=at&&at.getAttribute('href'),h=at&&at.matches('h1');draw();$('main').classList.remove('fade');
 const x=id?$(id):to?document.querySelector('main a[href="'+CSS.escape(to)+'"]'):h?document.querySelector('h1'):null;if(x&&x!==document.activeElement){x.focus({preventScroll:true});if(x.id==='find')x.setSelectionRange(x.value.length,x.value.length)}}
let PLACE=0;   /* how far down My students was when a student was opened: coming back goes there, to the same student */
window.addEventListener('hashchange',e=>{was=(e.oldURL.split('#')[1]||'');const to=location.hash.slice(1);if(!was)PLACE=/^s\//.test(to)?scrollY:0;removing=renaming=false;draw();
 const card=!to&&/^s\//.test(was)&&document.querySelector('main a.st[href="'+CSS.escape('#'+was.split('/').slice(0,2).join('/'))+'"]'),h=card||document.querySelector('h1');scrollTo(0,card?PLACE:0);if(h)h.focus({preventScroll:true});
 const page=location.hash.slice(1);if(page&&page!=='group')return;
 const old=JSON.stringify(CLASS);refresh().then(()=>{if(location.hash.slice(1)===page&&!renaming&&!removing&&!$('ask').open&&!($('fn')&&$('fn').value)&&JSON.stringify(CLASS)!==old)again()}).catch(()=>{})});
const busy=(box,on)=>box.querySelectorAll('button,input').forEach(x=>x.disabled=on);
function act(box,err,op,body,then){const at=document.activeElement;busy(box,true);err.textContent='';call(op,body).then(then).catch(e=>{busy(box,false);err.textContent=e.message||SAVED;
 if(box.contains(at)&&document.activeElement===document.body)at.focus({preventScroll:true})})}   /* a disabled button loses the keyboard's place */
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
 if(f.id==='nameF'){const v=$('nm').value.trim();if(!v){$('nameE').textContent='Type a name for the class.';return}
  act(f,$('nameE'),'exams_class_save',{name:v},()=>{CLASS.name=v;renaming=false;draw();$('rename').focus()})}
 if(f.id==='meF'){const v=$('fn').value.trim();if(!v){$('meE').textContent='Type your name.';return}
  act(f,$('meE'),'exams_me_save',{name:v},r=>{ME.name=r&&r.name||v;who();draw()})}
 if(f.id==='giveF'){const x=f.querySelector('[name=t]:checked'),mock=x&&cxPieces.whole(x.value),skills=mock?undefined:[...f.querySelectorAll('[name=p]:checked:not(:disabled)')].map(p=>p.value);if(!x){$('giveE').textContent='Choose a test first.';return}
  if(!mock&&!skills.length){$('giveE').textContent='Choose what they will take: at least one part.';return}
  if(f.dataset.one){cxHome.giveOne(f,$('giveE'),x.value,mock?cxPieces.order:skills);return}
  act(f,$('giveE'),'exams_class_give',{test:x.value,skills,home:true},r=>{took(r);location.hash='group'})}
});
/* what they will take is asked for a practice test only */
document.addEventListener('change',e=>{if(e.target.name!=='t')return;const mock=cxPieces.whole(e.target.value);$('partsT').hidden=mock;$('wholeT').hidden=!mock;$('giveE').textContent='';
 const has=(e.target.dataset.has||'').split(' ');document.querySelectorAll('[name=p]').forEach(p=>{const h=has.includes(p.value);p.disabled=h;p.checked=true;p.parentNode.querySelector('small').hidden=!h})});
let leaving='';
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='rename'){renaming=true;draw();$('nm').focus();$('nm').select()}
 else if(b.id==='nameNo'){renaming=false;draw();$('rename').focus()}
 else if(b.id==='copy')navigator.clipboard.writeText(CLASS.code).then(()=>{b.textContent='Copied';setTimeout(()=>{b.textContent='Copy the code'},2000)}).catch(()=>{b.textContent='Select the code and copy it'});
 else if(b.id==='removing'){removing=!removing;draw();$('removing').focus()}
 else if(b.dataset.remove){leaving=b.dataset.remove;const s=students().find(x=>x.id===leaving);$('askH').textContent='Remove '+(s.name||'this student')+' from the class?';$('askE').textContent='';$('ask').showModal();$('askNo').focus()}
 else if(b.id==='askNo')$('ask').close();
 else if(b.id==='askYes')act($('ask'),$('askE'),'exams_class_remove',{id:leaving,home:true},r=>{took(r);busy($('ask'),false);$('ask').close();removing=removing&&students().length>0;draw()});
 else if(b.dataset.open||b.dataset.give){const t=location.hash.slice(1).split('/')[0],p=b.dataset.open||b.dataset.give,here=()=>$('rel')&&location.hash.slice(1).split('/')[0]===t;
  const then=()=>{if(!here())return;if(b.dataset.give)draw();else $('rel').innerHTML=release(t);const next=document.querySelector('[data-open="'+p+'"]');if(next)next.focus({preventScroll:true})},err=b.closest('.rr').querySelector('.err');
  if(b.dataset.give)act($('rel'),err,'exams_class_give',{test:t,skills:[p],home:true},r=>{took(r);then()});
  else{const on=!CLASS.tests[t].skills[p].open;act($('rel'),err,'exams_class_open',{test:t,skill:p,open:on,home:true},r=>{took(r);then()})}}
});
function who(){$('who').hidden=!ME.name;$('whoN').textContent=ME.name||'';$('whoA').textContent=(ME.name||'').charAt(0).toUpperCase()}
const fail=t=>put('<p class="state">'+t+'</p>');
const SHUT='Your students didn’t open. Check your connection and reload the page.';
if(!KEY)location.replace('me');
else if(!window.cxEst||!window.cxScoreFix||!window.cxHome||!window.cxTeachNext)fail(SHUT);
else refresh().then(()=>{if(!CLASS.home){fail('Your students didn’t open. Try again in a few minutes.');return}who();draw()}).catch(e=>{
 if(/for teachers|another browser|link doesn/.test(e.message||''))location.replace('me');   /* the student's page says what to do */
 else fail(SHUT)});
