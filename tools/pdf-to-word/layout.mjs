const area = ({w,h}) => w*h;
export function overlaps(a,b) {
  return Math.max(0, Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)) *
    Math.max(0, Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
}

export function pdfWords(content, viewport) {
  return content.items.flatMap(item => {
    if (!item.str?.trim()) return [];
    const [a,b,c,d,e,f] = item.transform;
    const [x, y] = viewport.convertToViewportPoint(e,f);
    const h = Math.hypot(c,d)*viewport.scale || 10;
    const angle = viewport.rotation*Math.PI/180 + Math.atan2(-b,a);
    const w = Math.max(item.width*viewport.scale, 1);
    if (Math.abs(Math.sin(angle)) > .25) return [{x,y:y-h,w:h,h:w,text:item.str,angled:true}];
    return [{x,y:y-h*.84,w,h,text:item.str,font:content.styles[item.fontName]?.fontFamily,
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

function boundaries(img, horizontal) {
  const {data,width,height} = img;
  const depth = horizontal ? height : width;
  const length = horizontal ? width : height;
  const min = Math.max(horizontal ? 50 : 24, Math.round(length * (horizontal ? .17 : .032)));
  const found = [];
  for (let axis=0; axis<depth; axis++) {
    let start=0, best=0, left=0, right=0;
    for (let cross=0; cross<=length; cross++) {
      const i = horizontal ? (axis*width+cross)*4 : (cross*width+axis)*4;
      const dark = cross<length && Math.max(data[i],data[i+1],data[i+2]) < 180;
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

export function detectGrid(canvas, scale) {
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  const sample = document.createElement('canvas');
  const factor = Math.min(1,950/Math.max(canvas.width,canvas.height));
  sample.width=Math.max(1,Math.round(canvas.width*factor));
  sample.height=Math.max(1,Math.round(canvas.height*factor));
  const sampled = factor===1 ? ctx : sample.getContext('2d',{willReadFrequently:true});
  if (factor!==1) sampled.drawImage(canvas,0,0,sample.width,sample.height);
  const pixels=sampled.getImageData(0,0,sample.width,sample.height);
  const horizontal=boundaries(pixels,true), vertical=boundaries(pixels,false);
  const groups=[];
  for (const line of horizontal) {
    const group=groups.find(g=>Math.abs(g[0].left-line.left)<6 && Math.abs(g[0].right-line.right)<6);
    if (group) group.push(line); else groups.push([line]);
  }
  sample.width=sample.height=0;
  return groups.filter(g=>g.length>=3 && g.length<=60).flatMap(group=>{
    const first=group[0], last=group.at(-1);
    const complete=v=>v.left<=first.at+4 && v.right>=last.at-4;
    const candidates=vertical.filter(v=>v.at>=first.left-5 && v.at<=first.right+5 &&
      (complete(v) || group.slice(1).some((line,i)=>v.left<=group[i].at+4 && v.right>=line.at-4)));
    const cols=candidates.filter((v,i)=>!i || v.at-candidates[i-1].at>4);
    if (cols.length<3 || cols.length>25 || !complete(cols[0]) || !complete(cols.at(-1)) ||
      Math.abs(cols[0].at-first.left)>6 || Math.abs(cols.at(-1).at-first.right)>6) return [];
    const dark=(x,y)=>{
      if (x<0||x>=pixels.width||y<0||y>=pixels.height) return false;
      const i=(y*pixels.width+x)*4;
      return Math.max(pixels.data[i],pixels.data[i+1],pixels.data[i+2])<180;
    };
    const separators=group.slice(0,-1).map((line,i)=>cols.slice(1,-1).map(col=>{
      let votes=0;
      const x=Math.round(col.at);
      for(let step=1;step<=10;step++) {
        const y=Math.round(line.at+(group[i+1].at-line.at)*step/11);
        if(dark(x-1,y)||dark(x,y)||dark(x+1,y)) votes++;
      }
      return votes>=3;
    }));
    return [{xs:cols.map(v=>v.at/(scale*factor)),ys:group.map(v=>v.at/(scale*factor)),separators}];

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

export function reconstruct(words, grids, regions, pageWidth) {
  const inside = (word, rect) => overlaps(word,rect) > area(word)*.55;
  const available = words.filter(w=>!w.angled && !regions.some(r=>r.manual && inside(w,r)));
  const unmatched=new Set(available);
  const blocks=[];
  for (const {xs,ys,separators} of grids) {
    const rect={x:xs[0],y:ys[0],w:xs.at(-1)-xs[0],h:ys.at(-1)-ys[0]};
    if (!available.some(w=>inside(w,rect))) continue;
    const spans=[];
    const rows=ys.slice(0,-1).map((y,i)=>{
      const row=[], rowSpans=[];
      for(let j=0;j<xs.length-1;){
        const x=xs[j];
        let end=j+1;
        while(end<xs.length-1 && !separators[i][end-1]) end++;
        const cell={x,y,w:xs[end]-x,h:ys[i+1]-y};
        const assigned=[...unmatched].filter(w=>inside(w,cell));
        assigned.forEach(w=>unmatched.delete(w));
        row.push(lines(assigned).map(join).join('\n'));
        rowSpans.push(end-j);
        j=end;
      }
      spans.push(rowSpans);
      return row;
    });
    const heights=ys.slice(0,-1).map((y,i)=>ys[i+1]-y);
    const sizes=available.filter(word=>inside(word,rect)).map(word=>word.h).sort((a,b)=>a-b);
    blocks.push({...rect,type:'table',rows,spans,heights,textSize:sizes[Math.floor(sizes.length/2)],columns:xs.slice(0,-1).map((x,i)=>(xs[i+1]-x)/rect.w)});
  }
  for (const row of lines([...unmatched])) {
    const x=row[0].x, y=Math.min(...row.map(w=>w.y)), h=Math.max(...row.map(w=>w.h));
    const width=row.at(-1).x+row.at(-1).w-x;
    blocks.push({type:'text',x,y,h,width,bold:row.some(w=>w.bold),
      align: width < pageWidth*.83 && Math.abs(x-(pageWidth-x-width))<16 && x>32 ? 'center' : 'left',
      text:join(row), uncertain:row.some(w=>w.confidence<70)});
  }
  return blocks.sort((a,b)=>a.y-b.y || a.x-b.x);
}
