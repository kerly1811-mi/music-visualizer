/**
 * Visualizer
 * ----------
 * Responsable únicamente de dibujar en el <canvas> a partir de los
 * datos que le entrega AudioEngine. No conoce archivos, ni botones,
 * ni el estado de reproducción: solo recibe un array de números y
 * los convierte en gráficos.
 *
 * Añadir un modo visual nuevo implica solo:
 *   1. Escribir un método privado `_drawNombreDelModo(data)`.
 *   2. Registrarlo en el objeto `this.modes`.
 */

export class Visualizer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {AudioEngine} audioEngine
   */
  constructor(canvas, audioEngine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audioEngine = audioEngine;

    this.mode = 'bars';
    this.sensitivity = 1;
    this.animationFrameId = null;

    this.colorAmber = '#ffb000';
    this.colorAmberDim = 'rgba(255, 176, 0, 0.15)';

    this.modes = {
      bars: (data) => this._drawBars(data),
      wave: (data) => this._drawWave(data),
      circle: (data) => this._drawCircle(data),
    };

    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  /**
   * Ajusta la resolución interna del canvas al tamaño real en
   * pantalla, considerando devicePixelRatio para que se vea nítido
   * en pantallas de alta densidad.
   */
  _resize() {
    const ratio = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * ratio;
    this.canvas.height = rect.height * ratio;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.width = rect.width;
    this.height = rect.height;
  }

  setMode(mode) {
    if (this.modes[mode]) {
      this.mode = mode;
    }
  }

  setSensitivity(multiplier) {
    this.sensitivity = multiplier;
  }

  start() {
    if (this.animationFrameId) return;
    const loop = () => {
      this._renderFrame();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this._clear();
  }

  _clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  _renderFrame() {
    this._clear();

    const draw = this.modes[this.mode];
    if (!draw) return;

    if (this.mode === 'wave') {
      draw(this.audioEngine.getTimeDomainData());
    } else {
      draw(this.audioEngine.getFrequencyData());
    }
  }

  /** Modo barras: espectro de frecuencia clásico. */
  _drawBars(data) {
    const ctx = this.ctx;
    const barCount = Math.min(96, data.length);
    const step = Math.floor(data.length / barCount);
    const barWidth = this.width / barCount;
    const gap = barWidth * 0.2;

    for (let i = 0; i < barCount; i++) {
      const value = data[i * step] / 255;
      const barHeight = value * this.height * this.sensitivity;

      const x = i * barWidth;
      const y = this.height - barHeight;

      const gradient = ctx.createLinearGradient(0, y, 0, this.height);
      gradient.addColorStop(0, this.colorAmber);
      gradient.addColorStop(1, this.colorAmberDim);

      ctx.fillStyle = gradient;
      ctx.fillRect(x + gap / 2, y, barWidth - gap, barHeight);
    }
  }

  /** Modo onda: forma de onda en el dominio del tiempo. */
  _drawWave(data) {
    const ctx = this.ctx;
    ctx.lineWidth = 2;
    ctx.strokeStyle = this.colorAmber;
    ctx.beginPath();

    const sliceWidth = this.width / data.length;
    let x = 0;

    for (let i = 0; i < data.length; i++) {
      const value = data[i] / 128 - 1;
      const y = (value * this.sensitivity * 0.5 + 0.5) * this.height;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      x += sliceWidth;
    }

    ctx.stroke();
  }

  /**
   * Modo círculo: espectro proyectado radialmente.
   *
   * Las frecuencias graves concentran casi toda la energía y las
   * agudas casi no tienen amplitud. Si se recorriera el array de
   * frecuencias en un solo sentido alrededor del círculo, el efecto
   * visual sería que solo un sector se ve "vivo" y el resto queda
   * plano. Para evitarlo, se arranca arriba del círculo y se reparten
   * las frecuencias de graves a agudos de forma simétrica hacia la
   * izquierda y hacia la derecha, como en la mayoría de visualizadores
   * circulares conocidos.
   */
  _drawCircle(data) {
    const ctx = this.ctx;
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    const baseRadius = Math.min(this.width, this.height) * 0.2;

    const halfBarCount = Math.min(80, Math.floor(data.length / 2));
    const step = Math.floor(data.length / (halfBarCount * 2));
    const angleStep = Math.PI / halfBarCount;
    const startAngle = -Math.PI / 2; // 0 rad quedaría a la derecha; -90° lo sube a las 12.

    ctx.strokeStyle = this.colorAmber;
    ctx.lineWidth = 2;

    const drawBar = (angle, magnitude) => {
      const barLength = magnitude * baseRadius * 1.5 * this.sensitivity;
      const x1 = centerX + Math.cos(angle) * baseRadius;
      const y1 = centerY + Math.sin(angle) * baseRadius;
      const x2 = centerX + Math.cos(angle) * (baseRadius + barLength);
      const y2 = centerY + Math.sin(angle) * (baseRadius + barLength);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    for (let i = 0; i < halfBarCount; i++) {
      const value = data[i * step] / 255;

      // Mismo valor de frecuencia, reflejado a ambos lados del círculo.
      drawBar(startAngle + i * angleStep, value);
      drawBar(startAngle - i * angleStep, value);
    }

    ctx.beginPath();
    ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
    ctx.strokeStyle = this.colorAmberDim;
    ctx.stroke();
  }
}
