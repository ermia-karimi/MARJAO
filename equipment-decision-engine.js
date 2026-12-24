/* MARJAO Equipment Decision Engine v2.0
 * Converts hydraulic-system findings into traceable equipment decisions.
 * It does not invent default hardware: functional requirements and physical
 * implementations remain separate until topology and evidence are sufficient.
 */
(function(root){
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const unique=xs=>[...new Set(xs)];
 const CATEGORY={
  directionalValve:'کنترل جهت', reliefValve:'حفاظت فشار', pressureProtection:'حفاظت فشار',
  pumpCheck:'حفاظت مسیر پمپ', pressureReducer:'کنترل فشار شاخه', loadControl:'کنترل بار',
  pilotCheck:'نگهداری موقعیت', counterbalance:'کنترل بار', dualCounterbalance:'کنترل بار',
  mechanicalBrake:'نگهداری بار', hoseBurstValve:'حفاظت عملگر', thermalRelief:'حفاظت فشار حرارتی',
  flowControl:'کنترل جریان', throttleCheck:'کنترل جریان', flowDivider:'تقسیم جریان و سنکرون‌سازی',
  loadSensing:'کنترل پمپ و سیگنال', pressureCompensator:'کنترل پمپ و سیگنال',
  flowSharing:'توزیع جریان', priorityValve:'توزیع جریان', cooler:'مدیریت حرارتی',
  pressureFilter:'فیلتراسیون', returnFilter:'فیلتراسیون', suctionStrainer:'فیلتراسیون',
  contaminationControl:'فیلتراسیون', accumulator:'ذخیره انرژی', accumulatorBlock:'ایمنی آکومولاتور',
  caseDrain:'تخلیه پوسته', sequenceValve:'توالی عملکرد', unloadingValve:'کنترل پمپ',
  shuttleValve:'سیگنال فرمان', antiCavitationCheck:'تغذیه و حفاظت پورت', regenerativeValve:'مدار احیا', safetyReview:'بررسی ایمنی', synchronizationControl:'کنترل هماهنگی حرکت'
 };
 const STATUS={
  required:{key:'required',label:'ضروری'},
  conditional:{key:'conditional',label:'مشروط'},
  baseline:{key:'optional',label:'پیشنهاد پایه؛ نیازمند تأیید'},
  optional:{key:'optional',label:'اختیاری'},
  'safety-review':{key:'undetermined',label:'نیازمند تعیین تکلیف ایمنی'}
 };
 const ALTERNATIVES={
  pressureProtection:'شیر اطمینان، کنترل‌کننده فشار پمپ، آرایش بی‌بارکننده یا ترکیب راهکارهای حفاظتی؛ انتخاب به نوع پمپ و توپولوژی وابسته است.',
  contaminationControl:'فیلتر فشار، فیلتر برگشت، فیلتراسیون آفلاین یا ترکیب آن‌ها؛ محل نصب از حساسیت قطعات و الزامات تمیزی تعیین می‌شود.',
  reliefValve:'راهکارهای دیگر محدودسازی فشار ممکن است مناسب باشند؛ وجود کنترل فشار پمپ به‌تنهایی بدون بررسی حالت خرابی، حفاظت را اثبات نمی‌کند.',
  loadControl:'کانتربالانس، چک‌والو پایلوت‌دار، شیر پارگی خط یا ترمز مکانیکی؛ انتخاب بر اساس نوع بار، رفتار توقف و معماری عملگر است.'
 };
 function classify(r){
  const s=STATUS[r.level]||{key:'undetermined',label:'نامشخص'};
  return {
   key:r.key||'unknown', name:r.name||r.key||'تجهیز نامشخص', category:CATEGORY[r.key]||'سایر',
   status:s.key,statusLabel:s.label,level:r.level||'unknown',target:r.target||'محل نصب هنوز تعیین نشده',
   reason:r.reason||'دلیل فنی برای این تصمیم ثبت نشده است.',role:r.role||null,ports:r.ports||[],
   sourcePump:r.sourcePump||null,consumerId:r.consumerId||null,consumerIds:r.consumerIds||[],
   commandGroup:r.commandGroup||null,simultaneityGroup:r.simultaneityGroup||null,
   functionalRequirement:['pressureProtection','contaminationControl','synchronizationControl'].includes(r.key),
   reviewOnly:r.key==='safetyReview',
   alternatives:ALTERNATIVES[r.key]||null,
   sizingState:s.key==='required'?'نیازمند تعیین مشخصات و تطبیق کاتالوگ':s.key==='undetermined'?'تا تکمیل بررسی ایمنی انتخاب نهایی متوقف است':'نیازمند داده عملکردی و کاتالوگ'
  };
 }
 function analyze({pumps=[],consumers=[],pumpArrangement='single',recommendations=[],validation=[],warnings=[]}={}){
  const independent=['independent','multi-inlet'].includes(pumpArrangement)&&pumps.length>1;
  const groups=[];
  consumers.forEach((c,i)=>{
   const source=independent?(c.sourcePump||'UNASSIGNED'):'COMMON';
   const command=String(c.commandGroup??c.functionalGroup??`command-${i+1}`);
   const key=`${source}::${command}`;
   let g=groups.find(x=>x.key===key);
   if(!g){g={key,sourcePump:source==='COMMON'?null:source,commandGroup:command,consumers:[]};groups.push(g);}
   g.consumers.push(c);
  });
  const decisions=recommendations.map(classify);
  const byStatus={required:[],conditional:[],optional:[],undetermined:[]};
  decisions.forEach(d=>byStatus[d.status].push(d));
  const outstanding=validation.map(v=>({level:v.level||'review',code:v.code||'REVIEW',message:v.message||'بررسی تکمیلی لازم است.'}));
  const notes=unique(warnings.filter(Boolean));
  const counts=Object.fromEntries(Object.entries(byStatus).map(([k,v])=>[k,v.length]));
  return {version:'2.0.0',pumpArrangement,groups,decisions,byStatus,counts,outstanding,notes,
   summary:{pumpCount:pumps.length,consumerCount:consumers.length,commandGroupCount:groups.length,
    hasUnassignedSources:groups.some(g=>g.sourcePump==='UNASSIGNED'),hasUndeterminedSafety:byStatus.undetermined.length>0,
    physicalDevicesSelected:decisions.filter(d=>!d.functionalRequirement&&d.status==='required').length}};
 }
 function reportHtml(plan){
  const section=(key,title,description)=>{
   const items=plan.byStatus[key]||[];
   return `<section class="equipment-decision-group equipment-status-${key}"><h4>${title} <small>(${items.length})</small></h4>${description?`<p>${description}</p>`:''}<div class="placement-list">${items.map(x=>`<article><b>${esc(x.name)}</b><span>${esc(x.category)} · ${esc(x.target)}</span><small>${esc(x.reason)}</small>${x.alternatives?`<small><b>راهکارهای قابل مقایسه:</b> ${esc(x.alternatives)}</small>`:''}<small>${esc(x.sizingState)}</small></article>`).join('')||'<article>موردی در این سطح ثبت نشده است.</article>'}</div></section>`;
  };
  const groupHtml=plan.groups.map((g,i)=>`<li>بخش فرمان ${i+1}: ${esc(g.commandGroup)} — ${g.consumers.map(c=>esc(c.name||c.id||'مصرف‌کننده')).join('، ')}${g.sourcePump?` | منبع: ${esc(g.sourcePump)}`:''}${g.sourcePump==='UNASSIGNED'?' | <b>منبع تخصیص نیافته</b>':''}</li>`).join('');
  const review=[...plan.outstanding.map(x=>x.message),...plan.notes];
  return `<section class="circuit-output equipment-decision-report"><h3>تشخیص هوشمند ادوات و تجهیزات</h3><p>این گزارش ابتدا نیاز عملکردی را از تجهیز فیزیکی جدا می‌کند. فقط مواردی که وضعیت آن‌ها «ضروری» است به‌عنوان الزام عملکردی شناخته می‌شوند؛ موارد مشروط یا نامشخص بدون تأیید وارد شماتیک نهایی نمی‌شوند.</p><div class="equipment-decision-summary"><span>ضروری: ${plan.counts.required}</span><span>مشروط: ${plan.counts.conditional}</span><span>اختیاری: ${plan.counts.optional}</span><span>نامشخص: ${plan.counts.undetermined}</span></div>${section('required','الزامات ضروری','ضروری‌بودن یک عملکرد لزوماً به معنی قطعی‌بودن نوع تجهیز فیزیکی نیست.')}${section('conditional','تجهیزات و راهکارهای مشروط','این موارد فقط در صورت تأیید شرایط کاری، معماری یا داده سازنده انتخاب می‌شوند.')}${section('undetermined','موارد نیازمند تعیین تکلیف','به‌ویژه موارد ایمنی تا رفع ابهام نباید انتخاب یا تأیید نهایی شوند.')}${section('optional','گزینه‌های اختیاری','این موارد به سطح پایش، نگهداری و نیاز بهره‌برداری وابسته‌اند.')}${groupHtml?`<section class="equipment-decision-group"><h4>گروه‌بندی بخش‌های فرمان</h4><ul>${groupHtml}</ul></section>`:''}<section class="engineering-notes"><b>موارد باز و محدودیت‌های تحلیل</b><ul>${review.map(x=>`<li>${esc(x)}</li>`).join('')||'<li>مورد باز دیگری ثبت نشده است؛ این نتیجه تأیید نهایی طراحی یا ایمنی نیست.</li>'}</ul></section></section>`;
 }
 root.HydraulicEquipmentDecisionEngine=Object.freeze({version:'2.0.0',analyze,reportHtml});
})(typeof window!=='undefined'?window:globalThis);
