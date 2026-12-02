import {reviewEntries} from './review.mjs';
import {editsFor,paintEdit} from './patches.mjs';
import {analyzePage,classify,limits,localOcr,openPdf,render} from './engine.mjs';
import {imageRects,pdfWords} from './layout.mjs';
import * as pdfjs from './vendor/pdf.min.mjs';

const byId = id => document.getElementById(id);
const ui=Object.fromEntries([...document.querySelectorAll('[id]')].map(el=>[el.id,el]));
const kinds={ocr:'Nhận diện lại chữ',image:'Ảnh gốc',formula:'Công thức · ảnh gốc',handwriting:'Chữ viết tay · ảnh gốc'};
const types={text:'· Có lớp chữ',scan:'· Bản scan',mixed:'· Ảnh và lớp chữ',empty:'· Chưa thấy lớp chữ'};
let pdf, loading, sourceFile, fileName, view, running, downloadUrl, start, draft;
let current=1, revision=0, previewUrls=[];
let pageOrder=[];
const rotations=new Map();
const selections=new Map(), results=new Map(), changed=new Set();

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
  ui.previewPdf.hidden=true;
  ui.previewPdf.removeAttribute('href');
  ui.exportStatus.textContent='';
}
function refreshReview() {
  const items=[];
  const order=pageOrder.filter(number=>changed.has(number));
  for(const number of order){
    const record=results.get(number);
    if(!record) continue;
    for(const entry of reviewEntries(record)){
      const item=node('li');
      const title=node('button','Trang '+number+' · '+entry.label);
      title.type='button';
      title.disabled=!!running;
      const focus=()=>[...ui.result.querySelectorAll('textarea[data-edit-key]')].find(input=>input.dataset.editKey===entry.key)?.focus();
      title.addEventListener('click',()=>{
        if(current!==number) navigate(number);
        focus();
      });
      const undo=node('button','Hoàn tác vùng này');
      undo.type='button';
      undo.disabled=!!running;
      undo.addEventListener('click',()=>{
        entry.undo();
        if(!reviewEntries(record).length && !selections.get(number)?.length) changed.delete(number);
        clearDownload();
        if(current===number) refreshResult();
        else refreshReview();
        ui.reviewSummary.focus();
      });
      const before=node('p','Trước: '+(entry.before||'(trống)'));
      const after=node('p','Sau: '+(entry.after||'(trống)'));
      item.append(title,before,after,undo);
      items.push(item);
    }
  }
  ui.reviewList.replaceChildren(...items);
  ui.reviewSummary.textContent='Rà soát trước khi xuất · '+items.length+' thay đổi';
  ui.reviewEmpty.hidden=items.length>0;
}
function refreshResult() {
  refreshReview();
  previewUrls.forEach(URL.revokeObjectURL);
  previewUrls=[];
  const result=results.get(current);
  ui.patchWarning.textContent='';
  ui.pagePdf.disabled=!!running||!result;
  ui.allPdf.disabled=!!running||!results.size;
  ui.result.replaceChildren();
  ui.resultDetails.replaceChildren();
  ui.listOption.hidden=!result||!!result.pageImage;
  const aligned=!ui.listView.checked||!!result?.pageImage;
  ui.result.classList.toggle('document-page',aligned);
  ui.result.classList.toggle('empty-page',!result);
  const scanReference=aligned&&!!result&&!result.pageImage;
  ui.result.classList.toggle('scan-reference',scanReference);
  const place=(el,block)=>{
    if(!aligned) return;
    const x=Math.max(0,Math.min(result.width,block.x));
    const y=Math.max(0,Math.min(result.height,block.y));
    el.classList.add('positioned');
    el.style.left=100*x/result.width+'%';
    el.style.top=100*y/result.height+'%';
    el.style.width=100*Math.max(0,Math.min(result.width-x,block.width||block.w))/result.width+'%';
    el.style.height=100*Math.max(0,Math.min(result.height-y,block.h))/result.height+'%';
  };
  ui.source.querySelectorAll('.edit-spot').forEach(el=>el.remove());
  if(!result) {
    ui.result.textContent='Bấm Phân tích tài liệu để xem và sửa nội dung trước khi xuất.';
    return;
  }
  if(result.warnings.length) {
    const list=node('ul');
    list.className='warnings warning';
    result.warnings.forEach(w=>list.append(node('li',w)));
    ui.resultDetails.append(list);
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
    const full=image(result.pageImage,'image/png','Trang Word toàn khổ');
    full.className='full-page-image';
    ui.result.append(full);
    return;
  }
  if(scanReference) {
    const canvas=node('canvas');
    canvas.className='scan-canvas';
    canvas.setAttribute('aria-hidden','true');
    ui.result.append(canvas);
    syncScanPreview();
    ui.resultDetails.append(node('p','Bấm vùng chữ để sửa. PDF giữ bố cục dùng bản gốc và thay phần hiển thị tại vùng đã sửa.'));
  }
  const editor=(value,label,onChange,rows=1)=>{
    const input=node('textarea');
    input.value=value;
    input.setAttribute('aria-label',label);
    input.rows=rows;
    input.maxLength=12_000;
    input.addEventListener('input',()=>{
      onChange(input.value);
      changed.add(result.number);
      clearDownload();
      syncScanPreview();
      refreshReview();
    });
    return input;
  };
  const spot=(block,input)=>{
    const marker=node('button');
    marker.className='edit-spot';
    marker.type='button';
    marker.style.left=100*Math.max(0,block.x)/result.width+'%';
    marker.style.top=100*Math.max(0,block.y)/result.height+'%';
    marker.style.width=100*Math.min(result.width-block.x,block.width||block.w)/result.width+'%';
    marker.style.height=100*block.h/result.height+'%';
    marker.setAttribute('aria-label','Chỉnh vùng nguồn: '+input.getAttribute('aria-label'));
    marker.addEventListener('click',()=>{if(!running) input.focus();});
    input.addEventListener('focus',()=>marker.classList.add('active'));
    input.addEventListener('blur',()=>marker.classList.remove('active'));
    ui.source.append(marker);
  };
  for(const [i,block] of result.blocks.entries()) {
    if(block.type==='table') {
      const table=node('table'), body=node('tbody');
      table.style.tableLayout='fixed';
      const cols=node('colgroup');
      for(const width of block.columns){
        const col=node('col');
        col.style.width=width*100+'%';
        cols.append(col);
      }
      table.append(cols);
      let active;
      const actions=node('div');
      actions.className='actions table-controls';
      const merge=node('button','Gộp ô bên phải'), split=node('button','Tách ô đã gộp');
      merge.disabled=split.disabled=true;
      const shorter=node('button','Giảm cao hàng'), taller=node('button','Tăng cao hàng');
      shorter.disabled=taller.disabled=true;
      const changeHeight=amount=>{
        if(!active||running) return;
        const [r,c]=active;
        block.heights[r]=Math.max(10,Math.min(144,block.heights[r]+amount));
        changed.add(result.number);
        clearDownload();
        refreshResult();
        ui.result.querySelectorAll('table')[tableIndex]?.rows[r]?.cells[c]?.querySelector('textarea')?.focus();
      };
      shorter.addEventListener('click',()=>changeHeight(-4));
      taller.addEventListener('click',()=>changeHeight(4));
      const narrow=node('button','Thu hẹp cột'), widen=node('button','Nới rộng cột');
      narrow.disabled=widen.disabled=true;
      actions.append(merge,split,narrow,widen,shorter,taller);
      const resize=direction=>{
        if(!active||running) return;
        const [r,c]=active;
        const next=block.spans[r].slice(0,c+1).reduce((sum,n)=>sum+n,0);
        if(next>=block.columns.length) return;
        const columns=block.columns;
        const change=Math.min(.015,columns[direction>0?next:next-1]-.025);
        if(change<=0) return;
        columns[next-1]+=direction*change;
        columns[next]-=direction*change;
        changed.add(result.number);
        clearDownload();
        refreshResult();
        ui.result.querySelectorAll('table')[tableIndex]?.rows[r]?.cells[c]?.querySelector('textarea')?.focus();
      };
      narrow.addEventListener('click',()=>resize(-1));
      widen.addEventListener('click',()=>resize(1));
      const adjust=(joining)=>{
        if(running || !active) return;
        const [r,c]=active;
        const row=block.rows[r], spans=block.spans[r], aligns=block.aligns?.[r];
        if(joining){
          if(c>=row.length-1) return;
          row.splice(c,2,[row[c],row[c+1]].filter(Boolean).join(' '));
          spans.splice(c,2,spans[c]+spans[c+1]);
          aligns?.splice(c+1,1);
        }else{
          const span=spans[c];
          if(span<2) return;
          row.splice(c,1,row[c],...Array(span-1).fill(''));
          spans.splice(c,1,...Array(span).fill(1));
          aligns?.splice(c+1,0,...Array(span-1).fill('left'));
        }
        changed.add(result.number);
        clearDownload();
        refreshResult();
        const next=ui.result.querySelectorAll('table')[tableIndex]?.rows[r]?.cells[c]?.querySelector('textarea');
        next?.focus();
      };
      const tableIndex=ui.result.querySelectorAll('table').length;
      merge.addEventListener('click',()=>adjust(true));
      split.addEventListener('click',()=>adjust(false));
      for(const [r,row] of block.rows.entries()) {
        const tr=node('tr');
        tr.style.height=aligned?(100*block.heights[r]/block.heights.reduce((a,b)=>a+b,0))+'%':
          Math.min(130,block.heights[r]*4/3)+'px';
        row.forEach((cell,c)=>{
          const td=node('td');
          td.colSpan=block.spans[r][c];
          const input=editor(cell,`Bảng ${i+1}, hàng ${r+1}, ô ${c+1}`,value=>{row[c]=value;},Math.max(1,cell.split('\n').length));
          input.dataset.editKey=[i,r,c].join(':');
          input.classList.toggle('warning',cell.includes('�'));
          input.classList.toggle('center',block.aligns?.[r]?.[c]==='center');
          input.addEventListener('focus',()=>{
            active=[r,c];
            shorter.disabled=taller.disabled=false;
            merge.disabled=c>=row.length-1;
            split.disabled=block.spans[r][c]<2;
            const edge=block.spans[r].slice(0,c+1).reduce((sum,n)=>sum+n,0);
            narrow.disabled=widen.disabled=edge>=block.columns.length;
          });
          td.append(input);
          tr.append(td);
        });
        body.append(tr);
      }
      table.append(body);
      const frame=node('div');
      frame.className='table-editor';
      if(!aligned&&block.columns.length>4) table.className='wide-table';
      frame.tabIndex=0;
      frame.setAttribute('role','region');
      frame.setAttribute('aria-label','Bảng chỉnh sửa '+(i+1));
      frame.append(table);
      if(aligned){
        place(frame,{...block,h:block.heights.reduce((a,b)=>a+b,0)});
        frame.style.fontSize=100*(block.textSize||10)/result.width+'cqw';
      }
      ui.resultDetails.append(actions);
      ui.result.append(frame);
      const first=table.querySelector('textarea');
      if(first) spot(block,first);
    } else if(block.type==='image') {
      if(scanReference) continue;
      const figure=node('figure');
      figure.append(image(block.data,'image/png',kinds[block.kind]));
      if(!aligned) figure.append(node('figcaption',kinds[block.kind]));
      place(figure,block);
      if(block.transcription) (aligned?ui.resultDetails:figure).append(node('p','Chữ viết tay · cần kiểm tra: '+block.transcription));
      ui.result.append(figure);
    } else {
      const input=editor(block.text,`Dòng văn bản ${i+1}`,value=>{block.text=value;block.uncertain=value.includes('�');},block.text.length>95?2:1);
      input.dataset.editKey=String(i);
      input.classList.toggle('center',block.align==='center');
      input.classList.toggle('strong',block.bold);
      input.classList.toggle('warning',block.uncertain);
      const extra=Math.max(2,block.h*.13);
      place(input,{...block,width:block.width+extra,h:block.h*1.22});
      if(aligned){
        input.style.fontSize=100*block.h/result.width+'cqw';
        input.wrap='off';
      }
      ui.result.append(input);
      spot(block,input);
    }
  }
  if(result.original) {
    const details=node('details');
    details.append(node('summary','Ảnh đối chiếu đính kèm trong Word'),image(result.original,'image/jpeg','Ảnh đối chiếu'));
    ui.resultDetails.append(details);
  }
}
function syncScanPreview(){
  const canvas=ui.result.querySelector('.scan-canvas');
  if(!canvas||!ui.original.width) return;
  canvas.width=ui.original.width;
  canvas.height=ui.original.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(ui.original,0,0);
  const record=results.get(current);
  if(!record||!changed.has(current)) return;
  try {
    for(const edit of editsFor(record)){
      const {patch,x,y}=paintEdit(ui.original,record,edit);
      ctx.drawImage(patch,x,y);
    }
    ui.patchWarning.textContent='';
  } catch(error) {
    ctx.drawImage(ui.original,0,0);
    ui.patchWarning.textContent=error.message;
  }
}
function invalidated(reset=false) {
  if(reset){
    results.clear();
    changed.clear();
  }else{
    for(const number of results.keys()) if(!changed.has(number)) results.delete(number);
  }
  clearDownload();
  ui.word.hidden=ui.pdf.hidden=!results.size;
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
    syncScanPreview();
    ui.compare.style.setProperty('--page-ratio',vp.width+' / '+vp.height);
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
  invalidated(true);
  ui.compare.hidden=true;
  ui.settings.disabled=true;
  ui.original.width=ui.original.height=0;
  ui.progressGroup.hidden=true;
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
    rotations.clear();
    pageOrder=Array.from({length:opened.numPages},(_,i)=>i+1);
    sourceFile=file;
    ui.keepPages.checked=false;
    fileName=file.name.replace(/\.pdf$/i,'').slice(0,180);
    ui.range.value='';
    ui.range.placeholder='Tất cả hoặc ví dụ 1–3, 5';
    ui.page.max=pdf.numPages;
    ui.count.textContent='/ '+pdf.numPages;
    ui.compare.hidden=false;
    ui.settings.disabled=false;
    status('Đã mở '+pdf.numPages+' trang. Mỗi lượt chuyển tối đa 40 trang.');
    navigate(1);
    if(pdf.numPages===1) void convert();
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
function packPages(payload,signal,format) {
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
    try { worker.postMessage(payload); } catch(error) { done(reject,error); }
  });
}
function busy(value) {
  for(const input of [ui.file,ui.range,ui.mode,ui.reference,ui.keepPages,ui.editPage,ui.pageEarlier,ui.pageLater,ui.rotate,ui.convert,ui.kind,ui.select,ui.add]) input.disabled=value;
  ui.select.disabled=ui.add.disabled=value||!ui.original.width;
  ui.page.disabled=value;
  ui.prev.disabled=value||current<=1;
  ui.next.disabled=value||current>=pdf?.numPages;
  ui.cancel.hidden=!value;
  ui.word.disabled=ui.pdf.disabled=value;
  ui.result.inert=value;
  ui.review.inert=value;
  refreshReview();
  ui.pagePdf.disabled=value||!results.has(current);
  ui.allPdf.disabled=value||!results.size;
  showRegions();
}
async function convert() {
  if(running||!pdf) return;
  let selected;
  try {selected=parseRange(ui.range.value,pdf.numPages);}
  catch(error) {status(error.message,true);return;}
  clearDownload();
  stopSelection();
  const controller=running=new AbortController();
  const signal=controller.signal;
  busy(true);
  ui.progressGroup.hidden=false;
  const progress=value=>{
    const percent=Math.min(100,Math.max(Number(ui.progress.value),Math.round(value)));
    ui.progress.value=percent;
    ui.percent.textContent=percent+'%';
  };
  ui.progress.value=0;
  progress(0);
  let item=0, totalBytes=0, totalChars=0;
  const ocr=localOcr(signal,event=>{
    if(signal.aborted) return;
    if(event.status==='recognizing text'&&item<selected.length) progress((item+event.progress*.9)/selected.length*100);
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
      record.baseline=record.blocks.map(block=>block.type==='text'?{text:block.text,uncertain:block.uncertain}:block.type==='table'?{
        rows:block.rows.map(row=>row.slice()),aligns:block.aligns?.map(row=>row.slice()),geometry:JSON.stringify([block.spans,block.columns,block.heights]),
      }:null);
      pages.push(record);
      progress(++item/selected.length*100);
    }
    for(const page of pages){
      if(changed.has(page.number)&&results.has(page.number)) continue;
      results.set(page.number,page);
      if(selections.get(page.number)?.length && ui.mode.value!=='fast' && ui.mode.value!=='exact') changed.add(page.number);
    }
    ui.word.hidden=ui.pdf.hidden=false;
    progress(100);
    if(!selected.includes(current)) navigate(selected[0]); else refreshResult();
    status('Đã phân tích '+pages.length+' trang. Xuất PDF giữ bố cục ở dưới phần Nội dung xuất.');
  } catch(error) {
    ui.progressGroup.hidden=true;
    status(signal.aborted?'Đã hủy chuyển đổi.':'Không chuyển được tệp. '+error.message,!signal.aborted);
  } finally {
    await ocr.close().catch(()=>{});
    running=undefined;
    busy(false);
  }
}
async function exportDocument(format,scope) {
  if(running||!results.size) return;
  const controller=running=new AbortController();
  clearDownload();
  busy(true);
  ui.exportStatus.textContent='';
  const label=format==='docx'?'Word':'PDF';
  status('Đang tạo '+label+'…');
  if(scope) ui.exportStatus.textContent='Đang tạo PDF…';
  try {
    const pages=pageOrder.flatMap(number=>results.has(number)?[results.get(number)]:[]);
    const length=pages.reduce((count,page)=>count+page.blocks.reduce((sum,block)=>sum+
      (block.type==='text'?block.text.length:block.type==='table'?block.rows.flat().reduce((n,cell)=>n+cell.length,0):0),0),0);
    if(length>limits.chars) throw new Error('Văn bản vượt hạn mức 1 triệu ký tự.');
    const keep=format==='pdf'&&ui.keepPages.checked;
    const payload=format==='docx'?pages:{
      pages:keep?pages.filter(page=>changed.has(page.number)):pages,
      source:keep?await sourceFile.arrayBuffer():null,
      order:pageOrder,
      rotations:[...rotations],
    };
    if(scope){
      payload.order=scope==='page'?[current]:pageOrder.slice();
      payload.source=await sourceFile.arrayBuffer();
      payload.pages=[];
      payload.patches=[];
      let patchBytes=0;
      for(const number of payload.order){
        const record=results.get(number);
        if(!record||!changed.has(number)) continue;
        const edits=editsFor(record);
        if(!edits.length) continue;
        const page=await pdf.getPage(number);
        const canvas=node('canvas');
        const viewport=page.getViewport({scale:1});
        try {
          await render(page,canvas,2400,controller.signal);
          for(const edit of edits){
            const {patch,x,y,w,h}=paintEdit(canvas,viewport,edit);
            const sx=viewport.width/canvas.width, sy=viewport.height/canvas.height;
            const origin=viewport.convertToPdfPoint(x*sx,(y+h)*sy);
            const right=viewport.convertToPdfPoint((x+w)*sx,(y+h)*sy);
            const png=patch.toDataURL('image/png');
            patchBytes+=png.length;
            if(patchBytes>limits.images) throw new Error('Vùng đã sửa vượt giới hạn bộ nhớ mỗi lượt. Hãy xuất từng trang.');
            payload.patches.push({number,origin,right,width:w*sx,height:h*sy,png});
          }
        } finally {canvas.width=canvas.height=0;page.cleanup();}
      }
    }
    const bytes=await packPages(payload,controller.signal,format);
    const type=format==='docx'?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/pdf';
    downloadUrl=URL.createObjectURL(new Blob([bytes],{type}));
    ui.download.href=downloadUrl;
    ui.download.download=(fileName||'tai-lieu')+(scope==='page'?'-trang-'+current:'')+'-MaxNgo.'+format;
    ui.download.textContent='Tải '+(format==='docx'?'DOCX':'PDF');
    ui.download.hidden=false;
    if(format==='pdf'){
      ui.previewPdf.href=downloadUrl;
      ui.previewPdf.hidden=false;
    }
    const message='Đã tạo '+label+' · '+(scope?payload.order.length:pages.length)+' trang.';
    status(message);
    if(scope) ui.exportStatus.textContent=message;
  } catch(error) {
    const message=controller.signal.aborted?'Đã hủy xuất tệp.':'Không xuất được '+label+'. '+error.message;
    status(message,!controller.signal.aborted);
    if(scope) ui.exportStatus.textContent=message;
  } finally {
    running=undefined;
    busy(false);
  }
}
function movePage(direction){
  const index=pageOrder.indexOf(current), target=index+direction;
  if(running||index<0||target<0||target>=pageOrder.length) return;
  [pageOrder[index],pageOrder[target]]=[pageOrder[target],pageOrder[index]];
  clearDownload();
  status('Trang gốc '+current+' ở vị trí xuất '+(target+1)+'/'+pageOrder.length+'.');
}
ui.rotate.addEventListener('click',()=>{
  if(running||!pdf) return;
  const angle=((rotations.get(current)||0)+90)%360;
  rotations.set(current,angle);
  clearDownload();
  status('Trang '+current+' đặt xoay '+angle+'° khi xuất PDF.');
});
ui.pageEarlier.addEventListener('click',()=>movePage(-1));
ui.pageLater.addEventListener('click',()=>movePage(1));
ui.editPage.addEventListener('click',()=>{
  ui.range.value=String(current);
  ui.keepPages.checked=true;
  if(ui.mode.value==='exact') {
    ui.mode.value='layout';
    ui.mode.dispatchEvent(new Event('input'));
  }
  void convert();
});
ui.keepPages.addEventListener('change',clearDownload);
ui.listView.addEventListener('change',refreshResult);
ui.word.addEventListener('click',()=>void exportDocument('docx'));
ui.pdf.addEventListener('click',()=>void exportDocument('pdf'));
ui.pagePdf.addEventListener('click',()=>void exportDocument('pdf','page'));
ui.allPdf.addEventListener('click',()=>void exportDocument('pdf','all'));
ui.file.addEventListener('change',()=>void load(ui.file.files[0]));
ui.convert.addEventListener('click',()=>void convert());
ui.cancel.addEventListener('click',()=>running?.abort());
ui.range.addEventListener('input',clearDownload);
ui.reference.addEventListener('input',clearDownload);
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
