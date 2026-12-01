/**
 * SÀI GÒN LIFE SIM - WEB AUDIO SYNTHESIZER ENGINE
 * Tạo hiệu ứng âm thanh & nhạc nền Sài Gòn Lo-fi / Karaoke bằng Web Audio API
 */
class SaigonAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.rainNode = null;
    // Hệ thống âm thanh động cơ xe máy 3D thời gian thực
    this.bikeEngineNodes = null;
    this.bikeMovingState = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBGM();
      this.stopMotorbikeEngine();
    }
    return this.muted;
  }

  playTone(freq = 440, duration = 0.12, type = 'sine', volume = 0.12, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Tiếng "Ting ting" nhận tiền kiểu Momo / Ngân hàng
  playMoney() {
    this.playTone(987.77, 0.12, 'sine', 0.15, 0);     // B5
    this.playTone(1318.51, 0.28, 'triangle', 0.18, 0.09); // E6
  }

  // Tiếng chi tiêu / thanh toán dịch vụ
  playSpend() {
    this.playTone(659.25, 0.1, 'sine', 0.12, 0);
    this.playTone(523.25, 0.16, 'triangle', 0.12, 0.08);
  }

  // Tiếng click nút UI
  playClick() {
    this.playTone(720, 0.05, 'sine', 0.07, 0);
  }

  // Tiếng hoàn thành xuất sắc / Thăng chức
  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.15, idx * 0.09);
    });
  }

  // Tiếng cảnh báo / Sai trong mini-game
  playError() {
    this.playTone(220, 0.15, 'sawtooth', 0.1, 0);
    this.playTone(185, 0.22, 'sawtooth', 0.1, 0.1);
  }

  // Tiếng còi xe Sài Gòn vui nhộn
  playHorn() {
    this.playTone(480, 0.09, 'square', 0.06, 0);
    this.playTone(540, 0.12, 'square', 0.06, 0.1);
  }

  /**
   * Bật âm thanh nổ máy & tiếng pô xe máy Sài Gòn khi nhân vật lên xe
   */
  startMotorbikeEngine() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    // Nếu đang nổ máy rồi thì không tạo trùng
    if (this.bikeEngineNodes) return;

    const now = this.ctx.currentTime;

    // Hiệu ứng đề máy "Brừm brừm!" lúc vừa lên xe
    this.playTone(68, 0.14, 'sawtooth', 0.08, 0);
    this.playTone(95, 0.18, 'sawtooth', 0.09, 0.12);
    this.playTone(125, 0.22, 'triangle', 0.08, 0.25);

    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const masterGain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(48, now);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(96, now);

      // Nhịp nổ garanti (chug-chug)
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(11, now);
      lfoGain.gain.setValueAtTime(6, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(210, now);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(0.032, now + 0.25);

      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);

      this.bikeEngineNodes = { osc1, osc2, lfo, lfoGain, filter, masterGain };
      this.bikeMovingState = false;
    } catch (e) {
      console.warn('Motorbike audio init skipped:', e);
    }
  }

  /**
   * Điều chỉnh tiếng rồ ga xe máy khi xe đang chạy hoặc giảm ga về garanti khi dừng
   */
  updateMotorbikeEngine(isMoving = false) {
    if (this.muted) {
      if (this.bikeEngineNodes) this.stopMotorbikeEngine();
      return;
    }
    if (!this.bikeEngineNodes || !this.ctx) return;
    if (this.bikeMovingState === isMoving) return;
    this.bikeMovingState = isMoving;

    const now = this.ctx.currentTime;
    const { osc1, osc2, lfo, filter, masterGain } = this.bikeEngineNodes;

    if (isMoving) {
      // Vặn ga chạy trên phố: Tần số & âm lượng pô xe tăng lên chân thực
      osc1.frequency.setTargetAtTime(76, now, 0.12);
      osc2.frequency.setTargetAtTime(152, now, 0.12);
      lfo.frequency.setTargetAtTime(19, now, 0.12);
      filter.frequency.setTargetAtTime(390, now, 0.12);
      masterGain.gain.setTargetAtTime(0.068, now, 0.1);
    } else {
      // Nhả ga dừng xe / chờ đèn đỏ: Tiếng nổ garanti êm nhẹ
      osc1.frequency.setTargetAtTime(46, now, 0.15);
      osc2.frequency.setTargetAtTime(92, now, 0.15);
      lfo.frequency.setTargetAtTime(10.5, now, 0.15);
      filter.frequency.setTargetAtTime(195, now, 0.15);
      masterGain.gain.setTargetAtTime(0.025, now, 0.15);
    }
  }

  /**
   * Tắt máy xe khi nhân vật xuống xe đi bộ hoặc bước vào quán
   */
  stopMotorbikeEngine() {
    if (!this.bikeEngineNodes) return;
    const nodes = this.bikeEngineNodes;
    this.bikeEngineNodes = null;
    this.bikeMovingState = false;

    try {
      const now = this.ctx ? this.ctx.currentTime : 0;
      nodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
      setTimeout(() => {
        try {
          nodes.osc1.stop();
          nodes.osc2.stop();
          nodes.lfo.stop();
          nodes.masterGain.disconnect();
        } catch (err) { /* ignore */ }
      }, 150);
    } catch (e) { /* ignore */ }
  }

  // Tiếng tin nhắn chat mới
  playChatPop() {
    this.playTone(880, 0.07, 'sine', 0.08, 0);
    this.playTone(1174.66, 0.09, 'sine', 0.08, 0.05);
  }

  // Giai điệu Karaoke khi người chơi hát
  playKaraokeNote(step = 0) {
    const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
    const freq = scale[step % scale.length];
    this.playTone(freq, 0.24, 'triangle', 0.14, 0);
    this.playTone(freq * 1.5, 0.24, 'sine', 0.06, 0.02);
  }

  // Nhạc nền Lo-fi Sài Gòn nhẹ nhàng
  startBGM() {
    if (this.muted || this.bgmPlaying) return;
    this.init();
    if (!this.ctx) return;
    this.bgmPlaying = true;

    const chords = [
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [220.00, 261.63, 329.63, 392.00], // Am7
      [174.61, 220.00, 261.63, 349.23], // Fmaj7
      [196.00, 246.94, 293.66, 392.00]  // G6
    ];
    let chordIndex = 0;

    const playLoop = () => {
      if (!this.bgmPlaying || this.muted) return;
      const chord = chords[chordIndex % chords.length];
      chord.forEach((freq, i) => {
        this.playTone(freq, 1.8, 'sine', 0.025, i * 0.12);
      });
      // Thêm nốt giai điệu ngẫu nhiên nhẹ
      const melodyFreq = chord[Math.floor(Math.random() * chord.length)] * 2;
      this.playTone(melodyFreq, 0.5, 'triangle', 0.02, 0.9);
      chordIndex++;
      this.bgmTimer = setTimeout(playLoop, 2400);
    };

    playLoop();
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

window.saigonAudio = new SaigonAudioEngine();
