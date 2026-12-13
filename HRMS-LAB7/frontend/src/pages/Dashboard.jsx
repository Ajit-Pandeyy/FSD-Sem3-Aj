import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";

export default function Dashboard() {
  const [stats, setStats] = useState({
    employees: 0,
    departments: 0,
    attendance: 0,
    pendingLeaves: 0,
    payrollTotal: 0,
  });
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

      const payrollTotal = pays.reduce((sum, p) => sum + Number(p.netSalary || 0), 0);

      setStats({
        employees: emps.length,
        departments: depts.length,
        attendance: atts.length,
        pendingLeaves: leaves.filter((l) => l.status === "Pending").length,
        payrollTotal,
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
    { label: "Attendance Logs", value: stats.attendance, to: "/attendance", accent: "text-emerald-400" },
    { label: "Pending Leaves", value: stats.pendingLeaves, to: "/leaves", accent: "text-amber-400" },
    {
      label: "Total Payroll",
      value: `$${stats.payrollTotal.toLocaleString()}`,
      to: "/payroll",
      accent: "text-cyan-400",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">HRMS Overview</h1>
          <p className="text-sm text-slate-400 mt-1">
            Centralized dashboard for employees, departments, attendance, leaves, and payroll.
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
                    <td className="py-3 px-4 font-mono text-blue-400 font-medium">{emp.employeeId ?? emp.id}</td>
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
