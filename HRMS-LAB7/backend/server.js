import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./db.js";
import Student from "./models/student.js";
import Employee from "./models/employee.js";
import Department from "./models/department.js";
import Attendance from "./models/attendance.js";
import LeaveRequest from "./models/leaveRequest.js";
import Payroll from "./models/payroll.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
connectDB();

const PORT = process.env.PORT || 5001;
const app = express();
const frontendDistPath = path.join(__dirname, "../frontend/dist");

app.use(cors());
app.use(express.json());
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
}

app.get("/", (req, res) => {
  const indexHtml = path.join(frontendDistPath, "index.html");
  if (req.accepts("html") && fs.existsSync(indexHtml)) {
    return res.sendFile(indexHtml);
  }
  res.status(200).json({ msg: "Welcome to HRMS Express Server" });
});

app.get("/api", (req, res) => {
  res.status(200).json({ msg: "Welcome to HRMS Express Server API" });
});

// GET all employees from DB
const getAllEmployees = async (req, res) => {
  try {
    const employees = await Employee.find();
    res.status(200).json({
      msg: "Employees retrieved successfully",
      count: employees.length,
      data: employees,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to retrieve employees",
      details: error.message,
    });
  }
};

app.get("/employees", getAllEmployees);
app.get("/employee", getAllEmployees);

// GET single employee by ID
const getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = [{ employeeId: id }];
    if (id && id.match(/^[0-9a-fA-F]{24}$/)) {
      query.push({ _id: id });
    }
    const employee = await Employee.findOne({ $or: query });

    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }

    res.status(200).json({
      msg: "Employee retrieved successfully",
      data: employee,
    });
  } catch (error) {
    res.status(500).json({
      error: "Error retrieving employee",
      details: error.message,
    });
  }
};

app.get("/employees/:id", getEmployeeById);
app.get("/employee/:id", getEmployeeById);

// POST create employee in DB
const createEmployee = async (req, res) => {
  try {
    const employeeId = req.body.employeeId || req.body.id || req.body.employee_id;
    const name = req.body.name;
    const dateOfJoining = req.body.dateOfJoining || req.body.doj || req.body.date_of_joining || new Date();
    const dept = req.body.dept || req.body.department;
    const designation = req.body.designation || "Staff";
    const status = req.body.status || "Active";
    const salary = req.body.salary;

    if (!employeeId || !name || !dept || salary === undefined) {
      return res.status(400).json({
        error: "Missing required fields",
        required: ["employeeId (or id)", "name", "dept (or department)", "salary"],
        received: req.body,
      });
    }

    // Check if employee with same employeeId already exists
    const existingEmployee = await Employee.findOne({ employeeId: String(employeeId) });
    if (existingEmployee) {
      return res.status(409).json({
        error: "An employee with this ID already exists",
        employeeId: employeeId,
      });
    }

    const newEmployee = await Employee.create({
      employeeId: String(employeeId),
      name: String(name).trim(),
      dateOfJoining: new Date(dateOfJoining),
      dept: String(dept).trim(),
      designation: String(designation).trim(),
      status: status === "Inactive" ? "Inactive" : "Active",
      salary: Number(salary),
    });

    res.status(201).json({
      msg: "Employee added successfully",
      data: newEmployee,
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to create employee",
      details: error.message,
    });
  }
};

app.post("/employees", createEmployee);
app.post("/employee", createEmployee);

// PUT update employee
app.put("/employees/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const query = [{ employeeId: id }];
    if (id && id.match(/^[0-9a-fA-F]{24}$/)) query.push({ _id: id });

    const updated = await Employee.findOneAndUpdate(
      { $or: query },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: "Employee not found" });
    res.status(200).json({ msg: "Employee updated successfully", data: updated });
  } catch (error) {
    res.status(500).json({ error: "Failed to update employee", details: error.message });
  }
});

