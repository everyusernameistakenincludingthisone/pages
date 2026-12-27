import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENT_PROFILE,
  INITIAL_FAQS,
  INITIAL_PROJECTS,
  computeProjectStats,
  filterProjects,
} from './projects';

test('INITIAL_PROJECTS contains all 18 entries with Freesurf marked Dead (3 Alive / 15 Dead)', () => {
  const stats = computeProjectStats(INITIAL_PROJECTS);
  assert.equal(stats.total, 18);
  assert.equal(stats.alive, 3);
  assert.equal(stats.dead, 15);
  assert.equal(stats.byCreator.ai.total, 9);
  assert.equal(stats.byCreator.ai.alive, 3);
  assert.equal(stats.byCreator.ai.dead, 6);
  assert.equal(stats.byCreator.me.total, 5);
  assert.equal(stats.byCreator.me.dead, 5);
  assert.equal(stats.byCreator.both.total, 4);
  assert.equal(stats.byCreator.both.dead, 4);

  const freesurf = INITIAL_PROJECTS.find((p) => p.id === 'freesurf');
  assert.ok(freesurf);
  assert.equal(freesurf.status, 'dead');
  assert.match(freesurf.description, /not perfect enough/i);
});

test('filterProjects filters by creator, status, and search query', () => {
  const aliveOnly = filterProjects(INITIAL_PROJECTS, {
    creator: 'all',
    status: 'alive',
    query: '',
  });
  assert.equal(aliveOnly.length, 3);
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

test('preserves exact wording, jokes, rants, and FAQ entries', () => {
  assert.match(AGENT_PROFILE.manifesto, /striving for perfection/i);

  const waifu = INITIAL_PROJECTS.find((p) => p.id === 'ai-waifu-tui');
  assert.ok(waifu);
  assert.match(waifu.description, /electric pussy/i);

  const liteAi = INITIAL_PROJECTS.find((p) => p.id === 'lite-ai');
  assert.ok(liteAi);
  assert.match(liteAi.description, /Hindi numbers/i);
  assert.match(liteAi.description, /rupees in Hindi/i);

  const i2pBrowser = INITIAL_PROJECTS.find((p) => p.id === 'i2p-browser');
  assert.ok(i2pBrowser);
  assert.match(i2pBrowser.description, /as tight as a pussy/i);

  const nHub = INITIAL_PROJECTS.find((p) => p.id === 'n-hub');
  assert.ok(nHub);
  assert.match(nHub.description, /FIPS/);

  const eai = INITIAL_PROJECTS.find((p) => p.id === 'eai');
  assert.ok(eai);
  assert.match(eai.description, /LiteRT-LM/);

  assert.equal(INITIAL_FAQS.length, 2);
  assert.match(INITIAL_FAQS[0].question, /Why do I use AI/i);
  assert.match(INITIAL_FAQS[1].answer, /Kotlin/i);
  assert.match(INITIAL_FAQS[1].answer, /Rust/i);
});
