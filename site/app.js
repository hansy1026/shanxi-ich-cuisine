import { OFFICIAL_RESOURCES, SCENES, SHANXI_CITIES } from './data.js?v=9';
import { ShanxiSoundscape } from './audio.js?v=9';
import { createCraftController } from './craft-games.js?v=9';

const params = new URLSearchParams(window.location.search);
const IS_SCREENSHOT = params.get('screenshot') === '1';
const FORCED_P = params.has('p') ? clamp01(parseFloat(params.get('p'))) : null;
const REDUCED_MOTION =
  params.get('reducedMotion') === '1' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE_POINTER = window.matchMedia('(pointer: coarse)').matches;

if (IS_SCREENSHOT) {
  document.body.classList.add('screenshot-mode');
}

const state = {
  targetP: FORCED_P ?? 0,
  currentP: FORCED_P ?? 0,
  pointerX: 0,
  pointerY: 0,
  targetPointerX: 0,
  targetPointerY: 0,
  activeSceneIndex: 0,
  stamps: new Set(),
  currentDossierIndex: 1,
  // 封面入场电影动画进度 (0 -> 1)，screenshot / reducedMotion / 非封面直跳时直接置 1
  introT: IS_SCREENSHOT || REDUCED_MOTION || (FORCED_P !== null && FORCED_P > 0.02) ? 1 : 0,
  introStartTime: null,
  introRunning: false,
  rafId: null,
};

// 9 幕精确时间轴 [enterStart, restStart, restEnd, exitEnd]
// 每幕转场窗口宽 0.060，停留窗口宽 0.060（对应 1180vh 轨道约 70vh 舒展赏味空间）
const WINDOWS = [
  { id: 's0', enterStart: 0.0,   restStart: 0.0,   restEnd: 0.045, exitEnd: 0.105, transition: 'split-doors' },
  { id: 's1', enterStart: 0.045, restStart: 0.105, restEnd: 0.165, exitEnd: 0.225, transition: 'blade-sweep' },
  { id: 's2', enterStart: 0.165, restStart: 0.225, restEnd: 0.285, exitEnd: 0.345, transition: 'sweep-right' },
  { id: 's3', enterStart: 0.285, restStart: 0.345, restEnd: 0.405, exitEnd: 0.465, transition: 'drop-curtain' },
  { id: 's4', enterStart: 0.405, restStart: 0.465, restEnd: 0.525, exitEnd: 0.585, transition: 'sweep-right' },
  { id: 's5', enterStart: 0.525, restStart: 0.585, restEnd: 0.645, exitEnd: 0.705, transition: 'bloom-push' },
  { id: 's6', enterStart: 0.645, restStart: 0.705, restEnd: 0.765, exitEnd: 0.825, transition: 'zoom-arch' },
  { id: 's7', enterStart: 0.765, restStart: 0.825, restEnd: 0.888, exitEnd: 0.948, transition: 'close-shutters' },
  { id: 's8', enterStart: 0.895, restStart: 0.955, restEnd: 1.0,   exitEnd: 1.0,   transition: 'outro' },
];

const dom = {
  loader: document.getElementById('stage-loader'),
  header: document.getElementById('corner-header'),
  headerTimeTag: document.getElementById('header-time-tag'),
  headerStampCount: document.getElementById('header-stamp-count'),
  scrollRail: document.getElementById('scroll-rail'),
  railFill: document.getElementById('rail-progress-fill'),
  railNodes: document.getElementById('rail-nodes'),
  layersRoot: document.getElementById('layers-root'),
  copyRoot: document.getElementById('copy-root'),
  outroStage: document.getElementById('outro-stage'),
  outroSealsRow: document.getElementById('outro-seals-row'),
  dossierDialog: document.getElementById('dossier-dialog'),
  atlasDialog: document.getElementById('atlas-dialog'),
  posterCanvas: document.getElementById('poster-canvas'),
};

const sound = new ShanxiSoundscape({ disabled: IS_SCREENSHOT });
let craftController = null;
let lastRenderKey = '';
let atlasBuilt = false;
const loadedScenes = new Set();

function bindImgSource(img, url, eager) {
  if (eager) {
    img.src = url;
  } else {
    img.dataset.src = url;
  }
}

function ensureSceneLoaded(sceneIdx) {
  if (sceneIdx < 0 || sceneIdx >= sceneRefs.length || loadedScenes.has(sceneIdx)) return;
  const ref = sceneRefs[sceneIdx];
  if (!ref || ref.isOutro || !ref.group) return;
  loadedScenes.add(sceneIdx);
  ref.group.querySelectorAll('img[data-src]').forEach((img) => {
    img.src = img.dataset.src;
    img.removeAttribute('data-src');
  });
}

function ensureAtlasBuilt() {
  if (atlasBuilt) return;
  atlasBuilt = true;
  buildAtlasContent();
}

const sceneRefs = [];
let outroSealNodes = [];
let outroContentBeats = [];

