import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { evaluateExpression, isValidVariableName } from '../src/engine/expression';
import { SimulationCompiler } from '../src/engine/simulationEngine';
import { TEMPLATES } from '../src/data/defaultTemplates';
import { validateFlowScene } from '../src/lib/mcp/validation';
import type { Scene } from '../src/types/flow';

const expressionContext = { state: {}, vars: { values: [9, 3, 5] } };

test('list expressions read and immutably update primitive values', () => {
  assert.deepEqual(evaluateExpression('length(values)', expressionContext), {
    ok: true,
    value: 3,
  });
  assert.deepEqual(evaluateExpression('get(values, 1)', expressionContext), {
    ok: true,
    value: 3,
  });
  assert.deepEqual(
    evaluateExpression('set(values, 1, get(values, 2))', expressionContext),
    { ok: true, value: [9, 5, 5] }
  );
  assert.deepEqual(expressionContext.vars.values, [9, 3, 5]);
  assert.equal(evaluateExpression('get(values, 3)', expressionContext).ok, false);
  assert.equal(isValidVariableName('length'), false);
});

test('BubbleSort example validates and sorts varied lists through nested loops', () => {
  const template = TEMPLATES.find((scene) => scene.id === 'bubble-sort-list');
  assert.ok(template, 'BubbleSort example template exists');
  const validation = validateFlowScene(template);
  assert.equal(validation.ok, true, validation.errors.join('\n'));

  const missingLoopLimitScene = JSON.parse(JSON.stringify(template)) as Scene;
  const outerLoop = missingLoopLimitScene.nodes.find((node) => node.id === 'sort-outer-loop');
  assert.ok(outerLoop && outerLoop.type === 'loop');
  Reflect.deleteProperty(outerLoop, 'maxIterations');
  const missingLoopLimitValidation = validateFlowScene(missingLoopLimitScene);
  assert.equal(missingLoopLimitValidation.ok, false);
  assert.ok(missingLoopLimitValidation.errors.some((error) => error.includes('positive integer "maxIterations"')));

  const invalidListScene = JSON.parse(JSON.stringify(template)) as Scene;
  const invalidListInput = invalidListScene.nodes.find((node) => node.id === 'sort-input');
  assert.ok(
    invalidListInput &&
      invalidListInput.type === 'input_output' &&
      invalidListInput.declaredVariables
  );
  invalidListInput.declaredVariables[0].initialValue = [{ notPrimitive: true }];
  const invalidListValidation = validateFlowScene(invalidListScene);
  assert.equal(invalidListValidation.ok, false);
  assert.ok(invalidListValidation.errors.some((error) => error.includes('primitive values')));

  const cases = [
    [5, 1, 4, 2, 8],
    [3, 3, 1, 2, 1],
    [-3, 0, -1, 4],
    [5, 1, 4, 2, 5, 6, 8, 4, 67, 2, -7, -10],
    [],
    [9],
  ];

  cases.forEach((values) => {
    const scene = JSON.parse(JSON.stringify(template)) as Scene;
    const input = scene.nodes.find((node) => node.id === 'sort-input');
    assert.ok(input && input.type === 'input_output' && input.declaredVariables);
    input.declaredVariables[0].initialValue = values;

    const steps = SimulationCompiler.compileScene(scene);
    const finalStep = steps[steps.length - 1];
    assert.equal(finalStep.nodeId, 'sort-end');
    assert.deepEqual(
      finalStep.variablesSnapshot?.values,
      [...values].sort((a, b) => a - b)
    );
    assert.ok(
      steps.every((step) => step.status === 'success'),
      steps.flatMap((step) => step.issues || []).map((issue) => issue.message).join('\n')
    );

    if (values.length === 12) {
      const outerLoopSteps = steps.filter((step) => step.nodeId === 'sort-outer-loop');
      const outerBodySteps = outerLoopSteps.filter((step) => step.branchTaken === 'loop_body');
      const outerExit = outerLoopSteps.find((step) => step.branchTaken === 'loop_exit');
      assert.deepEqual(outerBodySteps.map((step) => step.iterationNumber), Array.from({ length: 11 }, (_, i) => i + 1));
      assert.equal(outerExit?.iterationNumber, 11);
      assert.match(outerExit?.summary || '', /completed 11 body iterations/);

      const innerExitSteps = steps.filter(
        (step) => step.nodeId === 'sort-inner-loop' && step.branchTaken === 'loop_exit'
      );
      assert.deepEqual(
        innerExitSteps.map((step) => step.iterationNumber),
        Array.from({ length: 11 }, (_, i) => 11 - i)
      );
    }
  });
});
