(() => {
  const root = document.documentElement;
  const theme = document.querySelector('.theme');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(mode) {
    root.dataset.theme = mode;
    theme.setAttribute('aria-checked', String(mode === 'night'));
    theme.title = mode === 'night' ? 'Switch to day mode' : 'Switch to night mode';
    themeColor.content = getComputedStyle(root).getPropertyValue('--paper').trim();
  }

  applyTheme(root.dataset.theme);
  theme.hidden = false;
  theme.addEventListener('click', () => {
    preference = root.dataset.theme === 'night' ? 'day' : 'night';
    applyTheme(preference);
    try { localStorage.setItem('geocoder-theme', preference); } catch {}
  });


  // Local previews start animated. Visitors can override their system preference
  // for this site without changing motion settings in the rest of the browser.
  const motion = document.querySelector('.motion');
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const preview = location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  let savedMotion;
  try { savedMotion = localStorage.getItem('geocoder-motion'); } catch {}

  function applyMotion() {
    const full = savedMotion ? savedMotion === 'full' : preview || !systemMotion.matches;
    root.dataset.motion = full ? 'full' : 'reduced';
    motion.setAttribute('aria-checked', String(full));
    motion.title = full ? 'Turn off scroll animations' : 'Turn on scroll animations';
  }

  applyMotion();
  motion.hidden = false;
  motion.addEventListener('click', () => {
    savedMotion = root.dataset.motion === 'full' ? 'reduced' : 'full';
    applyMotion();
    try { localStorage.setItem('geocoder-motion', savedMotion); } catch {}
  });
  systemMotion.addEventListener('change', applyMotion);

  const menu = document.querySelector('.menu');
  const nav = document.getElementById('primary');
  const header = document.querySelector('.site-header');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(a => document.querySelector(a.hash));
  let current = links[0];

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }

  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open) links[0].focus({ preventScroll: true });
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && !motion.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && e.target !== menu) setMenu(false);
  });
  new ResizeObserver(() => {
    // Keep the same accessible switch in the menu on narrow screens.
    if (menu.offsetWidth && !nav.contains(motion)) nav.append(motion);
    if (!menu.offsetWidth && nav.contains(motion)) theme.before(motion);
    if (!menu.offsetWidth && nav.classList.contains('open')) setMenu(false);
  }).observe(menu);

  function updateNavigation() {
    header.classList.toggle('scrolled', scrollY > 20);
    const end = root.scrollHeight - innerHeight;
    const threshold = Math.max(header.offsetHeight + 8, innerHeight * .35);
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= threshold) index = i;
    });
    if (end - scrollY <= 2) index = links.length - 1;
    if (links[index] !== current) {
      current.removeAttribute('aria-current');
      current = links[index];
      current.setAttribute('aria-current', 'location');
    }
  }

  addEventListener('scroll', updateNavigation, { passive: true });
  addEventListener('resize', updateNavigation);
  new ResizeObserver(updateNavigation).observe(document.body);
  updateNavigation();

  const time = document.getElementById('local-time');
  const kerala = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true
  });
  function showTime() {
    const now = new Date();
    time.dateTime = now.toISOString();
    time.textContent = kerala.format(now) + ' IST';
    time.hidden = false;
    setTimeout(showTime, 60000 - now.getTime() % 60000);
  }
  showTime();

  const email = document.getElementById('email');
  const copy = document.getElementById('copy-email');
  const feedback = document.querySelector('.copy-feedback');
  let timeout;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email.textContent);
      feedback.textContent = 'Email address copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      feedback.textContent = 'Address selected. Use Copy to save it.';
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => { feedback.textContent = ''; }, 3500);
  });

  const form = document.getElementById('contact-form');
  const message = form.elements.message;
  form.hidden = false;
  message.addEventListener('input', () => message.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!message.value.trim()) {
      message.setCustomValidity('Please write a message.');
      message.reportValidity();
      return;
    }
    const name = form.elements.sender.value.trim();
    const subject = encodeURIComponent('Portfolio inquiry from ' + name);
    const body = encodeURIComponent(message.value.trim() + '\n\n' + name + '\n' + form.elements.email.value.trim());
    form.querySelector('[role=status]').textContent = 'If a draft doesn’t open, use the email address on this page.';
    location.href = email.href + '?subject=' + subject + '&body=' + body;
  });
})();
