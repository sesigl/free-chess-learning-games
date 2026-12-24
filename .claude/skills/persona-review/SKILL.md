---

name: persona-review
description: Lets different players (small child with a parent, chess beginner, club player, first-time visitor from a search engine) use the website and turns their feedback into fixes. Use after a new game, after visible changes, and before a release.
argument-hint: "[local or live] [game]"
---

# Persona review

Target: $ARGUMENTS (default: the live website)

1. **Start**: for a local review run `npm run build` and `node scripts/serve.mjs 4330` in the background. The address is `http://localhost:4330/`. Live: `url` in `site.config.js`.
2. **Send the personas** in parallel, one agent each, from `.claude/agents/`: `persona-child`, `persona-beginner`, `persona-club-player`, `persona-visitor`.
   Give each one only the address, the language, the screen size and the game. Do not tell them what changed or what you expect. Their view must stay fresh.
3. **Collect** the findings in one list. Merge duplicates. Check every claim yourself: repeat the steps, look at the screen, prove chess statements with an engine.
   Personas can be wrong. Note rejected findings with the reason.
4. **Order** them: 1. player stuck or wrong chess, 2. player confused, 3. player bored or not impressed, 4. taste.
5. **Fix** 1 and 2 completely, 3 where the fix is clear. If a machine could have found it, add a check or a test.
6. **Repeat** with a fresh agent for each persona that reported something in class 1 or 2, until none remains. Stop after three rounds and report what is open.
7. Report to the user: what each persona liked, what was fixed, what stays open and why.
