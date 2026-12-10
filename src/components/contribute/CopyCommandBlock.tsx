'use client';

import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';

interface CopyCommandBlockProps {
  label?: string;
  command: string;
}

export function CopyCommandBlock({ label, command }: CopyCommandBlockProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(command);
      } else {
        const el = document.createElement('textarea');
        el.value = command;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        el.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors cleanly
    }
  }

  return (
    <div className="rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#0f172a] dark:bg-[#080a10] text-slate-100 overflow-hidden shadow-2xs">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/90 bg-slate-900/90 dark:bg-[#0d111a]">
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
          <Terminal className="w-3.5 h-3.5 text-[#7aa2ff]" />
          <span>{label ?? 'Terminal'}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${label ?? 'command'}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="px-4 py-3 text-xs sm:text-[13px] font-mono leading-relaxed overflow-x-auto text-slate-100">
        <code>{command}</code>
      </pre>
    </div>
  );
}
