import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Sparkles,
  Minimize2,
  Trash2,
  AlertCircle,
  Braces,
  Code2,
  Palette,
  FileJson,
  Lock,
  Wand2,
} from 'lucide-react';
import { fixAndFormatJson, minifyJson } from './utils/jsonFixer';

const SAMPLE_BROKEN_JSON = `{
  project: 'CodeFix Studio',
  owner: 'Anup',
  stack: ['React', 'Tailwind', 'Vite',],
  metrics: { day: 1, clientOnly: true, },
}`;

const TOOLS = [
  { id: 'json', label: 'JSON Fixer', badge: 'Day 1', icon: Braces, ready: true },
  { id: 'html', label: 'HTML Cleaner', badge: 'Day 2', icon: Code2, ready: false },
  { id: 'css', label: 'CSS / Tailwind', badge: 'Day 3', icon: Palette, ready: false },
  { id: 'csv', label: 'CSV <-> JSON', badge: 'Day 5', icon: FileJson, ready: false },
];

export default function App() {
  const [activeTool, setActiveTool] = useState('json');
  const [input, setInput] = useState(SAMPLE_BROKEN_JSON);
  const [output, setOutput] = useState('');
  const [fixes, setFixes] = useState([]);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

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
    setTimeout(() => setCopied(false), 1800);
  };

  const stats = useMemo(() => {
    const outLines = output ? output.split('\n').length : 0;
    return { inChars: input.length, outChars: output.length, outLines };
  }, [input, output]);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col selection:bg-emerald-500/30 selection:text-emerald-200">
      <header className="sticky top-0 z-10 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400/20 via-zinc-900 to-zinc-900 border border-emerald-500/30 flex items-center justify-center">
              <Wand2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-white">CodeFix Studio</h1>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400">
                  Client-Side
                </span>
              </div>
              <p className="text-xs text-zinc-500">Instant repair, formatting &amp; cleanup for devs</p>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800/80">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  onClick={() => tool.ready && setActiveTool(tool.id)}
                  disabled={!tool.ready}
                  title={tool.ready ? tool.label : `${tool.label} - scheduled for ${tool.badge}`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                      : tool.ready
                      ? 'text-zinc-300 hover:bg-zinc-800 cursor-pointer'
                      : 'text-zinc-500 opacity-65 cursor-not-allowed'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tool.label}</span>
                  {!tool.ready && <Lock className="w-3 h-3 text-zinc-600" />}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-zinc-900/50 border border-zinc-800/80 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleFormat}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-400 text-zinc-950 text-sm font-semibold hover:bg-emerald-300 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Fix &amp; Format
            </button>
            <button
              onClick={handleMinify}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700/80 text-zinc-200 text-sm font-medium hover:bg-zinc-800 transition cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
              Minify
            </button>
            <button
              onClick={() => setInput(SAMPLE_BROKEN_JSON)}
              className="px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 transition cursor-pointer"
            >
              Load Sample
            </button>
            <button
              onClick={() => {
                setInput('');
                setOutput('');
                setFixes([]);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span>Shortcut: <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">Ctrl+Enter</kbd></span>
            <span className="hidden sm:inline text-zinc-700">|</span>
            <span className="font-mono text-zinc-400">{stats.outLines} lines</span>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span className="font-mono text-xs sm:text-sm">{error}</span>
          </div>
        )}

        {fixes.length > 0 && !error && (
          <div className="flex flex-wrap items-center gap-2">
            {fixes.map((fix, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
              >
                <Check className="w-3 h-3" />
                {fix}
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 flex-1">
          <section className="flex flex-col rounded-2xl bg-zinc-900/40 border border-zinc-800/90 overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/70 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Input · Messy JSON
              </span>
              <span className="text-xs font-mono text-zinc-500">{stats.inChars} chars</span>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Paste broken or unformatted JSON here..."
              className="flex-1 min-h-[420px] w-full p-4 bg-transparent font-mono text-sm leading-6 text-zinc-100 placeholder:text-zinc-600 focus:outline-none resize-none"
              spellCheck={false}
            />
          </section>

          <section className="flex flex-col rounded-2xl bg-zinc-900/40 border border-zinc-800/90 overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Output · Clean JSON
                </span>
                <span className="text-xs font-mono text-zinc-500">{stats.outChars} chars</span>
              </div>
              <button
                onClick={handleCopy}
                disabled={!output}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-800/90 text-zinc-200 hover:bg-zinc-700 disabled:opacity-40 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy JSON
                  </>
                )}
              </button>
            </div>
            <textarea
              value={output}
              readOnly
              placeholder="Formatted JSON will appear here..."
              className="flex-1 min-h-[420px] w-full p-4 bg-zinc-950/50 font-mono text-sm leading-6 text-emerald-300 placeholder:text-zinc-600 focus:outline-none resize-none"
              spellCheck={false}
            />
          </section>
        </div>
      </main>
    </div>
  );
}