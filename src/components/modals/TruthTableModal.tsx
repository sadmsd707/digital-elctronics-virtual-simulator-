import React, { useMemo } from 'react';
import { generateTruthTables } from '../../engine/truthTable';
import type { ICDefinition } from '../../ics/schema';

interface TruthTablePanelProps {
  ic: ICDefinition;
}

export const TruthTablePanel: React.FC<TruthTablePanelProps> = ({ ic }) => {
  const sections = useMemo(() => generateTruthTables(ic), [ic]);

  if (sections.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
      <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
        Auto-Generated Truth Table
      </h3>
      {sections.map((section, idx) => (
        <div key={idx} className="space-y-1.5">
          <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            {section.title} ({section.rows.length} rows)
          </div>
          <div className="max-h-52 overflow-auto rounded border border-slate-200 dark:border-slate-800">
            <table className="w-full border-collapse text-center font-mono text-[11px]">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">
                <tr>
                  {section.columns.map((col) => (
                    <th
                      key={col.pinNumber}
                      className={`px-2 py-1 font-bold ${
                        col.direction === 'input'
                          ? 'text-sky-700 dark:text-sky-300'
                          : 'border-l border-slate-200 text-emerald-700 dark:border-slate-700 dark:text-emerald-300'
                      }`}
                    >
                      {col.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {section.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-t border-slate-100 odd:bg-white even:bg-slate-50/70 dark:border-slate-800 dark:odd:bg-slate-900 dark:even:bg-slate-950/40"
                  >
                    {row.map((val, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-2 py-0.5 ${
                          section.columns[cIdx]?.direction === 'output'
                            ? 'border-l border-slate-100 font-bold dark:border-slate-800'
                            : ''
                        } ${
                          val === '1'
                            ? 'text-red-600 dark:text-red-400'
                            : val === '0'
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-amber-600'
                        }`}
                      >
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
};
