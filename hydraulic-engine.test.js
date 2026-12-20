const test = require('node:test');
const assert = require('node:assert/strict');
require('./hydraulic-engine.js');
const Engine = globalThis.HydraulicSystemEngine;

const base = (consumers=[{id:'c1',name:'C1',q:20,p:100,state:1,commandGroup:'1'}], extra={}) => Engine.analyze({consumers,pumps:[{id:'p1',q:40,p:180,control:'fixed'}],pumpControl:'fixed',pumpArrangement:'single',...extra});
const keys = r => r.recommendations.map(x=>x.key);
const codes = r => r.validation.map(x=>x.code);

test('T01 دو جک با فرمان مشترک یک بخش کنترلی دارند',()=>{
 const r=base([{id:'a',q:10,p:100,state:1,commandGroup:'g1'},{id:'b',q:12,p:100,state:1,commandGroup:'g1'}]);
 assert.equal(r.calculations.directionalSectionCount,1); assert.equal(r.calculations.actuatorCount,2);
});
test('T02 دو جک مستقل دو بخش کنترلی دارند',()=>{
 const r=base([{id:'a',q:10,p:100,commandGroup:'g1'},{id:'b',q:12,p:100,commandGroup:'g2'}]);
 assert.equal(r.calculations.directionalSectionCount,2);
});
test('T03 دو مصرف‌کننده مشترک و یک مستقل دو بخش دارند',()=>{
 const r=base([{id:'a',q:10,p:100,commandGroup:'g1'},{id:'b',q:10,p:100,commandGroup:'g1'},{id:'c',q:8,p:100,commandGroup:'g2'}]);
 assert.equal(r.calculations.directionalSectionCount,2);
});
test('T04 سه عملکرد مستقل سه بخش دارند',()=>{
 const r=base([1,2,3].map(i=>({id:`c${i}`,q:5,p:100,commandGroup:`g${i}`})));
 assert.equal(r.calculations.directionalSectionCount,3);
});
test('T05 چند پمپ مستقل بدون تخصیص مصرف‌کننده هشدار می‌دهد',()=>{
 const r=base([{id:'a',q:10,p:100,commandGroup:'g1'}],{pumps:[{id:'p1',q:20,p:180},{id:'p2',q:20,p:180}],pumpArrangement:'independent'});
 assert.ok(codes(r).includes('UNASSIGNED_SOURCE'));
});
test('T06 چند ورودی فشار به مجموعه شیر نیازمند سازگاری Mid-Inlet است',()=>{
 const r=base([{id:'a',q:10,p:100}],{pumps:[{id:'p1',q:20,p:180},{id:'p2',q:20,p:180}],pumpArrangement:'multi-inlet'});
 assert.ok(r.warnings.some(x=>x.includes('Mid-Inlet')));
});
test('T07 پمپ‌های موازی Check Valve خروجی می‌خواهند',()=>{
 const r=base([{id:'a',q:10,p:100}],{pumps:[{id:'p1',q:20,p:180},{id:'p2',q:20,p:180}],pumpArrangement:'parallel'});
 assert.ok(keys(r).includes('pumpCheck'));
});
test('T08 ظرفیت منبع برای چند مصرف‌کننده بررسی می‌شود',()=>{
 const r=base([{id:'a',q:20,p:100,state:1},{id:'b',q:20,p:100,state:1}],{pumps:[{id:'p1',q:25,p:180}]});
 assert.ok(codes(r).includes('FLOW_DEFICIT'));
});
test('T09 اختلاف بار در مصرف‌کننده‌های هم‌زمان گزارش می‌شود',()=>{
 const r=base([{id:'a',q:10,p:180,state:1},{id:'b',q:10,p:80,state:1}]);
 assert.ok(keys(r).includes('pressureReducer'));
});
test('T10 اتصال سری واقعی از فرمان مشترک تفکیک می‌شود',()=>{
 const r=base([{id:'a',q:10,p:100,connection:'series-real'}]);
 assert.ok(r.warnings.some(x=>x.includes('سری واقعی')));
});
test('T11 سنکرون‌سازی با Flow Divider و داده سطح مؤثر بررسی می‌شود',()=>{
 const r=base([{id:'a',q:10,p:100,requiredSynchronization:'precise'},{id:'b',q:10,p:100,requiredSynchronization:'precise'}]);
 assert.ok(keys(r).includes('flowDivider')); assert.ok(codes(r).includes('SYNC_AREA_MISSING'));
});
test('T12 کمبود دبی محاسبه می‌شود',()=>{
 const r=base([{id:'a',q:60,p:100}],{pumps:[{id:'p1',q:30,p:180}]});
 assert.equal(r.calculations.flowDeficit,30);
});
test('T13 LS با پمپ سازگار پیشنهاد می‌شود',()=>{
 const r=base([{id:'a',q:10,p:100}],{pumps:[{id:'p1',q:30,p:180,lsCompatible:true}],loadSensing:true});
 assert.ok(keys(r).includes('loadSensing'));
});
test('T14 LS بدون سازگاری پمپ تأیید نمی‌شود',()=>{
 const r=base([{id:'a',q:10,p:100}],{loadSensing:true});
 assert.ok(codes(r).includes('LS_COMPATIBILITY'));
});
test('T15 جبران فشار از نوع Pre یا Post ثبت می‌شود',()=>{
 const r=base(undefined,{pressureCompensation:'pre'});
 assert.ok(keys(r).includes('pressureCompensator'));
});
test('T16 جبران فشار کمبود دبی را رفع نمی‌کند',()=>{
 const r=base([{id:'a',q:60,p:100}],{pumps:[{id:'p1',q:20,p:180}],pressureCompensation:'post'});
 assert.ok(codes(r).includes('FLOW_DEFICIT'));
});
test('T17 Flow Sharing مستقل از LS پیشنهاد می‌شود',()=>{
 const r=base(undefined,{flowSharing:true});
 assert.ok(keys(r).includes('flowSharing'));
});
test('T18 دبی گروه هم‌زمان جمع می‌شود',()=>{
 const r=base([{id:'a',q:12,p:100,state:1},{id:'b',q:13,p:110,state:1},{id:'c',q:50,p:90,state:2}]);
 assert.equal(r.calculations.groupDemand.find(x=>x.id==='1').q,25);
 assert.equal(r.calculations.peakSimultaneousFlow,50);
});
test('T19 اولویت مصرف‌کننده ثبت می‌شود',()=>{
 const r=base(undefined,{priorityMode:'fixed',priorityConsumer:'c1'});
 assert.ok(keys(r).includes('priorityValve'));
});
test('T20 اولویت ثابت شناسایی می‌شود',()=>{
 const r=base(undefined,{priorityMode:'fixed'}); assert.ok(r.recommendations.some(x=>x.key==='priorityValve'&&x.reason.includes('fixed')));
});
test('T21 اولویت پویا شناسایی می‌شود',()=>{
 const r=base(undefined,{priorityMode:'dynamic'}); assert.ok(r.recommendations.some(x=>x.key==='priorityValve'&&x.reason.includes('dynamic')));
});
test('T22 تقسیم جریان چندشاخه به سطح مؤثر وابسته است',()=>{
 const r=base([{id:'a',q:10,p:100,requiredSynchronization:'approximate',areaPiston:1000,areaAnnulus:700,targetSpeed:20},{id:'b',q:10,p:100,requiredSynchronization:'approximate',areaPiston:1500,areaAnnulus:1100,targetSpeed:20}]);
 assert.ok(keys(r).includes('flowDivider')); assert.ok(!codes(r).includes('SYNC_AREA_MISSING')); assert.ok(!codes(r).includes('SYNC_SPEED_MISSING')); assert.equal(r.calculations.synchronization[0].totalTargetFlow,3);
});
test('T23 بار مقاوم به‌تنهایی Counterbalance اجباری نمی‌گیرد',()=>{
 const r=base([{id:'a',q:10,p:100,loadClass:'resistant',stopBehavior:'hold',safetyFlag:'no'}]);
 assert.ok(!keys(r).includes('counterbalance'));
});
test('T24 بار معلق نیازمند بررسی نگهداری و کنترل بار است',()=>{
 const r=base([{id:'a',q:10,p:100,loadClass:'suspended',holdPosition:'yes'}]);
 assert.ok(keys(r).includes('loadControl')); assert.ok(keys(r).includes('pilotCheck'));
});
test('T25 بار محرک در یک جهت Counterbalance می‌خواهد',()=>{
 const r=base([{id:'a',q:10,p:100,loadClass:'overrunning'}]); assert.ok(keys(r).includes('counterbalance'));
});
test('T26 بار محرک دوطرفه Dual Counterbalance می‌خواهد',()=>{
 const r=base([{id:'a',q:10,p:100,loadClass:'overrunning',loadInBothDirections:true}]); assert.ok(keys(r).includes('dualCounterbalance'));
});
test('T27 نگهداری موقعیت Pilot Check را بررسی می‌کند',()=>{
 const r=base([{id:'a',q:10,p:100,loadClass:'suspended',holdPosition:'yes'}]); assert.ok(keys(r).includes('pilotCheck'));
});
test('T28 وینچ با بار محرک ترمز مکانیکی را بررسی می‌کند',()=>{
 const r=base([{id:'a',type:'winch',q:10,p:100,loadClass:'overrunning'}]); assert.ok(keys(r).includes('mechanicalBrake'));
});
test('T29 جک‌های مکانیکی مشترک Counterbalance مستقل و کورکورانه نمی‌گیرند',()=>{
 const r=base([{id:'a',q:10,p:100,commandGroup:'g',loadClass:'overrunning',mechanicallyLinked:true},{id:'b',q:10,p:100,commandGroup:'g',loadClass:'overrunning',mechanicallyLinked:true}]);
 assert.equal(keys(r).filter(k=>k==='counterbalance').length,0); assert.ok(keys(r).includes('loadControl'));
});
test('T30 جک‌های مستقل بارمحرک جداگانه بررسی می‌شوند',()=>{
 const r=base([{id:'a',q:10,p:100,loadClass:'overrunning'},{id:'b',q:10,p:100,loadClass:'overrunning'}]);
 assert.equal(keys(r).filter(k=>k==='counterbalance').length,2);
});
test('T31 حفاظت پارگی خط نزدیک عملگر پیشنهاد می‌شود',()=>{
 const r=base([{id:'a',q:10,p:100,hoseBurstProtection:'yes'}]); assert.ok(keys(r).includes('hoseBurstValve'));
});
test('T32 حجم محبوس نیاز به بررسی Thermal Relief دارد',()=>{
 const r=base([{id:'a',q:10,p:100,trappedVolume:true}]); assert.ok(keys(r).includes('thermalRelief'));
});
test('T33 فشار مجاز پمپ کمتر از نیاز رد می‌شود',()=>{
 const r=base([{id:'a',q:10,p:200}],{pumps:[{id:'p1',q:30,p:150}]}); assert.ok(codes(r).includes('PRESSURE_CAPACITY'));
});
test('T34 دبی تجهیز/منبع ناکافی در اعتبارسنجی ثبت می‌شود',()=>{
 const r=base([{id:'a',q:50,p:100}],{pumps:[{id:'p1',q:20,p:180}]}); assert.ok(codes(r).includes('FLOW_DEFICIT'));
});
test('T35 داده ایمنی نامشخص تأیید ایمنی نمی‌گیرد',()=>{
 const r=base([{id:'a',q:10,p:100,loadClass:'unknown',stopBehavior:'unknown',safetyFlag:'unknown'}]);
 assert.ok(r.warnings.some(x=>x.includes('تحلیل اولیه ایمنی'))); assert.notEqual(r.decisionStatus,'approved');
});
test('T36 پاسخ منفی فرم، خطر بار محرک را پنهان نمی‌کند',()=>{
 const r=base([{id:'a',q:10,p:100,safetyFlag:'no',loadClass:'overrunning'}]); assert.ok(keys(r).includes('counterbalance'));
});
test('T37 Flow Sharing در اشباع، دبی تخصیص‌یافته را محاسبه می‌کند',()=>{
 const r=base([{id:'a',q:30,p:100,state:1},{id:'b',q:30,p:100,state:1}],{pumps:[{id:'p1',q:30,p:180}],flowSharing:true});
 assert.ok(codes(r).includes('FLOW_SHARING_SATURATION'));
 assert.equal(r.calculations.flowSharingAllocations.length,2);
 assert.equal(r.calculations.flowSharingAllocations[0].allocatedFlow,15);
});
test('T38 اولویت دبی، سهم مصرف‌کننده اولویت‌دار را قبل از سایر شاخه‌ها حفظ می‌کند',()=>{
 const r=base([{id:'consumer-1',q:20,p:100,state:1},{id:'consumer-2',q:30,p:100,state:1}],{pumps:[{id:'p1',q:35,p:180}],priorityMode:'fixed',priorityConsumer:'consumer-1'});
 const allocation=r.calculations.priorityAllocations[0];
 assert.equal(allocation.priorityAllocated,20);
 assert.equal(allocation.others[0].allocatedFlow,15);
});

