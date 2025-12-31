import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export const runtime = "nodejs";

// Sample bank statement text (will be stored as extracted text)
const SAMPLE_BANK_STATEMENT = `
Truist Bank - Business Checking Account Statement

ABC Trucking LLC
123 Logistics Blvd
Baltimore, MD 21201

Statement Period: 2025-09-01 to 2025-09-30
Account Number: 1090004005562

ACCOUNT SUMMARY
Previous Balance: $15,243.10
Total Deposits/Credits: $1,614,388.22
Total Withdrawals/Debits: -$788,446.65
Service Charges: -$45.00
Ending Balance: $841,184.67

TRANSACTION DETAILS

Date        Description                                    Amount        Balance
2025-09-01  ACH CREDIT: Loadboard Payout Amazon Freight    $988.82      $16,073.78
2025-09-01  ACH CREDIT: Freight Payment FedEx Sub          $2,317.91    $18,733.81
2025-09-01  Payroll Debit Driver Payroll Week 2            -$14,998.73  $3,735.08
2025-09-01  Fuel Card Payment Comdata                      -$4,859.00   -$1,123.92
2025-09-01  WIRE IN: Settlement UPS Freight                $9,487.97    $5,586.25
2025-09-01  MOBILE DEPOSIT: Customer Check 8801            $6,917.86    $12,425.70
2025-09-02  ACH CREDIT: Factoring Advance FinFactoring LLC $21,490.02   $18,547.76
2025-09-02  ACH CREDIT: Factoring Advance FinFactoring LLC $5,194.44    $28,075.38
2025-09-02  ACH CREDIT: Factoring Advance FinFactoring LLC $16,730.39   $44,805.77
2025-09-03  WIRE IN: Settlement Coastal Transport          $17,342.67   $60,079.62
2025-09-03  Insurance Payment Nationwide Commercial        -$7,375.60   $51,143.36
2025-09-03  ACH CREDIT: Factoring Advance FactorCorp       $11,055.53   $62,584.37
2025-09-04  Payroll Debit Driver Payroll Week 3            -$12,450.00  $50,134.37
2025-09-05  WIRE IN: Settlement Amazon Freight             $28,500.00   $78,634.37
2025-09-07  NSF Fee Returned Check                         -$35.00      $78,599.37
2025-09-08  ACH CREDIT: Factoring Advance FactorCorp       $15,200.00   $93,799.37
2025-09-10  Fuel Card Payment WEX Fuel Card                -$8,500.00   $85,299.37
2025-09-12  WIRE IN: Settlement FedEx Sub                  $22,000.00   $107,299.37
2025-09-15  Loan Payment Business Equipment                -$4,450.90   $102,848.47
2025-09-15  Insurance Payment Progressive Commercial       -$3,070.50   $99,777.97
2025-09-18  ACH CREDIT: Factoring Advance FinFactoring LLC $18,500.00   $118,277.97
2025-09-20  Owner Draw Owner-Operator Draw                 -$15,000.00  $103,277.97
2025-09-22  WIRE IN: Settlement UPS Freight                $35,000.00   $138,277.97
2025-09-25  ACH CREDIT: Factoring Advance FactorCorp       $29,086.75   $167,364.72
2025-09-27  Fuel Card Payment Comdata                      -$9,733.32   $157,631.40
2025-09-28  Payroll Debit Driver Payroll Week 4            -$10,939.70  $146,691.70
2025-09-29  WIRE IN: Settlement Midwest Logistics          $11,449.34   $158,141.04
2025-09-30  Office Rent                                    -$3,480.01   $154,661.03
2025-09-30  ACH CREDIT: Loadboard Payout FedEx Sub         $7,200.54    $161,861.57
2025-09-30  WIRE IN: Settlement Midwest Logistics          $5,578.41    $167,439.98

MONTHLY SUMMARY
Total Deposits: $1,614,388.22
Number of Deposits: 156
Total Withdrawals: $788,446.65
Number of Withdrawals: 203
Average Daily Balance: $428,213.89
Days with Negative Balance: 8
NSF/Overdraft Fees: $35.00

EXISTING FINANCING DETECTED
ACH CREDIT: Factoring Advance FinFactoring LLC (Multiple transactions)
ACH CREDIT: Factoring Advance FactorCorp (Multiple transactions)
Loan Payment Business Equipment (Monthly)

Truist Bank Member FDIC
`;

