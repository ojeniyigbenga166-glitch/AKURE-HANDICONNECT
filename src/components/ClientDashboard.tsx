"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  MapPin,
  ChevronDown,
  Bell,
  Search,
  SlidersHorizontal,
  ArrowRight,
  CheckCircle2,
  Star,
  Home as HomeIcon,
  Calendar,
  MessageSquare,
  User,
  Wrench,
  Zap,
  Car,
  Paintbrush,
  Sparkles,
  X,
  Send,
  Plus,
  Check,
  Loader2,
  AlertCircle,
  Phone,
  ArrowLeft,
  ShieldCheck,
  LogOut,
  Edit3,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Camera,
  Briefcase,
  Lock,
} from "lucide-react";
import { api, tokenStorage } from "@/lib/api";

interface ClientDashboardProps {
  onNavigate?: (screen: string, payload?: any) => void;
  initialTab?: "home" | "services" | "bookings" | "messages" | "profile";
  initialConversationId?: string | null;
}

export default function ClientDashboard({ onNavigate, initialTab, initialConversationId }: ClientDashboardProps) {
  const [activeTab, setActiveTab] = useState<"home" | "services" | "bookings" | "messages" | "profile">(
    initialTab || "home"
  );

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Live data states with resilient fallbacks
  const [districts, setDistricts] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [selectedDistrictName, setSelectedDistrictName] = useState("Akure, ONDO");
  const [isDistrictDropdownOpen, setIsDistrictDropdownOpen] = useState(false);

  // Post Job Modal & Form states
  const [isPostJobModalOpen, setIsPostJobModalOpen] = useState(false);
  const [isSubmittingJob, setIsSubmittingJob] = useState(false);
  const [postJobForm, setPostJobForm] = useState({
    title: "",
    category: 1,
    district: 1,
    description: "",
    address: "",
    urgency: "medium" as "low" | "medium" | "high",
    budget_min: "12000",
    budget_max: "25000",
  });

  // Client's bookings list
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Messages States
  interface MessageItem {
    id: string;
    sender: "pro" | "me";
    text: string;
    time: string;
    messageType?: "text" | "offer";
    offerPrice?: number | null;
    offerEta?: string;
    offerStatus?: "none" | "pending" | "accepted" | "declined";
    offerJob?: number | string | null;
  }

  interface ConversationItem {
    id: string;
    proName: string;
    trade: string;
    area: string;
    avatar: string;
    online: boolean;
    unread: number;
    phone: string;
    lastMessage: string;
    lastTime: string;
    messages: MessageItem[];
  }

  const [messagesSearch, setMessagesSearch] = useState("");
  const [messagesFilter, setMessagesFilter] = useState<"all" | "unread">("all");
  const [activeConversation, setActiveConversation] = useState<ConversationItem | null>(null);
  const [newMessageText, setNewMessageText] = useState("");
  const [reviewTarget, setReviewTarget] = useState<{
    artisanId: number;
    artisanName: string;
    jobId: number;
  } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [disputeTarget, setDisputeTarget] = useState<{ id: number; title: string } | null>(null);
  const [disputeReason, setDisputeReason] = useState("Quality / Scope issue");
  const [disputeDetails, setDisputeDetails] = useState("");
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const activeConversationRef = useRef(activeConversation);
  activeConversationRef.current = activeConversation;
  const totalUnreadMessages = conversations.reduce((sum, c) => sum + (c.unread || 0), 0);

  // Profile States
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    district: "Akure, ONDO",
    address: "",
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Helper to resolve icon and style dynamically from category
  const resolveServiceVisual = (cat: { name: string; icon_name?: string; slug?: string }) => {
    const slug = (cat.slug || cat.name || "").toLowerCase();
    const iconName = (cat.icon_name || "").toLowerCase();

    if (slug.includes("plumb") || iconName === "wrench") {
      return {
        iconBg: "bg-[#EEF4FE]",
        iconColor: "text-[#2563EB]",
        icon: (
          <svg className="w-5 h-5 text-[#2563EB]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        ),
      };
    }
    if (slug.includes("electr") || iconName === "zap") {
      return {
        iconBg: "bg-[#FFF0E6]",
        iconColor: "text-[#EA580C]",
        icon: <Zap className="w-5 h-5 text-[#EA580C] fill-[#EA580C]" />,
      };
    }
    if (slug.includes("paint") || iconName === "brush") {
      return {
        iconBg: "bg-[#EEF2FF]",
        iconColor: "text-[#4F46E5]",
        icon: <Paintbrush className="w-5 h-5 text-[#4F46E5]" />,
      };
    }
    if (slug.includes("car") || slug.includes("auto") || iconName === "car") {
      return {
        iconBg: "bg-[#FEECEB]",
        iconColor: "text-[#E11D48]",
        icon: <Car className="w-5 h-5 text-[#E11D48] stroke-[2.2]" />,
      };
    }
    return {
      iconBg: "bg-[#E6F9F0]",
      iconColor: "text-[#059669]",
      icon: <Wrench className="w-5 h-5 text-[#059669]" />,
    };
  };

  // Dynamic Popular Services sourced strictly from API
  const [popularServices, setPopularServices] = useState<{
    id: string;
    rawId?: number;
    slug?: string;
    name: string;
    activeCount: string;
    iconBg: string;
    iconColor: string;
    icon: React.ReactNode;
  }[]>([]);

  // Top Rated Artisans loaded from API
  const [topArtisans, setTopArtisans] = useState<any[]>([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3800);
  };

  const fetchBookings = () => {
    api.jobs.getMyJobs("client").then((res) => {
      if (res.data && Array.isArray(res.data)) {
        setMyBookings(res.data);
      }
    });
  };

  useEffect(() => {
    // 1. Fetch live districts for location selector & job posting
    api.catalog.getDistricts().then((res) => {
      if (res.data && res.data.length > 0) {
        setDistricts(res.data);
        setPostJobForm((prev) => ({ ...prev, district: res.data![0].id }));
      }
    });

    // 2. Fetch live categories
    api.catalog.getCategories().then((res) => {
      if (res.data && res.data.length > 0) {
        setCategories(res.data);
        setPostJobForm((prev) => ({ ...prev, category: res.data![0].id }));

        const dynamicServices = res.data.slice(0, 6).map((cat) => {
          const visual = resolveServiceVisual(cat);
          const count = Number(cat.active_artisans_count ?? 0);
          return {
            id: String(cat.id),
            rawId: cat.id,
            slug: cat.slug,
            name: cat.name,
            activeCount: count > 0 ? `${count} ${count === 1 ? "Pro" : "Pros"} Available` : "Request Quote",
            iconBg: visual.iconBg,
            iconColor: visual.iconColor,
            icon: visual.icon,
          };
        });
        setPopularServices(dynamicServices);
      }
    });

    // 3. Fetch live artisans if available
    api.artisans.getDirectory().then((res) => {
      if (res.data && Array.isArray(res.data)) {
        const liveList = res.data.map((artisan: any, idx: number) => ({
          id: String(artisan.artisan_id || artisan.id || `artisan-${idx}`),
          name: artisan.full_name || artisan.business_name || "Verified Pro",
          trade: artisan.primary_category_name || artisan.category?.name || "Artisan Pro",
          rating: Number(artisan.rating ?? 0),
          reviewsCount: Number(artisan.reviews_count ?? 0),
          image: artisan.avatar_url || (idx % 2 === 0 ? "/images/hero-artisan.jpg" : "/images/samuel-adekunle.jpg"),
          area: artisan.district_name || artisan.district?.name || "Akure",
          verified: Boolean(artisan.is_verified),
        }));
        setTopArtisans(liveList);
      } else {
        setTopArtisans([]);
      }
    });

    // 4. Load client's live bookings, profile & conversations if authenticated
    fetchBookings();
    if (tokenStorage.getAccessToken()) {
      api.auth.getMe().then((res) => {
        if (res.data) {
          setCurrentUser(res.data);
          setProfileForm((prev) => ({
            ...prev,
            fullName: res.data?.full_name || `${res.data?.first_name || ""} ${res.data?.last_name || ""}`.trim(),
            phone: res.data?.phone_number || "",
            email: res.data?.email || "",
            address: res.data?.client_profile?.default_area || prev.address,
          }));
        }
      });

      api.messaging.getConversations("client").then((res) => {
        if (res.data && Array.isArray(res.data)) {
          const mapped: ConversationItem[] = res.data.map((c: any) => ({
            id: String(c.id),
            proName: c.artisan_name || "Akure Artisan",
            trade: c.job_title ? `Re: ${c.job_title}` : "Verified Pro",
            area: "Akure, ONDO",
            avatar: "/images/samuel-adekunle.jpg",
            online: true,
            unread: Number(c.unread_count || 0),
            phone: c.artisan_phone || "",
            lastMessage: c.last_message || "Start a conversation",
            lastTime: new Date(c.updated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            messages: [],
          }));
          setConversations(mapped);
          if (initialConversationId) {
            const match = mapped.find((item) => item.id === String(initialConversationId));
            if (match) {
              setActiveTab("messages");
              handleOpenConversation(match);
            }
          }
        }
      });
    }
  }, []);

  const handleSelectDistrict = (d: { id: number; name: string }) => {
    setSelectedDistrictName(`${d.name}, ONDO`);
    setIsDistrictDropdownOpen(false);
    api.artisans.getDirectory({ district: d.id }).then((res) => {
      if (res.data && Array.isArray(res.data)) {
        const filteredList = res.data.map((artisan: any, idx: number) => ({
          id: String(artisan.artisan_id || artisan.id || `artisan-${idx}`),
          name: artisan.full_name || artisan.business_name || "Verified Pro",
          trade: artisan.primary_category_name || artisan.category?.name || "Artisan Pro",
          rating: Number(artisan.rating ?? 4.8),
          reviewsCount: Number(artisan.reviews_count ?? 0),
          image: artisan.avatar_url || (idx % 2 === 0 ? "/images/hero-artisan.jpg" : "/images/samuel-adekunle.jpg"),
          area: artisan.district_name || artisan.district?.name || d.name,
          verified: Boolean(artisan.is_verified),
        }));
        setTopArtisans(filteredList);
      } else {
        setTopArtisans([]);
      }
    });
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postJobForm.title.trim() || !postJobForm.description.trim()) {
      showToast("Please enter a title and description for the task.");
      return;
    }

    setIsSubmittingJob(true);
    const res = await api.jobs.postJob({
      title: postJobForm.title.trim(),
      category: Number(postJobForm.category),
      district: Number(postJobForm.district),
      description: postJobForm.description.trim(),
      address: postJobForm.address.trim() || "Akure Central",
      urgency: postJobForm.urgency,
      budget_min: postJobForm.budget_min,
      budget_max: postJobForm.budget_max,
    });
    setIsSubmittingJob(false);

    if (res.error) {
      showToast(`Submission failed: ${res.error}`);
    } else {
      showToast(`✓ Job "${postJobForm.title}" posted! Vetted artisans in Akure will send bids.`);
      setIsPostJobModalOpen(false);
      setPostJobForm({
        title: "",
        category: categories[0]?.id || 1,
        district: districts[0]?.id || 1,
        description: "",
        address: "",
        urgency: "medium",
        budget_min: "12000",
        budget_max: "25000",
      });
      fetchBookings();
      setActiveTab("bookings");
    }
  };

  const handleAcceptQuote = async (jobId: string | number, quoteId: string | number, artisanName: string) => {
    const res = await api.quotes.acceptQuote(jobId, quoteId);
    if (res.error) {
      showToast(`Acceptance error: ${res.error}`);
    } else {
      showToast(`✓ Accepted quote from ${artisanName}! Phone and direct dispatch unlocked.`);
      fetchBookings();
    }
  };

  const handleOpenConversation = async (conv: ConversationItem) => {
    setActiveConversation(conv);
    if (!tokenStorage.getAccessToken()) return;
    const res = await api.messaging.getMessages(conv.id);
    if (res.data && Array.isArray(res.data)) {
      const meId = tokenStorage.getUser()?.id;
      const mappedMsgs: MessageItem[] = res.data.map((m: any) => ({
        id: String(m.id),
        sender: m.sender === meId ? "me" : "pro",
        text: m.text,
        time: new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        messageType: m.message_type === "offer" ? "offer" : "text",
        offerPrice: m.offer_price !== null && m.offer_price !== undefined ? Number(m.offer_price) : null,
        offerEta: m.offer_eta || "",
        offerStatus: m.offer_status || "none",
        offerJob: m.offer_job ?? null,
      }));
      setActiveConversation((prev) =>
        prev && prev.id === conv.id ? { ...prev, unread: 0, messages: mappedMsgs } : prev
      );
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, unread: 0, messages: mappedMsgs } : c))
      );
      window.dispatchEvent(new CustomEvent("akure:refresh_unread"));
    }
  };

  useEffect(() => {
    if (!initialConversationId) return;
    const match = conversations.find((item) => item.id === String(initialConversationId));
    if (match && activeConversationRef.current?.id !== match.id) {
      setActiveTab("messages");
      handleOpenConversation(match);
    }
  }, [initialConversationId, conversations.length]);

  useEffect(() => {
    const refreshClientConversations = () => {
      if (!tokenStorage.getAccessToken()) return;
      api.messaging.getConversations("client").then((res) => {
        if (res.data && Array.isArray(res.data)) {
          setConversations((prev) =>
            res.data!.map((c: any) => {
              const existing = prev.find((p) => p.id === String(c.id));
              return {
                id: String(c.id),
                proName: c.artisan_name || existing?.proName || "Akure Artisan",
                trade: c.job_title ? `Re: ${c.job_title}` : existing?.trade || "Verified Pro",
                area: "Akure, ONDO",
                avatar: existing?.avatar || "/images/samuel-adekunle.jpg",
                online: true,
                unread:
                  activeTabRef.current === "messages" &&
                  activeConversationRef.current?.id === String(c.id)
                    ? 0
                    : Number(c.unread_count || 0),
                phone: existing?.phone || "",
                lastMessage: c.last_message || "Start a conversation",
                lastTime: new Date(c.updated_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
                messages: existing?.messages || [],
              };
            })
          );
        }
      });
    };

    const onRealtimeMessage = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      const msg = payload?.message;
      if (!msg) return;
      const convoId = String(payload.conversation_id);
      const meId = String(tokenStorage.getUser()?.id ?? "");
      const isMine = String(msg.sender) === meId;
      // Ignore artisan-side messages sent *to* the current user's artisan inbox when acting as artisan
      if (!isMine && payload.recipient_role && payload.recipient_role !== "client") {
        return;
      }

      const newMsg: MessageItem = {
        id: String(msg.id),
        sender: isMine ? "me" : "pro",
        text: msg.text || "",
        time: msg.created_at
          ? new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : "Just now",
        messageType: msg.message_type === "offer" ? "offer" : "text",
        offerPrice: msg.offer_price !== null && msg.offer_price !== undefined ? Number(msg.offer_price) : null,
        offerEta: msg.offer_eta || "",
        offerStatus: msg.offer_status || "none",
        offerJob: msg.offer_job ?? null,
      };

      const isCurrentlyOpen =
        activeTabRef.current === "messages" && activeConversationRef.current?.id === convoId;

      if (isCurrentlyOpen) {
        setActiveConversation((prev) => {
          if (!prev || prev.id !== convoId) return prev;
          if (prev.messages.some((m) => m.id === newMsg.id)) return prev;
          return { ...prev, unread: 0, messages: [...prev.messages, newMsg] };
        });
        if (!isMine) {
          api.messaging.markRead(convoId).then(() => {
            window.dispatchEvent(new CustomEvent("akure:refresh_unread"));
          });
        }
      }

      setConversations((prev) => {
        const exists = prev.some((c) => c.id === convoId);
        if (!exists) {
          refreshClientConversations();
          return prev;
        }
        return prev.map((c) => {
          if (c.id !== convoId) return c;
          const alreadyHas = c.messages.some((m) => m.id === newMsg.id);
          return {
            ...c,
            lastMessage: newMsg.text,
            lastTime: newMsg.time,
            unread: isCurrentlyOpen || isMine ? 0 : (alreadyHas ? c.unread : c.unread + 1),
            messages: alreadyHas ? c.messages : [...c.messages, newMsg],
          };
        });
      });
    };

    const onMessagesRead = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      const convoId = String(payload?.conversation_id ?? "");
      const readerId = String(payload?.reader_id ?? "");
      const meId = String(tokenStorage.getUser()?.id ?? "");
      if (readerId === meId && convoId) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convoId ? { ...c, unread: 0 } : c))
        );
      }
    };

    const onOfferUpdated = (e: Event) => {
      const payload = (e as CustomEvent).detail;
      const msg = payload?.message;
      if (!msg) return;
      const convoId = String(payload.conversation_id);
      setActiveConversation((prev) =>
        prev && prev.id === convoId
          ? {
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === String(msg.id) ? { ...m, offerStatus: msg.offer_status } : m
              ),
            }
          : prev
      );
    };

    window.addEventListener("akure:realtime_message", onRealtimeMessage);
    window.addEventListener("akure:messages_read", onMessagesRead);
    window.addEventListener("akure:offer_updated", onOfferUpdated);
    return () => {
      window.removeEventListener("akure:realtime_message", onRealtimeMessage);
      window.removeEventListener("akure:messages_read", onMessagesRead);
      window.removeEventListener("akure:offer_updated", onOfferUpdated);
    };
  }, []);

  const handleRespondOffer = async (messageId: string, action: "accept" | "decline") => {
    const res =
      action === "accept"
        ? await api.messaging.acceptOffer(messageId)
        : await api.messaging.declineOffer(messageId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast(
      action === "accept"
        ? "✓ Custom Offer accepted! Booking created and artisan assigned."
        : "Custom Offer declined."
    );
    if (activeConversation) {
      await handleOpenConversation(activeConversation);
    }
    fetchBookings();
  };

  const handleStartChatWithArtisan = async (
    artisanId: number,
    jobId: number,
    artisanName: string
  ) => {
    if (!artisanId) return;
    const res = await api.messaging.startConversation(artisanId, jobId, "artisan");
    if (res.error || !res.data) {
      showToast(res.error || "Could not start conversation.");
      return;
    }
    const c = res.data;
    const convItem: ConversationItem = {
      id: String(c.id),
      proName: c.artisan_name || artisanName || "Akure Artisan",
      trade: "Verified Pro",
      area: "Akure, ONDO",
      avatar: "/images/samuel-adekunle.jpg",
      online: true,
      unread: 0,
      phone: c.artisan_phone || "",
      lastMessage: c.last_message || "Start a conversation",
      lastTime: "Now",
      messages: [],
    };
    setConversations((prev) =>
      prev.some((x) => x.id === convItem.id) ? prev : [convItem, ...prev]
    );
    setActiveTab("messages");
    handleOpenConversation(convItem);
  };

  const handleCompleteJob = async (job: any) => {
    const res = await api.jobs.completeJob(job.id);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast("✓ Job marked completed and payment released to artisan wallet!");
    fetchBookings();
    if (job.assigned_artisan) {
      const acceptedQuote = job.quotes?.find((q: any) => q.status === "accepted");
      setReviewTarget({
        artisanId: job.assigned_artisan,
        artisanName: acceptedQuote?.artisan_name || "your Artisan",
        jobId: job.id,
      });
    }
  };

  const handleCancelJob = async (jobId: number) => {
    const res = await api.jobs.cancelJob(jobId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast("Booking request cancelled.");
    fetchBookings();
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeTarget || !disputeDetails.trim()) return;
    setIsSubmittingDispute(true);
    const res = await api.jobs.openDispute(disputeTarget.id, {
      reason: disputeReason,
      details: disputeDetails.trim(),
    });
    setIsSubmittingDispute(false);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setDisputeTarget(null);
    setDisputeDetails("");
    showToast("Dispute opened. Our Akure operations team will review it.");
    fetchBookings();
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setIsSubmittingReview(true);
    const res = await api.artisans.submitReview(reviewTarget.artisanId, {
      rating: reviewRating,
      comment: reviewComment.trim(),
      job: reviewTarget.jobId,
    });
    setIsSubmittingReview(false);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast("✓ Thank you! Your verified review has been published.");
    setReviewTarget(null);
    setReviewComment("");
    setReviewRating(5);
  };

  useEffect(() => {
    const user = tokenStorage.getUser();
    if (user) {
      setCurrentUser(user);
      const name =
        user.full_name ||
        `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
        "";
      setProfileForm({
        fullName: name,
        phone: user.phone_number || "",
        email: user.email || "",
        district: selectedDistrictName,
        address: user.client_profile?.default_area || "",
      });
    }
  }, [selectedDistrictName]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessageText.trim() || !activeConversation) return;

    const text = newMessageText.trim();
    setNewMessageText("");

    let createdMsg: any = null;
    if (tokenStorage.getAccessToken()) {
      const res = await api.messaging.sendMessage(activeConversation.id, text);
      if (res.error) {
        showToast(res.error);
        return;
      }
      createdMsg = res.data;
    }

    const userMsg: MessageItem = {
      id: createdMsg?.id ? String(createdMsg.id) : `msg-${Date.now()}`,
      sender: "me",
      text: createdMsg?.text || text,
      time: createdMsg?.created_at
        ? new Date(createdMsg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedConvs = conversations.map((c) =>
      c.id === activeConversation.id
        ? {
            ...c,
            lastMessage: userMsg.text,
            lastTime: userMsg.time,
            unread: 0,
            messages: c.messages.some((m) => m.id === userMsg.id) ? c.messages : [...c.messages, userMsg],
          }
        : c
    );

    setConversations(updatedConvs);
    setActiveConversation((prev) => {
      if (!prev) return null;
      if (prev.messages.some((m) => m.id === userMsg.id)) return prev;
      return { ...prev, messages: [...prev.messages, userMsg] };
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    const parts = profileForm.fullName.trim().split(" ").filter(Boolean);
    const res = await api.artisans.updateProfile({
      first_name: parts[0] || "",
      last_name: parts.slice(1).join(" ") || "",
      phone_number: profileForm.phone.trim(),
      default_area: profileForm.address.trim(),
    });
    setIsSavingProfile(false);
    if (res.error) {
      showToast(res.error);
      return;
    }
    if (res.data) {
      tokenStorage.setUser(res.data);
      setCurrentUser(res.data);
    }
    setIsEditingProfile(false);
    showToast("✓ Profile information updated successfully.");
  };

  const filteredConversations = conversations.filter((c) => {
    const q = messagesSearch.toLowerCase().trim();
    const matchesQuery =
      q === "" ||
      c.proName.toLowerCase().includes(q) ||
      c.trade.toLowerCase().includes(q) ||
      c.lastMessage.toLowerCase().includes(q);

    const matchesFilter =
      messagesFilter === "all" || (messagesFilter === "unread" && c.unread > 0);

    return matchesQuery && matchesFilter;
  });

  const homeQuery = searchQuery.toLowerCase().trim();
  const filteredPopularServices = homeQuery
    ? popularServices.filter((s) => s.name.toLowerCase().includes(homeQuery))
    : popularServices;
  const filteredTopArtisans = homeQuery
    ? topArtisans.filter(
        (a) =>
          a.name.toLowerCase().includes(homeQuery) ||
          a.trade.toLowerCase().includes(homeQuery) ||
          a.area.toLowerCase().includes(homeQuery)
      )
    : topArtisans;
  const ratedArtisans = topArtisans.filter((a) => a.rating > 0);
  const averageDirectoryRating =
    ratedArtisans.length > 0
      ? (ratedArtisans.reduce((sum, a) => sum + a.rating, 0) / ratedArtisans.length).toFixed(1)
      : "—";

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#F7F8FC] select-none">
      {/* Scrollable Content Container */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-0 sm:px-2 pt-2 pb-6">
        {/* =========================================================================
            1. CLIENT TOOLBAR: District Selector & Quick View Tabs
            ========================================================================= */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-2 border-b border-[#E2E8F0]">
          {/* Location Selector (Akure, ONDO Nigeria) with dynamic dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDistrictDropdownOpen(!isDistrictDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#EA580C]/50 shadow-2xs transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-[#FFF4E8] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-[#EA580C] stroke-[2.3]" />
              </div>
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-1">
                  <span className="text-[13px] font-bold text-[#0A192F] leading-tight">
                    {selectedDistrictName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B] stroke-[2.5]" />
                </div>
                <span className="text-[10.5px] font-medium text-[#64748B] leading-none">
                  Ondo State, Nigeria
                </span>
              </div>
            </button>

            {isDistrictDropdownOpen && (
              <div className="absolute top-full left-0 mt-1.5 w-56 bg-white rounded-2xl shadow-xl border border-[#E2E8F0] py-1.5 z-50 animate-fade-in max-h-60 overflow-y-auto no-scrollbar">
                <div className="px-3.5 py-1.5 text-[10px] font-bold text-[#64748B] uppercase tracking-wider border-b border-gray-100">
                  Select Akure District
                </div>
                {districts.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleSelectDistrict(d)}
                    className="w-full px-3.5 py-2 text-left text-[12.5px] font-semibold text-[#0A192F] hover:bg-[#FFF4E8] hover:text-[#EA580C] transition-colors flex items-center justify-between cursor-pointer"
                  >
                    <span>{d.name}</span>
                    {selectedDistrictName.startsWith(d.name) && (
                      <Check className="w-3.5 h-3.5 text-[#EA580C]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Desktop Quick View Switcher (Discover, Bookings, Messages, Profile) */}
          <div className="hidden md:flex items-center gap-1.5 bg-white border border-[#E2E8F0] p-1 rounded-xl shadow-2xs">
            {[
              { id: "home" as const, label: "Discover", icon: HomeIcon },
              { id: "bookings" as const, label: `Bookings (${myBookings.length})`, icon: Calendar },
              { id: "messages" as const, label: "Messages", icon: MessageSquare },
              { id: "profile" as const, label: "Account", icon: User },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#0A192F] text-white shadow-xs"
                      : "text-[#64748B] hover:text-[#0A192F] hover:bg-[#F8FAFC]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === "messages" && totalUnreadMessages > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold leading-none tabular-nums">
                      {totalUnreadMessages}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            VIEW 1: BOOKINGS FEED OR VIEW 2: HOME DISCOVERY FEED
            ========================================================================= */}
        {activeTab === "bookings" ? (
          <div className="mt-3 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-extrabold text-[#06203D] tracking-tight">
                  My Service Requests
                </h3>
                <p className="text-[10px] text-[#64748B]">
                  Jobs posted in Akure & quotes received
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPostJobModalOpen(true)}
                className="bg-[#FF8617] hover:bg-[#E06D05] text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>New Job</span>
              </button>
            </div>

            {myBookings.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-[#E5E7EB] shadow-xs flex flex-col items-center mt-2">
                <div className="w-12 h-12 rounded-full bg-[#FFF4E8] flex items-center justify-center text-[#FF8617] mb-2">
                  <Calendar className="w-6 h-6 stroke-[2]" />
                </div>
                <h4 className="text-[13px] font-bold text-[#06203D]">
                  No Active Bookings Yet
                </h4>
                <p className="text-[10.5px] text-[#64748B] mt-1 max-w-[240px]">
                  Post a task (plumbing, electrical, AC repair) to get bids from verified Akure artisans.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPostJobModalOpen(true)}
                  className="mt-3 bg-[#FF8617] hover:bg-[#E06D05] text-white text-[11.5px] font-bold px-4 py-2 rounded-xl shadow-xs cursor-pointer"
                >
                  Post Your First Task
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {myBookings.map((job) => (
                  <div
                    key={job.id}
                    className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-xs flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[9px] font-extrabold text-[#FF8617] uppercase tracking-wider">
                          {job.district_name || "Akure"} • {job.category_name || "Service"}
                        </span>
                        <h4 className="text-[13px] font-extrabold text-[#06203D] leading-tight">
                          {job.title}
                        </h4>
                      </div>
                      <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                        job.status === "completed"
                          ? "bg-[#EEF4FE] text-[#2563EB]"
                          : job.status === "in_progress" || job.status === "assigned"
                          ? "bg-[#E6F9F0] text-[#10B981]"
                          : job.status === "disputed"
                          ? "bg-red-50 text-red-600"
                          : job.status === "cancelled"
                          ? "bg-gray-100 text-[#64748B]"
                          : "bg-[#FFF0E6] text-[#EA580C]"
                      }`}>
                        {job.status === "completed"
                          ? "Completed"
                          : job.status === "in_progress"
                          ? "In Progress"
                          : job.status === "assigned"
                          ? "Assigned"
                          : job.status === "disputed"
                          ? "Disputed"
                          : job.status === "cancelled"
                          ? "Cancelled"
                          : "Open for Bids"}
                      </span>
                    </div>

                    <p className="text-[10.5px] text-[#64748B] line-clamp-2">
                      {job.description}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-[#475569] pt-1 border-t border-gray-100">
                      <span>Budget: ₦{Number(job.budget_min || 10000).toLocaleString()} – ₦{Number(job.budget_max || 25000).toLocaleString()}</span>
                      <span className="font-semibold text-[#06203D]">
                        {job.quotes?.length || 0} Quotes Received
                      </span>
                    </div>

                    {/* Incoming Quotes List */}
                    {Array.isArray(job.quotes) && job.quotes.length > 0 && (
                      <div className="mt-1 flex flex-col gap-1.5 pt-1 border-t border-gray-100">
                        <span className="text-[9.5px] font-extrabold text-[#06203D]">
                          Artisan Bids:
                        </span>
                        {job.quotes.map((q: any) => (
                          <div
                            key={q.id}
                            className="bg-[#F8FAFC] rounded-xl p-2 border border-[#E2E8F0] flex items-center justify-between gap-2"
                          >
                            <div className="flex flex-col">
                              <span className="text-[11px] font-extrabold text-[#06203D]">
                                {q.artisan_name || q.business_name || "Artisan"}
                              </span>
                              <span className="text-[9.5px] text-[#64748B]">
                                ETA: {q.eta} • &quot;{q.pitch}&quot;
                              </span>
                              <span className="text-[11px] font-extrabold text-[#10B981]">
                                ₦{Number(q.price).toLocaleString()}
                              </span>
                            </div>

                            {q.status === "accepted" ? (
                              <span className="bg-[#E6F9F0] text-[#10B981] text-[9.5px] font-extrabold px-2 py-1 rounded-lg shrink-0">
                                ✓ Accepted
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAcceptQuote(job.id, q.id, q.artisan_name || "Artisan")}
                                className="bg-[#10B981] hover:bg-[#059669] text-white text-[10px] font-bold px-2.5 py-1 rounded-lg shrink-0 transition-colors shadow-2xs cursor-pointer"
                              >
                                Accept Bid
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Assigned / Completed Action Bar */}
                    {(job.status === "assigned" || job.status === "in_progress") && job.assigned_artisan && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={() =>
                            handleStartChatWithArtisan(
                              job.assigned_artisan,
                              job.id,
                              job.quotes?.find((q: any) => q.status === "accepted")?.artisan_name || "Artisan"
                            )
                          }
                          className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-gray-100 text-[#0A192F] text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Chat with Pro</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCompleteJob(job)}
                          className="px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Completed &amp; Release Payment</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDisputeTarget({ id: job.id, title: job.title })}
                          className="px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-[11px] font-bold cursor-pointer"
                        >
                          Report Issue
                        </button>
                      </div>
                    )}

                    {job.status === "open" && (
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => handleCancelJob(job.id)}
                          className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                        >
                          Cancel Request
                        </button>
                      </div>
                    )}

                    {job.status === "completed" && job.assigned_artisan && (
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <span className="text-[11px] font-bold text-[#16A34A]">✓ Completed &amp; Paid</span>
                        <button
                          type="button"
                          onClick={() =>
                            setReviewTarget({
                              artisanId: job.assigned_artisan,
                              artisanName:
                                job.quotes?.find((q: any) => q.status === "accepted")?.artisan_name || "Artisan",
                              jobId: job.id,
                            })
                          }
                          className="px-3 py-1 rounded-lg bg-[#FFF7ED] text-[#EA580C] text-[11px] font-bold hover:bg-[#FFEDD5] cursor-pointer"
                        >
                          Leave a Review ★
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === "messages" ? (
          <div className="mt-2.5 flex flex-col gap-3">
            {activeConversation ? (
              // Active Conversation Thread View
              <div className="flex flex-col h-full animate-fade-in">
                {/* Chat Header */}
                <div className="bg-white rounded-2xl p-2.5 border border-[#F0F2F5] shadow-xs flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setActiveConversation(null)}
                      className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-[#06203D] cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                    </button>
                    <div className="relative w-9 h-9 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-black/5">
                      <Image
                        src={activeConversation.avatar}
                        alt={activeConversation.proName}
                        fill
                        className="object-cover"
                      />
                      {activeConversation.online && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] border border-white absolute bottom-0 right-0" />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-[12.5px] font-extrabold text-[#06203D] truncate">
                          {activeConversation.proName}
                        </span>
                        <CheckCircle2 className="w-3 h-3 text-[#2563EB] fill-[#2563EB] text-white shrink-0" />
                      </div>
                      <span className="text-[9.5px] text-[#64748B] truncate">
                        {activeConversation.trade} • {activeConversation.area}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeConversation.phone && (
                      <button
                        type="button"
                        onClick={() => window.open(`tel:${activeConversation.phone}`)}
                        className="w-8 h-8 rounded-xl bg-[#EEF4FE] hover:bg-[#E0ECFF] flex items-center justify-center text-[#2563EB] cursor-pointer"
                        title="Call Pro"
                      >
                        <Phone className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!activeConversation.phone) {
                          showToast("Artisan phone number is not available on this thread.");
                          return;
                        }
                        const cleanPhone = activeConversation.phone.replace(/\D/g, "").replace(/^0/, "234");
                        window.open(`https://wa.me/${cleanPhone}`, "_blank");
                      }}
                      className="w-8 h-8 rounded-xl bg-[#E6F9F0] hover:bg-[#D1F4E4] flex items-center justify-center text-[#16A34A] cursor-pointer"
                      title="WhatsApp"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.196 8.196 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08 0 1.23.89 2.42 1.02 2.59.13.17 1.76 2.69 4.26 3.77.6.26 1.06.41 1.42.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.18-.48-.3" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Message Stream */}
                <div className="flex flex-col gap-2.5 py-2 max-h-[360px] overflow-y-auto no-scrollbar px-1">
                  <div className="text-center my-1">
                    <span className="text-[9px] font-bold text-[#94A3B8] bg-gray-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                      Verified Akure Conversation
                    </span>
                  </div>

                  {activeConversation.messages.map((m) =>
                    m.messageType === "offer" ? (
                      <div
                        key={m.id}
                        className={`flex flex-col ${m.sender === "me" ? "items-end" : "items-start"}`}
                      >
                        <div className="w-[88%] sm:w-[78%] rounded-2xl p-3 bg-white border-2 border-[#EA580C]/40 shadow-xs space-y-2">
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-gray-100">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                              Custom Service Offer
                            </span>
                            <span
                              className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                                m.offerStatus === "accepted"
                                  ? "bg-[#E6F9F0] text-[#16A34A]"
                                  : m.offerStatus === "declined"
                                  ? "bg-red-50 text-red-600"
                                  : "bg-[#FFF0E6] text-[#EA580C]"
                              }`}
                            >
                              {m.offerStatus === "accepted"
                                ? "✓ Offer Accepted"
                                : m.offerStatus === "declined"
                                ? "Declined"
                                : "Pending Your Decision"}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[#06203D] leading-relaxed">{m.text}</p>
                          <div className="flex items-center justify-between bg-[#F8FAFC] rounded-xl px-2.5 py-2">
                            <div>
                              <span className="text-[9px] text-[#64748B] block">Offer Total</span>
                              <span className="text-[14px] font-extrabold text-[#06203D] tabular-nums">
                                ₦{(m.offerPrice || 0).toLocaleString()}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[9px] text-[#64748B] block">Delivery ETA</span>
                              <span className="text-[11px] font-bold text-[#06203D]">
                                {m.offerEta || "As discussed"}
                              </span>
                            </div>
                          </div>
                          {m.sender === "pro" && m.offerStatus === "pending" && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleRespondOffer(m.id, "decline")}
                                className="flex-1 py-1.5 rounded-xl border border-[#E2E8F0] text-[#475569] text-[11px] font-bold hover:bg-gray-50 cursor-pointer"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRespondOffer(m.id, "accept")}
                                className="flex-1 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold shadow-2xs cursor-pointer"
                              >
                                Accept Offer
                              </button>
                            </div>
                          )}
                        </div>
                        <span className="text-[8.5px] text-[#94A3B8] mt-0.5 px-1 font-medium">
                          {m.time}
                        </span>
                      </div>
                    ) : (
                      <div
                        key={m.id}
                        className={`flex flex-col ${m.sender === "me" ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed shadow-2xs ${
                            m.sender === "me"
                              ? "bg-[#06203D] text-white rounded-br-xs"
                              : "bg-white text-[#06203D] border border-[#E2E8F0] rounded-bl-xs"
                          }`}
                        >
                          <p>{m.text}</p>
                        </div>
                        <span className="text-[8.5px] text-[#94A3B8] mt-0.5 px-1 font-medium">
                          {m.time}
                        </span>
                      </div>
                    )
                  )}
                </div>

                {/* Quick Prompts */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 mt-1">
                  {["When can you arrive?", "Can you provide a quote?", "Address verified."].map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setNewMessageText(prompt)}
                      className="px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] text-[9.5px] text-[#475569] font-medium shrink-0 hover:bg-gray-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {/* Message Input Box */}
                <form
                  onSubmit={handleSendMessage}
                  className="mt-1.5 flex items-center gap-2 bg-white rounded-2xl border border-[#E2E8F0] p-1.5 shadow-xs focus-within:border-[#FF8617]"
                >
                  <input
                    type="text"
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    placeholder={`Reply to ${activeConversation.proName.split(" ")[0]}...`}
                    className="flex-1 bg-transparent px-2.5 text-[12px] text-[#06203D] outline-none font-medium placeholder-[#94A3B8]"
                  />
                  <button
                    type="submit"
                    disabled={!newMessageText.trim()}
                    className="w-8 h-8 rounded-xl bg-[#FF8617] disabled:opacity-40 text-white flex items-center justify-center cursor-pointer transition-all shrink-0 hover:bg-[#E06D05]"
                  >
                    <Send className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </form>
              </div>
            ) : (
              // Conversations List
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[15px] font-extrabold text-[#06203D] tracking-tight">
                      Direct Messages
                    </h3>
                    <p className="text-[10px] text-[#64748B]">
                      Real-time chat with quoted craftspeople in Akure
                    </p>
                  </div>
                  <span className="bg-[#E0ECFF] text-[#2563EB] text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                    {conversations.reduce((acc, c) => acc + c.unread, 0)} new
                  </span>
                </div>

                {/* Search Bar */}
                <div className="h-[40px] bg-white border border-[#E2E8F0] rounded-2xl flex items-center px-3 gap-2 shadow-2xs focus-within:border-[#FF8617]">
                  <Search className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                  <input
                    type="text"
                    value={messagesSearch}
                    onChange={(e) => setMessagesSearch(e.target.value)}
                    placeholder="Search artisan or conversation..."
                    className="w-full bg-transparent text-[11.5px] text-[#06203D] font-medium outline-none placeholder-[#94A3B8]"
                  />
                  {messagesSearch && (
                    <button type="button" onClick={() => setMessagesSearch("")}>
                      <X className="w-3.5 h-3.5 text-[#94A3B8]" />
                    </button>
                  )}
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {(["all", "unread"] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setMessagesFilter(filter)}
                      className={`px-3 py-1 rounded-full text-[10.5px] font-bold capitalize transition-all cursor-pointer ${
                        messagesFilter === filter
                          ? "bg-[#0A192F] text-white shadow-xs"
                          : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50"
                      }`}
                    >
                      {filter === "all" ? "All Chats" : "Unread Only"}
                    </button>
                  ))}
                </div>

                {/* Conversations Feed */}
                <div className="flex flex-col gap-2 mt-1">
                  {filteredConversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => handleOpenConversation(conv)}
                      className="bg-white rounded-2xl p-3 border border-[#F0F2F5] hover:border-[#FF8617] shadow-xs flex items-center gap-3 transition-all cursor-pointer"
                    >
                      <div className="relative w-11 h-11 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-black/5">
                        <Image src={conv.avatar} alt={conv.proName} fill className="object-cover" />
                        {conv.online && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] border-2 border-white absolute bottom-0 right-0" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12.5px] font-extrabold text-[#06203D] truncate">
                            {conv.proName}
                          </span>
                          <span className="text-[9px] text-[#94A3B8] font-medium shrink-0">
                            {conv.lastTime}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[9.5px] font-bold text-[#FF8617]">
                            {conv.trade}
                          </span>
                          <span className="text-[9px] text-[#94A3B8]">•</span>
                          <span className="text-[9px] text-[#64748B]">{conv.area}</span>
                        </div>
                        <p className="text-[10.5px] text-[#64748B] font-medium truncate mt-0.5">
                          {conv.lastMessage}
                        </p>
                      </div>

                      {conv.unread > 0 && (
                        <span className="w-5 h-5 rounded-full bg-[#EA580C] text-white text-[9.5px] font-extrabold flex items-center justify-center shrink-0 shadow-2xs">
                          {conv.unread}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : activeTab === "profile" ? (
          <div className="mt-2.5 flex flex-col gap-3 pb-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-extrabold text-[#06203D] tracking-tight">
                  Client Profile
                </h3>
                <p className="text-[10px] text-[#64748B]">
                  Manage personal details, addresses & preferences
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingProfile(!isEditingProfile)}
                className="bg-white border border-[#E2E8F0] hover:bg-gray-50 text-[#06203D] text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#FF8617]" />
                <span>{isEditingProfile ? "Close" : "Edit Profile"}</span>
              </button>
            </div>

            {/* Profile Hero Card */}
            <div className="bg-gradient-to-br from-[#06203D] via-[#0A192F] to-[#132B4C] text-white rounded-3xl p-4 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#FF8617]/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center gap-3 relative z-10">
                <div className="relative w-14 h-14 rounded-2xl overflow-hidden border-2 border-white/20 bg-white/10 shrink-0 shadow-xs">
                  <Image
                    src="/images/hero-artisan.jpg"
                    alt={profileForm.fullName}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-[#10B981] border-2 border-[#06203D] flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-[15px] font-extrabold truncate">
                      {profileForm.fullName}
                    </h4>
                  </div>
                  <span className="text-[10.5px] text-gray-300 font-medium block truncate">
                    {profileForm.phone}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="bg-[#FF8617] text-white text-[8.5px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Verified Client
                    </span>
                    <span className="text-[9px] text-gray-400">
                      Akure, Ondo
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Metrics */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/10 text-center">
                <div className="flex flex-col">
                  <span className="text-[14px] font-black text-[#FF8617]">
                    {myBookings.length}
                  </span>
                  <span className="text-[9px] text-gray-300 font-medium">Jobs Posted</span>
                </div>
                <div className="flex flex-col border-x border-white/10">
                  <span className="text-[14px] font-black text-white">
                    {myBookings.filter((b) => b.status === "in_progress" || b.status === "assigned").length}
                  </span>
                  <span className="text-[9px] text-gray-300 font-medium">Active Hires</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[14px] font-black text-[#10B981]">
                    {myBookings.filter((b) => b.status === "completed").length}
                  </span>
                  <span className="text-[9px] text-gray-300 font-medium">Completed</span>
                </div>
              </div>
            </div>

            {/* Profile Edit Form Drawer (if open) */}
            {isEditingProfile && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white rounded-2xl p-4 border border-[#FF8617] shadow-sm flex flex-col gap-3 animate-fade-in"
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <span className="text-[12px] font-extrabold text-[#06203D]">
                    Edit Account Details
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="text-gray-400 hover:text-black cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-[#64748B]">Full Name</label>
                  <input
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-[12px] text-[#06203D] font-semibold outline-none focus:border-[#FF8617]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-[#64748B]">Phone Number</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-[12px] text-[#06203D] font-semibold outline-none focus:border-[#FF8617]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-[#64748B]">Primary Akure Address</label>
                  <input
                    type="text"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-[12px] text-[#06203D] font-semibold outline-none focus:border-[#FF8617]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="bg-[#06203D] hover:bg-[#0A192F] text-white text-[11.5px] font-bold py-2 rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isSavingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Save Changes</span>
                </button>
              </form>
            )}

            {/* Quick Actions & Preferences */}
            <div className="bg-white rounded-2xl border border-[#F0F2F5] p-2 shadow-xs flex flex-col divide-y divide-gray-100">
              <div className="p-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#FFF4E8] text-[#FF8617] flex items-center justify-center">
                    <MapPin className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11.5px] font-bold text-[#06203D]">Primary District</span>
                    <span className="text-[9.5px] text-[#64748B]">{selectedDistrictName}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDistrictDropdownOpen(true)}
                  className="text-[#FF8617] text-[10.5px] font-bold hover:underline cursor-pointer"
                >
                  Change
                </button>
              </div>

              <div className="p-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#EEF4FE] text-[#2563EB] flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11.5px] font-bold text-[#06203D]">Account Verification</span>
                    <span className="text-[9.5px] text-[#64748B]">
                      {currentUser?.email_verified
                        ? currentUser?.is_verified
                          ? "Email & Identity Verified"
                          : "Email Verified"
                        : "Email Verification Pending"}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full ${
                    currentUser?.email_verified
                      ? "bg-[#E6F9F0] text-[#10B981]"
                      : "bg-[#FFF0E6] text-[#EA580C]"
                  }`}
                >
                  {currentUser?.email_verified ? "Verified" : "Pending"}
                </span>
              </div>

              <div className="p-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#F1F5F9] text-[#475569] flex items-center justify-center">
                    <Bell className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11.5px] font-bold text-[#06203D]">Real-Time Alerts</span>
                    <span className="text-[9.5px] text-[#64748B]">Instant in-app chat &amp; quote alerts</span>
                  </div>
                </div>
                <span className="text-[#2563EB] text-[10px] font-extrabold">Live</span>
              </div>
            </div>

            {/* Switch to Artisan Pro Mode Button */}
            <div className="bg-gradient-to-r from-[#FFF4E8] to-[#FFEBD8] border border-[#FED7AA] rounded-2xl p-3 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF8617] text-white flex items-center justify-center shadow-2xs">
                  <Wrench className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[11.5px] font-extrabold text-[#06203D]">
                    Are you a Craftsperson?
                  </span>
                  <span className="text-[9.5px] text-[#64748B]">
                    Switch to Artisan Pro dashboard to receive jobs
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate?.("artisan-dashboard")}
                className="bg-[#06203D] hover:bg-[#0A192F] text-white text-[10.5px] font-bold px-3 py-1.5 rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
              >
                Pro Mode
              </button>
            </div>

            {/* Help & Support & Sign Out */}
            <div className="flex flex-col gap-2 mt-1">
              <button
                type="button"
                onClick={() => window.open("tel:08002587342")}
                className="w-full bg-white border border-[#E2E8F0] hover:bg-gray-50 rounded-2xl p-2.5 flex items-center justify-between text-[11px] font-bold text-[#475569] shadow-2xs transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#64748B]" />
                  <span>Akure HandiConnect Help Desk</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  api.auth.logout();
                  if (onNavigate) onNavigate("signin");
                }}
                className="w-full bg-[#FEE2E2]/60 hover:bg-[#FEE2E2] border border-[#FECACA] rounded-2xl p-2.5 flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#DC2626] transition-all cursor-pointer mt-1"
              >
                <LogOut className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* =========================================================================
                2. SEARCH & FILTER BAR
                ========================================================================= */}
            <div className="flex items-center gap-2.5 mt-3">
          <div className="flex-1 h-12 bg-white border border-[#E2E8F0] rounded-2xl flex items-center px-4 gap-3 shadow-xs focus-within:border-[#EA580C] focus-within:ring-2 focus-within:ring-[#EA580C]/20 transition-all">
            <Search className="w-4 h-4 text-[#EA580C] stroke-[2.5] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plumber, electrician, generator mechanic, AC repair in Akure..."
              className="w-full bg-transparent text-[13.5px] text-[#0A192F] placeholder-[#94A3B8] outline-none font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-[#94A3B8] hover:text-[#0A192F] cursor-pointer"
                aria-label="Clear Search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Icon Button */}
          <button
            type="button"
            onClick={() => onNavigate?.("services")}
            className="h-12 px-4 rounded-2xl bg-white border border-[#E2E8F0] flex items-center justify-center gap-2 text-[#0A192F] text-[13px] font-bold shadow-xs hover:bg-[#F8FAFC] hover:border-[#EA580C]/40 transition-all cursor-pointer shrink-0"
            aria-label="Filter Options"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#EA580C] stroke-[2.2]" />
            <span className="hidden sm:inline">Filters</span>
          </button>
        </div>

        {/* =========================================================================
            3. HERO PROMO CARD: Clean Editorial Split
            ========================================================================= */}
        <div className="relative w-full rounded-2xl bg-[#0A192F] p-6 sm:p-8 lg:p-10 text-white overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-8 mt-5">
          {/* Left Text Block */}
          <div className="relative z-10 flex flex-col items-start max-w-xl">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#FF8617] mb-2.5">
              Akure Verified Tradespeople
            </span>

            {/* Headline */}
            <h1 className="text-2xl sm:text-3xl lg:text-[42px] font-extrabold text-white leading-[1.1] tracking-tight">
              Trusted local artisans, on demand in Akure.
            </h1>

            {/* Subtitle */}
            <p className="text-white/75 text-[14px] sm:text-[15.5px] font-normal leading-relaxed mt-3 max-w-lg">
              Compare quotes from background-checked electricians, plumbers, and technicians across Alagbaka, Ijapo, FUTA, and Oba Ile.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setIsPostJobModalOpen(true)}
                className="inline-flex items-center gap-2 bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13.5px] font-semibold px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Post a Job</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.("services")}
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white text-[13.5px] font-medium px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                <span>Browse Services</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Artisan Image Card */}
          <div className="relative w-full md:w-[290px] lg:w-[340px] h-[210px] sm:h-[235px] rounded-xl overflow-hidden shrink-0 bg-[#1E2E48]">
            <Image
              src="/images/hero-artisan.jpg"
              alt="Akure Verified Artisan"
              fill
              sizes="(max-width: 768px) 100vw, 340px"
              priority
              className="object-cover object-top"
            />
          </div>
        </div>

        {/* =========================================================================
            3B. FUTA CAMPUS DECLUTTER CALLOUT
            ========================================================================= */}
        <div
          onClick={() => {
            if (onNavigate) onNavigate("futa-declutter");
          }}
          className="mt-5 px-5 py-4 rounded-xl bg-white border border-[#E2E8F0] border-l-4 border-l-[#EA580C] flex items-center justify-between gap-4 cursor-pointer hover:border-[#CBD5E1] hover:bg-[#FCFDFE] transition-colors"
        >
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[14.5px] font-bold text-[#0A192F]">
                FUTA Campus Declutter Hub
              </span>
              <span className="text-[11px] font-semibold text-[#EA580C] uppercase tracking-wider">
                South &amp; North Gate
              </span>
            </div>
            <p className="text-[13px] text-[#64748B] mt-0.5">
              Buy and sell used fridges, generators, and desks with technician testing and Keke delivery.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#EA580C] shrink-0">
            <span className="hidden sm:inline">Explore</span>
            <ArrowRight className="w-4 h-4 stroke-[2.2]" />
          </div>
        </div>

        {/* =========================================================================
            4. POPULAR SERVICES GRID (6-col desktop / 3-col tablet / 2-col mobile)
            ========================================================================= */}
        <div className="mt-8">
          {/* Header Row */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[18px] font-bold text-[#0A192F] tracking-tight">
              Popular Services
            </h3>

            <button
              type="button"
              onClick={() => onNavigate?.("services")}
              className="text-[#EA580C] text-[13px] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>All services</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          </div>

          {/* 6 Category Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {filteredPopularServices.length > 0 ? (
              filteredPopularServices.map((service) => {
                return (
                  <div
                    key={service.id}
                    onClick={() => {
                      onNavigate?.("artisan-detail", {
                        category: {
                          id: service.rawId || service.id,
                          slug: service.slug,
                          name: service.name,
                        },
                      });
                    }}
                    className="bg-white rounded-xl p-4 flex flex-col items-start text-left border border-[#E2E8F0] hover:border-[#0A192F]/40 transition-colors cursor-pointer group"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg ${service.iconBg} flex items-center justify-center mb-3`}
                    >
                      {service.icon}
                    </div>
                    <h4 className="text-[13.5px] font-bold text-[#0A192F] leading-tight group-hover:text-[#EA580C] transition-colors">
                      {service.name}
                    </h4>
                    <span className="text-[11.5px] text-[#64748B] mt-1 tabular-nums">
                      {service.activeCount}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full bg-white rounded-xl p-4 border border-[#E2E8F0] text-center text-[13px] text-[#64748B]">
                No service categories match &ldquo;{searchQuery}&rdquo;.{" "}
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-[#EA580C] font-bold hover:underline cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            )}
          </div>
        </div>

        {/* =========================================================================
            5. STATS / METRICS STRIP: Clean Architectural Rule
            ========================================================================= */}
        <div className="border-y border-[#E2E8F0] py-5 px-2 grid grid-cols-3 gap-4 text-center mt-8">
          <div className="flex flex-col items-center">
            <span className="text-[20px] sm:text-[24px] font-extrabold text-[#0A192F] leading-tight tabular-nums">
              {topArtisans.length}
            </span>
            <span className="text-[12px] text-[#64748B] font-medium mt-0.5">
              Registered Artisans
            </span>
          </div>

          <div className="flex flex-col items-center border-x border-[#E2E8F0]">
            <span className="text-[20px] sm:text-[24px] font-extrabold text-[#EA580C] leading-tight tabular-nums">
              {districts.length || 20}
            </span>
            <span className="text-[12px] text-[#64748B] font-medium mt-0.5">
              Akure Districts
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[20px] sm:text-[24px] font-extrabold text-[#0A192F] leading-tight tabular-nums">
              {averageDirectoryRating === "—" ? "New" : `${averageDirectoryRating} / 5.0`}
            </span>
            <span className="text-[12px] text-[#64748B] font-medium mt-0.5">
              Directory Rating
            </span>
          </div>
        </div>

        {/* =========================================================================
            6. TOP RATED IN AKURE: Artisan List Cards
            ========================================================================= */}
        <div className="mt-8">
          {/* Header Row */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[18px] font-bold text-[#0A192F] tracking-tight">
              {homeQuery ? `Matching Artisans (${filteredTopArtisans.length})` : "Top Rated in Akure"}
            </h3>

            <button
              type="button"
              onClick={() => onNavigate?.("services")}
              className="text-[#EA580C] text-[13px] font-semibold hover:underline cursor-pointer"
            >
              View directory
            </button>
          </div>

          {/* Artisan Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredTopArtisans.length > 0 ? (
              filteredTopArtisans.map((artisan, index) => (
                <div
                  key={artisan.id || `artisan-${index}`}
                  onClick={() => onNavigate?.("artisan-detail")}
                  className="bg-white rounded-xl p-4 border border-[#E2E8F0] hover:border-[#0A192F]/40 flex items-center gap-3.5 transition-colors cursor-pointer"
                >
                  {/* Artisan Photo */}
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-gray-100">
                    <Image
                      src={artisan.image}
                      alt={artisan.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>

                  {/* Info Column */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[14px] font-bold text-[#0A192F] truncate">
                        {artisan.name}
                      </span>
                      {artisan.verified && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 mt-0.5 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#EA580C] text-[#EA580C]" />
                      <span className="text-[12.5px] font-semibold text-[#0A192F]">
                        {artisan.rating}
                      </span>
                      <span className="text-[#94A3B8] text-[11px]">·</span>
                      <span className="text-[12px] text-[#64748B]">
                        {artisan.reviewsCount} reviews
                      </span>
                    </div>
                  </div>

                  {/* Trade Label */}
                  <span className="bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] text-[11.5px] font-semibold px-2.5 py-1 rounded-md shrink-0">
                    {artisan.trade}
                  </span>
                </div>
              ))
            ) : (
              <div className="col-span-full bg-white rounded-xl p-6 text-center border border-[#E2E8F0]">
                <p className="text-[14px] font-bold text-[#0A192F]">No verified artisans listed in this area yet</p>
                <p className="text-[12.5px] text-[#64748B] mt-1">Post a job request to receive fast quotes from nearby craftspeople.</p>
              </div>
            )}
          </div>
        </div>
      </>
    )}
  </div>

      {/* =========================================================================
          7. BOTTOM NAVIGATION BAR (Mobile Only)
          ========================================================================= */}
      <div className="md:hidden w-full bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] py-1.5 px-4 flex items-center justify-between shrink-0 z-20">
        {/* Home Tab */}
        <button
          type="button"
          onClick={() => setActiveTab("home")}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "home" ? "text-[#FF8617]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <HomeIcon className="w-4 h-4 stroke-[2.4]" />
          <span className={`text-[9.5px] ${activeTab === "home" ? "font-bold" : "font-medium"}`}>
            Home
          </span>
        </button>

        {/* Services Tab */}
        <button
          type="button"
          onClick={() => {
            setActiveTab("services");
            if (onNavigate) onNavigate("services");
          }}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "services" ? "text-[#FF8617]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <svg
            className="w-4 h-4 stroke-[2.2] text-current"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
          <span className={`text-[9.5px] ${activeTab === "services" ? "font-bold" : "font-medium"}`}>
            Services
          </span>
        </button>

        {/* Bookings Tab */}
        <button
          type="button"
          onClick={() => setActiveTab("bookings")}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "bookings" ? "text-[#FF8617]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <Calendar className="w-4 h-4 stroke-[2]" />
          <span className={`text-[9.5px] ${activeTab === "bookings" ? "font-bold" : "font-medium"}`}>
            Bookings
          </span>
        </button>

        {/* Messages Tab */}
        <button
          type="button"
          onClick={() => setActiveTab("messages")}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "messages" ? "text-[#FF8617]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <div className="relative">
            <MessageSquare className="w-4 h-4 stroke-[2]" />
            {totalUnreadMessages > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EA580C] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {totalUnreadMessages}
              </span>
            )}
          </div>
          <span className={`text-[9.5px] ${activeTab === "messages" ? "font-bold" : "font-medium"}`}>
            Messages
          </span>
        </button>

        {/* Profile Tab */}
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            activeTab === "profile" ? "text-[#FF8617]" : "text-[#6B7280] hover:text-[#06203D]"
          }`}
        >
          <User className="w-4 h-4 stroke-[2]" />
          <span className={`text-[9.5px] ${activeTab === "profile" ? "font-bold" : "font-medium"}`}>
            Profile
          </span>
        </button>
      </div>

      {/* =========================================================================
          8. POST A JOB / REQUEST ARTISAN MODAL
          ========================================================================= */}
      {isPostJobModalOpen && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-end justify-center z-50 animate-fade-in">
          <div className="w-full max-h-[90%] bg-white rounded-t-[28px] p-4 shadow-2xl border-t border-[#E5E7EB] flex flex-col gap-3 overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] pb-2">
              <div>
                <span className="text-[9.5px] font-bold text-[#FF8617] uppercase tracking-wider">
                  Akure Client Request
                </span>
                <h3 className="text-[14px] font-extrabold text-[#06203D]">
                  Post a Job / Request Vetted Pro
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPostJobModalOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] hover:text-[#06203D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="flex flex-col gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-[#374151] block mb-0.5">
                  Job Title
                </label>
                <input
                  type="text"
                  value={postJobForm.title}
                  onChange={(e) => setPostJobForm({ ...postJobForm, title: e.target.value })}
                  placeholder="e.g. Master Bedroom Pipe Leak Repair"
                  className="w-full h-[38px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12px] font-medium text-[#06203D] outline-none focus:border-[#FF8617]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] font-bold text-[#374151] block mb-0.5">
                    Category
                  </label>
                  <select
                    required
                    value={postJobForm.category}
                    onChange={(e) => setPostJobForm({ ...postJobForm, category: Number(e.target.value) })}
                    className="w-full h-[38px] px-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11px] font-medium text-[#06203D] outline-none focus:border-[#FF8617]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    {categories.length === 0 && (
                      <option value={1}>Plumbing Services</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-[10.5px] font-bold text-[#374151] block mb-0.5">
                    District
                  </label>
                  <select
                    value={postJobForm.district}
                    onChange={(e) => setPostJobForm({ ...postJobForm, district: Number(e.target.value) })}
                    className="w-full h-[38px] px-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11px] font-medium text-[#06203D] outline-none focus:border-[#FF8617]"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                    {districts.length === 0 && (
                      <option value={1}>Alagbaka GRA</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] font-bold text-[#374151] block mb-0.5">
                    Urgency
                  </label>
                  <select
                    value={postJobForm.urgency}
                    onChange={(e) => setPostJobForm({ ...postJobForm, urgency: e.target.value as any })}
                    className="w-full h-[38px] px-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11px] font-medium text-[#06203D] outline-none focus:border-[#FF8617]"
                  >
                    <option value="high">Today (Emergency)</option>
                    <option value="medium">Within 24 Hours</option>
                    <option value="low">Flexible Timing</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10.5px] font-bold text-[#374151] block mb-0.5">
                    Budget Min (₦)
                  </label>
                  <input
                    type="number"
                    value={postJobForm.budget_min}
                    onChange={(e) => setPostJobForm({ ...postJobForm, budget_min: e.target.value })}
                    className="w-full h-[38px] px-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11.5px] font-medium text-[#06203D] outline-none focus:border-[#FF8617]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10.5px] font-bold text-[#374151] block mb-0.5">
                  Specific Landmark / Street Address
                </label>
                <input
                  type="text"
                  value={postJobForm.address}
                  onChange={(e) => setPostJobForm({ ...postJobForm, address: e.target.value })}
                  placeholder="e.g. Near Shoprite, Alagbaka GRA"
                  className="w-full h-[38px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11.5px] font-medium text-[#06203D] outline-none focus:border-[#FF8617]"
                  required
                />
              </div>

              <div>
                <label className="text-[10.5px] font-bold text-[#374151] block mb-0.5">
                  Detailed Task Description
                </label>
                <textarea
                  rows={2}
                  value={postJobForm.description}
                  onChange={(e) => setPostJobForm({ ...postJobForm, description: e.target.value })}
                  placeholder="Explain what is broken or needs installation..."
                  className="w-full p-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11px] text-[#06203D] outline-none focus:border-[#FF8617] resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingJob}
                className="w-full h-[42px] bg-[#FF8617] hover:bg-[#E06D05] disabled:opacity-60 text-white text-[12.5px] font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1"
              >
                {isSubmittingJob ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Broadcasting Job to Artisans...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Broadcast Job to Akure Artisans</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Leave a Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[17px] font-extrabold text-[#0A192F]">
                  Rate {reviewTarget.artisanName}
                </h3>
                <p className="text-[12px] text-[#64748B]">
                  Share your feedback to help other Akure residents.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= reviewRating
                          ? "fill-[#EA580C] text-[#EA580C]"
                          : "text-[#CBD5E1]"
                      }`}
                    />
                  </button>
                ))}
                <span className="text-[13px] font-bold text-[#0A192F] ml-2">
                  {reviewRating}.0 / 5.0
                </span>
              </div>

              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="How was the quality, punctuality, and pricing?"
                className="w-full p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[13px] text-[#0A192F] outline-none focus:border-[#EA580C] resize-none"
              />

              <button
                type="submit"
                disabled={isSubmittingReview}
                className="w-full h-11 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13.5px] font-bold rounded-xl cursor-pointer"
              >
                {isSubmittingReview ? "Submitting Review..." : "Submit Verified Review"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Report Issue / Open Dispute Modal */}
      {disputeTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[17px] font-extrabold text-[#0A192F]">
                  Report Booking Issue
                </h3>
                <p className="text-[12px] text-[#64748B] truncate max-w-[300px]">
                  {disputeTarget.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDisputeTarget(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitDispute} className="space-y-3">
              <div>
                <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                  Reason
                </label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12.5px] text-[#0A192F] outline-none"
                >
                  <option value="Quality / Scope issue">Quality / Scope issue</option>
                  <option value="No-show or severe delay">No-show or severe delay</option>
                  <option value="Pricing disagreement">Pricing disagreement</option>
                  <option value="Other issue">Other issue</option>
                </select>
              </div>
              <div>
                <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                  Details
                </label>
                <textarea
                  rows={3}
                  required
                  value={disputeDetails}
                  onChange={(e) => setDisputeDetails(e.target.value)}
                  placeholder="Describe what happened so our Akure team can mediate..."
                  className="w-full p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12.5px] text-[#0A192F] outline-none focus:border-[#EA580C] resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmittingDispute}
                className="w-full h-10 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-[13px] font-bold rounded-xl cursor-pointer"
              >
                {isSubmittingDispute ? "Submitting Dispute..." : "Open Dispute"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="absolute top-3 left-4 right-4 bg-[#06203D] text-white py-2 px-3 rounded-xl text-[11px] font-semibold text-center shadow-lg z-50 animate-bounce">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