test('T39 گراف برگشت از عملگر به شیر و سپس از T به فیلتر و مخزن می‌رود',()=>{
 const system=Engine.normalize({consumers:[{id:'a',q:10,p:100,commandGroup:'g'},{id:'b',q:10,p:100,commandGroup:'g'}],pumps:[{id:'p1',q:30,p:180}]});
 const graph=Engine.buildGraph(system,[]);
 assert.equal(graph.nodes.filter(n=>n.type==='valve').length,1);
 assert.ok(graph.edges.some(e=>e.from==='a'&&e.to==='directional-1'&&e.kind==='work-B-return'));
 assert.ok(graph.edges.some(e=>e.from==='directional-1'&&e.to==='return-header'&&e.fromPort==='T'));
 assert.ok(graph.edges.some(e=>e.from==='return-header'&&e.to==='return-filter'));
 assert.ok(graph.edges.some(e=>e.from==='return-filter'&&e.to==='tank'));
});
test('T40 نبود مصرف‌کننده یا داده منبع مانع وضعیت قابل‌قبول می‌شود',()=>{
 const r=Engine.analyze({consumers:[],pumps:[],pumpControl:'unknown'});
 assert.ok(codes(r).includes('NO_CONSUMERS'));
 assert.ok(codes(r).includes('SOURCE_FLOW_UNKNOWN'));
 assert.equal(r.decisionStatus,'needs-correction');
});

