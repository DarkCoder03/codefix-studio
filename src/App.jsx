import { useEffect, useMemo, useState } from 'react';
import { Copy, Check, Sun, Moon, Trash2, AlertCircle } from 'lucide-react';
import { fixAndFormatJson, minifyJson } from './utils/jsonFixer';

const SAMPLE_BROKEN_JSON = `{
  project: 'CodeFix Studio',
  owner: 'Anup',
  stack: ['React', 'Tailwind', 'Vite',],
  metrics: { day: 1, clientOnly: true, },
}`;

const TOOLS = [
  { id: 'json', label: 'JSON', ready: true },
  { id: 'html', label: 'HTML', ready: false },
  { id: 'css', label: 'CSS', ready: false },
  { id: 'csv', label: 'CSV', ready: false },
];

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('codefix-theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [activeTool, setActiveTool] = useState('json');
  const [input, setInput] = useState(SAMPLE_BROKEN_JSON);
  const [output, setOutput] = useState('');
  const [fixes, setFixes] = useState([]);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('codefix-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [isDark, theme]);

  const applyResult = (res) => {
    setOutput(res.output);
    setFixes(res.fixes);
    setError(res.error);
  };

  useEffect(() => {
    applyResult(fixAndFormatJson(SAMPLE_BROKEN_JSON));
  }, []);

  const handleFormat = () => applyResult(fixAndFormatJson(input));
  const handleMinify = () => applyResult(minifyJson(input));

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleFormat();
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const stats = useMemo(() => {
    const outLines = output ? output.split('\n').length : 0;
    return { inChars: input.length, outChars: output.length, outLines };
  }, [input, output]);

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors ${
        isDark ? 'bg-[#0c0c0e] text-[#ededef]' : 'bg-[#f8f8f8] text-[#171717]'
      }`}
    >
      <header
        className={`h-12 border-b px-4 flex items-center justify-between ${
          isDark ? 'border-[#222226] bg-[#111114]' : 'border-[#e4e4e7] bg-white'
        }`}
      >
        <div className="flex items-center gap-6">
          <span className="text-sm font-semibold tracking-tight">CodeFix</span>

          <nav className="flex items-center gap-1">
            {TOOLS.map((tool) => {
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  onClick={() => tool.ready && setActiveTool(tool.id)}
                  disabled={!tool.ready}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                    active
                      ? isDark
                        ? 'bg-[#232328] text-white'
                        : 'bg-[#171717] text-white'
                      : tool.ready
                      ? isDark
                        ? 'text-zinc-400 hover:text-zinc-200 cursor-pointer'
                        : 'text-zinc-600 hover:text-zinc-900 cursor-pointer'
                      : isDark
                      ? 'text-zinc-600 cursor-not-allowed'
                      : 'text-zinc-400 cursor-not-allowed'
                  }`}
                >
                  {tool.label}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          aria-label="Toggle theme"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition cursor-pointer ${
            isDark
              ? 'border-[#27272c] bg-[#18181c] text-zinc-300 hover:text-white'
              : 'border-[#e4e4e7] bg-white text-zinc-700 hover:bg-zinc-50'
          }`}
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{isDark ? 'Light' : 'Dark'}</span>
        </button>
      </header>

      <div
        className={`border-b px-4 py-2 flex flex-wrap items-center justify-between gap-2 ${
          isDark ? 'border-[#222226] bg-[#0e0e11]' : 'border-[#e4e4e7] bg-[#fafafa]'
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={handleFormat}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
              isDark
                ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
                : 'bg-zinc-900 text-white hover:bg-zinc-800'
            }`}
          >
            Fix &amp; Format
          </button>
          <button
            onClick={handleMinify}
            className={`px-3 py-1.5 rounded-md border text-xs font-medium transition cursor-pointer ${
              isDark
                ? 'border-[#27272c] text-zinc-300 hover:bg-[#1a1a1f]'
                : 'border-[#e4e4e7] bg-white text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            Minify
          </button>
          <button
            onClick={() => setInput(SAMPLE_BROKEN_JSON)}
            className={`px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
              isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Sample
          </button>
          <button
            onClick={() => {
              setInput('');
              setOutput('');
              setFixes([]);
              setError(null);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
              isDark ? 'text-zinc-400 hover:text-red-400' : 'text-zinc-600 hover:text-red-600'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-500">
          {!error && fixes.length > 0 && (
            <span className={isDark ? 'text-zinc-400' : 'text-zinc-600'}>
              {fixes.join(' · ')}
            </span>
          )}
          <span>Ctrl+Enter</span>
        </div>
      </div>

      {error && (
        <div
          className={`border-b px-4 py-2 flex items-center gap-2 text-xs font-mono ${
            isDark
              ? 'border-red-900/50 bg-red-950/30 text-red-400'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 min-h-[calc(100vh-100px)]">
        <section
          className={`flex flex-col border-b md:border-b-0 md:border-r ${
            isDark ? 'border-[#222226]' : 'border-[#e4e4e7]'
          }`}
        >
          <div
            className={`h-9 px-4 border-b flex items-center justify-between text-[11px] font-mono uppercase tracking-wider ${
              isDark ? 'border-[#1d1d21] text-zinc-500' : 'border-[#e4e4e7] text-zinc-500 bg-white'
            }`}
          >
            <span>Input</span>
            <span>{stats.inChars} chars</span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste messy or broken JSON..."
            spellCheck={false}
            className={`flex-1 w-full p-4 font-mono text-[13px] leading-6 focus:outline-none resize-none ${
              isDark
                ? 'bg-[#0c0c0e] text-zinc-200 placeholder:text-zinc-600'
                : 'bg-white text-zinc-900 placeholder:text-zinc-400'
            }`}
          />
        </section>

        <section className="flex flex-col">
          <div
            className={`h-9 px-4 border-b flex items-center justify-between text-[11px] font-mono uppercase tracking-wider ${
              isDark ? 'border-[#1d1d21] text-zinc-500' : 'border-[#e4e4e7] text-zinc-500 bg-[#fafafa]'
            }`}
          >
            <span>Output · {stats.outLines} lines</span>
            <button
              onClick={handleCopy}
              disabled={!output}
              className={`inline-flex items-center gap-1 normal-case font-sans text-xs transition disabled:opacity-40 cursor-pointer ${
                isDark ? 'text-zinc-300 hover:text-white' : 'text-zinc-700 hover:text-black'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            value={output}
            readOnly
            placeholder="Clean JSON output..."
            spellCheck={false}
            className={`flex-1 w-full p-4 font-mono text-[13px] leading-6 focus:outline-none resize-none ${
              isDark
                ? 'bg-[#0f0f12] text-zinc-100 placeholder:text-zinc-600'
                : 'bg-[#fafafa] text-zinc-900 placeholder:text-zinc-400'
            }`}
          />
        </section>
      </main>
    </div>
  );
}