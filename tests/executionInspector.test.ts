import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import type { FlowEdge, FlowNode, Scene, SimulationStepRecord } from '../src/types/flow';
import { SimulationCompiler } from '../src/engine/simulationEngine';
import {
  buildExecutionSummary,
  buildStateVariableRows,
  getFailedNodeIds,
  getNodeExecutions,
  getStepStateBefore,
  getStepVariablesBefore,
  getStepVisits,
} from '../src/engine/executionAnalysis';
import { TEMPLATES } from '../src/data/defaultTemplates';

const pos = { x: 0, y: 0 };

const start = (id: string, title = 'Start'): FlowNode => ({
  id,
  type: 'start_end',
  subType: 'start',
  title,
  position: pos,
});

const end = (id: string, title = 'End'): FlowNode => ({
  id,
  type: 'start_end',
  subType: 'end',
  title,
  position: pos,
});

const edge = (
  id: string,
  source: string,
  target: string,
  sourcePort: FlowEdge['sourcePort'] = 'out',
  targetPort: FlowEdge['targetPort'] = 'in',
  extra: Partial<FlowEdge> = {}
): FlowEdge => ({ id, sourceNodeId: source, sourcePort, targetNodeId: target, targetPort, ...extra });

function scene(id: string, nodes: FlowNode[], edges: FlowEdge[]): Scene {
  return {
    id,
    title: 'Test flow',
    subtitle: '',
    description: '',
    category: 'Custom',
    flowchartType: 'process',
    nodes,
    edges,
  };
}

test('decision evaluates condition, records branch, inputs, outputs and state changes', () => {
  const s = scene(
    'test-condition',
    [
      start('start'),
      {
        id: 'input-amount',
        type: 'input_output',
        ioType: 'input',
        resourceType: 'user_entry',
        title: 'Amount',
        valueExpression: '120',
        unit: '$',
        position: pos,
      },
      {
        id: 'decision-afford',
        type: 'decision',
        ruleType: 'binary_branch',
        conditionExpression: 'fund.balance >= 100',
        title: 'Affordable?',
        position: pos,
      },
      {
        id: 'proc-buy',
        type: 'process',
        title: 'Buy',
        position: pos,
      },
      {
        id: 'fund',
        type: 'data_store',
        storageType: 'bank_account',
        title: 'Fund',
        state: { balance: 150 },
        assignments: [{ target: 'fund.balance', expression: 'balance - token.amount' }],
        position: pos,
      },
      end('end'),
      {
        id: 'proc-skip',
        type: 'process',
        title: 'Skip',
        position: pos,
      },
      end('end-skip', 'End skip'),
    ],
    [
      edge('e1', 'start', 'input-amount'),
      edge('e2', 'input-amount', 'decision-afford'),
      edge('e3', 'decision-afford', 'proc-buy', 'out_true'),
      edge('e4', 'decision-afford', 'proc-skip', 'out_false'),
      edge('e5', 'proc-buy', 'fund'),
      edge('e6', 'fund', 'end'),
      edge('e7', 'proc-skip', 'end-skip'),
    ]
  );

  const steps = SimulationCompiler.compileScene(s);
  assert.equal(steps.length, 6);
  assert.deepEqual(steps.map((step) => step.nodeId), [
    'start',
    'input-amount',
    'decision-afford',
    'proc-buy',
    'fund',
    'end',
  ]);

  const inputStep = steps[1];
  assert.equal(inputStep.outputValues?.amount, 120);

  const decisionStep = steps[2];
  assert.equal(decisionStep.status, 'success');
  assert.deepEqual(decisionStep.inputValues, { amount: 120 });
  assert.equal(decisionStep.conditionEvaluation?.expression, 'fund.balance >= 100');
  assert.equal(decisionStep.conditionEvaluation?.result, true);
  assert.equal(decisionStep.conditionEvaluation?.branchTaken, 'true');
  assert.equal(decisionStep.branchTaken, 'true');
  assert.equal(decisionStep.conditionEvaluation?.branchLabel, 'Buy');
  assert.ok(Array.isArray(decisionStep.outputValues?.nextSteps));

  const storeStep = steps[4];
  assert.equal(storeStep.mutations.length, 1);
  assert.equal(storeStep.mutations[0].previousValue, 150);
  assert.equal(storeStep.mutations[0].newValue, 30);
  assert.equal(storeStep.inputValues?.amount, 120);
  assert.equal(storeStep.entitySnapshot.fund.balance, 30);

  const beforeStore = getStepStateBefore(steps, 4);
  assert.equal(beforeStore.fund.balance, 150);

  const rows = buildStateVariableRows(s, steps, 4, {});
  const balanceRow = rows.find((row) => row.groupId === 'fund' && row.field === 'balance');
  assert.ok(balanceRow);
  assert.equal(balanceRow?.previousValue, 150);
  assert.equal(balanceRow?.currentValue, 30);
  assert.equal(balanceRow?.changedNow, true);
  assert.equal(balanceRow?.modifiedBy?.nodeId, 'fund');
  assert.equal(balanceRow?.modifiedBy?.stepIndex, 4);

  const summary = buildExecutionSummary(s, steps);
  assert.equal(summary.finalStatus, 'completed');
  assert.equal(summary.totalSteps, 6);
  assert.equal(summary.successfulNodes, 6);
  assert.equal(summary.failedNodes, 0);
  assert.equal(summary.finalState.fund.balance, 30);
  assert.equal(summary.path.length, 6);
});

