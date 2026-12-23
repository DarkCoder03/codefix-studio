export function fixAndFormatJson(rawInput) {
  if (!rawInput || !rawInput.trim()) {
    return { ok: true, output: '', fixes: [], error: null };
  }

  let text = rawInput.trim();
  const fixes = [];

  // 1. Direct parse check
  try {
    const parsed = JSON.parse(text);
    return { ok: true, output: JSON.stringify(parsed, null, 2), fixes: ['Valid JSON formatted'], error: null };
  } catch {
    // Continue to auto-fix
  }

  // 2. Replace smart quotes with straight quotes
  if (/[\u201C\u201D\u2018\u2019]/.test(text)) {
    text = text.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
    fixes.push('Smart quotes fixed');
  }

  // 3. Remove trailing commas before } or ]
  const withoutTrailing = text.replace(/,\s*([}\]])/g, '');
  if (withoutTrailing !== text) {
    text = withoutTrailing;
    fixes.push('Trailing commas removed');
  }

  // 4. Replace single-quoted keys/values with double quotes
  const doubleQuoted = text.replace(/'([^'\\]*(\\.[^'\\]*)*)'/g, '""');
  if (doubleQuoted !== text) {
    text = doubleQuoted;
    fixes.push('Single quotes converted to double quotes');
  }

  // 5. Quote unquoted object keys
  const quotedKeys = text.replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)(\s*:)/g, '""');
  if (quotedKeys !== text) {
    text = quotedKeys;
    fixes.push('Unquoted keys wrapped in double quotes');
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
