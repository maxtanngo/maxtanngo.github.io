import {limits, openPdf, render} from '../pdf-to-word/engine.mjs';

const ui=Object.fromEntries(['file','settings','range','layout','convert','cancel','download','status',
  'progressGroup','progress','percent'].map(id=>[id,document.getElementById(id)]));
let pdf, task, controller, downloadUrl;

function clearDownload(){
  if(downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl=undefined;
  ui.download.hidden=true;
  ui.download.removeAttribute('href');
}

function pagesFor(raw,count){
  const input=raw.trim()||'1-'+count;
  const numbers=new Set();
  for(const part of input.replaceAll('–','-').split(',')){
    const match=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);
    if(!match) throw new Error('Nhập số trang hoặc khoảng trang, ví dụ 1–3, 5.');
    const first=Number(match[1]), last=Number(match[2]||match[1]);
    if(first<1||last<first||last>count) throw new Error('Khoảng trang nằm ngoài tài liệu hoặc sai thứ tự.');
    for(let n=first;n<=last;n++) numbers.add(n);
    if(numbers.size>limits.batch) throw new Error('Chọn tối đa 40 trang mỗi lượt.');
  }
  return [...numbers];
}

function progress(value){
  ui.progress.value=value;
  ui.percent.textContent=value+'%';
}
function busy(active){
  ui.file.disabled=ui.convert.disabled=ui.range.disabled=ui.layout.disabled=active;
  ui.cancel.hidden=!active;
}

ui.file.disabled=false;
ui.file.addEventListener('change',async()=>{
  clearDownload();
  ui.progressGroup.hidden=true;
  ui.file.disabled=ui.settings.disabled=true;
  const file=ui.file.files[0];
  pdf=undefined;
  try{
    await task?.destroy();
    task=undefined;
    if(!file){ui.status.textContent='Chọn một tệp PDF để bắt đầu.';return;}
    if(!file.size||file.size>limits.file) throw new Error('Tệp PDF phải có dung lượng từ 1 byte đến 50 MB.');
    ui.status.textContent='Đang mở PDF…';
    task=openPdf(new Uint8Array(await file.arrayBuffer()));
    pdf=await task.promise;
    if(pdf.numPages>limits.pages){pdf=undefined;await task.destroy();throw new Error('Tệp PDF vượt 300 trang.');}
    ui.range.value='';
    ui.status.textContent='Đã mở '+pdf.numPages+' trang. Chọn các trang cần đưa vào PowerPoint.';
    ui.settings.disabled=false;
  }catch(error){
    ui.status.textContent=error.name==='PasswordException'?'Hãy mở khóa PDF rồi chọn lại.':'Không mở được PDF. '+error.message;
  }finally{ui.file.disabled=false;}
});

for(const input of [ui.range,ui.layout]) input.addEventListener('input',clearDownload);
ui.cancel.addEventListener('click',()=>controller?.abort());

ui.convert.addEventListener('click',async()=>{
  clearDownload();
  ui.progressGroup.hidden=true;
  const canvas=document.createElement('canvas');
  const job=controller=new AbortController();
  const {signal}=job;
  busy(true);
  try{
    const pages=pagesFor(ui.range.value,pdf.numPages);
    const pptx=new PptxGenJS();
    pptx.layout='LAYOUT_WIDE';
    if(ui.layout.value==='LAYOUT_4X3'){
      pptx.defineLayout({name:'MAXNGO_4_3',width:10,height:7.5});
      pptx.layout='MAXNGO_4_3';
    }
    const slideWidth=ui.layout.value==='LAYOUT_4X3'?10:40/3, slideHeight=7.5;
    pptx.author='PDF to PowerPoint MaxNgo';
    pptx.title=ui.file.files[0].name.replace(/\.pdf$/i,'');
    progress(0);
    ui.progressGroup.hidden=false;
    let imageBytes=0;
    for(const [index,number] of pages.entries()){
      signal.throwIfAborted();
      ui.status.textContent='Đang dựng trang '+number+' ('+(index+1)+'/'+pages.length+')…';
      const page=await pdf.getPage(number);
      try{
        await render(page,canvas,2000,signal);
        const jpeg=canvas.toDataURL('image/jpeg',.94);
        imageBytes+=jpeg.length;
        if(imageBytes>limits.images) throw new Error('Ảnh vượt giới hạn bộ nhớ. Hãy chọn ít trang hơn.');
        const factor=Math.min(slideWidth/canvas.width,slideHeight/canvas.height);
        const w=canvas.width*factor, h=canvas.height*factor;
        const slide=pptx.addSlide();
        slide.addImage({data:jpeg,x:(slideWidth-w)/2,y:(slideHeight-h)/2,w,h,altText:'Trang PDF '+number,
          objectName:'Trang PDF '+number});
      }finally{
        canvas.width=canvas.height=0;
        page.cleanup();
      }
      progress(Math.round((index+1)/pages.length*92));
    }
    ui.status.textContent='Đang đóng gói PPTX…';
    const blob=await pptx.write({outputType:'blob'});
    signal.throwIfAborted();
    downloadUrl=URL.createObjectURL(blob);
    ui.download.href=downloadUrl;
    ui.download.download=pptx.title+'-MaxNgo.pptx';
    ui.download.hidden=false;
    progress(100);
    ui.status.textContent='Đã tạo PowerPoint gồm '+pages.length+' slide.';
  }catch(error){
    ui.progressGroup.hidden=true;
    ui.status.textContent=signal.aborted?'Đã hủy tạo PowerPoint.':'Không tạo được PowerPoint. '+error.message;
  }finally{
    controller=undefined;
    busy(false);
  }
});
