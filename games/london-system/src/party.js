/** Celebrations: a bus drives through the picture, fireworks rise over the city. Both do nothing with reduced motion. */
import bus from '../assets/bus.webp?url';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A day is complete: the bus goes to the next stop. */
export function busRun() {
  if (calm()) return;
  const element = document.createElement('div');
  element.className = 'busrun';
  element.setAttribute('aria-hidden', 'true');
  element.innerHTML = `<img src="${bus}" alt="">`;
  element.onanimationend = (event) => event.target === element && element.remove();
  document.body.append(element);
}

const COLORS = ['#ffcf5c', '#ff8a75', '#7fe0a8', '#fdf4e1', '#8fd0dc'];

/** All windows of a building are lit: five rockets. */
export function fireworks() {
  if (calm()) return;
  const sky = document.createElement('div');
  sky.className = 'sparks';
  sky.setAttribute('aria-hidden', 'true');
  document.body.append(sky);
  const flights = [];
  for (let rocket = 0; rocket < 5; rocket++) {
    const x = innerWidth * (0.12 + 0.19 * rocket + Math.random() * 0.06);
    const y = innerHeight * (0.16 + Math.random() * 0.26);
    const delay = rocket * 260;
    const color = COLORS[rocket];
    for (let i = 0; i < 26; i++) {
      const spark = document.createElement('i');
      spark.style.cssText = `left:${x}px;top:${y}px;background:${color}`;
      sky.append(spark);
      const angle = (i / 26) * Math.PI * 2;
      const reach = 70 + Math.random() * 110;
      const dx = Math.cos(angle) * reach;
      const dy = Math.sin(angle) * reach;
      flights.push(
        spark.animate(
          [
            {
              transform: `translateY(${innerHeight - y}px) scale(0.6)`,
              opacity: i ? 0 : 1,
              easing: 'cubic-bezier(0.2,0.7,0.3,1)',
            },
            { transform: 'none', opacity: 1, offset: 0.34, easing: 'cubic-bezier(0.1,0.8,0.3,1)' },
            { transform: `translate(${dx}px,${dy}px)`, opacity: 1, offset: 0.72, easing: 'ease-in' },
            { transform: `translate(${dx * 1.1}px,${dy + 90}px) scale(0.2)`, opacity: 0 },
          ],
          { duration: 1900, delay, fill: 'both' },
        ).finished,
      );
    }
  }
  Promise.allSettled(flights).then(() => sky.remove());
}
