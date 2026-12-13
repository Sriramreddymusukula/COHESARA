import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  DEPARTMENT_SOLUTIONS,
  ROOT_CAUSE_CATEGORIES,
} from '../src/data/departmentSolutions.js';

dotenv.config();

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json({ limit: '50kb' }));

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('GEMINI_API_KEY is missing from the .env file');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });
const GEMINI_MODEL = 'gemini-3.1-flash-lite';

const DEPARTMENTS = [
  {
    team: 'Academic Advising',
    isConfidential: false,
    scope: 'Course load, low grades, missed classes, study plans, assignment extensions.',
  },
  {
    team: 'Exams & Deferrals',
    isConfidential: false,
    scope: 'Exam rescheduling, special consideration, hardship/medical exam deferrals.',
  },
  {
    team: 'Career & Placement',
    isConfidential: false,
    scope: 'Internship pressure, clinical placements, work-study support.',
  },
  {
    team: 'Financial Aid & Bursaries',
    isConfidential: false,
    scope: 'Emergency hardship grants, bursaries, scholarships, living-cost stipends.',
  },
  {
    team: 'Tuition & Billing',
    isConfidential: false,
    scope: 'Overdue tuition fees, payment plans, late-fee holds, fee waivers.',
  },
  {
    team: 'Mental Health & Counselling',
    isConfidential: true,
    scope: 'Stress, anxiety, burnout, depression, emotional overwhelm, counselling.',
  },
  {
    team: 'Campus Health Clinic',
    isConfidential: true,
    scope: 'Physical illness, sleep/insomnia/fatigue medical care, medical notes.',
  },
  {
    team: 'Peer Mentorship & Wellbeing',
    isConfidential: false,
    scope: 'Immediate 16-hour peer check-ins, social connection, bridge support while waiting.',
  },
  {
    team: 'Disability & Accessibility',
    isConfidential: false,
    scope: 'Learning accommodations, extra exam time, mobility/injury support, recorded lectures.',
  },
  {
    team: 'Residence & Housing',
    isConfidential: false,
    scope: 'Dorm rent grace periods, roommate issues, emergency accommodation.',
  },
  {
    team: 'International Student Office',
    isConfidential: false,
    scope: 'Student visa compliance, overseas wire delays, reduced-load authorization.',
  },
  {
    team: 'Safeguarding & Crisis',
    isConfidential: true,
    scope: 'Self-harm, suicidal ideation, unsafe living situation, acute crisis intervention.',
  },
];

const VALID_TEAMS = new Set(DEPARTMENTS.map((d) => d.team));
const CONFIDENTIAL_TEAMS = new Set(
  DEPARTMENTS.filter((d) => d.isConfidential).map((d) => d.team)
);
const VALID_ROOT_CAUSES = new Set(ROOT_CAUSE_CATEGORIES);

function cleanJsonResponse(rawText = '') {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const jsonStr = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(jsonStr);
}

app.get('/', (req, res) => {
  res.json({ message: 'UniConnect AI backend is running!', model: GEMINI_MODEL });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, model: GEMINI_MODEL });
});

/**
 * Primary Gemini Case Triage, Summarization, Root Cause Identification & Department Routing
 */
