import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const initialForm = {
  employeeId: "",
  name: "",
  dept: "",
  dateOfJoining: new Date().toISOString().split("T")[0],
  salary: "",
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/employees");
      setEmployees(res.data || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", message: "" });
    try {
      await apiRequest("/employees", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          salary: Number(form.salary),
        }),
      });
      setFeedback({ type: "success", message: `Employee ${form.name} added successfully.` });
      setForm(initialForm);
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/employees/${encodeURIComponent(id)}`, { method: "DELETE" });
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const filtered = employees.filter((emp) => {
    const q = search.toLowerCase();
    return (
      String(emp.employeeId || "").toLowerCase().includes(q) ||
      String(emp.name || "").toLowerCase().includes(q) ||
      String(emp.dept || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Employees</h1>
        <p className="text-sm text-slate-400 mt-1">Manage employee directory, roles, and salaries.</p>
      </div>

      {feedback.message && (
        <div
          className={`p-3.5 rounded-lg text-sm border ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-semibold text-white">Add Employee</h2>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Employee ID *</label>
            <input
              type="text"
              required
              placeholder="EMP-101"
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name *</label>
            <input
              type="text"
              required
              placeholder="John Doe"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Department *</label>
            <input
              type="text"
              required
              placeholder="Engineering"
              value={form.dept}
              onChange={(e) => setForm({ ...form, dept: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Date of Joining *</label>
            <input
              type="date"
              required
              value={form.dateOfJoining}
              onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Salary *</label>
            <input
              type="number"
              required
              min="0"
              placeholder="75000"
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            {saving ? "Saving..." : "Save Employee"}
          </button>
        </form>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-semibold text-white">Directory ({filtered.length})</h2>
            <input
              type="text"
              placeholder="Search ID, name, dept..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white w-64 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-3 px-3">ID</th>
                  <th className="py-3 px-3">Name</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3">Joined</th>
                  <th className="py-3 px-3">Salary</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Loading employees...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No employees found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((emp) => (
                    <tr key={emp._id || emp.employeeId || emp.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-3 font-mono text-blue-400 font-medium">{emp.employeeId ?? emp.id}</td>
                      <td className="py-3 px-3 font-medium text-white">{emp.name}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-xs">
                          {emp.dept}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {emp.dateOfJoining ? new Date(emp.dateOfJoining).toLocaleDateString() : "N/A"}
                      </td>
                      <td className="py-3 px-3 font-mono text-emerald-400">
                        ${Number(emp.salary ?? emp.sal ?? 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleDelete(emp.employeeId ?? emp.id ?? emp._id)}
                          className="text-xs text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
