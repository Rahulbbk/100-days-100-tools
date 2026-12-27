const test = require('node:test');
const assert = require('node:assert/strict');
const {
  analyzeText,
  countXWeightedChars,
  estimateTitlePixels,
  formatDuration
} = require('./counter.js');

test('counts words, characters, sentences, and paragraphs accurately', () => {
  const sample = 'Hello world! Testing WordPulse.\n\nSecond paragraph here.';
  const res = analyzeText(sample);
  assert.equal(res.words, 7);
  assert.equal(res.charsWithSpaces, sample.length);
  assert.equal(res.charsWithoutSpaces, sample.replace(/\s+/g, '').length);
  assert.equal(res.sentences, 3);
  assert.equal(res.paragraphs, 2);
  assert.equal(res.lines, 3);
});

test('computes Shorts speaking time at 150 WPM and flags <= 60s', () => {
  const script100 = new Array(100).fill('word').join(' ');
  const res = analyzeText(script100, { speakingWpm: 150 });
  assert.equal(res.speakingSeconds, 40);
  assert.equal(res.speakingTimeFormatted, '40s');
  assert.equal(res.isShortReady, true);

  const script180 = new Array(180).fill('word').join(' ');
  const resLong = analyzeText(script180, { speakingWpm: 150 });
  assert.equal(resLong.speakingSeconds, 72);
  assert.equal(resLong.isShortReady, false);
});

test('counts X weighted characters with URLs=23 and emojis=2', () => {
  assert.equal(countXWeightedChars('Hi 🚀'), 5); // H(1) + i(1) + space(1) + rocket(2)
  assert.equal(countXWeightedChars('Check https://rigelspur.dev/tools/day-02-wordpulse/ now'), 33); // "Check "(6) + url(23) + " now"(4)
});

test('estimates Google SERP title pixels and detects hidden Unicode chars', () => {
  const px = estimateTitlePixels('WordPulse: Free Word & Character Counter');
  assert.ok(px > 200 && px < 600);

  const dirty = 'Hello\u200B world\u00A0test';
  const res = analyzeText(dirty);
  assert.equal(res.hiddenCharsCount, 2);
});

test('extracts top keywords excluding stop words and formats durations', () => {
  const res = analyzeText('Clean code helps SEO. Good SEO brings organic traffic for code tools.');
  assert.equal(res.topKeywords[0].count, 2);
  assert.equal(formatDuration(0), '0s');
  assert.equal(formatDuration(95), '1m 35s');
});

test('handles empty input gracefully', () => {
  const res = analyzeText('');
  assert.equal(res.words, 0);
  assert.equal(res.charsWithSpaces, 0);
  assert.equal(res.sentences, 0);
  assert.equal(res.readability.score, null);
  assert.deepEqual(res.topKeywords, []);
});