app.post('/api/analyze-case', async (req, res) => {
  try {
    const { text, urgency = 'Medium', selectedCategories = [] } = req.body || {};

    if (!text || typeof text !== 'string' || text.trim().length < 10) {
      return res.status(400).json({
        error: 'Please describe your concern (at least 10 characters) so AI can summarize and route it.',
      });
    }

    if (text.length > 10000) {
      return res.status(400).json({
        error: 'Concern is too long. Please keep it under 10,000 characters.',
      });
    }

    const deptCatalogText = DEPARTMENTS.map(
      (d) => `- "${d.team}" (${d.isConfidential ? 'Confidential' : 'Standard'}): ${d.scope}`
    ).join('\n');

    const prompt = `You are UniConnect's university student-support triage and case-routing assistant (Track 03: Joined-Up Case Management).

Analyze the student's concern and return ONLY valid JSON matching this exact schema:
{
  "summary": "A clear, empathetic 2-3 sentence summary covering: (1) the core problem(s), (2) how it is affecting the student, and (3) what coordinated support is needed. Do not invent facts.",
  "rootCauseCategory": "Exact category from the Root Cause list below",
  "rootCauseDetail": "1 concise sentence explaining the primary root cause for university leadership tracking.",
  "keyNeeds": ["short phrase 1", "short phrase 2"],
  "suggestedPriority": "High" | "Medium" | "Low",
  "priorityReason": "Short explanation of why this priority fits.",
  "distressDetected": true | false,
  "coordinatorDepartment": "Exact department name from the 12 departments list",
  "recommendedDepartments": [
    {
      "team": "Exact department name from the 12 departments list",
      "reason": "1 concise sentence explaining why this department should be involved.",
      "role": "Primary" | "Supporting",
      "suggestedConsent": "summary" | "full"
    }
  ]
}

Rules:
1. Choose between 1 and 5 departments from the exact 12 departments below that directly address every distinct issue in the student's text.
2. For any confidential/clinical department ("Mental Health & Counselling", "Campus Health Clinic", "Safeguarding & Crisis"), set "suggestedConsent" to "summary" by default; for non-clinical departments set "full".
3. Set "distressDetected": true AND include "Safeguarding & Crisis" with "suggestedPriority": "High" if the text expresses hopelessness, self-harm, suicide, feeling unsafe, or acute crisis.
4. Pick the single most accurate "rootCauseCategory" from:
${ROOT_CAUSE_CATEGORIES.map((r) => `- "${r}"`).join('\n')}
5. Student's pre-selected areas (if any): ${selectedCategories.length ? selectedCategories.join(', ') : 'None yet'}. Student-indicated urgency: ${urgency}.

12 University Support Departments:
${deptCatalogText}

Student Concern:
"""
${text.trim()}
"""`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        maxOutputTokens: 800,
        responseMimeType: 'application/json',
      },
    });

    const parsed = cleanJsonResponse(response.text || '{}');

    const recommendedDepartments = Array.isArray(parsed.recommendedDepartments)
      ? parsed.recommendedDepartments
          .filter((d) => d && VALID_TEAMS.has(d.team))
          .slice(0, 5)
          .map((d) => ({
            team: d.team,
            reason: String(d.reason || 'Recommended based on student concern.').trim(),
            role: d.role === 'Primary' ? 'Primary' : 'Supporting',
            suggestedConsent: CONFIDENTIAL_TEAMS.has(d.team)
              ? 'summary'
              : d.suggestedConsent === 'summary'
              ? 'summary'
              : 'full',
          }))
      : [];

    const distressDetected = Boolean(parsed.distressDetected);
    if (
      distressDetected &&
      !recommendedDepartments.some((d) => d.team === 'Safeguarding & Crisis')
    ) {
      recommendedDepartments.unshift({
        team: 'Safeguarding & Crisis',
        reason: 'Urgent distress indicators detected — immediate human safeguarding support.',
        role: 'Primary',
        suggestedConsent: 'summary',
      });
    }

    const coordinatorDepartment = VALID_TEAMS.has(parsed.coordinatorDepartment)
      ? parsed.coordinatorDepartment
      : recommendedDepartments[0]?.team || 'Academic Advising';

    const suggestedPriority = ['High', 'Medium', 'Low'].includes(parsed.suggestedPriority)
      ? parsed.suggestedPriority
      : distressDetected
      ? 'High'
      : urgency;

    const rootCauseCategory = VALID_ROOT_CAUSES.has(parsed.rootCauseCategory)
      ? parsed.rootCauseCategory
      : ROOT_CAUSE_CATEGORIES[0];

    res.json({
      summary: String(parsed.summary || '').trim(),
      rootCauseCategory,
      rootCauseDetail: String(
        parsed.rootCauseDetail || 'Identified from primary concern details.'
      ).trim(),
      keyNeeds: Array.isArray(parsed.keyNeeds) ? parsed.keyNeeds.slice(0, 5) : [],
      suggestedPriority: distressDetected ? 'High' : suggestedPriority,
      priorityReason: String(
        parsed.priorityReason || 'Evaluated from student concern details and urgency.'
      ).trim(),
      distressDetected,
      coordinatorDepartment,
      recommendedDepartments,
      source: 'gemini',
    });
  } catch (error) {
    console.error('Gemini analyze-case error:', error);
    res.status(500).json({
      error: 'Unable to analyze and route the concern with Gemini right now.',
    });
  }
});

/**
 * Gemini Department Solution Recommender:
 * Matches the student's issue against the department's pre-existing solutions catalog,
 * or advises when a completely new custom action is needed.
 */
