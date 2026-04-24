import React from 'react';
import { Disclosure } from '@headlessui/react';
import {
  ShieldCheck,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Loader2,
  BookOpen,
  FileDown,
} from 'lucide-react';
import { exportReportPdf } from '../services/pdf';

const GRADE_STYLE = {
  A: {
    bg: 'bg-grade-A',
    text: 'text-white',
    border: 'border-grade-A-dark',
    Icon: CheckCircle2,
    label: 'Compatible',
    short: '✓ Compatible',
  },
  B: {
    bg: 'bg-grade-B',
    text: 'text-white',
    border: 'border-grade-B-dark',
    Icon: AlertTriangle,
    label: 'Conditional',
    short: '⚠ Conditional',
  },
  C: {
    bg: 'bg-grade-C',
    text: 'text-white',
    border: 'border-grade-C-dark',
    Icon: XCircle,
    label: 'Incompatible',
    short: '✗ Incompatible',
  },
  UNKNOWN: {
    bg: 'bg-grade-unknown',
    text: 'text-white',
    border: 'border-slate-700',
    Icon: HelpCircle,
    label: 'No Data',
    short: '? No Data',
  },
};

function pairKey(a, b) {
  return [a, b].sort().join('||');
}

export default function CompatibilityMatrix({
  manifold = [],
  result = null,
  flushData = null,
  temperature = 25,
  loading = false,
}) {
  const pairs = result?.pairs || [];
  const pairIndex = new Map();
  for (const p of pairs) {
    pairIndex.set(pairKey(p.drugA, p.drugB), p);
  }

  return (
    <div className="bg-white rounded-lg shadow-panel border border-slate-200 flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-200 bg-navy-900 text-white rounded-t-lg flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest font-mono text-sky-300">
            Compatibility Matrix
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Pairwise Y-site compatibility against studied concentration ranges.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {result?.overall && (
            <OverallBadge grade={result.overall} label={result.overallLabel} />
          )}
          {result && (
            <button
              type="button"
              onClick={() =>
                exportReportPdf({ manifold, result, flushData, temperature })
              }
              className="inline-flex items-center gap-1.5 bg-white text-navy-900 px-3 py-1 rounded text-xs font-semibold hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400"
              aria-label="Export report as PDF"
            >
              <FileDown className="w-3.5 h-3.5" />
              Export PDF
            </button>
          )}
        </div>
      </div>

      <div className="p-4 flex-1">
        {loading && <Loading />}

        {!loading && !result && (
          <Empty
            drugCount={manifold.length}
            message={
              manifold.length < 2
                ? 'Add at least two drugs to the manifold, then click Check Compatibility.'
                : 'Click Check Compatibility to run the analysis.'
            }
          />
        )}

        {!loading && result && (
          <>
            <ConcentrationAlerts pairs={pairs} />

            <div className="overflow-x-auto mb-5 rounded-md border border-slate-200">
              <table className="w-full border-collapse text-xs font-mono">
                <thead>
                  <tr>
                    <th className="sticky left-0 bg-slate-50 border-b border-r border-slate-200 p-2"></th>
                    {manifold.map((d) => (
                      <th
                        key={d.id}
                        className="border-b border-r border-slate-200 p-2 bg-slate-50 text-left align-bottom min-w-[120px]"
                      >
                        <div className="text-slate-800 font-semibold text-[11px] leading-tight whitespace-normal break-words">
                          {d.name}
                        </div>
                        <div className="text-slate-500 text-[10px] mt-0.5">
                          {d.concentration} mg/mL · {d.diluent}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {manifold.map((row) => (
                    <tr key={row.id}>
                      <th className="sticky left-0 bg-slate-50 border-b border-r border-slate-200 p-2 text-left text-[11px] text-slate-800 font-semibold min-w-[140px]">
                        <div className="leading-tight break-words">{row.name}</div>
                        <div className="text-slate-500 font-normal text-[10px] mt-0.5">
                          {row.concentration} mg/mL · {row.diluent}
                        </div>
                      </th>
                      {manifold.map((col) => {
                        if (row.id === col.id) {
                          return (
                            <td
                              key={col.id}
                              className="border-b border-r border-slate-200 p-2 bg-slate-800"
                            >
                              <div className="text-white text-[10px] font-semibold text-center truncate">
                                {row.name.split(' ')[0]}
                              </div>
                            </td>
                          );
                        }
                        const p = pairIndex.get(pairKey(row.name, col.name));
                        const g = p?.grade || 'UNKNOWN';
                        const style = GRADE_STYLE[g];
                        const Icon = style.Icon;
                        return (
                          <td
                            key={col.id}
                            className={`border-b border-r border-slate-200 p-2 ${style.bg} ${style.text} align-middle`}
                          >
                            <div className="flex flex-col items-center gap-1">
                              <Icon className="w-4 h-4" strokeWidth={2.5} />
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-center leading-tight">
                                {style.label}
                              </span>
                              {p?.concentrationAlert && (
                                <span className="text-[9px] bg-yellow-300 text-black px-1 rounded font-bold uppercase">
                                  Conc Alert
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Legend />

            <div className="mt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2 font-mono">
                Pair Details
              </h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                {pairs.map((p, i) => (
                  <PairAccordion key={i} pair={p} />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function OverallBadge({ grade, label }) {
  const style = GRADE_STYLE[grade] || GRADE_STYLE.UNKNOWN;
  const Icon = style.Icon;
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded ${style.bg} ${style.text} text-xs font-semibold font-mono uppercase tracking-wide`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label || style.label}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500">
      <Loader2 className="w-8 h-8 animate-spin text-sky-600 mb-3" />
      <p className="text-sm">Checking compatibility…</p>
    </div>
  );
}

function Empty({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500 border-2 border-dashed border-slate-200 rounded-md">
      <ShieldCheck className="w-10 h-10 text-slate-300 mb-3" />
      <p className="text-sm max-w-xs">{message}</p>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
      {['A', 'B', 'C', 'UNKNOWN'].map((g) => {
        const s = GRADE_STYLE[g];
        const Icon = s.Icon;
        return (
          <span
            key={g}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded ${s.bg} ${s.text}`}
          >
            <Icon className="w-3 h-3" />
            {s.label}
          </span>
        );
      })}
    </div>
  );
}

function ConcentrationAlerts({ pairs }) {
  const alerts = pairs.filter((p) => p.concentrationAlert);
  if (alerts.length === 0) return null;
  return (
    <div className="mb-4 rounded-md border-2 border-amber-400 bg-amber-50 text-amber-950 overflow-hidden">
      <div className="px-4 py-2.5 bg-amber-400 text-amber-950 flex items-center gap-2 font-semibold text-sm">
        <AlertTriangle className="w-4 h-4" />
        CONCENTRATION ALERT · {alerts.length} pair{alerts.length > 1 ? 's' : ''}{' '}
        outside studied range
      </div>
      <ul className="divide-y divide-amber-300/50">
        {alerts.map((a, i) => (
          <li key={i} className="px-4 py-2 text-sm">
            <span className="font-semibold">
              {a.drugA} &harr; {a.drugB}:
            </span>{' '}
            requested concentration is outside the studied range.
            Compatibility data may not apply.
          </li>
        ))}
      </ul>
    </div>
  );
}

function PairAccordion({ pair }) {
  const style = GRADE_STYLE[pair.grade] || GRADE_STYLE.UNKNOWN;
  const Icon = style.Icon;
  return (
    <Disclosure>
      {({ open }) => (
        <div>
          <Disclosure.Button className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50 text-left">
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${style.bg} ${style.text}`}
            >
              <Icon className="w-3 h-3" />
              {style.label}
            </span>
            <span className="text-sm text-slate-800 font-medium flex-1 truncate">
              {pair.drugA} <span className="text-slate-400 mx-1">↔</span>{' '}
              {pair.drugB}
            </span>
            {pair.concentrationAlert && (
              <span className="text-[10px] font-mono bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded uppercase font-semibold">
                Conc Alert
              </span>
            )}
            {!pair.diluent_match && pair.studiedDiluent && (
              <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded uppercase">
                Diluent Δ
              </span>
            )}
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition ${
                open ? 'rotate-180' : ''
              }`}
            />
          </Disclosure.Button>
          <Disclosure.Panel className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs space-y-2">
            <DetailRow label="Diluent match">
              {pair.studiedDiluent ? (
                pair.diluent_match ? (
                  <span className="text-green-700 font-medium">
                    ✓ Matches studied diluent ({pair.studiedDiluent})
                  </span>
                ) : (
                  <span className="text-amber-800 font-medium">
                    ✗ Studied in {pair.studiedDiluent}, user selected a
                    different diluent
                  </span>
                )
              ) : (
                <span className="text-slate-500">Not specified</span>
              )}
            </DetailRow>
            <DetailRow label="Concentration">
              {pair.concentrationAlert ? (
                <span className="text-red-700 font-medium">
                  Outside studied range
                </span>
              ) : (
                <span className="text-green-700">Within studied range</span>
              )}
            </DetailRow>
            {(pair.studiedTempC != null || pair.studiedHours != null) && (
              <DetailRow label="Study conditions">
                <span className="font-mono">
                  {pair.studiedTempC != null ? `${pair.studiedTempC}°C` : '—'} ·{' '}
                  {pair.studiedHours != null ? `${pair.studiedHours} h` : '—'}
                </span>
              </DetailRow>
            )}
            {pair.source && (
              <DetailRow label="Source">
                <span className="flex items-center gap-1 text-slate-700">
                  <BookOpen className="w-3 h-3" />
                  <span className="font-mono">{pair.source}</span>
                </span>
              </DetailRow>
            )}
            {pair.notes && (
              <DetailRow label="Clinical notes">
                <span className="text-slate-700">{pair.notes}</span>
              </DetailRow>
            )}
          </Disclosure.Panel>
        </div>
      )}
    </Disclosure>
  );
}

function DetailRow({ label, children }) {
  return (
    <div className="flex gap-3">
      <div className="w-36 flex-shrink-0 text-slate-500 font-mono uppercase text-[10px] pt-0.5">
        {label}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}
