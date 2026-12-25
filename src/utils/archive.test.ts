import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PROJECTS } from '../data/projects';
import { DEFAULT_PREFERENCES } from '../data/theme';
import { parseArchiveImport, serializeArchive } from './archive';

test('serializeArchive and parseArchiveImport round-trip cleanly', () => {
  const raw = serializeArchive(INITIAL_PROJECTS, {
    accent: 'red',
    powerMode: 'battery',
    orientation: 'landscape',
  });
  const result = parseArchiveImport(raw);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.projects.length, INITIAL_PROJECTS.length);
    assert.equal(result.preferences.accent, 'red');
    assert.equal(result.preferences.powerMode, 'battery');
    assert.equal(result.preferences.orientation, 'landscape');
  }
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
