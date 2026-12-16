import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const initialForm = { deptCode: "", name: "", head: "", description: "" };

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedDept, setSelectedDept] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [deptRes, empRes] = await Promise.all([
        apiRequest("/departments"),
        apiRequest("/employees"),
      ]);
      setDepartments(deptRes.data || []);
      setEmployees(empRes.data || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    try {
      if (editingId) {
        await apiRequest(`/departments/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
        setFeedback({ type: "success", message: `Department "${form.name}" updated.` });
        setEditingId(null);
      } else {
        await apiRequest("/departments", {
          method: "POST",
          body: JSON.stringify(form),
        });
        setFeedback({ type: "success", message: `Department "${form.name}" created.` });
      }
      setForm(initialForm);
      fetchData();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const handleEdit = (dept) => {
    setEditingId(dept._id);
    setForm({
      deptCode: dept.deptCode || "",
      name: dept.name || "",
      head: dept.head || "",
      description: dept.description || "",
    });
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/departments/${id}`, { method: "DELETE" });
      fetchData();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const getDeptEmployees = (dept) => {
    const nameLower = (dept.name || "").trim().toLowerCase();
    const codeLower = (dept.deptCode || "").trim().toLowerCase();
    return employees.filter((e) => {
      const empDept = (e.dept || "").trim().toLowerCase();
      return empDept === nameLower || empDept === codeLower;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Departments</h1>
        <p className="text-sm text-slate-400 mt-1">
          Create and update departments, assign managers, and view employees department-wise.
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
              {editingId ? "Update Department" : "Add Department"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(initialForm);
                }}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Department Code *</label>
            <input
              type="text"
              required
              placeholder="ENG"
              value={form.deptCode}
              onChange={(e) => setForm({ ...form, deptCode: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Department Name *</label>
            <input
              type="text"
              required
              placeholder="Engineering"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Department Manager</label>
            <input
              type="text"
              placeholder="Jane Smith"
              value={form.head}
              onChange={(e) => setForm({ ...form, head: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
            <textarea
              rows={2}
              placeholder="Core product engineering..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            {editingId ? "Update Department" : "Create Department"}
          </button>
        </form>

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-2 text-center py-8 text-slate-400 text-sm">
              Loading departments...
            </div>
          ) : departments.length === 0 ? (
            <div className="col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">
              No departments created yet.
            </div>
          ) : (
            departments.map((dept) => {
              const deptEmps = getDeptEmployees(dept);
              return (
                <div
                  key={dept._id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                        {dept.deptCode}
                      </span>
                      <div className="space-x-2.5">
                        <button
                          onClick={() => handleEdit(dept)}
                          className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(dept._id)}
                          className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <h3 className="text-base font-semibold text-white mt-2">{dept.name}</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {dept.description || "No description provided."}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Manager: <span className="text-slate-200">{dept.head || "Unassigned"}</span>
                    </span>
                    <button
                      onClick={() => setSelectedDept({ dept, members: deptEmps })}
                      className="text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
                    >
                      {deptEmps.length} {deptEmps.length === 1 ? "Employee" : "Employees"} →
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Department-wise Employees Modal */}
      {selectedDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-mono text-indigo-400">{selectedDept.dept.deptCode}</span>
                <h3 className="text-lg font-bold text-white">{selectedDept.dept.name} — Employees</h3>
                <p className="text-xs text-slate-400">
                  Manager: {selectedDept.dept.head || "Unassigned"}
                </p>
              </div>
              <button
                onClick={() => setSelectedDept(null)}
                className="text-slate-400 hover:text-white text-sm cursor-pointer"
              >
                Close
              </button>
            </div>

            {selectedDept.members.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                No employees assigned to this department yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
                {selectedDept.members.map((emp) => (
                  <div
                    key={emp._id || emp.employeeId || emp.id}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <div>
                      <span className="font-mono text-xs text-blue-400 mr-2">
                        {emp.employeeId ?? emp.id}
                      </span>
                      <span className="text-white font-medium">{emp.name}</span>
                      <div className="text-xs text-slate-400">{emp.designation || "Staff"}</div>
                    </div>
                    <span className="font-mono text-xs text-emerald-400">
                      ${Number(emp.salary ?? emp.sal ?? 0).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
