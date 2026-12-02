"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  Check,
  CheckCircle2,
  MapPin,
  Phone,
  Star,
  FileText,
  Briefcase,
  Wallet,
  User,
  Clock,
  ArrowRight,
  X,
  Send,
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

  useEffect(() => {
    if (initialTab) {
      setWorkspaceTab(initialTab);
    }
  }, [initialTab]);
  const [quotingJob, setQuotingJob] = useState<OpenJob | null>(null);
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteEta, setQuoteEta] = useState("Within 45 mins");
  const [quotePitch, setQuotePitch] = useState("I am a verified artisan available to inspect and complete this job with high quality workmanship.");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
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
  const [avatarUrl, setAvatarUrl] = useState(() => {
    const user = tokenStorage.getUser();
    return user?.artisan_profile?.avatar_url || "/images/hero-artisan.jpg";
  });
  const [activeAssignedJob, setActiveAssignedJob] = useState<any | null>(null);
  const [isStartingJob, setIsStartingJob] = useState(false);
  const [disputeJobTarget, setDisputeJobTarget] = useState<any | null>(null);
  const [disputeReason, setDisputeReason] = useState("Scope changed");
  const [disputeDetails, setDisputeDetails] = useState("");
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);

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
  const workspaceTabRef = useRef(workspaceTab);
  workspaceTabRef.current = workspaceTab;
  const activeConversationRef = useRef(activeConversation);
  activeConversationRef.current = activeConversation;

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
    categories: [] as number[],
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
        otherPartyPhone: c.client_phone || c.other_party?.phone_number || "",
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
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
      );
      window.dispatchEvent(new CustomEvent("akure:refresh_unread"));
    } else {
      setMessages([]);
    }
  };

  useEffect(() => {
    if (initialConversationId && conversations.length > 0) {
      const match = conversations.find((c) => c.id === String(initialConversationId));
      if (match && activeConversationRef.current?.id !== match.id) {
        setWorkspaceTab("messages");
        handleOpenConversation(match);
      }
    }
  }, [initialConversationId, conversations.length]);

  useEffect(() => {
    const onRealtimeMessage = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      const msg = payload?.message;
      if (!msg) return;
      const convoId = String(payload.conversation_id);
      const meId = String(tokenStorage.getUser()?.id ?? "");
      const isMine = String(msg.sender) === meId;

      // Ignore client-only messages meant for the user's client inbox when not sent by artisan
      if (!isMine && payload.recipient_role && payload.recipient_role !== "artisan") {
        return;
      }

      const mapped: DMMessage = {
        id: String(msg.id),
        senderId: msg.sender,
        senderName: msg.sender_name || "Buyer",
        isMine,
        text: msg.text || "",
        messageType: msg.message_type === "offer" ? "offer" : "text",
        offerPrice: msg.offer_price !== null && msg.offer_price !== undefined ? Number(msg.offer_price) : null,
        offerEta: msg.offer_eta || "",
        offerStatus: msg.offer_status || "none",
        offerJob: msg.offer_job ?? null,
        createdAt: msg.created_at
          ? new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : "Just now",
      };

      const isCurrentlyOpen =
        workspaceTabRef.current === "messages" && activeConversationRef.current?.id === convoId;

      if (isCurrentlyOpen) {
        setMessages((prev) => (prev.some((m) => m.id === mapped.id) ? prev : [...prev, mapped]));
        if (!isMine) {
          api.messaging.markRead(convoId).then(() => {
            window.dispatchEvent(new CustomEvent("akure:refresh_unread"));
          });
        }
      }

      setConversations((prev) => {
        const exists = prev.some((c) => c.id === convoId);
        if (!exists) {
          loadConversations();
          return prev;
        }
        return prev.map((c) =>
          c.id === convoId
            ? {
                ...c,
                lastMessage: mapped.text,
                unreadCount: isCurrentlyOpen || isMine ? 0 : c.unreadCount + 1,
              }
            : c
        );
      });
    };

    const onMessagesRead = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      const convoId = String(payload?.conversation_id ?? "");
      const readerId = String(payload?.reader_id ?? "");
      const meId = String(tokenStorage.getUser()?.id ?? "");
      if (readerId === meId && convoId) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convoId ? { ...c, unreadCount: 0 } : c))
        );
      }
    };

    const onOfferUpdated = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      const msg = payload?.message;
      if (!msg) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === String(msg.id) ? { ...m, offerStatus: msg.offer_status } : m))
      );
    };

    const onNewJob = (e: Event) => {
      const j = (e as CustomEvent).detail;
      if (!j || !j.id) return;
      const currentArtisanId = tokenStorage.getUser()?.id;
      const mapped: OpenJob = {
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
        postedTime: "Just now",
        quotesReceived: Number(j.quote_count ?? j.quotes?.length ?? 0),
        maxQuotes: 4,
        clientName: j.client_name || "Akure Client",
        description: j.description || "Client requested service inspection and quote.",
        isDirectRequest:
          j.target_artisan !== null &&
          j.target_artisan !== undefined &&
          String(j.target_artisan) === String(currentArtisanId),
      };
      setOpenJobs((prev) => (prev.some((x) => x.id === mapped.id) ? prev : [mapped, ...prev]));
    };

    window.addEventListener("akure:realtime_message", onRealtimeMessage);
    window.addEventListener("akure:messages_read", onMessagesRead);
    window.addEventListener("akure:offer_updated", onOfferUpdated);
    window.addEventListener("akure:new_job", onNewJob);
    return () => {
      window.removeEventListener("akure:realtime_message", onRealtimeMessage);
      window.removeEventListener("akure:messages_read", onMessagesRead);
      window.removeEventListener("akure:offer_updated", onOfferUpdated);
      window.removeEventListener("akure:new_job", onNewJob);
    };
  }, []);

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
      const m = res.data;
      const sentMsg: DMMessage = {
        id: String(m.id),
        senderId: m.sender,
        senderName: m.sender_name || artisanName || "You",
        isMine: true,
        text: m.text || text,
        messageType: "text",
        offerPrice: null,
        offerEta: "",
        offerStatus: "none",
        offerJob: null,
        createdAt: m.created_at
          ? new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : "Just now",
      };
      setMessages((prev) => (prev.some((x) => x.id === sentMsg.id) ? prev : [...prev, sentMsg]));
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, lastMessage: sentMsg.text } : c))
      );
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
      const m = res.data;
      const offerMsg: DMMessage = {
        id: String(m.id),
        senderId: m.sender,
        senderName: m.sender_name || artisanName || "You",
        isMine: true,
        text: m.text || offerScope.trim(),
        messageType: "offer",
        offerPrice: Number(m.offer_price || offerPrice),
        offerEta: m.offer_eta || offerEta,
        offerStatus: m.offer_status || "pending",
        offerJob: m.offer_job ?? offerJobId ?? null,
        createdAt: m.created_at
          ? new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : "Just now",
      };
      setMessages((prev) => (prev.some((x) => x.id === offerMsg.id) ? prev : [...prev, offerMsg]));
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, lastMessage: offerMsg.text } : c))
      );
      setShowOfferModal(false);
      setOfferPrice("");
      setOfferScope("");
      showToast("Custom Offer sent in buyer DM!");
    } else {
      showToast(res.error || "Failed to send custom offer.");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileForm.categories.length === 0) {
      showToast("Please select at least one service category.");
      return;
    }
    setIsSavingProfile(true);
    const primaryCat =
      profileForm.primary_category && profileForm.categories.includes(Number(profileForm.primary_category))
        ? Number(profileForm.primary_category)
        : profileForm.categories[0];
    const payload = {
      business_name: profileForm.business_name.trim(),
      primary_category: primaryCat,
      categories: profileForm.categories,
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
      // Immediately refresh category-filtered jobs feed
      api.jobs.getFeed().then((feedRes) => {
        if (feedRes.data && Array.isArray(feedRes.data)) {
          const currentArtisanId = tokenStorage.getUser()?.id;
          setOpenJobs(
            feedRes.data.map((j: any) => ({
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
              quotesReceived: Number(j.quote_count ?? j.quotes?.length ?? 0),
              maxQuotes: 4,
              clientName: j.client_name || "Akure Client",
              description: j.description || "Client requested service inspection and quote.",
              isDirectRequest:
                j.target_artisan !== null &&
                j.target_artisan !== undefined &&
                String(j.target_artisan) === String(currentArtisanId),
            }))
          );
        }
      });
      showToast("Artisan profile & service categories updated!");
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
            if (profile.avatar_url) setAvatarUrl(profile.avatar_url);
            if (profile.is_available !== undefined) {
              setIsOnline(profile.is_available);
            }
            setRatingValue(Number(profile.rating) || 0);
            setReviewsCount(Number(profile.reviews_count) || 0);
            const existingCats: number[] = Array.isArray(profile.categories) && profile.categories.length > 0
              ? profile.categories.map((id: any) => Number(id))
              : profile.primary_category
              ? [Number(profile.primary_category)]
              : [];
            setProfileForm({
              business_name: profile.business_name || fullName || "",
              primary_category: profile.primary_category ? String(profile.primary_category) : "",
              categories: existingCats,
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
          quotesReceived: Number(j.quote_count ?? j.quotes?.length ?? 0),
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
    <div className="flex-1 flex flex-col justify-between bg-[#F8FAFC] relative">
      <div className="flex-1 pb-16 md:pb-8 space-y-6">
        {/* =========================================================================
            1. EDITORIAL WORKSPACE HEADER (Calm Hierarchy, Zero Badge Clutter)
            ========================================================================= */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => onNavigate?.("artisan-profile")}
            className="flex items-center gap-4 text-left group cursor-pointer"
            title="Open My Profile"
          >
            <div className="relative w-13 h-13 rounded-full overflow-hidden border border-[#E2E8F0] group-hover:border-[#EA580C] shrink-0 bg-white transition-colors">
              <Image
                src={avatarUrl || "/images/hero-artisan.jpg"}
                alt={artisanName || "Artisan Profile"}
                fill
                sizes="52px"
                className="object-cover object-top"
                priority
              />
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#EA580C]">
                {artisanTier} · Akure HandiConnect
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <h1 className="text-2xl font-extrabold text-[#0A192F] group-hover:text-[#EA580C] tracking-tight leading-tight transition-colors">
                  {profileForm.business_name || artisanName || "Artisan Workspace"}
                </h1>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F1F5F9] group-hover:bg-[#FFF7ED] text-[#475569] group-hover:text-[#EA580C] transition-colors">
                  My Profile
                </span>
              </div>
              <p className="text-[13px] text-[#64748B] font-medium mt-0.5">
                {artisanTradeLocation}
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleOnline}
              className={`h-9 px-3.5 rounded-lg border text-[12.5px] font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                isOnline
                  ? "bg-white border-[#16A34A]/40 text-[#15803D]"
                  : "bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B]"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline ? "bg-[#16A34A]" : "bg-[#94A3B8]"
                }`}
              />
              <span>{isOnline ? "Available for Leads" : "Paused"}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.("artisan-quotes")}
              className="h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0A192F] text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Quotes</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.("artisan-wallet")}
              className="h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0A192F] text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Wallet</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.("artisan-kyc")}
              className="h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0A192F] text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#64748B]" />
              <span>KYC</span>
            </button>
          </div>
        </header>

        {/* =========================================================================
            2. ARCHITECTURAL METRIC LEDGER (No Cookie-Cutter Card Grid)
            ========================================================================= */}
        <section className="grid grid-cols-3 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0] pb-5">
          <button
            type="button"
            onClick={() => onNavigate?.("artisan-wallet")}
            className="pr-4 text-left group cursor-pointer"
          >
            <span className="text-[11.5px] font-semibold text-[#64748B] block">
              Wallet Balance
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-[#0A192F] tabular-nums mt-0.5 block group-hover:text-[#EA580C] transition-colors">
              ₦{walletBalance.toLocaleString()}
            </span>
          </button>

          <div className="px-4 sm:px-6">
            <span className="text-[11.5px] font-semibold text-[#64748B] block">
              Client Rating
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl sm:text-2xl font-extrabold text-[#0A192F] tabular-nums inline-flex items-center gap-1">
                <Star className="w-4 h-4 text-[#EA580C] fill-[#EA580C]" />
                {ratingValue > 0 ? ratingValue.toFixed(1) : "New"}
              </span>
              <span className="text-[12px] text-[#64748B] font-medium">
                ({reviewsCount} reviews)
              </span>
            </div>
          </div>

          <div className="pl-4 sm:pl-6">
            <span className="text-[11.5px] font-semibold text-[#64748B] block">
              Open Requests
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl sm:text-2xl font-extrabold text-[#0A192F] tabular-nums">
                {filteredJobs.length}
              </span>
              <span className="text-[12px] font-semibold text-[#EA580C] tabular-nums">
                {filteredJobs.filter((j) => j.isDirectRequest).length} direct
              </span>
            </div>
          </div>
        </section>

        {/* =========================================================================
            3. CLEAN UNDERLINE WORKSPACE TABS + INLINE DISTRICT FILTER
            ========================================================================= */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setWorkspaceTab("requests")}
              className={`pb-3 text-[13.5px] font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer -mb-px ${
                workspaceTab === "requests"
                  ? "border-[#EA580C] text-[#0A192F]"
                  : "border-transparent text-[#64748B] hover:text-[#0A192F]"
              }`}
            >
              <span>Buyer Requests</span>
              {filteredJobs.length > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFF0E6] text-[#EA580C] tabular-nums">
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
              className={`pb-3 text-[13.5px] font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer -mb-px ${
                workspaceTab === "messages"
                  ? "border-[#EA580C] text-[#0A192F]"
                  : "border-transparent text-[#64748B] hover:text-[#0A192F]"
              }`}
            >
              <span>Messages &amp; Custom Offers</span>
              {(() => {
                const unreadTotal = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
                if (unreadTotal > 0) {
                  return (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EA580C] text-white tabular-nums">
                      {unreadTotal} new
                    </span>
                  );
                }
                if (conversations.length > 0) {
                  return (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#0A192F] tabular-nums">
                      {conversations.length}
                    </span>
                  );
                }
                return null;
              })()}
            </button>
          </div>

          {workspaceTab === "requests" && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2">
              {districts.map((d) => {
                const isSelected = selectedDistrict === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDistrict(d.id)}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#0A192F] text-white"
                        : "text-[#64748B] hover:text-[#0A192F] hover:bg-white"
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* =========================================================================
            TAB 1: BUYER REQUESTS & ACTIVE BOOKING
            ========================================================================= */}
        {workspaceTab === "requests" && (
          <div className="space-y-6">
            {activeAssignedJob && (
              <div className="bg-white border border-[#E2E8F0] border-l-4 border-l-[#16A34A] rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                    {activeAssignedJob.status === "in_progress"
                      ? "Work In Progress"
                      : "Ongoing Job Assigned to You"}
                  </span>
                  <h3 className="text-[16px] font-extrabold text-[#0A192F]">
                    {activeAssignedJob.title}
                  </h3>
                  <p className="text-[12.5px] text-[#64748B]">
                    {activeAssignedJob.district_name || "Akure"} · Client:{" "}
                    <strong className="text-[#0A192F]">
                      {activeAssignedJob.client_name || activeAssignedJob.client_phone || "Client"}
                    </strong>{" "}
                    · Agreed Price:{" "}
                    <strong className="text-[#0A192F] tabular-nums">
                      ₦{Number(activeAssignedJob.agreed_price || activeAssignedJob.budget_max || 0).toLocaleString()}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {activeAssignedJob.status === "assigned" && (
                    <button
                      type="button"
                      disabled={isStartingJob}
                      onClick={async () => {
                        setIsStartingJob(true);
                        const res = await api.jobs.startJob(activeAssignedJob.id);
                        setIsStartingJob(false);
                        if (res.data) {
                          setActiveAssignedJob(res.data);
                          showToast("Job marked In Progress!");
                        } else {
                          showToast(res.error || "Could not start job.");
                        }
                      }}
                      className="h-9 px-3 rounded-lg bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{isStartingJob ? "Updating..." : "Start Work"}</span>
                    </button>
                  )}
                  {activeAssignedJob.client_phone && (
                    <button
                      type="button"
                      onClick={() => window.open(`tel:${activeAssignedJob.client_phone}`)}
                      className="h-9 px-3 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#0A192F] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </button>
                  )}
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
                    className="h-9 px-3.5 rounded-lg bg-[#0A192F] hover:bg-[#132B4C] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Message Client</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisputeJobTarget(activeAssignedJob)}
                    className="h-9 px-3 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-[12px] font-semibold cursor-pointer"
                  >
                    Report Issue
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {isLoadingJobs ? (
                <div className="lg:col-span-2 py-14 text-center flex flex-col items-center justify-center gap-2.5 bg-white rounded-xl border border-[#E2E8F0]">
                  <Loader2 className="w-6 h-6 text-[#EA580C] animate-spin" />
                  <span className="text-[13px] font-medium text-[#64748B]">
                    Loading Buyer Requests across Akure...
                  </span>
                </div>
              ) : filteredJobs.length > 0 ? (
                filteredJobs.map((job) => (
                  <article
                    key={job.id}
                    className={`bg-white rounded-xl p-5 border flex flex-col justify-between gap-4 transition-colors ${
                      job.isDirectRequest
                        ? "border-[#EA580C]/60"
                        : "border-[#E2E8F0] hover:border-[#94A3B8]"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                        <div className="flex items-center gap-2">
                          {job.isDirectRequest && (
                            <span className="px-2 py-0.5 rounded bg-[#0A192F] text-white">
                              Direct Request
                            </span>
                          )}
                          <span
                            className={
                              job.urgency === "Today (Urgent)"
                                ? "text-[#EA580C]"
                                : "text-[#64748B]"
                            }
                          >
                            {job.urgency}
                          </span>
                        </div>
                        <span className="text-[#64748B] flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#EA580C]" />
                          {job.district}
                        </span>
                      </div>

                      <h3 className="text-[16px] font-bold text-[#0A192F] leading-snug">
                        {job.title}
                      </h3>
                      <p className="text-[13px] text-[#475569] leading-relaxed line-clamp-2">
                        {job.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-[11px] text-[#64748B] block">
                          {job.clientName} · Buyer Budget
                        </span>
                        <span className="text-[14.5px] font-extrabold text-[#0A192F] tabular-nums">
                          ₦{job.budgetMin.toLocaleString()} – ₦{job.budgetMax.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPassedJobIds((prev) => [...prev, job.id]);
                            showToast("Request dismissed.");
                          }}
                          className="h-9 px-3 rounded-lg text-[#64748B] hover:text-[#0A192F] hover:bg-[#F8FAFC] text-[12.5px] font-semibold cursor-pointer"
                        >
                          Pass
                        </button>

                        <button
                          type="button"
                          onClick={() => handleMessageBuyer(job)}
                          className="h-9 px-3.5 rounded-lg border border-[#0A192F] text-[#0A192F] hover:bg-[#0A192F] hover:text-white text-[12.5px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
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
                          className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[12.5px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Send Quote</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <div className="lg:col-span-2 py-12 px-6 bg-white rounded-xl border border-[#E2E8F0] text-center space-y-2">
                  <h4 className="text-[15px] font-bold text-[#0A192F]">
                    No Buyer Requests in this district yet
                  </h4>
                  <p className="text-[13px] text-[#64748B] max-w-md mx-auto">
                    Complete your trade category and listed services under Service Profile so Akure clients can request you directly.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate?.("artisan-profile")}
                    className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    <span>Manage My Profile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: BUYER DMS & FIVERR-STYLE CUSTOM OFFERS (Unified Split Panel)
            ========================================================================= */}
        {workspaceTab === "messages" && (
          <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[500px]">
            {/* Left Conversation List */}
            <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#E2E8F0] flex flex-col">
              <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                <h3 className="text-[13.5px] font-bold text-[#0A192F]">Buyer Inbox</h3>
                <span className="text-[11.5px] font-semibold text-[#64748B] tabular-nums">
                  {conversations.length}
                </span>
              </div>

              {conversations.length === 0 ? (
                <div className="p-8 text-center space-y-1.5 my-auto">
                  <MessageCircle className="w-7 h-7 text-[#94A3B8] mx-auto" />
                  <p className="text-[13px] font-bold text-[#0A192F]">No buyer conversations yet</p>
                  <p className="text-[12px] text-[#64748B]">
                    Click Message Buyer on any request to open a DM and send a custom offer.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#F1F5F9] overflow-y-auto max-h-[450px]">
                  {conversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => handleOpenConversation(conv)}
                      className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                        activeConversation?.id === conv.id
                          ? "bg-[#FFF7ED] border-l-3 border-l-[#EA580C]"
                          : "hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-[#0A192F] truncate">
                          {conv.otherPartyName}
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      {conv.jobTitle && (
                        <p className="text-[11.5px] font-semibold text-[#EA580C] truncate mt-0.5">
                          {conv.jobTitle}
                        </p>
                      )}
                      <p className="text-[12px] text-[#64748B] truncate mt-0.5">
                        {conv.lastMessage}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </aside>

            {/* Right Active Thread */}
            <section className="md:col-span-8 flex flex-col justify-between">
              {activeConversation ? (
                <>
                  <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-[15px] font-bold text-[#0A192F]">
                        {activeConversation.otherPartyName}
                      </h4>
                      <p className="text-[12px] text-[#64748B]">
                        {activeConversation.jobTitle
                          ? `Request: ${activeAssignedJob?.title || activeConversation.jobTitle}`
                          : activeConversation.otherPartyPhone || "Direct Message"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOfferJobId(activeConversation.jobId ?? null);
                        setShowOfferModal(true);
                      }}
                      className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>Create Custom Offer</span>
                    </button>
                  </div>

                  <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[360px] bg-[#F8FAFC]">
                    {isLoadingMessages ? (
                      <div className="py-12 text-center text-[13px] text-[#64748B]">
                        Loading messages...
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="py-12 text-center space-y-1">
                        <p className="text-[13.5px] font-bold text-[#0A192F]">
                          Start chatting with {activeConversation.otherPartyName}
                        </p>
                        <p className="text-[12.5px] text-[#64748B]">
                          Clarify the issue or send a custom price and ETA offer.
                        </p>
                      </div>
                    ) : (
                      messages.map((msg) =>
                        msg.messageType === "offer" ? (
                          <div
                            key={msg.id}
                            className={`max-w-[85%] rounded-xl p-4 border ${
                              msg.isMine
                                ? "ml-auto bg-[#0A192F] text-white border-[#0A192F]"
                                : "bg-white text-[#0A192F] border-[#E2E8F0]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 pb-2 border-b border-white/15">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF8617]">
                                Custom Service Offer
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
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
                            <p className="text-[13px] leading-relaxed mt-2.5">{msg.text}</p>
                            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/15 text-[12.5px]">
                              <span className="font-extrabold text-[16px] tabular-nums">
                                ₦{(msg.offerPrice || 0).toLocaleString()}
                              </span>
                              <span className="text-white/80 font-medium">
                                ETA: {msg.offerEta || "As agreed"} · {msg.createdAt}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div
                            key={msg.id}
                            className={`max-w-[78%] rounded-xl px-3.5 py-2.5 text-[13.5px] ${
                              msg.isMine
                                ? "ml-auto bg-[#EA580C] text-white"
                                : "bg-white border border-[#E2E8F0] text-[#0A192F]"
                            }`}
                          >
                            <p className="leading-relaxed">{msg.text}</p>
                            <span
                              className={`block text-[10.5px] mt-1 ${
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

                  <form
                    onSubmit={handleSendTextMessage}
                    className="p-3.5 border-t border-[#E2E8F0] bg-white flex items-center gap-2.5"
                  >
                    <input
                      type="text"
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      placeholder="Write a message to buyer..."
                      className="flex-1 h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    />
                    <button
                      type="submit"
                      disabled={isSendingMessage || !messageInput.trim()}
                      className="h-10 px-4 rounded-lg bg-[#0A192F] hover:bg-[#132B4C] disabled:opacity-50 text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
                  <MessageCircle className="w-8 h-8 text-[#94A3B8]" />
                  <h4 className="text-[15px] font-bold text-[#0A192F]">
                    Select a buyer conversation
                  </h4>
                  <p className="text-[13px] text-[#64748B] max-w-sm">
                    Chat directly with Akure buyers and send custom offers with fixed pricing and arrival ETA.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}

        {/* =========================================================================
            TAB 3: SERVICE PROFILE + LIVE DIRECTORY PREVIEW
            ========================================================================= */}
        {workspaceTab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-8 bg-white rounded-xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4"
            >
              <div className="border-b border-[#F1F5F9] pb-3.5">
                <h3 className="text-[17px] font-extrabold text-[#0A192F]">
                  Public Service Profile
                </h3>
                <p className="text-[13px] text-[#64748B] mt-0.5">
                  Shown to Akure clients browsing your trade category before they send a request.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                    Business / Display Name
                  </label>
                  <input
                    type="text"
                    value={profileForm.business_name}
                    onChange={(e) => setProfileForm({ ...profileForm, business_name: e.target.value })}
                    placeholder="e.g. CoolAir AC Solutions Akure"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                    Primary Trade Category
                  </label>
                  <select
                    value={profileForm.primary_category}
                    onChange={(e) => {
                      const val = e.target.value;
                      const num = val ? Number(val) : null;
                      setProfileForm((prev) => ({
                        ...prev,
                        primary_category: val,
                        categories:
                          num && !prev.categories.includes(num)
                            ? [num, ...prev.categories]
                            : prev.categories,
                      }));
                    }}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  >
                    <option value="">Select Trade Category</option>
                    {categoryOptions.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                    Registered Service Categories (Receive matching jobs for all selected)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {categoryOptions.map((cat) => {
                      const checked = profileForm.categories.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setProfileForm((prev) => ({
                              ...prev,
                              categories: checked
                                ? prev.categories.filter((id) => id !== cat.id)
                                : [...prev.categories, cat.id],
                            }))
                          }
                          className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer ${
                            checked
                              ? "bg-[#0A192F] border-[#0A192F] text-white"
                              : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:border-[#0A192F]/40"
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                    Base District in Akure
                  </label>
                  <select
                    value={profileForm.district}
                    onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  >
                    <option value="">Select Base District</option>
                    {districtOptions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Starting Price (₦)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={profileForm.starting_price}
                      onChange={(e) => setProfileForm({ ...profileForm, starting_price: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Experience (Yrs)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={profileForm.years_of_experience}
                      onChange={(e) => setProfileForm({ ...profileForm, years_of_experience: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C] tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                  Working Hours
                </label>
                <input
                  type="text"
                  value={profileForm.working_hours}
                  onChange={(e) => setProfileForm({ ...profileForm, working_hours: e.target.value })}
                  placeholder="e.g. Mon–Sat, 8:00 AM – 6:00 PM"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                  Services Offered (comma-separated)
                </label>
                <textarea
                  rows={2}
                  value={profileForm.services_offered}
                  onChange={(e) => setProfileForm({ ...profileForm, services_offered: e.target.value })}
                  placeholder="e.g. Split AC Servicing, Refrigerant Gas Refill, Inverter AC Installation, Compressor Repair"
                  className="w-full p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                  About Your Work (Bio)
                </label>
                <textarea
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                  placeholder="Describe your tools, warranty, and areas you cover in Akure..."
                  className="w-full p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="h-10 px-5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingProfile ? "Saving..." : "Save Public Profile"}</span>
                </button>
              </div>
            </form>

            {/* Right: Client Directory Preview */}
            <aside className="lg:col-span-4">
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3.5 sticky top-20">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C] block">
                  Directory Preview
                </span>
                <div className="flex items-start gap-3">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[#E2E8F0] shrink-0">
                    <Image
                      src={avatarUrl || "/images/hero-artisan.jpg"}
                      alt="Preview"
                      fill
                      sizes="48px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[15px] font-extrabold text-[#0A192F] truncate">
                      {profileForm.business_name || artisanName || "Your Business Name"}
                    </h4>
                    <p className="text-[12.5px] text-[#64748B] font-medium">
                      {categoryOptions.find((c) => String(c.id) === profileForm.primary_category)?.name ||
                        "Trade Category"}{" "}
                      · {profileForm.years_of_experience || 1}+ yrs exp
                    </p>
                    <p className="text-[12px] text-[#15803D] font-bold mt-0.5 tabular-nums">
                      From ₦{Number(profileForm.starting_price || 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                <p className="text-[12.5px] text-[#475569] leading-relaxed">
                  {profileForm.bio || "Your bio explains your expertise and service guarantee."}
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
                        className="bg-[#F1F5F9] text-[#0A192F] text-[11.5px] font-semibold px-2.5 py-1 rounded-md"
                      >
                        {tag}
                      </span>
                    ))}
                </div>

                <div className="text-[12px] text-[#64748B] pt-3 border-t border-[#F1F5F9] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>{profileForm.working_hours || "Mon–Sat, 8:00 AM – 6:00 PM"}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* =========================================================================
          CUSTOM OFFER MODAL INSIDE DM
          ========================================================================= */}
      {showOfferModal && activeConversation && (
        <div className="fixed inset-0 bg-[#0A192F]/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-start justify-between border-b border-[#F1F5F9] pb-3">
              <div>
                <span className="text-[10.5px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Custom Service Offer
                </span>
                <h3 className="text-[16px] font-extrabold text-[#0A192F] mt-0.5">
                  Send Offer to {activeConversation.otherPartyName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendCustomOffer} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-bold text-[#0A192F] block mb-1">
                    Total Price (₦)
                  </label>
                  <input
                    type="number"
                    min={500}
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder="e.g. 18000"
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[13.5px] font-bold outline-none focus:border-[#EA580C] tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#0A192F] block mb-1">
                    Arrival / Delivery ETA
                  </label>
                  <input
                    type="text"
                    value={offerEta}
                    onChange={(e) => setOfferEta(e.target.value)}
                    placeholder="e.g. Today by 3 PM"
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[13px] outline-none focus:border-[#EA580C]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[12px] font-bold text-[#0A192F] block mb-1">
                  Included Work &amp; Terms
                </label>
                <textarea
                  rows={3}
                  value={offerScope}
                  onChange={(e) => setOfferScope(e.target.value)}
                  placeholder="Describe inspection, parts/materials, and workmanship warranty..."
                  className="w-full p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[13px] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSendingOffer}
                className="w-full h-10 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Tag className="w-4 h-4" />
                <span>{isSendingOffer ? "Sending Offer..." : "Send Custom Offer"}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          QUICK QUOTE MODAL
          ========================================================================= */}
      {quotingJob && (
        <div className="fixed inset-0 bg-[#0A192F]/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-[#E2E8F0] flex flex-col gap-4">
            <div className="flex items-start justify-between border-b border-[#F1F5F9] pb-3">
              <div>
                <span className="text-[10.5px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Submit Binding Quote
                </span>
                <h3 className="text-[16px] font-extrabold text-[#0A192F] mt-0.5">
                  {quotingJob.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuotingJob(null)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendQuote} className="flex flex-col gap-3">
              <div>
                <label className="text-[12px] font-bold text-[#0A192F] block mb-1">
                  Your Offer Price (₦)
                </label>
                <input
                  type="number"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  placeholder="e.g. 15000"
                  className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[13.5px] font-bold text-[#0A192F] outline-none focus:border-[#EA580C] tabular-nums"
                  required
                />
                <span className="text-[11.5px] text-[#64748B] mt-1 block">
                  Buyer budget: ₦{quotingJob.budgetMin.toLocaleString()} – ₦{quotingJob.budgetMax.toLocaleString()}
                </span>
              </div>

              <div>
                <label className="text-[12px] font-bold text-[#0A192F] block mb-1">
                  Estimated Arrival Time
                </label>
                <input
                  type="text"
                  value={quoteEta}
                  onChange={(e) => setQuoteEta(e.target.value)}
                  placeholder="e.g. Within 45 mins"
                  className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[13px] text-[#0A192F] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div>
                <label className="text-[12px] font-bold text-[#0A192F] block mb-1">
                  Note to Client
                </label>
                <textarea
                  rows={2}
                  value={quotePitch}
                  onChange={(e) => setQuotePitch(e.target.value)}
                  className="w-full p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[13px] text-[#0A192F] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingQuote}
                className="w-full h-10 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer mt-1"
              >
                {isSubmittingQuote ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Quote...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Quote to {quotingJob.clientName}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Calm Status Toast */}
      {toastMessage && (
        <div className="fixed bottom-16 md:bottom-5 right-5 bg-[#0A192F] text-white py-2.5 px-4 rounded-xl text-[13px] font-medium shadow-lg z-50">
          {toastMessage}
        </div>
      )}

      {/* Dispute Modal */}
      {disputeJobTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-extrabold text-[#0A192F]">Report Job Issue</h3>
                <p className="text-[12px] text-[#64748B] truncate max-w-[300px]">
                  {disputeJobTarget.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDisputeJobTarget(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!disputeDetails.trim()) return;
                setIsSubmittingDispute(true);
                const res = await api.jobs.openDispute(disputeJobTarget.id, {
                  reason: disputeReason,
                  details: disputeDetails.trim(),
                });
                setIsSubmittingDispute(false);
                if (res.error) {
                  showToast(res.error);
                  return;
                }
                setDisputeJobTarget(null);
                setDisputeDetails("");
                setActiveAssignedJob(null);
                showToast("Dispute submitted for admin review.");
              }}
              className="space-y-3"
            >
              <select
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12.5px] text-[#0A192F] outline-none"
              >
                <option value="Scope changed">Scope changed</option>
                <option value="Client unreachable">Client unreachable</option>
                <option value="Payment / pricing issue">Payment / pricing issue</option>
                <option value="Other issue">Other issue</option>
              </select>
              <textarea
                rows={3}
                required
                value={disputeDetails}
                onChange={(e) => setDisputeDetails(e.target.value)}
                placeholder="Explain the issue clearly..."
                className="w-full p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12.5px] text-[#0A192F] outline-none focus:border-[#EA580C] resize-none"
              />
              <button
                type="submit"
                disabled={isSubmittingDispute}
                className="w-full h-10 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-[13px] font-bold rounded-xl cursor-pointer"
              >
                {isSubmittingDispute ? "Submitting..." : "Open Dispute"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          FIXED MOBILE BOTTOM BAR (Synced to Workspace Tabs)
          ========================================================================= */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] py-2 px-5 flex items-center justify-between z-30">
        <button
          type="button"
          onClick={() => setWorkspaceTab("requests")}
          className={`flex flex-col items-center gap-0.5 cursor-pointer ${
            workspaceTab === "requests" ? "text-[#EA580C]" : "text-[#64748B]"
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Requests</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setWorkspaceTab("messages");
            loadConversations();
          }}
          className={`flex flex-col items-center gap-0.5 cursor-pointer ${
            workspaceTab === "messages" ? "text-[#EA580C]" : "text-[#64748B]"
          }`}
        >
          <div className="relative">
            <MessageCircle className="w-4 h-4" />
            {conversations.reduce((s, c) => s + (c.unreadCount || 0), 0) > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EA580C] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {conversations.reduce((s, c) => s + (c.unreadCount || 0), 0)}
              </span>
            )}
          </div>
          <span className="text-[10.5px] font-semibold">Messages</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.("artisan-quotes")}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Quotes</span>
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
          onClick={() => setWorkspaceTab("profile")}
          className={`flex flex-col items-center gap-0.5 cursor-pointer ${
            workspaceTab === "profile" ? "text-[#EA580C]" : "text-[#64748B]"
          }`}
        >
          <User className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Profile</span>
        </button>
      </div>
    </div>
  );
}
