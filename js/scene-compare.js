/* ============================================================
 * COSMOS ATLAS · scene-compare.js
 * 03 行星对比 · 两颗行星的 3D 真实贴图对比（stage: compare）
 *
 * 复用 02 章的行星外观：PLANET / ATMO / CLOUD / RING 着色器与 LOOK
 * 参数直接取自 scene-solarsystem.js（无 addons、无法共享模块），
 * 改动视觉时两边同步。贴图全部走 COSMOS.tex 共享缓存，
 * dispose 只释放本场景自建几何与材质，不释放缓存纹理。
 *
 * 比例：球体显示半径 = 0.9 × √(直径 / 木星直径)，最小值 0.085。
 *   —— 只压缩、不撒谎：开方后大小顺序与真实直径一致，
 *      读数（直径 / 重力 / 大气）由墙体控件给真实值。
 * 布局：A 在左、B 在右，两球外缘间距固定，相机随组合自动拉远。
 *
 * 状态：COSMOS.state.compare
 *   { a, b, tab, massKg }（a/b 由 feat-compare 写入，本场景只读）
 * L2：拖拽旋转 / 滚轮缩放 / 方向键旋转 + 缩放
 * L3：选择 A/B、尺寸 / 重力 / 大气读数（feat-compare）
 * ============================================================ */
