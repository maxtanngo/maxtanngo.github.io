import {analyzePage,classify,limits,localOcr,openPdf,render} from './engine.mjs';
import {imageRects,pdfWords} from './layout.mjs';
import * as pdfjs from './vendor/pdf.min.mjs';

const byId = id => document.getElementById(id);
const ui=Object.fromEntries([...document.querySelectorAll('[id]')].map(el=>[el.id,el]));
const kinds={image:'Ảnh gốc',formula:'Công thức · ảnh gốc',handwriting:'Chữ viết tay · ảnh gốc'};
const types={text:'· Có lớp chữ',scan:'· Bản scan',mixed:'· Ảnh và lớp chữ',empty:'· Chưa thấy lớp chữ'};
let pdf, loading, fileName, view, running, downloadUrl, start, draft;
let current=1, revision=0, previewUrls=[];
const selections=new Map(), results=new Map();

function node(tag,text) {
  const el=document.createElement(tag);
  if(text!==undefined) el.textContent=text;
  return el;
}
function status(message,error=false) {
  ui.status.textContent=message;
  ui.status.classList.toggle('error',error);
}
function clearDownload() {
  if(downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl=undefined;
  ui.download.hidden=true;
  ui.download.removeAttribute('href');
}
function refreshResult() {
  previewUrls.forEach(URL.revokeObjectURL);
  previewUrls=[];
  const result=results.get(current);
  ui.result.replaceChildren();
  if(!result) {
    ui.result.textContent='Bấm Phân tích tài liệu để xem và sửa nội dung trước khi xuất.';
    return;
  }
  if(result.warnings.length) {
    const list=node('ul');
    list.className='warnings warning';
    result.warnings.forEach(w=>list.append(node('li',w)));
    ui.result.append(list);
  }
  const image=(bytes,type,alt)=>{
    const img=node('img');
    const url=URL.createObjectURL(new Blob([bytes],{type}));
    previewUrls.push(url);
    img.src=url;
    img.alt=alt;
    return img;
  };
  if(result.pageImage) {
    ui.result.append(image(result.pageImage,'image/png','Trang Word toàn khổ'));
    return;
  }
  const editor=(value,label,onChange,rows=1)=>{
    const input=node('textarea');
    input.value=value;
    input.setAttribute('aria-label',label);
    input.rows=rows;
    input.maxLength=12_000;
    input.addEventListener('input',()=>{
      onChange(input.value);
      clearDownload();
    });
    return input;
  };
  if(result.blocks.some(block=>block.type==='text'||block.type==='table')) {
    ui.result.append(node('p','Sửa trực tiếp trong các ô bên dưới. Cả Word và PDF sẽ dùng nội dung đã sửa.'));
  }
  for(const [i,block] of result.blocks.entries()) {
    if(block.type==='table') {
      const table=node('table'), body=node('tbody');
      for(const [r,row] of block.rows.entries()) {
        const tr=node('tr');
        row.forEach((cell,c)=>{
          const td=node('td');
          td.colSpan=block.spans[r][c];
          const input=editor(cell,`Bảng ${i+1}, hàng ${r+1}, ô ${c+1}`,value=>{row[c]=value;},Math.max(1,cell.split('\n').length));
          input.classList.toggle('warning',cell.includes('�'));
          input.classList.toggle('center',block.aligns?.[r]?.[c]==='center');
          td.append(input);
          tr.append(td);
        });
        body.append(tr);
      }
      table.append(body);
      const frame=node('div');
      frame.className='table-editor';
      if(block.columns.length>4) table.className='wide-table';
      frame.tabIndex=0;
      frame.setAttribute('role','region');
      frame.setAttribute('aria-label','Bảng chỉnh sửa '+(i+1));
      frame.append(table);
      ui.result.append(frame);
    } else if(block.type==='image') {
      const figure=node('figure');
      figure.append(image(block.data,'image/png',kinds[block.kind]),node('figcaption',kinds[block.kind]));
      if(block.transcription) figure.append(node('p','Chữ viết tay · cần kiểm tra: '+block.transcription));
      ui.result.append(figure);
    } else {
      const input=editor(block.text,`Dòng văn bản ${i+1}`,value=>{block.text=value;block.uncertain=value.includes('�');},block.text.length>95?2:1);
      input.classList.toggle('center',block.align==='center');
      input.classList.toggle('strong',block.bold);
      input.classList.toggle('warning',block.uncertain);
      ui.result.append(input);
    }
  }
  if(result.original) {
    const details=node('details');
    details.append(node('summary','Ảnh đối chiếu đính kèm trong Word'),image(result.original,'image/jpeg','Ảnh đối chiếu'));
    ui.result.append(details);
  }
}
function invalidated() {
  results.clear();
  clearDownload();
  ui.word.hidden=ui.pdf.hidden=true;
  refreshResult();
}
function showRegions() {
  ui.source.querySelectorAll('.mark').forEach(el=>el.remove());
  ui.regions.replaceChildren();
  if(ui.mode.value==='exact') return;
  const rects=selections.get(current)||[];
  const box=(rect)=>{
    const mark=node('div');
    mark.className='mark';
    for(const [key,value] of Object.entries({left:rect.x,top:rect.y,width:rect.w,height:rect.h})) mark.style[key]=100*value+'%';
    ui.source.append(mark);
  };
  rects.forEach((rect,i)=>{
    box(rect);
    const item=node('li'), button=node('button','Xóa');
    button.disabled=!!running;
    button.setAttribute('aria-label','Xóa vùng '+(i+1));
    button.addEventListener('click',()=>{
      rects.splice(i,1);
      invalidated();
      showRegions();
    });
    item.append(kinds[rect.kind]+' ',button);
    ui.regions.append(item);
  });
  if(draft) box(draft);
}
function stopSelection() {
  start=draft=null;
  ui.source.classList.remove('selecting');
  ui.select.setAttribute('aria-pressed','false');
}
async function showPage(pageNumber) {
  if(!pdf || !Number.isInteger(pageNumber)) return;
  current=Math.min(pdf.numPages,Math.max(1,pageNumber));
  ui.page.value=current;
  ui.prev.disabled=current<=1;
  ui.next.disabled=current>=pdf.numPages;
  ui.type.textContent='';
  view?.abort();
  const job=view=new AbortController();
  const canvas=node('canvas');
  let page;
  try {
    const owner=pdf;
    page=await owner.getPage(current);
    job.signal.throwIfAborted();
    const vp=page.getViewport({scale:1});
    await render(page,canvas,1200,job.signal);
    const [content,ops]=await Promise.all([page.getTextContent(),page.getOperatorList()]);
    job.signal.throwIfAborted();
    const type=classify(pdfWords(content,vp),imageRects(ops,pdfjs,vp).some(r=>r.w*r.h>vp.width*vp.height*.5));
    canvas.id='original';
    canvas.setAttribute('aria-label','Ảnh trang PDF '+current);
    ui.original.replaceWith(canvas);
    ui.original.width=ui.original.height=0;
    ui.original=canvas;
    ui.type.textContent=types[type];
    ui.select.disabled=!!running;
    ui.add.disabled=!!running;
    showRegions();
  } catch(error) {
    canvas.width=canvas.height=0;
    if(!job.signal.aborted) status('Không thể xem trang này. '+error.message,true);
  } finally {page?.cleanup();}
}
function navigate(value) {
  stopSelection();
  ui.select.disabled=ui.add.disabled=true;
  ui.original.width=ui.original.height=0;
  showRegions();
  void showPage(value);
  refreshResult();
}
async function load(file) {
  const token=++revision;
  view?.abort();
  await loading?.destroy().catch(()=>{});
  if(token!==revision) return;
  loading=pdf=undefined;
  stopSelection();
  selections.clear();
  invalidated();
  ui.compare.hidden=true;
  ui.settings.disabled=true;
  ui.original.width=ui.original.height=0;
  if(!file) return;
  if(!file.size||file.size>limits.file) {status('Tệp phải có dung lượng từ 1 byte đến 50 MB.',true);return;}
  status('Đang đọc PDF…');
  try {
    const data=new Uint8Array(await file.arrayBuffer());
    if(token!==revision) return;
    if(!new TextDecoder().decode(data.subarray(0,1024)).includes('%PDF-')) throw new Error('Tệp được chọn không phải PDF.');
    const task=loading=openPdf(data);
    const opened=await task.promise;
    if(token!==revision) {await task.destroy();return;}
    if(opened.numPages>limits.pages) {await task.destroy();throw new Error('PDF vượt quá 300 trang.');}
    pdf=opened;
    fileName=file.name.replace(/\.pdf$/i,'').slice(0,180);
    ui.range.value='';
    ui.range.placeholder='Tất cả hoặc ví dụ 1–3, 5';
    ui.page.max=pdf.numPages;
    ui.count.textContent='/ '+pdf.numPages;
    ui.compare.hidden=false;
    ui.settings.disabled=false;
    status('Đã mở '+pdf.numPages+' trang. Mỗi lượt chuyển tối đa 40 trang.');
    navigate(1);
    if(pdf.numPages<=limits.batch) void convert();
  } catch(error) {
    if(token!==revision) return;
    await loading?.destroy().catch(()=>{});
    loading=pdf=undefined;
    status(error.name==='PasswordException'?'PDF có mật khẩu. Hãy mở khóa bằng công cụ của anh rồi chọn lại.':'Không mở được PDF. '+error.message,true);
  }
}
function parseRange(value,max) {
  if(!value.trim() && max>limits.batch) throw new Error('Nhập phạm vi tối đa 40 trang, ví dụ 1–40.');
  const tokens=value.trim()?value.split(','):[`1-${max}`];
  const selected=new Set();
  for(const token of tokens) {
    const match=token.trim().match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/);
    if(!match) throw new Error('Phạm vi không hợp lệ. Dùng định dạng 1–3, 5.');
    const first=Number(match[1]), last=Number(match[2]||match[1]);
    if(first<1 || last>max || first>last) throw new Error('Trang phải nằm trong khoảng 1–'+max+'.');
    for(let i=first;i<=last;i++) selected.add(i);
    if(selected.size>limits.batch) throw new Error('Chọn tối đa 40 trang mỗi lượt.');
  }
  return [...selected].sort((a,b)=>a-b);
}
function addRegion(rect) {
  if(running) return;
  const existing=selections.get(current)||[];
  if(existing.length>=limits.regions) { status('Mỗi trang có thể giữ tối đa 12 vùng.',true); return;}
  if(Object.values(rect).some(v=>!Number.isFinite(v)) || rect.x<0||rect.y<0||rect.w<.01||rect.h<.01||rect.x+rect.w>1.00001||rect.y+rect.h>1.00001) {
    status('Vùng phải nằm trong trang và rộng, cao ít nhất 1%.',true);
    return;
  }
  existing.push({...rect,kind:ui.kind.value});
  selections.set(current,existing);
  invalidated();
  status(kinds[ui.kind.value]+' đã được đánh dấu ở trang '+current+'.');
  showRegions();
}
function pointer(event) {
  const b=ui.original.getBoundingClientRect();
  const unit=value=>Math.max(0,Math.min(1,value));
  return {x:unit((event.clientX-b.left)/b.width),y:unit((event.clientY-b.top)/b.height)};
}
function packPages(pages,signal,format) {
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted();
    const worker=new Worker(new URL(format==='docx'?'./export.js':'./export-pdf.js',import.meta.url));
    const done=(callback,value)=>{
      signal.removeEventListener('abort',abort);
      worker.terminate();
      callback(value);
    };
    const abort=()=>done(reject,signal.reason);
    signal.addEventListener('abort',abort,{once:true});
    worker.onmessage=({data})=>data.error?done(reject,new Error(data.error)):done(resolve,data.buffer);
    worker.onerror=()=>done(reject,new Error('Không khởi tạo được bộ xuất tệp.'));
    try { worker.postMessage(pages); } catch(error) { done(reject,error); }
  });
}
function busy(value) {
  for(const input of [ui.file,ui.range,ui.mode,ui.reference,ui.convert,ui.kind,ui.select,ui.add]) input.disabled=value;
  ui.select.disabled=ui.add.disabled=value||!ui.original.width;
  ui.cancel.hidden=!value;
  ui.word.disabled=ui.pdf.disabled=value;
  ui.result.inert=value;
  ui.progress.hidden=!value;
  showRegions();
}
async function convert() {
  if(running||!pdf) return;
  let selected;
  try {selected=parseRange(ui.range.value,pdf.numPages);}
  catch(error) {status(error.message,true);return;}
  invalidated();
  stopSelection();
  const controller=running=new AbortController();
  const signal=controller.signal;
  busy(true);
  ui.progress.max=selected.length+1;
  ui.progress.value=0;
  let item=0, totalBytes=0, totalChars=0;
  const ocr=localOcr(signal,event=>{
    if(signal.aborted) return;
    if(event.status==='recognizing text') status('OCR trang '+selected[item]+' · '+Math.round(event.progress*100)+'%');
  });
  try {
    const pages=[];
    for(const number of selected) {
      signal.throwIfAborted();
      status(`Đang phân tích trang ${number} (${item+1}/${selected.length})…`);
      const page=await pdf.getPage(number);
      const record=await analyzePage(page,{mode:ui.mode.value,reference:ui.reference.checked,marked:selections.get(number)||[],ocr,signal,
        charge(bytes){
          totalBytes+=bytes;
          if(totalBytes>limits.images) throw new Error('Ảnh vượt hạn mức 30 MB. Hãy giảm số trang mỗi lượt.');
        }});
      for(const block of record.blocks) {
        if(block.type==='text') totalChars+=block.text.length;
        if(block.type==='table') totalChars+=block.rows.flat().reduce((sum,cell)=>sum+cell.length,0);
      }
      if(totalChars>limits.chars) throw new Error('Văn bản vượt hạn mức 1 triệu ký tự. Hãy giảm số trang mỗi lượt.');
      record.number=number;
      pages.push(record);
      ui.progress.value=++item;
    }
    for(const page of pages) results.set(page.number,page);
    ui.word.hidden=ui.pdf.hidden=false;
    ui.progress.value=selected.length+1;
    if(!results.has(current)) navigate(selected[0]); else refreshResult();
    status('Đã phân tích '+pages.length+' trang. Đối chiếu nội dung rồi chọn Xuất Word hoặc Xuất PDF.');
  } catch(error) {
    status(signal.aborted?'Đã hủy chuyển đổi.':'Không chuyển được tệp. '+error.message,!signal.aborted);
  } finally {
    await ocr.close().catch(()=>{});
    running=undefined;
    busy(false);
  }
}
async function exportDocument(format) {
  if(running||!results.size) return;
  const controller=running=new AbortController();
  clearDownload();
  busy(true);
  ui.progress.removeAttribute('value');
  const label=format==='docx'?'Word':'PDF';
  status('Đang tạo '+label+'…');
  try {
    const pages=[...results.values()];
    const length=pages.reduce((count,page)=>count+page.blocks.reduce((sum,block)=>sum+
      (block.type==='text'?block.text.length:block.type==='table'?block.rows.flat().reduce((n,cell)=>n+cell.length,0):0),0),0);
    if(length>limits.chars) throw new Error('Văn bản vượt hạn mức 1 triệu ký tự.');
    const bytes=await packPages(pages,controller.signal,format);
    const type=format==='docx'?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/pdf';
    downloadUrl=URL.createObjectURL(new Blob([bytes],{type}));
    ui.download.href=downloadUrl;
    ui.download.download=(fileName||'tai-lieu')+'-MaxNgo.'+format;
    ui.download.textContent='Tải '+(format==='docx'?'DOCX':'PDF');
    ui.download.hidden=false;
    status('Đã tạo '+label+' từ nội dung hiện tại của '+pages.length+' trang PDF.');
  } catch(error) {
    status(controller.signal.aborted?'Đã hủy xuất tệp.':'Không xuất được '+label+'. '+error.message,!controller.signal.aborted);
  } finally {
    running=undefined;
    busy(false);
  }
}
ui.word.addEventListener('click',()=>void exportDocument('docx'));
ui.pdf.addEventListener('click',()=>void exportDocument('pdf'));
ui.file.addEventListener('change',()=>void load(ui.file.files[0]));
ui.convert.addEventListener('click',()=>void convert());
ui.cancel.addEventListener('click',()=>running?.abort());
for(const input of [ui.range,ui.reference]) input.addEventListener('input',invalidated);
ui.mode.addEventListener('input',()=>{
  const exact=ui.mode.value==='exact';
  ui.exactHint.hidden=!exact;
  for(const control of [ui.referenceOption,ui.regionActions,ui.regionCoordinates,ui.hint,ui.regions]) control.hidden=exact;
  stopSelection();
  showRegions();
  invalidated();
});
ui.prev.addEventListener('click',()=>navigate(current-1));
ui.next.addEventListener('click',()=>navigate(current+1));
ui.page.addEventListener('change',()=>navigate(Number(ui.page.value)||current));
ui.select.addEventListener('click',()=>{
  if(ui.source.classList.contains('selecting')) stopSelection();
  else {ui.source.classList.add('selecting');ui.select.setAttribute('aria-pressed','true');status('Kéo trên ảnh PDF để khoanh vùng.');}
});
ui.source.addEventListener('pointerdown',event=>{
  if(!ui.source.classList.contains('selecting') || event.button!==0) return;
  start=pointer(event);
  ui.source.setPointerCapture(event.pointerId);
});
ui.source.addEventListener('pointermove',event=>{
  if(!start) return;
  const end=pointer(event);
  draft={x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),w:Math.abs(start.x-end.x),h:Math.abs(start.y-end.y)};
  showRegions();
});
ui.source.addEventListener('pointerup',()=>{
  const rect=draft;
  stopSelection();
  if(rect) addRegion(rect); else showRegions();
});
ui.source.addEventListener('pointercancel',()=>{stopSelection();showRegions();});
ui.add.addEventListener('click',()=>{
  const value=id=>ui[id].value===''?NaN:Number(ui[id].value)/100;
  addRegion({x:value('left'),y:value('top'),w:value('width'),h:value('height')});
});

ui.file.disabled=false;
