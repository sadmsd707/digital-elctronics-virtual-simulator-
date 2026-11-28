import React from 'react';
import { BookOpen, Star } from 'lucide-react';
import type { ICDefinition } from '../../ics/schema';

interface ICCardProps {
  ic: ICDefinition;
  selected: boolean;
  onSelect: (icId: string) => void;
  onOpenDatasheet: (icId: string) => void;
}

/** Upright gray DIP chip icon matching the palette card design. */
function DipChipGlyph({ pinCount }: { pinCount: number }) {
  const sidePins = pinCount / 2;
  const height = 26;
  const step = (height - 6) / Math.max(1, sidePins - 1);

  return (
    <svg
      width={22}
      height={30}
      viewBox="0 0 22 30"
      className="shrink-0"
      aria-hidden="true"
    >
      {Array.from({ length: sidePins }, (_, i) => {
        const y = 5 + i * step;
        return (
          <g key={i}>
            <rect x={1} y={y - 0.8} width={4} height={1.6} rx={0.4} fill="#9ca3af" />
            <rect x={17} y={y - 0.8} width={4} height={1.6} rx={0.4} fill="#9ca3af" />
          </g>
        );
      })}
      <rect x={4.5} y={2} width={13} height={26} rx={1.5} fill="#9ca3af" />
      <path d="M 9 2 A 2 2 0 0 0 13 2 Z" fill="#6b7280" />
    </svg>
  );
}

export const ICCard: React.FC<ICCardProps> = ({
  ic,
  selected,
  onSelect,
  onOpenDatasheet,
}) => {
  const fullTooltip = `${ic.id} - ${ic.description}`;

  const cardClasses = ic.premium
    ? selected
      ? 'border-amber-400 bg-amber-50 shadow-sm ring-1 ring-amber-300 dark:border-amber-400 dark:bg-amber-950/40 dark:ring-amber-500/40'
      : 'border-slate-300 bg-white hover:border-amber-400 hover:bg-amber-50/75 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-amber-500/60 dark:hover:bg-amber-950/30'
    : selected
      ? 'border-sky-400 bg-sky-50 shadow-sm ring-1 ring-sky-300 dark:border-sky-400 dark:bg-sky-950/40 dark:ring-sky-500/40'
      : 'border-slate-300 bg-white hover:border-sky-300 hover:bg-sky-50/60 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-sky-500/60 dark:hover:bg-slate-800';

  return (
    <div
      title={fullTooltip}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('application/x-ic-type', ic.id);
        e.dataTransfer.effectAllowed = 'copy';
      }}
      onClick={() => onSelect(ic.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(ic.id);
        }
      }}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      className={`group relative flex cursor-pointer flex-col justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${cardClasses}`}
    >
      <div className="flex items-center gap-2.5 pr-4">
        <DipChipGlyph pinCount={ic.pins.length} />
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[13px] font-bold leading-tight text-slate-900 dark:text-slate-100">
            {ic.id}
          </div>
          <p className="mt-0.5 truncate text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            {ic.description}
          </p>
        </div>
      </div>

      {ic.premium && (
        <Star
          className="absolute top-2.5 right-2.5 h-3.5 w-3.5 fill-amber-400 text-amber-400"
          aria-label="Advanced IC"
        />
      )}

      <div className="flex items-center justify-between border-t border-slate-200/70 pt-1.5 dark:border-slate-700/60">
        <span className="font-mono text-[10px] font-medium text-slate-400 dark:text-slate-500">
          {ic.package}
        </span>
        <button
          type="button"
          title={`View ${ic.id} pinout & datasheet`}
          aria-label={`View ${ic.id} datasheet`}
          onClick={(e) => {
            e.stopPropagation();
            onOpenDatasheet(ic.id);
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 transition-colors hover:border-sky-300 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Datasheet</span>
        </button>
      </div>
    </div>
  );
};
