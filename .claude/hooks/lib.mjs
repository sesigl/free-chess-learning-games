import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '../..');

/** Data that Claude Code sends to a hook. */
export async function input() {
  let text = '';
  for await (const part of process.stdin) text += part;
  return JSON.parse(text || '{}');
}

/** Path of the edited file relative to the project, or null when the file is somewhere else. */
export function editedFile({ tool_input: { file_path: file } = {} }) {
  if (!file) return null;
  const relative = path.relative(root, path.resolve(root, file));
  return relative.startsWith('..') ? null : relative;
}

/** Exit code 2 gives the message to Claude. */
export function report(message) {
  console.error(message);
  process.exit(2);
}