// DELETE employee
app.delete("/employees/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const query = [{ employeeId: id }];
    if (id && id.match(/^[0-9a-fA-F]{24}$/)) query.push({ _id: id });

    const deleted = await Employee.findOneAndDelete({ $or: query });
    if (!deleted) return res.status(404).json({ error: "Employee not found" });
    res.status(200).json({ msg: "Employee deleted successfully", data: deleted });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete employee", details: error.message });
  }
});

// ==================== DEPARTMENTS ====================
app.get("/departments", async (req, res) => {
  try {
    const departments = await Department.find().sort({ createdAt: -1 });
    res.status(200).json({ msg: "Departments retrieved", count: departments.length, data: departments });
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve departments", details: error.message });
  }
});

app.post("/departments", async (req, res) => {
  try {
    const { deptCode, name, head, description } = req.body;
    if (!deptCode || !name) {
      return res.status(400).json({ error: "deptCode and name are required" });
    }
    const created = await Department.create({ deptCode, name, head, description });
    res.status(201).json({ msg: "Department created successfully", data: created });
  } catch (error) {
    const status = error.code === 11000 ? 409 : 500;
    res.status(status).json({ error: "Failed to create department", details: error.message });
  }
});

app.put("/departments/:id", async (req, res) => {
  try {
    const updated = await Department.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: "Department not found" });
    res.status(200).json({ msg: "Department updated successfully", data: updated });
  } catch (error) {
    res.status(500).json({ error: "Failed to update department", details: error.message });
  }
});

app.delete("/departments/:id", async (req, res) => {
  try {
    const deleted = await Department.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Department not found" });
    res.status(200).json({ msg: "Department deleted", data: deleted });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete department", details: error.message });
  }
});

// ==================== ATTENDANCE ====================
app.get("/attendance", async (req, res) => {
  try {
    const records = await Attendance.find().sort({ date: -1, createdAt: -1 });
    res.status(200).json({ msg: "Attendance retrieved", count: records.length, data: records });
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve attendance", details: error.message });
  }
});

function calculateWorkingHours(checkIn, checkOut, status) {
  if (status === "Absent" || !checkIn || !checkOut) return 0;
  const [inH, inM] = String(checkIn).split(":").map(Number);
  const [outH, outM] = String(checkOut).split(":").map(Number);
  if ([inH, inM, outH, outM].some(Number.isNaN)) return 0;
  const diffMins = outH * 60 + outM - (inH * 60 + inM);
  return diffMins > 0 ? Number((diffMins / 60).toFixed(2)) : 0;
}

app.post("/attendance", async (req, res) => {
  try {
    const { employeeId, employeeName, date, status, checkIn, checkOut } = req.body;
    if (!employeeId) {
      return res.status(400).json({ error: "employeeId is required" });
    }
    const finalStatus = status || "Present";
    const workingHours = calculateWorkingHours(checkIn, checkOut, finalStatus);

    const created = await Attendance.create({
      employeeId,
      employeeName,
      date: date ? new Date(date) : new Date(),
      status: finalStatus,
      checkIn: checkIn || "09:00",
      checkOut: checkOut || "",
      workingHours,
    });
    res.status(201).json({ msg: "Attendance recorded", data: created });
  } catch (error) {
    res.status(500).json({ error: "Failed to record attendance", details: error.message });
  }
});

app.patch("/attendance/:id/checkout", async (req, res) => {
  try {
    const existing = await Attendance.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: "Attendance record not found" });

    const now = new Date();
    const defaultTime = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;
    const checkOut = req.body.checkOut || defaultTime;
    const workingHours = calculateWorkingHours(existing.checkIn, checkOut, existing.status);

    existing.checkOut = checkOut;
    existing.workingHours = workingHours;
    await existing.save();

    res.status(200).json({ msg: "Checked out successfully", data: existing });
  } catch (error) {
    res.status(500).json({ error: "Failed to check out", details: error.message });
  }
});

