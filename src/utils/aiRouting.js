import { CATEGORIES } from '../data/mockData';
import { DEPARTMENT_SOLUTIONS, inferRootCause } from '../data/departmentSolutions';
import {
  computeSmartPriority,
  detectSelfHarmRisk,
  generateAiHandoffSummary,
  isConfidentialTeam,
} from './caseHelpers';

const TEAM_KEYWORDS = [
  {
    team: 'Tuition & Billing',
    regex: /\b(tuition|fee|fees|billing|invoice|late fee|payment plan|overdue)\b/i,
    reason: 'Mentioned tuition or fee payment concerns — Billing can arrange payment plans or fee holds.',
  },
  {
    team: 'Financial Aid & Bursaries',
    regex: /\b(bursary|grant|scholarship|financial crisis|money|afford|living cost|stipend|income|rent|hardship|funds?)\b/i,
    reason: 'Financial strain detected — Financial Aid can assess emergency grants or bursaries.',
  },
  {
    team: 'Academic Advising',
    regex: /\b(grade|grades|marks|falling behind|course|class|classes|extension|assignment|gpa|study plan|missed)\b/i,
    reason: 'Academic impact mentioned — Advising can coordinate coursework extensions and study plans.',
  },
  {
    team: 'Exams & Deferrals',
    regex: /\b(exam|exams|midterm|final|test|defer|deferral|reschedule|clash)\b/i,
    reason: 'Exam or assessment difficulty noted — Exams & Deferrals handles special consideration.',
  },
  {
    team: 'Mental Health & Counselling',
    regex: /\b(stress|stressed|anxiety|anxious|burnout|overwhelm|overwhelmed|depress|panic|mental|counselling|counseling|sleep|insomnia)\b/i,
    reason: 'Emotional stress or sleep impact noted — Counselling offers confidential support.',
  },
  {
    team: 'Campus Health Clinic',
    regex: /\b(sick|illness|fever|headache|fatigue|doctor|medical|clinic|health|pain|injury|migraine)\b/i,
    reason: 'Physical health symptoms mentioned — Campus Health Clinic can provide medical care and notes.',
  },
  {
    team: 'Disability & Accessibility',
    regex: /\b(disability|accommodat|adhd|dyslexia|mobility|wheelchair|crutch|recorded lecture|extra time|accessible)\b/i,
    reason: 'Learning or physical accommodation needs noted — Accessibility can arrange adjustments.',
  },
  {
    team: 'Residence & Housing',
    regex: /\b(dorm|housing|residence|roommate|evict|eviction|accommodation|landlord|homeless)\b/i,
    reason: 'Housing or residence concern detected — Residence & Housing can help stabilize accommodation.',
  },
  {
    team: 'International Student Office',
    regex: /\b(visa|international|passport|overseas|wire transfer|immigration|permit)\b/i,
    reason: 'International student or visa context detected — International Office can advise on compliance.',
  },
  {
    team: 'Career & Placement',
    regex: /\b(internship|placement|co-op|work-study|employer|career)\b/i,
    reason: 'Placement or work-study pressure noted — Career & Placement can coordinate adjustments.',
  },
  {
    team: 'Peer Mentorship & Wellbeing',
    regex: /\b(lonely|isolated|alone|someone to talk|peer|mentor|homesick)\b/i,
    reason: 'Social or peer connection could help — Peer Mentorship offers a 16-hour bridge check-in.',
  },
];

/**
 * Deterministic fallback when the Gemini backend is offline (e.g. unit tests).
 */
