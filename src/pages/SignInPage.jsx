import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Lock,
  Network,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_GROUPS, COORDINATOR_ROLE } from '../data/mockData';
import { useUniConnect } from '../context/UniConnectContext';

export function SignInPage() {
  const { signInStudent, signInStaff, startProcessDemo } = useUniConnect();
  const navigate = useNavigate();

  const [portalTab, setPortalTab] = useState('student'); // 'student' | 'staff'
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [program, setProgram] = useState('');

  const [staffRole, setStaffRole] = useState(COORDINATOR_ROLE);
  const [staffId, setStaffId] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!studentId.trim()) {
      setError('Please enter your student ID (e.g., STU-2026-801).');
      return;
    }
    setError('');
    signInStudent({ name, id: studentId, program });
    navigate('/welcome');
  };

  const handleStaffSubmit = (e) => {
    e.preventDefault();
    if (!staffId.trim()) {
      setError('Please enter your Staff / Department ID.');
      return;
    }
    if (!passcode.trim()) {
      setError('Please enter your passcode.');
      return;
    }
    setError('');
    signInStaff({ staffId, role: staffRole });
    if (staffRole === 'Admin') {
      navigate('/admin');
    } else {
      navigate('/staff');
    }
  };

  return (
    <div className="page-shell signin-page mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Focused Problem & Track 03 Alignment */}
        <div className="space-y-5 lg:col-span-6">
          <div className="signin-hero rounded-3xl bg-gradient-to-br from-[#0f2942] via-[#163a5f] to-[#0d9488] p-7 text-white shadow-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-teal-200">
              <Network className="h-3.5 w-3.5" />
              Track 03 · Joined-Up Case Management
            </span>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white">
              One shared case across 12 university support teams.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              Students share what is happening once. Gemini AI summarizes and routes the
              case to the right departments in parallel, while clinical privacy stays
              strictly protected inside clinical teams.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-white/10 px-2.5 py-2">
                <p className="font-display text-lg font-bold text-teal-200">12</p>
                <p className="text-[11px] text-slate-200">Connected Teams</p>
              </div>
              <div className="rounded-xl bg-white/10 px-2.5 py-2">
                <p className="font-display text-lg font-bold text-teal-200">1 Case ID</p>
                <p className="text-[11px] text-slate-200">Shared View</p>
              </div>
              <div className="rounded-xl bg-white/10 px-2.5 py-2">
                <p className="font-display text-lg font-bold text-teal-200">0</p>
                <p className="text-[11px] text-slate-200">Repeated Stories</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  Interactive Pitch Walkthrough
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  See how one student concern moves from intake to a privacy-safe cross-team handoff.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  startProcessDemo();
                  navigate('/guided-demo');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                Launch Track 3 Pitch Demo
              </button>
            </div>
          </div>
        </div>

        {/* Right: Clean Portal Gateway (Student vs Staff/Coordinator/Admin) */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            {/* Portal Selector Tabs */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={portalTab === 'student'}
                onClick={() => {
                  setPortalTab('student');
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  portalTab === 'student'
                    ? 'bg-white text-[#0f2942] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCircle2 className="h-4 w-4" />
                Student Portal
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={portalTab === 'staff'}
                onClick={() => {
                  setPortalTab('staff');
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  portalTab === 'staff'
                    ? 'bg-[#0f2942] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="h-4 w-4" />
                Staff &amp; Coordinator
              </button>
            </div>

            {portalTab === 'student' ? (
              <div className="mt-5">
                <div className="flex items-center gap-2 text-teal-700">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Student Support Space
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-xl font-bold text-slate-900">
                  Sign in to UniConnect
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Students only see their own support requests and updates — never staff or other students&apos; portals.
                </p>

                <form onSubmit={handleStudentSubmit} className="mt-5 space-y-4" noValidate>
                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                    >
                      {error}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="student-name"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="student-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Sriram Reddy"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="student-id"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Student ID <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="student-id"
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="e.g., STU-2026-801"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="student-program"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Program / Major{' '}
                      <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="student-program"
                      type="text"
                      value={program}
                      onChange={(e) => setProgram(e.target.value)}
                      placeholder="e.g., B.Tech Computer Science"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#163a5f]"
                  >
                    <span>Continue to UniConnect</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="mt-5">
                <div className="flex items-center gap-2 text-teal-700">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Staff, Department &amp; Admin Authentication
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-xl font-bold text-slate-900">
                  Sign in to Support Workspace
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Select your department or leadership role and enter your Staff ID and passcode to access your portal.
                </p>

                <form onSubmit={handleStaffSubmit} className="mt-5 space-y-4" noValidate>
                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                    >
                      {error}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="staff-role-select"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Department / Portal Role <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="staff-role-select"
                      value={staffRole}
                      onChange={(e) => setStaffRole(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    >
                      <option value={COORDINATOR_ROLE}>Case Coordinator (Shared View)</option>
                      {CATEGORY_GROUPS.map((group) => (
                        <optgroup key={group.id} label={`Department — ${group.title}`}>
                          {CATEGORIES.filter((c) => c.group === group.id).map((cat) => (
                            <option key={cat.team} value={cat.team}>
                              {cat.team}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                      <option value="Admin">Admin Overview (12 Depts)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="staff-id"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Staff / Department ID <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="staff-id"
                      type="text"
                      value={staffId}
                      onChange={(e) => setStaffId(e.target.value)}
                      placeholder="e.g., STAFF-2026-101"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="staff-passcode"
                      className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700"
                    >
                      <Lock className="h-3 w-3 text-slate-500" />
                      <span>Passcode</span>
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="staff-passcode"
                      type="password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Enter staff passcode"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#163a5f]"
                  >
                    <span>Sign In to Workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
