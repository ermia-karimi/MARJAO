/* MARJAO Equipment Decision Engine v1.0
 * Rule-based equipment screening. It separates functional circuit equipment
 * from service/monitoring accessories and never treats conditional items as mandatory.
 */
(function(root){
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const uniq=a=>[...new Set(a)];
 function analyze({pumps=[],consumers=[],pumpArrangement='single',recommendations=[]}={}){
  const independent=['independent','multi-inlet'].includes(pumpArrangement)&&pumps.length>1;
  const groups=[];
  consumers.forEach((c,i)=>{
   const source=independent?(c.sourcePump||'UNASSIGNED'):'COMMON';
   const command=String(c.commandGroup??`command-${i+1}`);
   const key=`${source}::${command}`;
   let g=groups.find(x=>x.key===key);
   if(!g){g={key,sourcePump:source==='COMMON'?null:source,commandGroup:command,consumers:[]};groups.push(g);}
   g.consumers.push(c);
  });
  const circuit=[],conditional=[],auxiliary=[];
  const add=(arr,key,name,status,location,reason,source=null)=>arr.push({key,name,status,location,reason,source});
  pumps.forEach((p,i)=>{
   if(p.control==='fixed') add(circuit,'reliefValve',`شیر اطمینان ${p.name||i+1}`,'ضروری برای بررسی',`خروجی ${p.name||`پمپ ${i+1}`} قبل از هر شیر قطع‌کننده`,'حفاظت اضافه‌فشار منبع دبی ثابت؛ ظرفیت تخلیه و تنظیم باید با دبی پمپ و حد مجاز ضعیف‌ترین جزء تطبیق داده شود.',p.id);
   else add(conditional,'pressureProtection',`حفاظت فشار ${p.name||i+1}`,'نیازمند تعیین نوع','خروجی پمپ',p.control==='variable'?'کنترل جابجایی پمپ جایگزین بررسی مستقل حفاظت اضافه‌فشار نیست؛ راهکار حفاظتی طبق سازنده تعیین شود.':'نوع کنترل پمپ مشخص نیست؛ معماری حفاظت فشار قابل نهایی‌سازی نیست.',p.id);
   if(pumpArrangement==='parallel'&&pumps.length>1) add(circuit,'pumpCheck',`شیر یک‌طرفه خروجی ${p.name||i+1}`,'ضروری برای بررسی',`خروجی ${p.name||`پمپ ${i+1}`} پیش از کلکتور مشترک`,'جلوگیری از برگشت جریان به پمپ دیگر یا پمپ متوقف؛ انتخاب فشار ترک و ظرفیت باید با مدار واقعی بررسی شود.',p.id);
  });
  groups.forEach((g,i)=>add(circuit,'directionalValve',`بخش کنترل جهت ${i+1}`,'ضروری',g.sourcePump?`ورودی فشار ${g.sourcePump}`:'گالری فشار اصلی',`یک بخش کنترل برای گروه فرمان ${g.commandGroup} با ${g.consumers.length} مصرف‌کننده؛ ظرفیت دبی، نوع اسپول و امکان تغذیه مشترک باید بررسی شود.`,g.sourcePump));
  const mapped=new Set(recommendations.map(r=>r.key));
  recommendations.forEach(r=>{
   const item={key:r.key,name:r.name,status:r.level==='required'?'ضروری برای بررسی':r.level==='baseline'?'پیشنهاد پایه':r.level==='safety-review'?'بررسی ایمنی ضروری': 'مشروط',location:r.target,reason:r.reason,source:r.consumerId||r.consumerIds||null};
   if(['directionalValve','reliefValve','pumpCheck'].includes(r.key)) return;
   if(['returnFilter','loadControl','pilotCheck','counterbalance','dualCounterbalance','mechanicalBrake','hoseBurstValve','thermalRelief','flowControl','flowDivider','pressureReducer','loadSensing','pressureCompensator','flowSharing','priorityValve'].includes(r.key)) circuit.push(item);
   else conditional.push(item);
  });
  if(!mapped.has('returnFilter')) add(circuit,'returnFilter','فیلتر برگشت','پیشنهاد پایه','خط برگشت پیش از مخزن','کنترل آلودگی روغن؛ دبی واقعی برگشت، فشار برگشت، افت فشار سرد و بای‌پس باید از کاتالوگ بررسی شود.');
  add(conditional,'pressureFilter','فیلتر فشار','مشروط','پس از پمپ و پیش از قطعه حساس','فقط در صورت نیاز کلاس تمیزی قطعات؛ فشار نامی، ظرفیت دبی و افت فشار باید بررسی شود.');
  add(conditional,'cooler','خنک‌کن روغن','مشروط به محاسبه حرارتی','مسیر برگشت یا مدار آفلاین','بدون محاسبه تراز حرارتی و الگوی کار، نصب خنک‌کن ضروری اعلام نمی‌شود.');
  add(conditional,'suctionStrainer','صافی مکش درشت','مشروط به تأیید سازنده','بین مخزن و ورودی پمپ','فقط با افت فشار بسیار کم و تأیید سازنده پمپ؛ فیلتر ریز مکش توصیه نمی‌شود.');
  add(auxiliary,'breather','فیلتر تنفسی مخزن','پیشنهاد تجهیز جانبی','روی مخزن','برای کاهش ورود آلودگی هنگام تنفس مخزن؛ انتخاب بر اساس دبی تنفس و شرایط محیط.');
  add(auxiliary,'levelIndicator','نشانگر سطح روغن','پیشنهاد تجهیز جانبی','روی مخزن','برای کنترل سطح روغن در سرویس و بهره‌برداری.');
  add(auxiliary,'temperatureSensor','نشانگر/حسگر دمای روغن','پیشنهاد تجهیز جانبی','مخزن یا خط برگشت','برای پایش دمای روغن؛ الزام کنترلی به سطح اتوماسیون دستگاه وابسته است.');
  add(auxiliary,'pressureGauge','فشارسنج و نقطه تست','پیشنهاد تجهیز جانبی','نقاط تست خط فشار و شاخه‌های مهم','برای راه‌اندازی، عیب‌یابی و تأیید فشار واقعی؛ تعداد نقاط بر اساس نیاز سرویس تعیین شود.');
  const dedupe=a=>a.filter((x,i)=>a.findIndex(y=>y.key===x.key&&y.location===x.location&&y.source===x.source)===i);
  const result={groups,circuit:dedupe(circuit),conditional:dedupe(conditional),auxiliary:dedupe(auxiliary)};
  return result;
 }
 function reportHtml(plan){
  const section=(title,items)=>`<section class="equipment-decision-group"><h4>${title}</h4><div class="placement-list">${items.map(x=>`<article><b>${esc(x.name)}</b><span>${esc(x.status)} · ${esc(x.location)}</span><small>${esc(x.reason)}</small></article>`).join('')||'<article>موردی در این گروه تشخیص داده نشد.</article>'}</div></section>`;
  return `<section class="circuit-output equipment-decision-report"><h3>گزارش انتخاب هوشمند تجهیزات</h3><p>ابتدا تجهیزات لازم برای عملکرد مدار از تجهیزات مشروط و لوازم پایش جدا شده‌اند. موارد مشروط بدون داده کافی وارد شماتیک اصلی نمی‌شوند.</p>${section('تجهیزات عملکردی مدار',plan.circuit)}${section('تجهیزات مشروط و وابسته به شرایط',plan.conditional)}${section('تجهیزات جانبی و پایش',plan.auxiliary)}</section>`;
 }
 root.HydraulicEquipmentDecisionEngine=Object.freeze({version:'1.0.0',analyze,reportHtml});
})(typeof window!=='undefined'?window:globalThis);
