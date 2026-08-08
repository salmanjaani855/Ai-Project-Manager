/**
 * Percentage (0-100, integer) of tasks marked `done`.
 * Shared by the Project virtual and the dashboard aggregation, which reads
 * lean documents and therefore cannot use the virtual.
 */
export function computeProgress(tasks) {
  if (!Array.isArray(tasks) || tasks.length === 0) return 0;
  const done = tasks.filter((task) => task?.status === "done").length;
  return Math.round((done / tasks.length) * 100);
}