// Minimal valid PDF (just for display purposes)
function createMinimalPDF(): Buffer {
  const content = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >> endobj
4 0 obj << /Length 44 >> stream
BT /F1 12 Tf 100 700 Td (Bank Statement) Tj ET
endstream endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000214 00000 n 
trailer << /Size 5 /Root 1 0 R >>
startxref
307
%%EOF`;
  return Buffer.from(content);
}

export async function POST() {
  try {
    const samplePDF = createMinimalPDF();

    // Create a simulated deal with pre-extracted text
    const deal = await prisma.deal.create({
      data: {
        status: "NEW",
        fromEmail: "mike.johnson@abctrucking.com",
        recipientEmail: "deals@lgfundingai.com",
        subject: "MCA Application - ABC Trucking LLC",
        bodyText: `Hello,

We are requesting a merchant cash advance for our trucking business.

Business: ABC Trucking LLC
Address: 123 Logistics Blvd, Baltimore, MD 21201
Requested Amount: $150,000
Time in Business: 5 years
Monthly Revenue: ~$1,600,000 (freight payments, factoring advances)
Fleet Size: 12 trucks

We operate a regional freight hauling business with contracts from Amazon, FedEx, and UPS.
We currently use FinFactoring LLC and FactorCorp for invoice factoring.

Attached please find our September 2025 bank statement from Truist Bank.

Thank you,
Mike Johnson
Owner, ABC Trucking LLC
Phone: (410) 555-8900`,
        receivedAt: new Date(),
        attachments: {
          create: {
            filename: "Trucking_Business_Bank_Statement_Sept2025.pdf",
            mimeType: "application/pdf",
            sizeBytes: samplePDF.length,
            content: samplePDF,
            // Pre-populate extracted text so AI has data to work with
            extractedText: SAMPLE_BANK_STATEMENT,
          },
        },
      },
      include: {
        attachments: true,
      },
    });

    // Process the deal (this will use the pre-extracted text)
    await processDealWithText(deal.id, SAMPLE_BANK_STATEMENT);

    return NextResponse.json({
      success: true,
      dealId: deal.id,
      message: "Simulated deal created and processed",
    });
  } catch (error) {
    console.error("Simulate error:", error);
    return NextResponse.json(
      { error: "Failed to create simulated deal", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

// Custom processing that uses pre-extracted text
async function processDealWithText(dealId: string, extractedText: string): Promise<void> {
  const { computeHeuristics } = await import("@/lib/heuristics");
  const { generateUnderwritingAnalysis, isOpenAIConfigured } = await import("@/lib/openai");
  
  console.log(`Processing deal with pre-extracted text: ${dealId}`);
  
  try {
    await prisma.deal.update({
      where: { id: dealId },
      data: { status: "PROCESSING", lastProcessedAt: new Date() },
    });

    const deal = await prisma.deal.findUnique({
      where: { id: dealId },
      include: { attachments: true },
    });

    if (!deal) throw new Error("Deal not found");

    // Compute heuristics from the text
    const heuristics = computeHeuristics(extractedText);
    
    const extractedTexts = [{
      filename: deal.attachments[0]?.filename || "bank_statement.pdf",
      text: extractedText,
    }];

    if (!isOpenAIConfigured()) {
      await prisma.deal.update({
        where: { id: dealId },
        data: {
          status: "READY",
          underwritingJson: JSON.parse(JSON.stringify({ heuristics, aiAnalysis: null, note: "OpenAI not configured" })),
          underwritingMemo: "OpenAI API key not configured.",
          grade: "F",
          decision: "REVIEW",
          confidence: "LOW",
          flags: ["NO_AI"],
          lastProcessedAt: new Date(),
        },
      });
      return;
    }

    // Call OpenAI
    console.log("Calling OpenAI for analysis...");
    const analysis = await generateUnderwritingAnalysis({
      emailBody: deal.bodyText,
      heuristics,
      extractedTexts,
    });
    console.log("OpenAI analysis complete:", analysis.decision, analysis.riskGrade);

    // Generate memo
    const memo = generateMemo(analysis);

    await prisma.deal.update({
      where: { id: dealId },
      data: {
        status: "READY",
        underwritingJson: JSON.parse(JSON.stringify({ heuristics, aiAnalysis: analysis })),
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
    await prisma.deal.update({
      where: { id: dealId },
      data: {
        status: "ERROR",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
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
  lines.push("═══════════════════════════════════════\n");
  
  if (analysis.merchantName) lines.push(`MERCHANT: ${analysis.merchantName}`);
  if (analysis.monthsCovered) lines.push(`PERIOD: ${analysis.monthsCovered} month(s)\n`);
  
  lines.push("───────────────────────────────────────");
  lines.push("              DECISION                  ");
  lines.push("───────────────────────────────────────");
  lines.push(`Decision: ${analysis.decision}`);
  lines.push(`Risk Grade: ${analysis.riskGrade}`);
  lines.push(`Confidence: ${analysis.confidence}`);
  lines.push(`Recommended Amount: $${analysis.recommendedMaxFundingAmount.toLocaleString()}`);
  lines.push(`Holdback: ${analysis.recommendedHoldbackPct}%\n`);
  
  if (analysis.rationaleBullets.length > 0) {
    lines.push("───────────────────────────────────────");
    lines.push("             RATIONALE                  ");
    lines.push("───────────────────────────────────────");
    analysis.rationaleBullets.forEach(b => lines.push(`• ${b}`));
    lines.push("");
  }
  
  if (analysis.strengths.length > 0) {
    lines.push("───────────────────────────────────────");
    lines.push("             STRENGTHS                  ");
    lines.push("───────────────────────────────────────");
    analysis.strengths.forEach(s => lines.push(`✓ ${s}`));
    lines.push("");
  }
  
  if (analysis.redFlags.length > 0) {
    lines.push("───────────────────────────────────────");
    lines.push("             RED FLAGS                  ");
    lines.push("───────────────────────────────────────");
    analysis.redFlags.forEach(f => lines.push(`⚠ ${f}`));
    lines.push("");
  }
  
  lines.push("═══════════════════════════════════════");
  return lines.join("\n");
}
