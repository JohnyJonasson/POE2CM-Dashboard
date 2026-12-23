const fs=require('node:fs'), assert=require('node:assert/strict');
require('../public/items-tw.js');
const read=file=>fs.readFileSync(require('node:path').join(__dirname,'../public',file),'utf8');
const app=read('app.js').split("$('#search').addEventListener")[0];
const ctx={ITEMS_TW, localStorage:{getItem:()=>null}};
require('node:vm').runInNewContext(app+'\nObject.assign(this,{state,zhName,filteredRows,primaryName,UI})',ctx);
const {state,zhName,filteredRows,primaryName,UI}=ctx;
const flip = (buy,sell,spread,itemStock,baseStock,base='exalted')=>ctx.integerFlip({
  buy:{price:buy,exValue:buy,base,itemStock},sell:{price:sell,exValue:sell,baseStock},spread
});
const batch=flip(.4,.5,25,20,20);
assert.equal(batch.quantity,10);
assert.equal(batch.cost,4);
assert.equal(batch.proceeds,5);
assert.equal(batch.profit,1);
assert.equal(flip(.4,.5,25,20,4),null);
assert.equal(flip(5000,5500,10,1,6000).highCapital,false);
assert.equal(flip(5001,5501,9.998,1,6000).highCapital,true);
assert.equal(flip(501,551,9.98,1,600,'chaos').highCapital,true);
assert.equal(flip(21,24,14.28,1,24,'divine').highCapital,true);
for(const [,key] of read('index.html').matchAll(/data-i18n(?:-html)?="([^"]+)"/g)){
  for(const lang of Object.values(UI)) assert.ok(lang[key],key);
}
for(const [id,name] of Object.entries(ITEMS_TW)) assert.match(zhName({id}),/\p{Script=Han}/u,id);
const row={id:'wisdom',name:'Scroll of Wisdom',twoWay:true};
state.market={rows:[row]};
for(const query of ['知識卷軸','scroll','wisdom']){
  state.search=query;
  assert.equal(filteredRows()[0],row);
}
assert.equal(primaryName(row),'知識卷軸');
state.lang='en';
assert.equal(primaryName(row),row.name);
assert.equal(zhName({id:'unknown',name:'New Rune'}),'New Rune');
console.log(Object.keys(ITEMS_TW).length,'item translations checked');
