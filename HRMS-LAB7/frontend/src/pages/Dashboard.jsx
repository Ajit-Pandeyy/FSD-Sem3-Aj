import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";

export default function Dashboard() {
  const [stats, setStats] = useState({
    employees: 0,
    activeEmployees: 0,
    inactiveEmployees: 0,
    departments: 0,
    presentCount: 0,
    absentCount: 0,
    lateOrHalfCount: 0,
    pendingLeaves: 0,
    payrollTotal: 0,
    payrollPaid: 0,
    payrollPending: 0,
  });
  const [deptCounts, setDeptCounts] = useState([]);
  const [recentEmployees, setRecentEmployees] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    setLoading(true);
    setError("");
    try {
      const [empRes, deptRes, attRes, leaveRes, payRes] = await Promise.all([
        apiRequest("/employees"),
        apiRequest("/departments"),
        apiRequest("/attendance"),
        apiRequest("/leaves"),
        apiRequest("/payroll"),
      ]);

      const emps = empRes.data || [];
      const depts = deptRes.data || [];
      const atts = attRes.data || [];
      const leaves = leaveRes.data || [];
      const pays = payRes.data || [];

      const activeEmployees = emps.filter((e) => (e.status || "Active") === "Active").length;
      const inactiveEmployees = emps.length - activeEmployees;

      const presentCount = atts.filter((a) => a.status === "Present").length;
      const absentCount = atts.filter((a) => a.status === "Absent").length;
      const lateOrHalfCount = atts.filter(
        (a) => a.status === "Late" || a.status === "Half-Day"
      ).length;

      const payrollTotal = pays.reduce((sum, p) => sum + Number(p.netSalary || 0), 0);
      const payrollPaid = pays
        .filter((p) => p.status === "Paid")
        .reduce((sum, p) => sum + Number(p.netSalary || 0), 0);
      const payrollPending = payrollTotal - payrollPaid;

      // Department-wise employee count
      const deptMap = {};
      emps.forEach((e) => {
        const d = (e.dept || "Unassigned").trim();
        deptMap[d] = (deptMap[d] || 0) + 1;
      });
      const deptList = Object.entries(deptMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);

      setDeptCounts(deptList);
      setStats({
        employees: emps.length,
        activeEmployees,
        inactiveEmployees,
        departments: depts.length || deptList.length,
        presentCount,
        absentCount,
        lateOrHalfCount,
        pendingLeaves: leaves.filter((l) => l.status === "Pending").length,
        payrollTotal,
        payrollPaid,
        payrollPending,
      });
      setRecentEmployees(emps.slice(0, 5));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const cards = [
    { label: "Total Employees", value: stats.employees, to: "/employees", accent: "text-blue-400" },
    { label: "Departments", value: stats.departments, to: "/departments", accent: "text-indigo-400" },
    {
      label: "Present / Absent",
      value: `${stats.presentCount} / ${stats.absentCount}`,
      to: "/attendance",
      accent: "text-emerald-400",
    },
    { label: "Pending Leaves", value: stats.pendingLeaves, to: "/leaves", accent: "text-amber-400" },
    {
      label: "Monthly Payroll",
      value: `$${stats.payrollTotal.toLocaleString()}`,
      to: "/payroll",
      accent: "text-cyan-400",
    },
  ];

  const maxDeptCount = Math.max(1, ...deptCounts.map((d) => d.count));
  const totalAttendance = Math.max(
    1,
    stats.presentCount + stats.absentCount + stats.lateOrHalfCount
  );
  const presentPct = Math.round((stats.presentCount / totalAttendance) * 100);
  const absentPct = Math.round((stats.absentCount / totalAttendance) * 100);
  const otherPct = Math.max(0, 100 - presentPct - absentPct);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard & Reports</h1>
          <p className="text-sm text-slate-400 mt-1">
            Employee statistics, department breakdown, attendance charts, and monthly payroll summary.
          </p>
        </div>
        <button
          onClick={loadOverview}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Could not load live data: {error}
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition-colors"
          >
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {card.label}
            </div>
            <div className={`text-2xl font-bold mt-2 font-mono ${card.accent}`}>
              {loading ? "..." : card.value}
            </div>
          </Link>
        ))}
      </div>

      {/* Charts & Reports Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department-wise Employee Count Bar Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Department-wise Employees</h2>
            <span className="text-xs text-slate-400">{deptCounts.length} depts</span>
          </div>
          {deptCounts.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No department data yet.</p>
          ) : (
            <div className="space-y-3">
              {deptCounts.map((d) => {
                const widthPct = Math.round((d.count / maxDeptCount) * 100);
                return (
                  <div key={d.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300 font-medium">{d.name}</span>
                      <span className="font-mono text-blue-400">{d.count}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Attendance & Employee Statistics Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-white">Attendance & Employee Stats</h2>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Attendance Distribution</span>
              <span>
                {stats.presentCount + stats.absentCount + stats.lateOrHalfCount} logs
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-950 overflow-hidden flex">
              {stats.presentCount + stats.absentCount + stats.lateOrHalfCount > 0 && (
                <>
                  <div className="bg-emerald-500" style={{ width: `${presentPct}%` }} />
                  <div className="bg-rose-500" style={{ width: `${absentPct}%` }} />
                  <div className="bg-amber-500" style={{ width: `${otherPct}%` }} />
                </>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div className="p-2 rounded bg-slate-950 border border-slate-800">
                <div className="text-emerald-400 font-mono font-bold">{stats.presentCount}</div>
                <div className="text-slate-400">Present</div>
              </div>
              <div className="p-2 rounded bg-slate-950 border border-slate-800">
                <div className="text-rose-400 font-mono font-bold">{stats.absentCount}</div>
                <div className="text-slate-400">Absent</div>
              </div>
              <div className="p-2 rounded bg-slate-950 border border-slate-800">
                <div className="text-amber-400 font-mono font-bold">{stats.lateOrHalfCount}</div>
                <div className="text-slate-400">Late / Half</div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400">Employee Status</span>
            <div className="flex gap-3 font-mono">
              <span className="text-emerald-400">{stats.activeEmployees} Active</span>
              <span className="text-slate-400">{stats.inactiveEmployees} Inactive</span>
            </div>
          </div>
        </div>

        {/* Monthly Payroll Summary */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Monthly Payroll Summary</h2>
            <Link to="/payroll" className="text-xs text-blue-400 hover:text-blue-300">
              View All →
            </Link>
          </div>

          <div className="p-4 rounded-lg bg-slate-950 border border-slate-800">
            <div className="text-xs text-slate-400">Total Disbursed / Scheduled</div>
            <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">
              ${stats.payrollTotal.toLocaleString()}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Paid</div>
              <div className="font-mono font-semibold text-emerald-400 mt-1">
                ${stats.payrollPaid.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Pending</div>
              <div className="font-mono font-semibold text-amber-400 mt-1">
                ${stats.payrollPending.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Employees Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Recent Employees</h2>
          <Link to="/employees" className="text-sm text-blue-400 hover:text-blue-300 font-medium">
            Manage All →
          </Link>
        </div>

        {recentEmployees.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">
            {loading ? "Loading..." : "No employees found yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-3 px-4">Employee ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Date of Joining</th>
                  <th className="py-3 px-4">Salary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {recentEmployees.map((emp) => (
                  <tr key={emp._id || emp.employeeId || emp.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-blue-400 font-medium">
                      {emp.employeeId ?? emp.id}
                    </td>
                    <td className="py-3 px-4 font-medium text-white">{emp.name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-xs">
                        {emp.dept}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {emp.dateOfJoining ? new Date(emp.dateOfJoining).toLocaleDateString() : "N/A"}
                    </td>
                    <td className="py-3 px-4 font-mono text-emerald-400">
                      ${Number(emp.salary ?? emp.sal ?? 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
