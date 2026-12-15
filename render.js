/* 사탕 그림 · 결과 카드 · PNG/GIF 만들기 (외부 라이브러리 없음) */
(function (root) {
  'use strict';

  /* ───────── 색 ───────── */
  function hexToRgb(h) {
    h = String(h || '#ff9ec4').replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0xff9ec4;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(c) {
    return '#' + c.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function mix(a, b, t) { var A = hexToRgb(a), B = hexToRgb(b); return rgbToHex([0, 1, 2].map(function (i) { return A[i] + (B[i] - A[i]) * t; })); }
  function lighten(h, t) { return mix(h, '#FFFFFF', t); }
  function darken(h, t) { return mix(h, '#000000', t); }
  function rgba(h, a) { var c = hexToRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function luminance(h) {
    var c = hexToRgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  /* ───────── 이징 ───────── */
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutBack(t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

  function palette(data) {
    var base = (data.color && data.color.hex) || '#FF9EC4';
    var ing = (data.ingredients || []).filter(function (i) { return i.hex; });
    var stripe = ing[0] ? ing[0].hex : (luminance(base) > 0.6 ? darken(base, 0.25) : lighten(base, 0.55));
    if (stripe.toUpperCase() === base.toUpperCase()) stripe = lighten(base, 0.55);
    return { base: base, stripe: stripe, wrap: lighten(base, 0.72) };
  }

  /* ───────── 사탕 ───────── */
  function drawCandy(ctx, cx, cy, r, c, rot) {
    ctx.save();
    // 그림자
    ctx.fillStyle = 'rgba(30,10,50,.18)';
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.08, r * 0.75, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    // 몸통
    var g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.08, cx, cy, r);
    g.addColorStop(0, lighten(c.base, 0.6)); g.addColorStop(0.55, c.base); g.addColorStop(1, darken(c.base, 0.22));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    // 소용돌이 줄무늬
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.985, 0, Math.PI * 2); ctx.clip();
    ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.lineCap = 'round';
    for (var k = 0; k < 6; k++) {
      ctx.strokeStyle = k % 2 ? rgba(c.stripe, 0.42) : 'rgba(255,255,255,.4)';
      ctx.lineWidth = r * 0.13;
      ctx.beginPath();
      var off = k * Math.PI / 3;
      for (var th = 0; th <= Math.PI * 1.6; th += 0.08) {
        var rad = r * 1.05 * (th / (Math.PI * 1.6));
        var x = Math.cos(th + off) * rad, y = Math.sin(th + off) * rad;
        if (th === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    // 테두리 · 하이라이트
    ctx.strokeStyle = rgba(darken(c.base, 0.35), 0.35); ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.38, cy - r * 0.45, r * 0.28, r * 0.14, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.beginPath(); ctx.arc(cx - r * 0.06, cy - r * 0.66, r * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ───────── 포장지 (원점 기준) ───────── */
  function drawWrapper(ctx, r, c, flare) {
    ctx.save();
    ctx.lineJoin = 'round';
    // 양쪽 매듭 날개
    [-1, 1].forEach(function (s) {
      var h = r * 0.82 * flare;
      ctx.beginPath();
      ctx.moveTo(s * r * 0.86, -r * 0.2);
      ctx.lineTo(s * r * 1.72, -h);
      var steps = 7;
      for (var i = 1; i <= steps; i++) {
        var yy = -h + (2 * h) * i / steps;
        ctx.lineTo(s * r * (i % 2 ? 1.6 : 1.76), yy);
      }
      ctx.lineTo(s * r * 0.86, r * 0.2);
      ctx.closePath();
      var g = ctx.createLinearGradient(s * r * 0.9, 0, s * r * 1.75, 0);
      g.addColorStop(0, rgba(c.wrap, 0.95)); g.addColorStop(1, rgba(lighten(c.wrap, 0.4), 0.9));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1, r * 0.025); ctx.stroke();
      ctx.strokeStyle = rgba(c.stripe, 0.4); ctx.lineWidth = Math.max(1, r * 0.02);
      for (var j = 0; j < 5; j++) {
        ctx.beginPath(); ctx.moveTo(s * r * 0.92, 0);
        ctx.lineTo(s * r * 1.66, -h * 0.8 + h * 1.6 * j / 4); ctx.stroke();
      }
      // 매듭
      ctx.fillStyle = rgba(darken(c.wrap, 0.12), 1);
      ctx.beginPath(); roundRectPath(ctx, s * r * 0.92 - r * 0.08, -r * 0.2, r * 0.16, r * 0.4, r * 0.06); ctx.fill();
    });
    // 가운데 베개 모양
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.0, r * 0.98, 0, 0, Math.PI * 2);
    var g2 = ctx.createRadialGradient(-r * 0.4, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    g2.addColorStop(0, '#FFFFFF'); g2.addColorStop(0.5, c.wrap); g2.addColorStop(1, darken(c.wrap, 0.1));
    ctx.fillStyle = g2; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.rotate(-Math.PI / 4);
    ctx.strokeStyle = rgba(c.stripe, 0.55); ctx.lineWidth = r * 0.13;
    for (var x = -r * 1.6; x <= r * 1.6; x += r * 0.38) { ctx.beginPath(); ctx.moveTo(x, -r * 1.6); ctx.lineTo(x, r * 1.6); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.0, r * 0.98, 0, 0, Math.PI * 2); ctx.stroke();
    // 작은 하트 스티커
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    heartPath(ctx, r * 0.02, r * 0.05, r * 0.3); ctx.fill();
    ctx.fillStyle = c.base; heartPath(ctx, r * 0.02, r * 0.05, r * 0.2); ctx.fill();
    // 광택
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(-r * 0.45, -r * 0.5, r * 0.32, r * 0.12, -0.7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function heartPath(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.95, x, y - s * 0.45);
    ctx.bezierCurveTo(x + s * 0.45, y - s * 0.95, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
    ctx.closePath();
  }
  function starPath(ctx, x, y, s) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, rr = i % 2 ? s * 0.32 : s;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ───────── 까지는 장면: t = 0(포장) → 1(다 까짐) ───────── */
  function drawScene(ctx, cx, cy, r, t, c) {
    var shakeP = clamp(t / 0.3), openP = clamp((t - 0.3) / 0.4), popP = clamp((t - 0.5) / 0.3), sparkP = clamp((t - 0.58) / 0.42);
    // 빛
    var glow = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 2.3);
    glow.addColorStop(0, rgba(lighten(c.base, 0.3), 0.15 + 0.45 * easeOutCubic(popP)));
    glow.addColorStop(1, rgba(c.base, 0));
    ctx.fillStyle = glow; ctx.fillRect(cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);

    // 사탕
    var s = 0.9 + 0.1 * (popP > 0 ? easeOutBack(popP) : 0);
    drawCandy(ctx, cx, cy, r * s, c, t * 0.9);

    // 반짝 쓸기
    if (sparkP > 0 && sparkP < 0.7) {
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r * s, 0, Math.PI * 2); ctx.clip();
      var sx = cx - r * 1.6 + (r * 3.2) * (sparkP / 0.7);
      ctx.translate(sx, cy); ctx.rotate(0.5);
      var sg = ctx.createLinearGradient(-r * 0.25, 0, r * 0.25, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,.65)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(-r * 0.25, -r * 2, r * 0.5, r * 4);
      ctx.restore();
    }

    // 포장지 두 조각 (지그재그로 찢어짐)
    if (openP < 1) {
      var wob = shakeP < 1 ? Math.sin(shakeP * Math.PI * 7) * (1 - shakeP) * 0.1 : 0;
      var flare = 0.78 + 0.22 * Math.abs(Math.sin(shakeP * Math.PI * 3)) * (1 - shakeP) + 0.22 * shakeP;
      var e = easeInOutCubic(openP);
      var alpha = 1 - clamp((openP - 0.55) / 0.45);
      [-1, 1].forEach(function (side) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx + side * e * r * 2.1, cy - e * r * 0.35 + e * e * r * 1.1);
        ctx.rotate(wob + side * e * 0.85);
        ctx.beginPath();
        var H = r * 1.4, step = r * 0.2, i = 0;
        ctx.moveTo(0, -H);
        for (var y = -H; y <= H; y += step, i++) ctx.lineTo((i % 2 ? 1 : -1) * r * 0.07, y);
        ctx.lineTo(0, H); ctx.lineTo(side * r * 2.2, H); ctx.lineTo(side * r * 2.2, -H); ctx.closePath();
        ctx.clip();
        drawWrapper(ctx, r, c, flare);
        ctx.restore();
      });
    }

    // 별 · 하트 튀기
    if (sparkP > 0 && sparkP < 1) {
      var n = 12, d = r * (1.12 + 0.95 * easeOutCubic(sparkP));
      ctx.save();
      ctx.globalAlpha = 1 - sparkP;
      for (var k = 0; k < n; k++) {
        var a = k / n * Math.PI * 2 + 0.25;
        var px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
        var size = r * (k % 3 === 0 ? 0.14 : 0.09) * (1 - sparkP * 0.5);
        if (k % 2) { ctx.fillStyle = '#FFFFFF'; starPath(ctx, px, py, size); }
        else { ctx.fillStyle = lighten(k % 4 === 0 ? c.stripe : c.base, 0.25); heartPath(ctx, px, py, size * 1.3); }
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ───────── 결과 카드 (PNG / GIF 공용) ───────── */
  var FONT = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic","WenQuanYi Zen Hei",sans-serif';

  function wrapText(ctx, text, maxW, maxLines) {
    text = String(text || '').replace(/\s+/g, ' ').trim();
    var lines = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i), test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur) {
        var sp = cur.lastIndexOf(' ');
        if (sp > cur.length * 0.5 && ch !== ' ') { lines.push(cur.slice(0, sp)); cur = cur.slice(sp + 1) + ch; }
        else { lines.push(cur); cur = ch === ' ' ? '' : ch; }
      } else cur = test;
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var last = lines[maxLines - 1];
      while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
    return lines;
  }

  function fitFont(ctx, text, weight, size, min, maxW) {
    var s = size;
    ctx.font = weight + ' ' + s + 'px ' + FONT;
    while (s > min && ctx.measureText(text).width > maxW) { s -= 1; ctx.font = weight + ' ' + s + 'px ' + FONT; }
    return s;
  }

  /* 가로형 결과 카드 (16:9) — PNG 1920×1080, GIF 1280×720
   * 왼쪽: 사탕 · 색 · 한마디 / 가운데: 이름 · 맛 · 지수 · 성분표 / 오른쪽: 사탕 설명서 */
  function glassPanel(ctx, x, y, w, h, r, u, c) {
    ctx.beginPath(); roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = Math.max(1, 0.15 * u); ctx.stroke();
    ctx.save(); ctx.beginPath(); roundRectPath(ctx, x, y, w, h, r); ctx.clip();
    var band = ctx.createLinearGradient(x, 0, x + w, 0);
    band.addColorStop(0, c.base); band.addColorStop(1, c.stripe);
    ctx.fillStyle = band; ctx.fillRect(x, y, w, 0.9 * u);
    ctx.restore();
  }

  function renderCard(ctx, W, H, t, data) {
    var c = palette(data), u = H / 100, f = data.fields || {};
    var who = data.names || { c: '', u: '' }, cName = who.c || '캐릭터', uName = who.u || '나';
    var fb = ['#FFB3C7', '#9B5DE5', '#5EC8F2', '#FF6F61', '#FFD166', '#7BD389'];
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';

    // 배경
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0B1C28');
    bg.addColorStop(0.5, mix(darken(c.base, 0.6), '#12333F', 0.6));
    bg.addColorStop(1, mix(darken(c.base, 0.45), '#1E4A55', 0.55));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    [[0.15, 0.38, 0.3, c.base, 0.5], [0.55, 0.05, 0.25, c.stripe, 0.2], [0.95, 0.95, 0.3, '#FF7EB3', 0.22]].forEach(function (b) {
      var gg = ctx.createRadialGradient(b[0] * W, b[1] * H, 0, b[0] * W, b[1] * H, b[2] * W);
      gg.addColorStop(0, rgba(b[3], b[4])); gg.addColorStop(1, rgba(b[3], 0));
      ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
    });
    ctx.fillStyle = '#fff';
    for (var i = 0; i < 22; i++) {
      var sx = ((i * 97) % 100) / 100 * W * 0.3, sy = ((i * 53 + 17) % 100) / 100 * H * 0.7;
      ctx.globalAlpha = 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(t * 6 + i));
      starPath(ctx, sx, sy, u * (i % 4 === 0 ? 0.8 : 0.4)); ctx.fill();
    }
    ctx.globalAlpha = 1;

    var a = clamp((t - 0.6) / 0.25);
    var LW = W * 0.31, lx = LW / 2 + u, ly = H * 0.33;

    /* ── 왼쪽 ── */
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '700 ' + (2.7 * u) + 'px ' + FONT;
    ctx.fillText('사랑을 사탕으로 만든다면 무슨맛?', 4 * u, 6.5 * u);
    ctx.beginPath(); ctx.arc(lx, ly, H * 0.215, 0, Math.PI * 2);
    var plate = ctx.createRadialGradient(lx - H * 0.07, ly - H * 0.09, 0, lx, ly, H * 0.215);
    plate.addColorStop(0, 'rgba(255,255,255,.16)'); plate.addColorStop(1, 'rgba(255,255,255,.04)');
    ctx.fillStyle = plate; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = Math.max(1, 0.2 * u); ctx.stroke();
    drawScene(ctx, lx, ly, H * 0.108, t, c);

    ctx.globalAlpha = a;
    // HEX 칩
    var hexTxt = c.base + (data.color && data.color.name ? '  ' + data.color.name : '');
    fitFont(ctx, hexTxt, '700', 2.9 * u, 1.9 * u, LW - 14 * u);
    hexTxt = wrapText(ctx, hexTxt, LW - 14 * u, 1)[0];
    var chipW = ctx.measureText(hexTxt).width + 9.5 * u, chipX = lx - chipW / 2, chipY = H * 0.575;
    ctx.beginPath(); roundRectPath(ctx, chipX, chipY, chipW, 5.8 * u, 2.9 * u);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = Math.max(1, 0.18 * u); ctx.stroke();
    ctx.beginPath(); ctx.arc(chipX + 3.1 * u, chipY + 2.9 * u, 1.7 * u, 0, Math.PI * 2);
    ctx.fillStyle = c.base; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, 0.3 * u); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(hexTxt, chipX + 6 * u, chipY + 4 * u);
    // 한마디 말풍선
    var bx = 4 * u, bw = LW - 4 * u;
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '700 ' + (2.5 * u) + 'px ' + FONT;
    ctx.fillText(cName + '의 한마디', bx, H * 0.665);
    // 대사가 길면 글자를 줄여서라도 다 보이게
    var bTop = H * 0.685, room = H * 0.955 - bTop - 3.4 * u, fs = 2.9 * u, lh, said;
    for (;;) {
      ctx.font = '600 ' + fs + 'px ' + FONT; lh = fs * 1.42;
      said = wrapText(ctx, f.line || '기록 없음', bw - 5.6 * u, 99);
      if (said.length * lh <= room || fs <= 2.1 * u) break;
      fs -= 0.2 * u;
    }
    said = wrapText(ctx, f.line || '기록 없음', bw - 5.6 * u, Math.max(1, Math.floor(room / lh)));
    var bH = said.length * lh + 3.4 * u, r2 = 2.6 * u;
    ctx.beginPath();
    ctx.moveTo(bx + r2, bTop); ctx.arcTo(bx + bw, bTop, bx + bw, bTop + bH, r2); ctx.arcTo(bx + bw, bTop + bH, bx, bTop + bH, r2);
    ctx.lineTo(bx, bTop + bH); ctx.arcTo(bx, bTop, bx + bw, bTop, r2); ctx.closePath();
    ctx.fillStyle = f.line ? '#FFFFFF' : 'rgba(255,255,255,.2)'; ctx.fill();
    ctx.fillStyle = f.line ? '#16323F' : 'rgba(255,255,255,.7)';
    said.forEach(function (l, li) { ctx.fillText(l, bx + 2.8 * u, bTop + 1.7 * u + fs + li * lh); });
    ctx.globalAlpha = 1;

    /* ── 가운데 패널 ── */
    var mx = W * 0.325, mw = W * 0.32, py = 4.5 * u, ph = H - 9 * u, pad = 3.6 * u;
    glassPanel(ctx, mx, py, mw, ph, 3 * u, u, c);
    /* ── 오른쪽 패널 ── */
    var rx = mx + mw + 1.8 * u, rw = W - rx - 4 * u;
    glassPanel(ctx, rx, py, rw, ph, 3 * u, u, c);

    if (a < 1) {
      ctx.globalAlpha = 1 - a; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.font = '700 ' + (3.4 * u) + 'px ' + FONT;
      var dots = '...'.slice(0, 1 + Math.floor(t * 12) % 3);
      ctx.fillText('포장을 까는 중' + dots, mx + mw / 2, H / 2);
      ctx.fillText('설명서 펼치는 중' + dots, rx + rw / 2, H / 2);
      ctx.textAlign = 'left';
    }
    ctx.globalAlpha = a;

    var x0 = mx + pad, iw = mw - pad * 2, y = py + 7 * u;
    ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = '600 ' + (2.5 * u) + 'px ' + FONT;
    var forTxt = cName + ' → ' + uName + ' · 사랑 사탕';
    fitFont(ctx, forTxt, '600', 2.5 * u, 1.8 * u, iw);
    ctx.fillText(wrapText(ctx, forTxt, iw, 1)[0], x0, y);
    y += 8 * u;
    var name = f.name || '이름 없는 사탕';
    var nfs = fitFont(ctx, name, '800', 6 * u, 3.8 * u, iw);
    ctx.fillStyle = '#fff';
    wrapText(ctx, name, iw, 2).forEach(function (l, li) { if (li) y += nfs * 1.18; ctx.fillText(l, x0, y); });
    y += 5.6 * u;
    // 맛: 2줄에 다 들어갈 때까지 글자를 줄이고, 그래도 넘치면 3줄까지
    var tTxt = f.taste ? '“' + f.taste + '”' : '맛 · 기록 없음', tfs = 2.8 * u, tl;
    for (;;) {
      ctx.font = '500 ' + tfs + 'px ' + FONT; tl = wrapText(ctx, tTxt, iw, 99);
      if (tl.length <= 2 || tfs <= 2.2 * u) break;
      tfs -= 0.1 * u;
    }
    tl = wrapText(ctx, tTxt, iw, 3);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    tl.forEach(function (l) { ctx.fillText(l, x0, y); y += tfs * 1.42; });
    y += 0.8 * u;
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(x0, y, iw, Math.max(1, 0.18 * u));
    y += 5.2 * u;

    var fillP = easeOutCubic(clamp((t - 0.72) / 0.28)), colW = (iw - 3.5 * u) / 2;
    [['달콤함', f.sweet, c.base], ['새콤함', f.sour, mix(c.base, '#FFE066', 0.6)]].forEach(function (g, gi) {
      var gx = x0 + gi * (colW + 3.5 * u);
      ctx.textAlign = 'left'; ctx.font = '700 ' + (2.6 * u) + 'px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.fillText(g[0], gx, y);
      ctx.textAlign = 'right'; ctx.font = '800 ' + (3.4 * u) + 'px ' + FONT; ctx.fillStyle = '#fff';
      ctx.fillText(typeof g[1] === 'number' ? String(Math.round(g[1] * fillP)) : '–', gx + colW, y + 0.2 * u);
      var by = y + 1.9 * u, bh = 1.7 * u;
      ctx.beginPath(); roundRectPath(ctx, gx, by, colW, bh, bh / 2); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
      if (typeof g[1] === 'number' && g[1] > 0) {
        ctx.beginPath(); roundRectPath(ctx, gx, by, Math.max(bh, colW * g[1] / 100 * fillP), bh, bh / 2);
        var gb = ctx.createLinearGradient(gx, 0, gx + colW, 0);
        gb.addColorStop(0, lighten(g[2], 0.55)); gb.addColorStop(1, g[2]);
        ctx.fillStyle = gb; ctx.fill();
      }
    });
    ctx.textAlign = 'left';
    y += 9.5 * u;

    // 성분표
    ctx.font = '800 ' + (2.7 * u) + 'px ' + FONT; ctx.fillStyle = '#fff';
    ctx.fillText('사랑 성분표', x0, y);
    y += 2.4 * u;
    var ings = (data.ingredients || []).slice(0, 6);
    if (!ings.length) {
      ctx.font = '500 ' + (2.6 * u) + 'px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.fillText('기록 없음', x0, y + 3.5 * u);
    } else {
      var sum = ings.reduce(function (s, i) { return s + (i.pct || 0); }, 0);
      if (sum > 0) {
        ctx.save(); ctx.beginPath(); roundRectPath(ctx, x0, y, iw, 2.2 * u, 1.1 * u); ctx.clip();
        var sbx = x0;
        ings.forEach(function (i, idx) { if (!i.pct) return; var w = iw * i.pct / sum * fillP; ctx.fillStyle = i.hex || fb[idx]; ctx.fillRect(sbx, y, w + 1, 2.2 * u); sbx += w; });
        ctx.restore();
      }
      y += 6.6 * u;
      y += 0.4 * u;
      // 이름이 길면 줄을 바꾸고, 전체가 넘치면 글자를 조금씩 줄임 (… 로 자르지 않음)
      var ingAvail = py + ph - 2.6 * u - y, nameW = iw - 3.2 * u - 9 * u, gfs = 2.6 * u, glh, gLines;
      for (;;) {
        ctx.font = '700 ' + gfs + 'px ' + FONT; glh = gfs * 1.3;
        gLines = ings.map(function (i) { return wrapText(ctx, i.name, nameW, 99); });
        var tot = gLines.reduce(function (s2, l) { return s2 + l.length * glh + 2.8 * u; }, 0);
        if (tot <= ingAvail || gfs <= 1.7 * u) break;
        gfs -= 0.1 * u;
      }
      var ry = y;
      ings.forEach(function (i, idx) {
        var col = i.hex || fb[idx], lines = gLines[idx];
        ctx.beginPath(); ctx.arc(x0 + 1.1 * u, ry - gfs * 0.35, 1 * u, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 ' + gfs + 'px ' + FONT;
        lines.forEach(function (l, li) { ctx.fillText(l, x0 + 3.2 * u, ry + li * glh); });
        ctx.fillStyle = col; ctx.textAlign = 'right'; ctx.font = '800 ' + (gfs * 1.04) + 'px ' + FONT;
        ctx.fillText(i.pct != null ? Math.round(i.pct * fillP) + '%' : '–', x0 + iw, ry);
        ctx.textAlign = 'left';
        var by2 = ry + (lines.length - 1) * glh + 0.9 * u, bW = iw - 3.2 * u;
        ctx.beginPath(); roundRectPath(ctx, x0 + 3.2 * u, by2, bW, 1.1 * u, 0.55 * u); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
        if (i.pct) { ctx.beginPath(); roundRectPath(ctx, x0 + 3.2 * u, by2, Math.max(1.1 * u, bW * i.pct / 100 * fillP), 1.1 * u, 0.55 * u); ctx.fillStyle = col; ctx.fill(); }
        ry += lines.length * glh + 2.8 * u;
      });
    }

    /* ── 오른쪽: 사탕 설명서 ── */
    var rx0 = rx + pad, riw = rw - pad * 2, ry0 = py + 7 * u;
    ctx.font = '800 ' + (2.7 * u) + 'px ' + FONT; ctx.fillStyle = '#fff';
    ctx.fillText('사탕 설명서', rx0, ry0);
    var items = [['향', f.scent], ['식감', f.texture], ['녹는 시간', f.melt], ['포장지', f.wrap], ['숨은 맛', f.hidden], ['유통기한', f.expiry], ['주의사항', f.caution]];
    var gap = 1.6 * u, cw = (riw - gap) / 2, cellTop = ry0 + 2.6 * u;
    var availH = py + ph - pad - cellTop, cellH = (availH - gap * 3) / 4;
    var labelCol = lighten(c.base, 0.35);
    // 모든 칸이 잘리지 않는 가장 큰 글자 크기를 찾아 다 같이 씀
    // 줄 수에 맞춰 칸 높이를 나눠 주고, 다 들어가는 가장 큰 글자 크기를 고름
    var ifs = 2.7 * u, ilh, rowLines, head = 5.8 * u;
    function cellW(idx) { return (idx === 6 ? riw : cw) - 3.6 * u; }
    for (;;) {
      ctx.font = '500 ' + ifs + 'px ' + FONT; ilh = ifs * 1.38;
      rowLines = [0, 0, 0, 0];
      items.forEach(function (it, idx) {
        var r = idx === 6 ? 3 : Math.floor(idx / 2);
        rowLines[r] = Math.max(rowLines[r], wrapText(ctx, it[1] || '기록 없음', cellW(idx), 99).length);
      });
      var need = rowLines.reduce(function (s2, n) { return s2 + head + n * ilh + 1.2 * u; }, 0) + gap * 3;
      if (need <= availH || ifs <= 1.7 * u) break;
      ifs -= 0.1 * u;
    }
    var needSum = rowLines.reduce(function (s2, n) { return s2 + head + n * ilh + 1.2 * u; }, 0);
    var extra = Math.max(0, (availH - gap * 3 - needSum) / 4);
    var rowH = rowLines.map(function (n) { return head + n * ilh + 1.2 * u + extra; });
    var rowY = [cellTop]; for (var ri = 1; ri < 4; ri++) rowY[ri] = rowY[ri - 1] + rowH[ri - 1] + gap;
    items.forEach(function (it, idx) {
      var full = idx === 6, col = full ? 0 : idx % 2, row = full ? 3 : Math.floor(idx / 2);
      var cx2 = rx0 + col * (cw + gap), cy2 = rowY[row], w = full ? riw : cw, ch = rowH[row];
      ctx.beginPath(); roundRectPath(ctx, cx2, cy2, w, ch, 1.8 * u);
      ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
      ctx.fillStyle = labelCol; ctx.font = '800 ' + (2.3 * u) + 'px ' + FONT;
      ctx.fillText(it[0], cx2 + 1.8 * u, cy2 + 3.5 * u);
      ctx.font = '500 ' + ifs + 'px ' + FONT;
      ctx.fillStyle = it[1] ? '#fff' : 'rgba(255,255,255,.5)';
      var maxL = Math.max(1, Math.floor((ch - head) / ilh + 0.01));
      wrapText(ctx, it[1] || '기록 없음', cellW(idx), maxL).forEach(function (l, li) { ctx.fillText(l, cx2 + 1.8 * u, cy2 + 4.8 * u + ifs + li * ilh); });
    });

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ───────── GIF 인코더 (GIF89a + LZW) ───────── */
  function buildPalette(frames) {
    var hist = new Uint32Array(32768), sumR = new Float64Array(32768), sumG = new Float64Array(32768), sumB = new Float64Array(32768);
    frames.forEach(function (d) {
      for (var i = 0; i < d.length; i += 12) {
        var r = d[i], g = d[i + 1], b = d[i + 2], k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
        hist[k]++; sumR[k] += r; sumG[k] += g; sumB[k] += b;
      }
    });
    var keys = [];
    for (var k = 0; k < 32768; k++) if (hist[k]) keys.push(k);
    keys.sort(function (a, b) { return hist[b] - hist[a]; });
    var pal = [];
    keys.slice(0, 256).forEach(function (k) { pal.push([sumR[k] / hist[k], sumG[k] / hist[k], sumB[k] / hist[k]]); });
    while (pal.length < 256) pal.push([255, 255, 255]);
    return pal;
  }
  function indexFrame(d, pal, cache) {
    var out = new Uint8Array(d.length / 4);
    for (var i = 0, p = 0; i < d.length; i += 4, p++) {
      var k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
      var v = cache[k];
      if (v < 0) {
        var r = (d[i] & 0xf8) + 4, g = (d[i + 1] & 0xf8) + 4, b = (d[i + 2] & 0xf8) + 4, best = 0, bd = 1e9;
        for (var j = 0; j < pal.length; j++) {
          var dr = pal[j][0] - r, dg = pal[j][1] - g, db = pal[j][2] - b, dd = dr * dr * 2 + dg * dg * 4 + db * db * 3;
          if (dd < bd) { bd = dd; best = j; }
        }
        v = cache[k] = best;
      }
      out[p] = v;
    }
    return out;
  }
  function ByteOut() { this.buf = new Uint8Array(1 << 20); this.len = 0; }
  ByteOut.prototype.b = function (v) {
    if (this.len >= this.buf.length) { var n = new Uint8Array(this.buf.length * 2); n.set(this.buf); this.buf = n; }
    this.buf[this.len++] = v & 255;
  };
  ByteOut.prototype.w16 = function (v) { this.b(v); this.b(v >> 8); };
  ByteOut.prototype.str = function (s) { for (var i = 0; i < s.length; i++) this.b(s.charCodeAt(i)); };

  function lzw(o, px) {
    var minCode = 8, clear = 256, eoi = 257;
    o.b(minCode);
    var codeSize = 9, next = 258, dict = new Map();
    var cur = 0, bits = 0, block = [];
    function flushBlock() { o.b(block.length); for (var i = 0; i < block.length; i++) o.b(block[i]); block = []; }
    function emit(code) {
      cur |= code << bits; bits += codeSize;
      while (bits >= 8) { block.push(cur & 255); cur >>>= 8; bits -= 8; if (block.length === 255) flushBlock(); }
    }
    emit(clear);
    var prefix = px[0];
    for (var i = 1; i < px.length; i++) {
      var k = px[i], key = prefix * 256 + k, v = dict.get(key);
      if (v !== undefined) { prefix = v; continue; }
      emit(prefix);
      if (next === 4096) { emit(clear); dict.clear(); codeSize = 9; next = 258; }
      else { if (next >= (1 << codeSize)) codeSize++; dict.set(key, next++); }
      prefix = k;
    }
    emit(prefix); emit(eoi);
    if (bits > 0) { block.push(cur & 255); if (block.length === 255) flushBlock(); }
    if (block.length) flushBlock();
    o.b(0);
  }

  function encodeGIF(W, H, pal, indexed, delays) {
    var o = new ByteOut();
    o.str('GIF89a'); o.w16(W); o.w16(H); o.b(0xF7); o.b(0); o.b(0);
    for (var i = 0; i < 256; i++) { o.b(pal[i][0]); o.b(pal[i][1]); o.b(pal[i][2]); }
    o.b(0x21); o.b(0xFF); o.b(11); o.str('NETSCAPE2.0'); o.b(3); o.b(1); o.w16(0); o.b(0);
    indexed.forEach(function (px, f) {
      o.b(0x21); o.b(0xF9); o.b(4); o.b(0x04); o.w16(delays[f]); o.b(0); o.b(0);
      o.b(0x2C); o.w16(0); o.w16(0); o.w16(W); o.w16(H); o.b(0);
      lzw(o, px);
    });
    o.b(0x3B);
    return o.buf.slice(0, o.len);
  }

  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }

  function makeGIF(data, onProgress) {
    var W = 1280, H = 720, N = 26;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    var frames = [], delays = [];
    var ts = [0, 0];
    for (var i = 1; i <= N; i++) ts.push(i / N);
    var p = Promise.resolve();
    ts.forEach(function (t, idx) {
      p = p.then(function () {
        renderCard(ctx, W, H, t, data);
        frames.push(ctx.getImageData(0, 0, W, H).data);
        delays.push(idx === 0 ? 60 : idx === ts.length - 1 ? 300 : 6);
        onProgress && onProgress(idx / ts.length * 0.4);
        return tick();
      });
    });
    return p.then(function () {
      var pal = buildPalette([frames[0], frames[Math.floor(frames.length / 2)], frames[frames.length - 1]]);
      var cache = new Int16Array(32768).fill(-1), indexed = [];
      var q = Promise.resolve();
      frames.forEach(function (fr, idx) {
        q = q.then(function () { indexed.push(indexFrame(fr, pal, cache)); onProgress && onProgress(0.4 + idx / frames.length * 0.3); return tick(); });
      });
      return q.then(function () { onProgress && onProgress(0.8); return tick(); }).then(function () {
        var bytes = encodeGIF(W, H, pal.map(function (c) { return c.map(Math.round); }), indexed, delays);
        onProgress && onProgress(1);
        return new Blob([bytes], { type: 'image/gif' });
      });
    });
  }

  function makePNG(data) {
    var W = 1920, H = 1080;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    renderCard(cv.getContext('2d'), W, H, 1, data);
    return new Promise(function (res, rej) {
      if (cv.toBlob) cv.toBlob(function (b) { b ? res(b) : rej(new Error('PNG 실패')); }, 'image/png');
      else rej(new Error('이 브라우저는 이미지 저장을 지원하지 않아요'));
    });
  }

  root.CandyArt = {
    BUILD: '20261215d',
    palette: palette, drawScene: drawScene, renderCard: renderCard, makeGIF: makeGIF, makePNG: makePNG,
    encodeGIF: encodeGIF, lighten: lighten, darken: darken, mix: mix, luminance: luminance, easeOutCubic: easeOutCubic,
  };
})(window);