function clamp01(v) {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function normRange(v, a, b) {
  if (b <= a) return v >= b ? 1 : 0;
  return clamp01((v - a) / (b - a));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function makeSealSvg(glyph, lit = true) {
  const bg = lit ? '#8c2214' : 'transparent';
  const stroke = lit ? '#b86848' : 'rgba(220,204,182,0.42)';
  const fg = lit ? '#faf3e7' : 'rgba(220,204,182,0.52)';
  return `
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
      <rect x="3" y="3" width="58" height="58" rx="9" fill="${bg}" stroke="${stroke}" stroke-width="2" />
      <rect x="8" y="8" width="48" height="48" rx="5" fill="none" stroke="${stroke}" stroke-width="1" opacity="0.6" />
      <text x="32" y="42" text-anchor="middle" fill="${fg}" font-family="Noto Serif SC, Songti SC, serif" font-size="30" font-weight="900">${glyph}</text>
    </svg>
  `;
}

// 将食志正文中的关键词包裹为 Blur Highlight 金句柔光高亮
function highlightStoryHtml(story, phrases = []) {
  let html = story;
  phrases.forEach((phrase, idx) => {
    if (!phrase) return;
    const delay = (0.12 + idx * 0.14).toFixed(2);
    html = html.replace(
      phrase,
      `<mark class="blur-hl" style="animation-delay:${delay}s">${phrase}</mark>`
    );
  });
  return html;
}

// ============================================================================
// 1. 构建舞台 DOM（s0..s7 多图层 + 右侧卷轴刻度尺 + s8 卷尾大轴七印）
// ============================================================================
function buildStage() {
  // 1A. 右侧极简「卷轴金线刻度尺」
  dom.railNodes.innerHTML = SCENES.map((scene, idx) => {
    const glyph = scene.isCover ? '序' : scene.isOutro ? '终' : scene.stamp;
    return `
      <li>
        <button type="button" class="rail-node-btn" data-rail-idx="${idx}" data-jump-scene="${idx}" aria-label="前往 ${scene.shortName}">
          <span class="rail-node-label">${scene.shortName}</span>
          <span class="rail-node-dot" aria-hidden="true">
            <span class="rail-node-glyph">${glyph}</span>
          </span>
        </button>
      </li>
    `;
  }).join('');

  // 1B. s0..s7 图层与拆分节拍的主舞台文案
  SCENES.forEach((scene, idx) => {
    if (scene.isOutro) {
      sceneRefs.push({ scene, win: WINDOWS[idx], isOutro: true });
      return;
    }

    const group = document.createElement('section');
    group.className = 'scene-group';
    group.dataset.sceneId = scene.id;
    // 前幕在转场时覆盖在后幕上方或由后幕以 clip-path 同步切入，按顺序排布确保新幕在上方可做精准脊线揭幕，
    // 唯独对开门/穿门洞/闭窗采用前幕在上、后幕在下自然显现
    group.style.zIndex = String(20 + idx * 6);

    const eagerLoad = idx === 0 || IS_SCREENSHOT || FORCED_P !== null;
    if (eagerLoad) loadedScenes.add(idx);

    // z-scene 底图（首屏仅优先加载封面 s0，其余幕通过 data-src 揭幕后逐幕静默预载，首屏零并发卡顿）
    const imgScene = document.createElement('img');
    imgScene.className = 'layer-img layer-scene';
    bindImgSource(imgScene, scene.layers.scene, eagerLoad);
    imgScene.alt = `${scene.officialName || scene.title} 远景场景`;
    if (idx === 0) imgScene.fetchPriority = 'high';
    group.appendChild(imgScene);

    // 封面 Z 轴夹心大标题（拆分逐字实现 Vertical Cut + Blur Reveal 电影入场）
    let coverTitleEl = null;
    let coverCharEls = [];
    let coverKickerEl = null;
    let coverSubEl = null;
    if (scene.isCover) {
      coverTitleEl = document.createElement('div');
      coverTitleEl.className = 'cover-sandwich-title';
      const charsHtml = Array.from(scene.title)
        .map((ch) => `<span class="char-cut"><span class="char-cut-inner">${ch}</span></span>`)
        .join('');
      coverTitleEl.innerHTML = `
        <div class="cover-kicker-seal">2026 联合国教科文组织人类非物质文化遗产 · 山西篇</div>
        <h1 class="cover-mega-title" aria-label="${scene.title}">${charsHtml}</h1>
        <p class="cover-sub-line">${scene.subtitle}</p>
      `;
      coverKickerEl = coverTitleEl.querySelector('.cover-kicker-seal');
      coverCharEls = Array.from(coverTitleEl.querySelectorAll('.char-cut-inner'));
      coverSubEl = coverTitleEl.querySelector('.cover-sub-line');
      group.appendChild(coverTitleEl);
    }

    // z-mid 中景主体层
    const imgMid = document.createElement('img');
    imgMid.className = 'layer-img layer-mid';
    bindImgSource(imgMid, scene.layers.mid, eagerLoad);
    imgMid.alt = '';
    imgMid.setAttribute('aria-hidden', 'true');
    group.appendChild(imgMid);

    // z-near 近景前景层（左右对称对开 或 单张物理遮罩前景）
    let imgNear = null;
    let imgNearLeft = null;
    let imgNearRight = null;
    if (scene.layers.nearLeft && scene.layers.nearRight) {
      imgNearLeft = document.createElement('img');
      imgNearLeft.className = 'layer-img layer-near layer-near-left';
      bindImgSource(imgNearLeft, scene.layers.nearLeft, eagerLoad);
      imgNearLeft.alt = '';
      imgNearLeft.setAttribute('aria-hidden', 'true');
      group.appendChild(imgNearLeft);

      imgNearRight = document.createElement('img');
      imgNearRight.className = 'layer-img layer-near layer-near-right';
      bindImgSource(imgNearRight, scene.layers.nearRight, eagerLoad);
      imgNearRight.alt = '';
      imgNearRight.setAttribute('aria-hidden', 'true');
      group.appendChild(imgNearRight);
    } else if (scene.layers.near) {
      imgNear = document.createElement('img');
      imgNear.className = 'layer-img layer-near';
      bindImgSource(imgNear, scene.layers.near, eagerLoad);
      imgNear.alt = '';
      imgNear.setAttribute('aria-hidden', 'true');
      group.appendChild(imgNear);
    }

    dom.layersRoot.appendChild(group);

    // 主舞台文字叠加层（拆分为独立 beat 子节点，逐拍依次缓入 + 严格倒序缓出）
    const copy = document.createElement('article');
    copy.className = `scene-copy zone-${scene.textZone}`;
    copy.dataset.sceneId = scene.id;
    copy.style.setProperty('--copy-ink', scene.theme.ink);
    copy.style.setProperty('--copy-muted', scene.theme.inkMuted);
    const isLight = Boolean(scene.theme.isLightStage);
    const darkVeil = scene.id === 's6' ? 'rgba(14, 11, 10, 0.88)' : 'rgba(16, 13, 10, 0.80)';
    const darkMid = scene.id === 's6' ? 'rgba(14, 11, 10, 0.64)' : 'rgba(16, 13, 10, 0.48)';
    copy.style.setProperty('--veil-color', isLight ? 'rgba(246, 239, 226, 0.90)' : darkVeil);
    copy.style.setProperty('--veil-mid', isLight ? 'rgba(246, 239, 226, 0.58)' : darkMid);

    if (scene.isCover) {
      copy.innerHTML = `
        <p class="copy-body copy-beat" data-beat="0">${scene.summary}</p>
        <div class="copy-actions copy-beat" data-beat="1">
          <button type="button" class="stage-cta stage-cta-primary magnetic-btn" data-jump-scene="1">
            <span>推门入灶 · 启程</span>
          </button>
          <button type="button" class="stage-cta stage-cta-light-outline magnetic-btn" data-open-atlas="official">
            <span>官方专题 · 山西篇</span>
          </button>
        </div>
      `;
    } else {
      const outlineCls = isLight ? 'stage-cta-light-outline' : 'stage-cta-outline';
      const craftCls = isLight ? 'stage-cta-craft-light' : 'stage-cta-craft';
      const craftLabel = scene.craftPlay?.actionLabel || '亲手试一招';
      copy.innerHTML = `
        <div class="copy-region-row copy-beat" data-beat="0">
          <span class="copy-craft-pill">${scene.craftTag}</span>
          <p class="copy-region-line">${scene.timeLabel} · ${scene.region}</p>
        </div>
        <h2 class="copy-headline copy-beat" data-beat="1">${scene.headline}</h2>
        <p class="copy-body copy-beat" data-beat="2">${scene.body}</p>
        <div class="copy-actions copy-beat" data-beat="3">
          <button type="button" class="stage-cta stage-cta-primary magnetic-btn" data-open-dossier="${idx}">
            <span class="copy-seal-chip">${scene.stamp}</span>
            <span>细读这门手艺</span>
          </button>
          <button type="button" class="stage-cta ${craftCls} magnetic-btn" data-open-craft="${idx}">
            <span class="craft-spark-dot" aria-hidden="true"></span>
            <span>${craftLabel}</span>
          </button>
          <button type="button" class="stage-cta ${outlineCls} magnetic-btn" data-open-atlas="map-list">
            <span>三晋版图</span>
          </button>
        </div>
      `;
    }

    dom.copyRoot.appendChild(copy);
    const beatEls = Array.from(copy.querySelectorAll('.copy-beat'));

    sceneRefs.push({
      scene,
      win: WINDOWS[idx],
      group,
      imgScene,
      imgMid,
      imgNear,
      imgNearLeft,
      imgNearRight,
      coverTitleEl,
      coverKickerEl,
      coverCharEls,
      coverSubEl,
      copy,
      beatEls,
    });
  });

  // 1C. 构建 s8 卷尾大轴七枚落章朱印
  const sevenScenes = SCENES.filter((s) => s.stamp);
  dom.outroSealsRow.innerHTML = sevenScenes
    .map(
      (s) => `
      <button type="button" class="outro-seal-item" data-open-dossier="${s.index}" aria-label="细读 ${s.officialName}">
        <span class="outro-seal-box">${makeSealSvg(s.stamp, true)}</span>
        <span class="outro-seal-name">${s.shortName.split(' ')[0]}</span>
      </button>
    `
    )
    .join('');
  outroSealNodes = Array.from(dom.outroSealsRow.querySelectorAll('.outro-seal-item'));
  outroContentBeats = [
    dom.outroStage.querySelector('.outro-monument-tag'),
    dom.outroStage.querySelector('.outro-title'),
    dom.outroStage.querySelector('.outro-subtitle'),
    dom.outroStage.querySelector('.outro-summary'),
    dom.outroStage.querySelector('.outro-actions'),
  ];
}

// ============================================================================
// 2. 封面电影入场动画循环（页面揭幕后自动运行 1.35s 编排）
// ============================================================================
function startCoverIntro() {
  if (state.introT >= 1 || IS_SCREENSHOT || REDUCED_MOTION) {
    state.introT = 1;
    return;
  }
  state.introRunning = true;
  state.introStartTime = performance.now();
}

// ============================================================================
// 3. 核心纯函数渲染引擎（每幕 5 拍依次缓入 + 倒序缓出 + 严丝合缝物理脊线转场）
// ============================================================================
function renderAt(p) {
  const px = REDUCED_MOTION || COARSE_POINTER ? 0 : state.pointerX;
  const py = REDUCED_MOTION || COARSE_POINTER ? 0 : state.pointerY;
  const motionScale = REDUCED_MOTION ? 0 : 1;

  // 若正在播入场动画且仍停留在封面附近，推进 introT (1350ms)
  if (state.introRunning) {
    const elapsed = performance.now() - state.introStartTime;
    state.introT = clamp01(elapsed / 1350);
    if (state.introT >= 1 || p > 0.025) {
      state.introT = 1;
      state.introRunning = false;
    }
  }
  const intro = state.introT;

  // 顶角导航与右侧卷轴刻度尺：封面 p=0 严格隐藏，滚出开篇后平滑显现
  const showChrome = p > 0.03;
  dom.header.classList.toggle('is-visible', showChrome);
  dom.scrollRail.classList.toggle('is-visible', showChrome);
  if (showChrome) {
    dom.header.removeAttribute('inert');
    dom.scrollRail.removeAttribute('inert');
  } else {
    dom.header.setAttribute('inert', '');
    dom.scrollRail.setAttribute('inert', '');
  }
  if (dom.railFill) {
    dom.railFill.style.height = `${(p * 100).toFixed(2)}%`;
  }

  let dominantIdx = 0;
  let maxScore = -1;

  for (let i = 0; i < sceneRefs.length; i++) {
    const ref = sceneRefs[i];
    const { win, scene } = ref;

    // -----------------------------------------------------------------------
    // 特殊处理 s8 卷尾大轴终章收尾幕
    // -----------------------------------------------------------------------
    if (ref.isOutro) {
      const outroT = normRange(p, win.enterStart, 0.995);
      const isVisible = outroT > 0.001;
      dom.outroStage.classList.toggle('is-active', isVisible);
      dom.outroStage.classList.toggle('is-interactive', outroT > 0.38);
      dom.outroStage.setAttribute('aria-hidden', String(!isVisible));

      if (!isVisible) {
        dom.outroStage.style.opacity = '0';
      } else {
        // 背景随 s7 雕花木窗合拢缓缓铺开水墨宣纸微光
        const bgOp = easeOutCubic(normRange(p, 0.898, 0.936));
        dom.outroStage.style.opacity = bgOp.toFixed(3);

        // 铭牌 -> 主大字 -> 副标题 -> 结语 -> 四枚核心按钮依次完整呈现（p>=0.958 全部满显可点）
        const tagT = easeOutCubic(normRange(p, 0.910, 0.935));
        const titleT = easeOutCubic(normRange(p, 0.916, 0.942));
        const subT = easeOutCubic(normRange(p, 0.922, 0.948));
        const sumT = easeOutCubic(normRange(p, 0.930, 0.954));
        const actT = easeOutCubic(normRange(p, 0.936, 0.958));

        const beatVals = [tagT, titleT, subT, sumT, actT];
        outroContentBeats.forEach((el, bIdx) => {
          if (!el) return;
          const bt = REDUCED_MOTION ? bgOp : beatVals[bIdx];
          el.style.opacity = bt.toFixed(3);
          el.style.transform = `translate3d(0, ${((1 - bt) * 20 * motionScale).toFixed(1)}px, 0)`;
        });

        // 七枚三晋篆刻朱印按先后次序铿锵落章
        outroSealNodes.forEach((node, sIdx) => {
          const sStart = 0.924 + sIdx * 0.0045;
          const sEnd = sStart + 0.015;
          const st = REDUCED_MOTION ? bgOp : normRange(p, sStart, sEnd);
          const pop = easeOutBack(st);
          const scale = 1.44 - 0.44 * pop;
          const ty = (1 - easeOutCubic(st)) * -16 * motionScale;
          node.style.opacity = clamp01(st * 1.4).toFixed(3);
          node.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${(motionScale ? scale : 1).toFixed(3)})`;
        });
      }

      if (outroT > 0.45 && outroT > maxScore) {
        maxScore = outroT + 0.5;
        dominantIdx = i;
      }
      continue;
    }

    // -----------------------------------------------------------------------
    // 常规 2.5D 视差幕（s0..s7）
    // -----------------------------------------------------------------------
    const {
      group,
      imgScene,
      imgMid,
      imgNear,
      imgNearLeft,
      imgNearRight,
      coverTitleEl,
      coverKickerEl,
      coverCharEls,
      coverSubEl,
      copy,
      beatEls,
    } = ref;
    const prevWin = i > 0 ? WINDOWS[i - 1] : null;

    // 全 8 幕常驻 GPU 合成层（仅靠纯 opacity 显隐，彻底杜绝 visibility 切换回收 4K 显存引发的屏闪！）
    // 当前幕正下方的相邻幕提前 0.08 窗口保持 opacity: 1 静默垫底，切幕 0 延迟零黑闪
    const isNearWindow = p >= win.enterStart - 0.08 && p <= win.exitEnd + 0.015;
    group.style.zIndex = String(140 - i * 10);

    if (!isNearWindow) {
      if (group.dataset.vis !== '0') {
        group.dataset.vis = '0';
        group.classList.remove('is-active');
        group.style.opacity = '0';
      }
      if (copy.dataset.vis !== '0') {
        copy.dataset.vis = '0';
        copy.classList.remove('is-active', 'is-interactive');
        copy.style.opacity = '0';
      }
      continue;
    }

    group.dataset.vis = '1';
    group.classList.add('is-active');
    ensureSceneLoaded(i);
    if (i + 1 < sceneRefs.length) ensureSceneLoaded(i + 1);

    const inT = prevWin ? normRange(p, win.enterStart, win.restStart) : 1;
    const stayT = normRange(p, win.restStart, win.restEnd);
    const outT = normRange(p, win.restEnd, win.exitEnd);

    const score = inT * (1 - outT);
    if (score > maxScore) {
      maxScore = score;
      dominantIdx = i;
    }

    // -----------------------------------------------------------------------
    // A. 纯 GPU 硬件合成驱动（仅 transform + opacity，绝不在滚动中动态改动 filter/mask-image，
    //    彻底根治 Windows Chromium 4K 图层滚动屏闪！前景边缘已由 CSS 静态柔羽一次性固化）
    // -----------------------------------------------------------------------
    const sweepE = easeInOutCubic(outT);
    const drift = (stayT - 0.5) * 2;

    // 【拍 1：z-scene 底图】
    const coverIntroScale = scene.isCover ? (1 - easeOutCubic(normRange(intro, 0, 0.78))) * 0.08 * motionScale : 0;
    const sceneEnterScale = prevWin ? (1 - easeOutCubic(inT)) * 0.05 * motionScale : 0;
    const sceneScale = 1.03 + coverIntroScale + sceneEnterScale + stayT * 0.035 * motionScale + outT * 0.045 * motionScale;
    const sceneTx = (-drift * 1.2 + px * 0.85) * motionScale;
    const sceneTy = (-drift * 0.9 + py * 0.65) * motionScale;
    imgScene.style.transform = `translate3d(${sceneTx.toFixed(2)}%, ${sceneTy.toFixed(2)}%, 0) scale(${sceneScale.toFixed(4)})`;

    // 【封面夹心巨字：入场 Vertical Cut 逐字显影，推门时轻盈隐退】
    if (coverTitleEl) {
      const titleOut = easeOutCubic(normRange(outT, 0.0, 0.75));
      const titleTy = (-titleOut * 18 - py * 0.45) * motionScale;
      const titleTx = (-px * 0.55) * motionScale;
      const titleScale = 1 + titleOut * 0.08 * motionScale;
      coverTitleEl.style.transform = `translate3d(${titleTx.toFixed(2)}%, ${titleTy.toFixed(2)}%, 0) scale(${titleScale.toFixed(4)})`;
      coverTitleEl.style.opacity = String(clamp01(1 - titleOut * 1.25));

      if (coverKickerEl) {
        const kt = easeOutCubic(normRange(intro, 0.12, 0.52));
        coverKickerEl.style.opacity = kt.toFixed(3);
        coverKickerEl.style.transform = `translate3d(0, ${((1 - kt) * 14 * motionScale).toFixed(1)}px, 0)`;
      }
      coverCharEls.forEach((chEl, cIdx) => {
        const cStart = 0.16 + cIdx * 0.085;
        const ct = easeOutCubic(normRange(intro, cStart, cStart + 0.34));
        chEl.style.opacity = ct.toFixed(3);
        chEl.style.transform = `translate3d(0, ${((1 - ct) * 105 * motionScale).toFixed(1)}%, 0)`;
      });
      if (coverSubEl) {
        const st = easeOutCubic(normRange(intro, 0.48, 0.88));
        coverSubEl.style.opacity = st.toFixed(3);
        coverSubEl.style.transform = `translate3d(0, ${((1 - st) * 16 * motionScale).toFixed(1)}px, 0)`;
      }
    }

    // 【拍 2：z-mid 美食中景层】晚于底图缓缓上浮落位，在进入停留区前即 100% 清晰完整就位
    const midEnterT = scene.isCover
      ? easeOutCubic(normRange(intro, 0.16, 0.68))
      : easeOutCubic(normRange(inT, 0.08, 0.62));
    const midBaseY = scene.id === 's7' ? 3.0 : 0;
    const midEnterOffsetY = (1 - midEnterT) * 7.5 * motionScale;
    const midEnterScale = 0.97 + midEnterT * 0.03;
    const midExitOffsetY = easeInOutCubic(normRange(outT, 0.22, 1.0)) * 8.5 * motionScale;

    const midTx = (-drift * 2.2 - px * 1.4) * motionScale;
    const midTy = midBaseY + midEnterOffsetY + midExitOffsetY + (-drift * 1.0 - py * 0.85) * motionScale;
    const midScale = (motionScale ? midEnterScale : 1) + stayT * 0.04 * motionScale + outT * 0.04 * motionScale;
    imgMid.style.transform = `translate3d(${midTx.toFixed(2)}%, ${midTy.toFixed(2)}%, 0) scale(${midScale.toFixed(4)})`;
    const midOpIn = motionScale ? clamp01(midEnterT * 1.35) : 1;
    const midOpOut = clamp01(1 - normRange(outT, 0.48, 0.94));
    imgMid.style.opacity = String((midOpIn * midOpOut).toFixed(3));

    // 【拍 3：z-near 近景框】紧随中景落位（inT=0.78 前即 100% 完整就位），边缘已在 2K 资产离线真模糊柔化
    const nearEnterT = scene.isCover
      ? easeOutCubic(normRange(intro, 0.0, 0.68))
      : easeOutCubic(normRange(inT, 0.18, 0.78));

    if (imgNearLeft && imgNearRight) {
      if (scene.isCover) {
        const introClose = (1 - nearEnterT) * 12 * motionScale;
        const doorOpen = easeInOutCubic(outT);
        const shift = doorOpen * 64 * motionScale;
        const doorScale = 1 + doorOpen * 0.16 * motionScale;
        imgNearLeft.style.transform = `translate3d(${(introClose - shift - px * 2.2 * motionScale).toFixed(2)}%, ${(-py * 1.2 * motionScale).toFixed(2)}%, 0) scale(${doorScale.toFixed(4)})`;
        imgNearRight.style.transform = `translate3d(${(-introClose + shift - px * 2.2 * motionScale).toFixed(2)}%, ${(-py * 1.2 * motionScale).toFixed(2)}%, 0) scale(${doorScale.toFixed(4)})`;
        const doorOp = clamp01(1 - normRange(outT, 0.7, 1.0));
        imgNearLeft.style.opacity = doorOp.toFixed(3);
        imgNearRight.style.opacity = doorOp.toFixed(3);
      } else {
        const openInShift = (1 - nearEnterT) * 38 * motionScale;
        const closeOutShift = easeInOutCubic(normRange(outT, 0.08, 0.84)) * 42 * motionScale;
        const stayShift = stayT * 4 * motionScale;
        const leftX = openInShift + closeOutShift - stayShift - px * 2.0 * motionScale;
        const rightX = -openInShift - closeOutShift + stayShift - px * 2.0 * motionScale;
        imgNearLeft.style.transform = `translate3d(${leftX.toFixed(2)}%, ${(-py * 1.1 * motionScale).toFixed(2)}%, 0)`;
        imgNearRight.style.transform = `translate3d(${rightX.toFixed(2)}%, ${(-py * 1.1 * motionScale).toFixed(2)}%, 0)`;
        const winOp = (motionScale ? clamp01(nearEnterT * 1.3) : 1) * clamp01(1 - normRange(outT, 0.65, 0.98));
        imgNearLeft.style.opacity = winOp.toFixed(3);
        imgNearRight.style.opacity = winOp.toFixed(3);
      }
    } else if (imgNear) {
      let nearTx = (-px * 2.3) * motionScale;
      let nearTy = (scene.id === 's3' ? -5.0 : 0) + (-py * 1.4) * motionScale;
      let nearScale = (scene.id === 's3' ? 1.07 : 1.02) + stayT * 0.06 * motionScale;

      const enterRemain = (1 - nearEnterT) * motionScale;
      if (scene.id === 's1') {
        nearTx += enterRemain * 26;
      } else if (scene.id === 's2' || scene.id === 's4') {
        nearTx -= enterRemain * 26;
      } else if (scene.id === 's3') {
        nearTy -= enterRemain * 24;
      } else if (scene.id === 's5') {
        nearTx += enterRemain * 16;
        nearTy -= enterRemain * 14;
      } else if (scene.id === 's6') {
        nearScale += enterRemain * 0.22;
      }

      if (win.transition === 'blade-sweep') {
        nearTx += (-drift * 3.0 - sweepE * 68) * motionScale;
        nearTy += (-sweepE * 28) * motionScale;
        nearScale += sweepE * 0.24 * motionScale;
      } else if (win.transition === 'sweep-right') {
        nearTx += (drift * 2.8 + sweepE * 106) * motionScale;
      } else if (win.transition === 'drop-curtain') {
        nearTy += (-drift * 2.5 + sweepE * 108) * motionScale;
        nearScale += sweepE * 0.14 * motionScale;
      } else if (win.transition === 'bloom-push') {
        nearScale += sweepE * 0.52 * motionScale;
        nearTx += sweepE * 16 * motionScale;
      } else if (win.transition === 'zoom-arch') {
        nearScale += sweepE * 1.15 * motionScale;
      }

      imgNear.style.transform = `translate3d(${nearTx.toFixed(2)}%, ${nearTy.toFixed(2)}%, 0) scale(${nearScale.toFixed(4)})`;
      const nearOpIn = motionScale ? clamp01(nearEnterT * 1.35) : 1;
      const nearOpOut =
        win.transition === 'sweep-right' || win.transition === 'drop-curtain'
          ? clamp01(1 - normRange(outT, 0.72, 1.0))
          : clamp01(1 - normRange(outT, 0.62, 1.0));
      imgNear.style.opacity = String((nearOpIn * nearOpOut).toFixed(3));
    }

    // -----------------------------------------------------------------------
    // C. 纯 GPU 平滑交叉淡出（全 8 幕统一柔和溶入下方已预热就绪的下一幕，0 重绘零屏闪）
    // -----------------------------------------------------------------------
    if (outT > 0) {
      const fadeStart = win.transition === 'close-shutters' ? 0.52 : 0.24;
      const fadeEnd = 0.96;
      const gOp = clamp01(1 - easeInOutCubic(normRange(outT, fadeStart, fadeEnd)));
      group.style.opacity = gOp.toFixed(3);
    } else {
      group.style.opacity = '1';
    }

    // -----------------------------------------------------------------------
    // D. 主舞台文案与按钮：保持 4 拍依次缓入 + 倒序退场，同时确保整个停留期 [restStart+0.007, restEnd]
    //    全部文字与按钮 100% 满显且可点击，彻底杜绝“标题在但按钮没加载出来”的死区！
    // -----------------------------------------------------------------------
    let containerOp = 0;
    let veilOp = 0;
    let actionsOp = 0;
    if (scene.isCover) {
      const introCopyIn = easeOutCubic(normRange(intro, 0.48, 0.92));
      const coverOut = 1 - normRange(p, 0.040, 0.078);
      containerOp = clamp01(Math.min(introCopyIn, coverOut));
      veilOp = containerOp;

      beatEls.forEach((el, bIdx) => {
        const bIn = easeOutCubic(normRange(intro, 0.50 + bIdx * 0.12, 0.80 + bIdx * 0.12));
        const bOut = 1 - normRange(p, 0.040 + (beatEls.length - 1 - bIdx) * 0.006, 0.075);
        const op = REDUCED_MOTION ? coverOut : clamp01(Math.min(bIn, bOut));
        const ty = ((1 - bIn) * 18 - (1 - bOut) * 16) * motionScale;
        el.style.opacity = op.toFixed(3);
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
        if (bIdx === beatEls.length - 1) actionsOp = op;
      });
    } else {
      // 进场在转场收尾处启动，进入停留区 0.007 内四拍（含全部按钮）全部满显；
      // 整个停留期 [restStart+0.007, restEnd] 全程 100% 满显，进入切幕 (p > restEnd) 后倒序优雅淡出
      const totalIn = normRange(p, win.restStart - 0.022, win.restStart + 0.006);
      const totalOut = 1 - normRange(p, win.restEnd + 0.002, win.restEnd + 0.026);
      containerOp = clamp01(Math.min(totalIn, totalOut));
      veilOp = containerOp;

      const count = beatEls.length;
      beatEls.forEach((el, bIdx) => {
        const inA = win.restStart - 0.022 + bIdx * 0.005;
        const inB = inA + 0.014;
        const bIn = easeOutCubic(normRange(p, inA, inB));

        const revIdx = count - 1 - bIdx;
        const outA = win.restEnd + revIdx * 0.003;
        const outB = outA + 0.014;
        const bOut = 1 - easeInOutCubic(normRange(p, outA, outB));

        const op = REDUCED_MOTION ? containerOp : clamp01(Math.min(bIn, bOut));
        const ty = ((1 - bIn) * 18 - (1 - bOut) * 16) * motionScale;

        el.style.opacity = op.toFixed(3);
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
        if (bIdx === count - 1) actionsOp = op;
      });
    }

    copy.style.setProperty('--veil-op', veilOp.toFixed(3));
    if (containerOp > 0.01) {
      copy.dataset.vis = '1';
      copy.classList.add('is-active');
      copy.classList.toggle('is-interactive', actionsOp > 0.35);
      copy.style.opacity = '1';
    } else if (copy.dataset.vis !== '0') {
      copy.dataset.vis = '0';
      copy.classList.remove('is-active', 'is-interactive');
      copy.style.opacity = '0';
    }
  }

  // 一日三晋天光联动 + 刻度尺同步 + 东方声景实时切幕（集章改为亲手盖印仪式解锁）
  if (dominantIdx !== state.activeSceneIndex || p === FORCED_P) {
    state.activeSceneIndex = dominantIdx;
    const activeScene = SCENES[dominantIdx];
    dom.headerTimeTag.textContent = activeScene.timeLabel;
    document.documentElement.style.setProperty('--header-ink', activeScene.theme.headerInk);
    document.documentElement.style.setProperty('--header-bg', activeScene.theme.headerBg);
    sound.setScene(dominantIdx);
    updateRailState();
  }
}

function updateRailState() {
  dom.railNodes.querySelectorAll('.rail-node-btn').forEach((btn) => {
    const idx = Number(btn.dataset.railIdx);
    const sc = SCENES[idx];
    btn.classList.toggle('is-active', idx === state.activeSceneIndex);
    btn.classList.toggle('is-lit', Boolean(sc && sc.stamp && state.stamps.has(sc.id)));
  });
}

// ============================================================================
// 4. 集章管理（由方案 A 试艺落印 / 食志亲手长按盖印 / 食帖一键全亮触发）
// ============================================================================
function unlockStamp(sceneId) {
  if (!sceneId) return;
  const isNew = !state.stamps.has(sceneId);
  state.stamps.add(sceneId);
  dom.headerStampCount.textContent = `${state.stamps.size}/7`;
  updateRailState();
  if (atlasBuilt) {
    renderAtlasItems();
    renderCollectibleCards();
    renderStampsTray();
    drawSharePoster();
  }
  refreshDossierStampButton();
  return isNew;
}

function unlockAllStamps() {
  ensureAtlasBuilt();
  SCENES.filter((s) => s.stamp).forEach((s) => state.stamps.add(s.id));
  dom.headerStampCount.textContent = `${state.stamps.size}/7`;
  sound.playSfx('stamp');
  updateRailState();
  renderAtlasItems();
  renderCollectibleCards();
  renderStampsTray();
  drawSharePoster();
  refreshDossierStampButton();
}

// ============================================================================
// 5. 双栏《三晋非遗食志》深度档案抽屉（纯净 35mm 摄影 + 古籍翻页 + 亲手长按盖印）
// ============================================================================
function refreshDossierStampButton() {
  const btn = document.getElementById('dossier-hold-stamp-btn');
  const txt = document.getElementById('dossier-stamp-action-text');
  const sc = SCENES[state.currentDossierIndex];
  if (!btn || !txt || !sc) return;
  const lit = state.stamps.has(sc.id);
  btn.classList.toggle('is-stamped', lit);
  txt.textContent = lit ? `已盖「${sc.stamp}」字朱印` : `长按盖「${sc.stamp}」字朱印`;
}

function openDossier(sceneIdx, animateFlip = false) {
  const scene = SCENES[sceneIdx];
  if (!scene || !scene.dossier) return;
  state.currentDossierIndex = sceneIdx;

  // 左栏：纯净 35mm 摄影叠加画幅（无放大镜）
  const photoScene = document.getElementById('dossier-photo-scene');
  const photoMid = document.getElementById('dossier-photo-mid');
  photoScene.src = scene.layers.scene;
  photoScene.alt = `${scene.officialName} 35mm 实景摄影`;
  photoMid.src = scene.layers.mid;

  document.getElementById('dossier-time-pill').textContent = scene.timeLabel;
  document.getElementById('dossier-craft-pill').textContent = scene.craftTag;

  const tastingGrid = document.getElementById('dossier-tasting-grid');
  tastingGrid.innerHTML = (scene.dossier.tastingNotes || [])
    .map(
      (n) => `
      <div class="tasting-cell">
        <span class="tasting-label">${n.label}</span>
        <span class="tasting-value">${n.value}</span>
      </div>
    `
    )
    .join('');

  // 右栏：策展文字 + 关键词 Blur Highlight + 竖线工序时间轴
  document.getElementById('dossier-region').textContent = scene.dossier.origin;
  document.getElementById('dossier-batch').textContent = scene.batch;
  document.getElementById('dossier-title').textContent = scene.officialName;
  document.getElementById('dossier-era').textContent = scene.dossier.era;
  document.getElementById('dossier-quote').textContent = scene.dossier.quote;
  document.getElementById('dossier-story').innerHTML = highlightStoryHtml(
    scene.dossier.story,
    scene.dossier.highlightPhrases
  );
  document.getElementById('dossier-eating-guide').textContent = scene.dossier.eatingGuide;
  document.getElementById('dossier-stamp-svg').innerHTML = makeSealSvg(scene.stamp, true);

  const stepsEl = document.getElementById('dossier-steps');
  const cnNums = ['壹', '贰', '叁', '肆', '伍'];
  stepsEl.innerHTML = scene.dossier.steps
    .map(
      (st, i) => `
      <li data-step-num="${cnNums[i] || i + 1}">
        <strong>${st.name}</strong>
        <span>${st.detail}</span>
      </li>
    `
    )
    .join('');

  const scrollBody = document.getElementById('dossier-scroll-body');
  scrollBody.scrollTop = 0;
  if (animateFlip && !REDUCED_MOTION) {
    scrollBody.classList.remove('is-flipping');
    void scrollBody.offsetWidth;
    scrollBody.classList.add('is-flipping');
  }

  const prevBtn = document.getElementById('dossier-prev-btn');
  const nextBtn = document.getElementById('dossier-next-btn');
  prevBtn.disabled = sceneIdx <= 1;
  prevBtn.style.opacity = sceneIdx <= 1 ? '0.38' : '1';
  nextBtn.disabled = sceneIdx >= 7;
  nextBtn.style.opacity = sceneIdx >= 7 ? '0.38' : '1';
  refreshDossierStampButton();

  if (!dom.dossierDialog.open) {
    dom.dossierDialog.showModal();
  }
}

function bindDossierHoldStamp() {
  const btn = document.getElementById('dossier-hold-stamp-btn');
  if (!btn) return;
  let timer = null;
  const finish = () => {
    btn.classList.remove('is-pressing');
    const sc = SCENES[state.currentDossierIndex];
    if (!sc) return;
    sound.playSfx('stamp');
    unlockStamp(sc.id);
  };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btn.classList.add('is-pressing');
    timer = setTimeout(finish, 450);
  });
  const cancel = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    btn.classList.remove('is-pressing');
  };
  window.addEventListener('pointerup', cancel);
  window.addEventListener('pointercancel', cancel);
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      finish();
    }
  });
}

// ============================================================================
// 6. 构建《三晋版图 · 官方专题 Bento · 藏书票通关食帖》
// ============================================================================
function updateAtlasLivePreview(scene) {
  if (!scene || !scene.layers?.scene) return;
  const imgS = document.getElementById('atlas-preview-scene');
  const imgM = document.getElementById('atlas-preview-mid');
  if (imgS) imgS.src = scene.layers.scene;
  if (imgM) imgM.src = scene.layers.mid;
  const regEl = document.getElementById('atlas-preview-region');
  const titleEl = document.getElementById('atlas-preview-title');
  const quoteEl = document.getElementById('atlas-preview-quote');
  if (regEl) regEl.textContent = `${scene.region} · ${scene.craftTag}`;
  if (titleEl) titleEl.textContent = scene.officialName;
  if (quoteEl) quoteEl.textContent = scene.headline;
}

function buildAtlasContent() {
  // 6A. 高精 SVG 地理沙盘坐标信标（带脉冲光环 + 实时预览联动）
  const pinsLayer = document.getElementById('map-pins-layer');
  pinsLayer.innerHTML = SHANXI_CITIES.map((c) => {
    const isLeft = c.labelSide === 'left';
    const lx = isLeft ? c.x - 15 : c.x + 15;
    const anchor = isLeft ? 'end' : 'start';
    return `
      <g class="map-pin" data-city="${c.key}" tabindex="0" role="button" aria-label="${c.name}：${c.items.join('、')}">
        <circle class="map-pin-pulse" cx="${c.x}" cy="${c.y}" r="14"></circle>
        <circle class="map-pin-ring" cx="${c.x}" cy="${c.y}" r="11"></circle>
        <circle class="map-pin-dot" cx="${c.x}" cy="${c.y}" r="5.5"></circle>
        <text class="map-pin-label" x="${lx}" y="${c.y + 4.5}" text-anchor="${anchor}">${c.name}</text>
      </g>
    `;
  }).join('');

  pinsLayer.querySelectorAll('.map-pin').forEach((pin) => {
    const activateCity = () => {
      const city = SHANXI_CITIES.find((c) => c.key === pin.dataset.city);
      if (!city) return;
      pinsLayer.querySelectorAll('.map-pin').forEach((p) => p.classList.toggle('is-active', p === pin));
      document.querySelectorAll('.atlas-item-card').forEach((card) => {
        card.classList.toggle('is-highlighted', city.sceneIds.includes(card.dataset.sceneId));
      });
      const targetScene = SCENES.find((s) => s.id === city.sceneIds[0]);
      if (targetScene) updateAtlasLivePreview(targetScene);
    };
    pin.addEventListener('mouseenter', activateCity);
    pin.addEventListener('focus', activateCity);
    pin.addEventListener('click', () => {
      const city = SHANXI_CITIES.find((c) => c.key === pin.dataset.city);
      if (city && city.sceneIds[0]) {
        const idx = SCENES.findIndex((s) => s.id === city.sceneIds[0]);
        if (idx >= 0) {
          dom.atlasDialog.close();
          jumpToScene(idx);
        }
      }
    });
  });

  // 默认预览第一味
  updateAtlasLivePreview(SCENES[1]);

  // 6B. 官方专题 Bento 策展展厅（支持鼠标追踪 Spotlight 玻璃微光）
  const officialGrid = document.getElementById('official-links-grid');
  officialGrid.innerHTML = OFFICIAL_RESOURCES.map((item) => {
    if (item.featured) {
      return `
        <article class="official-card is-featured spotlight-card">
          <div>
            <div class="official-card-top">
              <span class="official-badge">${item.badge}</span>
            </div>
            <h4>${item.title}</h4>
            <p class="official-sub">${item.subtitle}</p>
            <p class="official-desc">${item.description}</p>
          </div>
          <div class="official-featured-right">
            <div>
              <div class="official-big-num">${item.stat}</div>
              <div class="official-big-label">${item.statLabel}</div>
            </div>
            <a class="official-link-btn" href="${item.url}" target="_blank" rel="noopener noreferrer">${item.actionLabel} ↗</a>
          </div>
        </article>
      `;
    }
    return `
      <article class="official-card spotlight-card">
        <div>
          <div class="official-card-top">
            <span class="official-badge">${item.badge}</span>
            <span class="official-stat-chip">${item.stat}</span>
          </div>
          <h4>${item.title}</h4>
          <p class="official-sub">${item.subtitle}</p>
          <p class="official-desc">${item.description}</p>
        </div>
        <a class="official-link-btn" href="${item.url}" target="_blank" rel="noopener noreferrer">${item.actionLabel} ↗</a>
      </article>
    `;
  }).join('');

  // 绑定 Spotlight 卡片微光跟随
  officialGrid.querySelectorAll('.spotlight-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  renderAtlasItems();
  renderCollectibleCards();
  renderStampsTray();
  drawSharePoster();
}

// 方案 E：渲染 7 张 3D 倾斜烫金可翻面非遗收藏卡
function renderCollectibleCards() {
  const grid = document.getElementById('collectible-cards-grid');
  const badge = document.getElementById('cards-lit-badge');
  if (badge) badge.textContent = `已亲手落印 ${state.stamps.size} / 7`;
  if (!grid) return;

  grid.innerHTML = SCENES.filter((s) => s.stamp)
    .map((s) => {
      const lit = state.stamps.has(s.id);
      const scoresHtml = (s.cardMeta?.scores || [])
        .map(
          (sc) => `
          <div class="foil-score-row">
            <span>${sc.k}</span>
            <div class="foil-score-bar"><i style="width:${sc.v}%"></i></div>
            <span>${sc.v}</span>
          </div>
        `
        )
        .join('');
      return `
        <article class="foil-card-slot" data-card-scene="${s.index}" tabindex="0" role="button" aria-label="${s.officialName} 3D 烫金收藏卡，点击翻转">
          <div class="foil-card-inner">
            <div class="foil-card-face foil-card-front">
              <img class="foil-card-img-scene" src="${s.layers.scene}" alt="" loading="lazy" />
              <img class="foil-card-img-mid" src="${s.layers.mid}" alt="" aria-hidden="true" loading="lazy" />
              <div class="foil-card-vignette"></div>
              <div class="foil-shimmer"></div>
              <div class="foil-front-top">
                <span class="foil-code">${s.cardMeta?.code || 'SX-ICH'}</span>
                <span class="foil-stamp-badge ${lit ? 'is-lit' : ''}" title="${lit ? '已亲手落印' : '试艺或细读后可落印'}">${s.stamp}</span>
              </div>
              <div class="foil-front-info">
                <h4>${s.shortName}</h4>
                <p>${s.region} · ${s.craftTag}</p>
                <span class="foil-flip-hint">点击翻转 · 查看传承密码 ↻</span>
              </div>
            </div>
            <div class="foil-card-face foil-card-back">
              <div>
                <div class="foil-back-head">
                  <h4>${s.shortName}</h4>
                  <span class="foil-code">${lit ? '已落朱印' : '待落朱印'}</span>
                </div>
                <p class="foil-back-motto">“${s.cardMeta?.motto || s.headline}”</p>
                <div class="foil-scores">${scoresHtml}</div>
              </div>
              <div class="foil-back-actions">
                <button type="button" class="mini-btn" data-open-craft="${s.index}">试一招</button>
                <button type="button" class="mini-btn mini-btn-accent" data-open-dossier="${s.index}">细读食志</button>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('.foil-card-slot').forEach((slot) => {
    const inner = slot.querySelector('.foil-card-inner');
    if (!COARSE_POINTER && !REDUCED_MOTION) {
      slot.addEventListener('pointermove', (e) => {
        if (slot.classList.contains('is-flipped')) return;
        const r = slot.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        const rx = (0.5 - ny) * 16;
        const ry = (nx - 0.5) * 18;
        inner.style.setProperty('--rx', `${rx.toFixed(1)}deg`);
        inner.style.setProperty('--ry', `${ry.toFixed(1)}deg`);
        slot.style.setProperty('--gx', `${(nx * 100).toFixed(1)}%`);
        slot.style.setProperty('--gy', `${(ny * 100).toFixed(1)}%`);
      });
      slot.addEventListener('pointerleave', () => {
        inner.style.setProperty('--rx', '0deg');
        inner.style.setProperty('--ry', '0deg');
      });
    }
    const toggleFlip = (e) => {
      if (e.target.closest('button')) return;
      slot.classList.toggle('is-flipped');
      sound.playSfx('card-flip');
    };
    slot.addEventListener('click', toggleFlip);
    slot.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip(e);
      }
    });
  });
}

function renderAtlasItems() {
  const listEl = document.getElementById('atlas-items-list');
  const counterEl = document.getElementById('atlas-lit-counter');
  if (counterEl) counterEl.textContent = `已点亮 ${state.stamps.size} / 7`;
  if (!listEl) return;

  listEl.innerHTML = SCENES.filter((s) => s.stamp)
    .map((s) => {
      const lit = state.stamps.has(s.id);
      return `
        <div class="atlas-item-card" data-scene-id="${s.id}" data-scene-idx="${s.index}">
          <div class="atlas-item-left">
            <div class="atlas-mini-seal ${lit ? 'is-lit' : ''}" title="${lit ? '已点亮印章' : '赏味即可点亮'}">${s.stamp}</div>
            <div>
              <h4 class="atlas-item-title">${s.officialName}</h4>
              <p class="atlas-item-meta">${s.region} · ${s.craftTag} · ${s.timeLabel}</p>
            </div>
          </div>
          <div class="atlas-item-btns">
            <button type="button" class="mini-btn" data-jump-scene="${s.index}">前往该幕</button>
            <button type="button" class="mini-btn mini-btn-accent" data-open-dossier="${s.index}">细读食志</button>
          </div>
        </div>
      `;
    })
    .join('');

  // 悬停右侧 Arc List 条目实时同步左侧 35mm 大片预览与地图高亮
  listEl.querySelectorAll('.atlas-item-card').forEach((card) => {
    card.addEventListener('mouseenter', () => {
      const idx = Number(card.dataset.sceneIdx);
      const sc = SCENES[idx];
      if (!sc) return;
      updateAtlasLivePreview(sc);
      document.querySelectorAll('.map-pin').forEach((pin) => {
        pin.classList.toggle('is-active', pin.dataset.city === sc.cityKey);
      });
    });
  });
}

function renderStampsTray() {
  const trayEl = document.getElementById('stamps-tray');
  const copyEl = document.getElementById('stamps-progress-copy');
  if (!trayEl || !copyEl) return;

  const count = state.stamps.size;
  copyEl.textContent =
    count === 7
      ? '已集齐全部七枚三晋风味朱印！你可以立即保存右侧高清藏书票级「中餐申遗·山西七味通关食帖」。'
      : `当前已点亮 ${count} / 7 枚三晋风味朱印。继续滑动赏味或点击下方一键点亮，即可合成完整通关食帖。`;

  trayEl.innerHTML = SCENES.filter((s) => s.stamp)
    .map((s) => {
      const lit = state.stamps.has(s.id);
      return `
        <div class="stamp-tile ${lit ? 'is-lit' : ''}">
          <div class="stamp-tile-glyph">${makeSealSvg(s.stamp, lit)}</div>
          <div class="stamp-tile-name">${s.shortName.split(' ')[0]}</div>
        </div>
      `;
    })
    .join('');
}

// ============================================================================
// 7. 升级版 Canvas 1080×1920 博物馆藏书票级《三晋七味通关食帖》
// ============================================================================
function drawSharePoster() {
  const canvas = dom.posterCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  // 温润古宣纸渐变底
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#f5ede0');
  grad.addColorStop(0.5, '#ede0cc');
  grad.addColorStop(1, '#e1cfb5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 淡墨太行远山写意线条（背景装饰）
  ctx.save();
  ctx.strokeStyle = 'rgba(138, 98, 62, 0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 410);
  ctx.bezierCurveTo(260, 330, 420, 430, 620, 360);
  ctx.bezierCurveTo(780, 305, 920, 390, W - 64, 345);
  ctx.stroke();
  ctx.restore();

  // 典雅双框线 + 四角回纹装饰角标
  ctx.strokeStyle = 'rgba(146, 86, 48, 0.42)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(46, 46, W - 92, H - 92);
  ctx.strokeStyle = 'rgba(146, 86, 48, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  const corners = [
    [64, 64, 1, 1],
    [W - 64, 64, -1, 1],
    [64, H - 64, 1, -1],
    [W - 64, H - 64, -1, -1],
  ];
  ctx.strokeStyle = '#a93422';
  ctx.lineWidth = 4;
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 34);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 34, cy);
    ctx.stroke();
  });

  // 顶部朱红题签
  ctx.fillStyle = '#a93422';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 246, 112, 492, 54, 27);
  ctx.fill();
  ctx.fillStyle = '#faf3e7';
  ctx.font = '600 24px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2026 中餐入选人类非遗 · 山西篇', W / 2, 148);

  // 主大标题
  ctx.fillStyle = '#1f1711';
  ctx.font = '900 112px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('三晋七味', W / 2, 306);

  ctx.fillStyle = '#5c4b3a';
  ctx.font = '500 31px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('中国传统饮食入遗 · 山西七项国家级非遗藏书票', W / 2, 372);

  // 分隔菱形金线
  ctx.strokeStyle = 'rgba(169, 52, 34, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(140, 424);
  ctx.lineTo(W / 2 - 26, 424);
  ctx.moveTo(W / 2 + 26, 424);
  ctx.lineTo(W - 140, 424);
  ctx.stroke();
  ctx.fillStyle = '#a93422';
  ctx.save();
  ctx.translate(W / 2, 424);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();

  // 七枚篆刻朱印与名录
  const items = SCENES.filter((s) => s.stamp);
  const startY = 492;
  const rowH = 158;
  items.forEach((s, idx) => {
    const y = startY + idx * rowH;
    const lit = state.stamps.has(s.id);

    // 淡底横栏
    ctx.fillStyle = lit ? 'rgba(255, 251, 244, 0.52)' : 'rgba(130, 104, 78, 0.06)';
    ctx.beginPath();
    ctx.roundRect(120, y - 12, W - 240, 128, 16);
    ctx.fill();

    // 印章框
    ctx.save();
    ctx.translate(148, y);
    ctx.fillStyle = lit ? '#a93422' : 'rgba(130, 108, 86, 0.1)';
    ctx.strokeStyle = lit ? '#a93422' : 'rgba(130, 108, 86, 0.38)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, 102, 102, 14);
    ctx.fill();
    ctx.stroke();
    if (lit) {
      ctx.strokeStyle = 'rgba(250, 243, 231, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(8, 8, 86, 86);
    }

    ctx.fillStyle = lit ? '#faf3e7' : '#8c7d6b';
    ctx.font = '900 54px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.stamp, 51, 70);
    ctx.restore();

    // 文字信息
    ctx.textAlign = 'left';
    ctx.fillStyle = '#201812';
    ctx.font = '700 36px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(s.officialName, 286, y + 44);

    ctx.fillStyle = '#685542';
    ctx.font = '400 24px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${s.region}  ·  ${s.headline}`, 286, y + 86);
  });

  // 底部荣誉落款与印章
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4e3e2f';
  ctx.font = '700 28px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText(`已点亮三晋风味朱印  ${state.stamps.size} / 7  枚`, W / 2, 1672);

  ctx.fillStyle = '#75624e';
  ctx.font = '400 22px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('2026年12月1日 · 联合国教科文组织人类非物质文化遗产代表作名录（编号 02444）', W / 2, 1732);
  ctx.fillText('全国 82 项配套子项 · 山西入选 7 项国家级非遗饮食技艺 · 三晋七味藏书票', W / 2, 1776);
}

