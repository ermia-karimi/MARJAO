const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(new URL('./script.js', `file://${__filename}`), 'utf8');
const start = source.indexOf('function validatePumpSourceAssignments(');
const end = source.indexOf('function buildHydraulicPlacementPlan(', start);
assert.ok(start >= 0 && end > start, 'shared topology builder must exist');
const context = { escapeHtml: value => String(value ?? '') };
vm.createContext(context);
vm.runInContext(`${source.slice(start, end)}; this.build = buildSharedCircuitTopology; this.validateSources = validatePumpSourceAssignments;`, context);
const build = context.build;
const validateSources = context.validateSources;

const consumers = connection => [
  { id: 'c1', name: 'جک اول', p: 100, q: 20, commandGroup: '1', connection },
  { id: 'c2', name: 'جک دوم', p: 100, q: 20, commandGroup: '1', connection },
];

test('رفت A و برگشت B دو مسیر جدا دارند', () => {
  const result = build({ consumers: consumers('parallel'), pumpDetail: 'پمپ تست', pumpControl: 'fixed' });
  assert.equal(result.edges.filter(edge => edge.kind === 'work-A').length, 2);
  assert.equal(result.edges.filter(edge => edge.kind === 'work-B-return').length, 2);
  assert.match(result.html, /port-a/);
  assert.match(result.html, /port-b/);
});

test('مصرف‌کننده‌های سری پشت‌سرهم رسم می‌شوند، نه به‌صورت انشعاب موازی', () => {
  const result = build({ consumers: consumers('series-real'), pumpDetail: 'پمپ تست', pumpControl: 'fixed' });
  assert.equal(result.edges.filter(edge => edge.kind === 'work-A').length, 1);
  assert.equal(result.edges.filter(edge => edge.kind === 'series-link').length, 1);
  assert.equal(result.edges.filter(edge => edge.kind === 'work-B-return').length, 1);
});

test('مصرف‌کننده‌های موازی همچنان شاخه‌های مستقل دارند', () => {
  const result = build({ consumers: consumers('parallel'), pumpDetail: 'پمپ تست', pumpControl: 'fixed' });
  assert.equal(result.edges.filter(edge => edge.kind === 'series-link').length, 0);
  assert.equal(result.edges.filter(edge => edge.kind === 'work-A').length, 2);
  assert.equal(result.edges.filter(edge => edge.kind === 'work-B-return').length, 2);
});

test('شیر اطمینان از سه‌راهی فشار انشعاب می‌گیرد و تخلیه آن مستقیم به مخزن است', () => {
  const result = build({ consumers: consumers('parallel'), pumpDetail: 'پمپ تست', pumpControl: 'fixed' });
  const reliefBranch = result.edges.find(edge => edge.id === 'tee-relief');
  const reliefDrain = result.edges.find(edge => edge.id === 'relief-tank');
  const pumpFeed = result.edges.find(edge => edge.id === 'tee-valve');
  assert.ok(reliefBranch && reliefDrain && pumpFeed);
  assert.match(reliefDrain.d, /V .* H 70$/);
  assert.equal(result.nodes.some(node => node.id === 'returnHeader'), false);
});

test('دو پمپ مستقل به دو خط فشار و دو گروه شیر جدا وصل می‌شوند', () => {
  const result = build({
    pumpArrangement: 'independent', pumpControl: 'fixed',
    producers: [{id:'pump-1',name:'پمپ A'},{id:'pump-2',name:'پمپ B'}],
    consumers: [
      {id:'c1',name:'جک A',p:100,q:15,commandGroup:'A',sourcePump:'pump-1'},
      {id:'c2',name:'جک B',p:120,q:20,commandGroup:'B',sourcePump:'pump-2'}
    ]
  });
  assert.ok(result.nodes.some(n=>n.id==='pump-1'));
  assert.ok(result.nodes.some(n=>n.id==='pump-2'));
  assert.ok(result.edges.some(e=>e.id==='feed-valve-1' && e.d.includes('1000')));
  assert.ok(result.edges.some(e=>e.id==='feed-valve-2'));
  assert.ok(result.warnings.every(w=>!w.includes('تخصیص منبع')));
});
test('پمپ‌های موازی هر کدام شیر یک‌طرفه خروجی جدا دارند', () => {
  const result = build({pumpArrangement:'parallel',pumpControl:'fixed',producers:[{id:'pump-1',name:'پمپ A'},{id:'pump-2',name:'پمپ B'}],consumers:[{id:'c1',name:'مصرف‌کننده',p:100,q:20,commandGroup:'1'}]});
  assert.equal(result.nodes.filter(n=>n.type==='check').length,2);
  assert.equal(result.nodes.filter(n=>n.type==='pump').length,2);
  assert.ok(result.warnings.some(w=>w.includes('سازگاری منحنی')));
});

