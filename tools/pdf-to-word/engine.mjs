import * as pdfjs from './vendor/pdf.min.mjs';
import Tesseract from './vendor/tesseract.esm.min.js';
import {detectGrid,formulaRects,imageRects,ocrWords,overlaps,pdfWords,reconstruct} from './layout.mjs';

const {createWorker, PSM}=Tesseract;

const asset = name => new URL('vendor/'+name, import.meta.url).href;
pdfjs.GlobalWorkerOptions.workerSrc=asset('pdf.worker.min.mjs');
export const limits={file:50*1024**2, pages:300, batch:40, pixels:6_000_000, images:30*1024**2, chars:1_000_000, pageItems:25_000, regions:12};
const check = signal => signal?.throwIfAborted();

export function openPdf(data) {
  return pdfjs.getDocument({data,cMapUrl:asset('cmaps/'),standardFontDataUrl:asset('standard_fonts/'),
    iccUrl:asset('iccs/'), wasmUrl:asset('wasm/'), enableXfa:false, isEvalSupported:false, useSystemFonts:false,
    maxImageSize:25_000_000, canvasMaxAreaInBytes:24_000_000});
}

export async function render(page, canvas, target, signal) {
  check(signal);
  const base=page.getViewport({scale:1});
  const scale=Math.min(target/Math.max(base.width,base.height),Math.sqrt(limits.pixels/(base.width*base.height)));
  if (!(scale>0)) throw new Error('Kích thước trang PDF không hợp lệ.');
  const viewport=page.getViewport({scale});
  canvas.width=Math.max(1,Math.floor(viewport.width));
  canvas.height=Math.max(1,Math.floor(viewport.height));
  const job=page.render({canvas,viewport,annotationMode:pdfjs.AnnotationMode.ENABLE,background:'white'});
  const cancel=()=>job.cancel();
  signal?.addEventListener('abort',cancel,{once:true});
  try { await job.promise; check(signal); return scale; }
  finally { signal?.removeEventListener('abort',cancel); }
}

function cropped(canvas, rect, scale, maxSide=2000) {
  const {x,y,w,h}=rect;
  const crop=document.createElement('canvas');
  const ratio=Math.min(scale,maxSide/Math.max(w,h));
  crop.width=Math.max(1,Math.round(w*ratio));
  crop.height=Math.max(1,Math.round(h*ratio));
  crop.getContext('2d').drawImage(canvas,x*scale,y*scale,w*scale,h*scale,0,0,crop.width,crop.height);
  return crop;
}
async function encode(canvas,type,quality) {
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,quality));
  if (!blob) throw new Error('Không tạo được ảnh từ trang PDF.');
  return new Uint8Array(await blob.arrayBuffer());
}

function prepareOcr(source) {
  const canvas=document.createElement('canvas');
  canvas.width=source.width;
  canvas.height=source.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(source,0,0);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  const d=pixels.data;
  for (let i=0;i<d.length;i+=4) {
    const gray=.299*d[i]+.587*d[i+1]+.114*d[i+2];
    const chroma=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2]);
    const value=chroma>45 && gray>75 ? Math.max(155,gray) : (gray-128)*1.18+128;
    d[i]=d[i+1]=d[i+2]=value;
  }
  ctx.putImageData(pixels,0,0);
  return canvas;
}

export function localOcr(signal, onProgress=()=>{}) {
  let workerPromise, worker;
  const abort=()=>{ void worker?.terminate().catch(()=>{}); };
  signal.addEventListener('abort',abort,{once:true});
  function withAbort(promise) {
    check(signal);
    return new Promise((resolve,reject)=>{
      const stop=()=>reject(signal.reason);
      signal.addEventListener('abort',stop,{once:true});
      promise.then(resolve,reject).finally(()=>signal.removeEventListener('abort',stop));
    });
  }
  return {
    async recognize(canvas, handwriting=false) {
      check(signal);
      workerPromise ||= createWorker(['vie','eng'],1,{
        workerPath:asset('worker.min.js'), corePath:asset('tesseract-core-lstm.wasm.js'),
        langPath:asset('lang'), workerBlobURL:false, cacheMethod:'none', logger:onProgress,
      }).then(async candidate=>{
        if (signal.aborted) { await candidate.terminate(); check(signal); }
        worker=candidate;
        return candidate;
      });
      const instance=await withAbort(workerPromise);
      await withAbort(instance.setParameters({tessedit_pageseg_mode:handwriting?PSM.SINGLE_BLOCK:PSM.AUTO,user_defined_dpi:'240'}));
      return (await withAbort(instance.recognize(canvas,{}, {text:true,blocks:true}))).data;
    },
    async close() {signal.removeEventListener('abort',abort); if (worker && !signal.aborted) await worker.terminate();},
  };
}

