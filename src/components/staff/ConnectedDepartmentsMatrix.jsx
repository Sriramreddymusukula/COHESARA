import { Lock, Network } from 'lucide-react';
import { StatusBadge } from '../StatusBadge';
import { isConfidentialTeam } from '../../utils/caseHelpers';

export function ConnectedDepartmentsMatrix({ caseItem, activeRole }) {
  if (!caseItem) return null;

  return (
    <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0f2942]">
          <Network className="h-4 w-4 text-teal-600" />
          <span>
            Connected Departments on {caseItem.id} ({caseItem.tasks.length} of 12)
          </span>
        </div>
        {caseItem.coordinator && (
          <span className="text-[11px] font-medium text-slate-600">
            Coordinator: {caseItem.coordinator} ({caseItem.coordinatorTeam})
          </span>
        )}
      </div>

      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
        {caseItem.tasks.map((t) => {
          const isMine = t.team === activeRole;
          const hideSensitive = isConfidentialTeam(t.team) && t.team !== activeRole;
          return (
            <div
              key={t.id}
              className={`rounded-xl border p-2.5 text-xs ${
                isMine ? 'border-teal-400 bg-white shadow-2xs' : 'border-slate-200 bg-white/85'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-semibold text-slate-900">
                  {t.team} {isMine && '(You)'}
                </span>
                <StatusBadge status={t.status} size="sm" />
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">Owner: {t.owner}</p>
              <p className="mt-1 line-clamp-1 text-[11px] text-slate-600">
                {hideSensitive ? (
                  <span className="inline-flex items-center gap-1 italic text-slate-400">
                    <Lock className="h-3 w-3" />
                    Clinical notes restricted to {t.team}
                  </span>
                ) : (
                  t.lastUpdate
                )}
              </p>
              <div className="mt-1.5 border-t border-slate-100 pt-1.5">
                <span className="text-[10px] text-slate-400">
                  Consent:{' '}
                  {caseItem.consentMap?.[t.team] === 'summary' ? 'Summary Only' : 'Full Story'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
