---

name: record-voices
description: Records the spoken lines of a game again after texts changed, or for a new language. Use when the check reports "new or changed line(s)", or when a game needs voices.
---

# Record voices

Only `games/knock-knock-castle/` has voices now. Copy its `tools/voices.mjs` and `src/lines.js` as a start for another game.

1. `npm run check:quick` lists the doors with new or changed lines and the command for each door.
2. `node games/knock-knock-castle/tools/voices.mjs <lang> <door …|x|all>`
   - Needs `ffmpeg` with the rubberband filter, and XAI_API_KEY. In a Claude Code session with a connected api.x.ai, any text is sufficient as key.
   - Behind a proxy: `NODE_USE_ENV_PROXY=1`.
   - Raw recordings stay in `.cache/voices/`. Without this cache, a door is recorded completely again. That is fine, but voices can sound a little different.
3. If a word sounds wrong, write it as it sounds in `speech/<lang>.json` (line id → text for the voice). The visible text stays correct.
4. Check the result: `node games/knock-knock-castle/tools/listen.mjs <lang> <door …|x|all>` listens to the recordings with speech recognition and prints every
   line that differs from its text. Sounds such as a sneeze are reported although they are right.
5. `--mark-current` stores the hashes without recording. Use it only when a change cannot be heard, for example a corrected comma.
