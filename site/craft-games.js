// 三晋七味 V3 · 方案 A「一味一手艺」七幕专属交互 + 方案 E「亲手长按盖朱印」组件

export function createCraftController({ sound, isStamped, onStampUnlocked, onOpenDossier, makeSealSvg }) {
  const dialog = document.getElementById('craft-dialog');
  const titleEl = document.getElementById('craft-modal-title');
  const subEl = document.getElementById('craft-modal-sub');
  const hintEl = document.getElementById('craft-modal-hint');
  const stageEl = document.getElementById('craft-play-stage');
  const progressFill = document.getElementById('craft-progress-fill');
  const progressText = document.getElementById('craft-progress-text');
  const stampWrap = document.getElementById('craft-stamp-ceremony');
  const doneMsgEl = document.getElementById('craft-done-msg');
  const holdBtn = document.getElementById('craft-hold-stamp-btn');
  const holdRing = document.getElementById('craft-hold-ring');
  const holdGlyph = document.getElementById('craft-hold-glyph');
  const holdLabel = document.getElementById('craft-hold-label');
  const goDossierBtn = document.getElementById('craft-go-dossier-btn');

  let activeScene = null;
  let cleanupGame = null;
  let completed = false;
  let holdRaf = null;
  let holdStart = 0;
  let isHolding = false;

  function setProgress(pct, label) {
    const p = Math.max(0, Math.min(100, pct));
    if (progressFill) progressFill.style.width = `${p.toFixed(1)}%`;
    if (progressText && label !== undefined) progressText.textContent = label;
  }

  function triggerCraftComplete() {
    if (completed || !activeScene) return;
    completed = true;
    setProgress(100, '手艺达成 · 请亲手落印');
    sound?.playSfx('success');

    if (doneMsgEl) doneMsgEl.textContent = activeScene.craftPlay.doneText;
    if (stampWrap) {
      stampWrap.hidden = false;
      stampWrap.classList.add('is-revealed');
    }
    refreshHoldButton();
  }

  function refreshHoldButton() {
    if (!activeScene || !holdBtn) return;
    const already = isStamped(activeScene.id);
    holdGlyph.textContent = activeScene.stamp;
    holdBtn.classList.toggle('is-stamped', already);
    holdBtn.disabled = false;
    holdRing.style.strokeDashoffset = already ? '0' : '226';
    holdLabel.textContent = already
      ? `「${activeScene.stamp}」字朱印已盖妥 · 可再次重温盖印`
      : `长按 0.5 秒 · 亲手盖下「${activeScene.stamp}」字朱印`;
  }

  // 亲手长按盖朱印（物理蓄力 + 墨晕震动 + 沉稳落印音效）
  function startHold(e) {
    if (!activeScene) return;
    e.preventDefault();
    isHolding = true;
    holdStart = performance.now();
    holdBtn.classList.add('is-pressing');

    const duration = 520;
    const step = (now) => {
      if (!isHolding) return;
      const t = Math.min(1, (now - holdStart) / duration);
      holdRing.style.strokeDashoffset = String((226 * (1 - t)).toFixed(1));
      if (t >= 1) {
        isHolding = false;
        holdBtn.classList.remove('is-pressing');
        finishStampCeremony();
        return;
      }
      holdRaf = requestAnimationFrame(step);
    };
    holdRaf = requestAnimationFrame(step);
  }

  function cancelHold() {
    if (!isHolding) return;
    isHolding = false;
    if (holdRaf) cancelAnimationFrame(holdRaf);
    holdBtn.classList.remove('is-pressing');
    if (activeScene && !isStamped(activeScene.id)) {
      holdRing.style.strokeDashoffset = '226';
    }
  }

  function finishStampCeremony() {
    if (!activeScene) return;
    sound?.playSfx('stamp');
    onStampUnlocked(activeScene.id);
    holdBtn.classList.add('is-stamped', 'is-just-stamped');
    const shell = dialog.querySelector('.craft-shell');
    if (shell) {
      shell.classList.remove('is-shaking');
      void shell.offsetWidth;
      shell.classList.add('is-shaking');
    }
    setTimeout(() => holdBtn.classList.remove('is-just-stamped'), 900);
    refreshHoldButton();
  }

  if (holdBtn) {
    holdBtn.addEventListener('pointerdown', startHold);
    window.addEventListener('pointerup', cancelHold);
    window.addEventListener('pointercancel', cancelHold);
    // 键盘无障碍回车/空格也可直接触发落印
    holdBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finishStampCeremony();
      }
    });
  }

  if (goDossierBtn) {
    goDossierBtn.addEventListener('click', () => {
      const idx = activeScene?.index;
      dialog.close();
      if (idx) onOpenDossier(idx);
    });
  }

  dialog?.addEventListener('close', () => {
    cancelHold();
    if (cleanupGame) {
      cleanupGame();
      cleanupGame = null;
    }
  });

  // =========================================================================
  // 7 幕独立手艺交互玩法构建器
  // =========================================================================
  function mountGame(scene) {
    stageEl.innerHTML = '';
    const mode = scene.craftPlay.mode;

    // 1) s1 刀削面：横向快速挥刀削 3 刀，柳叶面飞弧落铜锅
    if (mode === 'slice') {
      let cuts = 0;
      const target = 3;
      setProgress(0, `已削 0 / ${target} 刀`);
      stageEl.innerHTML = `
        <div class="craft-arena arena-slice">
          <canvas class="craft-canvas" width="560" height="240"></canvas>
          <div class="arena-overlay-badge">向右快速划动鼠标 / 手指 · 飞刀削面</div>
          <button type="button" class="arena-assist-btn">或点击挥刀一削</button>
        </div>
      `;
      const canvas = stageEl.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      const assistBtn = stageEl.querySelector('.arena-assist-btn');
      const noodles = [];
      const splashes = [];
      let slashes = [];
      let dragging = false;
      let startX = 0;
      let lastSlashTime = 0;
      let animId = null;

      const spawnSlice = (yPos = 105) => {
        if (cuts >= target) return;
        cuts += 1;
        sound?.playSfx('slice');
        setProgress((cuts / target) * 100, `已削 ${cuts} / ${target} 刀`);
        slashes.push({ y: yPos, life: 1 });
        noodles.push({ x: 148, y: yPos, vx: 6.2 + Math.random() * 2, vy: -5.2 - Math.random() * 1.4, rot: -0.2, done: false });
        if (cuts >= target) {
          setTimeout(triggerCraftComplete, 650);
        }
      };

      const onDown = (e) => {
        dragging = true;
        const r = canvas.getBoundingClientRect();
        startX = e.clientX - r.left;
      };
      const onMove = (e) => {
        if (!dragging) return;
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = ((e.clientY - r.top) / r.height) * canvas.height;
        if (x - startX > 55 && performance.now() - lastSlashTime > 260) {
          lastSlashTime = performance.now();
          startX = x;
          spawnSlice(Math.max(55, Math.min(165, y)));
        }
      };
      const onUp = () => { dragging = false; };
      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      assistBtn.addEventListener('click', () => spawnSlice(95 + (cuts % 3) * 14));

      const loop = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // 左侧面团坯子
        ctx.fillStyle = '#efe2ca';
        ctx.beginPath();
        ctx.ellipse(104, 130, 62, 42, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 96, 62, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 右侧沸腾铜锅
        ctx.fillStyle = '#7c4324';
        ctx.beginPath();
        ctx.ellipse(438, 178, 92, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 232, 212, 0.72)';
        ctx.beginPath();
        ctx.ellipse(438, 174, 78, 22, 0, 0, Math.PI * 2);
        ctx.fill();

        // 刀光轨迹
        slashes = slashes.filter((s) => s.life > 0.02);
        slashes.forEach((s) => {
          ctx.save();
          ctx.strokeStyle = `rgba(250, 236, 206, ${s.life.toFixed(2)})`;
          ctx.lineWidth = 4 * s.life;
          ctx.beginPath();
          ctx.moveTo(82, s.y + 10);
          ctx.quadraticCurveTo(210, s.y - 36, 330, s.y - 12);
          ctx.stroke();
          ctx.restore();
          s.life *= 0.88;
        });

        // 柳叶面叶抛物线落入铜锅
        noodles.forEach((n) => {
          if (!n.done) {
            n.x += n.vx;
            n.y += n.vy;
            n.vy += 0.25;
            n.rot += 0.06;
            if (n.y >= 170 && n.x > 345) {
              n.done = true;
              for (let k = 0; k < 8; k++) {
                splashes.push({
                  x: n.x,
                  y: 170,
                  vx: (Math.random() - 0.5) * 4,
                  vy: -2.2 - Math.random() * 3,
                  life: 1,
                });
              }
            }
            ctx.save();
            ctx.translate(n.x, n.y);
            ctx.rotate(n.rot);
            ctx.fillStyle = '#faf0da';
            ctx.beginPath();
            ctx.ellipse(0, 0, 28, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        });

        // 沸水蒸汽微粒
        for (let i = splashes.length - 1; i >= 0; i--) {
          const sp = splashes[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vy += 0.06;
          sp.life -= 0.03;
          if (sp.life <= 0) {
            splashes.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `rgba(250, 243, 231, ${(sp.life * 0.75).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 4 + (1 - sp.life) * 8, 0, Math.PI * 2);
          ctx.fill();
        }
        animId = requestAnimationFrame(loop);
      };
      loop();
      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
    }

    // 2) s2 抿尖面：掌心向下推抿铜床，豆面坠入滚汤
    if (mode === 'press') {
      let count = 0;
      const target = 4;
      setProgress(0, `已推抿 0 / ${target} 次`);
      stageEl.innerHTML = `
        <div class="craft-arena arena-press">
          <div class="copper-grate">
            <div class="copper-holes">${'<span></span>'.repeat(18)}</div>
            <div class="dough-pad" id="press-dough-pad">掌心向下按压推抿</div>
          </div>
          <div class="soup-pot-drops" id="press-drops-zone"></div>
        </div>
      `;
      const pad = stageEl.querySelector('#press-dough-pad');
      const dropsZone = stageEl.querySelector('#press-drops-zone');
      const doPress = () => {
        if (count >= target) return;
        count += 1;
        sound?.playSfx('drop');
        setProgress((count / target) * 100, `已推抿 ${count} / ${target} 次`);
        pad.classList.remove('is-squished');
        void pad.offsetWidth;
        pad.classList.add('is-squished');
        for (let k = 0; k < 6; k++) {
          const d = document.createElement('i');
          d.className = 'minjian-drop';
          d.style.left = `${18 + Math.random() * 64}%`;
          d.style.animationDelay = `${(k * 0.04).toFixed(2)}s`;
          dropsZone.appendChild(d);
          setTimeout(() => d.remove(), 950);
        }
        if (count >= target) setTimeout(triggerCraftComplete, 550);
      };
      pad.addEventListener('pointerdown', doPress);
      return () => {};
    }

    // 3) s3 稷山麻花：左右搓条拧紧成琥珀麻花
    if (mode === 'twist') {
      let progress = 0;
      let lastX = null;
      let lastSfx = 0;
      setProgress(0, '拧花紧实度 0%');
      stageEl.innerHTML = `
        <div class="craft-arena arena-twist">
          <svg class="mahua-svg" viewBox="0 0 420 140" aria-hidden="true">
            <path id="strand-a" class="dough-strand strand-a" d="M40,70 C110,20 160,120 210,70 C260,20 310,120 380,70" />
            <path id="strand-b" class="dough-strand strand-b" d="M40,70 C110,120 160,20 210,70 C260,120 310,20 380,70" />
          </svg>
          <input type="range" min="0" max="100" value="0" class="twist-slider" aria-label="拖动搓拧稷山麻花" />
          <p class="arena-sub-tip">左右反复拖动滑块或滑动上方双股面绳，将其拧至金黄酥紧</p>
        </div>
      `;
      const slider = stageEl.querySelector('.twist-slider');
      const sA = stageEl.querySelector('#strand-a');
      const sB = stageEl.querySelector('#strand-b');
      const area = stageEl.querySelector('.arena-twist');

      const applyTwist = (val) => {
        progress = Math.max(progress, val);
        const amp = 42 - (progress / 100) * 18;
        const hueGold = progress > 75 ? '#d98a36' : '#e8c48b';
        sA.setAttribute('d', `M40,70 C95,${70 - amp} 135,${70 + amp} 185,70 C235,${70 - amp} 275,${70 + amp} 380,70`);
        sB.setAttribute('d', `M40,70 C95,${70 + amp} 135,${70 - amp} 185,70 C235,${70 + amp} 275,${70 - amp} 380,70`);
        sA.style.stroke = hueGold;
        sB.style.stroke = progress > 75 ? '#b9641f' : '#d8ad6b';
        setProgress(progress, `拧花紧实度 ${Math.round(progress)}%`);
        if (performance.now() - lastSfx > 160) {
          lastSfx = performance.now();
          sound?.playSfx('twist');
        }
        if (progress >= 98) triggerCraftComplete();
      };

      slider.addEventListener('input', (e) => applyTwist(Number(e.target.value)));
      area.addEventListener('pointermove', (e) => {
        if (e.buttons !== 1) return;
        if (lastX !== null) {
          const delta = Math.abs(e.clientX - lastX);
          const next = Math.min(100, progress + delta * 0.35);
          slider.value = String(Math.round(next));
          applyTwist(next);
        }
        lastX = e.clientX;
      });
      window.addEventListener('pointerup', () => { lastX = null; });
      return () => {};
    }

    // 4) s4 太谷饼：长按控制土炉温火在黄金区间松手出炉
    if (mode === 'hearth') {
      let heat = 8;
      let heating = false;
      let raf = null;
      setProgress(0, '长按蓄温 · 停在黄金区间松手');
      stageEl.innerHTML = `
        <div class="craft-arena arena-hearth">
          <div class="taigu-cake-preview" id="taigu-cake">
            <span class="cake-sesame"></span>
            <span class="cake-status" id="taigu-status">面坯待焙</span>
          </div>
          <div class="hearth-gauge">
            <div class="hearth-sweet-spot" title="茶黄起酥黄金区间">茶黄黄金区</div>
            <div class="hearth-needle" id="hearth-needle"></div>
          </div>
          <button type="button" class="action-btn action-btn-primary" id="hearth-hold-btn">按住文火慢焙 · 到金区松手</button>
        </div>
      `;
      const cake = stageEl.querySelector('#taigu-cake');
      const statusEl = stageEl.querySelector('#taigu-status');
      const needle = stageEl.querySelector('#hearth-needle');
      const btn = stageEl.querySelector('#hearth-hold-btn');

      const updateVis = () => {
        needle.style.left = `${heat.toFixed(1)}%`;
        const golden = Math.min(1, heat / 82);
        cake.style.filter = `brightness(${(1.06 - golden * 0.14).toFixed(2)}) sepia(${(golden * 0.65).toFixed(2)}) saturate(${(1 + golden * 0.8).toFixed(2)})`;
        cake.style.transform = `scale(${(0.92 + golden * 0.14).toFixed(3)})`;
      };

      const stepHeat = () => {
        if (!heating) return;
        heat += 0.95;
        if (heat > 98) heat = 12;
        updateVis();
        setProgress(heat, `土炉文火 ${Math.round(120 + heat * 1.1)}℃`);
        raf = requestAnimationFrame(stepHeat);
      };

      const onPressStart = (e) => {
        if (completed) return;
        e.preventDefault();
        heating = true;
        statusEl.textContent = '文火烘烤中…';
        raf = requestAnimationFrame(stepHeat);
      };
      const onPressEnd = () => {
        if (!heating) return;
        heating = false;
        cancelAnimationFrame(raf);
        if (heat >= 58 && heat <= 86) {
          statusEl.textContent = '茶黄鼓胀 · 满面焦香！';
          cake.classList.add('is-baked');
          sound?.playSfx('bake-ok');
          triggerCraftComplete();
        } else if (heat < 58) {
          statusEl.textContent = '火候尚浅，再多焙片刻';
          sound?.playSfx('twist');
        } else {
          statusEl.textContent = '火候略过，重来一炉试试';
          heat = 10;
          updateVis();
          sound?.playSfx('knock');
        }
      };

      btn.addEventListener('pointerdown', onPressStart);
      window.addEventListener('pointerup', onPressEnd);
      window.addEventListener('pointercancel', onPressEnd);
      updateVis();
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('pointerup', onPressEnd);
        window.removeEventListener('pointercancel', onPressEnd);
      };
    }

    // 5) s5 郭杜林月饼：连续敲击百年胡桃木模 3 下脱模
    if (mode === 'knock') {
      let knocks = 0;
      const target = 3;
      setProgress(0, `已轻磕木模 0 / ${target} 下`);
      stageEl.innerHTML = `
        <div class="craft-arena arena-knock">
          <button type="button" class="wood-mold-btn" id="wood-mold-btn">
            <span class="mold-face">
              <span class="mold-carve-ring">月 · 团圆</span>
              <span class="mold-sub">点击敲击胡桃木模</span>
            </span>
          </button>
        </div>
      `;
      const moldBtn = stageEl.querySelector('#wood-mold-btn');
      moldBtn.addEventListener('click', () => {
        if (knocks >= target) return;
        knocks += 1;
        sound?.playSfx('knock');
        setProgress((knocks / target) * 100, `已轻磕木模 ${knocks} / ${target} 下`);
        moldBtn.classList.remove('is-knocked');
        void moldBtn.offsetWidth;
        moldBtn.classList.add('is-knocked');
        if (knocks >= target) {
          moldBtn.classList.add('is-demolded');
          moldBtn.querySelector('.mold-sub').textContent = '晋式团圆月饼完整脱模！';
          setTimeout(triggerCraftComplete, 480);
        }
      });
      return () => {};
    }

    // 6) s6 平遥牛肉：逆纹切 3 片 + 轻点蘸山西老陈醋
    if (mode === 'carve') {
      let slices = 0;
      let dipped = false;
      setProgress(0, '先切 3 片平遥牛肉（0 / 3）');
      stageEl.innerHTML = `
        <div class="craft-arena arena-carve">
          <div class="beef-slab" id="beef-slab" role="button" tabindex="0">
            <div class="beef-grain"></div>
            <div class="beef-cuts" id="beef-cuts"></div>
            <span class="beef-tip">沿红润肌理划过或点击切片</span>
          </div>
          <button type="button" class="vinegar-dish" id="vinegar-dish" disabled>
            <span class="vinegar-pool">醋</span>
            <span>蘸一滴老陈醋</span>
          </button>
        </div>
      `;
      const slab = stageEl.querySelector('#beef-slab');
      const cutsEl = stageEl.querySelector('#beef-cuts');
      const dish = stageEl.querySelector('#vinegar-dish');
      let lastCut = 0;

      const doSlice = () => {
        if (slices >= 3 || performance.now() - lastCut < 200) return;
        lastCut = performance.now();
        slices += 1;
        sound?.playSfx('slice');
        const piece = document.createElement('span');
        piece.className = 'beef-slice-piece';
        cutsEl.appendChild(piece);
        if (slices < 3) {
          setProgress(slices * 25, `已切 ${slices} / 3 片薄肉`);
        } else {
          setProgress(78, '切面红润如霞 · 请轻点右侧蘸老陈醋');
          dish.disabled = false;
          dish.classList.add('is-ready');
        }
      };

      slab.addEventListener('click', doSlice);
      slab.addEventListener('pointermove', (e) => {
        if (e.buttons === 1) doSlice();
      });
      dish.addEventListener('click', () => {
        if (slices < 3 || dipped) return;
        dipped = true;
        sound?.playSfx('vinegar');
        dish.classList.add('is-dipped');
        setProgress(100, '咸鲜回甘 · 正宗平遥味！');
        setTimeout(triggerCraftComplete, 350);
      });
      return () => {};
    }

    // 7) s7 六味斋酱肉：左右拖动木勺淋百年老卤
    if (mode === 'ladle') {
      let glaze = 0;
      let lastX = null;
      let lastSfx = 0;
      setProgress(0, '老汤浇卤进度 0%');
      stageEl.innerHTML = `
        <div class="craft-arena arena-ladle" id="ladle-arena">
          <div class="ladle-spoon" id="ladle-spoon">木勺 · 百年老卤</div>
          <div class="braised-meat-plate" id="braised-plate">
            <div class="amber-glaze-layer" id="amber-glaze"></div>
            <span>六味斋琥珀酱肘花</span>
          </div>
          <input type="range" min="0" max="100" value="0" class="twist-slider" aria-label="拖动木勺淋百年老卤" />
        </div>
      `;
      const spoon = stageEl.querySelector('#ladle-spoon');
      const glazeLayer = stageEl.querySelector('#amber-glaze');
      const slider = stageEl.querySelector('.twist-slider');
      const arena = stageEl.querySelector('#ladle-arena');

      const pour = (val) => {
        glaze = Math.max(glaze, val);
        spoon.style.transform = `translateX(${((val - 50) * 1.9).toFixed(1)}px) rotate(${(-8 + (val / 100) * 16).toFixed(1)}deg)`;
        glazeLayer.style.opacity = String((glaze / 100).toFixed(2));
        setProgress(glaze, `百年老卤浸润 ${Math.round(glaze)}%`);
        if (performance.now() - lastSfx > 220) {
          lastSfx = performance.now();
          sound?.playSfx('ladle');
        }
        if (glaze >= 96) triggerCraftComplete();
      };

      slider.addEventListener('input', (e) => pour(Number(e.target.value)));
      arena.addEventListener('pointermove', (e) => {
        if (e.buttons !== 1) return;
        if (lastX !== null) {
          const next = Math.min(100, glaze + Math.abs(e.clientX - lastX) * 0.4);
          slider.value = String(Math.round(next));
          pour(next);
        }
        lastX = e.clientX;
      });
      window.addEventListener('pointerup', () => { lastX = null; });
      return () => {};
    }

    return () => {};
  }

  return {
    open(scene) {
      if (!scene || !scene.craftPlay || !dialog) return;
      if (cleanupGame) {
        cleanupGame();
        cleanupGame = null;
      }
      activeScene = scene;
      completed = false;

      titleEl.textContent = `${scene.craftPlay.title} · ${scene.shortName}`;
      subEl.textContent = `${scene.region} · ${scene.craftTag}`;
      hintEl.textContent = scene.craftPlay.hint;

      // 若该幕已盖印，依然允许重玩，下方同时可直达长按盖印重温
      stampWrap.hidden = true;
      stampWrap.classList.remove('is-revealed');
      cleanupGame = mountGame(scene);

      if (!dialog.open) {
        dialog.showModal();
      }
    },
    refreshHoldButton,
    makeSealSvg,
  };
}
