"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  XCircle,
  AlertCircle,
  FileText,
  Briefcase,
  Wallet,
  User,
  ChevronRight,
  TrendingUp,
  Edit3,
  Trash2,
  Check,
  Loader2,
} from "lucide-react";
import { api, tokenStorage } from "@/lib/api";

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
  const [activeTab, setActiveTab] = useState<"jobs" | "quotes" | "wallet" | "profile">("quotes");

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
              let statusClass = "bg-[#FFF0E6] text-[#EA580C] border-[#FED7AA]";

              if (isJobCompleted) {
                mappedStatus = "completed";
                statusLabel = "Completed & Paid";
                statusClass = "bg-[#EEF4FE] text-[#2563EB] border-[#BFDBFE]";
              } else if (q.status === "accepted") {
                mappedStatus = "accepted";
                statusLabel = j.status === "in_progress" ? "In Progress" : "Accepted & Assigned";
                statusClass = "bg-[#E6F9F0] text-[#10B981] border-[#10B981]/20";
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
                pitch: q.pitch || "Professional repair and parts guarantee included.",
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
    showToast(`Quote for "${title}" has been withdrawn.`);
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
    showToast(`✓ Bid updated to ₦${numericPrice.toLocaleString()}!`);
  };

  const filteredQuotes = quotesList.filter((q) => {
    const matchesFilter = filterStatus === "all" || q.status === filterStatus;
    const matchesSearch =
      q.taskTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.district.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const totalValue = quotesList.reduce((acc, curr) => acc + curr.offerPrice, 0);
  const acceptedCount = quotesList.filter((q) => q.status === "accepted").length;
  const pendingCount = quotesList.filter((q) => q.status === "pending").length;
  const acceptanceRate = quotesList.length > 0 ? Math.round((acceptedCount / quotesList.length) * 100) : 0;

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#F7F8FC] select-none relative">
      {/* Scrollable Main Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1.5 pb-20">
        {/* =========================================================================
            1. TOP APP BAR: Back Arrow, Centered Title, Profile Thumbnail
            ========================================================================= */}
        <div className="flex items-center justify-between py-1 relative">
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
              else if (onNavigate) onNavigate("artisan-dashboard");
            }}
            className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-[#06203D] transition-colors cursor-pointer"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          <div className="flex flex-col items-center">
            <h1 className="text-[16px] font-extrabold text-[#06203D] tracking-tight">
              My Quotes
            </h1>
            <span className="text-[9.5px] font-semibold text-[#64748B]">
              Artisan Bid Tracker • Akure
            </span>
          </div>

          <div className="w-7 h-7 rounded-full overflow-hidden border border-black/10 relative shrink-0 shadow-2xs">
            <Image
              src="/images/hero-artisan.jpg"
              alt="Artisan Profile"
              fill
              sizes="28px"
              className="object-cover object-top"
            />
          </div>
        </div>

        {/* =========================================================================
            2. SUMMARY METRICS STRIP: Total Quoted | Acceptance Rate | Pending
            ========================================================================= */}
        <div className="bg-gradient-to-br from-[#0A192F] to-[#1E2E48] text-white rounded-2xl p-3.5 mt-2.5 shadow-md flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] text-white/70 font-semibold uppercase tracking-wider">
              Total Quoted Value
            </span>
            <span className="text-[18px] font-extrabold text-white leading-tight mt-0.5">
              ₦{totalValue.toLocaleString()}
            </span>
            <span className="text-[9.5px] text-[#34D399] font-bold flex items-center gap-0.5 mt-1">
              <TrendingUp className="w-2.5 h-2.5" /> {acceptanceRate}% Acceptance Rate
            </span>
          </div>

          <div className="w-[1px] h-10 bg-white/15" />

          <div className="flex flex-col items-center">
            <span className="text-[18px] font-extrabold text-[#34D399]">
              {acceptedCount}
            </span>
            <span className="text-[9.5px] text-white/80 font-medium">
              Accepted Jobs
            </span>
          </div>

          <div className="w-[1px] h-10 bg-white/15" />

          <div className="flex flex-col items-center">
            <span className="text-[18px] font-extrabold text-[#FF8617]">
              {pendingCount}
            </span>
            <span className="text-[9.5px] text-white/80 font-medium">
              Pending Bids
            </span>
          </div>
        </div>

        {/* =========================================================================
            3. SEARCH BAR & FILTER TABS
            ========================================================================= */}
        <div className="relative w-full mt-3">
          <div className="w-full h-[40px] bg-white border border-[#E2E8F0] rounded-2xl flex items-center px-3.5 gap-2 shadow-2xs focus-within:border-[#EA580C] focus-within:ring-1 focus-within:ring-[#EA580C] transition-all">
            <Search className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quotes by job title or client..."
              className="w-full bg-transparent text-[11.5px] font-medium text-[#06203D] placeholder-[#94A3B8] outline-none truncate"
            />
          </div>
        </div>

        {/* Filter Tabs Row */}
        <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setFilterStatus("all")}
            className={`px-3 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition-all cursor-pointer ${
              filterStatus === "all"
                ? "bg-[#0A192F] text-white shadow-2xs"
                : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
            }`}
          >
            All Quotes ({quotesList.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("accepted")}
            className={`px-3 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition-all cursor-pointer ${
              filterStatus === "accepted"
                ? "bg-[#10B981] text-white shadow-2xs"
                : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
            }`}
          >
            Accepted ({acceptedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("pending")}
            className={`px-3 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition-all cursor-pointer ${
              filterStatus === "pending"
                ? "bg-[#EA580C] text-white shadow-2xs"
                : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("completed")}
            className={`px-3 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition-all cursor-pointer ${
              filterStatus === "completed"
                ? "bg-[#2563EB] text-white shadow-2xs"
                : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
            }`}
          >
            Completed
          </button>
        </div>

        {/* =========================================================================
            4. QUOTES LIST CARDS
            ========================================================================= */}
        <div className="flex flex-col gap-2.5 mt-2">
          {loadError && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-3 flex items-center justify-between gap-2 text-[11px] text-red-700 font-semibold">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={loadQuotes}
                className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          {filteredQuotes.map((quote) => (
            <div
              key={quote.id}
              className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex flex-col gap-2 hover:border-[#E2E8F0] transition-all"
            >
              {/* Header: Title + Status Badge */}
              <div className="flex items-start justify-between gap-1">
                <div className="flex-1 min-w-0 pr-1">
                  <span
                    className={`inline-block text-[9px] font-extrabold px-2 py-0.5 rounded-md mb-1 border ${quote.statusClass}`}
                  >
                    {quote.statusLabel}
                  </span>
                  <h3 className="text-[13px] font-extrabold text-[#06203D] leading-tight truncate">
                    {quote.taskTitle}
                  </h3>
                  <div className="flex items-center gap-1 text-[10px] text-[#64748B] mt-0.5">
                    <MapPin className="w-3 h-3 text-[#EA580C] shrink-0" />
                    <span className="truncate">{quote.district}</span>
                    <span>• {quote.clientName}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[13.5px] font-extrabold text-[#06203D] block">
                    ₦{quote.offerPrice.toLocaleString()}
                  </span>
                  <span className="text-[8.5px] text-[#64748B] block">
                    Your Bid
                  </span>
                </div>
              </div>

              {/* Pitch snippet */}
              <div className="bg-[#F8FAFC] rounded-xl p-2 text-[10.5px] text-[#475569] font-normal leading-relaxed border border-[#F1F5F9]">
                <p className="line-clamp-2 italic">“{quote.pitch}”</p>
                <div className="flex items-center justify-between text-[9px] text-[#94A3B8] mt-1 pt-1 border-t border-gray-100">
                  <span className="flex items-center gap-0.5">
                    <Clock className="w-2.5 h-2.5" /> ETA: {quote.arrivalTime}
                  </span>
                  <span>Submitted {quote.submittedTime}</span>
                </div>
              </div>

              {/* Conditional Actions based on Status */}
              {quote.status === "accepted" && (
                <div className="flex flex-col gap-1.5 pt-1 border-t border-[#F1F5F9]">
                  <div className="flex items-center justify-between text-[9.5px]">
                    <span className="text-[#10B981] font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Mutual Contact Unlocked
                    </span>
                    <span className="text-[#64748B] font-medium">
                      Agreed: ₦{quote.offerPrice.toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (!quote.clientPhone) {
                          showToast("Client phone is unavailable; use Messages to contact the client.");
                          return;
                        }
                        window.open(`tel:${quote.clientPhone}`);
                      }}
                      className="bg-[#EEF4FE] hover:bg-[#E0ECFF] text-[#2563EB] text-[11px] font-bold py-1.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Phone className="w-3 h-3 text-[#2563EB] stroke-[2.5]" />
                      <span>Call Client</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!quote.clientPhone) {
                          showToast("Client phone is unavailable; use Messages to contact the client.");
                          return;
                        }
                        const wa = quote.clientPhone.replace(/\D/g, "").replace(/^0/, "234");
                        window.open(`https://wa.me/${wa}`, "_blank");
                      }}
                      className="bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold py-1.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                    >
                      {/* WhatsApp Icon */}
                      <svg className="w-3 h-3 fill-current text-white shrink-0" viewBox="0 0 24 24">
                        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.196 8.196 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08 0 1.23.89 2.42 1.02 2.59.13.17 1.76 2.69 4.26 3.77.6.26 1.06.41 1.42.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.18-.48-.3" />
                      </svg>
                      <span>WhatsApp</span>
                    </button>
                  </div>
                </div>
              )}

              {quote.status === "pending" && (
                <div className="flex items-center justify-between pt-1 border-t border-[#F1F5F9]">
                  <span className="text-[9.5px] text-[#64748B]">
                    Client Budget: {quote.clientBudget}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(quote)}
                      className="text-[#2563EB] hover:underline text-[10px] font-bold flex items-center gap-0.5 cursor-pointer px-1 py-0.5"
                    >
                      <Edit3 className="w-2.5 h-2.5" />
                      <span>Edit Bid</span>
                    </button>
                    <span className="text-gray-300">•</span>
                    <button
                      type="button"
                      onClick={() => handleWithdraw(quote.id, quote.taskTitle)}
                      className="text-[#DC2626] hover:underline text-[10px] font-bold flex items-center gap-0.5 cursor-pointer px-1 py-0.5"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                      <span>Withdraw</span>
                    </button>
                  </div>
                </div>
              )}

              {quote.status === "completed" && (
                <div className="flex items-center justify-between pt-1 border-t border-[#F1F5F9] text-[10px]">
                  <div className="flex items-center gap-1 text-[#10B981] font-bold">
                    <Check className="w-3 h-3 stroke-[3]" />
                    <span>Payout credited to wallet</span>
                  </div>
                  <span className="font-semibold text-[#06203D]">
                    ₦{quote.offerPrice.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          ))}

          {isLoading ? (
            <div className="py-12 text-center flex flex-col items-center justify-center gap-2">
              <div className="w-6 h-6 border-2 border-[#EA580C] border-t-transparent rounded-full animate-spin" />
              <span className="text-[11.5px] font-semibold text-[#64748B]">Loading your submitted quotes...</span>
            </div>
          ) : filteredQuotes.length === 0 ? (
            <div className="text-center py-10 px-4 bg-white rounded-2xl border border-[#F0F2F5] shadow-2xs flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-[#FFF0E6] text-[#EA580C] flex items-center justify-center mb-2">
                <FileText className="w-5 h-5 text-[#EA580C]" />
              </div>
              <h4 className="text-[13px] font-bold text-[#06203D]">No quotes found</h4>
              <p className="text-[10.5px] text-[#64748B] mt-0.5 max-w-[240px]">
                You haven&apos;t submitted any quotes for this filter. Check nearby open jobs on your dashboard to send bids.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Interactive Toast Notification */}
      {toastMessage && (
        <div className="absolute top-3 left-4 right-4 bg-[#06203D] text-white py-2 px-3 rounded-xl text-[11px] font-semibold text-center shadow-lg z-50 animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* Edit Pending Quote Modal */}
      {editingQuote && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center z-40 p-3">
          <div className="w-full max-w-md bg-white rounded-2xl p-4 shadow-2xl border border-[#E5E7EB] space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <div>
                <span className="text-[10px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Update Bid
                </span>
                <h3 className="text-[14px] font-extrabold text-[#06203D] truncate">
                  {editingQuote.taskTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingQuote(null)}
                className="p-1 rounded-full text-[#64748B] hover:text-[#06203D] cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] font-bold text-[#374151] block mb-1">
                    Price (₦)
                  </label>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12px] font-bold text-[#06203D]"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10.5px] font-bold text-[#374151] block mb-1">
                    Arrival ETA
                  </label>
                  <input
                    type="text"
                    value={editEta}
                    onChange={(e) => setEditEta(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12px] text-[#06203D]"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-[10.5px] font-bold text-[#374151] block mb-1">
                  Diagnostic Pitch
                </label>
                <textarea
                  rows={3}
                  value={editPitch}
                  onChange={(e) => setEditPitch(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12px] text-[#06203D]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="w-full h-10 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[12px] font-bold cursor-pointer"
              >
                {isSavingEdit ? "Updating Bid..." : "Save Updated Bid"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          5. FIXED ARTISAN BOTTOM NAVIGATION BAR
          ========================================================================= */}
      <div className="w-full bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] py-1.5 px-6 flex items-center justify-between shrink-0 z-20">
        <button
          type="button"
          onClick={() => {
            setActiveTab("jobs");
            if (onNavigate) onNavigate("artisan-dashboard");
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <Briefcase className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">Jobs Feed</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("quotes")}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#EA580C]"
        >
          <div className="relative">
            <FileText className="w-4 h-4 stroke-[2.2] text-[#EA580C]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] absolute -top-0.5 -right-0.5" />
          </div>
          <span className="text-[9.5px] font-extrabold text-[#EA580C]">
            My Quotes
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (onNavigate) onNavigate("artisan-wallet");
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <Wallet className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">Wallet</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (onNavigate) onNavigate("artisan-kyc");
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <User className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">KYC Profile</span>
        </button>
      </div>
    </div>
  );
}
