/* MARJAO Circuit Logic Workbench v1.3.0
 * Optional, user-authored consumer-to-consumer pressure rules.
 * Evaluation only: no PLC, electrical, hydraulic or physical actuation.
 */
(function (root) {
  'use strict';
  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const unit = 'bar';

  function buildRuleModel(rule, consumers) {
    const source = consumers.find(c => c.id === rule.sourceId);
    const target = consumers.find(c => c.id === rule.targetId);
    if (!source || !target) throw new Error('مصرف‌کننده مبدأ و مقصد را انتخاب کن.');
    if (source.id === target.id) throw new Error('مصرف‌کننده مبدأ و مقصد نمی‌توانند یکسان باشند.');
    const trigger = Number(rule.threshold);
    const reset = Number(rule.resetThreshold);
    if (rule.threshold === '' || !Number.isFinite(trigger) || trigger < 0) throw new Error('آستانه فعال‌سازی فشار را وارد کن.');
    if (rule.resetThreshold === '' || !Number.isFinite(reset) || reset < 0) throw new Error('آستانه برگشت را وارد کن.');
    if (rule.operator === 'greater_equal' ? reset >= trigger : reset <= trigger) {
      throw new Error(rule.operator === 'greater_equal' ? 'برای شرط «بزرگ‌تر یا مساوی»، آستانه برگشت باید کمتر از آستانه فعال‌سازی باشد.' : 'برای شرط «کوچک‌تر یا مساوی»، آستانه برگشت باید بیشتر از آستانه فعال‌سازی باشد.');
    }
    if (rule.sample === '' || !Number.isFinite(Number(rule.sample)) || Number(rule.sample) < 0) throw new Error('مقدار آزمایشی فشار را وارد کن.');

    const signalId = `pressure_${source.id}`;
    const startCondition = 'trigger_reached';
    const resetCondition = 'trigger_reset';
    const startAction = rule.action === 'start' ? 'start_target' : 'stop_target';
    const resetAction = rule.action === 'start' ? 'stop_target' : 'start_target';
    const startType = rule.action === 'start' ? 'start_motion' : 'stop_motion';
    const resetType = rule.action === 'start' ? 'stop_motion' : 'start_motion';
    const resetOperator = rule.operator === 'greater_equal' ? 'less_equal' : 'greater_equal';
    const model = root.MARJAOCircuitLogicModel.createDesignModel({
      logicId: `consumer_rule_${rule.id}`, revision: 1,
      name: `Pressure rule: ${source.name} -> ${target.name}`, initial_state: 'target_off'
    });
    const design = model.circuit_logic;
    design.signals.push({
      signal_id: signalId, type: 'measured', data_type: 'number', name: `${source.name} pressure`,
      source: {source_type:'consumer', source_id:source.id},
      validity: {required:true, max_age_ms:1000}, quantity_type:'pressure', unit
    });
    design.conditions.push(
      {condition_id:startCondition, name:'Activation threshold', expression:{type:'comparison',signal_id:signalId,operator:rule.operator,value:trigger,unit}},
      {condition_id:resetCondition, name:'Reset threshold', expression:{type:'comparison',signal_id:signalId,operator:resetOperator,value:reset,unit}}
    );
    design.actions.push(
      {action_id:'start_target',type:'start_motion',target:{target_type:'consumer',target_id:target.id},parameters:{requested_state:'on',target_name:target.name}},
      {action_id:'stop_target',type:'stop_motion',target:{target_type:'consumer',target_id:target.id},parameters:{requested_state:'off',target_name:target.name}}
    );
    design.states.push({state_id:'target_off',name:'Target off',type:'initial'},{state_id:'target_on',name:'Target on',type:'normal'});
    design.transitions.push(
      {transition_id:'activate_target',from_state:'target_off',to_state:'target_on',trigger:{type:'condition',condition_id:startCondition},priority:10,actions:[startAction]},
      {transition_id:'reset_target',from_state:'target_on',to_state:'target_off',trigger:{type:'condition',condition_id:resetCondition},priority:10,actions:[resetAction]}
    );
    return {model, signalId, source, target, trigger, reset, signalValue:Number(rule.sample)};
  }

  function evaluateRule(rule, consumers, now = Date.now()) {
    const built = buildRuleModel(rule, consumers);
    const validation = root.MARJAOCircuitLogicValidator.validate(built.model, {mode:'draft',context:{consumers}}).validation;
    if (validation.status === 'invalid') throw new Error(validation.findings.filter(x=>x.severity==='error').map(x=>x.message).join('؛ ') || 'مدل شرطی معتبر نیست.');
    const activeState = rule.state === 'on' ? 'target_on' : 'target_off';
    const result = root.MARJAOCircuitLogicEngine.evaluate(built.model, {
      signals:{[built.signalId]:{value:built.signalValue,timestamp:now,quality:'good',valid:true}},
      activeStates:[activeState], now
    });
    const selected = result.selected_transitions[0] || null;
    return {built, validation, result, selected, condition:result.condition_results[rule.state==='on'?'trigger_reset':'trigger_reached']};
  }

  function mount(form) {
    if (!form || $('#circuitLogicWorkbench', form)) return;
    form.insertAdjacentHTML('beforeend', `
      <section class="logic-workbench" id="circuitLogicWorkbench" dir="rtl">
        <div class="logic-workbench-head"><div><span class="eyebrow">Optional Conditional Logic</span><h3>شرطی‌سازی عملکرد مصرف‌کننده‌ها</h3>
          <p>هیچ شرطی به‌صورت پیش‌فرض ساخته نمی‌شود. فقط اگر لازم داری، رابطه بین فشار یک مصرف‌کننده و شروع یا توقف مصرف‌کننده دیگر را اضافه کن.</p></div><span class="logic-version">Logic Engine 1.3</span></div>
        <div class="logic-rule-toolbar"><div><b>قواعد تعریف‌شده</b><small id="logicRuleCount">۰ شرط</small></div><button type="button" class="btn btn-secondary" id="logicAddRule">+ افزودن شرط</button></div>
        <div id="logicRulesList" class="logic-rules-list"><div class="logic-no-rules">هنوز هیچ شرطی تعریف نشده است. مدار در حالت عادی و بدون شرط اضافه باقی می‌ماند.</div></div>
        <div class="logic-output" id="logicEvaluationOutput" aria-live="polite"></div>
        <details class="logic-model-details"><summary>نکات و محدودیت‌های فنی</summary><ul>
          <li>مقدار فشار در این فرم برای شبیه‌سازی و ارزیابی منطق است؛ هنوز از حسگر واقعی دریافت نمی‌شود.</li>
          <li>برای اجرای واقعی، نقطه نصب حسگر فشار، ورودی PLC یا رله، نوع فرمان و اینترلاک‌ها باید در مدار کنترل تعریف شوند.</li>
          <li>هر قاعده دارای آستانه فعال‌سازی و آستانه برگشت مستقل است تا از قطع‌و‌وصل سریع جلوگیری شود.</li>
          <li>این ارزیابی فرمان فیزیکی صادر نمی‌کند و جایگزین طراحی ایمنی ماشین نیست.</li>
        </ul></details>
      </section>`);

    const panel = $('#circuitLogicWorkbench', form);
    const consumerSection = $('#hpuConsumers', form)?.closest('.hpu-section');
    if (consumerSection && panel) consumerSection.insertAdjacentElement('afterend', panel);
    else { const submitButton = form.querySelector('.calc-submit'); if (submitButton && panel) form.insertBefore(panel, submitButton); }
    const list = $('#logicRulesList', panel);
    const output = $('#logicEvaluationOutput', panel);
    const consumerList = $('#hpuConsumers');
    let nextId = 1;

    function getConsumers() {
      return [...(consumerList?.querySelectorAll('.hpu-consumer') || [])].map((row, i) => ({
        id:`hpu-consumer-${i+1}`,
        name:row.querySelector('[name="consumerName"]')?.value.trim() || `مصرف‌کننده ${i+1}`
      }));
    }
    function options(selected='') {
      const consumers = getConsumers();
      return `<option value="">انتخاب مصرف‌کننده</option>${consumers.map(c=>`<option value="${esc(c.id)}" ${c.id===selected?'selected':''}>${esc(c.name)}</option>`).join('')}`;
    }
    function refreshConsumerOptions() {
      list.querySelectorAll('.logic-consumer-select').forEach(select => {
        const previous = select.value;
        const available = getConsumers();
        select.innerHTML = options(previous);
        if (!available.some(c=>c.id===previous)) select.value='';
      });
      const hasConsumers = getConsumers().length >= 2;
      $('#logicAddRule',panel).disabled = !hasConsumers;
      if (!hasConsumers && list.querySelector('.logic-rule-card')) {
        output.innerHTML = '<div class="logic-result is-warning">برای تعریف رابطه بین دو مصرف‌کننده، دست‌کم دو مصرف‌کننده لازم است. ابتدا مصرف‌کننده‌ها را در فرم بالا اضافه کن.</div>';
      }
    }
    function updateCount() {
      const count = list.querySelectorAll('.logic-rule-card').length;
      $('#logicRuleCount',panel).textContent = `${count.toLocaleString('fa-IR')} شرط`;
      if (!count) list.innerHTML = '<div class="logic-no-rules">هنوز هیچ شرطی تعریف نشده است. مدار در حالت عادی و بدون شرط اضافه باقی می‌ماند.</div>';
    }
    function addRule() {
      const consumers = getConsumers();
      if (consumers.length < 2) {
        output.innerHTML = '<div class="logic-result is-warning">برای ساخت شرط، ابتدا حداقل دو مصرف‌کننده اضافه کن.</div>';
        return;
      }
      list.querySelector('.logic-no-rules')?.remove();
      const id = nextId++;
      list.insertAdjacentHTML('beforeend', `
        <article class="logic-rule-card" data-rule-id="${id}">
          <header><b>شرط ${id}</b><label class="logic-enabled"><input type="checkbox" class="logic-rule-enabled" checked> فعال</label><button type="button" class="logic-remove-rule" aria-label="حذف شرط">حذف</button></header>
          <div class="logic-rule-grid">
            <label class="calc-field"><span>فشار کدام مصرف‌کننده بررسی شود؟</span><select class="logic-source logic-consumer-select">${options()}</select></label>
            <label class="calc-field"><span>شرط فشار</span><select class="logic-operator"><option value="greater_equal">بزرگ‌تر یا مساوی شود (≥)</option><option value="less_equal">کوچک‌تر یا مساوی شود (≤)</option></select></label>
            <label class="calc-field"><span>آستانه فعال‌سازی <small>bar</small></span><input class="logic-threshold" type="number" min="0" step="any" placeholder="مثلاً ۸۰"></label>
            <label class="calc-field"><span>آستانه برگشت <small>bar</small></span><input class="logic-reset" type="number" min="0" step="any" placeholder="مثلاً ۷۵"></label>
            <label class="calc-field"><span>با برقرارشدن شرط، چه اتفاقی بیفتد؟</span><select class="logic-action"><option value="start">مصرف‌کننده مقصد شروع به کار کند</option><option value="stop">مصرف‌کننده مقصد متوقف شود</option></select></label>
            <label class="calc-field"><span>کدام مصرف‌کننده هدف قرار بگیرد؟</span><select class="logic-target logic-consumer-select">${options()}</select></label>
            <label class="calc-field"><span>مقدار آزمایشی فشار <small>bar؛ برای تست منطق</small></span><input class="logic-sample" type="number" min="0" step="any" placeholder="مثلاً ۸۲"></label>
            <label class="calc-field"><span>وضعیت فعلی مصرف‌کننده هدف در تست</span><select class="logic-state"><option value="off">خاموش</option><option value="on">روشن</option></select></label>
          </div>
          <p class="logic-rule-hint">برای شرط ≥، فشار با رسیدن به آستانه فعال‌سازی فرمان را اجرا می‌کند و با افت تا آستانه برگشت، فرمان معکوس می‌شود. برای شرط ≤ رفتار برعکس است.</p>
          <button type="button" class="btn btn-primary logic-evaluate-rule">ارزیابی این شرط</button>
          <div class="logic-rule-result" aria-live="polite"></div>
        </article>`);
      updateCount();
      refreshConsumerOptions();
    }

    $('#logicAddRule',panel).addEventListener('click', addRule);
    list.addEventListener('click', event => {
      const card = event.target.closest('.logic-rule-card');
      if (event.target.closest('.logic-remove-rule')) {
        card?.remove(); updateCount(); return;
      }
      if (event.target.closest('.logic-evaluate-rule')) {
        if (!card) return;
        const resultBox = card.querySelector('.logic-rule-result');
        if (!card.querySelector('.logic-rule-enabled').checked) {
          resultBox.innerHTML = '<div class="logic-result is-neutral">این شرط غیرفعال است و در ارزیابی وارد نمی‌شود.</div>';
          return;
        }
        const rule = {
          id:card.dataset.ruleId,
          sourceId:card.querySelector('.logic-source').value,
          targetId:card.querySelector('.logic-target').value,
          operator:card.querySelector('.logic-operator').value,
          threshold:card.querySelector('.logic-threshold').value,
          resetThreshold:card.querySelector('.logic-reset').value,
          action:card.querySelector('.logic-action').value,
          sample:card.querySelector('.logic-sample').value,
          state:card.querySelector('.logic-state').value
        };
        try {
          const evaluated = evaluateRule(rule,getConsumers());
          const condition = evaluated.condition?.value || 'unknown';
          const selected = evaluated.selected;
          const nextState = selected ? selected.to_state==='target_on'?'on':'off' : rule.state;
          const conditionLabel = condition==='true'?'شرط برقرار است':condition==='false'?'شرط برقرار نیست':condition==='unknown'?'وضعیت نامشخص است':'ورودی یا مدل نامعتبر است';
          const actionLabel = selected ? (nextState==='on'?'درخواست شروع':'درخواست توقف') : 'تغییری در وضعیت درخواست نمی‌شود';
          resultBox.innerHTML = `<div class="logic-result ${condition==='true'?'is-good':condition==='false'?'is-neutral':'is-warning'}"><b>${conditionLabel}</b><p>فشار آزمایشی ${esc(rule.sample)} bar در «${esc(evaluated.built.source.name)}»؛ آستانه فعال‌سازی ${esc(rule.threshold)} bar و برگشت ${esc(rule.resetThreshold)} bar.</p><p>${actionLabel} برای «${esc(evaluated.built.target.name)}».</p><small>اعتبارسنجی: ${evaluated.validation.summary.errors} خطا، ${evaluated.validation.summary.warnings} هشدار. فرمان فیزیکی ارسال نشده است.</small></div>`;
          if (selected) card.querySelector('.logic-state').value = nextState;
        } catch (error) {
          resultBox.innerHTML = `<div class="logic-result is-warning"><b>ارزیابی انجام نشد</b><p>${esc(error.message || error)}</p></div>`;
        }
      }
    });
    list.addEventListener('change', event => {
      if (event.target.matches('.logic-operator')) {
        const card = event.target.closest('.logic-rule-card');
        const reset = card?.querySelector('.logic-reset');
        if (reset) reset.placeholder = event.target.value==='greater_equal'?'کمتر از آستانه فعال‌سازی':'بیشتر از آستانه فعال‌سازی';
      }
    });
    const refresh = () => refreshConsumerOptions();
    if (consumerList && typeof MutationObserver !== 'undefined') new MutationObserver(refresh).observe(consumerList,{childList:true,subtree:true});
    consumerList?.addEventListener('input',refresh);
    consumerList?.addEventListener('change',refresh);
    refreshConsumerOptions();
  }

  function collectRules() {
    const panel = document.querySelector('#circuitLogicWorkbench');
    if (!panel) return [];
    const consumers = [...(document.querySelector('#hpuConsumers')?.querySelectorAll('.hpu-consumer') || [])].map((row, i) => ({id:`hpu-consumer-${i+1}`, name:row.querySelector('[name="consumerName"]')?.value.trim() || `مصرف‌کننده ${i+1}`}));
    return [...panel.querySelectorAll('.logic-rule-card')].filter(card => card.querySelector('.logic-rule-enabled')?.checked).map(card => {
      const rule = {id:card.dataset.ruleId, sourceId:card.querySelector('.logic-source')?.value || '', targetId:card.querySelector('.logic-target')?.value || '', operator:card.querySelector('.logic-operator')?.value || 'greater_equal', threshold:card.querySelector('.logic-threshold')?.value ?? '', resetThreshold:card.querySelector('.logic-reset')?.value ?? '', action:card.querySelector('.logic-action')?.value || 'start', sample:'0'};
      const built = buildRuleModel(rule, consumers);
      const validation = root.MARJAOCircuitLogicValidator.validate(built.model, {mode:'draft',context:{consumers}}).validation;
      if (validation.status === 'invalid') throw new Error(validation.findings.filter(x=>x.severity==='error').map(x=>x.message).join('؛ ') || 'مدل شرطی معتبر نیست.');
      return {...rule, sourceName:built.source.name, targetName:built.target.name, sourceIndex:Number(rule.sourceId.split('-').pop())-1, targetIndex:Number(rule.targetId.split('-').pop())-1};
    });
  }

  root.MARJAOCircuitLogicWorkbench = Object.freeze({version:'1.3.0',mount,buildRuleModel,evaluateRule,collectRules});
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MARJAOCircuitLogicWorkbench;
})(typeof window !== 'undefined' ? window : globalThis);
