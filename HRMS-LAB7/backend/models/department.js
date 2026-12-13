import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    deptCode: {
      type: String,
      required: [true, "Department code is required"],
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, "Department name is required"],
      unique: true,
      trim: true,
    },
    head: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Department = mongoose.model("Department", departmentSchema);
export default Department;
