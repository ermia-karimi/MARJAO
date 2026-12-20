const test=require('node:test');
const assert=require('node:assert/strict');
require('./equipment-decision-engine.js');
const E=globalThis.HydraulicEquipmentDecisionEngine;
test('هر پمپ دبی ثابت حفاظت فشار مستقل می‌گیرد',()=>{
 const p=E.analyze({pumps:[{id:'p1',name:'P1',control:'fixed'},{id:'p2',name:'P2',control:'fixed'}],pumpArrangement:'independent'});
 assert.equal(p.circuit.filter(x=>x.key==='reliefValve').length,2);
});
test('در پمپ‌های موازی برای هر خروجی Check Valve پیشنهاد می‌شود',()=>{
 const p=E.analyze({pumps:[{id:'p1',control:'fixed'},{id:'p2',control:'fixed'}],pumpArrangement:'parallel'});
 assert.equal(p.circuit.filter(x=>x.key==='pumpCheck').length,2);
});
test('مصرف‌کننده‌های با فرمان هم‌نام روی دو پمپ مستقل شیر جدا می‌گیرند',()=>{
 const p=E.analyze({pumps:[{id:'p1'},{id:'p2'}],pumpArrangement:'independent',consumers:[{id:'c1',sourcePump:'p1',commandGroup:'g'},{id:'c2',sourcePump:'p2',commandGroup:'g'}]});
 assert.equal(p.groups.length,2);
 assert.equal(p.circuit.filter(x=>x.key==='directionalValve').length,2);
});
test('دو مصرف‌کننده هم‌فرمان روی یک پمپ یک بخش شیر می‌گیرند',()=>{
 const p=E.analyze({pumps:[{id:'p1'}],consumers:[{id:'c1',commandGroup:'g'},{id:'c2',commandGroup:'g'}]});
 assert.equal(p.circuit.filter(x=>x.key==='directionalValve').length,1);
});
test('تجهیزات مشروط به‌عنوان ضروری طبقه‌بندی نمی‌شوند',()=>{
 const p=E.analyze({pumps:[{id:'p1',control:'fixed'}]});
 for(const key of ['pressureFilter','cooler','suctionStrainer']) assert.match(p.conditional.find(x=>x.key===key).status,/مشروط/);
});
test('لوازم پایش از تجهیزات مسیر اصلی جدا هستند',()=>{
 const p=E.analyze({pumps:[{id:'p1',control:'fixed'}]});
 assert.ok(p.auxiliary.some(x=>x.key==='breather'));
 assert.ok(!p.circuit.some(x=>x.key==='breather'));
});
test('گزارش تجهیزات سه دسته مستقل را نمایش می‌دهد',()=>{
 const html=E.reportHtml(E.analyze({pumps:[{id:'p1',control:'fixed'}]}));
 assert.match(html,/تجهیزات عملکردی مدار/);assert.match(html,/تجهیزات مشروط/);assert.match(html,/تجهیزات جانبی/);
});
