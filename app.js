(() => {
  'use strict';

  const PRESETS = {
    light: {
      dotDensity: 25,
      lineDensity: 25,
      lineWidth: 1,
      opacity: 60,
      colorMode: 'mixed',
      grain: false,
    },
    balanced: {
      dotDensity: 45,
      lineDensity: 45,
      lineWidth: 1.5,
      opacity: 75,
      colorMode: 'mixed',
      grain: true,
    },
    strong: {
      dotDensity: 75,
      lineDensity: 75,
      lineWidth: 2,
      opacity: 90,
      colorMode: 'color',
      grain: true,
    },
    classic: {
      dotDensity: 60,
      lineDensity: 55,
      lineWidth: 2,
      opacity: 95,
      colorMode: 'black',
      grain: false,
    },
  };

  const state = {
    image: null,
    fileName: 'image',
    originalUrl: null,
    outputUrl: null,
    outputBlob: null,
    seed: Math.floor(Math.random() * 0xffffffff),
    view: 'split',
    renderId: 0,
    rafId: 0,
    params: { ...PRESETS.balanced },
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    dropZone: $('drop-zone'),
    uploadInput: $('upload-input'),
    sampleBtn: $('sample-btn'),
    emptySampleBtn: $('empty-sample-btn'),
    clearBtn: $('clear-btn'),
    resetParamsBtn: $('reset-params-btn'),
    regenerateBtn: $('regenerate-btn'),
    downloadBtn: $('download-btn'),
    copyBtn: $('copy-btn'),
    themeToggle: $('theme-toggle'),

    dotDensity: $('dot-density'),
    dotDensityVal: $('dot-density-val'),
    lineDensity: $('line-density'),
    lineDensityVal: $('line-density-val'),
    lineWidth: $('line-width'),
    lineWidthVal: $('line-width-val'),
    noiseOpacity: $('noise-opacity'),
    noiseOpacityVal: $('noise-opacity-val'),
    colorMode: $('color-mode'),
    grainToggle: $('grain-toggle'),

    presetBtns: Array.from(document.querySelectorAll('.preset-btn')),
    viewTabs: Array.from(document.querySelectorAll('.view-tab')),

    imageMeta: $('image-meta'),
    emptyState: $('empty-state'),
    viewSplit: $('view-split'),
    viewSideBySide: $('view-side-by-side'),
    viewOutput: $('view-output'),

    splitContainer: $('split-container'),
    splitSlider: $('split-slider'),
    splitOriginal: $('split-original'),
    splitOutput: $('split-output'),
    uploaded: $('uploaded'),
    output: $('output'),
    outputSingle: $('output-single'),

    statsBar: $('stats-bar'),
    statDots: $('stat-dots'),
    statLines: $('stat-lines'),
    statTime: $('stat-time'),

    canvas: $('canvas'),
    toast: $('toast'),
  };

  let toastTimer = null;

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2400);
  }

  /* Deterministic fast PRNG (Mulberry32) */
  function createRng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickColor(mode, rand, alpha) {
    switch (mode) {
      case 'black':
        return `rgba(15, 23, 42, ${alpha})`;
      case 'gray': {
        const v = Math.floor(70 + rand() * 115);
        return `rgba(${v}, ${v}, ${v}, ${alpha})`;
      }
      case 'color': {
        const r = Math.floor(rand() * 235);
        const g = Math.floor(rand() * 235);
        const b = Math.floor(rand() * 235);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      }
      case 'mixed':
      default: {
        const dark = rand() < 0.62;
        const v = dark ? Math.floor(rand() * 50) : Math.floor(215 + rand() * 40);
        return `rgba(${v}, ${v}, ${v}, ${alpha})`;
      }
    }
  }

  function applySubtleGrain(ctx, width, height, seed) {
    // Skip grain on extremely large images to keep UI responsive
    if (width * height > 12_000_000) return;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    let s = (seed ^ 0x9e3779b9) >>> 0;

    for (let i = 0, len = data.length; i < len; i += 4) {
      if (data[i + 3] === 0) continue;
      // Fast inline LCG for low-overhead per-pixel perturbation
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const delta = ((s >>> 24) % 25) - 12;
      const r = data[i] + delta;
      const g = data[i + 1] + delta;
      const b = data[i + 2] + delta;
      data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    ctx.putImageData(imageData, 0, 0);
  }

  function scheduleRender() {
    if (!state.image) return;
    cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(renderImage);
  }

  function renderImage() {
    const img = state.image;
    if (!img) return;

    const start = performance.now();
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    const canvas = els.canvas;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { willReadFrequently: state.params.grain });
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    if (state.params.grain) {
      applySubtleGrain(ctx, width, height, state.seed);
    }

    const rand = createRng(state.seed);
    const minDim = Math.min(width, height);
    const diag = Math.hypot(width, height);
    const scale = Math.max(1, minDim / 600);
    const alpha = +(state.params.opacity / 100).toFixed(2);
    const colorMode = state.params.colorMode;

    // 1. Noise dots (resolution-adaptive coverage)
    const dotSize = Math.max(1, Math.round(state.params.lineWidth * scale));
    const coverage = (state.params.dotDensity / 100) * 0.032;
    const dotCount =
      state.params.dotDensity === 0
        ? 0
        : Math.min(60000, Math.round((width * height * coverage) / (dotSize * dotSize)));

    if (dotCount > 0) {
      if (colorMode === 'black') {
        ctx.fillStyle = pickColor('black', rand, alpha);
        for (let i = 0; i < dotCount; i++) {
          const x = Math.floor(rand() * width);
          const y = Math.floor(rand() * height);
          ctx.fillRect(x, y, dotSize, dotSize);
        }
      } else {
        // Pre-build a small palette to avoid creating tens of thousands of strings
        const paletteSize = 16;
        const palette = new Array(paletteSize);
        for (let p = 0; p < paletteSize; p++) {
          palette[p] = pickColor(colorMode, rand, alpha);
        }
        for (let i = 0; i < dotCount; i++) {
          ctx.fillStyle = palette[i & 15];
          const x = Math.floor(rand() * width);
          const y = Math.floor(rand() * height);
          ctx.fillRect(x, y, dotSize, dotSize);
        }
      }
    }

    // 2. Interference lines (resolution-adaptive count & length)
    const lineCount =
      state.params.lineDensity === 0
        ? 0
        : Math.min(1200, Math.round((state.params.lineDensity / 100) * Math.max(40, diag * 0.32)));

    if (lineCount > 0) {
      const strokeW = Math.max(1, state.params.lineWidth * scale * 0.85);
      const minLen = Math.max(12, minDim * 0.04);
      const maxLen = Math.max(36, minDim * 0.28);

      ctx.lineWidth = strokeW;
      ctx.lineCap = 'round';

      if (colorMode === 'black') {
        ctx.strokeStyle = pickColor('black', rand, alpha);
        ctx.beginPath();
        for (let i = 0; i < lineCount; i++) {
          const x1 = rand() * width;
          const y1 = rand() * height;
          const angle = rand() * Math.PI * 2;
          const len = minLen + rand() * (maxLen - minLen);
          ctx.moveTo(x1, y1);
          ctx.lineTo(x1 + Math.cos(angle) * len, y1 + Math.sin(angle) * len);
        }
        ctx.stroke();
      } else {
        for (let i = 0; i < lineCount; i++) {
          const x1 = rand() * width;
          const y1 = rand() * height;
          const angle = rand() * Math.PI * 2;
          const len = minLen + rand() * (maxLen - minLen);
          ctx.strokeStyle = pickColor(colorMode, rand, alpha);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x1 + Math.cos(angle) * len, y1 + Math.sin(angle) * len);
          ctx.stroke();
        }
      }
    }

    const elapsed = Math.max(1, Math.round(performance.now() - start));
    const currentRenderId = ++state.renderId;

    const finalizeUrl = (url, blob) => {
      if (currentRenderId !== state.renderId) {
        if (blob) URL.revokeObjectURL(url);
        return;
      }
      if (state.outputUrl && state.outputUrl.startsWith('blob:')) {
        URL.revokeObjectURL(state.outputUrl);
      }
      state.outputUrl = url;
      state.outputBlob = blob;

      els.splitOutput.src = url;
      els.output.src = url;
      els.outputSingle.src = url;

      els.statDots.textContent = `${dotCount.toLocaleString()} dots`;
      els.statLines.textContent = `${lineCount.toLocaleString()} lines`;
      els.statTime.textContent = `${elapsed} ms`;
    };

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        finalizeUrl(url, blob);
      }, 'image/png');
    } else {
      finalizeUrl(canvas.toDataURL('image/png'), null);
    }
  }

  function updateControlsUI() {
    els.dotDensity.value = state.params.dotDensity;
    els.dotDensityVal.textContent = `${state.params.dotDensity}%`;

    els.lineDensity.value = state.params.lineDensity;
    els.lineDensityVal.textContent = `${state.params.lineDensity}%`;

    els.lineWidth.value = state.params.lineWidth;
    els.lineWidthVal.textContent = `${state.params.lineWidth} px`;

    els.noiseOpacity.value = state.params.opacity;
    els.noiseOpacityVal.textContent = `${state.params.opacity}%`;

    els.colorMode.value = state.params.colorMode;
    els.grainToggle.checked = state.params.grain;
  }

  function setActivePreset(name) {
    els.presetBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.preset === name);
    });
  }

  function updateViewUI() {
    const hasImage = Boolean(state.image);
    els.emptyState.classList.toggle('is-hidden', hasImage);
    els.statsBar.classList.toggle('is-hidden', !hasImage);

    els.viewSplit.classList.toggle('is-hidden', !hasImage || state.view !== 'split');
    els.viewSideBySide.classList.toggle('is-hidden', !hasImage || state.view !== 'side-by-side');
    els.viewOutput.classList.toggle('is-hidden', !hasImage || state.view !== 'output');

    els.viewTabs.forEach((tab) => {
      const active = tab.dataset.view === state.view;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    els.clearBtn.disabled = !hasImage;
    els.regenerateBtn.disabled = !hasImage;
    els.downloadBtn.disabled = !hasImage;
    els.copyBtn.disabled = !hasImage;
  }

  function loadImageFromSource(src, displayName, sizeText) {
    const img = new Image();
    img.onload = () => {
      if (state.originalUrl && state.originalUrl.startsWith('blob:')) {
        URL.revokeObjectURL(state.originalUrl);
      }
      state.image = img;
      state.originalUrl = src;
      state.fileName = displayName.replace(/\.[^.]+$/, '') || 'image';

      els.splitOriginal.src = src;
      els.uploaded.src = src;

      const dims = `${img.naturalWidth} × ${img.naturalHeight}`;
      els.imageMeta.textContent = sizeText ? `${displayName} · ${dims} · ${sizeText}` : `${displayName} · ${dims}`;

      updateViewUI();
      scheduleRender();
    };
    img.onerror = () => {
      showToast('Unable to read this image file.');
    };
    img.src = src;
  }

  function formatBytes(bytes) {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please choose a valid image file (PNG, JPG, WebP).');
      return;
    }
    const url = URL.createObjectURL(file);
    loadImageFromSource(url, file.name || 'pasted-image.png', formatBytes(file.size));
  }

  function generateSampleImage() {
    const sample = document.createElement('canvas');
    sample.width = 900;
    sample.height = 540;
    const ctx = sample.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sample.width, sample.height);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, sample.width, 72);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('CONFIDENTIAL NOTICE · ANTI-OCR SAMPLE', 36, 45);

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('Protect Sensitive Text in Screenshots & Images', 36, 130);

    ctx.fillStyle = '#334155';
    ctx.font = '400 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const lines = [
      'Automated OCR bots routinely scrape screenshots, chat logs, and documents',
      'to harvest text without permission. Image Anti-OCR injects calibrated noise',
      'dots and interference strokes directly in your browser using HTML5 Canvas.',
      '',
      '• Reference ID:  OCR-2026-8491-BETA',
      '• Contact Mail:  privacy-demo@example.org',
      '• Access Code:   7942-5108-3361',
      '',
      'Drag the split slider or tune parameters on the left to balance human',
      'readability against automated optical character recognition engines.',
    ];

    lines.forEach((line, idx) => {
      ctx.fillText(line, 36, 180 + idx * 32);
    });

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 90, sample.width - 40, sample.height - 110);

    const dataUrl = sample.toDataURL('image/png');
    loadImageFromSource(dataUrl, 'sample-document.png', 'Generated');
    showToast('Loaded sample image');
  }

  function clearImage() {
    if (state.originalUrl && state.originalUrl.startsWith('blob:')) {
      URL.revokeObjectURL(state.originalUrl);
    }
    if (state.outputUrl && state.outputUrl.startsWith('blob:')) {
      URL.revokeObjectURL(state.outputUrl);
    }
    state.image = null;
    state.originalUrl = null;
    state.outputUrl = null;
    state.outputBlob = null;
    [els.splitOriginal, els.splitOutput, els.uploaded, els.output, els.outputSingle].forEach((img) => {
      img.removeAttribute('src');
    });
    els.uploadInput.value = '';
    els.imageMeta.textContent = 'No image selected';
    updateViewUI();
  }

  function downloadOutput() {
    if (!state.outputUrl) return;
    const link = document.createElement('a');
    link.href = state.outputUrl;
    link.download = `anti-ocr-${state.fileName}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('PNG downloaded');
  }

  async function copyOutput() {
    if (!state.outputBlob) {
      showToast('Clipboard copy is not supported in this browser.');
      return;
    }
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showToast('Clipboard API unavailable (requires HTTPS or localhost).');
      return;
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': state.outputBlob })]);
      showToast('Protected image copied to clipboard');
    } catch {
      showToast('Could not copy image — try Download PNG instead.');
    }
  }

  /* Theme Handling */
  function initTheme() {
    const saved = localStorage.getItem('anti-ocr-theme');
    const preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', saved || preferred);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('anti-ocr-theme', next);
  }

  /* Event Bindings */
  function bindEvents() {
    els.themeToggle.addEventListener('click', toggleTheme);

    // Upload click & keyboard
    els.dropZone.addEventListener('click', () => els.uploadInput.click());
    els.dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        els.uploadInput.click();
      }
    });

    els.uploadInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleFile(file);
    });

    // Drag & drop
    ['dragenter', 'dragover'].forEach((evt) => {
      els.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropZone.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      els.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropZone.classList.remove('is-dragover');
      });
    });

    els.dropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFile(file);
    });

    // Prevent browser navigating away on accidental drop outside drop zone
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      if (e.target.closest('#drop-zone')) return;
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) handleFile(file);
    });

    // Clipboard paste anywhere
    window.addEventListener('paste', (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            handleFile(file);
            showToast('Image pasted from clipboard');
            break;
          }
        }
      }
    });

    // Sample & Clear
    els.sampleBtn.addEventListener('click', generateSampleImage);
    els.emptySampleBtn.addEventListener('click', generateSampleImage);
    els.clearBtn.addEventListener('click', clearImage);

    // Presets
    els.presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        if (!PRESETS[key]) return;
        state.params = { ...PRESETS[key] };
        setActivePreset(key);
        updateControlsUI();
        scheduleRender();
      });
    });

    // Reset parameters
    els.resetParamsBtn.addEventListener('click', () => {
      state.params = { ...PRESETS.balanced };
      setActivePreset('balanced');
      updateControlsUI();
      scheduleRender();
    });

    // Sliders & selects
    const onParamChange = () => {
      state.params.dotDensity = Number(els.dotDensity.value);
      state.params.lineDensity = Number(els.lineDensity.value);
      state.params.lineWidth = Number(els.lineWidth.value);
      state.params.opacity = Number(els.noiseOpacity.value);
      state.params.colorMode = els.colorMode.value;
      state.params.grain = els.grainToggle.checked;

      setActivePreset('');
      updateControlsUI();
      scheduleRender();
    };

    [els.dotDensity, els.lineDensity, els.lineWidth, els.noiseOpacity].forEach((input) => {
      input.addEventListener('input', onParamChange);
    });
    els.colorMode.addEventListener('change', onParamChange);
    els.grainToggle.addEventListener('change', onParamChange);

    // Actions
    els.regenerateBtn.addEventListener('click', () => {
      state.seed = Math.floor(Math.random() * 0xffffffff);
      scheduleRender();
    });
    els.downloadBtn.addEventListener('click', downloadOutput);
    els.copyBtn.addEventListener('click', copyOutput);

    // View tabs
    els.viewTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.view = tab.dataset.view;
        updateViewUI();
      });
    });

    // Split slider
    els.splitSlider.addEventListener('input', (e) => {
      els.splitContainer.style.setProperty('--split', `${e.target.value}%`);
    });
  }

  initTheme();
  updateControlsUI();
  updateViewUI();
  bindEvents();
})();
