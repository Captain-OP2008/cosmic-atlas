#!/usr/bin/env node
/*!
 * tools/smoke.js — COSMOS ATLAS 12 章回归自测（Node，零依赖、零网络）
 *
 * 运行：node tools/smoke.js
 * 全 PASS/WARN 退出码 0；任一 FAIL 退出码 1。
 *
 * 覆盖（对应 AGENTS.md §5.4 / §7 里可以静态验证的条目）：
 *   · index.html 的 12 个 section[data-stage] 与 js/ 中的 registerStage 一一对应
 *   · 12 章 content 注册齐全、必备字段完整、lead 长度与营销词
 *   · 英文层（data-en.js / content-en.js）12 章覆盖，且主标题不含 CJK
 *   · 背景音乐已接入（index.html #music-toggle / #bgm / js/music.js，两首曲目本地打包）
 *   · 零网络：无外链 script/link、无 fetch/XMLHttpRequest、无 ESM
 *   · 行星贴图按需注入：index.html 不静态加载 tex-solar.js / tex-moons.js，
 *     boot.js 有 TEX_STAGES 注入逻辑
 *
 * 注意：本脚本只做静态与数据层检查，不替代 ship 前的真机 12 章走查。
 */
'use strict';

var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.join(__dirname, '..');
var results = [];
function ok(name, detail) { results.push({ s: 'PASS', n: name, d: detail || '' }); }
function warn(name, detail) { results.push({ s: 'WARN', n: name, d: detail || '' }); }
function fail(name, detail) { results.push({ s: 'FAIL', n: name, d: detail || '' }); }
function check(name, cond, detail) { cond ? ok(name, detail) : fail(name, detail); }

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function listJs(dir) {
  var d = path.join(ROOT, dir);
  return fs.readdirSync(d).filter(function (f) { return /\.js$/.test(f); }).map(function (f) {
    return path.join(dir, f).replace(/\\/g, '/');
  });
}
var CJK = /[\u4e00-\u9fff]/;

/* ============================================================
 * 1. index.html 结构
 * ============================================================ */
var html = read('index.html');
var sectionRe = /<section[^>]*data-stage="([^"]+)"[^>]*data-num="([^"]+)"[^>]*data-name="([^"]+)"/g;
var stages = [];
var m;
while ((m = sectionRe.exec(html))) stages.push({ stage: m[1], num: m[2], name: m[3] });

check('index.html 有 12 个 data-stage 章节', stages.length === 12, '实际 ' + stages.length);
check('00–11 章号连续', stages.map(function (s) { return s.num; }).join(',') ===
  '00,01,02,03,04,05,06,07,08,09,10,11', stages.map(function (s) { return s.num; }).join(','));

/* 每个 stage 名都必须有 js/ 文件注册 */
function readScripts(h) {
  var out = [];
  var re = /<script[^>]*src="([^"]+)"/g;
  var x;
  while ((x = re.exec(h))) out.push(x[1]);
  return out;
}
var allJs = readScripts(html);
var jsText = listJs('js').map(function (f) { return read(f); }).join('\n');
stages.forEach(function (s) {
  var re = new RegExp("registerStage\\('" + s.stage + "'");
  check('stage 已注册：' + s.stage, re.test(jsText), '');
});

/* 12 个 stage 文件都在 index.html 的 script 列表里（tex 例外见下一条） */
allJs.forEach(function (src) {
  check('index.html 引用的脚本存在：' + src, fs.existsSync(path.join(ROOT, src)), '');
});

/* ============================================================
 * 2. 音频移除 / 零网络 / 零 ESM
 * ============================================================ */
check('index.html 含音乐开关', /id="music-toggle"/.test(html), '');
check('index.html 含 audio 元素', /<audio id="bgm"/.test(html), '');
check('index.html 引用 js/music.js', /<script src="js\/music\.js"/.test(html), '');
var cssText = read('css/main.css') + read('css/solar.css') + read('css/solar-sky.css') +
  read('css/collision.css') + read('css/deep.css') + read('css/cosmos.css') + read('css/human.css');
