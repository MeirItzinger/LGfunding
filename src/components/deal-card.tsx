"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge, DecisionBadge, GradeBadge } from "@/components/status-badge";
import { formatDate, truncate } from "@/lib/utils";
import { Mail, Paperclip, Clock } from "lucide-react";

interface DealCardProps {
  deal: {
    id: string;
    status: "NEW" | "PROCESSING" | "READY" | "ERROR";
    fromEmail: string;
    subject: string;
    receivedAt: string | Date;
    decision: string | null;
    grade: string | null;
    _count?: {
      attachments: number;
    };
  };
}

export function DealCard({ deal }: DealCardProps) {
  return (
    <Link href={`/deals/${deal.id}`}>
      <Card className="hover:bg-accent/50 transition-colors cursor-pointer border-zinc-800 bg-zinc-900/50">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <StatusBadge status={deal.status} />
                {deal.decision && (
                  <DecisionBadge decision={deal.decision as "APPROVE" | "DECLINE" | "REVIEW"} />
                )}
                {deal.grade && (
                  <GradeBadge grade={deal.grade as "A" | "B" | "C" | "D" | "F"} />
                )}
              </div>
              
              <h3 className="font-medium text-zinc-100 truncate">
                {truncate(deal.subject, 60)}
              </h3>
              
              <div className="flex items-center gap-4 mt-2 text-sm text-zinc-400">
                <span className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {truncate(deal.fromEmail, 30)}
                </span>
                {deal._count?.attachments !== undefined && deal._count.attachments > 0 && (
                  <span className="flex items-center gap-1">
                    <Paperclip className="h-3.5 w-3.5" />
                    {deal._count.attachments} PDF{deal._count.attachments !== 1 ? "s" : ""}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDate(deal.receivedAt)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

