import {limits, localOcr, openPdf, render} from '../pdf-to-word/engine.mjs';
import {ocrWords} from '../pdf-to-word/layout.mjs';

const ui=Object.fromEntries([...document.querySelectorAll('[id]')].map(element=>[element.id,element]));
const mode=document.body.dataset.tool;
const {PDFDocument,degrees}=PDFLib;
let files=[], ordered=[], controller, download, previewUrls=[], sourcePdf, sourceTask;
const pdfMime='application/pdf';

function element(tag,text){
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  return node;
}
function clearDownload(){
  if(download) URL.revokeObjectURL(download);
  download=undefined;
  ui.download.hidden=true;
  ui.download.removeAttribute('href');
}
function progress(percent,message){
  ui.progressGroup.hidden=false;
  ui.progress.value=percent;
  ui.percent.textContent=percent+'%';
  ui.status.textContent=message;
}
function busy(value){
  ui.file.disabled=value;
  ui.convert.disabled=value||!files.length||(mode==='organize'&&!ordered.length);
  ui.cancel.hidden=!value;
  ui.pageList.inert=value;
  ui.options.disabled=value;
  if(ui.direction) ui.direction.disabled=value;
}
function imageInput(){
  return mode==='images' && ui.direction.value==='to-pdf';
}
function selectedPages(value,count,max){
  const text=value.trim();
  if(!text && count>max) throw new Error('Chọn tối đa '+max+' trang mỗi lượt.');
  const indices=new Set();
  for(const part of (text||'1-'+count).replaceAll('–','-').split(',')){
    const match=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);
    if(!match) throw new Error('Nhập trang theo dạng 1–3, 5.');
    const first=Number(match[1]), last=Number(match[2]||match[1]);
    if(first<1||last<first||last>count) throw new Error('Khoảng trang nằm ngoài tài liệu hoặc sai thứ tự.');
    for(let n=first;n<=last;n++) indices.add(n);
    if(indices.size>max) throw new Error('Chọn tối đa '+max+' trang mỗi lượt.');
  }
  return [...indices];
}
function encoded(canvas,type,quality){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob&&blob.type===type?resolve(blob):reject(new Error('Không tạo được ảnh.')),type,quality));
}
async function drawPage(number,target,signal,handler){
  const page=await sourcePdf.getPage(number);
  const canvas=element('canvas');
  try{
    const viewport=page.getViewport({scale:1});
    const scale=await render(page,canvas,target,signal);
    return await handler(canvas,viewport,page,scale);
  }finally{
    canvas.width=canvas.height=0;
    page.cleanup();
  }
}
function releasePreviews(){
  previewUrls.forEach(URL.revokeObjectURL);
  previewUrls=[];
}
function renderList(){
  ui.pageList.replaceChildren();
  ordered.forEach((item,index)=>{
    const li=element('li');
    if(item.thumb){
      const img=element('img');
      img.src=item.thumb;
      img.alt='';
      img.style.transform='rotate('+item.angle+'deg)';
      li.append(img);
    }
    li.append(element('strong',item.label+(item.angle?' · '+item.angle+'°':'')));
    if(mode==='organize'||imageInput()){
      const actions=element('div');
      actions.className='actions';
      const button=(label,action,disabled=false)=>{
        const btn=element('button',label);
        btn.type='button';
        btn.disabled=disabled;
        btn.setAttribute('aria-label',label+' · '+item.label);
        const position=actions.children.length;
        btn.addEventListener('click',()=>{
          action();clearDownload();renderList();busy(false);
          const row=ui.pageList.children[Math.min(ordered.indexOf(item)<0?index:ordered.indexOf(item),ordered.length-1)];
          const buttons=row?.querySelectorAll('button');
          const candidate=buttons?.[position];
          (candidate&&!candidate.disabled?candidate:row?.querySelector('button:not(:disabled)')||ui.file).focus();
        });
        actions.append(btn);
      };
      const move=delta=>{[ordered[index],ordered[index+delta]]=[ordered[index+delta],ordered[index]];};
      button('↑ Lên',()=>move(-1),index===0);
      button('↓ Xuống',()=>move(1),index===ordered.length-1);
      if(mode==='organize') button('Xoay 90°',()=>{item.angle=(item.angle+90)%360;});
      button('Bỏ',()=>ordered.splice(index,1),ordered.length===1);
      li.append(actions);
    }
    ui.pageList.append(li);
  });
}
async function load(){
  clearDownload();
  releasePreviews();
  files=[...ui.file.files];
  ordered=[];
  renderList();
  ui.progressGroup.hidden=true;
  busy(true);
  const job=controller=new AbortController();
  try{
    await sourceTask?.destroy().catch(()=>{});
    sourcePdf=sourceTask=undefined;
    if(!files.length){ui.status.textContent='Chọn tệp để bắt đầu.';return;}
    if(files.length>40||files.some(file=>!file.size)||files.reduce((sum,file)=>sum+file.size,0)>limits.file)
      throw new Error('Chọn tối đa 40 tệp có nội dung, tổng dung lượng không quá 50 MB.');
    if(imageInput()){
      if(files.some(file=>! /\.(jpe?g|png)$/i.test(file.name))) throw new Error('Chỉ hỗ trợ ảnh JPG và PNG.');
      ordered=files.map(file=>({file,label:file.name}));
      renderList();
      ui.status.textContent='Đã chọn '+files.length+' ảnh.';
      return;
    }
    if(files.length!==1) throw new Error('Hãy chọn một PDF.');
    ui.status.textContent='Đang mở PDF…';
    sourceTask=openPdf(new Uint8Array(await files[0].arrayBuffer()));
    sourcePdf=await sourceTask.promise;
    job.signal.throwIfAborted();
    const count=sourcePdf.numPages;
    if(count>limits.pages || mode==='organize'&&count>80) throw new Error('Tệp vượt giới hạn số trang của công cụ.');
    if(ui.range) ui.range.value='';
    if(mode==='organize'){
      for(let number=1;number<=count;number++){
        job.signal.throwIfAborted();
        progress(Math.round((number-1)/count*100),'Đang tạo ảnh xem trước trang '+number+'…');
        const thumb=await drawPage(number,170,job.signal,async canvas=>URL.createObjectURL(await encoded(canvas,'image/jpeg',.8)));
        previewUrls.push(thumb);
        ordered.push({number,thumb,label:'Trang '+number,angle:0});
      }
      renderList();
      progress(100,'Đã mở '+count+' trang. Dùng các nút để sắp xếp, xoay hoặc bỏ trang.');
    }else ui.status.textContent='Đã mở PDF gồm '+count+' trang.';
  }catch(error){
    files=[];ordered=[];
    releasePreviews();renderList();
    ui.progressGroup.hidden=true;
    ui.status.textContent=job.signal.aborted?'Đã hủy mở tệp.':error.name==='PasswordException'?'Hãy mở khóa PDF rồi chọn lại.':'Không mở được tệp. '+error.message;
  }finally{controller=undefined;busy(false);}
}
ui.file.addEventListener('change',()=>void load());
ui.cancel.addEventListener('click',()=>controller?.abort());
ui.options.addEventListener('input',clearDownload);
if(ui.direction) ui.direction.addEventListener('change',()=>{
  ui.file.value='';
  ui.file.multiple=imageInput();
  ui.file.accept=imageInput()?'.jpg,.jpeg,.png,image/jpeg,image/png':'.pdf,application/pdf';
  ui.fileLabel.textContent=imageInput()?'Ảnh JPG hoặc PNG':'Tệp PDF';
  ui.rangeRow.hidden=imageInput();
  ui.format.closest('label').hidden=imageInput();
  void load();
});

