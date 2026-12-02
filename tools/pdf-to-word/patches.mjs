// Coordinates are PDF.js viewport points (top-left), independent of canvas resolution.
export function editsFor(record) {
  const edits=[];
  for(const [i,block] of record.blocks.entries()){
    const original=record.baseline[i];
    if(block.type==='text' && original.text!==block.text){
      const before=original.text.split('\t'), parts=block.text.split('\t');
      const starts=[block.x,...(block.stops||[])];
      if(parts.length!==before.length) throw new Error('Giữ nguyên các dấu Tab phân cách trong dòng đã sửa.');
      parts.forEach((text,j)=>{
        if(text===before[j]) return;
        const x=starts[j], end=starts[j+1]??block.x+block.width;
        edits.push({x,y:block.y,w:end-x,h:block.h*1.16,text,size:block.h,bold:block.bold});
      });
    }
    if(block.type==='table'){
      if(JSON.stringify([block.spans,block.columns,block.heights])!==original.geometry)
        throw new Error('Thay đổi cấu trúc bảng chỉ có thể xuất Word. Hãy giữ nguyên cấu trúc để xuất PDF giữ bố cục.');
      let y=block.y;
      block.rows.forEach((row,r)=>{
        let x=block.x, column=0;
        row.forEach((text,c)=>{
          const span=block.spans[r][c];
          const w=block.w*block.columns.slice(column,column+span).reduce((sum,n)=>sum+n,0);
          if(text!==original.rows[r][c]) edits.push({
            x:x+1,y:y+1,w:w-2,h:block.heights[r]-2,text,size:block.textSize||10,center:block.aligns?.[r]?.[c]==='center',
          });
          x+=w;
          column+=span;
        });
        y+=block.heights[r];
      });
    }
  }
  return edits;
}

export function paintEdit(source, viewport, edit){
  const sx=source.width/viewport.width, sy=source.height/viewport.height;
  const x=Math.max(0,Math.floor(edit.x*sx)), y=Math.max(0,Math.floor(edit.y*sy));
  const w=Math.min(source.width-x,Math.ceil(edit.w*sx)), h=Math.min(source.height-y,Math.ceil(edit.h*sy));
  if(w<3||h<3) throw new Error('Vùng chỉnh sửa quá nhỏ để giữ bố cục.');
  const patch=document.createElement('canvas');
  patch.width=w;
  patch.height=h;
  const ctx=patch.getContext('2d');
  // Interpolate nearby scan paper instead of painting a white box over every edit.
  const top=Math.max(0,y-2), bottom=Math.min(source.height-1,y+h+1);
  for(let row=0;row<h;row++){
    ctx.drawImage(source,x,top,w,1,0,row,w,1);
    ctx.globalAlpha=(row+1)/(h+1);
    ctx.drawImage(source,x,bottom,w,1,0,row,w,1);
    ctx.globalAlpha=1;
  }
  const lines=edit.text.split(/\r?\n/);
  const nominal=edit.size*sy;
  const font=size=>ctx.font=(edit.bold?'bold ':'')+size+'px serif';
  font(nominal);
  const widest=Math.max(1,...lines.map(line=>ctx.measureText(line).width));
  const size=Math.min(nominal,(w-2)/widest*nominal,h/(lines.length*1.03));
  if(size<nominal*.65) throw new Error('Nội dung sửa quá dài so với vùng gốc. Hãy rút gọn để giữ bố cục.');
  font(size);
  ctx.fillStyle='#17191d';
  ctx.textBaseline='middle';
  ctx.textAlign=edit.center?'center':'left';
  lines.forEach((line,i)=>ctx.fillText(line,edit.center?w/2:1,(i+.5)*h/lines.length));
  return {patch,x,y,w,h};
}
