import React, { useMemo, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen, Search, Star } from 'lucide-react';
import { IC_LIST } from '../../ics';
import type { ICCategory } from '../../ics/schema';
import { useUIStore } from '../../store/uiStore';
import { ICCard } from './ICCard';

const CATEGORIES: readonly ('All' | ICCategory)[] = [
  'All',
  'Gates',
  'Flip-flops',
  'Counters',
  'Decoders/Mux',
  'Arithmetic',
  'Shift registers',
];

export const ICPalette: React.FC = () => {
  const [tier, setTier] = useState<'all' | 'basic' | 'advanced'>('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | ICCategory>('All');

  const paletteOpen = useUIStore((s) => s.paletteOpen);
  const togglePalette = useUIStore((s) => s.togglePalette);
  const placingIcType = useUIStore((s) => s.placingIcType);
  const setPlacingIcType = useUIStore((s) => s.setPlacingIcType);
  const setDatasheetIcId = useUIStore((s) => s.setDatasheetIcId);

  const handleCategoryClick = (cat: 'All' | ICCategory) => {
    setCategory(cat);
    if (cat === 'All') return;
    // If current tier has zero matches for this category (e.g. Basic has no Flip-flops),
    // automatically switch to Advanced/All so the user immediately sees matching ICs.
    const hasMatchInCurrentTier = IC_LIST.some((ic) => {
      if (tier === 'basic' && ic.premium) return false;
      if (tier === 'advanced' && !ic.premium) return false;
      return ic.category === cat;
    });
    if (!hasMatchInCurrentTier) {
      setTier('all');
    }
  };

  const filteredICs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return IC_LIST.filter((ic) => {
      if (!q) {
        if (tier === 'basic' && ic.premium) return false;
        if (tier === 'advanced' && !ic.premium) return false;
      }
      if (category !== 'All' && ic.category !== category) return false;
      if (!q) return true;
      const matchesAlias = ic.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false;
      return (
        ic.id.toLowerCase().includes(q) ||
        ic.description.toLowerCase().includes(q) ||
        ic.category.toLowerCase().includes(q) ||
        matchesAlias
      );
    });
  }, [category, search, tier]);

  const basicICs = useMemo(() => filteredICs.filter((ic) => !ic.premium), [filteredICs]);
  const advancedICs = useMemo(() => filteredICs.filter((ic) => ic.premium), [filteredICs]);

  const basicCount = IC_LIST.filter((ic) => !ic.premium).length;
  const advancedCount = IC_LIST.filter((ic) => ic.premium).length;

  if (!paletteOpen) {
    return (
      <div className="flex h-full shrink-0 flex-col items-center border-r border-slate-200 bg-white py-3 px-1.5 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={togglePalette}
          className="flex flex-col items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-2.5 text-slate-700 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          title="Open IC Selection Panel"
          aria-label="Open IC Selection Panel"
        >
          <PanelLeftOpen className="h-4 w-4" />
          <span className="text-[10px] font-bold tracking-wider uppercase [writing-mode:vertical-rl]">
            Open ICs ({IC_LIST.length})
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="74-Series IC Palette"
      className="flex h-full w-80 shrink-0 flex-col border-r border-slate-200 bg-white xl:w-96 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold tracking-wider text-slate-600 uppercase dark:text-slate-400">
              74-Series IC Palette
            </h2>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              {filteredICs.length}/{IC_LIST.length}
            </span>
          </div>
          <button
            type="button"
            onClick={togglePalette}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            title="Close IC Selection Panel"
            aria-label="Close IC Selection Panel"
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
            <span>Hide</span>
          </button>
        </div>

        {/* All / Basic / Advanced Tabs */}
        <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTier('all')}
            className={`cursor-pointer rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
              tier === 'all'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            All ({IC_LIST.length})
          </button>
          <button
            type="button"
            onClick={() => setTier('basic')}
            className={`cursor-pointer rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
              tier === 'basic'
                ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-700 dark:text-sky-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Basic ({basicCount})
          </button>
          <button
            type="button"
            onClick={() => setTier('advanced')}
            className={`flex cursor-pointer items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
              tier === 'advanced'
                ? 'bg-amber-100 text-amber-800 shadow-xs dark:bg-amber-900/50 dark:text-amber-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
            Adv ({advancedCount})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 74LS85, 74HC191, counter..."
            aria-label="Search ICs"
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {/* Category Filter */}
        <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Category filter">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryClick(cat)}
              aria-pressed={category === cat}
              className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                category === cat
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Grid (shows Basic and Advanced sections cleanly) */}
      <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/60 p-2.5 dark:bg-slate-950/30">
        {filteredICs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            No matching ICs found.
          </div>
        ) : (
          <>
            {basicICs.length > 0 && (
              <div>
                <div className="mb-1.5 px-0.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Basic ({basicICs.length})
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {basicICs.map((ic) => (
                    <ICCard
                      key={ic.id}
                      ic={ic}
                      selected={placingIcType === ic.id}
                      onSelect={(id) => setPlacingIcType(placingIcType === id ? null : id)}
                      onOpenDatasheet={(id) => setDatasheetIcId(id)}
                    />
                  ))}
                </div>
              </div>
            )}

            {advancedICs.length > 0 && (
              <div>
                <div className="mb-1.5 flex items-center gap-1 px-0.5 text-[11px] font-bold tracking-wide text-amber-700 uppercase dark:text-amber-400">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                  Advanced ({advancedICs.length})
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {advancedICs.map((ic) => (
                    <ICCard
                      key={ic.id}
                      ic={ic}
                      selected={placingIcType === ic.id}
                      onSelect={(id) => setPlacingIcType(placingIcType === id ? null : id)}
                      onOpenDatasheet={(id) => setDatasheetIcId(id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="border-t border-slate-200 px-3 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Click a card then click a Universal IC Socket (or drag) to insert. Hover card & click book icon for pinout.
      </div>
    </aside>
  );
};
