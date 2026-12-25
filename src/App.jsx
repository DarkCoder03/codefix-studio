import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Braces,
  Repeat,
  Code2,
  Palette,
  Table,
  FileCode2,
  FileText,
  Database,
  KeyRound,
  Regex,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Trash2,
  Sparkles,
  Minimize2,
  Copy,
  Download,
  Upload,
  Check,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  ArrowLeftRight,
  FolderUp,
} from 'lucide-react';
import {
  DEFAULT_EXT,
  LOOP_EXT,
  LOOP_LANGS,
  SAMPLES,
  csvToJson,
  runAutoFix,
  tokenizeLine,
} from './utils/fixEngine';

const RAIL_ITEMS = [
  { id: 'json', label: 'JSON', icon: Braces },
  { id: 'loops', label: 'Loops & Logic', icon: Repeat },
  { id: 'html', label: 'HTML', icon: Code2 },
  { id: 'css', label: 'CSS', icon: Palette },
  { id: 'csv', label: 'CSV', icon: Table },
  { id: 'yaml', label: 'YAML', icon: FileCode2 },
  { id: 'sql', label: 'SQL', icon: Database },
  { id: 'env', label: '.ENV', icon: KeyRound },
  { id: 'regex', label: 'Regex / Escape', icon: Regex },
];

const ALL_EXTS = ['json', 'cpp', 'js', 'py', 'java', 'html', 'css', 'csv', 'yaml', 'sql', 'env', 'txt'];

const EXT_TO_MODE = {
  json: 'json',
  js: 'loops',
  jsx: 'loops',
  ts: 'loops',
  tsx: 'loops',
  cpp: 'loops',
  cc: 'loops',
  py: 'loops',
  java: 'loops',
  html: 'html',
  htm: 'html',
  css: 'css',
  csv: 'csv',
  yaml: 'yaml',
  yml: 'yaml',
  sql: 'sql',
  env: 'env',
};

const TOKEN_VAR = {
  key: 'var(--tok-key)',
  string: 'var(--tok-string)',
  keyword: 'var(--tok-keyword)',
  number: 'var(--tok-number)',
  bracket: 'var(--tok-bracket)',
  comment: 'var(--tok-comment)',
  plain: 'var(--text-primary)',
};

