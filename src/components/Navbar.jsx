import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  UserCircle2,
  RotateCcw,
  PlayCircle,
  ArrowLeftRight,
} from 'lucide-react';
import { COORDINATOR_ROLE } from '../data/mockData';
import { useUniConnect } from '../context/UniConnectContext';
import { formatDateTime } from '../utils/caseHelpers';

export function Navbar() {
  const {
    currentUser,
    currentStaff,
    activeRole,
    signOut,
    activeNotifications,
    markNotificationsRead,
    resetDemoData,
    startProcessDemo,
  } = useUniConnect();

  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const notifRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isStaffOrAdmin = activeRole !== 'Student';
  const unreadCount = activeNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    function handleOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleExitPortal = () => {
    signOut();
    setMobileMenuOpen(false);
    setNotifOpen(false);
    navigate('/signin');
  };

  const handleToggleNotifs = () => {
    const nextState = !notifOpen;
    setNotifOpen(nextState);
    if (nextState && unreadCount > 0) {
      if (activeRole === 'Student' && currentUser) {
        markNotificationsRead(currentUser.id, 'student');
      } else if (activeRole === 'Admin') {
        markNotificationsRead('Admin', 'admin');
      } else if (activeRole === COORDINATOR_ROLE) {
        markNotificationsRead(COORDINATOR_ROLE, 'coordinator');
      } else if (activeRole !== 'Student') {
        markNotificationsRead(activeRole, 'staff');
      }
    }
  };

  const studentNavLinks = [
    { to: '/welcome', label: 'Home' },
    { to: '/submit', label: 'Get Support' },
    { to: '/dashboard', label: 'My Support' },
  ];

  const showBellBadge =
    activeRole === 'Student' ? Boolean(currentUser) && unreadCount > 0 : unreadCount > 0;

  return (
    <header className="uniconnect-header sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <Link
          to={
            activeRole === 'Admin'
              ? '/admin'
              : isStaffOrAdmin
              ? '/staff'
              : currentUser
              ? '/welcome'
              : '/signin'
          }
          className="uniconnect-brand flex shrink-0 items-center gap-2.5"
        >
          <div className="uniconnect-brand-mark flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0f2942] to-[#0d9488] text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="uniconnect-brand-name font-display text-lg font-bold tracking-tight text-[#0f2942]">
              UniConnect
            </span>
            <span className="uniconnect-brand-tagline hidden text-[11px] font-medium text-teal-700 xl:block">
              {isStaffOrAdmin
                ? 'Track 03 · Joined-Up Case Management'
                : 'Student Support Portal'}
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-1 xl:flex">
          {!isStaffOrAdmin && currentUser && (
            <>
              {studentNavLinks.map((item) => {
                const active =
                  location.pathname === item.to ||
                  (item.to === '/dashboard' &&
                    location.pathname.startsWith('/progress'));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#0f2942]/10 text-[#0f2942]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </>
          )}

          {isStaffOrAdmin && (
            <span className="rounded-lg bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-800">
              {activeRole === COORDINATOR_ROLE
                ? 'Coordinator Shared View'
                : activeRole === 'Admin'
                ? 'Admin Overview'
                : `${activeRole} Workspace`}
            </span>
          )}
        </nav>

        {/* Right Controls (No View dropdown — switching happens strictly via Switch Portal / Switch Lens) */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Notification Bell */}
          {(isStaffOrAdmin || currentUser) && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleNotifs}
                aria-expanded={notifOpen}
                aria-controls="notification-menu"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {showBellBadge && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              <div
                id="notification-menu"
                hidden={!notifOpen}
                className="notification-menu absolute right-0 mt-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl"
              >
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {!isStaffOrAdmin ? 'Support updates' : `${activeRole} Alerts`}
                  </span>
                  {!isStaffOrAdmin && currentUser ? (
                    <span className="text-xs font-medium text-teal-700">
                      {currentUser.name}
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400">
                      {activeNotifications.length} items
                    </span>
                  )}
                </div>
                {activeNotifications.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    No alerts right now. Updates will appear here.
                  </p>
                ) : (
                  <ul className="max-h-72 space-y-2 overflow-y-auto">
                    {activeNotifications.map((notif) => (
                      <li key={notif.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            if (!isStaffOrAdmin) {
                              navigate(`/progress/${notif.caseId}`);
                            } else if (activeRole === 'Admin') {
                              navigate('/admin');
                            } else {
                              navigate(`/staff?case=${notif.caseId}`);
                            }
                          }}
                          className="w-full rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-left transition-colors hover:border-teal-200 hover:bg-teal-50/50"
                        >
                          <p className="text-xs font-medium text-slate-800">
                            {notif.message}
                          </p>
                          <span className="mt-1 block text-[11px] text-slate-400">
                            {formatDateTime(notif.timestamp)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Student User Badge OR Staff Switch Portal */}
          {!isStaffOrAdmin ? (
            currentUser ? (
              <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 xl:flex">
                <UserCircle2 className="h-4 w-4 text-[#0f2942]" />
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-slate-800">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] text-slate-500">{currentUser.id}</p>
                </div>
                <button
                  type="button"
                  onClick={handleExitPortal}
                  className="ml-1 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : location.pathname !== '/signin' ? (
              <Link
                to="/signin"
                className="hidden rounded-lg bg-[#0f2942] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#163a5f] xl:inline-flex"
              >
                Portal Sign In
              </Link>
            ) : null
          ) : (
            <div className="hidden items-center gap-2 xl:flex">
              {currentStaff?.staffId && (
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0f2942]">
                  {currentStaff.staffId}
                </span>
              )}
              <button
                type="button"
                onClick={handleExitPortal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                title="Switch to another department, coordinator, admin, or student portal"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>Switch Portal</span>
              </button>
            </div>
          )}

          {isStaffOrAdmin && (
            <button
              type="button"
              onClick={() => {
                startProcessDemo();
                navigate('/guided-demo');
              }}
              className="hidden items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 xl:inline-flex"
              title="Start Track 03 interactive walkthrough"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>Track 3 Demo</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              resetDemoData();
              navigate('/signin');
            }}
            className="hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 xl:flex"
            title="Reset demo data"
            aria-label="Reset demo data"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 xl:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        id="mobile-navigation-menu"
        hidden={!mobileMenuOpen}
        className="border-t border-slate-200 bg-white px-4 py-4 xl:hidden"
      >
        <div className="space-y-3">
          {!isStaffOrAdmin && currentUser && (
            <div className="flex flex-col gap-1">
              {studentNavLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}

          {isStaffOrAdmin && (
            <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-medium text-teal-800">
              {activeRole === COORDINATOR_ROLE
                ? 'Coordinator Shared View'
                : activeRole === 'Admin'
                ? 'Admin Overview'
                : `${activeRole} Workspace`}
            </p>
          )}

          {!isStaffOrAdmin && currentUser ? (
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {currentUser.name}
                </p>
                <p className="text-xs text-slate-500">{currentUser.id}</p>
              </div>
              <button
                type="button"
                onClick={handleExitPortal}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : isStaffOrAdmin ? (
            <button
              type="button"
              onClick={handleExitPortal}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-2 text-sm font-semibold text-slate-700"
            >
              <ArrowLeftRight className="h-4 w-4" />
              Switch Portal
            </button>
          ) : (
            <Link
              to="/signin"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full rounded-lg bg-[#0f2942] py-2 text-center text-sm font-semibold text-white"
            >
              Portal Sign In
            </Link>
          )}

          <div className="flex gap-2 pt-1">
            {isStaffOrAdmin && (
              <button
                type="button"
                onClick={() => {
                  startProcessDemo();
                  setMobileMenuOpen(false);
                  navigate('/guided-demo');
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 py-2 text-xs font-semibold text-teal-800"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                Track 3 Demo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setMobileMenuOpen(false);
                navigate('/signin');
              }}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
