import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const initialForm = {
  employeeId: "",
  employeeName: "",
  leaveType: "Casual",
  startDate: "",
  endDate: "",
  reason: "",
};

const ANNUAL_QUOTA = { Casual: 12, Sick: 10, Earned: 15 };

function getLeaveDays(start, end) {
  if (!start || !end) return 0;
  const diff = Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? diff : 1;
}

export default function Leaves() {
  const [leaves, setLeaves] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [statusFilter, setStatusFilter] = useState("All");
  const [balanceEmpId, setBalanceEmpId] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/leaves");
      setLeaves(res.data || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    try {
      await apiRequest("/leaves", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setFeedback({ type: "success", message: "Leave request submitted." });
      setForm(initialForm);
      fetchLeaves();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await apiRequest(`/leaves/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      fetchLeaves();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/leaves/${id}`, { method: "DELETE" });
      fetchLeaves();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const statusColor = (status) => {
    if (status === "Approved") return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    if (status === "Rejected") return "bg-rose-500/15 text-rose-400 border-rose-500/30";
    return "bg-amber-500/15 text-amber-400 border-amber-500/30";
  };

  const relevantForBalance = leaves.filter(
    (l) =>
      l.status === "Approved" &&
      (!balanceEmpId.trim() ||
        String(l.employeeId || "").toLowerCase() === balanceEmpId.trim().toLowerCase())
  );

  const usedDays = { Casual: 0, Sick: 0, Earned: 0 };
  relevantForBalance.forEach((l) => {
    if (usedDays[l.leaveType] !== undefined) {
      usedDays[l.leaveType] += getLeaveDays(l.startDate, l.endDate);
    }
  });

  const filteredLeaves = leaves.filter((lv) => {
    const matchesStatus = statusFilter === "All" || lv.status === statusFilter;
    const matchesEmp =
      !balanceEmpId.trim() ||
      String(lv.employeeId || "").toLowerCase().includes(balanceEmpId.trim().toLowerCase());
    return matchesStatus && matchesEmp;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Leave Management</h1>
        <p className="text-sm text-slate-400 mt-1">
          Apply for leave, track leave balances, and approve or reject requests.
        </p>
      </div>

      {/* Leave Balance Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Leave Balance Overview</h2>
            <p className="text-xs text-slate-400">
              {balanceEmpId.trim()
                ? `Showing remaining balance for ${balanceEmpId.trim()}`
                : "Enter an Employee ID to inspect individual leave balance"}
            </p>
          </div>
          <input
            type="text"
            placeholder="Filter by Employee ID..."
            value={balanceEmpId}
            onChange={(e) => setBalanceEmpId(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white w-52 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Object.entries(ANNUAL_QUOTA).map(([type, quota]) => {
            const used = usedDays[type];
            const remaining = Math.max(0, quota - used);
            return (
              <div key={type} className="p-4 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400 uppercase">{type} Leave</div>
                <div className="flex items-baseline justify-between mt-1.5">
                  <span className="text-2xl font-bold font-mono text-blue-400">{remaining}</span>
                  <span className="text-xs text-slate-400">
                    {used} used / {quota} total days
                  </span>
                </div>
              </div>
            );
          })}
        </div>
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
          <h2 className="text-lg font-semibold text-white">Apply for Leave</h2>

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
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Employee Name</label>
            <input
              type="text"
              placeholder="John Doe"
              value={form.employeeName}
              onChange={(e) => setForm({ ...form, employeeName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Leave Type</label>
            <select
              value={form.leaveType}
              onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              <option value="Casual">Casual</option>
              <option value="Sick">Sick</option>
              <option value="Earned">Earned</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">End Date *</label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Reason *</label>
            <textarea
              rows={2}
              required
              placeholder="Personal travel / medical..."
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            Submit Request
          </button>
        </form>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">
              Leave History ({filteredLeaves.length})
            </h2>
            <div className="flex gap-1.5">
              {["All", "Pending", "Approved", "Rejected"].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                    statusFilter === st
                      ? "bg-blue-600 text-white"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-slate-400 py-8 text-center">Loading leave requests...</p>
          ) : filteredLeaves.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No leave requests match this filter.</p>
          ) : (
            <div className="space-y-3">
              {filteredLeaves.map((lv) => (
                <div
                  key={lv._id}
                  className="p-4 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-blue-400">{lv.employeeId}</span>
                      <span className="font-medium text-white text-sm">{lv.employeeName || "Employee"}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {lv.leaveType} ({getLeaveDays(lv.startDate, lv.endDate)}d)
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded border ${statusColor(lv.status)}`}>
                        {lv.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(lv.startDate).toLocaleDateString()} → {new Date(lv.endDate).toLocaleDateString()} —{" "}
                      <span className="text-slate-300">{lv.reason}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateStatus(lv._id, "Approved")}
                      className="px-2.5 py-1 rounded text-xs font-medium bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => updateStatus(lv._id, "Rejected")}
                      className="px-2.5 py-1 rounded text-xs font-medium bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleDelete(lv._id)}
                      className="px-2.5 py-1 rounded text-xs font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
