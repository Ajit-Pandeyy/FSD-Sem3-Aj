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

function computeHours(checkIn, checkOut, status) {
  if (status === "Absent" || !checkIn || !checkOut) return 0;
  const [inH, inM] = String(checkIn).split(":").map(Number);
  const [outH, outM] = String(checkOut).split(":").map(Number);
  if ([inH, inM, outH, outM].some(Number.isNaN)) return 0;
  const diff = outH * 60 + outM - (inH * 60 + inM);
  return diff > 0 ? Number((diff / 60).toFixed(2)) : 0;
}

export default function Attendance() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [searchEmp, setSearchEmp] = useState("");
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [showReport, setShowReport] = useState(false);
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

  const handleQuickCheckIn = async () => {
    if (!form.employeeId.trim()) {
      setFeedback({ type: "error", message: "Enter an Employee ID first to check in." });
      return;
    }
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;
    const today = now.toISOString().split("T")[0];

    setFeedback({ type: "", message: "" });
    try {
      await apiRequest("/attendance", {
        method: "POST",
        body: JSON.stringify({
          employeeId: form.employeeId.trim(),
          employeeName: form.employeeName.trim(),
          date: today,
          status: now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 30) ? "Late" : "Present",
          checkIn: currentTime,
          checkOut: "",
        }),
      });
      setFeedback({ type: "success", message: `Checked in ${form.employeeId} at ${currentTime}.` });
      setForm(initialForm);
      fetchAttendance();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const handleCheckOut = async (id) => {
    try {
      await apiRequest(`/attendance/${id}/checkout`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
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

  const previewHours = computeHours(form.checkIn, form.checkOut, form.status);

  const filteredRecords = records.filter((rec) => {
    const q = searchEmp.toLowerCase().trim();
    if (!q) return true;
    return (
      String(rec.employeeId || "").toLowerCase().includes(q) ||
      String(rec.employeeName || "").toLowerCase().includes(q)
    );
  });

  // Monthly Attendance Report Aggregation
  const monthlyRecords = records.filter((rec) => {
    if (!rec.date) return false;
    return new Date(rec.date).toISOString().slice(0, 7) === reportMonth;
  });

  const reportByEmployee = Object.values(
    monthlyRecords.reduce((acc, rec) => {
      const key = rec.employeeId || "Unknown";
      if (!acc[key]) {
        acc[key] = {
          employeeId: key,
          employeeName: rec.employeeName || "-",
          present: 0,
          absent: 0,
          late: 0,
          halfDay: 0,
          totalHours: 0,
        };
      }
      if (rec.status === "Present") acc[key].present += 1;
      else if (rec.status === "Absent") acc[key].absent += 1;
      else if (rec.status === "Late") acc[key].late += 1;
      else if (rec.status === "Half-Day") acc[key].halfDay += 1;

      const hrs =
        typeof rec.workingHours === "number" && rec.workingHours > 0
          ? rec.workingHours
          : computeHours(rec.checkIn, rec.checkOut, rec.status);
      acc[key].totalHours = Number((acc[key].totalHours + hrs).toFixed(2));
      return acc;
    }, {})
  );

  const exportCsv = () => {
    const header = "Employee ID,Name,Present,Absent,Late,Half-Day,Total Hours\n";
    const rows = reportByEmployee
      .map(
        (r) =>
          `${r.employeeId},"${r.employeeName}",${r.present},${r.absent},${r.late},${r.halfDay},${r.totalHours}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-report-${reportMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Attendance Management</h1>
          <p className="text-sm text-slate-400 mt-1">
            Check-in/check-out, calculate working hours, view history, and generate monthly reports.
          </p>
        </div>
        <button
          onClick={() => setShowReport(!showReport)}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer"
        >
          {showReport ? "Hide Monthly Report" : "Monthly Attendance Report"}
        </button>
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

      {/* Monthly Attendance Report Section */}
      {showReport && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">Monthly Attendance Report</h2>
              <p className="text-xs text-slate-400">Summary of attendance and total working hours.</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={exportCsv}
                disabled={reportByEmployee.length === 0}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white cursor-pointer"
              >
                Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-2.5 px-3">Employee ID</th>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Present</th>
                  <th className="py-2.5 px-3">Absent</th>
                  <th className="py-2.5 px-3">Late</th>
                  <th className="py-2.5 px-3">Half-Day</th>
                  <th className="py-2.5 px-3">Total Working Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {reportByEmployee.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-400">
                      No attendance records for {reportMonth}.
                    </td>
                  </tr>
                ) : (
                  reportByEmployee.map((r) => (
                    <tr key={r.employeeId} className="hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-mono text-blue-400">{r.employeeId}</td>
                      <td className="py-2.5 px-3 text-white font-medium">{r.employeeName}</td>
                      <td className="py-2.5 px-3 font-mono text-emerald-400">{r.present}</td>
                      <td className="py-2.5 px-3 font-mono text-rose-400">{r.absent}</td>
                      <td className="py-2.5 px-3 font-mono text-orange-400">{r.late}</td>
                      <td className="py-2.5 px-3 font-mono text-amber-400">{r.halfDay}</td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-cyan-400">
                        {r.totalHours} hrs
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Mark Attendance</h2>
            <button
              type="button"
              onClick={handleQuickCheckIn}
              className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 cursor-pointer"
            >
              Check In Now
            </button>
          </div>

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

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-sm">
            <span className="text-slate-400">Calculated Working Hours</span>
            <span className="font-mono font-bold text-cyan-400">{previewHours} hrs</span>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            Record Attendance
          </button>
        </form>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-white">
              Attendance History ({filteredRecords.length})
            </h2>
            <input
              type="text"
              placeholder="Filter by Employee ID or Name..."
              value={searchEmp}
              onChange={(e) => setSearchEmp(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white w-56 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">In / Out</th>
                  <th className="py-3 px-3">Hours</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Loading attendance...
                    </td>
                  </tr>
                ) : filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No attendance logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => {
                    const hrs =
                      typeof rec.workingHours === "number" && rec.workingHours > 0
                        ? rec.workingHours
                        : computeHours(rec.checkIn, rec.checkOut, rec.status);
                    return (
                      <tr key={rec._id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-3">
                          <div className="font-mono text-blue-400 text-xs">{rec.employeeId}</div>
                          <div className="text-white font-medium">{rec.employeeName || "-"}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-300">
                          {rec.date ? new Date(rec.date).toLocaleDateString() : "N/A"}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-400">
                          {rec.checkIn || "-"} - {rec.checkOut || "Active"}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-cyan-400">{hrs} hrs</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded text-xs border ${statusBadge(rec.status)}`}>
                            {rec.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-2.5">
                          {!rec.checkOut && rec.status !== "Absent" && (
                            <button
                              onClick={() => handleCheckOut(rec._id)}
                              className="text-xs text-emerald-400 hover:text-emerald-300 cursor-pointer"
                            >
                              Check Out
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(rec._id)}
                            className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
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
    </div>
  );
}
