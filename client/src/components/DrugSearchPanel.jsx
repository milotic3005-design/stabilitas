import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, AlertTriangle, Thermometer, Snowflake, Loader2, Trash2, Play } from 'lucide-react';
import { searchDrugs } from '../services/api';

const DILUENTS = [
  { value: 'NS', label: '0.9% NaCl (NS)' },
  { value: 'D5W', label: '5% Dextrose (D5W)' },
  { value: 'LR', label: "Lactated Ringer's (LR)" },
  { value: 'SW', label: 'Sterile Water (SW)' },
  { value: 'D5NS', label: 'D5 + 0.9% NaCl (D5NS)' },
  { value: 'D5½NS', label: 'D5 + 0.45% NaCl (D5½NS)' },
];

export default function DrugSearchPanel({
  manifold = [],
  onChange = () => {},
  temperature = 25,
  onTemperatureChange = () => {},
  onCheck = () => {},
  onClear = () => {},
  loading = false,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const containerRef = useRef(null);

  // Debounced search (500 ms)
  const runSearch = useCallback(async (q) => {
    if (!q || q.trim().length < 1) {
      setResults([]);
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const rows = await searchDrugs(q);
      setResults(rows);
      setOpen(true);
      setActiveIdx(-1);
    } catch (err) {
      setSearchError(err.message);
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => runSearch(query), 500);
    return () => clearTimeout(handle);
  }, [query, runSearch]);

  // Close dropdown on outside click
  useEffect(() => {
    const onClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const addDrug = (drug) => {
    if (manifold.some((d) => d.id === drug.id)) {
      setQuery('');
      setResults([]);
      setOpen(false);
      return;
    }
    const entry = {
      id: drug.id,
      name: drug.name,
      rxcui: drug.rxcui,
      is_vesicant: drug.is_vesicant,
      ph_min: drug.ph_min,
      ph_max: drug.ph_max,
      concentration: drug.default_concentration_mg_ml ?? 1,
      diluent: 'NS',
      unit: 'mg/mL',
    };
    onChange([...manifold, entry]);
    setQuery('');
    setResults([]);
    setOpen(false);
    setActiveIdx(-1);
  };

  const removeDrug = (id) => onChange(manifold.filter((d) => d.id !== id));

  const updateField = (id, patch) =>
    onChange(manifold.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const onKeyDown = (e) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      addDrug(results[activeIdx]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setQuery('');
      setResults([]);
      setOpen(false);
      setActiveIdx(-1);
    }
  };

  const canCheck = manifold.length >= 2 && !loading;

  return (
    <div className="bg-white rounded-lg shadow-panel border border-slate-200 flex flex-col h-full">
      {/* Header strip */}
      <div className="px-4 py-3 border-b border-slate-200 bg-navy-900 text-white rounded-t-lg">
        <h2 className="text-xs font-semibold uppercase tracking-widest font-mono text-sky-300">
          Drug Manifold
        </h2>
        <p className="text-xs text-slate-300 mt-0.5">
          Add 2+ drugs to check Y-site compatibility.
        </p>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-4">
        {/* Search */}
        <div ref={containerRef} className="relative">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5 font-mono">
            Search
          </label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onFocus={() => query && setOpen(true)}
              onKeyDown={onKeyDown}
              placeholder="e.g. vancomycin, heparin, RxCUI..."
              className="w-full pl-9 pr-9 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-white"
              aria-autocomplete="list"
              aria-expanded={open}
            />
            {searching && (
              <Loader2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 animate-spin" />
            )}
            {!searching && query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchError && (
            <p className="text-xs text-red-600 mt-1">{searchError}</p>
          )}

          {open && results.length > 0 && (
            <ul className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-64 overflow-auto">
              {results.map((d, idx) => (
                <li
                  key={d.id}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addDrug(d);
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer flex items-center justify-between ${
                    idx === activeIdx ? 'bg-sky-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-slate-800 truncate">
                      {d.name}
                    </span>
                    {d.is_vesicant && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 bg-red-100 text-red-700 rounded uppercase">
                        Vesicant
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400 font-mono ml-2">
                    {d.rxcui || '—'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Temperature */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5 font-mono">
            Study Temperature
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onTemperatureChange(25)}
              className={`flex items-center justify-center gap-2 py-2 rounded-md border text-sm font-medium transition ${
                temperature === 25
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
              }`}
            >
              <Thermometer className="w-4 h-4" />
              25°C · Room
            </button>
            <button
              type="button"
              onClick={() => onTemperatureChange(4)}
              className={`flex items-center justify-center gap-2 py-2 rounded-md border text-sm font-medium transition ${
                temperature === 4
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
              }`}
            >
              <Snowflake className="w-4 h-4" />
              4°C · Refrig.
            </button>
          </div>
        </div>

        {/* Manifold list */}
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600 font-mono">
              Selected ({manifold.length})
            </h3>
            {manifold.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="text-xs text-slate-500 hover:text-red-600 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear all
              </button>
            )}
          </div>

          {manifold.length === 0 ? (
            <div className="flex-1 flex items-center justify-center min-h-32 border-2 border-dashed border-slate-200 rounded-md">
              <p className="text-xs text-slate-400 italic px-3 text-center">
                No drugs yet. Search above and select from the list.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {manifold.map((d) => (
                <li
                  key={d.id}
                  className="border border-slate-200 rounded-md p-3 bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0 flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-slate-800 truncate">
                        {d.name}
                      </span>
                      {d.is_vesicant && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 bg-red-600 text-white rounded uppercase">
                          <AlertTriangle className="w-3 h-3" />
                          Vesicant
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDrug(d.id)}
                      className="text-slate-400 hover:text-red-600 p-0.5"
                      aria-label={`Remove ${d.name}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-500 mb-0.5">
                        Concentration (mg/mL)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={d.concentration}
                        onChange={(e) =>
                          updateField(d.id, {
                            concentration: e.target.value === '' ? '' : parseFloat(e.target.value),
                          })
                        }
                        className="w-full px-2 py-1.5 text-sm border border-slate-300 rounded bg-white font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-500 mb-0.5">
                        Diluent
                      </label>
                      <select
                        value={d.diluent}
                        onChange={(e) => updateField(d.id, { diluent: e.target.value })}
                        className="w-full px-2 py-1.5 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      >
                        {DILUENTS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Actions */}
        <div className="pt-2 border-t border-slate-200 -mx-4 px-4 pb-0">
          <button
            type="button"
            onClick={onCheck}
            disabled={!canCheck}
            className={`w-full py-2.5 rounded-md text-sm font-semibold flex items-center justify-center gap-2 transition ${
              canCheck
                ? 'bg-sky-600 hover:bg-sky-700 text-white shadow-sm'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Check Compatibility
              </>
            )}
          </button>
          {manifold.length < 2 && (
            <p className="text-[11px] text-slate-500 mt-1.5 text-center font-mono">
              Add at least 2 drugs to enable check
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