check('CSS 含音乐开关样式', /\.music-toggle\s*\{/.test(cssText), '');
var jsAll = listJs('js').map(function (f) { return read(f); }).join('\n');
check('music.js 含两首曲目', /cosmic-horizons\.mp3[\s\S]*cosmic-horizons-2\.mp3/.test(read('js/music.js')), '');
check('JS 无旧音频模块残留', !/COSMOS_AUDIO|audio-ambient|AmbientAudio/.test(jsAll), '');

check('index.html 无外链 script/link', !/<(script|link)[^>]*(src|href)="https?:/.test(html), '');
check('JS 无 fetch/XHR', !/\bfetch\s*\(|XMLHttpRequest/.test(jsAll), '');
check('JS 无 ESM import/export', !/^\s*(import|export)\b/m.test(jsAll), '');

/* ============================================================
 * 3. 行星贴图按需注入
 * ============================================================ */
check('index.html 不静态加载 tex-solar.js', !/tex-solar\.js/.test(html), '');
check('index.html 不静态加载 tex-moons.js', !/tex-moons\.js/.test(html), '');
var boot = read('js/boot.js');
check('boot.js 含 TEX_STAGES 注入表', /TEX_STAGES\s*=/.test(boot), '');
check('boot.js 含 ensureTextures', /function ensureTextures\s*\(/.test(boot), '');
check('boot.js 含 stage 常驻半径（keepRadius）', /keepRadius\s*:/.test(boot), '');

/* ============================================================
 * 4. content 层（中 / 英）
 * ============================================================ */
function makeSandbox(lang) {
  var win = {
    COSMOS: {
      DATA: {},
      i18n: { lang: lang, T: function (zh) { return zh; } },
      CONTENT: {},
      stages: {},
      stageOrder: [],
      addContent: function (id, obj) { this.CONTENT[id] = obj; },
      registerWidget: function () {},
      registerStage: function (id) { this.stages[id] = 1; },
      on: function () {},
      emit: function () {}
    }
  };
  return { window: win, console: console };
}
var CONTENT_FILES = ['js/data.js', 'js/data-en.js', 'js/content-core.js', 'js/content-solar.js',
  'js/content-deep.js', 'js/content-cosmos.js', 'js/content-human.js', 'js/content-collision.js',
  'js/content-en.js'];

function loadContent(lang) {
  var box = makeSandbox(lang);
  CONTENT_FILES.forEach(function (f) {
    try {
      vm.runInNewContext(read(f), box, { filename: f });
    } catch (e) {
      fail('content 加载失败：' + f + '（' + lang + '）', String(e && e.message || e));
    }
  });
  return box.window.COSMOS;
}

var zh = loadContent('zh');
var en = loadContent('en');
var zhIds = Object.keys(zh.CONTENT);
var enIds = Object.keys(en.CONTENT);

check('中文 content 注册 12 章', zhIds.length >= 12, '实际 ' + zhIds.length + '：' + zhIds.join(','));
check('中文 content 章号覆盖 00–11',
  zhIds.map(function (id) { return zh.CONTENT[id].num; }).sort().join(',') ===
  '00,01,02,03,04,05,06,07,08,09,10,11', '');

var MARKETING = /炸裂|震撼|逆天|史诗级|惊爆|绝美到窒息/;
zhIds.forEach(function (id) {
  var c = zh.CONTENT[id] || {};
  var missing = ['num', 'title', 'titleEn', 'lead', 'paragraphs'].filter(function (k) {
    return c[k] === undefined || c[k] === null || (Array.isArray(c[k]) && !c[k].length);
  });
  check('content 字段完整：' + id, missing.length === 0, '缺 ' + missing.join(','));
  if (typeof c.lead === 'string' && c.lead.length > 40) {
    warn('lead 超 40 字：' + id, 'len=' + c.lead.length);
  }
  var text = JSON.stringify(c);
  check('无营销词：' + id, !MARKETING.test(text), '');
});

check('英文 content 注册 12 章', enIds.length >= 12, '实际 ' + enIds.length);
enIds.forEach(function (id) {
  var c = en.CONTENT[id] || {};
  check('英文主标题无中文：' + id, typeof c.title === 'string' && c.title.length > 0 && !CJK.test(c.title), c.title || '');
  check('英文正文非空：' + id, Array.isArray(c.paragraphs) && c.paragraphs.length > 0, '');
});

/* ============================================================
 * 5. 输出
 * ============================================================ */
var pass = 0, warns = 0, fails = 0;
results.forEach(function (r) {
  if (r.s === 'PASS') pass++;
  else if (r.s === 'WARN') warns++;
  else fails++;
  var line = '[' + r.s + '] ' + r.n + (r.d ? '  —  ' + r.d : '');
  if (r.s !== 'PASS') console.log(line);
});
console.log('');
console.log('────────────────────────────────────────');
console.log('PASS ' + pass + '   WARN ' + warns + '   FAIL ' + fails);
if (fails > 0) {
  console.log('失败项：');
  results.filter(function (r) { return r.s === 'FAIL'; }).forEach(function (r) {
    console.log('  · ' + r.n + (r.d ? ' — ' + r.d : ''));
  });
}
process.exit(fails > 0 ? 1 : 0);
