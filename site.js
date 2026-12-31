// Jake's magazine
(() => {
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement;
  const calm = () => root.classList.contains('calm'), store = (k, v) => { try { return v === undefined ? localStorage[k] : (localStorage[k] = v); } catch { return undefined; } };

  // Day and night, spreading out from the button
    let spreading = null;
    function themeSpread(e, change) {
      if (!document.startViewTransition || calm()) return change();
      if (spreading) spreading.skipTransition();
      const r = e.currentTarget.getBoundingClientRect(), root = document.documentElement;
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      root.style.setProperty('--ts-x', x + 'px');
      root.style.setProperty('--ts-y', y + 'px');
      root.style.setProperty('--ts-max', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 160 + 'px');
      root.classList.add('theme-spread');
      const v = spreading = document.startViewTransition(() => { change(); return new Promise(ok => setTimeout(ok, 0)); });
      v.ready.catch(() => {});
      v.finished.catch(() => {}).then(() => { if (spreading === v) { spreading = null; root.classList.remove('theme-spread'); } });
    }
  const theme = $('#theme'), face = () => { const night = root.classList.contains('night'); theme.textContent = night ? 'Day' : 'Night'; $('meta[name=theme-color]').content = night ? '#23243f' : '#e6e8e5'; };
  if (store('look') === 'night') root.classList.add('night');
  theme.addEventListener('click', e => themeSpread(e, () => { store('look', root.classList.toggle('night') ? 'night' : 'day'); face(); queue(); }));
  if (store('motion') === 'off') root.classList.add('calm'); // moving by default on every device; the footer switch turns it off
  const sw = $('#motion'), label = () => { sw.textContent = 'Animations: ' + (calm() ? 'off' : 'on'); };
  sw.addEventListener('click', () => { store('motion', root.classList.toggle('calm') ? 'off' : 'on'); label(); });
  face(); label(); $('#copyear').textContent = new Date().getFullYear();

  const rot = $('[data-rotate]'), words = rot.dataset.rotate.split('|'); let n = 0;
  setInterval(() => { if (document.hidden || calm() || turned) return; rot.className = 'is-out'; setTimeout(() => { n = (n + 1) % words.length; rot.textContent = words[n]; rot.className = 'is-in'; }, calm() ? 0 : 350); }, 2600);

  const boxes = $$('[data-lightup]').map(box => ({ box, lit: [...box.querySelectorAll('p')].flatMap(p => { const w = p.textContent.trim().split(/\s+/).map(t => Object.assign(document.createElement('span'), { className: 'lit-word', textContent: t })); p.replaceChildren(...w.flatMap((el, i) => i ? [' ', el] : [el])); return w; }) }));
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting || e.boundingClientRect.top < 0)), { rootMargin: '0px 0px -38% 0px' });
  $$('.chapters li').forEach(li => io.observe(li));

  // One case open at a time, and never an empty table on computers
  const cases = $$('.deal-list details');
  cases.forEach(d => { d.firstElementChild.addEventListener('click', e => { if (d.open && matchMedia('(min-width:900px)').matches) e.preventDefault(); }); });

  $('#issue').textContent = new Date().toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });
  const cover = $('.cover'), page = $('.page'), sun = $('.sunrise'), fin = $('.fin'), bar = $('.topbar'), pill = $('.dock i'), items = $$('.dock a').map(a => [a, $(a.hash)]);
  const part = (q, from, to) => Math.min(1, Math.max(0, (q - from) / (to - from)));
  let queued = false, turned = 0;

  // The turning page. It follows the scroll softly and bends like paper: the free edge lifts first and a wave runs through it
  const stage = $('.cover-stage'), sheet = Object.assign(document.createElement('div'), { className: 'sheet', inert: true }), noir = $('.noir');
  let strips = [], at = 0, last = 0, moving = 0, size = '', eye = [0, 0];
  const same = () => ['.red', '[data-rotate]', '.side button'].forEach(q => { const now = page.querySelector(q); sheet.querySelectorAll(q).forEach(el => { el.style.cssText = now.style.cssText; if (q !== '.red') el.textContent = now.textContent; }); });
  const lean = 13 * Math.PI / 180; // the folds run slightly diagonal, so the bottom corner lifts first
  const cutUp = () => {
    const W = stage.clientWidth, H = stage.clientHeight; if (size === W + 'x' + H) return; size = W + 'x' + H;
    const n = W < 768 ? 16 : 28, long = W * Math.cos(lean) + H * Math.sin(lean), tall = W * Math.sin(lean) + H * Math.cos(lean);
    const copy = page.cloneNode(true); copy.classList.remove('gone'); copy.inert = false; copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    sheet.style.cssText = `width:${long}px;height:${tall}px;left:${(W - long) / 2}px;top:${(H - tall) / 2}px;transform:rotate(${lean}rad)`;
    strips = Array.from({ length: n }, (_, i) => {
      const x = Math.round(long * i / n), w = Math.round(long * (i + 1) / n) - x, el = document.createElement('div'); el.className = 'strip'; el.style.width = w + 'px';
      const at = `left:${(long - W) / 2 - x}px;top:${(tall - H) / 2}px;width:${W}px;height:${H}px;transform:rotate(${-lean}rad)`;
      const pg = copy.cloneNode(true), tint = document.createElement('i'); pg.style.cssText = tint.style.cssText = at; el.append(pg, tint);
      return { el, x, w, tint };
    });
    sheet.replaceChildren(...strips.map(s => s.el)); eye = [long / 2, parseFloat(getComputedStyle(sheet).perspective)];
  };
  const bend = p => {
    const soft = t => t * t * (3 - 2 * t), n = strips.length, wave = Math.sin(Math.PI * p);
    const angle = s => ((112 + 48 * s) * soft(Math.min(1, Math.max(0, p * 1.75 - (1 - s) * .75))) + 27 * wave * Math.sin(Math.PI * 2 * (s * 1.05 - p * 1.25)) * s) * Math.PI / 180;
    const front = d => Math.min(.62, Math.max(0, .5 * (1 - Math.cos(d)) + .22 * Math.sin(d))).toFixed(3), back = d => (.05 + .42 * Math.abs(Math.sin(d))).toFixed(3);
    const shade = (f, d, e, s) => `linear-gradient(${90 + lean * 180 / Math.PI}deg,rgba(0,0,0,${f(d)}) ${s.x}px,rgba(0,0,0,${f(e)}) ${s.x + s.w}px)`;
    let x = 0, y = 0; // each strip starts exactly where the one before it ends
    strips.forEach((s, i) => {
      const d = angle(i / n), e = angle((i + 1) / n), mid = (d + e) / 2;
      const over = Math.cos(mid) * (eye[1] - y) < Math.sin(mid) * (eye[0] - x); // from where the viewer sits, is this the back of the paper?
      s.el.style.transform = `translate3d(${x.toFixed(2)}px,0,${y.toFixed(2)}px) rotateY(${-mid}rad)`; x += s.w * Math.cos(mid); y += s.w * Math.sin(mid);
      s.el.classList.toggle('over', over); s.tint.style.backgroundImage = shade(over ? back : front, d, e, s);
    });
  };
  const turn = now => {
    const before = at; at += (turned - at) * (calm() ? 1 : 1 - Math.exp(-Math.min(50, now - last) / 110)); last = now;
    if (Math.abs(turned - at) < .0008) at = turned;
    const busy = at > 0 && at < 1 && !calm();
    if (busy && !stage.classList.contains('turning')) { cutUp(); same(); }
    if (busy) bend(at);
    stage.classList.toggle('turning', busy); cover.style.setProperty('--p', at.toFixed(4)); page.classList.toggle('gone', at === 1); bar.classList.toggle('solid', at === 1 && sun.getBoundingClientRect().top > 32);
    moving = at === turned ? 0 : requestAnimationFrame(turn); if (!at && before) wake();
  };
  const glide = () => { if (!moving && at !== turned) { last = performance.now() - 16; moving = requestAnimationFrame(turn); } };
  const update = () => {
    queued = false;
    const vh = innerHeight, gone = -cover.getBoundingClientRect().top / vh; turned = part(gone, .03, 1.4);
    glide(); page.inert = turned > .5; $('.inside').inert = !page.inert;
    const rise = fin.getBoundingClientRect().top;
    boxes.forEach(({ box, lit }) => { const kind = box.dataset.lightup, on = Math.round(lit.length * (kind === 'rise' ? 1 - rise / (vh * .45) : part(gone, 1, 1.6))); lit.forEach((el, i) => el.classList.toggle('on', i < on)); });
    const s = sun.getBoundingClientRect(), pad = parseFloat(getComputedStyle(sun).paddingTop), q = part(-(s.top + pad) / (s.height - pad - vh), 0, 1);
    const beat = { a: part(q, .12, .4), k: part(q, .36, .56), b: part(q, .32, .7), c: part(q, .5, .76), d: part(q, .78, .92) };
    for (const k in beat) sun.style.setProperty('--' + k, beat[k].toFixed(3));
    $('.fin-copy').classList.toggle('fin-off', beat.a > .7); $('.fin-end').classList.toggle('fin-off', !beat.d);
    const nr = noir.getBoundingClientRect(); noir.style.setProperty('--n', part(-nr.top, -vh, nr.height).toFixed(3));
    let now = null; items.forEach(([a, sec]) => { if (sec.getBoundingClientRect().top <= vh * .4) now = a; });
    items.forEach(([a]) => a === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    pill.style.opacity = now ? 1 : 0; if (now) { pill.style.width = now.offsetWidth + 'px'; pill.style.transform = `translateX(${now.offsetLeft}px)`; }
    bar.classList.toggle('solid', at === 1 && s.top > 32); bar.classList.toggle('pale', beat.k > .5 || s.bottom < 32); bar.classList.toggle('dark', s.bottom < 32);
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); update();

  // The cover: black suit, with the red suit and hat showing wherever the cursor is
  const look = $('.look'), red = $('.red'), swap = $('#swap'), spot = { x: .5, y: .25, r: 0 }, aim = { x: .5, y: .25, r: 0 };
  let touched = 0, met = false, full = false, frame = 0;
  const place = e => { const b = look.getBoundingClientRect(), x = (e.clientX - b.x) / b.width, y = (e.clientY - b.y) / b.height; aim.on = x > -.12 && x < 1.12 && y > -.08 && y < 1; if (aim.on) { if (spot.r < .01) { spot.x = x; spot.y = y; } aim.x = x; aim.y = y; } };
  const paint = now => {
    frame = 0;
    const roam = !calm() && !full && !met && now - touched > 1500; // moves by itself until someone uses it
    if (roam) { aim.x = .5 + .2 * Math.sin(now / 1500); aim.y = .36 + .22 * Math.sin(now / 1130 + 1); }
    if (full) { aim.x = .5; aim.y = .35; } // centred, so the whole outfit and hat show
    aim.r = full ? 2.1 : roam || aim.on ? .27 : 0;
    const k = calm() ? 1 : .13; for (const q of ['x', 'y', 'r']) spot[q] += (aim[q] - spot[q]) * (q === 'r' ? k * (full ? .5 : .8) : k);
    if (!aim.r && spot.r < .01) spot.r = 0; red.style.visibility = spot.r ? '' : 'hidden'; // close completely, leaving no speck
    red.style.setProperty('--x', spot.x * 100 + '%'); red.style.setProperty('--y', spot.y * 100 + '%'); red.style.setProperty('--r', spot.r * look.offsetWidth + 'px');
    const still = Math.abs(aim.r - spot.r) < .002 && Math.abs(aim.x - spot.x) + Math.abs(aim.y - spot.y) < .001;
    if (!turned && !document.hidden && (roam || !still || !met && !calm())) wake();
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(paint); };
  page.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') met = true; else touched = performance.now(); place(e); wake(); }, { passive: true });
  page.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { touched = performance.now(); place(e); wake(); } }, { passive: true });
  page.addEventListener('pointerleave', () => { aim.on = false; wake(); });
  swap.addEventListener('click', () => { full = !full; swap.setAttribute('aria-pressed', full); swap.textContent = full ? 'Back to black' : 'See the red suit'; wake(); });
  stage.append(sheet); cutUp(); let settle; addEventListener('resize', () => { clearTimeout(settle); settle = setTimeout(cutUp, 200); });
  addEventListener('scroll', wake, { passive: true }); document.addEventListener('visibilitychange', wake); wake();

  // Booking and form (links live in config.js)
  const SITE = window.SITE || {}, mail = `<a href="mailto:londonjake.ilagan@gmail.com">Email me at londonjake.ilagan@gmail.com</a>`, embed = (u, t, more = '') => `<iframe src="${u}" title="${t}" ${more}></iframe>`, booking = $('#booking');
  $$('[data-form]').forEach(d => { d.innerHTML = SITE.form ? embed(SITE.form.split('?')[0] + '?embedded=true', 'Discovery form', 'loading="lazy"') : `<p class="wait">My form is almost ready. ${mail} and tell me what you need.</p>`; });
  let loads = 0; $('[data-form] iframe')?.addEventListener('load', () => { if (loads++) $('#s-form').scrollIntoView(); }); // after sending, show the thank-you at the top
  document.addEventListener('click', e => { if (!e.target.closest('[data-book]')) return;
    $('#bookBody').innerHTML = SITE.calendar ? `<p class="slow">My calendar can take a few seconds to open. Nothing showing? ${mail}.</p>` + embed(SITE.calendar.split('?')[0] + '?gv=true', 'Pick a time') : `<p class="wait">Online booking is almost ready. ${mail} and I'll send you a time.</p>`; booking.showModal(); });
  $('#bookX').addEventListener('click', () => booking.close()); booking.addEventListener('close', () => { $('#bookBody').innerHTML = ''; });

  // Tools stage
  {
      const stage = document.querySelector('[data-stage]'), star = stage.querySelector('.star');
      const tabs = [...document.querySelectorAll('#s-tools .show-tabs button')], all = [...stage.querySelectorAll('.tok')];
      const nameEl = document.querySelector('[data-star-name]'), posEl = document.querySelector('[data-star-pos]');
      let set = [], turn = 0, goal = 0, front = -1, raf = 0, seen = false, held = false, rest = 0, drag = null, moved = false;

      const draw = () => {
        const w = stage.clientWidth, n = set.length;
        if (!w) return;
        const rx = Math.min(w * .4, 430, Math.max(260, innerHeight * .47)), ry = rx * .3, size = w < 640 ? 58 : 78;
        stage.style.setProperty('--rx', rx + 'px');
        set.forEach((el, i) => {
          const a = (i - turn) / n * Math.PI * 2, depth = (Math.cos(a) + 1) / 2; // 1 = front
          el.style.transform = `translate(-50%,-100%) translate(${Math.sin(a) * rx}px,${Math.cos(a) * ry}px) scale(${.55 + depth * .6})`;
          el.style.zIndex = Math.round(depth * 20) + (depth > .5 ? 10 : 0);
          el.style.setProperty('--d', depth.toFixed(3));
          el.style.width = size + 'px';
        });
        const f = ((Math.round(goal) % n) + n) % n; // where it will stop, so tools passing by don't flash
        if (f !== front) {
          front = f;
          set.forEach((el, i) => el.classList.toggle('lit', i === f));
          const el = set[f];
          star.style.setProperty('--c', el.style.getPropertyValue('--c'));
          star.replaceChildren(el.firstElementChild.cloneNode(true));
          star.classList.remove('in'); void star.offsetWidth; star.classList.add('in');
          nameEl.textContent = el.dataset.name;
          posEl.textContent = `${tabs[+el.dataset.act].textContent} · ${f + 1} of ${n}`;
        }
      };
      const loop = () => {
        turn += (goal - turn) * (calm() ? 1 : .09);
        if (Math.abs(goal - turn) < .002) turn = goal;
        draw();
        raf = turn === goal ? 0 : requestAnimationFrame(loop);
      };
      const go = to => { goal = to; rest = Date.now(); if (!raf) raf = requestAnimationFrame(loop); };
      const show = act => {
        tabs.forEach((t, i) => t.setAttribute('aria-pressed', i === act));
        all.forEach(el => { el.hidden = +el.dataset.act !== act; });
        set = all.filter(el => !el.hidden); front = -1; goal = 0; turn = calm() ? 0 : -1.5; go(0);
      };

      tabs.forEach((t, i) => t.addEventListener('click', () => { show(i); t.parentNode.scrollTo({ left: t.offsetLeft - 60, behavior: 'smooth' }); }));
      document.querySelectorAll('[data-turn]').forEach(b => b.addEventListener('click', () => go(Math.round(goal) + +b.dataset.turn)));
      all.forEach(el => el.addEventListener('click', e => {
        if (moved && e.detail) return; // end of a drag; keyboard presses have detail 0
        const n = set.length; let step = (set.indexOf(el) - Math.round(goal)) % n;
        if (step > n / 2) step -= n; if (step < -n / 2) step += n;
        go(Math.round(goal) + step);
      }));
      stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, at: goal }; moved = false; });
      addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 6) moved = true;
        if (moved) go(drag.at - dx / (stage.clientWidth * .8) * set.length * .5);
      });
      const drop = () => { if (drag && moved) go(Math.round(goal)); drag = null; };
      addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
      stage.addEventListener('pointerenter', e => { held = e.pointerType === 'mouse'; });
      stage.addEventListener('pointerleave', () => { held = false; });
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 }).observe(stage);
      setInterval(() => { if (seen && !held && !drag && !document.hidden && !calm() && Date.now() - rest > 2600) go(Math.round(goal) + 1); }, 400);
      addEventListener('resize', draw);
      show(0);
  }
})();
