const area = ({w,h}) => w*h;
export function overlaps(a,b) {
  return Math.max(0, Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)) *
    Math.max(0, Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
}

export function pdfWords(content, viewport) {
  return content.items.flatMap(item => {
    if (!item.str?.trim()) return [];
    const text=item.str.replace(/\u0000/g,'�').normalize('NFC');
    const [a,b,c,d,e,f] = item.transform;
    const [x, y] = viewport.convertToViewportPoint(e,f);
    const h = Math.hypot(c,d)*viewport.scale || 10;
    const angle = viewport.rotation*Math.PI/180 + Math.atan2(-b,a);
    const w = Math.max(item.width*viewport.scale, 1);
    if (Math.abs(Math.sin(angle)) > .25) return [{x,y:y-h,w:h,h:w,text,angled:true}];
    return [{x,y:y-h*.84,w,h,text,font:content.styles[item.fontName]?.fontFamily,
      bold:/bold/i.test(item.fontName + ' ' + content.styles[item.fontName]?.fontFamily)}];
  });
}

export function ocrWords(blocks, scale) {
  return (blocks || []).flatMap(block => (block.paragraphs || []).flatMap(p =>
    (p.lines || []).flatMap(line => (line.words || []).map(({text,confidence,bbox:b}) => (
      {text,confidence,x:b.x0/scale,y:b.y0/scale,w:(b.x1-b.x0)/scale,h:(b.y1-b.y0)/scale}
    ))))).filter(w => w.text.trim());
}

function lines(words) {
  const rows = [];
  for (const word of [...words].sort((a,b) => a.y+a.h/2-b.y-b.h/2)) {
    const last = rows.at(-1);
    const center = word.y+word.h/2;
    if (last && Math.abs(center-last.center) <= Math.max(2,Math.min(word.h,last.h)*.47)) {
      last.words.push(word);
    } else {
      rows.push({center, h:word.h, words:[word]});
    }
  }
  return rows.map(row => row.words.sort((a,b) => a.x-b.x));
}

function join(words) {
  return words.map((word,i) => {
    const last = words[i-1];
    const gap = last ? word.x-last.x-last.w : 0;
    return (last && gap > Math.min(last.h,word.h)*.13 ? ' ' : '') + word.text;
  }).join('').trim();
}

function horizontalBoundaries(img) {
  const {data,width,height} = img;
  const min = Math.max(50, Math.round(width*.17));
  const found = [];
  for (let axis=0; axis<height; axis++) {
    let start=0, best=0, left=0, right=0;
    for (let cross=0; cross<=width; cross++) {
      const i = (axis*width+cross)*4;
      const dark = cross<width && Math.max(data[i],data[i+1],data[i+2]) < 220;
      if (dark) continue;
      if (cross-start>best) { best=cross-start; left=start; right=cross; }
      start=cross+1;
    }
    if (best<min) continue;
    const last = found.at(-1);
    if (last && axis-last.end<=2) {
      last.end=axis;
      if (right-left>last.right-last.left) Object.assign(last,{left,right});
    } else found.push({begin:axis,end:axis,left,right});
  }
  return found.map(line => ({...line,at:(line.begin+line.end)/2}));
}