(function (COSMOS) {
  'use strict';

  var THREE = window.THREE;
  var U = COSMOS.util;
  var TAU = Math.PI * 2;
  var DEG = Math.PI / 180;

  /* ============================================================
   * 行星外观参数（与 02 章 LOOK 同源；颜色与强度按物理性质设定）
   * ============================================================ */
  var LOOK = {
    mercury: {
      atmo: [0.78, 0.73, 0.66], atmoStrength: 0.08, tint: [1.0, 1.0, 1.0]
    },
    venus: {
      atmo: [1.0, 0.88, 0.62], atmoStrength: 0.55, tint: [1.04, 1.0, 0.90]
    },
    earth: {
      atmo: [0.32, 0.62, 1.0], atmoStrength: 0.82, tint: [1.0, 1.0, 1.0],
      ocean: 0.9, clouds: 1, cloudShadow: 0.45, night: 1
    },
    mars: {
      atmo: [0.96, 0.56, 0.38], atmoStrength: 0.22, tint: [1.04, 0.97, 0.92],
      ice: 1.0
    },
    jupiter: {
      atmo: [0.95, 0.86, 0.72], atmoStrength: 0.30, tint: [1.0, 0.99, 0.96],
      jupiter: 1, grs: 0.55,
      ring: { inner: 1.36, outer: 1.62, opacity: 0.10, tint: [0.72, 0.66, 0.58] }
    },
    saturn: {
      atmo: [0.98, 0.90, 0.68], atmoStrength: 0.26, tint: [1.02, 1.0, 0.94],
      ring: { inner: 1.28, outer: 2.34, opacity: 0.98, tex: 1, tint: [1.0, 0.93, 0.80] }
    },
    uranus: {
      atmo: [0.60, 0.92, 1.0], atmoStrength: 0.45, tint: [0.88, 1.0, 1.04],
      bands: 1, ring: { inner: 1.55, outer: 1.95, opacity: 0.10, tint: [0.62, 0.74, 0.82] }
    },
    neptune: {
      atmo: [0.42, 0.58, 1.0], atmoStrength: 0.50, tint: [0.86, 0.98, 1.10],
      bands: 1, ring: { inner: 1.60, outer: 2.05, opacity: 0.07, tint: [0.55, 0.65, 0.80] }
    }
  };

  /* ============================================================
   * 着色器（与 scene-solarsystem.js 同源，改动请两边同步）
   * ============================================================ */
  var GLSL_NOISE = [
    'float h31(vec3 p) {',
    '  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));',
    '  p *= 17.0;',
    '  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));',
    '}',
    'float vnoise(vec3 x) {',
    '  vec3 i = floor(x);',
    '  vec3 f = fract(x);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  return mix(',
    '    mix(mix(h31(i), h31(i + vec3(1.0, 0.0, 0.0)), f.x),',
    '        mix(h31(i + vec3(0.0, 1.0, 0.0)), h31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),',
    '    mix(mix(h31(i + vec3(0.0, 0.0, 1.0)), h31(i + vec3(1.0, 0.0, 1.0)), f.x),',
    '        mix(h31(i + vec3(0.0, 1.0, 1.0)), h31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);',
    '}',
    'float fbm3(vec3 p) {',
    '  float s = 0.0;',
    '  float a = 0.5;',
    '  for (int i = 0; i < 4; i++) {',
    '    s += a * vnoise(p);',
    '    p = p * 2.03 + vec3(11.7, 5.3, 1.9);',
    '    a *= 0.5;',
    '  }',
    '  return s;',
    '}'
  ].join('\n');

  var PLANET_VS = [
    'varying vec2 vUv;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'varying vec3 vObjPos;',
    'void main() {',
    '  vUv = uv;',
    '  vObjPos = position;',
    '  vNormalW = normalize(mat3(modelMatrix) * normal);',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var PLANET_FS = [
    'uniform sampler2D uMap;',
    'uniform sampler2D uNightMap;',
    'uniform sampler2D uCloudMap;',
    'uniform vec3 uSunPos;',
    'uniform vec3 uTint;',
    'uniform float uTime;',
    'uniform float uHover;',
    'uniform float uOcean;',
    'uniform float uCloudShadow;',
    'uniform float uCloudOffset;',
    'uniform float uIce;',
    'uniform float uBands;',
    'uniform float uGrs;',
    'varying vec2 vUv;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'varying vec3 vObjPos;',
    '#ifdef P_RING',
    'uniform sampler2D uRingMap;',
    'uniform vec3 uRingCenter;',
    'uniform vec3 uRingNormal;',
    'uniform float uRingInner;',
    'uniform float uRingOuter;',
    'float ringDensityAt(float k) {',
    '  vec4 t = texture2D(uRingMap, vec2(clamp(k, 0.002, 0.998), 0.5));',
    '  float dens = clamp(t.a, 0.0, 1.0) * (0.55 + 0.45 * clamp(t.r, 0.0, 1.0));',
    '  return clamp(dens, 0.0, 1.0);',
    '}',
    'float ringShadow(vec3 P) {',
    '  vec3 L = normalize(uSunPos - P);',
    '  float dn = dot(L, uRingNormal);',
    '  if (abs(dn) < 0.0008) return 1.0;',
    '  float t = dot(uRingCenter - P, uRingNormal) / dn;',
    '  if (t <= 0.0) return 1.0;',
    '  vec3 H = P + L * t;',
    '  float rad = length(H - uRingCenter);',
    '  if (rad < uRingInner || rad > uRingOuter) return 1.0;',
    '  float k = (rad - uRingInner) / (uRingOuter - uRingInner);',
    '  return 1.0 - ringDensityAt(k) * 0.85;',
    '}',
    '#endif',
    GLSL_NOISE,
    'void main() {',
    '  vec3 albedo = texture2D(uMap, vUv).rgb * uTint;',
    '  #ifdef P_JUPITER',
    '  float wx = fbm3(vObjPos * 6.0 + vec3(0.0, uTime * 0.006, 0.0)) - 0.5;',
    '  float wy = fbm3(vObjPos * 3.5 + vec3(uTime * 0.004, 0.0, 0.0)) - 0.5;',
    '  vec2 juv = vec2(vUv.x + wx * 0.009, vUv.y + wy * 0.015);',
    '  albedo = texture2D(uMap, juv).rgb * uTint;',
    '  float turb = fbm3(vec3(juv * vec2(13.0, 21.0), uTime * 0.010));',
    '  albedo *= 0.90 + 0.26 * turb;',
    '  vec2 g = (vUv - vec2(0.38, 0.62)) * vec2(7.0, 12.5);',
    '  float ge = length(g);',
    '  float gr = (1.0 - smoothstep(0.10, 1.0, ge)) * uGrs;',
    '  float sw = 0.5 + 0.5 * sin(ge * 9.0 - atan(g.y, g.x) * 2.0 + uTime * 0.10);',
    '  albedo = mix(albedo, vec3(0.62, 0.30, 0.18) * (0.75 + 0.5 * sw), clamp(gr, 0.0, 0.85));',
    '  #endif',
    '  #ifdef P_BANDS',
    '  float band = 0.5 + 0.5 * sin(vUv.y * 62.83 + (vnoise(vObjPos * 5.0) - 0.5) * 3.0);',
    '  albedo *= mix(vec3(1.0), vec3(0.86, 0.95, 1.06), uBands * band * 0.55);',
    '  #endif',
    '  #ifdef P_ICE',
    '  float lat = vObjPos.y;',
    '  float cn = (fbm3(vObjPos * 8.0) - 0.5) * 0.20;',
    '  float north = smoothstep(0.56, 0.90, lat + cn);',
    '  float south = smoothstep(0.60, 0.95, -lat + cn * 0.9);',
    '  float cap = max(north, south) * uIce;',
    '  albedo = mix(albedo, vec3(0.94, 0.96, 0.99), cap);',
    '  #endif',
    '  float clum = 0.0;',
    '  #ifdef P_CLOUDS',
    '  clum = dot(texture2D(uCloudMap, vec2(fract(vUv.x + uCloudOffset), vUv.y)).rgb,',
    '             vec3(0.299, 0.587, 0.114));',
    '  #endif',
    '  vec3 N = normalize(vNormalW);',
    '  vec3 L = normalize(uSunPos - vWorldPos);',
    '  vec3 V = normalize(cameraPosition - vWorldPos);',
    '  float nl = dot(N, L);',
    '  float day = smoothstep(-0.10, 0.24, nl);',
    '  float diff = pow(max(nl, 0.0), 0.85);',
    '  #ifdef P_RING',
    '  float rs = ringShadow(vWorldPos);',
    '  diff *= rs;',
    '  day *= mix(1.0, rs, 0.85);',
    '  #endif',
    '  #ifdef P_CLOUDS',
    '  diff *= 1.0 - uCloudShadow * smoothstep(0.16, 0.60, clum);',
    '  #endif',
    '  vec3 color = albedo * diff * vec3(1.06, 1.0, 0.94);',
    '  color += albedo * 0.030;',
    '  #ifdef P_OCEAN',
    '  vec3 Hv = normalize(L + V);',
    '  float water = smoothstep(0.03, 0.14, albedo.b - albedo.r);',
    '  float spec = pow(max(dot(N, Hv), 0.0), 56.0) * water * uOcean;',
    '  color += vec3(1.0, 0.94, 0.82) * spec * day;',
    '  #endif',
    '  #ifdef P_NIGHT',
    '  vec3 night = texture2D(uNightMap, vUv).rgb;',
    '  color += vec3(1.0, 0.80, 0.52) * night * (1.0 - smoothstep(-0.16, 0.10, nl)) * 1.15;',
    '  #endif',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.5);',
    '  color += vec3(0.14, 0.26, 0.46) * fres * uHover;',
    '  gl_FragColor = vec4(color, 1.0);',
    '}'
  ].join('\n');

  var ATMO_VS = [
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vNormalW = normalize(mat3(modelMatrix) * normal);',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var CLOUD_VS = [
    'varying vec2 vUv;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vUv = uv;',
    '  vNormalW = normalize(mat3(modelMatrix) * normal);',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var ATMO_FS = [
    'uniform vec3 uAtmoColor;',
    'uniform vec3 uSunPos;',
    'uniform float uAtmoStrength;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vec3 N = normalize(vNormalW);',
    '  vec3 V = normalize(cameraPosition - vWorldPos);',
    '  vec3 L = normalize(uSunPos - vWorldPos);',
    '  float fres = pow(1.0 - abs(dot(N, V)), 3.2);',
    '  float lit = smoothstep(-0.35, 0.40, dot(N, L));',
    '  float fwd = pow(max(dot(V, -L), 0.0), 5.0);',
    '  float a = fres * (0.35 + 0.85 * lit) + fwd * 0.20 * lit;',
    '  gl_FragColor = vec4(uAtmoColor * (0.9 + 0.6 * fwd), clamp(a, 0.0, 1.0) * uAtmoStrength);',
    '}'
  ].join('\n');

  var CLOUD_FS = [
    'uniform sampler2D uMap;',
    'uniform vec3 uSunPos;',
    'uniform float uOpacity;',
    'varying vec2 vUv;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  float m = dot(texture2D(uMap, vUv).rgb, vec3(0.299, 0.587, 0.114));',
    '  float dens = smoothstep(0.12, 0.55, m);',
    '  if (dens < 0.01) discard;',
    '  vec3 N = normalize(vNormalW);',
    '  vec3 L = normalize(uSunPos - vWorldPos);',
    '  float lit = smoothstep(-0.20, 0.35, dot(N, L));',
    '  vec3 col = mix(vec3(0.16, 0.20, 0.28), vec3(1.0, 1.0, 1.0), lit);',
    '  gl_FragColor = vec4(col, dens * uOpacity);',
    '}'
  ].join('\n');

  var RING_VS = [
    'varying vec2 vUv;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vUv = uv;',
    '  vNormalW = normalize(mat3(modelMatrix) * normal);',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var RING_FS = [
    'uniform sampler2D uMap;',
    'uniform float uUseTex;',
    'uniform float uStyle;',
    'uniform vec3 uTint;',
    'uniform vec3 uSunPos;',
    'uniform vec3 uPlanetPos;',
    'uniform float uPlanetR;',
    'uniform float uOpacity;',
    'varying vec2 vUv;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  float k = clamp(vUv.x, 0.0, 1.0);',
    '  vec3 base = uTint;',
    '  float dens;',
    '  if (uUseTex > 0.5) {',
    '    vec4 t = texture2D(uMap, vec2(k, 0.5));',
    '    base = t.rgb * uTint;',
    '    dens = clamp(t.a, 0.0, 1.0) * (0.55 + 0.45 * clamp(t.r, 0.0, 1.0));',
    '  } else {',
    '    float band = 0.0;',
    '    band += smoothstep(0.02, 0.06, k) * (1.0 - smoothstep(0.08, 0.12, k)) * 0.90;',
    '    band += smoothstep(0.30, 0.34, k) * (1.0 - smoothstep(0.38, 0.42, k)) * 0.55;',
    '    band += smoothstep(0.55, 0.58, k) * (1.0 - smoothstep(0.66, 0.70, k)) * 0.40;',
    '    dens = band * uStyle;',
    '  }',
    '  if (uUseTex < 0.5) {',
    '    float cass = smoothstep(0.530, 0.552, k) * (1.0 - smoothstep(0.596, 0.620, k));',
    '    float encke = smoothstep(0.905, 0.918, k) * (1.0 - smoothstep(0.925, 0.940, k));',
    '    dens *= 1.0 - cass * 0.94;',
    '    dens *= 1.0 - encke * 0.80;',
    '  }',
    '  dens *= 0.90 + 0.10 * sin(k * 220.0);',
    '  vec3 N = normalize(vNormalW);',
    '  vec3 L = normalize(uSunPos - vWorldPos);',
    '  vec3 V = normalize(cameraPosition - vWorldPos);',
    '  float ndl = abs(dot(N, L));',
    '  float lit = 0.30 + 0.70 * ndl;',
    '  vec3 oc = vWorldPos - uPlanetPos;',
    '  float b = dot(oc, L);',
    '  float c = dot(oc, oc) - uPlanetR * uPlanetR;',
    '  float disc = b * b - c;',
    '  float shadow = 1.0;',
    '  if (disc > 0.0) {',
    '    float tHit = -b - sqrt(disc);',
    '    if (tHit > 0.0) shadow = mix(0.06, 1.0, smoothstep(0.0, uPlanetR * 0.10, sqrt(disc)));',
    '  }',
    '  float grazing = abs(dot(N, V));',
    '  dens *= mix(0.55, 1.0, grazing);',
    '  float alpha = clamp(dens, 0.0, 1.0) * uOpacity;',
    '  if (alpha < 0.004) discard;',
    '  vec3 col = base * lit * shadow * (0.85 + 0.50 * (1.0 - grazing));',
    '  gl_FragColor = vec4(col, alpha);',
    '}'
  ].join('\n');

  /* ============================================================
   * 几何 / 纹理工厂（一次性构建，update 内零 new）
   * ============================================================ */

  /* 环几何：径向 uv（0 内缘 → 1 外缘），单位是"行星半径倍数" */
  function ringGeometry(inner, outer, segments) {
    var seg = segments || 128;
    var vcount = (seg + 1) * 2;
    var pos = new Float32Array(vcount * 3);
    var uv = new Float32Array(vcount * 2);
    var nor = new Float32Array(vcount * 3);
    var idx = [];
    for (var i = 0; i <= seg; i++) {
      var a = i / seg * TAU;
      var ca = Math.cos(a), sa = Math.sin(a);
      var vi = i * 6;
      pos[vi] = ca * inner;
      pos[vi + 1] = 0;
      pos[vi + 2] = sa * inner;
      pos[vi + 3] = ca * outer;
      pos[vi + 4] = 0;
      pos[vi + 5] = sa * outer;
      uv[i * 4] = 0;
      uv[i * 4 + 1] = 0.5;
      uv[i * 4 + 2] = 1;
      uv[i * 4 + 3] = 0.5;
      nor[vi + 1] = 1;
      nor[vi + 4] = 1;
    }
    for (i = 0; i < seg; i++) {
      var a0 = i * 2, b0 = i * 2 + 1, a1 = (i + 1) * 2, b1 = (i + 1) * 2 + 1;
      idx.push(a0, a1, b0, b0, a1, b1);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setIndex(idx);
    return geo;
  }

  /* 土星环贴图：优先真实环贴图，缺失时程序化一条带缝的径向条带 */
  var PROC_RING = null;

  function smooth01(x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return x * x * (3 - 2 * x);
  }

  function smoothBand(k, a, b, f) {
    return smooth01((k - a + f) / (2 * f)) * (1 - smooth01((k - b + f) / (2 * f)));
  }

  function makeProcRingTexture() {
    return U.tex.canvasTexture(1024, 4, function (ctx, w) {
      var img = ctx.createImageData(w, 4);
      for (var x = 0; x < w; x++) {
        var k = x / (w - 1);
        var dens = 0.30;
        dens += 0.55 * smoothBand(k, 0.05, 0.24, 0.02);
        dens += 0.75 * smoothBand(k, 0.26, 0.52, 0.02);
        dens += 0.85 * smoothBand(k, 0.56, 0.90, 0.02);
        dens += 0.55 * smoothBand(k, 0.93, 0.99, 0.01);
        dens *= 1.0 - 0.94 * smoothBand(k, 0.530, 0.596, 0.012);
        dens *= 1.0 - 0.85 * smoothBand(k, 0.905, 0.940, 0.008);
        dens *= 0.90 + 0.10 * Math.sin(k * 180.0);
        var c = 0.72 + 0.28 * Math.sin(k * 90.0 + 1.3);
        var r = 236 * c, g = 214 * c, b = 176 * c;
        for (var y = 0; y < 4; y++) {
          var o = (y * w + x) * 4;
          img.data[o] = r;
          img.data[o + 1] = g;
          img.data[o + 2] = b;
          img.data[o + 3] = Math.round(Math.min(1, dens) * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
    }, { srgb: true });
  }

  function ringTexture() {
    if (COSMOS.TEX && COSMOS.TEX.saturn_ring) return U.tex.load('saturn_ring');
    if (!PROC_RING) PROC_RING = makeProcRingTexture();
    return PROC_RING;
  }

  /* ============================================================
   * 舞台工厂：compare
   * ============================================================ */
  COSMOS.registerStage('compare', function (ctx) {
    var low = ctx.quality === 'low';
    var D = COSMOS.DATA || {};
    var planets = [];
    var i, id;

    (D.planets || []).forEach(function (p) {
      if (p && p.id && LOOK[p.id]) planets.push(p);
    });
    if (!planets.length) return null;

    /* ---- 尺寸基准：所有候选行星里最大的直径（木星） ---- */
    var diaMax = 1;
    var byId = {};
    for (i = 0; i < planets.length; i++) {
      if (planets[i].diameterKm > diaMax) diaMax = planets[i].diameterKm;
      byId[planets[i].id] = planets[i];
    }

    /* 显示半径：0.9 × 直径比 —— 真实线性比例，木星 0.9、地球 0.082、水星 0.031。
     * 不做平方根压缩：两球的直径比与数据表完全一致，水星对木星会小到只剩一个点，
     * 这正是要看见的事实，看不清时用滚轮推近。 */
    function sizeOf(p) {
      if (!p) return 0.3;
      return Math.max(0.02, 0.9 * Math.max(p.diameterKm, 1) / diaMax);
    }

    var scene = new THREE.Scene();
    var camera = U.makeCamera(46, ctx.aspect || 1);
    var width = ctx.width || 1;
    var height = ctx.height || 1;

    /* 固定方位的主光源（不是太阳真实方位；图注说明"方位光"） */
    var SUN_POS = new THREE.Vector3(5.5, 3.2, 7.0);
    var SUN_UNIFORM = { value: SUN_POS };
    var TIME_UNIFORM = { value: 0 };

    var stars = COSMOS.builders.makeStarfield({ count: low ? 1200 : 2400, rMin: 30, rMax: 80 });
    scene.add(stars);

    /* 相机状态：yaw 绕 Y，pitch 抬升，dist 由轨道半径 */
    var LIMIT = { pitchMin: -0.60, pitchMax: 1.05, distMin: 0.30, distMax: 20 };
    var cam = { yaw: 0, pitch: 0.16, dist: 4.6, distTarget: 4.6 };
    var vy = 0, vp = 0;

    /* 屏幕偏移：控制台是底部横向面板，两球要落在面板上方的中右区域；
     * 横向不偏（球心约在 46%/91%），纵向把球心抬到约 42% 屏高。
     * 注意 setViewOffset 的 sx/sy 是视口窗口在整图上的位置：
     * sx 为正 → 画面内容右移，sy 为正 → 内容上移（已实测）。 */
    function applyViewShift() {
      /* 横向构图交给世界平移（见 relayout 的 shiftX），视口只负责纵向抬升；
       * 窄屏文案与面板更挤，球带几乎在正中 */
      var sy = width < 900 ? 0 : height * 0.10;
      camera.setViewOffset(width, height, 0, sy, width, height);
    }

    /* ---- 行星外观材质（与 02 章 makePlanetMaterial 同源） ---- */
    function planetMap(p) {
      if (p.texture && COSMOS.TEX && COSMOS.TEX[p.texture]) return U.tex.load(p.texture);
      return U.tex.load('mercury');
    }

    function makePlanetMaterial(p, look) {
      var defines = {};
      if (look.ocean) defines.P_OCEAN = 1;
      if (look.clouds) defines.P_CLOUDS = 1;
      if (look.night) defines.P_NIGHT = 1;
      if (look.ice) defines.P_ICE = 1;
      if (look.bands) defines.P_BANDS = 1;
      if (look.jupiter) defines.P_JUPITER = 1;
      if (look.ring && look.ring.tex) defines.P_RING = 1;

      var isEarth = p.id === 'earth';
      var uniforms = {
        uMap: { value: planetMap(p) },
        uNightMap: { value: isEarth ? U.tex.load('earth_night') : planetMap(p) },
        uCloudMap: { value: isEarth ? U.tex.load('earth_clouds') : planetMap(p) },
        uSunPos: SUN_UNIFORM,
        uTint: { value: new THREE.Vector3(look.tint[0], look.tint[1], look.tint[2]) },
        uTime: TIME_UNIFORM,
        uHover: { value: 0 },
        uOcean: { value: look.ocean || 0 },
        uCloudShadow: { value: look.cloudShadow || 0 },
        uCloudOffset: { value: 0 },
        uIce: { value: look.ice || 0 },
        uBands: { value: look.bands || 0 },
        uGrs: { value: look.grs || 0 }
      };
      if (defines.P_RING) {
        uniforms.uRingMap = { value: ringTexture() };
        uniforms.uRingCenter = { value: new THREE.Vector3(0, 0, 0) };
        uniforms.uRingNormal = { value: new THREE.Vector3(0, 1, 0) };
        uniforms.uRingInner = { value: 1 };
        uniforms.uRingOuter = { value: 2 };
      }
      return new THREE.ShaderMaterial({
        uniforms: uniforms,
        defines: defines,
        vertexShader: PLANET_VS,
        fragmentShader: PLANET_FS
      });
    }

    function makeAtmoMaterial(look) {
      return new THREE.ShaderMaterial({
        uniforms: {
          uAtmoColor: { value: new THREE.Vector3(look.atmo[0], look.atmo[1], look.atmo[2]) },
          uSunPos: SUN_UNIFORM,
          uAtmoStrength: { value: look.atmoStrength || 0 }
        },
        vertexShader: ATMO_VS,
        fragmentShader: ATMO_FS,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
    }

    function makeCloudMaterial() {
      return new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: U.tex.load('earth_clouds') },
          uSunPos: SUN_UNIFORM,
          uOpacity: { value: 0.62 }
        },
        vertexShader: CLOUD_VS,
        fragmentShader: CLOUD_FS,
        transparent: true,
        depthWrite: false
      });
    }

    function makeRingMaterial(look) {
      var useTex = look.ring.tex ? 1 : 0;
      return new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: useTex ? ringTexture() : U.tex.load('sun') },
          uUseTex: { value: useTex },
          uStyle: { value: 1 },
          uTint: { value: new THREE.Vector3(look.ring.tint[0], look.ring.tint[1], look.ring.tint[2]) },
          uSunPos: SUN_UNIFORM,
          uPlanetPos: { value: new THREE.Vector3(0, 0, 0) },
          uPlanetR: { value: 1 },
          uOpacity: { value: look.ring.opacity || 1 }
        },
        vertexShader: RING_VS,
        fragmentShader: RING_FS,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });
    }

    /* ---- 预建全部候选行星：切换只改可见性 / 位置 / 缩放，不重建几何 ---- */
    var seg = low ? 30 : 52;
    var sphereGeo = new THREE.SphereGeometry(1, seg, Math.max(18, seg >> 1));
    var atmoGeo = new THREE.SphereGeometry(1, low ? 20 : 32, Math.max(12, low ? 14 : 22));

    var recs = [];
    for (i = 0; i < planets.length; i++) {
      var pd = planets[i];
      var look = LOOK[pd.id] || LOOK.mercury;
      var rec = {
        id: pd.id,
        data: pd,
        look: look,
        baseR: sizeOf(pd),
        rCur: 0,
        spin: i * 0.7,
        cloudOffset: 0,
        tiltRad: (pd.tilt || 0) * DEG,
        pivot: new THREE.Object3D(),
        tilt: new THREE.Object3D(),
        mesh: null, atmo: null, clouds: null, ring: null,
        mat: null, ringMat: null, ringGeo: null
      };
      rec.tilt.rotation.z = rec.tiltRad;

      rec.mat = makePlanetMaterial(pd, look);
      rec.mesh = new THREE.Mesh(sphereGeo, rec.mat);
      rec.tilt.add(rec.mesh);

      if (look.atmoStrength > 0.02) {
        rec.atmo = new THREE.Mesh(atmoGeo, makeAtmoMaterial(look));
        rec.tilt.add(rec.atmo);
      }
      if (look.clouds) {
        rec.clouds = new THREE.Mesh(atmoGeo, makeCloudMaterial());
        rec.tilt.add(rec.clouds);
      }
      if (look.ring) {
        rec.ringGeo = ringGeometry(look.ring.inner, look.ring.outer, low ? 96 : 160);
        rec.ringMat = makeRingMaterial(look);
        rec.ring = new THREE.Mesh(rec.ringGeo, rec.ringMat);
        rec.ring.renderOrder = 1;
        rec.tilt.add(rec.ring);
      }

      rec.pivot.add(rec.tilt);
      rec.pivot.visible = false;
      scene.add(rec.pivot);
      recs.push(rec);
    }

    /* ---- 布局：A 左、B 右，两球外缘间距固定 ---- */
    var layout = { rA: 0.3, rB: 0.3, xa: -0.6, xb: 0.6, recA: null, recB: null };
    var shownA = '';
    var shownB = '';

    function relayout(instant) {
      var pa = byId[shownA] || planets[0];
      var pb = byId[shownB] || planets[1] || planets[0];
      var ra = sizeOf(pa), rb = sizeOf(pb);
      var gap = 0.06 + 0.30 * Math.min(ra, rb);
      layout.rA = ra;
      layout.rB = rb;
      layout.recA = null;
      layout.recB = null;
      for (var k = 0; k < recs.length; k++) {
        if (recs[k].id === pa.id) layout.recA = recs[k];
        if (recs[k].id === pb.id) layout.recB = recs[k];
      }

      /* 相机距离：大屏让大球直径约占屏高 26%（受 nav 与底部面板之间的 44% 带约束），
       * 窄屏改为铺满屏宽（此时文案在上、面板在下，横向是全部可用空间）。 */
      var narrow = width < 900;
      var maxR = Math.max(ra, rb);
      var need = ra + rb + gap + (narrow ? 0.10 : 0.38);
      var vHalf = Math.tan(camera.fov * DEG * 0.5);
      var hHalf = vHalf * camera.aspect;
      /* 窄屏横向是唯一命脉：两球+间隙铺满约 60% 屏宽（实测校准） */
      var dW = narrow
        ? (ra + rb + gap) / (2 * 1.38 * hHalf)
        : need / hHalf;
      var bigFill = narrow ? 0.18 : 0.26;
      var dH = maxR / (bigFill * vHalf);
      cam.distTarget = U.clamp(Math.max(dW, dH), LIMIT.distMin, LIMIT.distMax);

      /* 世界平移：大屏把两球包围盒的中心推到 70% 屏宽处，让出左侧文案栏；
       * 窄屏居中。1 NDC = dist * hHalf 世界单位，不走 setViewOffset 的 sx。 */
      var xa0 = -(ra + gap);
      var xb0 = rb + gap;
      var targetCenter = narrow ? 0.0 : 0.40;
      var shiftX = targetCenter * cam.distTarget * hHalf - (xa0 + xb0) * 0.5;
      layout.xa = xa0 + shiftX;
      layout.xb = xb0 + shiftX;

      if (instant) {
        cam.dist = cam.distTarget;
        if (layout.recA) {
          layout.recA.pivot.position.x = layout.xa;
          layout.recA.rCur = ra;
        }
        if (layout.recB) {
          layout.recB.pivot.position.x = layout.xb;
          layout.recB.rCur = rb;
        }
      }
    }

    function syncState() {
      var S = COSMOS.state;
      var cs = S.compare;
      if (!cs) {
        cs = { a: 'earth', b: 'mars', tab: 'size', massKg: 60 };
        S.compare = cs;
      }
      if (!byId[cs.a]) cs.a = 'earth';
      if (!byId[cs.b]) cs.b = 'mars';
      if (cs.a === cs.b) cs.b = (cs.a === 'jupiter') ? 'earth' : 'jupiter';
      if (cs.a !== shownA || cs.b !== shownB) {
        shownA = cs.a;
        shownB = cs.b;
        relayout(true);
      }
    }

    syncState();
    if (!shownA) { shownA = 'earth'; shownB = 'mars'; relayout(true); }
    applyViewShift();

    /* ---- 输入 → 相机 ---- */
    function readInput(dt) {
      var input = ctx.input;
      if (!input) return;
      var dragged = false;

      if (input.dragging && !input.uiTarget) {
        cam.yaw -= input.dx * 0.005;
        cam.pitch = U.clamp(cam.pitch + input.dy * 0.004, LIMIT.pitchMin, LIMIT.pitchMax);
        vy = -input.dx * 0.005;
        vp = input.dy * 0.004;
        dragged = true;
      }
      if (!dragged && (vy !== 0 || vp !== 0)) {
        /* 松手惯性：600ms 衰减到约 12% */
        cam.yaw += vy * dt * 60;
        cam.pitch = U.clamp(cam.pitch + vp * dt * 60, LIMIT.pitchMin, LIMIT.pitchMax);
        var dampK = Math.exp(-dt * 3.6);
        vy *= dampK;
        vp *= dampK;
        if (Math.abs(vy) < 1e-5) vy = 0;
        if (Math.abs(vp) < 1e-5) vp = 0;
      }
      if (input.wheel && !input.uiTarget) {
        cam.distTarget = U.clamp(cam.distTarget * Math.exp(input.wheel * 0.0012), LIMIT.distMin, LIMIT.distMax);
      }
      if (input.pinch && !input.uiTarget) {
        cam.distTarget = U.clamp(cam.distTarget / (1 + input.pinch * 0.9), LIMIT.distMin, LIMIT.distMax);
      }
      if (input.keys) {
        var keys = input.keys;
        if (keys['ArrowLeft'] || keys['a']) cam.yaw += dt * 0.9;
        if (keys['ArrowRight'] || keys['d']) cam.yaw -= dt * 0.9;
        if (keys['ArrowUp'] || keys['w']) cam.pitch = U.clamp(cam.pitch + dt * 0.55, LIMIT.pitchMin, LIMIT.pitchMax);
        if (keys['ArrowDown'] || keys['s']) cam.pitch = U.clamp(cam.pitch - dt * 0.55, LIMIT.pitchMin, LIMIT.pitchMax);
        if (keys['+'] || keys['=']) cam.distTarget = U.clamp(cam.distTarget * Math.exp(-dt * 1.6), LIMIT.distMin, LIMIT.distMax);
        if (keys['-'] || keys['_']) cam.distTarget = U.clamp(cam.distTarget * Math.exp(dt * 1.6), LIMIT.distMin, LIMIT.distMax);
      }
    }

    /* ---- 主循环 ---- */
    var _rec;

    function update(t, dt, p) {
      if (!(dt > 0)) dt = 0.016;
      if (dt > 0.12) dt = 0.12;

      syncState();
      TIME_UNIFORM.value = t;

      readInput(dt);

      /* 入场推镜：p 0.10 → 0.86 时 1.28 → 1.0 */
      var introP = U.clamp((p - 0.10) / 0.76, 0, 1);
      var introMul = 1.28 - 0.28 * introP;

      cam.dist += (cam.distTarget - cam.dist) * (1 - Math.exp(-dt * 4.0));

      /* 行星：可见性 / 位置 / 显示半径 / 自转 / 环 */
      for (i = 0; i < recs.length; i++) {
        _rec = recs[i];
        var isA = _rec === layout.recA;
        var isB = _rec === layout.recB;
        _rec.pivot.visible = isA || isB;
        if (!(isA || isB)) continue;

        var tx = isA ? layout.xa : layout.xb;
        var tr = isA ? layout.rA : layout.rB;
        _rec.pivot.position.x += (tx - _rec.pivot.position.x) * (1 - Math.exp(-dt * 7.0));
        _rec.rCur += (tr - _rec.rCur) * (1 - Math.exp(-dt * 7.0));
        if (_rec.rCur < 0.001) _rec.rCur = tr;

        var r = _rec.rCur;
        _rec.mesh.scale.setScalar(r);
        if (_rec.atmo) _rec.atmo.scale.setScalar(r * 1.045);
        if (_rec.clouds) _rec.clouds.scale.setScalar(r * 1.018);
        if (_rec.ring) _rec.ring.scale.setScalar(r);

        /* 自转：真实恒星日比例（地球约 20 秒一圈），金星极慢、木星最快 */
        var dayHours = Math.abs(_rec.data.dayHours || 24);
        if (dayHours < 0.1) dayHours = 24;
        _rec.spin += dt * TAU / (20 * (dayHours / 24));
        _rec.mesh.rotation.y = _rec.spin;
        if (_rec.clouds) {
          _rec.cloudOffset += dt * 0.012;
          _rec.clouds.rotation.y = _rec.spin * 1.03 + 0.10;
          _rec.mat.uniforms.uCloudOffset.value = _rec.cloudOffset;
        }

        if (_rec.ringMat) {
          _rec.ringMat.uniforms.uPlanetPos.value.copy(_rec.pivot.position);
          _rec.ringMat.uniforms.uPlanetR.value = r;
        }
        if (_rec.mat.uniforms.uRingCenter) {
          _rec.mat.uniforms.uRingCenter.value.copy(_rec.pivot.position);
          _rec.mat.uniforms.uRingNormal.value.set(-Math.sin(_rec.tiltRad), Math.cos(_rec.tiltRad), 0);
          _rec.mat.uniforms.uRingInner.value = r * _rec.look.ring.inner;
          _rec.mat.uniforms.uRingOuter.value = r * _rec.look.ring.outer;
        }
      }

      /* 相机 */
      var camDist = cam.dist * introMul;
      var cp = Math.cos(cam.pitch);
      camera.position.set(
        Math.sin(cam.yaw) * cp * camDist,
        Math.sin(cam.pitch) * camDist,
        Math.cos(cam.yaw) * cp * camDist
      );
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();

      if (stars.material && stars.material.uniforms && stars.material.uniforms.uTime) {
        stars.material.uniforms.uTime.value = t;
      }
    }

    /* ---- 生命周期 ---- */
    function resize(w, h) {
      width = w;
      height = h;
      U.fitCamera(camera, 46, w / Math.max(h, 1));
      applyViewShift();
      relayout(false);
    }

    function enter() {
      cam.yaw = 0;
      cam.pitch = 0.16;
      vy = 0;
      vp = 0;
      relayout(false);
    }

    function leave() {}

    function reset() {
      cam.yaw = 0;
      cam.pitch = 0.16;
      vy = 0;
      vp = 0;
      relayout(false);
      cam.distTarget = U.clamp(cam.distTarget, LIMIT.distMin, LIMIT.distMax);
      return true;
    }

    function dispose() {
      for (var k = 0; k < recs.length; k++) {
        var r = recs[k];
        if (r.ringGeo) r.ringGeo.dispose();
        if (r.mat) r.mat.dispose();
        if (r.ringMat) r.ringMat.dispose();
        if (r.atmo) r.atmo.material.dispose();
        if (r.clouds) r.clouds.material.dispose();
        /* 贴图属于 COSMOS.tex 共享缓存，不在此释放 */
      }
      sphereGeo.dispose();
      atmoGeo.dispose();
    }

    return {
      scene: scene,
      camera: camera,
      arrowKeys: true,
      update: update,
      resize: resize,
      enter: enter,
      leave: leave,
      reset: reset,
      dispose: dispose
    };
  });
})(window.COSMOS);
