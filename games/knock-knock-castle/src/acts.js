// What the character and the thing do after a free choice (`tut` in the story data)
import { fx } from './sound.js';
import { anim, EFFEKTE, mitte, sprueh, zuf } from './stage.js';

/** Way from one element to the other in pixels. Without a thing: a short way to the side. */
const weg = (von, nach) => {
  if (!von || !nach) return [120, 0];
  const [a, b] = mitte(von);
  const [c, d] = mitte(nach);
  return [c - a, d - b];
};
const bleibt = { fill: 'forwards' };
const wackelt = (e, ms = 900) =>
  e &&
  anim(
    e,
    [0, -5, 5, -5, 5, -3, 0].map((k) => ({ transform: `translateX(${k}%) rotate(${k}deg)` })),
    { duration: ms },
  );

export const TUT = {
  // Slides out of the picture on a banana peel and comes back from the other side
  rutsch: (a, d) => {
    fx('saus');
    if (d)
      anim(d, [{ transform: 'none' }, { transform: 'translateX(160%) rotate(300deg)', opacity: 0 }], {
        duration: 900,
        ...bleibt,
      });
    return anim(
      a,
      [
        { transform: 'none' },
        { transform: 'translateX(12%) rotate(-24deg)', offset: 0.12 },
        { transform: 'translateX(260%) rotate(-38deg)', offset: 0.45, easing: 'steps(1)' },
        { transform: 'translateX(-200%) rotate(-30deg)', offset: 0.46 },
        { transform: 'translateX(14%) rotate(16deg)', offset: 0.8 },
        { transform: 'none' },
      ],
      { duration: 1900 },
    );
  },
  // Somebody pulls, and at the third time it works
  zieh: (a, d) => {
    const ruck = [
      { transform: 'none' },
      { transform: 'translateX(9%) rotate(5deg) scale(1.08,.96)', offset: 0.2 },
      { transform: 'none', offset: 0.32 },
      { transform: 'translateX(12%) rotate(7deg) scale(1.1,.95)', offset: 0.52 },
      { transform: 'none', offset: 0.64 },
      { transform: 'translateX(26%) translateY(-22%) rotate(14deg)', offset: 0.82 },
      { transform: 'none' },
    ];
    fx('saus');
    if (d) anim(d, ruck, { duration: 1800 });
    return anim(a, ruck, { duration: 1800 });
  },
  hops: (a, d) => {
    fx('boing');
    if (d) wackelt(d, 760);
    return anim(
      a,
      [
        { transform: 'none' },
        { transform: 'scale(1.12,.84)', offset: 0.15 },
        { transform: 'translateY(-26%) scale(.94,1.08)', offset: 0.45 },
        { transform: 'scale(1.14,.86)', offset: 0.75 },
        { transform: 'none' },
      ],
      { duration: 760 },
    );
  },
  // A big jump over the thing and back
  ueber: (a, d) => {
    const [x] = weg(a, d);
    fx('boing');
    return anim(
      a,
      [
        { transform: 'scale(1.1,.86)' },
        { transform: `translate(${x}px,-55%) rotate(18deg)`, offset: 0.4 },
        { transform: `translate(${x}px,-62%) rotate(-10deg)`, offset: 0.62 },
        { transform: 'scale(1.12,.86)', offset: 0.92 },
        { transform: 'none' },
      ],
      { duration: 2000, easing: 'ease-in-out' },
    );
  },
  // Lands in the middle of the thing
  rauf: async (a, d) => {
    const [x] = weg(a, d);
    fx('boing');
    await anim(
      a,
      [
        { transform: 'scale(1.1,.86)' },
        { transform: `translate(${x * 0.5}px,-40%) rotate(10deg)`, offset: 0.55 },
        { transform: `translate(${x}px,0) scale(1.08,.9)` },
      ],
      { duration: 850, easing: 'ease-in', ...bleibt },
    );
    fx('platsch');
    if (!d) return;
    sprueh(...mitte(d), '#fff6df', 16, 170);
    anim(d, [{ transform: 'none' }, { transform: 'scale(1.5,.35)' }], { duration: 220, ...bleibt });
  },
  // Floats away and comes back
  flieg: (a, d) => {
    fx('wusch');
    const flug = (e, k) =>
      anim(
        e,
        [
          { transform: 'none' },
          { transform: `translate(${4 * k}%,-34%) rotate(${6 * k}deg)`, offset: 0.3 },
          { transform: `translate(${-5 * k}%,-44%) rotate(${-7 * k}deg)`, offset: 0.6 },
          { transform: `translate(${3 * k}%,-24%) rotate(${4 * k}deg)`, offset: 0.82 },
          { transform: 'none' },
        ],
        { duration: 3400, easing: 'ease-in-out' },
      );
    if (d) flug(d, -1);
    return flug(a, 1);
  },
  // The thing flies to the character and is gone: eaten, drunk, built in
  ess: async (a, d) => {
    if (d) {
      const [x, y] = weg(d, a);
      fx('wusch');
      await anim(
        d,
        [
          { transform: 'none', opacity: 1 },
          { transform: `translate(${x * 0.6}px,${y - 70}px) scale(.8) rotate(-20deg)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${x}px,${y - 20}px) scale(.12)`, opacity: 0 },
        ],
        { duration: 800, ...bleibt },
      );
    }
    fx('plopp');
    sprueh(...mitte(a), 'stern', 8, 120);
    return anim(
      a,
      [0, 1, 0, 1, 0, 1, 0].map((k) => ({ transform: k ? 'scale(1.06,.93)' : 'none' })),
      { duration: 1100 },
    );
  },
  // The thing comes into the arms and stays there
  nimm: async (a, d) => {
    if (!d) return TUT.hops(a);
    const [x] = weg(d, a);
    fx('hopp');
    await anim(d, [{ transform: 'none' }, { transform: `translateX(${x * 0.62}px) rotate(-8deg)` }], {
      duration: 700,
      ...bleibt,
    });
    EFFEKTE.herzen();
    return TUT.hops(a);
  },
  schuettel: (a, d) => {
    fx('boing');
    wackelt(d);
    return wackelt(a, 1300);
  },
  schlaf: (a) => {
    fx('schnarch');
    return anim(
      a,
      [
        { transform: 'none' },
        { transform: 'rotate(-3deg) scale(1.02,.97)', offset: 0.4 },
        { transform: 'rotate(-11deg) scale(1.05,.92)' },
      ],
      { duration: 2600, easing: 'ease-in-out', ...bleibt },
    );
  },
  // The thing hits the character two times
  wurf: async (a, d) => {
    const [x, y] = weg(d, a);
    for (let k = 0; k < 2; k++) {
      fx('wusch');
      const flug = d
        ? anim(
            d,
            [
              { transform: 'none' },
              { transform: `translate(${x * 0.5}px,${y - 110}px) rotate(-200deg)`, offset: 0.3 },
              { transform: `translate(${x * 0.8}px,${y}px) rotate(-360deg)`, offset: 0.5 },
              { transform: `translate(${x * 0.4}px,-60px) rotate(-200deg)`, offset: 0.75 },
              { transform: 'none' },
            ],
            { duration: 1000 },
          )
        : null;
      setTimeout(() => {
        fx('schlag');
        sprueh(...mitte(a), '#fff', 9, 150);
        anim(
          a,
          [{ transform: 'none' }, { transform: `rotate(${zuf(-11, -7)}deg) scale(1.05,.94)` }, { transform: 'none' }],
          { duration: 330 },
        );
      }, 480);
      await flug;
    }
  },
  // The thing flies out of the picture
  ab: (a, d) => {
    fx('saus');
    if (d)
      anim(d, [{ transform: 'none' }, { transform: 'translate(180%,-260%) rotate(620deg)', opacity: 0 }], {
        duration: 1100,
        ...bleibt,
      });
    return wackelt(a, 1100);
  },
  // Looks at the thing, says good night and walks away
  geh: async (a) => {
    await TUT.hops(a);
    fx('hopp');
    return anim(
      a,
      [
        { transform: 'none', opacity: 1 },
        { transform: 'translateX(-30%) rotate(-4deg)', opacity: 1, offset: 0.3 },
        { transform: 'translateX(-60%) rotate(4deg)', opacity: 1, offset: 0.6 },
        { transform: 'translateX(-150%)', opacity: 0 },
      ],
      { duration: 2600, delay: 1400, easing: 'linear', ...bleibt },
    );
  },
};
