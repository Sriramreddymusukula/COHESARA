import { useState } from 'react';
import { Check, PlusCircle, XCircle } from 'lucide-react';
import { UrgencyBadge } from '../StatusBadge';

export function IncomingReferralsBanner({
  incomingReferrals,
  isCoordinatorView,
  activeRole,
  handleSelectCase,
  respondToReferral,
  setStatusFilter,
}) {
  const [decisionReasons, setDecisionReasons] = useState({});
  const [referralErrors, setReferralErrors] = useState({});

  if (incomingReferrals.length === 0) return null;

  return (
    <section className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0f2942]">
          <PlusCircle className="h-4 w-4 text-teal-600" />
          <span>
            {isCoordinatorView
              ? `Pending Warm Referrals Across Teams (${incomingReferrals.length})`
              : `Incoming Warm Referrals for ${activeRole} (${incomingReferrals.length})`}
          </span>
        </div>
        <span className="hidden text-[11px] text-slate-500 sm:inline">
          {isCoordinatorView
            ? 'Waiting for receiving department via Switch Portal'
            : 'Accepting joins the existing Case ID'}
        </span>
      </div>

      <div className="mt-3 grid gap-2.5 md:grid-cols-2">
        {incomingReferrals.map(({ caseItem, referral }) => (
          <div
            key={referral.id}
            className="rounded-xl border border-blue-200 bg-white p-3.5 text-xs shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-[#0f2942]">
                {caseItem.id} • {caseItem.studentName}
              </span>
              <UrgencyBadge urgency={caseItem.priority || caseItem.urgency} />
            </div>
            <p className="mt-1 text-slate-600">
              <strong>Handoff:</strong> {referral.fromTeam} → <strong>{referral.toTeam}</strong>
            </p>
            <p className="mt-1 rounded-lg bg-slate-50 p-2 text-slate-700">{referral.reason}</p>

            {isCoordinatorView ? (
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  Awaiting {referral.toTeam} response
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectCase(caseItem.id)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Inspect Case
                </button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={decisionReasons[referral.id] || ''}
                  onChange={(e) => {
                    setDecisionReasons((prev) => ({
                      ...prev,
                      [referral.id]: e.target.value,
                    }));
                    if (referralErrors[referral.id]) {
                      setReferralErrors((prev) => ({
                        ...prev,
                        [referral.id]: undefined,
                      }));
                    }
                  }}
                  placeholder="Acceptance note (optional) or rejection reason (required to reject)..."
                  className="mt-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                {referralErrors[referral.id] && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600" role="alert">
                    {referralErrors[referral.id]}
                  </p>
                )}

                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      respondToReferral({
                        caseId: caseItem.id,
                        referralId: referral.id,
                        decision: 'Accepted',
                        decisionReason: decisionReasons[referral.id],
                        actorRole: activeRole,
                      });
                      setStatusFilter('All');
                      handleSelectCase(caseItem.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Accept Referral
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const reason = (decisionReasons[referral.id] || '').trim();
                      if (!reason) {
                        setReferralErrors((prev) => ({
                          ...prev,
                          [referral.id]: 'Please enter a reason before rejecting this referral.',
                        }));
                        return;
                      }
                      respondToReferral({
                        caseId: caseItem.id,
                        referralId: referral.id,
                        decision: 'Rejected',
                        decisionReason: reason,
                        actorRole: activeRole,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
