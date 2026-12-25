(function () {
  'use strict';

  const engine = window.CleanPasteEngine;
  if (!engine) return;

  const PRESET_SAMPLES = {
    ai:
      '### **Q1 Launch Checklist**【12†source】\n\nHere is a “quick summary” — copy-ready for your\u200B team:\n\n- Review `snake_case_config` before\u00A0deploying\n- Fix *weird* spacing   and\uFEFF invisible chars\n> Note: Check pricing before Friday…',
    pdf:
      'Remote teams lose significant time every week for-\nmatting copied reports from multi-column\nPDFs where every single line breaks auto-\nmatically.\n\nSecond paragraph should stay cleanly separated\nwhile fixing broken wraps inside each block.',
    plain:
      '<article><h2>Weekly\u00A0Update</h2><p>Sales rose &mdash; check if 5 &lt; 10 &amp; x < y.</p><script>console.log("ignore")</script></article>\n\n\n   Extra    spaces   removed!',
    invisible:
      'Token:\u200B sk_live_demo\uFEFF_123\u00AD456\u00A0— looks normal, contains 4 hidden Unicode chars!',
    list:
      '  cleanpaste@example.com  \nseo-lead@example.com\n\ncleanpaste@example.com\nproduct@rigelspur.dev\n  seo-lead@example.com'
  };

  const elements = {
    input: document.getElementById('input-text'),
    output: document.getElementById('output-text'),
    inputMetrics: document.getElementById('input-metrics'),
    outputMetrics: document.getElementById('output-metrics'),
    autoCleanToggle: document.getElementById('auto-clean-toggle'),
    cleanNowBtn: document.getElementById('clean-now-btn'),
    loadSampleBtn: document.getElementById('load-sample-btn'),
    useOutputBtn: document.getElementById('use-output-btn'),
    clearBtn: document.getElementById('clear-btn'),
    copyBtn: document.getElementById('copy-btn'),
    downloadBtn: document.getElementById('download-btn'),
    actionStatus: document.getElementById('action-status'),
    presetDesc: document.getElementById('preset-description'),
    presetButtons: Array.from(document.querySelectorAll('.preset-btn')),
    applyPresetLinks: Array.from(document.querySelectorAll('.js-apply-preset')),
    optionCheckboxes: Array.from(document.querySelectorAll('[data-option]')),
    statTotal: document.getElementById('stat-total'),
    statInvisible: document.getElementById('stat-invisible'),
    statMarkdown: document.getElementById('stat-markdown'),
    statHtml: document.getElementById('stat-html'),
    statQuotes: document.getElementById('stat-quotes'),
    statLines: document.getElementById('stat-lines'),
    statSpaces: document.getElementById('stat-spaces'),
    statDupes: document.getElementById('stat-dupes'),
    hiddenEmpty: document.getElementById('hidden-inspector-empty'),
    hiddenChips: document.getElementById('hidden-chips'),
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon')
  };

  let activePresetId = 'ai';
  let statusTimeout = null;

  function showStatus(message) {
    elements.actionStatus.textContent = message;
    if (statusTimeout) clearTimeout(statusTimeout);
    if (message) {
      statusTimeout = setTimeout(function () {
        elements.actionStatus.textContent = '';
      }, 2800);
    }
  }

  function formatMetrics(chars, words, lines) {
    return chars + ' chars · ' + words + ' words · ' + lines + ' lines';
  }

  function getCurrentOptions() {
    const opts = {};
    elements.optionCheckboxes.forEach(function (box) {
      opts[box.dataset.option] = box.checked;
    });
    return opts;
  }

  function syncCheckboxesToOptions(options) {
    elements.optionCheckboxes.forEach(function (box) {
      const key = box.dataset.option;
      if (Object.prototype.hasOwnProperty.call(options, key)) {
        box.checked = Boolean(options[key]);
      }
    });
  }

  function renderHiddenInspector(foundList) {
    while (elements.hiddenChips.firstChild) {
      elements.hiddenChips.removeChild(elements.hiddenChips.firstChild);
    }

    if (!foundList || foundList.length === 0) {
      elements.hiddenEmpty.hidden = false;
      return;
    }

    elements.hiddenEmpty.hidden = true;
    foundList.forEach(function (item) {
      const chip = document.createElement('span');
      chip.className = 'hidden-chip';
      chip.textContent = item.code + ' ' + item.name + ' (×' + item.count + ')';
      elements.hiddenChips.appendChild(chip);
    });
  }

  function runClean() {
    const raw = elements.input.value;
    const result = engine.cleanText(raw, getCurrentOptions());
    const s = result.stats;

    elements.output.value = result.text;
    elements.inputMetrics.textContent = formatMetrics(s.beforeChars, s.beforeWords, s.beforeLines);
    elements.outputMetrics.textContent = formatMetrics(s.afterChars, s.afterWords, s.afterLines);

    elements.statTotal.textContent = String(s.totalFixes);
    elements.statInvisible.textContent = String(s.invisibleRemoved);
    elements.statMarkdown.textContent = String(s.markdownRemoved);
    elements.statHtml.textContent = String(s.htmlRemoved);
    elements.statQuotes.textContent = String(s.quotesNormalized);
    elements.statLines.textContent = String(s.linesJoined);
    elements.statSpaces.textContent = String(s.spacesCollapsed);
    elements.statDupes.textContent = String(s.duplicatesRemoved);

    renderHiddenInspector(s.hiddenCharactersFound);
  }

  function applyPreset(presetId, updateUrl) {
    const preset = engine.PRESETS[presetId];
    if (!preset) return;

    activePresetId = presetId;
    syncCheckboxesToOptions(preset.options);
    elements.presetDesc.textContent = preset.description;

    elements.presetButtons.forEach(function (btn) {
      const isMatch = btn.dataset.preset === presetId;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    if (updateUrl && window.history && window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.set('preset', presetId);
      window.history.replaceState(null, '', url.toString());
    }

    runClean();
  }

  function markCustomPresetState() {
    activePresetId = 'custom';
    elements.presetButtons.forEach(function (btn) {
      btn.classList.remove('is-active');
      btn.setAttribute('aria-pressed', 'false');
    });
    elements.presetDesc.textContent = 'Custom rules active — tailored to your selected checkboxes.';
  }

  function copyOutput() {
    const text = elements.output.value;
    if (!text) {
      showStatus('Nothing to copy yet.');
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          showStatus('Copied to clipboard!');
        },
        function () {
          fallbackCopy();
        }
      );
    } else {
      fallbackCopy();
    }
  }

  function fallbackCopy() {
    elements.output.focus();
    elements.output.select();
    try {
      document.execCommand('copy');
      showStatus('Copied to clipboard!');
    } catch (err) {
      showStatus('Press Ctrl+C / Cmd+C to copy.');
    }
  }

  function downloadOutput() {
    const text = elements.output.value;
    if (!text) {
      showStatus('Nothing to download yet.');
      return;
    }
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cleanpaste-output.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showStatus('Downloaded cleanpaste-output.txt');
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    elements.themeIcon.textContent = theme === 'dark' ? 'Light' : 'Dark';
    try {
      localStorage.setItem('cleanpaste-theme', theme);
    } catch (err) {
      // Ignore storage errors in private contexts
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem('cleanpaste-theme');
    } catch (err) {
      saved = null;
    }
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  }

  // Event bindings
  elements.presetButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyPreset(btn.dataset.preset, true);
    });
  });

  elements.applyPresetLinks.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyPreset(btn.dataset.preset, true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  elements.optionCheckboxes.forEach(function (box) {
    box.addEventListener('change', function () {
      markCustomPresetState();
      runClean();
    });
  });

  elements.input.addEventListener('input', function () {
    if (elements.autoCleanToggle.checked) {
      runClean();
    } else {
      const raw = elements.input.value;
      const lines = raw ? raw.split(/\r\n|\r|\n/).length : 0;
      const words = raw.trim() ? raw.trim().split(/\s+/).length : 0;
      elements.inputMetrics.textContent = formatMetrics(raw.length, words, lines);
    }
  });

  elements.cleanNowBtn.addEventListener('click', function () {
    runClean();
    showStatus('Text cleaned!');
  });

  elements.loadSampleBtn.addEventListener('click', function () {
    const sampleKey = PRESET_SAMPLES[activePresetId] ? activePresetId : 'ai';
    elements.input.value = PRESET_SAMPLES[sampleKey];
    runClean();
    showStatus('Loaded messy sample text.');
  });

  elements.useOutputBtn.addEventListener('click', function () {
    if (!elements.output.value) return;
    elements.input.value = elements.output.value;
    runClean();
    showStatus('Output moved to input.');
  });

  elements.clearBtn.addEventListener('click', function () {
    elements.input.value = '';
    elements.output.value = '';
    runClean();
    elements.input.focus();
    showStatus('Cleared.');
  });

  elements.copyBtn.addEventListener('click', copyOutput);
  elements.downloadBtn.addEventListener('click', downloadOutput);

  elements.themeToggle.addEventListener('click', function () {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  document.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runClean();
      showStatus('Text cleaned!');
    }
  });

  // Init
  initTheme();
  const params = new URLSearchParams(window.location.search);
  const initialPreset = params.get('preset');
  if (initialPreset && engine.PRESETS[initialPreset]) {
    applyPreset(initialPreset, false);
  } else {
    applyPreset('ai', false);
  }
})();
