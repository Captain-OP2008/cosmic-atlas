/* ============================================================
 * COSMOS ATLAS · 01「宇宙总览」— 可观测宇宙（stage: overview）· v5
 * ------------------------------------------------------------
 * 一句话：站在我们自己的位置，把可观测宇宙环视一圈。
 *
 * 画面（艺术化示意，距离经过压缩）：
 *   - 相机放在可观测宇宙的中心（也就是我们所在的位置），向任意方向环视；
 *   - 主景：约 15 万颗星系按宇宙网分布——节点、纤维、空洞；颜色来自
 *     「光出发得越早，我们看到得越红」：近处蓝白、中段暖白、最远处橙红，
 *     越远越暗，让画面有纵深；
 *   - 背景：半径 460 的程序化球壳，模拟宇宙微波背景——大爆炸后 38 万年
 *     放出的第一缕自由光，今天只剩 2.725 K 的余温。球壳上有一块约 7° 的
 *     冷斑（Eridanus 方向，2013 年 Planck 确认），只有转到那个角度才看得见；
 *   - 极缓慢的整体自转 + 每颗星系独立的呼吸闪烁，不重建几何。
 *
 * 交互（§3.2 L2）：
 *   - 拖拽 360° 环视（松手惯性）；滚轮 / 双指 / +/- 缩放；
 *   - ←→↑↓ 与 wasd 键盘环视；Esc 复位；
 *   - 点击 3 个标签展开说明（Tab + Enter/Space 等价，三通道一致）。
 *
 * 数据口径（js/data.js）：
 *   - 宇宙年龄 137.87 ± 0.20 亿年、可观测宇宙半径 465 亿光年、
 *     微波背景温度 2.725 K、暗能量 68.3%（Planck 2018）；
 *   - 光行时间与共动距离不是一回事：光走了约 138 亿年，但空间在途中
 *     膨胀，所以光源今天离我们约 465 亿光年。
 *   - 本场景为示意：星系位置与球壳半径经过压缩，不表示真实方位。
 * ============================================================ */
