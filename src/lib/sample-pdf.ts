// Generate a sample bank statement PDF for demo purposes
// Creates a proper PDF with extractable text content

export async function generateSampleBankStatementPDF(): Promise<Buffer> {
  // Bank statement content as plain text (will be embedded in PDF)
  const bankStatementText = `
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
This is a synthetic sample statement generated for demo purposes only.
`;

  // Create a proper PDF with text content
  const textLines = bankStatementText.trim().split('\n');
  const lineHeight = 12;
  const pageHeight = 1200;
  const margin = 50;
  
  // Build text commands for PDF
  let yPos = pageHeight - margin;
  const textCommands: string[] = [];
  
  for (const line of textLines) {
    if (yPos < margin) break; // Stop if we run out of page space
    const escapedLine = line
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
    textCommands.push(`BT /F1 9 Tf ${margin} ${yPos} Td (${escapedLine}) Tj ET`);
    yPos -= lineHeight;
  }
  
  const streamContent = textCommands.join('\n');
  const streamLength = Buffer.byteLength(streamContent, 'utf8');
  
  // Build PDF structure
  const pdf = `%PDF-1.4
%âãÏÓ
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<<
  /Type /Page
  /Parent 2 0 R
  /MediaBox [0 0 612 ${pageHeight}]
  /Contents 4 0 R
  /Resources <<
    /Font << /F1 5 0 R >>
  >>
>>
endobj
4 0 obj
<< /Length ${streamLength} >>
stream
${streamContent}
endstream
endobj
5 0 obj
<<
  /Type /Font
  /Subtype /Type1
  /BaseFont /Courier
>>
endobj
xref
0 6
0000000000 65535 f 
0000000015 00000 n 
0000000066 00000 n 
0000000123 00000 n 
0000000279 00000 n 
0000000${(330 + streamLength).toString().padStart(3, '0')} 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
${400 + streamLength}
%%EOF`;

  return Buffer.from(pdf, 'utf8');
}
