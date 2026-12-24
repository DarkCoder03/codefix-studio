export function fixAndFormatJson(rawInput) {
  if (!rawInput || !rawInput.trim()) {
    return { ok: true, output: '', fixes: [], error: null };
  }

  let text = rawInput.trim();
  const fixes = [];

  try {
    const parsed = JSON.parse(text);
    return { ok: true, output: JSON.stringify(parsed, null, 2), fixes: ['Formatted'], error: null };
  } catch {
    // Continue to auto-repair
  }

  if (/[\u201C\u201D\u2018\u2019]/.test(text)) {
    text = text.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
    fixes.push('Fixed smart quotes');
  }

  const noComments = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
  if (noComments !== text) {
    text = noComments;
    fixes.push('Removed comments');
  }

  const withoutTrailing = text.replace(/,\s*([}\]])/g, '$1');
  if (withoutTrailing !== text) {
    text = withoutTrailing;
    fixes.push('Removed trailing commas');
  }

  const doubleQuoted = text.replace(/'([^'\\]*(\\.[^'\\]*)*)'/g, '"$1"');
  if (doubleQuoted !== text) {
    text = doubleQuoted;
    fixes.push('Converted single quotes');
  }

  const quotedKeys = text.replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$-]*)(\s*:)/g, '$1"$2"$3');
  if (quotedKeys !== text) {
    text = quotedKeys;
    fixes.push('Quoted object keys');
  }

  try {
    const parsed = JSON.parse(text);
    return { ok: true, output: JSON.stringify(parsed, null, 2), fixes, error: null };
  } catch (err) {
    return { ok: false, output: '', fixes, error: err.message };
  }
}

export function minifyJson(rawInput) {
  const res = fixAndFormatJson(rawInput);
  if (!res.ok || !res.output) return res;
  try {
    const minified = JSON.stringify(JSON.parse(res.output));
    return { ...res, output: minified, fixes: [...res.fixes, 'Minified'] };
  } catch (err) {
    return { ok: false, output: '', fixes: [], error: err.message };
  }
}