(function (COSMOS) {
  'use strict';

  const THREE = window.THREE;
  const T = (COSMOS.i18n && COSMOS.i18n.T) || function (zh) { return zh; };
  const U = COSMOS.util;
  const TAU = Math.PI * 2;
  const GL = COSMOS.GLSL || {};

  const FOV = 58;
  /* 球壳半径：远到看不出「近大远小」，只留斑驳的暖光当背景 */
  const R_SHELL = 460;
  /* 我们周围留一段空，避免离相机太近的星系被拉成模糊的光斑 */
  const R_MIN = 26;
  const R_MAX = 292;

  /* 红移色带：近 → 蓝白 / 中 → 暖白 / 远 → 橙 / 最远 → 红 */
  const C_NEAR = [0.58, 0.74, 1.00];
  const C_MID  = [1.00, 0.93, 0.80];
  const C_FAR  = [1.00, 0.58, 0.30];
  const C_RED  = [0.92, 0.28, 0.14];

  /* ---------- 星系点云着色器 ---------- */
  const GAL_VS = `
    attribute float aSize;
    attribute vec3  aColor;
    attribute float aPhase;
    uniform float uPR;
    uniform float uTime;
    uniform float uTwinkle;
    varying vec3  vColor;
    varying float vA;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      float dist = max(-mv.z, 1.0);
      // 屏幕点径：近处大、远处小；最小 1px，避免远处细成一根针
      float px = aSize * uPR * (360.0 / dist);
      gl_PointSize = clamp(px, 1.0 * uPR, 22.0 * uPR);
      // 极缓的呼吸：每颗星系自己的节拍
      float tw = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * 0.55 + aPhase * 6.28318));
      // 距离衰减：越远越暗，与「越远越红」叠加出纵深感
      float fall = clamp(1.0 - dist / 520.0, 0.30, 1.0);
      vColor = aColor;
      vA = tw * fall;
    }
  `;
  const GAL_FS = `
    varying vec3  vColor;
    varying float vA;
    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float r = length(c) * 2.0;
      if (r > 1.0) discard;
      float core = pow(1.0 - r, 2.4);
      float halo = (1.0 - r) * 0.22;
      gl_FragColor = vec4(vColor * (core + halo), vA * (core * 0.92 + halo));
    }
  `;

  /* ---------- 宇宙微波背景球壳着色器 ---------- */
  const CMB_VS = `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const CMB_FS = `
    ${GL.noise || ''}
    ${GL.fbm || ''}
    uniform float uTime;
    uniform float uFade;
    varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      // 大尺度温度涨落 + 中尺度斑块，缓慢流动
      vec3 q = d * 4.2 + vec3(uTime * 0.007, -uTime * 0.005, uTime * 0.006);
      float n1 = fbm3(q);
      float n2 = fbm3(q * 3.4 + n1 * 1.1);
      float grain = 0.5 + 0.5 * snoise(d * 96.0 + uTime * 0.02);

      float warm = smoothstep(-0.30, 0.85, n1 * 0.70 + n2 * 0.30);
      float hot  = pow(smoothstep(0.30, 0.98, warm), 3.2);
      float cool = smoothstep(0.40, 0.95, -n2);

      // Eridanus 冷斑：2013 年 Planck 确认的微波背景冷斑，约 7°
      float spotDot = dot(d, normalize(vec3(0.55, -0.26, -0.82)));
      float coldSpot = smoothstep(0.985, 0.997, spotDot);

      // 底色近黑；暖斑是「余温」，不是彩色灯带
      vec3 col = vec3(0.0022, 0.0034, 0.0090);
      col += vec3(0.065, 0.024, 0.008) * warm * 0.55;
      col += vec3(0.150, 0.055, 0.016) * hot;
      col = mix(col, vec3(0.004, 0.008, 0.026), cool * 0.45);
      col = mix(col, vec3(0.0012, 0.0020, 0.0060), coldSpot * 0.92);
      col *= 0.90 + 0.22 * grain;

      gl_FragColor = vec4(col * uFade, 1.0);
    }
  `;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function mix3(out, a, b, t) {
    out[0] = a[0] + (b[0] - a[0]) * t;
    out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }

  /* 距离 → 色带：越远越红 */
  function redshiftColor(out, r) {
    const t = U.clamp((r - 40) / (R_MAX - 40), 0, 1);
    if (t < 0.42) return mix3(out, C_NEAR, C_MID, t / 0.42);
    if (t < 0.78) return mix3(out, C_MID, C_FAR, (t - 0.42) / 0.36);
    return mix3(out, C_FAR, C_RED, (t - 0.78) / 0.22);
  }

  COSMOS.registerStage('overview', function (ctx) {
    const isLow = ctx.quality === 'low';
    const isMed = ctx.quality === 'medium';
    const rnd = mulberry32(0x5EED12);

    const scene = new THREE.Scene();
    // 纯黑底：可观测宇宙外面没有「背景」，只剩微波背景那一层光
    scene.background = new THREE.Color(0x000000);
    const camera = U.makeCamera(FOV, ctx.aspect || 1);
    camera.near = 0.5;
    camera.far = 4000;
    camera.position.set(0, 0, 0);
    camera.zoom = 1;
    camera.updateProjectionMatrix();

    const tmpC = [0, 0, 0];
    const tmpV = new THREE.Vector3();

    /* ============================================================
     * 1. 宇宙网：节点 + 纤维 + 空洞
     * ============================================================ */
    const gPos = [];
    const gCol = [];
    const gSize = [];
    const gPhase = [];
    function pushGalaxy(x, y, z, size, bri) {
      const r = Math.sqrt(x * x + y * y + z * z);
      redshiftColor(tmpC, r);
      gPos.push(x, y, z);
      gCol.push(tmpC[0] * bri, tmpC[1] * bri, tmpC[2] * bri);
      gSize.push(size);
      gPhase.push(rnd());
    }

    /* 三个「地标」方向：标签必须指向真实存在的结构，不能悬空。
     * cluster：近处一个星系团（半径 96）；web：中距一个纤维节点（半径 186）；
     * cmb：微波背景球壳上的 Eridanus 冷斑（与着色器里的方向一致）。 */
    const SHOW_CLUSTER = new THREE.Vector3(0.16, -0.03, -0.987).normalize().multiplyScalar(96);
    const SHOW_WEB = new THREE.Vector3(0.46, 0.24, -0.855).normalize().multiplyScalar(186);
    const SPOT_DIR = new THREE.Vector3(0.55, -0.26, -0.82).normalize();
    const CMB_ANCHOR = SPOT_DIR.clone().multiplyScalar(R_SHELL - 6);

    const NODE_N = isLow ? 64 : (isMed ? 84 : 100);
    const nodes = [];
    nodes.push({ p: SHOW_CLUSTER, mass: 1.0, sigma: 7.5 });
    nodes.push({ p: SHOW_WEB, mass: 0.8, sigma: 6.5 });
    for (let i = 0; i < NODE_N; i++) {
      // 球内采样，半径略向外偏：中心（我们附近）本来就该稀一些
      const u = Math.pow(rnd(), 0.62);
      const r = R_MIN + (R_MAX - R_MIN) * u;
      const th = rnd() * TAU;
      const ph = Math.acos(2 * rnd() - 1);
      nodes.push({
        p: new THREE.Vector3(
          Math.sin(ph) * Math.cos(th) * r,
          Math.cos(ph) * r * 0.92,
          Math.sin(ph) * Math.sin(th) * r
        ),
        mass: 0.28 + Math.pow(rnd(), 2.2) * 1.0,
        sigma: 4.0 + rnd() * 10.0
      });
    }

    // 节点处：一团高斯分布的星系
    const nodePerMass = isLow ? 130 : (isMed ? 180 : 240);
    for (let ni = 0; ni < nodes.length; ni++) {
      const nd = nodes[ni];
      const cnt = Math.round(nodePerMass * nd.mass);
      const sig = nd.sigma;
      for (let k = 0; k < cnt; k++) {
        // 三次均匀和近似高斯，比 Box-Muller 快，够用
        const dx = (rnd() + rnd() + rnd() - 1.5) * sig;
        const dy = (rnd() + rnd() + rnd() - 1.5) * sig * 0.8;
        const dz = (rnd() + rnd() + rnd() - 1.5) * sig;
        pushGalaxy(
          nd.p.x + dx, nd.p.y + dy, nd.p.z + dz,
          0.65 + Math.pow(rnd(), 2.0) * 1.45,
          1.05 + rnd() * 1.20
        );
      }
    }

    /* 纤维：每个节点连到最近的 2–3 个节点，沿二次贝塞尔曲线撒点。
     * 这是「宇宙网」最容易被认出来的形态：几条亮带把节点串起来。 */
    const linkSet = {};
    const links = [];
    for (let i = 0; i < nodes.length; i++) {
      const ds = [];
      for (let j = 0; j < nodes.length; j++) {
        if (j === i) continue;
        ds.push([nodes[j].p.distanceTo(nodes[i].p), j]);
      }
      ds.sort(function (a, b) { return a[0] - b[0]; });
      const kk = 2 + (rnd() < 0.4 ? 1 : 0);
      for (let n = 0; n < kk && n < ds.length; n++) {
        const j = ds[n][1];
        const key = i < j ? i + ':' + j : j + ':' + i;
        if (linkSet[key]) continue;
        linkSet[key] = 1;
        links.push([i, j]);
      }
    }

    const sampleBase = isLow ? 140 : (isMed ? 220 : 300);
    const samplePerUnit = isLow ? 0.9 : (isMed ? 1.5 : 2.2);
    for (let li = 0; li < links.length; li++) {
      const a = nodes[links[li][0]].p;
      const b = nodes[links[li][1]].p;
      const dist = a.distanceTo(b);
      // 控制点：中点再往垂直方向弯一下，纤维才不是一根直棍
      let rx = rnd() - 0.5, ry = rnd() - 0.5, rz = rnd() - 0.5;
      const rl = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
      const bend = dist * (0.14 + rnd() * 0.24);
      const cx = (a.x + b.x) * 0.5 + rx / rl * bend;
      const cy = (a.y + b.y) * 0.5 + ry / rl * bend;
      const cz = (a.z + b.z) * 0.5 + rz / rl * bend;
      const samples = Math.round(sampleBase + dist * samplePerUnit);
      for (let s = 0; s < samples; s++) {
        const t = rnd();
        const it = 1 - t;
        const px = it * it * a.x + 2 * it * t * cx + t * t * b.x;
        const py = it * it * a.y + 2 * it * t * cy + t * t * b.y;
        const pz = it * it * a.z + 2 * it * t * cz + t * t * b.z;
        // 横向抖动：纤维有厚度，不是一维线
        const jr = 1.4 + rnd() * 3.2;
        const jth = rnd() * TAU;
        const jph = Math.acos(2 * rnd() - 1);
        pushGalaxy(
          px + Math.sin(jph) * Math.cos(jth) * jr,
          py + Math.cos(jph) * jr,
          pz + Math.sin(jph) * Math.sin(jth) * jr,
          0.50 + Math.pow(rnd(), 2.2) * 1.15,
          0.87 + rnd() * 1.10
        );
      }
    }

    /* 空洞里的流浪星系：数量多、亮度低，只负责把空间填满、不出结构性亮点 */
    const dustN = isLow ? 16000 : (isMed ? 32000 : 48000);
    const dPos = [];
    const dCol = [];
    const dSize = [];
    const dPhase = [];
    for (let i = 0; i < dustN; i++) {
      const u = Math.pow(rnd(), 0.85);
      const r = R_MIN + 8 + u * (R_MAX - R_MIN);
      const th = rnd() * TAU;
      const ph = Math.acos(2 * rnd() - 1);
      const x = Math.sin(ph) * Math.cos(th) * r;
      const y = Math.cos(ph) * r;
      const z = Math.sin(ph) * Math.sin(th) * r;
      redshiftColor(tmpC, r);
      const b = 0.34 + rnd() * 0.70;
      dPos.push(x, y, z);
      dCol.push(tmpC[0] * b, tmpC[1] * b, tmpC[2] * b);
      dSize.push(0.35 + rnd() * 0.75);
      dPhase.push(rnd());
    }

    function makePoints(posArr, colArr, sizeArr, phaseArr, twinkle) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3));
      g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(colArr), 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(sizeArr), 1));
      g.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(phaseArr), 1));
      const m = new THREE.ShaderMaterial({
        uniforms: {
          uPR: { value: ctx.pixelRatio || 1 },
          uTime: { value: 0 },
          uTwinkle: { value: twinkle }
        },
        vertexShader: GAL_VS,
        fragmentShader: GAL_FS,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
      const pts = new THREE.Points(g, m);
      pts.frustumCulled = false;
      return pts;
    }

    /* ============================================================
     * 2. 宇宙微波背景：程序化球壳
     * ============================================================ */
    const cmbMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uFade: { value: 1.0 }
      },
      vertexShader: CMB_VS,
      fragmentShader: CMB_FS,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false
    });
    const cmbShell = new THREE.Mesh(new THREE.SphereGeometry(R_SHELL, 96, 64), cmbMat);
    cmbShell.frustumCulled = false;
    cmbShell.renderOrder = 0;

    const webPts = makePoints(gPos, gCol, gSize, gPhase, 0.16);
    webPts.renderOrder = 2;
    const dustPts = makePoints(dPos, dCol, dSize, dPhase, 0.10);
    dustPts.renderOrder = 1;

    const group = new THREE.Group();
    group.add(cmbShell, dustPts, webPts);
    scene.add(group);

    /* ============================================================
     * 3. 标签：星系团 / 宇宙网 / 微波背景（标题固定层）
     * ============================================================ */
    const LABELS = [
      {
        key: 'cluster',
        name: '星系团', note: 'GALAXY CLUSTER',
        nameEn: 'Galaxy Cluster', noteEn: '星系团',
        pos: SHOW_CLUSTER.clone(),
        desc: '上千个星系被引力束缚在一起，在宇宙网里像一座亮岛。可见物质只占其中一小部分，其余是暗物质和高温气体。',
        descEn: 'A thousand galaxies bound by gravity — a bright island in the cosmic web. Visible matter is a small part; most of the mass is dark matter and hot gas.',
        photo: 'assets/photos/overview-cluster.jpg',
        photoCap: 'Abell 1689 星系团 · 哈勃空间望远镜',
        photoCapEn: 'Abell 1689 galaxy cluster · Hubble Space Telescope',
        credit: 'NASA / ESA / STScI'
      },
      {
        key: 'web',
        name: '宇宙网', note: 'COSMIC WEB',
        nameEn: 'Cosmic Web', noteEn: '宇宙网',
        pos: SHOW_WEB.clone(),
        desc: '星系不是均匀撒开的：引力把它们拉成纤维与节点，中间留下直径数亿光年的空洞。这是目前尺度最大的已知结构。',
        descEn: 'Galaxies are not scattered evenly. Gravity has drawn them into filaments and nodes, leaving voids hundreds of millions of light-years across — the largest known structure in the universe.',
        photo: 'assets/photos/galaxy-deepfield.jpg',
        photoCap: '哈勃超深空 · 约一万个星系',
        photoCapEn: 'Hubble Ultra Deep Field · about 10,000 galaxies',
        credit: 'NASA / ESA / STScI'
      },
      {
        key: 'cmb',
        name: '宇宙微波背景', note: 'THE CMB',
        nameEn: 'Cosmic Microwave Background', noteEn: '宇宙微波背景',
        pos: CMB_ANCHOR.clone(),
        desc: '最古老的一层光：大爆炸后 38 万年，宇宙刚变得透明时放出，今天只剩 2.725 K。Eridanus 方向有一块约 7° 的冷斑（2013 年 Planck 确认）——转过去找找。',
        descEn: 'The oldest light: released 380,000 years after the Big Bang, when the universe first became transparent. Today it is 2.725 K. Toward Eridanus lies a cold spot about 7° across (confirmed by Planck in 2013) — turn and find it.',
        photo: 'assets/photos/overview-cmb.jpg',
        photoCap: 'WMAP 九年全天图 · 2.725 K',
        photoCapEn: 'WMAP nine-year all-sky map · 2.725 K',
        credit: 'NASA / WMAP Science Team'
      }
    ];

    const labelRoot = document.createElement('div');
    labelRoot.className = 'ov-labels';
    // 不整层 aria-hidden：每个标签自身是键盘可聚焦的按钮（Enter/Space 展开说明），§3.3 三通道等价
    if (ctx.section) ctx.section.appendChild(labelRoot);

    const titleEl = document.createElement('div');
    titleEl.className = 'ov-title';
    const titleZh = document.createElement('b');
    titleZh.className = 'ov-title-zh';
    titleZh.textContent = T('可观测宇宙', 'OBSERVABLE UNIVERSE');
    const titleEn = document.createElement('i');
    titleEn.className = 'ov-title-en';
    titleEn.textContent = T('OBSERVABLE UNIVERSE', '可观测宇宙');
    titleEl.appendChild(titleZh);
    titleEl.appendChild(titleEn);
    labelRoot.appendChild(titleEl);

    function buildLabel(item) {
      const el = document.createElement('div');
      el.className = 'ov-label';
      const dot = document.createElement('span');
      dot.className = 'ov-dot';
      const txt = document.createElement('span');
      txt.className = 'ov-txt';
      const nm = document.createElement('b');
      nm.className = 'ov-name';
      nm.textContent = T(item.name, item.nameEn);
      const en = document.createElement('i');
      en.className = 'ov-en';
      en.textContent = T(item.note, item.noteEn);
      txt.appendChild(nm);
      txt.appendChild(en);
      el.appendChild(dot);
      el.appendChild(txt);
      const tip = document.createElement('span');
      tip.className = 'ov-tip';
      // 真实照片：点击放大到灯箱（NASA/ESA 公共领域，来源见 README）
      const shot = document.createElement('button');
      shot.className = 'ov-photo';
      shot.type = 'button';
      const shotImg = document.createElement('img');
      shotImg.src = item.photo;
      shotImg.alt = T(item.photoCap, item.photoCapEn);
      shotImg.loading = 'lazy';
      shotImg.decoding = 'async';
      const shotCap = document.createElement('span');
      shotCap.className = 'ov-photo-cap';
      shotCap.textContent = T(item.photoCap, item.photoCapEn);
      shot.appendChild(shotImg);
      shot.appendChild(shotCap);
      shot.addEventListener('click', function (e) {
        e.stopPropagation();
        if (COSMOS.UI && COSMOS.UI.openLightbox) {
          COSMOS.UI.openLightbox(item.photo,
            T(item.photoCap + ' · ' + item.credit, item.photoCapEn + ' · ' + item.credit));
        }
      });
      tip.appendChild(shot);
      const tipTxt = document.createElement('span');
      tipTxt.className = 'ov-tip-txt';
      tipTxt.textContent = T(item.desc, item.descEn);
      tip.appendChild(tipTxt);
      el.appendChild(tip);
      item.tipEl = tip;
      // 键盘等价：Tab 可聚焦，Enter/Space 展开/收起说明
      el.setAttribute('role', 'button');
      el.tabIndex = 0;
      el.setAttribute('aria-expanded', 'false');
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleLabel(item);
        }
      });
      labelRoot.appendChild(el);
      item.el = el;
      item.active = false;
      item.right = false;
    }
    for (let i = 0; i < LABELS.length; i++) buildLabel(LABELS[i]);

    function hideTips(except) {
      for (let i = 0; i < LABELS.length; i++) {
        const L = LABELS[i];
        if (L === except) continue;
        L.active = false;
        L.el.classList.remove('is-open');
        if (!except) L.el.classList.remove('is-dim');
        L.el.setAttribute('aria-expanded', 'false');
      }
    }

    function toggleLabel(L) {
      const on = !L.active;
      hideTips(L);
      L.active = on;
      L.el.classList.remove('is-dim');
      L.el.classList.toggle('is-open', on);
      L.el.setAttribute('aria-expanded', on ? 'true' : 'false');
      // 卡片打开时其他标签压暗，避免说明卡与标签文字互相遮挡
      for (let i = 0; i < LABELS.length; i++) {
        const O = LABELS[i];
        if (O !== L) O.el.classList.toggle('is-dim', on);
      }
    }

    /* ============================================================
     * 4. 交互：环视 / 缩放 / 点击标签
     * ============================================================ */
    const view = {
      yaw: 0.0, pitch: 0.08,
      vy: 0, vp: 0,
      zoom: 1, zoomTarget: 1
    };
    const LIMIT = { pitch: 1.15, zoomMin: 0.62, zoomMax: 2.0 };
    /* 分栏布局：整体把画面向右挪，让主体落在右侧空白区 */
    const VIEW_SHIFT = { x: -0.108, y: 0.018 };

    function applyViewShift(w, h) {
      if (!camera.setViewOffset) return;
      const sx = Math.round(w * VIEW_SHIFT.x);
      const sy = Math.round(h * VIEW_SHIFT.y);
      camera.setViewOffset(w, h, sx, sy, w, h);
    }

    function reset() {
      view.yaw = 0.0;
      view.pitch = 0.08;
      view.zoomTarget = 1;
      view.vy = 0; view.vp = 0;
      hideTips(null);
    }

    const tmpAnchor = new THREE.Vector3();

    /* 锚点从结构空间 -> 世界空间再投影：与 group 的旋转/缩放严格同步 */
    function projectLabel(L, w, h) {
      tmpAnchor.copy(L.pos).applyMatrix4(group.matrixWorld);
      return U.project(camera, tmpAnchor, w, h);
    }

    /* 左侧文案安全区：标签不要压住正文（匹配 .ch-copy 宽度 min(400px, 34vw)） */
    function safeLeft(w) {
      if (w < 861) return 0;
      return Math.max(20, Math.min(w * 0.05, 96)) + Math.min(400, w * 0.34) + 14;
    }

    function handleClick(click) {
      // 点开着的说明卡内部（讲解文字 / 照片按钮）不收起，交给卡内控件
      const openTip = labelRoot.querySelector('.ov-label.is-open .ov-tip');
      if (openTip) {
        const tr = openTip.getBoundingClientRect();
        if (click.x >= tr.left && click.x <= tr.right && click.y >= tr.top && click.y <= tr.bottom) return;
      }
      // 用标签子元素（文字块 / 圆点）的实际盒模型命中：标签容器是 0×0 的
      // 绝对定位锚点，用容器 rect 或「距锚点 < 46px」都会点不中文字。
      for (let i = 0; i < LABELS.length; i++) {
        const L = LABELS[i];
        if (!L.el.classList.contains('is-visible')) continue;
        const r = L.el.querySelector('.ov-txt').getBoundingClientRect();
        const d = L.el.querySelector('.ov-dot').getBoundingClientRect();
        const hitTxt = click.x >= r.left - 8 && click.x <= r.right + 8 &&
                       click.y >= r.top - 8 && click.y <= r.bottom + 8;
        const hitDot = click.x >= d.left - 10 && click.x <= d.right + 10 &&
                       click.y >= d.top - 10 && click.y <= d.bottom + 10;
        if (hitTxt || hitDot) { toggleLabel(L); return; }
      }
      hideTips(null);
    }

    // 本场景被激活的累计时间：只随本章 update 增长，与页面全局时间解耦
    let runTime = 0;

    function update(t, dt, p) {
      if (!isFinite(t)) t = 0;
      if (!isFinite(dt) || dt <= 0) dt = 1 / 60;
      if (dt > 0.1) dt = 0.1;
      const inp = ctx.input;
      const rm = ctx.reduceMotion;
      const pp = U.ease.inOutSine(U.clamp(isFinite(p) ? p : 0, 0, 1));
      let pendingClick = null;

      if (inp) {
        const kk = inp.keys || {};
        if (inp.dragging && !inp.uiTarget) {
          view.yaw -= inp.dx * 0.0040;
          view.pitch = U.clamp(view.pitch + inp.dy * 0.0030, -LIMIT.pitch, LIMIT.pitch);
          view.vy = -inp.dx * 0.0040;
          view.vp = inp.dy * 0.0030;
        } else if (!inp.down) {
          view.yaw += view.vy;
          view.pitch = U.clamp(view.pitch + view.vp, -LIMIT.pitch, LIMIT.pitch);
          const decay = Math.exp(-dt * 3.2);
          view.vy *= decay;
          view.vp *= decay;
        }
        const kYaw = (kk.ArrowLeft || kk.a ? 1 : 0) - (kk.ArrowRight || kk.d ? 1 : 0);
        if (kYaw !== 0) {
          view.yaw += kYaw * 0.80 * dt;
          view.vy = kYaw * 0.80;
        }
        const kPitch = (kk.ArrowUp || kk.w ? 1 : 0) - (kk.ArrowDown || kk.s ? 1 : 0);
        if (kPitch !== 0) {
          view.pitch = U.clamp(view.pitch + kPitch * 0.55 * dt, -LIMIT.pitch, LIMIT.pitch);
          view.vp = kPitch * 0.55;
        }
        if (kk['+'] || kk['=']) view.zoomTarget = U.clamp(view.zoomTarget * Math.exp(0.9 * dt), LIMIT.zoomMin, LIMIT.zoomMax);
        if (kk['-']) view.zoomTarget = U.clamp(view.zoomTarget * Math.exp(-0.9 * dt), LIMIT.zoomMin, LIMIT.zoomMax);
        if (inp.pinch && !inp.uiTarget) view.zoomTarget = U.clamp(view.zoomTarget * (1 + inp.pinch * 0.9), LIMIT.zoomMin, LIMIT.zoomMax);
        if (inp.wheel) view.zoomTarget = U.clamp(view.zoomTarget * (1 - inp.wheel * 0.0011), LIMIT.zoomMin, LIMIT.zoomMax);
        if (inp.wheelCtrl) view.zoomTarget = U.clamp(view.zoomTarget * (1 - inp.wheelCtrl * 0.0013), LIMIT.zoomMin, LIMIT.zoomMax);
        if (inp.click) pendingClick = inp.click;
      }

      // 静态宇宙：不做自动漂移/自转，画面由用户操作驱动
      view.zoom += (view.zoomTarget - view.zoom) * Math.min(1, dt * 6.0);

      // 相机固定在中心，只改朝向：这就是「以我们为中心的可观测宇宙」
      const cp = Math.cos(view.pitch);
      camera.lookAt(
        Math.sin(view.yaw) * cp,
        Math.sin(view.pitch),
        -Math.cos(view.yaw) * cp
      );

      // 缩放：zoom + 章节入场时轻微推近（p 从 0.10 推到 0.86）
      const zNow = view.zoom * (0.94 + 0.06 * pp);
      if (Math.abs(camera.zoom - zNow) > 1e-4) {
        camera.zoom = zNow;
        camera.updateProjectionMatrix();
      }

      // 静态宇宙：宇宙网本体不自转，避免标签随（不可见的）旋转漂移
      const breathe = (0.972 + 0.028 * pp) * (1 + (rm ? 0 : Math.sin(t * 0.11) * 0.0025));
      group.scale.setScalar(breathe);

      // 标签投影先刷新本帧矩阵；否则会滞后一帧（拖动时表现为错位/发飘）
      group.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();

      runTime += dt;
      webPts.material.uniforms.uTime.value = runTime;
      dustPts.material.uniforms.uTime.value = runTime;
      cmbMat.uniforms.uTime.value = runTime;
      cmbMat.uniforms.uFade.value = 0.62 + 0.38 * pp;

      if (pendingClick) handleClick(pendingClick);

      // 标签跟随投影
      const w = ctx.width, h = ctx.height;
      const sl = safeLeft(w);
      for (let i = 0; i < LABELS.length; i++) {
        const L = LABELS[i];
        const s = projectLabel(L, w, h);
        if (!s.visible || s.x < sl || s.x > w - 12 || s.y < 110 || s.y > h - 12) {
          L.el.classList.remove('is-visible');
          continue;
        }
        const tr = 'translate3d(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px,0)';
        if (L.el.style.transform !== tr) L.el.style.transform = tr;
        if (!L.el.classList.contains('is-visible')) L.el.classList.add('is-visible');
        // 靠右的标签翻转文字与说明，避免越出屏幕
        const right = s.x > w * 0.62;
        if (L.right !== right) {
          L.right = right;
          L.el.classList.toggle('is-right', right);
        }
        // 说明卡向下会出屏时向上翻（CMB 标签靠近底部，卡高约 300px）
        const tipUp = s.y > h - 340;
        if (L.tipUp !== tipUp) {
          L.tipUp = tipUp;
          if (L.tipEl) L.tipEl.classList.toggle('is-up', tipUp);
        }
      }
    }

    function resize(w, h) {
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      applyViewShift(w, h);
      const pr = ctx.pixelRatio || 1;
      webPts.material.uniforms.uPR.value = pr;
      dustPts.material.uniforms.uPR.value = pr;
    }
    resize(ctx.width, ctx.height);

    return {
      scene: scene,
      camera: camera,
      arrowKeys: true,
      update: update,
      resize: resize,
      reset: reset,
      bloom: { strength: 0.85, radius: 0.70, threshold: 0.74 },
      dispose: function () {
        scene.traverse(function (o) {
          if (o.geometry) o.geometry.dispose();
          if (o.material && o.material.dispose) o.material.dispose();
          if (o.material && o.material.map && o.material.map.dispose) o.material.map.dispose();
        });
        if (labelRoot && labelRoot.parentNode) labelRoot.parentNode.removeChild(labelRoot);
      }
    };
  });
})(window.COSMOS = window.COSMOS || {});
