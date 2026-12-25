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
  const intro=by('sc-intro'),h=intro.querySelector('h1');if(h)h.textContent+=': '+o.name;
  const w=document.createTreeWalker(intro,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){const t=w.currentNode;t.data=t.data.replace(/Reading (?:and|&) Listening each have/g,o.name+' has').replace(/Reading (?:and|&) Listening/g,o.name);
   if(o.piece==='reading')t.data=t.data.replace(/(?: and|,) play a recording again/g,'')}
  const not=o.piece==='reading'?/microphone|speak aloud|headphones/i:/microphone|speak aloud/i;
  intro.querySelectorAll('.card').forEach(c=>{const li=[...c.querySelectorAll('li')],out=li.filter(x=>not.test(x.textContent));out.forEach(x=>x.remove());if(li.length&&out.length===li.length)c.remove()});
  by('cxNext').textContent=o.next?'Go on to '+o.next:'';
  const end=window.finish;window.finish=late=>{end(late);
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
