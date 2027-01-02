import assert from 'node:assert/strict';

import {loadActionsCorpus} from './corpus.js';
import {selectActionCases} from './protocol.js';

const {APPIUM_ACTIONS_EXPORT: directory, APPIUM_ACTIONS_READER: reader} = process.env;
assert.ok(directory && reader, 'Set APPIUM_ACTIONS_EXPORT and APPIUM_ACTIONS_READER');
const {vectors, identity} = await loadActionsCorpus(directory, reader, true);
process.stdout.write(
  `${identity} | Git history unchecked\n${selectActionCases(vectors).length} HTTP cases ready in ${directory}\n`,
);
