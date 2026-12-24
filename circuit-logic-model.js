/* MARJAO Circuit Logic Model v1.0.0
 * Pure data factories and shared enumerations. No UI or runtime execution.
 */
(function (root) {
  'use strict';

  const SCHEMA_VERSION = '1.0.0';
  const ENTITY_TYPES = Object.freeze([
    'signal', 'event', 'condition', 'action', 'relationship', 'state', 'transition'
  ]);
  const SIGNAL_TYPES = Object.freeze(['measured', 'control', 'derived']);
  const DATA_TYPES = Object.freeze(['number', 'boolean', 'string', 'enum']);
  const STATE_TYPES = Object.freeze(['initial', 'normal', 'fault', 'terminal']);
  const RUNTIME_STATUSES = Object.freeze([
    'idle', 'running', 'paused', 'completed', 'faulted', 'aborted'
  ]);
  const ANALYSIS_STATUSES = Object.freeze([
    'valid', 'conditional', 'invalid', 'incomplete', 'incompatible'
  ]);

  function createDesignModel(options = {}) {
    const logicId = options.logic_id || options.logicId || 'logic_new';
    const revision = Number.isInteger(options.revision) && options.revision > 0
      ? options.revision : 1;
    return {
      circuit_logic: {
        schema_version: SCHEMA_VERSION,
        logic_id: logicId,
        revision,
        metadata: {
          name: options.name || '',
          description: options.description || '',
          initial_state: options.initial_state || null
        },
        signals: [],
        events: [],
        conditions: [],
        actions: [],
        relationships: [],
        states: [],
        transitions: []
      }
    };
  }

  function createRuntimeState({ logicId, revision, runtimeId, status = 'idle' } = {}) {
    if (!logicId || !Number.isInteger(revision) || revision < 1) {
      throw new TypeError('logicId and a positive integer revision are required.');
    }
    if (!RUNTIME_STATUSES.includes(status)) {
      throw new TypeError(`Unsupported runtime status: ${status}`);
    }
    return {
      runtime: {
        logic_id: logicId,
        design_revision: revision,
        runtime_id: runtimeId || `runtime_${logicId}_${revision}`,
        status,
        active_states: [],
        active_events: [],
        signal_snapshots: [],
        execution_history: [],
        faults: []
      }
    };
  }

  function createAnalysisResult({ logicId, revision, analysisId, status = 'incomplete' } = {}) {
    if (!logicId || !Number.isInteger(revision) || revision < 1) {
      throw new TypeError('logicId and a positive integer revision are required.');
    }
    if (!ANALYSIS_STATUSES.includes(status)) {
      throw new TypeError(`Unsupported analysis status: ${status}`);
    }
    return {
      analysis: {
        logic_id: logicId,
        design_revision: revision,
        analysis_id: analysisId || `analysis_${logicId}_${revision}`,
        status,
        findings: [],
        conflicts: [],
        missing_information: [],
        engineering_requirements: [],
        equipment_requirements: [],
        source_traceability: []
      }
    };
  }

  root.MARJAOCircuitLogicModel = Object.freeze({
    version: SCHEMA_VERSION,
    ENTITY_TYPES,
    SIGNAL_TYPES,
    DATA_TYPES,
    STATE_TYPES,
    RUNTIME_STATUSES,
    ANALYSIS_STATUSES,
    createDesignModel,
    createRuntimeState,
    createAnalysisResult
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.MARJAOCircuitLogicModel;
  }
})(typeof window !== 'undefined' ? window : globalThis);
