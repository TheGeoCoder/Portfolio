// Decorative illustrations only. No measured data is plotted here.
(() => {
  const ink = '#21241f';
  const paper = '#f3f1e6';
  const orange = '#ff5b26';
  const { sin, cos, exp } = Math;
  let seed = 407;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const series = (count, fn) => Array.from({length: count}, (_, i) => fn(i)).join('');
  const point = (x, y) => x.toFixed(1) + ',' + y.toFixed(1) + ' ';
  const path = (d, stroke, width = 1, fill = 'none') =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const rect = (x, y, w, h, fill) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  const circle = (x, y, r, fill, stroke = 'none') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const grid = (color, step = 30) => '<g opacity=".2">' +
    path(series(600 / step, i => 'M' + (i * step) + ' 0v320') +
      series(320 / step, i => 'M0 ' + (i * step) + 'h600'), color, .65) + '</g>';

  // An exploded stack of rock layers with a contour map on the top surface.
  function layers() {
    const surface = 'M102 100 272 22 498 93 328 171Z';
    let fig = grid('#88877b', 32) +
      '<defs><clipPath id="strata-map">' + path(surface, 'none', 0, paper) + '</clipPath>' +
      '<pattern id="strata-hatch" width="5" height="5" patternUnits="userSpaceOnUse">' +
      path('M0 5 5 0', ink, .8) + '</pattern></defs>';
    fig += path('M32 32h20m-10 -10v20M548 288h20m-10 -10v20', ink);
    fig += '<g stroke-dasharray="3 4">' + path('M102 72v163M328 155v156M498 69v160', ink, .9) + '</g>';
    const faces = [paper, orange, '#b2b09e', paper];
    for (let i = 3; i >= 0; i--) {
      fig += '<g transform="translate(0 ' + i * 36 + ')" stroke-linejoin="round">';
      fig += path(surface, ink, 1.8, i ? faces[i] : paper);
      fig += path('M102 100 328 171v17L102 117Z', ink, 1.8, faces[i]);
      fig += path('M328 171 498 93v17L328 188Z', ink, 1.8, i === 1 ? '#bd421e' : ink);
      if (i === 2) fig += path('M102 100 328 171v17L102 117Z', ink, 1, 'url(#strata-hatch)');
      if (i === 3) fig += path('M102 106 328 177M102 111 328 182', ink, 1);
      fig += '</g>';
    }
    fig += '<g clip-path="url(#strata-map)">';
    for (let i = 24; i > 0; i--) {
      const line = 'M' + series(101, j => {
        const a = j * Math.PI / 50;
        const r = i * (8 + 1.4 * cos(3*a) + .65 * sin(7*a + i/8));
        return point(318 + r * cos(a) - r * .45 * sin(a), 91 + r * .44 * sin(a) + r * .1 * cos(a));
      }) + 'Z';
      fig += path(line, ink, i % 5 ? .9 : 1.65, i === 7 ? orange : 'none');
    }
    fig += '</g>' + path(surface, ink, 1.8);
    fig += circle(318, 91, 5, ink) + path('M318 91 400 35H535m0 -5v10', ink, 1.35);
    return fig;
  }

  function terrain() {
    const ridge = (x, y) => {
      const peak = (cx, cy, radius) => exp(-((x-cx)**2 + (y-cy)**2) / radius);
      return 132 * peak(.54, .39, .034) + 75 * peak(.29, .54, .025) +
        82 * peak(.75, .57, .024) + 40 * peak(.39, .77, .023) +
        6 * sin(30*x + 9*y) * cos(21*y) + 5 * sin(48*x + sin(y*25)) + 2 * sin(92*y + x*60);
    };
    const coords = (x, y) => point(64 + x * 389 + y * 88, 151 - 41*x + y*130 - ridge(x,y));
    let fig = grid('#777769', 40);
    fig += '<g transform="translate(-6 6)">';
    for (let row = 0; row < 58; row++) {
      const y = row / 58;
      const d = 'M' + series(131, i => coords(i / 130, y)) + 'L' +
        series(131, i => coords(1-i / 130, y + 1 / 58)) + 'Z';
      fig += path(d, ink, .9, row > 26 && row < 38 ? orange : paper);
    }
    fig += '<g opacity=".35">' + series(48, i => path('M' + series(59, j => coords(i/47,j/58)), ink, .6)) + '</g>';
    fig += '</g>';
    fig += path('M35 36h20m-10 -10v20M545 283h20m-10 -10v20', ink);
    fig += path('M309 127V32H458', ink, 1) + circle(309,127,12,'none',ink) + circle(309,127,5,ink);
    fig += path('M458 27v10', ink);
    return fig;
  }

  function logs() {
    let fig = grid(paper, 20);
    const centers = [90, 241, 499];
    for (const [i,cx] of centers.entries()) {
      let drift = 0;
      const trace = (phase, color, width) => {
        const d = 'M' + series(321, y => {
          drift = .82 * drift + (random() - .5) * 16;
          const x = cx + 22 * sin(y/23 + phase) + 14 * cos(y/7 + i) + 7 * sin(y/3 + phase) + drift;
          return point(x, y);
        });
        return path(d, color, width);
      };
      fig += trace(2*i, paper, 1.9) + trace(2*i + 2.8, i === 1 ? '#b9c2ad' : orange, 1.8);
    }
    fig += path('M165 0v320M315 0v320M422 0v320', paper, .7);
    let y = 0;
    while (y < 320) {
      const height = 6 + Math.floor(random() * 39);
      const color = [paper, '#838a78', orange, '#b5b5a4'][Math.floor(random()*4)];
      fig += rect(331, y, 75, height - 2, color);
      if (height > 23) {
        fig += series(Math.floor(height / 6), i => path('M331 ' + (y + 2 + i*6) + 'h75', ink, .8));
      }
      y += height;
    }
    fig += series(33, i => path('M580 ' + i*10 + 'h' + (i%5 ? 6 : 14), paper, .9));
    fig += '<g stroke-dasharray="6 6">' + path('M0 182H600', orange, 1.5) + '</g>';
    return fig;
  }

  function mountains() {
    let fig = rect(0, 0, 600, 320, '#e3dfd1') + circle(404, 120, 80, orange);
    // Subdivide each skyline into progressively smaller ridges.
    function ridge(points, color, relief, hatch) {
      const vertices = [];
      function split([x1,y1], [x2,y2]) {
        if (x2-x1 < 2) { vertices.push([x1,y1]); return; }
        const mid = [(x1+x2)/2, (y1+y2)/2 + (random()-.5)*relief*(x2-x1)**.72];
        split([x1,y1], mid);
        split(mid, [x2,y2]);
      }
      for (let n = 1; n < points.length; n++) split(points[n-1], points[n]);
      vertices.push(points.at(-1));
      fig += path('M' + vertices.map(p => point(...p)).join('') + 'L603 330H-3Z', ink, .7, color);
      if (!hatch) return;
      let strokes = '';
      for (const [x,y] of vertices) {
        const length = 6 + random() * 75;
        const dir = x < 290 ? -.8 : .85;
        strokes += 'M' + point(x,y+2) + 'l' + point(length * dir * (.75 + random() * .25),length);
      }
      fig += path(strokes, hatch, .76);
    }
    ridge([[-3,130],[50,138],[149,72],[184,115],[256,95],[378,168],[488,91],[603,148]], '#aaa99b', 1.2);
    ridge([[-3,212],[116,108],[156,153],[215,110],[238,108],[290,40],[315,72],[343,113],[370,100],[475,187],[603,140]], paper, .95, '#646258');
    ridge([[-3,210],[97,168],[136,201],[185,166],[227,172],[259,105],[286,77],[290,40],[315,93],[367,138],[408,172],[442,157],[486,200],[603,138]], '#55574e', 1.35, ink);
    ridge([[-3,151],[124,199],[228,193],[315,250],[390,222],[518,193],[603,150]], '#353831', .7);
    ridge([[-3,227],[123,262],[204,271],[364,259],[436,222],[484,241],[603,207]], ink, .6);
    return fig;
  }

  function strata() {
    let fig = rect(0, 0, 600, 320, '#e3dfd1');
    const colors = [paper, '#888b79', '#c5c2ad', ink, '#ada892', paper, orange, '#d4d1bf', '#717765', ink, paper, '#b1ad98'];
    for (let i = 0; i < 25; i++) {
      const line = (offset) => 'M' + series(202, k => {
        const x = k * 3;
        const t = i + offset;
        const y = -140 + t*28 + 65 * cos(x/75+t*.17) + 28 * sin(x/39 + t*.16) + 6*sin(x/11+t*.5);
        return point(x,y);
      });
      fig += path(line(0) + 'V600H0Z', ink, 1.7, colors[i%colors.length]);
      if (i%4 === 1) fig += series(6, j => path(line((j+1)/7),ink,.95));
      if (i%4 === 2) fig += '<g stroke-dasharray="1.5 5">' +
        series(5, j => path(line((j+1)/6), ink, 1.4)) + '</g>';
    }
    return fig;
  }

  // A single thin section viewed under plane and crossed polarizers.
  function minerals() {
    const grains = [
      'M-125 -125H-44L-29 -83 -56 -36 -103 -23 -125 -54Z',
      'M-44 -125H34L55 -89 21 -51 -29 -83Z',
      'M34 -125H125V-73L85 -49 55 -89Z',
      'M-125 -54L-103 -23 -93 27 -125 61Z',
      'M-103 -23L-56 -36 -35 -6 -60 47 -93 27Z',
      'M-56 -36L-29 -83 21 -51 24 -24 -35 -6Z',
      'M21 -51L55 -89 85 -49 74 -15 24 -24Z',
      'M85 -49L125 -73V20L105 35 74 -15Z',
      'M-35 -6L24 -24 74 -15 49 29 8 63 -44 39Z',
      'M74 -15L105 35 81 76 49 29Z',
      'M105 35L125 20V125H94L81 76Z',
      'M49 29L81 76 94 125H30L8 63Z',
      'M-44 39L8 63 30 125H-44L-61 83Z',
      'M-125 61L-93 27 -60 47 -61 83 -44 125H-125Z',
      'M-60 47L-35 -6 -44 39 -61 83Z'
    ];
    const plane = [paper, '#ccc9b4', '#dad9cc', '#90866a', '#dec8a3', '#eeeade', '#b18a5b',
      paper, '#f6f3e8', '#dddccc', '#cec7b0', '#c2ae88', '#e6e1ce', '#dbdbcb', ink];
    const crossed = ['#8a8b83', '#454942', paper, '#737775', '#d9944a', '#b4b5a8', orange,
      '#989b90', 'url(#pv-twins)', '#3c413d', '#d1b382', '#757f7e', paper, '#303533', ink];
    let fig = grid('#88877b', 32) + '<defs><clipPath id="pv-field">' +
      circle(0, 0, 108, paper) + '</clipPath>' +
      '<pattern id="pv-twins" width="17" height="17" patternUnits="userSpaceOnUse" patternTransform="rotate(37)">' +
      rect(0, 0, 17, 17, '#c1c6bf') + rect(0, 0, 9, 17, '#565c5b') +
      rect(11, 0, 1, 17, paper) + '</pattern></defs>';
    [plane, crossed].forEach((palette, i) => {
      fig += '<g transform="translate(' + (163 + 274*i) + ' 143)">' +
        circle(0, 0, 114, paper, ink) + '<g clip-path="url(#pv-field)">' +
        circle(0, 0, 108, ink) + grains.map((d,j) => path(d, ink, 1.6, palette[j])).join('') +
        '<g opacity=".58">' + path('M-102 -20L-76 -8 -87 8 -58 24M-28 -81L-4 -58 -8 -47 14 -32M-41 40L-15 78 -24 90 2 114M36 -45L58 -62M40 -41L61 -58M45 -37L66 -54', ink, 1.2) + '</g>' +
        path('M-108 0H-82M108 0H82M0 -108V-82M0 108V82', ink, 1.4) +
        '</g><text x="0" y="148" text-anchor="middle" font-family="monospace" font-size="15" letter-spacing="3" fill="' +
        ink + '">' + (i ? 'XPL' : 'PPL') + '</text></g>';
    });
    return fig + path('M290 143h20m-10 -10v20', orange, 2);
  }

  const figures = { layers, minerals, terrain, logs, mountains, strata };
  for (const svg of document.querySelectorAll('[data-figure]')) {
    svg.innerHTML = figures[svg.dataset.figure]();
  }
})();
