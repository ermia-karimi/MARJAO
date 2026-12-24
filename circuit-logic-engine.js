/* MARJAO Circuit Logic Engine v1.0.0
 * Deterministic, side-effect-free evaluation. It never executes physical actions.
 * Unknown input quality is propagated as UNKNOWN, never coerced to false/zero.
 */
(function (root) {
  'use strict';

  const TRI = Object.freeze({ TRUE: 'true', FALSE: 'false', UNKNOWN: 'unknown', INVALID: 'invalid' });
  const COMPARATORS = {
    greater_than: (a, b) => a > b, less_than: (a, b) => a < b,
    equal: (a, b) => a === b, not_equal: (a, b) => a !== b,
    greater_equal: (a, b) => a >= b, less_equal: (a, b) => a <= b
  };

  function indexBy(items, key) { return new Map((items || []).filter(Boolean).map(x => [x[key], x])); }
  function readSignal(snapshot, id, now, maxAgeMs) {
    const raw = snapshot && snapshot[id];
    if (raw === undefined || raw === null) return { status: TRI.UNKNOWN, reason: 'missing_signal' };
    const sample = typeof raw === 'object' && Object.prototype.hasOwnProperty.call(raw, 'value') ? raw : { value: raw };
    if (sample.quality && !['good', 'valid', 'confirmed'].includes(sample.quality)) return { status: TRI.UNKNOWN, reason: `signal_${sample.quality}` };
    if (sample.valid === false) return { status: TRI.INVALID, reason: 'signal_invalid' };
    if (Number.isFinite(maxAgeMs) && Number.isFinite(sample.timestamp) && now - sample.timestamp > maxAgeMs) return { status: TRI.UNKNOWN, reason: 'signal_stale' };
    if (sample.value === undefined || sample.value === null || (typeof sample.value === 'number' && !Number.isFinite(sample.value))) return { status: TRI.UNKNOWN, reason: 'signal_value_unavailable' };
    return { status: 'known', value: sample.value, timestamp: sample.timestamp };
  }
  function combine(operator, values) {
    if (operator === 'NOT') return values[0] === TRI.TRUE ? TRI.FALSE : values[0] === TRI.FALSE ? TRI.TRUE : values[0];
    if (operator === 'AND') {
      if (values.includes(TRI.FALSE)) return TRI.FALSE;
      if (values.includes(TRI.INVALID)) return TRI.INVALID;
      return values.every(v => v === TRI.TRUE) ? TRI.TRUE : TRI.UNKNOWN;
    }
    if (operator === 'OR') {
      if (values.includes(TRI.TRUE)) return TRI.TRUE;
      if (values.includes(TRI.INVALID)) return TRI.INVALID;
      return values.every(v => v === TRI.FALSE) ? TRI.FALSE : TRI.UNKNOWN;
    }
    return TRI.INVALID;
  }
  function evaluateExpression(node, ctx, depth = 0) {
    if (!node || typeof node !== 'object' || depth > ctx.maxDepth) return { value: TRI.INVALID, reason: 'invalid_expression' };
    if (node.type === 'logical') {
      if (!Array.isArray(node.operands) || !node.operands.length) return { value: TRI.INVALID, reason: 'invalid_operands' };
      const children = node.operands.map(n => evaluateExpression(n, ctx, depth + 1));
      return { value: combine(node.operator, children.map(x => x.value)), children };
    }
    if (node.type === 'comparison') {
      const sig = ctx.signals.get(node.signal_id);
      if (!sig) return { value: TRI.INVALID, reason: 'unknown_signal_reference' };
      const sample = readSignal(ctx.snapshot, node.signal_id, ctx.now, sig.validity?.max_age_ms);
      if (sample.status !== 'known') return { value: sample.status, reason: sample.reason };
      const fn = COMPARATORS[node.operator];
      if (!fn) return { value: TRI.INVALID, reason: 'unsupported_comparator' };
      try { return { value: fn(sample.value, node.value) ? TRI.TRUE : TRI.FALSE, actual: sample.value }; }
      catch (_) { return { value: TRI.INVALID, reason: 'comparison_failed' }; }
    }
    if (node.type === 'event') return { value: ctx.eventFlags[node.event_id] === true ? TRI.TRUE : ctx.eventFlags[node.event_id] === false ? TRI.FALSE : TRI.UNKNOWN };
    if (node.type === 'temporal') {
      if (node.operator === 'rising_edge' || node.operator === 'falling_edge') {
        let current;
        let previous;
        if (node.signal_id) {
          const a = readSignal(ctx.snapshot, node.signal_id, ctx.now);
          const b = readSignal(ctx.previousSnapshot, node.signal_id, ctx.now);
          if (a.status !== 'known' || b.status !== 'known') return { value: TRI.UNKNOWN, reason: 'edge_sample_unavailable' };
          current = !!a.value; previous = !!b.value;
        } else {
          current = evaluateExpression(node.expression, ctx, depth + 1).value;
          previous = evaluateExpression(node.expression, { ...ctx, snapshot: ctx.previousSnapshot }, depth + 1).value;
          if (![current, previous].every(v => v === TRI.TRUE || v === TRI.FALSE)) return { value: TRI.UNKNOWN, reason: 'edge_expression_unknown' };
          current = current === TRI.TRUE; previous = previous === TRI.TRUE;
        }
        return { value: (node.operator === 'rising_edge' ? !previous && current : previous && !current) ? TRI.TRUE : TRI.FALSE };
      }
      if (node.operator === 'stable_for' || node.operator === 'within') {
        const history = ctx.history;
        if (!Array.isArray(history) || history.length < 1) return { value: TRI.UNKNOWN, reason: 'temporal_history_unavailable' };
        const cutoff = ctx.now - node.duration_ms;
        const windowSamples = history.filter(s => Number.isFinite(s.timestamp) && s.timestamp <= ctx.now);
        const samples = node.operator === 'within' ? windowSamples.filter(s => s.timestamp >= cutoff) : windowSamples;
        if (!samples.length) return { value: TRI.UNKNOWN, reason: 'temporal_window_uncovered' };
        const values = samples.map(s => evaluateExpression(node.expression, { ...ctx, snapshot: s.signals || s.snapshot || {} }, depth + 1).value);
        if (node.operator === 'within') return { value: values.includes(TRI.TRUE) ? TRI.TRUE : values.includes(TRI.UNKNOWN) || values.includes(TRI.INVALID) ? TRI.UNKNOWN : TRI.FALSE };
        if (values.some(v => v === TRI.FALSE)) return { value: TRI.FALSE };
        if (values.some(v => v !== TRI.TRUE)) return { value: TRI.UNKNOWN };
        const ordered = samples.slice().sort((a, b) => a.timestamp - b.timestamp);
        const earliest = ordered[0].timestamp;
        const maxGap = node.max_sample_gap_ms;
        if (!Number.isFinite(maxGap) || maxGap <= 0) return { value: TRI.UNKNOWN, reason: 'maximum_sample_gap_not_defined' };
        if (earliest > cutoff || ordered.some((sample, i) => i > 0 && sample.timestamp - ordered[i - 1].timestamp > maxGap)) {
          return { value: TRI.UNKNOWN, reason: 'stable_duration_coverage_incomplete' };
        }
        return { value: TRI.TRUE, evidence: 'sampled_stability_within_declared_max_gap' };
      }
      return { value: TRI.INVALID, reason: 'unsupported_temporal_operator' };
    }
    return { value: TRI.INVALID, reason: 'unknown_expression_type' };
  }
  function detectEvents(design, ctx) {
    const results = {};
    for (const event of design.events || []) {
      let value = TRI.UNKNOWN;
      if (['threshold_reached', 'threshold_crossed', 'position_reached'].includes(event.type)) {
        const sig = ctx.signals.get(event.signal_id);
        const current = readSignal(ctx.snapshot, event.signal_id, ctx.now, sig?.validity?.max_age_ms);
        const previous = readSignal(ctx.previousSnapshot, event.signal_id, ctx.now, sig?.validity?.max_age_ms);
        if (current.status === 'known') {
          if (event.type === 'position_reached') value = current.value === event.parameters?.value ? TRI.TRUE : TRI.FALSE;
          else {
            const cmp = COMPARATORS[event.parameters?.operator];
            if (cmp) {
              const reached = cmp(current.value, event.parameters.value);
              if (event.type === 'threshold_reached') value = reached ? TRI.TRUE : TRI.FALSE;
              else if (previous.status === 'known') value = (!cmp(previous.value, event.parameters.value) && reached) ? TRI.TRUE : TRI.FALSE;
            } else value = TRI.INVALID;
          }
        } else value = current.status;
      } else if (event.type === 'signal_lost') {
        const s = readSignal(ctx.snapshot, event.signal_id, ctx.now);
        value = s.status === 'known' ? TRI.FALSE : TRI.TRUE;
      } else if (event.type === 'fault_detected' || event.type === 'command_activated' || event.type === 'command_deactivated' || event.type === 'timer_elapsed' || event.type === 'state_changed' || event.type === 'cycle_completed') {
        const external = ctx.eventInputs[event.event_id];
        value = external === true ? TRI.TRUE : external === false ? TRI.FALSE : TRI.UNKNOWN;
      }
      results[event.event_id] = value;
    }
    return results;
  }
  function evaluate(designInput, input = {}) {
    const design = designInput?.circuit_logic || designInput;
    if (!design || !Array.isArray(design.signals) || !Array.isArray(design.conditions)) throw new TypeError('A valid circuit_logic design model is required.');
    const ctx = {
      signals: indexBy(design.signals, 'signal_id'), snapshot: input.signals || {},
      previousSnapshot: input.previousSignals || {}, history: input.history || [],
      eventInputs: input.eventInputs || {}, eventFlags: {}, now: Number.isFinite(input.now) ? input.now : Date.now(),
      maxDepth: Number.isInteger(input.maxDepth) ? input.maxDepth : 32
    };
    ctx.eventFlags = detectEvents(design, ctx);
    const conditions = {};
    for (const condition of design.conditions) conditions[condition.condition_id] = evaluateExpression(condition.expression, ctx);
    const transitions = [];
    const activeStates = new Set(input.activeStates || []);
    for (const transition of design.transitions || []) {
      if (!activeStates.has(transition.from_state)) continue;
      const trigger = transition.trigger || {};
      const status = trigger.type === 'event' ? (ctx.eventFlags[trigger.event_id] ?? TRI.UNKNOWN) : trigger.type === 'condition' ? (conditions[trigger.condition_id]?.value ?? TRI.INVALID) : TRI.INVALID;
      transitions.push({ transition_id: transition.transition_id, from_state: transition.from_state, to_state: transition.to_state, status, priority: Number.isInteger(transition.priority) ? transition.priority : 0, action_ids: Array.isArray(transition.actions) ? transition.actions.slice() : [] });
    }
    const eligible = transitions.filter(t => t.status === TRI.TRUE);
    const conflicts = [];
    const bySource = new Map();
    eligible.forEach(t => { if (!bySource.has(t.from_state)) bySource.set(t.from_state, []); bySource.get(t.from_state).push(t); });
    for (const [state, group] of bySource) {
      if (group.length > 1) {
        const top = Math.max(...group.map(t => t.priority));
        const winners = group.filter(t => t.priority === top);
        if (winners.length > 1) conflicts.push({ code: 'TRANSITION_CONFLICT', state_id: state, transition_ids: winners.map(t => t.transition_id), reason: 'Multiple true transitions share the highest priority; no transition is selected.' });
      }
    }
    const blockedStates = new Set(conflicts.map(c => c.state_id));
    const selected = [];
    for (const [state, group] of bySource) {
      if (blockedStates.has(state)) continue;
      selected.push(group.slice().sort((a, b) => b.priority - a.priority)[0]);
    }
    return {
      logic_id: design.logic_id || null, design_revision: design.revision || null,
      evaluated_at: ctx.now, event_results: ctx.eventFlags, condition_results: conditions,
      transition_candidates: transitions, selected_transitions: selected, conflicts,
      execution_performed: false,
      notes: ['This result evaluates logic only. It does not execute actions, actuate equipment, or verify physical response.']
    };
  }
  root.MARJAOCircuitLogicEngine = Object.freeze({ version: '1.0.0', TRI, evaluateExpression, detectEvents, evaluate });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MARJAOCircuitLogicEngine;
})(typeof window !== 'undefined' ? window : globalThis);
