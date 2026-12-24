---

name: generate-art
description: Draws characters, objects and scenes for games and for the pop-up board with scripts/art.mjs. Use when a game or a page needs a new picture.
---

# Generate art

```bash
node scripts/art.mjs games/<id>/site/art/<name>.webp "<description>" --cutout --like <picture in the same style>
```

Each picture costs about 0.02 to 0.07 USD. Say how many you will draw before you draw more than ten.

## A description that works

1. Subject and pose: "A cheerful rook as a stone tower with small arms, waving, full body, front view".
2. Style, the same words for the whole game: "flat cartoon, thick dark ink outline, simple shading, sticker look".
3. Composition: "centered, complete figure visible, space on all sides".
4. No text in the picture. Letters are often wrong, and every language would need its own version.

## Rules

- Original characters only. No characters, logos or costumes of known brands. No real persons.
- Use `--like` with an existing picture of the character for every further pose.
- Cut-out figures stand on their feet: the lowest point of the figure is the bottom of the picture.
- Backgrounds: one wide (`--ratio 16:9`) and one tall (`--ratio 9:16`) version. Keep the place of the headline calm.
- **Look at every picture** at the size in which it appears. Count fingers, ears and legs. Check the edges on a light and on a dark ground.
- At most 400 kB for each file (`npm run check:quick` checks it).
