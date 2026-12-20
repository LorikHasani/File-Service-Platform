import React, { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { Layout } from '@/components/Layout';

// kW <-> horsepower. Tuning (and most of Europe) quotes metric horsepower
// (PS / CV / ch): 1 kW = 1.35962 PS. Mechanical horsepower (hp / bhp, used in
// the UK and US) is slightly bigger: 1 kW = 1.34102 hp.
const PS_PER_KW = 1 / 0.73549875;
const HP_PER_KW = 1 / 0.74569987;

type Unit = 'kw' | 'ps' | 'hp';

const toKw = (value: number, unit: Unit) =>
  unit === 'kw' ? value : unit === 'ps' ? value / PS_PER_KW : value / HP_PER_KW;

const fmt = (n: number) => (Number.isFinite(n) ? (Math.round(n * 10) / 10).toLocaleString('en-GB') : '');

const FIELDS: { unit: Unit; label: string; hint: string }[] = [
  { unit: 'kw', label: 'Kilowatts', hint: 'kW' },
  { unit: 'ps', label: 'Horsepower (metric)', hint: 'PS / CV / ch, used by most car makers in Europe' },
  { unit: 'hp', label: 'Horsepower (mechanical)', hint: 'hp / bhp, used in the UK and US' },
];

const QUICK_KW = [55, 74, 85, 110, 125, 140, 150, 180, 210, 250, 300, 400];

export const KwToHpPage: React.FC = () => {
  // The field being typed in keeps its raw text; the others are calculated.
  const [source, setSource] = useState<{ unit: Unit; text: string }>({ unit: 'kw', text: '100' });
  const value = parseFloat(source.text.replace(',', '.'));
  const kw = Number.isFinite(value) ? toKw(value, source.unit) : NaN;

  const shown = (unit: Unit) => {
    if (unit === source.unit) return source.text;
    if (!Number.isFinite(kw)) return '';
    return fmt(unit === 'kw' ? kw : unit === 'ps' ? kw * PS_PER_KW : kw * HP_PER_KW).replace(/,/g, '');
  };

  return (
    <Layout title="kW to HP">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">kW to HP</h1>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">
          Type in any field and the others update.
        </p>

        <section className="mt-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {FIELDS.map((f) => (
              <label key={f.unit} className="block">
                <span className="block text-sm font-semibold text-zinc-900 dark:text-white">{f.label}</span>
                <span className="relative mt-2 block">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={shown(f.unit)}
                    onChange={(e) => setSource({ unit: f.unit, text: e.target.value.replace(/[^0-9.,]/g, '') })}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-4 py-3 pr-14 text-2xl font-bold text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent"
                    aria-label={`${f.label} (${f.unit.toUpperCase()})`}
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-zinc-400">
                    {f.unit === 'kw' ? 'kW' : f.unit === 'ps' ? 'PS' : 'hp'}
                  </span>
                </span>
                <span className="mt-1.5 block text-xs text-zinc-500 dark:text-zinc-400">{f.hint}</span>
              </label>
            ))}
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 px-4 py-3 text-sm text-zinc-600 dark:text-zinc-300">
            <ArrowLeftRight size={16} className="mt-0.5 shrink-0 text-red-600" />
            <span>
              1 kW = 1.36 PS = 1.34 hp. Car makers in Europe usually quote power in PS, so a "150 hp" car
              in a brochure is normally 150 PS (110 kW).
            </span>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          <h2 className="px-5 py-4 font-semibold text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-zinc-800">
            Common values
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-zinc-400">
                <th className="px-5 py-2.5 font-semibold">kW</th>
                <th className="px-5 py-2.5 font-semibold">PS</th>
                <th className="px-5 py-2.5 font-semibold">hp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {QUICK_KW.map((k) => (
                <tr
                  key={k}
                  onClick={() => setSource({ unit: 'kw', text: String(k) })}
                  className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300"
                >
                  <td className="px-5 py-2.5 font-semibold text-zinc-900 dark:text-white">{k}</td>
                  <td className="px-5 py-2.5">{fmt(k * PS_PER_KW)}</td>
                  <td className="px-5 py-2.5">{fmt(k * HP_PER_KW)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </Layout>
  );
};