app.delete("/attendance/:id", async (req, res) => {
  try {
    const deleted = await Attendance.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Attendance record not found" });
    res.status(200).json({ msg: "Attendance record deleted", data: deleted });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete attendance", details: error.message });
  }
});

// ==================== LEAVE REQUESTS ====================
app.get("/leaves", async (req, res) => {
  try {
    const leaves = await LeaveRequest.find().sort({ createdAt: -1 });
    res.status(200).json({ msg: "Leave requests retrieved", count: leaves.length, data: leaves });
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve leave requests", details: error.message });
  }
});

app.post("/leaves", async (req, res) => {
  try {
    const { employeeId, employeeName, leaveType, startDate, endDate, reason } = req.body;
    if (!employeeId || !startDate || !endDate || !reason) {
      return res.status(400).json({ error: "employeeId, startDate, endDate, and reason are required" });
    }
    const created = await LeaveRequest.create({
      employeeId,
      employeeName,
      leaveType: leaveType || "Casual",
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason,
    });
    res.status(201).json({ msg: "Leave request submitted", data: created });
  } catch (error) {
    res.status(500).json({ error: "Failed to submit leave request", details: error.message });
  }
});

app.patch("/leaves/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Pending", "Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid leave status" });
    }
    const updated = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Leave request not found" });
    res.status(200).json({ msg: "Leave status updated", data: updated });
  } catch (error) {
    res.status(500).json({ error: "Failed to update leave status", details: error.message });
  }
});

app.delete("/leaves/:id", async (req, res) => {
  try {
    const deleted = await LeaveRequest.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Leave request not found" });
    res.status(200).json({ msg: "Leave request deleted", data: deleted });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete leave request", details: error.message });
  }
});

// ==================== PAYROLL ====================
app.get("/payroll", async (req, res) => {
  try {
    const payrolls = await Payroll.find().sort({ createdAt: -1 });
    res.status(200).json({ msg: "Payroll records retrieved", count: payrolls.length, data: payrolls });
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve payroll", details: error.message });
  }
});

app.post("/payroll", async (req, res) => {
  try {
    const { employeeId, employeeName, month, basicSalary, allowances = 0, deductions = 0, status } = req.body;
    if (!employeeId || !month || basicSalary === undefined) {
      return res.status(400).json({ error: "employeeId, month, and basicSalary are required" });
    }
    const basic = Number(basicSalary);
    const allow = Number(allowances);
    const ded = Number(deductions);
    const netSalary = basic + allow - ded;

    const created = await Payroll.create({
      employeeId,
      employeeName,
      month,
      basicSalary: basic,
      allowances: allow,
      deductions: ded,
      netSalary,
      status: status || "Pending",
    });
    res.status(201).json({ msg: "Payroll record created", data: created });
  } catch (error) {
    res.status(500).json({ error: "Failed to create payroll", details: error.message });
  }
});

app.patch("/payroll/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Pending", "Paid"].includes(status)) {
      return res.status(400).json({ error: "Invalid payroll status" });
    }
    const updated = await Payroll.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Payroll record not found" });
    res.status(200).json({ msg: "Payroll status updated", data: updated });
  } catch (error) {
    res.status(500).json({ error: "Failed to update payroll status", details: error.message });
  }
});

app.delete("/payroll/:id", async (req, res) => {
  try {
    const deleted = await Payroll.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Payroll record not found" });
    res.status(200).json({ msg: "Payroll record deleted", data: deleted });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete payroll", details: error.message });
  }
});

// Student test routes
app.post("/test-db", async (req, res) => {
  try {
    const student = await Student.create({
      name: "Rahul",
      email: "ra12@gmail.com",
      course: "MERN Stack",
    });
    res.status(200).json({
      msg: "Student added successfully",
      data: student,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

app.get("/test-db", async (req, res) => {
  try {
    const students = await Student.find();
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