async function fromImages(signal){
  const output=await PDFDocument.create();
  let totalPixels=0;
  for(const [index,item] of ordered.entries()){
    signal.throwIfAborted();
    progress(Math.round(index/ordered.length*95),'Đang đưa ảnh '+(index+1)+' vào PDF…');
    const buffer=await item.file.arrayBuffer();
    const image=/\.png$/i.test(item.file.name)?await output.embedPng(buffer):await output.embedJpg(buffer);
    totalPixels+=image.width*image.height;
    if(totalPixels>80_000_000) throw new Error('Tổng kích thước ảnh quá lớn. Hãy giảm số ảnh.');
    const scale=Math.min(1,1440/Math.max(image.width,image.height));
    const width=image.width*scale,height=image.height*scale;
    output.addPage([width,height]).drawImage(image,{x:0,y:0,width,height});
  }
  return {blob:new Blob([await output.save()],{type:pdfMime}),suffix:''};
}

async function organize(signal){
  const original=await PDFDocument.load(await files[0].arrayBuffer());
  signal.throwIfAborted();
  const output=await PDFDocument.create();
  const pages=await output.copyPages(original,ordered.map(item=>item.number-1));
  pages.forEach((page,index)=>{
    page.setRotation(degrees((page.getRotation().angle+ordered[index].angle)%360));
    output.addPage(page);
  });
  return {blob:new Blob([await output.save()],{type:pdfMime}),suffix:'-sap-xep.pdf'};
}

async function compress(signal){
  const profiles={clear:[1900,.82],balanced:[1450,.69],small:[1100,.56]};
  const [target,quality]=profiles[ui.quality.value];
  const output=await PDFDocument.create();
  const count=sourcePdf.numPages;
  if(count>40) throw new Error('Nén tối đa 40 trang mỗi lượt.');
  let size=0;
  for(let number=1;number<=count;number++){
    progress(Math.round((number-1)/count*95),'Đang nén trang '+number+'/'+count+'…');
    await drawPage(number,target,signal,async(canvas,viewport)=>{
      const jpeg=await encoded(canvas,'image/jpeg',quality);
      size+=jpeg.size;
      if(size>limits.file) throw new Error('Kết quả vượt 50 MB. Hãy tách tệp trước khi nén.');
      const image=await output.embedJpg(await jpeg.arrayBuffer());
      output.addPage([viewport.width,viewport.height]).drawImage(image,{x:0,y:0,width:viewport.width,height:viewport.height});
    });
  }
  const blob=new Blob([await output.save()],{type:pdfMime});
  if(blob.size>=files[0].size) return {blob:files[0],suffix:'.pdf',message:'Nén không giảm dung lượng. Liên kết tải trả về tệp gốc.'};
  const mb=n=>(n/1024**2).toLocaleString('vi-VN',{maximumFractionDigits:2})+' MB';
  return {blob,suffix:'-nen.pdf',message:mb(files[0].size)+' → '+mb(blob.size)+' · Giảm '+Math.round(100*(1-blob.size/files[0].size))+'%.'};
}

