import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Card, Spinner } from '@/components/ui';
import { useServices } from '@/hooks/useSupabase';
import { useAuthStore } from '@/stores/authStore';
import { priceFor } from '@/lib/pricing';
import { ArrowRight, Check } from 'lucide-react';
import { clsx } from 'clsx';

// Price list as a calculator: the client ticks a stage and options and sees the
// total, whether their balance covers it, and can start the job with that
// selection (NewJob reads it from the navigation state).

export interface PriceSelection {
  fileType: 'ecu' | 'gearbox';
  stage: string;
  options: string[];
}

const euro = (n: number) => `€${Number.isInteger(n) ? n : n.toFixed(2)}`;

export const PricesPage: React.FC = () => {
  const navigate = useNavigate();
  const { categories, loading } = useServices();
  const profile = useAuthStore((s) => s.profile);
  const toolType = profile?.tool_type;
  const balance = Number(profile?.credit_balance ?? 0);

  const [fileType, setFileType] = useState<'ecu' | 'gearbox'>('ecu');
  const [stage, setStage] = useState('');
  const [options, setOptions] = useState<string[]>([]);

  // Same split as the New Job form: categories for this file type, then
  // single-select categories are stages and the rest are options.
  const jobType = fileType === 'gearbox' ? 'tcu' : 'ecu';
  const visible = useMemo(
    () => categories.filter((c) => ((c as any).job_type || 'ecu') === jobType || (c as any).job_type === 'all'),
    [categories, jobType]
  );
  const stageCategories = visible.filter((c) => (c as any).selection_type === 'single');
  const optionCategories = visible.filter((c) => (c as any).selection_type !== 'single' && c.services.length > 0);
  const stageServices = stageCategories.flatMap((c) => c.services);
  const optionServices = optionCategories.flatMap((c) => c.services);
  const hasGearbox = categories.some((c) => (c as any).job_type === 'tcu' && c.services.length > 0);

  const lines = [
    ...stageServices.filter((s) => s.code === stage),
    ...optionServices.filter((s) => options.includes(s.code)),
  ].map((s) => ({ code: s.code, name: s.name, price: priceFor(s, toolType) }));
  const total = lines.reduce((sum, l) => sum + l.price, 0);
  const enough = balance >= total;

  const switchType = (type: 'ecu' | 'gearbox') => {
    setFileType(type);
    setStage('');
    setOptions([]);
  };
  const toggleOption = (code: string) =>
    setOptions((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));

  const startJob = () => {
    const selection: PriceSelection = { fileType, stage, options };
    navigate('/jobs/new', { state: { priceSelection: selection } });
  };

  if (loading) {
    return (
      <Layout title="Prices">
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      </Layout>
    );
  }

  return (
    <Layout title="Prices">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Prices</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">
            Tick what you need to see the price. Your prices:{' '}
            <span className="font-semibold text-zinc-900 dark:text-white">
              {toolType === 'slave' ? 'Slave tool' : 'Master tool'}
            </span>{' '}
            list.
          </p>
        </div>

        {categories.length === 0 ? (
          <Card>
            <div className="text-center py-12 text-zinc-500">
              <p className="text-lg">No services available yet.</p>
              <p className="text-sm mt-1">Check back soon!</p>
            </div>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-[1fr_340px] gap-5 items-start">
            <div className="space-y-5 min-w-0">
              {/* 1 · Tuning stage */}
              <Panel
                title="1 · Tuning stage"
                right={
                  hasGearbox && (
                    <div className="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5" role="tablist">
                      {(['ecu', 'gearbox'] as const).map((t) => (
                        <button
                          key={t}
                          role="tab"
                          aria-selected={fileType === t}
                          onClick={() => switchType(t)}
                          className={clsx(
                            'px-3.5 py-1.5 text-sm rounded-md transition-colors',
                            fileType === t
                              ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 font-medium'
                              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                          )}
                        >
                          {t === 'ecu' ? 'Engine' : 'Gearbox'}
                        </button>
                      ))}
                    </div>
                  )
                }
              >
                {stageServices.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-zinc-500">No stages for this file type.</p>
                ) : (
                  stageServices.map((s) => (
                    <Row
                      key={s.id}
                      selected={stage === s.code}
                      onClick={() => setStage(stage === s.code ? '' : s.code)}
                      control={<Radio on={stage === s.code} />}
                      name={s.name}
                      description={s.description}
                      price={euro(priceFor(s, toolType))}
                      role="radio"
                    />
                  ))
                )}
              </Panel>

              {/* 2 · Options */}
              {optionCategories.length > 0 && (
                <Panel title="2 · Options" right={<span className="text-sm text-zinc-500">add as many as you need</span>}>
                  {optionCategories.map((cat) => (
                    <div key={cat.id}>
                      {optionCategories.length > 1 && (
                        <div className="px-5 pt-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 border-t border-zinc-100 dark:border-zinc-800 first:border-t-0">
                          {cat.name}
                        </div>
                      )}
                      {cat.services.map((s) => (
                        <Row
                          key={s.id}
                          selected={options.includes(s.code)}
                          onClick={() => toggleOption(s.code)}
                          control={<Box on={options.includes(s.code)} />}
                          name={s.name}
                          description={s.description}
                          price={`+${euro(priceFor(s, toolType))}`}
                          role="checkbox"
                        />
                      ))}
                    </div>
                  ))}
                </Panel>
              )}
            </div>

            {/* Estimate */}
            <aside className="lg:sticky lg:top-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
              <h2 className="font-semibold text-zinc-900 dark:text-white">Your estimate</h2>

              {lines.length === 0 ? (
                <p className="mt-3 text-sm text-zinc-500">Pick a stage or an option to see the total.</p>
              ) : (
                <div className="mt-3">
                  {lines.map((l) => (
                    <div key={l.code} className="flex justify-between gap-3 py-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                      <span>{l.name}</span>
                      <span>{euro(l.price)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-baseline">
                <span className="text-lg font-bold text-zinc-900 dark:text-white">Total</span>
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-white">{euro(total)}</span>
              </div>

              {lines.length > 0 && (
                enough ? (
                  <div className="mt-3 rounded-lg bg-green-50 dark:bg-green-900/20 px-3 py-2 text-sm text-green-700 dark:text-green-400">
                    Your balance: {euro(balance)} — enough for this job ✓
                  </div>
                ) : (
                  <div className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
                    Your balance: {euro(balance)} — you need {euro(total - balance)} more.{' '}
                    <Link to="/credits" className="font-semibold underline">Top up</Link>
                  </div>
                )
              )}

              <button
                onClick={startJob}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold py-3 transition-colors"
              >
                {lines.length > 0 ? 'Start this job' : 'Upload a file'} <ArrowRight size={18} />
              </button>

              <ul className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
                {['Back in under 15 minutes', 'Free revisions', 'Refund to balance if not possible'].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check size={15} className="text-red-600 shrink-0" /> {t}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-zinc-400">
                Prices in €. Shown for your tool type ({toolType === 'slave' ? 'slave' : 'master'}).
              </p>
            </aside>
          </div>
        )}
      </div>
    </Layout>
  );
};

const Panel: React.FC<{ title: string; right?: React.ReactNode; children: React.ReactNode }> = ({ title, right, children }) => (
  <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
    <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
      <h2 className="font-semibold text-zinc-900 dark:text-white">{title}</h2>
      {right}
    </div>
    {children}
  </section>
);

const Row: React.FC<{
  selected: boolean;
  onClick: () => void;
  control: React.ReactNode;
  name: string;
  description: string | null;
  price: string;
  role: 'radio' | 'checkbox';
}> = ({ selected, onClick, control, name, description, price, role }) => (
  <button
    type="button"
    role={role}
    aria-checked={selected}
    onClick={onClick}
    className={clsx(
      'w-full flex items-center gap-4 px-5 py-3.5 text-left border-t border-zinc-100 dark:border-zinc-800 first:border-t-0 transition-colors',
      selected ? 'bg-red-50 dark:bg-red-900/15' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
    )}
  >
    {control}
    <span className="flex-1 min-w-0">
      <span className="block font-semibold text-zinc-900 dark:text-white">{name}</span>
      {description && <span className="block text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{description}</span>}
    </span>
    <span className="font-bold text-zinc-900 dark:text-white whitespace-nowrap">{price}</span>
  </button>
);

const Radio: React.FC<{ on: boolean }> = ({ on }) => (
  <span
    className={clsx(
      'w-[18px] h-[18px] rounded-full shrink-0 border-2 transition-all',
      on ? 'border-[6px] border-red-600' : 'border-zinc-300 dark:border-zinc-600'
    )}
  />
);

const Box: React.FC<{ on: boolean }> = ({ on }) => (
  <span
    className={clsx(
      'w-[18px] h-[18px] rounded-[5px] shrink-0 border-2 flex items-center justify-center transition-colors',
      on ? 'bg-red-600 border-red-600 text-white' : 'border-zinc-300 dark:border-zinc-600'
    )}
  >
    {on && <Check size={12} strokeWidth={3} />}
  </span>
);
