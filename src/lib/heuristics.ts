import type { HeuristicsResult } from "./schemas";

// Month names for detection
const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
  "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "oct", "nov", "dec"
];

// NSF/Overdraft keywords
const NSF_KEYWORDS = ["NSF", "OD", "OVERDRAFT", "RETURNED ITEM", "INSUFFICIENT FUNDS", "RETURNED CHECK"];

// Negative balance patterns
const NEGATIVE_PATTERNS = [/NEGATIVE/i, /-\$[\d,]+\.\d{2}/g, /\(\$[\d,]+\.\d{2}\)/g];

// Existing MCA indicators
const MCA_KEYWORDS = [
  "CAPITAL", "FUNDING", "ADVANCE", "MCA", "DAILY DEBIT",
  "SQUARE CAPITAL", "STRIPE CAPITAL", "SHOPIFY CAPITAL",
  "PAYPAL WORKING CAPITAL", "KABBAGE", "ONDECK", "BLUEVINE",
  "CREDIBLY", "RAPID FINANCE", "ACH DEBIT"
];

// Deposit patterns
const DEPOSIT_PATTERNS = [
  /TOTAL\s+DEPOSITS[:\s]*\$?([\d,]+(?:\.\d{2})?)/gi,
  /DEPOSITS[:\s]*\$?([\d,]+(?:\.\d{2})?)/gi,
  /DEPOSIT\s+TOTAL[:\s]*\$?([\d,]+(?:\.\d{2})?)/gi,
];

export function computeHeuristics(text: string): HeuristicsResult {
  const upperText = text.toUpperCase();
  const lowerText = text.toLowerCase();
  
  // Estimate months covered by counting unique month mentions
  const monthMentions = new Set<string>();
  for (const month of MONTHS) {
    const regex = new RegExp(`\\b${month}\\b`, "gi");
    if (regex.test(lowerText)) {
      // Normalize to full month name
      monthMentions.add(month.slice(0, 3).toLowerCase());
    }
  }
  const monthsCoveredEstimate = Math.max(1, monthMentions.size);
  
  // Count NSF/Overdraft occurrences
  let nsfCount = 0;
  let overdraftCount = 0;
  for (const keyword of NSF_KEYWORDS) {
    const regex = new RegExp(keyword, "gi");
    const matches = upperText.match(regex);
    if (matches) {
      if (keyword === "NSF" || keyword === "RETURNED ITEM" || keyword === "INSUFFICIENT FUNDS" || keyword === "RETURNED CHECK") {
        nsfCount += matches.length;
      } else {
        overdraftCount += matches.length;
      }
    }
  }
  
  // Count negative balance indicators
  let negativeBalanceIndicators = 0;
  for (const pattern of NEGATIVE_PATTERNS) {
    const matches = text.match(pattern);
    if (matches) {
      negativeBalanceIndicators += matches.length;
    }
  }
  
  // Detect existing MCA indicators
  const existingMcaIndicators: string[] = [];
  for (const keyword of MCA_KEYWORDS) {
    if (upperText.includes(keyword)) {
      existingMcaIndicators.push(keyword);
    }
  }
  
  // Attempt to estimate monthly deposits
  let estimatedMonthlyDeposits: number | null = null;
  const depositAmounts: number[] = [];
  
  for (const pattern of DEPOSIT_PATTERNS) {
    let match;
    const regex = new RegExp(pattern.source, pattern.flags);
    while ((match = regex.exec(text)) !== null) {
      const amountStr = match[1]?.replace(/,/g, "");
      const amount = parseFloat(amountStr);
      if (!isNaN(amount) && amount > 0 && amount < 10000000) {
        depositAmounts.push(amount);
      }
    }
  }
  
  if (depositAmounts.length > 0) {
    // Use median to avoid outliers
    depositAmounts.sort((a, b) => a - b);
    const mid = Math.floor(depositAmounts.length / 2);
    estimatedMonthlyDeposits = depositAmounts.length % 2 !== 0
      ? depositAmounts[mid]
      : Math.round((depositAmounts[mid - 1] + depositAmounts[mid]) / 2);
  }
  
  // Count deposit mentions for consistency estimate
  const depositMentionCount = (text.match(/deposit/gi) || []).length;
  
  // Assess text quality
  const textLength = text.length;
  let textQuality: "good" | "partial" | "poor" = "poor";
  if (textLength > 5000) {
    textQuality = "good";
  } else if (textLength > 1000) {
    textQuality = "partial";
  }
  
  return {
    monthsCoveredEstimate,
    nsfCount,
    overdraftCount,
    negativeBalanceIndicators,
    existingMcaIndicators,
    estimatedMonthlyDeposits,
    depositMentionCount,
    textQuality,
  };
}

export function combineHeuristics(results: HeuristicsResult[]): HeuristicsResult {
  if (results.length === 0) {
    return {
      monthsCoveredEstimate: 0,
      nsfCount: 0,
      overdraftCount: 0,
      negativeBalanceIndicators: 0,
      existingMcaIndicators: [],
      estimatedMonthlyDeposits: null,
      depositMentionCount: 0,
      textQuality: "poor",
    };
  }
  
  // Combine by taking max months, summing counts, merging indicators
  const combined: HeuristicsResult = {
    monthsCoveredEstimate: Math.max(...results.map(r => r.monthsCoveredEstimate)),
    nsfCount: results.reduce((sum, r) => sum + r.nsfCount, 0),
    overdraftCount: results.reduce((sum, r) => sum + r.overdraftCount, 0),
    negativeBalanceIndicators: results.reduce((sum, r) => sum + r.negativeBalanceIndicators, 0),
    existingMcaIndicators: Array.from(new Set(results.flatMap(r => r.existingMcaIndicators))),
    estimatedMonthlyDeposits: null,
    depositMentionCount: results.reduce((sum, r) => sum + r.depositMentionCount, 0),
    textQuality: "poor",
  };
  
  // Average monthly deposits if multiple found
  const deposits = results.map(r => r.estimatedMonthlyDeposits).filter((d): d is number => d !== null);
  if (deposits.length > 0) {
    combined.estimatedMonthlyDeposits = Math.round(deposits.reduce((a, b) => a + b, 0) / deposits.length);
  }
  
  // Best text quality
  if (results.some(r => r.textQuality === "good")) {
    combined.textQuality = "good";
  } else if (results.some(r => r.textQuality === "partial")) {
    combined.textQuality = "partial";
  }
  
  return combined;
}

