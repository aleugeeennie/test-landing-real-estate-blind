/* ============================================================
   BLIND FACTORY — interactions (shared)
   ============================================================ */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- scroll progress (top + side) + nav ---------- */
  const top = $('.sp-top span'), side = $('.sp-side span'), nav = $('.nav'), fab = $('.fab');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max * 100 : 0;
    if (top) top.style.width = p + '%';
    if (side) side.style.height = p + '%';
    if (nav) nav.classList.toggle('scrolled', scrollY > 24);
    if (fab) fab.classList.toggle('show', scrollY > innerHeight * 0.6);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- custom cursor ---------- */
  (() => {
    const dot = $('.cur-dot'), ring = $('.cur-ring');
    if (!dot || !ring || matchMedia('(pointer:coarse)').matches) return;
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px,${my}px,0) translate(-50%,-50%)`;
    });
    const tick = () => { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = `translate3d(${rx}px,${ry}px,0) translate(-50%,-50%)`; requestAnimationFrame(tick); };
    tick();
    const grow = 'a,button,.vp,.prod,.hcard,.rcard,.idx-row,.faq-q,.qz-opt,.hnav';
    const text = 'input,select,textarea';
    document.addEventListener('mouseover', e => {
      if (e.target.closest(text)) document.body.classList.add('cur-text');
      else if (e.target.closest(grow)) document.body.classList.add('cur-active');
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest(text)) document.body.classList.remove('cur-text');
      if (e.target.closest(grow)) document.body.classList.remove('cur-active');
    });
  })();

  /* ---------- mobile menu ---------- */
  const burger = $('.burger'), menu = $('.menu');
  if (burger && menu) {
    burger.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', String(open));
    });
    $$('a', menu).forEach(a => a.addEventListener('click', () => {
      document.body.classList.remove('menu-open');
      burger.setAttribute('aria-expanded', 'false');
    }));
  }

  /* ---------- smooth anchors ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (!id || id === '#') return;
    const t = $(id); if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }));

  /* ---------- reveal + typewriter-once ---------- */
  const typeOnce = el => {
    if (!el || el.dataset.typed === '1' || reduce) return;
    const text = el.dataset.tw || el.textContent.trim();
    el.dataset.typed = '1'; el.textContent = '';
    let i = 0; const caret = document.createElement('span'); caret.className = 'tw-caret'; caret.textContent = '\u00A0';
    el.append(caret);
    const t = setInterval(() => {
      if (i < text.length) caret.insertAdjacentText('beforebegin', text[i++]);
      else { clearInterval(t); setTimeout(() => caret.remove(), 700); }
    }, 16);
  };
  const rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in'); io.unobserve(e.target);
        const tw = e.target.matches('[data-tw]') ? e.target : e.target.querySelector('[data-tw]');
        if (tw) typeOnce(tw);
      }
    }), { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(el => io.observe(el));
  } else rvs.forEach(el => el.classList.add('in'));

  /* ---------- counters ---------- */
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count || 0, suf = el.dataset.suffix || '', pre = el.dataset.prefix || '';
    let done = false;
    const run = () => {
      if (done) return; done = true;
      const start = performance.now(), dur = 1200;
      const step = now => {
        const p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = pre + Math.round(end * e).toLocaleString('es-MX') + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(x => x.isIntersecting && run()), { threshold: .5 }).observe(el);
    else run();
  });

  /* ---------- parallax images ---------- */
  if (!reduce) {
    const items = $$('[data-px]');
    let ticking = false;
    const update = () => {
      const vh = innerHeight;
      items.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -160 || r.top > vh + 160) return;
        const sp = parseFloat(el.dataset.px || '.06');
        const off = (r.top + r.height / 2 - vh / 2) * -sp;
        const img = el.querySelector('img') || el;
        img.style.transform = `translate3d(0,${off.toFixed(2)}px,0) scale(1.07)`;
      });
      ticking = false;
    };
    const req = () => { if (!ticking) { requestAnimationFrame(update); ticking = true; } };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); update();
  }

  /* ---------- hero carousel (editorial) ---------- */
  (() => {
    const slides = $$('.hslide'), titles = $$('[data-htitle]'), thumbs = $$('.hthumb'),
      counter = $('[data-hcount]'), hero = $('.hero');
    if (!slides.length || !$('.hero-thumbs')) return;
    let idx = 0, timer; const MS = 6600;
    const go = i => {
      idx = (i + slides.length) % slides.length;
      slides.forEach((s, n) => s.classList.toggle('on', n === idx));
      thumbs.forEach((t, n) => t.classList.toggle('on', n === idx));
      if (titles.length) titles.forEach((t, n) => t.hidden = n !== idx);
      if (counter) counter.textContent = String(idx + 1).padStart(2, '0');
      const pb = $('.hero-pbar span'); if (pb) { pb.style.animation = 'none'; void pb.offsetWidth; pb.style.animation = ''; }
    };
    const start = () => { if (reduce) return; stop(); timer = setInterval(() => go(idx + 1), MS); };
    const stop = () => timer && clearInterval(timer);
    thumbs.forEach(t => {
      t.addEventListener('click', () => { go(+t.dataset.go); start(); });
      t.addEventListener('mouseenter', stop); t.addEventListener('mouseleave', start);
    });
    if (hero && 'IntersectionObserver' in window)
      new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stop()), { threshold: .2 }).observe(hero);
    else start();
    go(0);
  })();

  /* ---------- horizontal-scroll gallery (studio) ---------- */
  $$('.hscroll').forEach(rail => {
    const prev = rail.parentElement.querySelector('[data-hprev]');
    const next = rail.parentElement.querySelector('[data-hnext]');
    const amt = () => Math.min(460, rail.clientWidth * .8);
    prev && prev.addEventListener('click', () => rail.scrollBy({ left: -amt(), behavior: 'smooth' }));
    next && next.addEventListener('click', () => rail.scrollBy({ left: amt(), behavior: 'smooth' }));
    // drag to scroll
    let down = false, sx = 0, sl = 0;
    rail.addEventListener('pointerdown', e => { down = true; sx = e.pageX; sl = rail.scrollLeft; rail.classList.add('drag'); });
    addEventListener('pointerup', () => { down = false; rail.classList.remove('drag'); });
    rail.addEventListener('pointermove', e => { if (!down) return; rail.scrollLeft = sl - (e.pageX - sx); });
  });

  /* ---------- dual review rail (duplicate for seamless loop) ---------- */
  $$('.rail-row').forEach(row => {
    if (reduce) return;
    row.innerHTML += row.innerHTML;
  });

  /* ---------- FAQ accordion ---------- */
  $$('.faq-item').forEach((item, i) => {
    const btn = $('.faq-q', item), ans = $('.faq-a', item);
    if (!btn || !ans) return;
    const set = open => {
      item.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      ans.style.maxHeight = open ? ans.scrollHeight + 'px' : '0px';
    };
    if (i === 0) set(true);
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('open');
      $$('.faq-item').forEach(x => {
        x.classList.remove('open');
        $('.faq-q', x)?.setAttribute('aria-expanded', 'false');
        const a = $('.faq-a', x); if (a) a.style.maxHeight = '0px';
      });
      if (willOpen) set(true);
    });
  });
  addEventListener('resize', () => { const o = $('.faq-item.open .faq-a'); if (o) o.style.maxHeight = o.scrollHeight + 'px'; });

  /* ============================================================
     MULTI-STEP QUIZ MODAL  (accessible)
     ============================================================ */
  (() => {
    const modal = $('.qz'), backdrop = $('.qz-backdrop');
    if (!modal) return;
    const steps = $$('.qz-step', modal), prog = $('.qz-prog span', modal),
      backBtn = $('.qz-back', modal), nextBtn = $('.qz-next', modal), ok = $('.ok');
    let cur = 0, opener = null;
    const focusable = () => $$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', modal).filter(el => el.offsetParent !== null);

    const render = () => {
      steps.forEach((s, i) => s.classList.toggle('active', i === cur));
      prog.style.width = ((cur + 1) / steps.length * 100) + '%';
      backBtn.hidden = cur === 0;
      const last = cur === steps.length - 1;
      nextBtn.querySelector('[data-nextlabel]').textContent = last ? 'Agenda mi llamada estratégica' : 'Continuar';
      validate();
      const f = $('.active input,.active select', modal) || $('.active .qz-opt', modal);
      setTimeout(() => f && f.focus({ preventScroll: true }), 60);
    };
    const validate = () => {
      const step = steps[cur];
      let valid = true;
      if ($('.qz-opts', step) && !$('.qz-opt.sel', step)) valid = false;
      $$('input[required],select[required]', step).forEach(inp => { if (!inp.value.trim()) valid = false; });
      const email = $('input[type=email]', step);
      if (email && email.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value)) valid = false;
      nextBtn.disabled = !valid;
    };

    // option selection
    $$('.qz-opt', modal).forEach(opt => opt.addEventListener('click', () => {
      const group = opt.closest('.qz-opts');
      $$('.qz-opt', group).forEach(o => { o.classList.remove('sel'); o.setAttribute('aria-pressed', 'false'); });
      opt.classList.add('sel'); opt.setAttribute('aria-pressed', 'true');
      validate();
      // auto-advance for pure choice steps (no inputs)
      if (!$('input,select', steps[cur]) && cur < steps.length - 1) setTimeout(next, 260);
    }));
    $$('input,select', modal).forEach(inp => inp.addEventListener('input', validate));

    const next = () => {
      if (nextBtn.disabled) return;
      if (cur < steps.length - 1) { cur++; render(); }
      else submit();
    };
    const back = () => { if (cur > 0) { cur--; render(); } };
    nextBtn.addEventListener('click', next);
    backBtn.addEventListener('click', back);

    const submit = () => {
      const data = {};
      $$('.qz-opt.sel', modal).forEach(o => { data[o.closest('.qz-opts').dataset.name || 'choice'] = o.dataset.value || o.querySelector('em').textContent.trim(); });
      $$('input,select', modal).forEach(inp => { if (inp.name) data[inp.name] = inp.value.trim(); });
      data.page = document.body.dataset.page || 'general';
      try { sessionStorage.setItem('bf_lead', JSON.stringify(data)); } catch (e) {}
      close();
      ok && ok.classList.add('open');
      const qs = new URLSearchParams({ page: data.page, name: data.name || '' });
      setTimeout(() => { location.href = 'thankyou.html?' + qs; }, 950);
    };

    const open = () => {
      opener = document.activeElement;
      backdrop.classList.add('open'); modal.classList.add('open');
      document.body.classList.add('no-scroll');
      modal.setAttribute('aria-hidden', 'false');
      try { sessionStorage.setItem('bf_quiz_seen', '1'); } catch (e) {}
      render();
    };
    const close = () => {
      backdrop.classList.remove('open'); modal.classList.remove('open');
      document.body.classList.remove('no-scroll');
      modal.setAttribute('aria-hidden', 'true');
      opener && opener.focus && opener.focus();
    };

    $$('.qz-close', modal).forEach(b => b.addEventListener('click', close));
    backdrop.addEventListener('click', close);
    $$('[data-open-quiz]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); open(); }));

    document.addEventListener('keydown', e => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Enter' && !$('textarea:focus') && e.target.tagName !== 'BUTTON') { e.preventDefault(); next(); }
      if (e.key === 'Tab') {
        const f = focusable(); if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // open on scroll, once per session
    let auto = false;
    try { auto = sessionStorage.getItem('bf_quiz_seen') === '1'; } catch (e) {}
    if (!auto) {
      const onS = () => {
        if (scrollY > innerHeight * 1.3 && !modal.classList.contains('open')) {
          open(); removeEventListener('scroll', onS);
        }
      };
      addEventListener('scroll', onS, { passive: true });
    }
  })();

  /* ---------- thank-you personalization ---------- */
  const tyName = $('[data-ty-name]'), tyPage = $('[data-ty-page]');
  if (tyName || tyPage) {
    let d = {};
    try { d = JSON.parse(sessionStorage.getItem('bf_lead') || '{}'); } catch (e) {}
    d = { ...d, ...Object.fromEntries(new URLSearchParams(location.search).entries()) };
    if (tyName && d.name) tyName.textContent = ' ' + String(d.name).trim().split(' ')[0];
    if (tyPage) tyPage.textContent = ({ bienesraices: 'tu convenio con Blind Factory' }[d.page] || 'tu proyecto');
  }
})();
