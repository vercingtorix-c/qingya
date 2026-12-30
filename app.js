(() => {
  'use strict';

  /* ------------------------------------------------------------------ constants */

  const SAMPLE_DATA_URL = '__SAMPLE_DATA_URL__';
  const SAMPLE_NAME = '暮色山谷.jpg';
  const SAMPLE_WIDTH = 2400;
  const SAMPLE_HEIGHT = 1600;

  const STORAGE_KEYS = {
    history: 'qingya.history.v1',
    sampleDismissed: 'qingya.sampleDismissed.v1',
  };

  const MAX_EDGE = 2560;
  const MAX_BYTES = 30 * 1024 * 1024;
  const HISTORY_LIMIT = 100;
  const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

  const PRESETS = {
    light: {
      label: '轻量',
      quality: 0.9,
      help: '轻量：优先保留细节，适合原图归档。',
    },
    balanced: {
      label: '均衡',
      quality: 0.8,
      help: '均衡：画质与体积的平衡，适合日常分享。',
    },
    small: {
      label: '更小',
      quality: 0.65,
      help: '更小：优先减小体积，适合聊天与网页。',
    },
  };

  /* ------------------------------------------------------------------ icons (Lucide-style, inlined) */

  const ICONS = {
    images:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    image:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    history:
      '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    sparkles:
      '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
    upload:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    download:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    trash:
      '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'shield-check':
      '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    'arrows-left-right':
      '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    'circle-check':
      '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'triangle-alert':
      '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    'trending-down':
      '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
  };

  const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const pad2 = (n) => String(n).padStart(2, '0');

  function icon(name, size = 20) {
    const body = ICONS[name] || '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      el.innerHTML = icon(el.dataset.icon, Number(el.dataset.iconSize) || 20);
      el.removeAttribute('data-icon');
      el.removeAttribute('data-icon-size');
      el.classList.add('icon-slot');
    });
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
  }

  /* ------------------------------------------------------------------ basic utilities */

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      /* Private modes and strict file contexts can refuse storage; the app still works. */
    }
  }

  function makeId(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      try {
        return `${prefix}-${window.crypto.randomUUID()}`;
      } catch (error) {
        /* fall through */
      }
    }
    makeId.counter = (makeId.counter || 0) + 1;
    return `${prefix}-${Date.now().toString(36)}-${makeId.counter}`;
  }

  function formatBytesParts(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return { value: '0', unit: 'B' };
    if (bytes < 1024) return { value: String(Math.round(bytes)), unit: 'B' };
    const units = ['KB', 'MB', 'GB'];
    let value = bytes / 1024;
    let index = 0;
    while (value >= 1024 && index < units.length - 1) {
      value /= 1024;
      index += 1;
    }
    let text;
    if (value < 10) text = value.toFixed(1).replace(/\.0$/, '');
    else text = String(Math.round(value));
    return { value: text, unit: units[index] };
  }

  function formatBytes(bytes) {
    const parts = formatBytesParts(bytes);
    return `${parts.value} ${parts.unit}`;
  }

  function percentSaved(before, after) {
    if (!Number.isFinite(before) || before <= 0) return 0;
    if (!Number.isFinite(after) || after >= before) return 0;
    const pct = Math.round((1 - after / before) * 100);
    return Math.min(99, Math.max(1, pct));
  }

  function extensionOf(name) {
    const match = /\.([a-z0-9]+)$/i.exec(String(name || ''));
    return match ? match[1].toLowerCase() : '';
  }

  function stripExtension(name) {
    return String(name || '').replace(/\.[^./\\]+$/, '') || 'image';
  }

  function extensionForMime(mime) {
    const type = String(mime || '').toLowerCase();
    if (type === 'image/webp') return 'webp';
    if (type === 'image/jpeg') return 'jpg';
    if (type === 'image/png') return 'png';
    return 'webp';
  }

  function outputName(file) {
    if (!file.compressed || file.compressed.passthrough) return file.name;
    return `${stripExtension(file.name)}.${file.compressed.ext || 'webp'}`;
  }

  function isSupportedFile(raw) {
    if (!raw) return false;
    const type = String(raw.type || '').toLowerCase();
    if (ALLOWED_MIME.has(type)) return true;
    return /\.(jpe?g|png|webp)$/i.test(String(raw.name || ''));
  }

  function dataUrlToBlob(dataUrl) {
    const comma = dataUrl.indexOf(',');
    if (comma < 0) throw new Error('Invalid data URL');
    const header = dataUrl.slice(0, comma);
    const body = dataUrl.slice(comma + 1);
    const mimeMatch = /data:([^;]+)/i.exec(header);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  /* ------------------------------------------------------------------ state + element refs */

  const els = {};
  const state = {
    view: 'compress',
    files: [],
    activeId: null,
    quality: 'balanced',
    limitEdge: true,
    generation: 0,
    compressing: false,
    comparePos: 50,
    history: [],
    scroll: { compress: 0, history: 0 },
  };

  const toastState = { timer: null, hideAt: 0, remaining: 0, undo: null };
  let dragDepth = 0;
  let toolbarResizeObserver = null;
  let toolbarFitFrame = 0;

  function readHistory() {
    const raw = storageGet(STORAGE_KEYS.history);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item) =>
            item &&
            typeof item.name === 'string' &&
            Number.isFinite(Number(item.before)) &&
            Number.isFinite(Number(item.after)) &&
            Number.isFinite(Number(item.time)) &&
            Number.isFinite(Number(item.saved))
        )
        .slice(0, HISTORY_LIMIT)
        .map((item) => ({
          id: item.id || makeId('h'),
          name: item.name,
          before: Number(item.before),
          after: Number(item.after),
          saved: Math.max(0, Number(item.saved)),
          time: Number(item.time),
        }));
    } catch (error) {
      return [];
    }
  }

  function cacheElements() {
    const ids = [
      'toolbarTitle',
      'toolbarAction',
      'mainContent',
      'viewCompress',
      'viewHistory',
      'compressTitle',
      'historyTitle',
      'dropzoneMount',
      'qualityControl',
      'qualityHelp',
      'resizeSwitch',
      'resultsSection',
      'resultSummary',
      'previewMount',
      'queueMount',
      'downloadAll',
      'historyMount',
      'fileInput',
      'toast',
      'toastIcon',
      'toastMessage',
      'toastUndo',
      'confirmDialog',
    ];
    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });
  }

  /* ------------------------------------------------------------------ toast */

  function hideToast() {
    if (toastState.timer) {
      clearTimeout(toastState.timer);
      toastState.timer = null;
    }
    if (!els.toast) return;
    els.toast.classList.remove('is-visible');
    const staleUndo = toastState.undo;
    toastState.undo = null;
    window.setTimeout(() => {
      if (toastState.undo === null && !els.toast.classList.contains('is-visible')) {
        toastState.remaining = 0;
        els.toastUndo.hidden = true;
        els.toastMessage.textContent = '';
        els.toastIcon.innerHTML = '';
        if (staleUndo) els.toastUndo.onclick = null;
      }
    }, 360);
  }

  function startToastTimer(ms) {
    if (toastState.timer) clearTimeout(toastState.timer);
    toastState.remaining = ms;
    toastState.hideAt = Date.now() + ms;
    toastState.timer = window.setTimeout(hideToast, ms);
  }

  function pauseToast() {
    if (!toastState.timer) return;
    clearTimeout(toastState.timer);
    toastState.timer = null;
    toastState.remaining = Math.max(0, toastState.hideAt - Date.now());
  }

  function resumeToast() {
    if (!els.toast.classList.contains('is-visible') || toastState.timer) return;
    if (toastState.remaining > 0) startToastTimer(toastState.remaining);
    else hideToast();
  }

  function showToast(message, options = {}) {
    const { undo = null, tone = 'info', duration = null } = options;
    if (toastState.timer) clearTimeout(toastState.timer);
    toastState.timer = null;

    els.toast.dataset.tone = tone;
    els.toast.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    els.toastIcon.innerHTML = icon(tone === 'error' ? 'triangle-alert' : 'circle-check', 19);
    els.toastMessage.textContent = message;

    const hasUndo = typeof undo === 'function';
    toastState.undo = hasUndo ? undo : null;
    els.toastUndo.hidden = !hasUndo;
    els.toastUndo.onclick = hasUndo ? handleToastUndo : null;

    els.toast.classList.add('is-visible');
    const ms = duration || (hasUndo ? 7000 : tone === 'error' ? 6000 : 4000);
    startToastTimer(ms);
  }

  function handleToastUndo() {
    const undo = toastState.undo;
    if (typeof undo !== 'function') return;
    toastState.undo = null;
    hideToast();
    undo();
  }

  /* ------------------------------------------------------------------ data records */

  function createUserRecord(raw) {
    return {
      id: makeId('f'),
      name: raw.name || '图片',
      size: raw.size,
      type: raw.type || '',
      blob: raw,
      key: `${raw.name}|${raw.size}|${raw.lastModified}`,
      isSample: false,
      width: null,
      height: null,
      url: URL.createObjectURL(raw),
      compressed: null,
      status: 'pending',
      error: null,
    };
  }

  function createSampleRecord() {
    const blob = dataUrlToBlob(SAMPLE_DATA_URL);
    return {
      id: makeId('f'),
      name: SAMPLE_NAME,
      size: blob.size,
      type: blob.type,
      blob,
      key: 'qingya-sample',
      isSample: true,
      width: SAMPLE_WIDTH,
      height: SAMPLE_HEIGHT,
      url: URL.createObjectURL(blob),
      compressed: null,
      status: 'pending',
      error: null,
    };
  }

  function getActiveFile() {
    return state.files.find((file) => file.id === state.activeId) || null;
  }

  function ensureActiveFile() {
    if (state.files.some((file) => file.id === state.activeId)) return;
    state.activeId = state.files.length ? state.files[0].id : null;
  }

  function cleanupFileUrls(file) {
    if (!file) return;
    try {
      if (file.compressed && file.compressed.url && file.compressed.url !== file.url) {
        URL.revokeObjectURL(file.compressed.url);
      }
      if (file.url) URL.revokeObjectURL(file.url);
    } catch (error) {
      /* already revoked */
    }
    if (file.compressed) file.compressed = null;
  }

  function isReady(file) {
    return !!(file && file.compressed);
  }

  /* ------------------------------------------------------------------ image compression */

  async function decodeBlob(blob) {
    if (typeof createImageBitmap === 'function') {
      try {
        return await createImageBitmap(blob, { imageOrientation: 'from-image' });
      } catch (error) {
        try {
          return await createImageBitmap(blob);
        } catch (secondError) {
          /* fall through to the image element path */
        }
      }
    }
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.decoding = 'async';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Unable to decode image'));
        img.src = url;
      });
      return img;
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    });
  }

  async function compressFile(file, options) {
    const bitmap = await decodeBlob(file.blob);
    const sourceW = Number(bitmap.width || bitmap.naturalWidth || file.width) || 0;
    const sourceH = Number(bitmap.height || bitmap.naturalHeight || file.height) || 0;
    if (!sourceW || !sourceH) {
      if (typeof bitmap.close === 'function') bitmap.close();
      throw new Error('Invalid image dimensions');
    }
    file.width = sourceW;
    file.height = sourceH;

    let outW = sourceW;
    let outH = sourceH;
    if (options.limitEdge) {
      const longest = Math.max(sourceW, sourceH);
      if (longest > MAX_EDGE) {
        const ratio = MAX_EDGE / longest;
        outW = Math.max(1, Math.round(sourceW * ratio));
        outH = Math.max(1, Math.round(sourceH * ratio));
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      if (typeof bitmap.close === 'function') bitmap.close();
      throw new Error('Canvas is unavailable');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, outW, outH);
    if (typeof bitmap.close === 'function') bitmap.close();

    const blob = await canvasToBlob(canvas, 'image/webp', options.quality);
    if (!blob) throw new Error('Unable to encode image');

    if (blob.size >= file.size) {
      return {
        blob: file.blob,
        url: file.url,
        size: file.size,
        width: sourceW,
        height: sourceH,
        outWidth: sourceW,
        outHeight: sourceH,
        passthrough: true,
        ext: extensionOf(file.name) || extensionForMime(file.type),
      };
    }

    const encodedType = blob.type || 'image/webp';
    const encodedExtension = extensionForMime(encodedType);
    return {
      blob,
      url: URL.createObjectURL(blob),
      size: blob.size,
      width: sourceW,
      height: sourceH,
      outWidth: outW,
      outHeight: outH,
      passthrough: false,
      ext: encodedExtension,
      formatLabel: encodedExtension === 'webp' ? 'WebP' : encodedExtension === 'jpg' ? 'JPG' : 'PNG',
    };
  }

  function updateResultSummary() {
    if (!els.resultSummary) return;
    if (!state.files.length) {
      els.resultSummary.innerHTML = '';
      return;
    }
    if (state.compressing) {
      els.resultSummary.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>正在压缩…</span>`;
      return;
    }
    const ready = state.files.filter((file) => file.compressed);
    const errors = state.files.filter((file) => file.status === 'error' && !file.compressed);
    const totalSaved = ready.reduce((sum, file) => sum + Math.max(0, file.size - file.compressed.size), 0);
    const parts = [];
    if (ready.length) {
      parts.push(`${ready.length} 张`);
      parts.push(totalSaved > 0 ? `省下 ${formatBytes(totalSaved)}` : '大小不变');
    }
    if (errors.length) parts.push(`${errors.length} 张无法读取`);
    els.resultSummary.textContent = parts.join(' · ');
  }

  function syncBusyUI() {
    if (!els.resultsSection) return;
    const busy = state.compressing;
    els.resultsSection.setAttribute('aria-busy', busy ? 'true' : 'false');
    updateResultSummary();

    const readyCount = state.files.filter((file) => file.compressed).length;
    if (els.downloadAll) {
      els.downloadAll.innerHTML = `${icon('download', 20)}<span>下载全部${readyCount > 0 ? `（${readyCount}）` : ''}</span>`;
      els.downloadAll.disabled = busy || readyCount === 0;
    }
    if (els.previewMount) {
      els.previewMount.querySelectorAll('[data-download]').forEach((button) => {
        const file = state.files.find((item) => item.id === button.dataset.download);
        button.disabled = busy || !isReady(file);
      });
    }
    if (els.queueMount) {
      els.queueMount.querySelectorAll('[data-download]').forEach((button) => {
        const file = state.files.find((item) => item.id === button.dataset.download);
        button.disabled = busy || !isReady(file);
      });
    }
  }

  async function runCompression() {
    if (!state.files.length) {
      state.compressing = false;
      syncBusyUI();
      return;
    }

    const generation = ++state.generation;
    const options = {
      quality: PRESETS[state.quality].quality,
      limitEdge: state.limitEdge,
    };
    state.compressing = true;
    state.files.forEach((file) => {
      if (!file.compressed) {
        file.status = 'pending';
        file.error = null;
      }
    });
    syncBusyUI();

    const queue = state.files.slice();
    let cursor = 0;

    const worker = async () => {
      while (cursor < queue.length) {
        const file = queue[cursor];
        cursor += 1;
        if (generation !== state.generation) return;
        try {
          const result = await compressFile(file, options);
          if (generation !== state.generation || !state.files.includes(file)) {
            if (result.url !== file.url) {
              try {
                URL.revokeObjectURL(result.url);
              } catch (error) {
                /* nothing to release */
              }
            }
            continue;
          }
          const previous = file.compressed;
          file.compressed = result;
          file.status = 'ready';
          file.error = null;
          if (previous && previous.url !== result.url && previous.url !== file.url) {
            window.setTimeout(() => {
              if (file.compressed !== previous) {
                try {
                  URL.revokeObjectURL(previous.url);
                } catch (error) {
                  /* already released */
                }
              }
            }, 1500);
          }
        } catch (error) {
          if (generation !== state.generation || !state.files.includes(file)) continue;
          const previous = file.compressed;
          if (previous && previous.url !== file.url) {
            try {
              URL.revokeObjectURL(previous.url);
            } catch (revokeError) {
              /* already released */
            }
          }
          file.compressed = null;
          file.status = 'error';
          file.error = '这张图片无法读取，请换一张 JPG、PNG 或 WebP 图片。';
        }
      }
    };

    try {
      const workerCount = Math.min(2, queue.length);
      await Promise.all(Array.from({ length: workerCount }, () => worker()));
    } finally {
      if (generation === state.generation) {
        state.compressing = false;
        renderCompress();
      }
    }
  }

  /* ------------------------------------------------------------------ rendering: drop zone */

  function dropzoneTemplate() {
    if (!state.files.length) {
      return `
        <div class="dropzone dropzone--empty" id="dropzone">
          <span class="dropzone-art" aria-hidden="true">${icon('images', 30)}</span>
          <div class="dropzone-copy">
            <p class="dropzone-title">把图片拖到这里</p>
            <p class="dropzone-hint">支持 JPG、PNG、WebP，单张不超过 30 MB。图片只在本机处理。</p>
          </div>
          <div class="dropzone-actions">
            <button type="button" class="btn btn--prominent" data-action="pick">${icon('plus', 20)}<span>选择图片</span></button>
            <button type="button" class="btn btn--tinted" data-action="sample">${icon('sparkles', 20)}<span>使用示例</span></button>
          </div>
        </div>`;
    }
    return `
      <button type="button" class="dropzone dropzone--compact" id="dropzone" data-action="pick">
        <span class="dropzone-art" aria-hidden="true">${icon('upload', 22)}</span>
        <span class="dropzone-copy">
          <span class="dropzone-title">继续添加图片</span>
          <span class="dropzone-hint">把图片拖到这里，或点击选择</span>
        </span>
        <span class="dropzone-tail" aria-hidden="true">${icon('plus', 16)}<span>添加</span></span>
      </button>`;
  }

  function renderDropzone() {
    if (!els.dropzoneMount) return;
    els.dropzoneMount.innerHTML = dropzoneTemplate();
  }

  /* ------------------------------------------------------------------ rendering: preview + queue */

  function fileMetaText(file) {
    const parts = [];
    if (file.width && file.height) parts.push(`${file.width} × ${file.height}`);
    else if (file.status !== 'error') parts.push('正在读取尺寸');
    parts.push(`原图 ${formatBytes(file.size)}`);
    return parts.join(' · ');
  }

  function previewBadge(file) {
    if (file.compressed) {
      const percent = percentSaved(file.size, file.compressed.size);
      if (file.compressed.passthrough || percent === 0) {
        return `<span class="saving-badge saving-badge--neutral"><span>保留原图</span></span>`;
      }
      return `<span class="saving-badge">${icon('trending-down', 15)}<span>省 ${percent}%</span></span>`;
    }
    if (file.status === 'error') {
      return `<span class="saving-badge saving-badge--neutral">${icon('triangle-alert', 15)}<span>无法读取</span></span>`;
    }
    return `<span class="saving-badge saving-badge--neutral"><span class="spinner" aria-hidden="true"></span><span>正在压缩</span></span>`;
  }

  function outputNote(file) {
    const compressed = file.compressed;
    if (!compressed) return '';
    if (compressed.passthrough) {
      return `原图已经很轻，已保留原文件 · ${file.width} × ${file.height}`;
    }
    return `输出 ${compressed.outWidth} × ${compressed.outHeight} · ${compressed.formatLabel || 'WebP'}`;
  }

  function previewTemplate(file) {
    const compressed = file.compressed;
    const ready = !!compressed;
    const errorState = file.status === 'error' && !compressed;

    const header = `
      <div class="preview-head">
        <div class="file-block">
          <div class="file-name-row">
            <h3 class="file-name" title="${esc(file.name)}">${esc(file.name)}</h3>
            ${file.isSample ? '<span class="sample-chip">示例</span>' : ''}
          </div>
          <span class="file-meta">${esc(fileMetaText(file))}</span>
        </div>
        ${previewBadge(file)}
      </div>`;

    if (errorState) {
      return `
        <article class="card preview-card" aria-label="当前预览">
          ${header}
          <div class="preview-error">
            ${icon('triangle-alert', 28)}
            <p class="preview-error-title">无法读取这张图片</p>
            <p class="preview-error-text">请移除后换一张 JPG、PNG 或 WebP 图片。</p>
          </div>
          <div class="preview-foot">
            <div class="preview-summary"><p class="output-note">未生成压缩结果</p></div>
            <button type="button" class="btn btn--tinted btn--small" data-remove="${esc(file.id)}">${icon('trash', 18)}<span>移除这张</span></button>
          </div>
        </article>`;
    }

    const canCompare = ready;
    const rightLabel = ready ? '压缩后' : '正在压缩';
    const afterUrl = ready ? compressed.url : file.url;
    const position = clamp(state.comparePos, 0, 100);
    const roundedPosition = Math.round(position);
    const valueText = `${roundedPosition}% 原图，${100 - roundedPosition}% 压缩后`;
    const afterAlt = ready ? `${file.name} 压缩后的预览` : `${file.name} 原图预览，正在生成压缩版本`;

    const sizeSummary = ready
      ? compressed.passthrough
        ? `<div class="size-flow"><span class="size-new">${esc(formatBytes(file.size))}</span></div>`
        : `<div class="size-flow">
             <span class="size-old">${esc(formatBytes(file.size))}</span>
             <span class="size-arrow" aria-hidden="true">${icon('arrow-right', 16)}</span>
             <span class="size-new">${esc(formatBytes(compressed.size))}</span>
           </div>
           <p class="output-note">${esc(outputNote(file))}</p>`
      : `<p class="output-note">正在生成压缩版本…</p>`;

    const downloadDisabled = !ready || state.compressing ? 'disabled' : '';

    return `
      <article class="card preview-card" aria-label="当前预览">
        ${header}
        <div class="compare" id="compare" role="slider" tabindex="${canCompare ? '0' : '-1'}"
             aria-label="原图与压缩后的画质对比" aria-valuemin="0" aria-valuemax="100"
             aria-valuenow="${roundedPosition}" aria-valuetext="${esc(valueText)}"
             aria-disabled="${canCompare ? 'false' : 'true'}" style="--pos:${position}%">
          <img class="compare-img compare-after" src="${esc(afterUrl)}" alt="${esc(afterAlt)}" draggable="false">
          <div class="compare-before" aria-hidden="true">
            <img class="compare-img" src="${esc(file.url)}" alt="" draggable="false">
          </div>
          <div class="compare-divider" aria-hidden="true">
            <div class="compare-handle">${icon('arrows-left-right', 20)}</div>
          </div>
          <span class="compare-label compare-label--before" aria-hidden="true">原图</span>
          <span class="compare-label compare-label--after" aria-hidden="true">${rightLabel}</span>
        </div>
        <div class="preview-foot">
          <div class="preview-summary">${sizeSummary}</div>
          <button type="button" class="btn btn--tinted btn--small" data-download="${esc(file.id)}" ${downloadDisabled}>
            ${icon('download', 18)}<span>下载这张</span>
          </button>
        </div>
      </article>`;
  }

  function queueMetaText(file) {
    const dimensions = file.width && file.height ? `${file.width} × ${file.height} · ` : '';
    if (file.status === 'error' && !file.compressed) {
      return `${formatBytes(file.size)} · 无法读取`;
    }
    if (file.compressed) {
      if (file.compressed.passthrough) {
        return `${dimensions}${formatBytes(file.size)} · 保留原图`;
      }
      return `${dimensions}${formatBytes(file.size)} → ${formatBytes(file.compressed.size)}`;
    }
    return `${dimensions}${formatBytes(file.size)}${state.compressing ? ' · 正在压缩…' : ''}`;
  }

  function queueBadge(file) {
    if (file.status === 'error' && !file.compressed) {
      return `<span class="queue-saving queue-saving--neutral">无法读取</span>`;
    }
    if (!file.compressed) {
      return `<span class="queue-saving queue-saving--neutral" aria-hidden="true"><span class="spinner"></span></span>`;
    }
    const percent = percentSaved(file.size, file.compressed.size);
    if (file.compressed.passthrough || percent === 0) {
      return `<span class="queue-saving queue-saving--neutral">原图</span>`;
    }
    return `<span class="queue-saving">省 ${percent}%</span>`;
  }

  function queueRowTemplate(file) {
    const active = file.id === state.activeId;
    const ready = isReady(file);
    const disabled = !ready || state.compressing ? 'disabled' : '';
    return `
      <div class="list-row queue-row${active ? ' is-active' : ''}" role="listitem">
        <button type="button" class="queue-select" data-select="${esc(file.id)}"
                aria-pressed="${active ? 'true' : 'false'}">
          <span class="visually-hidden">预览：</span>
          <img class="queue-thumb" src="${esc(file.compressed ? file.compressed.url : file.url)}" alt="" draggable="false">
          <span class="queue-info">
            <span class="queue-name">
              <span class="queue-name-text">${esc(file.name)}</span>
              ${active ? `<span class="active-mark" aria-hidden="true">${icon('circle-check', 16)}</span>` : ''}
            </span>
            <span class="queue-meta">${esc(queueMetaText(file))}</span>
          </span>
          ${queueBadge(file)}
        </button>
        <div class="queue-actions">
          <button type="button" class="icon-btn" data-download="${esc(file.id)}"
                  aria-label="下载 ${esc(outputName(file))}" title="下载压缩结果" ${disabled}>${icon('download', 20)}</button>
          <button type="button" class="icon-btn icon-btn--quiet" data-remove="${esc(file.id)}"
                  aria-label="移除 ${esc(file.name)}" title="移除">${icon('trash', 20)}</button>
        </div>
      </div>`;
  }

  function renderQueue() {
    if (!els.queueMount) return;
    els.queueMount.innerHTML = `<div class="list queue" role="list" aria-label="待下载图片">${state.files
      .map(queueRowTemplate)
      .join('')}</div>`;
  }

  function setupCompare() {
    const compare = document.getElementById('compare');
    if (!compare) return;

    let dragging = false;
    let activePointer = null;

    const valueFromEvent = (event) => {
      const rect = compare.getBoundingClientRect();
      if (!rect.width) return state.comparePos;
      return ((event.clientX - rect.left) / rect.width) * 100;
    };

    const apply = (value, focus) => {
      const percent = clamp(value, 0, 100);
      state.comparePos = percent;
      compare.style.setProperty('--pos', `${percent}%`);
      const rounded = Math.round(percent);
      compare.setAttribute('aria-valuenow', String(rounded));
      compare.setAttribute('aria-valuetext', `${rounded}% 原图，${100 - rounded}% 压缩后`);
      if (focus) compare.focus({ preventScroll: true });
    };

    compare.addEventListener('pointerdown', (event) => {
      if (compare.getAttribute('aria-disabled') === 'true') return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      dragging = true;
      activePointer = event.pointerId;
      try {
        compare.setPointerCapture(event.pointerId);
      } catch (error) {
        /* pointer capture is best-effort */
      }
      apply(valueFromEvent(event));
      compare.focus({ preventScroll: true });
      event.preventDefault();
    });

    compare.addEventListener('pointermove', (event) => {
      if (!dragging || event.pointerId !== activePointer) return;
      apply(valueFromEvent(event));
    });

    const endDrag = (event) => {
      if (event.pointerId !== activePointer) return;
      dragging = false;
      activePointer = null;
      try {
        compare.releasePointerCapture(event.pointerId);
      } catch (error) {
        /* already released */
      }
    };
    compare.addEventListener('pointerup', endDrag);
    compare.addEventListener('pointercancel', endDrag);

    compare.addEventListener('keydown', (event) => {
      if (compare.getAttribute('aria-disabled') === 'true') return;
      let next = null;
      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          next = state.comparePos - 5;
          break;
        case 'ArrowRight':
        case 'ArrowUp':
          next = state.comparePos + 5;
          break;
        case 'PageDown':
          next = state.comparePos - 10;
          break;
        case 'PageUp':
          next = state.comparePos + 10;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = 100;
          break;
        default:
          return;
      }
      event.preventDefault();
      apply(next);
    });
  }

  function renderCompress() {
    ensureActiveFile();
    renderDropzone();

    const hasFiles = state.files.length > 0;
    els.resultsSection.hidden = !hasFiles;
    if (!hasFiles) {
      els.resultsSection.setAttribute('aria-busy', 'false');
      els.previewMount.innerHTML = '';
      els.queueMount.innerHTML = '';
      els.resultSummary.innerHTML = '';
      return;
    }

    const active = getActiveFile();
    els.previewMount.innerHTML = active ? previewTemplate(active) : '';
    renderQueue();
    syncBusyUI();
    setupCompare();
  }

  /* ------------------------------------------------------------------ viewing, quality, resize */

  function applyQualityUI() {
    $$('[data-quality]', els.qualityControl).forEach((button) => {
      const selected = button.dataset.quality === state.quality;
      button.setAttribute('aria-checked', selected ? 'true' : 'false');
      button.tabIndex = selected ? 0 : -1;
    });
    els.qualityHelp.textContent = PRESETS[state.quality].help;
  }

  function setQuality(quality, options = {}) {
    const { focus = false } = options;
    if (!PRESETS[quality]) return;
    const changed = quality !== state.quality;
    state.quality = quality;
    applyQualityUI();
    if (focus) {
      const selected = $(`[data-quality="${quality}"]`, els.qualityControl);
      if (selected) selected.focus({ preventScroll: true });
    }
    if (changed && state.files.length) runCompression();
  }

  function handleQualityKeydown(event) {
    const current = event.target instanceof Element ? event.target.closest('[data-quality]') : null;
    if (!current) return;
    const buttons = $$('[data-quality]', els.qualityControl);
    const index = buttons.indexOf(current);
    if (index < 0) return;
    let nextIndex = null;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (index + 1) % buttons.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (index - 1 + buttons.length) % buttons.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = buttons.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const nextQuality = buttons[nextIndex].dataset.quality;
    if (nextQuality === state.quality) buttons[nextIndex].focus({ preventScroll: true });
    else setQuality(nextQuality, { focus: true });
  }

  function toggleResize() {
    state.limitEdge = !state.limitEdge;
    els.resizeSwitch.setAttribute('aria-checked', state.limitEdge ? 'true' : 'false');
    if (state.files.length) runCompression();
  }

  function updateChrome() {
    const isCompress = state.view === 'compress';
    els.toolbarTitle.textContent = isCompress ? '图片压缩' : '下载记录';
    els.toolbarAction.innerHTML = isCompress
      ? `${icon('plus', 18)}<span>添加图片</span>`
      : `${icon('images', 18)}<span>去压缩</span>`;
    els.viewCompress.hidden = !isCompress;
    els.viewHistory.hidden = isCompress;
    $$('.sidebar-item[data-view], .tab[data-view]').forEach((button) => {
      if (button.dataset.view === state.view) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    document.title = isCompress ? '轻压 · 图片压缩' : '轻压 · 下载记录';
    scheduleFitToolbar();
  }

  function scheduleFitToolbar() {
    if (toolbarFitFrame) return;
    toolbarFitFrame = window.requestAnimationFrame(() => {
      toolbarFitFrame = 0;
      fitToolbar();
    });
  }

  function fitToolbar() {
    const toolbar = els.toolbarAction ? els.toolbarAction.closest('.toolbar') : null;
    if (!toolbar || !els.toolbarTitle) return;
    if (!window.matchMedia('(max-width: 899px)').matches) {
      toolbar.classList.remove('toolbar--leading');
      return;
    }
    const width = toolbar.clientWidth;
    const titleWidth = els.toolbarTitle.scrollWidth;
    const actionWidth = els.toolbarAction.offsetWidth;
    const paddingRight = parseFloat(window.getComputedStyle(toolbar).paddingRight) || 0;
    const centeredFits = titleWidth / 2 + actionWidth + 12 <= width / 2 - paddingRight;
    toolbar.classList.toggle('toolbar--leading', !centeredFits);
  }

  function observeToolbar() {
    if (toolbarResizeObserver || typeof ResizeObserver !== 'function') return;
    const toolbar = els.toolbarAction ? els.toolbarAction.closest('.toolbar') : null;
    if (!toolbar) return;
    toolbarResizeObserver = new ResizeObserver(scheduleFitToolbar);
    toolbarResizeObserver.observe(toolbar);
    toolbarResizeObserver.observe(els.toolbarTitle);
    toolbarResizeObserver.observe(els.toolbarAction);
  }

  function setView(view, options = {}) {
    const { focus = true } = options;
    if (view !== 'compress' && view !== 'history') return;
    if (view === state.view) return;

    state.scroll[state.view] = window.scrollY || window.pageYOffset || 0;
    state.view = view;
    updateChrome();
    if (view === 'history') renderHistory();

    const savedScroll = state.scroll[view] || 0;
    window.requestAnimationFrame(() => {
      window.scrollTo(0, savedScroll);
      if (focus) {
        const heading = view === 'compress' ? els.compressTitle : els.historyTitle;
        if (heading) heading.focus({ preventScroll: true });
      }
    });
  }

  /* ------------------------------------------------------------------ adding, selecting, removing files */

  function openFilePicker() {
    els.fileInput.click();
  }

  function useSample() {
    if (!SAMPLE_DATA_URL || !SAMPLE_DATA_URL.startsWith('data:image/')) return;
    if (state.files.some((file) => file.isSample)) return;
    let record;
    try {
      record = createSampleRecord();
    } catch (error) {
      showToast('示例图片无法载入，请直接选择本地图片。', { tone: 'error' });
      return;
    }
    state.files.push(record);
    state.activeId = record.id;
    state.comparePos = 50;
    renderCompress();
    runCompression();
  }

  async function handleFiles(fileList) {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const accepted = [];
    let unsupported = 0;
    let tooBig = 0;
    let duplicate = 0;

    for (const raw of incoming) {
      if (!isSupportedFile(raw)) {
        unsupported += 1;
        continue;
      }
      if (raw.size > MAX_BYTES) {
        tooBig += 1;
        continue;
      }
      if (raw.size === 0) {
        unsupported += 1;
        continue;
      }
      const key = `${raw.name}|${raw.size}|${raw.lastModified}`;
      const alreadyQueued = state.files.some((file) => !file.isSample && file.key === key);
      const alreadyAccepted = accepted.some((file) => file.key === key);
      if (alreadyQueued || alreadyAccepted) {
        duplicate += 1;
        continue;
      }
      accepted.push(createUserRecord(raw));
    }

    if (!accepted.length) {
      if (duplicate) showToast('这些图片已经在队列里了。');
      else if (tooBig) showToast(`单张图片不能超过 ${MAX_BYTES / 1024 / 1024} MB，请换一张更小的图片。`, { tone: 'error' });
      else showToast('仅支持 JPG、PNG 和 WebP 图片，请换一种格式。', { tone: 'error' });
      return;
    }

    const sampleIndex = state.files.findIndex((file) => file.isSample);
    if (sampleIndex >= 0) {
      const [sample] = state.files.splice(sampleIndex, 1);
      if (state.activeId === sample.id) state.activeId = null;
      state.generation += 1;
      cleanupFileUrls(sample);
      storageSet(STORAGE_KEYS.sampleDismissed, '1');
    }

    state.files.push(...accepted);
    if (!state.activeId || !state.files.some((file) => file.id === state.activeId)) {
      state.activeId = accepted[0].id;
    }
    state.comparePos = 50;
    renderCompress();

    window.requestAnimationFrame(() => {
      const pick = els.dropzoneMount.querySelector('[data-action="pick"]');
      if (pick) pick.focus({ preventScroll: true });
    });

    const skipped = [];
    if (unsupported) skipped.push(`${unsupported} 个格式不支持`);
    if (tooBig) skipped.push(`${tooBig} 个超过 30 MB`);
    if (duplicate) skipped.push(`${duplicate} 个重复`);
    if (skipped.length) {
      showToast(`已添加 ${accepted.length} 张；未添加：${skipped.join('、')}。`, { duration: 5500 });
    }

    await runCompression();
  }

  function selectFile(id) {
    if (state.activeId === id) return;
    if (!state.files.some((file) => file.id === id)) return;
    state.activeId = id;
    state.comparePos = 50;
    renderCompress();
    window.requestAnimationFrame(() => {
      const compare = document.getElementById('compare');
      if (compare) {
        compare.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        compare.focus({ preventScroll: true });
      } else {
        const card = els.previewMount.querySelector('.preview-card');
        const fallback = els.previewMount.querySelector('[data-remove]');
        if (card) card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        if (fallback) fallback.focus({ preventScroll: true });
      }
    });
  }

  function removeFile(id) {
    const index = state.files.findIndex((file) => file.id === id);
    if (index < 0) return;
    const [removed] = state.files.splice(index, 1);
    if (removed.isSample) storageSet(STORAGE_KEYS.sampleDismissed, '1');
    state.generation += 1;
    state.compressing = false;
    if (state.activeId === id) {
      const next = state.files[Math.min(index, state.files.length - 1)];
      state.activeId = next ? next.id : null;
    }
    state.comparePos = 50;
    renderCompress();

    window.requestAnimationFrame(() => {
      const target =
        els.queueMount.querySelector('.queue-select[aria-pressed="true"]') ||
        els.dropzoneMount.querySelector('[data-action="pick"]');
      if (target) target.focus({ preventScroll: true });
    });

    if (state.files.length) runCompression();

    window.setTimeout(() => {
      if (!state.files.includes(removed)) cleanupFileUrls(removed);
    }, 8500);

    showToast(`已移除 ${removed.name}`, {
      undo: () => restoreRemovedFile(removed, index),
      duration: 7000,
    });
  }

  function restoreRemovedFile(file, index) {
    if (state.files.some((item) => item.id === file.id)) return;
    const at = clamp(index, 0, state.files.length);
    state.files.splice(at, 0, file);
    state.activeId = file.id;
    state.comparePos = 50;
    renderCompress();
    runCompression();
    showToast(`已恢复 ${file.name}`);

    window.requestAnimationFrame(() => {
      const compare = document.getElementById('compare');
      if (compare) {
        compare.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        compare.focus({ preventScroll: true });
      } else {
        const removeButton = els.previewMount.querySelector('[data-remove]');
        if (removeButton) removeButton.focus({ preventScroll: true });
      }
    });
  }

  /* ------------------------------------------------------------------ downloads + history */

  function sanitizeZipName(name) {
    let cleaned = String(name || '')
      .replace(/[\\/:*?"<>|]/g, '_')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim();
    if (!cleaned || cleaned === '.' || cleaned === '..') cleaned = 'image.webp';
    return cleaned;
  }

  function uniqueZipName(original, used) {
    const clean = sanitizeZipName(original);
    if (!used.has(clean.toLowerCase())) {
      used.add(clean.toLowerCase());
      return clean;
    }
    const dot = clean.lastIndexOf('.');
    const base = dot > 0 ? clean.slice(0, dot) : clean;
    const extension = dot > 0 ? clean.slice(dot) : '';
    let index = 2;
    let candidate = '';
    do {
      candidate = `${base} (${index})${extension}`;
      index += 1;
    } while (used.has(candidate.toLowerCase()));
    used.add(candidate.toLowerCase());
    return candidate;
  }

  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let value = n;
      for (let k = 0; k < 8; k += 1) {
        value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
      }
      table[n] = value >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildZip(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    const usedNames = new Set();
    let offset = 0;

    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    entries.forEach((entry) => {
      const name = uniqueZipName(entry.name, usedNames);
      const nameBytes = encoder.encode(name);
      const size = entry.data.length;
      const checksum = crc32(entry.data);

      const local = new Uint8Array(30 + nameBytes.length);
      const localView = new DataView(local.buffer);
      localView.setUint32(0, 0x04034b50, true);
      localView.setUint16(4, 20, true);
      localView.setUint16(6, 0x0800, true);
      localView.setUint16(8, 0, true);
      localView.setUint16(10, dosTime, true);
      localView.setUint16(12, dosDate, true);
      localView.setUint32(14, checksum, true);
      localView.setUint32(18, size, true);
      localView.setUint32(22, size, true);
      localView.setUint16(26, nameBytes.length, true);
      localView.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      localParts.push(local, entry.data);

      const central = new Uint8Array(46 + nameBytes.length);
      const centralView = new DataView(central.buffer);
      centralView.setUint32(0, 0x02014b50, true);
      centralView.setUint16(4, 20, true);
      centralView.setUint16(6, 20, true);
      centralView.setUint16(8, 0x0800, true);
      centralView.setUint16(10, 0, true);
      centralView.setUint16(12, dosTime, true);
      centralView.setUint16(14, dosDate, true);
      centralView.setUint32(16, checksum, true);
      centralView.setUint32(20, size, true);
      centralView.setUint32(24, size, true);
      centralView.setUint16(28, nameBytes.length, true);
      centralView.setUint16(30, 0, true);
      centralView.setUint16(32, 0, true);
      centralView.setUint16(34, 0, true);
      centralView.setUint16(36, 0, true);
      centralView.setUint16(38, 0, true);
      centralView.setUint32(40, 0, true);
      centralView.setUint32(42, offset, true);
      central.set(nameBytes, 46);
      centralParts.push(central);

      offset += local.length + size;
    });

    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22);
    const endView = new DataView(end.buffer);
    endView.setUint32(0, 0x06054b50, true);
    endView.setUint16(4, 0, true);
    endView.setUint16(6, 0, true);
    endView.setUint16(8, entries.length, true);
    endView.setUint16(10, entries.length, true);
    endView.setUint32(12, centralSize, true);
    endView.setUint32(16, offset, true);
    endView.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, end], { type: 'application/zip' });
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function persistHistory() {
    storageSet(STORAGE_KEYS.history, JSON.stringify(state.history));
  }

  function addHistory(files) {
    const ready = files.filter((file) => file.compressed);
    if (!ready.length) return;
    const now = Date.now();
    if (ready.some((file) => file.isSample)) storageSet(STORAGE_KEYS.sampleDismissed, '1');
    const entries = ready.map((file) => {
      const saved = Math.max(0, file.size - file.compressed.size);
      return {
        id: makeId('h'),
        name: outputName(file),
        before: file.size,
        after: file.compressed.size,
        saved,
        time: now,
      };
    });
    state.history = entries.concat(state.history).slice(0, HISTORY_LIMIT);
    persistHistory();
    if (state.view === 'history') renderHistory();
  }

  function downloadOne(id) {
    if (state.compressing) return;
    const file = state.files.find((item) => item.id === id);
    if (!file || !file.compressed) return;
    const name = outputName(file);
    triggerDownload(file.compressed.blob, name);
    addHistory([file]);
    showToast(`已下载 ${name}`);
  }

  async function downloadAll() {
    if (state.compressing || els.downloadAll.disabled) return;
    const ready = state.files.filter((file) => file.compressed);
    if (!ready.length) return;
    if (ready.length === 1) {
      downloadOne(ready[0].id);
      return;
    }

    els.downloadAll.disabled = true;
    try {
      const entries = [];
      for (const file of ready) {
        const buffer = await file.compressed.blob.arrayBuffer();
        entries.push({ name: outputName(file), data: new Uint8Array(buffer) });
      }
      const zipBlob = buildZip(entries);
      const now = new Date();
      const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
      const zipName = `轻压-压缩结果-${stamp}.zip`;
      triggerDownload(zipBlob, zipName);
      addHistory(ready);
      showToast(`已下载 ${ready.length} 张图片（ZIP）`);
    } catch (error) {
      showToast('打包下载失败，请改为逐张下载。', { tone: 'error' });
    } finally {
      els.downloadAll.disabled = state.compressing || !state.files.some((file) => file.compressed);
    }
  }

  /* ------------------------------------------------------------------ history view */

  function dateKey(timestamp) {
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function dayLabel(timestamp) {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    if (isSameDay(date, today)) return '今天';
    if (isSameDay(date, yesterday)) return '昨天';
    const formatted = new Intl.DateTimeFormat('zh-CN', {
      month: 'numeric',
      day: 'numeric',
    }).format(date);
    return date.getFullYear() === today.getFullYear() ? formatted : `${date.getFullYear()}年${formatted}`;
  }

  function timeLabel(timestamp) {
    try {
      return new Intl.DateTimeFormat('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(timestamp));
    } catch (error) {
      const date = new Date(timestamp);
      return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
    }
  }

  function historyRowTemplate(item) {
    const percent = percentSaved(item.before, item.after);
    return `
      <div class="list-row history-row" role="listitem">
        <span class="history-thumb" aria-hidden="true">${icon('image', 22)}</span>
        <div class="history-info">
          <span class="history-name" title="${esc(item.name)}">${esc(item.name)}</span>
          <span class="history-meta">${esc(formatBytes(item.before))} → ${esc(formatBytes(item.after))} · ${esc(timeLabel(item.time))}</span>
        </div>
        <span class="history-saved">${item.saved > 0 && percent > 0 ? `省 ${percent}%` : '原图'}</span>
      </div>`;
  }

  function renderHistory() {
    if (!els.historyMount) return;

    if (!state.history.length) {
      els.historyMount.innerHTML = `
        <div class="empty-history">
          <span class="empty-icon" aria-hidden="true">${icon('history', 30)}</span>
          <h2 class="empty-title">还没有下载记录</h2>
          <p class="empty-text">下载压缩后的图片，省下的空间会汇总在这里。记录只保存在这台设备上。</p>
          <button type="button" class="btn btn--prominent" data-action="go-compress">${icon('images', 20)}<span>去压缩图片</span></button>
        </div>`;
      return;
    }

    const totalBefore = state.history.reduce((sum, item) => sum + Math.max(0, item.before), 0);
    const totalSaved = state.history.reduce((sum, item) => sum + Math.max(0, item.saved), 0);
    const average = totalBefore > 0 ? Math.min(99, Math.round((totalSaved / totalBefore) * 100)) : 0;
    const valueParts = formatBytesParts(totalSaved);
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    const dash = circumference * (average / 100);

    const groups = [];
    const groupMap = new Map();
    state.history.forEach((item) => {
      const key = dateKey(item.time);
      if (!groupMap.has(key)) {
        const group = { label: dayLabel(item.time), items: [] };
        groupMap.set(key, group);
        groups.push(group);
      }
      groupMap.get(key).items.push(item);
    });

    const groupsHtml = groups
      .map(
        (group) => `
          <section class="history-group" aria-label="${esc(group.label)}">
            <h2 class="history-group-title">${esc(group.label)}</h2>
            <div class="list history-list" role="list">
              ${group.items.map(historyRowTemplate).join('')}
            </div>
          </section>`
      )
      .join('');

    els.historyMount.innerHTML = `
      <section class="savings-card" aria-label="节省汇总">
        <div class="savings-copy">
          <p class="savings-label">累计省下</p>
          <p class="savings-total"><span>${esc(valueParts.value)}</span><span class="savings-unit">${esc(valueParts.unit)}</span></p>
          <p class="savings-sub">共 ${state.history.length} 张图片 · 平均省下 ${average}%</p>
        </div>
        <div class="savings-ring" role="img" aria-label="平均省下 ${average}%">
          <svg viewBox="0 0 108 108" aria-hidden="true" focusable="false">
            <circle class="ring-track" cx="54" cy="54" r="${radius}"></circle>
            <circle class="ring-value" cx="54" cy="54" r="${radius}" stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}"></circle>
          </svg>
          <div class="ring-center">
            <span class="ring-number">${average}%</span>
            <span class="ring-label">平均省下</span>
          </div>
        </div>
      </section>
      ${groupsHtml}
      <div class="history-actions">
        <button type="button" class="btn clear-history" data-action="clear-history">
          ${icon('trash', 18)}<span>清除下载记录</span>
        </button>
      </div>`;
  }

  function performClearHistory() {
    if (!state.history.length) return;
    state.history = [];
    persistHistory();
    renderHistory();
    if (state.view === 'history') {
      window.requestAnimationFrame(() => {
        const cta = els.historyMount.querySelector('[data-action="go-compress"]');
        if (cta) cta.focus({ preventScroll: true });
      });
    }
    showToast('已清除下载记录');
  }

  function requestClearHistory() {
    if (!state.history.length) return;
    if (els.confirmDialog && typeof els.confirmDialog.showModal === 'function') {
      els.confirmDialog.returnValue = '';
      els.confirmDialog.showModal();
    } else if (window.confirm('清除全部下载记录？图片文件不受影响。')) {
      performClearHistory();
    }
  }

  function handleDialogClose() {
    if (els.confirmDialog.returnValue === 'confirm') performClearHistory();
  }

  /* ------------------------------------------------------------------ drag and drop + events */

  function dragHasFiles(event) {
    const transfer = event.dataTransfer;
    if (!transfer) return false;
    try {
      return Array.from(transfer.types || []).includes('Files');
    } catch (error) {
      return false;
    }
  }

  function setDragHighlight(active) {
    if (state.view !== 'compress') return;
    const dropzone = document.getElementById('dropzone');
    if (dropzone) dropzone.classList.toggle('is-dragover', !!active);
  }

  function handleDocumentClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const actionEl = target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      if (action === 'pick') {
        event.preventDefault();
        openFilePicker();
        return;
      }
      if (action === 'sample') {
        event.preventDefault();
        useSample();
        return;
      }
      if (action === 'clear-history') {
        event.preventDefault();
        requestClearHistory();
        return;
      }
      if (action === 'go-compress') {
        event.preventDefault();
        setView('compress');
        return;
      }
    }

    const selectEl = target.closest('[data-select]');
    if (selectEl) {
      selectFile(selectEl.dataset.select);
      return;
    }

    const downloadEl = target.closest('[data-download]');
    if (downloadEl) {
      event.preventDefault();
      if (!downloadEl.disabled) downloadOne(downloadEl.dataset.download);
      return;
    }

    const removeEl = target.closest('[data-remove]');
    if (removeEl) {
      event.preventDefault();
      removeFile(removeEl.dataset.remove);
    }
  }

  function bindEvents() {
    $$('.sidebar-item[data-view], .tab[data-view]').forEach((button) => {
      button.addEventListener('click', () => setView(button.dataset.view));
    });

    els.toolbarAction.addEventListener('click', () => {
      if (state.view === 'compress') openFilePicker();
      else setView('compress');
    });

    els.fileInput.addEventListener('change', () => {
      const files = Array.from(els.fileInput.files || []);
      els.fileInput.value = '';
      if (files.length) handleFiles(files);
    });

    document.addEventListener('click', handleDocumentClick);

    els.qualityControl.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-quality]') : null;
      if (!target) return;
      if (target.dataset.quality !== state.quality) setQuality(target.dataset.quality);
      else applyQualityUI();
    });
    els.qualityControl.addEventListener('keydown', handleQualityKeydown);
    els.resizeSwitch.addEventListener('click', toggleResize);
    els.downloadAll.addEventListener('click', downloadAll);
    els.toastUndo.addEventListener('click', handleToastUndo);
    els.confirmDialog.addEventListener('close', handleDialogClose);

    els.toast.addEventListener('pointerenter', pauseToast);
    els.toast.addEventListener('pointerleave', resumeToast);
    els.toast.addEventListener('focusin', pauseToast);
    els.toast.addEventListener('focusout', (event) => {
      if (!els.toast.contains(event.relatedTarget)) resumeToast();
    });

    window.addEventListener('dragenter', (event) => {
      if (!dragHasFiles(event)) return;
      event.preventDefault();
      dragDepth += 1;
      setDragHighlight(true);
    });
    window.addEventListener('dragover', (event) => {
      if (!dragHasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    });
    window.addEventListener('dragleave', (event) => {
      if (!dragHasFiles(event)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0 || !event.relatedTarget) {
        dragDepth = 0;
        setDragHighlight(false);
      }
    });
    window.addEventListener('drop', (event) => {
      if (!dragHasFiles(event)) return;
      event.preventDefault();
      dragDepth = 0;
      setDragHighlight(false);
      const files = event.dataTransfer ? event.dataTransfer.files : null;
      if (!files || !files.length) return;
      if (state.view !== 'compress') setView('compress', { focus: false });
      handleFiles(files);
    });
    window.addEventListener('resize', scheduleFitToolbar, { passive: true });
    observeToolbar();
  }

  /* ------------------------------------------------------------------ boot */

  function init() {
    hydrateIcons();
    cacheElements();
    state.history = readHistory();
    bindEvents();
    applyQualityUI();
    els.resizeSwitch.setAttribute('aria-checked', state.limitEdge ? 'true' : 'false');
    updateChrome();
    renderHistory();

    const sampleAllowed =
      !storageGet(STORAGE_KEYS.sampleDismissed) &&
      typeof SAMPLE_DATA_URL === 'string' &&
      SAMPLE_DATA_URL.startsWith('data:image/');

    if (sampleAllowed) useSample();
    else renderCompress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
