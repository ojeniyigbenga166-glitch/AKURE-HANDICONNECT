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
  MessageCircle,
  Tag,
  Save,
  ShieldCheck,
} from "lucide-react";
import { api, tokenStorage } from "@/lib/api";

interface ArtisanDashboardProps {
  onNavigate?: (screen: string, payload?: any) => void;
  initialTab?: "requests" | "messages" | "profile";
  initialConversationId?: string | null;
}

interface OpenJob {
  id: string;
  clientId: number | string;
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
  isDirectRequest: boolean;
}

interface DMConversation {
  id: string;
  otherPartyId: string | number | null;
  otherPartyName: string;
  otherPartyPhone: string;
  jobId: number | string | null;
  jobTitle: string | null;
  lastMessage: string;
  unreadCount: number;
}

interface DMMessage {
  id: string;
  senderId: number | string;
  senderName: string;
  isMine: boolean;
  text: string;
  messageType: "text" | "offer";
  offerPrice: number | null;
  offerEta: string;
  offerStatus: "none" | "pending" | "accepted" | "declined";
  offerJob: number | string | null;
  createdAt: string;
}

export default function ArtisanDashboard({
  onNavigate,
  initialTab,
  initialConversationId,
}: ArtisanDashboardProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [selectedDistrict, setSelectedDistrict] = useState("all");
  const [workspaceTab, setWorkspaceTab] = useState<"requests" | "messages" | "profile">(
    initialTab || "requests"
  );
  const [activeTab, setActiveTab] = useState<"jobs" | "quotes" | "wallet" | "profile">("jobs");

  useEffect(() => {
    if (initialTab) {
      setWorkspaceTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (initialConversationId && conversations.length > 0) {
      const match = conversations.find((c) => c.id === String(initialConversationId));
      if (match) {
        setWorkspaceTab("messages");
        handleOpenConversation(match);
      }
    }
  }, [initialConversationId, conversations.length]);
  const [quotingJob, setQuotingJob] = useState<OpenJob | null>(null);
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteEta, setQuoteEta] = useState("Within 45 mins");
  const [quotePitch, setQuotePitch] = useState("I am a verified artisan available to inspect and complete this job with high quality workmanship.");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [completedJob, setCompletedJob] = useState(false);
  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [passedJobIds, setPassedJobIds] = useState<string[]>([]);

  // Live metrics & wallet state
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [ratingValue, setRatingValue] = useState<number>(0);
  const [reviewsCount, setReviewsCount] = useState<number>(0);
  const [currentUserId, setCurrentUserId] = useState<number | string | null>(
    () => tokenStorage.getUser()?.id ?? null
  );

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
  const [districtOptions, setDistrictOptions] = useState<{ id: number; name: string }[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<{ id: number; name: string }[]>([]);

  const [openJobs, setOpenJobs] = useState<OpenJob[]>([]);

  // DM Inbox & Custom Offer state
  const [conversations, setConversations] = useState<DMConversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<DMConversation | null>(null);
  const [messages, setMessages] = useState<DMMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messageInput, setMessageInput] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Custom Offer Composer Modal inside DM
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState("");
  const [offerEta, setOfferEta] = useState("Within 2 hours");
  const [offerScope, setOfferScope] = useState("");
  const [offerJobId, setOfferJobId] = useState<string | number | null>(null);
  const [isSendingOffer, setIsSendingOffer] = useState(false);

  // Editable Artisan Profile state
  const [profileForm, setProfileForm] = useState({
    business_name: "",
    primary_category: "",
    district: "",
    starting_price: "5000",
    years_of_experience: "2",
    working_hours: "Mon–Sat, 8:00 AM – 6:00 PM",
    services_offered: "",
    bio: "",
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const loadConversations = async (selectId?: string) => {
    const res = await api.messaging.getConversations("artisan");
    if (res.data && Array.isArray(res.data)) {
      const mapped: DMConversation[] = res.data.map((c: any) => ({
        id: String(c.id),
        otherPartyId: c.client ?? c.other_party?.id ?? null,
        otherPartyName: c.client_name || c.other_party?.full_name || "Akure Client",
        otherPartyPhone: c.other_party?.phone_number || "",
        jobId: c.job ?? null,
        jobTitle: c.job_title || null,
        lastMessage:
          (typeof c.last_message === "string" ? c.last_message : c.last_message?.text) ||
          "Start chatting with buyer...",
        unreadCount: Number(c.unread_count) || 0,
      }));
      setConversations(mapped);
      if (selectId) {
        const found = mapped.find((m) => m.id === selectId);
        if (found) {
          handleOpenConversation(found);
          return;
        }
      }
      if (!activeConversation && mapped.length > 0 && !selectId) {
        handleOpenConversation(mapped[0]);
      }
    }
  };

  const handleOpenConversation = async (conv: DMConversation) => {
    setActiveConversation(conv);
    setOfferJobId(conv.jobId ?? null);
    setIsLoadingMessages(true);
    const res = await api.messaging.getMessages(conv.id);
    setIsLoadingMessages(false);
    if (res.data && Array.isArray(res.data)) {
      const meId = tokenStorage.getUser()?.id ?? currentUserId;
      setMessages(
        res.data.map((m: any) => ({
          id: String(m.id),
          senderId: m.sender,
          senderName: m.sender_name || conv.otherPartyName,
          isMine: String(m.sender) === String(meId),
          text: m.text || "",
          messageType: m.message_type === "offer" ? "offer" : "text",
          offerPrice: m.offer_price !== null && m.offer_price !== undefined ? Number(m.offer_price) : null,
          offerEta: m.offer_eta || "",
          offerStatus: m.offer_status || "none",
          offerJob: m.offer_job ?? null,
          createdAt: m.created_at
            ? new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "",
        }))
      );
    } else {
      setMessages([]);
    }
  };

  const handleMessageBuyer = async (job: OpenJob) => {
    if (!job.clientId) {
      showToast("Client chat unavailable for this job.");
      return;
    }
    const res = await api.messaging.startConversation(job.clientId, job.id, "client");
    if (res.data?.id) {
      setWorkspaceTab("messages");
      setOfferJobId(job.id);
      await loadConversations(String(res.data.id));
    } else {
      showToast(res.error || "Unable to open DM with buyer.");
    }
  };

  const handleSendTextMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !messageInput.trim()) return;
    setIsSendingMessage(true);
    const text = messageInput.trim();
    setMessageInput("");
    const res = await api.messaging.sendMessage(activeConversation.id, text);
    setIsSendingMessage(false);
    if (res.data) {
      await handleOpenConversation(activeConversation);
    } else {
      showToast(res.error || "Failed to send message.");
    }
  };

  const handleSendCustomOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !offerPrice || !offerScope.trim()) return;
    setIsSendingOffer(true);
    const res = await api.messaging.sendMessage(activeConversation.id, offerScope.trim(), {
      offer_price: Number(offerPrice),
      offer_eta: offerEta.trim() || "Within 2 hours",
      ...(offerJobId ? { job_id: offerJobId } : {}),
    });
    setIsSendingOffer(false);
    if (res.data) {
      setShowOfferModal(false);
      setOfferPrice("");
      setOfferScope("");
      showToast("Custom Offer sent in buyer DM!");
      await handleOpenConversation(activeConversation);
    } else {
      showToast(res.error || "Failed to send custom offer.");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    const payload = {
      business_name: profileForm.business_name.trim(),
      primary_category: profileForm.primary_category ? Number(profileForm.primary_category) : null,
      district: profileForm.district ? Number(profileForm.district) : null,
      starting_price: Number(profileForm.starting_price) || 0,
      years_of_experience: Number(profileForm.years_of_experience) || 1,
      working_hours: profileForm.working_hours.trim() || "Mon–Sat, 8:00 AM – 6:00 PM",
      services_offered: profileForm.services_offered.trim(),
      bio: profileForm.bio.trim(),
    };
    const res = await api.artisans.updateProfile(payload);
    setIsSavingProfile(false);
    if (res.data) {
      tokenStorage.setUser(res.data);
      const prof = res.data.artisan_profile;
      if (prof) {
        setArtisanTradeLocation(`${prof.primary_category_name || "Artisan"} • ${prof.district_name || "Akure"}, Akure`);
      }
      showToast("Artisan profile updated! Clients can now see your updated services.");
    } else {
      showToast(res.error || "Could not update profile.");
    }
  };

  // Load backend profile, districts, categories, wallet, DMs, and open jobs feed
  useEffect(() => {
    // 1. Fetch current artisan account details if authenticated
    if (tokenStorage.getAccessToken()) {
      api.auth.getMe().then((res) => {
        if (res.data) {
          const user = res.data;
          setCurrentUserId(user.id);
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
            setRatingValue(Number(profile.rating) || 0);
            setReviewsCount(Number(profile.reviews_count) || 0);
            setProfileForm({
              business_name: profile.business_name || fullName || "",
              primary_category: profile.primary_category ? String(profile.primary_category) : "",
              district: profile.district ? String(profile.district) : "",
              starting_price: String(Number(profile.starting_price) || 5000),
              years_of_experience: String(profile.years_of_experience || 2),
              working_hours: profile.working_hours || "Mon–Sat, 8:00 AM – 6:00 PM",
              services_offered: profile.services_offered || "",
              bio: profile.bio || "",
            });
          }
        }
      });

      api.wallet.getSummary().then((res) => {
        if (res.data && res.data.available_balance !== undefined) {
          setWalletBalance(Number(res.data.available_balance) || 0);
        }
      });

      loadConversations();
    }

    // 2. Fetch live districts and categories for filter bar & profile editor
    api.catalog.getDistricts().then((res) => {
      if (res.data && res.data.length > 0) {
        setDistrictOptions(res.data);
        setDistricts([
          { id: "all", label: "All Akure" },
          ...res.data.map((d: any) => ({
            id: d.slug || String(d.id),
            label: d.name,
          })),
        ]);
      }
    });

    api.catalog.getCategories().then((res) => {
      if (res.data && Array.isArray(res.data)) {
        setCategoryOptions(res.data);
      }
    });

    // 3. Fetch live Buyer Requests & open jobs feed from Django API
    api.jobs.getFeed().then((res) => {
      setIsLoadingJobs(false);
      if (res.data && Array.isArray(res.data)) {
        const currentArtisanId = tokenStorage.getUser()?.id;
        const liveFeed: OpenJob[] = res.data.map((j: any) => ({
          id: String(j.id),
          clientId: j.client ?? "",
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
          isDirectRequest:
            j.target_artisan !== null &&
            j.target_artisan !== undefined &&
            String(j.target_artisan) === String(currentArtisanId),
        }));
        setOpenJobs(liveFeed);
      }
    });

    // 4. Fetch active assigned jobs from user's live artisan assignments
    api.jobs.getMyJobs("artisan").then((res) => {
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
    (job) =>
      !passedJobIds.includes(job.id) &&
      (selectedDistrict === "all" || job.districtKey === selectedDistrict)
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
    <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#F8FAFC] select-none relative">
      {/* Scrollable Content Container */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-0 sm:px-2 pt-2 pb-20 md:pb-8">
        {/* =========================================================================
            1. ARTISAN PRO HEADER & VIEW SWITCHER (Matches Desktop Web Hierarchy)
            ========================================================================= */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Artisan Pro Identity + Online Status */}
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="relative w-14 h-14 rounded-full overflow-hidden border border-[#E2E8F0] shrink-0 bg-gray-100 shadow-2xs">
              <Image
                src="/images/hero-artisan.jpg"
                alt={artisanName || "Artisan Profile"}
                fill
                sizes="56px"
                className="object-cover object-top"
                priority
              />
              <div className="w-4 h-4 rounded-full bg-[#16A34A] border-2 border-white flex items-center justify-center absolute bottom-0 right-0">
                <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#0A192F] text-white text-[10px] font-bold uppercase tracking-wider">
                  Artisan Pro Workspace
                </span>
                <span className="bg-[#FFF0E6] text-[#EA580C] text-[10.5px] font-extrabold px-2 py-0.5 rounded-md flex items-center gap-1">
                  <span>✦</span> {artisanTier}
                </span>
              </div>
              <h2 className="text-[18px] sm:text-[20px] font-extrabold text-[#0A192F] leading-tight">
                {profileForm.business_name || artisanName || "Verified Artisan"}
              </h2>
              <p className="text-[12.5px] text-[#64748B] font-medium">
                {artisanTradeLocation}
              </p>
            </div>
          </div>

          {/* Right: Availability Toggle + Sub-page Quick Links */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleOnline}
              className={`px-3.5 py-2 rounded-xl border text-[12px] font-bold flex items-center gap-2 transition-all cursor-pointer ${
                isOnline
                  ? "bg-[#E6F9F0] border-[#16A34A]/30 text-[#15803D]"
                  : "bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]"
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isOnline ? "bg-[#16A34A] animate-pulse" : "bg-[#94A3B8]"
                }`}
              />
              <span>{isOnline ? "Online • Accepting Requests" : "Offline / Busy"}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.("artisan-quotes")}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-gray-100 text-[#0A192F] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>My Quotes</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.("artisan-wallet")}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-gray-100 text-[#0A192F] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Wallet</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.("artisan-kyc")}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-gray-100 text-[#0A192F] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>KYC</span>
            </button>
          </div>
        </div>

        {/* =========================================================================
            2. LIVE ARTISAN METRICS STRIP
            ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
          <button
            type="button"
            onClick={() => onNavigate?.("artisan-wallet")}
            className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-2xs text-left hover:border-[#EA580C]/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] text-[#64748B] font-semibold uppercase tracking-wider">
                Available Wallet
              </span>
              <span className="text-[11px] font-bold text-[#16A34A] flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> View Payouts
              </span>
            </div>
            <div className="text-[22px] font-extrabold text-[#0A192F] mt-1 tabular-nums">
              ₦{walletBalance.toLocaleString()}
            </div>
          </button>

          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] text-[#64748B] font-semibold uppercase tracking-wider">
                Client Rating
              </span>
              <span className="text-[11px] font-bold text-[#2563EB]">
                {reviewsCount} Reviews
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <Star className="w-5 h-5 text-[#EA580C] fill-[#EA580C]" />
              <span className="text-[22px] font-extrabold text-[#0A192F] tabular-nums">
                {ratingValue > 0 ? ratingValue.toFixed(1) : "New"}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] text-[#64748B] font-semibold uppercase tracking-wider">
                Buyer Requests
              </span>
              <span className="text-[11px] font-bold text-[#16A34A]">
                {filteredJobs.length} Open Leads
              </span>
            </div>
            <div className="text-[22px] font-extrabold text-[#EA580C] mt-1 tabular-nums">
              {filteredJobs.filter((j) => j.isDirectRequest).length} Direct
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. ARTISAN WORKSPACE NAVIGATION TABS (Buyer Requests | Buyer DMs | My Profile)
            ========================================================================= */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#E2E8F0] p-1 rounded-xl shadow-2xs w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setWorkspaceTab("requests")}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-[12.5px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                workspaceTab === "requests"
                  ? "bg-[#0A192F] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0A192F] hover:bg-[#F8FAFC]"
              }`}
            >
              <Briefcase className="w-4 h-4 shrink-0" />
              <span>Buyer Requests</span>
              {filteredJobs.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#EA580C] text-white font-extrabold tabular-nums">
                  {filteredJobs.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setWorkspaceTab("messages");
                loadConversations();
              }}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-[12.5px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                workspaceTab === "messages"
                  ? "bg-[#0A192F] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0A192F] hover:bg-[#F8FAFC]"
              }`}
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Buyer DMs &amp; Offers</span>
              {conversations.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#2563EB] text-white font-extrabold tabular-nums">
                  {conversations.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceTab("profile")}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-[12.5px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                workspaceTab === "profile"
                  ? "bg-[#0A192F] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0A192F] hover:bg-[#F8FAFC]"
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span>My Artisan Profile</span>
            </button>
          </div>

          <span className="text-[12px] text-[#64748B] font-medium hidden sm:inline">
            Clients find you from your Public Profile and send Buyer Requests here.
          </span>
        </div>

        {/* =========================================================================
            TAB 1: BUYER REQUESTS FEED & ACTIVE WORK
            ========================================================================= */}
        {workspaceTab === "requests" && (
          <>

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

              {/* Ongoing Job Status & DM Shortcut */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#15803D] bg-[#E6F9F0] px-3 py-1.5 rounded-xl">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Active Booking • Client releases payment on completion</span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    if (activeAssignedJob.client) {
                      const res = await api.messaging.startConversation(
                        activeAssignedJob.client,
                        activeAssignedJob.id,
                        "client"
                      );
                      if (res.data?.id) {
                        setWorkspaceTab("messages");
                        await loadConversations(String(res.data.id));
                      }
                    }
                  }}
                  className="bg-[#0A192F] hover:bg-[#132B4C] text-white text-[11.5px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Message Client</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            6. BUYER REQUESTS & NEARBY OPEN JOBS FEED (Akure Hyperlocal)
            ========================================================================= */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <div className="flex items-center gap-1.5">
              <h3 className="text-[13.5px] font-extrabold text-[#06203D] tracking-tight">
                Buyer Requests &amp; Open Leads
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

          {/* Buyer Request Cards (2-column responsive web grid) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 mt-3">
            {isLoadingJobs ? (
              <div className="lg:col-span-2 py-12 text-center flex flex-col items-center justify-center gap-2 bg-white rounded-2xl border border-[#E2E8F0]">
                <div className="w-7 h-7 border-2 border-[#EA580C] border-t-transparent rounded-full animate-spin" />
                <span className="text-[12.5px] font-semibold text-[#64748B]">Fetching live Buyer Requests in Akure...</span>
              </div>
            ) : filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className={`bg-white rounded-2xl p-4 border shadow-2xs flex flex-col justify-between gap-3 transition-all ${
                    job.isDirectRequest
                      ? "border-[#EA580C]/60 ring-1 ring-[#EA580C]/20"
                      : "border-[#E2E8F0] hover:border-[#0A192F]/30"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {job.isDirectRequest && (
                        <span className="inline-block text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#0A192F] text-white">
                          ★ Direct Request for You
                        </span>
                      )}
                      <span className={`inline-block text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full ${job.urgencyClass}`}>
                        {job.urgency}
                      </span>
                    </div>
                    <h4 className="text-[15px] font-extrabold text-[#0A192F] leading-snug">
                      {job.title}
                    </h4>
                    <p className="text-[12.5px] text-[#475569] leading-relaxed line-clamp-2">
                      {job.description}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[#F1F5F9]">
                    <div className="flex items-center justify-between text-[12px] text-[#64748B]">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                        <span className="truncate">{job.district}</span>
                        <span>•</span>
                        <span className="font-bold text-[#0A192F]">{job.clientName}</span>
                      </div>
                      <span>{job.postedTime}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] rounded-xl px-3 py-2.5">
                      <div>
                        <span className="text-[10px] text-[#64748B] block leading-none">Buyer Budget:</span>
                        <span className="text-[14px] font-extrabold text-[#0A192F] tabular-nums">
                          ₦{job.budgetMin.toLocaleString()} – ₦{job.budgetMax.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPassedJobIds((prev) => [...prev, job.id]);
                            showToast("Request dismissed from your feed.");
                          }}
                          className="border border-[#E2E8F0] hover:bg-gray-100 text-[#64748B] text-[12px] font-bold px-2.5 py-2 rounded-xl transition-colors cursor-pointer"
                        >
                          Pass
                        </button>

                        <button
                          type="button"
                          onClick={() => handleMessageBuyer(job)}
                          className="bg-[#0A192F] hover:bg-[#132B4C] text-white text-[12px] font-bold px-3 py-2 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Message Buyer</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setQuotePrice(String(job.budgetMin));
                            setQuotingJob(job);
                          }}
                          className="bg-[#EA580C] hover:bg-[#C2410C] text-white text-[12px] font-bold px-3.5 py-2 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Send Quote</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="lg:col-span-2 text-center py-10 px-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs flex flex-col items-center">
                <div className="w-11 h-11 rounded-full bg-[#F1F5F9] text-[#64748B] flex items-center justify-center mb-2">
                  <MapPin className="w-5 h-5 text-[#94A3B8]" />
                </div>
                <h4 className="text-[14px] font-bold text-[#0A192F]">No Buyer Requests in this district yet</h4>
                <p className="text-[12px] text-[#64748B] mt-1 max-w-sm">
                  Make sure your trade category and services are filled in under My Artisan Profile so clients can request your services.
                </p>
              </div>
            )}
          </div>
        </div>
        </>
        )}

        {/* =========================================================================
            TAB 2: BUYER DMS & FIVERR-STYLE CUSTOM OFFERS
            ========================================================================= */}
        {workspaceTab === "messages" && (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-3 min-h-[460px]">
            {/* Left Conversation List */}
            <div className="md:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-[#F1F5F9]">
                <h3 className="text-[13px] font-extrabold text-[#0A192F]">Buyer DMs</h3>
                <span className="text-[10px] font-bold text-[#64748B]">
                  {conversations.length} chats
                </span>
              </div>
              {conversations.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <MessageCircle className="w-7 h-7 text-[#94A3B8] mx-auto" />
                  <p className="text-[11.5px] font-bold text-[#0A192F]">No buyer DMs yet</p>
                  <p className="text-[10.5px] text-[#64748B]">
                    Open a Buyer Request and click Message Buyer to chat and send an offer.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 max-h-[400px] overflow-y-auto">
                  {conversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => handleOpenConversation(conv)}
                      className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                        activeConversation?.id === conv.id
                          ? "bg-[#FFF7ED] border-[#EA580C]/50"
                          : "bg-[#F8FAFC] border-transparent hover:border-[#E2E8F0]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-extrabold text-[#0A192F] truncate">
                          {conv.otherPartyName}
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-[#EA580C] text-white text-[9px] font-bold">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      {conv.jobTitle && (
                        <p className="text-[10px] font-bold text-[#EA580C] truncate mt-0.5">
                          Re: {conv.jobTitle}
                        </p>
                      )}
                      <p className="text-[10.5px] text-[#64748B] truncate mt-0.5">
                        {conv.lastMessage}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Active DM Thread */}
            <div className="md:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] flex flex-col overflow-hidden min-h-[420px]">
              {activeConversation ? (
                <>
                  <div className="px-4 py-3 border-b border-[#F1F5F9] flex items-center justify-between gap-2 bg-[#F8FAFC]">
                    <div>
                      <h4 className="text-[13.5px] font-extrabold text-[#0A192F]">
                        {activeConversation.otherPartyName}
                      </h4>
                      <p className="text-[10.5px] text-[#64748B]">
                        {activeConversation.jobTitle
                          ? `Buyer Request: ${activeConversation.jobTitle}`
                          : activeConversation.otherPartyPhone || "Direct Message"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOfferJobId(activeConversation.jobId ?? null);
                        setShowOfferModal(true);
                      }}
                      className="bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>Create Custom Offer</span>
                    </button>
                  </div>

                  {/* Message Thread */}
                  <div className="flex-1 p-3.5 space-y-2.5 overflow-y-auto max-h-[320px] bg-[#FDFDFE]">
                    {isLoadingMessages ? (
                      <div className="py-10 text-center text-[11px] text-[#64748B]">
                        Loading messages...
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="py-10 text-center space-y-1">
                        <p className="text-[12px] font-bold text-[#0A192F]">Say hello to {activeConversation.otherPartyName}</p>
                        <p className="text-[10.5px] text-[#64748B]">
                          Ask questions about their job or click Create Custom Offer to propose your price &amp; ETA.
                        </p>
                      </div>
                    ) : (
                      messages.map((msg) =>
                        msg.messageType === "offer" ? (
                          <div
                            key={msg.id}
                            className={`max-w-[85%] rounded-2xl p-3 border shadow-2xs ${
                              msg.isMine
                                ? "ml-auto bg-[#0A192F] text-white border-[#0A192F]"
                                : "bg-white text-[#0A192F] border-[#E2E8F0]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/15">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF8617]">
                                Custom Service Offer
                              </span>
                              <span
                                className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                                  msg.offerStatus === "accepted"
                                    ? "bg-[#16A34A] text-white"
                                    : msg.offerStatus === "declined"
                                    ? "bg-red-500/20 text-red-200"
                                    : "bg-white/15 text-white"
                                }`}
                              >
                                {msg.offerStatus === "accepted"
                                  ? "Accepted"
                                  : msg.offerStatus === "declined"
                                  ? "Declined"
                                  : "Awaiting Buyer"}
                              </span>
                            </div>
                            <p className="text-[12px] leading-relaxed mt-2">{msg.text}</p>
                            <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-white/15 text-[11px]">
                              <span className="font-extrabold text-[14px] tabular-nums">
                                ₦{(msg.offerPrice || 0).toLocaleString()}
                              </span>
                              <span className="text-white/80 font-semibold">
                                Delivery / ETA: {msg.offerEta || "As agreed"}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div
                            key={msg.id}
                            className={`max-w-[78%] rounded-2xl px-3 py-2 text-[12px] ${
                              msg.isMine
                                ? "ml-auto bg-[#EA580C] text-white"
                                : "bg-[#F1F5F9] text-[#0A192F]"
                            }`}
                          >
                            <p className="leading-relaxed">{msg.text}</p>
                            <span
                              className={`block text-[9px] mt-1 ${
                                msg.isMine ? "text-white/75 text-right" : "text-[#64748B]"
                              }`}
                            >
                              {msg.createdAt}
                            </span>
                          </div>
                        )
                      )
                    )}
                  </div>

                  {/* Composer */}
                  <form
                    onSubmit={handleSendTextMessage}
                    className="p-2.5 border-t border-[#E2E8F0] bg-white flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      placeholder="Reply to buyer or discuss inspection details..."
                      className="flex-1 h-9 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12px] outline-none focus:border-[#EA580C]"
                    />
                    <button
                      type="submit"
                      disabled={isSendingMessage || !messageInput.trim()}
                      className="h-9 px-3.5 rounded-xl bg-[#0A192F] hover:bg-[#132B4C] disabled:opacity-50 text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2">
                  <MessageCircle className="w-8 h-8 text-[#94A3B8]" />
                  <h4 className="text-[13.5px] font-extrabold text-[#0A192F]">
                    Select a buyer conversation
                  </h4>
                  <p className="text-[11px] text-[#64748B] max-w-xs">
                    Chat directly with clients and send them a binding Custom Offer with your exact price and ETA.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: EDITABLE ARTISAN SERVICE PROFILE + CLIENT SEARCH PREVIEW
            ========================================================================= */}
        {workspaceTab === "profile" && (
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4 shadow-2xs"
            >
              <div className="border-b border-[#F1F5F9] pb-3">
                <h3 className="text-[16px] font-extrabold text-[#0A192F]">
                  Public Artisan Service Profile
                </h3>
                <p className="text-[12.5px] text-[#64748B] mt-0.5">
                  Describe what you do (e.g., Split AC Servicing, Gas Refilling, Electrical Wiring) so clients searching Akure find and request your services.
                </p>
              </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                  Business / Display Name
                </label>
                <input
                  type="text"
                  value={profileForm.business_name}
                  onChange={(e) => setProfileForm({ ...profileForm, business_name: e.target.value })}
                  placeholder="e.g. CoolAir AC Solutions Akure"
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                  Primary Trade Category
                </label>
                <select
                  value={profileForm.primary_category}
                  onChange={(e) => setProfileForm({ ...profileForm, primary_category: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                >
                  <option value="">Select Trade Category</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                  Base District in Akure
                </label>
                <select
                  value={profileForm.district}
                  onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                >
                  <option value="">Select Base District</option>
                  {districtOptions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                    Starting Price (₦)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={profileForm.starting_price}
                    onChange={(e) => setProfileForm({ ...profileForm, starting_price: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={profileForm.years_of_experience}
                    onChange={(e) => setProfileForm({ ...profileForm, years_of_experience: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C] tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                Working Hours
              </label>
              <input
                type="text"
                value={profileForm.working_hours}
                onChange={(e) => setProfileForm({ ...profileForm, working_hours: e.target.value })}
                placeholder="e.g. Mon–Sat, 8:00 AM – 6:00 PM"
                className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                Specific Services You Offer (comma-separated tags)
              </label>
              <textarea
                rows={2}
                value={profileForm.services_offered}
                onChange={(e) => setProfileForm({ ...profileForm, services_offered: e.target.value })}
                placeholder="e.g. Split AC Servicing, Refrigerant Gas Refill, Inverter AC Installation, Compressor Repair"
                className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                About Your Work &amp; Experience (Bio)
              </label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                placeholder="Describe your tools, certifications, warranty, and areas you cover in Akure..."
                className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
              />
            </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="h-10 px-5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingProfile ? "Saving Profile..." : "Save Public Profile"}</span>
                </button>
              </div>
            </form>

            {/* Right: Live Client Search Card Preview */}
            <div className="lg:col-span-4 space-y-3">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-2xs space-y-3">
                <span className="inline-block text-[10.5px] font-bold uppercase tracking-wider text-[#EA580C] bg-[#FFF0E6] px-2.5 py-0.5 rounded-full">
                  Client Search Preview
                </span>
                <div className="flex items-start gap-3">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[#E2E8F0] shrink-0">
                    <Image
                      src="/images/hero-artisan.jpg"
                      alt="Preview"
                      fill
                      sizes="48px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[14.5px] font-extrabold text-[#0A192F] truncate">
                      {profileForm.business_name || artisanName || "Your Business Name"}
                    </h4>
                    <p className="text-[12px] text-[#64748B] font-medium">
                      {categoryOptions.find((c) => String(c.id) === profileForm.primary_category)?.name ||
                        "Trade Category"}{" "}
                      • {profileForm.years_of_experience || 1}+ yrs exp
                    </p>
                    <p className="text-[11.5px] text-[#16A34A] font-bold mt-0.5 tabular-nums">
                      From ₦{Number(profileForm.starting_price || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                <p className="text-[12px] text-[#475569] leading-relaxed">
                  {profileForm.bio || "Your bio will tell clients why to hire you."}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(profileForm.services_offered || "Split AC Servicing, Inspection")
                    .split(/[\n,]+/)
                    .map((tag) => tag.trim())
                    .filter(Boolean)
                    .slice(0, 5)
                    .map((tag, i) => (
                      <span
                        key={i}
                        className="bg-[#EEF4FE] text-[#2563EB] text-[11px] font-bold px-2.5 py-1 rounded-lg"
                      >
                        {tag}
                      </span>
                    ))}
                </div>
                <div className="text-[11.5px] text-[#64748B] pt-2 border-t border-[#F1F5F9] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>{profileForm.working_hours || "Mon–Sat, 8:00 AM – 6:00 PM"}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          CUSTOM OFFER MODAL INSIDE DM
          ========================================================================= */}
      {showOfferModal && activeConversation && (
        <div className="fixed inset-0 bg-[#0A192F]/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-5 shadow-2xl border border-[#E2E8F0] space-y-3.5">
            <div className="flex items-start justify-between border-b border-[#F1F5F9] pb-2.5">
              <div>
                <span className="text-[10px] font-extrabold text-[#EA580C] uppercase tracking-wider">
                  Fiverr-Style Custom Offer
                </span>
                <h3 className="text-[15px] font-extrabold text-[#0A192F]">
                  Send Custom Offer to {activeConversation.otherPartyName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] hover:text-[#0A192F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendCustomOffer} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-[#0A192F] block mb-1">
                    Total Offer Price (₦)
                  </label>
                  <input
                    type="number"
                    min={500}
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder="e.g. 18000"
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[13px] font-bold outline-none focus:border-[#EA580C] tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#0A192F] block mb-1">
                    Completion / Arrival ETA
                  </label>
                  <input
                    type="text"
                    value={offerEta}
                    onChange={(e) => setOfferEta(e.target.value)}
                    placeholder="e.g. Today by 3 PM"
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12.5px] outline-none focus:border-[#EA580C]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#0A192F] block mb-1">
                  What is included in this offer?
                </label>
                <textarea
                  rows={3}
                  value={offerScope}
                  onChange={(e) => setOfferScope(e.target.value)}
                  placeholder="Describe inspection, parts/gas refill, workmanship warranty, and deliverables..."
                  className="w-full p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12px] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSendingOffer}
                className="w-full h-10 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[12.5px] font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>{isSendingOffer ? "Sending Offer..." : "Send Custom Offer to Buyer"}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          7. QUICK BID MODAL (Centered Responsive Web Modal)
          ========================================================================= */}
      {quotingJob && (
        <div className="fixed inset-0 bg-[#0A192F]/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white rounded-2xl p-5 shadow-2xl border border-[#E2E8F0] flex flex-col gap-3.5">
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
