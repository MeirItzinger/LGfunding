import { z } from "zod";

// OpenAI underwriting output schema
export const UnderwritingOutputSchema = z.object({
  merchantName: z.string().optional(),
  monthsCovered: z.number().optional(),
  estimatedAvgMonthlyDeposits: z.number().optional(),
  depositConsistencyScore: z.number().min(0).max(100).optional(),
  nsfCountEstimated: z.number().optional(),
  overdraftCountEstimated: z.number().optional(),
  negativeDaysEstimated: z.number().optional(),
  existingMcaIndicators: z.array(z.string()).optional(),
  redFlags: z.array(z.string()),
  strengths: z.array(z.string()),
  riskGrade: z.enum(["A", "B", "C", "D", "F"]),
  decision: z.enum(["APPROVE", "DECLINE", "REVIEW"]),
  recommendedMaxFundingAmount: z.number(),
  recommendedHoldbackPct: z.number().min(0).max(100),
  rationaleBullets: z.array(z.string()),
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]),
  missingData: z.array(z.string()),
});

export type UnderwritingOutput = z.infer<typeof UnderwritingOutputSchema>;

// Heuristics result type - using index signature for JSON compatibility
export interface HeuristicsResult {
  [key: string]: unknown;
  monthsCoveredEstimate: number;
  nsfCount: number;
  overdraftCount: number;
  negativeBalanceIndicators: number;
  existingMcaIndicators: string[];
  estimatedMonthlyDeposits: number | null;
  depositMentionCount: number;
  textQuality: "good" | "partial" | "poor";
}

