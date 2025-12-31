import { Badge } from "@/components/ui/badge";

type DealStatus = "NEW" | "PROCESSING" | "READY" | "ERROR";
type Decision = "APPROVE" | "DECLINE" | "REVIEW" | null;
type Grade = "A" | "B" | "C" | "D" | "F" | null;
type Confidence = "HIGH" | "MEDIUM" | "LOW" | null;

interface StatusBadgeProps {
  status: DealStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case "NEW":
      return <Badge variant="secondary">New</Badge>;
    case "PROCESSING":
      return <Badge variant="info">Processing</Badge>;
    case "READY":
      return <Badge variant="success">Ready</Badge>;
    case "ERROR":
      return <Badge variant="destructive">Error</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

interface DecisionBadgeProps {
  decision: Decision;
}

export function DecisionBadge({ decision }: DecisionBadgeProps) {
  if (!decision) return null;
  
  switch (decision) {
    case "APPROVE":
      return <Badge variant="success">Approve</Badge>;
    case "DECLINE":
      return <Badge variant="destructive">Decline</Badge>;
    case "REVIEW":
      return <Badge variant="warning">Review</Badge>;
    default:
      return <Badge variant="outline">{decision}</Badge>;
  }
}

interface GradeBadgeProps {
  grade: Grade;
}

export function GradeBadge({ grade }: GradeBadgeProps) {
  if (!grade) return null;
  
  const colors: Record<string, string> = {
    A: "bg-emerald-500 text-white",
    B: "bg-green-500 text-white",
    C: "bg-yellow-500 text-white",
    D: "bg-orange-500 text-white",
    F: "bg-red-500 text-white",
  };
  
  return (
    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-lg ${colors[grade] || "bg-zinc-500 text-white"}`}>
      {grade}
    </span>
  );
}

interface ConfidenceBadgeProps {
  confidence: Confidence;
}

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  if (!confidence) return null;
  
  switch (confidence) {
    case "HIGH":
      return <Badge variant="success">High Confidence</Badge>;
    case "MEDIUM":
      return <Badge variant="warning">Medium Confidence</Badge>;
    case "LOW":
      return <Badge variant="destructive">Low Confidence</Badge>;
    default:
      return <Badge variant="outline">{confidence}</Badge>;
  }
}

