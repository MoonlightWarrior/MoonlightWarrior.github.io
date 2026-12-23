/* Finding posts while the reader types: every word must occur in the post, in its title, description, labels or text.
   Find.words(q,composing) -> one pattern per word. The last syllable may still be on its way: 하 also finds 학, 갑 also finds 가방, ㅅ finds every syllable that begins with it
   Find.look(post,words)   -> null, or {line} with the sentence of the text to show when a word is not in the title, description or labels
   Find.mark(text,words)   -> escaped html with the hits in <mark> */
const Find=(()=>{
  const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JONG=['','ㄱ','ㄲ','ㄱㅅ','ㄴ','ㄴㅈ','ㄴㅎ','ㄷ','ㄹ','ㄹㄱ','ㄹㅁ','ㄹㅂ','ㄹㅅ','ㄹㅌ','ㄹㅍ','ㄹㅎ','ㅁ','ㅂ','ㅂㅅ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  const chr=String.fromCharCode,quote=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),from=i=>`[${chr(0xAC00+i*588)}-${chr(0xAC00+i*588+587)}]`;
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let EDGE='(?<![A-Za-z])';try{new RegExp(EDGE)}catch(e){EDGE=''} // Safari before 16.4 cannot look back
  const letter=(ch,open)=>{
    const k=CHO.indexOf(ch);if(k>=0)return`(?:${ch}|${from(k)})`;
    const n=ch.charCodeAt(0)-0xAC00;if(!open||n<0||n>11171)return quote(ch);
    const f=n%28,o=n-f,v=(n%588-f)/28;if(!f)return`[${ch}-${chr(0xAC00+o+27+28*({8:3,13:3,18:1}[v]||0))}]`; // ㅗ may still grow into ㅘ, ㅜ into ㅝ
    const j=JONG[f],stay=JONG.indexOf(j.slice(0,-1)),next=CHO.indexOf(j.slice(-1));return`(?:${ch}|${chr(0xAC00+o+stay)}${from(next)})`};
  const words=(q,composing)=>{const w=q.normalize('NFC').trim().split(/\s+/).filter(Boolean);
    return w.map((t,i)=>{const c=[...t];const head=/^[a-z]{1,3}$/i.test(t)?EDGE:''; // PS is not looked for inside Roadmaps, nor RL inside world
      return new RegExp(head+c.map((ch,k)=>letter(ch,composing&&i===w.length-1&&k===c.length-1)).join(''),'i')})};
  const all=ws=>new RegExp(ws.map(r=>r.source).join('|'),'gi');
  const mark=(s,ws)=>{if(!ws||!ws.length)return esc(s);let h='',at=0;for(const m of s.matchAll(all(ws))){if(!m[0])continue;h+=esc(s.slice(at,m.index))+'<mark>'+esc(m[0])+'</mark>';at=m.index+m[0].length}return h+esc(s.slice(at))};
  // a sentence of the text: the one that holds most of the words that are not visible elsewhere in the row; a full sentence goes before a bare heading
  function line(text,ws,lead){
    let best='',top=0;
    for(const p of text.split('\n')){if(!ws.some(r=>r.test(p)))continue;for(const s of p.replace(/([.?!…)])\s+/g,'$1\n').split('\n')){const n=ws.filter(r=>r.test(s)).length+(s.length>11?.5:0);if(n>top){best=s;top=n}}if(top>ws.length)break}
    best=best.replace(/^[\s\/,|)]+/,'');
    const i=Math.min(...ws.map(r=>best.search(r)).filter(x=>x>=0));
    if(i>lead*1.6){let c=best.lastIndexOf(' ',i-lead*.6);if(c<i-lead*1.4)c=i-lead;best='… '+best.slice(c).trim()} // the hit stays in view on a short line
    return best}
  function look(p,ws,lead){
    const face=[p.title,p.description,...p.labels].join('\n'),rest=[];
    for(const r of ws){if(r.test(face))continue;if(!r.test(p.text))return null;rest.push(r)}
    return{line:rest.length?line(p.text,rest,lead):''}}
  return{words,look,mark,esc}})();
