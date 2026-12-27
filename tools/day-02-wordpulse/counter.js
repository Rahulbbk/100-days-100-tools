(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WordPulseEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STOP_WORDS = new Set([
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are',
    'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but',
    'by', 'can', 'could', 'did', 'do', 'does', 'doing', 'down', 'during', 'each', 'few', 'for',
    'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself',
    'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just',
    'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once',
    'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she',
    'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs', 'them',
    'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too',
    'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which',
    'while', 'who', 'whom', 'why', 'will', 'with', 'you', 'your', 'yours', 'yourself'
  ]);

  const HIDDEN_UNICODE_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u00AD\u00A0]/g;
  const URL_RE = /https?:\/\/[^\s]+/gi;

  function formatDuration(totalSeconds) {
    if (!totalSeconds || totalSeconds <= 0) return '0s';
    if (totalSeconds < 60) return totalSeconds + 's';
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return secs === 0 ? mins + 'm' : mins + 'm ' + secs + 's';
  }

  function countSyllables(word) {
    const clean = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) return 0;
    if (clean.length <= 3) return 1;
    let stem = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    stem = stem.replace(/^y/, '');
    const groups = stem.match(/[aeiouy]{1,2}/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  function estimateTitlePixels(text) {
    if (!text) return 0;
    const singleLine = text.replace(/\r?\n/g, ' ');
    let width = 0;
    for (const ch of singleLine) {
      if ('ilIjtfr.,!|:;\'"` '.includes(ch)) {
        width += 5.5;
      } else if ('mwMW@%#&'.includes(ch)) {
        width += 16.5;
      } else if (ch >= 'A' && ch <= 'Z') {
        width += 13.0;
      } else if (ch >= '0' && ch <= '9') {
        width += 10.5;
      } else if (ch.codePointAt(0) > 255) {
        width += 18.0;
      } else {
        width += 10.0;
      }
    }
    return Math.round(width);
  }

  function countXWeightedChars(text) {
    if (!text) return 0;
    let total = 0;
    const withoutUrls = text.replace(URL_RE, function () {
      total += 23;
      return '';
    });
    for (const ch of withoutUrls) {
      const cp = ch.codePointAt(0);
      total += cp >= 0x1100 ? 2 : 1;
    }
    return total;
  }

  function countHashtags(text) {
    if (!text) return 0;
    const matches = text.match(/(?:^|\s)#[a-zA-Z0-9_]+/g);
    return matches ? matches.length : 0;
  }

  function getReadability(wordsList, sentenceCount) {
    const wordCount = wordsList.length;
    if (wordCount === 0 || sentenceCount === 0) {
      return { score: null, label: 'Add text to score' };
    }
    let syllables = 0;
    for (let i = 0; i < wordCount; i++) {
      syllables += countSyllables(wordsList[i]);
    }
    const raw =
      206.835 -
      1.015 * (wordCount / sentenceCount) -
      84.6 * (syllables / wordCount);
    const score = Math.max(0, Math.min(100, Math.round(raw)));

    let label = 'College / Technical';
    if (score >= 80) label = 'Very Easy';
    else if (score >= 65) label = 'Plain & Clear';
    else if (score >= 50) label = 'Moderate';
    else if (score >= 30) label = 'Dense / Academic';

    return { score: score, label: label };
  }

  function extractTopKeywords(wordsList, limit) {
    const maxItems = limit || 10;
    const total = wordsList.length;
    if (total === 0) return [];

    const counts = Object.create(null);
    for (let i = 0; i < total; i++) {
      const cleaned = wordsList[i].toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
      if (cleaned.length < 2 || STOP_WORDS.has(cleaned)) continue;
      counts[cleaned] = (counts[cleaned] || 0) + 1;
    }

    return Object.keys(counts)
      .map(function (word) {
        return {
          word: word,
          count: counts[word],
          density: Number(((counts[word] / total) * 100).toFixed(1))
        };
      })
      .sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return a.word.localeCompare(b.word);
      })
      .slice(0, maxItems);
  }

  function evaluatePlatforms(text, charCount, xWeighted, titlePx, hashtagCount) {
    function buildCheck(id, name, value, softCut, hardLimit, unit) {
      let state = 'empty';
      if (value > 0) {
        if (value > hardLimit) state = 'over';
        else if (softCut && value > softCut) state = 'warn';
        else state = 'ok';
      }
      return {
        id: id,
        name: name,
        value: value,
        softCut: softCut,
        hardLimit: hardLimit,
        unit: unit || 'chars',
        percent: Math.min(100, Math.round((value / hardLimit) * 100)),
        state: state
      };
    }

    return [
      buildCheck('google-title', 'Google SEO Title', charCount, 50, 60, 'chars (~' + titlePx + 'px / 600px)'),
      buildCheck('google-meta', 'Google Meta Description', charCount, 120, 160, 'chars (120 mobile fold)'),
      buildCheck('instagram-caption', 'Instagram Caption Hook', charCount, 125, 2200, 'chars (' + hashtagCount + '/5 tags)'),
      buildCheck('youtube-title', 'YouTube Title', charCount, 70, 100, 'chars (70 search fold)'),
      buildCheck('linkedin-post', 'LinkedIn Post', charCount, 140, 3000, 'chars (140 mobile fold)'),
      buildCheck('x-post', 'X (Twitter) Weighted', xWeighted, 260, 280, 'weighted chars')
    ];
  }

  function analyzeText(rawInput, userOptions) {
    const text = typeof rawInput === 'string' ? rawInput : '';
    const opts = Object.assign({ speakingWpm: 150, readingWpm: 200, keywordLimit: 8 }, userOptions || {});

    const trimmed = text.trim();
    const wordsList = trimmed ? trimmed.split(/\s+/) : [];
    const words = wordsList.length;

    const charsWithSpaces = Array.from(text).length;
    const charsWithoutSpaces = Array.from(text.replace(/\s+/g, '')).length;
    const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
    const paragraphs = text
      ? text.split(/\n+/).filter(function (p) { return p.trim().length > 0; }).length
      : 0;

    let sentences = 0;
    if (trimmed) {
      const sentenceMatches = trimmed.match(/[^.!?]+[.!?]+/g);
      sentences = sentenceMatches ? sentenceMatches.length : 1;
      // Include trailing text without punctuation as an active sentence
      if (sentenceMatches && /[^.!?]\s*$/.test(trimmed)) {
        sentences += 1;
      }
    }

    const readingSeconds = words > 0 ? Math.ceil((words / opts.readingWpm) * 60) : 0;
    const speakingSeconds = words > 0 ? Math.ceil((words / opts.speakingWpm) * 60) : 0;
    const avgWordLength = words > 0
      ? Number((charsWithoutSpaces / words).toFixed(1))
      : 0;
    const avgSentenceWords = sentences > 0
      ? Number((words / sentences).toFixed(1))
      : 0;

    const titlePixels = estimateTitlePixels(text);
    const xWeightedChars = countXWeightedChars(text);
    const hashtagCount = countHashtags(text);
    const hiddenMatches = text.match(HIDDEN_UNICODE_RE);
    const hiddenCharsCount = hiddenMatches ? hiddenMatches.length : 0;

    return {
      words: words,
      charsWithSpaces: charsWithSpaces,
      charsWithoutSpaces: charsWithoutSpaces,
      sentences: sentences,
      paragraphs: paragraphs,
      lines: lines,
      avgWordLength: avgWordLength,
      avgSentenceWords: avgSentenceWords,
      readingSeconds: readingSeconds,
      readingTimeFormatted: formatDuration(readingSeconds),
      speakingSeconds: speakingSeconds,
      speakingTimeFormatted: formatDuration(speakingSeconds),
      isShortReady: words > 0 && speakingSeconds <= 60,
      titlePixels: titlePixels,
      xWeightedChars: xWeightedChars,
      hashtagCount: hashtagCount,
      hiddenCharsCount: hiddenCharsCount,
      readability: getReadability(wordsList, sentences),
      topKeywords: extractTopKeywords(wordsList, opts.keywordLimit),
      platforms: evaluatePlatforms(text, charsWithSpaces, xWeightedChars, titlePixels, hashtagCount)
    };
  }

  return {
    analyzeText: analyzeText,
    countSyllables: countSyllables,
    estimateTitlePixels: estimateTitlePixels,
    countXWeightedChars: countXWeightedChars,
    extractTopKeywords: extractTopKeywords,
    formatDuration: formatDuration
  };
});
