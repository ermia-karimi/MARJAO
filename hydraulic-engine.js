/* MARJAO Hydraulic System Engine v2
 * Deterministic engineering decision support. Not a safety certifier or a substitute
 * for manufacturer data, detailed circuit simulation, or qualified engineering review.
 */
(function (root) {
  'use strict';

  const EQUIPMENT = Object.freeze({
    reliefValve:{name:'شیر اطمینان',role:'overpressure-protection',locations:['each-pressure-source-outlet'],ports:['P','T']},
    directionalValve:{name:'شیر کنترل جهت',role:'actuator-direction-control',locations:['functional-control-group'],ports:['P','T','A','B']},
    returnFilter:{name:'فیلتر برگشت',role:'contamination-control',locations:['common-return-before-tank'],ports:['IN','OUT']},
    pressureReducer:{name:'شیر کاهنده فشار',role:'branch-pressure-control',locations:['low-pressure-branch'],ports:['P','A','T']},
    loadControl:{name:'شیر کنترل بار',role:'load-control',locations:['at-or-near-actuator'],ports:['P','A','T']},
    pilotCheck:{name:'شیر یک‌طرفه پایلوت‌دار',role:'position-holding',locations:['at-or-near-actuator'],ports:['P','A','pilot']},
    counterbalance:{name:'شیر تعادل / کنترل بار',role:'overrunning-load-control',locations:['at-or-near-actuator'],ports:['P','A','T','pilot']},
    dualCounterbalance:{name:'شیر تعادل دوطرفه',role:'bidirectional-overrunning-load-control',locations:['at-or-near-actuator'],ports:['A','B','T','pilot']},
    mechanicalBrake:{name:'ترمز مکانیکی',role:'static-load-holding',locations:['motor-or-winch-shaft'],ports:['release']},
    hoseBurstValve:{name:'شیر حفاظت پارگی خط',role:'hose-failure-protection',locations:['at-or-near-actuator'],ports:['IN','OUT']},
    thermalRelief:{name:'شیر اطمینان حرارتی',role:'trapped-volume-thermal-protection',locations:['trapped-volume-branch'],ports:['P','T']},
    flowControl:{name:'شیر کنترل جریان',role:'branch-speed-control',locations:['consumer-branch'],ports:['IN','OUT']},
    flowDivider:{name:'تقسیم‌کننده / ترکیب‌کننده جریان',role:'flow-synchronization',locations:['common-feed-or-actuator-branches'],ports:['IN','OUT1','OUT2']},
    pumpCheck:{name:'شیر یک‌طرفه خروجی پمپ',role:'reverse-flow-prevention',locations:['each-pump-outlet'],ports:['IN','OUT']},
    loadSensing:{name:'مدار سیگنال Load Sensing',role:'pump-load-feedback',locations:['valve-bank-to-pump-control'],ports:['LS']},
    pressureCompensator:{name:'جبران‌کننده فشار',role:'metering-pressure-compensation',locations:['valve-section'],ports:['P','A','B']},
    flowSharing:{name:'شیر با قابلیت Flow Sharing',role:'saturated-flow-allocation',locations:['valve-bank'],ports:['P','A','B','T']},
    priorityValve:{name:'شیر اولویت',role:'priority-flow-allocation',locations:['priority-branch'],ports:['IN','PRI','EXCESS']},
    cooler:{name:'خنک‌کن روغن',role:'thermal-management',locations:['return-or-offline-loop'],ports:['IN','OUT']},
    pressureFilter:{name:'فیلتر فشار',role:'contamination-control',locations:['upstream-sensitive-component'],ports:['IN','OUT']},
    suctionStrainer:{name:'صافی مکش درشت',role:'coarse-inlet-protection',locations:['tank-to-pump-suction'],ports:['IN','OUT']}
  });

  const known = v => v !== undefined && v !== null && v !== '';
  const positive = v => known(v) && Number.isFinite(Number(v)) && Number(v) > 0;
  const num = v => positive(v) ? Number(v) : null;
  const unique = xs => [...new Set(xs)];

  function normalize(input={}) {
    const consumers=(input.consumers||[]).map((c,i)=>({
      id:String(c.id??c.i??`consumer-${i+1}`), name:String(c.name||`مصرف‌کننده ${i+1}`),
      type:c.type||'other', q:num(c.q), p:num(c.p), volume:num(c.volume), displacement:num(c.displacement), rpm:num(c.rpm),
      simultaneityGroup:String(c.simultaneityGroup??c.state??c.group??1),
      commandGroup:String(c.commandGroup??c.functionalGroup??(c.independentCommand===false?'shared-default':`independent-${i+1}`)),
      controlMode:c.controlMode||(c.independentCommand===false?'shared':'independent'),
      connection:c.connection||c.hydraulicConnection||'unknown', movement:c.movement||'unknown',
      loadClass:c.loadClass||'unknown', stopBehavior:c.stopBehavior||'unknown',
      holdPosition:c.holdPosition||'unknown', hoseBurstProtection:c.hoseBurstProtection||'unknown',
      speedControl:c.speedControl||'unknown', requiredSynchronization:c.requiredSynchronization||'none',
      sourcePump:c.sourcePump||null, loadInBothDirections:c.loadInBothDirections===true,
      mechanicallyLinked:c.mechanicallyLinked===true, trappedVolume:c.trappedVolume===true,
      loadForce:num(c.loadForce), loadTorque:num(c.loadTorque), returnPressure:num(c.returnPressure), pilotRatio:num(c.pilotRatio), trappedVolume:c.trappedVolume===true,
      areaPiston:num(c.areaPiston), areaAnnulus:num(c.areaAnnulus), targetSpeed:num(c.targetSpeed), syncDirection:c.syncDirection||'extend',
      safetyFlag:c.safetyFlag||'unknown'
    }));
    const pumps=(input.pumps||[]).map((p,i)=>({id:String(p.id||`pump-${i+1}`),name:p.name||`پمپ ${i+1}`,q:num(p.q),p:num(p.p),control:p.control||input.pumpControl||'unknown',connection:p.connection||input.pumpArrangement||'unknown',lsCompatible:p.lsCompatible===true,variableDisplacement:p.variableDisplacement===true}));
    const simultaneityGroups=unique(consumers.map(c=>c.simultaneityGroup)).map(id=>{
      const members=consumers.filter(c=>c.simultaneityGroup===id), qKnown=members.every(c=>c.q!==null), pKnown=members.every(c=>c.p!==null);
      return {id,consumers:members,q:qKnown?members.reduce((s,c)=>s+c.q,0):null,p:pKnown?Math.max(...members.map(c=>c.p)):null,pressureSpread:pKnown?Math.max(...members.map(c=>c.p))-Math.min(...members.map(c=>c.p)):null};
    });
    const independentSources=['independent','multi-inlet'].includes(input.pumpArrangement||'single') && pumps.length>1;
    const commandGroups=[];
    consumers.forEach((c,i)=>{
      const source=independentSources?(c.sourcePump||'UNASSIGNED'):'COMMON';
      const key=`${source}::${c.commandGroup}`;
      let group=commandGroups.find(g=>g.key===key);
      if(!group){group={key,id:c.commandGroup,sourcePump:source==='COMMON'?null:source,consumers:[]};commandGroups.push(group);}
      group.consumers.push(c);
    });
    return {consumers,pumps,simultaneityGroups,states:simultaneityGroups,commandGroups,
      pumpArrangement:input.pumpArrangement||'single',pumpControl:input.pumpControl||'unknown',
      valveGallery:input.valveGallery||'unknown',pumpArchitecture:input.pumpArchitecture||'unknown',
      pumpMargin:num(input.pumpMargin),priorityConsumer:input.priorityConsumer||null,
      priorityMode:input.priorityMode||'none',flowSharing:input.flowSharing===true,
      pressureCompensation:input.pressureCompensation||'none',loadSensing:input.loadSensing===true,
      mode:input.mode||'design',safetyReviewAlways:true};
  }

  function analyze(input={}) {
    const system=normalize(input), recommendations=[], warnings=[], calculations={}, issues=[];
    const add=(key,reason,target,level='conditional',extra={})=>recommendations.push({key,...EQUIPMENT[key],reason,target,level,...extra});
    const pumpCount=Math.max(system.pumps.length,Number(input.pumpCount)||0,1);
    const simultaneous=system.simultaneityGroups;
    const knownGroups=simultaneous.filter(g=>g.q!==null&&g.p!==null);
    calculations.peakSimultaneousFlow=knownGroups.length?Math.max(...knownGroups.map(g=>g.q)):null;
    calculations.peakPressure=knownGroups.length?Math.max(...knownGroups.map(g=>g.p)):null;
    calculations.groupDemand=simultaneous.map(g=>({id:g.id,q:g.q,p:g.p,consumerIds:g.consumers.map(c=>c.id)}));

    // Functional grouping: one directional control section per independently commanded group.
    calculations.directionalSections=system.commandGroups.map((g,i)=>({id:`section-${i+1}`,commandGroup:g.id,sourcePump:g.sourcePump,consumerIds:g.consumers.map(c=>c.id),consumers:g.consumers.map(c=>c.name)}));
    calculations.directionalSectionCount=calculations.directionalSections.length;
    calculations.actuatorCount=system.consumers.length;
    calculations.valveGallery=system.valveGallery;
    if(system.valveGallery==='tandem') warnings.push('گالری Tandem: تقدم بخش‌های بالادست می‌تواند بر دبی بخش‌های پایین‌دست اثر بگذارد؛ ترتیب بخش‌ها باید مطابق توالی و کاتالوگ بررسی شود.');
    if(system.valveGallery==='series') warnings.push('گالری Series: امکان تغذیه بخش بعدی از جریان برگشتی بخش قبلی و تجمع فشار وجود دارد؛ فشارهای بین‌مرحله‌ای و نسبت سطوح مؤثر باید محاسبه شوند.');
    if(system.valveGallery==='parallel') warnings.push('گالری Parallel: توزیع دبی بین بخش‌های فعال می‌تواند تابع بار باشد؛ بدون جبران فشار/Flow Sharing رفتار تقسیم دبی تضمین‌شده نیست.');
    if(system.valveGallery==='mixed') warnings.push('گالری Mixed فقط با نقشه داخلی و کاتالوگ دقیق همان مجموعه شیر قابل تحلیل است.');
    calculations.simultaneityIsNotCommandGrouping=true;
    calculations.commandGroupNotes=system.commandGroups.filter(g=>g.consumers.length>1).map(g=>`گروه فرمان ${g.id}: ${g.consumers.length} مصرف‌کننده با یک بخش کنترلی مشترک؛ اتصال شاخه‌ها و سنکرون‌سازی باید جداگانه بررسی شود.`);
    calculations.directionalSections.forEach((g,i)=>add('directionalValve',`این بخش برای گروه فرمان مستقل «${g.commandGroup}» در نظر گرفته شده است؛ تعداد عملگرهای متصل به آن ${g.consumers.length} است. نوع اسپول و ظرفیت باید از توالی و کاتالوگ تعیین شود.`, `بخش ${i+1} مجموعه شیر برای: ${g.consumers.join('، ')}`,'required',{commandGroup:g.commandGroup,consumerIds:g.consumerIds}));

    // Pressure protection per source; do not silently merge independent pumps.
    const fixedPumps=system.pumps.filter(p=>p.control==='fixed');
    if(system.pumpControl==='fixed'||fixedPumps.length) add('reliefValve','هر منبع فشار با دبی ثابت به حفاظت اضافه‌فشار متناسب با فشار مجاز ضعیف‌ترین جزء نیاز دارد. تنظیم و ظرفیت نهایی باید با کاتالوگ و سناریوی انسداد مسیر بررسی شود.','خروجی هر منبع فشار، پیش از امکان جداسازی یا انسداد مسیر','required');
    else warnings.push('نوع کنترل/حفاظت منبع فشار کامل نیست؛ ضرورت و آرایش حفاظت اضافه‌فشار باید با معماری واقعی منبع تأیید شود.');
    if(pumpCount>1){
      if(system.pumpArrangement==='parallel'){
        add('pumpCheck','برای اتصال موازی به منیفولد مشترک، جلوگیری از برگشت جریان به هر پمپ لازم است؛ اما وجود Check Valve به‌تنهایی سازگاری منحنی‌ها و کنترل پمپ‌ها را ثابت نمی‌کند.','خروجی هر پمپ پیش از کلکتور مشترک','conditional');
        warnings.push('ترکیب دبی پمپ‌ها فقط پس از تطبیق منحنی فشار-دبی، دور، کنترل، فشارهای مجاز و شرایط گذرا قابل تأیید است.');
        issues.push({level:'needs-review',code:'PUMP_PARALLEL_CURVE_REVIEW',message:'پمپ‌های موازی تا زمان بررسی منحنی‌های فشار-دبی، سهم واقعی هر پمپ، کنترل و رفتار راه‌اندازی/توقف تأیید نهایی نمی‌شوند.'});
      } else if(system.pumpArrangement==='independent') {
        warnings.push('مدارهای مستقل: هر مصرف‌کننده باید صریحاً به یک منبع تخصیص یابد؛ تخصیص حدسی یا جمع‌کردن دبی پمپ‌ها ممنوع است.');
        system.consumers.filter(c=>!c.sourcePump).forEach(c=>issues.push({level:'incomplete',code:'UNASSIGNED_SOURCE',consumerId:c.id,message:`منبع تغذیه مصرف‌کننده «${c.name}» تعیین نشده است.`}));
      } else if(system.pumpArrangement==='series') {
        warnings.push('اتصال سری پمپ‌ها در این موتور حل‌گر عمومی ندارد؛ فشار ورودی/خروجی، محدودیت پوسته، آب‌بند و سازنده باید جداگانه بررسی شود.');
        issues.push({level:'needs-review',code:'PUMP_SERIES_UNMODELED',message:'اتصال سری پمپ‌ها بدون مدل اختصاصی قابل تأیید نیست.'});
      } else if(system.pumpArrangement==='multi-inlet') {
        warnings.push('چند ورودی فشار به یک مجموعه شیر فقط با بلوک Mid-Inlet سازگار و جداسازی گالری مطابق کاتالوگ مجاز است؛ هر گروه فرمان باید به یک ورودی مشخص تخصیص یابد.');
        issues.push({level:'needs-review',code:'MID_INLET_COMPATIBILITY_REVIEW',message:'سازگاری گالری چندورودی، جداسازی فشارها و ترتیب ورودی‌های Mid-Inlet باید از نقشه و کاتالوگ همان بلوک تأیید شود.'});
        system.consumers.filter(c=>!c.sourcePump).forEach(c=>issues.push({level:'incomplete',code:'UNASSIGNED_SOURCE',consumerId:c.id,message:`ورودی فشار مصرف‌کننده «${c.name}» در گالری چندورودی تعیین نشده است.`}));
      } else warnings.push('برای چند پمپ، معماری تغذیه مشخص نشده است؛ اتصال مشترک فرض نمی‌شود.');
    }

    // Flow demand and capacity.
    const completeDemand=simultaneous.every(g=>g.q!==null);
    calculations.demandComplete=completeDemand;
    calculations.sourceFlowKnown=system.pumps.length>0&&system.pumps.every(p=>p.q!==null);
    calculations.availableFlow=calculations.sourceFlowKnown?(system.pumpArrangement==='single'||system.pumpArrangement==='parallel'?system.pumps.reduce((s,p)=>s+p.q,0):null):null;
    calculations.flowDeficit=calculations.availableFlow!==null&&calculations.peakSimultaneousFlow!==null?Math.max(0,calculations.peakSimultaneousFlow-calculations.availableFlow):null;
    calculations.flowSharingAllocations=[];
    if(!completeDemand) warnings.push('دبی یک یا چند مصرف‌کننده در بعضی گروه‌های هم‌زمان نامشخص است؛ جمع دبی و کفایت منبع کامل نیست.');
    if(!calculations.sourceFlowKnown){warnings.push('دبی واقعی/نامی منبع یا منابع کامل نیست؛ کفایت دبی قابل تأیید نیست.');issues.push({level:'incomplete',code:'SOURCE_FLOW_UNKNOWN',message:'دبی واقعی/نامی منبع یا منابع کامل نیست.'});}
    if(system.pumps.length&&system.pumps.some(p=>p.p===null)){warnings.push('فشار مجاز یک یا چند پمپ نامشخص است؛ کفایت فشار منبع قابل تأیید نیست.');issues.push({level:'incomplete',code:'SOURCE_PRESSURE_UNKNOWN',message:'فشار مجاز یک یا چند پمپ نامشخص است.'});}
    if(system.pumpControl==='unknown'){issues.push({level:'incomplete',code:'PUMP_CONTROL_UNKNOWN',message:'نوع کنترل پمپ مشخص نشده است؛ معماری حفاظت فشار کامل نیست.'});}
    if(calculations.flowDeficit>0&&system.flowSharing){
      const ratio=calculations.availableFlow/calculations.peakSimultaneousFlow;
      const criticalGroup=simultaneous.find(g=>g.q===calculations.peakSimultaneousFlow);
      calculations.flowSharingAllocations=(criticalGroup?.consumers||[]).map(c=>({consumerId:c.id,requestedFlow:c.q,allocatedFlow:c.q*ratio,allocationRatio:ratio}));
      issues.push({level:'review',code:'FLOW_SHARING_SATURATION',message:`سیستم در اشباع دبی قرار می‌گیرد؛ نسبت تخصیص ایده‌آل اولیه ${Math.round(ratio*100)}٪ است و سرعت عملکردها کاهش می‌یابد. رفتار واقعی باید با منحنی/منطق سازنده شیر تأیید شود.`});
    } else if(calculations.flowDeficit>0) issues.push({level:'critical',code:'FLOW_DEFICIT',message:`کمبود دبی محاسباتی ${calculations.flowDeficit.toFixed(2)} L/min است.`});
    if(['independent','multi-inlet'].includes(system.pumpArrangement)){
      calculations.independentCapacityChecks=[];
      system.simultaneityGroups.forEach(g=>{
        const bySource=new Map();g.consumers.forEach(c=>{if(!c.sourcePump)return;const item=bySource.get(c.sourcePump)||{required:0,unknownFlow:false,consumers:[]};if(c.q===null)item.unknownFlow=true;else item.required+=c.q;item.consumers.push(c);bySource.set(c.sourcePump,item);});
        bySource.forEach((demand,pumpId)=>{const pump=system.pumps.find(p=>p.id===pumpId);if(!pump){issues.push({level:'incomplete',code:'UNKNOWN_SOURCE_PUMP',message:`منبع ${pumpId} برای گروه ${g.id} در فهرست پمپ‌ها پیدا نشد.`});return;}const deficit=pump.q===null||demand.unknownFlow?null:Math.max(0,demand.required-pump.q);const requiredPressure=demand.consumers.some(c=>c.p===null)?null:Math.max(...demand.consumers.map(c=>c.p));calculations.independentCapacityChecks.push({groupId:g.id,pumpId,requiredFlow:demand.unknownFlow?null:demand.required,requiredPressure,availableFlow:pump.q,availablePressure:pump.p,flowDeficit:deficit,pressureDeficit:pump.p===null||requiredPressure===null?null:Math.max(0,requiredPressure-pump.p)});if(demand.unknownFlow)issues.push({level:'incomplete',code:'INDEPENDENT_DEMAND_UNKNOWN',message:`دبی یکی از مصرف‌کننده‌های تغذیه‌شونده از ${pump.name} در گروه ${g.id} نامشخص است؛ کفایت این پمپ قابل تأیید نیست.`});if(deficit>0)issues.push({level:'critical',code:'INDEPENDENT_FLOW_DEFICIT',message:`پمپ ${pump.name} در گروه ${g.id} به میزان ${deficit.toFixed(2)} L/min کمبود دبی دارد.`});if(pump.p!==null&&requiredPressure!==null&&pump.p<requiredPressure)issues.push({level:'critical',code:'INDEPENDENT_PRESSURE_DEFICIT',message:`فشار مجاز پمپ ${pump.name} برای گروه ${g.id} کافی نیست.`});});
      });
    } else if(!['independent','multi-inlet','series'].includes(system.pumpArrangement)&&calculations.peakPressure!==null&&system.pumps.length&&system.pumps.some(p=>p.p!==null)&&Math.min(...system.pumps.filter(p=>p.p!==null).map(p=>p.p))<calculations.peakPressure) issues.push({level:'critical',code:'PRESSURE_CAPACITY',message:'حداکثر فشار مجاز منبع/مجموعه پمپ از فشار موردنیاز مصرف‌کننده کمتر است.'});
    if(system.pumpArrangement==='parallel'&&system.pumps.length>1){
      const controls=unique(system.pumps.map(p=>p.control));
      const pressureRatings=system.pumps.map(p=>p.p).filter(v=>v!==null);
      if(controls.length>1||pressureRatings.length>1&&Math.max(...pressureRatings)-Math.min(...pressureRatings)>10) issues.push({level:'needs-review',code:'PUMP_PARALLEL_COMPATIBILITY',message:'اختلاف کنترل یا فشار مجاز پمپ‌های موازی وجود دارد؛ ترکیب دبی بدون بررسی منحنی‌ها و سازگاری سازنده قابل تأیید نیست.'});
    }

    // Synchronization and flow division.
    const syncConsumers=system.consumers.filter(c=>['approximate','precise'].includes(c.requiredSynchronization));
    if(syncConsumers.length){
      const groups=unique(syncConsumers.map(c=>c.simultaneityGroup));
      groups.forEach(gid=>{
        const members=system.consumers.filter(c=>c.simultaneityGroup===gid&&['approximate','precise'].includes(c.requiredSynchronization));
        const directionsKnown=members.every(c=>c.areaPiston!==null&&c.areaAnnulus!==null);
        const speedsKnown=members.every(c=>c.targetSpeed!==null);
        const flowTargets=members.map(c=>{const area=c.syncDirection==='retract'?c.areaAnnulus:c.areaPiston;return {consumerId:c.id,area,velocity:c.targetSpeed,requiredFlow:area!==null&&c.targetSpeed!==null?area*c.targetSpeed*60/1e6:null};});
        const knownTargets=flowTargets.every(x=>x.requiredFlow!==null),totalTarget=knownTargets?flowTargets.reduce((sum,x)=>sum+x.requiredFlow,0):null;
        calculations.synchronization=calculations.synchronization||[];calculations.synchronization.push({groupId:gid,flowTargets,totalTargetFlow:totalTarget,ratios:knownTargets?flowTargets.map(x=>({consumerId:x.consumerId,ratio:x.requiredFlow/totalTarget})):[]});
        add('flowDivider',`برای سنکرون‌سازی ${members.some(c=>c.requiredSynchronization==='precise')?'دقیق':'تقریبی'} گروه ${gid} باید نسبت دبی بر اساس سطح مؤثر و جهت حرکت تعیین شود؛ تقسیم برابر پیش‌فرض معتبر نیست.`, `شاخه مشترک گروه ${gid}`,'conditional',{consumerIds:members.map(c=>c.id)});
        if(!directionsKnown) issues.push({level:'incomplete',code:'SYNC_AREA_MISSING',message:`برای سنکرون‌سازی گروه ${gid} سطح مؤثر سمت پیستون و حلقوی کامل نیست.`});
        if(!speedsKnown) issues.push({level:'incomplete',code:'SYNC_SPEED_MISSING',message:`برای محاسبه نسبت دبی سنکرون‌سازی گروه ${gid} سرعت خطی هدف وارد نشده است.`});
        if(knownTargets&&members.some((c,i)=>c.q!==null&&Math.abs(c.q-flowTargets[i].requiredFlow)>Math.max(1,c.q*.1))) issues.push({level:'review',code:'SYNC_FLOW_MISMATCH',message:`دبی واردشده با دبی محاسبه‌شده از سطح مؤثر و سرعت هدف در گروه ${gid} اختلاف معنادار دارد.`});
      });
    }
    system.consumers.filter(c=>c.connection==='series-real').forEach(c=>warnings.push(`مصرف‌کننده «${c.name}» اتصال سری واقعی دارد؛ فشارهای بین مراحل و نسبت سطوح مؤثر باید با مدل اختصاصی محاسبه شوند.`));

    // LS, pressure compensation, flow sharing and priority are independent features.
    if(system.loadSensing){
      const compatible=system.pumps.length>0&&system.pumps.every(p=>p.lsCompatible||p.variableDisplacement||p.control==='ls');
      if(compatible) add('loadSensing','سیگنال بالاترین بار فعال باید به کنترل پمپ سازگار برسد و فشار پمپ با Margin سازنده تنظیم شود.','مسیر سیگنال LS از شیر به کنترل پمپ','conditional');
      else {warnings.push('Load Sensing انتخاب شده اما سازگاری کنترل پمپ/شیر و مسیر سیگنال اثبات نشده است.');issues.push({level:'needs-review',code:'LS_COMPATIBILITY',message:'سازگاری LS پمپ و شیر مشخص یا تأیید نشده است.'});}
    }
    if(system.pressureCompensation!=='none') add('pressureCompensator',`جبران فشار از نوع ${system.pressureCompensation} درخواست شده است؛ رفتار Pre/Post و محدوده دبی/افت فشار باید از کاتالوگ شیر تأیید شود. این قابلیت ظرفیت پمپ را افزایش نمی‌دهد.`,'بخش‌های اندازه‌گیری شیر کنترل جهت','conditional');
    if(system.flowSharing) add('flowSharing','Flow Sharing فقط در صورت پشتیبانی واقعی مجموعه شیر و در محدوده کاری سازنده قابل استفاده است؛ در اشباع، دبی عملکردها طبق منطق همان شیر کاهش می‌یابد.','مجموعه شیر چندبخشی','conditional');
    if(system.priorityMode&&system.priorityMode!=='none') add('priorityValve',`اولویت ${system.priorityMode} باید برای مصرف‌کننده مشخص و با دبی لازم، شرایط فعال‌سازی و اثر بر سایر عملکردها تعریف شود. اولویت دبی با اولویت فشار یکی نیست.`,system.priorityConsumer?`شاخه مصرف‌کننده ${system.priorityConsumer}`:'شاخه اولویت‌دار نامشخص','conditional');
    if(system.priorityMode&&system.priorityMode!=='none'&&calculations.availableFlow!==null){
      calculations.priorityAllocations=simultaneous.map(g=>{const priority=g.consumers.find(c=>c.id===system.priorityConsumer||c.name===system.priorityConsumer);if(!priority)return {groupId:g.id,status:'priority-consumer-not-found'};const available=calculations.availableFlow,priorityAllocated=Math.min(priority.q||0,available),remaining=Math.max(0,available-priorityAllocated),others=g.consumers.filter(c=>c.id!==priority.id),otherDemand=others.reduce((sum,c)=>sum+(c.q||0),0),factor=otherDemand>0?Math.min(1,remaining/otherDemand):1;return {groupId:g.id,priorityConsumerId:priority.id,priorityRequested:priority.q,priorityAllocated,prioritySatisfied:priorityAllocated>=(priority.q||0),others:others.map(c=>({consumerId:c.id,requestedFlow:c.q,allocatedFlow:(c.q||0)*factor}))};});
    }

    // Conditional load safety: always screen, even if the UI safety answer is no.
    const mechanicallyLinkedGroups=system.commandGroups.filter(g=>g.consumers.length>1&&g.consumers.some(c=>c.mechanicallyLinked));
    mechanicallyLinkedGroups.forEach(g=>{
      if(g.consumers.some(c=>c.loadClass==='suspended'||c.loadClass==='overrunning'||c.safetyFlag==='yes')) add('loadControl',`مصرف‌کننده‌های گروه فرمان ${g.id} اتصال مکانیکی مشترک دارند؛ تقسیم بار و حفاظت باید در سطح مجموعه تحلیل شود و نصب یک Counterbalance مستقل برای هر جک فرض نمی‌شود.`,`مجموعه عملگرهای مکانیکی گروه ${g.id}`,'safety-review',{consumerIds:g.consumers.map(c=>c.id)});
    });
    system.consumers.forEach(c=>{
      const holdRequested=c.holdPosition==='yes'||c.stopBehavior==='hold';
      const risk=c.loadClass==='suspended'||c.loadClass==='overrunning'||c.movement==='self-driven'||c.stopBehavior==='drift'||c.safetyFlag==='yes'||holdRequested;
      const possibleRisk=risk||c.loadClass==='unknown'||c.stopBehavior==='unknown'||c.safetyFlag==='unknown'||c.type==='winch'||c.type==='hydraulicMotor';
      if(risk){
        if(!c.mechanicallyLinked) add('loadControl',`رفتار بار «${c.name}» خطر حرکت ناخواسته یا بار محرک را نشان می‌دهد. نوع تجهیز باید با جهت بار، فشار برگشت، دبی، نسبت سطح و محل نصب تعیین شود؛ پیشنهاد عمومی به معنی انتخاب نهایی نیست.`,`روی عملگر یا نزدیک پورت‌های آن`,'safety-review',{consumerId:c.id});
        if(c.loadClass==='suspended'||holdRequested) add('pilotCheck','درخواست نگهداری موقعیت وجود دارد؛ Pilot-Operated Check می‌تواند برای قفل‌کردن مسیر بررسی شود، اما جایگزین کنترل تدریجی بار Overrunning نیست.','روی عملگر یا نزدیک پورت‌های آن','conditional',{consumerId:c.id});
        if(c.loadClass==='overrunning'&&!c.mechanicallyLinked) add(c.loadInBothDirections?'dualCounterbalance':'counterbalance','بار محرک تشخیص داده شده است؛ Counterbalance برای کنترل خروج روغن و جلوگیری از فرار بار بررسی شود. سایزینگ به فشار بار، فشار برگشت، دبی عبوری، Pilot Ratio و محل نصب وابسته است.',`نزدیک پورت(های) عملگر ${c.name}`,'safety-review',{consumerId:c.id});
        if(c.type==='winch'||c.type==='hydraulicMotor'||c.type==='motor') add('mechanicalBrake','برای نگهداری ایمن بار در توقف، نشتی داخلی موتور و نیاز به ترمز مکانیکی و ترتیب آزادسازی آن بررسی شود.','روی محور موتور/وینچ','safety-review',{consumerId:c.id});
        if(c.hoseBurstProtection==='yes') add('hoseBurstValve','حفاظت پارگی خط باید نزدیک عملگر ارزیابی شود؛ شیر دور از عملگر در خروجی پاورپک معادل حفاظت نزدیک عملگر نیست.','روی سیلندر یا نزدیک عملگر','conditional',{consumerId:c.id});
      } else if(possibleRisk) {
        warnings.push(`تحلیل اولیه ایمنی «${c.name}» کامل نیست؛ داده نامشخص به معنی نبود خطر نیست. نوع بار، رفتار توقف و نیاز نگهداری موقعیت باید در صورت تشخیص خطر تکمیل شوند.`);
        issues.push({level:'incomplete',code:'SAFETY_SCREEN_INCOMPLETE',consumerId:c.id,message:`ایمنی مصرف‌کننده «${c.name}» به دلیل داده نامشخص قابل تأیید نیست.`});
      }
      if(c.loadClass==='overrunning'&&(c.loadForce===null||c.returnPressure===null||c.pilotRatio===null||c.q===null)) issues.push({level:'incomplete',code:'COUNTERBALANCE_SIZING_DATA_MISSING',consumerId:c.id,message:`برای سایزینگ Counterbalance مصرف‌کننده ${c.name} نیروی بار، فشار برگشت، دبی واقعی و Pilot Ratio/داده سازنده کامل نیست.`});
      if(c.hoseBurstProtection==='yes') add('hoseBurstValve','حفاظت پارگی خط باید نزدیک عملگر ارزیابی شود؛ شیر دور از عملگر در خروجی پاورپک معادل حفاظت نزدیک عملگر نیست.','روی سیلندر یا نزدیک عملگر','conditional',{consumerId:c.id});
      if(c.trappedVolume) add('thermalRelief','احتمال محبوس‌شدن روغن و افزایش فشار بر اثر دما وجود دارد؛ Thermal Relief با تنظیم سازگار با ضعیف‌ترین جزء بررسی شود.','شاخه حجم محبوس','conditional',{consumerId:c.id});
      if(c.speedControl==='yes') add('flowControl',`کنترل مستقل سرعت برای «${c.name}» درخواست شده؛ نوع جبران‌شده/غیرجبران‌شده باید با تغییر بار و دقت موردنیاز تعیین شود.`,`شاخه ${c.name}`,'conditional',{consumerId:c.id});
    });
    const pressureSpreadGroups=simultaneous.filter(g=>g.pressureSpread!==null&&g.pressureSpread>=Math.max(10,(g.p||0)*0.15));
    pressureSpreadGroups.forEach(g=>add('pressureReducer',`در گروه هم‌زمان ${g.id} اختلاف فشار قابل‌توجه وجود دارد. کاهنده فشار فقط یکی از گزینه‌هاست؛ کنترل مستقل یا معماری دیگر نیز باید مقایسه شود.`,`شاخه مصرف‌کننده‌های کم‌فشار گروه ${g.id}`,'conditional'));

    add('returnFilter','فیلتراسیون برگشت باید بر اساس کلاس تمیزی، بیشینه دبی برگشت، فشار برگشت و بای‌پس انتخاب شود؛ این پیشنهاد سایز فیلتر را تعیین نمی‌کند.','خط برگشت پیش از مخزن','baseline');
    add('cooler','خنک‌کن فقط در صورت مثبت‌بودن محاسبه تراز حرارتی و تجاوز دمای روغن از محدوده مجاز لازم می‌شود؛ بدون محاسبه بار حرارتی، نصب آن قطعی نیست.','مدار برگشت یا مدار خنک‌کاری آفلاین','conditional');
    add('pressureFilter','فیلتر فشار فقط در صورت نیاز قطعات حساس به سطح تمیزی بالاتر و پس از بررسی افت فشار، دبی و فشار نامی پیشنهاد می‌شود.','پس از پمپ و پیش از قطعه حساس','conditional');
    add('suctionStrainer','صافی مکش فقط در صورت تأیید سازنده پمپ و با افت فشار بسیار کم قابل استفاده است؛ فیلتر ریز مکش می‌تواند خطر کاویتاسیون ایجاد کند.','بین مخزن و ورودی پمپ','conditional');
    if(system.consumers.some(c=>c.q===null||c.p===null)) warnings.push('برای برخی مصرف‌کننده‌ها فشار یا دبی نامشخص است؛ ظرفیت‌یابی کامل نیست.');
    if(!system.consumers.length){warnings.push('هیچ مصرف‌کننده‌ای تعریف نشده است.');issues.push({level:'invalid',code:'NO_CONSUMERS',message:'برای طراحی مدار باید حداقل یک مصرف‌کننده تعریف شود.'});}
    warnings.push('فیلتر فشار، خنک‌کن و صافی مکش بدون داده کلاس تمیزی، تراز حرارتی، افت مکش و کاتالوگ به‌صورت Required انتخاب نمی‌شوند.');

    const graph=buildGraph(system,recommendations), validation=validate(system,recommendations,issues);
    return {system,recommendations,warnings,graph,validation,calculations,equipmentCatalog:EQUIPMENT,decisionStatus:validation.some(x=>x.level==='critical'||x.level==='invalid')?'needs-correction':validation.some(x=>x.level==='incomplete'||x.level==='needs-review')?'conditional':'preliminary-only'};
  }

  function buildGraph(system,recommendations=[]) {
    const nodes=[],edges=[],node=(id,type,label,meta={})=>nodes.push({id,type,label,...meta}),edge=(from,to,kind='pressure',ports={})=>edges.push({from,to,kind,...ports});
    node('tank','reservoir','مخزن روغن');
    const pumps=system.pumps.length?system.pumps:[{id:'pump-1',name:'پمپ پیشنهادی'}];
    pumps.forEach(p=>{node(p.id,'pump',p.name);edge('tank',p.id,'suction',{fromPort:'TANK',toPort:'S'});});
    const independent=system.pumpArrangement==='independent'&&pumps.length>1;
    const multiInlet=system.pumpArrangement==='multi-inlet'&&pumps.length>1;
    const parallel=system.pumpArrangement==='parallel'&&pumps.length>1;
    if(independent||multiInlet){pumps.forEach((p,i)=>node(`header-${i+1}`,'header',`${independent?'خط فشار مستقل':'ورودی Mid-Inlet'} ${i+1}`));}
    else node('pressure-header','header','منیفولد فشار');
    pumps.forEach((p,i)=>{
      const pumpIndex=i+1;const h=(independent||multiInlet)?`header-${pumpIndex}`:'pressure-header';
      if(parallel){node(`check-${i+1}`,'check','شیر یک‌طرفه خروجی پمپ');edge(p.id,`check-${i+1}`,'pressure',{fromPort:'P',toPort:'IN'});edge(`check-${i+1}`,h,'pressure',{fromPort:'OUT',toPort:'P'});}
      else edge(p.id,h,'pressure',{fromPort:'P',toPort:'P'});
      if(recommendations.some(r=>r.key==='reliefValve')){node(`relief-${i+1}`,'relief','شیر اطمینان');edge(p.id,`relief-${i+1}`,'protection',{fromPort:'P',toPort:'P'});edge(`relief-${i+1}`,'tank','return',{fromPort:'T',toPort:'TANK'});}
    });
    node('return-header','header','کلکتور برگشت');node('return-filter','filter','فیلتر برگشت');edge('return-header','return-filter','return',{fromPort:'OUT',toPort:'IN'});edge('return-filter','tank','return',{fromPort:'OUT',toPort:'TANK'});
    system.commandGroups.forEach((g,i)=>{
      const vid=`directional-${i+1}`;node(vid,'valve',`بخش شیر کنترل جهت ${i+1}`,{commandGroup:g.id,consumerIds:g.consumers.map(c=>c.id)});
      const source=(independent||multiInlet)?(()=>{const ids=unique(g.consumers.map(c=>c.sourcePump).filter(Boolean));if(ids.length!==1)return null;const index=system.pumps.findIndex(p=>p.id===ids[0]);return index>=0?`header-${index+1}`:null;})():'pressure-header';
      if(source) edge(source,vid,'pressure',{fromPort:'P',toPort:'P'});
      else if(independent||multiInlet) node(`unassigned-${i+1}`,'warning',`منبع گروه ${g.id} نامشخص`);
      g.consumers.forEach(c=>{
        node(c.id,'actuator',c.name,{commandGroup:g.id,simultaneityGroup:c.simultaneityGroup});
        edge(vid,c.id,'work-A',{fromPort:'A',toPort:'A'});edge(c.id,vid,'work-B-return',{fromPort:'B',toPort:'B'});
      });
      edge(vid,'return-header','return',{fromPort:'T',toPort:'IN'});
    });
    return {nodes,edges,topology:system.pumpArrangement,commandGroups:system.commandGroups.map(g=>({id:g.id,consumerIds:g.consumers.map(c=>c.id)})),note:'گراف مفهومی با بخش‌های کنترلی گروه‌بندی‌شده است؛ نمادگذاری، سایزینگ و حل‌گر دینامیکی کامل محسوب نمی‌شود.'};
  }

  function validate(system,recommendations,initialIssues=[]) {
    const issues=[...initialIssues];
    system.simultaneityGroups.forEach(g=>{
      if(g.q===null||g.p===null) issues.push({level:'incomplete',code:'DEMAND_DATA_MISSING',state:g.id,message:`گروه هم‌زمانی ${g.id}: فشار یا دبی کامل نیست.`});
      if(g.consumers.length>1&&g.pressureSpread>0) issues.push({level:'review',code:'PRESSURE_SPREAD',state:g.id,message:`گروه ${g.id}: اختلاف فشار ${g.pressureSpread.toFixed(1)} bar بین مصرف‌کننده‌های هم‌زمان وجود دارد.`});
    });
    if(system.pumpArrangement==='series'&&system.pumps.length<2) issues.push({level:'invalid',code:'INVALID_PUMP_SERIES',message:'آرایش سری انتخاب شده اما کمتر از دو پمپ تعریف شده است.'});
    if(system.pumpArrangement==='parallel'&&system.pumps.length>1&&!recommendations.some(r=>r.key==='pumpCheck')) issues.push({level:'review',code:'PARALLEL_PUMP_PROTECTION',message:'حفاظت برگشت جریان پمپ‌های موازی باید بررسی شود.'});
    if(['independent','multi-inlet'].includes(system.pumpArrangement)) system.commandGroups.forEach(g=>{const assigned=unique(g.consumers.map(c=>c.sourcePump).filter(Boolean));if(assigned.length>1)issues.push({level:'invalid',code:'COMMAND_GROUP_MULTIPLE_SOURCES',message:`گروه فرمان ${g.id} به چند منبع فشار تخصیص یافته؛ یک بخش شیر مشترک نمی‌تواند بدون طراحی اختصاصی از چند منبع مستقل تغذیه شود.`});if(!assigned.length)issues.push({level:'incomplete',code:'UNASSIGNED_SOURCE_GROUP',message:`برای گروه فرمان ${g.id} منبع فشار تعیین نشده است.`});});
    if(system.consumers.some(c=>c.connection==='parallel')&&system.consumers.filter(c=>c.connection==='parallel').length>1&&system.consumers.some(c=>c.requiredSynchronization==='none')) issues.push({level:'review',code:'PARALLEL_NOT_SYNCHRONIZED',message:'اتصال موازی به‌تنهایی سنکرون‌سازی دقیق را تضمین نمی‌کند.'});
    return issues;
  }

  function reportHtml(result) {
    const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const recs=result.recommendations.map((r,i)=>`<article><b>${i+1}. ${esc(r.name)}</b><span>${esc(r.level==='required'?'ضروری':r.level==='safety-review'?'بررسی ایمنی':r.level==='baseline'?'پیشنهاد پایه':r.level==='conditional'?'مشروط':'نیازمند بررسی')} — ${esc(r.target)}</span><small>${esc(r.reason)}</small></article>`).join('');
    const issues=[...result.validation.map(x=>x.message),...result.warnings];
    const groups=result.calculations.directionalSections.map((g,i)=>`<li>بخش ${i+1}: گروه فرمان ${esc(g.commandGroup)} — ${g.consumers.map(esc).join('، ')}</li>`).join('');
    return `<section class="hpu-section hydraulic-engine-report"><h3>تصمیم‌های هسته مهندسی مشترک</h3><p>تعداد مصرف‌کننده‌ها: ${result.calculations.actuatorCount} | تعداد بخش‌های کنترلی مستقل: ${result.calculations.directionalSectionCount}</p><ul>${groups}</ul><div class="placement-list">${recs||'<article>برای تصمیم‌گیری هنوز اطلاعات کافی وجود ندارد.</article>'}</div><div class="engineering-notes"><b>اعتبارسنجی و محدودیت‌ها</b><ul>${issues.map(x=>`<li>${esc(x)}</li>`).join('')||'<li>هشدار ساختاری اولیه‌ای ثبت نشد؛ این به معنی تأیید نهایی مدار نیست.</li>'}</ul><p>وضعیت: ${esc(result.decisionStatus)}</p></div><p><b>مدل ساختاری:</b> ${result.graph.nodes.length} گره و ${result.graph.edges.length} اتصال مفهومی.</p></section>`;
  }

  root.HydraulicSystemEngine=Object.freeze({version:'2.0.0',analyze,normalize,buildGraph,validate,EQUIPMENT,reportHtml});
})(typeof window!=='undefined'?window:globalThis);
