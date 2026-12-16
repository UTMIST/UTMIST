import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Run the two github-script steps with fake runner and GitHub APIs.
const workflow = readFileSync(new URL('../.github/workflows/zone-label.yml', import.meta.url), 'utf8');
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const [resolvePRs, labelSize] = workflow.replace(/\r\n/g, '\n').split('          script: |\n')
  .slice(1).map(block => new AsyncFunction('github', 'context', 'process', 'core',
    block.split(/\n(?= {0,11}\S)/)[0]));
const repo = { owner: 'UTMIST', repo: 'UTMIST' };

test('resolve open PRs by repository and branch even when a fork run has no PR numbers', async () => {
  const run = {
    head_repository: { id: 17, owner: { login: 'fork' } },
    head_branch: 'feat/page',
    pull_requests: [],
  };
  const list = () => {};
  const github = {
    rest: { pulls: { list } },
    async paginate(method, options) {
      assert.equal(method, list);
      assert.deepEqual(options, { ...repo, state: 'open', per_page: 100, head: 'fork:feat/page' });
      return [
        { number: 4, head: { repo: { id: 17 }, ref: 'feat/page' } },
        { number: 5, head: { repo: { id: 18 }, ref: 'feat/page' } },
        { number: 6, head: { repo: { id: 17 }, ref: 'other' } },
        { number: 7, head: { repo: null, ref: 'feat/page' } },
      ];
    },
  };
  const context = { repo, eventName: 'workflow_run', payload: { workflow_run: run } };
  assert.deepEqual(await resolvePRs(github, context), [4]);
  run.head_repository = null;
  assert.deepEqual(await resolvePRs(github, context), []);
});

test('scheduled checks cover conflicting PRs and unapproved forks without a PR run', async () => {
  const context = { repo, eventName: 'schedule', payload: {} };
  const list = () => {};
  let runs = [];
  const github = {
    rest: {
      pulls: { list },
      actions: {
        async listWorkflowRuns(options) {
          assert.deepEqual(options, {
            ...repo, workflow_id: 'zone-label.yml', event: 'schedule', status: 'success', per_page: 1,
          });
          return { data: { workflow_runs: runs } };
        },
      },
    },
    async paginate(method, options) {
      assert.equal(method, list);
      assert.deepEqual(options, { ...repo, state: 'open', per_page: 100 });
      return [
        { number: 4, updated_at: '2026-01-01T09:07:00Z', labels: [{ name: 'size/s' }] },
        { number: 5, updated_at: '2026-01-01T09:08:00Z', labels: [], head: { repo: { fork: true } } },
        { number: 6, updated_at: '2026-01-01T08:00:00Z', labels: [{ name: 'size/xs' }] },
      ];
    },
  };

  // The first check covers all open PRs. Later checks must include changes
  // made while the previous successful check was running.
  assert.deepEqual(await resolvePRs(github, context), [4, 5, 6]);
  runs = [{ created_at: '2026-01-01T09:07:00Z', updated_at: '2026-01-01T09:09:00Z' }];
  assert.deepEqual(await resolvePRs(github, context), [4, 5]);
  runs = [{ created_at: '2026-01-01T09:22:00Z' }];
  assert.deepEqual(await resolvePRs(github, context), []);
});

async function runSize({ additions = 7, deletions = 4, state = 'open', labels = [], removeError } = {}) {
  const calls = [];
  const github = { rest: {
    pulls: {
      async get(args) {
        assert.deepEqual(args, { ...repo, pull_number: 4 });
        return { data: { state, additions, deletions, labels: labels.map(name => ({ name })) } };
      },
    },
    issues: {
      async removeLabel(args) {
        calls.push(['remove', args]);
        if (removeError) throw Object.assign(new Error('remove failed'), { status: removeError });
      },
      async addLabels(args) { calls.push(['add', args]); },
    },
  } };
  const core = { setOutput: (key, value) => calls.push([key, value]) };
  await labelSize(github, { repo }, { env: { PR_NUMBER: '4' } }, core);
  return calls;
}

test('size uses current additions and deletions and leaves manual labels alone', async () => {
  const labels = ['size/l', 'zone: platform', 'ready'];
  assert.deepEqual(await runSize({ labels }), [
    ['open', true],
    ['remove', { ...repo, issue_number: 4, name: 'size/l' }],
    ['add', { ...repo, issue_number: 4, labels: ['size/s'] }],
  ]);
});

test('repeat runs at each size boundary make no unnecessary writes', async () => {
  for (const [changed, size] of [
    [0, 'xs'], [10, 'xs'], [11, 's'], [50, 's'], [51, 'm'],
    [200, 'm'], [201, 'l'], [500, 'l'], [501, 'xl'],
  ]) {
    const calls = await runSize({ additions: changed, deletions: 0, labels: [`size/${size}`] });
    assert.deepEqual(calls, [['open', true]]);
  }
});

test('a PR closed after lookup skips size and signals the zone step to skip', async () => {
  assert.deepEqual(await runSize({ state: 'closed' }), [['open', false]]);
});

test('an already removed label is harmless but permission errors still fail', async () => {
  const labels = ['size/m'];
  const calls = await runSize({ labels, removeError: 404 });
  assert.deepEqual(calls.at(-1), ['add', { ...repo, issue_number: 4, labels: ['size/s'] }]);
  await assert.rejects(runSize({ labels, removeError: 403 }), { status: 403 });
});
