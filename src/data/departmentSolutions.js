export const ROOT_CAUSE_CATEGORIES = [
  'Financial Hardship & Fee Pressure',
  'Exam Overload & Scheduling Clashes',
  'Academic Progression & Coursework',
  'Mental Health, Stress & Burnout',
  'Physical Health, Sleep & Injury',
  'Housing & Accommodation Instability',
  'International Visa & Transfer Delays',
  'Campus Safety & Crisis',
  'Placement & Work-Study Pressure',
  'Accessibility & Learning Adjustments',
];

export const DEPARTMENT_SOLUTIONS = {
  'Academic Advising': [
    {
      id: 'acad-ext',
      title: 'Coursework & Assignment Extension (7 Days)',
      actionText:
        'Approved a 7-day coursework extension across affected modules and set up a recovery study schedule.',
    },
    {
      id: 'acad-load',
      title: 'Reduced Course Load & Progression Plan',
      actionText:
        'Prepared a reduced course-load adjustment plan so you can focus on core credits without academic penalty.',
    },
    {
      id: 'acad-tutor',
      title: 'Targeted Faculty Tutoring & Catch-Up',
      actionText:
        'Matched you with departmental academic tutoring and provided structured catch-up milestones.',
    },
    {
      id: 'acad-attend',
      title: 'Attendance Forgiveness & Lecture Catch-Up',
      actionText:
        'Granted compassionate attendance relief for missed classes and unlocked missed session materials.',
    },
    {
      id: 'acad-withdraw',
      title: 'Late Drop Without Academic Penalty',
      actionText:
        'Authorized a compassionate late course drop with zero GPA penalty so you can protect your overall standing.',
    },
    {
      id: 'acad-mentor',
      title: 'Weekly Academic Check-In & Milestone Plan',
      actionText:
        'Scheduled bi-weekly advisor check-ins to break upcoming deadlines into manageable weekly milestones.',
    },
  ],
  'Exams & Deferrals': [
    {
      id: 'exam-resched',
      title: 'Alternative Exam Slot (Clash Resolution)',
      actionText:
        'Confirmed an alternative exam sitting to eliminate your overlapping exam schedule.',
    },
    {
      id: 'exam-defer',
      title: 'Hardship / Medical Exam Deferral',
      actionText:
        'Approved special consideration exam deferral to the supplementary sitting with zero grade penalty.',
    },
    {
      id: 'exam-split',
      title: 'Extra Time & Rest-Break Exam Permit',
      actionText:
        'Issued an exam accommodation permit with extra writing time and supervised rest breaks.',
    },
    {
      id: 'exam-reweight',
      title: 'Assessment Weight Redistribution Request',
      actionText:
        'Submitted faculty approval to shift missed midterm weight to the final assessment or coursework.',
    },
    {
      id: 'exam-remote',
      title: 'Proctored Alternative / Quiet Exam Room',
      actionText:
        'Assigned a low-distraction private exam room to support focus during acute stress or recovery.',
    },
    {
      id: 'exam-waive',
      title: 'Deferred Exam Fee Waiver',
      actionText:
        'Waived the standard exam rescheduling fee due to verified hardship or medical circumstances.',
    },
  ],
  'Career & Placement': [
    {
      id: 'car-site',
      title: 'Closer Placement Site Transfer',
      actionText:
        'Initiated transfer to a closer placement site to reduce commute cost and shift fatigue.',
    },
    {
      id: 'car-shift',
      title: 'Shift Schedule Adjustment with Employer',
      actionText:
        'Coordinated with your placement supervisor to pause rotating night shifts and balance hours.',
    },
    {
      id: 'car-alt',
      title: 'Alternative Project / Work-Study Credit',
      actionText:
        'Approved an on-campus alternative placement credit option so graduation timeline stays on track.',
    },
    {
      id: 'car-split',
      title: 'Split Placement Hours Across Semesters',
      actionText:
        'Arranged part-time placement pacing across two terms to prevent burnout alongside coursework.',
    },
    {
      id: 'car-campus',
      title: 'Priority On-Campus Paid Work-Study Role',
      actionText:
        'Matched you with flexible on-campus work-study openings to replace lost external income.',
    },
    {
      id: 'car-coach',
      title: 'Employer Accommodation & Return-to-Work Brief',
      actionText:
        'Provided formal university liaison support to negotiate medical or hardship leave with your placement host.',
    },
  ],
  'Financial Aid & Bursaries': [
    {
      id: 'fin-grant',
      title: 'Emergency Hardship Grant (₹15,000–₹45,000)',
      actionText:
        'Approved an emergency non-repayable hardship grant to cover immediate study and living costs.',
    },
    {
      id: 'fin-loan',
      title: 'Interest-Free Short-Term Bridge Loan',
      actionText:
        'Issued an interest-free short-term bridge loan until your family or scholarship funds arrive.',
    },
    {
      id: 'fin-stipend',
      title: 'Commute / Placement Travel Stipend',
      actionText:
        'Approved a dedicated travel and living-cost stipend disbursed directly to your student account.',
    },
    {
      id: 'fin-food',
      title: 'Campus Meal & Essential Living Voucher',
      actionText:
        'Issued immediate campus dining and grocery vouchers to relieve weekly living-expense pressure.',
    },
    {
      id: 'fin-tech',
      title: 'Course Materials & Laptop Support Grant',
      actionText:
        'Approved a textbook, lab-kit, and laptop-loan bursary so you stay equipped for classes.',
    },
    {
      id: 'fin-renew',
      title: 'Scholarship Appeal & Grace Extension',
      actionText:
        'Filed a compassionate merit-scholarship grace extension so temporary grade drops do not revoke funding.',
    },
  ],
  'Tuition & Billing': [
    {
      id: 'bill-emi',
      title: 'Installment Payment Plan (EMI)',
      actionText:
        'Activated a flexible monthly tuition installment plan (EMI) tailored to your cash flow.',
    },
    {
      id: 'bill-hold',
      title: '14–30 Day Late-Fee & Enrollment Hold',
      actionText:
        'Placed a 30-day late-fee hold on your account so classes and portal access remain uninterrupted.',
    },
    {
      id: 'bill-waiver',
      title: 'Hardship Fee Waiver Review',
      actionText:
        'Submitted your lab/late-fee charges for compassionate hardship waiver clearance.',
    },
    {
      id: 'bill-sponsor',
      title: 'Sponsor / Third-Party Invoice Deferral',
      actionText:
        'Updated billing terms to await delayed sponsor or family bank remittance without penalties.',
    },
    {
      id: 'bill-refund',
      title: 'Compassionate Credit Transfer / Refund',
      actionText:
        'Processed fee credit carry-forward for dropped or deferred courses due to documented hardship.',
    },
    {
      id: 'bill-clear',
      title: 'Temporary Exam & Transcript Clearance',
      actionText:
        'Lifted financial registration blocks so you can sit exams and access academic records.',
    },
  ],
  'Mental Health & Counselling': [
    {
      id: 'mh-triage',
      title: 'Priority Same-Week Intake Counselling',
      actionText:
        'Scheduled a priority confidential intake session this week with a clinical counsellor.',
    },
    {
      id: 'mh-cbt',
      title: 'Stress, Anxiety & Sleep Therapy Plan',
      actionText:
        'Started a structured weekly therapy and sleep-recovery support plan (in-person or telehealth).',
    },
    {
      id: 'mh-tele',
      title: 'Flexible Evening Telehealth Session',
      actionText:
        'Booked an evening telehealth counselling slot to fit around your class and shift schedule.',
    },
    {
      id: 'mh-grief',
      title: 'Family Crisis & Grief Counselling Track',
      actionText:
        'Assigned a trauma-informed counsellor specializing in family crisis, grief, and acute adjustment.',
    },
    {
      id: 'mh-letter',
      title: 'Confidential Wellbeing Support Letter',
      actionText:
        'Prepared a privacy-safe support verification letter (no clinical details exposed) for exam/academic relief.',
    },
    {
      id: 'mh-group',
      title: 'Guided Resilience & Burnout Workshop',
      actionText:
        'Enrolled you in a small confidential mindfulness and burnout-recovery group starting this week.',
    },
  ],
  'Campus Health Clinic': [
    {
      id: 'hc-doc',
      title: 'Medical Documentation & Special Consideration Note',
      actionText:
        'Completed your medical documentation and shared clearance (with your consent) for academic relief.',
    },
    {
      id: 'hc-sleep',
      title: 'Clinical Sleep & Fatigue Assessment',
      actionText:
        'Scheduled a campus physician consultation for sleep disruption, fatigue, and physical wellbeing.',
    },
    {
      id: 'hc-gp',
      title: 'Same-Day Nurse / GP Triage Appointment',
      actionText:
        'Booked a same-day medical triage appointment at the Campus Health Clinic.',
    },
    {
      id: 'hc-rx',
      title: 'Prescription & Treatment Continuity Support',
      actionText:
        'Coordinated campus pharmacy support and ongoing primary-care treatment follow-up.',
    },
    {
      id: 'hc-physio',
      title: 'Injury Recovery & Mobility Clearance',
      actionText:
        'Issued temporary injury recovery guidelines and physiotherapy referral for campus mobility support.',
    },
    {
      id: 'hc-tele',
      title: 'Nurse Telehealth Check-In & Monitoring',
      actionText:
        'Scheduled a follow-up nurse telehealth check-in to monitor recovery without extra campus travel.',
    },
  ],
  'Peer Mentorship & Wellbeing': [
    {
      id: 'peer-16h',
      title: '16-Hour Peer Mentor Bridge Check-In',
      actionText:
        'Connected you with a trained senior peer mentor for an immediate check-in within 16 hours.',
    },
    {
      id: 'peer-buddy',
      title: 'Weekly Study & Wellbeing Buddy Pairing',
      actionText:
        'Paired you with a weekly peer buddy for steady check-ins and campus navigation support.',
    },
    {
      id: 'peer-group',
      title: 'Student Wellbeing Circle Invitation',
      actionText:
        'Shared details for our drop-in student wellbeing group so you have ongoing peer support.',
    },
    {
      id: 'peer-intl',
      title: 'First-Year / International Peer Ambassador',
      actionText:
        'Matched you with a senior peer ambassador to help navigate campus offices, housing, and local resources.',
    },
    {
      id: 'peer-study',
      title: 'Peer Co-Study & Accountability Sessions',
      actionText:
        'Added you to calm daily peer co-study blocks to help rebuild routine without pressure.',
    },
    {
      id: 'peer-escort',
      title: 'Warm Peer Accompaniment to Campus Desk',
      actionText:
        'Arranged for a peer mentor to accompany you to appointments if walking in alone feels overwhelming.',
    },
  ],
  'Disability & Accessibility': [
    {
      id: 'acc-seating',
      title: 'Temporary Accessible Seating & Mobility Pass',
      actionText:
        'Activated ground-floor classroom seating and a temporary campus mobility access pass.',
    },
    {
      id: 'acc-rec',
      title: 'Recorded Lectures & Note-Taking Access',
      actionText:
        'Enabled automatic lecture recordings and peer note-taking support across all enrolled courses.',
    },
    {
      id: 'acc-exam',
      title: 'Quiet Room & Extra Exam Time Setup',
      actionText:
        'Configured quiet-room testing and extended exam time accommodations for upcoming assessments.',
    },
    {
      id: 'acc-tech',
      title: 'Assistive Software & Screen-Reader License',
      actionText:
        'Provisioned speech-to-text, screen-reader, and captioning tools for your coursework.',
    },
    {
      id: 'acc-flex',
      title: 'Flexible Deadline Accommodation Plan',
      actionText:
        'Issued an accessibility accommodation plan authorizing flexible 48-hour assignment buffers.',
    },
    {
      id: 'acc-shuttle',
      title: 'On-Campus Accessible Shuttle Booking',
      actionText:
        'Registered you for door-to-door campus accessibility shuttle transport between buildings.',
    },
  ],
  'Residence & Housing': [
    {
      id: 'hous-grace',
      title: '30-Day Dorm Rent Grace Period',
      actionText:
        'Approved a 30-day residence rent grace period with no late penalty or eviction risk.',
    },
    {
      id: 'hous-temp',
      title: 'Emergency Short-Term Campus Housing',
      actionText:
        'Allocated emergency short-term campus accommodation while your housing situation stabilizes.',
    },
    {
      id: 'hous-move',
      title: 'Quiet / Safe Room Transfer',
      actionText:
        'Approved a priority room transfer to a quieter, safer residence wing.',
    },
    {
      id: 'hous-med',
      title: 'Roommate Mediation & Conflict Resolution',
      actionText:
        'Scheduled a confidential residence-life mediation session to resolve living-space conflict.',
    },
    {
      id: 'hous-break',
      title: 'Break-Period Extended Stay Waiver',
      actionText:
        'Approved fee-free holiday/break residence stay so you do not lose housing between terms.',
    },
    {
      id: 'hous-plan',
      title: 'Dorm Fee Installment Restructuring',
      actionText:
        'Restructured semester housing charges into smaller monthly installments aligned with your budget.',
    },
  ],
  'International Student Office': [
    {
      id: 'intl-visa',
      title: 'Visa Compliance & Enrollment Protection Letter',
      actionText:
        'Issued a visa compliance protection note confirming your active enrollment remains in good standing.',
    },
    {
      id: 'intl-wire',
      title: 'Overseas Wire Delay Clearance',
      actionText:
        'Registered your overseas wire-transfer delay with Finance and Housing to prevent account holds.',
    },
    {
      id: 'intl-load',
      title: 'Authorized Reduced Study Load (Visa Safe)',
      actionText:
        'Approved a compassionate reduced study-load authorization that preserves visa compliance.',
    },
    {
      id: 'intl-work',
      title: 'Work-Permit & CPT/Internship Renewal Aid',
      actionText:
        'Expedited off-campus work authorization and placement compliance paperwork.',
    },
    {
      id: 'intl-travel',
      title: 'Emergency Travel & Re-Entry Endorsement',
      actionText:
        'Issued urgent travel-signature endorsement and leave documentation for family emergencies abroad.',
    },
    {
      id: 'intl-ins',
      title: 'International Health Insurance Claim Assist',
      actionText:
        'Guided direct billing and medical claim coverage under your university international health plan.',
    },
  ],
  'Safeguarding & Crisis': [
    {
      id: 'safe-24h',
      title: 'Immediate Human Safety Outreach & Plan',
      actionText:
        'Initiated immediate human safeguarding contact and established a personalized safety support plan.',
    },
    {
      id: 'safe-walk',
      title: 'Campus Safe-Walk & Evening Escort Setup',
      actionText:
        'Activated Campus Safe-Walk escort service and evening security check-ins for late lab commutes.',
    },
    {
      id: 'safe-esc',
      title: '24/7 Crisis Specialist Liaison',
      actionText:
        'Assigned a dedicated crisis lead with direct 24/7 check-in and coordinated emergency follow-up.',
    },
    {
      id: 'safe-nocontact',
      title: 'Protective No-Contact & Class Schedule Shield',
      actionText:
        'Put protective campus no-contact measures and timetable separation in place immediately.',
    },
    {
      id: 'safe-shelter',
      title: 'Confidential Emergency Relocation',
      actionText:
        'Arranged immediate confidential safe-housing relocation with campus security coordination.',
    },
    {
      id: 'safe-bridge',
      title: 'Warm Handoff to Hospital / Crisis Hotline Team',
      actionText:
        'Coordinated live warm-handoff care with external crisis clinicians and notified your trusted support network.',
    },
  ],
};

