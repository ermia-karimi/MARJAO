/* MARJAO Hydraulic System Engine
 * Shared engineering model used by Circuit Design and HPU Design.
 * This is a deterministic rule/analysis engine, not an AI safety certifier.
 */
(function (root) {
  'use strict';
  const EQUIPMENT = {
    reliefValve: { name: 'شیر اطمینان', role: 'overpressure-protection', locations: ['pump-outlet-branch'], conditional: 'fixed-displacement pressure source', ports: ['P', 'T'] },
    directionalValve: { name: 'شیر کنترل جهت', role: 'actuator-direction-control', locations: ['consumer-branch'], conditional: 'independently commanded directional consumer', ports: ['P', 'T', 'A', 'B'] },
    returnFilter: { name: 'فیلتر برگشت', role: 'contamination-control', locations: ['common-return-before-tank'], conditional: 'baseline filtration recommendation; confirm return flow and backpressure', ports: ['IN', 'OUT'] },
    pressureReducer: { name: 'شیر کاهنده فشار', role: 'branch-pressure-control', locations: ['low-pressure-consumer-branch'], conditional: 'simultaneous consumers with materially different pressure requirements', ports: ['P', 'A', 'T'] },
    loadControl: { name: 'شیر کنترل بار', role: 'load-control', locations: ['at-actuator-ports'], conditional: 'suspended or overrunning load; exact valve type requires load and return-pressure data', ports: ['P', 'A', 'T'] },
    flowControl: { name: 'شیر کنترل جریان', role: 'speed-control', locations: ['consumer-branch'], conditional: 'independent speed control explicitly required', ports: ['IN', 'OUT'] },
    pumpCheck: { name: 'شیر یک‌طرفه خروجی پمپ', role: 'reverse-flow-prevention', locations: ['each-pump-outlet'], conditional: 'parallel pumps on a common pressure manifold', ports: ['IN', 'OUT'] },
    pressureFilter: { name: 'فیلتر فشار', role: 'sensitive-component-protection', locations: ['upstream-of-sensitive-component'], conditional: 'cleanliness requirement and pressure rating justify it', ports: ['IN', 'OUT'] },
    cooler: { name: 'خنک‌کن روغن', role: 'thermal-management', locations: ['return-line-or-offline-loop'], conditional: 'thermal balance proves cooling is required', ports: ['IN', 'OUT'] },
    suctionStrainer: { name: 'صافی مکش درشت', role: 'coarse-inlet-protection', locations: ['tank-to-pump-suction'], conditional: 'only if pump maker permits and inlet pressure drop is acceptable', ports: ['IN', 'OUT'] }
  };

  function finitePositive(v) { return Number.isFinite(Number(v)) && Number(v) > 0; }
  function normalize(input = {}) {
    const consumers = (input.consumers || []).map((c, i) => ({
      id: String(c.id ?? c.i ?? `consumer-${i + 1}`),
      name: String(c.name || `مصرف‌کننده ${i + 1}`),
      type: c.type || 'other', q: finitePositive(c.q) ? Number(c.q) : null,
      p: finitePositive(c.p) ? Number(c.p) : null,
      state: String(c.state ?? c.group ?? 1),
      loadClass: c.loadClass || (c.stopBehavior === 'hold' ? 'suspended' : 'unknown'),
      stopBehavior: c.stopBehavior || 'unknown',
      speedControl: c.speedControl || 'unknown',
      independentCommand: c.independentCommand !== false,
      movement: c.movement || 'unknown'
    }));
    const pumps = (input.pumps || []).map((p, i) => ({ id: String(p.id || `pump-${i + 1}`), name: p.name || `پمپ ${i + 1}`, q: finitePositive(p.q) ? Number(p.q) : null, p: finitePositive(p.p) ? Number(p.p) : null, control: p.control || input.pumpControl || 'unknown', connection: p.connection || input.pumpArrangement || 'unknown' }));
    const stateIds = [...new Set(consumers.map(c => c.state))];
    const states = stateIds.map(id => {
      const active = consumers.filter(c => c.state === id);
      const knownQ = active.every(c => c.q !== null), knownP = active.every(c => c.p !== null);
      return { id, consumers: active, q: knownQ ? active.reduce((s, c) => s + c.q, 0) : null, p: knownP ? Math.max(...active.map(c => c.p)) : null, pressureSpread: knownP && active.length > 1 ? Math.max(...active.map(c => c.p)) - Math.min(...active.map(c => c.p)) : 0 };
    });
    return { consumers, pumps, states, pumpArrangement: input.pumpArrangement || 'single', pumpControl: input.pumpControl || 'unknown', mode: input.mode || 'design' };
  }

  function analyze(input = {}) {
    const system = normalize(input);
    const recommendations = [];
    const warnings = [];
    const add = (key, reason, target, level = 'conditional') => recommendations.push({ key, ...EQUIPMENT[key], reason, target, level });
    const pumpCount = Math.max(system.pumps.length, Number(input.pumpCount) || 0, 1);
    const fixedPumpExists = system.pumpControl === 'fixed' || system.pumps.some(p => p.control === 'fixed');
    if (fixedPumpExists) add('reliefValve', 'منبع با حجم جابجایی ثابت در برابر اضافه‌فشار باید حفاظت مناسب داشته باشد؛ ظرفیت و تنظیم با ضعیف‌ترین جزء تطبیق داده شود.', 'انشعاب خروجی هر منبع فشار، پیش از امکان قطع مسیر مصرف‌کننده', 'safety-review');
    else warnings.push('نوع کنترل پمپ مشخص نیست؛ انتخاب و آرایش حفاظت اضافه‌فشار هنوز قطعی نیست.');

    const independentlyControlled = system.consumers.filter(c => c.independentCommand);
    independentlyControlled.forEach(c => add('directionalValve', `مصرف‌کننده «${c.name}» به کنترل جهت مستقل نیاز دارد؛ نوع اسپول و وضعیت‌ها از توالی عملکرد دستگاه تعیین می‌شود.`, `شاخه مصرف‌کننده «${c.name}»`));
    add('returnFilter', 'برای کنترل آلودگی روغن برگشتی پیشنهاد پایه است؛ ظرفیت باید بر اساس بیشینه دبی واقعی برگشت و فشار برگشت انتخاب شود.', 'خط برگشت پیش از مخزن', 'baseline');

    system.consumers.filter(c => ['suspended', 'overrunning'].includes(c.loadClass)).forEach(c => add('loadControl', `رفتار بار «${c.name}» می‌تواند حرکت ناخواسته ایجاد کند؛ راهکار نگهداری/کنترل بار باید نزدیک پورت عملگر بررسی شود. نوع دقیق شیر هنوز به داده‌های بار و فشار برگشت نیاز دارد.`, `نزدیک پورت‌های عملگر «${c.name}»`, 'safety-review'));
    system.consumers.filter(c => c.speedControl === 'yes').forEach(c => add('flowControl', `برای «${c.name}» کنترل مستقل سرعت درخواست شده است؛ نوع جبران‌شده یا ساده باید با تغییرات بار و دقت موردنیاز انتخاب شود.`, `شاخه مصرف‌کننده «${c.name}»`));
    system.states.filter(s => s.pressureSpread >= Math.max(10, (s.p || 0) * 0.15)).forEach(s => {
      const low = s.consumers.filter(c => c.p !== null && s.p - c.p >= Math.max(10, s.p * 0.15));
      if (low.length) add('pressureReducer', `در حالت کاری ${s.id} مصرف‌کننده‌های هم‌زمان اختلاف فشار معنادار دارند؛ کنترل فشار شاخه کم‌فشار بررسی شود. شیر کاهنده تنها گزینه نیست و مدار مستقل نیز باید مقایسه شود.`, `شاخه ${low.map(c => c.name).join('، ')}`);
    });
    if (pumpCount > 1 && system.pumpArrangement === 'parallel') add('pumpCheck', 'در اتصال موازی پمپ‌ها به منیفولد مشترک، برگشت جریان به پمپ خاموش یا کم‌فشار باید جلوگیری شود.', 'خروجی هر پمپ، پیش از منیفولد مشترک', 'safety-review');
    if (system.pumpArrangement === 'series' && pumpCount > 1) warnings.push('اتصال سری پمپ‌ها انتخاب شده است؛ افزایش فشار فقط پس از بررسی فشار ورودی/خروجی هر پمپ، سازگاری آب‌بندها و محدودیت سازنده قابل تأیید است.');
    if (system.pumpArrangement === 'independent' && pumpCount > 1) warnings.push('پمپ‌ها مستقل تعریف شده‌اند؛ فشار و دبی آن‌ها نباید بدون وجود اتصال واقعی در یک منیفولد جمع شوند.');
    if (system.consumers.some(c => c.q === null || c.p === null)) warnings.push('برای بعضی مصرف‌کننده‌ها فشار یا دبی معلوم نیست؛ ظرفیت‌یابی تجهیزات و منابع کامل نیست.');
    if (!system.consumers.length) warnings.push('هیچ مصرف‌کننده‌ای تعریف نشده است.');
    warnings.push('فیلتر فشار، خنک‌کن و صافی مکش به‌صورت خودکار ضروری اعلام نمی‌شوند؛ انتخاب آن‌ها به کلاس تمیزی، تراز حرارتی، افت فشار مکش و کاتالوگ وابسته است.');

    const graph = buildGraph(system, recommendations);
    const validation = validate(system, recommendations);
    return { system, recommendations, warnings, graph, validation, equipmentCatalog: EQUIPMENT };
  }

  function buildGraph(system, recommendations) {
    const nodes = [], edges = [];
    const node = (id, type, label) => nodes.push({ id, type, label });
    const edge = (from, to, kind = 'pressure') => edges.push({ from, to, kind });
    node('tank', 'reservoir', 'مخزن');
    const pumps = system.pumps.length ? system.pumps : [{ id: 'pump-1', name: 'پمپ پیشنهادی' }];
    pumps.forEach(p => { node(p.id, 'pump', p.name); edge('tank', p.id, 'suction'); });
    node('pressure-header', 'header', 'منیفولد فشار');
    if (system.pumpArrangement === 'independent' && pumps.length > 1) {
      pumps.forEach((p, i) => { const h = `pressure-header-${i + 1}`; node(h, 'header', `خط فشار مستقل ${i + 1}`); edge(p.id, h); });
    } else pumps.forEach(p => edge(p.id, 'pressure-header'));
    if (recommendations.some(r => r.key === 'reliefValve')) { node('relief', 'protection', 'شیر اطمینان'); edge('pressure-header', 'relief', 'protection'); edge('relief', 'tank', 'return'); }
    node('return-header', 'header', 'منیفولد برگشت');
    system.consumers.forEach((c, i) => {
      const valve = `directional-${i + 1}`, actuator = c.id;
      node(valve, 'valve', 'شیر کنترل جهت'); node(actuator, 'consumer', c.name);
      const source = system.pumpArrangement === 'independent' && pumps.length > 1 ? `pressure-header-${Math.min(i + 1, pumps.length)}` : 'pressure-header';
      edge(source, valve); edge(valve, actuator); edge(actuator, 'return-header', 'return');
    });
    node('return-filter', 'filter', 'فیلتر برگشت'); edge('return-header', 'return-filter', 'return'); edge('return-filter', 'tank', 'return');
    return { nodes, edges, topology: system.pumpArrangement, note: 'گراف پایه برای ساختار مفهومی است؛ پورت‌بندی دقیق شیرها و مسیرهای عملکردی نیازمند توالی کاری کامل است.' };
  }

  function validate(system, recommendations) {
    const issues = [];
    system.states.forEach(s => {
      if (s.q === null || s.p === null) issues.push({ level: 'incomplete', state: s.id, message: `حالت ${s.id}: فشار یا دبی کامل نیست.` });
      if (s.consumers.length > 1 && s.pressureSpread > 0) issues.push({ level: 'review', state: s.id, message: `حالت ${s.id}: اختلاف فشار ${s.pressureSpread.toFixed(1)} bar بین مصرف‌کننده‌های هم‌زمان وجود دارد.` });
    });
    if (system.pumpArrangement === 'series' && system.pumps.length < 2) issues.push({ level: 'invalid', message: 'آرایش سری انتخاب شده اما کمتر از دو پمپ تعریف شده است.' });
    if (system.pumpArrangement === 'parallel' && system.pumps.length > 1 && recommendations.every(r => r.key !== 'pumpCheck')) issues.push({ level: 'review', message: 'اتصال موازی چند پمپ نیازمند بررسی شیرهای یک‌طرفه خروجی و کنترل فشار هر پمپ است.' });
    return issues;
  }

  function reportHtml(result) {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const recs = result.recommendations.map((r, i) => `<article><b>${i + 1}. ${esc(r.name)}</b><span>${esc(r.level === 'safety-review' ? 'نیازمند بررسی ایمنی' : r.level === 'baseline' ? 'پیشنهاد پایه' : 'وابسته به شرایط')} — ${esc(r.target)}</span><small>${esc(r.reason)}</small></article>`).join('');
    const issues = [...result.validation.map(x => x.message), ...result.warnings];
    return `<section class="hpu-section hydraulic-engine-report"><h3>تصمیم‌های هسته مهندسی مشترک</h3><p>این گزارش از مدل مشترک سیستم تولید شده و در طراحی مدار و طراحی پاورپک از یک منطق استفاده می‌کند.</p><div class="placement-list">${recs || '<article>برای تصمیم‌گیری هنوز اطلاعات کافی وجود ندارد.</article>'}</div><div class="engineering-notes"><b>اعتبارسنجی و محدودیت‌ها</b><ul>${issues.map(x => `<li>${esc(x)}</li>`).join('') || '<li>هشدار ساختاری اولیه‌ای ثبت نشد؛ این به معنی تأیید نهایی مدار نیست.</li>'}</ul></div><p><b>مدل ساختاری:</b> ${result.graph.nodes.length} گره و ${result.graph.edges.length} اتصال مفهومی.</p></section>`;
  }

  root.HydraulicSystemEngine = Object.freeze({ analyze, normalize, buildGraph, EQUIPMENT, reportHtml });
})(typeof window !== 'undefined' ? window : globalThis);
