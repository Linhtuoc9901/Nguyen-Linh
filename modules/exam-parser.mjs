function normalizeWordText(value){
 return String(value??'').normalize('NFC').replace(/[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g,' ').replace(/[\u200b\u200c\u200d\u2060\ufeff]/g,'').replace(/[\u2028\u2029]/g,'\n').replace(/\r\n?/g,'\n');
}
function splitFourChoices(value){
 const text=normalizeWordText(value);
 const markers=[...text.matchAll(/(?:\(([A-Da-d])\)|([A-Da-d])[ \t]*[.)．。:：、\uFF09])[ \t]*/g)];
 const candidates=[];
 for(let i=0;i<markers.length-3;i++){
  const group=markers.slice(i,i+4);
  if(group.map(m=>(m[1]||m[2]).toUpperCase()).join('')!=='ABCD')continue;
  // First marker must be at a plausible boundary. B–D may be joined by Word runs.
  const at=group[0].index;
  if(at>0&&!/[\s?;:。.!！？：]/u.test(text[at-1]))continue;
  const opts=group.map((m,j)=>text.slice(m.index+m[0].length,group[j+1]?.index??text.length).trim());
  if(opts.some(x=>!x))continue;
  if(group[3]!==markers.at(-1))continue;
  candidates.push({stem:text.slice(0,at).trim(),opts});
 }
 return candidates.length===1?candidates[0]:null;
}
function embeddedChoiceMarkers(value){
 const text=normalizeWordText(value);
 return /(?:^|\s)(?:\([A-D]\)|[A-D]\s*[.)．。:：、）])\s*\S/m.test(text);
}
function readPoint(value){
 const t=normalizeWordText(value).trim().replace(/^\(+|\)+$/g,'').trim();
 const m=t.match(/^(\d{1,3}(?:[.,]\d{1,4})?)\s*(?:điểm|đ\.?|d(?:iem)?|points?|pts?)?$/i);
 if(!m)return null;const n=Number(m[1].replace(',','.'));return Number.isFinite(n)&&n>0&&n<=100?n:null;
}
function stripQuestionPoint(value){
 let text=normalizeWordText(value).trim(),found=[];
 // Explicit score tags, including before the question text and after its final punctuation.
 const re=/\(\s*(?:điểm\s*[:：]?\s*)?(\d{1,3}(?:[.,]\d{1,4})?)\s*(?:điểm|đ\.?|d(?:iem)?|points?|pts?)\s*\)/gi;
 text=text.replace(re,(all,n)=>{const p=readPoint(n);if(p!==null)found.push(p);return ''});
 const prefix=text.match(/^\s*\(\s*(?:điểm\s*[:：]\s*)?(\d{1,3}[.,]\d{1,4})\s*\)\s*(?:[.:：–-]\s*)?(?=\S)/i);
 if(prefix){const p=readPoint(prefix[1]);if(p!==null){found.push(p);text=text.slice(prefix[0].length)}}
 const head=text.match(/^\s*(\d{1,3}(?:[.,]\d{1,4})?)\s*(?:điểm|đ\.?|points?|pts?)\s*(?:[.:：–-]|\s)\s*/i);
 if(head){const p=readPoint(head[1]);if(p!==null){found.push(p);text=text.slice(head[0].length)}}
 const tail=text.match(/(?:^|[ \t])(\d{1,3}(?:[.,]\d{1,4})?)\s*(?:điểm|đ\.?|points?|pts?)\s*[.]?\s*$/i);
 if(tail){const p=readPoint(tail[1]);if(p!==null){found.push(p);text=text.slice(0,tail.index)}}
 return {text:text.trim().replace(/^[.:：–-]\s*/,'').replace(/[ \t]{2,}/g,' '),points:[...new Set(found)]};
}
function parseRubricLine(value){
 const text=normalizeWordText(value).trim();
 let m=text.match(/^(.*?)\s*\t\s*(\d{1,3}(?:[.,]\d{1,4})?)\s*(?:điểm|đ\.?)?\s*$/i)
 ||text.match(/^(.*?)\s*[:–-]?\s*\(?\s*(\d{1,3}(?:[.,]\d{1,4})?)\s*(?:điểm|đ\.?|points?|pts?)\s*\)?\s*[.]?$/i)
 ||text.match(/^(.*?)\s*[:–-]\s*(\d{1,3}(?:[.,]\d{1,4})?)\s*$/);
 if(!m)return null;
 let label=m[1].trim().replace(/[\s:–-]+$/,'');let max=readPoint(m[2]);
 if(!label||max===null)return null;
 if(/^(?:tổng(?:\s+(?:số|cộng|điểm))*|điểm(?:\s+tối\s+đa)?|thang điểm|cộng|total)$/i.test(label))return {label,max,total:true};
 return {label,max,total:false};
}
function rubricDetails(lines){
 const criteria=[],totals=[],unscored=[];
 for(const line of lines.flatMap(x=>String(x).split('\n'))){const x=parseRubricLine(line);if(x){if(x.total)totals.push(x.max);else criteria.push({label:x.label,max:x.max})}else if(line.trim())unscored.push(line)}
 return {criteria,totals,unscored};
}
function normalizeScoreTables(blocks,keyOnly=false){
 const out=[];let cols=null,active=false,lastNum=null,lastSection='';
 const norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().trim();
 for(const b of blocks){
  if(!b.cells){cols=null;active=false;lastNum=null;out.push(b);continue}
  const cells=b.cells.map(c=>normalizeWordText(c).trim()),h=cells.map(norm);
  const si=h.findIndex(x=>/^(phan|muc)$/.test(x)),yi=h.findIndex(x=>/^(y|tieu muc)$/.test(x));const qi=h.findIndex(x=>/^(cau(?: hoi)?|stt|so cau)$/.test(x)),pi=h.findIndex(x=>/^(diem(?: so| toi da)?|thang diem|so diem)$/.test(x)),ai=h.findIndex(x=>/^(dap an(?: dung)?|tra loi)$/.test(x)),ci=h.findIndex(x=>/^(noi dung(?: dap an)?|huong dan cham|tieu chi(?: cham)?|yeu cau(?: can dat)?)$/.test(x));
  if(qi>=0&&pi>=0&&(ai>=0||ci>=0||keyOnly)){
   cols={qi,pi,ai,ci,si,yi};active=true;lastNum=null;lastSection='';out.push({text:'ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM',images:[]});continue
  }
  if(!active||!cols){out.push(b);continue}
  const partName=cols.si>=0?cells[cols.si]||'':'';if(partName&&partName!==lastSection){lastSection=partName;lastNum=null;if(examSection(partName))out.push({text:partName,images:[]});else out.push({text:'[Phần chưa xác định: '+partName+']',images:[]})}
  const cell=cells[cols.qi]||'',m=cell.match(/^(?:Câu\s*)?(\d+)\s*[.:)]?$/i),p=readPoint(cells[cols.pi]||''),ans=cols.ai>=0?cells[cols.ai]||'':'',detail=cols.ci>=0?cells[cols.ci]||'':'';
  if(m&&lastNum!==Number(m[1])){lastNum=Number(m[1]);out.push({text:'Câu '+lastNum+':',images:[]})}
  if(!lastNum){out.push(b);continue}
  if(/^[A-D]$/i.test(ans)){out.push({text:'Đáp án: '+ans.toUpperCase(),images:[]});if(p!==null)out.push({text:'Điểm: '+p,images:[]});if(detail)out.push({text:detail,images:[]});continue}
  const content=[cols.yi>=0?cells[cols.yi]:'',ans,detail].filter(Boolean).join(' – ');
  if(p!==null&&content){out.push({text:content.replace(/\n/g,' ')+' : '+p+' điểm',images:[]})}
  else if(p!==null&&m)out.push({text:'Điểm: '+p,images:[]});
  else if(content)out.push({text:content,images:[]});
 }
 return out;
}
function examSection(value){
 const n=normalizeWordText(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().trim();
 const m=n.match(/^(?:(?:phan|muc)\s+(?:(?:[ivxl]+|\d+)\s*[.:)\-–]?\s*)?|(?:[ivxl]+|\d+)\s*[.:)\-–]\s*)?(doc\s*[-–]?\s*hieu|viet|lam van|nghi luan xa hoi|nghi luan van hoc|tu luan|trac nghiem)(?=\s*(?:$|[:.(–-]|\d+\s*diem|phan|khach quan|tu chon|bat buoc))/);
 if(!m)return null;
 const rest=n.slice(m[0].length).trim();
 // A heading is short and contains no actual writing instruction.
 if(rest.length>110||/^(?:[:.–-]\s*)?(?:mot|bai|doan|hay|ve|trinh bay|phan tich|neu|tu|anh|chi|em)\b/.test(rest))return null;
 const name=m[1].replace(/\s*[-–]\s*/g,' ').replace(/\s+/g,' ');
 return {kind:name==='trac nghiem'?'mc':'text',id:name==='lam van'||name==='viet'||name.startsWith('nghi luan')?'writing':name.includes('doc')?'reading':name==='trac nghiem'?'mc':'essay',label:name};
}
function explicitQuestion(line){
 return line.match(/^(?:Câu(?:\s+hỏi)?\s*|Question\s*|Bài\s+|Yêu\s+cầu\s+)(\d{1,3})\s*(?:(?=[(])|[.:：)–—\-]|\t|\s+(?=\S)|$)\s*(.*)$/i);
}
function looksLikePrompt(text){
 const n=normalizeWordText(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().trim().replace(/^\(?\s*\d+(?:[.,]\d+)?\s*(?:diem|d)\s*\)?\s*[.:–-]?\s*/,'');
 return /^(?:hay\b|anh\s*[/\\]\s*chi\b|anh\s*\(chi\)|em\b|viet\b|neu\b|chi ra\b|xac dinh\b|phan tich\b|trinh bay\b|giai thich\b|ly giai\b|li giai\b|nhan xet\b|theo\b|tu\b|vi sao\b|tai sao\b|thong diep\b|hieu nhu the nao\b|doc\b|cho biet\b|chon\b|tim\b|rut ra\b|so sanh\b|lam ro\b|chung minh\b|van ban\b|cau tho\b|hinh anh\b)/.test(n)||/[?？]\s*$/.test(n);
}
function parseBlocks(blocks,keyOnly=false){
 const norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
 const pointRE=/\(?\s*(\d+(?:[.,]\d+)?)\s*(?:điểm|đ)\s*\)?\s*$/i;
 const number=x=>Number(String(x).replace(',','.'));
 const lines=[];
 for(const b of normalizeScoreTables(blocks,keyOnly)){
  const raw=normalizeWordText(b.text);
  const parts=raw.split('\n').flatMap(t=>{
   // Split compressed question paragraphs only when they already begin with an explicit question.
   // Do not split ordinary prose containing references to another question.
   if(!explicitQuestion(t.trim()))return [t];
   return t.split(/(?<=\S)[ \t]+(?=(?:Câu|Question)\s*\d+\s*[.:：)–—\-]\s*(?:\(|Hãy\b|Nêu\b|Viết\b|Xác định\b|Chỉ ra\b|Trình bày\b|Phân tích\b|Giải thích\b|Theo\b|Từ\b|Anh\b|Em\b|Chọn\b))/i)
  });
  parts.forEach((text,j)=>lines.push({text,images:j===parts.length-1?(b.images||[]):[]}));
 }
 let qs=[],q=null,section='',part=keyOnly?'key':'body',intro=[],warnings=[],lastOpt=-1;const original=new Map();let sectionGroup=null;const groups=[];let globalEach=null;let sectionId='',sectionKey='',sectionTitle='',sharedPassage='',sharedImages=[],sectionNumbering='',sectionLast=0,ended=false,looseImages=[],sectionCounts={},groupsKey=0;
 function finishLooseSection(){
  if(!keyOnly&&part==='body'&&sectionId==='writing'&&sectionGroup&&!sectionGroup.items.length&&(intro.length||looseImages.length)){
   const raw=intro.join('\n').trim();
   if(raw){const x=make(1,raw);x.originalQuestionLabel='Yêu cầu không đánh số';x.images.push(...looseImages);sectionGroup.items.push(x);qs.push(x);warnings.push('Phần Viết/Làm văn không đánh số: giữ nguyên toàn bộ yêu cầu thành một câu. Kiểm tra nếu đề có nhiều yêu cầu riêng.')}
  }else if(!keyOnly&&part==='body'&&intro.length&&sectionGroup&&!sectionGroup.items.length){
   warnings.push('Có phần chưa nhận diện được câu hỏi: '+intro.join(' ').slice(0,120)+'. Xem văn bản gốc và thêm câu nếu cần.')
  }
  intro=[];looseImages=[]
 }
 function setPoint(q,p,source){if(!q||p===null||!Number.isFinite(Number(p))||Number(p)<=0)return;const v=Number(p);if(q.points&&Math.abs(Number(q.points)-v)>0.000001){warnings.push('Câu '+q.num+' có hai mức điểm ('+q.points+' và '+v+'); cần đối chiếu.');q.pointConflict=true;return}q.points=String(v);q.pointSource=source}
 const make=(num,text)=>({num,section,sectionId,sectionKey,sectionTitle,originalQuestionLabel:'Câu '+num,type:section==='mc'?'mc':'text',text,passage:'',opts:['','','',''],correct:'',points:'',pointSource:'',guide:[],rubric:[],images:[]});
 const findKey=num=>{let matches=qs.filter(x=>x.num===num&&(!sectionKey||x.sectionKey===sectionKey));if(!matches.length&&!sectionKey)matches=qs.filter(x=>x.num===num);if(!matches.length&&keyOnly){const x=make(num,'');qs.push(x);return x}if(matches.length===1)return matches[0];warnings.push('Không ghép chắc chắn đáp án câu '+num);return null};
 function content(line,forceStem=false){
  if(!original.has(q))original.set(q,[]);original.get(q).push(line);
  if(q.section==='text'&&q.sectionId!=='reading'){q.text+=(q.text?'\n':'')+line;return}
  const full=q.sectionId==='reading'&&!/(?:^|\s)A\s*[.)：:．。、）]/.test(line)?null:splitFourChoices(line);
  if(full&&q.opts.every(v=>!v)){if(full.stem)q.text+=(q.text?'\n':'')+full.stem;q.opts=full.opts;q.type='mc';lastOpt=3;return}
  const marks=[...line.matchAll(/(?:^|[ \t])(?:\(([A-Da-d])\)|([A-Da-d])\s*[.)：:．。、）])\s*/g)].map(m=>Object.assign(m,{letter:(m[1]||m[2]).toUpperCase()}));
  const usable=(q.sectionId!=='reading'||marks.every(m=>/^[A-D]$/.test(m[1]||m[2])))&&(marks.length>=2||marks.length===1&&(marks[0].index===0||lastOpt>=0||section==='mc'||forceStem));
  if(usable){
   let prefix=line.slice(0,marks[0].index).trim();if(prefix){if(lastOpt>=0&&!forceStem)q.opts[lastOpt]+='\n'+prefix;else q.text+=(q.text?'\n':'')+prefix}
   for(let j=0;j<marks.length;j++){let m=marks[j],idx=m.letter.charCodeAt(0)-65,v=line.slice(m.index+m[0].length,marks[j+1]?.index??line.length).trim();if(q.opts[idx]){warnings.push('Câu '+q.num+' có phương án '+m.letter+' lặp; hãy đối chiếu.');q.opts[idx]+='\n'+v}else q.opts[idx]=v;lastOpt=idx}
   q.type='mc';
  }else if(lastOpt>=0&&!forceStem){q.opts[lastOpt]+=(q.opts[lastOpt]?'\n':'')+line}
  else q.text+=(q.text?'\n':'')+line;
 }
 for(let bi=0;bi<lines.length;bi++){
  const b=lines[bi],line=b.text.trim(),n=norm(line);
  if(!line){if(b.images.length){if(q&&!keyOnly&&part==='body'&&!ended)q.images.push(...b.images);else if(!keyOnly&&part==='body'&&!ended)looseImages.push(...b.images);else warnings.push('Ảnh ngoài câu hỏi cần đối chiếu.')}continue}
  if(/^[\s\-–—_*]*(?:het|end|ket thuc de(?: thi)?)[\s\-–—_*.]*$/.test(n)&&part==='body'){finishLooseSection();ended=true;q=null;lastOpt=-1;continue}
  if(/^(?:[-–]\s*)?(?:dap an(?: va huong dan cham)?|bang dap an|dap an trac nghiem)\s*[:.]?$/.test(n)){finishLooseSection();ended=false;part='key';q=null;section='';sectionId='';sectionKey='';sectionTitle='';sectionCounts={};sectionNumbering='';sectionLast=0;lastOpt=-1;continue}
  if(/^(?:[-–]\s*)?(?:huong dan cham|barem(?: diem)?|thang diem)\s*[:.]?$/.test(n)){
   const next=lines.slice(bi+1).find(x=>x.text.trim());
   if(!q||explicitQuestion(next?.text||'')){finishLooseSection();ended=false;part='key';q=null;section='';sectionId='';sectionKey='';sectionTitle='';sectionCounts={};sectionNumbering='';sectionLast=0}else part='rubric';continue
  }
  if(ended&&part==='body')continue;
  const heading=examSection(line);
  if(heading){
   // Headings identify distinct reading/writing parts even when numbering restarts at 1.
   finishLooseSection();section=heading.kind;sectionId=heading.id;sectionKey=sectionId+'-'+(sectionCounts[sectionId]=(sectionCounts[sectionId]||0)+1);sectionTitle=line;q=null;lastOpt=-1;sectionNumbering='';sectionLast=0;sharedPassage='';sharedImages=[];
   if(!keyOnly&&part!=='key'){part='body';const tag=stripQuestionPoint(line);sectionGroup={id:sectionKey,kind:sectionId,title:sectionTitle,items:[],total:tag.points.length===1?tag.points[0]:null,each:null};groups.push(sectionGroup)}
   continue
  }
  if(part==='key'&&/^\s*(?:\d+\s*[.\-:)\t ]\s*[A-D]\s*[;,\t ]*)+$/i.test(line)){
   for(const m of line.matchAll(/(\d+)\s*[.\-:)\t ]\s*([A-D])/gi)){const k=findKey(Number(m[1]));if(k)k.correct=m[2].toUpperCase()}continue
  }
  if(part==='key'&&/^(?:cau|stt)\s+\d+(?:\s+\d+)+$/.test(n)){
   const ids=line.match(/\d+/g).map(Number);let consumed=0;
   for(let j=1;j<=2;j++){const row=lines[bi+j]?.text.trim()||'';const scoreRow=row.match(/^(?:Điểm(?: số| tối đa)?|Thang điểm)\s*[:：]?\s+(.+)$/i);const answerRow=row.match(/^(?:Đáp án|Answer)\s*[:：]?\s+(.+)$/i);
    if(scoreRow){const vals=scoreRow[1].split(/[\t; ]+/).filter(Boolean).map(readPoint);if(vals.length!==ids.length||vals.some(v=>v===null))break;ids.forEach((id,k)=>{const q=findKey(id);if(q)setPoint(q,vals[k],'Bảng điểm theo số câu')});consumed++}
    else if(answerRow){const vals=answerRow[1].split(/[\t;, ]+/).filter(Boolean);if(vals.length!==ids.length||!vals.every(v=>/^[A-D]$/i.test(v)))break;ids.forEach((id,k)=>{const q=findKey(id);if(q)q.correct=vals[k].toUpperCase()});consumed++}
    else break;
   }
   if(consumed){bi+=consumed;continue}
  }
  if(part==='key'&&/^(?:cau|stt)\s+\d+(?:\s+\d+)+$/.test(n)){
   const ids=line.match(/\d+/g).map(Number),next=lines[bi+1]?.text.trim()||'',a=next.replace(/^(?:Đáp án|Answer)\s*[:：]?\s*/i,'').split(/[\s,;]+/);
   if(a.length===ids.length&&a.every(x=>/^[A-D]$/i.test(x))){ids.forEach((id,j)=>{const k=findKey(id);if(k)k.correct=a[j].toUpperCase()});bi++;continue}
  }
  const each=line.match(/^(?:mỗi\s+câu(?:\s+(?:trả lời|trắc nghiệm|đúng))*|mỗi\s+đáp\s+án\s+đúng)[^\d]{0,40}(\d+(?:[.,]\d+)?)\s*(?:điểm|đ)/i);if(each&&!keyOnly&&part==='body'){if(sectionGroup)sectionGroup.each=readPoint(each[1]);else globalEach=readPoint(each[1]);continue}
  // New passage instructions delimit a new source within the same reading section.
  if(!keyOnly&&part==='body'&&q&&sectionId==='reading'&&/^doc\s+(?:van ban|ngu lieu|doan trich|bai tho)\s+(?:sau\b|so\s+\d+\b|\d+\b|thu\s+(?:hai|ba|tu)\b)/.test(n)&&!explicitQuestion(line)){
   q=null;lastOpt=-1;sharedPassage='';sharedImages=[];intro=[line];looseImages=[...b.images];continue
  }
  const explicit=explicitQuestion(line);
  const bare=line.match(/^(\d{1,3})[.)\t]\s+(.+)$/);
  // Numbered sub-points within a named question or guide are not separate questions.
  // Bare numbering is accepted when a new section starts, or continues an established numbered-question list.
  let m=explicit;
  if(!m&&bare&&part!=='guide'&&part!=='rubric'){
   const num=Number(bare[1]),body=bare[2],plausible=looksLikePrompt(body)||stripQuestionPoint(body).points.length>0;
   if(part==='key'||keyOnly){
    if(sectionNumbering!=='explicit'&&(!q||num===sectionLast+1)&&(plausible||/^[A-D](?:[.)])?$/.test(body)||keyOnly&&!q))m=bare;
   }else if(sectionNumbering!=='explicit'&&((!q&&num===1&&plausible)||(sectionNumbering==='bare'&&num===sectionLast+1&&plausible)))m=bare;
  }
  if(!m&&!keyOnly&&part==='body'&&sectionId==='writing'){
   const action=looksLikePrompt(line)||/(?:^|[,;:.]\s*)\s*(?:hãy\s+)?(?:viết\s+(?:một\s+)?(?:bài|đoạn)\s+văn|trình\s+bày\s+suy\s+nghĩ|phân\s+tích\s+(?:hình\s+ảnh|nhân\s+vật|bài\s+thơ|đoạn\s+trích))/iu.test(line);
   const tag=stripQuestionPoint(line);
   if(!q&&action)m=['',String(sectionLast+1),line];
   else if(q&&sectionNumbering==='implicit'&&tag.points.length===1&&action&&!/^\s*[a-d][.)]/i.test(line)){m=['',String(sectionLast+1),line];warnings.push('Phần Viết có yêu cầu không đánh số nhưng có điểm riêng; kiểm tra cách tách câu.')}
  }
  if(m){
   const num=Number(m[1]),body=m[2].trim();sectionNumbering=explicit?'explicit':sectionNumbering||(bare&&m===bare?'bare':'implicit');sectionLast=num;lastOpt=-1;const tag=stripQuestionPoint(body);
   if(part==='key'||keyOnly){q=findKey(num);part='key';if(!q)continue;if(tag.points.length===1)setPoint(q,tag.points[0],'Đáp án / barem');if(tag.points.length>1){q.pointConflict=true;warnings.push('Câu '+num+' có nhiều mức điểm trong tiêu đề đáp án.')}let k=tag.text.match(/^(?:Đáp án\s*[:：]?\s*)?\(?([A-D])\)?[.)]?(?:\s*[,;–-]?\s*(\d+(?:[.,]\d+)?)\s*(?:điểm|đ)?)?$/i);if(k){q.correct=k[1].toUpperCase();if(k[2])setPoint(q,number(k[2]),'Đáp án / barem')}else if(tag.text){if(!tag.points.length&&readPoint(tag.text)!==null&&/^\s*\d+(?:[.,]\d+)?\s*(?:điểm|đ)\s*$/i.test(tag.text))setPoint(q,readPoint(tag.text),'Đáp án / barem');else q.rubric.push(tag.text+(tag.points.length===1?' ('+tag.points[0]+' điểm)':''))}continue}
   q=make(num,'');q.originalQuestionLabel=explicit?(line.match(/^(?:Câu(?:\s+hỏi)?|Question|Bài|Yêu\s+cầu)\s*\d+/i)?.[0]||'Câu '+num):bare&&m===bare?String(num):'Yêu cầu '+num;let stem=tag.text;if(tag.points.length===1)setPoint(q,tag.points[0],'Điểm ghi trong đề');if(tag.points.length>1){q.pointConflict=true;warnings.push('Câu '+num+' có nhiều mức điểm trong nội dung; cần kiểm tra.')}if(sectionGroup)sectionGroup.items.push(q);
   if(intro.length){sharedPassage=intro.join('\n');intro=[]}if(sharedPassage)q.passage=sharedPassage;if(looseImages.length){sharedImages=looseImages.slice();looseImages=[]}q.images.push(...sharedImages);qs.push(q);part='body';if(stem)content(stem,true);q.images.push(...b.images);continue
  }
  if(!q){if(!keyOnly&&part==='body'){intro.push(line);looseImages.push(...b.images)}else if(part==='key')warnings.push('Nội dung đáp án chưa gắn câu: '+line.slice(0,100));continue}
  if(/^(?:khung(?: dan y| huong dan| goi y)?|dan y|goi y(?: lam bai)?|huong dan lam bai)(?:\s*[:.]|$)/i.test(n)){part='guide';const v=line.replace(/^[^:：]+[:：]\s*/,'');if(v!==line&&v.trim())q.guide.push(v);continue}
  if(/^(?:huong dan cham|barem(?: diem)?|tieu chi cham)(?:\s*[:.]|$)/.test(n)){part='rubric';const v=line.replace(/^[^:：]+[:：]\s*/,'');if(v!==line&&v.trim())q.rubric.push(v);continue}
  const k=line.match(/^Đáp án(?: đúng)?\s*(?::|：|\blà\b)\s*(.*)$/i)||line.match(/^Đáp án(?: đúng)?\s+([A-D](?:[.)])?(?:\s*\(.*\))?)\s*$/i);
  if(k){const tag=stripQuestionPoint(k[1]);const v=tag.text.trim().replace(/^\(?([A-D])\)?[.)]?$/i,'$1');if(/^[A-D]$/i.test(v)){q.correct=v.toUpperCase();if(tag.points.length===1)setPoint(q,tag.points[0],'Điểm ghi cùng đáp án')}else if(k[1].trim())q.rubric.push(k[1].trim());lastOpt=-1;continue}
  const p=line.match(/^(?:Điểm(?:\s+tối đa|\s+số|\s+câu)?|Thang điểm|Tổng điểm)\s*[:：]?\s*(\d+(?:[.,]\d+)?)\s*(?:điểm|đ)?\s*$/i);if(p){setPoint(q,readPoint(p[1]),part==='body'?'Điểm ghi trong đề':'Đáp án / barem');continue}
  if(part==='body'&&/^\(?\s*\d+(?:[.,]\d+)?\s*(?:điểm|đ)\s*\)?\s*[.]?$/i.test(line)){setPoint(q,readPoint(line.replace(/\.$/,'')),'Điểm ghi trong đề');continue}
  if(part==='guide'){q.guide.push(line);continue}
  if(part==='rubric'||part==='key'){if(/^[A-D]$/i.test(line))q.correct=line.toUpperCase();else q.rubric.push(line);continue}
  content(line);q.images.push(...b.images);
 }
 finishLooseSection();
 for(const x of qs){
  if(!keyOnly){
   // Recover choices split across runs, paragraphs, or cells without touching answer keys.
   if((x.section!=='text'||x.sectionId==='reading')&&x.opts.some(v=>!v)&&x.opts.some(Boolean)){
    const candidate=splitFourChoices([x.text,...x.opts.map((v,j)=>v?String.fromCharCode(65+j)+'. '+v:'')].filter(Boolean).join('\n'));
    if(candidate){x.text=candidate.stem;x.opts=candidate.opts;x.type='mc'}
   }
   if(x.section==='text'&&x.sectionId!=='reading'||(x.section!=='mc'&&!x.opts.every(v=>v.trim()))){
    if(x.section!=='text'&&x.opts.some(Boolean))warnings.push('Câu '+x.num+' không có đủ bốn phương án; tạm nhận diện tự luận. Kiểm tra loại câu trước khi giao.');
    x.text=(original.get(x)||[x.text]).join('\n');x.opts=['','','',''];x.type='text';
   }
   if(x.type==='mc'||x.opts.some(Boolean)){
    if(embeddedChoiceMarkers(x.text)||x.opts.some(embeddedChoiceMarkers))warnings.push('Câu '+x.num+' có thể còn phương án dính trong nội dung. Kiểm tra hoặc dùng nút Tách A–D.');
   }
  }
  if((x.section!=='text'||x.sectionId==='reading')&&x.opts.some(Boolean))x.type='mc';if(x.type==='mc'&&x.opts.some(v=>!v)&&!keyOnly)warnings.push('Câu '+x.num+' thiếu phương án; kiểm tra bản gốc.');if(x.rubric.length){const d=rubricDetails(x.rubric);const total=[...new Set(d.totals)];if(total.length===1)setPoint(x,total[0],'Tổng điểm barem');if(total.length>1){x.pointConflict=true;warnings.push('Câu '+x.num+' có nhiều tổng điểm trong barem.')}if(d.criteria.length&&!d.unscored.length){const sum=Math.round(d.criteria.reduce((n,c)=>n+c.max,0)*10000)/10000;setPoint(x,sum,'Cộng tiêu chí barem')}else if(d.criteria.length&&!x.points)warnings.push('Câu '+x.num+' có barem chưa đủ điểm; không tự cộng thiếu.')}
 }
 for(const g of groups){
  if(g.each!==null){for(const x of g.items)setPoint(x,g.each,'Điểm mỗi câu ghi trong đề')}
  if(g.total!==null&&g.items.length===1)setPoint(g.items[0],g.total,'Điểm của phần chỉ có một câu');
  if(g.total!==null&&g.items.length>1){const missing=g.items.filter(x=>!x.points&&!x.pointConflict),known=g.items.reduce((n,x)=>n+Number(x.points||0),0);if(!missing.length&&Math.abs(known-g.total)>0.00001)warnings.push('Tổng điểm các câu không khớp điểm của phần: '+known+' / '+g.total);else if(missing.length>0)warnings.push('Phần có tổng '+g.total+' điểm nhưng chưa rõ phân bổ '+missing.length+' câu.')}
 }
 if(globalEach!==null)for(const x of qs)if(x.type==='mc')setPoint(x,globalEach,'Điểm mỗi câu ghi trong đề');
 return {qs,warnings,sections:groups.map(g=>({id:g.id,kind:g.kind,title:g.title,declaredTotal:g.total,questionCount:g.items.length}))};
}

