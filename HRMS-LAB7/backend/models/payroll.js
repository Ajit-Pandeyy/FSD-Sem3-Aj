import mongoose from "mongoose";

const payrollSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: [true, "Employee ID is required"],
      trim: true,
    },
    employeeName: {
      type: String,
      trim: true,
      default: "",
    },
    month: {
      type: String,
      required: [true, "Month is required"],
      trim: true,
    },
    basicSalary: {
      type: Number,
      required: [true, "Basic salary is required"],
    },
    allowances: {
      type: Number,
      default: 0,
    },
    deductions: {
      type: Number,
      default: 0,
    },
    netSalary: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

const Payroll = mongoose.model("Payroll", payrollSchema);
export default Payroll;
