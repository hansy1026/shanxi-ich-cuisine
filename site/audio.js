// 三晋七味 · 背景纯音乐播放引擎（assets/audio/bgm.mp3）+ 手艺/盖印拟真音效引擎
// 彻底修复音频启动竞态与音量卡顿：
// 1. 移除 HTML autoplay 竞态，由单一 Audio 实例在加载完成即刻干净尝试直接出声播放；
// 2. 全程维持正常目标音量（0.55），绝不在失败前压低音量；
// 3. 若浏览器 Autoplay Policy 拦截了无点击自动播放，立刻呈现清晰典雅的轻触启乐提示，
//    点击页面任意处/按钮/按键的瞬间 100% 满音量响起并自动隐藏提示。

export class ShanxiSoundscape {
  constructor({ disabled = false, bgmUrl = 'assets/audio/bgm.mp3', targetVolume = 0.55 } = {}) {
    this.disabled = disabled;
    this.enabled = !disabled;
    this.bgmUrl = bgmUrl;
    this.targetVolume = targetVolume;
    this.bgm = null;
    this.bgmPlaying = false;
    this.isAttempting = false;
    this.ctx = null;
    this.sfxGain = null;
    this.promptEl = null;

    if (!this.disabled) {
      this._initBgm();
      this._bindUserGestureUnlock();
    } else {
      const existing = document.getElementById('site-bgm');
      if (existing) {
        existing.pause();
        existing.muted = true;
      }
    }
  }

  _initBgm() {
    const existing = document.getElementById('site-bgm');
    const audio = existing || new Audio(this.bgmUrl);
    if (!existing) audio.src = this.bgmUrl;
    audio.loop = true;
    audio.preload = 'none';
    audio.muted = false;
    audio.volume = this.targetVolume;
    audio.setAttribute('playsinline', '');
    this.bgm = audio;
    this.promptEl = document.getElementById('audio-unlock-hint');

    audio.addEventListener('playing', () => {
      this.bgmPlaying = true;
      this.isAttempting = false;
      this._hidePrompt();
    });

    // 若浏览器允许直接自动播放但首帧还在缓冲，缓冲就绪时补试一次
    audio.addEventListener(
      'canplay',
      () => {
        if (!this.bgmPlaying && !this.disabled) {
          this._tryStartImmediate();
        }
      },
      { once: true }
    );
  }

  _showPrompt() {
    if (this.promptEl && !this.bgmPlaying && !this.disabled) {
      this.promptEl.classList.add('is-visible');
    }
  }

  _hidePrompt() {
    if (this.promptEl) {
      this.promptEl.classList.remove('is-visible');
    }
  }

  // 封面首屏揭幕后再启动音频缓冲与试播，避免 3MB MP3 抢占首屏封面图带宽
  startBackgroundMusic() {
    if (this.disabled || !this.bgm) return;
    if (this.bgm.preload !== 'auto') {
      this.bgm.preload = 'auto';
    }
    this._tryStartImmediate();
  }

  _tryStartImmediate() {
    if (!this.bgm || this.disabled || this.bgmPlaying || this.isAttempting) return;
    this.isAttempting = true;
    this.bgm.muted = false;
    this.bgm.volume = this.targetVolume;
    const p = this.bgm.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.bgmPlaying = true;
        this.isAttempting = false;
        this._hidePrompt();
      }).catch(() => {
        this.bgmPlaying = false;
        this.isAttempting = false;
        this._showPrompt();
      });
    } else {
      this.isAttempting = false;
    }
  }

  _unlockFromGesture() {
    if (this.disabled || !this.bgm) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgmPlaying && !this.bgm.paused) {
      this._hidePrompt();
      return;
    }

    this.bgm.muted = false;
    this.bgm.volume = this.targetVolume;
    const p = this.bgm.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.bgmPlaying = true;
        this.bgm.volume = this.targetVolume;
        this._hidePrompt();
      }).catch(() => {
        this.bgm.volume = this.targetVolume;
      });
    }
  }

  _bindUserGestureUnlock() {
    const onGesture = () => this._unlockFromGesture();
    ['pointerdown', 'mousedown', 'click', 'touchstart', 'keydown'].forEach((evt) => {
      window.addEventListener(evt, onGesture, { passive: true, capture: true });
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.bgm && this.bgm.paused && this.bgmPlaying) {
        this.bgm.play().catch(() => {});
      }
    });
  }

  _ensureSfxContext() {
    if (this.ctx || this.disabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    this.sfxGain.connect(this.ctx.destination);
  }

  setScene() {}

  playSfx(type) {
    if (!this.enabled || this.disabled) return;
    if (!this.bgmPlaying || (this.bgm && this.bgm.paused)) {
      this._unlockFromGesture();
    }
    this._ensureSfxContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;

    if (type === 'slice') {
      this._noiseBurst(now, 0.12, 2400, 900, 0.16);
      this._tonePing(now + 0.09, 520, 310, 0.14, 0.08, 'sine');
    } else if (type === 'drop') {
      this._tonePing(now, 410, 740, 0.12, 0.11, 'sine');
      this._tonePing(now + 0.07, 560, 880, 0.1, 0.07, 'sine');
    } else if (type === 'twist') {
      this._noiseBurst(now, 0.09, 1300, 700, 0.09);
      this._tonePing(now, 330, 440, 0.09, 0.06, 'triangle');
    } else if (type === 'bake-ok') {
      [440, 554.37, 659.25].forEach((hz, i) => {
        this._tonePing(now + i * 0.06, hz, hz, 0.55, 0.08, 'triangle');
      });
    } else if (type === 'knock') {
      this._tonePing(now, 210, 95, 0.14, 0.24, 'triangle');
      this._noiseBurst(now, 0.04, 1100, 400, 0.14);
    } else if (type === 'vinegar') {
      this._noiseBurst(now, 0.07, 2600, 1400, 0.08);
      this._tonePing(now + 0.03, 620, 980, 0.14, 0.09, 'sine');
    } else if (type === 'ladle') {
      this._noiseBurst(now, 0.22, 1600, 620, 0.11);
      this._tonePing(now + 0.04, 290, 420, 0.2, 0.06, 'sine');
    } else if (type === 'stamp') {
      this._tonePing(now, 145, 58, 0.22, 0.34, 'sine');
      this._noiseBurst(now, 0.07, 850, 260, 0.18);
      this._tonePing(now + 0.12, 587.33, 587.33, 0.9, 0.09, 'triangle');
      this._tonePing(now + 0.22, 880.0, 880.0, 1.1, 0.06, 'sine');
    } else if (type === 'card-flip') {
      this._noiseBurst(now, 0.08, 1900, 800, 0.09);
    } else if (type === 'success') {
      [293.66, 392.0, 440.0, 587.33].forEach((hz, i) => {
        this._tonePing(now + i * 0.08, hz, hz, 0.7, 0.08, 'triangle');
      });
    }
  }

  _tonePing(startTime, fStart, fEnd, dur, vol, wave = 'sine') {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(fStart, startTime);
    if (fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), startTime + dur);
    }
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, startTime + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.03);
  }

  _noiseBurst(startTime, dur, fStart, fEnd, vol) {
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(fStart, startTime);
    flt.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), startTime + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }
}
