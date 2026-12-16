import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const initialForm = {
  employeeId: "",
  employeeName: "",
  month: new Date().toISOString().slice(0, 7),
  basicSalary: "",
  allowances: "0",
  deductions: "0",
};

export default function Payroll() {
  const [payrolls, setPayrolls] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const fetchPayrolls = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/payroll");
      setPayrolls(res.data || []);
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayrolls();
  }, []);

  const previewNet =
    Number(form.basicSalary || 0) + Number(form.allowances || 0) - Number(form.deductions || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });
    try {
      await apiRequest("/payroll", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          basicSalary: Number(form.basicSalary),
          allowances: Number(form.allowances || 0),
          deductions: Number(form.deductions || 0),
        }),
      });
      setFeedback({ type: "success", message: `Payroll generated for ${form.employeeId}.` });
      setForm(initialForm);
      fetchPayrolls();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const toggleStatus = async (id, current) => {
    const next = current === "Paid" ? "Pending" : "Paid";
    try {
      await apiRequest(`/payroll/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      fetchPayrolls();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/payroll/${id}`, { method: "DELETE" });
      fetchPayrolls();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Payroll Management</h1>
        <p className="text-sm text-slate-400 mt-1">
          Calculate basic salary, allowances, and deductions, and generate monthly salary slips.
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
          <h2 className="text-lg font-semibold text-white">Generate Payroll</h2>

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
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Pay Month *</label>
            <input
              type="month"
              required
              value={form.month}
              onChange={(e) => setForm({ ...form, month: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Basic Salary *</label>
            <input
              type="number"
              required
              min="0"
              placeholder="5000"
              value={form.basicSalary}
              onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Allowances</label>
              <input
                type="number"
                min="0"
                value={form.allowances}
                onChange={(e) => setForm({ ...form, allowances: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Deductions</label>
              <input
                type="number"
                min="0"
                value={form.deductions}
                onChange={(e) => setForm({ ...form, deductions: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-sm">
            <span className="text-slate-400">Net Salary Preview</span>
            <span className="font-mono font-bold text-emerald-400">
              ${previewNet.toLocaleString()}
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            Create Payroll Entry
          </button>
        </form>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Payroll History ({payrolls.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-3 px-3">Employee</th>
                  <th className="py-3 px-3">Month</th>
                  <th className="py-3 px-3">Breakdown</th>
                  <th className="py-3 px-3">Net Salary</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Loading payroll...
                    </td>
                  </tr>
                ) : payrolls.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No payroll entries yet.
                    </td>
                  </tr>
                ) : (
                  payrolls.map((pay) => (
                    <tr key={pay._id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-3">
                        <div className="font-mono text-blue-400 text-xs">{pay.employeeId}</div>
                        <div className="text-white font-medium">{pay.employeeName || "-"}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-300">{pay.month}</td>
                      <td className="py-3 px-3 text-xs text-slate-400 font-mono">
                        +${Number(pay.allowances || 0).toLocaleString()} / -$
                        {Number(pay.deductions || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 font-mono text-emerald-400 font-semibold">
                        ${Number(pay.netSalary || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs border ${
                            pay.status === "Paid"
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                              : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                          }`}
                        >
                          {pay.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right space-x-2.5">
                        <button
                          onClick={() => setSelectedSlip(pay)}
                          className="text-xs text-slate-300 hover:text-white cursor-pointer"
                        >
                          Slip
                        </button>
                        <button
                          onClick={() => toggleStatus(pay._id, pay.status)}
                          className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
                        >
                          {pay.status === "Paid" ? "Pending" : "Mark Paid"}
                        </button>
                        <button
                          onClick={() => handleDelete(pay._id)}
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

      {/* Monthly Salary Slip Modal */}
      {selectedSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                  HRMS Portal • Monthly Salary Slip
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {selectedSlip.employeeName || selectedSlip.employeeId}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  ID: {selectedSlip.employeeId} • Month: {selectedSlip.month}
                </p>
              </div>
              <button
                onClick={() => setSelectedSlip(null)}
                className="text-slate-400 hover:text-white text-sm cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Basic Salary</span>
                <span className="font-mono text-white">
                  ${Number(selectedSlip.basicSalary || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Allowances</span>
                <span className="font-mono text-emerald-400">
                  +${Number(selectedSlip.allowances || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Deductions</span>
                <span className="font-mono text-rose-400">
                  -${Number(selectedSlip.deductions || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-2 text-base font-bold">
                <span className="text-white">Net Pay</span>
                <span className="font-mono text-emerald-400">
                  ${Number(selectedSlip.netSalary || 0).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400">
                Status: <strong className="text-white">{selectedSlip.status}</strong>
              </span>
              <button
                onClick={() => window.print()}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
              >
                Print Slip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
