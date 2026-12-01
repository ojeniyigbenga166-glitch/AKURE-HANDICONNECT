"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Bell,
  Check,
  CheckCircle2,
  MapPin,
  Phone,
  Zap,
  Star,
  FileText,
  Briefcase,
  Wallet,
  User,
  Clock,
  ArrowRight,
  X,
  Send,
  AlertCircle,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { api, tokenStorage } from "@/lib/api";

interface ArtisanDashboardProps {
  onNavigate?: (screen: string) => void;
}

interface OpenJob {
  id: string;
  title: string;
  district: string;
  districtKey: string;
  budgetMin: number;
  budgetMax: number;
  urgency: string;
  urgencyClass: string;
  postedTime: string;
  quotesReceived: number;
  maxQuotes: number;
  clientName: string;
  description: string;
}

export default function ArtisanDashboard({ onNavigate }: ArtisanDashboardProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [selectedDistrict, setSelectedDistrict] = useState("all");
  const [activeTab, setActiveTab] = useState<"jobs" | "quotes" | "wallet" | "profile">("jobs");
  const [quotingJob, setQuotingJob] = useState<OpenJob | null>(null);
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteEta, setQuoteEta] = useState("Within 45 mins");
  const [quotePitch, setQuotePitch] = useState("I am a verified artisan available to inspect and complete this job with high quality workmanship.");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [completedJob, setCompletedJob] = useState(false);
  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);

  // Dynamic Artisan Identity state
  const [artisanName, setArtisanName] = useState(() => {
    const user = tokenStorage.getUser();
    return user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.phone_number : "";
  });
  const [artisanTradeLocation, setArtisanTradeLocation] = useState(() => {
    const user = tokenStorage.getUser();
    const profile = user?.artisan_profile;
    if (profile) {
      const trade = profile.primary_category_name || "Artisan";
      const dist = profile.district_name || "Akure";
      return `${trade} • ${dist}, Akure`;
    }
    return "Verified Artisan • Akure";
  });
  const [artisanTier, setArtisanTier] = useState(() => {
    const user = tokenStorage.getUser();
    return user?.artisan_profile?.is_verified ? "Gold Pro" : "Verified Pro";
  });
  const [activeAssignedJob, setActiveAssignedJob] = useState<any | null>(null);

  const [districts, setDistricts] = useState([
    { id: "all", label: "All Akure" },
  ]);

  const [openJobs, setOpenJobs] = useState<OpenJob[]>([]);

  // Load backend profile, districts, and open jobs feed
  useEffect(() => {
    // 1. Fetch current artisan account details if authenticated
    if (tokenStorage.getAccessToken()) {
      api.auth.getMe().then((res) => {
        if (res.data) {
          const user = res.data;
          const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.phone_number;
          if (fullName) setArtisanName(fullName);

          const profile = user.artisan_profile;
          if (profile) {
            const trade = profile.primary_category_name || "Artisan";
            const dist = profile.district_name || "Akure";
            setArtisanTradeLocation(`${trade} • ${dist}, Akure`);
            if (profile.is_verified) setArtisanTier("Gold Pro");
            if (profile.is_available !== undefined) {
              setIsOnline(profile.is_available);
            }
          }
        }
      });
    }

    // 2. Fetch live districts for filter bar
    api.catalog.getDistricts().then((res) => {
      if (res.data && res.data.length > 0) {
        setDistricts([
          { id: "all", label: "All Akure" },
          ...res.data.map((d: any) => ({
            id: d.slug || String(d.id),
            label: d.name,
          })),
        ]);
      }
    });

    // 3. Fetch live jobs feed from Django API
    api.jobs.getFeed().then((res) => {
      setIsLoadingJobs(false);
      if (res.data && Array.isArray(res.data)) {
        const liveFeed: OpenJob[] = res.data.map((j: any) => ({
          id: String(j.id),
          title: j.title,
          district: `${j.district_name || "Akure"}, Ondo`,
          districtKey: (j.district_name || "").toLowerCase().replace(/\s+/g, "-"),
          budgetMin: Number(j.budget_min) || 10000,
          budgetMax: Number(j.budget_max) || 20000,
          urgency: j.urgency === "high" ? "Today (Urgent)" : j.urgency === "medium" ? "Within 24 Hours" : "Flexible",
          urgencyClass:
            j.urgency === "high"
              ? "bg-[#FFF0E6] text-[#EA580C] font-extrabold"
              : j.urgency === "medium"
              ? "bg-[#EEF4FE] text-[#2563EB]"
              : "bg-gray-100 text-[#475569]",
          postedTime: "Recently",
          quotesReceived: Number(j.quote_count) || 0,
          maxQuotes: 4,
          clientName: j.client_name || "Akure Client",
          description: j.description || "Client requested service inspection and quote.",
        }));
        setOpenJobs(liveFeed);
      }
    });

    // 4. Fetch active assigned jobs from user's live assignments
    api.jobs.getMyJobs().then((res) => {
      if (res.data && Array.isArray(res.data)) {
        const assigned = res.data.find(
          (j: any) => j.status === "in_progress" || j.status === "assigned"
        );
        if (assigned) {
          setActiveAssignedJob(assigned);
        }
      }
    });
  }, []);

  const filteredJobs = openJobs.filter(
    (job) => selectedDistrict === "all" || job.districtKey === selectedDistrict
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleToggleOnline = async () => {
    const nextStatus = !isOnline;
    setIsOnline(nextStatus);
    showToast(nextStatus ? "Status set to Online — Receiving job leads!" : "Status set to Offline");
    await api.artisans.updateProfile({ is_available: nextStatus });
  };

  const handleSendQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotingJob) return;

    setIsSubmittingQuote(true);
    // If job ID is numeric or valid Django ID, send quote to backend API
    const isLiveJob = !quotingJob.id.startsWith("job-");
    if (isLiveJob) {
      const res = await api.quotes.submitQuote(quotingJob.id, {
        price: quotePrice,
        eta: quoteEta,
        pitch: quotePitch,
      });
      setIsSubmittingQuote(false);
      if (res.error) {
        showToast(`Error: ${res.error}`);
        return;
      }
    } else {
      setIsSubmittingQuote(false);
    }

    showToast(`✓ Quote of ₦${Number(quotePrice).toLocaleString()} submitted to ${quotingJob.clientName}!`);
    setQuotingJob(null);
  };

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#F7F8FC] select-none relative">
      {/* Scrollable Content Container */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1.5 pb-20">
        {/* =========================================================================
            1. TOP HEADER: Artisan Profile, Verified Badge, Online Toggle & Bell
            ========================================================================= */}
        <div className="flex items-start justify-between py-1">
          {/* Artisan Identity Column */}
          <div className="flex items-center gap-2.5">
            <div className="relative w-12 h-12 rounded-full overflow-hidden border border-black/10 shrink-0 bg-gray-100 shadow-2xs">
              <Image
                src="/images/hero-artisan.jpg"
                alt={artisanName || "Artisan Profile"}
                fill
                sizes="48px"
                className="object-cover object-top"
                priority
              />
              <div className="w-3.5 h-3.5 rounded-full bg-[#10B981] border-2 border-white flex items-center justify-center absolute bottom-0 right-0">
                <Check className="w-2 h-2 text-white stroke-[3.5]" />
              </div>
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[14.5px] font-extrabold text-[#06203D] leading-tight">
                  {artisanName}
                </h2>
                <span className="bg-[#FFEBD8] text-[#EA580C] text-[9px] font-extrabold px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                  <span>✦</span> {artisanTier}
                </span>
              </div>
              <p className="text-[10.5px] text-[#64748B] font-medium leading-tight mt-0.5">
                {artisanTradeLocation}
              </p>
            </div>
          </div>

          {/* Action Bell */}
          <button
            type="button"
            className="relative w-8 h-8 rounded-full bg-white border border-[#E5E7EB] shadow-2xs flex items-center justify-center text-[#111827] hover:bg-gray-50 transition-colors cursor-pointer mt-1"
            aria-label="Job Notifications"
          >
            <Bell className="w-4 h-4 stroke-[2]" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#EA580C] ring-1 ring-white" />
          </button>
        </div>

        {/* =========================================================================
            2. AVAILABILITY TOGGLE BAR
            ========================================================================= */}
        <div className="bg-white rounded-2xl p-2.5 border border-[#F0F2F5] shadow-2xs flex items-center justify-between mt-2.5">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isOnline ? "bg-[#10B981] animate-pulse" : "bg-[#94A3B8]"
              }`}
            />
            <div className="flex flex-col">
              <span className="text-[11.5px] font-bold text-[#06203D] leading-tight">
                {isOnline ? "Accepting Jobs in Akure" : "Currently Offline / Busy"}
              </span>
              <span className="text-[9.5px] text-[#64748B] leading-none mt-0.5">
                {isOnline
                  ? "Clients can view and send you direct job dispatches"
                  : "You will not receive new incoming emergency calls"}
              </span>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            onClick={handleToggleOnline}
            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
              isOnline ? "bg-[#10B981]" : "bg-[#CBD5E1]"
            }`}
            aria-label="Toggle Online Status"
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform transform absolute top-0.5 ${
                isOnline ? "translate-x-5.5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>

        {/* =========================================================================
            3. PERFORMANCE & EARNINGS STRIP (3 Metric Cards)
            ========================================================================= */}
        <div className="grid grid-cols-3 gap-2 mt-2.5">
          <div className="bg-white rounded-2xl p-2.5 border border-[#F0F2F5] shadow-2xs flex flex-col items-center text-center">
            <span className="text-[13px] font-extrabold text-[#06203D] leading-tight">
              ₦185,000
            </span>
            <span className="text-[9px] text-[#64748B] font-semibold mt-0.5">
              This Month ₦
            </span>
            <div className="flex items-center gap-0.5 text-[#10B981] text-[8.5px] font-bold mt-1">
              <TrendingUp className="w-2.5 h-2.5" /> +24%
            </div>
          </div>

          <div className="bg-white rounded-2xl p-2.5 border border-[#F0F2F5] shadow-2xs flex flex-col items-center text-center">
            <div className="flex items-center gap-0.5 text-[#EA580C]">
              <Star className="w-3 h-3 fill-[#EA580C]" />
              <span className="text-[13px] font-extrabold text-[#06203D] leading-tight">
                4.9
              </span>
            </div>
            <span className="text-[9px] text-[#64748B] font-semibold mt-0.5">
              120 Reviews
            </span>
            <span className="text-[8.5px] text-[#2563EB] font-bold mt-1">
              Top 2% in Ondo
            </span>
          </div>

          <div className="bg-white rounded-2xl p-2.5 border border-[#F0F2F5] shadow-2xs flex flex-col items-center text-center">
            <span className="text-[13px] font-extrabold text-[#EA580C] leading-tight">
              &lt; 15 Mins
            </span>
            <span className="text-[9px] text-[#64748B] font-semibold mt-0.5">
              Avg Response
            </span>
            <span className="text-[8.5px] text-[#10B981] font-bold mt-1">
              Fast Responder
            </span>
          </div>
        </div>

        {/* =========================================================================
            4. URGENT LOCAL DISPATCH BROADCAST CARD (Rendered dynamically if urgent job exists)
            ========================================================================= */}
        {(() => {
          const urgentJob = openJobs.find((j) => j.urgency === "Today (Urgent)");
          if (!urgentJob) return null;
          return (
            <div className="bg-gradient-to-r from-[#FFF0E6] to-[#FFE7D6] border border-[#FED7AA] rounded-2xl p-3 mt-3 shadow-2xs">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                  <Zap className="w-4 h-4 fill-white" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9.5px] font-extrabold tracking-wider text-[#EA580C] uppercase">
                      ⚡ Urgent Dispatch
                    </span>
                    <span className="text-[9px] font-semibold text-[#64748B]">
                      {urgentJob.postedTime}
                    </span>
                  </div>
                  <h4 className="text-[12.5px] font-extrabold text-[#06203D] leading-tight mt-0.5 truncate">
                    {urgentJob.title}
                  </h4>
                  <p className="text-[10px] text-[#64748B] leading-tight mt-0.5">
                    {urgentJob.district} • Budget:{" "}
                    <span className="font-bold text-[#06203D]">
                      ₦{urgentJob.budgetMin.toLocaleString()} – ₦{urgentJob.budgetMax.toLocaleString()}
                    </span>
                  </p>

                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuotePrice(String(urgentJob.budgetMin));
                        setQuotingJob(urgentJob);
                      }}
                      className="bg-[#EA580C] hover:bg-[#C2410C] text-white text-[10.5px] font-bold px-3 py-1.5 rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Submit Fast Quote</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => showToast("Urgent job dismissed")}
                      className="text-[#64748B] hover:text-[#06203D] text-[10.5px] font-semibold px-2 py-1.5 cursor-pointer"
                    >
                      Pass
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* =========================================================================
            5. ACTIVE ASSIGNED JOBS (UNLOCKED MUTUAL CONTACTS)
            ========================================================================= */}
        {activeAssignedJob && (
          <div className="mt-3.5">
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <h3 className="text-[13.5px] font-extrabold text-[#06203D] tracking-tight">
                Active Job (Assigned)
              </h3>
              <span className="bg-[#E6F9F0] text-[#10B981] text-[9.5px] font-bold px-2 py-0.5 rounded-full">
                In Progress
              </span>
            </div>

            <div className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex flex-col gap-2">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-[13px] font-bold text-[#06203D]">
                    {activeAssignedJob.title}
                  </h4>
                  <div className="flex items-center gap-1 text-[10px] text-[#64748B] mt-0.5">
                    <MapPin className="w-3 h-3 text-[#EA580C]" />
                    <span>
                      {activeAssignedJob.district_name || "Akure"} • Client:{" "}
                      {activeAssignedJob.client_name || activeAssignedJob.client_phone || "Akure Client"}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[12.5px] font-extrabold text-[#06203D]">
                    ₦{Number(activeAssignedJob.agreed_price || activeAssignedJob.budget_max || 15000).toLocaleString()}
                  </span>
                  <span className="block text-[8.5px] text-[#10B981] font-bold">
                    Agreed Price
                  </span>
                </div>
              </div>

              {/* Mutual Contact Action Buttons (Unlocked) */}
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    const phone = activeAssignedJob.client_phone || "";
                    if (phone) {
                      showToast(`Calling client (${phone})...`);
                      window.open(`tel:${phone}`);
                    } else {
                      showToast("Client phone not available yet.");
                    }
                  }}
                  className="bg-[#EEF4FE] hover:bg-[#E0ECFF] text-[#2563EB] text-[11px] font-bold py-1.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Phone className="w-3 h-3 text-[#2563EB] stroke-[2.5]" />
                  <span>Call Client</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const phone = activeAssignedJob.client_phone || "";
                    const cleanPhone = phone.replace(/^0/, "234");
                    if (cleanPhone) {
                      showToast(`Opening WhatsApp with client...`);
                      window.open(`https://wa.me/${cleanPhone}`, "_blank");
                    } else {
                      showToast("Client WhatsApp not available yet.");
                    }
                  }}
                  className="bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold py-1.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                >
                  <svg className="w-3 h-3 fill-current text-white shrink-0" viewBox="0 0 24 24">
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.196 8.196 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08 0 1.23.89 2.42 1.02 2.59.13.17 1.76 2.69 4.26 3.77.6.26 1.06.41 1.42.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.18-.48-.3" />
                  </svg>
                  <span>WhatsApp</span>
                </button>
              </div>

              {/* Complete Job Button */}
              <button
                type="button"
                onClick={() => {
                  setCompletedJob(true);
                  showToast("Job marked as Completed! Payout sent to wallet pending client review.");
                }}
                disabled={completedJob}
                className={`w-full py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  completedJob
                    ? "bg-gray-100 text-[#10B981] border border-[#10B981]/30 cursor-default"
                    : "bg-[#0A192F] hover:bg-[#132B4C] text-white shadow-2xs"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{completedJob ? "Completed & Paid" : "Mark Job as Completed"}</span>
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            6. NEARBY OPEN JOBS FEED (Akure Hyperlocal)
            ========================================================================= */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <div className="flex items-center gap-1.5">
              <h3 className="text-[13.5px] font-extrabold text-[#06203D] tracking-tight">
                Nearby Open Jobs
              </h3>
              <span className="bg-[#E0ECFF] text-[#2563EB] text-[9.5px] font-extrabold px-2 py-0.5 rounded-full">
                {isLoadingJobs ? "Loading..." : `${filteredJobs.length} Available`}
              </span>
            </div>
            <span className="text-[10px] text-[#64748B] font-medium truncate max-w-[150px]">
              {artisanTradeLocation || "All Trades"}
            </span>
          </div>

          {/* District Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {districts.map((d) => {
              const isSelected = selectedDistrict === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDistrict(d.id)}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#0A192F] text-white shadow-2xs"
                      : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          {/* Job Cards */}
          <div className="flex flex-col gap-2.5 mt-2">
            {isLoadingJobs ? (
              <div className="py-8 text-center flex flex-col items-center justify-center gap-2">
                <div className="w-6 h-6 border-2 border-[#EA580C] border-t-transparent rounded-full animate-spin" />
                <span className="text-[11px] font-semibold text-[#64748B]">Fetching live job leads in Akure...</span>
              </div>
            ) : filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex flex-col gap-2 hover:border-[#E2E8F0] transition-all"
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="flex-1 min-w-0 pr-1">
                      <span className={`inline-block text-[9px] font-extrabold px-2 py-0.5 rounded-md mb-1 ${job.urgencyClass}`}>
                        {job.urgency}
                      </span>
                      <h4 className="text-[13px] font-extrabold text-[#06203D] leading-tight truncate">
                        {job.title}
                      </h4>
                      <p className="text-[10px] text-[#64748B] font-medium leading-snug mt-0.5 line-clamp-2">
                        {job.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-[#64748B] pt-1 border-t border-[#F8FAFC]">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#EA580C] shrink-0" />
                      <span className="truncate">{job.district}</span>
                    </div>
                    <span>Posted {job.postedTime}</span>
                  </div>

                  <div className="flex items-center justify-between bg-[#F8FAFC] rounded-xl px-2.5 py-1.5 mt-0.5">
                    <div>
                      <span className="text-[9px] text-[#64748B] block leading-none">Client Budget:</span>
                      <span className="text-[12px] font-extrabold text-[#06203D]">
                        ₦{job.budgetMin.toLocaleString()} – ₦{job.budgetMax.toLocaleString()}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setQuotePrice(String(job.budgetMin));
                        setQuotingJob(job);
                      }}
                      className="bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <span>Send Quote</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 px-4 bg-white rounded-2xl border border-[#F0F2F5] shadow-2xs flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#F1F5F9] text-[#64748B] flex items-center justify-center mb-2">
                  <MapPin className="w-5 h-5 text-[#94A3B8]" />
                </div>
                <h4 className="text-[12.5px] font-bold text-[#06203D]">No open jobs in this district</h4>
                <p className="text-[10px] text-[#64748B] mt-0.5 max-w-[240px]">
                  New job requests posted by clients in Akure will appear here instantly.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          7. QUICK BID MODAL / SHEET
          ========================================================================= */}
      {quotingJob && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-end justify-center z-40 animate-fade-in">
          <div className="w-full bg-white rounded-t-[28px] p-4 shadow-2xl border-t border-[#E5E7EB] flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] pb-2">
              <div>
                <span className="text-[9.5px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Submit Binding Quote
                </span>
                <h3 className="text-[13.5px] font-extrabold text-[#06203D] truncate max-w-[250px]">
                  {quotingJob.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuotingJob(null)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] hover:text-[#06203D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendQuote} className="flex flex-col gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-[#374151] block mb-0.5">
                  Your Offer Price (₦ NGN)
                </label>
                <input
                  type="number"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  placeholder="e.g. 15000"
                  className="w-full h-[40px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[13px] font-bold text-[#06203D] outline-none focus:border-[#EA580C]"
                  required
                />
                <span className="text-[9.5px] text-[#64748B] mt-0.5 block">
                  Client budget: ₦{quotingJob.budgetMin.toLocaleString()} – ₦{quotingJob.budgetMax.toLocaleString()}
                </span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#374151] block mb-0.5">
                  Estimated Arrival Time
                </label>
                <input
                  type="text"
                  value={quoteEta}
                  onChange={(e) => setQuoteEta(e.target.value)}
                  placeholder="e.g. Within 45 mins"
                  className="w-full h-[40px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12px] font-medium text-[#06203D] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#374151] block mb-0.5">
                  Execution Pitch / Note to Client
                </label>
                <textarea
                  rows={2}
                  value={quotePitch}
                  onChange={(e) => setQuotePitch(e.target.value)}
                  className="w-full p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11px] text-[#06203D] outline-none focus:border-[#EA580C] resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingQuote}
                className="w-full h-[42px] bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[12.5px] font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1"
              >
                {isSubmittingQuote ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Submitting Quote...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Quote to {quotingJob.clientName}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Toast Notification */}
      {toastMessage && (
        <div className="absolute top-3 left-4 right-4 bg-[#06203D] text-white py-2 px-3 rounded-xl text-[11px] font-semibold text-center shadow-lg z-50 animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* =========================================================================
          8. FIXED ARTISAN BOTTOM NAVIGATION BAR (Mobile Only)
          ========================================================================= */}
      <div className="md:hidden w-full bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] py-1.5 px-6 flex items-center justify-between shrink-0 z-20">
        <button
          type="button"
          onClick={() => setActiveTab("jobs")}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "jobs" ? "text-[#EA580C]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <Briefcase className="w-4 h-4 stroke-[2.2]" />
          <span className={`text-[9.5px] ${activeTab === "jobs" ? "font-bold" : "font-medium"}`}>
            Jobs Feed
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("quotes");
            if (onNavigate) onNavigate("artisan-quotes");
          }}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "quotes" ? "text-[#EA580C]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <div className="relative">
            <FileText className="w-4 h-4 stroke-[2]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] absolute -top-0.5 -right-0.5" />
          </div>
          <span className={`text-[9.5px] ${activeTab === "quotes" ? "font-bold" : "font-medium"}`}>
            My Quotes
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("wallet");
            if (onNavigate) onNavigate("artisan-wallet");
          }}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "wallet" ? "text-[#EA580C]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <Wallet className="w-4 h-4 stroke-[2]" />
          <span className={`text-[9.5px] ${activeTab === "wallet" ? "font-bold" : "font-medium"}`}>
            Wallet
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("profile");
            if (onNavigate) onNavigate("artisan-kyc");
          }}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "profile" ? "text-[#EA580C]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <User className="w-4 h-4 stroke-[2]" />
          <span className={`text-[9.5px] ${activeTab === "profile" ? "font-bold" : "font-medium"}`}>
            KYC Profile
          </span>
        </button>
      </div>
    </div>
  );
}
