const ui=Object.fromEntries(['file','files','convert','download','status'].map(id=>[id,document.getElementById(id)]));
let sources=[], downloadUrl;

function clearDownload(){
  if(downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl=undefined;
  ui.download.hidden=true;
  ui.download.removeAttribute('href');
}

function selectedPages(value, count){
  if(!value.trim()) return Array.from({length:count},(_,i)=>i);
  const indices=[];
  const seen=new Set();
  for(const part of value.replaceAll('–','-').split(',')){
    const match=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);
    if(!match) throw new Error('Nhập số trang hoặc khoảng, ví dụ 1–3, 5.');
    const first=Number(match[1]), last=Number(match[2]||match[1]);
    if(first<1||last<first||last>count) throw new Error('Khoảng trang nằm ngoài tệp hoặc sai thứ tự.');
    for(let page=first;page<=last;page++){
      if(seen.has(page)) throw new Error('Trang '+page+' đã được chọn hai lần.');
      seen.add(page);
      indices.push(page-1);
    }
  }
  return indices;
}

function showFiles(){
  ui.files.replaceChildren();
  sources.forEach((source,index)=>{
    const item=document.createElement('li');
    const title=document.createElement('strong');
    title.textContent=source.name+' · '+source.count+' trang';
    const label=document.createElement('label');
    label.textContent='Trang cần giữ (để trống để chọn tất cả)';
    const input=document.createElement('input');
    input.placeholder='Ví dụ 1–3, 5';
    input.value=source.range;
    input.maxLength=2000;
    input.addEventListener('input',()=>{source.range=input.value;clearDownload();});
    label.append(input);
    const actions=document.createElement('div');
    actions.className='actions';
    for(const [offset,name] of [[-1,'Đưa lên'],[1,'Đưa xuống']]){
      const button=document.createElement('button');
      button.textContent=name;
      const next=index+offset;
      button.disabled=next<0||next>=sources.length;
      button.addEventListener('click',()=>{
        [sources[index],sources[next]]=[sources[next],sources[index]];
        clearDownload();
        showFiles();
        ui.files.children[next].querySelector('input').focus();
      });
      actions.append(button);
    }
    if(sources.length>1) item.append(title,label,actions);
    else item.append(title,label);
    ui.files.append(item);
  });
}

ui.file.addEventListener('change',async()=>{
  clearDownload();
  ui.file.disabled=ui.convert.disabled=true;
  sources=[];
  showFiles();
  const files=[...ui.file.files];
  try{
    if(!files.length){ui.status.textContent='Chọn một hoặc nhiều tệp PDF để bắt đầu.';return;}
    if(files.length>20||files.reduce((sum,file)=>sum+file.size,0)>50*1024**2)
      throw new Error('Chọn tối đa 20 tệp, tổng dung lượng không quá 50 MB.');
    const next=[];
    let total=0;
    for(const file of files){
      ui.status.textContent='Đang mở '+file.name+'…';
      const pdf=await PDFLib.PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false});
      const count=pdf.getPageCount();
      total+=count;
      if(!count||total>300) throw new Error('Các tệp cần có tổng cộng từ 1 đến 300 trang.');
      next.push({name:file.name,pdf,count,range:''});
    }
    sources=next;
    showFiles();
    ui.status.textContent='Đã mở '+files.length+' tệp, '+total+' trang.';
  }catch(error){
    ui.status.textContent=error.name==='EncryptedPDFError'?'Tệp đang được bảo vệ bằng mật khẩu. Hãy mở khóa trước khi chọn lại.':'Không thể mở tệp. '+error.message;
  }finally{
    ui.file.disabled=false;
    ui.convert.disabled=!sources.length;
  }
});

ui.convert.addEventListener('click',async()=>{
  clearDownload();
  ui.file.disabled=ui.convert.disabled=true;
  ui.files.inert=true;
  try{
    const output=await PDFLib.PDFDocument.create();
    for(const source of sources){
      ui.status.textContent='Đang lấy trang từ '+source.name+'…';
      let indices;
      try{indices=selectedPages(source.range,source.count);}
      catch(error){throw new Error(source.name+' · '+error.message);}
      for(const page of await output.copyPages(source.pdf,indices)) output.addPage(page);
    }
    const bytes=await output.save();
    downloadUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
    ui.download.href=downloadUrl;
    ui.download.download=(sources.length===1?sources[0].name.replace(/\.pdf$/i,'')+'-tach':'pdf-da-gop')+'-MaxNgo.pdf';
    ui.download.hidden=false;
    ui.status.textContent='Đã tạo PDF gồm '+output.getPageCount()+' trang.';
  }catch(error){ui.status.textContent='Không thể tạo PDF. '+error.message;}
  finally{ui.files.inert=false;ui.file.disabled=ui.convert.disabled=false;}
});
