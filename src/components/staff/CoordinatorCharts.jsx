import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, ChevronDown, ChevronUp, PieChart as PieIcon } from 'lucide-react';
import { CATEGORIES, STATUS_OPTIONS } from '../../data/mockData';
import { isTaskOverdue } from '../../utils/caseHelpers';

const STATUS_COLORS = {
  Submitted: '#64748b',
  Assigned: '#2563eb',
  'In Progress': '#d97706',
  Resolved: '#0d9488',
};

export function CoordinatorCharts({ cases = [] }) {
  const [expanded, setExpanded] = useState(true);

  const deptData = useMemo(
    () =>
      CATEGORIES.map((cat) => {
        const tasks = cases.flatMap((c) =>
          (c.tasks || []).filter((t) => t.team === cat.team)
        );
        return {
          department: cat.shortName,
          active: tasks.filter((t) => t.status !== 'Resolved').length,
          resolved: tasks.filter((t) => t.status === 'Resolved').length,
        };
      }),
    [cases]
  );

  const statusData = useMemo(
    () =>
      STATUS_OPTIONS.map((status) => ({
        name: status,
        value: cases.filter((c) => c.overallStatus === status).length,
        color: STATUS_COLORS[status] || '#0f2942',
      })).filter((d) => d.value > 0),
    [cases]
  );

  const escalatedCount = useMemo(
    () =>
      cases.filter(
        (c) =>
          c.overallStatus !== 'Resolved' &&
          (c.tasks || []).some((t) => isTaskOverdue(t))
      ).length,
    [cases]
  );

  return (
    <section
      aria-label="Case Coordinator Visual Analytics"
      className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0f2942]">
          <BarChart3 className="h-4 w-4 text-teal-600" />
          <span>Coordinator Visual Overview (12 Teams &amp; Case Status)</span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
        >
          {expanded ? (
            <>
              <span>Hide Charts</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>Show Charts</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 grid gap-4 lg:grid-cols-12">
          {/* 12-Department Workload Bar Chart */}
          <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/50 p-3 lg:col-span-8">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                Active vs. Resolved Tasks Across All 12 Departments
              </span>
              <span className="text-[11px] text-slate-500">Live Case Load</span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={deptData}
                  margin={{ top: 6, right: 8, left: -18, bottom: 38 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="department"
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                    height={54}
                    tick={{ fill: '#475569', fontSize: 10 }}
                  />
                  <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="active" name="Active Tasks" fill="#0f2942" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Case Status Donut Chart */}
          <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/50 p-3 lg:col-span-4">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                <PieIcon className="h-3.5 w-3.5 text-teal-600" />
                Unified Case Status
              </span>
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                {escalatedCount} Escalated
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={3}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-2 text-[11px]">
              {statusData.map((s) => (
                <span key={s.name} className="inline-flex items-center gap-1 text-slate-700">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}: <strong>{s.value}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