// ============================================================================
// 8. 弹窗管理、磁吸按钮微交互、事件与主循环
// ============================================================================
function openAtlas(tabName = 'map-list') {
  ensureAtlasBuilt();
  switchAtlasTab(tabName);
  renderAtlasItems();
  renderCollectibleCards();
  renderStampsTray();
  drawSharePoster();
  if (!dom.atlasDialog.open) {
    dom.atlasDialog.showModal();
  }
}

function switchAtlasTab(tabName) {
  dom.atlasDialog.querySelectorAll('.atlas-tab').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  dom.atlasDialog.querySelectorAll('.atlas-panel').forEach((panel) => {
    const active = panel.id === `tab-${tabName}`;
    panel.hidden = !active;
    panel.classList.toggle('is-active', active);
  });
}

function jumpToScene(sceneIdx) {
  const scene = SCENES[sceneIdx];
  if (!scene) return;
  ensureSceneLoaded(sceneIdx);
  if (sceneIdx + 1 < sceneRefs.length) ensureSceneLoaded(sceneIdx + 1);
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  window.scrollTo({
    top: scene.targetP * maxScroll,
    behavior: REDUCED_MOTION ? 'auto' : 'smooth',
  });
}

// 手机竖屏横置提示控制（横屏时自动收起，也允许用户轻点跳过）
function bindRotateHint() {
  const overlay = document.getElementById('rotate-overlay');
  const dismissBtn = document.getElementById('rotate-dismiss-btn');
  if (!overlay) return;
  if (IS_SCREENSHOT || sessionStorage.getItem('sx_rotate_dismissed') === '1') {
    overlay.classList.add('is-dismissed');
    return;
  }
  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      overlay.classList.add('is-dismissed');
      try {
        sessionStorage.setItem('sx_rotate_dismissed', '1');
      } catch {}
    });
  }
  const onOrient = () => {
    if (window.innerWidth > window.innerHeight) {
      overlay.classList.add('is-landscape-ok');
    } else {
      overlay.classList.remove('is-landscape-ok');
    }
  };
  onOrient();
  window.addEventListener('orientationchange', onOrient, { passive: true });
  window.addEventListener('resize', onOrient, { passive: true });
}

