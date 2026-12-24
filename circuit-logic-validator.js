/* MARJAO Circuit Logic Validator v1.0.0
 * Draft and strict validation for the independent Circuit Logic design model.
 * This validates data structure and logical consistency; it does not prove
 * physical feasibility, functional safety, or machine-level safety.
 */
(function (root) {
  'use strict';

  const MODEL = root.MARJAOCircuitLogicModel ||
    (typeof require === 'function' ? require('./circuit-logic-model.js') : null);
  if (!MODEL) throw new Error('MARJAOCircuitLogicModel must be loaded first.');

  const ARRAY_FIELDS = ['signals', 'events', 'conditions', 'actions', 'relationships', 'states', 'transitions'];
  const ID_FIELDS = {
    signals: 'signal_id', events: 'event_id', conditions: 'condition_id',
    actions: 'action_id', relationships: 'relationship_id', states: 'state_id',
    transitions: 'transition_id'
  };
  const UNITS = {
    pressure: new Set(['Pa', 'kPa', 'MPa', 'bar']),
    flow: new Set(['m3/s', 'L/s', 'L/min', 'mL/min']),
    length: new Set(['m', 'cm', 'mm']),
    linear_velocity: new Set(['m/s', 'mm/s']),
    rotational_speed: new Set(['rpm', 'rad/s']),
    force: new Set(['N', 'kN']),
    torque: new Set(['N.m', 'N·m']),
    time: new Set(['ms', 's', 'min']),
    temperature: new Set(['K', 'degC', '°C']),
    power: new Set(['W', 'kW']),
    volume: new Set(['m3', 'L', 'mL']),
    area: new Set(['m2', 'mm2']),
    dimensionless: new Set(['1', ''])
  };
  const COMPARISONS = new Set(['greater_than', 'less_than', 'equal', 'not_equal', 'greater_equal', 'less_equal']);
  const LOGICAL = new Set(['AND', 'OR', 'NOT']);
  const RELATIONSHIPS = new Set(['sequence', 'parallel', 'dependency', 'interlock', 'branch', 'loop', 'priority', 'timeout']);
  const EVENT_TYPES = new Set([
    'threshold_reached', 'threshold_crossed', 'position_reached', 'command_activated',
    'command_deactivated', 'timer_elapsed', 'state_changed', 'fault_detected',
    'signal_lost', 'cycle_completed'
  ]);
  const ACTION_TYPES = new Set([
    'start_motion', 'stop_motion', 'change_direction', 'activate_command',
    'deactivate_command', 'hold_position', 'release_position', 'enter_fault_state', 'reset_fault'
  ]);

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }
  function isNonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }
  function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }
  function uniqueId(id) {
    return typeof id === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(id);
  }

  function validate(input, options = {}) {
    const mode = options.mode === 'strict' ? 'strict' : 'draft';
    const findings = [];
    const add = (code, severity, category, message, entity = null, field = null, blocking = false, details = {}) => {
      findings.push({ code, severity, category, message, entity, field, blocking, ...details });
    };
    const data = isObject(input) && isObject(input.circuit_logic) ? input.circuit_logic : null;
    if (!data) {
      add('SCHEMA_001', 'error', 'schema_validation', 'Root object circuit_logic is required.', null, 'circuit_logic', true);
      return result(null, findings, mode);
    }

    if (data.schema_version !== MODEL.version) {
      add('SCHEMA_002', 'error', 'schema_validation', `Unsupported schema_version; expected ${MODEL.version}.`, null, 'schema_version', true, { expected: MODEL.version, received: data.schema_version ?? null });
    }
    if (!isNonEmptyString(data.logic_id)) add('SCHEMA_003', 'error', 'schema_validation', 'logic_id is required.', null, 'logic_id', true);
    if (!Number.isInteger(data.revision) || data.revision < 1) add('SCHEMA_004', 'error', 'schema_validation', 'revision must be a positive integer.', null, 'revision', true);
    if (!isObject(data.metadata)) add('SCHEMA_005', 'error', 'schema_validation', 'metadata must be an object.', null, 'metadata', true);

    ARRAY_FIELDS.forEach(field => {
      if (!Array.isArray(data[field])) add('SCHEMA_006', 'error', 'schema_validation', `${field} must be an array.`, null, field, true);
    });
    if (findings.some(x => x.blocking && x.category === 'schema_validation')) return result(data, findings, mode);

    const indexes = new Map();
    const allIds = new Map();
    ARRAY_FIELDS.forEach(field => {
      const idField = ID_FIELDS[field];
      const index = new Map();
      data[field].forEach((item, i) => {
        const path = `${field}[${i}]`;
        if (!isObject(item)) {
          add('SCHEMA_007', 'error', 'schema_validation', `${path} must be an object.`, null, path, true);
          return;
        }
        const id = item[idField];
        if (!isNonEmptyString(id) || !uniqueId(id)) {
          add('ID_002', 'error', 'identity_validation', `${idField} must be a valid non-empty identifier.`, { type: field.slice(0, -1), id: id ?? null }, `${path}.${idField}`, true);
          return;
        }
        if (allIds.has(id)) {
          add('ID_001', 'error', 'identity_validation', `Duplicate identifier: ${id}.`, { type: field.slice(0, -1), id }, `${path}.${idField}`, true, { first_occurrence: allIds.get(id) });
        } else allIds.set(id, path);
        index.set(id, item);
      });
      indexes.set(field, index);
    });

    const signalIndex = indexes.get('signals');
    const eventIndex = indexes.get('events');
    const conditionIndex = indexes.get('conditions');
    const actionIndex = indexes.get('actions');
    const stateIndex = indexes.get('states');

    // Signal validation
    data.signals.forEach((s, i) => {
      if (!isObject(s)) return;
      const entity = { type: 'signal', id: s.signal_id };
      if (!MODEL.SIGNAL_TYPES.includes(s.type)) add('TYPE_001', 'error', 'type_validation', 'Unsupported signal type.', entity, `signals[${i}].type`, true);
      if (!MODEL.DATA_TYPES.includes(s.data_type)) add('TYPE_002', 'error', 'type_validation', 'Unsupported signal data_type.', entity, `signals[${i}].data_type`, true);
      if (!isNonEmptyString(s.name)) add('SCHEMA_008', 'error', 'schema_validation', 'Signal name is required.', entity, `signals[${i}].name`, true);
      if (!isObject(s.source) || !isNonEmptyString(s.source.source_type) || !isNonEmptyString(s.source.source_id)) {
        add('REF_004', 'error', 'reference_validation', 'Signal source requires source_type and source_id.', entity, `signals[${i}].source`, true);
      } else {
        validateExternalReference(s, entity, i, options.context, add, mode);
      }
      if (!isObject(s.validity)) add('SCHEMA_009', 'error', 'schema_validation', 'Signal validity must be an object.', entity, `signals[${i}].validity`, true);
      else {
        if (s.validity.required !== undefined && typeof s.validity.required !== 'boolean') add('TYPE_003', 'error', 'type_validation', 'validity.required must be boolean.', entity, `signals[${i}].validity.required`, true);
        if (s.validity.max_age_ms !== undefined && s.validity.max_age_ms !== null && (!isFiniteNumber(s.validity.max_age_ms) || s.validity.max_age_ms < 0)) add('TIME_001', 'error', 'time_validation', 'max_age_ms must be a non-negative finite number or null.', entity, `signals[${i}].validity.max_age_ms`, true);
      }
      if (s.data_type === 'enum' && (!Array.isArray(s.allowed_values) || s.allowed_values.length === 0 || s.allowed_values.some(v => !['string', 'number'].includes(typeof v)))) add('TYPE_021', 'error', 'type_validation', 'Enum signals require a non-empty allowed_values array of strings or numbers.', entity, `signals[${i}].allowed_values`, true);
      if (s.data_type === 'number') {
        if (!isNonEmptyString(s.quantity_type)) add('UNIT_002', 'error', 'unit_validation', 'Numeric signals require quantity_type.', entity, `signals[${i}].quantity_type`, true);
        if (!isNonEmptyString(s.unit) || !UNITS[s.quantity_type]?.has(s.unit)) add('UNIT_001', 'error', 'unit_validation', 'Signal unit is missing or incompatible with quantity_type.', entity, `signals[${i}].unit`, true, { quantity_type: s.quantity_type ?? null, received: s.unit ?? null });
      }
      if (s.constraints !== undefined && s.constraints !== null) {
        if (!isObject(s.constraints)) add('TYPE_004', 'error', 'type_validation', 'Signal constraints must be an object.', entity, `signals[${i}].constraints`, true);
        else if (s.data_type === 'number') {
          const { minimum, maximum } = s.constraints;
          if (minimum !== undefined && !isFiniteNumber(minimum)) add('TYPE_005', 'error', 'type_validation', 'constraints.minimum must be finite.', entity, `signals[${i}].constraints.minimum`, true);
          if (maximum !== undefined && maximum !== null && !isFiniteNumber(maximum)) add('TYPE_006', 'error', 'type_validation', 'constraints.maximum must be finite or null.', entity, `signals[${i}].constraints.maximum`, true);
          if (isFiniteNumber(minimum) && isFiniteNumber(maximum) && minimum > maximum) add('SCHEMA_010', 'error', 'schema_validation', 'Signal minimum cannot exceed maximum.', entity, `signals[${i}].constraints`, true);
        }
      }
    });

    // Events
    data.events.forEach((event, i) => {
      if (!isObject(event)) return;
      const entity = { type: 'event', id: event.event_id };
      if (!EVENT_TYPES.has(event.type)) add('TYPE_007', 'error', 'type_validation', 'Unsupported event type.', entity, `events[${i}].type`, true);
      if (event.signal_id && !signalIndex.has(event.signal_id)) add('REF_001', 'error', 'reference_validation', `Unknown signal reference: ${event.signal_id}.`, entity, `events[${i}].signal_id`, true);
      if (event.debounce_ms !== undefined && (!isFiniteNumber(event.debounce_ms) || event.debounce_ms < 0)) add('TIME_002', 'error', 'time_validation', 'debounce_ms must be non-negative.', entity, `events[${i}].debounce_ms`, true);
      if (['threshold_reached', 'threshold_crossed', 'position_reached'].includes(event.type)) {
        if (!event.signal_id) add('REF_005', 'error', 'reference_validation', 'This event type requires signal_id.', entity, `events[${i}].signal_id`, true);
        if (!isObject(event.parameters)) add('SCHEMA_011', 'error', 'schema_validation', 'Threshold event parameters are required.', entity, `events[${i}].parameters`, true);
        else if (event.type !== 'position_reached') {
          if (!COMPARISONS.has(event.parameters.operator)) add('TYPE_008', 'error', 'type_validation', 'Unsupported threshold operator.', entity, `events[${i}].parameters.operator`, true);
          if (!isFiniteNumber(event.parameters.value)) add('TYPE_009', 'error', 'type_validation', 'Threshold value must be finite.', entity, `events[${i}].parameters.value`, true);
          const signal = signalIndex.get(event.signal_id);
          if (signal && (event.parameters.unit !== signal.unit || signal.data_type !== 'number')) add('UNIT_003', 'error', 'unit_validation', 'Event threshold must use the referenced numeric signal unit.', entity, `events[${i}].parameters.unit`, true, { expected: signal.unit ?? null, received: event.parameters.unit ?? null });
        }
      }
    });

    // Conditions and recursive expressions
    const expressionNode = (node, entity, path, depth) => {
      if (!isObject(node)) { add('COND_001', 'error', 'expression_validation', 'Expression node must be an object.', entity, path, true); return; }
      if (depth > (options.maxExpressionDepth || 32)) { add('COND_002', 'error', 'expression_validation', 'Expression exceeds maximum nesting depth.', entity, path, true); return; }
      if (node.type === 'logical') {
        if (!LOGICAL.has(node.operator)) add('COND_003', 'error', 'expression_validation', 'Unsupported logical operator.', entity, `${path}.operator`, true);
        if (!Array.isArray(node.operands)) add('COND_004', 'error', 'expression_validation', 'Logical operands must be an array.', entity, `${path}.operands`, true);
        else {
          const expected = node.operator === 'NOT' ? 1 : 2;
          if (node.operands.length < expected || (node.operator === 'NOT' && node.operands.length !== 1)) add('COND_005', 'error', 'expression_validation', `${node.operator} has an invalid operand count.`, entity, `${path}.operands`, true);
          node.operands.forEach((child, j) => expressionNode(child, entity, `${path}.operands[${j}]`, depth + 1));
        }
      } else if (node.type === 'comparison') {
        const signal = signalIndex.get(node.signal_id);
        if (!signal) add('REF_001', 'error', 'reference_validation', `Unknown signal reference: ${node.signal_id}.`, entity, `${path}.signal_id`, true);
        if (!COMPARISONS.has(node.operator)) add('COND_006', 'error', 'expression_validation', 'Unsupported comparison operator.', entity, `${path}.operator`, true);
        if (signal) {
          if (signal.data_type === 'number') {
            if (!isFiniteNumber(node.value)) add('TYPE_010', 'error', 'type_validation', 'Numeric comparison requires a finite numeric value.', entity, `${path}.value`, true);
            if (node.unit !== signal.unit) add('UNIT_001', 'error', 'unit_validation', 'Comparison unit does not match signal unit.', entity, `${path}.unit`, true, { expected: signal.unit, received: node.unit ?? null });
          } else {
            if (node.unit !== undefined && node.unit !== null && node.unit !== '') add('UNIT_004', 'error', 'unit_validation', 'Non-numeric signals must not define a physical unit in comparisons.', entity, `${path}.unit`, true);
            if (signal.data_type === 'boolean' && typeof node.value !== 'boolean') add('TYPE_011', 'error', 'type_validation', 'Boolean signal requires a boolean comparison value.', entity, `${path}.value`, true);
            if (signal.data_type === 'string' && typeof node.value !== 'string') add('TYPE_012', 'error', 'type_validation', 'String signal requires a string comparison value.', entity, `${path}.value`, true);
            if (signal.data_type === 'enum' && (!Array.isArray(signal.allowed_values) || !signal.allowed_values.includes(node.value))) add('TYPE_013', 'error', 'type_validation', 'Comparison value is not in the signal allowed_values.', entity, `${path}.value`, true);
          }
        }
      } else if (node.type === 'temporal') {
        if (!['stable_for', 'within', 'rising_edge', 'falling_edge'].includes(node.operator)) add('COND_007', 'error', 'expression_validation', 'Unsupported temporal operator.', entity, `${path}.operator`, true);
        if (node.operator === 'stable_for' || node.operator === 'within') {
          if (!isFiniteNumber(node.duration_ms) || node.duration_ms <= 0) add('TIME_003', 'error', 'time_validation', 'Temporal duration_ms must be positive and finite.', entity, `${path}.duration_ms`, true);
          expressionNode(node.expression, entity, `${path}.expression`, depth + 1);
        } else if (node.signal_id && !signalIndex.has(node.signal_id)) add('REF_001', 'error', 'reference_validation', `Unknown signal reference: ${node.signal_id}.`, entity, `${path}.signal_id`, true);
        else if (!node.signal_id && !node.expression) add('COND_008', 'error', 'expression_validation', 'Edge detection requires signal_id or expression.', entity, path, true);
      } else if (node.type === 'event') {
        if (!eventIndex.has(node.event_id)) add('REF_006', 'error', 'reference_validation', `Unknown event reference: ${node.event_id}.`, entity, `${path}.event_id`, true);
      } else {
        add('COND_009', 'error', 'expression_validation', 'Unknown expression node type.', entity, `${path}.type`, true);
      }
    };
    data.conditions.forEach((condition, i) => {
      if (!isObject(condition)) return;
      const entity = { type: 'condition', id: condition.condition_id };
      if (!condition.expression) add('COND_010', 'error', 'expression_validation', 'Condition expression is required.', entity, `conditions[${i}].expression`, true);
      else expressionNode(condition.expression, entity, `conditions[${i}].expression`, 1);
    });

    // Actions
    data.actions.forEach((action, i) => {
      if (!isObject(action)) return;
      const entity = { type: 'action', id: action.action_id };
      if (!ACTION_TYPES.has(action.type)) add('TYPE_014', 'error', 'type_validation', 'Unsupported action type.', entity, `actions[${i}].type`, true);
      if (!isObject(action.target) || !isNonEmptyString(action.target.target_type) || !isNonEmptyString(action.target.target_id)) add('REF_007', 'error', 'reference_validation', 'Action target requires target_type and target_id.', entity, `actions[${i}].target`, true);
      else validateActionTarget(action, entity, i, options.context, add, mode);
      if (action.priority !== undefined && (!Number.isInteger(action.priority) || action.priority < 0)) add('TYPE_015', 'error', 'type_validation', 'Action priority must be a non-negative integer.', entity, `actions[${i}].priority`, true);
      if (action.parameters !== undefined && !isObject(action.parameters)) add('TYPE_016', 'error', 'type_validation', 'Action parameters must be an object.', entity, `actions[${i}].parameters`, true);
    });

    // Relationships
    data.relationships.forEach((rel, i) => {
      if (!isObject(rel)) return;
      const entity = { type: 'relationship', id: rel.relationship_id };
      if (!RELATIONSHIPS.has(rel.type)) add('TYPE_017', 'error', 'type_validation', 'Unsupported relationship type.', entity, `relationships[${i}].type`, true);
      const endpoints = [rel.source, rel.target];
      endpoints.forEach((endpoint, j) => {
        const side = j === 0 ? 'source' : 'target';
        if (!isObject(endpoint) || !MODEL.ENTITY_TYPES.includes(endpoint.ref_type) || !isNonEmptyString(endpoint.ref_id)) {
          add('REF_008', 'error', 'reference_validation', `${side} must be a typed reference.`, entity, `relationships[${i}].${side}`, true);
        } else if (!indexes.get(`${endpoint.ref_type}s`)?.has(endpoint.ref_id)) {
          add('REF_009', 'error', 'reference_validation', `Unknown ${endpoint.ref_type} reference: ${endpoint.ref_id}.`, entity, `relationships[${i}].${side}`, true);
        }
      });
      if (rel.parameters !== undefined && !isObject(rel.parameters)) add('TYPE_018', 'error', 'type_validation', 'Relationship parameters must be an object.', entity, `relationships[${i}].parameters`, true);
      const p = rel.parameters || {};
      if (rel.type === 'loop' && p.max_iterations !== undefined && (!Number.isInteger(p.max_iterations) || p.max_iterations < 1)) add('LOGIC_002', 'error', 'graph_validation', 'Loop max_iterations must be a positive integer.', entity, `relationships[${i}].parameters.max_iterations`, true);
      if (rel.type === 'timeout' && (!isFiniteNumber(p.timeout_ms) || p.timeout_ms <= 0)) add('TIME_004', 'error', 'time_validation', 'Timeout relationship requires positive timeout_ms.', entity, `relationships[${i}].parameters.timeout_ms`, true);
      if (rel.type === 'branch' && (!Array.isArray(p.branches) || p.branches.length < 2)) add('LOGIC_003', 'error', 'graph_validation', 'Branch relationship requires at least two branches.', entity, `relationships[${i}].parameters.branches`, true);
      if (rel.type === 'parallel' && p.completion_policy !== undefined && !['all', 'any', 'n_of_m'].includes(p.completion_policy)) add('LOGIC_004', 'error', 'graph_validation', 'Unsupported parallel completion_policy.', entity, `relationships[${i}].parameters.completion_policy`, true);
    });

    // States and transitions
    let initialStates = [];
    data.states.forEach((state, i) => {
      if (!isObject(state)) return;
      const entity = { type: 'state', id: state.state_id };
      if (!MODEL.STATE_TYPES.includes(state.type)) add('STATE_001', 'error', 'state_validation', 'Unsupported state type.', entity, `states[${i}].type`, true);
      if (!isNonEmptyString(state.name) && state.name !== undefined) add('SCHEMA_012', 'error', 'schema_validation', 'State name must be a non-empty string when provided.', entity, `states[${i}].name`, true);
      if (state.type === 'initial') initialStates.push(state);
    });
    if (data.states.length && initialStates.length !== 1) add('STATE_003', 'error', 'state_validation', 'A single-region state machine must have exactly one initial state.', null, 'states', true, { count: initialStates.length });
    const metaInitial = data.metadata?.initial_state;
    if (metaInitial && !stateIndex.has(metaInitial)) add('REF_010', 'error', 'reference_validation', `metadata.initial_state references unknown state: ${metaInitial}.`, null, 'metadata.initial_state', true);
    if (initialStates.length === 1 && metaInitial && initialStates[0].state_id !== metaInitial) add('STATE_004', 'error', 'state_validation', 'metadata.initial_state does not match the state typed as initial.', { type: 'state', id: metaInitial }, 'metadata.initial_state', true);

    const outgoing = new Map();
    const incoming = new Map();
    data.transitions.forEach((transition, i) => {
      if (!isObject(transition)) return;
      const entity = { type: 'transition', id: transition.transition_id };
      if (!stateIndex.has(transition.from_state)) add('REF_011', 'error', 'reference_validation', `Unknown from_state: ${transition.from_state}.`, entity, `transitions[${i}].from_state`, true);
      if (!stateIndex.has(transition.to_state)) add('REF_012', 'error', 'reference_validation', `Unknown to_state: ${transition.to_state}.`, entity, `transitions[${i}].to_state`, true);
      if (transition.from_state === transition.to_state && !transition.allow_self_transition) add('STATE_005', 'warning', 'state_validation', 'Self-transition should be explicitly allowed.', entity, `transitions[${i}]`, false);
      if (transition.trigger !== undefined) {
        if (!isObject(transition.trigger) || !['event', 'condition'].includes(transition.trigger.type)) add('STATE_006', 'error', 'state_validation', 'Transition trigger must reference an event or condition.', entity, `transitions[${i}].trigger`, true);
        else if (transition.trigger.type === 'event' && !eventIndex.has(transition.trigger.event_id)) add('REF_006', 'error', 'reference_validation', `Unknown trigger event: ${transition.trigger.event_id}.`, entity, `transitions[${i}].trigger.event_id`, true);
        else if (transition.trigger.type === 'condition' && !conditionIndex.has(transition.trigger.condition_id)) add('REF_013', 'error', 'reference_validation', `Unknown trigger condition: ${transition.trigger.condition_id}.`, entity, `transitions[${i}].trigger.condition_id`, true);
      } else add('STATE_007', 'error', 'state_validation', 'Transition trigger is required.', entity, `transitions[${i}].trigger`, true);
      if (transition.actions !== undefined) {
        if (!Array.isArray(transition.actions)) add('TYPE_019', 'error', 'type_validation', 'Transition actions must be an array.', entity, `transitions[${i}].actions`, true);
        else transition.actions.forEach((id, j) => { if (!actionIndex.has(id)) add('REF_014', 'error', 'reference_validation', `Unknown action reference: ${id}.`, entity, `transitions[${i}].actions[${j}]`, true); });
      }
      if (transition.priority !== undefined && (!Number.isInteger(transition.priority) || transition.priority < 0)) add('TYPE_020', 'error', 'type_validation', 'Transition priority must be a non-negative integer.', entity, `transitions[${i}].priority`, true);
      if (stateIndex.has(transition.from_state)) outgoing.set(transition.from_state, (outgoing.get(transition.from_state) || 0) + 1);
      if (stateIndex.has(transition.to_state)) incoming.set(transition.to_state, (incoming.get(transition.to_state) || 0) + 1);
    });

    if (initialStates.length === 1) {
      const reachable = traverse(initialStates[0].state_id, data.transitions);
      data.states.forEach(state => {
        if (!reachable.has(state.state_id) && state.type !== 'fault') add('STATE_008', 'warning', 'graph_validation', `State ${state.state_id} is unreachable from the initial state.`, { type: 'state', id: state.state_id }, 'states', false);
      });
    }
    data.states.forEach(state => {
      if (state.type !== 'terminal' && state.type !== 'fault' && !outgoing.get(state.state_id)) add('STATE_009', 'warning', 'graph_validation', `Non-terminal state ${state.state_id} has no outgoing transition.`, { type: 'state', id: state.state_id }, 'states', false);
    });

    // Strict mode upgrades missing external model context from warning to blocking error.
    if (mode === 'strict') {
      findings.forEach(f => {
        if (['REF_015', 'REF_016'].includes(f.code) && f.severity === 'warning') {
          f.severity = 'error'; f.blocking = true;
        }
      });
    }
    return result(data, findings, mode);
  }

  function validateExternalReference(signal, entity, index, context, add, mode) {
    const source = signal.source;
    if (['internal', 'derived', 'constant'].includes(source.source_type)) return;
    const collection = source.source_type === 'sensor' ? 'sensors' : source.source_type === 'consumer' ? 'consumers' : source.source_type === 'pump' ? 'pumps' : source.source_type === 'command' ? 'commands' : null;
    if (!collection) {
      add('REF_016', 'warning', 'reference_validation', `External source type ${source.source_type} is not resolved by the current validator.`, entity, `signals[${index}].source.source_type`, false);
      return;
    }
    const items = context?.[collection];
    if (!Array.isArray(items)) {
      add('REF_015', 'warning', 'reference_validation', `External ${collection} context was not provided; source existence cannot be verified.`, entity, `signals[${index}].source.source_id`, false);
      return;
    }
    if (!items.some(item => item && (item.id === source.source_id || item.sensor_id === source.source_id))) {
      add('REF_017', 'error', 'reference_validation', `Unknown external ${collection} reference: ${source.source_id}.`, entity, `signals[${index}].source.source_id`, true);
    }
  }

  function validateActionTarget(action, entity, index, context, add) {
    const target = action.target;
    if (target.target_type === 'consumer') {
      if (!Array.isArray(context?.consumers)) {
        add('REF_015', 'warning', 'reference_validation', 'Consumer context was not provided; action target cannot be verified.', entity, `actions[${index}].target.target_id`, false);
      } else if (!context.consumers.some(c => c && c.id === target.target_id)) {
        add('REF_018', 'error', 'reference_validation', `Unknown consumer target: ${target.target_id}.`, entity, `actions[${index}].target.target_id`, true);
      }
    } else if (target.target_type === 'command') {
      if (!Array.isArray(context?.commands)) add('REF_015', 'warning', 'reference_validation', 'Command context was not provided; action target cannot be verified.', entity, `actions[${index}].target.target_id`, false);
      else if (!context.commands.some(c => c && c.id === target.target_id)) add('REF_019', 'error', 'reference_validation', `Unknown command target: ${target.target_id}.`, entity, `actions[${index}].target.target_id`, true);
    } else if (!['system', 'logic'].includes(target.target_type)) {
      add('REF_020', 'error', 'reference_validation', `Unsupported action target_type: ${target.target_type}.`, entity, `actions[${index}].target.target_type`, true);
    }
  }

  function traverse(start, transitions) {
    const adjacency = new Map();
    transitions.forEach(t => {
      if (!t || !t.from_state || !t.to_state) return;
      if (!adjacency.has(t.from_state)) adjacency.set(t.from_state, []);
      adjacency.get(t.from_state).push(t.to_state);
    });
    const seen = new Set([start]);
    const queue = [start];
    while (queue.length) {
      const current = queue.shift();
      (adjacency.get(current) || []).forEach(next => {
        if (!seen.has(next)) { seen.add(next); queue.push(next); }
      });
    }
    return seen;
  }

  function result(data, findings, mode) {
    const blocking = findings.some(f => f.blocking);
    const unresolvedExternalContext = findings.some(f => ['REF_015', 'REF_016'].includes(f.code));
    const errors = findings.filter(f => f.severity === 'error' || f.severity === 'critical').length;
    const warnings = findings.filter(f => f.severity === 'warning').length;
    const status = blocking ? 'invalid' : warnings ? 'valid_with_warnings' : 'valid';
    return {
      validation: {
        logic_id: data?.logic_id ?? null,
        design_revision: data?.revision ?? null,
        mode,
        status,
        can_analyze: !blocking && !unresolvedExternalContext,
        can_select_equipment: !blocking && !unresolvedExternalContext,
        summary: {
          errors,
          warnings,
          critical: findings.filter(f => f.severity === 'critical').length,
          blocking: findings.filter(f => f.blocking).length
        },
        findings
      }
    };
  }

  root.MARJAOCircuitLogicValidator = Object.freeze({ version: '1.0.0', validate });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MARJAOCircuitLogicValidator;
})(typeof window !== 'undefined' ? window : globalThis);
