import React, { useEffect, useState, useCallback } from 'react';
import { History, X, RotateCw, Loader2, ChevronRight } from 'lucide-react';
import { getQueryHistory, getDrug } from '../services/api';

const GRADE_COLOR = {
  A: 'bg-grade-A text-white',
  B: 'bg-grade-B text-white',
  C: 'bg-grade-C text-white',
  UNKNOWN: 'bg-grade-unknown text-white',
};

function worstGrade(resultSummary) {
  const grades = resultSummary?.grades || [];
  if (grades.includes('C')) return 'C';
  if (grades.includes('B')) return 'B';
  if (grades.includes('UNKNOWN')) return 'UNKNOWN';
  if (grades.includes('A')) return 'A';
  return 'UNKNOWN';
}

function relativeTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString();
}

export default function HistorySidebar({
  open,
  onToggle,
  refreshKey = 0,
  onRerun = () => {},
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [rerunning, setRerunning] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await getQueryHistory(20);
      setItems(rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const handleRerun = async (item) => {
    const drugs = Array.isArray(item.drugs_queried) ? item.drugs_queried : [];
    if (drugs.length === 0) return;
    setRerunning(item.id);
    try {
      const fullDrugs = await Promise.all(
        drugs.map(async (d) => {
          const row = await getDrug(d.drugId);
          return {
            id: row.id,
            name: row.name,
            rxcui: row.rxcui,
            is_vesicant: row.is_vesicant,
            ph_min: row.ph_min,
            ph_max: row.ph_max,
            concentration: d.concentration,
            diluent: d.diluent,
            unit: d.unit || 'mg/mL',
          };
        })
      );
      onRerun(fullDrugs);
    } catch (err) {
      setError(err.message);
    } finally {
      setRerunning(null);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={onToggle}
          aria-label="Open query history"
          className="no-print fixed right-0 top-24 bg-navy-900 text-white rounded-l-md shadow-lg px-2 py-3 hover:bg-navy-800 z-30 flex flex-col items-center gap-1"
        >
          <History className="w-4 h-4" />
          <span className="text-[10px] font-mono uppercase tracking-wide [writing-mode:vertical-rl] rotate-180">
            History
          </span>
        </button>
      )}

      <aside
        aria-label="Query history"
        className={`no-print fixed top-0 right-0 h-full w-80 max-w-[85vw] bg-white shadow-2xl border-l border-slate-200 z-40 transform transition-transform duration-300 flex flex-col ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-4 py-3 bg-navy-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-sky-300" />
            <h2 className="text-xs font-semibold uppercase tracking-widest font-mono text-sky-300">
              Query History
            </h2>
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label="Close history"
            className="text-slate-300 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-10 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin mr-2 text-sky-600" />
              Loading…
            </div>
          )}
          {error && (
            <div className="m-3 rounded-md border border-red-200 bg-red-50 text-red-800 text-xs px-3 py-2">
              {error}
            </div>
          )}
          {!loading && !error && items.length === 0 && (
            <p className="text-xs text-slate-400 italic p-6 text-center">
              No previous queries yet.
            </p>
          )}
          <ul className="divide-y divide-slate-200">
            {items.map((item) => {
              const grade = worstGrade(item.result_summary);
              const drugs = Array.isArray(item.drugs_queried)
                ? item.drugs_queried
                : [];
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleRerun(item)}
                    className="w-full text-left p-3 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-sky-500 flex items-start gap-2"
                  >
                    <span
                      className={`inline-flex items-center justify-center text-[10px] font-mono font-bold w-6 h-6 rounded flex-shrink-0 ${GRADE_COLOR[grade]}`}
                    >
                      {grade === 'UNKNOWN' ? '?' : grade}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-mono text-slate-500 mb-0.5">
                        {relativeTime(item.queried_at)} ·{' '}
                        {item.queried_by || 'anonymous'}
                      </div>
                      <div className="text-xs text-slate-800 break-words line-clamp-2">
                        {drugs.length > 0
                          ? drugs
                              .map((d) => `#${d.drugId} @ ${d.concentration} mg/mL`)
                              .join(', ')
                          : '—'}
                      </div>
                    </div>
                    {rerunning === item.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-sky-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <RotateCw className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="px-3 py-2 border-t border-slate-200 bg-slate-50 flex justify-between items-center text-[11px] text-slate-500 font-mono">
          <span>{items.length} entries</span>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1 hover:text-navy-900"
          >
            <ChevronRight className="w-3 h-3" /> refresh
          </button>
        </div>
      </aside>
    </>
  );
}
