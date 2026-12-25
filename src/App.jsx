import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Braces, Repeat, Code2, Palette, Table, FileCode2, FileText, Database,
  KeyRound, Regex, PanelLeftClose, PanelLeftOpen, Sun, Moon, Trash2,
  Play, Minimize2, Copy, Download, Upload, Check, AlertTriangle,
  ChevronDown, ChevronUp, Eye, EyeOff, ArrowLeftRight, FolderUp, SlidersHorizontal,
} from 'lucide-react';
import {
  DEFAULT_EXT, LOOP_EXT, LOOP_LANGS, SAMPLES, csvToJson, runAutoFix, tokenizeLine,
} from './utils/fixEngine';

const RAIL_ITEMS = [
  { id: 'json', label: 'JSON', icon: Braces },
  { id: 'loops', label: 'Loops', icon: Repeat },
  { id: 'html', label: 'HTML', icon: Code2 },
  { id: 'css', label: 'CSS', icon: Palette },
  { id: 'csv', label: 'CSV', icon: Table },
  { id: 'yaml', label: 'YAML', icon: FileCode2 },
  { id: 'sql', label: 'SQL', icon: Database },
  { id: 'env', label: '.ENV', icon: KeyRound },
  { id: 'regex', label: 'Regex', icon: Regex },
];

const ALL_EXTS = ['json', 'cpp', 'js', 'py', 'java', 'html', 'css', 'csv', 'yaml', 'sql', 'env', 'txt'];
const EXT_TO_MODE = {
  json: 'json', js: 'loops', jsx: 'loops', ts: 'loops', tsx: 'loops',
  cpp: 'loops', cc: 'loops', py: 'loops', java: 'loops',
  html: 'html', htm: 'html', css: 'css', csv: 'csv',
  yaml: 'yaml', yml: 'yaml', sql: 'sql', env: 'env',
};
const TOKEN_VAR = {
  key: 'var(--tok-key)', string: 'var(--tok-string)', keyword: 'var(--tok-keyword)',
  number: 'var(--tok-number)', bracket: 'var(--tok-bracket)', comment: 'var(--tok-comment)',
  plain: 'var(--text-primary)',
};

