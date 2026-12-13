import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const initialForm = { deptCode: "", name: "", head: "", description: "" };

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/departments");
      setDepartments(res.data || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    try {
      await apiRequest("/departments", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setFeedback({ type: "success", message: `Department "${form.name}" created.` });
      setForm(initialForm);
      fetchDepartments();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/departments/${id}`, { method: "DELETE" });
      fetchDepartments();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Departments</h1>
        <p className="text-sm text-slate-400 mt-1">Organize company departments and leads.</p>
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
          <h2 className="text-lg font-semibold text-white">Add Department</h2>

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
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Department Head</label>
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
            Create Department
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
            departments.map((dept) => (
              <div
                key={dept._id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                      {dept.deptCode}
                    </span>
                    <button
                      onClick={() => handleDelete(dept._id)}
                      className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-2">{dept.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {dept.description || "No description provided."}
                  </p>
                </div>
                <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
                  Head: <span className="text-slate-200">{dept.head || "Unassigned"}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
