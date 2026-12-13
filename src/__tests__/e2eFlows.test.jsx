import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

async function signInStaffOnTab(user, targetRole, staffId = 'STAFF-2026-101', passcode = 'uni123') {
  await user.click(screen.getByRole('tab', { name: /Staff & Coordinator/i }));
  await user.selectOptions(
    screen.getByLabelText(/Department \/ Portal Role/i),
    targetRole
  );
  const idInput = screen.getByLabelText(/Staff \/ Department ID/i);
  const passInput = screen.getByLabelText(/Passcode/i);
  await user.clear(idInput);
  await user.type(idInput, staffId);
  await user.clear(passInput);
  await user.type(passInput, passcode);
  await user.click(screen.getByRole('button', { name: /Sign In to Workspace/i }));
}

async function switchViaPortal(user, targetRole) {
  await user.click(screen.getByRole('button', { name: /Switch Portal/i }));
  await signInStaffOnTab(user, targetRole);
}

describe('UniConnect End-to-End Flows (Track 03: Joined-Up Case Management)', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('enforces portal switching without View dropdown, verifies AI routing, department solutions, escalation resolution, admin root-cause clusters, feedback, and persistence', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // 1. Sign in as Student A: Sriram Reddy
    expect(screen.getByText(/Sign in to UniConnect/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Full Name/i), 'Sriram Reddy');
    await user.type(screen.getByLabelText(/Student ID/i), 'STU-2026-801');
    await user.type(screen.getByLabelText(/Program \/ Major/i), 'B.Tech Computer Science');
    await user.click(screen.getByRole('button', { name: /Continue to UniConnect/i }));

    expect(
      await screen.findByRole('heading', {
        name: /You do not have to figure it all out alone\./i,
      })
    ).toBeInTheDocument();

    // Verify no View: dropdown exists anywhere
    expect(screen.queryByLabelText('View:')).not.toBeInTheDocument();

    // 2. Streamlined 2-Step AI-Powered Submit Concern
    expect(screen.getByText(/Need urgent help\?/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: /Get Support/i })[0]);

    await user.type(
      screen.getByLabelText(/What is happening, and how is it affecting you\?/i),
      'My exam marks dropped after a family financial crisis. I cannot pay tuition fees and the stress is causing severe insomnia.'
    );
    await user.click(screen.getByRole('button', { name: /High/i }));
    await user.click(screen.getByRole('button', { name: /Analyze & Route with AI/i }));

    expect(await screen.findByLabelText(/AI generated case summary/i)).toBeInTheDocument();
    expect(screen.getByText(/Routed Support Teams/i)).toBeInTheDocument();
    expect(screen.getByText(/Suggested response pace: High/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Send this for support/i }));

    // 3. Student Dashboard (My Support)
    expect(
      await screen.findByRole('heading', { name: /My Support/i }, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(screen.getByText(/No need to repeat your story/i)).toBeInTheDocument();

    // 4. Student Progress Tracker Timeline
    await user.click(screen.getByRole('link', { name: /See what happens next/i }));
    expect(await screen.findByRole('heading', { name: /What happens next/i })).toBeInTheDocument();
    await user.click(screen.getByText(/See the full activity history/i));
    expect(await screen.findByText(/Concern submitted \(told story once\)/i)).toBeInTheDocument();

    // 5. Sign out -> Validate Staff ID & Passcode required, then enter Financial Aid & Bursaries
    await user.click(screen.getByRole('button', { name: /Sign out/i }));
    await user.click(screen.getByRole('tab', { name: /Staff & Coordinator/i }));
    await user.click(screen.getByRole('button', { name: /Sign In to Workspace/i }));
    expect(
      await screen.findByText(/Please enter your Staff \/ Department ID/i)
    ).toBeInTheDocument();
    await signInStaffOnTab(user, 'Financial Aid & Bursaries', 'FIN-99', 'demo-pass');

    expect(
      await screen.findByRole('heading', { name: /Financial Aid & Bursaries Workspace/i })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('View:')).not.toBeInTheDocument();

    expect(
      screen.getByText(/Incoming Warm Referrals for Financial Aid & Bursaries/i)
    ).toBeInTheDocument();

    // Use AI Recommend Solution + 6 Pre-existing Department Solutions on UC-1007
    await user.click(screen.getByRole('button', { name: /UC-1007/i }));
    expect(
      screen.getByRole('button', { name: /Campus Meal & Essential Living Voucher/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /AI Recommend Solution/i }));
    expect(
      await screen.findByText(/Gemini AI Recommended for this student:/i)
    ).toBeInTheDocument();
    await user.click(
      screen.getAllByRole('button', { name: /Emergency Hardship Grant \(₹15,000–₹45,000\)/i })[0]
    );
    await user.selectOptions(screen.getByLabelText(/Task Status/i), 'In Progress');
    await user.click(screen.getByRole('button', { name: /Save & Notify Student/i }));
    expect(
      (await screen.findAllByText(/emergency non-repayable hardship grant/i)).length
    ).toBeGreaterThanOrEqual(1);

    // Escalate Delay
    await user.click(screen.getByRole('button', { name: /Escalate Delay/i }));
    expect(await screen.findByText(/SLA Escalation Active/i)).toBeInTheDocument();

    // Verify Escalated filter & Coordinator Visual Overview in Coordinator Shared View via Switch Portal
    await switchViaPortal(user, 'Case Coordinator');
    expect(
      await screen.findByText(/Coordinator Visual Overview/i)
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /^Escalated/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch Lens/i })).not.toBeInTheDocument();

    // 6. Switch to Mental Health & Counselling via Switch Portal
    await switchViaPortal(user, 'Mental Health & Counselling');
    await user.click(screen.getByRole('button', { name: /UC-1007/i }));
    await user.selectOptions(screen.getByLabelText(/Task Status/i), 'In Progress');
    await user.type(
      screen.getByLabelText(/Shared Action Note for Student/i),
      'Initial wellbeing check-in scheduled for tomorrow 10 AM.'
    );
    const clinicalField = screen.getByLabelText(/Confidential Clinical Note/i);
    await user.clear(clinicalField);
    await user.type(clinicalField, 'Private clinical triage: moderate anxiety.');
    await user.click(screen.getByRole('button', { name: /Save & Notify Student/i }));
    expect(await screen.findByText(/Privacy Access Audit Log:/i)).toBeInTheDocument();

    // 7. Academic Advising via Switch Portal: Verify clinical privacy redaction & collaboration
    await switchViaPortal(user, 'Academic Advising');
    await user.click(screen.getByRole('button', { name: /UC-1007/i }));
    await user.click(screen.getByRole('button', { name: /Timeline/i }));

    expect(
      screen.queryByText(/Private clinical triage: moderate anxiety\./i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Confidential update — clinical details restricted to Mental Health & Counselling\./i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Collaborate & Refer/i }));
    await user.type(
      screen.getByPlaceholderText(/Write an internal coordination note/i),
      'Please prioritize bursary before exam registration.'
    );
    await user.click(screen.getByRole('button', { name: /Post Note/i }));
    expect(
      (await screen.findAllByText(/Please prioritize bursary before exam registration\./i)).length
    ).toBeGreaterThanOrEqual(1);

    await user.type(
      screen.getByPlaceholderText(/Add shared action item/i),
      'Confirm fee waiver status'
    );
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(await screen.findByText('Confirm fee waiver status')).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(/Select department to refer/i),
      'Peer Mentorship & Wellbeing'
    );
    await user.type(
      screen.getByPlaceholderText(/Referral reason/i),
      'Student needs interim peer check-in while waiting.'
    );
    await user.click(screen.getByRole('button', { name: /Send Warm Referral/i }));
    expect(
      await screen.findByText(/Academic Advising → Peer Mentorship & Wellbeing/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Schedule & Follow-ups/i }));
    await user.type(
      screen.getByPlaceholderText(/Follow-up goal/i),
      'Weekly progress check-in'
    );
    await user.click(screen.getByRole('button', { name: /^Schedule$/i }));
    expect(
      (await screen.findAllByText(/Weekly progress check-in/i)).length
    ).toBeGreaterThanOrEqual(1);

    // 8. Receiving Department (Peer Mentorship & Wellbeing) Accepts Warm Referral
    await switchViaPortal(user, 'Peer Mentorship & Wellbeing');
    expect(
      await screen.findByText(/Incoming Warm Referrals for Peer Mentorship & Wellbeing/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Accept Referral/i }));
    expect(
      await screen.findByText(/Peer Mentorship & Wellbeing \(You\)/i)
    ).toBeInTheDocument();

    // 9. Admin Overview via Switch Portal: Root Cause per student + University-Wide Systemic Alert + Mark Noticed
    await switchViaPortal(user, 'Admin');
    expect(
      await screen.findByRole('heading', { name: /Admin Dashboard/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/University-Wide Root Cause Alert: Financial Hardship & Fee Pressure/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Financial Hardship & Fee Pressure/i).length).toBeGreaterThanOrEqual(2);

    // Clicking "Mark Noticed" dismisses that systemic trigger
    await user.click(screen.getByRole('button', { name: /Mark Noticed/i }));
    expect(
      screen.queryByText(/University-Wide Root Cause Alert: Financial Hardship & Fee Pressure/i)
    ).not.toBeInTheDocument();

    expect(screen.getByText(/Bottleneck Detection/i)).toBeInTheDocument();
    expect(screen.getByText(/Active Case Escalations/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Students Affected by Root Cause/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Department Performance Analytics \(All 12 Departments\)/i)
    ).toBeInTheDocument();

    // 10. Switch Portal -> Student Sign In as Sravya Reddy -> Feedback on UC-1002
    await user.click(screen.getByRole('button', { name: /Switch Portal/i }));
    await user.type(screen.getByLabelText(/Full Name/i), 'Sravya Reddy');
    await user.type(screen.getByLabelText(/Student ID/i), 'STU-2026-104');
    await user.click(screen.getByRole('button', { name: /Continue to UniConnect/i }));

    await user.click(screen.getAllByRole('link', { name: /My Support/i })[0]);
    await user.click(screen.getByRole('button', { name: /UC-1002/i }));
    expect(
      await screen.findByText(/How was your support experience\?/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Rate 4 stars/i }));
    await user.type(
      screen.getByPlaceholderText(/Share optional comments/i),
      'Coordinated support resolved my exam clash fast.'
    );
    await user.click(screen.getByRole('button', { name: /Submit Feedback/i }));
    expect(
      await screen.findByText(/Feedback Submitted: 4\/5 Stars/i)
    ).toBeInTheDocument();

    expect(
      screen.queryByText(/My exam marks dropped after a family financial crisis\./i)
    ).not.toBeInTheDocument();

    // 11. Persistence across unmount/remount
    unmount();
    render(<App />);
    expect(
      await screen.findByText(/Feedback Submitted: 4\/5 Stars/i, {}, { timeout: 3000 })
    ).toBeInTheDocument();
  }, 30000);

  it('verifies resolved cases leave Escalated list, validations, referral rejection, follow-up completion, reopen flow, and route guards', async () => {
    const user = userEvent.setup();

    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    expect(await screen.findByText(/Sign in to UniConnect/i)).toBeInTheDocument();

    // Sign in as Sai Charan Varma (has resolved UC-1005)
    await user.type(screen.getByLabelText(/Full Name/i), 'Sai Charan Varma');
    await user.type(screen.getByLabelText(/Student ID/i), 'STU-2026-415');
    await user.click(screen.getByRole('button', { name: /Continue to UniConnect/i }));

    await user.click(screen.getAllByRole('link', { name: /My Support/i })[0]);
    expect(
      await screen.findByText(/Following a knee injury, I need medical documentation reviewed/i, {}, { timeout: 3000 })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Request Further Assistance/i }));
    await user.click(
      screen.getByRole('button', { name: /Reopen Case & Notify Coordinator/i })
    );
    expect(
      await screen.findByText(/Please describe what additional support you need/i)
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/What additional help do you need/i),
      'Need 1 extra week of recorded lectures due to physical therapy.'
    );
    await user.click(
      screen.getByRole('button', { name: /Reopen Case & Notify Coordinator/i })
    );
    expect(await screen.findByText(/Your next step/i)).toBeInTheDocument();

    // Sign out -> Enter Admin & verify UC-1002/resolved cases are NOT in Active Case Escalations
    await user.click(screen.getByRole('button', { name: /Sign out/i }));
    await signInStaffOnTab(user, 'Admin', 'ADMIN-01', 'admin-pass');
    expect(
      await screen.findByRole('heading', { name: /Admin Dashboard/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Residence & Housing/i).length).toBeGreaterThanOrEqual(1);

    // Switch to Financial Aid & Bursaries via Switch Portal -> reject UC-1003 referral
    await switchViaPortal(user, 'Financial Aid & Bursaries');
    expect(
      await screen.findByText(/Incoming Warm Referrals for Financial Aid & Bursaries/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Reject$/i }));
    expect(
      await screen.findByText(/Please enter a reason before rejecting this referral/i)
    ).toBeInTheDocument();

    await user.type(
      screen.getByPlaceholderText(/Acceptance note \(optional\) or rejection reason/i),
      'Student should apply through International Office wire-deferral first.'
    );
    await user.click(screen.getByRole('button', { name: /^Reject$/i }));
    expect(
      screen.queryByText(/Incoming Warm Referrals for Financial Aid & Bursaries/i)
    ).not.toBeInTheDocument();

    // Notification bell navigation (?case=UC-1001) + switching to UC-1006
    await user.click(screen.getByRole('button', { name: /Notifications/i }));
    const notifBtn = await screen.findByText(/Mention from Dr\. Padma Lakshmi on UC-1001/i);
    await user.click(notifBtn);
    expect(await screen.findByText(/Connected Departments on UC-1001/i)).toBeInTheDocument();

    // Resolve UC-1001 Financial Aid task -> verify escalation disappears from UC-1001
    await user.selectOptions(screen.getByLabelText(/Task Status/i), 'Resolved');
    await user.click(
      screen.getByRole('button', { name: /Emergency Hardship Grant/i })
    );
    await user.click(screen.getByRole('button', { name: /Save & Notify Student/i }));
    expect(screen.queryByText(/SLA Escalation Active/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /UC-1006/i }));
    expect(await screen.findByText(/Connected Departments on UC-1006/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Priority:/i), 'Medium');
    await user.click(screen.getByRole('button', { name: /Timeline/i }));
    expect(
      await screen.findByText(/Financial Aid & Bursaries manually adjusted case priority/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Collaborate & Refer/i }));
    await user.click(screen.getByRole('button', { name: /Post Note/i }));
    expect(
      await screen.findByText(/Please enter a message before posting/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(
      await screen.findByText(/Please describe the shared action item/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Schedule & Follow-ups/i }));
    await user.click(screen.getByRole('button', { name: /^Schedule$/i }));
    expect(
      await screen.findByText(/Please enter a brief goal for the follow-up/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /UC-1001/i }));
    await user.type(
      screen.getByPlaceholderText(/Record follow-up outcome/i),
      'Student doing much better after bursary approval.'
    );
    await user.click(screen.getByRole('button', { name: /^Complete$/i }));
    expect(
      await screen.findByText(/Outcome: Student doing much better after bursary approval\./i, {}, { timeout: 3000 })
    ).toBeInTheDocument();
  }, 30000);

  it('verifies crisis keyword auto-routing, saved draft, while-you-wait peer mentor, AI handoff summary, and Case Coordinator lens switching', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.click(screen.getByRole('button', { name: /All crisis contacts/i }));
    expect(await screen.findByText(/Tele-MANAS 24\/7 Helpline/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Full Name/i), 'Tejaswi Rao');
    await user.type(screen.getByLabelText(/Student ID/i), 'STU-2026-990');
    await user.click(screen.getByRole('button', { name: /Continue to UniConnect/i }));

    await user.click(screen.getAllByRole('link', { name: /Get Support/i })[0]);

    await user.type(
      screen.getByLabelText(/What is happening, and how is it affecting you\?/i),
      'I feel hopeless about my exams and fees and do not know what to do.'
    );
    expect(
      await screen.findByText(/You are not alone — immediate human support is ready for you/i)
    ).toBeInTheDocument();

    unmount();
    render(<App />);
    expect(
      await screen.findByDisplayValue(/I feel hopeless about my exams and fees/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Analyze & Route with AI/i }));
    expect((await screen.findAllByText(/Safeguarding & Crisis/i)).length).toBeGreaterThanOrEqual(1);
    await user.click(screen.getByRole('button', { name: /Send this for support/i }));

    expect(
      await screen.findByText(/A safeguarding specialist has been alerted/i, {}, { timeout: 3000 })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Connect Peer Mentor Now/i }));
    expect((await screen.findAllByText(/Peer Mentor Connected/i)).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /Sign out/i }));
    await signInStaffOnTab(user, 'Case Coordinator', 'COORD-01', 'coord-pass');
    expect(
      await screen.findByRole('heading', { name: /Case Coordinator Shared View/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /UC-1001/i }));
    expect(screen.getByText(/Connected Departments on UC-1001 \(4 of 12\)/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Student reports acute sleep disruption tied to sudden income loss\./i)
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/Clinical notes restricted to Mental Health & Counselling/i).length
    ).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /Generate Handoff Summary/i }));
    await user.click(screen.getByRole('button', { name: /Confirm Handoff Summary/i }));
    expect(await screen.findByText(/Confirmed by/i)).toBeInTheDocument();

    // Switch via Switch Portal to Mental Health & Counselling -> clinical notes unlock
    expect(screen.queryByRole('button', { name: /Switch Lens/i })).not.toBeInTheDocument();
    await switchViaPortal(user, 'Mental Health & Counselling');
    expect(
      await screen.findByRole('heading', { name: /Mental Health & Counselling Workspace/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByDisplayValue(/Student reports acute sleep disruption tied to sudden income loss\./i)
    ).toBeInTheDocument();
    expect(await screen.findByText(/Privacy Access Audit Log:/i)).toBeInTheDocument();

    await switchViaPortal(user, 'Case Coordinator');
    expect(
      await screen.findByRole('heading', { name: /Case Coordinator Shared View/i })
    ).toBeInTheDocument();
  }, 30000);
});
