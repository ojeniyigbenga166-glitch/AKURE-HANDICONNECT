"use client";

import React, { useEffect, useState } from "react";
import { api, tokenStorage } from "@/lib/api";
import {
  ArrowLeft,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  MapPin,
  Phone,
  Search,
  Trash2,
  TrendingUp,
  User,
  Wallet,
  XCircle,
} from "lucide-react";

interface MyQuotesPageProps {
  onBack?: () => void;
  onNavigate?: (screen: string) => void;
}

interface QuoteItem {
  id: string;
  jobId: string;
  taskTitle: string;
  clientName: string;
  district: string;
  status: "accepted" | "pending" | "completed" | "declined" | "withdrawn";
  statusLabel: string;
  statusClass: string;
  offerPrice: number;
  clientBudget: string;
  arrivalTime: string;
  pitch: string;
  submittedTime: string;
  clientPhone?: string;
}

export default function MyQuotesPage({ onBack, onNavigate }: MyQuotesPageProps) {
  const [filterStatus, setFilterStatus] = useState<"all" | "accepted" | "pending" | "completed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [quotesList, setQuotesList] = useState<QuoteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editingQuote, setEditingQuote] = useState<QuoteItem | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editEta, setEditEta] = useState("");
  const [editPitch, setEditPitch] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const loadQuotes = () => {
    if (!tokenStorage.getAccessToken()) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    const meId = tokenStorage.getUser()?.id;
    api.jobs.getMyJobs("artisan").then((res) => {
      setIsLoading(false);
      if (res.error) {
        setLoadError(res.error);
        setQuotesList([]);
        return;
      }
      if (res.data && Array.isArray(res.data)) {
        const backendQuotes: QuoteItem[] = [];
        res.data.forEach((j: any) => {
          if (Array.isArray(j.quotes)) {
            j.quotes.forEach((q: any) => {
              if (meId && q.artisan && String(q.artisan) !== String(meId)) {
                return;
              }
              const isJobCompleted = j.status === "completed" && q.status === "accepted";
              let mappedStatus: QuoteItem["status"] = "pending";
              let statusLabel = "Pending Client Review";
              let statusClass = "bg-[#FFF4E8] text-[#EA580C] border-[#FED7AA]";

              if (isJobCompleted) {
                mappedStatus = "completed";
                statusLabel = "Completed & Paid";
                statusClass = "bg-[#EEF4FE] text-[#2563EB] border-[#BFDBFE]";
              } else if (q.status === "accepted") {
                mappedStatus = "accepted";
                statusLabel = j.status === "in_progress" ? "In Progress" : "Accepted & Assigned";
                statusClass = "bg-[#E6F9F0] text-[#15803D] border-[#10B981]/25";
              } else if (q.status === "rejected") {
                mappedStatus = "declined";
                statusLabel = "Declined";
                statusClass = "bg-gray-100 text-[#64748B] border-gray-200";
              } else if (q.status === "withdrawn") {
                mappedStatus = "withdrawn";
                statusLabel = "Withdrawn";
                statusClass = "bg-gray-100 text-[#64748B] border-gray-200";
              }

              backendQuotes.push({
                id: String(q.id),
                jobId: String(j.id),
                taskTitle: j.title || "Akure Service Request",
                clientName: j.client_name || "Client",
                district: `${j.district_name || "Akure"}, Ondo`,
                status: mappedStatus,
                statusLabel,
                statusClass,
                offerPrice: Number(q.price) || 15000,
                clientBudget: `₦${Number(j.budget_min || 10000).toLocaleString()} – ₦${Number(j.budget_max || 20000).toLocaleString()}`,
                arrivalTime: q.eta || "Today",
                pitch: q.pitch || "Professional repair and workmanship guarantee.",
                submittedTime: q.created_at
                  ? new Date(q.created_at).toLocaleDateString()
                  : "Recently",
                clientPhone: j.client_phone || "",
              });
            });
          }
        });
        setQuotesList(backendQuotes);
      } else {
        setQuotesList([]);
      }
    });
  };

  useEffect(() => {
    loadQuotes();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleWithdraw = async (quoteId: string, title: string) => {
    if (!quoteId.startsWith("q-")) {
      const res = await api.quotes.withdrawQuote(quoteId);
      if (res.error) {
        showToast(`Withdrawal failed: ${res.error}`);
        return;
      }
    }
    setQuotesList((prev) =>
      prev.map((q) =>
        q.id === quoteId
          ? {
              ...q,
              status: "withdrawn",
              statusLabel: "Withdrawn",
              statusClass: "bg-gray-100 text-[#64748B] border-gray-200",
            }
          : q
      )
    );
    showToast(`Quote for "${title}" withdrawn.`);
  };

  const handleOpenEdit = (quote: QuoteItem) => {
    setEditingQuote(quote);
    setEditPrice(String(quote.offerPrice));
    setEditEta(quote.arrivalTime);
    setEditPitch(quote.pitch);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuote) return;
    const numericPrice = Number(editPrice);
    if (!numericPrice || numericPrice <= 0) {
      showToast("Please enter a valid bid price.");
      return;
    }
    setIsSavingEdit(true);
    const res = await api.quotes.submitQuote(editingQuote.jobId, {
      price: numericPrice,
      eta: editEta.trim() || "Within 45 mins",
      pitch: editPitch.trim(),
    });
    setIsSavingEdit(false);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setQuotesList((prev) =>
      prev.map((q) =>
        q.id === editingQuote.id
          ? {
              ...q,
              offerPrice: numericPrice,
              arrivalTime: editEta.trim() || q.arrivalTime,
              pitch: editPitch.trim() || q.pitch,
            }
          : q
      )
    );
    setEditingQuote(null);
    showToast(`Bid updated to ₦${numericPrice.toLocaleString()}.`);
  };

  const filteredQuotes = quotesList.filter((q) => {
    const matchesFilter = filterStatus === "all" || q.status === filterStatus;
    const term = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !term ||
      q.taskTitle.toLowerCase().includes(term) ||
      q.clientName.toLowerCase().includes(term) ||
      q.district.toLowerCase().includes(term);
    return matchesFilter && matchesSearch;
  });

  const totalValue = quotesList.reduce((acc, curr) => acc + curr.offerPrice, 0);
  const acceptedCount = quotesList.filter((q) => q.status === "accepted" || q.status === "completed").length;
  const pendingCount = quotesList.filter((q) => q.status === "pending").length;
  const acceptanceRate = quotesList.length > 0 ? Math.round((acceptedCount / quotesList.length) * 100) : 0;

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] relative min-h-full">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (onBack) onBack();
                else onNavigate?.("artisan-dashboard");
              }}
              className="w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] hover:bg-gray-50 flex items-center justify-center text-[#0A192F] cursor-pointer shrink-0"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A192F] tracking-tight">
                My Submitted Quotes
              </h1>
              <p className="text-[12.5px] text-[#64748B]">
                Track bids, edit pending offers, and contact hired clients
              </p>
            </div>
          </div>
        </header>

        {/* Summary Metrics */}
        <section className="bg-[#0A192F] text-white rounded-2xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border border-[#1E2E48]">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
              Total Quoted Value
            </span>
            <div className="text-2xl font-extrabold mt-1 tabular-nums">
              ₦{totalValue.toLocaleString()}
            </div>
            <span className="text-[12px] text-[#34D399] font-semibold inline-flex items-center gap-1 mt-1">
              <TrendingUp className="w-3.5 h-3.5" /> {acceptanceRate}% acceptance rate
            </span>
          </div>
          <div className="sm:border-x sm:border-white/10 sm:px-6">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
              Accepted &amp; Completed
            </span>
            <div className="text-2xl font-extrabold text-[#34D399] mt-1 tabular-nums">
              {acceptedCount}
            </div>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
              Pending Client Review
            </span>
            <div className="text-2xl font-extrabold text-[#FF8617] mt-1 tabular-nums">
              {pendingCount}
            </div>
          </div>
        </section>

        {/* Search & Filter Tabs */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quotes by job title, client, or Akure district..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#E2E8F0] text-[13px] text-[#0A192F] placeholder-[#94A3B8] outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: "all", label: `All Quotes (${quotesList.length})` },
              { id: "accepted", label: "Accepted" },
              { id: "pending", label: `Pending (${pendingCount})` },
              { id: "completed", label: "Completed" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  filterStatus === tab.id
                    ? "bg-[#0A192F] text-white"
                    : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loadError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between text-[12.5px] text-red-700 font-semibold">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadQuotes}
              className="px-3 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Quotes Grid */}
        {isLoading ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-[#E2E8F0] text-[13px] text-[#64748B]">
            Loading your submitted quotes...
          </div>
        ) : filteredQuotes.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-[#E2E8F0] space-y-2">
            <FileText className="w-8 h-8 text-[#EA580C] mx-auto" />
            <h4 className="text-[15px] font-bold text-[#0A192F]">No quotes found</h4>
            <p className="text-[12.5px] text-[#64748B]">
              Check nearby buyer requests on your Artisan Dashboard to submit new bids.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredQuotes.map((quote) => (
              <article
                key={quote.id}
                className="bg-white rounded-2xl p-4 border border-[#E2E8F0] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-md border mb-1.5 ${quote.statusClass}`}
                      >
                        {quote.statusLabel}
                      </span>
                      <h3 className="text-[15px] font-extrabold text-[#0A192F] truncate">
                        {quote.taskTitle}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[12px] text-[#64748B] mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                        <span className="truncate">{quote.district} · {quote.clientName}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[17px] font-black text-[#0A192F] tabular-nums">
                        ₦{quote.offerPrice.toLocaleString()}
                      </div>
                      <span className="text-[11px] text-[#64748B]">Your Bid</span>
                    </div>
                  </div>

                  <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0] text-[12.5px] text-[#475569] space-y-1.5">
                    <p className="line-clamp-2">&ldquo;{quote.pitch}&rdquo;</p>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1 border-t border-gray-200">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> ETA: {quote.arrivalTime}
                      </span>
                      <span>Submitted {quote.submittedTime}</span>
                    </div>
                  </div>
                </div>

                {quote.status === "accepted" && (
                  <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#15803D] font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mutual Contact Unlocked
                      </span>
                      <span className="text-[#64748B]">
                        Agreed: ₦{quote.offerPrice.toLocaleString()}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!quote.clientPhone) {
                            showToast("Client phone unavailable; message them in your inbox.");
                            return;
                          }
                          window.open(`tel:${quote.clientPhone}`);
                        }}
                        className="h-9 rounded-lg bg-[#EEF4FE] hover:bg-[#E0ECFF] text-[#2563EB] text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call Client</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!quote.clientPhone) {
                            showToast("Client phone unavailable; message them in your inbox.");
                            return;
                          }
                          const wa = quote.clientPhone.replace(/\D/g, "").replace(/^0/, "234");
                          window.open(`https://wa.me/${wa}`, "_blank");
                        }}
                        className="h-9 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>
                )}

                {quote.status === "pending" && (
                  <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] text-[12px]">
                    <span className="text-[#64748B]">Budget: {quote.clientBudget}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(quote)}
                        className="text-[#2563EB] hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Bid</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWithdraw(quote.id, quote.taskTitle)}
                        className="text-red-600 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Withdraw</span>
                      </button>
                    </div>
                  </div>
                )}

                {quote.status === "completed" && (
                  <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] text-[12px]">
                    <span className="inline-flex items-center gap-1 text-[#15803D] font-bold">
                      <Check className="w-3.5 h-3.5" /> Payout credited to wallet
                    </span>
                    <span className="font-bold text-[#0A192F] tabular-nums">
                      ₦{quote.offerPrice.toLocaleString()}
                    </span>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      {toastMessage && (
        <div className="fixed bottom-16 md:bottom-5 right-5 bg-[#0A192F] text-white py-2.5 px-4 rounded-xl text-[12.5px] font-medium shadow-lg z-50">
          {toastMessage}
        </div>
      )}

      {editingQuote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-5 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Update Bid
                </span>
                <h3 className="text-[15px] font-extrabold text-[#0A192F] truncate">
                  {editingQuote.taskTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingQuote(null)}
                className="p-1 rounded-full text-[#64748B] hover:text-[#0A192F] cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                    Price (₦)
                  </label>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] font-bold text-[#0A192F]"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                    Arrival ETA
                  </label>
                  <input
                    type="text"
                    value={editEta}
                    onChange={(e) => setEditEta(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] text-[#0A192F]"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                  Diagnostic Pitch
                </label>
                <textarea
                  rows={3}
                  value={editPitch}
                  onChange={(e) => setEditPitch(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] text-[#0A192F]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="w-full h-10 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer"
              >
                {isSavingEdit ? "Updating Bid..." : "Save Updated Bid"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] py-2 px-5 flex items-center justify-between z-20">
        <button
          type="button"
          onClick={() => onNavigate?.("artisan-dashboard")}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <Briefcase className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Jobs Feed</span>
        </button>
        <button
          type="button"
          className="flex flex-col items-center gap-0.5 text-[#EA580C] cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span className="text-[10.5px] font-bold">My Quotes</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.("artisan-wallet")}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <Wallet className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Wallet</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.("artisan-kyc")}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <User className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">KYC Profile</span>
        </button>
      </div>
    </div>
  );
}