export function classify(words, covers) {
  const length=words.filter(w=>!w.angled).map(w=>w.text).join('').replace(/[^\p{L}\p{N}]/gu,'').length;
  if (covers && length<45) return 'scan';
  if (covers) return 'mixed';
  return length ? 'text' : 'empty';
}

function authenticity(canvas, scale) {
  // Large connected red clusters are candidates. The untouched source crop is exported.
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const {width,height}=canvas;
  const pixels=ctx.getImageData(0,0,width,height).data;
  const step=Math.max(8,Math.round(10*scale)), cols=Math.ceil(width/step), rows=Math.ceil(height/step);
  const grid=new Uint16Array(cols*rows);
  for (let y=0;y<height;y+=2) for (let x=0;x<width;x+=2){
    const i=(y*width+x)*4;
    if (pixels[i]>100 && pixels[i]-pixels[i+1]>40 && pixels[i]-pixels[i+2]>33) grid[Math.floor(y/step)*cols+Math.floor(x/step)]++;
  }
  const result=[];
  for (let i=0;i<grid.length;i++) {
    if (grid[i]<3) continue;
    const queue=[i];
    grid[i]=0;
    let xmin=i%cols,xmax=xmin,ymin=Math.floor(i/cols),ymax=ymin;
    for (let j=0;j<queue.length;j++) {
      const id=queue[j], x=id%cols,y=Math.floor(id/cols);
      xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
      for(let v=Math.max(0,y-1);v<=Math.min(rows-1,y+1);v++) for(let u=Math.max(0,x-1);u<=Math.min(cols-1,x+1);u++){
        const k=v*cols+u;
        if(grid[k]>=3){grid[k]=0;queue.push(k);}
      }
    }
    if(queue.length<8 || (xmax-xmin)<2 || (ymax-ymin)<2) continue;
    const x=Math.max(0,(xmin-1)*step),y=Math.max(0,(ymin-1)*step);
    result.push({x:x/scale,y:y/scale,w:(Math.min(width,(xmax+2)*step)-x)/scale,h:(Math.min(height,(ymax+2)*step)-y)/scale,kind:'image'});
    if(result.length>=8) break;
  }
  return result;
}

function groupImages(images, pageWidth, words) {
  const rows=[];
  for(const image of [...images].sort((a,b)=>a.x-b.x)) {
    const row=rows.find(previous=>{
      const overlap=Math.min(previous.y+previous.h,image.y+image.h)-Math.max(previous.y,image.y);
      const gap=image.x-previous.x-previous.w;
      const gapBox={x:previous.x+previous.w,y:Math.max(previous.y,image.y),w:gap,h:overlap};
      return overlap>=Math.min(previous.h,image.h)*.35 && gap<=pageWidth*.24 &&
        !words.some(word=>overlaps(word,gapBox)>word.w*word.h*.4);
    });
    if(!row){rows.push({...image});continue;}
    const right=Math.max(row.x+row.w,image.x+image.w);
    const bottom=Math.max(row.y+row.h,image.y+image.h);
    row.y=Math.min(row.y,image.y);
    row.w=right-row.x;
    row.h=bottom-row.y;
  }
  return rows;
}

