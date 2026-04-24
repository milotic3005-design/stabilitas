import React, { useState, useCallback, useEffect } from 'react';
import { FlaskConical, ShieldAlert } from 'lucide-react';
import DrugSearchPanel from './components/DrugSearchPanel';
import CompatibilityMatrix from './components/CompatibilityMatrix';
import FlushProtocol from './components/FlushProtocol';
import HistorySidebar from './components/HistorySidebar';
import DisclaimerModal from './components/DisclaimerModal';
import { checkCompatibility, getFlushSequence } from './services/api';

function App() {
  const [manifold, setManifold] = useState([]);
  const [temperature, setTemperature] = useState(25);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [flushData, setFlushData] = useState(null);

  const handleCheck = useCallback(async () => {
    if (manifold.length < 2) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setFlushData(null);
    try {
      const data = await checkCompatibility(manifold, temperature);
      setResult(data);
      setHistoryRefreshKey((n) => n + 1);
      if (data.pairs?.some((p) => p.grade === 'C')) {
        try {
          const flush = await getFlushSequence(manifold.map((d) => d.id));
          setFlushData(flush);
        } catch {
          /* flush is best-effort; matrix is still useful */
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [manifold, temperature]);

  const handleClear = useCallback(() => {
    setManifold([]);
    setResult(null);
    setError(null);
    setFlushData(null);
  }, []);

  const handleRerunFromHistory = useCallback((drugs) => {
    setManifold(drugs);
    setResult(null);
    setFlushData(null);
    setError(null);
    setHistoryOpen(false);
  }, []);

  // Global Enter = submit when not inside the autocomplete search
  useEffect(() => {
    const handler = (e) => {
      if (e.key !== 'Enter') return;
      const tag = (e.target.tagName || '').toLowerCase();
      const role = e.target.getAttribute('role');
      if (role === 'listbox' || role === 'option') return;
      if (tag === 'textarea') return;
      if (tag === 'button') return; // native button Enter fires click
      if (manifold.length >= 2 && !loading) {
        e.preventDefault();
        handleCheck();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [manifold.length, loading, handleCheck]);

  const hasIncompatible = result?.pairs?.some((p) => p.grade === 'C');

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <DisclaimerModal />

      {/* ---------------- Header ---------------- */}
      <header className="bg-navy-950 text-white border-b-4 border-sky-500/80 shadow-lg no-print">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-md bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center shadow-inner">
            <FlaskConical className="w-6 h-6 text-white" strokeWidth={2.25} />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold tracking-tight leading-none font-sans">
              STABILITAS
            </h1>
            <p className="text-xs text-sky-200/90 mt-1 tracking-wide uppercase font-mono">
              IV Compatibility Decision Engine
            </p>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-300 font-mono">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Clinical reference · v0.1</span>
          </div>
        </div>
      </header>

      {/* ---------------- Main ---------------- */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-6">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-300 bg-red-50 text-red-900 px-4 py-3 text-sm flex items-start gap-3 no-print"
          >
            <ShieldAlert className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Request failed</p>
              <p className="text-red-800/90">{error}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
          <div className="md:col-span-2">
            <DrugSearchPanel
              manifold={manifold}
              onChange={setManifold}
              temperature={temperature}
              onTemperatureChange={setTemperature}
              onCheck={handleCheck}
              onClear={handleClear}
              loading={loading}
            />
          </div>

          <div className="md:col-span-3">
            <CompatibilityMatrix
              manifold={manifold}
              result={result}
              flushData={flushData}
              temperature={temperature}
              loading={loading}
            />
          </div>
        </div>

        {hasIncompatible && result && (
          <div className="mt-5">
            <FlushProtocol
              drugIds={manifold.map((d) => d.id)}
              drugNames={manifold.map((d) => d.name)}
              onData={setFlushData}
            />
          </div>
        )}
      </main>

      <HistorySidebar
        open={historyOpen}
        onToggle={() => setHistoryOpen((o) => !o)}
        refreshKey={historyRefreshKey}
        onRerun={handleRerunFromHistory}
      />

      {/* ---------------- Footer ---------------- */}
      <footer className="bg-navy-900 text-slate-400 text-xs py-4 no-print">
        <div className="max-w-[1440px] mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-2">
          <p className="font-mono">
            For clinical reference only. Always verify with primary literature.
          </p>
          <p className="text-slate-500 font-mono">
            STABILITAS · Clinical Pharmacy Lab
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
