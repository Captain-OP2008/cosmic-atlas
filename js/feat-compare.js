/* ============================================================
 * COSMOS ATLAS · feat-compare.js
 * 03 行星对比实验室  widget: compare
 * ------------------------------------------------------------
 * 3D 场景由 scene-compare.js 负责（两球并排、拖拽旋转、滚轮
 * 缩放）。本控件只做两件事：
 *   1) 自由选择左（A）/ 右（B）两颗行星，写进 COSMOS.state.compare；
 *   2) 把同一份 COSMOS.DATA 的读数排成对照表（直径 / 重力 /
 *      大气 / 档案），与 3D 球体同帧一致。
 * 所有数值来自 COSMOS.DATA，派生值（倍数、重量）现场计算。
 * ============================================================ */
(function (COSMOS) {
  'use strict';

  const T = (COSMOS.i18n && COSMOS.i18n.T) || function (zh) { return zh; };

  var D = COSMOS.DATA || {};
  var h = COSMOS.dom.h;
  var num = COSMOS.util.num;
  var S = COSMOS.state = COSMOS.state || {};

  var PLANETS = D.planets || [];
  var EARTH = null;
  for (var e = 0; e < PLANETS.length; e++) {
    if (PLANETS[e].id === 'earth') EARTH = PLANETS[e];
  }
  var G0 = EARTH ? EARTH.gravity : 9.807;

  function byId(id, list) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function setText(el, txt) {
    txt = String(txt);
    if (el.textContent !== txt) el.textContent = txt;
  }

  function fmtKm(n) {
    return num(Math.round(n)) + ' km';
  }

  /* 自转 / 公转的中文与英文单位不同，统一在这里分支 */
  function fmtHours(hours) {
    if (hours < 48) return hours.toFixed(1) + T(' 小时', ' h');
    return (hours / 24).toFixed(1) + T(' 天', ' d');
  }

  function fmtDays(days) {
    if (days < 400) return Math.round(days) + T(' 天', ' d');
    return (days / 365.25).toFixed(1) + T(' 年', ' yr');
  }

  /* ============================================================
   * widget: compare
   * ============================================================ */
  COSMOS.registerWidget('compare', function (el, content) {
    var C = S.compare = S.compare || {};
    if (!byId(C.a, PLANETS)) C.a = 'earth';
    if (!byId(C.b, PLANETS)) C.b = 'mars';
    if (typeof C.massKg !== 'number') C.massKg = 60;
    if (C.a === C.b) C.b = (C.a === 'jupiter') ? 'earth' : 'mars';

    var root = h('div', { class: 'cmp-lab' });

    /* ---------- 顶部 ---------- */
    var head = h('div', { class: 'cmp-head' }, [
      h('p', { class: 'u-kicker', text: T('03 · 行星对比 / 实验台', '03 · Planet Comparison / Lab') }),
      h('p', { class: 'cmp-guide u-dim', text: (content && content.hint) || T('选两颗行星，拖动画面旋转。', 'Pick two planets, then drag to rotate.') })
    ]);

    /* ============================================================
     * 选择器：A 左、B 右
     * ============================================================ */
    var sel = h('div', { class: 'cmp-sel' });
    var rows = {};

    function buildRow(side) {
      var label = side === 'a' ? T('左', 'Left') : T('右', 'Right');
      var row = h('div', { class: 'cmp-sel-row' });
      var key = h('span', { class: 'cmp-sel-key u-mono', text: side.toUpperCase() });
      key.setAttribute('aria-hidden', 'true');
      var group = h('div', {
        class: 'cmp-planets', role: 'group',
        'aria-label': label + T('侧行星选择', ' planet')
      });
      var chips = {};
      for (var i = 0; i < PLANETS.length; i++) {
        (function (p) {
          var b = h('button', {
            class: 'chip cmp-chip',
            type: 'button',
            'aria-pressed': 'false',
            title: p.en,
            text: p.name
          });
          b.addEventListener('click', function () { pick(side, p.id); });
          chips[p.id] = b;
          group.appendChild(b);
        })(PLANETS[i]);
      }
      row.appendChild(key);
      row.appendChild(group);
      sel.appendChild(row);
      rows[side] = { row: row, group: group, chips: chips, key: key };
    }

    buildRow('a');
    buildRow('b');

    var swapBtn = h('button', {
      class: 'cmp-swap', type: 'button',
      'aria-label': T('交换左右行星', 'Swap planets'),
      title: T('交换左右', 'Swap'),
      text: '⇄'
    });
    swapBtn.addEventListener('click', function () {
      var tmp = C.a; C.a = C.b; C.b = tmp;
      render();
    });
    sel.appendChild(swapBtn);

    function pick(side, id) {
      if (side === 'a') {
        C.a = id;
        if (C.b === id) C.b = (id === 'jupiter') ? 'earth' : 'mars';
      } else {
        C.b = id;
        if (C.a === id) C.a = (id === 'jupiter') ? 'earth' : 'mars';
      }
      render();
    }

    function syncChips() {
      for (var side in rows) {
        if (!Object.prototype.hasOwnProperty.call(rows, side)) continue;
        var chips = rows[side].chips;
        var cur = side === 'a' ? C.a : C.b;
        for (var id in chips) {
          if (!Object.prototype.hasOwnProperty.call(chips, id)) continue;
          var on = id === cur;
          chips[id].classList.toggle('is-on', on);
          chips[id].setAttribute('aria-pressed', on ? 'true' : 'false');
        }
        var p = byId(cur, PLANETS);
        setText(rows[side].key, side.toUpperCase());
        rows[side].key.title = p ? p.name : '';
      }
    }

    /* ============================================================
     * 读数 1 · 直径
     * ============================================================ */
    var sizeBlock = h('section', { class: 'cmp-block' });
    var sizeTitle = h('h3', { class: 'cmp-block-title', text: T('直径', 'Diameter') });
    var sizeLines = [];
    var barA = h('i', { class: 'cmp-bar-fill' });
    var barB = h('i', { class: 'cmp-bar-fill' });
    var sizeBars = h('div', { class: 'cmp-bars', 'aria-hidden': 'true' }, [
      h('div', { class: 'cmp-bars-row' }, [h('span', { class: 'cmp-bars-tag u-mono', text: 'A' }), h('div', { class: 'cmp-bar-track' }, [barA])]),
      h('div', { class: 'cmp-bars-row' }, [h('span', { class: 'cmp-bars-tag u-mono', text: 'B' }), h('div', { class: 'cmp-bar-track' }, [barB])])
    ]);
    var sizeNote = h('p', { class: 'cmp-note u-dim' });
    for (var sl = 0; sl < 2; sl++) {
      sizeLines.push(h('div', { class: 'cmp-line' }, [
        h('span', { class: 'cmp-name' }),
        h('b', { class: 'cmp-num u-mono' })
      ]));
    }
    var sizeFacts = h('p', { class: 'cmp-facts u-mono' });
    sizeBlock.appendChild(sizeTitle);
    for (var si = 0; si < sizeLines.length; si++) sizeBlock.appendChild(sizeLines[si]);
    sizeBlock.appendChild(sizeNote);
    sizeBlock.appendChild(sizeBars);
    sizeBlock.appendChild(sizeFacts);

    /* ============================================================
     * 读数 2 · 重力与重量
     * ============================================================ */
    var massInput = h('input', {
      class: 'cmp-mass-input u-mono', id: 'cmp-mass', type: 'number',
      min: '1', max: '300', step: '1', value: String(C.massKg), inputmode: 'decimal'
    });
    massInput.setAttribute('aria-label', T('输入体重，单位千克', 'Enter mass in kilograms'));

    var gBlock = h('section', { class: 'cmp-block' });
    var gTitle = h('h3', { class: 'cmp-block-title', text: T('表面重力与重量', 'Surface gravity and weight') });
    var massRow = h('div', { class: 'cmp-mass-row' }, [
      h('label', { class: 'u-mono', 'for': 'cmp-mass', text: T('体重', 'Mass') }),
      h('span', { class: 'cmp-mass-wrap' }, [massInput, h('span', { class: 'u-mono', text: 'kg' })])
    ]);
    var gRows = [];
    var gList = h('div', { class: 'cmp-weights' });
    for (var gi = 0; gi < 2; gi++) {
      var gFill = h('i', { class: 'cmp-bar-fill' });
      var gTrack = h('div', { class: 'cmp-bar-track' }, [gFill]);
      var gTag = h('span', { class: 'cmp-weight-tag u-mono' });
      var gName = h('span', { class: 'cmp-name' });
      var gVal = h('span', { class: 'cmp-num u-mono' });
      var gWeight = h('span', { class: 'cmp-weight-val u-mono' });
      var gLine = h('div', { class: 'cmp-weight' }, [
        h('div', { class: 'cmp-weight-head' }, [gTag, gName, gVal]),
        gTrack,
        gWeight
      ]);
      gRows.push({ fill: gFill, name: gName, val: gVal, weight: gWeight, tag: gTag });
      gList.appendChild(gLine);
    }
    var gSum = h('p', { class: 'cmp-note' });
    gBlock.appendChild(gTitle);
    gBlock.appendChild(massRow);
    gBlock.appendChild(gList);
    gBlock.appendChild(gSum);

    /* ============================================================
     * 读数 3 · 大气
     * ============================================================ */
    var atmoBlock = h('section', { class: 'cmp-block' });
    var atmoTitle = h('h3', { class: 'cmp-block-title', text: T('大气成分', 'Atmosphere') });
    var atmoRows = [];
    var atmoList = h('div', { class: 'cmp-atmo-rows' });
    for (var ai = 0; ai < 2; ai++) {
      var aName = h('span', { class: 'cmp-name' });
      var aMain = h('span', { class: 'cmp-atmo-main u-mono' });
      atmoRows.push({ name: aName, main: aMain });
      atmoList.appendChild(h('div', { class: 'cmp-atmo-row' }, [aName, aMain]));
    }
    var atmoNote = h('p', { class: 'cmp-note u-dim', text: T('百分比为体积比。气压与成分来自 NASA 行星事实页。', 'Percentages by volume. Pressure and composition from NASA planetary fact sheets.') });
    atmoBlock.appendChild(atmoTitle);
    atmoBlock.appendChild(atmoList);
    atmoBlock.appendChild(atmoNote);

    /* ---------- 组装 ---------- */
    var read = h('div', { class: 'cmp-read' }, [sizeBlock, gBlock, atmoBlock]);
    var foot = h('p', { class: 'cmp-foot u-dim', text: T('拖动旋转 · 滚轮缩放 · ←/→ 转向 · +/- 缩放 · Esc 复位', 'Drag to rotate · wheel to zoom · ←/→ turn · +/- zoom · Esc resets') });

    root.appendChild(head);
    root.appendChild(sel);
    root.appendChild(read);
    root.appendChild(foot);
    el.appendChild(root);

    /* ============================================================
     * 渲染
     * ============================================================ */
    function renderSize(pa, pb) {
      var dA = pa.diameterKm, dB = pb.diameterKm;
      var maxD = Math.max(dA, dB);
      setText(sizeLines[0].firstChild, pa.name + T('（A）', ' (A)'));
      setText(sizeLines[1].firstChild, pb.name + T('（B）', ' (B)'));
      setText(sizeLines[0].lastChild, fmtKm(dA));
      setText(sizeLines[1].lastChild, fmtKm(dB));
      barA.style.width = (dA / maxD * 100).toFixed(1) + '%';
      barB.style.width = (dB / maxD * 100).toFixed(1) + '%';

      var big = dA >= dB ? pa : pb;
      var small = dA >= dB ? pb : pa;
      var ratio = Math.max(dA, dB) / Math.min(dA, dB);
      var cap = ratio < 1.01
        ? T('两颗行星直径相同。', 'The two planets are the same size.')
        : T(big.name + '的直径是' + small.name + '的 ' + ratio.toFixed(2) + ' 倍。',
            big.en + ' is ' + ratio.toFixed(2) + '× wider than ' + small.en + '.');
      setText(sizeNote, cap + T(' 3D 球体按真实直径线性缩放，不做放大处理。', ' The 3D spheres use the true linear diameter ratio.'));
      setText(sizeFacts, T(
        '自转 ' + fmtHours(pa.dayHours) + ' · 公转 ' + fmtDays(pa.yearDays) + ' · 卫星 ' + pa.moons + ' 颗 · 平均 ' + pa.tempAvgC + ' °C',
        'Rotation ' + fmtHours(pa.dayHours) + ' · orbit ' + fmtDays(pa.yearDays) + ' · moons ' + pa.moons + ' · mean ' + pa.tempAvgC + ' °C'
      ));
      sizeFacts.setAttribute('title', T(
        pa.name + '：' + fmtHours(pa.dayHours) + '自转，' + fmtDays(pa.yearDays) + '公转；' +
        pb.name + '：' + fmtHours(pb.dayHours) + '自转，' + fmtDays(pb.yearDays) + '公转',
        pa.en + ': ' + fmtHours(pa.dayHours) + ' rotation, ' + fmtDays(pa.yearDays) + ' orbit; ' +
        pb.en + ': ' + fmtHours(pb.dayHours) + ' rotation, ' + fmtDays(pb.yearDays) + ' orbit'
      ));
    }

    function renderGravity(pa, pb) {
      var maxG = Math.max(pa.gravity, pb.gravity);
      var pair = [pa, pb];
      for (var i = 0; i < 2; i++) {
        var p = pair[i];
        var r = gRows[i];
        setText(r.tag, i === 0 ? 'A' : 'B');
        setText(r.name, p.name);
        setText(r.val, p.gravity.toFixed(2) + ' m/s²');
        r.fill.style.width = (p.gravity / maxG * 100).toFixed(1) + '%';
        var w = C.massKg * p.gravity;
        setText(r.weight, T('在' + p.name + '上：' + num(Math.round(w)) + ' N（' + (w / G0).toFixed(1) + ' kgf）',
          'On ' + p.en + ': ' + num(Math.round(w)) + ' N (' + (w / G0).toFixed(1) + ' kgf)'));
      }
      var earthKg = C.massKg * G0;
      setText(gSum, T(
        '同样 ' + C.massKg + ' kg 的质量：在' + pa.name + '上 ' + num(Math.round(C.massKg * pa.gravity)) +
        ' N，在' + pb.name + '上 ' + num(Math.round(C.massKg * pb.gravity)) +
        ' N。重量 = 质量 × 表面重力；1 kgf = 9.807 N，即地球上 ' + C.massKg + ' kg 的读数 ' + num(Math.round(earthKg)) + ' N。',
        'The same ' + C.massKg + ' kg mass weighs ' + num(Math.round(C.massKg * pa.gravity)) + ' N on ' + pa.en +
        ' and ' + num(Math.round(C.massKg * pb.gravity)) + ' N on ' + pb.en +
        '. Weight = mass × surface gravity; 1 kgf = 9.807 N, the weight of ' + C.massKg + ' kg on Earth.'
      ));
    }

    function renderAtmo(pa, pb) {
      var pair = [pa, pb];
      for (var i = 0; i < 2; i++) {
        var p = pair[i];
        var list = p.atmosphere || [];
        setText(atmoRows[i].name, p.name);
        if (!list.length) {
          setText(atmoRows[i].main, T('几乎无大气（外逸层）', 'Almost none (exosphere)'));
          continue;
        }
        var parts = [];
        for (var k = 0; k < list.length && k < 3; k++) {
          var it = list[k];
          parts.push(it.name + ' ' + (it.pct < 1 ? it.pct.toFixed(3) : it.pct.toFixed(2)) + '%');
        }
        setText(atmoRows[i].main, parts.join(' · '));
      }
    }

    function render() {
      syncChips();
      var pa = byId(C.a, PLANETS) || EARTH;
      var pb = byId(C.b, PLANETS) || EARTH;
      if (!pa || !pb) return;
      renderSize(pa, pb);
      renderGravity(pa, pb);
      renderAtmo(pa, pb);
    }

    massInput.addEventListener('input', function () {
      var v = parseFloat(massInput.value);
      if (!isFinite(v) || v <= 0) return;
      C.massKg = Math.min(300, Math.max(1, Math.round(v)));
      render();
    });
    massInput.addEventListener('change', function () {
      massInput.value = String(C.massKg);
      render();
    });

    render();

    return {
      update: function (p, o) {
        root.style.setProperty('--o', String(o));
      },
      reset: function () {
        C.a = 'earth';
        C.b = 'mars';
        C.massKg = 60;
        massInput.value = '60';
        render();
      }
    };
  });

})(window.COSMOS = window.COSMOS || {});
