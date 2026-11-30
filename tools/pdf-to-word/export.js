importScripts('./vendor/docx.js');
const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,ImageRun,AlignmentType,WidthType,VerticalAlign,HeightRule,HorizontalPositionRelativeFrom,VerticalPositionRelativeFrom,TextWrappingType,Tab,TabStopType}=docx;
const twip = value => Math.round(value*20);
const caption = text => new Paragraph({children:[new TextRun({text,italics:true,size:18})],spacing:{after:80}});
function textRuns(text,options={}) {
  return text.split('\n').map((line,i)=>new TextRun({
    children:line.split('\t').flatMap((part,j)=>j?[new Tab(),part]:[part]),
    break:i?1:undefined,...options,
  }));
}
function img(data,type,w,h,maxWidth,maxHeight,indent=0,before=0) {
  const scale=Math.min(1,maxWidth/w,maxHeight/h);
  return new Paragraph({indent:{left:indent},spacing:{before,after:0},children:[new ImageRun({data,type,transformation:{
    width:Math.max(1,Math.round(w*scale*4/3)),height:Math.max(1,Math.round(h*scale*4/3)),
  }})]});
}
function fullPage({width,height,pageImage}) {
  const w=twip(width), h=twip(height);
  const image=new ImageRun({
    data:pageImage,type:'png',transformation:{width:w/15,height:h/15},
    floating:{
      horizontalPosition:{relative:HorizontalPositionRelativeFrom.PAGE,offset:0},
      verticalPosition:{relative:VerticalPositionRelativeFrom.PAGE,offset:0},
      allowOverlap:true,lockAnchor:true,wrap:{type:TextWrappingType.NONE},
    },
  });
  return {properties:{page:{
    size:{width:Math.min(w,h),height:Math.max(w,h),orientation:w>h?'landscape':'portrait'},
    margin:{top:0,bottom:0,left:0,right:0,header:0,footer:0,gutter:0},
  }},children:[new Paragraph({spacing:{line:20,lineRule:'exact',before:0,after:0},children:[image]})]};
}

function section(page) {
  const {width,height,blocks}=page;
  if(page.pageImage) return [fullPage(page)];
  const w=Math.max(144,Math.min(1440,width));
  const h=Math.max(144,Math.min(1440,height));
  const margin=Math.min(32,w*.075,h*.075);
  const inner=w-margin*2;
  const children=[];
  let previous=margin;
  for (const block of blocks) {
    const before=twip(Math.min(26,Math.max(0,block.y-previous)));
    if(block.type==='text'){
      children.push(new Paragraph({children:textRuns(block.text,{size:Math.round(Math.max(12,Math.min(84,block.h*2))),
        bold:block.bold,highlight:block.uncertain?'yellow':undefined}),
        alignment:block.align==='center'?AlignmentType.CENTER:AlignmentType.LEFT,
        tabStops:block.stops?.map(x=>({type:TabStopType.LEFT,position:twip(Math.max(0,x-margin))})),
        indent:block.align==='center'?undefined:{left:twip(Math.max(0,Math.min(inner*.45,block.x-margin)))},
        spacing:{before,after:0}}));
    } else if(block.type==='table'){
      const gap=Math.min(130,Math.max(0,block.y-previous));
      if(gap>8) children.push(new Paragraph({spacing:{line:twip(gap),lineRule:'exact',before:0,after:0}}));
      const tableWidth=Math.min(block.w,inner);
      children.push(new Table({margins:{left:55,right:55,top:35,bottom:35},width:{size:twip(tableWidth),type:WidthType.DXA},
        indent:{size:twip(Math.max(0,Math.min(inner-tableWidth,block.x-margin))),type:WidthType.DXA},
        columnWidths:block.columns.map(value=>twip(tableWidth*value)),rows:block.rows.map((row,r)=>{
          let offset=0;
          return new TableRow({height:{value:twip(Math.min(144,block.heights[r])),rule:HeightRule.ATLEAST},children:row.map((cell,c)=>{
            const span=block.spans[r][c];
            const fraction=block.columns.slice(offset,offset+span).reduce((sum,value)=>sum+value,0);
            offset+=span;
            return new TableCell({columnSpan:span>1?span:undefined,verticalAlign:VerticalAlign.CENTER,width:{size:twip(tableWidth*fraction),type:WidthType.DXA},
              children:[new Paragraph({alignment:block.aligns?.[r]?.[c]=== 'center'?AlignmentType.CENTER:AlignmentType.LEFT,children:textRuns(cell,{size:Math.round(Math.max(18,Math.min(48,block.textSize*2)))})})]});
          })});
        })}));

    } else {
      const indent=Math.max(0,Math.min(inner-Math.min(inner,block.w),block.x-margin));
      const p=img(block.data,'png',block.w,block.h,inner-indent,h-margin*2-20,twip(indent),before);
      children.push(p);
      if(block.transcription) children.push(caption('Chữ viết tay · cần kiểm tra: '+block.transcription));
    }
    previous=block.y+block.h;
  }
  if(!children.length) children.push(new Paragraph(''));
  const properties={page:{size:{width:twip(Math.min(w,h)),height:twip(Math.max(w,h)),orientation:w>h?'landscape':'portrait'},
    margin:{top:twip(margin),bottom:twip(margin),left:twip(margin),right:twip(margin)}}};
  const sections=[{properties,children}];
  if(page.original) sections.push({properties,children:[caption('Ảnh đối chiếu · trang PDF '+page.number),
    img(page.original,'jpg',width,height,inner,h-margin*2-30)]});
  return sections;
}
self.onmessage=async ({data})=>{
  try {
    const word=new Document({creator:'PDF to Word MaxNgo',styles:{default:{document:{run:{font:'Arial',size:22}}}},
      sections:data.flatMap(section)});
    const buffer=await Packer.toArrayBuffer(word);
    self.postMessage({buffer},[buffer]);
  } catch(error) {self.postMessage({error:error.message});}
};