test('گروه فرمان مشترک بین دو پمپ مستقل ادغام نمی‌شود', () => {
  const result = build({pumpArrangement:'independent',pumpControl:'fixed',producers:[{id:'pump-1',name:'پمپ اول'},{id:'pump-2',name:'پمپ دوم'}],consumers:[{id:'c1',name:'جک اول',p:100,q:15,commandGroup:'1',sourcePump:'pump-1'},{id:'c2',name:'جک دوم',p:120,q:20,commandGroup:'1',sourcePump:'pump-2'}]});
  assert.equal(result.nodes.filter(n=>n.type==='valve').length,2);
  assert.ok(result.edges.some(e=>e.id==='feed-valve-1'));
  assert.ok(result.edges.some(e=>e.id==='feed-valve-2'));
  assert.equal(result.edges.filter(e=>e.id.startsWith('A-branch-')).length,2);
  assert.equal(result.edges.filter(e=>e.id.startsWith('B-branch-')).length,2);
  assert.equal(result.warnings.filter(w=>w.includes('تخصیص منبع نامعتبر')).length,0);
});

test('دو مصرف‌کننده هم‌فرمان روی یک پمپ مستقل یک شیر و دو مسیر A/B می‌گیرند', () => {
  const result = build({pumpArrangement:'independent',pumpControl:'fixed',producers:[{id:'pump-1',name:'پمپ اول'},{id:'pump-2',name:'پمپ دوم'}],consumers:[{id:'c1',name:'جک اول',p:100,q:15,commandGroup:'1',sourcePump:'pump-1'},{id:'c2',name:'جک دوم',p:100,q:15,commandGroup:'1',sourcePump:'pump-1'}]});
  assert.equal(result.nodes.filter(n=>n.type==='valve').length,1);
  assert.equal(result.nodes.filter(n=>n.type==='consumer').length,2);
  assert.equal(result.edges.filter(e=>e.kind==='work-A').length,3); // one trunk + two consumer branches
  assert.equal(result.edges.filter(e=>e.kind==='work-B-return').length,3); // two consumer returns + one shared trunk
  assert.ok(result.edges.some(e=>e.id==='A-trunk-0'));
  assert.ok(result.edges.some(e=>e.id==='B-trunk-0'));
});

test('در Mid-Inlet گروه‌های فرمان با منبع متفاوت به ورودی و شیر جدا می‌رسند', () => {
  const result = build({pumpArrangement:'multi-inlet',pumpControl:'fixed',producers:[{id:'pump-1',name:'پمپ اول'},{id:'pump-2',name:'پمپ دوم'}],consumers:[{id:'c1',name:'جک اول',p:100,q:15,commandGroup:'1',sourcePump:'pump-1'},{id:'c2',name:'جک دوم',p:120,q:20,commandGroup:'1',sourcePump:'pump-2'}]});
  assert.equal(result.nodes.filter(n=>n.type==='valve').length,2);
  assert.ok(result.edges.some(e=>e.id==='feed-valve-1'));
  assert.ok(result.edges.some(e=>e.id==='feed-valve-2'));
  assert.equal(result.edges.filter(e=>e.id.startsWith('A-branch-')).length,2);
  assert.equal(result.edges.filter(e=>e.id.startsWith('B-branch-')).length,2);
});