// 21st.dev Magnetize Button 灵感：桌面端轻量磁吸手感
function bindMagneticButtons() {
  if (COARSE_POINTER || REDUCED_MOTION) return;
  document.addEventListener('pointermove', (e) => {
    const btn = e.target.closest('.magnetic-btn');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 5;
    const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 4;
    btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  });
  document.addEventListener(
    'pointerout',
    (e) => {
      const btn = e.target.closest('.magnetic-btn');
      if (btn) btn.style.transform = '';
    },
    true
  );
}

function bindEvents() {
  document.getElementById('brand-home-btn').addEventListener('click', () => jumpToScene(0));
  document.getElementById('open-atlas-btn').addEventListener('click', () => openAtlas('map-list'));
  document.getElementById('open-official-btn').addEventListener('click', () => openAtlas('official'));

  document.getElementById('dossier-prev-btn').addEventListener('click', () => {
    if (state.currentDossierIndex > 1) openDossier(state.currentDossierIndex - 1, true);
  });
  document.getElementById('dossier-next-btn').addEventListener('click', () => {
    if (state.currentDossierIndex < 7) openDossier(state.currentDossierIndex + 1, true);
  });
  document.getElementById('dossier-open-atlas-btn').addEventListener('click', () => {
    dom.dossierDialog.close();
    openAtlas('map-list');
  });

  document.getElementById('unlock-all-stamps-btn').addEventListener('click', unlockAllStamps);
  document.getElementById('download-poster-btn').addEventListener('click', () => {
    drawSharePoster();
    const link = document.createElement('a');
    link.download = '三晋七味-中餐申遗山西通关食帖.png';
    link.href = dom.posterCanvas.toDataURL('image/png');
    link.click();
  });

  dom.atlasDialog.querySelectorAll('.atlas-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchAtlasTab(btn.dataset.tab));
  });

  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-dialog]');
    if (closeBtn) {
      closeBtn.closest('dialog')?.close();
      return;
    }
    const craftBtn = e.target.closest('[data-open-craft]');
    if (craftBtn) {
      if (dom.atlasDialog.open) dom.atlasDialog.close();
      if (dom.dossierDialog.open) dom.dossierDialog.close();
      const sc = SCENES[Number(craftBtn.dataset.openCraft)];
      if (sc && craftController) craftController.open(sc);
      return;
    }
    const dossierBtn = e.target.closest('[data-open-dossier]');
    if (dossierBtn) {
      if (dom.atlasDialog.open) dom.atlasDialog.close();
      openDossier(Number(dossierBtn.dataset.openDossier), false);
      return;
    }
    const atlasBtn = e.target.closest('[data-open-atlas]');
    if (atlasBtn) {
      openAtlas(atlasBtn.dataset.openAtlas || 'map-list');
      return;
    }
    const jumpBtn = e.target.closest('[data-jump-scene]');
    if (jumpBtn) {
      if (dom.atlasDialog.open) dom.atlasDialog.close();
      jumpToScene(Number(jumpBtn.dataset.jumpScene));
    }
  });

  const craftDlg = document.getElementById('craft-dialog');
  [dom.dossierDialog, dom.atlasDialog, craftDlg].filter(Boolean).forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  window.addEventListener(
    'scroll',
    () => {
      if (FORCED_P !== null) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      state.targetP = clamp01(window.scrollY / maxScroll);
    },
    { passive: true }
  );

  if (!COARSE_POINTER && !REDUCED_MOTION) {
    window.addEventListener(
      'pointermove',
      (e) => {
        state.targetPointerX = (e.clientX / window.innerWidth - 0.5) * 2;
        state.targetPointerY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
  }

  bindDossierHoldStamp();
  bindMagneticButtons();
  bindRotateHint();
}

function tick() {
  if (IS_SCREENSHOT || REDUCED_MOTION || FORCED_P !== null) {
    state.currentP = state.targetP;
    state.pointerX = 0;
    state.pointerY = 0;
  } else {
    state.currentP += (state.targetP - state.currentP) * 0.12;
    state.pointerX += (state.targetPointerX - state.pointerX) * 0.08;
    state.pointerY += (state.targetPointerY - state.pointerY) * 0.08;
  }

  // 脏值检查：完全静止时不再重复写入 DOM 样式，彻底消除空闲抖动与多余重绘
  const key = `${state.currentP.toFixed(5)}|${state.pointerX.toFixed(4)}|${state.pointerY.toFixed(4)}|${state.introT.toFixed(4)}|${state.introRunning}`;
  if (key !== lastRenderKey) {
    lastRenderKey = key;
    renderAt(state.currentP);
  }
  state.rafId = requestAnimationFrame(tick);
}

// ============================================================================
// 9. 初始化与解码就绪（支持 QA ?screenshot=1 & ?p= 确定性钩子）
// ============================================================================
async function waitAllStageImages() {
  const imgs = Array.from(dom.layersRoot.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            img.decode?.().catch(() => {}).finally(resolve);
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', () => img.decode?.().catch(() => {}).finally(done), { once: true });
          img.addEventListener('error', done, { once: true });
        })
    )
  );
}