export function inferRootCause(caseItem) {
  if (caseItem?.rootCauseCategory) {
    return {
      category: caseItem.rootCauseCategory,
      detail: caseItem.rootCauseDetail || caseItem.description || '',
    };
  }
  const text = `${caseItem?.description || ''} ${(caseItem?.categories || []).join(' ')}`.toLowerCase();
  if (/suicide|self-harm|hurt myself|safe|harass|unsafe|hopeless/.test(text)) {
    return {
      category: 'Campus Safety & Crisis',
      detail: 'Urgent safety or personal distress indicators identified in student report.',
    };
  }
  if (/tuition|fee|bursary|financial|money|afford|rent|income|stipend|hardship|wire/.test(text)) {
    return {
      category: 'Financial Hardship & Fee Pressure',
      detail: 'Inability to cover tuition, lab fees, or living/commute expenses is driving wider stress.',
    };
  }
  if (/exam|midterm|clash|deferral|reschedule/.test(text)) {
    return {
      category: 'Exam Overload & Scheduling Clashes',
      detail: 'Overlapping or disrupted exam schedules affecting academic progression.',
    };
  }
  if (/visa|international|overseas/.test(text)) {
    return {
      category: 'International Visa & Transfer Delays',
      detail: 'Cross-border transfer or visa compliance constraints impacting enrollment.',
    };
  }
  if (/housing|dorm|evict|roommate/.test(text)) {
    return {
      category: 'Housing & Accommodation Instability',
      detail: 'Unstable residence or dorm rent pressure impacting daily stability.',
    };
  }
  if (/injury|knee|mobility|disability|accessible|crutch/.test(text)) {
    return {
      category: 'Accessibility & Learning Adjustments',
      detail: 'Temporary injury or accessibility barriers limiting classroom participation.',
    };
  }
  if (/placement|internship|shift/.test(text)) {
    return {
      category: 'Placement & Work-Study Pressure',
      detail: 'Clinical or internship schedule/cost demands creating academic strain.',
    };
  }
  if (/stress|burnout|anxiety|insomnia|sleep|mental/.test(text)) {
    return {
      category: 'Mental Health, Stress & Burnout',
      detail: 'Sustained stress, anxiety, or burnout affecting sleep and coursework.',
    };
  }
  return {
    category: 'Academic Progression & Coursework',
    detail: 'Coursework workload or falling behind in classes requiring structured support.',
  };
}