// Estimate skew from horizontal text alignment on a small grayscale sample.
function deskew(source){
  const sample=document.createElement('canvas');
  const factor=Math.min(1,360/Math.max(source.width,source.height));
  sample.width=Math.max(1,Math.round(source.width*factor));
  sample.height=Math.max(1,Math.round(source.height*factor));
  const ctx=sample.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(source,0,0,sample.width,sample.height);
  const {data}=ctx.getImageData(0,0,sample.width,sample.height);
  const points=[];
  for(let y=2;y<sample.height-2;y++) for(let x=2;x<sample.width-2;x++){
    if(data[(y*sample.width+x)*4]<110) points.push([x-sample.width/2,y]);
  }
  const bins=new Uint32Array(sample.height+100);
  const score=angle=>{
    bins.fill(0);
    const slope=Math.tan(angle*Math.PI/180);
    for(const [x,y] of points) bins[Math.round(y-x*slope)+50]++;
    return bins.reduce((sum,n)=>sum+n*n,0);
  };
  let best=0, baseline=score(0), peak=baseline;
  if(points.length>=100) for(let angle=-6;angle<=6;angle+=.5){
    if(!angle) continue;
    const candidate=score(angle);
    if(candidate>peak){best=angle;peak=candidate;}
  }
  sample.width=sample.height=0;
  if(Math.abs(best)<.5||peak<baseline*1.04) return {canvas:source,restore:word=>word,angle:0};
  const angle=best*Math.PI/180;
  const canvas=document.createElement('canvas');
  canvas.width=source.width;
  canvas.height=source.height;
  const rotated=canvas.getContext('2d');
  rotated.fillStyle='white';
  rotated.fillRect(0,0,canvas.width,canvas.height);
  rotated.translate(canvas.width/2,canvas.height/2);
  rotated.rotate(-angle);
  rotated.drawImage(source,-canvas.width/2,-canvas.height/2);
  return {canvas,angle:best,restore:(word,scale)=>{
    const cx=canvas.width/(2*scale),cy=canvas.height/(2*scale);
    const x=word.x+word.w/2-cx,y=word.y+word.h/2-cy;
    return {...word,x:cx+x*Math.cos(angle)-y*Math.sin(angle)-word.w/2,
      y:cy+x*Math.sin(angle)+y*Math.cos(angle)-word.h/2};
  }};
}

