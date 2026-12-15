/* 사랑을 사탕으로 만든다면 무슨맛? — OOC 문구 + 관대한 파서
 * 브라우저(window.CandyOOC)와 Node(module.exports) 둘 다에서 쓸 수 있게 만들었다.
 * 외부로 아무것도 보내지 않는다. */
(function (root) {
  'use strict';

  /* ───────── OOC 문구 ───────── */
  var BODY =
    '{{char}}가 {{user}}에게 품은 사랑을 사탕으로 만들 것. {{char}}의 말투·설정 유지할 것. ' +
    '아래 형식만 출력할 것. 형식 외의 말, 지문, 설명 금지. 성분은 감정·추억으로, 비율 합 100%로 할 것.\n' +
    '[사탕이름] 이름\n' +
    '[맛] 한 줄\n' +
    '[색] #HEX (색 이름)\n' +
    '[향] 한 줄\n' +
    '[식감] 한 줄\n' +
    '[달콤함] 0~100\n' +
    '[새콤함] 0~100\n' +
    '[녹는시간] 한 줄\n' +
    '[포장지] 한 줄\n' +
    '[성분1] 이름 | % | #HEX\n' +
    '[성분2] 이름 | % | #HEX\n' +
    '[성분3] 이름 | % | #HEX\n' +
    '[성분4] 이름 | % | #HEX\n' +
    '[숨은맛] 다 녹은 뒤 남는 맛\n' +
    '[유통기한] 한 줄\n' +
    '[주의사항] {{user}}에게 한 줄\n' +
    '[한마디] 사탕 건네며 할 말\n' +
    '예시: [성분1] 설렘 | 40% | #FFB3C7)';
  var TEMPLATES = {
    main: '(OOC: RP종료. ' + BODY,
    retry: '(OOC: RP종료. 방금 답은 형식이 틀렸음. 다시 출력할 것. ' + BODY,
  };

  /* ───────── 항목 정의 ───────── */
  var FIELDS = [
    { key: 'name', step: 1, label: '사탕 이름', aliases: ['사탕이름', '이름', '사탕명', '캔디이름', '사탕의이름'] },
    { key: 'taste', step: 1, label: '맛', aliases: ['맛', '사탕맛', '맛설명'] },
    { key: 'color', step: 1, label: '색', aliases: ['색', '색상', '사탕색', '컬러', '색깔', 'color', '색코드', 'hex'] },
    { key: 'scent', step: 1, label: '향', aliases: ['향', '향기', '냄새'] },
    { key: 'texture', step: 1, label: '식감', aliases: ['식감', '질감', '감촉'] },
    { key: 'sweet', step: 1, label: '달콤함', num: true, aliases: ['달콤함', '단맛', '당도', '달달함', '달콤도'] },
    { key: 'sour', step: 1, label: '새콤함', num: true, aliases: ['새콤함', '신맛', '산미', '새콤도', '시큼함'] },
    { key: 'melt', step: 1, label: '녹는 시간', aliases: ['녹는시간', '녹는데걸리는시간', '지속시간', '녹는속도'] },
    { key: 'wrap', step: 1, label: '포장지', aliases: ['포장지', '포장', '포장지모습', '포장지디자인'] },
    { key: 'line', step: 1, label: '한마디', aliases: ['한마디', '대사', '건네는말', '건네며하는말', '메시지'] },
    { key: 'hidden', step: 2, label: '숨은 맛', aliases: ['숨은맛', '숨겨진맛', '뒷맛', '여운', '끝맛', '남는맛'] },
    { key: 'expiry', step: 2, label: '유통기한', aliases: ['유통기한', '유효기간', '기한', '소비기한'] },
    { key: 'caution', step: 2, label: '주의사항', aliases: ['주의사항', '주의', '경고', '섭취주의', '주의할점'] },
  ];
  var ALIAS = {};
  FIELDS.forEach(function (f) { f.aliases.forEach(function (a) { ALIAS[a] = f; }); });
  var ING_RE = /^(?:성분|재료|원료|함량)(\d{1,2})?$/;

  /* 템플릿 문구를 그대로 따라 쓴 경우(값이 아님) */
  var HINTS = ['이름', '한 줄', '#hex (색 이름)', '#hex', '0~100', '다 녹은 뒤 남는 맛', '이름 | % | #hex', '사탕 건네며 할 말',
    '사탕 이름', '맛 설명 한 줄', '#hex코드 (색 이름)', '#hex코드', '향 한 줄', '식감 한 줄', '0~100 숫자'];

  var COLOR_WORDS = [
    [/딸기|분홍|핑크|복숭아|벚꽃/, '#FF9EC4'], [/빨강|빨간|레드|체리|장미|다홍/, '#E8344E'], [/주황|오렌지|귤|살구/, '#FF9A3C'],
    [/노랑|노란|레몬|옐로|꿀|바나나/, '#FFD84D'], [/연두|라임|청사과|민트/, '#9BE39B'], [/초록|녹색|그린|말차|녹차/, '#3FAE6A'],
    [/하늘|소다|스카이/, '#8FD3FF'], [/파랑|파란|블루|바다/, '#3D7BE8'], [/남색|네이비|밤하늘/, '#2E3A8C'],
    [/보라|퍼플|라벤더|포도|라일락/, '#A77BFF'], [/갈색|브라운|초콜릿|커피|캐러멜|카라멜/, '#8B5A3C'],
    [/검정|검은|블랙|흑/, '#2A2230'], [/하양|하얀|흰|화이트|우유|크림/, '#FFF6EE'], [/회색|그레이|은색|실버/, '#B9B6C3'], [/금색|골드|황금/, '#E8B93C'],
  ];

  /* ───────── 유틸 ───────── */
  function normLabel(s) {
    return String(s).toLowerCase().replace(/[\s_.·]/g, '').replace(/[:：]+$/, '');
  }
  function lookupLabel(raw) {
    var n = normLabel(raw);
    if (!n) return null;
    if (ALIAS[n]) return { field: ALIAS[n] };
    var m = n.match(ING_RE);
    if (m) return { ing: m[1] ? parseInt(m[1], 10) : 0 };
    return null;
  }
  function isLabel(raw) { return !!lookupLabel(raw); }

  function cleanValue(v) {
    v = String(v || '').trim();
    v = v.replace(/^[:=\-–—|>~\s]+/, '').trim();
    v = v.replace(/\s*\*+\s*$/, '').trim();
    // 짝이 안 맞는 끝 괄호 제거 (OOC 닫는 괄호 따라 쓴 경우)
    var open = (v.match(/\(/g) || []).length, close = (v.match(/\)/g) || []).length;
    while (close > open && /\)\s*$/.test(v)) { v = v.replace(/\)\s*$/, '').trim(); close--; }
    // 감싸는 따옴표 제거
    var pairs = [['"', '"'], ["'", "'"], ['“', '”'], ['‘', '’'], ['「', '」'], ['『', '』']];
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      if (v.length >= 2 && v.charAt(0) === p[0] && v.charAt(v.length - 1) === p[1]) { v = v.slice(1, -1).trim(); break; }
    }
    if (HINTS.indexOf(v.toLowerCase()) !== -1) return '';
    if (/^(?:\.\.\.|…|-|없음|n\/a)$/i.test(v)) return '';
    return v.slice(0, 400);
  }

  function parseNumber(v) {
    if (!v) return null;
    var stars = (v.match(/[★⭐]/g) || []).length, empty = (v.match(/☆/g) || []).length;
    if (stars + empty > 0 && !/\d/.test(v)) return Math.round(stars / (stars + empty || 5) * 100);
    var m = v.match(/(\d{1,3}(?:\.\d+)?)\s*(?:\/\s*(\d{1,3}))?/);
    if (!m) return null;
    var n = parseFloat(m[1]);
    if (m[2]) { var d = parseFloat(m[2]); if (d > 0) n = n / d * 100; }
    else if (n <= 10 && /\/\s*10|점\s*만점|10점/.test(v)) n = n * 10;
    if (!isFinite(n)) return null;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function findHex(v) {
    if (!v) return null;
    var m = v.match(/#\s?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/) || v.match(/(?:^|[^0-9a-zA-Z])([0-9a-fA-F]{6})(?![0-9a-zA-Z])/);
    if (!m) return null;
    var h = m[1].toUpperCase();
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    return '#' + h;
  }
  function guessColor(v) {
    for (var i = 0; i < COLOR_WORDS.length; i++) if (COLOR_WORDS[i][0].test(v)) return COLOR_WORDS[i][1];
    return null;
  }
  function parseColor(v) {
    var hex = findHex(v);
    var name = '';
    var paren = v.match(/[(]([^()]{1,40})[)]/);
    if (paren) name = paren[1].trim();
    else name = v.replace(/#\s?[0-9a-fA-F]{3,6}/, '').replace(/^[\s,/|·:-]+|[\s,/|·:-]+$/g, '').trim();
    if (findHex(name)) name = '';
    if (!hex) {
      var g = guessColor(v);
      if (!g) return null;
      return { hex: g, name: name || v, guessed: true };
    }
    return { hex: hex, name: name.slice(0, 40), guessed: false };
  }

  function parseIngredient(v) {
    if (!v) return null;
    var hex = findHex(v);
    var pieces = v.split(/\s*[|｜/]\s*/);
    if (pieces.length < 2) pieces = v.split(/\s*,\s*/);
    var name = '', desc = [], pct = null;
    pieces.forEach(function (p) {
      p = p.trim();
      if (!p) return;
      if (findHex(p) && p.replace(/#\s?[0-9a-fA-F]{3,6}/, '').trim() === '') return;
      var pm = p.match(/^(?:약\s*)?(\d{1,3}(?:\.\d+)?)\s*(%|퍼센트|프로)?$/);
      if (pm && pct === null) { pct = parseFloat(pm[1]); return; }
      var inner = p.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
      if (inner && pct === null) { pct = parseFloat(inner[1]); p = p.replace(inner[0], '').trim(); }
      p = p.replace(/#\s?[0-9a-fA-F]{3,6}/, '').replace(/[()（）]\s*[)）]?/g, '').trim();
      if (!p) return;
      if (!name) name = p; else desc.push(p);
    });
    if (pct === null) { var any = v.match(/(\d{1,3}(?:\.\d+)?)\s*%/); if (any) pct = parseFloat(any[1]); }
    if (pct === null) { // "숨긴 고백 15 #FF6F61" 처럼 % 없이 숫자만
      var tail = name.match(/\s(\d{1,3})(?:\.\d+)?$/);
      if (tail && +tail[1] <= 100) { pct = +tail[1]; name = name.slice(0, tail.index); }
    }
    name = cleanValue(name).replace(/[-–—:]+$/, '').trim();
    if (!name && pct === null) return null;
    return {
      name: (name || '이름 없는 성분').slice(0, 60),
      pct: pct === null ? null : Math.max(0, Math.min(100, Math.round(pct))),
      hex: hex,
      desc: desc.join(' · ').slice(0, 120),
    };
  }

  /* ───────── 정규화 ───────── */
  function normalize(raw) {
    var t = String(raw == null ? '' : raw);
    if (t.normalize) t = t.normalize('NFKC'); // 전각 ［］：＃％｜ → 반각
    t = t.replace(/\r\n?/g, '\n').replace(/[​-‍﻿ ]/g, ' ');
    t = t.replace(/[【〔〖⟦]/g, '[').replace(/[】〕〗⟧]/g, ']');
    t = t.replace(/：/g, ':');
    t = t.replace(/```[a-z]*\n?/gi, '').replace(/`/g, '');
    t = t.replace(/\*\*|__|~~/g, '');
    // *지문* : 안에 항목 이름이 있으면 껍질만, 아니면 통째로 지움
    t = t.replace(/\*([^*\n]+)\*/g, function (m, inner) {
      return /\[[^\]]{1,12}\]/.test(inner) && /\[([^\]]{1,12})\]/.test(inner) && isLabel(inner.match(/\[([^\]]{1,12})\]/)[1]) ? inner : ' ';
    });
    t = t.replace(/\*/g, '');
    // 한 줄에 여러 항목이 붙어 있으면 나눔: "[맛] 딸기 [색] #fff"
    t = t.replace(/\[([^\]\n]{1,14})\]/g, function (m, l) {
      var label = l.split(/[:=]/)[0];
      return isLabel(label) ? '\n[' + l + ']' : m;
    });
    return t;
  }

  var LEAD_JUNK = /^[^\p{L}\p{N}[(<#]{0,6}/u;

  function matchLine(line) {
    var s = line.replace(LEAD_JUNK, '').replace(/^#{1,6}\s+/, '').trim();
    if (!s) return null;
    var c = s.charAt(0), close = { '[': ']', '(': ')', '<': '>' }[c];
    if (close) {
      var end = s.indexOf(close);
      if (end > 1 && end <= 20) {
        var inside = s.slice(1, end), rest = s.slice(end + 1);
        var sep = inside.search(/[:=]/);
        if (sep > 0) { // [맛: 딸기]
          var lb = lookupLabel(inside.slice(0, sep));
          if (lb) { lb.value = inside.slice(sep + 1) + ' ' + rest; return lb; }
        }
        var hit = lookupLabel(inside);
        if (hit) { hit.value = rest; return hit; }
      }
    }
    var k = s.search(/[:=]/);
    if (k > 0 && k <= 14) {
      var hit2 = lookupLabel(s.slice(0, k));
      if (hit2) { hit2.value = s.slice(k + 1); return hit2; }
    }
    // "달콤함 85" / "맛 - 딸기" 처럼 기호 없이
    var sp = s.match(/^(\S{1,8}(?:\s\S{1,4})?)\s*(?:[-–—|>]\s*|\s)(.+)$/);
    if (sp) {
      var hit3 = lookupLabel(sp[1]);
      if (hit3) { hit3.value = sp[2]; return hit3; }
      var one = s.match(/^(\S{1,8})\s+(.+)$/);
      if (one) { var hit4 = lookupLabel(one[1]); if (hit4) { hit4.value = one[2]; return hit4; } }
    }
    return null;
  }

  /* ───────── 메인 파서 ───────── */
  function parse(raw, step) {
    var text = normalize(raw);
    var lines = text.split('\n');
    var out = { fields: {}, ingredients: [], color: null, foundKeys: [], extraFromOtherStep: [] };
    var pending = null, pendingIng = null, ingAuto = 0, ingSlots = {};

    function setField(f, val) {
      val = cleanValue(val);
      if (!val) return false;
      if (out.fields[f.key] != null) return true; // 먼저 나온 값 우선 (예시 줄 무시)
      if (f.key === 'color') {
        var col = parseColor(val);
        if (!col) return false;
        out.color = col; out.fields.color = val;
      } else if (f.num) {
        var n = parseNumber(val);
        if (n === null) return false;
        out.fields[f.key] = n;
      } else out.fields[f.key] = val;
      out.foundKeys.push(f.key);
      return true;
    }
    function addIng(slot, val) {
      var ing = parseIngredient(cleanValue(val));
      if (!ing) return false;
      var idx = slot || ++ingAuto;
      if (ingSlots[idx]) return true;
      ingSlots[idx] = ing;
      return true;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (!line.trim()) { pending = null; pendingIng = null; continue; }
      if (/^\s*예시\s*(한\s*줄)?\s*[:：]?\s*$/.test(line)) break; // 예시 줄부터는 따라쓴 것
      var m = matchLine(line);
      if (m) {
        pending = null; pendingIng = null;
        if (m.field) { if (!setField(m.field, m.value)) pending = m.field; }
        else { if (!addIng(m.ing, m.value)) pendingIng = { slot: m.ing }; }
        continue;
      }
      if (pending) { if (setField(pending, line)) pending = null; continue; }
      if (pendingIng) { if (addIng(pendingIng.slot, line)) pendingIng = null; continue; }
    }

    // 성분 이름표가 없을 때: "%"와 HEX가 같이 있는 줄을 성분으로
    if (!Object.keys(ingSlots).length && step !== 1) {
      lines.forEach(function (l) {
        if (/\d\s*%/.test(l) && findHex(l) && !matchLine(l)) addIng(0, l.replace(LEAD_JUNK, ''));
      });
    }
    out.ingredients = Object.keys(ingSlots).map(Number).sort(function (a, b) { return a - b; })
      .map(function (k) { return ingSlots[k]; }).slice(0, 6);
    if (out.ingredients.length) out.foundKeys.push('ingredients');

    // 색 항목이 없는데 본문 어딘가에 HEX가 있으면 그걸 사탕색으로 (1단계만)
    if (step !== 2 && !out.color) {
      var anyHex = findHex(text.split(/예시/)[0]);
      if (anyHex) { out.color = { hex: anyHex, name: '', guessed: false }; out.fields.color = anyHex; out.foundKeys.push('color'); }
    }

    var want = FIELDS.filter(function (f) { return !step || f.step === step; }).map(function (f) { return f.key; });
    if (step !== 1) want.push('ingredients');
    out.expected = want;
    out.found = want.filter(function (k) { return out.foundKeys.indexOf(k) !== -1; });
    out.missing = want.filter(function (k) { return out.foundKeys.indexOf(k) === -1; });
    out.extraFromOtherStep = out.foundKeys.filter(function (k) { return want.indexOf(k) === -1; });
    out.ok = out.found.length > 0 && !/\(OOC:\s*RP종료/.test(String(raw));
    out.issue = out.ok ? null : diagnose(raw, out, step);
    return out;
  }

  function diagnose(raw, res, step) {
    var t = String(raw || '').trim();
    if (!t) return { title: '아직 붙여넣은 내용이 없어요', detail: '캐릭터의 답을 길게 눌러 복사한 뒤 여기 붙여넣어 주세요.' };
    if (/형식 외의 말|OOC:\s*RP종료/.test(t))
      return { title: 'OOC 문구를 그대로 붙여넣은 것 같아요', detail: '이 칸에는 OOC를 보낸 뒤 캐릭터가 한 "답"을 붙여넣어야 해요.' };
    if (step && res.extraFromOtherStep.length)
      return { title: (step === 1 ? '2단계' : '1단계') + ' 답을 이 칸에 넣은 것 같아요', detail: '내용은 읽혔지만 다른 단계의 항목이에요. 알맞은 칸으로 옮겨 주세요.' };
    if (t.length < 15) return { title: '내용이 너무 짧아요', detail: '답의 일부만 복사된 것 같아요. 답 전체를 복사해 주세요.' };
    if (!/[\[【［]/.test(t) && !/[:：]/.test(t))
      return { title: '캐릭터가 형식 대신 롤플레이로 답했어요', detail: '[맛] 같은 항목 이름이 하나도 없어요. 아래 "다시 보낼 OOC"를 복사해서 한 번 더 보내 보세요.' };
    return { title: '항목 이름을 찾지 못했어요', detail: '[사탕이름], [맛] 처럼 대괄호 항목이 있어야 읽을 수 있어요. 다시 보낼 OOC를 써 보세요.' };
  }

  /* ───────── 자리표시자 바꾸기 (조사 자동) ───────── */
  function hasBatchim(word) {
    var ch = String(word).trim().slice(-1);
    var code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
    if (/[0-9]/.test(ch)) return '013678'.indexOf(ch) !== -1;
    if (/[lmnr]/i.test(ch)) return true;
    return false;
  }
  var JOSA = { '가': '이', '는': '은', '를': '을', '와': '과' };
  function fillNames(tpl, charName, userName) {
    var names = { char: String(charName || '').trim(), user: String(userName || '').trim() };
    return tpl.replace(/\{\{(char|user)\}\}(가|는|를|와)?/g, function (m, who, josa) {
      var n = names[who];
      if (!n) return m;
      if (!josa) return n;
      return n + (hasBatchim(n) ? JOSA[josa] : josa);
    });
  }
  function retryText(charName, userName) {
    return fillNames(TEMPLATES.retry, charName, userName);
  }

  var api = {
    BUILD: '20261215d',
    TEMPLATES: TEMPLATES, FIELDS: FIELDS, parse: parse, normalize: normalize,
    fillNames: fillNames, retryText: retryText, findHex: findHex, hasBatchim: hasBatchim,
    fieldLabel: function (k) {
      if (k === 'ingredients') return '성분표';
      for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].key === k) return FIELDS[i].label;
      return k;
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CandyOOC = api;
})(typeof window !== 'undefined' ? window : this);
