export const LOOP_LANGS = ['CPP', 'JS', 'PY', 'JAVA'];

export const DEFAULT_EXT = {
  json: 'json',
  loops: 'js',
  html: 'html',
  css: 'css',
  csv: 'csv',
  yaml: 'yaml',
  sql: 'sql',
  env: 'env',
  regex: 'txt',
};

export const LOOP_EXT = {
  CPP: 'cpp',
  JS: 'js',
  PY: 'py',
  JAVA: 'java',
};

export const SAMPLES = {
  json: `{
  project: 'CodeFix',
  version: 2,
  users: [
    { id: 1, name: 'Anup', role: 'dev', active: true, },
    { id: 2, name: 'Riya', role: 'design' }
  ],
  tags: ['react', 'vite', 'tailwind',],
}`,
  loops: {
    JS: `const scores = [10, 20, 30,]
for (let i = 0; i < scores.length; i++ {
  if (scores[i] > 15) {
    console.log('High:', scores[i]
  }
}`,
    CPP: `#include <iostream>
using namespace std;
int main() {
  int arr[] = {1, 2, 3,}
  for (int i = 0; i < 3; i++ {
    cout << arr[i] << endl
  }
  return 0
}`,
    PY: `items = [1, 2, 3,]
for x in items:
print(x)
  if x > 1:
  print("gt1")`,
    JAVA: `public class Main {
  public static void main(String[] args) {
    int[] nums = {1, 2, 3,};
    for (int i = 0; i < nums.length; i++ {
      System.out.println(nums[i])
    }
  }
}`,
  },
  html: `<div class="card"><h2>CodeFix Studio</h3><p>Fast client-side formatter</div>`,
  css: `.card{background:#111827;color:#f8fafc;padding:16px;border-radius:8px;`,
  csv: `id;name;role\n1;Anup;Developer\n2;Riya, Lead;Designer;extra`,
  yaml: `app:\n  name: CodeFix\n\tport: 5173\n  features:\n    - json\n    - yaml,`,
  sql: `select id, name, email from users where active = true order by id desc;`,
  env: `APP_NAME=CodeFix Studio\nAPI_URL=https://api.example.com\nAPP_NAME=DuplicateApp\nSECRET_KEY=sk_live_99887766`,
  regex: `{"msg":"Line 1\\nLine 2","path":"D:\\\\Projects\\\\codefix"}`,
};

