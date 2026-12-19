export const issues = [
  "Damaged product",
  "Missing accessories",
  "Wrong product",
  "Payment issue",
  "Deposit dispute",
  "Late return",
  "Listing mismatch",
  "Other",
];
export const stages = [
  "Submitted",
  "Under review",
  "Evidence verification",
  "Resolution provided",
  "Closed",
];
export const caseFields = ["complaint", "ownerComplaint"];
export const stageOf = (t) => t.stage ?? (t.reply ? 4 : 0);
export const reportable = (b) =>
  ["Paid", "Active", "Completed"].includes(b.status);
