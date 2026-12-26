/* THE FEEDBACK UNDER ONE ANSWER, Writing or Speaking (26 Dec 2026): the words that show the fault, what held the answer
   back, a better version, and what to do next. Drawn here for every screen: me.html calls it, and tests/score-fix.js writes
   this function's own text into a paid test as it opens. So it may use nothing but what it is given.
   written: the answer was typed, not spoken. target: the sentence of Listen and Repeat.
   fix.t === 1 is set by the store, for a teacher only, on feedback written for a teacher; without it the labels are the
   student's. An answer marked before 26 Dec 2026 has no fix.why, and that part is then left out. */
window.cxCoach=function(mark,source,target,esc,written){
 const f=mark&&mark.fix||{},text=String(source||'').replace(/\s+/g,' ').trim(),better=target||f.revision;
 if(!text||!better)return '';
 const teacher=f.t===1,bare=t=>t.toLowerCase().replace(/[^a-z0-9]/g,''),same=!!target&&bare(target)===bare(text);
 const part=(label,t)=>t?'<p><b>'+label+'</b><br>'+t+'</p>':'';
 const quote=!target&&f.excerpt&&text.includes(f.excerpt)?'“'+esc(f.excerpt)+'”':'';
 return '<div class="cx-coach">'
 +part(teacher?(written?'Your student wrote':'Your student said'):(written?'You wrote':'You said'),quote)
 +part('What held it back',same||!f.why?'':esc(f.why))
 +part(same?(teacher?'The student matched the sentence':'You matched the sentence')
  :target?(teacher?'The sentence to repeat':'Try repeating this')
  :teacher?'A stronger version':written?'Write it like this':'Say it like this',esc(better))
 +part(teacher?'To work on with them':'Try next time',f.strategy?esc(f.strategy):teacher?'':'Listen for the whole phrase. Repeat it once, keeping the short words in place.')
 +'</div>';
};
