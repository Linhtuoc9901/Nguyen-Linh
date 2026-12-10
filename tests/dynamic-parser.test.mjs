import {parseExam,matchAnswerKeys,validateExam} from '../modules/exam-parser.mjs';
const blocks=x=>x.map(t=>typeof t==='string'?{text:t,images:[]}:t);
const run=x=>parseExam(blocks(x));
const mk=(n,m)=>["I. ĐỌC HIỂU ("+n+" điểm)","Đọc văn bản sau:","Ngữ liệu thử.",...Array.from({length:n},(_,i)=>"Câu "+(i+1)+" (1 điểm). Nêu ý nghĩa."),"II. VIẾT ("+m*2+" điểm)",...Array.from({length:m},(_,i)=>"Câu "+(i+1)+" (2 điểm). Viết đoạn văn.")];
const table=x=>x.map(cells=>({cells,text:cells.join('\t')}));
const tests=[
["01 5+2",()=>run(mk(5,2)).qs.length===7],["02 5+1",()=>run(mk(5,1)).qs.length===6],["03 4+2",()=>run(mk(4,2)).qs.length===6],["04 6+1",()=>run(mk(6,1)).qs.length===7],
["05 mixed",()=>{const o=run(["I. TRẮC NGHIỆM (1 điểm)","Câu 1. Chọn A. Một B. Hai C. Ba D. Bốn","Đáp án: B","II. TỰ LUẬN (2 điểm)","Câu 1. Viết"]);return o.qs.length===2&&o.qs[0].correct==="B"&&o.qs[1].type==="text"}],
["06 social essay",()=>run(["NGHỊ LUẬN XÃ HỘI (10 điểm)","Suy nghĩ của anh/chị về lòng nhân ái."]).qs[0]?.points==="10"],
["07 literary essay",()=>run(["NGHỊ LUẬN VĂN HỌC (20 điểm)","Qua hai tác phẩm, hãy phân tích hình tượng người phụ nữ."]).qs[0]?.points==="20"],
["08 1a 1b 1c",()=>{const o=run(["I. TỰ LUẬN (3 điểm)","Câu 1. Phân tích.","1a. Ý A","1b. Ý B","1c. Ý C"]);return o.qs.length===1&&o.qs[0].subQuestions.length===3}],
["09 multiple passages",()=>{const o=run(["I. ĐỌC HIỂU (2 điểm)","Đọc văn bản số 1","Nguồn A","Câu 1 (1 điểm). Nêu ý.","Đọc văn bản số 2","Nguồn B","Câu 2 (1 điểm). Nêu ý."]);return o.qs[0].passage.includes("Nguồn A")&&o.qs[1].passage.includes("Nguồn B")&&!o.qs[1].passage.includes("Nguồn A")}],
["10 fractions",()=>run(["I. ĐỌC HIỂU (1 điểm)","Câu 1 (0,25 điểm). Nêu ý.","Câu 2 (0,75 điểm). Nêu ý."]).qs.map(q=>q.points).join()==="0.25,0.75"],
["11 scale 20",()=>run(["I. ĐỌC HIỂU (8 điểm)","Câu 1. Nêu ý.","II. VIẾT (12 điểm)","Hãy viết bài."]).qs.map(q=>q.points).join()==="8,12"],
["12 separate key",()=>{const a=run(["I. ĐỌC HIỂU (1 điểm)","Câu 1. Nêu ý.","II. VIẾT (2 điểm)","Câu 1. Viết."]),k=parseExam(blocks(["I. ĐỌC HIỂU","Câu 1:","Ý: 1 điểm","II. VIẾT","Câu 1:","Nội dung: 2 điểm"]),true);return !matchAnswerKeys(a.qs,k.qs).length&&a.qs[1].rubric[0]==="Nội dung: 2 điểm"}],
["13 combined key",()=>run(["I. ĐỌC HIỂU (1 điểm)","Câu 1. Nêu ý.","II. VIẾT (2 điểm)","Câu 1. Viết.","— HẾT —","ĐÁP ÁN","I. ĐỌC HIỂU","Câu 1:","Nêu đúng: 1 điểm","II. VIẾT","Câu 1:","Nội dung: 2 điểm"]).qs[1].rubric[0]==="Nội dung: 2 điểm"],
["14 rubric continuation rows (extracted text only)",()=>{const o=parseExam(table([["Câu","Nội dung","Điểm"],["1","Ý thứ nhất","0,25"],["","Ý thứ hai","0,75"]]),true);return o.qs.length===1&&o.qs[0].points==="1"}],
["15 scanned PDF",null],
["16 optional questions",()=>run(["II. VIẾT (6 điểm)","Chọn một trong hai đề sau:","Câu 1. Viết.","Câu 2. Viết."]).blockers.length>0,"guard"],
["17 unnumbered writing",()=>run(["II. LÀM VĂN (6 điểm)","Qua hai tác phẩm, hãy viết bài văn."]).qs.length===1],
["18 multiple codes",()=>run(["Mã đề 101","Câu 1. Nêu ý.","Mã đề 102","Câu 1. Nêu ý."]).blockers.length>0,"guard"],
["19 matrix",()=>run(["MA TRẬN ĐỀ","I. ĐỌC HIỂU","Câu 1. Nêu ý."]).blockers.length>0,"guard"],
["20 alternative structure",()=>run(["Phần đọc hiểu (2 điểm)","Yêu cầu 1 (1 điểm). Nêu ý.","Yêu cầu 2 (1 điểm). Phân tích."]).qs.length===2],
["21 wrong total",()=>{const o=run(["I. ĐỌC HIỂU (4 điểm)","Câu 1 (1 điểm). Nêu ý.","Câu 2 (2 điểm). Nêu ý."]);return validateExam(o.qs,o.sections).some(x=>x.severity==="error")}],
["22 multiline question (text only)",()=>run(["I. ĐỌC HIỂU (1 điểm)","Câu 1. Phân tích hiệu quả","biểu đạt của biện pháp nghệ thuật."]).qs[0].text.includes("biểu đạt")],
["23 writing in reading",()=>run(["I. ĐỌC HIỂU (1 điểm)","Câu 1. Viết đoạn văn nêu cảm nhận."]).qs[0].sectionId==="reading"],
["24 repeated labels",()=>{const o=run(["I. ĐỌC HIỂU (1 điểm)","Câu 1. Nêu ý.","II. VIẾT (2 điểm)","Câu 1. Viết."]);return o.qs[0].questionId!==o.qs[1].questionId}],
["25 criteria",()=>{const o=run(["I. TỰ LUẬN (2 điểm)","Câu 1. Viết.","Hướng dẫn chấm:","Ý 1: 0,75 điểm","Ý 2: 1,25 điểm"]);return o.qs[0].points==="2"&&o.qs[0].rubric.length===2}]
];
const result=tests.map(([name,fn,kind])=>{try{return {name,status:!fn?"unsupported":fn()?kind==="guard"?"guarded":"pass":"fail"}}catch(e){return {name,status:"fail",error:e.message}}});
const extra=[
["no guessed residual points",()=>run(["I. ĐỌC HIỂU (4 điểm)","Câu 1 (1 điểm). Nêu ý.","Câu 2. Nêu ý."]).qs[1].points===""],
["table section and continuation",()=>{const o=parseExam(table([["Phần","Câu","Ý","Nội dung","Điểm"],["I. ĐỌC HIỂU","1","a","Đúng ý","0,5"],["","","b","Đúng ý khác","0,5"],["II. VIẾT","1","","Viết đúng","2"]]),true);return o.qs.length===2&&o.qs[0].points==="1"&&o.qs[1].points==="2"}],
["duplicate ID",()=>{const q=run(["Câu 1 (1 điểm). Nêu ý."]).qs[0];return validateExam([q,q]).some(x=>x.message.includes("trùng ID"))}],
["criterion overflow",()=>{const q=run(["Câu 1 (1 điểm). Nêu ý."]).qs[0];q.rubric=["Nội dung: 2 điểm"];return validateExam([q]).some(x=>x.severity==="error"&&x.message.includes("Tiêu chí"))}],
["ambiguous key remains unmapped",()=>{const o=run(["I. ĐỌC HIỂU (1 điểm)","Câu 1. Nêu ý.","II. VIẾT (2 điểm)","Câu 1. Viết."]);const k=parseExam(blocks(["Câu 1:","Nội dung: 1 điểm"]),true);return matchAnswerKeys(o.qs,k.qs).length>0&&o.qs.every(q=>!q.rubric.length)}],
["unsupported true false",()=>run(["PHẦN I. TRẮC NGHIỆM ĐÚNG SAI","Câu 1. Nêu ý."]).blockers.length>0]
].map(([name,fn])=>{try{return {name,status:fn()?"pass":"fail"}}catch(e){return {name,status:"fail",error:e.message}}});
export {result,extra};

console.table(result);console.table(extra);if([...result,...extra].some(x=>x.status==='fail'))process.exitCode=1;
