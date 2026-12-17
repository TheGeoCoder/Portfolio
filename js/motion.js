// Native scrolling also drives the studies, globe and academic timeline.
(() => {
  const root = document.documentElement;
  let reduced;
  const large = matchMedia('(min-width: 761px) and (min-height: 560px)');
  const layout = document.querySelector('.work-layout');
  const plates = layout.querySelector('.plates');
  const studies = Array.from(layout.querySelectorAll('article'));
  const images = studies.map(article => article.querySelector('.figure'));
  const timeline = document.querySelector('.timeline');
  const dates = [...timeline.querySelectorAll('.mono')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const skills = document.querySelector('#expertise');
  const globe = skills.querySelector('canvas');
  const ctx = globe.getContext('2d');
  const entries = Array.from(document.querySelectorAll('[data-reveal]'));
  const clamp = x => Math.max(0, Math.min(1, x));
  let pinned = false;
  let busy = false;
  let lastAngle;
  let ink, orange;

  // Move each existing SVG into the shared viewer only when there is enough
  // space. On phones the illustration stays inline with its study.
  function configure() {
    reduced = !root.classList.contains('scrub');
    pinned = large.matches && !reduced;
    layout.classList.toggle('pinned', pinned);
    images.forEach((figure, i) => {
      if (pinned) plates.append(figure);
      else studies[i].prepend(figure);
      figure.style.clipPath = '';
      figure.querySelector('svg').style.transform = '';
    });
    for (const el of entries) {
      el.style.opacity = '';
      el.style.translate = '';
    }
    schedule();
  }

  function showStudy() {
    const box = layout.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const plate = plates.getBoundingClientRect();
    const center = plate.top + plate.height / 2;
    const band = plate.height * .75;
    for (let i = 1; i < studies.length; i++) {
      const distance = center - studies[i].getBoundingClientRect().top;
      const t = clamp(.5 + distance / band);
      images[i].style.clipPath = 'inset(' + (100 * (1 - t)) + '% 0 0)';
      images[i].querySelector('svg').style.transform = 'scale(' + (1.12 - .12 * t) + ')';
    }
  }

  // Project meridians and undulating strata from a rotating sphere.
  function drawGlobe() {
    if (!ctx) return;
    const box = skills.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0) return;
    const progress = reduced ? .5 : clamp((innerHeight - box.top) / (innerHeight + box.height));
    const angle = Math.round(progress * 750) / 100;
    if (lastAngle === angle) return;
    lastAngle = angle;
    const {sin, cos, PI} = Math;
    const r = 220;
    ctx.clearRect(0,0,640,580);
    ctx.save();
    ctx.translate(320,290);
    ctx.rotate(-.31);

    function stroke(color, alpha, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.stroke();
    }
    function line(coords, color, alpha, width) {
      ctx.beginPath();
      let connected = false;
      for (let i=0; i<=130; i++) {
        const [lon,lat] = coords(i/130);
        const x = sin(lon + angle) * cos(lat);
        const y = sin(lat);
        const z = cos(lon + angle) * cos(lat);
        const front = z*.966 + y*.259 >= 0;
        if (front) {
          const Y = r * (y*.966 - z*.259);
          if (connected) ctx.lineTo(r*x, Y);
          else ctx.moveTo(r*x, Y);
        }
        connected = front;
      }
      stroke(color,alpha,width);
    }

    ctx.beginPath();
    ctx.arc(0,0,r,0,2*PI);
    stroke(ink,.67,1.8);
    for (let i=0; i<24; i++) line(t=>[i*PI/12, (t-.5)*PI], ink,.27,1.2);
    for (let i=-28; i<=28; i++) {
      const latitude = i*PI/58;
      line(t=>{
        const lon = t*PI*2;
        const fold = sin(lon*3 + latitude*3.5)*.16 + sin(lon*6 - latitude*4)*.046;
        return [lon, latitude + fold*cos(latitude)*.85];
      }, Math.abs(i)<4 ? orange : ink, Math.abs(i)<4 ? .97 : .63, Math.abs(i)<4 ? 3.3 : 1.25);
    }
    ctx.beginPath();
    ctx.ellipse(0,0,312,77,0,0,PI*2);
    stroke(ink,.68,1.45);
    ctx.globalAlpha = 1;
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.arc(312*cos(angle),77*sin(angle),8,0,2*PI);
    ctx.fill();
    ctx.restore();
  }

  function palette() {
    const style = getComputedStyle(root);
    ink = style.getPropertyValue('--ink').trim();
    orange = style.getPropertyValue('--accent-ink').trim();
    lastAngle = undefined;
    schedule();
  }

  function lightTimeline() {
    const box = timeline.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0) return;

    // Follow the actual date centers, including when badges wrap on small screens.
    const stops = dates.map(date => {
      const {top, height} = date.getBoundingClientRect();
      return top + height / 2;
    });
    const end = stops[stops.length - 1];
    const cursor = still.matches ? end : Math.min(innerHeight * .62, end);
    const progress = Math.max(0, cursor - stops[0]);
    timeline.style.setProperty('--progress', progress + 'px');
    stops.forEach((stop, i) => timeline.children[i].classList.toggle('reached', stop <= cursor));
  }

  function render() {
    busy = false;
    if (pinned) showStudy();
    drawGlobe();
    lightTimeline();
    if (reduced) return;

    for (const el of entries) {
      // Account for our own previous movement so reversing scroll retraces it.
      const top = el.getBoundingClientRect().top - (parseFloat(el.style.translate.split(' ')[1]) || 0);
      const t = clamp((innerHeight - top) / Math.min(innerHeight * .25, 175));
      const rest = (1 - t) ** 2;
      el.style.translate = '0 ' + (rest * 40) + 'px';
      el.style.opacity = 1 - rest * .72;
    }
  }

  function schedule() {
    if (!busy) requestAnimationFrame(render);
    busy = true;
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  still.addEventListener('change', schedule);
  new ResizeObserver(schedule).observe(document.body);
  new MutationObserver(palette).observe(root, { attributes:true, attributeFilter:['data-theme'] });
  new MutationObserver(configure).observe(root, {attributes:true, attributeFilter:['class']});
  large.addEventListener('change', configure);
  palette();
  configure();
})();