export function buildFallbackCaseAnalysis(text = '', urgency = 'Medium', selectedCategories = []) {
  const clean = text.trim();
  const crisis = detectSelfHarmRisk(clean);
  const matchedMap = new Map();

  selectedCategories.forEach((team) => {
    if (CATEGORIES.some((c) => c.team === team)) {
      matchedMap.set(team, {
        team,
        reason: 'Selected by student during intake.',
        role: matchedMap.size === 0 ? 'Primary' : 'Supporting',
        suggestedConsent: isConfidentialTeam(team) ? 'summary' : 'full',
      });
    }
  });

  TEAM_KEYWORDS.forEach((rule) => {
    if (rule.regex.test(clean) && !matchedMap.has(rule.team)) {
      matchedMap.set(rule.team, {
        team: rule.team,
        reason: rule.reason,
        role: matchedMap.size === 0 ? 'Primary' : 'Supporting',
        suggestedConsent: isConfidentialTeam(rule.team) ? 'summary' : 'full',
      });
    }
  });

  if (crisis.isCrisis) {
    matchedMap.set('Safeguarding & Crisis', {
      team: 'Safeguarding & Crisis',
      reason: 'Urgent distress indicators detected — immediate human safeguarding support.',
      role: 'Primary',
      suggestedConsent: 'summary',
    });
  }

  if (matchedMap.size === 0) {
    matchedMap.set('Academic Advising', {
      team: 'Academic Advising',
      reason: 'General starting point to review your situation and connect additional teams if needed.',
      role: 'Primary',
      suggestedConsent: 'full',
    });
  }

  const recommendedDepartments = Array.from(matchedMap.values()).slice(0, 5);
  const teamIds = recommendedDepartments.map((d) => d.team);
  const smart = computeSmartPriority(teamIds, urgency, clean);
  const root = inferRootCause({ description: clean, categories: teamIds });

  const snippet = clean.length > 180 ? `${clean.slice(0, 177)}...` : clean;
  const summary = `Student reports: ${snippet} Coordinated support has been identified across ${teamIds.join(', ')} so the student does not need to repeat their story.`;

  return {
    summary,
    rootCauseCategory: root.category,
    rootCauseDetail: root.detail,
    keyNeeds: teamIds.slice(0, 3),
    suggestedPriority: smart.priority,
    priorityReason: smart.reason,
    distressDetected: crisis.isCrisis,
    coordinatorDepartment: recommendedDepartments[0].team,
    recommendedDepartments,
    source: 'local-fallback',
  };
}

/**
 * Calls Gemini /api/analyze-case to summarize, identify root cause, and route the student's concern.
 */
export async function analyzeAndRouteCase({ text, urgency = 'Medium', selectedCategories = [] }) {
  try {
    const response = await fetch('/api/analyze-case', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, urgency, selectedCategories }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || 'AI routing request failed');
    }

    const data = await response.json();
    if (!data.summary || !Array.isArray(data.recommendedDepartments) || data.recommendedDepartments.length === 0) {
      throw new Error('Incomplete AI routing payload');
    }
    return data;
  } catch {
    return buildFallbackCaseAnalysis(text, urgency, selectedCategories);
  }
}

/**
 * Calls Gemini /api/recommend-solution to match pre-existing department solutions
 * to the student's specific concern, with deterministic fallback.
 */
export async function recommendDepartmentSolutions({ team, description, rootCause = '' }) {
  const catalog = DEPARTMENT_SOLUTIONS[team] || [];
  try {
    const response = await fetch('/api/recommend-solution', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team, description, rootCause }),
    });
    if (!response.ok) throw new Error('Solution recommendation failed');
    const data = await response.json();
    if (!Array.isArray(data.recommendedSolutions)) throw new Error('Invalid payload');
    return data;
  } catch {
    const lower = (description || '').toLowerCase();
    const scored = catalog.map((item) => {
      const words = item.title.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
      const hits = words.filter((w) => lower.includes(w)).length;
      return { ...item, hits };
    });
    scored.sort((a, b) => b.hits - a.hits);
    return {
      recommendedSolutions: scored.slice(0, 2).map((s) => ({
        id: s.id,
        title: s.title,
        why: 'Matches this department’s standard support options for the reported concern.',
        actionText: s.actionText,
      })),
      needsCustomSolution: false,
      customSuggestion: '',
      source: 'local-fallback',
    };
  }
}

/**
 * Calls Gemini /api/handoff-summary for Case Coordinator / Staff shared handoff briefs.
 */
export async function generateGeminiHandoffSummary(caseItem) {
  if (!caseItem) return { handoffSummary: '', suggestedAdditionalDepartment: null, source: 'none' };

  try {
    const response = await fetch('/api/handoff-summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caseId: caseItem.id,
        priority: caseItem.priority || caseItem.urgency,
        description: caseItem.description,
        tasks: caseItem.tasks,
        sharedActionItems: caseItem.sharedActionItems,
        collaborationNotes: (caseItem.collaborationMessages || []).map((m) => ({
          team: m.authorTeam,
          text: m.text,
        })),
      }),
    });

    if (!response.ok) {
      throw new Error('AI handoff request failed');
    }

    const data = await response.json();
    if (!data.handoffSummary) throw new Error('Empty handoff summary');
    return data;
  } catch {
    return {
      handoffSummary: generateAiHandoffSummary(caseItem),
      suggestedAdditionalDepartment: null,
      source: 'local-fallback',
    };
  }
}