test('false branch and failed conditions are distinguished from configuration warnings', () => {
  const s = scene(
    'test-failures',
    [
      start('start'),
      {
        id: 'proc-bad',
        type: 'process',
        title: 'Bad updates',
        assignments: [
          { target: 'bad-target', expression: '1' },
          { target: 'missing.balance', expression: '1' },
          { target: 'fund.balance', expression: 'balance / 0' },
        ],
        position: pos,
      },
      {
        id: 'decision-bad',
        type: 'decision',
        ruleType: 'binary_branch',
        conditionExpression: 'balance >',
        title: 'Broken condition',
        position: pos,
      },
      {
        id: 'fund',
        type: 'data_store',
        storageType: 'bank_account',
        title: 'Fund',
        state: { balance: 10 },
        position: pos,
      },
      end('end-false', 'End false'),
      end('end-true', 'End true'),
    ],
    [
      edge('e1', 'start', 'proc-bad'),
      edge('e2', 'proc-bad', 'decision-bad'),
      edge('e3', 'decision-bad', 'end-true', 'out_true'),
      edge('e4', 'decision-bad', 'fund', 'out_false'),
      edge('e5', 'fund', 'end-false'),
    ]
  );

  const steps = SimulationCompiler.compileScene(s);
  const badProcess = steps.find((step) => step.nodeId === 'proc-bad');
  assert.ok(badProcess);
  assert.equal(badProcess?.status, 'failed');
  assert.equal(badProcess?.mutations.length, 0);
  assert.deepEqual(
    badProcess?.issues?.map((issue) => [issue.category, issue.severity]),
    [
      ['invalid_configuration', 'warning'],
      ['invalid_configuration', 'warning'],
      ['execution_error', 'error'],
    ]
  );
  assert.ok(badProcess?.issues?.[2].message.includes('Division by zero'));

  const badDecision = steps.find((step) => step.nodeId === 'decision-bad');
  assert.ok(badDecision);
  assert.equal(badDecision?.status, 'failed');
  assert.equal(badDecision?.conditionEvaluation?.expression, 'balance >');
  assert.equal(badDecision?.conditionEvaluation?.result, false);
  assert.equal(badDecision?.conditionEvaluation?.branchTaken, 'false');
  assert.ok(badDecision?.conditionEvaluation?.error);
  assert.ok(
    badDecision?.issues?.some(
      (issue) => issue.category === 'failed_condition' && issue.severity === 'error'
    )
  );
  assert.deepEqual(
    badDecision?.issues?.map((issue) => issue.category),
    ['failed_condition']
  );

  const summary = buildExecutionSummary(s, steps);
  assert.equal(summary.finalStatus, 'failed');
  assert.ok(summary.failedNodes >= 2);
  assert.ok(summary.errors.some((entry) => entry.nodeId === 'proc-bad'));
  assert.ok(summary.errors.some((entry) => entry.nodeId === 'decision-bad'));
  assert.ok(summary.warnings.some((entry) => entry.issue.category === 'invalid_configuration'));
  assert.deepEqual(new Set(getFailedNodeIds(steps)), new Set(['proc-bad', 'decision-bad']));
  assert.equal(summary.finalState.fund.balance, 10);
});

