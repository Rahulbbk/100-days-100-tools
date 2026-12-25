(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CleanPasteEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_OPTIONS = {
    removeInvisible: true,
    stripHtml: false,
    stripMarkdown: false,
    normalizeQuotesDashes: true,
    unwrapLines: false,
    trimLines: true,
    collapseSpaces: true,
    removeEmptyLines: false,
    removeDuplicateLines: false,
    sortLines: false
  };

  const PRESETS = {
    ai: {
      id: 'ai',
      label: 'AI / ChatGPT Clean',
      description: 'Strips Markdown, AI citation tags, hidden Unicode, smart quotes, and extra spacing.',
      options: {
        removeInvisible: true,
        stripHtml: true,
        stripMarkdown: true,
        normalizeQuotesDashes: true,
        unwrapLines: false,
        trimLines: true,
        collapseSpaces: true,
        removeEmptyLines: false,
        removeDuplicateLines: false,
        sortLines: false
      }
    },
    pdf: {
      id: 'pdf',
      label: 'PDF Line Fixer',
      description: 'Rejoins jagged PDF line wraps into smooth paragraphs while purging hidden characters.',
      options: {
        removeInvisible: true,
        stripHtml: false,
        stripMarkdown: false,
        normalizeQuotesDashes: true,
        unwrapLines: true,
        trimLines: true,
        collapseSpaces: true,
        removeEmptyLines: false,
        removeDuplicateLines: false,
        sortLines: false
      }
    },
    plain: {
      id: 'plain',
      label: 'Strict Plain Text',
      description: 'Removes HTML tags, invisible Unicode, extra spaces, and empty lines.',
      options: {
        removeInvisible: true,
        stripHtml: true,
        stripMarkdown: false,
        normalizeQuotesDashes: true,
        unwrapLines: false,
        trimLines: true,
        collapseSpaces: true,
        removeEmptyLines: true,
        removeDuplicateLines: false,
        sortLines: false
      }
    },
    invisible: {
      id: 'invisible',
      label: 'Hidden Unicode Purge',
      description: 'Targets zero-width spaces, BOMs, soft hyphens, and non-breaking spaces only.',
      options: {
        removeInvisible: true,
        stripHtml: false,
        stripMarkdown: false,
        normalizeQuotesDashes: false,
        unwrapLines: false,
        trimLines: false,
        collapseSpaces: false,
        removeEmptyLines: false,
        removeDuplicateLines: false,
        sortLines: false
      }
    },
    list: {
      id: 'list',
      label: 'List & Data Clean',
      description: 'Trims each line, removes blank lines, and deduplicates repeated entries.',
      options: {
        removeInvisible: true,
        stripHtml: false,
        stripMarkdown: false,
        normalizeQuotesDashes: false,
        unwrapLines: false,
        trimLines: true,
        collapseSpaces: true,
        removeEmptyLines: true,
        removeDuplicateLines: true,
        sortLines: false
      }
    }
  };

  const INVISIBLE_CHAR_CATALOG = [
    { code: 'U+200B', name: 'Zero-Width Space', regex: /\u200B/g },
    { code: 'U+200C', name: 'Zero-Width Non-Joiner', regex: /\u200C/g },
    { code: 'U+200D', name: 'Zero-Width Joiner', regex: /\u200D/g },
    { code: 'U+FEFF', name: 'Byte Order Mark (BOM)', regex: /\uFEFF/g },
    { code: 'U+00AD', name: 'Soft Hyphen', regex: /\u00AD/g },
    { code: 'U+2060', name: 'Word Joiner', regex: /\u2060/g },
    { code: 'U+00A0', name: 'Non-Breaking Space', regex: /\u00A0/g },
    { code: 'U+202F', name: 'Narrow No-Break Space', regex: /\u202F/g },
    { code: 'U+200E', name: 'Left-to-Right Mark', regex: /\u200E/g },
    { code: 'U+200F', name: 'Right-to-Left Mark', regex: /\u200F/g }
  ];

  // Zero-width, BOM, directional, soft-hyphen, and non-printing control chars (excluding \n and \t).
  const ZERO_WIDTH_AND_CONTROL_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u00AD\uFFFC\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
  const EXOTIC_SPACES_RE = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;

  const HTML_ENTITY_MAP = {
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&mdash;': '—',
    '&ndash;': '–',
    '&hellip;': '…',
    '&copy;': '©',
    '&reg;': '®',
    '&trade;': '™'
  };

  function countMatches(str, regex) {
    const matches = str.match(regex);
    return matches ? matches.length : 0;
  }

  function countWords(text) {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  function countLines(text) {
    if (!text) return 0;
    return text.split(/\r\n|\r|\n/).length;
  }

  function detectHiddenCharacters(input) {
    if (!input) return [];
    const found = [];
    for (let i = 0; i < INVISIBLE_CHAR_CATALOG.length; i++) {
      const entry = INVISIBLE_CHAR_CATALOG[i];
      const count = countMatches(input, entry.regex);
      if (count > 0) {
        found.push({ code: entry.code, name: entry.name, count: count });
      }
    }
    return found;
  }

  function decodeHtmlEntities(text) {
    let decoded = text.replace(
      /&(?:nbsp|amp|lt|gt|quot|apos|mdash|ndash|hellip|copy|reg|trade|#39);/gi,
      function (entity) {
        return HTML_ENTITY_MAP[entity.toLowerCase()] || entity;
      }
    );

    decoded = decoded.replace(/&#(\d+);/g, function (_, num) {
      const codePoint = parseInt(num, 10);
      if (codePoint > 0 && codePoint <= 0x10ffff) {
        return String.fromCodePoint(codePoint);
      }
      return _;
    });

    decoded = decoded.replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
      const codePoint = parseInt(hex, 16);
      if (codePoint > 0 && codePoint <= 0x10ffff) {
        return String.fromCodePoint(codePoint);
      }
      return _;
    });

    return decoded;
  }

  function stripHtmlTags(input) {
    let removed = 0;
    let text = input;

    text = text.replace(/<!--[\s\S]*?-->/g, function () {
      removed += 1;
      return '';
    });

    text = text.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, function () {
      removed += 1;
      return '';
    });

    // Preserve structural spacing when stripping block elements.
    text = text.replace(/<br\s*\/?>/gi, function () {
      removed += 1;
      return '\n';
    });

    text = text.replace(/<\/(p|div|li|h[1-6]|tr|blockquote|section|article|header|footer)>/gi, function () {
      removed += 1;
      return '\n';
    });

    text = text.replace(/<\/?(?:[a-zA-Z][a-zA-Z0-9:-]*)(?:\s+(?:"[^"]*"|'[^']*'|[^"'<>])*)?\/?>/g, function () {
      removed += 1;
      return '';
    });

    const beforeDecode = text;
    text = decodeHtmlEntities(text);
    if (text !== beforeDecode) {
      removed += 1;
    }

    return { text: text, removed: removed };
  }

  function stripMarkdownSyntax(input) {
    let removed = 0;
    let text = input;

    // Remove OpenAI / AI tool source citation brackets like 【12†source】
    text = text.replace(/【[^】]*†[^】]*】/g, function () {
      removed += 1;
      return '';
    });

    // Strip fenced code block markers while keeping code body
    text = text.replace(/^[ \t]*```[a-zA-Z0-9_-]*[ \t]*$/gm, function () {
      removed += 1;
      return '';
    });

    // Remove horizontal rules
    text = text.replace(/^[ \t]*(?:[-*_][ \t]*){3,}$/gm, function () {
      removed += 1;
      return '';
    });

    // Remove ATX headings (#, ##, ### ...)
    text = text.replace(/^[ \t]*#{1,6}[ \t]+/gm, function () {
      removed += 1;
      return '';
    });

    // Remove blockquote prefixes (> )
    text = text.replace(/^[ \t]*(?:>[ \t]?)+/gm, function () {
      removed += 1;
      return '';
    });

    // Remove unordered list bullets (- , * , + , • )
    text = text.replace(/^[ \t]*(?:[-*+•●◦▪])[ \t]+/gm, function () {
      removed += 1;
      return '';
    });

    // Convert Markdown images ![alt](url) -> alt and links [label](url) -> label
    text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, function (_, alt) {
      removed += 1;
      return alt;
    });
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, function (_, label) {
      removed += 1;
      return label;
    });

    // Strip inline code backticks `code` -> code
    text = text.replace(/`([^`\n]+)`/g, function (_, code) {
      removed += 1;
      return code;
    });

    // Strip bold/italic/strikethrough without mangling snake_case_identifiers
    text = text.replace(/\*\*\*([^*\n]+)\*\*\*/g, function (_, inner) {
      removed += 1;
      return inner;
    });
    text = text.replace(/\*\*([^*\n]+)\*\*/g, function (_, inner) {
      removed += 1;
      return inner;
    });
    text = text.replace(/__([^_\n]+)__/g, function (_, inner) {
      removed += 1;
      return inner;
    });
    text = text.replace(/(^|[^\w*])\*([^*\n]+)\*([^\w*]|$)/g, function (_, p1, inner, p3) {
      removed += 1;
      return p1 + inner + p3;
    });
    text = text.replace(/(^|[^\w_])_([^_\n]+)_([^\w_]|$)/g, function (_, p1, inner, p3) {
      removed += 1;
      return p1 + inner + p3;
    });
    text = text.replace(/~~([^~\n]+)~~/g, function (_, inner) {
      removed += 1;
      return inner;
    });

    return { text: text, removed: removed };
  }

  function normalizeTypography(input) {
    let changed = 0;
    let text = input;

    text = text.replace(/[“”„‟]/g, function () {
      changed += 1;
      return '"';
    });
    text = text.replace(/[‘’‚‛]/g, function () {
      changed += 1;
      return "'";
    });
    text = text.replace(/[—–−]/g, function () {
      changed += 1;
      return '-';
    });
    text = text.replace(/…/g, function () {
      changed += 1;
      return '...';
    });

    return { text: text, changed: changed };
  }

  function unwrapPdfLines(input) {
    let joined = 0;
    // Split into paragraphs separated by 1 or more blank lines
    const paragraphs = input.split(/\n[ \t]*\n+/);
    const cleanedParagraphs = paragraphs.map(function (para) {
      const lines = para.split('\n');
      if (lines.length <= 1) return para;

      let result = '';
      for (let i = 0; i < lines.length; i++) {
        const current = lines[i].trim();
        if (!current) continue;
        if (!result) {
          result = current;
          continue;
        }
        // Rejoin hyphenated word wraps across PDF line breaks (e.g., "docu-\nment" -> "document")
        if (/[a-zA-Z]-$/.test(result) && /^[a-z]/.test(current)) {
          result = result.slice(0, -1) + current;
        } else {
          result = result + ' ' + current;
        }
        joined += 1;
      }
      return result;
    });

    return { text: cleanedParagraphs.join('\n\n'), joined: joined };
  }

  function cleanText(rawInput, userOptions) {
    const input = typeof rawInput === 'string' ? rawInput : '';
    const opts = Object.assign({}, DEFAULT_OPTIONS, userOptions || {});

    const hiddenDetected = detectHiddenCharacters(input);
    const stats = {
      beforeChars: input.length,
      afterChars: 0,
      beforeWords: countWords(input),
      afterWords: 0,
      beforeLines: countLines(input),
      afterLines: 0,
      invisibleRemoved: 0,
      htmlRemoved: 0,
      markdownRemoved: 0,
      quotesNormalized: 0,
      linesJoined: 0,
      spacesCollapsed: 0,
      duplicatesRemoved: 0,
      totalFixes: 0,
      hiddenCharactersFound: hiddenDetected
    };

    if (!input) {
      return { text: '', stats: stats };
    }

    // Always normalize Windows/Mac line endings to \n for consistent cross-platform rules
    let text = input.replace(/\r\n|\r/g, '\n');

    if (opts.removeInvisible) {
      const zwCount = countMatches(text, ZERO_WIDTH_AND_CONTROL_RE);
      text = text.replace(ZERO_WIDTH_AND_CONTROL_RE, '');

      const exoticCount = countMatches(text, EXOTIC_SPACES_RE);
      text = text.replace(EXOTIC_SPACES_RE, ' ');

      stats.invisibleRemoved = zwCount + exoticCount;
    }

    if (opts.stripHtml) {
      const htmlRes = stripHtmlTags(text);
      text = htmlRes.text;
      stats.htmlRemoved = htmlRes.removed;
    }

    if (opts.stripMarkdown) {
      const mdRes = stripMarkdownSyntax(text);
      text = mdRes.text;
      stats.markdownRemoved = mdRes.removed;
    }

    if (opts.normalizeQuotesDashes) {
      const typoRes = normalizeTypography(text);
      text = typoRes.text;
      stats.quotesNormalized = typoRes.changed;
    }

    if (opts.unwrapLines) {
      const unwrapRes = unwrapPdfLines(text);
      text = unwrapRes.text;
      stats.linesJoined = unwrapRes.joined;
    }

    if (opts.trimLines) {
      const trimmedLines = text.split('\n').map(function (line) {
        return line.replace(/^[ \t]+|[ \t]+$/g, '');
      });
      text = trimmedLines.join('\n');
    }

    if (opts.collapseSpaces) {
      const multiSpaces = countMatches(text, /[ \t]{2,}/g);
      const strayTabs = countMatches(text, /\t/g);
      text = text.replace(/[ \t]+/g, ' ');
      // Collapse 3+ consecutive newlines down to a clean single blank line
      const extraBlankBlocks = countMatches(text, /\n{3,}/g);
      text = text.replace(/\n{3,}/g, '\n\n');
      stats.spacesCollapsed = multiSpaces + strayTabs + extraBlankBlocks;
    }

    if (opts.removeEmptyLines) {
      const nonEmpty = text.split('\n').filter(function (line) {
        return line.trim().length > 0;
      });
      text = nonEmpty.join('\n');
    }

    if (opts.removeDuplicateLines) {
      const seen = new Set();
      const lines = text.split('\n');
      const unique = [];
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line && !opts.removeEmptyLines) {
          unique.push(line);
          continue;
        }
        if (!seen.has(line)) {
          seen.add(line);
          unique.push(line);
        } else {
          stats.duplicatesRemoved += 1;
        }
      }
      text = unique.join('\n');
    }

    if (opts.sortLines) {
      const linesToSort = text.split('\n');
      linesToSort.sort(function (a, b) {
        return a.localeCompare(b);
      });
      text = linesToSort.join('\n');
    }

    // Final clean outer trim when trimming lines or removing empty lines
    if (opts.trimLines || opts.removeEmptyLines) {
      text = text.replace(/^\n+|\n+$/g, '');
    }

    stats.afterChars = text.length;
    stats.afterWords = countWords(text);
    stats.afterLines = countLines(text);
    stats.totalFixes =
      stats.invisibleRemoved +
      stats.htmlRemoved +
      stats.markdownRemoved +
      stats.quotesNormalized +
      stats.linesJoined +
      stats.spacesCollapsed +
      stats.duplicatesRemoved;

    return { text: text, stats: stats };
  }

  return {
    DEFAULT_OPTIONS: DEFAULT_OPTIONS,
    PRESETS: PRESETS,
    detectHiddenCharacters: detectHiddenCharacters,
    cleanText: cleanText
  };
});
