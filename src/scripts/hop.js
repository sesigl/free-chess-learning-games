/** Whoever a visitor pokes hops at once. The other figures of the scene follow. Ends when the poked figure lands. */
export async function hopTogether(scene, poked) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const all = [...scene.querySelectorAll('.standee')];
  const first = Math.max(0, all.indexOf(poked));
  const jumps = all.map((figure, index) => {
    const height = figure === poked ? 14 : 6;
    return figure
      .querySelector('img')
      .animate(
        [
          { transform: 'none' },
          { transform: 'scale(1.07, .9)', offset: 0.18, easing: 'cubic-bezier(.1,.7,.4,1)' },
          { transform: `translateY(-${height}%) scale(.96, 1.05)`, offset: 0.5, easing: 'cubic-bezier(.6,0,.9,.5)' },
          { transform: 'scale(1.05, .93)', offset: 0.82 },
          { transform: 'none' },
        ],
        { duration: 520, delay: Math.abs(index - first) * 45 },
      );
  });
  await jumps[first]?.finished.catch(() => {});
}
