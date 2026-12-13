import { useState } from 'react';
import { LifeBuoy, PhoneCall, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react';

export function CrisisSupportBar() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      role="region"
      aria-label="Urgent crisis support resources"
      className="crisis-bar border-b border-rose-200/80 bg-rose-50/90 text-rose-950"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800">
            <LifeBuoy className="h-3.5 w-3.5 shrink-0" />
            <span>Need urgent help?</span>
          </span>
          <span className="text-rose-900">
            24/7 confidential human support is always available:
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-2.5 py-0.5 font-semibold text-rose-900">
            <PhoneCall className="h-3 w-3 text-rose-700" />
            <span>Tele-MANAS:</span>
            <a className="underline-offset-2 hover:underline focus-visible:underline" href="tel:14416">
              14416
            </a>
          </span>
          <span className="hidden items-center gap-1 rounded-full border border-rose-200 bg-white px-2.5 py-0.5 font-semibold text-rose-900 sm:inline-flex">
            Campus Crisis Desk: ext. 5555
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="crisis-contact-details"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
        >
          <span>{expanded ? 'Hide crisis options' : 'All crisis contacts'}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      <div
        id="crisis-contact-details"
        hidden={!expanded}
        className="border-t border-rose-200/70 bg-white/80"
      >
        <div className="mx-auto grid max-w-7xl gap-3 px-4 py-3 text-xs sm:grid-cols-3 sm:px-6">
          <div className="rounded-xl border border-rose-200 bg-white p-3">
            <p className="font-bold text-rose-900">Tele-MANAS 24/7 Helpline (India)</p>
            <p className="mt-0.5 text-slate-600">
              Free, confidential 24/7 Telugu &amp; multilingual support at{' '}
              <a className="font-semibold underline underline-offset-2" href="tel:14416">
                <strong>14416</strong>
              </a>{' '}
              or{' '}
              <a className="font-semibold underline underline-offset-2" href="tel:18008914416">
                1800-891-4416
              </a>.
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-white p-3">
            <p className="font-bold text-rose-900">Campus Safeguarding &amp; Safe-Walk</p>
            <p className="mt-0.5 text-slate-600">
              Immediate on-campus human response at <strong>ext. 5555</strong> (Vidya Bhavan, Ground Floor).
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-white p-3">
            <p className="inline-flex items-center gap-1 font-bold text-rose-900">
              <MessageSquare className="h-3.5 w-3.5 text-rose-700" />
              Kiran Mental Health Helpline
            </p>
            <p className="mt-0.5 text-slate-600">
              Call{' '}
              <a className="font-semibold underline underline-offset-2" href="tel:18005990019">
                <strong>1800-599-0019</strong>
              </a>{' '}
              for 24/7 distress and crisis counselling.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