function dedupeFixes(fixes) {
  const seen = new Set();
  return fixes.filter((f) => {
    const key = `${f.type}:${f.line}:${f.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function checkJsonSchema(parsed) {
  const issues = [];
  const walk = (node, path = 'root') => {
    if (Array.isArray(node) && node.length > 1) {
      const objs = node.filter((x) => x && typeof x === 'object' && !Array.isArray(x));
      if (objs.length === node.length) {
        const freq = new Map();
        objs.forEach((o) => Object.keys(o).forEach((k) => freq.set(k, (freq.get(k) || 0) + 1)));
        const commonKeys = [...freq.entries()].filter(([, c]) => c > objs.length / 2).map(([k]) => k);
        objs.forEach((o, i) => {
          commonKeys.forEach((k) => {
            if (!(k in o)) issues.push({ line: 1, message: `${path}[${i}] missing common key "${k}"` });
          });
        });
      }
    } else if (node && typeof node === 'object') {
      Object.entries(node).forEach(([k, v]) => walk(v, `${path}.${k}`));
    }
  };
  walk(parsed);
  return issues.slice(0, 8);
}

export function fixJson(raw, options = {}) {
  const { stripComments = true, checkSchema = false } = options;
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };

  let text = raw.trim();
  const fixes = [];

  try {
    const parsed = JSON.parse(text);
    return {
      ok: true,
      output: JSON.stringify(parsed, null, 2),
      fixes: [],
      error: null,
      schemaIssues: checkSchema ? checkJsonSchema(parsed) : [],
    };
  } catch {
    // Repair below
  }

  if (/[\u201C\u201D\u2018\u2019]/.test(text)) {
    text = text.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
    fixes.push({ type: 'Quotes', line: 1, message: 'Normalized smart quotes' });
  }

  const lines = text.split('\n');
  let singleQuotes = 0;
  let unquotedKeys = 0;

  const repaired = lines.map((line, idx) => {
    const ln = idx + 1;
    let cur = line;
    if (stripComments && /^\s*\/\//.test(cur)) {
      fixes.push({ type: 'Comment', line: ln, message: 'Stripped line comment' });
      return '';
    }
    if (/,\s*([}\]])/.test(cur)) {
      cur = cur.replace(/,\s*([}\]])/g, '$1');
      fixes.push({ type: 'Comma', line: ln, message: 'Removed trailing comma' });
    }
    if (/'([^'\\]*(\\.[^'\\]*)*)'/.test(cur)) {
      cur = cur.replace(/'([^'\\]*(\\.[^'\\]*)*)'/g, '"$1"');
      singleQuotes += 1;
    }
    const keyFixed = cur
      .replace(/^(\s*)([a-zA-Z_$][a-zA-Z0-9_$-]*)(\s*:)/, '$1"$2"$3')
      .replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$-]*)(\s*:)/g, '$1"$2"$3');
    if (keyFixed !== cur) {
      cur = keyFixed;
      unquotedKeys += 1;
    }
    return cur;
  });

  if (singleQuotes > 0) fixes.push({ type: 'Quotes', line: 1, message: `Single -> double quotes (${singleQuotes})` });
  if (unquotedKeys > 0) fixes.push({ type: 'Quotes', line: 1, message: `Quoted keys (${unquotedKeys})` });

  text = repaired.join('\n').replace(/,\s*([}\]])/g, '$1');

  for (const [openCh, closeCh] of [['{', '}'], ['[', ']']]) {
    const o = (text.match(new RegExp(`\\${openCh}`, 'g')) || []).length;
    const c = (text.match(new RegExp(`\\${closeCh}`, 'g')) || []).length;
    if (o > c) {
      text += closeCh.repeat(o - c);
      fixes.push({ type: 'Brackets', line: repaired.length, message: `Closed ${o - c} missing ${closeCh}` });
    }
  }

  try {
    const parsed = JSON.parse(text);
    return {
      ok: true,
      output: JSON.stringify(parsed, null, 2),
      fixes: dedupeFixes(fixes),
      error: null,
      schemaIssues: checkSchema ? checkJsonSchema(parsed) : [],
    };
  } catch (err) {
    return { ok: false, output: text, fixes: dedupeFixes(fixes), error: err.message, schemaIssues: [] };
  }
}

export function fixLoops(raw, lang = 'JS') {
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };
  const fixes = [];
  const isPython = lang === 'PY';
  let indent = 0;

  const lines = raw.split('\n').map((line, i) => {
    const ln = i + 1;
    let cur = line;
    if (/,\s*([)\]}])/.test(cur)) {
      cur = cur.replace(/,\s*([)\]}])/g, '$1');
      fixes.push({ type: 'Comma', line: ln, message: 'Removed trailing comma' });
    }
    if (isPython) {
      const trimmed = cur.trim();
      if (!trimmed) return '';
      if (/^(elif|else|except|finally)\b/.test(trimmed)) indent = Math.max(0, indent - 1);
      const next = '  '.repeat(indent) + trimmed;
      if (next !== cur) fixes.push({ type: 'Indent', line: ln, message: 'Normalized indentation' });
      if (trimmed.endsWith(':')) indent += 1;
      return next;
    }
    if (/\b(for|while|if)\s*\([^()]*\{\s*$/.test(cur.trim())) {
      cur = cur.replace(/\{\s*$/, '){');
      fixes.push({ type: 'Brackets', line: ln, message: 'Closed missing )' });
    }
    const trimmed = cur.trim();
    if (
      trimmed &&
      !trimmed.endsWith('{') &&
      !trimmed.endsWith('}') &&
      !trimmed.endsWith(';') &&
      !trimmed.endsWith(',') &&
      !trimmed.startsWith('#') &&
      !trimmed.startsWith('//') &&
      !/^(public|private|protected|class|interface|for|while|if|else)\b/.test(trimmed) &&
      (/\b(return|break|continue|cout|System\.out|console\.)/.test(trimmed) ||
        /\b(int|long|double|float|String|const|let|var)\s+[a-zA-Z_]/.test(trimmed))
    ) {
      cur = `${cur};`;
      fixes.push({ type: 'Semicolon', line: ln, message: 'Added missing ;' });
    }
    return cur;
  });

  let joined = lines.join('\n');
  if (!isPython) {
    const o = (joined.match(/\{/g) || []).length;
    const c = (joined.match(/\}/g) || []).length;
    if (o > c) {
      joined += `\n${'}'.repeat(o - c)}`;
      fixes.push({ type: 'Brackets', line: lines.length, message: `Closed ${o - c} missing }` });
    }
  }
  return { ok: true, output: joined, fixes: dedupeFixes(fixes), error: null, schemaIssues: [] };
}

export function fixHtml(raw) {
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };
  const fixes = [];
  let text = raw.replace(/>\s*</g, '>\n<');
  if (text !== raw) fixes.push({ type: 'Format', line: 1, message: 'Split adjacent tags' });
  if (/<h2>/i.test(text) && /<\/h3>/i.test(text)) {
    text = text.replace(/<\/h3>/gi, '</h2>');
    fixes.push({ type: 'Tag', line: 1, message: 'Matched <h2> closing tag' });
  }
  let indent = 0;
  const lines = text.split('\n').map((r) => {
    const line = r.trim();
    if (/^<\//.test(line)) indent = Math.max(0, indent - 1);
    const out = `${'  '.repeat(indent)}${line}`;
    if (/^<([a-z0-9]+)[^>]*[^/]>$/i.test(line) && !/^<(img|br|hr|input|meta|link)/i.test(line) && !line.includes('</')) {
      indent += 1;
    }
    return out;
  });
  return { ok: true, output: lines.join('\n'), fixes: dedupeFixes(fixes), error: null, schemaIssues: [] };
}

export function fixCss(raw) {
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };
  const fixes = [];
  let text = raw.trim();
  const o = (text.match(/\{/g) || []).length;
  const c = (text.match(/\}/g) || []).length;
  if (o > c) {
    text += '}'.repeat(o - c);
    fixes.push({ type: 'Brackets', line: 1, message: `Closed ${o - c} missing }` });
  }
  text = text
    .replace(/\s*{\s*/g, ' {\n  ')
    .replace(/;\s*/g, ';\n  ')
    .replace(/\s*}\s*/g, '\n}\n')
    .replace(/\n\s*\n/g, '\n')
    .replace(/  }/g, '}')
    .trim();
  return { ok: true, output: text, fixes: dedupeFixes(fixes), error: null, schemaIssues: [] };
}

function detectDelimiter(raw) {
  const sample = raw.split('\n').slice(0, 5).join('\n');
  const counts = [
    { d: ',', n: (sample.match(/,/g) || []).length },
    { d: ';', n: (sample.match(/;/g) || []).length },
    { d: '\t', n: (sample.match(/\t/g) || []).length },
  ].sort((a, b) => b.n - a.n);
  return counts[0].n > 0 ? counts[0].d : ',';
}

export function parseCsvRows(raw) {
  const delim = detectDelimiter(raw);
  const rows = [];
  let row = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (ch === '"' && inQuotes && next === '"') {
      cur += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delim && !inQuotes) {
      row.push(cur.trim());
      cur = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(cur.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cur = '';
    } else {
      cur += ch;
    }
  }
  row.push(cur.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return { delim, rows };
}

export function fixCsv(raw) {
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };
  const fixes = [];
  const { delim, rows } = parseCsvRows(raw);
  if (delim !== ',') fixes.push({ type: 'Delimiter', line: 1, message: `Normalized "${delim === '\t' ? 'TAB' : delim}" -> ","` });

  const expectedCols = rows[0]?.length || 0;
  const formatted = rows.map((cells, idx) => {
    const ln = idx + 1;
    if (cells.length !== expectedCols) {
      fixes.push({ type: 'Columns', line: ln, message: `Row has ${cells.length} cols (expected ${expectedCols})` });
    }
    const padded = [...cells];
    while (padded.length < expectedCols) padded.push('');
    return padded
      .map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c))
      .join(',');
  });

  return { ok: true, output: formatted.join('\n'), fixes: dedupeFixes(fixes), error: null, schemaIssues: [] };
}

export function csvToJson(raw) {
  const { rows } = parseCsvRows(raw);
  if (rows.length < 2) return '[]';
  const headers = rows[0];
  const data = rows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h || `col_${i + 1}`] = r[i] ?? '';
    });
    return obj;
  });
  return JSON.stringify(data, null, 2);
}

export function fixYaml(raw) {
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };
  const fixes = [];
  const lines = raw.split('\n').map((line, i) => {
    const ln = i + 1;
    let cur = line;
    if (/\t/.test(cur)) {
      cur = cur.replace(/\t/g, '  ');
      fixes.push({ type: 'Indent', line: ln, message: 'Replaced tab with 2 spaces' });
    }
    if (/,\s*$/.test(cur)) {
      cur = cur.replace(/,\s*$/, '');
      fixes.push({ type: 'Comma', line: ln, message: 'Removed trailing comma' });
    }
    return cur;
  });
  return { ok: true, output: lines.join('\n'), fixes: dedupeFixes(fixes), error: null, schemaIssues: [] };
}

export function fixSql(raw) {
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };
  const fixes = [];
  const kw = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ORDER BY', 'GROUP BY', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'JOIN', 'LEFT JOIN', 'LIMIT'];
  let text = raw.trim().replace(/\s+/g, ' ');
  kw.forEach((k) => {
    const re = new RegExp(`\\b${k.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    if (re.test(text)) {
      text = text.replace(re, k);
    }
  });
  fixes.push({ type: 'Format', line: 1, message: 'Normalized SQL keywords & spacing' });
  text = text
    .replace(/\s+(FROM|WHERE|GROUP BY|ORDER BY|LIMIT)\b/g, '\n$1')
    .replace(/,\s*([)])/g, '$1');
  if (!text.endsWith(';')) {
    text += ';';
    fixes.push({ type: 'Semicolon', line: 1, message: 'Appended ;' });
  }
  return { ok: true, output: text, fixes: dedupeFixes(fixes), error: null, schemaIssues: [] };
}

