/* MARJAO Circuit Logic Workbench v1.1.0
 * Drafts and evaluates pressure hysteresis logic. Evaluation only; no physical actuation.
 */
(function (root) {
  'use strict';
  const $ = (selector, root) => (root || document).querySelector(selector);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function mount(form) {
    if (!form || $('#circuitLogicWorkbench', form)) return;
    form.insertAdjacentHTML('beforeend', `
      <section class="logic-workbench" id="circuitLogicWorkbench" dir="rtl">
        <div class="logic-workbench-head"><div><span class="eyebrow">Conditional Logic</span><h3>منطق شرطی عملکرد تجهیزات</h3>
          <p>شرط، نقطه اندازه‌گیری، محدوده برگشت و فرمان مقصد را تعریف کن. این بخش فقط مدل منطقی را می‌سازد و ارزیابی می‌کند؛ خروجی واقعی به PLC، کنتاکتور یا شیر ارسال نمی‌شود.</p></div><span class="logic-version">Logic Engine 1.1</span></div>
        <div class="logic-workbench-grid">
          <div class="logic-card"><h4>۱. ورودی و حسگر</h4>
            <label class="calc-field"><span>متغیر اندازه‌گیری</span><select id="logicSignalType"><option value="pressure">فشار</option><option value="temperature">دما</option><option value="position">موقعیت</option><option value="flow">دبی</option></select></label>
            <label class="calc-field"><span>محل اندازه‌گیری / شناسه نقطه</span><input id="logicSensorLocation" maxlength="100" value="خط فشار جک A" placeholder="مثلاً پورت A جک یا خروجی پمپ"></label>
            <label class="calc-field"><span>مقدار فعلی سیگنال <small id="logicSignalUnit">bar</small></span><input id="logicSignalValue" type="number" step="any" value="82"></label>
            <label class="calc-field"><span>کیفیت داده حسگر</span><select id="logicSignalQuality"><option value="good">معتبر و تازه</option><option value="stale">قدیمی / منقضی</option><option value="invalid">نامعتبر</option><option value="missing">داده دریافت نشده</option></select></label>
          </div>
          <div class="logic-card"><h4>۲. آستانه و هیسترزیس</h4>
            <label class="calc-field"><span>آستانه فعال‌سازی <small id="logicStartUnit">bar</small></span><input id="logicStartThreshold" type="number" min="0" step="any" value="80"></label>
            <label class="calc-field"><span>آستانه غیرفعال‌سازی / برگشت <small id="logicStopUnit">bar</small></span><input id="logicStopThreshold" type="number" min="0" step="any" value="75"></label>
            <label class="calc-field"><span>وضعیت فعلی تجهیز</span><select id="logicActiveState"><option value="pump_off">خاموش</option><option value="pump_on">روشن</option></select></label>
            <p class="hpu-help">برای متغیر فشار، آستانه برگشت باید پایین‌تر از آستانه فعال‌سازی باشد. این فاصله از قطع‌و‌وصل سریع نزدیک یک نقطه جلوگیری می‌کند.</p>
          </div>
          <div class="logic-card"><h4>۳. فرمان مقصد</h4>
            <label class="calc-field"><span>تجهیز هدف</span><input id="logicTargetName" maxlength="80" value="موتور الکتریکی پمپ ۲"></label>
            <label class="calc-field"><span>نوع فرمان</span><select id="logicCommandType"><option value="electrical">روشن/خاموش از مدار فرمان الکتریکی</option><option value="solenoid">فعال‌سازی شیر برقی</option><option value="hydraulic">فرمان هیدرولیکی / شیر ترتیبی</option></select></label>
            <label class="calc-field"><span>رفتار در قطع یا نامعتبرشدن سیگنال</span><select id="logicFailBehavior"><option value="hold">عدم صدور فرمان جدید و حفظ وضعیت قبلی</option><option value="stop">درخواست توقف؛ نیازمند مدار ایمن مستقل</option><option value="fault">ورود به وضعیت خطا و نیاز به بازنشانی</option></select></label>
            <p class="hpu-help">انتخاب «توقف» در این نمونه فقط یک سیاست پیشنهادی است؛ ایمنی آن به تحلیل خطر، مدار فرمان و رفتار واقعی بار وابسته است.</p>
          </div>
          <div class="logic-card"><h4>۴. ارزیابی سناریو</h4>
            <button type="button" class="btn btn-primary" id="logicEvaluateBtn">ارزیابی منطق</button>
            <div class="logic-state-flow"><span data-state="pump_off" class="is-active">خاموش</span><i>⇄</i><span data-state="pump_on">روشن</span></div>
            <p class="hpu-help">نمونه: فشار به ۸۰ bar برسد، پمپ روشن شود؛ با افت فشار به ۷۵ bar، خاموش شود. اعداد صرفاً مثال هستند و باید با نیاز واقعی و حدود مجاز تجهیزات تعیین شوند.</p>
          </div>
        </div>
        <div class="logic-output" id="logicEvaluationOutput" aria-live="polite"><div class="result-empty">ورودی‌ها را تکمیل کن و منطق را ارزیابی کن.</div></div>
        <details class="logic-model-details"><summary>محدودیت‌های فنی این مرحله</summary><ul>
          <li>ارزیابی بر اساس یک نمونه سیگنال انجام می‌شود؛ هنوز ارتباط با حسگر واقعی، PLC، کنتاکتور یا شیر برقی وجود ندارد.</li>
          <li>تأخیر زمانی، فیلترکردن نویز، تأیید چندحسگری، اینترلاک و توالی چندمرحله‌ای هنوز به Runtime و داده زمانی واقعی متصل نشده‌اند.</li>
          <li>در حالت خرابی سیگنال، وضعیت خروجی واقعی قابل تضمین نیست؛ مدار ایمنی مستقل و تحلیل رفتار قطع برق/خرابی باید طراحی شوند.</li>
          <li>این مدل جایگزین طراحی ایمنی ماشین یا تأیید مهندس کنترل و هیدرولیک نیست.</li>
        </ul></details>
      </section>`);

    const panel = $('#circuitLogicWorkbench', form);
    const output = $('#logicEvaluationOutput', panel);
    const stateSelect = $('#logicActiveState', panel);
    const stateFlow = $('.logic-state-flow', panel);
    const units = {pressure:'bar', temperature:'°C', position:'mm', flow:'L/min'};
    $('#logicSignalType', panel).addEventListener('change', e => {
      const unit = units[e.target.value];
      ['logicSignalUnit','logicStartUnit','logicStopUnit'].forEach(id => { const node = $('#'+id,panel); if(node) node.textContent=unit; });
    });
    const updateFlow = () => stateFlow.querySelectorAll('[data-state]').forEach(node => node.classList.toggle('is-active', node.dataset.state === stateSelect.value));
    stateSelect.addEventListener('change', updateFlow);

    $('#logicEvaluateBtn', panel).addEventListener('click', () => {
      try {
        const signalType = $('#logicSignalType',panel).value;
        const location = $('#logicSensorLocation',panel).value.trim();
        const targetName = $('#logicTargetName',panel).value.trim();
        const start = Number($('#logicStartThreshold',panel).value);
        const stop = Number($('#logicStopThreshold',panel).value);
        const rawValue = $('#logicSignalValue',panel).value;
        const quality = $('#logicSignalQuality',panel).value;
        const unit = units[signalType];
        if (!location || !targetName) throw new Error('محل اندازه‌گیری و نام تجهیز هدف الزامی است.');
        if (rawValue.trim()==='' && quality==='good') throw new Error('مقدار سیگنال معتبر را وارد کن.');
        const value = Number(rawValue);
        if (!Number.isFinite(start) || !Number.isFinite(stop) || start < 0 || stop < 0) throw new Error('آستانه‌ها باید عدد معتبر و نامنفی باشند.');
        if (signalType==='pressure' && stop >= start) throw new Error('برای منطق فشار، آستانه برگشت باید کمتر از آستانه فعال‌سازی باشد.');
        if (signalType!=='pressure' && stop===start) throw new Error('برای جلوگیری از ناپایداری، دو آستانه باید متفاوت باشند.');
        if (quality==='good' && (!Number.isFinite(value) || value < 0)) throw new Error('مقدار سیگنال باید عدد معتبر و نامنفی باشد.');

        const signalId = 'process_signal';
        const commandId = 'target_equipment_command';
        const on = signalType==='pressure' ? {type:'comparison',signal_id:signalId,operator:'greater_equal',value:start,unit} : {type:'comparison',signal_id:signalId,operator:'greater_equal',value:start,unit};
        const off = {type:'comparison',signal_id:signalId,operator:'less_equal',value:stop,unit};
        const model = root.MARJAOCircuitLogicModel.createDesignModel({logicId:'conditional_equipment_control',revision:1,name:'Conditional equipment control',initial_state:'pump_off'});
        const design = model.circuit_logic;
        design.signals.push({signal_id:signalId,type:'measured',data_type:'number',name:signalType,source:{source_type:'external',source_id:location},validity:{required:true,max_age_ms:1000},quantity_type:signalType==='position'?'length':signalType,unit});
        design.conditions.push({condition_id:'activate_condition',name:'Activation threshold',expression:on},{condition_id:'deactivate_condition',name:'Deactivation threshold',expression:off});
        design.actions.push(
          {action_id:'start_target',type:'activate_command',target:{target_type:'command',target_id:commandId},parameters:{target_name:targetName,command_type:$('#logicCommandType',panel).value,requested_state:'on'}},
          {action_id:'stop_target',type:'deactivate_command',target:{target_type:'command',target_id:commandId},parameters:{target_name:targetName,command_type:$('#logicCommandType',panel).value,requested_state:'off'}}
        );
        design.states.push({state_id:'pump_off',name:'Off',type:'initial'},{state_id:'pump_on',name:'On',type:'normal'});
        design.transitions.push({transition_id:'activate_equipment',from_state:'pump_off',to_state:'pump_on',trigger:{type:'condition',condition_id:'activate_condition'},priority:10,actions:['start_target']},{transition_id:'deactivate_equipment',from_state:'pump_on',to_state:'pump_off',trigger:{type:'condition',condition_id:'deactivate_condition'},priority:10,actions:['stop_target']});
        const validation = root.MARJAOCircuitLogicValidator.validate(model,{mode:'draft',context:{commands:[{id:commandId}]}}).validation;
        if (validation.status==='invalid') throw new Error(validation.findings.map(x=>x.message).join('؛ ')||'مدل منطقی معتبر نیست.');
        const signals = quality==='missing'?{}:{[signalId]:{value,timestamp:Date.now(),quality:quality==='stale'?'stale':'good',valid:quality!=='invalid'}};
        const result = root.MARJAOCircuitLogicEngine.evaluate(model,{signals,activeStates:[stateSelect.value],now:Date.now()});
        const conditionId = stateSelect.value==='pump_off'?'activate_condition':'deactivate_condition';
        const condition = result.condition_results[conditionId];
        const selected = result.selected_transitions[0];
        const labels = {true:'شرط برقرار است',false:'شرط برقرار نیست',unknown:'نامشخص؛ داده معتبر یا تازه در دسترس نیست',invalid:'مدل یا ورودی نامعتبر است'};
        const statusClass = condition.value==='true'?'is-good':condition.value==='false'?'is-neutral':'is-warning';
        const actionText = selected ? (selected.to_state==='pump_on'?'درخواست روشن‌شدن':'درخواست خاموش‌شدن') : 'فرمان جدیدی صادر نمی‌شود';
        const failText = quality==='good'?'':({missing:'سیگنال دریافت نشده',stale:'سیگنال منقضی است',invalid:'سیگنال نامعتبر است'}[quality]);
        const failPolicy = $('#logicFailBehavior',panel).value;
        output.innerHTML = `<div class="logic-result ${statusClass}"><b>${escapeHtml(labels[condition.value]||condition.value)}</b><p>مقدار ${escapeHtml(unit)} در نقطه «${escapeHtml(location)}»: <strong>${quality==='good'?escapeHtml(value):'—'}</strong> | آستانه روشن‌شدن: ${escapeHtml(start)} | آستانه خاموش‌شدن: ${escapeHtml(stop)}</p><p>وضعیت پیش از ارزیابی: <strong>${stateSelect.value==='pump_on'?'روشن':'خاموش'}</strong> — نتیجه: <strong>${escapeHtml(actionText)}</strong> برای «${escapeHtml(targetName)}»</p>${failText?`<p>کیفیت سیگنال: ${escapeHtml(failText)}. سیاست انتخاب‌شده: ${escapeHtml(failPolicy==='hold'?'حفظ وضعیت قبلی':failPolicy==='stop'?'درخواست توقف (تأیید ایمنی نشده)':'ورود به وضعیت خطا')}؛ این سیاست در این ارزیابی به خروجی فیزیکی تبدیل نمی‌شود.</p>`:''}<small>اعتبارسنجی مدل: ${validation.summary.warnings} هشدار / ${validation.summary.errors} خطا. اجرای فیزیکی: انجام نشده.</small></div>`;
        if(selected) stateSelect.value=selected.to_state;
        updateFlow();
      } catch (error) {
        output.innerHTML = `<div class="logic-result is-warning"><b>ارزیابی انجام نشد</b><p>${escapeHtml(error.message||error)}</p></div>`;
      }
    });
  }
  root.MARJAOCircuitLogicWorkbench = Object.freeze({version:'1.1.0',mount});
  if (typeof module!=='undefined'&&module.exports) module.exports=root.MARJAOCircuitLogicWorkbench;
})(typeof window!=='undefined'?window:globalThis);
