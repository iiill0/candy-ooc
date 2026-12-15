(function () {
  'use strict';
  var BUILD = '20261215d';
  /* 파일 버전이 섞이면(일부만 새로 올렸거나 옛 캐시) 버튼이 조용히 멈추므로 화면에 알려 줌 */
  function banner(msg) {
    if (document.getElementById('ver-banner')) return;
    var b = document.createElement('div');
    b.id = 'ver-banner'; b.setAttribute('role', 'alert');
    b.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:99;padding:12px 14px;border-radius:14px;background:#fff3c4;color:#4a3500;font:600 14px/1.5 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)';
    b.textContent = msg;
    document.body.appendChild(b);
  }
  var STALE = '사이트 파일 버전이 서로 달라요. 파일 5개(index.html, style.css, parser.js, render.js, app.js)를 모두 새로 올린 뒤, 1~2분 기다렸다가 새로고침해 주세요.';
  window.addEventListener('error', function (e) { banner(STALE + ' (오류: ' + (e.message || '알 수 없음') + ')'); });
  var P = window.CandyOOC, A = window.CandyArt;
  if (!P || !A || P.BUILD !== BUILD || A.BUILD !== BUILD || document.documentElement.getAttribute('data-build') !== BUILD) { banner(STALE); }
  var $ = function (s) { return document.getElementById(s); };
  var reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* ───────── 저장소 (이 브라우저에만) ───────── */
  var KEY = 'candy-ooc:v1:';
  var store = {
    get: function (k) { try { return localStorage.getItem(KEY + k) || ''; } catch (e) { return ''; } },
    set: function (k, v) { try { localStorage.setItem(KEY + k, v); } catch (e) {} },
    clear: function () { try { ['char', 'user', 'ans1', 'ans2'].forEach(function (k) { localStorage.removeItem(KEY + k); }); } catch (e) {} },
  };

  /* ───────── 작은 도우미 ───────── */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text; // 붙여넣은 글은 항상 textContent로
    return n;
  }
  var toastTimer;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }
  function names() { return { c: $('char-name').value.trim(), u: $('user-name').value.trim() }; }
  function charLabel() { return names().c || '캐릭터'; }
  function userLabel() { return names().u || '나'; }

  /* ───────── 말풍선 버튼: 읽음 처리 ───────── */
  function readBadge(btn) { var b = btn && btn.querySelector('.badge'); if (b) b.classList.add('read'); }
  function unreadBadge(btn) { var b = btn && btn.querySelector('.badge'); if (b) b.classList.remove('read'); }
  function flash(btn, label) {
    var lbl = btn.querySelector('.lbl');
    if (!btn.dataset.orig) btn.dataset.orig = lbl.textContent;
    lbl.textContent = label; btn.classList.add('done');
    clearTimeout(btn._t);
    btn._t = setTimeout(function () { lbl.textContent = btn.dataset.orig; btn.classList.remove('done'); }, 1600);
  }
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('.bubble');
    if (b) { b.classList.add('pressed'); setTimeout(function () { b.classList.remove('pressed'); }, 160); }
  });

  /* ───────── 복사 ───────── */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(ta);
    ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }
  function copyText(text, btn) {
    readBadge(btn);
    function done(ok) {
      if (ok) { flash(btn, '복사됨 ✓'); toast('복사했어요! 채팅에 붙여넣어 보내세요'); }
      else { flash(btn, '직접 복사해 주세요'); toast('자동 복사가 막혀 있어요. 글을 길게 눌러 복사해 주세요'); }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
    } else done(fallbackCopy(text));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]');
    if (b) copyText($(b.getAttribute('data-copy')).textContent, b);
  });

  /* ───────── OOC 표시 ───────── */
  function renderOOC() {
    var n = names();
    [1].forEach(function (s) {
      var text = P.fillNames(P.TEMPLATES.main, n.c, n.u);
      var box = $('ooc' + s);
      if (box.textContent !== text) { box.textContent = text; unreadBadge(document.querySelector('[data-copy="ooc' + s + '"]')); }
      $('ooc' + s + '-count').textContent = text.length + '자';
    });
  }

  /* ───────── 입력 상태 표시 ───────── */
  function statusFor(step) {
    var v = $('ans' + step).value, st = $('ans' + step + '-status');
    st.className = 'status';
    if (!v.trim()) { st.textContent = ''; return; }
    var r = P.parse(v, 0);
    if (r.ok) {
      st.textContent = '✓ ' + r.expected.length + '개 중 ' + r.found.length + '개 읽었어요' + (r.missing.length ? ' (빠진 것: ' + r.missing.map(P.fieldLabel).join(', ') + ')' : '');
      st.classList.add(r.missing.length ? 'warn' : 'ok');
    } else { st.textContent = '⚠ ' + r.issue.title; st.classList.add('warn'); }
  }
  var deb = {};
  function onAnswer(step) {
    store.set('ans' + step, $('ans' + step).value);
    unreadBadge($('btn-show'));
    clearTimeout(deb[step]); deb[step] = setTimeout(function () { statusFor(step); }, 200);
  }

  /* ───────── 안내 박스 ───────── */
  function showInputError(issue) {
    var n = names();
    $('err-title').textContent = issue.title;
    $('err-detail').textContent = issue.detail;
    $('retry-ooc').textContent = P.retryText(n.c, n.u);
    unreadBadge(document.querySelector('[data-copy="retry-ooc"]'));
    $('input-error').hidden = false;
    $('input-error').scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'center' });
  }

  /* ───────── 결과 만들기 ───────── */
  var current = null;
  function collect() {
    var a1 = $('ans1').value;
    if (!a1.trim()) return { error: { title: '아직 붙여넣은 답이 없어요', detail: 'OOC를 캐릭터에게 보내고, 받은 답을 2번 칸에 붙여넣어 주세요.' } };
    var r1 = P.parse(a1, 0);
    if (!r1.ok) return { error: r1.issue };
    return {
      fields: r1.fields, color: r1.color || { hex: '#FF9EC4', name: '기본 분홍', guessed: true },
      ingredients: r1.ingredients, missing: r1.missing, names: names(), hasStep2: true,
    };
  }

  /* 막대 하나: 이름 · 값 · 막대 (data-target이 있으면 카운트업) */
  function gauge(name, value, color, suffix, cls) {
    var g = el('div', 'gauge ' + (cls || ''));
    g.style.setProperty('--c', color);
    var dot = el('i', 'g-dot'); g.appendChild(dot);
    g.appendChild(el('span', 'g-name', name));
    var val = el('span', 'g-val');
    g.appendChild(val);
    var bar = el('div', 'g-bar'), fill = el('div', 'g-fill');
    bar.appendChild(fill); g.appendChild(bar);
    g.dataset.suffix = suffix || '';
    if (typeof value === 'number') { val.textContent = '0' + (suffix || ''); g.dataset.target = value; }
    else { val.textContent = '기록 없음'; val.classList.add('none'); }
    return g;
  }

  var CELLS = [
    ['scent', '향'], ['texture', '식감'], ['melt', '녹는 시간'], ['wrap', '포장지'],
    ['hidden', '숨은 맛'], ['expiry', '유통기한'], ['caution', '주의사항'],
  ];
  function buildCards(f) {
    var wrap = $('r-cards');
    wrap.textContent = '';
    CELLS.forEach(function (c, idx) {
      var btn = el('button', 'card' + (idx === CELLS.length - 1 ? ' full' : '')); btn.type = 'button';
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', c[1] + ' 펼치기');
      var inner = el('div', 'card-inner');
      var front = el('div', 'face front');
      front.appendChild(el('b', null, c[1])); front.appendChild(el('span', 'tap', '톡'));
      var back = el('div', 'face back' + (f[c[0]] ? '' : ' empty'));
      back.appendChild(el('b', null, c[1]));
      back.appendChild(el('span', null, f[c[0]] || '기록 없음'));
      inner.appendChild(front); inner.appendChild(back); btn.appendChild(inner);
      wrap.appendChild(btn);
    });
  }
  function setFlip(card, on) {
    card.classList.toggle('flipped', on);
    card.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  $('r-cards').addEventListener('click', function (e) {
    var card = e.target.closest('.card');
    if (card) setFlip(card, !card.classList.contains('flipped')); // 누른 카드만, 다시 눌러야 돌아감
  });
  var revealTimers = [], revealed = false;
  function revealCells(instant) {
    if (revealed) return;
    revealed = true;
    var cards = document.querySelectorAll('#r-cards .card');
    Array.prototype.forEach.call(cards, function (c, i) {
      if (instant || reduced.matches) setFlip(c, true);
      else revealTimers.push(setTimeout(function () { setFlip(c, true); }, 140 * i));
    });
  }

  function buildResult(d) {
    var f = d.fields, c = A.palette(d), card = $('rcard');
    card.style.setProperty('--base', c.base);
    card.style.setProperty('--stripe', c.stripe);
    card.style.setProperty('--bg1', A.mix(A.darken(c.base, 0.6), '#12333F', 0.6));
    card.style.setProperty('--bg2', A.mix(A.darken(c.base, 0.45), '#1E4A55', 0.55));
    card.style.setProperty('--label', A.lighten(c.base, 0.35));
    $('r-for').textContent = charLabel() + ' → ' + userLabel() + ' · 사랑 사탕';
    $('r-name').textContent = f.name || '이름 없는 사탕';
    $('r-taste').textContent = f.taste ? '“' + f.taste + '”' : '맛 · 기록 없음';
    $('r-swatch').style.background = c.base;
    $('r-hex').textContent = c.base;
    $('r-hexname').textContent = d.color.name ? d.color.name + (d.color.guessed ? ' (추정)' : '') : '';

    var gs = $('r-gauges'); gs.textContent = '';
    gs.appendChild(gauge('달콤함', f.sweet, c.base, '', 'big'));
    gs.appendChild(gauge('새콤함', f.sour, A.mix(c.base, '#FFE066', 0.6), '', 'big'));

    revealTimers.forEach(clearTimeout); revealTimers = []; revealed = false;
    buildCards(f);

    var ing = $('r-ing'), bar = $('r-ingbar');
    ing.textContent = ''; bar.textContent = '';
    var fallback = ['#FFB3C7', '#9B5DE5', '#5EC8F2', '#FF6F61', '#FFD166', '#7BD389'];
    if (d.ingredients.length) {
      var sum = d.ingredients.reduce(function (s, i) { return s + (i.pct || 0); }, 0) || 1;
      d.ingredients.forEach(function (i, idx) {
        var col = i.hex || fallback[idx % fallback.length];
        var g = gauge(i.name, i.pct == null ? null : i.pct, col, '%', 'ing');
        g.title = (i.hex || '색 기록 없음') + (i.desc ? ' · ' + i.desc : '');
        ing.appendChild(g);
        if (i.pct) { var s = el('span'); s.style.width = (i.pct / sum * 100) + '%'; s.style.background = col; bar.appendChild(s); }
      });
    } else ing.appendChild(el('p', 'hint', '기록 없음'));
    bar.hidden = !bar.children.length;

    $('r-who').textContent = charLabel() + '의 한마디';
    var line = $('r-line');
    line.textContent = f.line || '기록 없음';
    line.classList.toggle('empty', !f.line);

    var miss = $('r-missing');
    if (d.missing.length) {
      miss.hidden = false;
      $('r-missing-list').textContent = d.missing.map(P.fieldLabel).join(', ') + ' — 결과에는 "기록 없음"으로 표시했어요. 아래 OOC로 다시 받아 붙여넣으면 채워져요.';
      var n = names();
      $('retry-ooc2').textContent = P.retryText(n.c, n.u);
    } else miss.hidden = true;
  }

  /* ───────── 연출: 포장 까기 ───────── */
  var anim = { raf: 0, start: 0, dur: 2600, done: true };
  function drawStage(t) {
    var cv = $('stage-canvas'), ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    A.drawScene(ctx, cv.width / 2, cv.height / 2, cv.width * 0.2, t, A.palette(current));
  }
  function playUnwrap() {
    cancelAnimationFrame(anim.raf);
    if (reduced.matches) { finishUnwrap(); return; }
    anim.done = false; anim.start = performance.now();
    $('stage-hint').textContent = '톡 누르면 건너뛰기';
    $('btn-skip').hidden = false;
    (function loop(now) {
      var t = Math.min(1, (now - anim.start) / anim.dur);
      drawStage(t);
      if (t < 1) anim.raf = requestAnimationFrame(loop); else finishUnwrap();
    })(anim.start);
  }
  function finishUnwrap() {
    cancelAnimationFrame(anim.raf);
    anim.done = true;
    drawStage(1);
    revealCells(skipping);
    startCountUps();
    $('btn-skip').hidden = true;
    $('stage-hint').textContent = reduced.matches ? '' : '톡 누르면 다시 까기';
  }
  $('stage').addEventListener('click', function () { if (anim.done) playUnwrap(); else skipAll(); });

  /* ───────── 연출: 카운트업 ───────── */
  var running = [], skipping = false, io = null;
  function countUp(g) {
    if (g.dataset.played) return;
    g.dataset.played = '1';
    var target = +g.dataset.target, suf = g.dataset.suffix || '', val = g.querySelector('.g-val'), fill = g.querySelector('.g-fill');
    function end() {
      val.textContent = target + suf; fill.style.width = target + '%';
      if (!reduced.matches) { val.classList.remove('pop'); void val.offsetWidth; val.classList.add('pop'); }
    }
    if (reduced.matches || skipping) { end(); return; }
    var start = performance.now(), job = { stop: false, end: end };
    running.push(job);
    (function step(now) {
      if (job.stop) return;
      var p = Math.min(1, (now - start) / 1000), e = A.easeOutCubic(p);
      val.textContent = Math.round(target * e) + suf; fill.style.width = (target * e) + '%';
      if (p < 1) requestAnimationFrame(step);
      else { job.stop = true; end(); running.splice(running.indexOf(job), 1); updateSkip(); }
    })(start);
  }
  function startCountUps() {
    if (io) io.disconnect();
    var list = document.querySelectorAll('#result-view .gauge[data-target]:not([data-played])');
    if (!list.length) return;
    if (reduced.matches || !('IntersectionObserver' in window)) { Array.prototype.forEach.call(list, countUp); return; }
    io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(list, function (g) { io.observe(g); });
  }
  function skipAll() {
    skipping = true;
    revealTimers.forEach(clearTimeout); revealed = false;
    finishUnwrap();
    running.slice().forEach(function (j) { j.stop = true; j.end(); });
    running = [];
    Array.prototype.forEach.call(document.querySelectorAll('#result-view .gauge[data-target]'), countUp);
    updateSkip();
  }
  function updateSkip() { $('btn-skip').hidden = anim.done && !running.length; }
  $('btn-skip').addEventListener('click', function () { skipAll(); $('btn-skip').hidden = true; });

  /* ───────── 화면 전환 ───────── */
  function showResult(push) {
    $('input-error').hidden = true;
    var d = collect();
    if (d.error) { showInputError(d.error); return false; }
    current = d;
    buildResult(d);
    $('input-view').hidden = true; $('result-view').hidden = false;
    window.scrollTo(0, 0);
    skipping = false; running = [];
    $('btn-skip').hidden = reduced.matches;
    playUnwrap();
    unreadBadge($('btn-gif'));
    if (push && history.pushState) history.pushState({ view: 'result' }, '', '#result');
    return true;
  }
  function showInput() {
    cancelAnimationFrame(anim.raf);
    running.forEach(function (j) { j.stop = true; }); running = [];
    $('result-view').hidden = true; $('input-view').hidden = false;
  }
  $('btn-show').addEventListener('click', function () { readBadge(this); showResult(true); });
  $('btn-back').addEventListener('click', function () {
    if (history.state && history.state.view === 'result') history.back(); else showInput();
  });
  window.addEventListener('popstate', function () { if (!$('result-view').hidden) showInput(); });

  $('btn-clear').addEventListener('click', function () {
    var hasAny = $('ans1').value || $('char-name').value || $('user-name').value;
    var btn = this;
    if (hasAny && !btn.dataset.arm) { // 실수 방지: 한 번 더 눌러야 지움
      btn.dataset.arm = '1'; btn.querySelector('.lbl').textContent = '한 번 더!';
      toast('한 번 더 누르면 답과 이름을 모두 지워요');
      clearTimeout(btn._arm); btn._arm = setTimeout(function () { delete btn.dataset.arm; btn.querySelector('.lbl').textContent = '지우기'; }, 3000);
      return;
    }
    delete btn.dataset.arm; clearTimeout(btn._arm); btn.querySelector('.lbl').textContent = '지우기';
    ['ans1', 'char-name', 'user-name'].forEach(function (id) { $(id).value = ''; });
    store.clear(); renderOOC(); statusFor(1);
    $('input-error').hidden = true; unreadBadge($('btn-show'));
    flash(this, '지웠어요'); toast('모두 지웠어요');
  });

  $('btn-hex').addEventListener('click', function () { copyText($('r-hex').textContent, this); });

  /* ───────── 저장 (PNG / GIF) ───────── */
  var lastURL = null, lastBlob = null, lastName = '';
  function openModal(blob, filename, title) {
    if (lastURL) URL.revokeObjectURL(lastURL);
    lastURL = URL.createObjectURL(blob); lastBlob = blob; lastName = filename;
    $('modal-title').textContent = title;
    $('modal-img').src = lastURL;
    var dl = $('modal-dl'); dl.href = lastURL; dl.setAttribute('download', filename);
    var file = null;
    try { file = new File([blob], filename, { type: blob.type }); } catch (e) {}
    $('modal-share').hidden = !(file && navigator.canShare && navigator.canShare({ files: [file] }));
    $('modal').hidden = false;
    $('modal-dl').focus();
  }
  function closeModal() { $('modal').hidden = true; }
  $('modal-close').addEventListener('click', closeModal);
  $('modal').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('modal').hidden) closeModal(); });
  // Claude 미리보기 안에서는 downloads 기능으로 저장, 일반 브라우저에서는 <a download>
  var dlCap = null;
  try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(function (d) { dlCap = d; }, function () {}); } catch (e) {}
  $('modal-dl').addEventListener('click', function (e) {
    var btn = this;
    if (!dlCap) { flash(btn, '저장 중 ✓'); return; }
    e.preventDefault();
    dlCap.save({ filename: lastName, data: lastBlob }).then(function () { flash(btn, '저장됨 ✓'); toast('저장했어요'); }, function (err) {
      if (err && err.code === 'declined') toast('저장을 취소했어요');
      else toast('여기서는 내려받기가 막혀 있어요. 이미지를 길게 눌러 저장해 주세요');
    });
  });
  $('modal-share').addEventListener('click', function () {
    var f = new File([lastBlob], lastName, { type: lastBlob.type });
    navigator.share({ files: [f], title: '사랑을 사탕으로 만든다면 무슨맛?' }).catch(function () {});
  });
  function fileBase() {
    var n = (current && current.fields.name) || 'candy';
    return ('love-candy-' + n).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
  }
  function busy(btn, on, label) {
    btn.disabled = on;
    var lbl = btn.querySelector('.lbl');
    if (on) { btn.dataset.orig = btn.dataset.orig || lbl.textContent; lbl.textContent = label; }
    else lbl.textContent = btn.dataset.orig;
  }
  $('btn-png').addEventListener('click', function () {
    var btn = this; readBadge(btn);
    busy(btn, true, '만드는 중…');
    A.makePNG(current).then(function (b) { busy(btn, false); openModal(b, fileBase() + '.png', 'PNG가 준비됐어요'); })
      .catch(function (e) { busy(btn, false); toast(e.message || 'PNG를 만들지 못했어요'); });
  });
  $('btn-gif').addEventListener('click', function () {
    var btn = this; readBadge(btn);
    busy(btn, true, 'GIF 0%');
    A.makeGIF(current, function (p) { btn.querySelector('.lbl').textContent = 'GIF ' + Math.round(p * 100) + '%'; })
      .then(function (b) { busy(btn, false); openModal(b, fileBase() + '.gif', 'GIF가 준비됐어요'); })
      .catch(function () { busy(btn, false); toast('GIF를 만들지 못했어요'); });
  });

  /* ───────── 시작 ───────── */
  $('char-name').value = store.get('char');
  $('user-name').value = store.get('user');
  $('ans1').value = store.get('ans1');
  $('char-name').addEventListener('input', function () { store.set('char', this.value); renderOOC(); });
  $('user-name').addEventListener('input', function () { store.set('user', this.value); renderOOC(); });
  $('ans1').addEventListener('input', function () { onAnswer(1); });
  renderOOC(); statusFor(1);
  if (location.hash === '#result') history.replaceState(null, '', location.pathname + location.search);
})();
