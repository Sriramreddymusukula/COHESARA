import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Layers,
  Lock,
  MessageSquare,
  PlusCircle,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { CATEGORIES, COORDINATOR_ROLE, PRIORITY_OPTIONS, STATUS_OPTIONS } from '../data/mockData';
import { DEPARTMENT_SOLUTIONS } from '../data/departmentSolutions';
import { useUniConnect } from '../context/UniConnectContext';
import { StatusBadge, UrgencyBadge } from '../components/StatusBadge';
import { Timeline } from '../components/Timeline';
import { IncomingReferralsBanner } from '../components/staff/IncomingReferralsBanner';
import { ConnectedDepartmentsMatrix } from '../components/staff/ConnectedDepartmentsMatrix';
import { CoordinatorCharts } from '../components/staff/CoordinatorCharts';
import {
  generateGeminiHandoffSummary,
  recommendDepartmentSolutions,
} from '../utils/aiRouting';
import {
  computeEarlyWarningFlags,
  formatDate,
  formatDateTime,
  getSmartReferralSuggestions,
  isConfidentialTeam,
  isTaskOverdue,
} from '../utils/caseHelpers';

export function StaffPortalPage() {
  const {
    activeRole,
    cases,
    updateCasePriority,
    updateDepartmentTask,
    logSensitiveAccess,
    saveAiSummary,
    dismissSmartSuggestion,
    initiateReferral,
    respondToReferral,
    addCollaborationMessage,
    addSharedActionItem,
    toggleSharedActionItem,
    updateNextExpectedUpdate,
    escalateTask,
    scheduleFollowUp,
    completeFollowUp,
  } = useUniConnect();

  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'myday'
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState(
    searchParams.get('case') || null
  );
  const [activeTab, setActiveTab] = useState('task'); // 'task' | 'collab' | 'followups' | 'timeline'

  // AI Handoff Summary state
  const [aiDraft, setAiDraft] = useState('');
  const [aiSuggestedDept, setAiSuggestedDept] = useState(null);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [showAiEditor, setShowAiEditor] = useState(false);

  // Task edit & solution recommendation state
  const [taskStatus, setTaskStatus] = useState('Assigned');
  const [ownerName, setOwnerName] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [selectedSolution, setSelectedSolution] = useState('');
  const [aiSolutionData, setAiSolutionData] = useState(null);
  const [loadingSolutions, setLoadingSolutions] = useState(false);
  const [confidentialNote, setConfidentialNote] = useState('');
  const [formError, setFormError] = useState('');

  // Warm referral state
  const [referralDept, setReferralDept] = useState('');
  const [referralReason, setReferralReason] = useState('');

  // Collaboration state
  const [collabText, setCollabText] = useState('');
  const [collabMentions, setCollabMentions] = useState([]);
  const [collabError, setCollabError] = useState('');
  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionTeam, setNewActionTeam] = useState('');
  const [actionItemError, setActionItemError] = useState('');

  // Next Expected Update & Follow-Up state
  const [nextUpdateDate, setNextUpdateDate] = useState('');
  const [nextUpdateDept, setNextUpdateDept] = useState('');
  const [nextUpdateNote, setNextUpdateNote] = useState('');
  const [nextUpdateDelayed, setNextUpdateDelayed] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpDept, setFollowUpDept] = useState('');
  const [followUpNote, setFollowUpNote] = useState('');
  const [followUpError, setFollowUpError] = useState('');
  const [outcomeNotes, setOutcomeNotes] = useState({});
  const lastAuditKeyRef = useRef('');

  const isCoordinatorView = activeRole === COORDINATOR_ROLE;
  const isConfidentialRole = !isCoordinatorView && isConfidentialTeam(activeRole);

  const incomingReferrals = useMemo(() => {
    const items = [];
    cases.forEach((c) => {
      if (c.overallStatus === 'Resolved') return;
      (c.referrals || []).forEach((r) => {
        if (r.status === 'Pending' && (isCoordinatorView || r.toTeam === activeRole)) {
          items.push({ caseItem: c, referral: r });
        }
      });
    });
    return items;
  }, [cases, activeRole, isCoordinatorView]);

  const teamItems = useMemo(() => {
    if (isCoordinatorView) {
      return cases
        .map((c) => {
          const coordTask =
            c.tasks.find((t) => t.team === c.coordinatorTeam) || c.tasks[0];
          return coordTask ? { caseItem: c, task: coordTask } : null;
        })
        .filter(Boolean);
    }
    return cases
      .map((c) => {
        const myTask = c.tasks.find((t) => t.team === activeRole);
        return myTask ? { caseItem: c, task: myTask } : null;
      })
      .filter(Boolean);
  }, [cases, activeRole, isCoordinatorView]);

  const filteredItems = useMemo(() => {
    const base = teamItems.filter(({ caseItem, task }) => {
      if (viewMode === 'myday') {
        const needsAction = isCoordinatorView
          ? caseItem.overallStatus !== 'Resolved'
          : task.status !== 'Resolved' ||
            (caseItem.followUps || []).some(
              (f) => f.assignedTeam === activeRole && f.status === 'Scheduled'
            );
        if (!needsAction) return false;
      }
      const itemStatus = isCoordinatorView ? caseItem.overallStatus : task.status;
      const matchesStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'Escalated'
          ? caseItem.overallStatus !== 'Resolved' &&
            (isCoordinatorView
              ? caseItem.tasks.some((t) => isTaskOverdue(t))
              : isTaskOverdue(task))
          : itemStatus === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        caseItem.id.toLowerCase().includes(q) ||
        caseItem.studentName.toLowerCase().includes(q) ||
        caseItem.studentId.toLowerCase().includes(q) ||
        (caseItem.coordinator || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });

    if (viewMode === 'myday' || isCoordinatorView) {
      return [...base].sort((a, b) => {
        const aEsc = a.caseItem.tasks.some((t) => isTaskOverdue(t)) ? 1 : 0;
        const bEsc = b.caseItem.tasks.some((t) => isTaskOverdue(t)) ? 1 : 0;
        if (aEsc !== bEsc) return bEsc - aEsc;
        const aRef = (a.caseItem.referrals || []).some((r) => r.status === 'Pending') ? 1 : 0;
        const bRef = (b.caseItem.referrals || []).some((r) => r.status === 'Pending') ? 1 : 0;
        if (aRef !== bRef) return bRef - aRef;
        const pScore = { High: 3, Medium: 2, Low: 1 };
        return (
          (pScore[b.caseItem.priority || b.caseItem.urgency] || 2) -
          (pScore[a.caseItem.priority || a.caseItem.urgency] || 2)
        );
      });
    }
    return base;
  }, [teamItems, viewMode, activeRole, isCoordinatorView, statusFilter, searchQuery]);

  const myDayCount = useMemo(
    () =>
      teamItems.filter(({ caseItem, task }) =>
        isCoordinatorView
          ? caseItem.overallStatus !== 'Resolved'
          : task.status !== 'Resolved' ||
            (caseItem.followUps || []).some(
              (f) => f.assignedTeam === activeRole && f.status === 'Scheduled'
            )
      ).length,
    [teamItems, activeRole, isCoordinatorView]
  );

  const paramCase = searchParams.get('case');
  useEffect(() => {
    if (paramCase) {
      setStatusFilter('All');
      setSelectedCaseId(paramCase);
    }
  }, [paramCase]);

  useEffect(() => {
    if (
      filteredItems.length > 0 &&
      !filteredItems.some((item) => item.caseItem.id === selectedCaseId)
    ) {
      setSelectedCaseId(filteredItems[0].caseItem.id);
    } else if (filteredItems.length === 0) {
      setSelectedCaseId(null);
    }
  }, [filteredItems, selectedCaseId]);

  const handleSelectCase = (caseId) => {
    setSelectedCaseId(caseId);
    setSearchParams({ case: caseId }, { replace: true });
  };

  const activeEntry =
    filteredItems.find((item) => item.caseItem.id === selectedCaseId) ||
    filteredItems[0] ||
    null;

  const actorDisplayName = isCoordinatorView
    ? activeEntry?.caseItem.coordinator || COORDINATOR_ROLE
    : activeEntry?.task.owner || activeRole;
  const actorTeamLabel = isCoordinatorView
    ? activeEntry?.caseItem.coordinatorTeam || COORDINATOR_ROLE
    : activeRole;

  const availableReferralDepartments = useMemo(() => {
    if (!activeEntry) return [];
    const assignedTeams = new Set(activeEntry.caseItem.tasks.map((t) => t.team));
    const pendingTeams = new Set(
      (activeEntry.caseItem.referrals || [])
        .filter((r) => r.status === 'Pending')
        .map((r) => r.toTeam)
    );
    return CATEGORIES.filter(
      (c) => !assignedTeams.has(c.team) && !pendingTeams.has(c.team)
    );
  }, [activeEntry]);

  useEffect(() => {
    if (
      availableReferralDepartments.length > 0 &&
      !availableReferralDepartments.some((d) => d.team === referralDept)
    ) {
      setReferralDept(availableReferralDepartments[0].team);
    } else if (availableReferralDepartments.length === 0) {
      setReferralDept('');
    }
  }, [availableReferralDepartments, referralDept]);

  useEffect(() => {
    if (!activeEntry) return;
    setTaskStatus(activeEntry.task.status);
    setOwnerName(activeEntry.task.owner);
    setActionNote('');
    setSelectedSolution(activeEntry.task.appliedSolution || '');
    setAiSolutionData(null);
    setConfidentialNote(activeEntry.task.confidentialNotes || '');
    setFormError('');
    setCollabError('');
    setActionItemError('');
    setFollowUpError('');
    setReferralReason('');
    setNewActionTeam(activeEntry.caseItem.tasks[0]?.team || activeRole);
    setNextUpdateDate(
      activeEntry.caseItem.nextExpectedUpdate?.expectedBy ||
        new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)
    );
    setNextUpdateDept(
      activeEntry.caseItem.nextExpectedUpdate?.department ||
        activeEntry.caseItem.tasks[0]?.team ||
        activeRole
    );
    setNextUpdateNote(activeEntry.caseItem.nextExpectedUpdate?.note || '');
    setNextUpdateDelayed(Boolean(activeEntry.caseItem.nextExpectedUpdate?.isDelayed));
    setFollowUpDate(new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10));
    setFollowUpDept(
      isCoordinatorView
        ? activeEntry.caseItem.tasks[0]?.team || 'Academic Advising'
        : activeRole
    );
    setFollowUpNote('');
    setShowAiEditor(false);
    setAiSuggestedDept(null);
    setAiDraft(activeEntry.caseItem.aiSummary?.text || '');

    const auditKey = `${activeEntry.caseItem.id}:${activeRole}`;
    if (
      isConfidentialRole &&
      activeEntry.task.confidentialNotes &&
      lastAuditKeyRef.current !== auditKey
    ) {
      lastAuditKeyRef.current = auditKey;
      logSensitiveAccess({
        caseId: activeEntry.caseItem.id,
        actorTeam: activeRole,
        actorName: activeEntry.task.owner,
      });
    }
  }, [
    activeEntry?.caseItem.id,
    activeEntry?.task.id,
    activeEntry?.task.status,
    activeRole,
  ]);

  const handleGenerateAiHandoff = async () => {
    if (!activeEntry) return;
    setGeneratingAi(true);
    try {
      const result = await generateGeminiHandoffSummary(activeEntry.caseItem);
      setAiDraft(result.handoffSummary);
      setAiSuggestedDept(result.suggestedAdditionalDepartment);
      setShowAiEditor(true);
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleRecommendSolutions = async () => {
    if (!activeEntry || isCoordinatorView) return;
    setLoadingSolutions(true);
    try {
      const result = await recommendDepartmentSolutions({
        team: activeRole,
        description: activeEntry.caseItem.description,
        rootCause: activeEntry.caseItem.rootCauseCategory || '',
      });
      setAiSolutionData(result);
    } finally {
      setLoadingSolutions(false);
    }
  };

  const handleSaveUpdate = (e) => {
    e.preventDefault();
    if (!activeEntry) return;
    if (!ownerName.trim()) {
      setFormError('Assigned staff member name cannot be empty.');
      return;
    }
    if (!actionNote.trim() && taskStatus === activeEntry.task.status) {
      setFormError('Select a solution or enter an action note before saving.');
      return;
    }
    setFormError('');
    updateDepartmentTask({
      caseId: activeEntry.caseItem.id,
      taskId: activeEntry.task.id,
      newStatus: taskStatus,
      actionNote,
      confidentialNote: isConfidentialRole ? confidentialNote : undefined,
      ownerName,
      actorRole: activeRole,
      appliedSolution: selectedSolution,
    });
    setActionNote('');
  };

  const handleInitiateReferral = (e) => {
    e.preventDefault();
    if (!activeEntry || !referralDept) return;
    initiateReferral({
      caseId: activeEntry.caseItem.id,
      toTeam: referralDept,
      reason: referralReason,
      actorRole: actorTeamLabel,
      actorName: actorDisplayName,
    });
    setReferralReason('');
  };

  const handlePostCollabMessage = (e) => {
    e.preventDefault();
    if (!activeEntry) return;
    if (!collabText.trim()) {
      setCollabError('Please enter a message before posting.');
      return;
    }
    setCollabError('');
    addCollaborationMessage({
      caseId: activeEntry.caseItem.id,
      text: collabText,
      mentions: collabMentions,
      authorTeam: actorTeamLabel,
      authorName: actorDisplayName,
    });
    setCollabText('');
    setCollabMentions([]);
  };

  const toggleMention = (team) => {
    setCollabMentions((prev) =>
      prev.includes(team) ? prev.filter((t) => t !== team) : [...prev, team]
    );
  };

  const handleAddActionItem = (e) => {
    e.preventDefault();
    if (!activeEntry) return;
    if (!newActionTitle.trim()) {
      setActionItemError('Please describe the shared action item.');
      return;
    }
    setActionItemError('');
    addSharedActionItem({
      caseId: activeEntry.caseItem.id,
      title: newActionTitle,
      assignedTeam: newActionTeam || activeEntry.caseItem.tasks[0]?.team || activeRole,
      createdBy: actorDisplayName,
    });
    setNewActionTitle('');
  };

  const handleSaveNextUpdate = (e) => {
    e.preventDefault();
    if (!activeEntry || !nextUpdateDate) return;
    updateNextExpectedUpdate({
      caseId: activeEntry.caseItem.id,
      expectedBy: nextUpdateDate,
      department: nextUpdateDept || activeEntry.caseItem.tasks[0]?.team || activeRole,
      note: nextUpdateNote,
      isDelayed: nextUpdateDelayed,
      actorRole: actorTeamLabel,
    });
  };

  const handleScheduleFollowUp = (e) => {
    e.preventDefault();
    if (!activeEntry) return;
    if (!followUpDate) {
      setFollowUpError('Please choose a follow-up date.');
      return;
    }
    if (!followUpNote.trim()) {
      setFollowUpError('Please enter a brief goal for the follow-up.');
      return;
    }
    setFollowUpError('');
    scheduleFollowUp({
      caseId: activeEntry.caseItem.id,
      scheduledDate: followUpDate,
      assignedTeam: followUpDept || activeEntry.caseItem.tasks[0]?.team || activeRole,
      note: followUpNote,
      actorRole: actorTeamLabel,
    });
    setFollowUpNote('');
  };

  const countsByStatus = useMemo(() => {
    const counts = { All: teamItems.length };
    STATUS_OPTIONS.forEach((s) => {
      counts[s] = teamItems.filter((i) =>
        isCoordinatorView ? i.caseItem.overallStatus === s : i.task.status === s
      ).length;
    });
    counts.Escalated = teamItems.filter(
      ({ caseItem, task }) =>
        caseItem.overallStatus !== 'Resolved' &&
        (isCoordinatorView
          ? caseItem.tasks.some((t) => isTaskOverdue(t))
          : isTaskOverdue(task))
    ).length;
    return counts;
  }, [teamItems, isCoordinatorView]);

  const sharedMetrics = useMemo(() => {
    const multiDept = cases.filter((c) => (c.tasks?.length || 0) > 1).length;
    const pendingRefs = cases
      .filter((c) => c.overallStatus !== 'Resolved')
      .reduce(
        (sum, c) => sum + (c.referrals || []).filter((r) => r.status === 'Pending').length,
        0
      );
    const openEscalations = cases
      .filter((c) => c.overallStatus !== 'Resolved')
      .reduce(
        (sum, c) => sum + (c.tasks || []).filter((t) => isTaskOverdue(t)).length,
        0
      );
    return { totalUnified: cases.length, multiDept, pendingRefs, openEscalations };
  }, [cases]);

  return (
    <div className="page-shell staff-page mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-0.5 text-xs font-semibold text-teal-800">
              <Layers className="h-3.5 w-3.5" />
              {isCoordinatorView
                ? 'Track 03 · Shared Case View (12 Teams)'
                : 'Track 03 · Department Workspace'}
            </span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            {isCoordinatorView ? 'Case Coordinator Shared View' : `${activeRole} Workspace`}
          </h1>
        </div>

        {/* Search + Compact KPIs */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs md:flex">
            <span>
              <strong className="text-[#0f2942]">{sharedMetrics.totalUnified}</strong> Cases
            </span>
            <span className="text-slate-300">|</span>
            <span>
              <strong className="text-teal-700">{sharedMetrics.multiDept}</strong> Multi-Dept
            </span>
            <span className="text-slate-300">|</span>
            <span>
              <strong className="text-blue-700">{sharedMetrics.pendingRefs}</strong> Referrals
            </span>
            <span className="text-slate-300">|</span>
            <span>
              <strong className="text-rose-700">{sharedMetrics.openEscalations}</strong> SLA Alerts
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Case ID or student..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Case Coordinator Graphical Representation */}
      {isCoordinatorView && <CoordinatorCharts cases={cases} />}

      {/* Incoming Warm Referrals Banner */}
      <IncomingReferralsBanner
        incomingReferrals={incomingReferrals}
        isCoordinatorView={isCoordinatorView}
        activeRole={activeRole}
        handleSelectCase={handleSelectCase}
        respondToReferral={respondToReferral}
        setStatusFilter={setStatusFilter}
      />

      {/* Filter Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter tasks by status">
          {['All', ...STATUS_OPTIONS, ...(isCoordinatorView ? ['Escalated'] : [])].map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? status === 'Escalated'
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-[#0f2942] bg-[#0f2942] text-white'
                    : status === 'Escalated'
                    ? 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {countsByStatus[status] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1" role="group">
          <button
            type="button"
            onClick={() => setViewMode('all')}
            aria-pressed={viewMode === 'all'}
            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
              viewMode === 'all' ? 'bg-[#0f2942] text-white' : 'text-slate-600'
            }`}
          >
            All Cases ({teamItems.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('myday');
              setStatusFilter('All');
            }}
            aria-pressed={viewMode === 'myday'}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold ${
              viewMode === 'myday' ? 'bg-teal-600 text-white' : 'text-slate-600'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>My Day ({myDayCount})</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      {filteredItems.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
            No {statusFilter === 'All' ? '' : statusFilter.toLowerCase()} tasks for {activeRole}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Adjust your filter or switch to another department view in the top bar.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          {/* Left: Case Queue */}
          <div
            className="space-y-2.5 lg:col-span-4"
            role="region"
            aria-label={`Task queue for ${activeRole}`}
          >
            {filteredItems.map(({ caseItem, task }) => {
              const isSelected = activeEntry?.caseItem.id === caseItem.id;
              const priority = caseItem.priority || caseItem.urgency;
              const isHigh = priority === 'High';
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleSelectCase(caseItem.id)}
                  aria-pressed={isSelected}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                    isHigh ? 'border-l-4 border-l-rose-500' : ''
                  } ${
                    isSelected
                      ? 'border-[#0f2942] bg-white shadow-sm ring-2 ring-[#0f2942]/10'
                      : 'border-slate-200 bg-white/85 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-[#0f2942]">
                        {caseItem.id}
                      </span>
                      <UrgencyBadge urgency={priority} />
                      {(isCoordinatorView
                        ? caseItem.tasks.some((t) => t.escalated && t.status !== 'Resolved')
                        : task.escalated && task.status !== 'Resolved') && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                          <ShieldAlert className="h-3 w-3" />
                          Escalated
                        </span>
                      )}
                    </div>
                    <StatusBadge
                      status={isCoordinatorView ? caseItem.overallStatus : task.status}
                      size="sm"
                    />
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-700">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-semibold">{caseItem.studentName}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500">{caseItem.studentId}</span>
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                    {isCoordinatorView && isConfidentialTeam(task.team)
                      ? `Clinical update restricted to ${task.team}.`
                      : isCoordinatorView
                      ? `${caseItem.nextExpectedUpdate?.note || task.lastUpdate}`
                      : task.lastUpdate}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {caseItem.tasks.length} depts •{' '}
                      {isCoordinatorView
                        ? `Coord: ${caseItem.coordinator}`
                        : `Owner: ${task.owner}`}
                    </span>
                    <span>{formatDate(task.updatedAt)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Case Workspace */}
          {activeEntry && (
            <div className="lg:col-span-8">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
                {/* Case Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#0f2942] px-2.5 py-1 font-mono text-xs font-bold text-white">
                        {activeEntry.caseItem.id}
                      </span>
                      <StatusBadge
                        status={
                          isCoordinatorView
                            ? activeEntry.caseItem.overallStatus
                            : activeEntry.task.status
                        }
                      />
                      <UrgencyBadge
                        urgency={
                          activeEntry.caseItem.priority || activeEntry.caseItem.urgency
                        }
                      />
                      {(isCoordinatorView ||
                        activeEntry.caseItem.coordinatorTeam === activeRole) && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
                          {isCoordinatorView
                            ? `Coordinator: ${activeEntry.caseItem.coordinator}`
                            : 'You are Case Coordinator'}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 font-display text-lg font-bold text-slate-900">
                      {activeEntry.caseItem.studentName}{' '}
                      <span className="text-sm font-normal text-slate-500">
                        ({activeEntry.caseItem.studentId})
                      </span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      {activeEntry.caseItem.studentProgram}
                      {activeEntry.caseItem.studentNativity
                        ? ` (${activeEntry.caseItem.studentNativity})`
                        : ''}{' '}
                      • Submitted {formatDateTime(activeEntry.caseItem.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="manual-priority-select"
                        className="text-[11px] font-semibold text-slate-500"
                      >
                        Priority:
                      </label>
                      <select
                        id="manual-priority-select"
                        value={
                          activeEntry.caseItem.priority || activeEntry.caseItem.urgency
                        }
                        onChange={(e) =>
                          updateCasePriority({
                            caseId: activeEntry.caseItem.id,
                            newPriority: e.target.value,
                            actorRole: actorTeamLabel,
                            actorName: actorDisplayName,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800"
                      >
                        {PRIORITY_OPTIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Early-Warning Flags */}
                {(() => {
                  const flags = computeEarlyWarningFlags(activeEntry.caseItem, cases);
                  if (flags.length === 0) return null;
                  return (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {flags.map((flag) => (
                        <span
                          key={flag.id}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-semibold ${
                            flag.severity === 'rose'
                              ? 'border-rose-200 bg-rose-50 text-rose-800'
                              : flag.severity === 'amber'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-blue-200 bg-blue-50 text-blue-800'
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Early Warning: {flag.label}
                        </span>
                      ))}
                    </div>
                  );
                })()}

                {/* Connected Departments Matrix */}
                <ConnectedDepartmentsMatrix
                  caseItem={activeEntry.caseItem}
                  activeRole={activeRole}
                />

                {/* 4 Clean Workspace Tabs */}
                <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                  {[
                    {
                      id: 'task',
                      label: isCoordinatorView
                        ? `Overview & Tasks (${activeEntry.caseItem.tasks.length})`
                        : 'Overview & My Task',
                    },
                    {
                      id: 'collab',
                      label: `Collaborate & Refer (${
                        (activeEntry.caseItem.collaborationMessages?.length || 0) +
                        (activeEntry.caseItem.referrals?.length || 0)
                      })`,
                    },
                    {
                      id: 'followups',
                      label: `Schedule & Follow-ups (${
                        activeEntry.caseItem.followUps?.length || 0
                      })`,
                    },
                    {
                      id: 'timeline',
                      label: `Timeline (${activeEntry.caseItem.timeline?.length || 0})`,
                    },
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

                {/* TAB 1: Story + Gemini AI Summary + Tasks */}
                {activeTab === 'task' && (
                  <div className="mt-4 space-y-4">
                    {/* Student's Story (Consent-Scoped) */}
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold uppercase tracking-wider text-slate-500">
                          Student’s Story (Captured Once)
                        </span>
                        <span className="font-medium text-teal-700">
                          {isCoordinatorView
                            ? `Coordinator Lens (${activeEntry.caseItem.tasks.length} teams)`
                            : `Focus: ${activeEntry.task.category}`}
                        </span>
                      </div>
                      {!isCoordinatorView &&
                      activeEntry.caseItem.consentMap?.[activeRole] === 'summary' ? (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs italic text-slate-500">
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                          Student set consent to Summary Only for {activeRole} — review the
                          AI Handoff Summary or Shared Action Items below.
                        </p>
                      ) : (
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                          {activeEntry.caseItem.description}
                        </p>
                      )}
                    </div>

                    {/* Gemini AI Handoff Summary */}
                    <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-900">
                          <Sparkles className="h-4 w-4 text-teal-700" />
                          <span>Gemini AI Handoff Summary (Human-Confirmed)</span>
                        </div>
                        <button
                          type="button"
                          disabled={generatingAi}
                          onClick={handleGenerateAiHandoff}
                          className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60"
                        >
                          {generatingAi
                            ? 'Generating...'
                            : activeEntry.caseItem.aiSummary
                            ? 'Regenerate with AI'
                            : 'Generate Handoff Summary'}
                        </button>
                      </div>

                      {activeEntry.caseItem.aiSummary && !showAiEditor && (
                        <div className="mt-2 rounded-xl border border-teal-200 bg-white p-3 text-xs text-slate-700">
                          <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                            {activeEntry.caseItem.aiSummary.text}
                          </pre>
                          <p className="mt-1.5 text-[10px] font-semibold text-emerald-700">
                            Confirmed by {activeEntry.caseItem.aiSummary.confirmedBy} •{' '}
                            {formatDateTime(activeEntry.caseItem.aiSummary.confirmedAt)}
                          </p>
                        </div>
                      )}

                      {showAiEditor && (
                        <div className="mt-2 space-y-2">
                          <textarea
                            rows={4}
                            aria-label="Editable AI handoff summary"
                            value={aiDraft}
                            onChange={(e) => setAiDraft(e.target.value)}
                            className="w-full rounded-xl border border-teal-200 bg-white p-3 text-xs text-slate-800"
                          />
                          {aiSuggestedDept && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs">
                              <span className="text-indigo-950">
                                <strong>Gemini AI Routing Suggestion:</strong> Add{' '}
                                <strong>{aiSuggestedDept.team}</strong> — {aiSuggestedDept.reason}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  initiateReferral({
                                    caseId: activeEntry.caseItem.id,
                                    toTeam: aiSuggestedDept.team,
                                    reason: aiSuggestedDept.reason,
                                    actorRole: actorTeamLabel,
                                    actorName: actorDisplayName,
                                  });
                                  setAiSuggestedDept(null);
                                }}
                                className="rounded-lg bg-[#0f2942] px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                Refer Now
                              </button>
                            </div>
                          )}
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setShowAiEditor(false)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                saveAiSummary({
                                  caseId: activeEntry.caseItem.id,
                                  summaryText: aiDraft,
                                  actorRole: actorTeamLabel,
                                  confirmedBy: actorDisplayName,
                                });
                                setShowAiEditor(false);
                              }}
                              className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              Confirm Handoff Summary
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Smart Referral Suggestion */}
                    {(() => {
                      const suggestions = getSmartReferralSuggestions(activeEntry.caseItem);
                      if (suggestions.length === 0) return null;
                      const top = suggestions[0];
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3 text-xs">
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-indigo-950">
                              Smart Referral Suggestion: Consider {top.team}
                            </p>
                            <p className="mt-0.5 text-indigo-900/80">{top.reason}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                initiateReferral({
                                  caseId: activeEntry.caseItem.id,
                                  toTeam: top.team,
                                  reason: top.reason,
                                  actorRole: actorTeamLabel,
                                  actorName: actorDisplayName,
                                })
                              }
                              className="rounded-xl bg-[#0f2942] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#163a5f]"
                            >
                              Accept &amp; Refer
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                dismissSmartSuggestion({
                                  caseId: activeEntry.caseItem.id,
                                  team: top.team,
                                })
                              }
                              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Coordinator Cross-Team Tasks OR Department Update Form */}
                    {isCoordinatorView ? (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Cross-Team Tasks ({activeEntry.caseItem.tasks.length})
                        </h3>
                        {activeEntry.caseItem.tasks.map((t) => {
                          const overdue = isTaskOverdue(t);
                          const hideClinical = isConfidentialTeam(t.team);
                          return (
                            <div
                              key={t.id}
                              className={`rounded-2xl border p-3.5 text-xs ${
                                overdue
                                  ? 'border-rose-200 bg-rose-50/40'
                                  : 'border-slate-200 bg-slate-50/50'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-slate-900">{t.team}</span>
                                  <StatusBadge status={t.status} size="sm" />
                                  {overdue && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                      <ShieldAlert className="h-3 w-3" />
                                      {t.escalated ? 'Escalated' : 'Overdue'}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-500">
                                  Owner: <strong>{t.owner}</strong>
                                </span>
                              </div>
                              <p className="mt-1.5 text-slate-700">
                                {hideClinical ? (
                                  <span className="inline-flex items-center gap-1 italic text-slate-500">
                                    <Lock className="h-3 w-3" />
                                    Clinical details restricted to {t.team}.
                                  </span>
                                ) : (
                                  t.lastUpdate
                                )}
                              </p>
                              {t.status !== 'Resolved' && !t.escalated && (
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      escalateTask({
                                        caseId: activeEntry.caseItem.id,
                                        taskId: t.id,
                                        reason: `Escalated by Case Coordinator (${activeEntry.caseItem.coordinator}) due to SLA delay.`,
                                        actorRole: actorTeamLabel,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
                                  >
                                    <ShieldAlert className="h-3 w-3" />
                                    Escalate Delay
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {activeEntry.task.escalated &&
                          activeEntry.task.status !== 'Resolved' && (
                            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                              <div>
                                <p className="font-bold">SLA Escalation Active</p>
                                <p className="mt-0.5">
                                  {activeEntry.task.escalationReason ||
                                    'Task exceeded response target and alerted Coordinator & Admin.'}
                                </p>
                              </div>
                            </div>
                          )}

                        <form onSubmit={handleSaveUpdate} className="space-y-3.5">
                          {formError && (
                            <div
                              role="alert"
                              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                            >
                              {formError}
                            </div>
                          )}

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="task-status-select"
                                className="mb-1 block text-xs font-semibold text-slate-700"
                              >
                                Task Status
                              </label>
                              <select
                                id="task-status-select"
                                value={taskStatus}
                                onChange={(e) => setTaskStatus(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-800"
                              >
                                {STATUS_OPTIONS.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor="task-owner-input"
                                className="mb-1 block text-xs font-semibold text-slate-700"
                              >
                                Assigned Staff Member
                              </label>
                              <input
                                id="task-owner-input"
                                type="text"
                                value={ownerName}
                                onChange={(e) => setOwnerName(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-800"
                              />
                            </div>
                          </div>

                          {/* Pre-Existing & Gemini AI Recommended Department Solutions */}
                          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold text-[#0f2942]">
                                  {activeRole} Standard Solutions
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Pick a pre-existing solution or let Gemini AI recommend the best fit — or write a custom action below.
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  disabled={loadingSolutions}
                                  onClick={handleRecommendSolutions}
                                  className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-60"
                                >
                                  <Sparkles className="h-3 w-3" />
                                  {loadingSolutions ? 'Recommending...' : 'AI Recommend Solution'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSolution('');
                                    setActionNote('');
                                  }}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  Custom Action
                                </button>
                              </div>
                            </div>

                            {aiSolutionData && (
                              <div className="rounded-xl border border-teal-200 bg-white p-2.5 text-xs space-y-1.5">
                                <p className="text-[11px] font-bold text-teal-800">
                                  Gemini AI Recommended for this student:
                                </p>
                                {aiSolutionData.recommendedSolutions.map((rec) => {
                                  const active = selectedSolution === rec.title;
                                  return (
                                    <button
                                      key={rec.id}
                                      type="button"
                                      onClick={() => {
                                        setSelectedSolution(rec.title);
                                        setActionNote(rec.actionText);
                                      }}
                                      className={`block w-full rounded-lg border p-2 text-left transition-colors ${
                                        active
                                          ? 'border-teal-600 bg-teal-50'
                                          : 'border-slate-200 bg-slate-50/70 hover:border-teal-300'
                                      }`}
                                    >
                                      <p className="font-semibold text-slate-900">{rec.title}</p>
                                      <p className="text-[11px] text-slate-600">{rec.why}</p>
                                    </button>
                                  );
                                })}
                                {aiSolutionData.needsCustomSolution && aiSolutionData.customSuggestion && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSolution('Custom Action');
                                      setActionNote(aiSolutionData.customSuggestion);
                                    }}
                                    className="block w-full rounded-lg border border-amber-200 bg-amber-50 p-2 text-left text-[11px] text-amber-950"
                                  >
                                    <strong>New Custom Solution Suggested:</strong>{' '}
                                    {aiSolutionData.customSuggestion}
                                  </button>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap gap-1.5">
                              {(DEPARTMENT_SOLUTIONS[activeRole] || []).map((sol) => {
                                const picked = selectedSolution === sol.title;
                                return (
                                  <button
                                    key={sol.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedSolution(sol.title);
                                      setActionNote(sol.actionText);
                                    }}
                                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                      picked
                                        ? 'border-[#0f2942] bg-[#0f2942] text-white'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                    }`}
                                  >
                                    {sol.title}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="staff-action-note"
                              className="mb-1 block text-xs font-semibold text-slate-700"
                            >
                              Shared Action Note for Student{' '}
                              {selectedSolution ? `(Solution: ${selectedSolution})` : '(Custom / General)'}
                            </label>
                            <textarea
                              id="staff-action-note"
                              rows={2}
                              value={actionNote}
                              onChange={(e) => setActionNote(e.target.value)}
                              placeholder={`Specify the action or solution for the student from ${activeRole}...`}
                              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-800"
                            />
                          </div>

                          {isConfidentialRole && (
                            <div className="space-y-2 rounded-2xl border border-teal-200 bg-teal-50/50 p-3">
                              <label
                                htmlFor="confidential-clinical-note"
                                className="flex items-center gap-1.5 text-xs font-semibold text-teal-900"
                              >
                                <Lock className="h-3.5 w-3.5" />
                                Confidential Clinical Note (Restricted to {activeRole})
                              </label>
                              <textarea
                                id="confidential-clinical-note"
                                rows={2}
                                value={confidentialNote}
                                onChange={(e) => setConfidentialNote(e.target.value)}
                                placeholder="Internal clinical observations — never visible to other departments, Admin, or student."
                                className="w-full rounded-xl border border-teal-200 bg-white p-2 text-xs text-slate-800"
                              />
                              {(activeEntry.caseItem.sensitiveAuditLog || []).length > 0 && (
                                <div className="rounded-xl bg-white/80 p-2 text-[11px] text-slate-600">
                                  <p className="font-semibold text-teal-900">
                                    Privacy Access Audit Log:
                                  </p>
                                  <ul className="mt-0.5 space-y-0.5">
                                    {activeEntry.caseItem.sensitiveAuditLog
                                      .slice(-3)
                                      .map((aud) => (
                                        <li key={aud.id}>
                                          • {aud.actorName} ({aud.actorTeam}) — {aud.action} at{' '}
                                          {formatDateTime(aud.timestamp)}
                                        </li>
                                      ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {activeEntry.task.status !== 'Resolved' &&
                              !activeEntry.task.escalated && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    escalateTask({
                                      caseId: activeEntry.caseItem.id,
                                      taskId: activeEntry.task.id,
                                      reason: `Flagged overdue by ${activeRole} for Coordinator & Admin attention.`,
                                      actorRole: activeRole,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                >
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                  Escalate Delay
                                </button>
                              )}

                            <button
                              type="submit"
                              className="ml-auto inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              {taskStatus === 'Resolved' ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : (
                                <Send className="h-4 w-4" />
                              )}
                              <span>Save &amp; Notify Student</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: Collaborate & Warm Referrals */}
                {activeTab === 'collab' && (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-2xl border border-slate-200 p-4">
                      <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold text-slate-900">
                        <MessageSquare className="h-4 w-4 text-teal-600" />
                        Internal Department Messages &amp; @Mentions
                      </h3>

                      {(activeEntry.caseItem.collaborationMessages || []).length > 0 ? (
                        <ul className="mt-2.5 space-y-2">
                          {activeEntry.caseItem.collaborationMessages.map((msg) => (
                            <li key={msg.id} className="rounded-xl bg-slate-50 p-2.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-[#0f2942]">
                                  {msg.authorName} ({msg.authorTeam})
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {formatDateTime(msg.timestamp)}
                                </span>
                              </div>
                              <p className="mt-1 text-slate-700">{msg.text}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-slate-400">
                          No internal staff messages yet.
                        </p>
                      )}

                      <form onSubmit={handlePostCollabMessage} className="mt-3 space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="text-[11px] font-medium text-slate-500">
                            Mention:
                          </span>
                          {activeEntry.caseItem.tasks
                            .filter((t) => t.team !== activeRole)
                            .map((t) => {
                              const picked = collabMentions.includes(t.team);
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => toggleMention(t.team)}
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                    picked
                                      ? 'bg-teal-600 text-white'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  @{t.team}
                                </button>
                              );
                            })}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={collabText}
                            onChange={(e) => {
                              setCollabText(e.target.value);
                              if (collabError) setCollabError('');
                            }}
                            placeholder="Write an internal coordination note for other teams..."
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163a5f]"
                          >
                            Post Note
                          </button>
                        </div>
                        {collabError && (
                          <p className="text-[11px] font-medium text-rose-600" role="alert">
                            {collabError}
                          </p>
                        )}
                      </form>
                    </div>

                    <div className="rounded-2xl border border-slate-200 p-4">
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        Shared Cross-Team Action Items
                      </h3>
                      {(activeEntry.caseItem.sharedActionItems || []).length > 0 && (
                        <ul className="mt-2 space-y-1.5">
                          {activeEntry.caseItem.sharedActionItems.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                            >
                              <label className="flex cursor-pointer items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={item.completed}
                                  onChange={() =>
                                    toggleSharedActionItem({
                                      caseId: activeEntry.caseItem.id,
                                      itemId: item.id,
                                      actorRole: activeRole,
                                    })
                                  }
                                  className="rounded border-slate-300 text-teal-600"
                                />
                                <span
                                  className={
                                    item.completed
                                      ? 'text-slate-400 line-through'
                                      : 'font-medium text-slate-800'
                                  }
                                >
                                  {item.title}
                                </span>
                              </label>
                              <span className="text-[11px] text-slate-500">
                                {item.assignedTeam}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <form onSubmit={handleAddActionItem} className="mt-2.5 space-y-2">
                        <div className="grid gap-2 md:grid-cols-12">
                          <input
                            type="text"
                            value={newActionTitle}
                            onChange={(e) => {
                              setNewActionTitle(e.target.value);
                              if (actionItemError) setActionItemError('');
                            }}
                            placeholder="Add shared action item..."
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs md:col-span-6"
                          />
                          <select
                            aria-label="Action item team"
                            value={newActionTeam}
                            onChange={(e) => setNewActionTeam(e.target.value)}
                            className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs md:col-span-4"
                          >
                            {activeEntry.caseItem.tasks.map((t) => (
                              <option key={t.id} value={t.team}>
                                {t.team}
                              </option>
                            ))}
                          </select>
                          <button
                            type="submit"
                            className="rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700 md:col-span-2"
                          >
                            Add
                          </button>
                        </div>
                        {actionItemError && (
                          <p className="text-[11px] font-medium text-rose-600" role="alert">
                            {actionItemError}
                          </p>
                        )}
                      </form>
                    </div>

                    {availableReferralDepartments.length > 0 && (
                      <form
                        onSubmit={handleInitiateReferral}
                        className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0f2942]">
                          <PlusCircle className="h-4 w-4 text-teal-600" />
                          <span>Initiate Warm Referral on {activeEntry.caseItem.id}</span>
                        </div>
                        <div className="mt-2.5 grid gap-2 md:grid-cols-12">
                          <select
                            aria-label="Select department to refer"
                            value={referralDept}
                            onChange={(e) => setReferralDept(e.target.value)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 md:col-span-5"
                          >
                            {availableReferralDepartments.map((dept) => (
                              <option key={dept.id} value={dept.team}>
                                {dept.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={referralReason}
                            onChange={(e) => setReferralReason(e.target.value)}
                            placeholder="Referral reason..."
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 md:col-span-4"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-[#0f2942] px-3 py-2 text-xs font-semibold text-white hover:bg-[#163a5f] md:col-span-3"
                          >
                            Send Warm Referral
                          </button>
                        </div>
                      </form>
                    )}

                    {(activeEntry.caseItem.referrals || []).length > 0 && (
                      <div className="rounded-2xl border border-slate-200 p-4">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Case Referrals ({activeEntry.caseItem.referrals.length})
                        </h4>
                        <ul className="mt-2 space-y-2">
                          {activeEntry.caseItem.referrals.map((r) => (
                            <li
                              key={r.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs"
                            >
                              <div>
                                <span className="font-semibold">
                                  {r.fromTeam} → {r.toTeam}
                                </span>
                                <p className="text-[11px] text-slate-600">{r.reason}</p>
                                {r.decisionReason && (
                                  <p className="text-[11px] text-slate-500">
                                    Decision note: {r.decisionReason}
                                  </p>
                                )}
                              </div>
                              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold">
                                {r.status}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: Next Expected Update & Follow-ups */}
                {activeTab === 'followups' && (
                  <div className="mt-4 space-y-4">
                    <form
                      onSubmit={handleSaveNextUpdate}
                      className="space-y-3 rounded-2xl border border-slate-200 p-4"
                    >
                      <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold text-slate-900">
                        <CalendarClock className="h-4 w-4 text-teal-600" />
                        Set Next Expected Update for Student
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Expected Date
                          </label>
                          <input
                            type="date"
                            value={nextUpdateDate}
                            onChange={(e) => setNextUpdateDate(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Responsible Department
                          </label>
                          <select
                            value={nextUpdateDept}
                            onChange={(e) => setNextUpdateDept(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                          >
                            {activeEntry.caseItem.tasks.map((t) => (
                              <option key={t.id} value={t.team}>
                                {t.team}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={nextUpdateNote}
                        onChange={(e) => setNextUpdateNote(e.target.value)}
                        placeholder="What will the student receive by this date?"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={nextUpdateDelayed}
                            onChange={(e) => setNextUpdateDelayed(e.target.checked)}
                            className="rounded border-slate-300"
                          />
                          Notify student that this update is delayed
                        </label>
                        <button
                          type="submit"
                          className="rounded-xl bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163a5f]"
                        >
                          Save Expected Update
                        </button>
                      </div>
                    </form>

                    <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        Follow-Up Management
                      </h3>

                      {(activeEntry.caseItem.followUps || []).length > 0 && (
                        <ul className="space-y-2">
                          {activeEntry.caseItem.followUps.map((fu) => (
                            <li
                              key={fu.id}
                              className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-900">
                                  {fu.assignedTeam} • {formatDate(fu.scheduledDate)}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    fu.status === 'Completed'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-blue-100 text-blue-800'
                                  }`}
                                >
                                  {fu.status}
                                </span>
                              </div>
                              <p className="text-slate-600">{fu.note}</p>
                              {fu.status === 'Scheduled' ? (
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={outcomeNotes[fu.id] || ''}
                                    onChange={(e) =>
                                      setOutcomeNotes((prev) => ({
                                        ...prev,
                                        [fu.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Record follow-up outcome..."
                                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      completeFollowUp({
                                        caseId: activeEntry.caseItem.id,
                                        followUpId: fu.id,
                                        outcome: outcomeNotes[fu.id],
                                        actorRole: activeRole,
                                      })
                                    }
                                    className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                                  >
                                    Complete
                                  </button>
                                </div>
                              ) : (
                                fu.outcome && (
                                  <p className="font-medium text-emerald-700">
                                    Outcome: {fu.outcome}
                                  </p>
                                )
                              )}
                            </li>
                          ))}
                        </ul>
                      )}

                      <form onSubmit={handleScheduleFollowUp} className="space-y-2">
                        <div className="grid gap-2 md:grid-cols-12">
                          <input
                            type="date"
                            aria-label="Follow-up date"
                            value={followUpDate}
                            onChange={(e) => {
                              setFollowUpDate(e.target.value);
                              if (followUpError) setFollowUpError('');
                            }}
                            className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs md:col-span-3"
                          />
                          <select
                            aria-label="Follow-up department"
                            value={followUpDept}
                            onChange={(e) => setFollowUpDept(e.target.value)}
                            className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs md:col-span-4"
                          >
                            {activeEntry.caseItem.tasks.map((t) => (
                              <option key={t.id} value={t.team}>
                                {t.team}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={followUpNote}
                            onChange={(e) => {
                              setFollowUpNote(e.target.value);
                              if (followUpError) setFollowUpError('');
                            }}
                            placeholder="Follow-up goal..."
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs md:col-span-3"
                          />
                          <button
                            type="submit"
                            className="rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700 md:col-span-2"
                          >
                            Schedule
                          </button>
                        </div>
                        {followUpError && (
                          <p className="text-[11px] font-medium text-rose-600" role="alert">
                            {followUpError}
                          </p>
                        )}
                      </form>
                    </div>
                  </div>
                )}

                {/* TAB 4: Chronological Timeline */}
                {activeTab === 'timeline' && (
                  <div className="mt-4">
                    <p className="mb-3 text-xs text-slate-500">
                      Complete chronological record with automatic privacy filtering for sensitive clinical notes.
                    </p>
                    <Timeline
                      entries={activeEntry.caseItem.timeline}
                      viewerRole={activeRole}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
