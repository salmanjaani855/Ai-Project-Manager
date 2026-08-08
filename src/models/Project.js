import mongoose from "mongoose";
import {
  DEFAULT_PRIORITY,
  DEFAULT_PROJECT_STATUS,
  PRIORITIES,
  PROJECT_STATUSES,
  SEVERITIES,
  TASK_STATUSES,
} from "@/lib/constants";
import { computeProgress } from "@/lib/progress";

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 300 },
  description: { type: String, default: "", trim: true },
  estimatedHours: { type: Number, default: 0, min: 0 },
  priority: { type: String, enum: PRIORITIES, default: DEFAULT_PRIORITY },
  status: { type: String, enum: TASK_STATUSES, default: "todo" },
  dueDate: { type: Date, default: null },
  assignee: { type: String, default: "", trim: true },
});

const MilestoneSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 300 },
  dueDate: { type: Date, default: null },
  order: { type: Number, default: 0 },
});

const RiskSchema = new mongoose.Schema({
  risk: { type: String, required: true, trim: true },
  severity: { type: String, enum: SEVERITIES, default: DEFAULT_PRIORITY },
  mitigation: { type: String, default: "", trim: true },
});

const MemberSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  role: { type: String, default: "", trim: true, maxlength: 120 },
  avatar: { type: String, default: "", trim: true },
});

const TimelineSchema = new mongoose.Schema(
  {
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    durationDays: { type: Number, default: 0, min: 0 },
    description: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const EstimateSchema = new mongoose.Schema(
  {
    totalHours: { type: Number, default: 0, min: 0 },
    hourlyRate: { type: Number, default: 0, min: 0 },
    totalCost: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "USD", trim: true },
    note: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const ProjectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 300 },
    clientMessage: { type: String, required: true },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: DEFAULT_PROJECT_STATUS,
      index: true,
    },
    priority: { type: String, enum: PRIORITIES, default: DEFAULT_PRIORITY },
    estimate: { type: EstimateSchema, default: () => ({}) },
    timeline: { type: TimelineSchema, default: () => ({}) },
    tasks: { type: [TaskSchema], default: [] },
    milestones: { type: [MilestoneSchema], default: [] },
    risks: { type: [RiskSchema], default: [] },
    members: { type: [MemberSchema], default: [] },
    dueDate: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

ProjectSchema.virtual("progress").get(function getProgress() {
  return computeProgress(this.tasks);
});

const Project =
  mongoose.models.Project || mongoose.model("Project", ProjectSchema);

export default Project;
