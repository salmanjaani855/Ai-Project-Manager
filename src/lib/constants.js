export const PRIORITIES = ["Low", "Medium", "High"];
export const SEVERITIES = ["Low", "Medium", "High"];
export const TASK_STATUSES = ["todo", "in-progress", "done"];
export const PROJECT_STATUSES = [
  "Planning",
  "In Progress",
  "On Hold",
  "Completed",
];

export const TASK_STATUS_LABELS = {
  todo: "To do",
  "in-progress": "In progress",
  done: "Done",
};

export const DEFAULT_PRIORITY = "Medium";
export const DEFAULT_PROJECT_STATUS = "Planning";

/** Clamps an arbitrary value to one of `allowed`, falling back to `fallback`. */
export function clampEnum(value, allowed, fallback) {
  if (typeof value !== "string") return fallback;
  const match = allowed.find(
    (option) => option.toLowerCase() === value.trim().toLowerCase(),
  );
  return match ?? fallback;
}
