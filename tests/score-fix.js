/* THE SCORE RULE IN A PAID TEST (Ramy, 25 Dec 2026). The private shells keep the scoring they were packed with, so the
   shared rule (tests/score-estimate.js) is written into the page and the old lines are swapped for calls to it. test.html
   does it for a student, teacher.js for the report a teacher reads, so both print the same band.
   Every swap must find its text exactly once; if one does not, the shell is left as it was packed.
   The rule file is asked for twice before giving up. If it still does not come, or a swap misses after a repack, the
   test opens with the scoring it was packed with (the earlier rule) and the console says so; the check-shells script proves
   the swaps against all 30 tests before any change goes live.
   THE FEEDBACK UNDER AN ANSWER (26 Dec 2026) is a second, separate group: a Writing and Speaking test draws it with
   tests/coach.js. If its swaps miss, the test keeps the feedback box it was packed with, and the scores are not touched.
   FOR A TEACHER (26 Dec 2026) the names above the student's own work are a third group: "Your response" is the student's. */
window.cxScoreFix=(()=>{
function scoreFix(html,part,est){
 const swaps=part==='rl'?[
  ["const b = bandFor(sec.key, right, rows.length, r.stage);","const b = cxEst.forRows(sec, rows, r.stage, CX_VIEW);"],
  ["const overall = Math.round(per.reduce((a, p) => a + p.band, 0) / per.length * 2) / 2;","const overall = cxEst.average(per.map(p => p.band));"],
  ["band: overall, bands:","band: cxEst.partBand(per.map(p => p.band)), bands:"],
  [/\$\('scoreHero'\)\.innerHTML = per\.map\([\s\S]*?The real test may differ\.';/g,"$('scoreHero').innerHTML = cxEst.hero(per, overall, 0.5); $('estNote').innerHTML = cxEst.note(0.5);"],
  ["'ETS comparison: '","'About '"],
  ["<head>","<head><script>"+est+"<\/script>"]
 ]:part==='ws'?[
  ["bandTxt(r.band) + '</div>'","(r.text || bandTxt(r.band)) + '</div>'"],
  ["'ETS comparison: '","'About '"]
 ]:[];
 if(!swaps.length||(part==='rl'&&(!est||/<\/script/i.test(est))))return html;
 return swapAll(html,swaps);
}
function swapAll(html,swaps){
 let out=html;
 for(const [a,b] of swaps){
  const n=typeof a==='string'?out.split(a).length-1:(out.match(a)||[]).length;
  if(n!==1)return html;
  out=out.replace(a,()=>b);
 }
 return out;
}
function coachFix(html,part){
 const own=part==='ws'&&window.cxCoach?String(window.cxCoach):'';
 if(!own||/<\/script/i.test(own))return html;
 return swapAll(html,[
  ['showFix(m,work)','showFix(m,work,null,true)'],
  ['function showFix(mark,source,target){','function showFix(mark,source,target,written){ return cxCoach(mark,source,target,esc,written);'],
  ['<head>','<head><script>window.cxCoach='+own+'<\/script>']
 ]);
}
function teacherFix(html){
 return swapAll(html,[
  ["block('Your response',work)","block('Your student’s response',work)"],
  ["block('Your transcript',txt)","block('Your student’s transcript',txt)"],
  ["block('Your answer',bsSentence(b,words))","block('Your student’s answer',bsSentence(b,words))"]
 ]);
}
const estOnce=()=>fetch('tests/score-estimate.js?v=1').then(r=>r.ok?r.text():'').catch(()=>'');
const source=async()=>(await estOnce())||(await estOnce());
/* teacher: true only from teacher.js */
function fixed(html,part,est,teacher){const out=scoreFix(html,part,est);if(out===html&&(part==='rl'||part==='ws'))console.warn('Connect exams: the score estimate was not applied to this '+part+' test; it keeps the scoring it was packed with.');
 const drawn=coachFix(out,part);if(drawn===out&&part==='ws')console.warn('Connect exams: the feedback labels were not applied to this test; it keeps the ones it was packed with.');
 if(teacher!==true||part!=='ws')return drawn;
 const hers=teacherFix(drawn);if(hers===drawn)console.warn('Connect exams: the names above the student’s work were not changed for the teacher.');return hers}
return {source,fixed};
})();