function getSavedTheme() {
  try { return localStorage.getItem('codefix-theme') === 'light' ? 'light' : 'dark'; }
  catch { return 'dark'; }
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
  const [showOptions, setShowOptions] = useState(false);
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
    try { localStorage.setItem('codefix-theme', theme); } catch {}
  }, [theme]);

  useEffect(() => () => toastTimerRef.current && clearTimeout(toastTimerRef.current), []);

  const notify = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 1700);
  };

  const runFix = (targetMode = mode, text = input, opts = {}) => {
    try {
      const res = runAutoFix(targetMode, text, {
        loopLang, checkSchema, maskSecrets, stripComments: true, ...opts,
      });
      setOutput(res.output || '');
      setFixes(res.fixes || []);
      setSchemaIssues(res.schemaIssues || []);
      setError(res.error || null);
      if (res.fixes?.length > 0 && !res.error) notify(`${res.fixes.length} fix applied`);
    } catch (e) {
      setError(e?.message || 'Fixer error');
    }
  };

  useEffect(() => { runFix('json', SAMPLES.json); /* eslint-disable-next-line */ }, []);

  const handleFileImport = async (file) => {
    if (!file) return;
    if (file.size > 1024 * 1024) return notify('Max 1 MB file');
    const text = await file.text();
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const nextMode = EXT_TO_MODE[ext] || mode;
    const nextLang = ext === 'cpp' || ext === 'cc' ? 'CPP' : ext === 'py' ? 'PY' : ext === 'java' ? 'JAVA' : ext === 'js' || ext === 'jsx' ? 'JS' : loopLang;
    setSourceFileName(file.name.replace(/\.[^.]+$/, '') || 'codefix');
    setMode(nextMode);
    if (nextMode === 'loops') setLoopLang(nextLang);
    setExtOverride(ALL_EXTS.includes(ext) ? ext : '');
    setInput(text);
    runFix(nextMode, text, { loopLang: nextLang });
    notify(`Loaded ${file.name}`);
  };

  const handlePaste = (e) => {
    if (!autoFixOnPaste) return;
    const pasted = e.clipboardData?.getData('text');
    if (typeof pasted === 'string' && pasted.length > 0) {
      e.preventDefault();
      setSourceFileName('');
      setInput(pasted);
      runFix(mode, pasted);
    }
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

  const handleCopy = async (withReport = false) => {
    if (!output) return;
    const prefix = withReport
      ? `# CodeFix Report (${fixes.length})\n${fixes.map((f) => `# L${f.line} [${f.type}]: ${f.message}`).join('\n')}\n\n`
      : '';
    try {
      await navigator.clipboard.writeText(prefix + output);
      notify(withReport ? 'Copied report' : 'Copied');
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
    notify(`Saved ${sourceFileName || 'codefix'}-fixed.${activeExt}`);
  };

  const jumpAndPulse = (line) => {
    setPulseLine(null);
    requestAnimationFrame(() => setPulseLine(line));
    setTimeout(() => setPulseLine(null), 1100);
    if (!inputRef.current) return;
    const lines = input.split('\n');
    const start = lines.slice(0, Math.max(0, line - 1)).reduce((acc, l) => acc + l.length + 1, 0);
    inputRef.current.focus();
    inputRef.current.setSelectionRange(start, start + (lines[line - 1]?.length || 0));
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runFix(mode, input); }
      else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') { e.preventDefault(); handleCopy(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const fixTypes = useMemo(() => ['ALL', ...new Set(fixes.map((f) => f.type))], [fixes]);
  const visibleFixes = useMemo(() => (typeFilter === 'ALL' ? fixes : fixes.filter((f) => f.type === typeFilter)), [fixes, typeFilter]);
  const fixLineSet = useMemo(() => new Set(fixes.map((f) => f.line)), [fixes]);
  const inputLines = input.split('\n');
  const outputLines = output.split('\n');

  const diffRows = useMemo(() => {
    const total = Math.max(inputLines.length, outputLines.length);
    return Array.from({ length: total }, (_, i) => ({
      line: i + 1, left: inputLines[i] ?? '', right: outputLines[i] ?? '',
      changed: (inputLines[i] ?? '') !== (outputLines[i] ?? ''),
    }));
  }, [inputLines, outputLines]);

  const fixButton = (
    <button
      type="button"
      onClick={() => runFix(mode, input)}
      title="Fix & Format (Ctrl+Enter)"
      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer shadow-sm shrink-0"
      style={{ background: 'var(--accent-strong)', border: '1px solid var(--accent)' }}
    >
      <Play className="w-3.5 h-3.5 fill-current" />
      <span>Fix</span>
    </button>
  );

  return (
    <div data-theme={theme} className="h-screen flex overflow-hidden" style={{ background: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      {/* Sidebar */}
      <aside
        className={`${railExpanded ? 'w-48' : 'w-14'} shrink-0 flex flex-col transition-all duration-150`}
        style={{ background: 'var(--bg-sidebar)', borderRight: '1px solid var(--border-subtle)' }}
      >
        <div className="h-12 px-3 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 rounded-full" style={{ background: 'var(--accent)' }} />
            {railExpanded && <span className="text-xs font-semibold tracking-tight">CodeFix</span>}
          </div>
          <button
            type="button"
            onClick={() => setRailExpanded((v) => !v)}
            className="p-1.5 rounded-md cursor-pointer"
            style={{ color: 'var(--text-muted)', background: 'var(--bg-elevated)' }}
            aria-label="Toggle sidebar"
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
                className="relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer"
                style={{
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-[2px] rounded-r" style={{ background: 'var(--accent)' }} />}
                <Icon className="w-4 h-4 shrink-0" />
                {railExpanded && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-2 space-y-1.5" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => {
                const s = mode === 'loops' ? SAMPLES.loops[loopLang] : SAMPLES[mode] || '';
                setSourceFileName(''); setInput(s); runFix(mode, s);
              }}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] cursor-pointer"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
            >
              <FileText className="w-3.5 h-3.5" />
              {railExpanded && 'Sample'}
            </button>
            <button
              type="button"
              onClick={() => { setInput(''); setOutput(''); setFixes([]); setSchemaIssues([]); setError(null); setSourceFileName(''); }}
              className="px-2 py-1.5 rounded-md text-[11px] cursor-pointer"
              style={{ background: 'var(--diff-del-bg)', color: 'var(--diff-del-text)' }}
              aria-label="Clear"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            {railExpanded && <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>}
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
        </div>
      </aside>

      {/* Main Stage */}
      <div className="flex-1 flex flex-col min-w-0 p-2.5 gap-2">
        {/* Compact Command Bar */}
        <header
          className="h-11 px-3 rounded-xl flex items-center justify-between gap-2 shrink-0"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-code" style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
              {sourceFileName ? `${sourceFileName}.${activeExt}` : `${mode.toUpperCase()} · .${activeExt}`}
            </span>
            <button
              type="button"
              onClick={() => setShowOptions((o) => !o)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] cursor-pointer"
              style={{ background: showOptions ? 'var(--accent-soft)' : 'var(--bg-elevated)', color: showOptions ? 'var(--accent)' : 'var(--text-muted)' }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Options
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex p-0.5 rounded-lg text-[11px]" style={{ background: 'var(--bg-app)', border: '1px solid var(--border-subtle)' }}>
              {['split', 'diff'].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setViewMode(v)}
                  className="px-2 py-1 rounded-md cursor-pointer capitalize"
                  style={{ background: viewMode === v ? 'var(--bg-elevated)' : 'transparent', color: viewMode === v ? 'var(--text-primary)' : 'var(--text-muted)' }}
                >
                  {v}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleCopy(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)', color: 'var(--accent)' }}
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          </div>
        </header>

        {/* Collapsible Secondary Strip */}
        {(showOptions || mode === 'loops' || mode === 'csv' || mode === 'env') && (
          <div
            className="px-3 py-1.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0"
            style={{ background: 'var(--bg-sidebar)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {mode === 'loops' && LOOP_LANGS.map((lang) => (
                <button
                  key={lang} type="button" onClick={() => switchLoopLang(lang)}
                  className="px-2 py-0.5 rounded-md font-code cursor-pointer"
                  style={{ background: loopLang === lang ? 'var(--accent-soft)' : 'transparent', color: loopLang === lang ? 'var(--accent)' : 'var(--text-muted)' }}
                >
                  {lang}
                </button>
              ))}
              {mode === 'csv' && (
                <button type="button" onClick={() => { setOutput(csvToJson(input)); setExtOverride('json'); notify('CSV -> JSON'); }} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                  <ArrowLeftRight className="w-3 h-3" /> CSV -&gt; JSON
                </button>
              )}
              {showOptions && (
                <>
                  <input ref={fileInputRef} type="file" accept=".json,.js,.jsx,.ts,.tsx,.cpp,.cc,.py,.java,.html,.htm,.css,.csv,.yaml,.yml,.sql,.env,.txt" className="hidden" onChange={(e) => { handleFileImport(e.target.files?.[0]); e.target.value = ''; }} />
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer" style={{ background: 'var(--bg-elevated)' }}>
                    <Upload className="w-3 h-3" /> Import
                  </button>
                  <button type="button" onClick={() => {
                    if (mode === 'json') { try { setOutput(JSON.stringify(JSON.parse(output || input))); notify('Minified'); } catch { notify('Fix JSON first'); } }
                    else { setOutput((output || '').replace(/\s+/g, ' ').trim()); notify('Minified'); }
                  }} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer" style={{ background: 'var(--bg-elevated)' }}>
                    <Minimize2 className="w-3 h-3" /> Minify
                  </button>
                  <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer" style={{ background: 'var(--bg-elevated)' }}>
                    <input type="checkbox" checked={autoFixOnPaste} onChange={(e) => setAutoFixOnPaste(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
                    Paste Fix
                  </label>
                  {mode === 'json' && (
                    <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer" style={{ background: 'var(--bg-elevated)' }}>
                      <input type="checkbox" checked={checkSchema} onChange={(e) => { const n = e.target.checked; setCheckSchema(n); runFix('json', input, { checkSchema: n }); }} style={{ accentColor: 'var(--accent)' }} />
                      Schema
                    </label>
                  )}
                  {mode === 'env' && (
                    <button type="button" onClick={() => { const n = !maskSecrets; setMaskSecrets(n); runFix('env', input, { maskSecrets: n }); }} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer" style={{ background: 'var(--bg-elevated)' }}>
                      {maskSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />} Mask
                    </button>
                  )}
                  <select value={extOverride} onChange={(e) => setExtOverride(e.target.value)} className="px-1.5 py-0.5 rounded-md font-code cursor-pointer" style={{ background: 'var(--bg-elevated)' }}>
                    <option value="">auto .{activeExt}</option>
                    {ALL_EXTS.map((ext) => <option key={ext} value={ext}>.{ext}</option>)}
                  </select>
                </>
              )}
            </div>
            <span className="font-code" style={{ color: 'var(--text-muted)' }}>{inputLines.length}L · {input.length}C</span>
          </div>
        )}

        {/* Recessed Editor Deck with Center Fix Bridge */}
        {viewMode === 'split' ? (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-2 min-h-0">
            <section
              className="relative rounded-xl flex flex-col min-h-0 overflow-hidden"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              onDragOver={(e) => { e.preventDefault(); if (!isDragging) setIsDragging(true); }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setIsDragging(false); }}
              onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFileImport(e.dataTransfer.files?.[0]); }}
            >
              {isDragging && (
                <div className="absolute inset-2 z-20 rounded-lg flex flex-col items-center justify-center gap-1.5 pointer-events-none" style={{ background: 'var(--bg-elevated)', border: '1.5px dashed var(--accent)', color: 'var(--accent)' }}>
                  <FolderUp className="w-5 h-5" />
                  <span className="text-xs font-medium">Drop file to fix</span>
                </div>
              )}
              <div className="h-8 px-3 flex items-center justify-between text-[11px] font-code" style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <span>INPUT</span>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="cursor-pointer" style={{ color: 'var(--accent)' }}>drop / import</button>
              </div>
              <div className="flex-1 flex overflow-auto font-code text-[13px] leading-6">
                <div className="py-3 px-2 text-right select-none" style={{ color: 'var(--text-muted)', borderRight: '1px solid var(--border-subtle)' }}>
                  {inputLines.map((_, i) => {
                    const ln = i + 1;
                    const bad = fixLineSet.has(ln);
                    return (
                      <div key={ln} className={`px-1.5 flex items-center justify-end gap-1 ${pulseLine === ln ? 'pulse-line' : ''}`}>
                        {bad && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--diff-del-text)' }} />}
                        <span>{ln}</span>
                      </div>
                    );
                  })}
                </div>
                <textarea
                  ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onPaste={handlePaste}
                  spellCheck={false} aria-label="Input editor"
                  className="flex-1 p-3 bg-transparent focus:outline-none resize-none whitespace-pre"
                />
              </div>
            </section>

            {/* Center Fix Action Gutter */}
            <div className="flex md:flex-col items-center justify-center gap-2 py-0.5 md:px-0.5 shrink-0">
              {fixButton}
              <span className="hidden md:inline text-[10px] font-code" style={{ color: 'var(--text-muted)' }}>
                Ctrl+↵
              </span>
            </div>

            <section className="rounded-xl flex flex-col min-h-0 overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
              <div className="h-8 px-3 flex items-center justify-between text-[11px] font-code" style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--diff-add-text)' }}>
                <span>FIXED · .{activeExt}</span>
                <span>{outputLines.length}L</span>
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
                      style={{ background: changed ? 'var(--diff-add-bg)' : 'transparent', borderLeft: changed ? '2px solid var(--diff-add-text)' : '2px solid transparent' }}
                    >
                      <span className="w-8 shrink-0 select-none text-right pr-3" style={{ color: 'var(--text-muted)' }}>{ln}</span>
                      <span className="whitespace-pre">
                        {tokens.map((tok, ti) => <span key={ti} style={{ color: TOKEN_VAR[tok.kind] || 'var(--text-primary)' }}>{tok.text}</span>)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          <div className="flex-1 rounded-xl overflow-auto font-code text-xs leading-6" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
            {diffRows.map((row) => (
              <div key={row.line} className={`grid grid-cols-[48px_1fr_1fr] ${pulseLine === row.line ? 'pulse-line' : ''}`} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="px-2 py-0.5 text-right" style={{ color: 'var(--text-muted)', borderRight: '1px solid var(--border-subtle)' }}>{row.line}</div>
                <div className={`px-3 py-0.5 whitespace-pre overflow-x-auto ${row.changed ? 'line-through' : ''}`} style={{ background: row.changed ? 'var(--diff-del-bg)' : 'transparent', color: row.changed ? 'var(--diff-del-text)' : 'var(--text-muted)' }}>{row.left}</div>
                <div className="px-3 py-0.5 whitespace-pre overflow-x-auto" style={{ background: row.changed ? 'var(--diff-add-bg)' : 'transparent', color: row.changed ? 'var(--diff-add-text)' : 'var(--text-primary)' }}>{row.right}</div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Status Bar */}
        <div className="rounded-xl overflow-hidden shrink-0" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
          <div className="h-9 px-3 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <button type="button" onClick={() => setDrawerOpen((o) => !o)} className="inline-flex items-center gap-1 font-medium cursor-pointer shrink-0">
                {drawerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                <span>{error ? 'Error' : fixes.length ? `${fixes.length} fixed` : 'Valid'}</span>
              </button>
              {error && <span className="font-code text-[11px] truncate" style={{ color: 'var(--diff-del-text)' }}><AlertTriangle className="w-3.5 h-3.5 inline mr-1" />{error}</span>}
              {!error && fixes.length > 0 && (
                <div className="hidden sm:flex items-center gap-1">
                  {fixTypes.map((t) => (
                    <button key={t} type="button" onClick={() => { setTypeFilter(t); setDrawerOpen(true); }} className="px-2 py-0.5 rounded-full text-[10px] cursor-pointer" style={{ background: typeFilter === t ? 'var(--accent-soft)' : 'var(--bg-elevated)', color: typeFilter === t ? 'var(--accent)' : 'var(--text-muted)' }}>{t}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px] shrink-0">
              <span className="hidden md:inline font-code" style={{ color: 'var(--text-muted)' }}>Ctrl+Enter · Ctrl+Shift+C</span>
              {!error && fixes.length === 0 && <span className="inline-flex items-center gap-1" style={{ color: 'var(--diff-add-text)' }}><Check className="w-3.5 h-3.5" /> Clean</span>}
              <button type="button" onClick={() => handleCopy(true)} className="cursor-pointer" style={{ color: 'var(--accent)' }}>Report</button>
            </div>
          </div>
          {drawerOpen && (visibleFixes.length > 0 || schemaIssues.length > 0) && (
            <div className="px-3 pb-2.5 flex flex-wrap gap-1.5 max-h-24 overflow-auto">
              {visibleFixes.map((f, i) => (
                <button key={`${f.type}-${f.line}-${i}`} type="button" onClick={() => jumpAndPulse(f.line)} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] cursor-pointer" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                  <span className="font-code" style={{ color: 'var(--tok-number)' }}>L{f.line}</span>
                  <span style={{ color: 'var(--accent)' }}>{f.type}</span>
                  <span>{f.message}</span>
                </button>
              ))}
              {schemaIssues.map((s, i) => (
                <button key={`s-${i}`} type="button" onClick={() => jumpAndPulse(s.line)} className="px-2.5 py-1 rounded-md text-[11px] cursor-pointer" style={{ background: 'var(--diff-del-bg)', color: 'var(--diff-del-text)' }}>
                  Schema: {s.message}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-14 right-5 px-3 py-1.5 rounded-lg text-xs shadow-lg" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--accent)' }}>
          {toast}
        </div>
      )}
    </div>
  );
}