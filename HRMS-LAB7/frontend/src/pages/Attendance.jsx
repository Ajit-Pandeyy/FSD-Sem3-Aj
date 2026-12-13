import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const initialForm = {
  employeeId: "",
  employeeName: "",
  date: new Date().toISOString().split("T")[0],
  status: "Present",
  checkIn: "09:00",
  checkOut: "17:00",
};

export default function Attendance() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/attendance");
      setRecords(res.data || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    try {
      await apiRequest("/attendance", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setFeedback({ type: "success", message: `Attendance logged for ${form.employeeId}.` });
      setForm(initialForm);
      fetchAttendance();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/attendance/${id}`, { method: "DELETE" });
      fetchAttendance();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const statusBadge = (status) => {
    const map = {
      Present: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      Absent: "bg-rose-500/15 text-rose-400 border-rose-500/30",
      "Half-Day": "bg-amber-500/15 text-amber-400 border-amber-500/30",
      Late: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    };
    return map[status] || "bg-slate-800 text-slate-300 border-slate-700";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Attendance</h1>
        <p className="text-sm text-slate-400 mt-1">Track daily employee check-ins and attendance status.</p>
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
          <h2 className="text-lg font-semibold text-white">Mark Attendance</h2>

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
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Date *</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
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
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Half-Day">Half-Day</option>
              <option value="Late">Late</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Check In</label>
              <input
                type="time"
                value={form.checkIn}
                onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Check Out</label>
              <input
                type="time"
                value={form.checkOut}
                onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            Record Attendance
          </button>
        </form>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Attendance Logs ({records.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">In / Out</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Loading attendance...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No attendance logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  records.map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-3">
                        <div className="font-mono text-blue-400 text-xs">{rec.employeeId}</div>
                        <div className="text-white font-medium">{rec.employeeName || "-"}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-300">
                        {rec.date ? new Date(rec.date).toLocaleDateString() : "N/A"}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-400">
                        {rec.checkIn} - {rec.checkOut}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-xs border ${statusBadge(rec.status)}`}>
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleDelete(rec._id)}
                          className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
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
