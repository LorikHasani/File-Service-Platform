import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Info } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { FAULT_CODES, SYSTEMS, explainCode, type FaultCode } from '@/content/faultCodes';

const LIMIT = 60;

// "P0401, p2002 p0299" -> ["P0401", "P2002", "P0299"]
const tokens = (q: string) => q.toUpperCase().split(/[\s,;]+/).filter(Boolean);

function search(query: string): FaultCode[] {
  const q = query.trim().toUpperCase();
  if (!q) return [];
  const parts = tokens(q);
  // One or more codes (or the start of one, like "P04").
  if (parts.every((t) => /^[PBCU][0-9A-F]{0,4}$/.test(t))) {
    return FAULT_CODES.filter((c) => parts.some((t) => c.code.startsWith(t)));
  }
  // Otherwise every word must appear in the description.
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return FAULT_CODES.filter((c) => {
    const text = `${c.code} ${c.description}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

const EXAMPLES = ['P0401', 'P2002', 'P0299', 'DPF', 'misfire', 'U0100'];

export const FaultCodesPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const results = useMemo(() => search(query), [query]);

  // Full codes that we don't list still get explained.
  const unknown = useMemo(
    () => tokens(query).filter((t) => explainCode(t) && !FAULT_CODES.some((c) => c.code === t)),
    [query],
  );

  return (
    <Layout title="Fault Codes">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Fault Codes</h1>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">
          Look up an OBD-II code, part of one (like P04), or a word like DPF or boost.
        </p>

        <section className="mt-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6">
          <label className="relative block">
            <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. P0401 or DPF"
              autoFocus
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-12 pr-4 py-3 text-lg font-semibold text-zinc-900 dark:text-white placeholder:font-normal placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent"
              aria-label="Search fault codes"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setQuery(e)}
                className="rounded-full border border-zinc-200 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:border-red-600 hover:text-red-600"
              >
                {e}
              </button>
            ))}
          </div>
        </section>

        {query.trim() && (
          <section className="mt-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
            <h2 className="px-5 py-4 font-semibold text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-zinc-800">
              {results.length === 0 && unknown.length === 0
                ? 'No matching codes'
                : `${results.length + unknown.length} result${results.length + unknown.length === 1 ? '' : 's'}`}
            </h2>
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {unknown.map((code) => {
                const info = explainCode(code)!;
                return (
                  <li key={code} className="px-5 py-3.5 flex gap-4">
                    <span className="w-16 shrink-0 font-mono font-bold text-red-600">{code}</span>
                    <span className="text-sm text-zinc-700 dark:text-zinc-300">
                      <span className="block font-semibold text-zinc-900 dark:text-white">
                        {info.system}{info.area ? `, ${info.area.toLowerCase()}` : ''}
                      </span>
                      {info.type}.{' '}
                      {info.manufacturer
                        ? 'Read the description with a scan tool for that make, or send us the scan with your file.'
                        : 'This one is not in our list yet.'}
                    </span>
                  </li>
                );
              })}
              {results.slice(0, LIMIT).map((c) => (
                <li key={c.code} className="px-5 py-3.5 flex gap-4">
                  <button
                    type="button"
                    onClick={() => setQuery(c.code)}
                    className="w-16 shrink-0 text-left font-mono font-bold text-red-600 hover:underline"
                  >
                    {c.code}
                  </button>
                  <span className="text-sm text-zinc-700 dark:text-zinc-300">
                    {c.description}
                    <span className="block text-xs text-zinc-400 mt-0.5">{SYSTEMS[c.code[0]].name}</span>
                  </span>
                </li>
              ))}
            </ul>
            {results.length > LIMIT && (
              <p className="px-5 py-3 text-xs text-zinc-500 border-t border-zinc-100 dark:border-zinc-800">
                Showing the first {LIMIT}. Type more of the code to narrow it down.
              </p>
            )}
          </section>
        )}

        <section className="mt-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6">
          <h2 className="font-semibold text-zinc-900 dark:text-white">How to read a code</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {Object.entries(SYSTEMS).map(([letter, s]) => (
              <div key={letter} className="flex gap-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 px-4 py-3">
                <span className="font-mono font-bold text-red-600">{letter}xxxx</span>
                <span className="text-sm">
                  <span className="block font-semibold text-zinc-900 dark:text-white">{s.name}</span>
                  <span className="text-zinc-500 dark:text-zinc-400">{s.covers}</span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">
            The second character says who defined the code: <strong>0</strong> is generic and means the same on
            every car, <strong>1</strong> is set by the manufacturer. P2 and P34–P3F codes are also generic.
          </p>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 px-4 py-3 text-sm text-zinc-600 dark:text-zinc-300">
            <Info size={16} className="mt-0.5 shrink-0 text-red-600" />
            <span>
              Want a code switched off in the file? Write the codes in the comments when you <Link to="/jobs/new" className="font-semibold text-red-600 hover:underline">upload a file</Link>.
            </span>
          </div>
        </section>
      </div>
    </Layout>
  );
};
