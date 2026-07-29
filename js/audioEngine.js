/**
 * AudioEngine
 * -----------
 * Encapsula todo el manejo de la Web Audio API: creación del contexto,
 * carga de archivos, entrada de micrófono y exposición de los datos
 * de frecuencia/onda que el visualizador necesita para dibujar.
 *
 * Esta clase no sabe nada de Canvas ni del DOM: solo produce datos de
 * audio. Esa separación es la que permite cambiar el renderizado sin
 * tocar esta pieza, o reutilizar esta pieza en otro visualizador.
 */

export class AudioEngine {
  /**
   * @param {number} fftSize Tamaño de la FFT. Debe ser potencia de 2.
   *   Valores mayores dan más resolución de frecuencia pero más costo.
   */
  constructor(fftSize = 2048) {
    this.audioContext = null;
    this.analyser = null;
    this.sourceNode = null;
    this.gainNode = null;

    this.fftSize = fftSize;
    this.frequencyData = null;
    this.timeDomainData = null;

    this.audioElement = null;
    this.isMicrophone = false;
    this.micStream = null;
  }

  /**
   * Crea el AudioContext de forma perezosa. Los navegadores exigen que
   * se cree o reanude tras una interacción del usuario, por eso no se
   * hace en el constructor.
   */
  _ensureContext() {
    if (!this.audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContextClass();

      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = this.fftSize;
      this.analyser.smoothingTimeConstant = 0.8;

      this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
      this.timeDomainData = new Uint8Array(this.analyser.frequencyBinCount);

      this.gainNode = this.audioContext.createGain();
      this.gainNode.connect(this.analyser);
      this.analyser.connect(this.audioContext.destination);
    }

    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  /**
   * Desconecta cualquier fuente de audio previa (archivo o micrófono)
   * sin destruir el AudioContext, para poder cambiar de fuente en
   * caliente.
   */
  _disconnectCurrentSource() {
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch (error) {
        // La fuente ya pudo haberse desconectado; no es un error real.
      }
      this.sourceNode = null;
    }

    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.src = '';
      this.audioElement = null;
    }

    if (this.micStream) {
      // Detener cada pista física del micrófono. Sin este paso, el
      // navegador sigue mostrando el ícono de "micrófono en uso"
      // aunque ya no se esté dibujando nada con esos datos.
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }

    this.isMicrophone = false;
  }

  /**
   * Carga un archivo de audio local y lo conecta al analizador.
   * Usa un elemento <audio> en vez de decodificar el buffer completo,
   * lo que permite controlar reproducción, pausa y progreso con la
   * misma API sencilla de HTMLMediaElement.
   *
   * @param {File} file
   * @returns {Promise<HTMLAudioElement>}
   */
  async loadFile(file) {
    this._ensureContext();
    this._disconnectCurrentSource();

    const objectUrl = URL.createObjectURL(file);
    const audioElement = new Audio();
    audioElement.src = objectUrl;
    audioElement.crossOrigin = 'anonymous';

    await new Promise((resolve, reject) => {
      audioElement.addEventListener('loadedmetadata', resolve, { once: true });
      audioElement.addEventListener('error', () => reject(new Error('No se pudo leer el archivo de audio')), { once: true });
    });

    const sourceNode = this.audioContext.createMediaElementSource(audioElement);
    sourceNode.connect(this.gainNode);

    this.sourceNode = sourceNode;
    this.audioElement = audioElement;
    this.isMicrophone = false;

    return audioElement;
  }

  /**
   * Solicita acceso al micrófono y lo conecta al analizador.
   * En este modo no hay control de reproducción/progreso: es una
   * fuente en vivo.
   */
  async useMicrophone() {
    this._ensureContext();
    this._disconnectCurrentSource();

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const sourceNode = this.audioContext.createMediaStreamSource(stream);

    // El micrófono se conecta al analizador pero no al destino, para
    // evitar retroalimentación (eco) por los parlantes.
    sourceNode.connect(this.analyser);

    this.sourceNode = sourceNode;
    this.micStream = stream;
    this.isMicrophone = true;
  }

  /**
   * Apaga el micrófono explícitamente: detiene las pistas físicas y
   * desconecta el nodo de audio. Deja el motor listo para recibir
   * otra fuente (archivo u otro micrófono) sin reiniciar el contexto.
   */
  stopMicrophone() {
    if (this.isMicrophone) {
      this._disconnectCurrentSource();
    }
  }

  play() {
    if (this.audioElement) {
      this.audioElement.play();
    }
  }

  pause() {
    if (this.audioElement) {
      this.audioElement.pause();
    }
  }

  seek(seconds) {
    if (this.audioElement) {
      this.audioElement.currentTime = seconds;
    }
  }

  get isPlaying() {
    return !!this.audioElement && !this.audioElement.paused;
  }

  get duration() {
    return this.audioElement ? this.audioElement.duration || 0 : 0;
  }

  get currentTime() {
    return this.audioElement ? this.audioElement.currentTime || 0 : 0;
  }

  /**
   * @returns {Uint8Array} Magnitud por banda de frecuencia (0-255).
   */
  getFrequencyData() {
    if (!this.analyser) return new Uint8Array(0);
    this.analyser.getByteFrequencyData(this.frequencyData);
    return this.frequencyData;
  }

  /**
   * @returns {Uint8Array} Forma de onda en el dominio del tiempo (0-255).
   */
  getTimeDomainData() {
    if (!this.analyser) return new Uint8Array(0);
    this.analyser.getByteTimeDomainData(this.timeDomainData);
    return this.timeDomainData;
  }
}
