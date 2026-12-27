(function () {
  'use strict';

  const engine = window.WordPulseEngine;
  if (!engine) return;

  const SAMPLES = [
    {
      label: 'Shorts Script',
      text:
        "If you post on Instagram, why do your hooks stop at 125 characters before readers lose interest?\n\nGoogle trims titles at 60 characters, LinkedIn folds at 140, and Shorts need under 150 words a minute.\n\nSo for Day 2 of 100 Days, 100 Tools by RigelSpur, I'm building WordPulse.\n\nPaste any script, bio, or SEO title, see exact cutoffs live, and time your Short before hitting record. #100Days100Tools #RigelSpur"
    },
    {
      label: 'SEO Title',
      text: 'WordPulse: Free Word Counter & SEO Title Pixel Checker'
    },
    {
      label: 'Blog Excerpt (with hidden space)',
      text:
        'Great writing stays tight.\u200B Every extra filler word slows readers down and hurts mobile clarity. WordPulse highlights keyword density, sentence length, and hidden Unicode characters\u00A0before you publish.'
    }
  ];

  const elements = {
    input: document.getElementById('text-input'),
    words: document.getElementById('m-words'),
    chars: document.getElementById('m-chars'),
    charsNoSpace: document.getElementById('m-chars-nospace'),
    sentPara: document.getElementById('m-sent-para'),
    readTime: document.getElementById('m-read-time'),
    speakTime: document.getElementById('m-speak-time'),
    shortBadge: document.getElementById('short-badge'),
    lineAvgStats: document.getElementById('line-avg-stats'),
    paceButtons: Array.from(document.querySelectorAll('.pace-btn')),
    wordGoalInput: document.getElementById('word-goal'),
    goalBarWrap: document.getElementById('goal-bar-wrap'),
    goalStatusText: document.getElementById('goal-status-text'),
    goalBarFill: document.getElementById('goal-bar-fill'),
    hiddenAlert: document.getElementById('hidden-alert'),
    hiddenAlertText: document.getElementById('hidden-alert-text'),
    platformBars: document.getElementById('platform-bars'),
    fleschScore: document.getElementById('flesch-score'),
    fleschLabel: document.getElementById('flesch-label'),
    pixelWidthReadout: document.getElementById('pixel-width-readout'),
    keywordsEmpty: document.getElementById('keywords-empty'),
    keywordsList: document.getElementById('keywords-list'),
    sampleBtn: document.getElementById('sample-btn'),
    copyBtn: document.getElementById('copy-btn'),
    downloadTxtBtn: document.getElementById('download-txt-btn'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    clearBtn: document.getElementById('clear-btn'),
    actionStatus: document.getElementById('action-status'),
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon')
  };

  let speakingWpm = 150;
  let sampleIdx = 0;
  let statusTimer = null;
  let lastReport = null;

  function showStatus(msg) {
    elements.actionStatus.textContent = msg;
    if (statusTimer) clearTimeout(statusTimer);
    if (msg) {
      statusTimer = setTimeout(function () {
        elements.actionStatus.textContent = '';
      }, 2600);
    }
  }

  function renderPlatformBars(platforms) {
    while (elements.platformBars.firstChild) {
      elements.platformBars.removeChild(elements.platformBars.firstChild);
    }

    platforms.forEach(function (item) {
      const row = document.createElement('div');
      row.className = 'platform-row';

      const head = document.createElement('div');
      head.className = 'platform-row-head';

      const name = document.createElement('span');
      name.className = 'platform-name';
      name.textContent = item.name;

      const count = document.createElement('span');
      count.className = 'platform-count';
      count.textContent = item.value + ' / ' + item.hardLimit + ' ' + item.unit;

      head.appendChild(name);
      head.appendChild(count);

      const track = document.createElement('div');
      track.className = 'progress-track';

      const fill = document.createElement('div');
      fill.className = 'progress-fill ' + item.state;
      fill.style.width = item.percent + '%';

      track.appendChild(fill);
      row.appendChild(head);
      row.appendChild(track);
      elements.platformBars.appendChild(row);
    });
  }

  function renderKeywords(keywords) {
    while (elements.keywordsList.firstChild) {
      elements.keywordsList.removeChild(elements.keywordsList.firstChild);
    }

    if (!keywords || keywords.length === 0) {
      elements.keywordsEmpty.hidden = false;
      return;
    }

    elements.keywordsEmpty.hidden = true;
    keywords.forEach(function (item) {
      const li = document.createElement('li');
      li.className = 'keyword-item';

      const wordSpan = document.createElement('span');
      wordSpan.className = 'keyword-word';
      wordSpan.textContent = item.word;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'keyword-meta';
      metaSpan.textContent = item.count + 'x (' + item.density + '%)';

      li.appendChild(wordSpan);
      li.appendChild(metaSpan);
      elements.keywordsList.appendChild(li);
    });
  }

  function updateGoalBar(wordCount) {
    const goal = parseInt(elements.wordGoalInput.value, 10);
    if (!goal || goal <= 0) {
      elements.goalBarWrap.hidden = true;
      return;
    }

    elements.goalBarWrap.hidden = false;
    const pct = Math.round((wordCount / goal) * 100);
    const clamped = Math.min(100, pct);
    elements.goalStatusText.textContent =
      'Goal: ' + wordCount + ' / ' + goal + ' words (' + pct + '%)';
    elements.goalBarFill.style.width = clamped + '%';
    elements.goalBarFill.className =
      'progress-fill ' + (pct >= 100 ? 'ok' : pct >= 50 ? 'warn' : 'empty');
  }

  function updateAll() {
    const text = elements.input.value;
    const report = engine.analyzeText(text, { speakingWpm: speakingWpm });
    lastReport = report;

    elements.words.textContent = String(report.words);
    elements.chars.textContent = String(report.charsWithSpaces);
    elements.charsNoSpace.textContent = String(report.charsWithoutSpaces);
    elements.sentPara.textContent = report.sentences + ' / ' + report.paragraphs;
    elements.readTime.textContent = report.readingTimeFormatted;
    elements.speakTime.textContent = report.speakingTimeFormatted;

    if (report.words === 0) {
      elements.shortBadge.hidden = true;
    } else {
      elements.shortBadge.hidden = false;
      elements.shortBadge.textContent = report.isShortReady ? 'Short Ready' : 'Over 60s';
      elements.shortBadge.classList.toggle('is-over', !report.isShortReady);
    }

    elements.lineAvgStats.textContent =
      report.lines +
      ' lines · Avg word: ' +
      report.avgWordLength +
      ' chars · Avg sentence: ' +
      report.avgSentenceWords +
      ' words';

    if (report.hiddenCharsCount > 0) {
      elements.hiddenAlert.hidden = false;
      elements.hiddenAlertText.textContent =
        'Detected ' +
        report.hiddenCharsCount +
        ' hidden Unicode character(s) (e.g. U+200B / U+00A0) that can skew counts.';
    } else {
      elements.hiddenAlert.hidden = true;
    }

    elements.fleschScore.textContent =
      report.readability.score === null ? '—' : String(report.readability.score);
    elements.fleschLabel.textContent = report.readability.label;
    elements.pixelWidthReadout.textContent = report.titlePixels + 'px / 600px';

    renderPlatformBars(report.platforms);
    renderKeywords(report.topKeywords);
    updateGoalBar(report.words);

    try {
      localStorage.setItem('wordpulse-draft', text);
    } catch (err) {
      // Ignore storage quota / private mode issues
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    elements.themeIcon.textContent = theme === 'dark' ? 'Light' : 'Dark';
    try {
      localStorage.setItem('wordpulse-theme', theme);
    } catch (err) {
      // Ignore storage issues
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem('wordpulse-theme');
    } catch (err) {
      saved = null;
    }
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  }

  function downloadBlob(content, filename, type) {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Events
  elements.input.addEventListener('input', updateAll);
  elements.wordGoalInput.addEventListener('input', function () {
    updateGoalBar(lastReport ? lastReport.words : 0);
  });

  elements.paceButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      speakingWpm = parseInt(btn.dataset.wpm, 10) || 150;
      elements.paceButtons.forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });
      updateAll();
    });
  });

  elements.sampleBtn.addEventListener('click', function () {
    const sample = SAMPLES[sampleIdx % SAMPLES.length];
    sampleIdx += 1;
    elements.input.value = sample.text;
    updateAll();
    showStatus('Loaded sample: ' + sample.label);
  });

  elements.copyBtn.addEventListener('click', function () {
    const text = elements.input.value;
    if (!text) {
      showStatus('Nothing to copy yet.');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { showStatus('Copied draft!'); },
        function () { showStatus('Use Ctrl+C / Cmd+C to copy.'); }
      );
    } else {
      elements.input.select();
      document.execCommand('copy');
      showStatus('Copied draft!');
    }
  });

  elements.downloadTxtBtn.addEventListener('click', function () {
    const text = elements.input.value;
    if (!text) {
      showStatus('Nothing to save yet.');
      return;
    }
    downloadBlob(text, 'wordpulse-draft.txt', 'text/plain;charset=utf-8');
    showStatus('Saved wordpulse-draft.txt');
  });

  elements.exportJsonBtn.addEventListener('click', function () {
    if (!lastReport) return;
    downloadBlob(
      JSON.stringify(lastReport, null, 2),
      'wordpulse-stats.json',
      'application/json;charset=utf-8'
    );
    showStatus('Exported wordpulse-stats.json');
  });

  elements.clearBtn.addEventListener('click', function () {
    elements.input.value = '';
    try {
      localStorage.removeItem('wordpulse-draft');
    } catch (err) {
      // Ignore
    }
    updateAll();
    elements.input.focus();
    showStatus('Cleared.');
  });

  elements.themeToggle.addEventListener('click', function () {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  // Init
  initTheme();
  try {
    const draft = localStorage.getItem('wordpulse-draft');
    if (draft) elements.input.value = draft;
  } catch (err) {
    // Ignore
  }
  updateAll();
})();