// 封面揭幕后按 s1 -> s7 逐幕静默预加载，彻底避免首屏一次性并发拉 26 张图卡顿主线程
function preloadRemainingScenesSequentially() {
  let nextIdx = 1;
  const scheduleNext = () => {
    if (nextIdx >= sceneRefs.length) {
      if (!atlasBuilt) {
        const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 500));
        idle(() => ensureAtlasBuilt());
      }
      return;
    }
    const idx = nextIdx++;
    ensureSceneLoaded(idx);
    const ref = sceneRefs[idx];
    const imgs = ref?.group ? Array.from(ref.group.querySelectorAll('img')) : [];
    const waitOne = Promise.all(
      imgs.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete && img.naturalWidth > 0) return resolve();
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          })
      )
    );
    Promise.race([waitOne, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      setTimeout(scheduleNext, 160);
    });
  };
  setTimeout(scheduleNext, 350);
}

async function init() {
  buildStage();
  craftController = createCraftController({
    sound,
    isStamped: (id) => state.stamps.has(id),
    onStampUnlocked: (id) => unlockStamp(id),
    onOpenDossier: (idx) => openDossier(idx, false),
    makeSealSvg,
  });
  bindEvents();

  if (FORCED_P !== null) {
    state.targetP = FORCED_P;
    state.currentP = FORCED_P;
  }

  renderAt(state.currentP);

  // screenshot 模式等待全部图层解码后落位并设置 #screenshot-ready
  if (IS_SCREENSHOT) {
    ensureAtlasBuilt();
    for (let i = 0; i < sceneRefs.length; i++) ensureSceneLoaded(i);
    await waitAllStageImages();
    state.introT = 1;
    renderAt(state.currentP);
    if (dom.loader) dom.loader.classList.add('is-hidden');
    requestAnimationFrame(() => {
      renderAt(state.currentP);
      document.body.id = 'screenshot-ready';
    });
    return;
  }

  // 正常浏览：仅等待封面 s0 核心 4 图就绪（最长 1.4s 兜底），秒级揭幕并播电影入场序列
  const coverImgs = Array.from(dom.layersRoot.querySelector('.scene-group')?.querySelectorAll('img') || []);
  await Promise.race([
    Promise.all(
      coverImgs.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete && img.naturalWidth > 0) return resolve();
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          })
      )
    ),
    new Promise((resolve) => setTimeout(resolve, 1400)),
  ]);

  if (dom.loader) dom.loader.classList.add('is-hidden');
  startCoverIntro();
  tick();

  // 揭幕后再启动背景乐流式加载与 s1..s7 逐幕静默预加载，首屏丝滑零阻塞
  setTimeout(() => sound.startBackgroundMusic(), 150);
  preloadRemainingScenesSequentially();
}

init();
