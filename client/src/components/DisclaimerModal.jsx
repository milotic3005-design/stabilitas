import React, { useEffect, useState } from 'react';
import { Dialog } from '@headlessui/react';
import { ShieldAlert } from 'lucide-react';

const STORAGE_KEY = 'stabilitas:disclaimer-accepted-v1';

export default function DisclaimerModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  const accept = () => {
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      /* ignore quota / privacy-mode errors */
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onClose={() => {}} className="relative z-50">
      <div className="fixed inset-0 bg-navy-950/80 backdrop-blur-sm" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="w-full max-w-lg bg-white rounded-lg shadow-2xl border-t-4 border-amber-500">
          <div className="px-6 pt-6 pb-4 flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
              <ShieldAlert className="w-6 h-6 text-amber-700" />
            </div>
            <div>
              <Dialog.Title className="text-lg font-bold text-navy-900 font-sans">
                Clinical Use Disclaimer
              </Dialog.Title>
              <Dialog.Description className="text-sm text-slate-700 mt-2 leading-relaxed">
                STABILITAS provides clinical reference data for educational and
                professional use. Always verify compatibility data with primary
                literature (Trissel's, King Guide) before patient administration.
                This tool does not replace clinical pharmacist judgment.
              </Dialog.Description>
            </div>
          </div>
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 rounded-b-lg flex justify-end">
            <button
              type="button"
              onClick={accept}
              autoFocus
              className="bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm px-5 py-2.5 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              I Understand — Proceed
            </button>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
