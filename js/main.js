/**
 * main.js
 * -------
 * Única capa que conoce el DOM. Traduce eventos de la interfaz
 * (elegir archivo, dar play, cambiar de modo) en llamadas a
 * AudioEngine y Visualizer. Si mañana se cambia el HTML o se agrega
 * un framework, solo este archivo debería tener que cambiar.
 */

import { AudioEngine } from './audioEngine.js';
import { Visualizer } from './visualizer.js';

const dom = {
  canvas: document.getElementById('visualizer-canvas'),
  emptyState: document.getElementById('empty-state'),
  fileInput: document.getElementById('file-input'),
  micButton: document.getElementById('mic-button'),
  trackName: document.getElementById('track-name'),
  playButton: document.getElementById('play-button'),
  playIcon: document.getElementById('play-icon'),
  progressBar: document.getElementById('progress-bar'),
  timeDisplay: document.getElementById('time-display'),
  modeSelector: document.getElementById('mode-selector'),
  sensitivitySlider: document.getElementById('sensitivity-slider'),
};

const audioEngine = new AudioEngine();
const visualizer = new Visualizer(dom.canvas, audioEngine);

let progressTimerId = null;

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

function hideEmptyState() {
  dom.emptyState.style.display = 'none';
}

function setPlayingUI(isPlaying) {
  dom.playIcon.innerHTML = isPlaying ? '&#10074;&#10074;' : '&#9658;';
}

function startProgressLoop() {
  clearInterval(progressTimerId);
  progressTimerId = setInterval(() => {
    const duration = audioEngine.duration;
    const current = audioEngine.currentTime;

    if (duration > 0) {
      dom.progressBar.value = (current / duration) * 100;
    }
    dom.timeDisplay.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
  }, 250);
}

/* Carga de archivo local */

dom.fileInput.addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const audioElement = await audioEngine.loadFile(file);

    dom.micButton.textContent = 'Usar micrófono';
    dom.micButton.setAttribute('aria-pressed', 'false');
    dom.micButton.classList.remove('active');

    dom.trackName.textContent = file.name;
    dom.playButton.disabled = false;
    dom.progressBar.disabled = false;
    hideEmptyState();

    audioElement.addEventListener('ended', () => {
      setPlayingUI(false);
    });

    startProgressLoop();
    visualizer.start();
  } catch (error) {
    dom.trackName.textContent = 'Error al cargar el archivo';
    console.error(error);
  }
});

/* Entrada de micrófono (funciona como interruptor: activar / detener) */

dom.micButton.addEventListener('click', async () => {
  if (audioEngine.isMicrophone) {
    audioEngine.stopMicrophone();

    dom.micButton.textContent = 'Usar micrófono';
    dom.micButton.setAttribute('aria-pressed', 'false');
    dom.micButton.classList.remove('active');
    dom.trackName.textContent = 'Ningún audio cargado';
    dom.timeDisplay.textContent = '0:00 / 0:00';
    visualizer.stop();
    return;
  }

  try {
    await audioEngine.useMicrophone();

    dom.micButton.textContent = 'Detener micrófono';
    dom.micButton.setAttribute('aria-pressed', 'true');
    dom.micButton.classList.add('active');

    dom.trackName.textContent = 'Entrada de micrófono en vivo';
    dom.playButton.disabled = true;
    dom.progressBar.disabled = true;
    dom.timeDisplay.textContent = 'En vivo';
    hideEmptyState();

    clearInterval(progressTimerId);
    visualizer.start();
  } catch (error) {
    dom.trackName.textContent = 'Permiso de micrófono denegado';
    console.error(error);
  }
});

/* Reproducción / pausa */

dom.playButton.addEventListener('click', () => {
  if (audioEngine.isPlaying) {
    audioEngine.pause();
    setPlayingUI(false);
  } else {
    audioEngine.play();
    setPlayingUI(true);
  }
});

/* Barra de progreso: permite saltar a un punto de la pista */

dom.progressBar.addEventListener('input', () => {
  const duration = audioEngine.duration;
  if (duration > 0) {
    const seekTime = (dom.progressBar.value / 100) * duration;
    audioEngine.seek(seekTime);
  }
});

/* Selección de modo visual */

dom.modeSelector.addEventListener('click', (event) => {
  const button = event.target.closest('.mode-btn');
  if (!button) return;

  visualizer.setMode(button.dataset.mode);

  dom.modeSelector.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.classList.toggle('active', btn === button);
  });
});

/* Sensibilidad de la visualización */

dom.sensitivitySlider.addEventListener('input', () => {
  visualizer.setSensitivity(dom.sensitivitySlider.value / 100);
});
