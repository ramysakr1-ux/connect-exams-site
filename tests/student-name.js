/* THE STUDENT'S NAME IN A TEACHER'S REPORT (Ramy, 26 Dec 2026). Only teacher.html loads this file; the student's own pages
   never do. The name is put in on the screen, after the answers have come from the store, and goes nowhere else: not into a
   request, an address, the store or the marker. The front page promises that names are never given to outside services.
     first(name)       the first name to print, or '' for no name yet or an odd one: every word then stays as it was
     label(text,name)  one of the names above a part of the report ("Your student said"), with the student's name in it
     words(text,name)  one piece of feedback written for a teacher: "The student" becomes the name where it is this student
     record(rec,name)  a copy of a Writing and Speaking record with the names in its feedback for the teacher
     heads(doc,name)   the labels of a report that is already on the screen
   Everything here is plain text. The page escapes it as it draws it, and heads() writes text, never HTML. */
window.cxStudentName=(()=>{
const TITLE=/^(mr|mrs|ms|miss|mister|mx|dr|prof|sir|st|md|student|teacher|the|test)$/i;   /* "Md. Karim Rahman": Md is short for a name nobody is called by */
/* letters first, then letters, marks, numbers, - and '. Anything else is odd. One Latin letter is an initial, not a name */
function first(full){
 const n=String(full==null?'':full).trim().split(/\s+/)[0].replace(/\.$/,'');
 return n.length<=40&&/^\p{L}[\p{L}\p{M}\p{N}'’ʼ\u200c\u200d-]*$/u.test(n)&&!/^[a-z]$/i.test(n)&&!TITLE.test(n)?n:'';
}
const LABEL=/^Your student (said|wrote)$|^Your student’s (results|response|transcript|answer)$|^The student (matched the sentence)$/;
function label(text,name){
 const m=name&&LABEL.exec(String(text));
 return m?(m[2]?name+'’s '+m[2]:name+' '+(m[1]||m[3])):text;
}

/* WHICH "the student" IS THIS STUDENT. A mention is replaced only when the words around it are ones the marker uses about
   the student; when there is any doubt the sentence keeps its own words. Tried on real marked answers (26 Dec 2026). */
const any=s=>new RegExp('^(?:'+s.trim().split(/\s+/).join('|')+')$','i');
const VERB=any(`is was has had does did can cannot could should will would may might must needs
 gave got made took left kept said told went came began chose found felt knew thought wrote spoke read put set let cut lost built brought meant held led met ran saw sent showed spent stood taught understood used forgot fell grew heard paid won
 gives gets makes takes leaves keeps says tells goes comes begins starts chooses finds feels knows thinks writes speaks reads puts sets lets cuts loses builds brings means holds leads runs sees shows spends understands uses forgets hears
 adds agrees answers asks avoids changes closes compares completes connects covers describes develops does drops ends explains expresses fixes focuses follows handles includes introduces joins lacks links lists looks matches mentions misses mixes names offers opens organizes pauses pronounces provides relies repeats replies responds restates rushes seems skips sounds states stays stops stresses struggles suggests supports switches talks tends tries turns varies wants works`);
const ADVERB=/^(also|often|sometimes|always|never|already|still|just|then|not|almost|even|only|now|both|\w+ly)$/i,NOT_ADVERB=/^(weekly|monthly|daily|yearly|family|assembly|supply)$/i;
/* "the student union", "the student support office": the name of something else */
const THING=any(`housing union unions center centers centre service services loan loans body life id ids card cards council government newspaper magazine club clubs discount discounts dorm dorms dormitory residence residences hostel lounge portal office offices handbook fee fees visa visas account accounts association organization organizations group groups society adviser advisor advisors ambassador ambassadors worker workers teacher teachers population community affairs health activities cafeteria parking ticket tickets tutor tutors job jobs employment success desk hall library leader leaders representative representatives members newsletter
 history intern interns concert theater fair radio forum recital combo helper helpers volunteers workload landmarks`);
const PLACE=any('desk office offices center centers centre service services union team association portal lounge');
const OTHER=any('who whom whose that from next beside');   /* "the student who replied first": somebody else */
const ANOTHER=/(?<!\bas )\b(?:an?|another|one|other|fellow|second) (?:\w+ )?student\b(?!['’\w-])/i;   /* once another student is in the story, a later "the student" may be that one */
const NAMED=/^\s*(named|called)\s+[\p{Lu}\uE000]/u,IN_TEXT=/^\s*(interviewed|mentioned|described|pictured|quoted|shown|seen)\s+(in|by|on|above|below|earlier)\b/i;
const COACH=/(?:^|[,;:.] |\b(?:and|then|or) )(have|help|let|make|watch)$/i;
const ASK=/(?:^|[,;:.] |\b(?:and|then|or) )(ask|encourage|remind|tell|teach|show|give|push|invite|challenge|prompt|train|guide|advise|get|allow|offer)$/i;
const AFTER_ASK=any('to how what why when where which whether if that a an one two three four some more for not');
const SET_TO=/^(work|go|read|review|look|talk|discuss|try|choose|listen|write|plan|check|compare|build|practice|mark|say|repeat|do|make|share|use|record)\b.* (with|to|for)$/i;
/* somebody else may be meant: a story told, an answer to a classmate, "the professor and the student" */
const DOUBT=/\b(explain(s|ed|ing)?|describ(e|es|ed|ing)|tells?|told|says?|said|mention(s|ed)?|report(s|ed)?|claim(s|ed)?|stor(y|ies)|writes?|wrote)( [\w’']+){0,3}$|\b(respond|repl|agree|disagree|react|refer|answer)\w*( to| with)?$|\b(the|a|an|another|one|other|their) \w+ (and|or)$|\b(about|of|by|like|than|between|with)$/i;
const FRESH=/[,;:]( (and|but|so|yet|or|then))?( (have|help|let|ask|encourage|remind))?$/i;   /* a second mention in one sentence counts only where a new part of it begins */
const MENTION=/\b(?:[Tt]he|[Yy]our) student(['’]s)?(?![\w'’-])/g;
/* the words inside quotation marks are the student's or the test's: hidden from the search, one mark for each letter.
   A period before the last mark ("went.") still ends the sentence */
const QUOTED=/“[^”]*(?:”|$)|"[^"]*(?:"|$)|(^|[\s(])(?:'(?:[^']|'(?=\w))*'|‘(?:[^’]|’(?=\w))*’)(?=[\s.,;:!?)]|$)/g;
const hide=t=>t.replace(QUOTED,(q,lead)=>{lead=lead||'';const n=q.length-lead.length;return lead+(/[.!?]\S$/.test(q)&&n>1?'\uE000'.repeat(n-1)+'.':'\uE000'.repeat(n))});

/* 'this' student, 'thing', 'other' person, or 'doubt' */
function which(before,own,after,nth){
 if(nth&&ANOTHER.test(before))return 'doubt';
 const b=before.trimEnd(),[,gap,w1,w2]=/^(\s*)([\p{L}]+(?:['’]\p{L}+)?)?(?:\s+([\p{L}]+))?/u.exec(after),next=gap&&w1||'',end=!after.trim()||/^[.!?;:]/.test(after);
 if(THING.test(next)&&(!own||PLACE.test(next)||/^union$/i.test(next)))return 'thing';
 if(own)return DOUBT.test(b)&&!/\b(about|of|by|like|than|between|with)$/i.test(b)||(nth&&!FRESH.test(b))?'doubt':'this';
 if(next&&w2&&PLACE.test(w2)&&!/^(the|a|an|to|one|each|every)$/i.test(next)&&!VERB.test(next)&&!/ed$/.test(next))return 'thing';
 if(nth&&!FRESH.test(b)&&!OTHER.test(next)&&!NAMED.test(after)&&!IN_TEXT.test(after))return 'doubt';
 if(ASK.test(b)&&AFTER_ASK.test(next))return 'this';
 if(OTHER.test(next)||NAMED.test(after)||IN_TEXT.test(after))return 'other';
 if(COACH.test(b)&&/^[a-z]/.test(next)&&!/^(and|or|in|at|on|with|is|was)$/.test(next))return 'this';
 if(end)return SET_TO.test(b)||ASK.test(b)||COACH.test(b)?'this':'doubt';
 if(DOUBT.test(b))return 'doubt';
 if(/^, (however|though),/.test(after))return 'this';
 return VERB.test(next)||/^\w+n['’]t$/i.test(next)||/^\w{3,}ed$/i.test(next)&&!/^need$/i.test(next)||ADVERB.test(next)&&!NOT_ADVERB.test(next)?'this':'doubt';
}
const YOU=/\byou(r|rs|rself)?\b(?! student\b)/i;   /* written to the student, not about them */
function words(text,name){
 if(!name||typeof text!=='string')return text;
 const seen=hide(text);if(YOU.test(seen))return text;
 let out='',somebody=false;
 for(const m of seen.matchAll(/[\s\S]+?(?:[.!?]+(?=\s)|$)/g)){   /* one sentence at a time */
  const s=m[0].replace(/^\s+/,''),from=m.index+m[0].length-s.length,mine=text.slice(from,from+s.length);out+=text.slice(m.index,from);
  let n=0,part='',at=0,doubt=somebody;
  for(const x of s.matchAll(MENTION)){
   const kind=which(s.slice(0,x.index),!!x[1],s.slice(x.index+x[0].length),n);
   if(kind==='doubt')doubt=true;
   if(kind==='other')somebody=true;
   if(kind!=='this')continue;
   n++;part+=mine.slice(at,x.index)+name+(x[1]||'');at=x.index+x[0].length;
  }
  out+=doubt?mine:part+mine.slice(at);
  if(ANOTHER.test(s))somebody=true;
 }
 return out;
}
/* fix.t === 1 is the store's sign for feedback written to a teacher. The notes have no sign of their own: a set of notes
   that says "you" anywhere, outside quotation marks, was written to the student and stays whole. */
function record(rec,name){
 if(!name||!rec||!rec.marks)return rec;
 const fix=m=>m&&m.fix&&m.fix.t===1?{...m,fix:{...m.fix,why:words(m.fix.why,name),strategy:words(m.fix.strategy,name)}}:m;
 const marks=Object.fromEntries(Object.entries(rec.marks).map(([k,m])=>{
  if(!m||typeof m!=='object')return [k,m];
  const out={...fix(m)};
  if(Array.isArray(m.items))out.items=m.items.map(fix);
  if(Array.isArray(m.notes)&&!m.notes.some(t=>YOU.test(hide(String(t)))))out.notes=m.notes.map(t=>words(t,name));
  return [k,out]}));
 return {...rec,marks};
}
function heads(doc,name){
 if(name)doc.querySelectorAll('h1,.lab,.cx-coach>p>b:first-child').forEach(e=>{const t=e.textContent.trim(),to=label(t,name);if(to!==t)e.textContent=to});
}
return {first,label,words,record,heads};
})();
