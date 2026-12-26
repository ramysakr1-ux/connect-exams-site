/* THE TEACHER'S HOME (Ramy, 26 Dec 2026: "keep it simple"). Most teachers teach separate students one to one, so the first
   page is My students: one card each, with where they started, where they are now, the target, and what to teach next.
   teacher.js holds the store, the tests given to everyone and one student's answers; it asks this file for these pages:
   (none) My students, #add, #s/<id> one student, #s/<id>/tests, #s/<id>/give, #s/<id>/sheet.
   THE STORE DECIDES what is next and which figures a teacher may see; this file only writes them down (exams_class with
   home, and exams_student). No line, order or color compares two students. */
window.cxHome=(()=>{
const SKILLS=['Reading','Listening','Writing','Speaking'];
const PIECE={Reading:'reading',Listening:'listening',Writing:'ws',Speaking:'ws'};
const TN=window.cxTeachNext||{tasks:{},items:[]};
const TOLD='If you join a teacher’s class, your teacher sees your first name, your target, your test day, your four Diagnostic scores, and the tests and answers you do in the class. Your teacher does not see your Diagnostic answers or the work you do outside the class.';
const MARK='<svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><path d="M56.1 42.2 A 24 24 0 1 0 56.1 77.8" stroke="#b98a35" stroke-width="12" stroke-linecap="round"/><path d="M96.1 42.2 A 24 24 0 1 0 96.1 77.8" stroke="#1b2530" stroke-width="12" stroke-linecap="round"/></svg>';
const TITLE=document.title;

/* ---- words ---- */
/* {name} is the student's first name, escaped. A student who has not saved one is "this student" */
const fill=(text,s,more)=>String(text).replace(/\{(\w+)\}/g,(m,k,at,all)=>k==='name'?(s.name?esc(s.name):/(^\s*|[.!?:]\s+)$/.test(all.slice(0,at))?'This student':'this student'):more&&k in more?esc(more[k]):'');
const title=s=>esc(s.name||'No name yet');
const both=list=>list.length<3&&!list.some(x=>/ and /.test(x)&&list.length>1)?list.join(' and '):list.slice(0,-1).join(', ')+(list.length>1?', and ':'')+list[list.length-1];
const three=list=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' and '+list[list.length-1];
const partsOf=keys=>both(keys.map(k=>cxPieces.names[k]||k));
const from=(keys,t)=>partsOf(keys)+' from '+testOf(t).name;
const num=v=>v!=null&&v!==''&&isFinite(v)?Number(v):null;
const band=r=>r&&!r.low&&EST.has(r.band)?Number(r.band):null;
const figure=r=>r.low?EST.lowText():EST.text(r.band);
const idle=w=>!w||w==='Not started'?'No work in your class yet':w;   /* a part done alone or in another class is not told, so "Not started" would be a guess */
const lower=t=>t.charAt(0).toLowerCase()+t.slice(1);

/* ---- days. A test day is a date with no time: it is read as year, month and day here, never through a time zone ---- */
const dateOf=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const midnight=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const long=(d,year)=>d.toLocaleDateString('en-US',Object.assign({month:'long',day:'numeric'},year?{year:'numeric'}:{}));
const near=d=>long(d,Math.abs(d-new Date())>300*864e5);   /* the year only when it could be mistaken */
const when=iso=>{const d=new Date(iso||NaN);return isNaN(d)?'':near(d)};
function testDay(s,full){
 const d=dateOf(s.testday);if(!d)return 'No test day yet';
 const n=Math.round((d-midnight(new Date()))/864e5),w=Math.floor(n/7),in_=n<14?n+' days':w+' weeks';
 if(n<0)return 'Test day was '+near(d);
 if(n<2)return (n?'Test tomorrow':'Test today')+(full?', '+near(d):'');
 return full?'Test on '+near(d)+', in '+in_:'Test in '+in_;
}

/* ---- the line: Started, Now, Target ---- */
const key=target=>'<div class="key"><span><i class="k1"></i>Started</span><span><i class="k2"></i>Now</span>'+(target?'<span><i class="k3"></i>Target, overall</span>':'')+'</div>';
const help=r=>r&&r.mode==='practice'?'Learn as you go':'';
function line(skill,x,target){
 const a=band(x.start),n=band(x.now),t=num(target),at=v=>((v-1)/5).toFixed(4),mark=(c,v)=>'<span class="'+c+'" style="--p:'+at(v)+'"></span>';
 const words=[skill,x.start?'Started '+figure(x.start):'',x.now?'Now '+figure(x.now):'No result yet',help(x.now),t==null?'':'Target '+EST.text(t)].filter(Boolean).join('. ')+'.';
 return '<div class="tr" role="img" aria-label="'+esc(words)+'">'
  +(a!=null&&n!=null&&n>a?'<span class="g" style="--p:'+at(a)+';--w:'+((n-a)/5).toFixed(4)+'"></span>':'')
  +(a!=null?mark(a===n?'s same':a===t?'s near':'s',a):'')+(n!=null?mark('n',n):'')+(t!=null?mark('t',t):'')+'</div>';
}

/* ---- the students ---- */
const all=()=>((CLASS.home||{}).students||[]).slice().sort((a,b)=>(a.name?0:1)-(b.name?0:1)||String(a.name).localeCompare(String(b.name),'en')||String(a.joined).localeCompare(String(b.joined)));
const find=id=>all().find(s=>s.id===id);
const flat=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const skill=(s,k)=>(s.skills||{})[k]||{};
const measured=s=>SKILLS.filter(k=>skill(s,k).now);
const itemOf=n=>n.code?TN.items.find(x=>x.task===n.task&&x.code===n.code):n.type?TN.items.find(x=>x.task===n.type):null;

/* what to teach next, in one sentence, from what the store worked out (N) */
function gap(s,n){
 const got=measured(s),tied=SKILLS.filter(k=>k===n.skill||(n.ties||[]).includes(k)),part=got.length<4?' of the skills with a result':'',one=tied.length<2;
 /* "3.0 or lower" may be the same as a real 3.0, or already at a low target: then only the result itself is said */
 if((skill(s,n.skill).now||{}).low&&(!one||(s.target&&num(s.target)<=EST.low)||got.some(k=>!tied.includes(k)&&band(skill(s,k).now)<=EST.low)))return three(tied)+', '+EST.lowText()+'.';
 if(s.target){if(tied.length===4)return 'All four skills are the same distance from the target.';
  return one?tied[0]+', the furthest from the target'+part+'.':three(tied)+' are the furthest from the target'+part+'.'}
 if(tied.length===4)return 'All four skills have the same score now.';
 return one?tied[0]+', the lowest score now'+part+'.':three(tied)+' have the lowest score now'+part+'.';
}
function missing(s){const none=SKILLS.filter(k=>!skill(s,k).now);return 'No '+(none.length<3?none.join(' or '):none.slice(0,-1).join(', ')+' or '+none[none.length-1])+' result yet.'}
const reached=s=>measured(s).length===4?'All four skills are on target.':'Every skill with a result is on target.';
function brief(s){
 const n=s.next||{},it=itemOf(n),task=TN.tasks[n.task]||{};
 if(n.why==='code')return it?esc(n.skill+'. '+it.short+', in '+n.n+' of '+n.of+' '+task.many+(n.part?' checked':'')+'.'):esc(n.skill+'.');
 if(n.why==='type')return esc(n.skill+'. '+n.right+' of '+n.total+' questions right'+(it?' in '+it.taskName:'')+'.');
 if(n.why==='gap')return gap(s,n);
 if(n.why==='missing')return missing(s);
 if(n.why==='reached')return reached(s);
 return n.why==='nothing'?'No results yet.':'';
}

/* ---- my students ---- */
let FIND='';
function card(s,twin){
 const four=SKILLS.map(k=>{const x=skill(s,k),r=x.now;return '<div><small aria-hidden="true">'+k+(r?'<b'+(r.low?' class="lo"':'')+'>'+figure(r)+'</b>':'<i>No result yet</i>')+'</small>'+line(k,x,s.told?s.target:'')+(help(r)?'<p class="how" aria-hidden="true">'+help(r)+'</p>':'')+'</div>'}).join('');
 const next=brief(s);
 return '<li data-find="'+esc(flat(s.name))+'"><a class="st" href="#s/'+encodeURIComponent(s.id)+'"><div><h2>'+title(s)+'</h2><p class="sub">'+(twin&&when(s.joined)?'Joined '+when(s.joined)+'<br>':'')
  +(s.told?(s.target?'Target '+EST.text(s.target):'No target yet')+'<br>'+testDay(s):'Target and test day not shared yet')+'</p></div><div class="four">'+four+'</div>'+(next?'<div class="nx">'+(/^(code|type|gap)$/.test(s.next.why)?'<b>Teach next:</b> ':'')+next+'</div>':'')+'</a></li>';
}
function studentsPage(){
 const list=all(),n=list.length,names=list.map(s=>flat(s.name));
 let h=ME.name?'':'<form class="card name" id="meF" style="margin-bottom:22px"><label for="fn">What is your name? Your students will see it.</label><input class="field" id="fn" autocomplete="name" maxlength="40"><button class="btn" type="submit">Save</button><p class="err" id="meE" role="alert"></p></form>';
 h+='<div class="head"><div><h1 tabindex="-1">My <em>students</em></h1><p class="sub">'+(n?people(n)+'.':'No students yet.')+'</p></div><div class="acts">'+link('group','Tests for everyone','ghost')+(n?link('add','Add a student','btn'):'')+'</div></div>';
 if(!n)h+=adding();
 else{
  if(n>8)h+='<label class="find">Find a student<input class="field" id="find" type="search" autocomplete="off" value="'+esc(FIND)+'"></label><p class="sr" role="status" id="found"></p>';
  h+=key(list.some(s=>s.told&&s.target))+'<ul class="cards stack" id="cards">'+list.map((s,i)=>card(s,names.filter(x=>x===names[i]).length>1)).join('')+'</ul><p class="state" id="none" hidden>No student has that name.</p>';
 }
 return h+(ME.own?'<p class="more"><a class="link" href="me#own">Your own tests and reports</a></p>':'');
}
function sift(say){
 const box=$('cards');if(!box)return;const q=flat(FIND),rows=[...box.children];
 rows.forEach(li=>{li.hidden=!!q&&!li.dataset.find.includes(q)});const n=rows.filter(li=>!li.hidden).length;
 $('none').hidden=n>0;if(say&&$('found'))$('found').textContent=q?(n?people(n)+' found':'No student has that name.'):'';
}

/* ---- add a student ---- */
function adding(){
 const full=CLASS.seats&&CLASS.used>=CLASS.seats,places=CLASS.seats?'<p class="sub">'+CLASS.used+' of '+CLASS.seats+' places used.'+(full?' All your places are used.':'')+'</p>':'';
 if(full)return '<div class="card add">'+places+'<p class="sub">To free a place, remove a student on the page '+link('group','Tests for everyone','link')+'.</p></div>';
 return '<div class="card add"><div class="sub" style="margin:0">Your code</div><div class="code">'+esc(CLASS.code)+'</div><button class="btn" type="button" id="copy">Copy the code</button>'+places
  +'<ol class="steps"><li>Your student opens exams.celtaconnect.com and asks for an access link.</li><li>On their page, they choose “Have a code?” and type this code.</li><li>They appear in your list.</li></ol><p style="margin:0 0 20px">Every student uses the same code. They do not see each other.</p>'
  +'<h2>What your student is told</h2><p class="told">'+TOLD+'</p></div>';
}

/* ---- one student: what the store said last, and the newest answer wins ---- */
let DET={},ASKED={},APPLIED={},FAILED={},GAVE={},SEQ=0;
const here=(id,page)=>{const [a,b,c]=location.hash.slice(1).split('/');return a==='s'&&b===encodeURIComponent(id)&&(page===undefined||(c||'')===page)};
function took(id,r,n){
 if(n<(APPLIED[id]||0)||!r||!r.student)return false;
 APPLIED[id]=n;DET[id]=r;delete FAILED[id];
 const list=(CLASS.home||{}).students||[],i=list.findIndex(s=>s.id===id);if(i>=0)list[i]=r.student;
 return true;
}
function load(id){
 const n=++SEQ;ASKED[id]=true;
 return call('exams_student',{id}).then(r=>{delete ASKED[id];if(took(id,r,n))noteCame(id,r.note,n);return DET[id]},e=>{delete ASKED[id];FAILED[id]=e.message||'';throw e});
}
/* a change to one student: the answer is the student's new state */
function change(id,box,err,op,body,then){const n=++SEQ;act(box,err,op,Object.assign({id},body),r=>{busy(box,false);took(id,r,n);HELD={};then()})}
const gone=e=>/isn.t in your class/.test(e||'');
const notOpen=id=>'<p class="state" role="alert">'+(gone(FAILED[id])?esc(FAILED[id]):'This didn’t open. Check your connection. <button class="link" type="button" data-again="1">Try again</button>')+'</p>';
const say=t=>{$('say').textContent='';setTimeout(()=>{$('say').textContent=t},60)};

function stands(s){
 return '<h2>'+fill('Where {name} stands',s)+'</h2>'+key(s.told&&s.target)+SKILLS.map(k=>{
  const x=skill(s,k),r=x.now,n=band(r),a=band(x.start),t=s.told?num(s.target):null,notes=[];let left='';
  if(r&&t!=null){if(r.low)left=t>EST.low?'At least '+(t-EST.low)+' to go':'';else left=n===t?'<b class="ok">On target</b>':n>t?(n-t)+' above the target':(t-n)+' to go'}
  if((x.start||{}).low)notes.push('Started '+EST.lowText());
  if(r&&!x.start)notes.push(r.from==='diagnostic'?'From the Diagnostic':'First result');
  if(a!=null&&n!=null&&n<a)notes.push((a-n)+' lower than the start');
  if(r&&r.low&&a!=null&&a>EST.low)notes.push('Lower than the start');
  if(help(r))notes.push(help(r));
  return '<div class="scale"><b>'+k+'</b>'+line(k,x,s.told?s.target:'')+'<span class="left">'+(r?'<strong'+(r.low?' class="lo"':'')+'>'+figure(r)+'</strong> '+(left.startsWith('<')?left:'<span>'+left+'</span>'):'No result yet')+'</span>'+(notes.length?'<p class="note">'+notes.join('. ')+'</p>':'')+'</div>'}).join('');
}

/* the student's own words, the store's plain text: escaped here */
function quotes(s,n,d){
 if(n.type){
  const t=d&&(d.tests||[]).find(x=>((x.skills||{})[PIECE[n.skill]]||{}).state==='Done');
  return t?'<p class="open"><a class="link" href="#'+t.test+'/'+encodeURIComponent(s.id)+'/'+PIECE[n.skill]+'">Open the '+n.skill+' answers from '+testOf(t.test).name+'</a></p>':'';
 }
 if(!d)return FAILED[s.id]===undefined?'<p>'+fill('Opening {name}’s answers…',s)+'</p>':'';
 const q=(d.quotes||[]).filter(x=>x&&x.text&&testOf(x.test));if(!q.length)return '';
 const tests=[...new Set(q.map(x=>x.test))],to=t=>'#'+t+'/'+encodeURIComponent(s.id)+'/ws';
 const label=fill(n.task==='em'?'From {name}’s emails':n.task==='ad'?'From {name}’s posts':'What {name} said',s);
 return (n.task==='lr'?'<h3>'+label+'</h3>':'')+'<div class="ev" role="group" aria-label="'+label+'">'+q.map(x=>'<p>“'+esc(x.text)+'”</p>').join('')+'</div><p class="open">'
  +(tests.length===1?'<a class="link" href="'+to(tests[0])+'">Open these answers</a>':tests.map(t=>'<a class="link" href="'+to(t)+'">Open the answers from '+testOf(t).name+'</a>').join(''))+'</p>';
}
/* the test that shows whether the last lesson worked. Until it is given, it is the one on the button, whatever is taught next */
const owed=d=>{const x=((d||{}).worked||[]).filter(workOf)[0],g=x&&x.give;return g&&!g.waiting&&testOf(g.test)?g:null};
function lesson(s,d){
 const n=s.next||{},it=itemOf(n),task=TN.tasks[n.task]||{},p=t=>'<p>'+t+'</p>',g=n.give,first=owed(d),given_=GAVE[s.id];
 const keys=g&&!g.waiting?g.skills||[]:[],more=keys.length?' Give '+partsOf(keys)+' to find out more.':'';
 const aside=((d||{}).worked||[]).some(x=>/^(none|few)$/.test(x.say)&&(TN.tasks[x.task]||{}).skill===n.skill);   /* a known problem, left aside until there are new answers */
 let h='<h2 tabindex="-1">For your next lesson</h2>',taught=false;
 if(n.why==='reached')h+=p(reached(s));
 if(it&&(n.why==='code'||n.why==='type'||n.why==='reached')){
  taught=true;const problem=fill(it.problem,s,n),lr=n.task==='lr';
  if(n.why==='reached')h+='<h3>Still worth a lesson</h3>';
  h+=p(problem+(n.code?' '+(lr?'This happened':'This held them back most')+' in <b>'+n.n+' of '+n.of+'</b> '+esc(task.many)+(n.part?' checked':'')+'.':n.type&&n.part?' Not every test was counted.':''))+quotes(s,n,d)
   +'<h3>Try this, '+it.minutes+' minutes</h3>'+p(fill(it.activity,s))
   +(n.code?'<p><button class="quiet" type="button" data-worked="1">We worked on this</button></p><p class="err" role="alert" id="workedE"></p>':'');
 }else if(n.why==='code'||n.why==='type')h+=p(brief(s));
 else if(n.why==='gap')h+=p(gap(s,n)+' '+(aside?'There are not enough new answers yet to say if the last lesson worked.':n.seen?'No one problem comes back often enough in the answers checked.':fill('There are not enough answers yet to say what is holding {name} back.',s))+more);
 else if(n.why==='missing')h+=p(missing(s)+more);
 else if(n.why==='nothing')h+=p('No results yet.'+(keys.length?fill(' Give {name} a first test.',s):'')+(s.told?fill(' {name} can also take the free Diagnostic.',s):''));
 const other='<a class="link" href="#s/'+encodeURIComponent(s.id)+'/give">Choose another test</a>';
 if(given_){
  const t=d&&(d.tests||[]).find(x=>x.test===given_.test),mine=given_.skills.filter(k=>t&&(t.skills[k]||{}).back);
  h+='<h3>'+fill('Then give {name}',s)+'</h3>'+p(cxPieces.whole(given_.test)?testOf(given_.test).name+'.':from(given_.skills,given_.test)+'.')+'<p id="gave" tabindex="-1"><b style="white-space:normal">'+fill('Given to {name} only, not to everyone.',s)+'</b></p><p class="err" role="alert" id="lessonE"></p><div class="acts">'+(mine.length?'<button class="ghost" type="button" data-undo="1">Take it back</button>':'')+other+'</div>';
 }else if(first){
  h+='<h3>'+fill('Give {name} this first',s)+'</h3>'+p((cxPieces.whole(first.test)?testOf(first.test).name+'. A mock is given whole':from(first.skills||[],first.test))+', to see if the last lesson worked.')
   +'<p class="err" role="alert" id="lessonE"></p><div class="acts"><button class="btn" type="button" data-next="1">'+fill('Give {name} this test',s)+'</button>'+other+'</div>';
 }else if(g&&g.waiting&&testOf(g.waiting.test)){
  const w=g.waiting;h+='<h3>Next test</h3>'+p('Already given: '+from([w.skill],w.test)+'. '+esc(idle(w.state))+'.')+'<div class="acts">'+other+'</div>';
 }else if(g&&testOf(g.test)){
  const why=taught?'to see if it worked':'to find out what to work on';
  h+='<h3>'+fill(taught?'Then give {name}':'Give {name}',s)+'</h3>'+p(cxPieces.whole(g.test)?testOf(g.test).name+'. A mock is given whole.':from(keys,g.test)+', '+why+'.')
   +'<p class="err" role="alert" id="lessonE"></p><div class="acts"><button class="btn" type="button" data-next="1">'+fill('Give {name} this test',s)+'</button>'+other+'</div>';
 }else if(n.why)h+='<h3>Next test</h3>'+p('There is no new test left to suggest.')+'<div class="acts">'+other+'</div>';
 return h;
}

/* did the lesson work? The store counts the same kind of answer in tests begun after the teacher said "We worked on this", and
   compares the two shares. Four numbers and one plain sentence: never a cause, never "fixed" */
const OFTEN={less:'It happens less often.',same:'It happens as often as before.',more:'It happens more often.'};
const workOf=x=>TN.items.find(i=>i.task===x.task&&i.code===x.code);
const answers=(n,task)=>n+' '+(n===1?task.one:task.many);
function compared(x,name){   /* for the page and for the sheet */
 const m=x.since||{},task=TN.tasks[x.task];
 return esc(name+': '+x.n+' of '+x.of+' '+task.many+' before the lesson, '+m.n+' of '+m.of+(m.part?' checked':'')+' since.');
}
function outcome(s,x){
 const it=workOf(x),task=TN.tasks[x.task]||{},m=x.since||{};if(!it)return '';
 const notes=(m.unsure?' '+answers(m.unsure,task)+(m.unsure===1?' is':' are')+' not counted, because the test was begun before the lesson.':'')+(m.marking?' New work is being marked.':'');
 if(x.say!=='none')return '<p>'+compared(x,it.short)+' '+(OFTEN[x.say]||'Too few answers to compare.')+notes+'</p>';
 return '<p>Not yet known.'+(m.unsure||m.marking?'':m.part?' The new '+task.many+' could not be counted.':fill(' {name} has no new '+task.many+' since '+when(x.at)+'.',s))+notes+'</p>';
}
function worked(s,d){
 const list=((d||{}).worked||[]).filter(workOf);if(!list.length)return '';
 const x=list[0],g=x.give,on=y=>'<span class="on">Worked on: '+esc(lower(workOf(y).short))+', '+when(y.at)+'</span>';
 return '<h2 tabindex="-1">Did the lesson work?</h2>'+on(x)+outcome(s,x)
  +(g&&g.waiting&&testOf(g.waiting.test)?'<p>Already given: '+from([g.waiting.skill],g.waiting.test)+'. '+esc(idle(g.waiting.state))+'.</p>':g&&testOf(g.test)?'<p>'+fill('To find out, give {name} ',s)+(cxPieces.whole(g.test)?testOf(g.test).name:from(g.skills||[],g.test))+'.</p>':'')
  +'<p class="err" role="alert" id="undoE"></p><button class="link" type="button" data-unwork="'+esc(x.at)+'" aria-label="Take back: We worked on this">Take it back</button>'
  +(list.length>1?'<details class="said"><summary>Earlier lessons</summary>'+list.slice(1).map(y=>'<div class="ear">'+on(y)+outcome(s,y)+'</div>').join('')+'</details>':'');
}

/* the newest work, and how it compares with the result before it. Only what the two results prove */
function result(x){
 const r=x.r,a=x.prev,n=band(r),b=band(a);if(!r)return esc(x.state==='Done'?'Finished':idle(x.state));
 const dx=a&&a.from==='diagnostic'?' in the Diagnostic':'';let t=figure(r);
 if(!a)t+=', first result';
 else if(n!=null&&b!=null)t+=n>b?', up from '+figure(a)+dx:n<b?', down from '+figure(a)+dx:dx?', the same as'+dx:', no change';
 else if(n==null&&b!=null&&b>EST.low)t+=', down from '+figure(a)+dx;
 else if(n!=null&&b==null&&n>EST.low)t+=', up from '+figure(a)+dx;
 return t+(help(r)?'. '+help(r):'');
}
function latest(s,d){
 const more='<p class="sub" style="margin-top:14px">'+link('s/'+encodeURIComponent(s.id)+'/tests',fill('All of {name}’s tests',s),'link')+'</p>',h='<h2>Latest work</h2>';
 if(!d)return h+(FAILED[s.id]===undefined?'<p class="sub">Opening…</p>':notOpen(s.id));
 const rows=(d.latest||[]).filter(x=>testOf(x.test));
 return h+(rows.length?'<ul class="rowl">'+rows.map(x=>'<li><b>'+testOf(x.test).name+', '+esc(x.skill)+'</b><span>'+result(x)+'</span></li>').join('')+'</ul>':'<p class="sub">No work yet.</p>')+more;
}
function studentPage(s){
 const id=encodeURIComponent(s.id),twin=all().filter(x=>flat(x.name)===flat(s.name)).length>1&&when(s.joined);
 const day=testDay(s,true),sub=!s.told?'Target and test day not shared yet. '+fill('{name} will see a note about sharing on their own page.',s)
  :s.target?'Target '+EST.text(s.target)+' · '+day:fill('No target yet. {name} can add one on their own page.',s)+'<br>'+day;
 return link('','Back to my students','back')+head(title(s),(twin?'Joined '+twin+'<br>':'')+sub,link('s/'+id+'/sheet','Progress sheet to share','ghost'))
  +'<div class="pg"><div class="stack"><section class="card" id="stands">'+stands(s)+'</section><section class="card did" id="did"'+(worked(s,DET[s.id])?'':' hidden')+'>'+worked(s,DET[s.id])+'</section><section class="card" id="latest">'+latest(s,DET[s.id])+'</section></div><div class="stack"><section class="lesson" id="lesson">'+lesson(s,DET[s.id])+'</section><section class="card notes" id="notes">'+noteCard(s)+'</section></div></div>';
}
/* new facts on the page without moving anybody: a part that is the same is left alone, and the keyboard's place is kept */
function swap(id,html){
 const box=$(id);if(!box)return;const t=document.createElement('template');t.innerHTML=html;if(t.innerHTML===box.innerHTML)return;
 const at=document.activeElement,key=box.contains(at)?at.id?'#'+CSS.escape(at.id):at.getAttribute('href')?'[href="'+CSS.escape(at.getAttribute('href'))+'"]':[...at.attributes].filter(a=>/^data-/.test(a.name)).map(a=>'['+a.name+'="'+CSS.escape(a.value)+'"]').join('')||'h2':'';
 box.innerHTML=html;if(key){const to=box.querySelector(key)||box.querySelector('h2');if(to)to.focus({preventScroll:true})}
}
function fresh(id){const s=find(id);if(!s||!here(id,''))return;swap('stands',stands(s));const w=worked(s,DET[id]);$('did').hidden=!w;swap('did',w);swap('latest',latest(s,DET[id]));swap('lesson',lesson(s,DET[id]))}

/* ---- your notes. The words are kept in this browser on every key, and let go only once the store has them ----
   N.at: the time of the store's note this page last knew. N.saved: the words the store has. N.sent: words that
   were sent and not answered: the store may have them already, and then "another tab" is this page itself. */
const NOTES={},NOTE_MAX=2000;
const keyOf=id=>'cx-note:'+id;
const kept=id=>{try{const k=JSON.parse(localStorage.getItem(keyOf(id))||'null');return k&&typeof k.t==='string'?k:null}catch(e){return null}};
const same=(a,b)=>{const f=t=>String(t||'').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g,'').trim();return f(a)===f(b)};
function keep(id){const n=NOTES[id];try{localStorage.setItem(keyOf(id),JSON.stringify({t:n.text,was:n.at,sent:n.sent}));n.kept=true}catch(e){n.kept=false}}
function letGo(id,text){const k=kept(id);if(k&&k.t===text)try{localStorage.removeItem(keyOf(id))}catch(e){}}
function noteOf(id){
 if(NOTES[id])return NOTES[id];
 const k=kept(id),n=NOTES[id]={text:'',saved:null,at:'',known:false,saving:false,failed:false,clash:null,timer:0,last:0,seq:0,kept:true,sent:[]};
 if(k){n.text=k.t;n.at=k.was||'';n.sent=Array.isArray(k.sent)?k.sent:[];n.known=true;n.dirty=true}
 return n;
}
function noteLine(id){const n=noteOf(id);
 return n.clash?'Not saved yet.':n.saving?'Saving':n.failed?(n.kept?'Not saved yet. Your words are kept in this browser.':'Not saved yet. Keep this page open.')+' <button class="link" type="button" data-save="1">Try again</button>':n.dirty?'':n.saved?'Saved':''}
const counter=n=>n.text.length>=1800?n.text.length.toLocaleString('en-US')+' of 2,000 characters':'';
function noteCard(s){const n=noteOf(s.id);
 return '<h2 id="notesH">Your notes</h2><p class="sub" id="notesP">Your students never see these.</p><textarea id="note" aria-labelledby="notesH" aria-describedby="notesP" maxlength="'+NOTE_MAX+'"'+(n.known?'':' disabled placeholder="Opening your notes…"')+'>'+esc(n.text)+'</textarea><div class="st-line"><span id="noteS" role="status">'+noteLine(s.id)+'</span><span id="noteC">'+counter(n)+'</span></div><div id="noteO">'+other(s.id)+'</div>'}
function other(id){const c=noteOf(id).clash;return c?'<div class="other"><h3>Your notes from another tab</h3><p>'+(c.t?esc(c.t):'The box was emptied.')+'</p><button class="ghost" type="button" data-mine="1">Save what is in the box</button></div>':''}
function noteShow(id){if(!here(id,'')||!$('note'))return;const n=noteOf(id),box=$('note');
 if(n.known&&box.disabled){box.disabled=false;box.placeholder=''}
 if(box.value!==n.text&&!n.dirty)box.value=n.text;
 if(FAILED[id]!==undefined&&!n.known)box.placeholder='Your notes didn’t open.';
 const l=noteLine(id);if($('noteS').innerHTML!==l)$('noteS').innerHTML=l;$('noteC').textContent=counter(n);const o=other(id);if($('noteO').innerHTML!==o)$('noteO').innerHTML=o}
/* the store's note, with a student's answers */
function noteCame(id,note,n){const m=noteOf(id),t=note&&note.t||'',at=note&&note.at||'';
 if(m.saving||n<=m.seq)return;   /* a save is on its way, or was answered after this was asked for */
 if(m.dirty){if(same(t,m.text)){letGo(id,m.text);Object.assign(m,{dirty:false,failed:false,clash:null,saved:t,at,known:true})}}
 else Object.assign(m,{text:t,saved:t,at,known:true});
 noteShow(id)}
function noteTyped(id,text){const n=noteOf(id);n.text=text;n.dirty=true;n.failed=false;keep(id);clearTimeout(n.timer);if(!n.clash)n.timer=setTimeout(()=>noteSave(id),Math.max(2000,n.last+10000-Date.now()));noteShow(id)}
function noteSave(id){const n=noteOf(id);clearTimeout(n.timer);if(!n.dirty||n.saving||n.clash||!n.known)return;
 const text=n.text;n.sent=n.sent.concat(text).slice(-4);n.saving=true;n.last=Date.now();n.failed=false;keep(id);noteShow(id);
 call('exams_student_note',{id,note:text,was:n.at}).then(r=>{n.saving=false;n.seq=++SEQ;clearTimeout(n.timer);
  if(r&&r.conflict){
   const mine=n.sent.some(t=>same(r.note,t));n.at=r.at||'';
   if(same(r.note,n.text))done(r.at);
   else if(mine){n.sent=[];noteSave(id);return}
   else n.clash={t:r.note||'',at:r.at||''};
  }else done(r&&r.at);
  noteShow(id);if(n.dirty&&!n.clash)n.timer=setTimeout(()=>noteSave(id),Math.max(2000,n.last+10000-Date.now()));
  function done(at){n.at=at||'';n.saved=text;n.sent=[];letGo(id,text);if(n.text===text)n.dirty=false;else keep(id)}
 }).catch(()=>{n.saving=false;n.failed=true;noteShow(id)});
}
const flush=()=>Object.keys(NOTES).forEach(id=>{if(!NOTES[id].failed)noteSave(id)});
/* leaving the page: one last try that outlives it. The words stay in this browser either way */
window.addEventListener('pagehide',()=>Object.keys(NOTES).forEach(id=>{const n=NOTES[id];if(!n.dirty||n.saving||n.clash||!n.known)return;clearTimeout(n.timer);n.sent=n.sent.concat(n.text).slice(-4);keep(id);
 try{fetch(CX_STORE,{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain'},body:JSON.stringify({op:'exams_student_note',key:KEY,device:DEV,id,note:n.text,was:n.at}),credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{})}catch(e){}}));
/* a page the browser kept and shows again: the words are tried again, and an answer that was lost does no harm */
window.addEventListener('pageshow',e=>{if(e.persisted)Object.keys(NOTES).forEach(id=>{NOTES[id].saving=false;noteSave(id)})});

/* ---- all of one student's tests ---- */
const bandsOf=x=>{const b=x.bands||{},ks=SKILLS.filter(k=>EST.has(b[k]));return x.low&&!ks.length?EST.lowText():ks.length===1?EST.text(b[ks[0]]):ks.map(k=>k+' '+EST.text(b[k])).join(', ')};
const word=x=>x.state==='Done'?[bandsOf(x)||'Finished',x.mode==='practice'?'Learn as you go':''].filter(Boolean).join('. '):idle(x.state);
function testsPage(s,d){
 const id=encodeURIComponent(s.id),list=(d.tests||[]).filter(t=>testOf(t.test)).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
 return link('s/'+id,fill('Back to {name}',s),'back')+head(fill('{name}’s tests',s),fill('{name} always sees the score. Turn on the answers and explanations when you are ready.',s),link('s/'+id+'/give','Give a test','btn'))
  +(list.length?list.map(t=>{const mock=cxPieces.whole(t.test),ks=cxPieces.order.filter(k=>(t.skills||{})[k]),back=mock&&ks.every(k=>t.skills[k].back);
   return '<section class="card tc" data-test="'+t.test+'"><header><h2 tabindex="-1">'+testOf(t.test).name+(t.own?' <span class="pill" style="font-family:\'Instrument Sans\',system-ui,sans-serif;vertical-align:middle">Self-study</span>':'')+'</h2>'+(back?'<button class="ghost" type="button" data-back="'+ks.join(' ')+'" aria-label="Take back '+testOf(t.test).name+'">Take it back</button>':'')+'</header>'
    +(t.own?'<p class="sub">'+fill('{name}’s own code opens this test, so the answers are never hidden from them.',s)+'</p>':'')
    +ks.map(k=>{const x=t.skills[k],n=NAME[k],full=n+' from '+testOf(t.test).name,read=x.state==='Done';
     return '<div class="tp"><div><b>'+n+'</b><p>'+esc(word(x))+'</p><p>'+(x.all?'Given to everyone':fill('Given to {name}',s))+(when(x.at)?', '+when(x.at):'')+'</p></div><div class="do">'
      +(read?'<a class="ghost" href="#'+t.test+'/'+id+'/'+k+'" aria-label="Answers, '+full+'">Answers</a>':'')
      +(!mock&&x.back?'<button class="ghost" type="button" data-back="'+k+'" aria-label="Take back '+full+'">Take it back</button>':'')
      +(t.own?'':x.openAll?'<span>Answers open for everyone</span>':'<button class="sw" type="button" role="switch" data-show="'+k+'" aria-checked="'+!!x.open+'" aria-label="'+full+': '+fill('{name} sees the answers and explanations',s)+'"><span>'+(x.open?'Answers open':'Answers hidden')+'</span><i></i></button>')
      +'</div><p class="err" role="alert"></p></div>'}).join('')+'<p class="err" role="alert" data-e="1"></p></section>'}).join('')
   :'<div class="card"><b>No tests yet</b><p class="sub">'+fill('Give {name} a practice test or a mock test.',s)+'</p></div>');
}

/* ---- the progress sheet: the two answers already here, and nothing private: no note, answer, feedback or code ---- */
function sheet(s,d){
 const src=r=>[r.from==='diagnostic'?'Diagnostic':testOf(r.from)?testOf(r.from).name:'',when(r.at),help(r)].filter(Boolean).join(', '),n=s.next||{},it=n.why==='code'||n.why==='type'?itemOf(n):null;
 const did=((d.worked||[]).filter(workOf)[0]),tell=did&&(did.since||{}).of>=3&&/^(less|same)$/.test(did.say);
 const finished=[];(d.tests||[]).filter(t=>testOf(t.test)).forEach(t=>cxPieces.order.forEach(k=>{const x=(t.skills||{})[k];if(!x||x.state!=='Done'||!bandsOf(x))return;
  const seen=(d.latest||[]).find(l=>l.test===t.test&&PIECE[l.skill]===k&&l.r),at=x.done||(seen&&seen.at)||'';finished.push({name:testOf(t.test).name,part:NAME[k],at,score:bandsOf(x)+(x.mode==='practice'?'. Learn as you go':'')})}));
 finished.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
 const about=s.told?[s.target?'Target '+EST.text(s.target):'',s.testday?testDay(s,true):''].filter(Boolean).join(' · '):'';
 return '<div class="noprint">'+link('s/'+encodeURIComponent(s.id),fill('Back to {name}',s),'back')+'<div class="acts" style="margin:0 0 18px"><button class="btn" type="button" id="print">Print or save as PDF</button></div>'+(tell?'<label class="tick"><input type="checkbox" id="tell" checked>Show how the last lesson worked</label>':'')+'</div>'
  +'<article class="sheet"><div class="top"><span class="mk">'+MARK+'<span>Connect</span> Exams</span><span>'+(ME.name?'Prepared by '+esc(ME.name)+', ':'')+long(new Date(),true)+'</span></div><p style="margin:0">Progress sheet</p><h1 tabindex="-1">'+title(s)+'</h1>'+(about?'<p>'+about+'</p>':'')
  +key(s.told&&s.target)
  +SKILLS.map(k=>{const x=skill(s,k),f=[x.start?'Started <b>'+figure(x.start)+'</b>':'',x.now?'Now <b>'+figure(x.now)+'</b>':'No result yet',s.told&&s.target?'Target <b>'+EST.text(s.target)+'</b>':''].filter(Boolean).join(' &nbsp; ');
   const w=[x.start?'Started: '+src(x.start)+'.':'',x.now?'Now: '+src(x.now)+'.':''].filter(Boolean).join(' ');return '<div class="scale"><b>'+k+'</b>'+line(k,x,s.told?s.target:'')+'<span class="fig">'+f+'</span>'+(w?'<p class="note">'+w+'</p>':'')+'</div>'}).join('')
  +(finished.length?'<h2>Tests finished with this teacher</h2><table><thead><tr><th scope="col">Test</th><th scope="col">Part</th><th scope="col">Date</th><th scope="col">Score</th></tr></thead><tbody>'+finished.slice(0,12).map(r=>'<tr><td>'+r.name+'</td><td>'+r.part+'</td><td>'+when(r.at)+'</td><td>'+r.score+'</td></tr>').join('')+'</tbody></table>'+(finished.length>12?'<p>and '+(finished.length-12)+' more</p>':''):'')
  +(tell?'<section id="told"><h2>Worked on in a lesson</h2><p>'+compared(did,workOf(did).short)+' '+OFTEN[did.say]+'</p></section>':'')
  +(it?'<h2>Working on next</h2><p>'+esc(n.skill)+'. '+esc(it.sheet)+'</p>':'')
  +'<p class="end">Scores are from Connect exams tests. They are not official TOEFL scores.</p></article>';
}

/* ---- drawing ---- */
let shown='';
const PAGES={tests:testsPage,sheet,give:(s,d)=>give({s,tests:Object.fromEntries((d.tests||[]).map(t=>[t.test,t]))})};
/* true when the address is one of these pages. Anything it does not know is My students */
function draw(a,b,c){
 const tick=drawn;
 if(a==='add'){put(link('','Back to my students','back')+head('Add a student')+adding());return}
 if(a==='s'){
  let id='';try{id=decodeURIComponent(b||'')}catch(e){}
  const s=find(id);
  if(s&&!c){
   shown=id;put(studentPage(s));
   const n=noteOf(id);if(n.dirty&&n.known&&!n.clash)noteSave(id);
   load(id).catch(()=>{}).then(()=>{if(!find(id))return;if(gone(FAILED[id])&&here(id,'')){put(link('','Back to my students','back')+notOpen(id));return}fresh(id);noteShow(id)});
   return;
  }
  if(s&&PAGES[c]){
   const go=()=>{put(PAGES[c](find(id),DET[id]));if(c==='sheet')document.title=(s.name||'Student')+', progress sheet, '+long(new Date(),true)};
   if(DET[id]){go();return}
   const back=link('s/'+encodeURIComponent(id),fill('Back to {name}',s),'back');
   put(back+'<h1 class="sr" tabindex="-1">'+title(s)+'</h1><p class="state">Opening…</p>');
   load(id).then(()=>{if(tick===drawn){go();const h=document.querySelector('h1');if(h&&document.activeElement===document.body)h.focus({preventScroll:true})}},()=>{if(tick===drawn)put(back+notOpen(id))});
   return;
  }
 }
 if(location.hash.slice(1))history.replaceState(null,'',location.pathname+location.search);
 put(studentsPage());sift();
}
/* before another page is drawn */
function leave(a){document.title=TITLE;if(/^(add|group|give)$/.test(a))FIND='';flush();if(a!=='s'||location.hash.slice(1).split('/')[1]!==encodeURIComponent(shown)){delete GAVE[shown];shown=''}}
/* something was given or opened for everyone: what was read for one student is read again */
function stale(){DET={}}

/* one student's answers: a part that everyone does not have is read for that student alone */
const mine=(t,id)=>{const x=((DET[id]||{}).tests||[]).find(y=>y.test===t);return !!x&&Object.values(x.skills||{}).some(y=>!y.all)};
function solo(t,id,part){return !!find(id)&&(!(CLASS.tests||{})[t]||!!HELD[t+'/'+id]||mine(t,id)||(!!NAME[part]&&!pieces(t).includes(part)))}

/* ---- doing ---- */
const at=()=>{let id='';try{id=decodeURIComponent(location.hash.slice(1).split('/')[1]||'')}catch(e){}return id};
document.addEventListener('input',e=>{
 if(e.target.id==='note')noteTyped(at(),e.target.value);
 if(e.target.id==='find'){FIND=e.target.value;sift(true)}
});
document.addEventListener('change',e=>{if(e.target.id==='tell')$('told').hidden=!e.target.checked});
document.addEventListener('focusout',e=>{if(e.target.id==='note'&&shown)noteSave(shown)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=at(),s=find(id);
 if(b.id==='print'){print();return}
 if(b.dataset.again){delete FAILED[id];window.draw();return}
 if(!s)return;
 if(b.dataset.save)noteSave(id);
 else if(b.dataset.mine){const n=noteOf(id);n.at=n.clash.at;n.clash=null;n.dirty=true;n.sent=[];$('note').focus();noteSave(id)}
 else if(b.dataset.next){const g=owed(DET[id])||s.next.give,skills=g.skills||cxPieces.order;
  change(id,$('lesson'),$('lessonE'),'exams_student_give',{test:g.test,skills},()=>{GAVE[id]={test:g.test,skills};fresh(id);if(here(id,'')&&$('gave')){$('gave').focus({preventScroll:true})}})}
 else if(b.dataset.worked){const n=s.next;change(id,$('lesson'),$('workedE'),'exams_student_worked',{task:n.task,code:n.code},()=>{delete GAVE[id];fresh(id);say('Saved.');const h=here(id,'')&&$('did').querySelector('h2');if(h)h.focus()})}
 else if(b.dataset.unwork)change(id,$('did'),$('undoE'),'exams_student_worked',{back:b.dataset.unwork},()=>{fresh(id);say('Taken back.');const h=here(id,'')&&$('lesson').querySelector('h2');if(h)h.focus({preventScroll:true})});
 else if(b.dataset.undo){const g=GAVE[id];change(id,$('lesson'),$('lessonE'),'exams_student_back',{test:g.test,skills:g.skills},()=>{delete GAVE[id];fresh(id);say('Taken back.');const h=here(id,'')&&$('lesson').querySelector('h2');if(h)h.focus({preventScroll:true})})}
 else if(b.dataset.back||b.dataset.show){
  const box=b.closest('.tc'),t=box.dataset.test,row=b.closest('.tp'),err=row?row.querySelector('.err'):box.querySelector('[data-e]'),d=DET[id],back=b.dataset.back;
  const again=(sel)=>{if(!here(id,'tests'))return;put(testsPage(find(id),DET[id]));$('main').classList.remove('fade');const card=document.querySelector('[data-test="'+t+'"]'),to=(card&&(card.querySelector(sel)||card.querySelector('h2')))||document.querySelector('h1');if(to)to.focus({preventScroll:true})};
  if(back)change(id,box,err,'exams_student_back',{test:t,skills:back.split(' ')},()=>{delete GAVE[id];again('h2');say('Taken back.')});
  else{const k=b.dataset.show,on=!d.tests.find(x=>x.test===t).skills[k].open;change(id,box,err,'exams_student_open',{test:t,skill:k,open:on},()=>again('[data-show="'+k+'"]'))}
 }
});
/* a test chosen on the Give page for one student (the form is teacher.js's own) */
function giveOne(form,err,test,skills){const id=at();change(id,form,err,'exams_student_give',{test,skills},()=>{delete GAVE[id];say('Given to '+(find(id).name||'this student')+'.');location.hash='s/'+encodeURIComponent(id)+'/tests'})}

return {draw,leave,stale,solo,giveOne,fill,title};
})();