test('پیشنهاد تجهیزات مشروط شامل خنک‌کن، فیلتر فشار و صافی مکش است', () => {
  const engine = fs.readFileSync(__dirname + '/hydraulic-engine.js', 'utf8');
  assert.match(engine, /add\('cooler'/);
  assert.match(engine, /add\('pressureFilter'/);
  assert.match(engine, /add\('suctionStrainer'/);
});

test('گروه فرمان مشترک در منبع دوم با دو مصرف‌کننده، دقیقاً یک شیر و دو شاخه رفت‌وبرگشت دارد', () => {
  const result = build({pumpArrangement:'independent',pumpControl:'fixed',producers:[{id:'pump-1',name:'پمپ اول'},{id:'pump-2',name:'پمپ دوم'}],consumers:[{id:'c1',name:'مصرف‌کننده ۱',p:100,q:15,commandGroup:'1',sourcePump:'pump-1'},{id:'c2',name:'مصرف‌کننده ۲',p:120,q:20,commandGroup:'1',sourcePump:'pump-2'},{id:'c3',name:'مصرف‌کننده ۳',p:120,q:20,commandGroup:'1',sourcePump:'pump-2'}]});
  assert.equal(result.nodes.filter(n=>n.type==='valve').length,2);
  assert.equal(result.nodes.filter(n=>n.type==='consumer').length,3);
  assert.ok(result.edges.some(e=>e.id==='A-trunk-1'));
  assert.ok(result.edges.some(e=>e.id==='B-trunk-1'));
  assert.equal(result.edges.filter(e=>e.id==='A-branch-1'||e.id==='A-branch-2').length,2);
  assert.equal(result.edges.filter(e=>e.id==='B-branch-1'||e.id==='B-branch-2').length,2);
});

test('تجهیز حفاظتی/کنترلی شاخه در شماتیک بین شیر و مصرف‌کننده نمایش داده می‌شود', () => {
  const result = build({pumpArrangement:'independent',pumpControl:'fixed',producers:[{id:'pump-1',name:'پمپ اول'},{id:'pump-2',name:'پمپ دوم'}],consumers:[{id:'c2',name:'جک دوم',p:120,q:20,commandGroup:'1',sourcePump:'pump-2'},{id:'c3',name:'جک سوم',p:120,q:20,commandGroup:'1',sourcePump:'pump-2'}],equipment:[{type:'counterbalance',name:'شیر تعادل',branch:0},{type:'flowControl',name:'کنترل دبی',branch:1}]});
  assert.equal(result.nodes.filter(n=>n.type==='accessory').length,2);
  assert.ok(result.edges.some(e=>e.id==='A-accessory-out-0'));
  assert.ok(result.edges.some(e=>e.id==='B-accessory-out-1'));
});


test('سناریوی دو پمپ مستقل و سه مصرف‌کننده دقیقاً سه بخش شیر با تخصیص صحیح می‌سازد', () => {
  const result = build({pumpArrangement:'independent',pumpControl:'fixed',producers:[{id:'pump-1',name:'پمپ ۱'},{id:'pump-2',name:'پمپ ۲'}],consumers:[
    {id:'lift',name:'جک بالابر',p:140,q:25,commandGroup:'1',sourcePump:'pump-1'},
    {id:'clamp',name:'جک گیره',p:100,q:5,commandGroup:'2',sourcePump:'pump-1'},
    {id:'motor',name:'موتور هیدرولیکی',p:100,q:15,commandGroup:'1',sourcePump:'pump-2'}
  ]});
  assert.equal(result.nodes.filter(n=>n.type==='valve').length,3);
  assert.equal(result.nodes.filter(n=>n.type==='consumer').length,3);
  assert.ok(result.edges.some(e=>e.id==='feed-valve-1'));
  assert.ok(result.edges.some(e=>e.id==='feed-valve-2'));
  assert.ok(result.edges.some(e=>e.id==='feed-valve-3'));
  assert.equal(result.nodes.some(n=>n.id==='pressure-header'),false);
  assert.equal(result.nodes.some(n=>n.type==='check'),false);
});

test('تخصیص منبع جداگانه همراه آرایش موازی رد می‌شود تا دو مدار مستقل اشتباهاً ادغام نشوند', () => {
  const error = validateSources({pumpArrangement:'parallel',producers:[{id:'pump-1'},{id:'pump-2'}],consumers:[{id:'c1',name:'جک',sourcePump:'pump-1'}]});
  assert.match(error,/متناقض است/);
});

test('در آرایش مستقل، شناسه منبع نامعتبر رد می‌شود', () => {
  const error = validateSources({pumpArrangement:'independent',producers:[{id:'pump-1'},{id:'pump-2'}],consumers:[{id:'c1',name:'جک',sourcePump:'pump-9'}]});
  assert.match(error,/وجود ندارد/);
});
