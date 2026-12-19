// The extra height of the hero is the scroll distance of the portrait sequence.
(() => {
  const hero = document.getElementById('hero');
  const scene = hero.querySelector('.scene');
  const poster = document.getElementById('poster');
  const frame = document.getElementById('frames');
  const film = hero.querySelector('.film');
  const intro = hero.querySelector('.intro');
  const actions = intro.querySelector('.actions');
  const bio = hero.querySelector('.bio');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1100px)');
  const ctx = frame.getContext('2d', {alpha: false});
  if (!ctx) return;

  // Each row tracks the left contour, eye line center, right contour,
  // eye height and horizontal collar displacement in the 1920 × 814 originals.
  // The head turns faster than the shoulders, especially in the first half.
  const marks = [
    [785,950,1100,280,0], [785,950,1100,280,0], [785,950,1100,280,0],
    [785,952,1100,281,-1], [785,959,1100,282,-2], [785,969,1104,282,-3],
    [785,980,1108,282,-4], [787,996,1114,282,-4], [791,1013,1121,283,-3],
    [799,1034,1131,284,1], [811,1057,1143,285,9], [824,1076,1154,287,18],
    [844,1102,1171,289,32], [867,1128,1190,291,45], [892,1154,1210,293,59],
    [919,1180,1236,295,75], [941,1201,1256,297,88], [968,1225,1279,300,105],
    [993,1245,1299,302,121], [1016,1263,1315,304,135], [1036,1277,1328,306,148],
    [1050,1285,1336,307,157], [1063,1295,1344,309,165], [1063,1301,1349,310,166],
    [1054,1310,1355,313,161], [1046,1316,1361,315,155]
  ];
  const last = marks.length - 1;
  const cache = new Array(last + 1);
  const pending = new Set();
  const failed = new Set();
  const clamp = x => Math.min(1, Math.max(x, 0));
  const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const localPreview = location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  let enabled;
  let fits = true;
  let target = 0;
  let position = 0;
  let lastTime = 0;
  let drawn = -1;
  let scheduled = false;
  let measure = true;
  let offscreen = false;

  // Keep a smaller decoded sequence on phones, including the drawing surface.
  const width = mobile.matches ? 1152 : frame.width;
  const height = Math.round(width * frame.height / frame.width);
  const scale = width / frame.width;
  frame.width = width;
  frame.height = height;

  function store(index, image) {
    if (width === image.naturalWidth) {
      cache[index] = image;
      return;
    }
    const tile = document.createElement('canvas');
    tile.width = width;
    tile.height = height;
    tile.getContext('2d', {alpha: false}).drawImage(image, 0, 0, width, height);
    cache[index] = tile;
  }

  // Prioritize the current part of the shot, with at most three decodes in flight.
  function load() {
    if (!enabled || !cache[0]) return;
    const queue = Array.from(cache.keys())
      .filter(i => !cache[i] && !pending.has(i) && !failed.has(i))
      .sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
    for (const index of queue.slice(0, 3 - pending.size)) {
      const img = new Image();
      pending.add(index);
      img.decoding = 'async';
      img.src = poster.src.replace('001.jpg', String(index + 1).padStart(3, '0') + '.jpg');
      img.decode().then(() => store(index, img)).catch(() => failed.add(index)).finally(() => {
        pending.delete(index);
        if (Math.abs(index - position) < 1 || drawn !== position) schedule();
        load();
      });
    }
  }

  // Map both images onto the same intermediate landmarks. Keep the outside
  // edges at their original scale, then ease into the slower collar movement.
  // Integral boundaries prevent hairline gaps between adjacent draws.
  const px = value => Math.round(value * scale);
  function align(image, from, to, mix) {
    const shift = i => (to[i] - from[i]) * mix;
    const dy = px(from[3] + shift(3)) - px(from[3]);
    const body = shift(4);
    const rows = 12;
    for (let row = 0; row <= rows; row++) {
      const y = row ? px(380 + (row - 1) * 12) : 0;
      const h = px(380 + row * 12) - y;
      const weight = smooth(row / rows);
      let x = 0;
      let dest = px(shift(0) * (1 - weight) + body * weight);
      for (let i = 0; i <= 3; i++) {
        const end = i < 3 ? px(from[i]) : width;
        const dx = shift(Math.min(i, 2)) * (1 - weight) + body * weight;
        const right = i < 3 ? px(from[i] + dx) : width + px(dx);
        ctx.drawImage(image, x, y, end - x, h, dest, y + dy, right - dest, h);
        x = end;
        dest = right;
      }
    }
    const collar = px(380 + rows * 12);
    ctx.drawImage(image, 0, collar, width, height - collar, px(body), collar + dy, width, height - collar);
  }

  function paint(at) {
    if (!cache[0] || at === drawn) return;
    let i = Math.floor(at);
    let mix = at - i;
    if (!cache[i] || (mix && !cache[i + 1])) {
      // Never blank the portrait while the viewer scrolls ahead of the network.
      i = cache.reduce((best, _, n) => Math.abs(n - at) < Math.abs(best - at) ? n : best, 0);
      mix = 0;
    }
    drawn = i + mix;
    frame.hidden = drawn === 0;
    if (!drawn) return;
    if (!mix) {
      ctx.drawImage(cache[i], 0, 0, width, height);
      return;
    }
    // Shifting the two frames can leave edge pixels from the previous scroll position.
    ctx.clearRect(0, 0, width, height);
    align(cache[i], marks[i], marks[i + 1], mix);
    ctx.globalAlpha = mix;
    align(cache[i + 1], marks[i + 1], marks[i], 1 - mix);
    ctx.globalAlpha = 1;
  }

  function compose(t) {
    const exit = smooth((t - .24) / .13);
    const enter = smooth((t - .35) / .14);
    const pan = smooth((t - .28) / .55);
    film.style.setProperty('--pan', pan);
    intro.style.transform = 'translateY(' + (-exit * 16) + '%)';
    intro.style.opacity = 1 - exit;
    actions.inert = exit > .85;
    bio.style.transform = enabled ? 'translateY(' + ((1 - enter) * 17) + '%)' : '';
    bio.style.opacity = enabled ? enter : '';
  }

  function render(now) {
    scheduled = false;
    if (measure) {
      measure = false;
      const section = hero.getBoundingClientRect();
      const shot = scene.getBoundingClientRect();
      const distance = section.height - shot.height;
      const offset = shot.top - section.top;
      offscreen = section.bottom <= 0 || section.top >= innerHeight;
      target = enabled && distance > 0 ? clamp(offset / distance) * last : 0;
    }

    // Smooth wheel steps without changing native scroll. Use elapsed time so
    // touchscreens and higher refresh rates travel at the same speed.
    const delta = target - position;
    const elapsed = lastTime ? now - lastTime : 16;
    const snap = !enabled || offscreen || Math.abs(delta) < .008;
    position = snap ? target : position + delta * (1 - Math.exp(-elapsed / 65));
    lastTime = position === target ? 0 : now;
    if (delta || drawn < 0) compose(position / last);
    paint(position);
    if (position !== target) schedule();
  }

  function schedule() {
    if (!scheduled) requestAnimationFrame(render);
    scheduled = true;
  }
  function refresh() {
    measure = true;
    schedule();
  }
  function configure() {
    // The local preview is explicitly for reviewing the scroll effect. A
    // hosted copy respects visitors' reduced-motion preferences by default.
    enabled = fits && (localPreview || !still.matches) && (!poster.complete || poster.naturalWidth > 0);
    // Without animation the biography stays in normal reading order below the portrait.
    const parent = enabled ? intro.parentElement : hero;
    if (bio.parentElement !== parent) parent.append(bio);
    document.documentElement.classList.toggle('scrub', enabled);
    drawn = -1;
    refresh();
    load();
  }
  function ready() {
    if (!poster.naturalWidth) {
      configure();
      return;
    }
    store(0, poster);
    refresh();
    load();
  }

  // When enlarged type exceeds the available space, let both text blocks
  // scroll normally so the pinned header cannot obscure the second one.
  function checkSize() {
    const hasSpace = scene.offsetHeight <= innerHeight * 1.14;
    if (enabled === undefined || fits !== hasSpace) {
      fits = hasSpace;
      configure();
    } else refresh();
  }

  checkSize();
  if (poster.complete) ready();
  else {
    poster.addEventListener('load', ready, {once: true});
    poster.addEventListener('error', ready, {once: true});
  }
  addEventListener('scroll', refresh, {passive: true});
  addEventListener('resize', checkSize);
  mobile.addEventListener('change', configure);
  still.addEventListener('change', configure);
  new ResizeObserver(([entry]) => {
    scene.style.setProperty('--scene-height', entry.contentRect.height + 'px');
    checkSize();
  }).observe(scene);
})();
