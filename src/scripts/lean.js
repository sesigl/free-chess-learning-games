/** Lets a pop-up board lean a little towards the mouse. Stops all movement while the board is not visible. */
export function leanToPointer(stage) {
  new IntersectionObserver(([entry]) => stage.classList.toggle('asleep', !entry.isIntersecting)).observe(stage);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
  const table = stage.querySelector('.table');
  const aim = { x: 0, z: 0 };
  const now = { x: 0, z: 0 };
  let moving = false;
  const tick = () => {
    now.x += (aim.x - now.x) * 0.075;
    now.z += (aim.z - now.z) * 0.075;
    table.style.setProperty('--tilt-x', now.x.toFixed(3));
    table.style.setProperty('--tilt-z', now.z.toFixed(3));
    moving = Math.abs(aim.x - now.x) + Math.abs(aim.z - now.z) > 0.01;
    if (moving) requestAnimationFrame(tick);
  };
  addEventListener(
    'pointermove',
    (event) => {
      if (stage.classList.contains('asleep')) return;
      aim.z = (event.clientX / innerWidth - 0.5) * -9;
      aim.x = (event.clientY / innerHeight - 0.5) * -7;
      if (!moving) requestAnimationFrame(tick);
      moving = true;
    },
    { passive: true },
  );
}