test('T41 ظرفیت دو پمپ مستقل جداگانه و بدون جمع دبی بررسی می‌شود',()=>{
 const r=base([{id:'a',q:15,p:100,state:1,commandGroup:'ga',sourcePump:'p1'},{id:'b',q:18,p:120,state:1,commandGroup:'gb',sourcePump:'p2'}],{pumps:[{id:'p1',q:20,p:180},{id:'p2',q:25,p:180}],pumpArrangement:'independent'});
 assert.equal(r.calculations.availableFlow,null);
 assert.equal(r.calculations.independentCapacityChecks.length,2);
 assert.ok(!codes(r).includes('INDEPENDENT_FLOW_DEFICIT'));
 assert.ok(!codes(r).includes('PRESSURE_CAPACITY'));
});
test('T42 کمبود دبی یک مدار مستقل فقط برای همان پمپ گزارش می‌شود',()=>{
 const r=base([{id:'a',q:25,p:100,state:1,commandGroup:'ga',sourcePump:'p1'},{id:'b',q:10,p:100,state:1,commandGroup:'gb',sourcePump:'p2'}],{pumps:[{id:'p1',q:20,p:180},{id:'p2',q:30,p:180}],pumpArrangement:'independent'});
 const checks=r.calculations.independentCapacityChecks;
 assert.equal(checks.find(x=>x.pumpId==='p1').flowDeficit,5);
 assert.equal(checks.find(x=>x.pumpId==='p2').flowDeficit,0);
 assert.ok(codes(r).includes('INDEPENDENT_FLOW_DEFICIT'));
});
test('T43 گروه فرمان هم‌نام روی دو پمپ مستقل به دو بخش مجزا تبدیل می‌شود',()=>{
 const r=base([{id:'a',q:10,p:100,commandGroup:'g',sourcePump:'p1'},{id:'b',q:10,p:100,commandGroup:'g',sourcePump:'p2'}],{pumps:[{id:'p1',q:20,p:180},{id:'p2',q:20,p:180}],pumpArrangement:'independent'});
 assert.equal(r.calculations.directionalSectionCount,2);
 assert.equal(r.calculations.directionalSections[0].sourcePump,'p1');
 assert.equal(r.calculations.directionalSections[1].sourcePump,'p2');
 assert.ok(!codes(r).includes('COMMAND_GROUP_MULTIPLE_SOURCES'));
});
test('T44 دبی چند ورودی Mid-Inlet به‌اشتباه با هم جمع نمی‌شود',()=>{
 const r=base([{id:'a',q:10,p:100,commandGroup:'ga',sourcePump:'p1'},{id:'b',q:12,p:120,commandGroup:'gb',sourcePump:'p2'}],{pumps:[{id:'p1',q:20,p:180},{id:'p2',q:20,p:180}],pumpArrangement:'multi-inlet'});
 assert.equal(r.calculations.availableFlow,null);
 assert.equal(r.calculations.independentCapacityChecks.length,2);
 assert.ok(r.warnings.some(x=>x.includes('Mid-Inlet')));
});
test('T45 گراف مستقل، هر بخش شیر را به هدر پمپ تخصیص‌یافته وصل می‌کند',()=>{
 const system=Engine.normalize({consumers:[{id:'a',q:10,p:100,commandGroup:'ga',sourcePump:'p1'},{id:'b',q:10,p:100,commandGroup:'gb',sourcePump:'p2'}],pumps:[{id:'p1',q:20,p:180},{id:'p2',q:20,p:180}],pumpArrangement:'independent'});
 const graph=Engine.buildGraph(system,[]);
 assert.ok(graph.edges.some(e=>e.from==='header-1'&&e.to==='directional-1'));
 assert.ok(graph.edges.some(e=>e.from==='header-2'&&e.to==='directional-2'));
});
test('T46 دبی نامشخص مصرف‌کننده مستقل به‌عنوان صفر محاسبه نمی‌شود',()=>{
 const r=base([{id:'a',q:null,p:100,commandGroup:'ga',sourcePump:'p1'}],{pumps:[{id:'p1',q:20,p:180},{id:'p2',q:20,p:180}],pumpArrangement:'independent'});
 assert.ok(codes(r).includes('INDEPENDENT_DEMAND_UNKNOWN'));
 assert.equal(r.calculations.independentCapacityChecks[0].requiredFlow,null);
});
test('T47 آرایش موازی تا بررسی منحنی‌ها تأیید نهایی نمی‌گیرد',()=>{
 const r=base([{id:'a',q:10,p:100}],{pumps:[{id:'p1',q:15,p:180},{id:'p2',q:15,p:180}],pumpArrangement:'parallel'});
 assert.ok(codes(r).includes('PUMP_PARALLEL_CURVE_REVIEW'));
 assert.equal(r.decisionStatus,'conditional');
});
test('T48 آرایش Mid-Inlet تا تأیید کاتالوگ conditional باقی می‌ماند',()=>{
 const r=base([{id:'a',q:10,p:100,commandGroup:'g',sourcePump:'p1'}],{pumps:[{id:'p1',q:15,p:180},{id:'p2',q:15,p:180}],pumpArrangement:'multi-inlet'});
 assert.ok(codes(r).includes('MID_INLET_COMPATIBILITY_REVIEW'));
 assert.equal(r.decisionStatus,'conditional');
});
test('T49 اختلاف نوع کنترل پمپ‌های موازی به‌عنوان ناسازگاری گزارش می‌شود',()=>{
 const r=base([{id:'a',q:10,p:100}],{pumps:[{id:'p1',q:15,p:180,control:'fixed'},{id:'p2',q:15,p:180,control:'variable'}],pumpArrangement:'parallel'});
 assert.ok(codes(r).includes('PUMP_PARALLEL_COMPATIBILITY'));
 assert.ok(codes(r).includes('PUMP_PARALLEL_CURVE_REVIEW'));
});