export function detectGrid(canvas, scale, tablesOnly=false) {
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  const sample = document.createElement('canvas');
  const factor = Math.min(1,1500/Math.max(canvas.width,canvas.height));
  sample.width=Math.max(1,Math.round(canvas.width*factor));
  sample.height=Math.max(1,Math.round(canvas.height*factor));
  const sampled = factor===1 ? ctx : sample.getContext('2d',{willReadFrequently:true});
  if (factor!==1) sampled.drawImage(canvas,0,0,sample.width,sample.height);
  const pixels=sampled.getImageData(0,0,sample.width,sample.height);
  const horizontal=horizontalBoundaries(pixels);
  const groups=[];
  for (const line of horizontal) {
    const group=groups.find(g=>Math.abs(g[0].left-line.left)<6 && Math.abs(g[0].right-line.right)<6);
    if (group) group.push(line); else groups.push([line]);
  }
  sample.width=sample.height=0;
  const dark=(x,y)=>{
    if (x<0||x>=pixels.width||y<0||y>=pixels.height) return false;
    const i=(y*pixels.width+x)*4;
    return Math.max(pixels.data[i],pixels.data[i+1],pixels.data[i+2])<220;
  };
  const separator=(a,b,painted)=>{
    let votes=0;
    for(let step=1;step<=12;step++){
      if(painted(Math.round(a+(b-a)*step/13))) votes++;
    }
    return votes>=10;
  };
  const regions=tablesOnly ? groups.flatMap(group=>{
    const parts=[];
    for(const line of group){
      const part=parts.at(-1), previous=part?.at(-1);
      const connected=previous && [line.left,line.right-1].every(x=>
        separator(previous.at,line.at,y=>[-2,-1,0,1,2].some(offset=>dark(x+offset,y))));
      if(connected) part.push(line);
      else parts.push([line]);
    }
    return parts;
  }) : groups;
  return regions.filter(g=>g.length>=3 && g.length<=60).flatMap(group=>{
    const first=group[0];
    const cols=[];
    for(let x=Math.max(0,first.left-4);x<=Math.min(pixels.width-1,first.right+4);x++){
      const segments=group.slice(0,-1).map((line,i)=>{
        return separator(line.at,group[i+1].at,y=>dark(x,y));
      });
      const score=segments.filter(Boolean).length;
      if(!score) continue;
      const last=cols.at(-1);
      if(last&&x-last.end<=2){
        last.end=x;
        if(score>last.score) Object.assign(last,{at:x,segments,score});
      } else cols.push({at:x,end:x,segments,score});
    }
    const edges=cols.filter(col=>col.at>=first.left-4 && col.at<first.right+4);
    if(edges.length<3||edges.length>25||
       Math.abs(edges[0].at-first.left)>6||Math.abs(edges.at(-1).at-first.right)>6||
       edges[0].score!==group.length-1||edges.at(-1).score!==group.length-1||
       edges.some((edge,i)=>i&&edge.at-edges[i-1].at<8)) return [];
    const boundaries=group.map(line=>({y:line.at,segments:edges.slice(1).map(()=>true)}));
    if(tablesOnly){
      for(let i=1;i<group.length;i++){
        const partial=[];
        for(let y=Math.ceil(group[i-1].at)+8;y<=group[i].at-8;y++){
          const segments=edges.slice(1).map((edge,j)=>
            separator(edges[j].at,edge.at,x=>dark(x,y)));
          if(!segments.includes(true)||!segments.includes(false)) continue;
          const prior=partial.at(-1);
          if(prior&&y-prior.end<=2) {
            prior.end=y;
            if(segments.filter(Boolean).length>prior.segments.filter(Boolean).length) Object.assign(prior,{y,segments});
          } else partial.push({y,end:y,segments});
        }
        for(const line of partial){
          if(line.end-line.y>5 || boundaries.some(other=>Math.abs(other.y-line.y)<8)) continue;
          boundaries.push(line);
        }
      }
      boundaries.sort((a,b)=>a.y-b.y);
      if(boundaries.length>60) return [];
    }
    const separators=boundaries.slice(0,-1).map((line,i)=>edges.slice(1,-1).map(col=>
      tablesOnly ? separator(line.y,boundaries[i+1].y,y=>[-1,0,1].some(offset=>dark(col.at+offset,y))) : col.segments[i]));
    return [{xs:edges.map(v=>v.at/(scale*factor)),ys:boundaries.map(v=>v.y/(scale*factor)),separators,
      ...(tablesOnly ? {horizontal:boundaries.map(v=>v.segments)} : {})}];

  });
}

export function imageRects(operations, transforms, viewport) {
  const {OPS,Util} = transforms;
  let matrix=[1,0,0,1,0,0], stack=[];
  const images=[];
  for (let i=0; i<operations.fnArray.length; i++) {
    const op=operations.fnArray[i], args=operations.argsArray[i];
    if (op===OPS.save) stack.push(matrix);
    if (op===OPS.restore) matrix=stack.pop() || matrix;
    if (op===OPS.transform) matrix=Util.transform(matrix,args);
    if (op===OPS.paintFormXObjectBegin) {
      stack.push(matrix);
      if (args?.[0]) matrix=Util.transform(matrix,args[0]);
    }
    if (op===OPS.paintFormXObjectEnd) matrix=stack.pop() || matrix;
    if (![OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintImageMaskXObject].includes(op)) continue;
    const m=Util.transform(viewport.transform,matrix);
    const corners=[[m[4],m[5]],[m[0]+m[4],m[1]+m[5]],[m[2]+m[4],m[3]+m[5]],[m[0]+m[2]+m[4],m[1]+m[3]+m[5]]];
    const xs=corners.map(p=>p[0]), ys=corners.map(p=>p[1]);
    const x=Math.max(0,Math.min(...xs)), y=Math.max(0,Math.min(...ys));
    const w=Math.min(viewport.width,Math.max(...xs))-x, h=Math.min(viewport.height,Math.max(...ys))-y;
    if (w>15 && h>12) images.push({x,y,w,h,kind:'image'});
    if (images.length===60) break;
  }
  return images;
}

export function formulaRects(words, width, height) {
  return lines(words.filter(word=>!word.angled)).flatMap(row=>{
    const text=join(row);
    if (text.length>110 || !/^[\s\dA-Za-zα-ωΑ-Ω∑∫√∞π²³⁰¹⁴-⁹⁺⁻⁼⁽⁾₀-₉₊₋+−–×÷*/^=≈≠≤≥<>()[\]{}.,|]+$/u.test(text)) return [];
    const equation=/[=≈≠≤≥]/u.test(text) && /[+−×÷*/^²³⁴-⁹]/u.test(text);
    if (!equation && !/[∑∫√]/u.test(text)) return [];
    if (/[A-Za-z]{4,}/u.test(text)) return [];
    const pad=Math.max(5,Math.max(...row.map(word=>word.h))*.35);
    const x=Math.max(0,Math.min(...row.map(word=>word.x))-pad);
    const y=Math.max(0,Math.min(...row.map(word=>word.y))-pad);
    const right=Math.min(width,Math.max(...row.map(word=>word.x+word.w))+pad);
    const bottom=Math.min(height,Math.max(...row.map(word=>word.y+word.h))+pad);
    return right>x&&bottom>y ? [{x,y,w:right-x,h:bottom-y,kind:'formula',manual:true}] : [];
  }).slice(0,8);
}