export function fixEnv(raw, maskSecrets = false) {
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };
  const fixes = [];
  const seen = new Set();

  const lines = raw.split('\n').map((line, i) => {
    const ln = i + 1;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return trimmed;
    const eq = trimmed.indexOf('=');
    if (eq === -1) return trimmed;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();

    if (seen.has(key)) {
      fixes.push({ type: 'Duplicate', line: ln, message: `Duplicate key "${key}"` });
    }
    seen.add(key);

    if (/\s/.test(val) && !/^["'].*["']$/.test(val)) {
      val = `"${val.replace(/"/g, '\\"')}"`;
      fixes.push({ type: 'Quotes', line: ln, message: `Quoted value for ${key}` });
    }
    if (maskSecrets && /(SECRET|TOKEN|KEY|PASS|PWD)/i.test(key)) {
      val = '"********"';
    }
    return `${key}=${val}`;
  });
  return { ok: true, output: lines.join('\n'), fixes: dedupeFixes(fixes), error: null, schemaIssues: [] };
}

export function fixRegexEscape(raw) {
  if (!raw || !raw.trim()) return { ok: true, output: '', fixes: [], error: null, schemaIssues: [] };
  const fixes = [];
  const trimmed = raw.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed === 'string') {
      fixes.push({ type: 'Unescape', line: 1, message: 'Unescaped JSON string' });
      return { ok: true, output: parsed, fixes, error: null, schemaIssues: [] };
    }
    return { ok: true, output: JSON.stringify(parsed, null, 2), fixes, error: null, schemaIssues: [] };
  } catch {
    fixes.push({ type: 'Escape', line: 1, message: 'Escaped for JSON/string literal' });
    return { ok: true, output: JSON.stringify(trimmed), fixes, error: null, schemaIssues: [] };
  }
}

