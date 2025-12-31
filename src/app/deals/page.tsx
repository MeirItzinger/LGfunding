"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DealCard } from "@/components/deal-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, RefreshCw, Sparkles } from "lucide-react";

interface Deal {
  id: string;
  status: "NEW" | "PROCESSING" | "READY" | "ERROR";
  fromEmail: string;
  subject: string;
  receivedAt: string;
  decision: string | null;
  grade: string | null;
  _count: {
    attachments: number;
  };
}

interface DealsResponse {
  deals: Deal[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export default function DealsPage() {
  const router = useRouter();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [simulating, setSimulating] = useState(false);

  const fetchDeals = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      
      const res = await fetch(`/api/deals?${params.toString()}`);
      const data: DealsResponse = await res.json();
      setDeals(data.deals || []);
    } catch (error) {
      console.error("Failed to fetch deals:", error);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  const handleSimulate = async () => {
    try {
      setSimulating(true);
      const res = await fetch("/api/deals/simulate", { method: "POST" });
      const data = await res.json();
      
      if (data.success && data.dealId) {
        router.push(`/deals/${data.dealId}`);
      } else {
        alert(data.error || "Failed to create simulated deal");
        fetchDeals();
      }
    } catch (error) {
      console.error("Simulation error:", error);
      alert("Failed to create simulated deal");
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">LG Funding AI</h1>
                <p className="text-xs text-zinc-400">MCA Underwriting Platform</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchDeals}
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button
                size="sm"
                onClick={handleSimulate}
                disabled={simulating}
                className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500"
              >
                <Plus className="h-4 w-4 mr-2" />
                {simulating ? "Creating..." : "Simulate Inbound"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search by email or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-zinc-900 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
            />
          </div>
        </div>

        {/* Deals List */}
        <div className="space-y-3">
          {loading ? (
            <>
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-24 bg-zinc-800/50" />
              ))}
            </>
          ) : deals.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="h-8 w-8 text-zinc-500" />
              </div>
              <h3 className="text-lg font-medium text-zinc-300 mb-2">No deals yet</h3>
              <p className="text-zinc-500 mb-4">
                Send an email to your Mailgun inbound address or click &quot;Simulate Inbound&quot; to get started.
              </p>
              <Button
                onClick={handleSimulate}
                disabled={simulating}
                className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Demo Deal
              </Button>
            </div>
          ) : (
            deals.map((deal) => <DealCard key={deal.id} deal={deal} />)
          )}
        </div>
      </main>
    </div>
  );
}

