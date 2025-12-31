import OpenAI from "openai";
import { UnderwritingOutputSchema, type UnderwritingOutput, type HeuristicsResult } from "./schemas";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are an expert MCA (Merchant Cash Advance) underwriter analyzing bank statements and business data.
Your task is to produce a structured underwriting decision based on the provided information.

CRITICAL: You must respond with ONLY valid JSON. No markdown, no explanations, no code blocks. Just pure JSON.

Evaluation criteria:
- Prefer 3-6 months of statements; fewer months = recommend REVIEW or add conditions
- Healthy deals show: consistent operating deposits (not transfers), limited NSFs/ODs, few negative-balance days, cash flow supporting daily/weekly payments, no heavy stacking
- Risky deals show: frequent NSFs/ODs, many negative days/low balances, declining deposits, heavy existing MCA debits (stacking), suspected non-true deposits

Decision logic:
- APPROVE: Strong metrics, limited risks
- DECLINE: Major red flags present
- REVIEW: Incomplete data or mixed signals

Risk Grade:
- A: Excellent - strong deposits, no NSFs, clean history
- B: Good - solid deposits, minimal issues
- C: Fair - some concerns but manageable
- D: Weak - significant concerns
- F: Poor - major red flags, likely decline

Output schema (respond with exactly this structure):
{
  "merchantName": string or null,
  "monthsCovered": number or null,
  "estimatedAvgMonthlyDeposits": number or null,
  "depositConsistencyScore": number 0-100 or null,
  "nsfCountEstimated": number or null,
  "overdraftCountEstimated": number or null,
  "negativeDaysEstimated": number or null,
  "existingMcaIndicators": string[] or null,
  "redFlags": string[],
  "strengths": string[],
  "riskGrade": "A"|"B"|"C"|"D"|"F",
  "decision": "APPROVE"|"DECLINE"|"REVIEW",
  "recommendedMaxFundingAmount": number,
  "recommendedHoldbackPct": number 0-100,
  "rationaleBullets": string[],
  "confidence": "HIGH"|"MEDIUM"|"LOW",
  "missingData": string[]
}`;

export interface UnderwritingContext {
  emailBody: string;
  heuristics: HeuristicsResult;
  extractedTexts: { filename: string; text: string }[];
}

export async function generateUnderwritingAnalysis(
  context: UnderwritingContext
): Promise<UnderwritingOutput> {
  // Build the context string for the LLM
  const heuristicsJson = JSON.stringify(context.heuristics, null, 2);
  
  // Truncate extracted texts to ~60k chars total
  let totalChars = 0;
  const MAX_CHARS = 60000;
  const truncatedTexts: string[] = [];
  
  for (const { filename, text } of context.extractedTexts) {
    const remaining = MAX_CHARS - totalChars;
    if (remaining <= 0) break;
    
    const truncated = text.slice(0, remaining);
    truncatedTexts.push(`=== ${filename} ===\n${truncated}`);
    totalChars += truncated.length;
  }
  
  const userPrompt = `Analyze this MCA deal application:

EMAIL BODY:
${context.emailBody || "(No email body provided)"}

HEURISTIC METRICS (pre-computed from PDF text):
${heuristicsJson}

EXTRACTED BANK STATEMENT TEXT:
${truncatedTexts.length > 0 ? truncatedTexts.join("\n\n") : "(No text could be extracted from PDFs - likely scanned images)"}

Based on this information, provide your underwriting analysis as JSON.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 2000,
    });

    const content = response.choices[0]?.message?.content?.trim();
    
    if (!content) {
      throw new Error("Empty response from OpenAI");
    }

    // Parse and validate JSON
    let parsed: unknown;
    try {
      // Try to extract JSON if wrapped in code blocks
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      const jsonStr = jsonMatch ? jsonMatch[1].trim() : content;
      parsed = JSON.parse(jsonStr);
    } catch {
      throw new Error(`Failed to parse OpenAI response as JSON: ${content.slice(0, 200)}`);
    }

    // Validate with zod
    const result = UnderwritingOutputSchema.safeParse(parsed);
    
    if (!result.success) {
      console.error("Zod validation errors:", result.error.issues);
      throw new Error(`Invalid underwriting output structure: ${result.error.message}`);
    }

    return result.data;
  } catch (error) {
    console.error("OpenAI underwriting analysis error:", error);
    
    // Return a fallback analysis if OpenAI fails
    return {
      redFlags: ["Unable to complete AI analysis"],
      strengths: [],
      riskGrade: "F",
      decision: "REVIEW",
      recommendedMaxFundingAmount: 0,
      recommendedHoldbackPct: 0,
      rationaleBullets: ["AI analysis failed - manual review required"],
      confidence: "LOW",
      missingData: ["AI analysis unavailable"],
    };
  }
}

export function isOpenAIConfigured(): boolean {
  return !!process.env.OPENAI_API_KEY;
}