export function reconstruct(words, grids, regions, pageWidth, {tablesOnly=false}={}) {
  const inside = (word, rect) => overlaps(word,rect) > area(word)*.55;
  const available = words.filter(w=>!w.angled && !regions.some(r=>r.manual && inside(w,r)));
  const unmatched=new Set(available);
  const blocks=[];
  for (const {xs,ys,separators,horizontal} of grids) {
    const rect={x:xs[0],y:ys[0],w:xs.at(-1)-xs[0],h:ys.at(-1)-ys[0]};
    if (!available.some(w=>inside(w,rect))) continue;
    const spans=[], aligns=[], confidence=[], cells=[];
    const covered=Array.from({length:ys.length-1},()=>new Set());
    const spanEnd=(i,j)=>{
      let end=j+1;
      while(end<xs.length-1&&!separators[i][end-1]) end++;
      return end;
    };
    const rows=ys.slice(0,-1).map((y,i)=>{
      const row=[], rowSpans=[], rowAligns=[], rowConfidence=[], rowCells=[];
      for(let j=0;j<xs.length-1;){
        if (covered[i].has(j)) {j++; continue;}
        const x=xs[j], end=spanEnd(i,j);
        let bottom=i+1;
        while(horizontal && bottom<ys.length-1 &&
          horizontal[bottom].slice(j,end).every(segment=>!segment) &&
          (j===0 || separators[bottom][j-1]) && spanEnd(bottom,j)===end &&
          !covered[bottom].has(j)){
          for(let column=j;column<end;column++) covered[bottom].add(column);
          bottom++;
        }
        const cell={x,y,w:xs[end]-x,h:ys[bottom]-y};
        if(tablesOnly) rowCells.push({...cell,column:j,rowspan:bottom-i});
        const assigned=[...unmatched].filter(w=>inside(w,cell));
        assigned.forEach(w=>unmatched.delete(w));
        if (tablesOnly) {
          const scores=assigned.map(word=>word.confidence).filter(Number.isFinite);
          rowConfidence.push({
            score:scores.length ? Math.min(...scores) : null,
            uncertain:!assigned.length || scores.some(score=>score<80) || assigned.some(word=>word.text.includes('�')),
          });
        }
        row.push(lines(assigned).map(join).join('\n'));
        rowSpans.push(end-j);
        const left=Math.min(...assigned.map(w=>w.x))-x;
        const right=x+cell.w-Math.max(...assigned.map(w=>w.x+w.w));
        rowAligns.push(assigned.length && Math.abs(left-right)<Math.min(12,cell.w*.2) ? 'center' : 'left');
        j=end;
      }
      spans.push(rowSpans);
      aligns.push(rowAligns);
      if(tablesOnly){confidence.push(rowConfidence); cells.push(rowCells);}
      return row;
    });
    const heights=ys.slice(0,-1).map((y,i)=>ys[i+1]-y);
    const sizes=available.filter(word=>inside(word,rect)).map(word=>word.h).sort((a,b)=>a-b);
    blocks.push({...rect,type:'table',rows,spans,...(tablesOnly ? {confidence,cells} : {}),aligns,heights,textSize:sizes[Math.floor(sizes.length/2)],columns:xs.slice(0,-1).map((x,i)=>(xs[i+1]-x)/rect.w)});
  }
  if(tablesOnly) return blocks;
  for (const row of lines([...unmatched])) {
    const x=row[0].x, y=Math.min(...row.map(w=>w.y)), h=Math.max(...row.map(w=>w.h));
    const width=row.at(-1).x+row.at(-1).w-x;
    const chunks=[[]];
    for(const word of row){
      const previous=chunks.at(-1).at(-1);
      if(previous&&word.x-previous.x-previous.w>Math.max(40,h*4)) chunks.push([]);
      chunks.at(-1).push(word);
    }
    const stops=chunks.slice(1).map(chunk=>chunk[0].x);
    blocks.push({type:'text',x,y,h,width,bold:row.some(w=>w.bold),stops,
      align: !stops.length && width < pageWidth*.83 && Math.abs(x-(pageWidth-x-width))<16 && x>32 ? 'center' : 'left',
      text:chunks.map(join).join('\t'), uncertain:row.some(w=>w.confidence<70||w.text.includes('�'))});
  }
  return blocks.sort((a,b)=>a.y-b.y || a.x-b.x);
}
