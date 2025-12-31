"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge, DecisionBadge, GradeBadge, ConfidenceBadge } from "@/components/status-badge";
import { formatDate, formatCurrency } from "@/lib/utils";
import {
  ArrowLeft,
  RefreshCw,
  Mail,
  Calendar,
  FileText,
  AlertTriangle,
  CheckCircle,
  Download,
  ExternalLink,
  Loader2,
} from "lucide-react";

interface Attachment {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string | null;
}

interface Deal {
  id: string;
  status: "NEW" | "PROCESSING" | "READY" | "ERROR";
  fromEmail: string;
  recipientEmail: string;
  subject: string;
  bodyText: string;
  receivedAt: string;
  lastProcessedAt: string | null;
  errorMessage: string | null;
  underwritingJson: {
    heuristics?: Record<string, unknown>;
    aiAnalysis?: {
      merchantName?: string;
      monthsCovered?: number;
      estimatedAvgMonthlyDeposits?: number;
      depositConsistencyScore?: number;
      nsfCountEstimated?: number;
      overdraftCountEstimated?: number;
      negativeDaysEstimated?: number;
      existingMcaIndicators?: string[];
      redFlags: string[];
      strengths: string[];
      riskGrade: string;
      decision: string;
      recommendedMaxFundingAmount: number;
      recommendedHoldbackPct: number;
      rationaleBullets: string[];
      confidence: string;
      missingData: string[];
    };
  } | null;
  underwritingMemo: string | null;
  grade: string | null;
  decision: string | null;
  recommendedAmount: number | null;
  recommendedHoldbackPct: number | null;
  confidence: string | null;
  flags: string[] | null;
  attachments: Attachment[];
}

