const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const WORKFLOW_PATH = path.resolve(
  __dirname,
  '..',
  '..',
  '.github',
  'workflows',
  'contract-validation.yml',
);

function readWorkflow() {
  assert.ok(fs.existsSync(WORKFLOW_PATH), 'missing .github/workflows/contract-validation.yml');
  return fs.readFileSync(WORKFLOW_PATH, 'utf8');
}

function topLevelBlock(workflow, key) {
  const lines = workflow.split('\n');
  const start = lines.findIndex((line) => line === `${key}:`);
  if (start === -1) {
    return '';
  }
  const block = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (line !== '' && !line.startsWith(' ')) {
      break;
    }
    block.push(line);
  }
  return block.join('\n');
}

function stepBlocks(workflow) {
  const blocks = [];
  let current = null;
  for (const line of workflow.split('\n')) {
    if (/^\s*-\s+name:\s+\S/.test(line)) {
      current = [line];
      blocks.push(current);
    } else if (current) {
      current.push(line);
    }
  }
  return blocks.map((stepLines) => stepLines.join('\n'));
}

function stepNamed(workflow, name) {
  return (
    stepBlocks(workflow).find((block) =>
      block.split('\n')[0].includes(`name: ${name}`),
    ) || ''
  );
}

describe('contract-validation workflow 静态契约', () => {
  test('workflow 文件存在且非空', () => {
    assert.ok(readWorkflow().trim().length > 0);
  });

  test('触发事件同时包含 push 与 pull_request', () => {
    const onBlock = topLevelBlock(readWorkflow(), 'on');
    assert.match(onBlock, /^\s+push:\s*$/m);
    assert.match(onBlock, /^\s+pull_request:\s*$/m);
  });

  test('单个 job contract-validate 承载校验', () => {
    const workflow = readWorkflow();
    const jobsBlock = topLevelBlock(workflow, 'jobs');
    const jobKeys = jobsBlock
      .split('\n')
      .filter((line) => /^ {2}[A-Za-z0-9_-]+:\s*$/.test(line))
      .map((line) => line.trim().replace(/:$/, ''));
    assert.deepEqual(jobKeys, ['contract-validate']);
    assert.match(jobsBlock, /^\s+name:\s+contract-validate\s*$/m);
  });

  test('包含两条平台校验命令', () => {
    const workflow = readWorkflow();
    assert.ok(workflow.includes('python3 -m agent_runner.mechanisms.origins validate'));
    assert.ok(workflow.includes('python3 -m agent_runner.mechanisms.docs validate'));
  });

  test('两个校验 step 分别存在并注入平台源 PYTHONPATH', () => {
    const workflow = readWorkflow();
    const originsStep = stepNamed(workflow, 'Validate origins pool');
    const docsStep = stepNamed(workflow, 'Validate docs categories');
    assert.notEqual(originsStep, '');
    assert.notEqual(docsStep, '');
    assert.ok(originsStep.includes('python3 -m agent_runner.mechanisms.origins validate'));
    assert.ok(docsStep.includes('python3 -m agent_runner.mechanisms.docs validate'));
    const pythonPathLine =
      'PYTHONPATH: ${{ github.workspace }}/.platform-agent-runner/agent-runner/src';
    assert.ok(originsStep.includes(pythonPathLine));
    assert.ok(docsStep.includes(pythonPathLine));
  });

  test('permissions 仅声明 contents: read', () => {
    const workflow = readWorkflow();
    const permissionsBlock = topLevelBlock(workflow, 'permissions');
    const entries = permissionsBlock
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    assert.deepEqual(entries, ['contents: read']);
    assert.ok(!workflow.includes('write'));
  });

  test('平台机制源以 40 位 SHA 固定检出', () => {
    const pinnedStep = stepNamed(
      readWorkflow(),
      'Checkout platform mechanism source (pinned)',
    );
    assert.ok(pinnedStep.includes('repository: elvis-liu/cortana'));
    assert.ok(pinnedStep.includes('path: .platform-agent-runner'));
    assert.ok(pinnedStep.includes('sparse-checkout: agent-runner/src/agent_runner'));
    const refMatch = pinnedStep.match(/^\s+ref:\s+(\S+)\s*$/m);
    assert.ok(refMatch, 'missing pinned ref');
    assert.match(refMatch[1], /^[0-9a-f]{40}$/);
  });

  test('使用只读 secret 且不持久化凭据', () => {
    const pinnedStep = stepNamed(
      readWorkflow(),
      'Checkout platform mechanism source (pinned)',
    );
    assert.ok(pinnedStep.includes('token: ${{ secrets.CORTANA_READ_TOKEN }}'));
    assert.ok(pinnedStep.includes('persist-credentials: false'));
  });

  test('不使用 pull_request_target 触发', () => {
    assert.ok(!readWorkflow().includes('pull_request_target'));
  });

  test('配置 concurrency 并取消同 ref 的旧运行', () => {
    const concurrencyBlock = topLevelBlock(readWorkflow(), 'concurrency');
    assert.match(concurrencyBlock, /^\s+group:\s+\S/m);
    assert.match(concurrencyBlock, /^\s+cancel-in-progress:\s+true\s*$/m);
  });

  test('机制依赖安装固定为精确版本', () => {
    const installStep = stepNamed(readWorkflow(), 'Install mechanism dependencies');
    assert.ok(installStep.includes('python3 -m pip install'));
    assert.match(installStep, /pydantic==[0-9][^\s"]*/);
    assert.match(installStep, /PyYAML==[0-9][^\s"]*/);
    assert.match(installStep, /jsonschema==[0-9][^\s"]*/);
  });
});