export async function analyzePage(page,{mode,reference,marked,ocr,signal,charge,tablesOnly=false}) {
  const {width,height}=page.getViewport({scale:1});
  if(mode==='exact') {
    if(Math.min(width,height)<72 || Math.max(width,height)>1584) {
      throw new Error('Khổ trang vượt giới hạn 1–22 inch của chế độ giữ nguyên khổ.');
    }
    const canvas=document.createElement('canvas');
    try {
      await render(page,canvas,Math.max(width,height)*240/72,signal);
      const data=await encode(canvas,'image/png');
      check(signal);
      charge(data.byteLength);
      return {width,height,blocks:[],pageImage:data,warnings:[]};
    } finally {canvas.width=canvas.height=0;page.cleanup();}
  }
  const vp=page.getViewport({scale:1});
  const content=await page.getTextContent();
  check(signal);
  if(content.items.length>limits.pageItems) throw new Error('Trang có quá nhiều thành phần chữ để chuyển an toàn.');
  const native=pdfWords(content,vp);
  const ops=await page.getOperatorList();
  check(signal);
  const embedded=imageRects(ops,pdfjs,vp);
  const covers=embedded.some(r=>r.w*r.h>width*height*.5);
  const type=classify(native,covers);
  const warnings=[];
  if(native.some(word=>word.text.includes('�'))) warnings.push('Một số ký tự trong lớp chữ PDF bị lỗi mã và được đánh dấu �. Hãy so với PDF gốc và sửa trước khi xuất.');
  const source=document.createElement('canvas');
  try {
    let words=native, grids=[], scale, regions=[];
    if(mode!=='fast') {
      const needsOcr=type==='scan'||type==='empty'||type==='mixed'&&(mode==='advanced'||tablesOnly);
      scale=await render(page,source,needsOcr?2800:1750,signal);
      grids=detectGrid(source,scale,tablesOnly);
      if(needsOcr) {
        const prepared=mode==='advanced'?prepareOcr(source):source;
        const straight=deskew(prepared);
        try {
          if(!grids.length&&straight.angle&&Math.abs(straight.angle)<=2.5){
            grids=detectGrid(straight.canvas,scale,tablesOnly).map(grid=>{
              const x=(grid.xs[0]+grid.xs.at(-1))/2,y=(grid.ys[0]+grid.ys.at(-1))/2;
              return {...grid,xs:grid.xs.map(value=>straight.restore({x:value,y,w:0,h:0},scale).x),
                ys:grid.ys.map(value=>straight.restore({x,y:value,w:0,h:0},scale).y)};
            });
          }
          const recognized=await ocr.recognize(straight.canvas);
          const candidates=ocrWords(recognized.blocks,scale).map(word=>straight.restore(word,scale));
          if(straight.angle) warnings.push('Đã căn nghiêng ảnh dành cho OCR khoảng '+straight.angle+'°.');
          if (type==='mixed') {
            words=[...native,...candidates.filter(w=>!native.some(n=>overlaps(w,n)>w.w*w.h*.25))];
          } else words=candidates;
          if (words.length) warnings.push('Trang có chữ nhận diện tự động. Hãy kiểm tra dấu tiếng Việt, tên riêng và số liệu.');
          if (!words.length) warnings.push('OCR không tìm thấy chữ để chỉnh sửa.');
          if (recognized.confidence<80 || words.some(w=>w.confidence<70)) warnings.push('Có chữ OCR độ tin cậy thấp. Hãy đối chiếu với PDF gốc.');
        } finally {
          if(straight.canvas!==prepared) straight.canvas.width=straight.canvas.height=0;
          if(prepared!==source) prepared.width=prepared.height=0;
        }
      }
      if (tablesOnly) {
        if(words.length>limits.pageItems) throw new Error('Trang có quá nhiều thành phần chữ.');
        return {width,height,type,warnings,blocks:reconstruct(words,grids,[],width,{tablesOnly:true})};
      }
      const requested=marked.map(r=>({...r,x:r.x*width,y:r.y*height,w:r.w*width,h:r.h*height,manual:true}));
      const manual=requested.filter(rect=>rect.kind!=='ocr');
      for(const rect of requested.filter(rect=>rect.kind==='ocr')){
        check(signal);
        const crop=cropped(source,rect,scale);
        const prepared=prepareOcr(crop);
        try {
          const read=await ocr.recognize(prepared,true);
          const candidates=ocrWords(read.blocks,crop.width/rect.w);
          if(!candidates.length){
            warnings.push('Vùng nhận diện lại không tìm thấy chữ. Giữ kết quả ban đầu.');
            continue;
          }
          words=words.filter(word=>overlaps(word,rect)<word.w*word.h*.55);
          words.push(...candidates.map(word=>({...word,x:word.x+rect.x,y:word.y+rect.y})));
          warnings.push('Đã nhận diện lại một vùng. Hãy đối chiếu chữ và số với ảnh gốc.');
        } finally {crop.width=crop.height=prepared.width=prepared.height=0;}
      }
      const art=embedded.filter(r=>r.w*r.h<width*height*.5);
      const auto=[...groupImages(art,width,words),...authenticity(source,scale).map(rect=>({...rect,manual:needsOcr})),...formulaRects(words,width,height)];
      regions=[...manual,...auto.filter((r,i)=>![...manual,...auto.slice(0,i)].some(a=>overlaps(r,a)>.6*Math.min(r.w*r.h,a.w*a.h)))].slice(0,20);
      for(const rect of regions) {
        check(signal);
        const crop=cropped(source,rect,scale);
        try {
          if(rect.kind==='handwriting'){
            const read=await ocr.recognize(crop,true);
            const accepted=read.confidence>=85 && read.text.trim();
            rect.transcription=accepted ? read.text.trim() : '';
            warnings.push(`Chữ viết tay thử nghiệm · độ tin cậy ${Math.max(0,Math.round(read.confidence||0))}%. Đã giữ ảnh gốc.`);
          }
          rect.data=await encode(crop,'image/png');
          charge(rect.data.length);
        } finally {crop.width=crop.height=0;}
      }
      if(needsOcr&&!grids.length) warnings.push('Chưa nhận ra bảng có đường kẻ đủ rõ. Nếu trang có bảng, hãy khoanh vùng và chọn giữ ảnh gốc để tránh xuất sai cấu trúc.');
      if (covers && !reference) warnings.push('Ảnh nền toàn trang có thể chứa dấu, chữ ký hoặc hình chìm. Bật ảnh đối chiếu để lưu toàn bộ.');
      if (native.some(w=>w.angled)) warnings.push('Có chữ xoay hoặc chữ chìm. Xem ảnh đối chiếu hoặc khoanh vùng để giữ riêng trong Word.');
    } else {
      if(type==='scan'||type==='empty') warnings.push('Trang không có đủ lớp chữ. Chọn Giữ bố cục để chạy OCR.');
      if(marked.length) warnings.push('Chế độ Nhanh bỏ qua các vùng đã khoanh. Chọn Giữ bố cục để xuất ảnh gốc.');
    }
    if(words.length>limits.pageItems) throw new Error('Trang có quá nhiều thành phần chữ để chuyển an toàn.');
    const blocks=reconstruct(words,grids,regions,width);
    for (const rect of regions) blocks.push({...rect,type:'image'});
    blocks.sort((a,b)=>a.y-b.y || a.x-b.x);
    let original=null;
    if(reference && mode!=='fast') {
      const crop=cropped(source,{x:0,y:0,w:width,h:height},scale,1500);
      try {
        original=await encode(crop,'image/jpeg',.9);
        charge(original.length);
      } finally {crop.width=crop.height=0;}
    }
    return {width,height,type,blocks,original,warnings};
  } finally {source.width=source.height=0;page.cleanup();}
}
