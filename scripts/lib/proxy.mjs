import { spawnSync } from 'node:child_process';

/** Behind a proxy, Node.js reads NODE_USE_ENV_PROXY only at the start. So this starts the script again with it. */
export function useProxy() {
  if (!process.env.HTTPS_PROXY || process.env.NODE_USE_ENV_PROXY) return;
  const again = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' },
  });
  process.exit(again.status ?? 1);
}
