/* FERC 3D-hero v2: загрузчик для первого экрана ferc.by (Webflow).
   Сначала видна заставка (CSS-фон #f3d-stage), затем — живая 3D-модель EVO NS 0150.
   Компьютер: 3D подгружается после загрузки страницы, когда браузер свободен.
   Телефон и слабые устройства: 3D только по кнопке «Заглянуть внутрь». */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('f3d-on')) return;
  var me = document.currentScript;
  var BASE = me && me.src ? me.src.replace(/[^\/]*$/, '') : 'https://cdn.jsdelivr.net/gh/LLC-FERC/ferc-3d@main/v2/';
  var stage = document.getElementById('f3d-stage'), btn = document.getElementById('f3d-t-cut');
  var hero = stage && stage.closest('.f3d-hero');
  if (!stage || !btn || !hero) return;
  btn.setAttribute('role', 'button'); btn.setAttribute('aria-pressed', 'false');
  var BTN_ON = 'Закрыть панели', BTN_OFF = btn.textContent.trim() || 'Заглянуть внутрь';

  // метки узлов: точка на стороне обслуживания (мм, ось Z вверх), подпись — по наведению или касанию
  var SPOTS = [
    { side: 'l', dy: -26, p: [640, -30, 1320], t: 'Роторный рекуператор', s: 'возвращает тепло вытяжного воздуха' },
    { side: 'r', dy: -6, p: [2960, -30, 1910], t: 'Карманные фильтры G4 и F7', s: 'защищают ротор и теплообменники' },
    { side: 'l', dy: 26, p: [1780, -30, 720], t: 'Нагреватель и охладитель', s: 'теплообменники собственного производства' },
    { side: 'r', dy: 16, p: [3060, -30, 560], t: 'Приточные вентиляторы', s: 'по два в секции, частотное управление' },
    { side: 'l', dy: -30, p: [5060, -30, 740], t: 'Шумоглушитель', s: 'кулисы в двух воздушных каналах' }
  ];
  var hs = document.createElement('div'); hs.className = 'f3d-hs'; hs.setAttribute('aria-hidden', 'true');
  SPOTS.forEach(function (s, i) {
    var d = document.createElement('div'); d.className = 'f3d-dot f3d-' + s.side; d.tabIndex = 0; d.textContent = String(i + 1);
    var l = document.createElement('div'); l.className = 'f3d-lab'; l.style.setProperty('--dy', s.dy + 'px');
    var b = document.createElement('b'); b.textContent = s.t; var sp = document.createElement('span'); sp.textContent = s.s;
    l.appendChild(b); l.appendChild(sp); d.appendChild(l); hs.appendChild(d);
  });
  stage.insertAdjacentElement('afterend', hs);
  var dots = [].slice.call(hs.children);

  function weakDevice() {
    try {
      var c = navigator.connection || {};
      if ((navigator.hardwareConcurrency || 8) < 4 || (navigator.deviceMemory || 8) < 4 || c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || '')) return true;
      var g = document.createElement('canvas').getContext('webgl'); if (!g) return true;
      var d = g.getExtension('WEBGL_debug_renderer_info'), r = d ? String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)) : '';
      var lose = g.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      return /SwiftShader|llvmpipe|Software|Basic Render/i.test(r);
    } catch (e) { return false; }
  }
  var narrow = function () { return matchMedia('(max-width: 991px)').matches; };
  var weak = weakDevice(); if (weak) root.classList.add('f3d-weak');
  var force = /[?&]f3d=full/.test(location.search); // принудительно включить 3D (проверка)
  var lite = !force && (weak || narrow());

  var heroApi = null, booting = null, wantInside = false;
  function boot() {
    if (booting) return booting;
    root.classList.add('f3d-loading');
    booting = Promise.all([
      import(BASE + 'evo-hero.js'),
      fetch(BASE + 'evo.bin.gz').then(function (r) { if (!r.ok) throw new Error('model ' + r.status); return r.arrayBuffer(); }),
      fetch(BASE + 'decals.json').then(function (r) { return r.json(); })
    ]).then(function (a) {
      return a[0].startEvoHero({
        stage: stage, data: a[1], decals: BASE + 'decals.webp', decalMap: a[2], studio: 'pro', intro: true, canvasId: 'f3d-cv',
        quality: narrow() ? 'low' : 'high', reflect: !weak,
        frame: function (w) {
          if (narrow()) return { fx: .5, fy: .52, fill: .84, fillV: .8 };
          // модель встаёт справа от текста: левый край — на 40 px правее блока с заголовком
          var copy = hero.querySelector('.f3d-copy'), cr = copy ? copy.getBoundingClientRect().right - stage.getBoundingClientRect().left : w * .42;
          var left = cr + 40, fill = Math.min(.5, Math.max(.34, (w - 40 - left) / w));
          return { fx: Math.min(.76, left / w + fill / 2), fy: .55, fill: fill, fillV: .6 };
        },
        onReady: function () { root.classList.add('f3d-live'); root.classList.remove('f3d-loading'); },
        onIntroEnd: function () { root.classList.add('f3d-ready'); }
      });
    }).then(function (h) {
      heroApi = h;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('f3d-ready');
      h.onRender(function () {
        SPOTS.forEach(function (s, i) {
          var r = h.project(s.p, [0, -1, 0]), d = dots[i];
          d.style.left = r.x + 'px'; d.style.top = (r.y + stage.offsetTop) + 'px'; d.classList.toggle('f3d-hid', !r.visible);
        });
      });
      if (wantInside) h.setInside(true);
    }).catch(function (e) { root.classList.remove('f3d-loading'); booting = null; btn.textContent = BTN_OFF; if (window.console) console.warn('FERC 3D:', e); });
    return booting;
  }

  btn.addEventListener('click', function (e) {
    e.preventDefault();
    wantInside = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(wantInside));
    btn.textContent = wantInside ? BTN_ON : BTN_OFF;
    if (!heroApi) { btn.textContent = 'Загружаю модель…'; boot().then(function () { if (heroApi) btn.textContent = wantInside ? BTN_ON : BTN_OFF; }); return; }
    heroApi.setInside(wantInside);
  });

  // на компьютере 3D стартует после загрузки страницы, когда закрыт баннер cookies (или через 4 с) и браузер свободен
  if (!lite) {
    var done = false, go = function () { if (done) return; done = true; var f = function () { boot(); }; ('requestIdleCallback' in window) ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 300); };
    var arm = function () {
      var shown = !!document.querySelector('[fs-cc="banner"]') && !/(^|;\s*)fs-cc=/.test(document.cookie) && !window.__fercCC;
      if (!shown) { setTimeout(go, 600); return; }
      addEventListener('ferc-cc-closed', function () { setTimeout(go, 400); }); setTimeout(go, 4000);
    };
    if (document.readyState === 'complete') arm(); else addEventListener('load', arm);
  }
})();