export function runAutoFix(mode, raw, options = {}) {
  switch (mode) {
    case 'json':
      return fixJson(raw, options);
    case 'loops':
      return fixLoops(raw, options.loopLang || 'JS');
    case 'html':
      return fixHtml(raw);
    case 'css':
      return fixCss(raw);
    case 'csv':
      return fixCsv(raw);
    case 'yaml':
      return fixYaml(raw);
    case 'sql':
      return fixSql(raw);
    case 'env':
      return fixEnv(raw, options.maskSecrets);
    case 'regex':
      return fixRegexEscape(raw);
    default:
      return fixJson(raw, options);
  }
}

export function tokenizeLine(line, mode) {
  if (!line) return [{ text: ' ', kind: 'plain' }];
  const tokens = [];
  let rest = line;

  const patterns =
    mode === 'json'
      ? [
          { regex: /^("(?:\\.|[^"\\])*")(\s*:)/, fn: (m) => [{ text: m[1], kind: 'key' }, { text: m[2], kind: 'plain' }] },
          { regex: /^("(?:\\.|[^"\\])*")/, fn: (m) => [{ text: m[1], kind: 'string' }] },
          { regex: /^\b(true|false|null)\b/, fn: (m) => [{ text: m[1], kind: 'keyword' }] },
          { regex: /^-?\d+(?:\.\d+)?/, fn: (m) => [{ text: m[0], kind: 'number' }] },
          { regex: /^[{}\[\],:]/, fn: (m) => [{ text: m[0], kind: 'bracket' }] },
        ]
      : [
          { regex: /^(?:\/\/|#|--).*$/, fn: (m) => [{ text: m[0], kind: 'comment' }] },
          { regex: /^("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/, fn: (m) => [{ text: m[0], kind: 'string' }] },
          {
            regex: /^\b(SELECT|FROM|WHERE|AND|OR|ORDER BY|GROUP BY|LIMIT|const|let|var|for|while|if|else|return|def|class|int|true|false|null)\b/i,
            fn: (m) => [{ text: m[0], kind: 'keyword' }],
          },
          { regex: /^\b\d+(?:\.\d+)?\b/, fn: (m) => [{ text: m[0], kind: 'number' }] },
          { regex: /^[{}\[\]()]/, fn: (m) => [{ text: m[0], kind: 'bracket' }] },
        ];

  while (rest.length > 0) {
    let matched = false;
    for (const p of patterns) {
      const m = rest.match(p.regex);
      if (m) {
        tokens.push(...p.fn(m));
        rest = rest.slice(m[0].length);
        matched = true;
        break;
      }
    }
    if (!matched) {
      tokens.push({ text: rest[0], kind: 'plain' });
      rest = rest.slice(1);
    }
  }
  return tokens;
}