app.post('/api/recommend-solution', async (req, res) => {
  try {
    const { team, description, rootCause = '' } = req.body || {};

    if (!team || !VALID_TEAMS.has(team)) {
      return res.status(400).json({ error: 'Valid department team is required.' });
    }
    if (!description || typeof description !== 'string') {
      return res.status(400).json({ error: 'Student description is required.' });
    }

    const catalog = DEPARTMENT_SOLUTIONS[team] || [];

    const prompt = `You are an experienced specialist in "${team}" at a university.
Review the student's concern and match it to the pre-existing solutions this department normally provides.

Pre-existing solutions for "${team}":
${catalog.map((s) => `- id: "${s.id}", title: "${s.title}", standardAction: "${s.actionText}"`).join('\n')}

Student Concern:
"""
${description.trim()}
"""
Root Cause: ${rootCause || 'Not specified'}

Return ONLY valid JSON:
{
  "recommendedSolutions": [
    {
      "id": "exact id from pre-existing list",
      "title": "exact title from pre-existing list",
      "why": "1 concise sentence explaining why this pre-existing solution fits this student's case",
      "actionText": "Specific student-friendly action message tailored slightly to this student's situation"
    }
  ],
  "needsCustomSolution": true | false,
  "customSuggestion": "If none of the pre-existing solutions fit well, suggest a tailored action for the student; otherwise empty string."
}

Pick 1 to 2 best matching pre-existing solutions (or 0 if truly none apply and set needsCustomSolution: true).`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        maxOutputTokens: 500,
        responseMimeType: 'application/json',
      },
    });

    const parsed = cleanJsonResponse(response.text || '{}');
    const validIds = new Set(catalog.map((s) => s.id));

    const recommendedSolutions = Array.isArray(parsed.recommendedSolutions)
      ? parsed.recommendedSolutions
          .filter((s) => s && validIds.has(s.id))
          .slice(0, 3)
          .map((s) => {
            const orig = catalog.find((c) => c.id === s.id);
            return {
              id: orig.id,
              title: orig.title,
              why: String(s.why || 'Matches student concern.').trim(),
              actionText: String(s.actionText || orig.actionText).trim(),
            };
          })
      : [];

    res.json({
      recommendedSolutions,
      needsCustomSolution: Boolean(parsed.needsCustomSolution || recommendedSolutions.length === 0),
      customSuggestion: String(parsed.customSuggestion || '').trim(),
      source: 'gemini',
    });
  } catch (error) {
    console.error('Gemini recommend-solution error:', error);
    res.status(500).json({
      error: 'Unable to recommend department solutions right now.',
    });
  }
});

/**
 * Direct Summarize endpoint
 */
app.post('/api/summarize', async (req, res) => {
  try {
    const { text } = req.body || {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({
        error: 'Please provide a concern to summarize.',
      });
    }

    if (text.length > 10000) {
      return res.status(400).json({
        error: 'Concern is too long. Please keep it under 10,000 characters.',
      });
    }

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Summarize this university student's concern clearly in 3 concise sentences covering: (1) the core issue(s), (2) the impact on their studies/wellbeing, and (3) what support they need. Do not invent details.

${text.trim()}`,
      config: {
        maxOutputTokens: 280,
        temperature: 0.2,
      },
    });

    res.json({
      summary: (response.text || '').trim(),
      source: 'gemini',
    });
  } catch (error) {
    console.error('Gemini summarization error:', error);
    res.status(500).json({
      error: 'Unable to summarize the concern. Please try again.',
    });
  }
});

/**
 * Staff / Case Coordinator AI Handoff Summary & Department Gap Check
 */
app.post('/api/handoff-summary', async (req, res) => {
  try {
    const {
      caseId,
      priority,
      description,
      tasks = [],
      sharedActionItems = [],
      collaborationNotes = [],
    } = req.body || {};

    if (!description || typeof description !== 'string') {
      return res.status(400).json({ error: 'Case description is required.' });
    }

    const safeTasks = (Array.isArray(tasks) ? tasks : []).map((t) => ({
      team: t.team,
      owner: t.owner,
      status: t.status,
      update: CONFIDENTIAL_TEAMS.has(t.team)
        ? 'Confidential clinical details restricted.'
        : t.lastUpdate,
    }));

    const prompt = `You are a university Case Coordinator assistant creating a privacy-safe cross-department handoff brief for Case ${caseId || ''} (${priority || 'Medium'} Priority).
Return ONLY valid JSON:
{
  "handoffSummary": "3-4 concise bullet points using '• ' covering: Core Student Need, Current Multi-Team Status, Pending Action / Next Milestone, and Coordination Priority.",
  "suggestedAdditionalDepartment": {
    "team": "Exact department name from the 12 departments list or null if no gap",
    "reason": "Why this team should be added, or empty string"
  }
}

Never invent clinical details. Only summarize facts below.
12 Departments: ${DEPARTMENTS.map((d) => d.team).join(', ')}

Student Story:
${description}

Currently Assigned Departments:
${JSON.stringify(safeTasks)}

Shared Action Items:
${JSON.stringify((Array.isArray(sharedActionItems) ? sharedActionItems : []).slice(0, 8))}

Recent Staff Coordination Notes:
${JSON.stringify((Array.isArray(collaborationNotes) ? collaborationNotes : []).slice(-5))}`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        maxOutputTokens: 500,
        responseMimeType: 'application/json',
      },
    });

    const parsed = cleanJsonResponse(response.text || '{}');
    const suggestedDept =
      parsed.suggestedAdditionalDepartment &&
      VALID_TEAMS.has(parsed.suggestedAdditionalDepartment.team) &&
      !safeTasks.some((t) => t.team === parsed.suggestedAdditionalDepartment.team)
        ? parsed.suggestedAdditionalDepartment
        : null;

    res.json({
      handoffSummary: String(parsed.handoffSummary || '').trim(),
      suggestedAdditionalDepartment: suggestedDept,
      source: 'gemini',
    });
  } catch (error) {
    console.error('Gemini handoff-summary error:', error);
    res.status(500).json({
      error: 'Unable to generate AI handoff summary right now.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`UniConnect AI backend running at http://localhost:${PORT} (${GEMINI_MODEL})`);
});
