(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var fmt = function (n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  var finish = function () {
    document.querySelectorAll('.count,.wcount').forEach(function (el) { el.textContent = fmt(+el.dataset.to); });
    document.getElementById('heroSpent').textContent = fmt(76950);
    document.querySelectorAll('.typed').forEach(function (el) { el.textContent = t('say.phrase'); });
  };
  if (reduce || !window.gsap || !window.ScrollTrigger) { finish(); return; }
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis) {
    var lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  var countUp = function (el, delay) {
    var obj = { v: 0 };
    return gsap.to(obj, { v: +el.dataset.to, duration: 1.4, delay: delay || 0, ease: 'power3.out', onUpdate: function () { el.textContent = fmt(obj.v); } });
  };

  document.querySelectorAll('.split-words').forEach(function (h) {
    var shine = h.querySelector('.shine');
    var parts = [];
    h.childNodes.forEach(function (node) {
      if (node.nodeType === 3) node.textContent.split(/( +)/).forEach(function (t) { if (t.trim()) parts.push({ text: t }); else if (t) parts.push({ space: true }); });
      else parts.push({ node: node });
    });
    h.textContent = '';
    parts.forEach(function (p) {
      if (p.space) { h.appendChild(document.createTextNode(' ')); return; }
      var s = document.createElement('span'); s.className = 'w';
      if (p.node) s.appendChild(p.node); else s.textContent = p.text;
      h.appendChild(s);
    });
    var words = h.querySelectorAll('.w');
    if (h.id === 'hero-h') gsap.from(words, { yPercent: 80, rotationX: -70, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09, transformOrigin: '50% 100%' });
    else gsap.from(words, { yPercent: 90, opacity: 0, rotationX: -60, transformOrigin: '50% 100%', ease: 'expo.out', duration: 1, stagger: 0.07, scrollTrigger: { trigger: h, start: 'top 85%' } });
  });

  gsap.utils.toArray('[data-par]').forEach(function (b) {
    gsap.to(b, { y: function () { return +b.dataset.par * 300; }, ease: 'none', scrollTrigger: { trigger: b.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  if (fine) {
    var glow = document.getElementById('glow');
    document.querySelector('.hero').addEventListener('pointermove', function (e) {
      var r = e.currentTarget.getBoundingClientRect();
      gsap.to(glow, { left: e.clientX - r.left, top: e.clientY - r.top, duration: 0.8, ease: 'power3.out' });
    });
    document.querySelectorAll('.tilt').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--gx', x * 100 + '%'); card.style.setProperty('--gy', y * 100 + '%');
        gsap.to(card, { rotationY: (x - 0.5) * 10, rotationX: (0.5 - y) * 10, duration: 0.5, ease: 'power2.out' });
      });
      card.addEventListener('pointerleave', function () { gsap.to(card, { rotationX: 0, rotationY: 0, duration: 0.8, ease: 'elastic.out(1,0.5)' }); });
    });
    document.querySelectorAll('.magnet').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) { var r = btn.getBoundingClientRect(); gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4, ease: 'power3.out' }); });
      btn.addEventListener('pointerleave', function () { gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,0.4)' }); });
    });
  }

  gsap.from('.hero-phone', { y: 140, rotationY: -28, rotationX: 12, opacity: 0, duration: 1.5, ease: 'expo.out', delay: 0.25 });
  gsap.to('.hero .stage', { y: -80, rotationY: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  var heroObj = { v: 0 };
  var heroTl = gsap.timeline({ scrollTrigger: { trigger: '.hero .stage', start: 'top 80%' } });
  heroTl.to('#heroRing', { attr: { 'stroke-dasharray': '20 107' }, duration: 1.4, ease: 'power3.out' }, 0)
    .to(heroObj, { v: 76950, duration: 1.4, ease: 'power3.out', onUpdate: function () { document.getElementById('heroSpent').textContent = fmt(heroObj.v); } }, 0)
    .from('#heroList .li', { x: 40, opacity: 0, duration: 0.6, ease: 'back.out(1.8)', stagger: 0.12 }, 0.3);

  gsap.utils.toArray('.card').forEach(function (card, i) {
    gsap.fromTo(card, { z: -160, rotationX: 14, rotationY: i % 2 ? -8 : 8, y: 70, opacity: 0.55 }, { z: 0, rotationX: 0, rotationY: 0, y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: card, start: 'top 100%', end: 'top 65%', scrub: 0.6 } });
    var kind = card.dataset.demo;
    var tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 2.4 });
    if (kind === 'phrase') {
      var typed = card.querySelector('.typed'), text = t('say.phrase'), o = { n: 0 };
      tl.set(card.querySelectorAll('.chip'), { scale: 0, opacity: 0 }).set(o, { n: 0 })
        .to(o, { n: text.length, duration: 1.6, ease: 'none', onUpdate: function () { typed.textContent = text.slice(0, Math.round(o.n)); } })
        .to(card.querySelectorAll('.chip'), { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(2.2)', stagger: 0.15 }, '+=0.2');
    } else if (kind === 'ask') {
      var cnt = card.querySelector('.count');
      tl.set(card.querySelectorAll('.bars i'), { scaleY: 0 }).add(function () { countUp(cnt); })
        .to(card.querySelectorAll('.bars i'), { scaleY: 1, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.1 }, 0.1);
    } else if (kind === 'fan') {
      var minis = card.querySelectorAll('.mini');
      tl.set(minis, { rotation: 0, x: 0, y: 0 })
        .to(minis[0], { rotation: -16, x: -70, duration: 0.8, ease: 'back.out(1.5)' }, 0.2)
        .to(minis[1], { rotation: -4, x: -10, y: -10, duration: 0.8, ease: 'back.out(1.5)' }, 0.3)
        .to(minis[2], { rotation: 10, x: 60, y: -16, duration: 0.8, ease: 'back.out(1.5)' }, 0.4)
        .to(minis, { rotation: 0, x: 0, y: 0, duration: 0.8, ease: 'power2.inOut', stagger: 0.05 }, 3);
    } else if (kind === 'day') {
      var cnt2 = card.querySelector('.count');
      tl.set(card.querySelector('.dayarc'), { attr: { 'stroke-dasharray': '0 453' } }).add(function () { countUp(cnt2); })
        .to(card.querySelector('.dayarc'), { attr: { 'stroke-dasharray': '317 453' }, duration: 1.4, ease: 'power3.out' }, 0);
    }
    ScrollTrigger.create({ trigger: card, start: 'top 70%', onEnter: function () { tl.play(0); }, onLeaveBack: function () { tl.pause(0); } });
  });

  var words = gsap.utils.toArray('#phrase span'), steps = gsap.utils.toArray('#steps span');
  var vwords = gsap.utils.toArray('.vword');
  var vTl = gsap.timeline({ scrollTrigger: { trigger: '#voiceScene', start: 'top top', end: '+=180%', scrub: 0.8, pin: true, anticipatePin: 1,
    onUpdate: function (self) {
      var p = self.progress, lit = Math.round(Math.min(1, p / 0.45) * words.length);
      words.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
      steps.forEach(function (s, i) { s.classList.toggle('on', i === (p < 0.32 ? 0 : p < 0.62 ? 1 : 2)); });
      document.getElementById('vTitle').textContent = t(p < 0.32 ? 'voice.t1' : p < 0.62 ? 'voice.t2' : 'voice.t3');
    } } });
  vTl.to('#vOrb', { scale: 1.12, duration: 0.3, yoyo: true, repeat: 1 }, 0)
    .fromTo(vwords, { opacity: 0, x: 0, y: 0, scale: 0.4 }, { opacity: 1, scale: 1, x: function (i, el) { return +el.dataset.x; }, y: function (i, el) { return +el.dataset.y; }, duration: 0.5, ease: 'back.out(2)', stagger: 0.08 }, 0.15)
    .to(['#vWave', '#vHint', '#vStop'], { opacity: 0, duration: 0.2 }, 0.55)
    .to('#vThink', { opacity: 1, duration: 0.2 }, 0.6)
    .to('#vThink', { opacity: 0, duration: 0.2 }, 0.98)
    .to(vwords, { x: 0, y: -60, scale: 0.3, opacity: 0, duration: 0.35, ease: 'power2.in', stagger: 0.03 }, 0.62)
    .to('#vOrb', { scale: 0, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.9)
    .fromTo('.draft', { y: 80, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.7)', stagger: 0.12 }, 1.25)
    .to('#vSave', { opacity: 1, duration: 0.3 }, 1.6);

  var askTl = gsap.timeline({ scrollTrigger: { trigger: '#chat', start: 'top 75%', toggleActions: 'play none none reset' } });
  askTl.from('#chat .me', { x: 60, opacity: 0, scale: 0.8, transformOrigin: '100% 100%', duration: 0.6, ease: 'back.out(1.8)' })
    .from('#typing', { opacity: 0, y: 20, duration: 0.3 }, '+=0.2')
    .to('#typing', { opacity: 0, height: 0, duration: 0.3 }, '+=0.9')
    .from('#answer', { opacity: 0, y: 30, scale: 0.9, transformOrigin: '0% 100%', duration: 0.6, ease: 'back.out(1.6)' })
    .add(function () { countUp(document.querySelector('#answer .count')); }, '<')
    .from('#answer .months i', { scaleY: 0, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.12 }, '<0.1');

  var banks = gsap.utils.toArray('#wallet .bank');
  var walletTl = gsap.timeline({ scrollTrigger: { trigger: '#walletScene', start: 'top top', end: '+=130%', scrub: 0.8, pin: true, anticipatePin: 1,
    onEnter: function () { document.querySelectorAll('.wcount').forEach(function (el, i) { countUp(el, i * 0.15); }); } } });
  walletTl.fromTo(banks, { y: function (i) { return i * 18; }, rotationX: 38, scale: function (i) { return 0.92 + i * 0.04; } },
    { y: function (i) { return (i - 1) * 96; }, rotationX: 12, scale: 1, duration: 1, ease: 'power2.inOut', stagger: 0.08 }, 0)
    .to('#limitArc', { attr: { 'stroke-dasharray': '129 157' }, duration: 0.6, ease: 'power2.out' }, 0.5);

  gsap.utils.toArray('#tg .bc').forEach(function (bc, i) {
    var t = gsap.timeline({ scrollTrigger: { trigger: bc, start: 'top 85%', toggleActions: 'play none none reset' } });
    t.from(bc, { x: i % 2 ? 80 : -80, opacity: 0, scale: 0.85, rotation: i % 2 ? 3 : -3, duration: 0.8, ease: 'back.out(1.6)' });
    if (bc.querySelector('.tube')) t.from(bc.querySelectorAll('.tube i'), { scaleX: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 }, '-=0.3');
    if (bc.querySelector('.botArc')) t.to(bc.querySelector('.botArc'), { attr: { 'stroke-dasharray': '176 195' }, duration: 1.2, ease: 'power3.out' }, '-=0.3');
    if (bc.querySelector('.bdg')) t.from(bc.querySelectorAll('.bdg'), { scale: 0, duration: 0.5, ease: 'back.out(2.5)', stagger: 0.1 }, '-=0.3');
  });

  gsap.utils.toArray('.plan').forEach(function (plan, i) {
    gsap.from(plan, { rotationY: i ? -70 : 70, opacity: 0, transformOrigin: i ? '0% 50%' : '100% 50%', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: plan, start: 'top 85%', onEnter: function () { countUp(plan.querySelector('.count'), 0.3); } } });
  });
})();