export default function DealDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [rerunning, setRerunning] = useState(false);
  const [activeTab, setActiveTab] = useState<"pdf" | "analysis">("analysis");

  const fetchDeal = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/deals/${id}`);
      if (!res.ok) throw new Error("Deal not found");
      const data: Deal = await res.json();
      setDeal(data);
    } catch (error) {
      console.error("Failed to fetch deal:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDeal();
  }, [fetchDeal]);

  const handleRerun = async () => {
    try {
      setRerunning(true);
      const res = await fetch(`/api/deals/${id}/rerun`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        await fetchDeal();
      } else {
        alert(data.error || "Failed to re-run analysis");
      }
    } catch (error) {
      console.error("Rerun error:", error);
      alert("Failed to re-run analysis");
    } finally {
      setRerunning(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-bold text-zinc-300 mb-4">Deal not found</h2>
          <Button onClick={() => router.push("/deals")} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />Back to Deals
          </Button>
        </div>
      </div>
    );
  }

  const analysis = deal.underwritingJson?.aiAnalysis;
  const pdfAttachment = deal.attachments[0];
  const pdfUrl = pdfAttachment ? `/api/deals/${deal.id}/attachment/${pdfAttachment.id}/pdf` : null;

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      {/* Header */}
      <header className="border-b border-zinc-800/50 bg-[#0a0a0f]/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/deals">
                <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-white hover:bg-zinc-800">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <StatusBadge status={deal.status} />
                  {deal.decision && <DecisionBadge decision={deal.decision as "APPROVE" | "DECLINE" | "REVIEW"} />}
                  {deal.grade && <GradeBadge grade={deal.grade as "A" | "B" | "C" | "D" | "F"} />}
                  {deal.confidence && <ConfidenceBadge confidence={deal.confidence as "HIGH" | "MEDIUM" | "LOW"} />}
                </div>
                <h1 className="text-lg font-semibold text-white">{deal.subject}</h1>
              </div>
            </div>
            <Button
              onClick={handleRerun}
              disabled={rerunning || deal.status === "PROCESSING"}
              className="bg-violet-600 hover:bg-violet-500"
            >
              {rerunning ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
              Re-run
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-6">
        {/* Meta info */}
        <div className="flex items-center gap-4 text-sm text-zinc-400 mb-6 flex-wrap">
          <span className="flex items-center gap-1"><Mail className="h-4 w-4" />{deal.fromEmail}</span>
          <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />{formatDate(deal.receivedAt)}</span>
        </div>

        {/* Error */}
        {deal.status === "ERROR" && deal.errorMessage && (
          <div className="mb-6 p-4 bg-red-950/30 border border-red-900/50 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
              <div>
                <h3 className="font-medium text-red-300">Processing Error</h3>
                <p className="text-sm text-red-400/80 mt-1">{deal.errorMessage}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab Buttons */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={activeTab === "analysis" ? "default" : "outline"}
            onClick={() => setActiveTab("analysis")}
            className={activeTab === "analysis" ? "bg-violet-600" : "border-zinc-700"}
          >
            AI Analysis
          </Button>
          <Button
            variant={activeTab === "pdf" ? "default" : "outline"}
            onClick={() => setActiveTab("pdf")}
            className={activeTab === "pdf" ? "bg-violet-600" : "border-zinc-700"}
          >
            PDF Document
          </Button>
        </div>

        {/* Tab Content */}
        {activeTab === "analysis" && (
          <div className="space-y-6">
            {/* Summary Cards */}
            {deal.status === "READY" && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="border-zinc-800 bg-zinc-900/50">
                  <CardContent className="p-4 text-center">
                    <p className="text-xs text-zinc-500 uppercase mb-1">Grade</p>
                    <span className="text-3xl font-bold text-white">{deal.grade || "—"}</span>
                  </CardContent>
                </Card>
                <Card className="border-zinc-800 bg-zinc-900/50">
                  <CardContent className="p-4 text-center">
                    <p className="text-xs text-zinc-500 uppercase mb-1">Decision</p>
                    <span className={`text-xl font-bold ${
                      deal.decision === "APPROVE" ? "text-emerald-400" :
                      deal.decision === "DECLINE" ? "text-red-400" : "text-amber-400"
                    }`}>{deal.decision || "—"}</span>
                  </CardContent>
                </Card>
                <Card className="border-zinc-800 bg-zinc-900/50">
                  <CardContent className="p-4 text-center">
                    <p className="text-xs text-zinc-500 uppercase mb-1">Amount</p>
                    <span className="text-xl font-bold text-white">
                      {deal.recommendedAmount ? formatCurrency(deal.recommendedAmount) : "—"}
                    </span>
                  </CardContent>
                </Card>
                <Card className="border-zinc-800 bg-zinc-900/50">
                  <CardContent className="p-4 text-center">
                    <p className="text-xs text-zinc-500 uppercase mb-1">Holdback</p>
                    <span className="text-xl font-bold text-white">
                      {deal.recommendedHoldbackPct !== null ? `${deal.recommendedHoldbackPct}%` : "—"}
                    </span>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* AI Analysis Details */}
            {analysis && (
              <Card className="border-zinc-800 bg-zinc-900/50">
                <CardHeader className="border-b border-zinc-800">
                  <CardTitle className="text-base text-white">AI Underwriting Analysis</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  {/* Key Metrics */}
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-3">Key Metrics</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                      {analysis.merchantName && (
                        <div className="bg-zinc-800/30 rounded p-3">
                          <span className="text-zinc-500">Merchant</span>
                          <p className="text-zinc-200 font-medium">{analysis.merchantName}</p>
                        </div>
                      )}
                      <div className="bg-zinc-800/30 rounded p-3">
                        <span className="text-zinc-500">Months Covered</span>
                        <p className="text-zinc-200 font-medium">{analysis.monthsCovered ?? "Unknown"}</p>
                      </div>
                      <div className="bg-zinc-800/30 rounded p-3">
                        <span className="text-zinc-500">Avg Monthly Deposits</span>
                        <p className="text-zinc-200 font-medium">
                          {analysis.estimatedAvgMonthlyDeposits ? formatCurrency(analysis.estimatedAvgMonthlyDeposits) : "Unknown"}
                        </p>
                      </div>
                      <div className="bg-zinc-800/30 rounded p-3">
                        <span className="text-zinc-500">NSF Count</span>
                        <p className={`font-medium ${(analysis.nsfCountEstimated ?? 0) > 3 ? "text-red-400" : "text-zinc-200"}`}>
                          {analysis.nsfCountEstimated ?? "Unknown"}
                        </p>
                      </div>
                      <div className="bg-zinc-800/30 rounded p-3">
                        <span className="text-zinc-500">Negative Days</span>
                        <p className={`font-medium ${(analysis.negativeDaysEstimated ?? 0) > 5 ? "text-amber-400" : "text-zinc-200"}`}>
                          {analysis.negativeDaysEstimated ?? "Unknown"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Existing MCA */}
                  {analysis.existingMcaIndicators && analysis.existingMcaIndicators.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-amber-500 uppercase mb-2">⚠ Existing MCA/Stacking</h4>
                      <div className="flex flex-wrap gap-2">
                        {analysis.existingMcaIndicators.map((ind, i) => (
                          <Badge key={i} variant="outline" className="border-amber-800 text-amber-400 text-xs">{ind}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Red Flags */}
                  {analysis.redFlags && analysis.redFlags.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-red-500 uppercase mb-2 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> Red Flags
                      </h4>
                      <ul className="space-y-1">
                        {analysis.redFlags.map((flag, i) => (
                          <li key={i} className="text-sm text-red-400 flex items-start gap-2">
                            <span className="text-red-600">•</span>{flag}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Strengths */}
                  {analysis.strengths && analysis.strengths.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-emerald-500 uppercase mb-2 flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" /> Strengths
                      </h4>
                      <ul className="space-y-1">
                        {analysis.strengths.map((s, i) => (
                          <li key={i} className="text-sm text-emerald-400 flex items-start gap-2">
                            <span className="text-emerald-600">•</span>{s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Rationale */}
                  {analysis.rationaleBullets && analysis.rationaleBullets.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-violet-400 uppercase mb-2">Analysis Rationale</h4>
                      <ul className="space-y-2">
                        {analysis.rationaleBullets.map((b, i) => (
                          <li key={i} className="text-sm text-zinc-300 flex items-start gap-2">
                            <span className="text-violet-500 font-bold">{i + 1}.</span>{b}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Missing Data */}
                  {analysis.missingData && analysis.missingData.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-2">Missing Data</h4>
                      <ul className="space-y-1">
                        {analysis.missingData.map((m, i) => (
                          <li key={i} className="text-sm text-zinc-500">— {m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Underwriting Memo */}
            {deal.underwritingMemo && (
              <Card className="border-zinc-800 bg-zinc-900/50">
                <CardHeader className="border-b border-zinc-800">
                  <CardTitle className="text-base text-white">Underwriting Memo</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <pre className="text-sm text-zinc-300 whitespace-pre-wrap font-mono leading-relaxed">
                    {deal.underwritingMemo}
                  </pre>
                </CardContent>
              </Card>
            )}

            {/* Email Body */}
            <Card className="border-zinc-800 bg-zinc-900/50">
              <CardHeader className="border-b border-zinc-800">
                <CardTitle className="text-base text-white">Original Email</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <pre className="text-sm text-zinc-400 whitespace-pre-wrap font-mono">{deal.bodyText}</pre>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "pdf" && pdfUrl && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Button variant="outline" className="border-zinc-700" onClick={() => window.open(pdfUrl, "_blank")}>
                <ExternalLink className="h-4 w-4 mr-2" />Open in New Tab
              </Button>
              <Button variant="outline" className="border-zinc-700" asChild>
                <a href={pdfUrl} download={pdfAttachment?.filename}>
                  <Download className="h-4 w-4 mr-2" />Download
                </a>
              </Button>
            </div>
            <div className="bg-zinc-900 rounded-lg border border-zinc-800 overflow-hidden">
              <iframe
                src={`${pdfUrl}#toolbar=1`}
                className="w-full h-[700px] border-0"
                title={pdfAttachment?.filename || "PDF Document"}
              />
            </div>
          </div>
        )}

        {activeTab === "pdf" && !pdfUrl && (
          <div className="text-center py-12 text-zinc-500">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No PDF attachments</p>
          </div>
        )}
      </main>
    </div>
  );
}
