const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanText, detectHiddenCharacters, PRESETS } = require('./cleaner.js');

test('removes invisible Unicode characters and counts them accurately', () => {
  const dirty = 'Hello\u200B world\u00A0from\uFEFF Clean\u00ADPaste\u200D!';
  const res = cleanText(dirty, PRESETS.invisible.options);
  assert.equal(res.text, 'Hello world from CleanPaste!');
  assert.equal(res.stats.invisibleRemoved, 5);
  assert.equal(res.stats.hiddenCharactersFound.length, 5);
});

test('strips ChatGPT markdown, AI citations, and smart quotes without breaking snake_case', () => {
  const dirty =
    '### Summary\n\n**CleanPaste** cleans “smart quotes” and `snake_case_name` easily【12†source】.\n\n- First item\n- Second item with *emphasis*\n> Quote line';
  const res = cleanText(dirty, PRESETS.ai.options);
  assert.equal(
    res.text,
    'Summary\n\nCleanPaste cleans "smart quotes" and snake_case_name easily.\n\nFirst item\nSecond item with emphasis\nQuote line'
  );
  assert.ok(res.stats.markdownRemoved >= 5);
  assert.equal(res.stats.quotesNormalized, 2);
});

test('fixes broken PDF line wraps while preserving paragraph breaks and hyphenated splits', () => {
  const dirty =
    'This sentence was bro-\nken across two lines in a PDF.\n\nSecond para-\ngraph stays separate.';
  const res = cleanText(dirty, PRESETS.pdf.options);
  assert.equal(
    res.text,
    'This sentence was broken across two lines in a PDF.\n\nSecond paragraph stays separate.'
  );
  assert.equal(res.stats.linesJoined, 2);
});

test('strips HTML safely and preserves math inequalities like x < y', () => {
  const dirty =
    '<div class="card"><h1>Title</h1><p>Check if 5 &lt; 10 &amp; x < y.</p><script>alert(1)</script></div>';
  const res = cleanText(dirty, PRESETS.plain.options);
  assert.equal(res.text, 'Title\nCheck if 5 < 10 & x < y.');
});

test('deduplicates and optionally sorts list items', () => {
  const dirty = '  banana  \napple\n\nbanana\ncherry\napple  ';
  const listOpts = Object.assign({}, PRESETS.list.options, { sortLines: true });
  const res = cleanText(dirty, listOpts);
  assert.equal(res.text, 'apple\nbanana\ncherry');
  assert.equal(res.stats.duplicatesRemoved, 2);
});

test('handles empty input gracefully', () => {
  const res = cleanText('', PRESETS.ai.options);
  assert.equal(res.text, '');
  assert.equal(res.stats.totalFixes, 0);
  assert.deepEqual(detectHiddenCharacters(''), []);
});