test('first step state before can be reconstructed from mutations', () => {
  const step: SimulationStepRecord = {
    stepIndex: 0,
    nodeId: 'store',
    nodeTitle: 'Store',
    nodeType: 'data_store',
    summary: 'Store updated',
    detail: '',
    mutations: [
      {
        entityId: 'store',
        entityTitle: 'Store',
        property: 'balance',
        previousValue: 5,
        newValue: 10,
        deltaText: '+5',
      },
    ],
    entitySnapshot: { store: { balance: 10 } },
  };
  const before = getStepStateBefore([step], 0);
  assert.equal(before.store.balance, 5);
});

test('template runs keep existing execution and record metadata', () => {
  for (const template of TEMPLATES) {
    const steps = SimulationCompiler.compileScene(template);
    assert.ok(steps.length > 0, `${template.id} should compile`);
    steps.forEach((step, index) => {
      assert.equal(step.stepIndex, index);
      assert.ok(step.status, `${template.id} step ${index} has a status`);
      assert.ok(step.entitySnapshot, `${template.id} step ${index} has a snapshot`);
    });
    const summary = buildExecutionSummary(template, steps);
    assert.notEqual(summary.finalStatus, 'failed', `${template.id} should not fail`);
    assert.equal(summary.errors.length, 0, `${template.id} should have no errors`);
  }

  const bank = TEMPLATES.find((item) => item.id === 'bank-transfer-parallel');
  assert.ok(bank);
  const bankSteps = SimulationCompiler.compileScene(bank);
  const parallelStep = bankSteps.find(
    (step) => (step.parallelSteps?.length || 0) > 1
  );
  assert.ok(parallelStep);
  const visits = getStepVisits(parallelStep!, parallelStep!.stepIndex);
  assert.ok(visits.length > 1);
  assert.ok(visits.every((visit) => visit.status === 'success'));
  assert.ok(visits.every((visit) => visit.summary.length > 0));
});

test('join step carries every arriving branch token', () => {
  const template = TEMPLATES.find((item) => item.id === 'bank-transfer-parallel');
  assert.ok(template);
  const steps = SimulationCompiler.compileScene(template);
  const joinStep = steps.find((step) => step.nodeId === 'join-settled');
  assert.ok(joinStep);
  assert.ok(joinStep?.arrivalTokens);
  assert.deepEqual(
    joinStep.arrivalTokens.map((token) => token.edgeId).sort(),
    ['e-transfer-11', 'e-transfer-12']
  );
  assert.ok(joinStep.arrivalTokens.every((token) => token.toNodeId === 'join-settled'));
});

test('loop variables expose previous/current values and the modifying node', () => {
  const template = TEMPLATES.find((item) => item.id === 'subscription-billing-loop');
  assert.ok(template);
  const steps = SimulationCompiler.compileScene(template);
  const secondLoopStepIndex = steps.findIndex(
    (step) => step.nodeId === 'loop-month' && step.iterationNumber === 2
  );
  assert.ok(secondLoopStepIndex > 0);

  assert.equal(getStepVariablesBefore(steps, secondLoopStepIndex).month, 1);
  const rows = buildStateVariableRows(template!, steps, secondLoopStepIndex, {});
  const monthRow = rows.find((row) => row.kind === 'variable' && row.field === 'month');
  assert.ok(monthRow);
  assert.equal(monthRow?.previousValue, 1);
  assert.equal(monthRow?.currentValue, 2);
  assert.equal(monthRow?.changedNow, true);
  assert.equal(monthRow?.modifiedBy?.nodeId, 'loop-month');
  assert.equal(monthRow?.modifiedBy?.stepIndex, secondLoopStepIndex);

  const nodeExecutions = getNodeExecutions(steps, 'loop-month', secondLoopStepIndex);
  assert.equal(nodeExecutions.length, 2);
  assert.equal(nodeExecutions[1].branchTaken, 'loop_body');
});
