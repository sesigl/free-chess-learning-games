/** PreToolUse: generated files must not be edited by hand. The message names the command that creates them. */
import { editedFile, input, report } from './lib.mjs';

const GENERATED = [
  [/^dist\//, 'npm run build'],
  [/^package-lock\.json$/, 'npm install'],
  [/^games\/[^/]+\/assets\/voices\//, 'the voice tool of the game (skill record-voices)'],
  [/(^|\/)og-[a-z]{2}\.jpg$/, 'npm run pictures -- og'],
  [/(^|\/)site\/clips\//, 'npm run clips -- <game>'],
  [/^public\/(icon-.*|apple-touch-icon)\.png$|^public\/favicon\.ico$/, 'npm run pictures -- icons'],
];

const file = editedFile(await input());
const rule = file && GENERATED.find(([pattern]) => pattern.test(file));
if (rule) report(`${file} is a generated file. Do not edit it. Create it with: ${rule[1]}`);
