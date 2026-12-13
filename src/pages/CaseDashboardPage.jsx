import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FilePlus2,
  FolderOpen,
  HeartHandshake,
  Info,
  RotateCcw,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import { StatusBadge } from '../components/StatusBadge';
import { Timeline } from '../components/Timeline';
import {
  formatDate,
  formatDateTime,
  getPlainLanguageNextStep,
  getSmartReferralSuggestions,
} from '../utils/caseHelpers';
import {
  getStudentNeedDescription,
  getStudentNeedLabel,
} from '../utils/studentSupportCopy';

export function CaseDashboardPage() {
  const {
    currentUser,
    studentCases,
    connectPeerMentorNow,
    updateStudentConsent,
    submitStudentFeedback,
    reopenCaseForAssistance,
    initiateReferral,
    dismissSmartSuggestion,
  } = useUniConnect();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedCaseId = searchParams.get('case');

  const [selectedCaseId, setSelectedCaseId] = useState(
    requestedCaseId || studentCases[0]?.id || null
  );
  const [activeTab, setActiveTab] = useState('updates'); // 'updates' | 'sharing' | 'story'

  const [rating, setRating] = useState(5);
  const [addressed, setAddressed] = useState('Yes');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [reopenError, setReopenError] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);

  useEffect(() => {
    if (requestedCaseId && studentCases.some((c) => c.id === requestedCaseId)) {
      setSelectedCaseId(requestedCaseId);
    } else if (
      studentCases.length > 0 &&
      !studentCases.some((c) => c.id === selectedCaseId)
    ) {
      setSelectedCaseId(studentCases[0].id);
    }
  }, [requestedCaseId, studentCases, selectedCaseId]);

  if (!currentUser) return null;

  const activeCase =
    studentCases.find((c) => c.id === selectedCaseId) || studentCases[0] || null;

  const handleSelectCase = (id) => {
    setSelectedCaseId(id);
    setSearchParams({ case: id });
    setShowReopenBox(false);
    setReopenError('');
  };

  const referralSuggestions = activeCase ? getSmartReferralSuggestions(activeCase) : [];
  const hasPeerMentor = activeCase
    ? activeCase.tasks.some((t) => t.team === 'Peer Mentorship & Wellbeing')
    : false;

  const handleFeedbackSubmit = (e) => {
    e.preventDefault();
    if (!activeCase) return;
    submitStudentFeedback({
      caseId: activeCase.id,
      rating,
      addressed,
      comment: feedbackComment,
    });
    setFeedbackComment('');
  };

  const handleReopen = (e) => {
    e.preventDefault();
    if (!activeCase) return;
    if (reopenReason.trim().length < 5) {
      setReopenError(
        'Please describe what additional support you need (at least 5 characters).'
      );
      return;
    }
    setReopenError('');
    reopenCaseForAssistance({
      caseId: activeCase.id,
      reason: reopenReason,
      actorRole: 'Student',
      actorName: currentUser.name,
    });
    setReopenReason('');
    setShowReopenBox(false);
  };

  return (
    <div className="page-shell case-page mx-auto max-w-6xl px-4 py-7 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            My Support
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Updates for{' '}
            <span className="font-semibold text-slate-800">{currentUser.name}</span>{' '}
            ({currentUser.id})
          </p>
        </div>

        <Link
          to="/submit"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#163a5f]"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>New Support Request</span>
        </Link>
      </div>

      <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs text-teal-900">
        <Info className="h-4 w-4 shrink-0 text-teal-700" />
        <span>
          <strong>No need to repeat your story:</strong> All connected support teams coordinate around your single case while keeping clinical notes private.
        </span>
      </div>

      {studentCases.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <FolderOpen className="h-6 w-6" />
          </div>
          <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
            No conversations yet, {currentUser.name}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Tell us what is going on when you are ready. AI will help route your request to the right support teams.
          </p>
          <Link
            to="/submit"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <FilePlus2 className="h-4 w-4" />
            Start a conversation
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {studentCases.length > 1 && (
            <aside className="space-y-2.5 lg:col-span-4" aria-label="Your conversations">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Your conversations ({studentCases.length})
              </h2>
              {studentCases.map((c) => {
                const isActive = activeCase?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCase(c.id)}
                    aria-pressed={isActive}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                      isActive
                        ? 'border-[#0f2942] bg-white shadow-sm ring-2 ring-[#0f2942]/10'
                        : 'border-slate-200 bg-white/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0f2942]">
                        {c.id}
                      </span>
                      <StatusBadge status={c.overallStatus} size="sm" />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                      {c.description}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      {c.tasks.length} teams · {formatDate(c.createdAt)}
                    </p>
                  </button>
                );
              })}
            </aside>
          )}

          {activeCase && (
            <div
              className={`space-y-5 ${
                studentCases.length > 1 ? 'lg:col-span-8' : 'lg:col-span-12'
              }`}
            >
              {activeCase.hasCrisisFlag && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs leading-relaxed text-rose-950">
                  <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
                  <div>
                    <p className="text-sm font-bold text-rose-900">
                      A safeguarding specialist has been alerted
                    </p>
                    <p className="mt-0.5">
                      Safeguarding &amp; Crisis is prioritizing your request. Call{' '}
                      <strong>14416</strong> (Tele-MANAS) or Campus Crisis at <strong>ext. 5555</strong> anytime.
                    </p>
                  </div>
                </div>
              )}

              {/* Active Case Overview Card */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#0f2942] px-2.5 py-1 font-mono text-xs font-bold text-white">
                        {activeCase.id}
                      </span>
                      <StatusBadge status={activeCase.overallStatus} size="sm" />
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(activeCase.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Coordinated by <strong>{activeCase.coordinator}</strong> ({activeCase.tasks.length} connected teams)
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-700">
                      {activeCase.description}
                    </p>
                  </div>

                  <Link
                    to={`/progress/${activeCase.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span>See what happens next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Next Step & Expected Update */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 text-xs text-[#0f2942]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                      Your next step
                    </p>
                    <p className="mt-1 font-medium leading-relaxed">
                      {getPlainLanguageNextStep(activeCase)}
                    </p>
                  </div>

                  {activeCase.nextExpectedUpdate && activeCase.overallStatus !== 'Resolved' && (
                    <div
                      className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
                        activeCase.nextExpectedUpdate.isDelayed
                          ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                          : 'border-slate-200 bg-slate-50/70 text-slate-800'
                      }`}
                    >
                      {activeCase.nextExpectedUpdate.isDelayed ? (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      ) : (
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      )}
                      <div>
                        <p className="font-semibold">
                          Update from {getStudentNeedLabel(activeCase.nextExpectedUpdate.department)} by{' '}
                          {formatDate(activeCase.nextExpectedUpdate.expectedBy)}
                        </p>
                        <p className="mt-0.5 opacity-85">{activeCase.nextExpectedUpdate.note}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Clean 3-Tab Switcher */}
                <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                  {[
                    { id: 'updates', label: `Team Updates (${activeCase.tasks.length})` },
                    { id: 'sharing', label: 'Privacy & Additional Help' },
                    { id: 'story', label: 'Your Story & Timeline' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        activeTab === tab.id
                          ? 'bg-[#0f2942] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'updates' && (
                  <div className="mt-4 space-y-4">
                    {activeCase.overallStatus !== 'Resolved' && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                        <div className="text-xs">
                          <p className="font-semibold text-teal-900">
                            While You Wait — Immediate Peer Check-In
                          </p>
                          <p className="mt-0.5 text-slate-600">
                            Connect with a trained student peer mentor within 16 hours while specialist teams work on your case.
                          </p>
                        </div>
                        {!hasPeerMentor ? (
                          <button
                            type="button"
                            onClick={() => connectPeerMentorNow({ caseId: activeCase.id })}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            <Users className="h-3.5 w-3.5" />
                            Connect Peer Mentor Now
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Peer Mentor Connected
                          </span>
                        )}
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      {activeCase.tasks.map((task) => (
                        <div
                          key={task.id}
                          className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-teal-800">
                              {getStudentNeedLabel(task.team)}
                            </span>
                            <StatusBadge status={task.status} size="sm" />
                          </div>
                          <p className="mt-1.5 flex items-center gap-1 text-slate-500">
                            <UserCheck className="h-3.5 w-3.5" />
                            {task.owner}
                          </p>
                          {task.appliedSolution && (
                            <p className="mt-1.5 inline-block rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 border border-teal-200">
                              Solution: {task.appliedSolution}
                            </p>
                          )}
                          <p className="mt-2 rounded-xl bg-white p-2.5 text-slate-700">
                            {task.lastUpdate}
                          </p>
                          <p className="mt-2 text-[11px] text-slate-400">
                            Updated {formatDateTime(task.updatedAt)}
                          </p>
                        </div>
                      ))}
                    </div>

                    {(activeCase.sharedActionItems || []).length > 0 && (
                      <div className="rounded-2xl border border-slate-200 bg-[#f8f7f0] p-4">
                        <p className="text-xs font-semibold text-slate-700">
                          Practical steps in this conversation
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {activeCase.sharedActionItems.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center gap-2 text-xs text-slate-800"
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  item.completed ? 'bg-teal-600' : 'bg-amber-500'
                                }`}
                              />
                              <span>{item.title}</span>
                              <span className="text-slate-400">
                                ({item.completed ? 'Done' : 'In progress'})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'sharing' && (
                  <div className="mt-4 space-y-5">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Eye className="h-4 w-4 text-teal-600" />
                        <h2>Choose who sees your full story</h2>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Switch any team between your full description or a task-level summary.
                      </p>

                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        {activeCase.tasks.map((task) => {
                          const level = activeCase.consentMap?.[task.team] || 'full';
                          return (
                            <div
                              key={task.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                            >
                              <span className="font-semibold text-slate-800">
                                {getStudentNeedLabel(task.team)}
                              </span>
                              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateStudentConsent({
                                      caseId: activeCase.id,
                                      team: task.team,
                                      level: 'full',
                                    })
                                  }
                                  className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                                    level === 'full'
                                      ? 'bg-[#0f2942] text-white'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  Full Story
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateStudentConsent({
                                      caseId: activeCase.id,
                                      team: task.team,
                                      level: 'summary',
                                    })
                                  }
                                  className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                                    level === 'summary'
                                      ? 'bg-teal-600 text-white'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  Summary Only
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {(referralSuggestions.length > 0 || (activeCase.referrals || []).length > 0) && (
                      <div className="rounded-2xl border border-teal-200 bg-[#f5f7f0] p-4">
                        <p className="text-xs font-bold uppercase tracking-wide text-teal-800">
                          Optional Support Suggestions
                        </p>
                        {(activeCase.referrals || []).length > 0 && (
                          <div className="mt-2 space-y-1.5">
                            {activeCase.referrals.map((r) => (
                              <div
                                key={r.id}
                                className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                              >
                                <strong>{getStudentNeedLabel(r.toTeam)}</strong> ·{' '}
                                {r.status === 'Pending'
                                  ? 'Waiting for team reply'
                                  : r.status === 'Accepted'
                                  ? 'Joined your conversation'
                                  : 'Declined'}
                                {r.decisionReason && (
                                  <p className="mt-0.5 text-slate-500">{r.decisionReason}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        {referralSuggestions.length > 0 && (
                          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                            {referralSuggestions.map((s) => (
                              <div
                                key={s.team}
                                className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                              >
                                <p className="font-semibold text-slate-900">
                                  {getStudentNeedLabel(s.team)}
                                </p>
                                <p className="mt-1 text-slate-600">
                                  {getStudentNeedDescription(s.team)}
                                </p>
                                <div className="mt-2.5 flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      initiateReferral({
                                        caseId: activeCase.id,
                                        toTeam: s.team,
                                        reason: `Student requested optional support related to ${getStudentNeedLabel(s.team)}.`,
                                        actorRole: 'Student',
                                        actorName: currentUser.name,
                                      })
                                    }
                                    className="rounded-lg bg-[#203c37] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2c5147]"
                                  >
                                    Request this support
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      dismissSmartSuggestion({
                                        caseId: activeCase.id,
                                        team: s.team,
                                      })
                                    }
                                    className="px-2 py-1.5 text-xs font-semibold text-slate-500 underline"
                                  >
                                    Not now
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {(activeCase.followUps || []).length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Scheduled Check-Ins ({activeCase.followUps.length})
                        </h3>
                        {activeCase.followUps.map((fu) => (
                          <div
                            key={fu.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-slate-900">
                                {getStudentNeedLabel(fu.assignedTeam)} • {formatDate(fu.scheduledDate)}
                              </p>
                              <p className="text-slate-600">{fu.note}</p>
                              {fu.outcome && (
                                <p className="mt-0.5 font-medium text-emerald-700">
                                  Outcome: {fu.outcome}
                                </p>
                              )}
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                fu.status === 'Completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {fu.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'story' && (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        What you shared (captured once)
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800">
                        {activeCase.description}
                      </p>
                    </div>

                    {activeCase.aiSummary?.text && (
                      <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-800">
                          <Sparkles className="h-3.5 w-3.5" />
                          Shared AI Case Summary
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                          {activeCase.aiSummary.text}
                        </p>
                      </div>
                    )}

                    <div>
                      <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Activity History
                      </h3>
                      <Timeline entries={activeCase.timeline} viewerRole="Student" />
                    </div>
                  </div>
                )}
              </div>

              {/* Feedback & Reopen when Resolved */}
              {activeCase.overallStatus === 'Resolved' && (
                <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-semibold text-slate-900">
                        How was your support experience?
                      </h2>
                      <p className="text-xs text-slate-500">
                        Your feedback helps our 12 university teams improve response care.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReopenBox((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Request Further Assistance
                    </button>
                  </div>

                  {showReopenBox && (
                    <form
                      onSubmit={handleReopen}
                      className="mt-4 space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/60 p-4"
                    >
                      <label
                        htmlFor="reopen-reason-input"
                        className="block text-xs font-semibold text-amber-900"
                      >
                        What additional help do you need on {activeCase.id}?
                      </label>
                      <textarea
                        id="reopen-reason-input"
                        rows={2}
                        value={reopenReason}
                        onChange={(e) => {
                          setReopenReason(e.target.value);
                          if (reopenError) setReopenError('');
                        }}
                        placeholder="Describe what still needs follow-up..."
                        className="w-full rounded-xl border border-amber-200 bg-white p-2.5 text-xs text-slate-800"
                      />
                      {reopenError && (
                        <p className="text-[11px] font-medium text-rose-600" role="alert">
                          {reopenError}
                        </p>
                      )}
                      <button
                        type="submit"
                        className="rounded-xl bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163a5f]"
                      >
                        Reopen Case &amp; Notify Coordinator
                      </button>
                    </form>
                  )}

                  {activeCase.feedback ? (
                    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-900">
                      <p className="font-semibold">
                        Feedback Submitted: {activeCase.feedback.rating}/5 Stars •
                        Concern Addressed: {activeCase.feedback.addressed}
                      </p>
                      {activeCase.feedback.comment && (
                        <p className="mt-1 italic">“{activeCase.feedback.comment}”</p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <div>
                          <span className="mb-1 block text-xs font-semibold text-slate-700">
                            Rating
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setRating(num)}
                                aria-label={`Rate ${num} stars`}
                                className="rounded-lg p-1 hover:bg-slate-100"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    num <= rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="feedback-addressed"
                            className="mb-1 block text-xs font-semibold text-slate-700"
                          >
                            Was your concern addressed?
                          </label>
                          <select
                            id="feedback-addressed"
                            value={addressed}
                            onChange={(e) => setAddressed(e.target.value)}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800"
                          >
                            <option value="Yes">Yes, completely</option>
                            <option value="Partially">Partially</option>
                            <option value="No">No, still need help</option>
                          </select>
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Share optional comments about your support experience..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-800"
                      />

                      <button
                        type="submit"
                        className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                      >
                        Submit Feedback
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
