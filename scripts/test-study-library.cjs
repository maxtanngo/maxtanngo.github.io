const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path'),base=path.join(__dirname,'../hoc-tap/tai-lieu');
const api=require(path.join(base,'assets/library.js'));
const catalog=JSON.parse(fs.readFileSync(path.join(base,'library.json'),'utf8'));
const records=catalog.documents.map(d=>({...d,search:d.title+' '+d.topics.join(' ')}));
test('Vietnamese search and combined filters',()=>{
 assert.equal(api.normalize('LỚP 9 – ĐƯỜNG CAO'),'lop 9 – duong cao');
 assert.equal(records.filter(d=>api.matches(d,{})).length,18);
 assert.equal(records.filter(d=>api.matches(d,{grade:'1'})).length,2);
 assert.equal(records.filter(d=>api.matches(d,{grade:'9',kind:'so-tay',semester:'1',subject:'toan'})).length,1);
 assert.equal(records.filter(d=>api.matches(d,{semester:'2'})).length,0);
 assert.equal(records.filter(d=>api.matches(d,{subject:'tieng-anh'})).length,0);
 assert.equal(records.filter(d=>api.matches(d,{grade:'9',q:'luong giac'})).length,1);
 assert.equal(records.filter(d=>api.matches(d,{q:'<script>'})).length,0);
});
test('Page validation never permits out-of-range indices',()=>{
 for(const x of ['0','-1','9','2.5','abc','Infinity',''])assert.equal(api.validPage(x,8),null);
 assert.equal(api.validPage('1',8),1);assert.equal(api.validPage('8',8),8);
});
function element(){return {hidden:false,disabled:false,value:'1',textContent:'',alt:'',src:'',complete:true,naturalWidth:1100,scrollTop:0,scrollLeft:0,events:{},attrs:{},addEventListener(e,f){this.events[e]=f},setAttribute(k,v){this.attrs[k]=v},classList:{on:false,toggle(){return this.on=!this.on}}};}
test('Reader next/previous, typed page, zoom and image failure fallback',()=>{
 const nodes={};['image','previous','next','number','status','error','stage','zoom'].forEach(k=>nodes[k]=element());
 const selectors={'[data-page-image]':'image','[data-page-previous]':'previous','[data-page-next]':'next','[data-page-number]':'number','[data-page-status]':'status','[data-page-error]':'error','[data-page-stage]':'stage','[data-page-zoom]':'zoom'};
 const controls=[element(),element()];const viewer={querySelector:s=>nodes[selectors[s]],querySelectorAll:()=>controls};
 const document={querySelector:s=>s==='[data-pdf-reader]'?viewer:null,getElementById:()=>({textContent:JSON.stringify({title:'Test',previews:['/1.jpg','/2.jpg','/3.jpg']})})};
 vm.runInNewContext(fs.readFileSync(path.join(base,'assets/library.js'),'utf8'),{window:{document}});
 assert.equal(nodes.previous.disabled,true);assert.equal(controls[0].hidden,false);
 nodes.next.events.click();assert.equal(nodes.image.src,'/2.jpg');assert.equal(nodes.number.value,2);
 nodes.number.value='3';nodes.number.events.change();assert.equal(nodes.next.disabled,true);assert.equal(nodes.image.src,'/3.jpg');
 nodes.previous.events.click();assert.equal(nodes.image.src,'/2.jpg');
 nodes.number.value='100';nodes.number.events.change();assert.equal(nodes.number.value,2);assert.match(nodes.status.textContent,/1 đến 3/);
 nodes.zoom.events.click();assert.equal(nodes.zoom.attrs['aria-pressed'],'true');
 nodes.image.events.error();assert.equal(nodes.error.hidden,false);assert.equal(nodes.image.hidden,true);
 nodes.previous.events.click();nodes.image.events.load();assert.equal(nodes.error.hidden,true);assert.equal(nodes.image.hidden,false);assert.match(nodes.status.textContent,/1 \/ 3/);
});
