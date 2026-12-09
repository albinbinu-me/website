'use client';

import { Printer } from 'lucide-react';

const PRINT_LABEL = 'Print / Save Receipt';

export function PrintReceiptButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-5 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-[#efe9db] print:hidden"
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>{PRINT_LABEL}</span>
    </button>
  );
}
