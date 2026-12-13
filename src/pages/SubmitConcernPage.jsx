import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  HeartHandshake,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { CATEGORIES, URGENCY_OPTIONS } from '../data/mockData';
import { useUniConnect } from '../context/UniConnectContext';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { VoiceInput } from '../components/VoiceInput';
import { analyzeAndRouteCase } from '../utils/aiRouting';
import {
  computeSmartPriority,
  detectSelfHarmRisk,
  isConfidentialTeam,
} from '../utils/caseHelpers';
import { getStudentNeedLabel } from '../utils/studentSupportCopy';

export function SubmitConcernPage() {
  const { currentUser, submitConcern } = useUniConnect();
  const navigate = useNavigate();

  const draftKey = currentUser
    ? `uniconnect_draft_${currentUser.id}`
    : 'uniconnect_draft_anon';

  const loadDraft = () => {
    try {
      const raw = localStorage.getItem(draftKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const initialDraft = loadDraft();

  const [step, setStep] = useState(initialDraft?.step || 1);
  const [description, setDescription] = useState(initialDraft?.description || '');
  const [urgency, setUrgency] = useState(initialDraft?.urgency || 'Medium');
  const [selectedCategories, setSelectedCategories] = useState(
    initialDraft?.selectedCategories || []
  );
  const [consentMap, setConsentMap] = useState(initialDraft?.consentMap || {});
  const [aiSummary, setAiSummary] = useState(initialDraft?.aiSummary || '');
  const [aiReasons, setAiReasons] = useState(initialDraft?.aiReasons || {});
  const [coordinatorDept, setCoordinatorDept] = useState(
    initialDraft?.coordinatorDept || ''
  );
  const [rootCauseCategory, setRootCauseCategory] = useState(
    initialDraft?.rootCauseCategory || ''
  );
  const [rootCauseDetail, setRootCauseDetail] = useState(
    initialDraft?.rootCauseDetail || ''
  );
  const [aiSource, setAiSource] = useState(initialDraft?.aiSource || '');
  const [analyzing, setAnalyzing] = useState(false);
  const [showAllDepts, setShowAllDepts] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          step,
          description,
          urgency,
          selectedCategories,
          consentMap,
          aiSummary,
          aiReasons,
          coordinatorDept,
          rootCauseCategory,
          rootCauseDetail,
          aiSource,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    draftKey,
    currentUser,
    step,
    description,
    urgency,
    selectedCategories,
    consentMap,
    aiSummary,
    aiReasons,
    coordinatorDept,
    rootCauseCategory,
    rootCauseDetail,
    aiSource,
  ]);

  const crisisCheck = useMemo(() => detectSelfHarmRisk(description), [description]);

  const effectiveCategories = useMemo(() => {
    const base = [...selectedCategories];
    if (crisisCheck.isCrisis && !base.includes('Safeguarding & Crisis')) {
      base.unshift('Safeguarding & Crisis');
    }
    return base;
  }, [crisisCheck.isCrisis, selectedCategories]);

  const smartPriority = useMemo(
    () => computeSmartPriority(effectiveCategories, urgency, description),
    [effectiveCategories, urgency, description]
  );

  if (!currentUser) return null;

  const toggleCategory = (team) => {
    setSelectedCategories((prev) => {
      const exists = prev.includes(team);
      const next = exists ? prev.filter((c) => c !== team) : [...prev, team];
      if (!exists && !consentMap[team]) {
        setConsentMap((cm) => ({
          ...cm,
          [team]: isConfidentialTeam(team) ? 'summary' : 'full',
        }));
      }
      return next;
    });
    if (errors.categories) {
      setErrors((prev) => ({ ...prev, categories: undefined }));
    }
  };

  const handleSetConsent = (team, level) => {
    setConsentMap((prev) => ({ ...prev, [team]: level }));
  };

  const clearDraft = () => {
    setStep(1);
    setDescription('');
    setUrgency('Medium');
    setSelectedCategories([]);
    setConsentMap({});
    setAiSummary('');
    setAiReasons({});
    setCoordinatorDept('');
    setAiSource('');
    setErrors({});
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
  };

  const runAiAnalysisAndAdvance = async (moveToStep2 = true) => {
    if (description.trim().length < 15) {
      setErrors({
        description:
          'Please share a few details (at least 15 characters) so AI can summarize and route your request.',
      });
      return;
    }

    setErrors({});
    setAnalyzing(true);
    try {
      const result = await analyzeAndRouteCase({
        text: description,
        urgency,
        selectedCategories,
      });

      const routedTeams = result.recommendedDepartments.map((d) => d.team);
      const mergedTeams = [...new Set([...routedTeams, ...selectedCategories])];
      const nextReasons = {};
      const nextConsent = { ...consentMap };

      result.recommendedDepartments.forEach((d) => {
        nextReasons[d.team] = d.reason;
        if (!nextConsent[d.team]) {
          nextConsent[d.team] = d.suggestedConsent || (isConfidentialTeam(d.team) ? 'summary' : 'full');
        }
      });

      setSelectedCategories(mergedTeams);
      setAiReasons((prev) => ({ ...prev, ...nextReasons }));
      setConsentMap(nextConsent);
      setAiSummary(result.summary);
      setCoordinatorDept(result.coordinatorDepartment || mergedTeams[0] || '');
      setRootCauseCategory(result.rootCauseCategory || '');
      setRootCauseDetail(result.rootCauseDetail || '');
      setAiSource(result.source || 'gemini');

      if (result.suggestedPriority && ['High', 'Medium', 'Low'].includes(result.suggestedPriority)) {
        if (result.distressDetected) setUrgency('High');
      }

      if (moveToStep2) setStep(2);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (effectiveCategories.length === 0) {
      nextErrors.categories = 'Select at least one support department.';
    }
    if (description.trim().length < 15) {
      nextErrors.description = 'Please share at least 15 characters.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      const created = submitConcern({
        categories: effectiveCategories,
        description,
        urgency,
        consentMap,
        aiSummaryText: aiSummary,
        coordinatorDepartment: coordinatorDept || effectiveCategories[0],
        rootCauseCategory,
        rootCauseDetail,
      });
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
      setSubmitting(false);
      if (created) {
        navigate(`/dashboard?case=${created.id}`);
      }
    }, 250);
  };

  if (submitting) {
    return (
      <div className="page-shell submit-page mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="mb-4 text-sm font-semibold text-[#0f2942]">
          Creating one shared Case ID and routing to {effectiveCategories.length}{' '}
          {effectiveCategories.length === 1 ? 'support team' : 'support teams'}...
        </p>
        <LoadingSkeleton rows={2} />
      </div>
    );
  }

  return (
    <div className="page-shell submit-page mx-auto max-w-3xl px-4 py-7 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/welcome"
          className="inline-flex items-center gap-1.5 rounded text-xs font-semibold text-slate-500 hover:text-[#0f2942]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>

        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 font-medium text-teal-700">
            <Save className="h-3.5 w-3.5" />
            Draft saved
          </span>
          {(selectedCategories.length > 0 || description.length > 0) && (
            <button
              type="button"
              onClick={clearDraft}
              className="text-slate-400 underline hover:text-slate-700"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {/* Clean 2-Step Header */}
        <div className="border-b border-slate-100 pb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            Gemini AI Triage &amp; Parallel Routing
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
            {step === 1
              ? 'Tell us what is weighing on you'
              : 'Review AI summary, routed teams & privacy'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Share your situation once as{' '}
            <span className="font-semibold text-slate-700">{currentUser.name}</span>.
            UniConnect routes the right teams together on one Case ID.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              { num: 1, title: '1. Share your situation' },
              { num: 2, title: '2. AI routing & privacy' },
            ].map((s) => (
              <button
                key={s.num}
                type="button"
                disabled={s.num > step}
                onClick={() => {
                  if (s.num < step) setStep(s.num);
                }}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  step === s.num
                    ? 'border-[#0f2942] bg-[#0f2942] text-white'
                    : step > s.num
                    ? 'border-teal-200 bg-teal-50 text-teal-900'
                    : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    step === s.num
                      ? 'bg-teal-500 text-white'
                      : step > s.num
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {step > s.num ? <Check className="h-3 w-3" /> : s.num}
                </span>
                <span>{s.title}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {step === 1 && (
            <>
              <div>
                <label
                  htmlFor="concern-description"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  What is happening, and how is it affecting you?{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <p className="mb-2 text-xs text-slate-500">
                  Write or speak naturally — you do not need to know which university
                  departments to contact.
                </p>

                <div className="relative">
                  <textarea
                    id="concern-description"
                    rows={5}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (errors.description) {
                        setErrors((prev) => ({ ...prev, description: undefined }));
                      }
                    }}
                    placeholder="Example: My exam marks dropped after a family financial crisis. I cannot pay my overdue tuition fees and the stress is causing insomnia..."
                    className={`min-h-36 w-full rounded-2xl border bg-slate-50/50 p-4 pr-16 pb-14 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${
                      errors.description
                        ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                    }`}
                  />
                  <VoiceInput
                    value={description}
                    onChange={(spokenText) => {
                      setDescription(spokenText);
                      if (errors.description) {
                        setErrors((prev) => ({ ...prev, description: undefined }));
                      }
                    }}
                  />
                </div>

                {errors.description && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
                    {errors.description}
                  </p>
                )}
              </div>

              {crisisCheck.isCrisis && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs leading-relaxed text-rose-950"
                >
                  <div className="flex items-start gap-2.5">
                    <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
                    <div>
                      <p className="text-sm font-bold text-rose-900">
                        You are not alone — immediate human support is ready for you
                      </p>
                      <p className="mt-1">
                        UniConnect has automatically flagged <strong>High Priority</strong>{' '}
                        and routed your request straight to <strong>Safeguarding &amp; Crisis</strong>.
                        Call <strong>14416</strong> (Tele-MANAS) or Campus Crisis at <strong>ext. 5555</strong> anytime.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Compact Urgency Selector */}
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700">
                  How soon do you need support?
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {URGENCY_OPTIONS.map((opt) => {
                    const active = urgency === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setUrgency(opt.value)}
                        aria-pressed={active}
                        className={`rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? 'border-[#0f2942] bg-[#0f2942] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-bold">{opt.label}</p>
                        <p
                          className={`mt-0.5 text-[11px] leading-tight ${
                            active ? 'text-slate-200' : 'text-slate-500'
                          }`}
                        >
                          {opt.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional manual topic tags (collapsed by default to keep intake calm) */}
              <details className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
                <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                  Optional: Pre-select support areas ({selectedCategories.length} selected)
                </summary>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => {
                    const picked = selectedCategories.includes(cat.team);
                    return (
                      <button
                        key={cat.team}
                        type="button"
                        onClick={() => toggleCategory(cat.team)}
                        aria-pressed={picked}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          picked
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {picked && <Check className="h-3 w-3" />}
                        <span>{getStudentNeedLabel(cat.team)}</span>
                      </button>
                    );
                  })}
                </div>
              </details>

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => runAiAnalysisAndAdvance(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#163a5f] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-teal-300" />
                  <span>
                    {analyzing ? 'Analyzing & Routing...' : 'Analyze & Route with AI'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              {/* Gemini AI Summary Card */}
              <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-900">
                    <Sparkles className="h-4 w-4 text-teal-700" />
                    <span>
                      {aiSource === 'gemini'
                        ? 'Gemini AI Case Summary'
                        : 'Structured Case Summary'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => runAiAnalysisAndAdvance(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${analyzing ? 'animate-spin' : ''}`} />
                    {analyzing ? 'Re-analyzing...' : 'Re-run AI Routing'}
                  </button>
                </div>
                <textarea
                  rows={3}
                  aria-label="AI generated case summary"
                  value={aiSummary}
                  onChange={(e) => setAiSummary(e.target.value)}
                  className="mt-2.5 w-full rounded-xl border border-teal-200 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:border-teal-500 focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-slate-600">
                  This summary is saved to your shared case so teams understand your needs immediately. Your full story remains intact.
                </p>
              </div>

              {/* AI-Routed Departments + Per-Team Privacy Consent */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f2942]">
                    <UserCheck className="h-4 w-4 text-teal-600" />
                    <span>
                      Routed Support Teams ({effectiveCategories.length} of 12)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllDepts((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {showAllDepts ? 'Hide all 12 teams' : 'Add / change teams'}
                  </button>
                </div>

                {errors.categories && (
                  <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
                    {errors.categories}
                  </p>
                )}

                <div className="mt-3 space-y-2.5">
                  {effectiveCategories.map((team) => {
                    const isConfidential = isConfidentialTeam(team);
                    const level = consentMap[team] || (isConfidential ? 'summary' : 'full');
                    const isCoord = (coordinatorDept || effectiveCategories[0]) === team;

                    return (
                      <div
                        key={team}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900">{team}</span>
                            {isCoord && (
                              <span className="rounded-full bg-[#0f2942]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0f2942]">
                                Lead Coordinator
                              </span>
                            )}
                            {isConfidential && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                                <Lock className="h-2.5 w-2.5" />
                                Clinical Privacy
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                              <button
                                type="button"
                                onClick={() => handleSetConsent(team, 'full')}
                                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  level === 'full'
                                    ? 'bg-[#0f2942] text-white'
                                    : 'text-slate-600'
                                }`}
                              >
                                Full Story
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSetConsent(team, 'summary')}
                                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  level === 'summary'
                                    ? 'bg-teal-600 text-white'
                                    : 'text-slate-600'
                                }`}
                              >
                                Summary Only
                              </button>
                            </div>
                            {effectiveCategories.length > 1 && (
                              <button
                                type="button"
                                onClick={() => toggleCategory(team)}
                                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                                aria-label={`Remove ${team}`}
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        {aiReasons[team] && (
                          <p className="mt-1.5 text-[11px] text-slate-600">
                            {aiReasons[team]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {showAllDepts && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
                    <p className="mb-2 text-[11px] font-semibold text-slate-600">
                      Click to include or remove any of the 12 university departments:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORIES.map((cat) => {
                        const active = effectiveCategories.includes(cat.team);
                        return (
                          <button
                            key={cat.team}
                            type="button"
                            onClick={() => toggleCategory(cat.team)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                              active
                                ? 'border-teal-600 bg-teal-600 text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {active && <Check className="h-3 w-3" />}
                            {cat.team}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Eye className="h-3.5 w-3.5 text-teal-600" />
                  Clinical notes stay strictly locked inside clinical teams regardless of story setting.
                </p>
              </div>

              {/* Priority Preview */}
              <div
                className={`rounded-2xl border p-3.5 text-xs ${
                  smartPriority.priority === 'High'
                    ? 'border-rose-200 bg-rose-50/60'
                    : 'border-blue-200 bg-blue-50/50'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  {smartPriority.isCrisis ? (
                    <ShieldAlert className="h-4 w-4 text-rose-600" />
                  ) : (
                    <AlertTriangle
                      className={`h-4 w-4 ${
                        smartPriority.priority === 'High'
                          ? 'text-rose-600'
                          : 'text-[#0f2942]'
                      }`}
                    />
                  )}
                  <span>Suggested response pace: {smartPriority.priority}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600">{smartPriority.reason}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Edit Story
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                >
                  <Send className="h-4 w-4" />
                  <span>Send this for support</span>
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
