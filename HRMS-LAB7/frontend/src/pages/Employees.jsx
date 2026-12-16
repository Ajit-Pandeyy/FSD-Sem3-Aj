import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const initialForm = {
  employeeId: "",
  name: "",
  dept: "",
  designation: "Staff",
  status: "Active",
  dateOfJoining: new Date().toISOString().split("T")[0],
  salary: "",
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingKey, setEditingKey] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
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
      const payload = { ...form, salary: Number(form.salary) };
      if (editingKey) {
        await apiRequest(`/employees/${encodeURIComponent(editingKey)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "success", message: `Employee ${form.name} updated successfully.` });
        setEditingKey(null);
      } else {
        await apiRequest("/employees", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "success", message: `Employee ${form.name} added successfully.` });
      }
      setForm(initialForm);
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (emp) => {
    const key = emp.employeeId ?? emp.id ?? emp._id;
    setEditingKey(key);
    setForm({
      employeeId: emp.employeeId ?? emp.id ?? "",
      name: emp.name || "",
      dept: emp.dept || "",
      designation: emp.designation || "Staff",
      status: emp.status || "Active",
      dateOfJoining: emp.dateOfJoining
        ? new Date(emp.dateOfJoining).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      salary: emp.salary ?? emp.sal ?? "",
    });
  };

  const handleToggleStatus = async (emp) => {
    const key = emp.employeeId ?? emp.id ?? emp._id;
    const nextStatus = (emp.status || "Active") === "Active" ? "Inactive" : "Active";
    try {
      await apiRequest(`/employees/${encodeURIComponent(key)}`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      });
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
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

  const departments = ["All", ...new Set(employees.map((e) => e.dept).filter(Boolean))];

  const filtered = employees.filter((emp) => {
    const q = search.toLowerCase();
    const matchesSearch =
      String(emp.employeeId ?? emp.id ?? "").toLowerCase().includes(q) ||
      String(emp.name || "").toLowerCase().includes(q) ||
      String(emp.dept || "").toLowerCase().includes(q) ||
      String(emp.designation || "").toLowerCase().includes(q);
    const matchesDept = deptFilter === "All" || emp.dept === deptFilter;
    const empStatus = emp.status || "Active";
    const matchesStatus = statusFilter === "All" || empStatus === statusFilter;
    return matchesSearch && matchesDept && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Employees</h1>
        <p className="text-sm text-slate-400 mt-1">
          Add, update, view profiles, assign designations, and manage active/inactive status.
        </p>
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
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              {editingKey ? "Update Employee" : "Add Employee"}
            </h2>
            {editingKey && (
              <button
                type="button"
                onClick={() => {
                  setEditingKey(null);
                  setForm(initialForm);
                }}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Employee ID *</label>
            <input
              type="text"
              required
              disabled={Boolean(editingKey)}
              placeholder="EMP-101"
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white disabled:opacity-60 focus:outline-none focus:border-blue-500"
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

          <div className="grid grid-cols-2 gap-3">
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
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Designation</label>
              <input
                type="text"
                placeholder="Software Engineer"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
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
            {saving ? "Saving..." : editingKey ? "Update Employee" : "Save Employee"}
          </button>
        </form>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-white">Directory ({filtered.length})</h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Search ID, name, role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white w-48 focus:outline-none focus:border-blue-500"
              />
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d === "All" ? "All Depts" : d}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-3 px-3">ID</th>
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Salary</th>
                  <th className="py-3 px-3 text-right">Actions</th>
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
                  filtered.map((emp) => {
                    const status = emp.status || "Active";
                    return (
                      <tr key={emp._id || emp.employeeId || emp.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-3 font-mono text-blue-400 font-medium">
                          {emp.employeeId ?? emp.id}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-white">{emp.name}</div>
                          <div className="text-xs text-slate-400">{emp.designation || "Staff"}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-xs">
                            {emp.dept}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleToggleStatus(emp)}
                            title="Click to toggle status"
                            className={`px-2 py-0.5 rounded text-xs border cursor-pointer ${
                              status === "Active"
                                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                : "bg-slate-700/40 text-slate-400 border-slate-700"
                            }`}
                          >
                            {status}
                          </button>
                        </td>
                        <td className="py-3 px-3 font-mono text-emerald-400">
                          ${Number(emp.salary ?? emp.sal ?? 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right space-x-2.5">
                          <button
                            onClick={() => setSelectedProfile(emp)}
                            className="text-xs text-slate-300 hover:text-white font-medium cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleEdit(emp)}
                            className="text-xs text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(emp.employeeId ?? emp.id ?? emp._id)}
                            className="text-xs text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Employee Profile Modal */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-mono text-blue-400">
                  {selectedProfile.employeeId ?? selectedProfile.id}
                </span>
                <h3 className="text-xl font-bold text-white mt-0.5">{selectedProfile.name}</h3>
                <p className="text-xs text-slate-400">
                  {selectedProfile.designation || "Staff"} • {selectedProfile.dept}
                </p>
              </div>
              <button
                onClick={() => setSelectedProfile(null)}
                className="text-slate-400 hover:text-white text-sm cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400">Status</div>
                <div className="font-medium text-white mt-0.5">{selectedProfile.status || "Active"}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400">Salary</div>
                <div className="font-mono font-medium text-emerald-400 mt-0.5">
                  ${Number(selectedProfile.salary ?? selectedProfile.sal ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="col-span-2 p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400">Date of Joining</div>
                <div className="font-medium text-white mt-0.5">
                  {selectedProfile.dateOfJoining
                    ? new Date(selectedProfile.dateOfJoining).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "N/A"}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
