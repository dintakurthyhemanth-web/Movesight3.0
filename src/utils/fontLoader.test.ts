import test from 'node:test';
import assert from 'node:assert/strict';
import { getLanguageDirection, getScriptFontConfig } from './fontLoader.ts';

test('getScriptFontConfig keeps English on base Latin font with no extra script stylesheet', () => {
  const spec = getScriptFontConfig('en-IN');
  assert.equal(spec.scriptKey, 'latin');
  assert.equal(spec.googleFontsHref, null);
  assert.equal(spec.dir, 'ltr');
});

test('getScriptFontConfig resolves regional scripts dynamically on selection', () => {
  const te = getScriptFontConfig('te-IN');
  assert.equal(te.scriptKey, 'telugu');
  assert.ok(te.googleFontsHref?.includes('Noto+Sans+Telugu'));
  assert.ok(te.googleFontsHref?.includes('Noto+Serif+Telugu'));

  const hi = getScriptFontConfig('hi-IN');
  assert.equal(hi.scriptKey, 'devanagari');
  assert.ok(hi.googleFontsHref?.includes('Noto+Sans+Devanagari'));

  const ur = getScriptFontConfig('ur-IN');
  assert.equal(ur.scriptKey, 'arabic');
  assert.equal(getLanguageDirection('ur-IN'), 'rtl');
  assert.equal(getLanguageDirection('te-IN'), 'ltr');
});
