import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_FAQS, INITIAL_PROJECTS } from '../data/projects';
import { DEFAULT_PREFERENCES, reorderItems } from '../data/theme';
import { parseArchiveImport, serializeArchive } from './archive';

test('serializeArchive and parseArchiveImport round-trip projects, FAQs, scales, and tab orders', () => {
  const customPrefs = {
    ...DEFAULT_PREFERENCES,
    accent: 'red' as const,
    powerMode: 'battery' as const,
    orientation: 'landscape' as const,
    uiScale: 1.15,
    textScale: 1.1,
    navOrder: ['overview', 'archive', 'faq', 'featured', 'settings'] as typeof DEFAULT_PREFERENCES.navOrder,
    creatorTabOrder: ['ai', 'me', 'both', 'all'] as typeof DEFAULT_PREFERENCES.creatorTabOrder,
  };
  const raw = serializeArchive(INITIAL_PROJECTS, customPrefs, INITIAL_FAQS);
  const result = parseArchiveImport(raw);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.projects.length, INITIAL_PROJECTS.length);
    assert.equal(result.faqs.length, INITIAL_FAQS.length);
    assert.equal(result.preferences.accent, 'red');
    assert.equal(result.preferences.powerMode, 'battery');
    assert.equal(result.preferences.orientation, 'landscape');
    assert.equal(result.preferences.uiScale, 1.15);
    assert.equal(result.preferences.textScale, 1.1);
    assert.deepEqual(result.preferences.navOrder, customPrefs.navOrder);
    assert.deepEqual(result.preferences.creatorTabOrder, customPrefs.creatorTabOrder);
  }
});

test('reorderItems moves elements accurately without mutating input', () => {
  const orig = ['a', 'b', 'c', 'd'];
  const moved = reorderItems(orig, 0, 2);
  assert.deepEqual(moved, ['b', 'c', 'a', 'd']);
  assert.deepEqual(orig, ['a', 'b', 'c', 'd']);
  assert.deepEqual(reorderItems(orig, 1, 1), orig);
});

test('parseArchiveImport rejects malformed JSON and invalid schemas', () => {
  const badJson = parseArchiveImport('{not json');
  assert.equal(badJson.ok, false);

  const wrongSchema = parseArchiveImport(
    JSON.stringify({ schema: 'other', projects: INITIAL_PROJECTS }),
  );
  assert.equal(wrongSchema.ok, false);

  const emptyProjects = parseArchiveImport(
    JSON.stringify({ schema: 'agent69-archive-v1', projects: [] }),
  );
  assert.equal(emptyProjects.ok, false);

  const missingField = parseArchiveImport(
    JSON.stringify({
      schema: 'agent69-archive-v1',
      preferences: DEFAULT_PREFERENCES,
      projects: [{ id: 'x', name: 'Broken' }],
    }),
  );
  assert.equal(missingField.ok, false);
});
