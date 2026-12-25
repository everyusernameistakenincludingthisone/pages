import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_PROJECTS,
  computeProjectStats,
  filterProjects,
} from './projects';

test('INITIAL_PROJECTS contains all 18 entries with correct breakdown', () => {
  const stats = computeProjectStats(INITIAL_PROJECTS);
  assert.equal(stats.total, 18);
  assert.equal(stats.alive, 4);
  assert.equal(stats.dead, 14);
  assert.equal(stats.byCreator.ai.total, 9);
  assert.equal(stats.byCreator.ai.alive, 4);
  assert.equal(stats.byCreator.ai.dead, 5);
  assert.equal(stats.byCreator.me.total, 5);
  assert.equal(stats.byCreator.me.dead, 5);
  assert.equal(stats.byCreator.both.total, 4);
  assert.equal(stats.byCreator.both.dead, 4);
});

test('filterProjects filters by creator, status, and search query', () => {
  const aliveOnly = filterProjects(INITIAL_PROJECTS, {
    creator: 'all',
    status: 'alive',
    query: '',
  });
  assert.equal(aliveOnly.length, 4);
  assert.ok(aliveOnly.every((p) => p.status === 'alive'));

  const bothDead = filterProjects(INITIAL_PROJECTS, {
    creator: 'both',
    status: 'dead',
    query: '',
  });
  assert.equal(bothDead.length, 4);

  const reticulumSearch = filterProjects(INITIAL_PROJECTS, {
    creator: 'all',
    status: 'all',
    query: 'reticulum',
  });
  assert.ok(reticulumSearch.length >= 4);
  assert.ok(reticulumSearch.some((p) => p.id === 'no-browser'));
  assert.ok(reticulumSearch.some((p) => p.id === 'n-hub'));
  assert.ok(reticulumSearch.some((p) => p.id === 'a-claw'));
  assert.ok(reticulumSearch.some((p) => p.id === 'h-hub'));
});

test('preserves key jokes and unedited voice across projects', () => {
  const waifu = INITIAL_PROJECTS.find((p) => p.id === 'ai-waifu-tui');
  assert.ok(waifu);
  assert.match(waifu.description, /electric pussy/i);

  const liteAi = INITIAL_PROJECTS.find((p) => p.id === 'lite-ai');
  assert.ok(liteAi);
  assert.match(liteAi.description, /Hindi numbers/i);
  assert.match(liteAi.description, /Rupees in Hindi/i);

  const i2pBrowser = INITIAL_PROJECTS.find((p) => p.id === 'i2p-browser');
  assert.ok(i2pBrowser);
  assert.match(i2pBrowser.description, /tight-as-a-pussy/i);
});