function getSavedTheme() {
  try {
    return localStorage.getItem('codefix-theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [theme, setTheme] = useState(getSavedTheme);
  const [railExpanded, setRailExpanded] = useState(true);
  const [mode, setMode] = useState('json');
  const [loopLang, setLoopLang] = useState('JS');
  const [extOverride, setExtOverride] = useState('');
  const [autoFixOnPaste, setAutoFixOnPaste] = useState(true);
  const [checkSchema, setCheckSchema] = useState(false);
  const [maskSecrets, setMaskSecrets] = useState(false);
  const [viewMode, setViewMode] = useState('split');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [isDragging, setIsDragging] = useState(false);
  const [sourceFileName, setSourceFileName] = useState('');

  const [input, setInput] = useState(SAMPLES.json);
  const [output, setOutput] = useState('');
  const [fixes, setFixes] = useState([]);
  const [schemaIssues, setSchemaIssues] = useState([]);
  const [error, setError] = useState(null);
  const [pulseLine, setPulseLine] = useState(null);
  const [toast, setToast] = useState('');

  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const toastTimerRef = useRef(null);
  const activeExt = extOverride || (mode === 'loops' ? LOOP_EXT[loopLang] : DEFAULT_EXT[mode] || 'txt');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('codefix-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const notify = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 1800);
  };

  const runFix = (targetMode = mode, text = input, opts = {}) => {
    try {
      const res = runAutoFix(targetMode, text, {
        loopLang,
        checkSchema,
        maskSecrets,
        stripComments: true,
        ...opts,
      });
      setOutput(res.output || '');
      setFixes(res.fixes || []);
      setSchemaIssues(res.schemaIssues || []);
      setError(res.error || null);
      if (res.fixes?.length > 0 && !res.error) notify(`Fixed ${res.fixes.length} issue(s)`);
    } catch (e) {
      setError(e?.message || 'Fixer error');
    }
  };

  useEffect(() => {
    runFix('json', SAMPLES.json);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileImport = async (file) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      notify('File limit is 1 MB');
      return;
    }
    const text = await file.text();
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const nextMode = EXT_TO_MODE[ext] || mode;
    const nextLang =
      ext === 'cpp' || ext === 'cc'
        ? 'CPP'
        : ext === 'py'
        ? 'PY'
        : ext === 'java'
        ? 'JAVA'
        : ext === 'js' || ext === 'jsx'
        ? 'JS'
        : loopLang;

    setSourceFileName(file.name.replace(/\.[^.]+$/, '') || 'codefix');
    setMode(nextMode);
    if (nextMode === 'loops') setLoopLang(nextLang);
    setExtOverride(ALL_EXTS.includes(ext) ? ext : '');
    setInput(text);
    runFix(nextMode, text, { loopLang: nextLang });
    notify(`Imported ${file.name}`);
  };

  const handlePaste = (e) => {
    if (!autoFixOnPaste) return;
    const pasted = e.clipboardData?.getData('text');
    if (typeof pasted === 'string' && pasted.length > 0) {
      e.preventDefault();
      setSourceFileName('');
      setInput(pasted);
      runFix(mode, pasted);
      return;
    }
    requestAnimationFrame(() => {
      const val = inputRef.current?.value ?? '';
      if (val) runFix(mode, val);
    });
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setExtOverride('');
    setSourceFileName('');
    setTypeFilter('ALL');
    const sample = nextMode === 'loops' ? SAMPLES.loops[loopLang] : SAMPLES[nextMode] || '';
    setInput(sample);
    runFix(nextMode, sample);
  };

  const switchLoopLang = (lang) => {
    setLoopLang(lang);
    setExtOverride('');
    const sample = SAMPLES.loops[lang] || '';
    setInput(sample);
    runFix('loops', sample, { loopLang: lang });
  };

  const handleCsvToJson = () => {
    setOutput(csvToJson(input));
    setExtOverride('json');
    notify('CSV -> JSON');
  };

  const handleJsonToYaml = () => {
    try {
      const parsed = JSON.parse(output || input);
      const toYaml = (val, indent = 0) => {
        const pad = '  '.repeat(indent);
        if (Array.isArray(val)) {
          return val
            .map((item) =>
              typeof item === 'object' && item !== null
                ? `${pad}-\n${toYaml(item, indent + 1)}`
                : `${pad}- ${String(item)}`
            )
            .join('\n');
        }
        if (val && typeof val === 'object') {
          return Object.entries(val)
            .map(([k, v]) =>
              v && typeof v === 'object' ? `${pad}${k}:\n${toYaml(v, indent + 1)}` : `${pad}${k}: ${String(v)}`
            )
            .join('\n');
        }
        return `${pad}${String(val)}`;
      };
      setOutput(toYaml(parsed));
      setExtOverride('yaml');
      notify('JSON -> YAML');
    } catch {
      notify('Invalid JSON');
    }
  };

  const handleMinify = () => {
    if (mode === 'json') {
      try {
        setOutput(JSON.stringify(JSON.parse(output || input)));
        notify('Minified');
      } catch {
        notify('Fix JSON first');
      }
      return;
    }
    setOutput((output || '').replace(/\s+/g, ' ').trim());
    notify('Minified');
  };

  const handleCopy = async (withReport = false) => {
    if (!output) return;
    const prefix = withReport
      ? `# CodeFix Report (${fixes.length} fixes)\n${fixes.map((f) => `# L${f.line} [${f.type}]: ${f.message}`).join('\n')}\n\n`
      : '';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(prefix + output);
        notify(withReport ? 'Copied w/ report' : 'Copied');
      } else {
        throw new Error('Clipboard unavailable');
      }
    } catch {
      notify('Clipboard blocked');
    }
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sourceFileName || 'codefix'}-fixed.${activeExt}`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${sourceFileName || 'codefix'}-fixed.${activeExt}`);
  };

  const jumpAndPulse = (line) => {
    setPulseLine(null);
    requestAnimationFrame(() => setPulseLine(line));
    setTimeout(() => setPulseLine(null), 1300);
    if (!inputRef.current) return;
    const lines = input.split('\n');
    const start = lines.slice(0, Math.max(0, line - 1)).reduce((acc, l) => acc + l.length + 1, 0);
    inputRef.current.focus();
    inputRef.current.setSelectionRange(start, start + (lines[line - 1]?.length || 0));
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runFix(mode, input);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopy(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const fixTypes = useMemo(() => ['ALL', ...new Set(fixes.map((f) => f.type))], [fixes]);
  const visibleFixes = useMemo(
    () => (typeFilter === 'ALL' ? fixes : fixes.filter((f) => f.type === typeFilter)),
    [fixes, typeFilter]
  );
  const fixLineSet = useMemo(() => new Set(fixes.map((f) => f.line)), [fixes]);
  const inputLines = input.split('\n');
  const outputLines = output.split('\n');

  const diffRows = useMemo(() => {
    const total = Math.max(inputLines.length, outputLines.length);
    return Array.from({ length: total }, (_, i) => {
      const left = inputLines[i] ?? '';
      const right = outputLines[i] ?? '';
      return { line: i + 1, left, right, changed: left !== right };
    });
  }, [inputLines, outputLines]);

  const summaryText = useMemo(() => {
    if (!fixes.length) return '0 fixed';
    const counts = fixes.reduce((acc, f) => ({ ...acc, [f.type]: (acc[f.type] || 0) + 1 }), {});
    return `${fixes.length} fixed · ${Object.entries(counts)
      .map(([k, v]) => `${v} ${k.toLowerCase()}`)
      .join(', ')}`;
  }, [fixes]);

  return (
    <div
      data-theme={theme}
      className="h-screen flex overflow-hidden select-none sm:select-auto"
      style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}
    >
      {/* Expanded-by-default Left Sidebar */}
      <aside
        className={`${railExpanded ? 'w-52' : 'w-14'} shrink-0 flex flex-col transition-all duration-150`}
        style={{ background: 'var(--bg-sidebar)', borderRight: '1px solid var(--border-subtle)' }}
      >
        <div
          className="h-11 px-3 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          {railExpanded && (
            <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Workbench
            </span>
          )}
          <button
            type="button"
            onClick={() => setRailExpanded((v) => !v)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-md cursor-pointer"
            style={{ color: 'var(--text-muted)', background: 'var(--bg-elevated)' }}
          >
            {railExpanded ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
          </button>
        </div>

        <nav className="flex-1 p-1.5 space-y-0.5 overflow-y-auto">
          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchMode(item.id)}
                className="relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium cursor-pointer"
                style={{
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent-hover)' : 'var(--text-muted)',
                }}
              >
                {active && (
                  <span
                    className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r"
                    style={{ background: 'var(--accent)' }}
                  />
                )}
                <Icon className="w-4 h-4 shrink-0" />
                {railExpanded && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-2 space-y-1.5" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                const s = mode === 'loops' ? SAMPLES.loops[loopLang] : SAMPLES[mode] || '';
                setSourceFileName('');
                setInput(s);
                runFix(mode, s);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs cursor-pointer"
              style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              {railExpanded && <span>Sample</span>}
            </button>
            <button
              type="button"
              onClick={() => {
                setInput('');
                setOutput('');
                setFixes([]);
                setSchemaIssues([]);
                setError(null);
                setSourceFileName('');
              }}
              className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md text-xs cursor-pointer"
              style={{ background: 'var(--diff-del-bg)', color: 'var(--diff-del-text)' }}
              title="Clear"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              {railExpanded && <span>Clear</span>}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle theme"
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            {railExpanded && <span className="font-medium">{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>}
            <span
              className="relative inline-flex h-5 w-9 items-center rounded-full"
              style={{ background: theme === 'dark' ? 'var(--accent)' : 'var(--border-strong)' }}
            >
              <span
                className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-slate-900 transition-transform ${
                  theme === 'dark' ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              >
                {theme === 'dark' ? <Moon className="w-2.5 h-2.5" /> : <Sun className="w-2.5 h-2.5" />}
              </span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="h-12 px-3.5 flex items-center justify-between gap-2"
          style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-sm tracking-tight mr-1">CodeFix</span>
            <button
              type="button"
              onClick={() => runFix(mode, input)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-white cursor-pointer"
              style={{ background: 'var(--accent)' }}
            >
              <Sparkles className="w-3.5 h-3.5" /> Fix &amp; Format
            </button>
            <button
              type="button"
              onClick={handleMinify}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs cursor-pointer"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
            >
              <Minimize2 className="w-3.5 h-3.5" /> Minify
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.js,.jsx,.ts,.tsx,.cpp,.cc,.py,.java,.html,.htm,.css,.csv,.yaml,.yml,.sql,.env,.txt"
              className="hidden"
              onChange={(e) => {
                handleFileImport(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
            >
              <Upload className="w-3.5 h-3.5" /> Import File
            </button>

            <div
              className="hidden md:flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-code"
              style={{ background: 'var(--bg-app)', border: '1px solid var(--border-subtle)', color: 'var(--accent-hover)' }}
            >
              <span>.{activeExt}</span>
              <select
                value={extOverride}
                onChange={(e) => setExtOverride(e.target.value)}
                aria-label="Download extension"
                className="bg-transparent focus:outline-none cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <option value="">auto</option>
                {ALL_EXTS.map((ext) => (
                  <option key={ext} value={ext}>
                    .{ext}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label
              className="hidden lg:inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] cursor-pointer"
              style={{ background: 'var(--bg-app)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}
            >
              <input
                type="checkbox"
                checked={autoFixOnPaste}
                onChange={(e) => setAutoFixOnPaste(e.target.checked)}
                style={{ accentColor: 'var(--accent)' }}
              />
              Auto-fix
            </label>
            {mode === 'json' && (
              <label
                className="hidden xl:inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] cursor-pointer"
                style={{ background: 'var(--bg-app)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}
              >
                <input
                  type="checkbox"
                  checked={checkSchema}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setCheckSchema(next);
                    runFix('json', input, { checkSchema: next });
                  }}
                  style={{ accentColor: 'var(--accent)' }}
                />
                Schema
              </label>
            )}
            <div
              className="flex items-center p-0.5 rounded-md text-[11px]"
              style={{ background: 'var(--bg-app)', border: '1px solid var(--border-subtle)' }}
            >
              {['split', 'diff'].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setViewMode(v)}
                  className="px-2 py-1 rounded cursor-pointer capitalize"
                  style={{
                    background: viewMode === v ? 'var(--accent-soft)' : 'transparent',
                    color: viewMode === v ? 'var(--accent-hover)' : 'var(--text-muted)',
                  }}
                >
                  {v === 'split' ? 'Split' : 'Diff'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleCopy(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs cursor-pointer"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer"
              style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)', color: 'var(--accent-hover)' }}
            >
              <Download className="w-3.5 h-3.5" />
              {sourceFileName ? `${sourceFileName}-fixed.${activeExt}` : `Download .${activeExt}`}
            </button>
          </div>
        </header>

        {(mode === 'loops' || mode === 'csv' || mode === 'json' || mode === 'env') && (
          <div
            className="h-9 px-3.5 flex items-center justify-between gap-2 text-xs"
            style={{ background: 'var(--bg-sidebar)', borderBottom: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1.5">
              {mode === 'loops' &&
                LOOP_LANGS.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => switchLoopLang(lang)}
                    className="px-2.5 py-1 rounded text-[11px] font-code cursor-pointer"
                    style={{
                      background: loopLang === lang ? 'var(--accent-soft)' : 'transparent',
                      color: loopLang === lang ? 'var(--accent-hover)' : 'var(--text-muted)',
                      border: `1px solid ${loopLang === lang ? 'var(--accent)' : 'transparent'}`,
                    }}
                  >
                    {lang}
                  </button>
                ))}
              {mode === 'csv' && (
                <button
                  type="button"
                  onClick={handleCsvToJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] cursor-pointer"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-hover)' }}
                >
                  <ArrowLeftRight className="w-3 h-3" /> CSV -&gt; JSON
                </button>
              )}
              {mode === 'json' && (
                <button
                  type="button"
                  onClick={handleJsonToYaml}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] cursor-pointer"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-hover)' }}
                >
                  <ArrowLeftRight className="w-3 h-3" /> JSON -&gt; YAML
                </button>
              )}
              {mode === 'env' && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !maskSecrets;
                    setMaskSecrets(next);
                    runFix('env', input, { maskSecrets: next });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] cursor-pointer"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
                >
                  {maskSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {maskSecrets ? 'Secrets Masked' : 'Mask Secrets'}
                </button>
              )}
            </div>
            <span className="text-[11px] font-code" style={{ color: 'var(--text-muted)' }}>
              {sourceFileName ? `${sourceFileName}.${activeExt} · ` : ''}
              {inputLines.length}L · {input.length}C
            </span>
          </div>
        )}

        {viewMode === 'split' ? (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 min-h-0">
            <section
              className="relative flex flex-col min-h-0"
              style={{ borderRight: '1px solid var(--border-subtle)' }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isDragging) setIsDragging(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFileImport(e.dataTransfer.files?.[0]);
              }}
            >
              {isDragging && (
                <div
                  className="absolute inset-2 z-20 rounded-xl flex flex-col items-center justify-center gap-2 pointer-events-none"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '2px dashed var(--accent)',
                    color: 'var(--accent-hover)',
                  }}
                >
                  <FolderUp className="w-6 h-6" />
                  <span className="text-xs font-medium">Drop a small code/data file to auto-fix</span>
                </div>
              )}

              <div
                className="h-8 px-3 flex items-center justify-between text-[11px] font-code"
                style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}
              >
                <span>INPUT · {mode.toUpperCase()}</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="hover:underline cursor-pointer"
                  style={{ color: 'var(--accent-hover)' }}
                >
                  Drop or import file
                </button>
              </div>
              <div className="flex-1 flex overflow-auto font-code text-[13px] leading-6">
                <div
                  className="py-3 px-2 text-right select-none"
                  style={{ color: 'var(--text-muted)', borderRight: '1px solid var(--border-subtle)' }}
                >
                  {inputLines.map((_, i) => {
                    const ln = i + 1;
                    return (
                      <div
                        key={ln}
                        className={`px-1.5 rounded ${pulseLine === ln ? 'pulse-line' : ''}`}
                        style={{
                          color: fixLineSet.has(ln) ? 'var(--diff-del-text)' : 'var(--text-muted)',
                          background: fixLineSet.has(ln) ? 'var(--diff-del-bg)' : 'transparent',
                        }}
                      >
                        {ln}
                      </div>
                    );
                  })}
                </div>
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onPaste={handlePaste}
                  spellCheck={false}
                  aria-label="Code input editor"
                  className="flex-1 p-3 bg-transparent focus:outline-none resize-none whitespace-pre"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
            </section>

            <section className="flex flex-col min-h-0" style={{ background: 'var(--bg-surface)' }}>
              <div
                className="h-8 px-3 flex items-center justify-between text-[11px] font-code"
                style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--diff-add-text)' }}
              >
                <span>OUTPUT · .{activeExt}</span>
                <span>{outputLines.length} lines</span>
              </div>
              <div className="flex-1 overflow-auto font-code text-[13px] leading-6 py-3">
                {outputLines.map((line, i) => {
                  const ln = i + 1;
                  const changed = (inputLines[i] ?? '') !== line;
                  const tokens = tokenizeLine(line, mode);
                  return (
                    <div
                      key={ln}
                      className={`flex px-3 ${pulseLine === ln ? 'pulse-line' : ''}`}
                      style={{
                        background: changed ? 'var(--diff-add-bg)' : 'transparent',
                        borderLeft: changed ? '2px solid var(--diff-add-text)' : '2px solid transparent',
                      }}
                    >
                      <span className="w-8 shrink-0 select-none text-right pr-3" style={{ color: 'var(--text-muted)' }}>
                        {ln}
                      </span>
                      <span className="whitespace-pre">
                        {tokens.map((tok, ti) => (
                          <span key={ti} style={{ color: TOKEN_VAR[tok.kind] || 'var(--text-primary)' }}>
                            {tok.text}
                          </span>
                        ))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          <div className="flex-1 overflow-auto font-code text-xs leading-6">
            {diffRows.map((row) => (
              <div
                key={row.line}
                className={`grid grid-cols-[48px_1fr_1fr] ${pulseLine === row.line ? 'pulse-line' : ''}`}
                style={{ borderBottom: '1px solid var(--border-subtle)' }}
              >
                <div
                  className="px-2 py-0.5 text-right"
                  style={{ color: 'var(--text-muted)', borderRight: '1px solid var(--border-subtle)' }}
                >
                  {row.line}
                </div>
                <div
                  className={`px-3 py-0.5 whitespace-pre overflow-x-auto ${row.changed ? 'line-through' : ''}`}
                  style={{
                    background: row.changed ? 'var(--diff-del-bg)' : 'transparent',
                    color: row.changed ? 'var(--diff-del-text)' : 'var(--text-muted)',
                  }}
                >
                  {row.left}
                </div>
                <div
                  className="px-3 py-0.5 whitespace-pre overflow-x-auto"
                  style={{
                    background: row.changed ? 'var(--diff-add-bg)' : 'transparent',
                    color: row.changed ? 'var(--diff-add-text)' : 'var(--text-primary)',
                  }}
                >
                  {row.right}
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ background: 'var(--bg-sidebar)', borderTop: '1px solid var(--border-subtle)' }}>
          <div className="h-9 px-3.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen((o) => !o)}
                className="inline-flex items-center gap-1 font-medium cursor-pointer"
              >
                {drawerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                <span>{summaryText}</span>
              </button>
              {error && (
                <span className="inline-flex items-center gap-1 font-code text-[11px] truncate" style={{ color: 'var(--diff-del-text)' }}>
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {error}
                </span>
              )}
              {!error && fixes.length > 0 && (
                <div className="hidden sm:flex items-center gap-1">
                  {fixTypes.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTypeFilter(t);
                        setDrawerOpen(true);
                      }}
                      className="px-2 py-0.5 rounded-full text-[10px] cursor-pointer"
                      style={{
                        background: typeFilter === t ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                        color: typeFilter === t ? 'var(--accent-hover)' : 'var(--text-muted)',
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              {!error && fixes.length === 0 && (
                <span className="inline-flex items-center gap-1" style={{ color: 'var(--diff-add-text)' }}>
                  <Check className="w-3.5 h-3.5" /> Valid
                </span>
              )}
              <button
                type="button"
                onClick={() => handleCopy(true)}
                className="font-medium cursor-pointer"
                style={{ color: 'var(--accent-hover)' }}
              >
                Copy w/ Report
              </button>
            </div>
          </div>
          {drawerOpen && (visibleFixes.length > 0 || schemaIssues.length > 0) && (
            <div className="px-3.5 pb-2.5 flex flex-wrap gap-1.5 max-h-24 overflow-auto">
              {visibleFixes.map((f, i) => (
                <button
                  key={`${f.type}-${f.line}-${i}`}
                  type="button"
                  onClick={() => jumpAndPulse(f.line)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] cursor-pointer"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                >
                  <span className="font-code" style={{ color: 'var(--tok-number)' }}>
                    L{f.line}
                  </span>
                  <span className="font-medium" style={{ color: 'var(--accent-hover)' }}>
                    {f.type}
                  </span>
                  <span>{f.message}</span>
                </button>
              ))}
              {schemaIssues.map((s, i) => (
                <button
                  key={`schema-${i}`}
                  type="button"
                  onClick={() => jumpAndPulse(s.line)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] cursor-pointer"
                  style={{ background: 'var(--diff-del-bg)', color: 'var(--diff-del-text)' }}
                >
                  Schema: {s.message}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div
          className="fixed bottom-12 right-4 px-3 py-1.5 rounded-md text-xs shadow-lg"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--accent)' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}