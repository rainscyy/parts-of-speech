// Resample each pose as a single silhouette. The bend fades out above the feet.
export async function animateWalk(group) {
  const image = group.querySelector('img');
  await image.decode();
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const sprite = document.createElement('canvas');
  const w = sprite.width = Math.min(1200, image.naturalWidth);
  const h = sprite.height = Math.round(w * image.naturalHeight / image.naturalWidth);
  sprite.setAttribute('aria-hidden', 'true');
  const ctx = sprite.getContext('2d');
  ctx.drawImage(image, 0, 0, w, h);
  const top = Math.floor(h * .71);
  const base = ctx.getImageData(0, top, w, h - top);
  const source = new Uint32Array(base.data.buffer);
  const poses = [];
  const centers = [.105, .30, .51, .68, .89];
  for (const stride of [-1, 1]) {
    const pose = ctx.createImageData(w, h-top);
    const pixels = new Uint32Array(pose.data.buffer);
    for (let x = 0; x < w; x++) {
      const i = centers.reduce((best, v, k) => Math.abs(x/w-v) < Math.abs(x/w-centers[best]) ? k : best, 0);
      const offset = (x/w-centers[i]) / .09;
      const weight = Math.max(0, 1-Math.pow(offset, 4));
      const beat = stride * (i % 2 ? -1 : 1) * weight;
      const side = Math.tanh(offset * 5);
      for (let y = 0; y < h-top; y++) {
        const bend = (y / (h-top)) ** 2;
        const sx = Math.round(x - beat * bend * w * .012);
        const sy = Math.round(y + Math.max(0, beat * side) * bend * h * .12);
        if (sx >= 0 && sx < w && sy < h-top) pixels[y*w+x] = source[sy*w+sx];
      }
    }
    poses.push(pose);
  }
  group.append(sprite);
  let visible = false, timer, step = 0;
  function sync() {
    clearInterval(timer);
    group.classList.toggle('animated', !still.matches);
    if (visible && !still.matches && !document.hidden) {
      timer = setInterval(() => {
        ctx.putImageData(poses[step], 0, top);
        step = (step+1) % poses.length;
      }, 210);
    }
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() }).observe(group);
  still.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}
