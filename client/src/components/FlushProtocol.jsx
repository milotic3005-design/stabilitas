import React, { useEffect, useState } from 'react';
import { Droplets, Printer, Loader2, AlertTriangle, Pill, RotateCw } from 'lucide-react';
import { getFlushSequence } from '../services/api';

export default function FlushProtocol({
  drugIds = [],
  drugNames = [],
  data: externalData = null,
  onData = () => {},
}) {
  const [data, setData] = useState(externalData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (externalData) {
      setData(externalData);
      return;
    }
    let cancelled = false;
    async function run() {
      if (!drugIds || drugIds.length < 2) return;
      setLoading(true);
      setError(null);
      try {
        const result = await getFlushSequence(drugIds);
        if (!cancelled) {
          setData(result);
          onData(result);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drugIds.join(','), externalData]);

  return (
    <div className="bg-white rounded-lg shadow-panel border-2 border-amber-400 print-container">
      <div className="px-5 py-3 bg-amber-400 text-amber-950 rounded-t-md flex items-center justify-between no-print">
        <div className="flex items-center gap-2">
          <Droplets className="w-5 h-5" />
          <h2 className="text-sm font-bold uppercase tracking-widest font-mono">
            Recommended Flush Sequencing Protocol
          </h2>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 bg-amber-950 text-amber-50 px-3 py-1.5 rounded text-xs font-semibold hover:bg-black transition focus:outline-none focus:ring-2 focus:ring-white"
        >
          <Printer className="w-3.5 h-3.5" />
          Print Protocol
        </button>
      </div>

      <div className="hidden print:block px-5 py-3 border-b-2 border-black">
        <h2 className="text-lg font-bold">STABILITAS — Flush Sequencing Protocol</h2>
        <p className="text-xs mt-1">
          Generated {new Date().toLocaleString()} · For clinical reference only.
        </p>
      </div>

      <div className="p-5">
        {loading && (
          <div className="flex items-center justify-center py-8 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-amber-600 mr-2" />
            <span className="text-sm">Generating flush sequence…</span>
          </div>
        )}

        {error && (
          <div className="rounded-md border border-red-300 bg-red-50 text-red-900 px-3 py-2 text-sm flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Could not generate flush sequence</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && data && (
          <>
            {data.order && data.order.length > 0 && (
              <div className="mb-4 text-xs font-mono text-slate-600">
                <span className="uppercase tracking-wide text-slate-500">
                  Recommended order:
                </span>{' '}
                {data.order.join(' → ')}
              </div>
            )}

            {data.conflicts && data.conflicts.length > 0 && (
              <div className="mb-4 rounded-md border border-red-300 bg-red-50 text-red-900 px-3 py-2 text-sm print-break-inside-avoid">
                <p className="font-semibold flex items-center gap-1.5 mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  Grade C incompatibilities detected ({data.conflicts.length})
                </p>
                <ul className="list-disc list-inside text-xs space-y-0.5">
                  {data.conflicts.map((c, i) => (
                    <li key={i}>
                      {c.drugA} &harr; {c.drugB}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <ol className="space-y-2">
              {data.sequence?.map((step) => (
                <li
                  key={step.position}
                  className={`flex gap-3 p-3 rounded-md border print-break-inside-avoid ${
                    step.action === 'flush'
                      ? 'bg-sky-50 border-sky-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div
                    className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold font-mono text-sm ${
                      step.action === 'flush'
                        ? 'bg-sky-600 text-white'
                        : 'bg-navy-900 text-white'
                    }`}
                  >
                    {step.position}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {step.action === 'flush' ? (
                        <>
                          <RotateCw className="w-4 h-4 text-sky-600" />
                          <span className="font-semibold text-sky-900">
                            Flush — {step.flushSolution}
                            {step.volume_mL ? ` · ${step.volume_mL} mL` : ''}
                          </span>
                        </>
                      ) : (
                        <>
                          <Pill className="w-4 h-4 text-navy-700" />
                          <span className="font-semibold text-slate-900">
                            Infuse — {step.drug}
                          </span>
                        </>
                      )}
                    </div>
                    {step.rationale && (
                      <p className="text-xs text-slate-600 mt-1 leading-snug">
                        {step.rationale}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>

            <p className="text-[11px] text-slate-500 mt-4 italic print-break-inside-avoid">
              Protocol generated by STABILITAS. Confirm all flush volumes and
              solutions against institutional policy and current primary
              literature (Trissel's, King Guide) before administration.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