function fold(value){return normalizeWordText(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().trim()}
function detectUnsupported(blocks){
 const lines=blocks.flatMap(b=>String(b.text||'').split('\n')).map(fold);
 const errors=[];
 const codes=new Set(lines.flatMap(line=>[...line.matchAll(/^(?:ma de|de so)\s*[:.]?\s*([a-z0-9-]+)/g)].map(m=>m[1])));
 if(codes.size>1)errors.push('Có nhiều mã đề. Tách thành từng tài liệu trước khi giao.');
 if(lines.some(l=>/^(?:phan\s+[ivxl\d]+[.:\s]+)?(?:ma tran|ban dac ta)(?:\s|$)/.test(l)))errors.push('Có ma trận/bản đặc tả. Tách phần đề thi và hướng dẫn chấm trước khi nhập.');
 if(lines.some(l=>/\b(?:chon mot trong hai|chon mot trong cac|chon 1 trong|chi lam mot trong|cau tu chon|hoac chon de)\b/.test(l)))errors.push('Đề tự chọn chưa có cơ chế tính điểm theo phương án. Tách thành từng đề độc lập.');
 if(lines.some(l=>/^(?:phan\s+[ivxl\d]+[.:\s]+)?(?:trac nghiem\s+)?(?:dung\s*[/–-]\s*sai|dung sai|nhieu dap an|chon nhieu dap an)\b/.test(l)||/\bchon (?:tat ca|nhieu) (?:dap an|phuong an)\b/.test(l)))errors.push('Dạng đúng/sai hoặc nhiều đáp án chưa có bộ chấm tương ứng; không tự chuyển sang trắc nghiệm một đáp án.');
 return errors;
}
function parseExam(blocks,keyOnly=false){
 const result=parseBlocks(blocks,keyOnly),blockers=detectUnsupported(blocks),ids=new Set(),passageIds=new Map();
 for(const [i,q] of result.qs.entries()){
  q.sectionKey=q.sectionKey||'other-1';q.originalQuestionLabel=q.originalQuestionLabel||'Câu '+q.num;
  q.questionId='P-'+q.sectionKey+'-Q'+(i+1);
  if(ids.has(q.questionId))throw Error('Trùng ID nội bộ');ids.add(q.questionId);
  if(q.passage){if(!passageIds.has(q.passage))passageIds.set(q.passage,'N'+(passageIds.size+1));q.passageId=passageIds.get(q.passage)}else q.passageId=null;
  q.questionType=q.type==='mc'?'single-choice':q.sectionId==='reading'?'reading-response':'written-response';
  q.subQuestions=q.type==='text'?q.text.split('\n').map(l=>l.match(/^\s*(?:[a-z]\)|[a-z]\.|ý\s+[a-z]\s*[:.]|\d+[a-z]\s*[.)])\s*(.+)/i)).filter(Boolean).map((m,j)=>({id:q.questionId+'-Y'+(j+1),text:m[0].trim()})):[];
  q.reviewStatus='needs-review';
 }
 if(!keyOnly&&!result.qs.length)result.warnings.push('Chưa tìm thấy câu hỏi chắc chắn. Đối chiếu văn bản nguồn và thêm thủ công.');
 return {...result,blockers,passages:[...passageIds].map(([text,id])=>({id,text}))};
}
function matchAnswerKeys(items,keys){
 const warnings=[],used=new Set();
 for(const k of keys){
  let candidates=items.filter(q=>q.num===k.num&&(!k.sectionId||q.sectionKey===k.sectionKey));
  if(candidates.length!==1||used.has(candidates[0]?.questionId)){warnings.push('Không ghép chắc chắn đáp án '+(k.sectionTitle||'')+' câu '+k.num);continue}
  const q=candidates[0];used.add(q.questionId);
  if(k.correct){if(q.type==='mc'){if(q.correct&&q.correct!==k.correct){warnings.push('Đáp án mâu thuẫn tại '+q.originalQuestionLabel);q.correct=''}else q.correct=k.correct}else warnings.push('Đáp án chữ cái không phù hợp câu tự luận '+q.originalQuestionLabel)}
  if(k.points){if(q.points&&Math.abs(Number(q.points)-Number(k.points))>0.000001){q.pointConflict=true;warnings.push('Điểm đề và barem khác nhau tại '+q.originalQuestionLabel)}else{q.points=k.points;q.pointSource=k.pointSource||'Barem riêng'}}
  if(k.pointConflict)q.pointConflict=true;
  if(k.rubric.length){if(q.rubric.length&&q.rubric.join('\n')!==k.rubric.join('\n'))warnings.push('Có hai bản barem tại '+q.originalQuestionLabel+'; giữ bản trong đề, đối chiếu file đáp án gốc.');else q.rubric=k.rubric.slice()}
  if(k.guide.length)warnings.push('Khung trong file đáp án không tự công khai: '+q.originalQuestionLabel);
 }
 return warnings
}
function validateExam(questions,sections=[]){
 const issues=[],ids=new Set();
 const add=(severity,message,index=null)=>issues.push({severity,message,index});
 for(const [i,q] of questions.entries()){
  if(!q.questionId||ids.has(q.questionId))add('error','Thiếu hoặc trùng ID câu hỏi',i);ids.add(q.questionId);
  if(!String(q.text||'').trim())add('error','Thiếu nội dung',i);
  const p=readPoint(q.points);
  if(p===null)add('error','Điểm câu chưa hợp lệ',i);
  if(q.type==='mc'){
   if(!Array.isArray(q.opts)||q.opts.length!==4||q.opts.some(x=>!String(x||'').trim()))add('error','Thiếu phương án A–D',i);
   if(!/^[A-D]$/.test(q.correct||''))add('error','Thiếu đáp án trắc nghiệm',i);
  }else if(q.type!=='text')add('error','Dạng câu chưa hỗ trợ',i);
  if(q.pointConflict)add('warning','Điểm có mâu thuẫn; giáo viên cần xác nhận',i);
  const d=rubricDetails(q.rubric||[]);
  if(p!==null&&d.criteria.some(c=>c.max>p))add('error','Tiêu chí vượt điểm câu',i);
  if(d.criteria.length&&p!==null&&!d.unscored.length&&Math.abs(d.criteria.reduce((n,c)=>n+c.max,0)-p)>0.0001)add('warning','Tổng tiêu chí khác điểm câu; đối chiếu barem',i);
  if(d.criteria.some((c,j)=>d.criteria.slice(0,j).some(b=>b.label===c.label&&b.max===c.max)))add('warning','Có tiêu chí barem lặp',i);
 }
 for(const section of sections){const qs=questions.filter(q=>q.sectionKey===section.id);if(section.declaredTotal!=null&&qs.every(q=>readPoint(q.points)!==null)&&Math.abs(qs.reduce((n,q)=>n+Number(String(q.points).replace(',','.')),0)-section.declaredTotal)>0.0001)add('error','Tổng điểm không khớp phần '+section.title)}
 return issues
}
export {normalizeWordText,splitFourChoices,embeddedChoiceMarkers,readPoint,stripQuestionPoint,parseRubricLine,rubricDetails,parseBlocks,parseExam,matchAnswerKeys,validateExam,detectUnsupported};
