import prisma from "./db";
import { extractTextFromPDF, isTextExtractionSuccessful } from "./pdf";
import { computeHeuristics, combineHeuristics } from "./heuristics";
import { generateUnderwritingAnalysis, isOpenAIConfigured } from "./openai";
import type { HeuristicsResult } from "./schemas";

export async function processDeal(dealId: string): Promise<void> {
  console.log(`Processing deal: ${dealId}`);
  
  try {
    // Mark as processing
    await prisma.deal.update({
      where: { id: dealId },
      data: { 
        status: "PROCESSING",
        lastProcessedAt: new Date(),
      },
    });

    // Get deal with attachments
    const deal = await prisma.deal.findUnique({
      where: { id: dealId },
      include: { attachments: true },
    });

    if (!deal) {
      throw new Error("Deal not found");
    }

    // Extract text from each PDF
    const extractedTexts: { filename: string; text: string }[] = [];
    const heuristicResults: HeuristicsResult[] = [];

    for (const attachment of deal.attachments) {
      if (attachment.mimeType.includes("pdf")) {
        const text = await extractTextFromPDF(Buffer.from(attachment.content));
        
        // Save extracted text to attachment
        await prisma.attachment.update({
          where: { id: attachment.id },
          data: { extractedText: text },
        });

        extractedTexts.push({
          filename: attachment.filename,
          text,
        });

        // Compute heuristics for this PDF
        if (isTextExtractionSuccessful(text)) {
          heuristicResults.push(computeHeuristics(text));
        }
      }
    }

    // Combine heuristics from all PDFs
    const combinedHeuristics = combineHeuristics(heuristicResults);

    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      // Save partial results without AI analysis
      await prisma.deal.update({
        where: { id: dealId },
        data: {
          status: "READY",
          underwritingJson: JSON.parse(JSON.stringify({
            heuristics: combinedHeuristics,
            aiAnalysis: null,
            note: "OpenAI API key not configured - only heuristic analysis available",
          })),
          underwritingMemo: "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable for full AI analysis.",
          grade: "F",
          decision: "REVIEW",
          confidence: "LOW",
          flags: ["NO_AI_ANALYSIS"],
          lastProcessedAt: new Date(),
        },
      });
      return;
    }

    // Generate AI underwriting analysis
    const analysis = await generateUnderwritingAnalysis({
      emailBody: deal.bodyText,
      heuristics: combinedHeuristics,
      extractedTexts,
    });

    // Generate memo from analysis
    const memo = generateMemo(analysis);

    // Update deal with results
    await prisma.deal.update({
      where: { id: dealId },
      data: {
        status: "READY",
        underwritingJson: JSON.parse(JSON.stringify({
          heuristics: combinedHeuristics,
          aiAnalysis: analysis,
        })),
        underwritingMemo: memo,
        grade: analysis.riskGrade,
        decision: analysis.decision,
        recommendedAmount: analysis.recommendedMaxFundingAmount,
        recommendedHoldbackPct: analysis.recommendedHoldbackPct,
        confidence: analysis.confidence,
        flags: analysis.redFlags,
        lastProcessedAt: new Date(),
      },
    });

    console.log(`Deal ${dealId} processed successfully`);
  } catch (error) {
    console.error(`Error processing deal ${dealId}:`, error);
    
    // Mark as error
    await prisma.deal.update({
      where: { id: dealId },
      data: {
        status: "ERROR",
        errorMessage: error instanceof Error ? error.message : "Unknown error occurred",
        lastProcessedAt: new Date(),
      },
    });
  }
}

function generateMemo(analysis: {
  merchantName?: string;
  monthsCovered?: number;
  decision: string;
  riskGrade: string;
  recommendedMaxFundingAmount: number;
  recommendedHoldbackPct: number;
  confidence: string;
  rationaleBullets: string[];
  redFlags: string[];
  strengths: string[];
  missingData: string[];
}): string {
  const lines: string[] = [];
  
  lines.push("═══════════════════════════════════════");
  lines.push("       UNDERWRITING ANALYSIS MEMO       ");
  lines.push("═══════════════════════════════════════");
  lines.push("");
  
  if (analysis.merchantName) {
    lines.push(`MERCHANT: ${analysis.merchantName}`);
  }
  if (analysis.monthsCovered) {
    lines.push(`PERIOD ANALYZED: ${analysis.monthsCovered} month(s)`);
  }
  lines.push("");
  
  lines.push("───────────────────────────────────────");
  lines.push("              DECISION                  ");
  lines.push("───────────────────────────────────────");
  lines.push(`Decision: ${analysis.decision}`);
  lines.push(`Risk Grade: ${analysis.riskGrade}`);
  lines.push(`Confidence: ${analysis.confidence}`);
  lines.push(`Recommended Amount: $${analysis.recommendedMaxFundingAmount.toLocaleString()}`);
  lines.push(`Holdback: ${analysis.recommendedHoldbackPct}%`);
  lines.push("");
  
  if (analysis.rationaleBullets.length > 0) {
    lines.push("───────────────────────────────────────");
    lines.push("             RATIONALE                  ");
    lines.push("───────────────────────────────────────");
    for (const bullet of analysis.rationaleBullets) {
      lines.push(`• ${bullet}`);
    }
    lines.push("");
  }
  
  if (analysis.strengths.length > 0) {
    lines.push("───────────────────────────────────────");
    lines.push("             STRENGTHS                  ");
    lines.push("───────────────────────────────────────");
    for (const strength of analysis.strengths) {
      lines.push(`✓ ${strength}`);
    }
    lines.push("");
  }
  
  if (analysis.redFlags.length > 0) {
    lines.push("───────────────────────────────────────");
    lines.push("             RED FLAGS                  ");
    lines.push("───────────────────────────────────────");
    for (const flag of analysis.redFlags) {
      lines.push(`⚠ ${flag}`);
    }
    lines.push("");
  }
  
  if (analysis.missingData.length > 0) {
    lines.push("───────────────────────────────────────");
    lines.push("           MISSING DATA                 ");
    lines.push("───────────────────────────────────────");
    for (const missing of analysis.missingData) {
      lines.push(`? ${missing}`);
    }
    lines.push("");
  }
  
  lines.push("═══════════════════════════════════════");
  lines.push("         END OF MEMO                    ");
  lines.push("═══════════════════════════════════════");
  
  return lines.join("\n");
}

