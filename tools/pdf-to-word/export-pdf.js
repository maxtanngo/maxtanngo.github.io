importScripts('./vendor/pdf-lib.min.js','./vendor/fontkit.umd.min.js');
const {PDFDocument,rgb,degrees}=PDFLib;
const ink=rgb(.1,.12,.16);
const asset=name=>fetch(new URL('vendor/standard_fonts/'+name,self.location)).then(response=>{
  if(!response.ok) throw new Error('Không đọc được phông chữ PDF.');
  return response.arrayBuffer();
});
function wrap(value,font,size,width,charset) {
  const normalized=value.normalize('NFC').replaceAll('\t','    ');
  for(const char of normalized) {
    if(char!=='\n'&&char!=='\r'&&!charset.has(char.codePointAt(0))) {
      throw new Error('Phông PDF không có ký tự '+JSON.stringify(char)+'. Hãy sửa ký tự hoặc xuất Word.');
    }
  }
  const lines=[];
  for(const paragraph of normalized.split(/\r?\n/)) {
    let line='';
    for(const token of paragraph.match(/\S+\s*/g)||[]) {
      if(font.widthOfTextAtSize(line+token,size)<=width) {line+=token;continue;}
      if(line){lines.push(line.trimEnd());line='';}
      for(const ch of token) {
        if(line&&font.widthOfTextAtSize(line+ch,size)>width) {lines.push(line.trimEnd());line='';}
        line+=ch;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}
async function addSheet(doc,sheet,fonts) {
  const {width,height}=sheet;
  let page=doc.addPage([width,height]);
  if(sheet.pageImage){
    page.drawImage(await doc.embedPng(sheet.pageImage),{x:0,y:0,width,height});
    return;
  }
  const margin=Math.min(30,width*.07,height*.07);
  const available=width-margin*2;
  let y=height-margin,previous=margin;
  const keep=space=>{
    if(y-space>=margin) return;
    page=doc.addPage([width,height]);
    y=height-margin;
  };
  const text=(value,x,top,size,font,align,room)=>{
    if(!value) return;
    const offset=align==='center'?Math.max(0,(room-font.widthOfTextAtSize(value,size))/2):0;
    page.drawText(value,{x:x+offset,y:top-size,size,font,color:ink});
  };
  for(const block of sheet.blocks) {
    const delta=Math.max(0,block.y-previous);
    y-=Math.min(block.type==='table'?85:24,delta);
    if(block.type==='text'){
      const i=block.bold?1:0;
      const font=fonts[i].font;
      const size=Math.min(40,Math.max(7,block.h));
      const indent=block.align==='center'?0:Math.max(0,Math.min(available*.45,block.x-margin));
      const parts=block.text.split('\t');
      const starts=[margin+indent,...(block.stops||[])];
      if(parts.length<=starts.length&&parts.length>1){
        const columns=parts.map((part,j)=>{
          const span=(starts[j+1]??width-margin)-starts[j]-3;
          return wrap(part,font,size,Math.max(5,span),fonts[i].charset);
        });
        for(let row=0;row<Math.max(...columns.map(col=>col.length));row++){
          keep(size*1.15);
          columns.forEach((col,j)=>text(col[row],starts[j],y,size,font,'left',0));
          y-=size*1.15;
        }
      }else{
        for(const line of wrap(block.text,font,size,available-indent,fonts[i].charset)){
          keep(size*1.15);
          text(line,margin+indent,y,size,font,block.align,available-indent);
          y-=size*1.15;
        }
      }
    } else if(block.type==='table'){
      const font=fonts[0].font;
      const size=Math.min(24,Math.max(8,block.textSize||10));
      const tableWidth=Math.min(block.w,available);
      const left=Math.max(margin,Math.min(width-margin-tableWidth,block.x));
      for(const [r,row] of block.rows.entries()){
        let column=0;
        const cells=row.map((value,c)=>{
          const span=block.spans[r][c];
          const w=tableWidth*block.columns.slice(column,column+span).reduce((sum,n)=>sum+n,0);
          column+=span;
          return {w,lines:wrap(value,font,size,Math.max(4,w-8),fonts[0].charset)};
        });
        const lineHeight=size*1.2;
        const maxLines=Math.max(...cells.map(cell=>cell.lines.length));
        const pageCapacity=Math.max(1,Math.floor((height-margin*2-8)/lineHeight));
        for(let start=0;start<maxLines;start+=pageCapacity){
          const count=Math.min(pageCapacity,maxLines-start);
          const h=Math.min(height-margin*2,Math.max(start===0?block.heights[r]:0,count*lineHeight+8));
          keep(h);
          let x=left;
          for(const [c,cell] of cells.entries()){
            page.drawRectangle({x,y:y-h,width:cell.w,height:h,borderWidth:.6,borderColor:ink});
            cell.lines.slice(start,start+count).forEach((line,i)=>
              text(line,x+4,y-4-i*lineHeight,size,font,block.aligns?.[r]?.[c],cell.w-8));
            x+=cell.w;
          }
          y-=h;
        }
      }
    } else {
      const image=await doc.embedPng(block.data);
      const ratio=Math.min(1,available/block.w,(height-margin*2)/block.h);
      const w=block.w*ratio, h=block.h*ratio;
      keep(h);
      page.drawImage(image,{x:Math.max(margin,Math.min(width-margin-w,block.x)),y:y-h,width:w,height:h});
      y-=h;
      if(block.transcription){
        for(const line of wrap('Chữ viết tay · cần kiểm tra: '+block.transcription,fonts[0].font,10,available,fonts[0].charset)){
          keep(13);
          text(line,margin,y,10,fonts[0].font,'left',available);
          y-=13;
        }
      }
    }
    previous=block.y+block.h;
  }
  if(sheet.original){
    const reference=doc.addPage([width,height]);
    const img=await doc.embedJpg(sheet.original);
    const scale=Math.min(available/img.width,(height-margin*2-22)/img.height);
    const w=img.width*scale,h=img.height*scale;
    reference.drawText('Ảnh đối chiếu · trang PDF '+sheet.number,{x:margin,y:height-margin-10,size:10,font:fonts[0].font,color:ink});
    reference.drawImage(img,{x:(width-w)/2,y:height-margin-22-h,width:w,height:h});
  }
}
self.onmessage=async ({data})=>{
  try{
    const {pages,source,order,rotations,patches=[]}=data;
    const doc=await PDFDocument.create();
    doc.setCreator('PDF to Word MaxNgo');
    doc.registerFontkit(fontkit);
    const needsText=pages.some(sheet=>!sheet.pageImage);
    const fonts=needsText?await Promise.all(['DejaVuSans.ttf','DejaVuSans-Bold.ttf'].map(async name=>{
      const font=await doc.embedFont(await asset(name),{subset:true});
      return {font,charset:new Set(font.getCharacterSet())};
    })):[];
    const angles=new Map(rotations);
    const rotate=(page,number)=>{
      const angle=angles.get(number);
      if(angle) page.setRotation(degrees((page.getRotation().angle+angle)%360));
    };
    if(source){
      const original=await PDFDocument.load(source);
      const changes=new Map(pages.map(sheet=>[sheet.number-1,sheet]));
      const untouched=order.filter(number=>!changes.has(number-1));
      const copies=await doc.copyPages(original,untouched.map(number=>number-1));
      const kept=new Map(untouched.map((number,i)=>[number,copies[i]]));
      for(const number of order){
        const i=number-1;
        const replacement=changes.get(i);
        if(replacement){
          const previous=doc.getPageCount();
          await addSheet(doc,{...replacement,original:null},fonts);
          rotate(doc.getPage(previous),number);
          if(doc.getPageCount()!==previous+1) throw new Error('Trang '+(i+1)+' bị tràn khi xuất. Hãy rút gọn nội dung hoặc tắt giữ trang gốc.');
        }else{
          const page=kept.get(number);
          for(const patch of patches.filter(item=>item.number===number)){
            const [x,y]=patch.origin;
            const angle=Math.atan2(patch.right[1]-y,patch.right[0]-x)*180/Math.PI;
            page.drawImage(await doc.embedPng(patch.png),{
              x,y,width:patch.width,height:patch.height,rotate:degrees(angle),
            });
          }
          rotate(page,number);
          doc.addPage(page);
        }
      }
    }else{
      for(const sheet of pages){
        const start=doc.getPageCount();
        await addSheet(doc,sheet,fonts);
        for(let i=start;i<doc.getPageCount();i++) rotate(doc.getPage(i),sheet.number);
      }
    }
    const bytes=await doc.save();
    self.postMessage({buffer:bytes.buffer},[bytes.buffer]);
  }catch(error){self.postMessage({error:error.message});}
};
