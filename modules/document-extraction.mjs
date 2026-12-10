import {normalizeWordText} from './exam-parser.mjs';
async function readDocx(file){
 if(!file)throw Error('Chọn file Word trước.');if(!/\.docx$/i.test(file.name))throw Error('Chỉ hỗ trợ Word .docx; hãy lưu lại file .doc thành .docx.');
 if(file.size>12000000)throw Error('File Word vượt 12 MB.');
 const buf=await file.arrayBuffer(),v=new DataView(buf),b=new Uint8Array(buf),dec=new TextDecoder();
 let end=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break}
 if(end<0)throw Error('Không đọc được cấu trúc Word.');const count=v.getUint16(end+10,true);let pos=v.getUint32(end+16,true),map=new Map(),expanded=0;
 if(count>3000)throw Error('Tệp quá phức tạp.');
 for(let i=0;i<count;i++){if(v.getUint32(pos,true)!==0x02014b50)throw Error('Tệp ZIP lỗi.');const method=v.getUint16(pos+10,true),size=v.getUint32(pos+20,true),raw=v.getUint32(pos+24,true),nl=v.getUint16(pos+28,true),xl=v.getUint16(pos+30,true),cl=v.getUint16(pos+32,true),off=v.getUint32(pos+42,true),name=dec.decode(b.slice(pos+46,pos+46+nl));pos+=46+nl+xl+cl;
 if(!['word/document.xml','word/_rels/document.xml.rels'].includes(name)&&!/^word\/media\/[^/]+\.(png|jpe?g|webp)$/i.test(name))continue;
 expanded+=raw;if(raw>12000000||expanded>30000000)throw Error('Nội dung giải nén quá lớn.');const start=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),bytes=b.slice(start,start+size);
 if(method===0)map.set(name,bytes);else if(method===8){let stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));map.set(name,new Uint8Array(await new Response(stream).arrayBuffer()))}}
 if(!map.has('word/document.xml'))throw Error('Không tìm thấy nội dung Word.');
 const xml=n=>new DOMParser().parseFromString(dec.decode(map.get(n)||new Uint8Array()),'application/xml');
 const nodes=(n,t)=>Array.from(n.getElementsByTagNameNS('*',t));
 const doc=xml('word/document.xml');if(doc.querySelector('parsererror'))throw Error('Nội dung XML không hợp lệ.');
 const rel=new Map(nodes(xml('word/_rels/document.xml.rels'),'Relationship').filter(x=>x.getAttribute('TargetMode')!=='External').map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]));
 const images=new Map();let warnings=[];
 async function imageFor(id){if(images.has(id))return images.get(id);let target=rel.get(id)||'',path=target.startsWith('/')?target.slice(1):'word/'+target,bytes=map.get(path);if(!bytes){warnings.push('Ảnh hoặc đối tượng không hỗ trợ: '+target);return ''}if(bytes.length>350000){warnings.push('Ảnh lớn hơn 350 KB chưa nhập: '+target);return ''}let mime=/\.png$/i.test(path)?'image/png':/\.webp$/i.test(path)?'image/webp':'image/jpeg';let data=await new Promise((resolve,reject)=>{let reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(new Blob([bytes],{type:mime}))});images.set(id,data);return data}
 const blocks=[];const body=nodes(doc,'body')[0];
 async function paragraph(p){const text=Array.from(p.getElementsByTagName('*')).map(x=>x.localName==='t'?x.textContent:x.localName==='tab'?'\t':x.localName==='br'||x.localName==='cr'?'\n':x.localName==='noBreakHyphen'?'‑':'').join('');let imgs=[];for(const x of nodes(p,'blip')){let id=x.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','embed');if(id){const img=await imageFor(id);if(img)imgs.push(img)}}return {text:normalizeWordText(text),images:imgs}}
 for(const node of Array.from(body.children)){if(node.localName==='p')blocks.push(await paragraph(node));else if(node.localName==='tbl'){for(const row of nodes(node,'tr')){const cells=[];let imgs=[];for(const c of Array.from(row.children).filter(x=>x.localName==='tc')){let pp=[];for(const p of nodes(c,'p')){let a=await paragraph(p);pp.push(a.text);imgs.push(...a.images)}cells.push(pp.join('\n'))}blocks.push({text:cells.join('\t'),images:imgs,cells})}}}
 return {blocks,warnings};
}

export {readDocx};
export function textBlocks(text){return String(text??'').replace(/\r\n?/g,'\n').split('\n').map(text=>({text,images:[],...(text.includes('\t')?{cells:text.split('\t')}:{} )}));}
export async function readExamFile(file){if(!file)throw Error('Chọn tài liệu trước.');if(/\.docx$/i.test(file.name))return readDocx(file);if(/\.(txt|tsv)$/i.test(file.name)){if(file.size>2000000)throw Error('Văn bản vượt 2 MB.');return {blocks:textBlocks(await file.text()),warnings:[]}}throw Error('Định dạng chưa hỗ trợ. Lưu Word thành DOCX hoặc chuyển sang văn bản TXT/TSV.');}
