/* THE THREE PIECES OF A TEST IN A CLASS (Ramy, 25 Dec 2026): a teacher gives Reading, Listening, and Writing and Speaking
   one at a time, and opens the answers of each one by itself. Writing and Speaking are always one sitting.
   A mock is never split: it is given and taken whole, and only its answers are opened one piece at a time.
   The student's page, the test holder and the teacher's page all use this. A test taken alone never does. */
window.cxPieces=(()=>{
 const order=['reading','listening','ws'],names={reading:'Reading',listening:'Listening',ws:'Writing and Speaking'};
 const whole=id=>id==='mock'||/^t\d*[02468]$/.test(id);   /* a mock */
 const done=s=>!!s&&/^(Done|Being marked)/.test(s.state||'');
 /* after the test's own script. o: piece, name, next (the name of the piece to go on to, or ''), mode (chosen in an earlier piece), view (a report) */
 function inside(o){
  const by=id=>document.getElementById(id),button=(t,cls,at)=>{const b=document.createElement('button');b.type='button';b.id='cxHome';b.className=cls;b.textContent=t;b.addEventListener('click',()=>parent.postMessage({cx:'home'},'*'));at.after(b)};
  if(o.piece==='ws'){
   if(typeof window.cxDiagEnd!=='function')return;
   /* a skill that was not taken has no place among the results */
   const end=window.cxDiagEnd;window.cxDiagEnd=rl=>{end(rl);document.querySelectorAll('#sc-results .score').forEach(x=>{const n=x.querySelector('.lab').textContent;if(/^(Reading|Listening)$/.test(n)&&!(rl&&rl[n]))x.remove()})};
   return;
  }
  SEC.splice(0,SEC.length,...SEC.filter(s=>s.key===o.piece));
  const intro=by('sc-intro'),h=intro.querySelector('h1');if(h&&!/Reading (?:and|&) Listening/.test(h.textContent))h.textContent+=': '+o.name;   /* the title of a real test names both, and becomes this one */
  const texts=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode())if(w.currentNode.parentNode.closest('#sc-intro,footer'))texts.push(w.currentNode);
  for(const t of texts){t.data=t.data.replace('A full-length practice test in the 2026 format','The '+o.name+' section of a practice test in the 2026 format').replace('Each section has two modules','It has two modules').replace(' Get strategies after each section and in your report.','').replace(/Reading (?:and|&) Listening each have/g,o.name+' has').replace(/Reading (?:and|&) Listening/g,o.name);
   if(o.piece==='reading')t.data=t.data.replace(/(?: and|,) play a recording again/g,'').replace('Pause, replay audio and go back','Pause and go back')}
  const not=o.piece==='reading'?/microphone|speak aloud|headphones/i:/microphone|speak aloud/i;
  intro.querySelectorAll('.card').forEach(c=>{const li=[...c.querySelectorAll('li')],out=li.filter(x=>not.test(x.textContent));out.forEach(x=>x.remove());if(li.length&&out.length===li.length)c.remove()});
  by('cxNext').textContent=o.next?'Go on to '+o.next:'';
  /* advice about the other skill has no place in this one */
  const gate=window.gate;window.gate=late=>{gate(late);if(o.piece==='listening')document.querySelectorAll('#stage .gate div.tip').forEach(x=>{if(/·\s*Reading/.test(x.textContent))x.remove()})};
  const end=window.finish;window.finish=late=>{end(late);
   if(o.piece==='reading'){document.querySelectorAll('#summary p').forEach(x=>{if(/^Exam strategy · Listening/.test(x.textContent))x.remove()});const n=document.querySelector('#timeUsed .sub');if(n)n.textContent=n.textContent.replace('Listening time includes the recordings, as on the real test. ','')}
   const all=document.querySelector('#scoreHero .overall');if(all)all.remove();   /* one skill: its band is the whole result */
   if(!o.view&&!by('cxHome'))button('Back to your page',o.next?'btn big':'btn primary big',by('cxNext'))};
  if(o.mode){const b=intro.querySelector('.modebtn[data-mode="'+o.mode+'"]');if(b)b.click()}
 }
 /* the test's page made ready for one piece of it */
 function page(html,o){
  o=Object.assign({name:names[o.piece],next:'',mode:'',view:false},o);
  const at=html.lastIndexOf('</body>');return html.slice(0,at)+'<script>('+inside+')('+JSON.stringify(o)+')<\/script>'+html.slice(at);
 }
 /* one sitting out of a record that holds both: its own mode, and whether its time ran out */
 const record=(rec,piece)=>rec&&Object.assign({},rec,(rec.by||{})[piece]);
 return {order,names,whole,done,page,record};
})();