async function toImages(signal){
  const pages=selectedPages(ui.range.value,sourcePdf.numPages,40);
  const zip=new JSZip();
  const format=ui.format.value;
  let size=0;
  for(const [index,number] of pages.entries()){
    progress(Math.round(index/pages.length*95),'Đang tạo ảnh trang '+number+'…');
    await drawPage(number,1900,signal,async canvas=>{
      const blob=await encoded(canvas,format==='png'?'image/png':'image/jpeg',.92);
      size+=blob.size;
      if(size>limits.file) throw new Error('Ảnh vượt 50 MB. Hãy chọn ít trang hơn.');
      zip.file('trang-'+String(number).padStart(3,'0')+'.'+format,await blob.arrayBuffer());
    });
  }
  return {blob:await zip.generateAsync({type:'blob'}),suffix:'-anh.zip'};
}

async function ocrPdf(signal){
  const pages=selectedPages(ui.range.value,sourcePdf.numPages,20);
  const original=await PDFDocument.load(await files[0].arrayBuffer(),{updateMetadata:false});
  original.registerFontkit(fontkit);
  const response=await fetch('../pdf-to-word/vendor/standard_fonts/DejaVuSans.ttf',{signal});
  if(!response.ok) throw new Error('Không tải được phông OCR.');
  const font=await original.embedFont(await response.arrayBuffer(),{subset:true});
  const charset=new Set(font.getCharacterSet());
  const ocr=localOcr(signal);
  let added=0,skipped=0,empty=0;
  try{
    for(const [index,number] of pages.entries()){
      progress(Math.round(index/pages.length*95),'Đang nhận diện trang '+number+'…');
      await drawPage(number,2400,signal,async(canvas,viewport,pdfPage,scale)=>{
        const text=await pdfPage.getTextContent();
        if(text.items.some(item=>item.str?.trim())){skipped++;return;}
        const recognized=await ocr.recognize(canvas);
        const page=original.getPage(number-1);
        let written=0;
        for(const word of ocrWords(recognized.blocks,scale)){
          const value=word.text.normalize('NFC');
          if(!value.trim()||[...value].some(char=>!charset.has(char.codePointAt(0)))) continue;
          const [x,y]=viewport.convertToPdfPoint(word.x,word.y+word.h*.85);
          const right=viewport.convertToPdfPoint(word.x+1,word.y+word.h*.85);
          const angle=Math.atan2(right[1]-y,right[0]-x)*180/Math.PI;
          const width=font.widthOfTextAtSize(value,1);
          const size=Math.max(1,Math.min(word.h,word.w/Math.max(.1,width)) * Math.hypot(right[0]-x,right[1]-y));
          page.drawText(value,{x,y,size,font,rotate:degrees(angle),opacity:0});
          written++;
        }
        if(written) added++; else empty++;
      });
    }
    return {blob:added?new Blob([await original.save()],{type:pdfMime}):files[0],suffix:added?'-ocr.pdf':'.pdf',
      message:'Đã thêm lớp chữ ở '+added+' trang. Bỏ qua '+skipped+' trang đã có chữ'+(empty?', '+empty+' trang không nhận được chữ':'')+'.'};
  }finally{await ocr.close().catch(()=>{});}
}

ui.convert.addEventListener('click',async()=>{
  if(!files.length||controller) return;
  clearDownload();
  busy(true);
  const job=controller=new AbortController();
  const {signal}=job;
  progress(0,'Đang xử lý…');
  try{
    const action={compress,organize,ocr:ocrPdf,images:imageInput()?fromImages:toImages}[mode];
    const {blob,suffix,message}=await action(signal);
    signal.throwIfAborted();
    download=URL.createObjectURL(blob);
    ui.download.href=download;
    ui.download.download=(imageInput()?'anh':files[0].name.replace(/\.pdf$/i,''))+'-MaxNgo'+(suffix||'.pdf');
    ui.download.textContent=suffix.endsWith('.zip')?'Tải ZIP ảnh':'Tải PDF';
    ui.download.hidden=false;
    progress(100,message||'Đã tạo tệp. Bấm tải để lưu.');
  }catch(error){
    ui.progressGroup.hidden=true;
    ui.status.textContent=signal.aborted?'Đã hủy xử lý.':'Không tạo được tệp. '+error.message;
  }finally{controller=undefined;busy(false);}
});
if(ui.direction) ui.direction.dispatchEvent(new Event('change'));
else busy(false);
