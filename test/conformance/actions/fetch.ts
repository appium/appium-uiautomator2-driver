import assert from 'node:assert/strict';

import {loadActionsCorpus} from './corpus.js';
import {OBSERVATION_IDS, selectActionCases} from './protocol.js';

const {APPIUM_ACTIONS_EXPORT: directory, APPIUM_ACTIONS_READER: reader} = process.env;
assert.ok(directory && reader, 'Set APPIUM_ACTIONS_EXPORT and APPIUM_ACTIONS_READER');
const {vectors, identity} = await loadActionsCorpus(directory, reader, true);
process.stdout.write(
  `${identity} | Git history unchecked\n${selectActionCases(vectors).length} HTTP checks and ${selectActionCases(vectors, OBSERVATION_IDS).length} observations ready in ${directory}\n`,
);
