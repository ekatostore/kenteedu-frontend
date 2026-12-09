export function senderTone(row: {
  status: string;
  paused: boolean;
}): "success" | "warning" | "danger" | "neutral" {
  if (row.paused) return "danger";
  if (row.status === "approved") return "success";
  if (row.status === "pending") return "warning";
  return "neutral";
}
