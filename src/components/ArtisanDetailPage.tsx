"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Search,
  X,
  SlidersHorizontal,
  MapPin,
  Zap,
  Phone,
  ChevronDown,
  Star,
  Check,
  MessageCircle,
  Briefcase,
  Clock,
} from "lucide-react";
import { api, getUserRoles, tokenStorage } from "@/lib/api";

interface ArtisanDetailPageProps {
  onBack?: () => void;
  onNavigate?: (screen: string, payload?: any) => void;
  selectedCategory?: { id: string | number; name: string; slug?: string } | null;
}

interface ArtisanItem {
  id: string;
  name: string;
  businessName: string;
  trade: string;
  primaryCategoryId: number | null;
  categoryName: string;
  districtId: number | null;
  location: string;
  locationKey: string;
  rating: number;
  reviewsCount: number;
  startingPrice: number;
  workingHours: string;
  bio: string;
  image: string;
  statusBadge: {
    text: string;
    icon: string | null;
    className: string;
  };
  skills: string[];
  phone: string;
  isVerified: boolean;
}

export default function ArtisanDetailPage({
  onBack,
  onNavigate,
  selectedCategory,
}: ArtisanDetailPageProps) {
  const [activeCategory, setActiveCategory] = useState<{
    id: string | number;
    name: string;
    slug?: string;
  } | null>(selectedCategory || null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [sortBy, setSortBy] = useState<"recommended" | "rating" | "reviews" | "price">(
    "recommended"
  );
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [directoryError, setDirectoryError] = useState<string | null>(null);
  const [reviewsTarget, setReviewsTarget] = useState<ArtisanItem | null>(null);
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [locations, setLocations] = useState([
    { id: "all", label: "All Akure", icon: true },
  ]);

  const [artisansList, setArtisansList] = useState<ArtisanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categoriesList, setCategoriesList] = useState<{ id: number; name: string }[]>([]);
  const [districtsList, setDistrictsList] = useState<{ id: number; name: string; slug: string }[]>([]);

  // Targeted Service Request Modal State ("Request Service")
  const [requestTarget, setRequestTarget] = useState<ArtisanItem | null>(null);
  const [reqTitle, setReqTitle] = useState("");
  const [reqDescription, setReqDescription] = useState("");
  const [reqBudgetMin, setReqBudgetMin] = useState("10000");
  const [reqBudgetMax, setReqBudgetMax] = useState("25000");
  const [reqDistrictId, setReqDistrictId] = useState("");
  const [reqCategoryId, setReqCategoryId] = useState("");
  const [reqUrgency, setReqUrgency] = useState<"low" | "medium" | "high">("high");
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  // Sync if selectedCategory prop changes
  useEffect(() => {
    if (selectedCategory) {
      setActiveCategory(selectedCategory);
    }
  }, [selectedCategory]);

  useEffect(() => {
    // 1. Fetch live districts and categories
    api.catalog.getDistricts().then((res) => {
      if (res.data && res.data.length > 0) {
        setDistrictsList(res.data);
        const dynamicLocations = [
          { id: "all", label: "All Akure", icon: true },
          ...res.data.map((d: any) => ({
            id: d.slug || String(d.id),
            label: d.name,
            icon: false,
          })),
        ];
        setLocations(dynamicLocations);
      }
    });
    api.catalog.getCategories().then((res) => {
      if (res.data && Array.isArray(res.data)) {
        setCategoriesList(res.data);
      }
    });
  }, []);

  const fetchDirectory = () => {
    setIsLoading(true);
    setDirectoryError(null);
    const params: { category?: string | number } = {};
    if (activeCategory) {
      params.category = activeCategory.id;
    }

    api.artisans.getDirectory(params).then((res) => {
      setIsLoading(false);
      if (res.error) {
        setDirectoryError(res.error);
        setArtisansList([]);
        return;
      }
      if (res.data && Array.isArray(res.data)) {
        const dynamicArtisans: ArtisanItem[] = res.data.map((a: any, idx: number) => {
          const parsedSkills = a.services_offered
            ? String(a.services_offered)
                .split(/[\n,]+/)
                .map((s: string) => s.trim())
                .filter(Boolean)
                .slice(0, 4)
            : a.bio
            ? [a.bio]
            : [a.primary_category_name || "Guaranteed Workmanship"];
          const districtName = a.district_name || "Akure";
          const catName = a.primary_category_name || "Verified Artisan";

          return {
            id: String(a.id || a.artisan_id || `artisan-${idx}`),
            name: a.full_name || a.business_name || "Verified Artisan",
            businessName: a.business_name || a.full_name || "Verified Pro",
            trade: `${catName} • ${a.years_of_experience || 1}+ yrs exp`,
            primaryCategoryId: a.primary_category ? Number(a.primary_category) : null,
            categoryName: catName,
            districtId: a.district ? Number(a.district) : null,
            location: `${districtName}, Ondo`,
            locationKey: districtName.toLowerCase().replace(/\s+/g, "-"),
            rating: Number(a.rating) || 0,
            reviewsCount: Number(a.reviews_count) || 0,
            startingPrice: Number(a.starting_price) || 0,
            workingHours: a.working_hours || "Mon–Sat, 8:00 AM – 6:00 PM",
            bio: a.bio || "",
            image: a.avatar_url || (idx % 2 === 0 ? "/images/hero-artisan.jpg" : "/images/samuel-adekunle.jpg"),
            statusBadge: {
              text: a.is_verified ? "Verified Pro" : "Active Artisan",
              icon: a.is_verified ? "★" : "•",
              className: a.is_verified ? "bg-[#FFEBD8] text-[#EA580C]" : "bg-[#EEF4FE] text-[#2563EB]",
            },
            skills: parsedSkills,
            phone: a.phone_number || "",
            isVerified: Boolean(a.is_verified),
          };
        });
        setArtisansList(dynamicArtisans);
      } else {
        setArtisansList([]);
      }
    });
  };

  // 2. Fetch live artisans from Django filtered by activeCategory
  useEffect(() => {
    fetchDirectory();
  }, [activeCategory]);

  // Filtering
  const activeFilterCount = (verifiedOnly ? 1 : 0) + (minRating > 0 ? 1 : 0);

  const filteredArtisans = artisansList
    .filter((artisan) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        query === "" ||
        artisan.name.toLowerCase().includes(query) ||
        artisan.trade.toLowerCase().includes(query) ||
        artisan.location.toLowerCase().includes(query) ||
        artisan.skills.some((s) => s.toLowerCase().includes(query));

      const matchesLocation =
        selectedLocation === "all" ||
        artisan.locationKey === selectedLocation ||
        artisan.location.toLowerCase().includes(selectedLocation.toLowerCase());

      const matchesVerified = !verifiedOnly || artisan.isVerified;
      const matchesRating = artisan.rating >= minRating;

      return matchesSearch && matchesLocation && matchesVerified && matchesRating;
    })
    .sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "reviews") return b.reviewsCount - a.reviewsCount;
      if (sortBy === "price") return a.startingPrice - b.startingPrice;
      if (a.isVerified !== b.isVerified) return a.isVerified ? -1 : 1;
      return b.rating - a.rating;
    });

  const handleOpenReviews = async (artisan: ArtisanItem) => {
    setReviewsTarget(artisan);
    setReviewsList([]);
    setIsLoadingReviews(true);
    const res = await api.artisans.getReviews(artisan.id);
    setIsLoadingReviews(false);
    if (res.data && Array.isArray(res.data)) {
      setReviewsList(res.data);
    }
  };

  const handleContactAction = (type: "call" | "whatsapp", name: string) => {
    setActionNotice(
      type === "call" ? `Calling ${name}...` : `Opening WhatsApp with ${name}...`
    );
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleStartDm = async (artisan: ArtisanItem) => {
    const activeUser = tokenStorage.getUser();
    if (!activeUser) {
      setActionNotice("Please sign in to message this artisan.");
      setTimeout(() => setActionNotice(null), 3000);
      if (onNavigate) onNavigate("signin");
      return;
    }
    if (!getUserRoles(activeUser).includes("client")) {
      setActionNotice("Activate your Client role from the top menu to message & book artisans.");
      setTimeout(() => setActionNotice(null), 4000);
      return;
    }
    setActionNotice(`Opening chat with ${artisan.name}...`);
    const res = await api.messaging.startConversation(artisan.id, undefined, "artisan");
    if (res.data?.id && onNavigate) {
      onNavigate("client-dashboard", { tab: "messages", conversationId: String(res.data.id) });
    } else {
      setActionNotice(res.error || "Unable to open conversation right now.");
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const openRequestModal = (artisan: ArtisanItem) => {
    const activeUser = tokenStorage.getUser();
    if (!activeUser) {
      setActionNotice("Please sign in as a client to request this service.");
      setTimeout(() => setActionNotice(null), 3000);
      if (onNavigate) onNavigate("signin");
      return;
    }
    if (!getUserRoles(activeUser).includes("client")) {
      setActionNotice("Activate your Client role from the top menu to send service requests.");
      setTimeout(() => setActionNotice(null), 4000);
      return;
    }
    setRequestTarget(artisan);
    setReqTitle(`${artisan.categoryName} request for ${artisan.businessName}`);
    setReqDescription("");
    setReqBudgetMin(String(artisan.startingPrice > 0 ? artisan.startingPrice : 10000));
    setReqBudgetMax(String(artisan.startingPrice > 0 ? artisan.startingPrice * 2 : 25000));
    setReqCategoryId(String(artisan.primaryCategoryId || categoriesList[0]?.id || ""));
    setReqDistrictId(String(artisan.districtId || districtsList[0]?.id || ""));
    setReqUrgency("high");
  };

  const handleSubmitServiceRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget || !reqTitle.trim() || !reqCategoryId || !reqDistrictId) {
      setActionNotice("Please complete the request title, category, and district.");
      setTimeout(() => setActionNotice(null), 3000);
      return;
    }
    setIsSubmittingRequest(true);
    const res = await api.jobs.postJob({
      category: Number(reqCategoryId),
      district: Number(reqDistrictId),
      title: reqTitle.trim(),
      description:
        reqDescription.trim() ||
        `Direct Buyer Request sent to ${requestTarget.businessName}. Please review and send an offer.`,
      budget_min: Number(reqBudgetMin) || 5000,
      budget_max: Number(reqBudgetMax) || 20000,
      urgency: reqUrgency,
      target_artisan: Number(requestTarget.id),
    });
    setIsSubmittingRequest(false);

    if (res.data) {
      const target = requestTarget;
      setRequestTarget(null);
      setActionNotice(`Buyer Request sent to ${target.name}! They can now DM you a custom offer.`);
      setTimeout(() => setActionNotice(null), 4000);
    } else {
      setActionNotice(res.error || "Could not submit service request.");
      setTimeout(() => setActionNotice(null), 3500);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] min-h-full">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {/* Top App Bar */}
        <header className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (onBack) onBack();
                else if (onNavigate) onNavigate("services");
              }}
              className="w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] hover:bg-gray-50 flex items-center justify-center text-[#0A192F] transition-colors cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A192F] tracking-tight">
                {activeCategory ? activeCategory.name : "Artisan Directory"}
              </h1>
              <p className="text-[12px] text-[#64748B]">
                Compare verified local tradespeople and send a direct request or message
              </p>
            </div>
          </div>
        </header>

        {/* Category Filter Active Pill */}
        {activeCategory && (
          <div className="flex items-center justify-between bg-[#EBF3FF] border border-[#BFDBFE] rounded-xl px-3 py-1.5 mt-2 text-[11px] shadow-2xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-[#2563EB] shrink-0" />
              <span className="text-[#1E40AF] font-bold truncate">
                Category: <span className="underline decoration-[#2563EB]">{activeCategory.name}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveCategory(null);
                setSearchQuery("");
              }}
              className="text-[#2563EB] font-extrabold hover:text-[#1D4ED8] bg-white px-2 py-0.5 rounded-md border border-[#DBEAFE] shadow-2xs text-[10px] shrink-0 cursor-pointer transition-all"
            >
              Show All
            </button>
          </div>
        )}

        {/* =========================================================================
            2. SEARCH ROW & NOTIFICATION FILTER BUTTON
            ========================================================================= */}
        <div className="flex items-center gap-2 mt-2.5">
          {/* Search Box */}
          <div className="flex-1 h-[42px] bg-white border border-[#E2E8F0] rounded-2xl flex items-center px-3.5 gap-2 shadow-2xs focus-within:border-[#FF8617] focus-within:ring-1 focus-within:ring-[#FF8617] transition-all">
            <Search className="w-4 h-4 text-[#64748B] stroke-[2.2] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search trade, area, pro..."
              className="w-full bg-transparent text-[12.5px] font-semibold text-[#06203D] placeholder-[#94A3B8] outline-none truncate"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-[#94A3B8] hover:text-[#06203D] p-0.5 cursor-pointer"
                aria-label="Clear Search"
              >
                <X className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            )}
          </div>

          {/* Filter/Action Button */}
          <button
            type="button"
            onClick={() => setIsFilterOpen((prev) => !prev)}
            className={`relative w-[42px] h-[42px] rounded-2xl text-white flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer shrink-0 ${
              isFilterOpen ? "bg-[#EA580C]" : "bg-[#0A192F] hover:bg-[#132B4C]"
            }`}
            aria-label="Filter Options"
          >
            <SlidersHorizontal className="w-4 h-4 text-white stroke-[2.2]" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EA580C] text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {isFilterOpen && (
          <div className="mt-2 bg-white rounded-2xl p-3 border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <label className="inline-flex items-center gap-1.5 font-bold text-[#06203D] cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="accent-[#EA580C]"
              />
              <span>Verified Pros Only</span>
            </label>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#64748B]">Min Rating:</span>
              {[0, 4, 4.5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setMinRating(r)}
                  className={`px-2 py-0.5 rounded-lg font-bold cursor-pointer ${
                    minRating === r
                      ? "bg-[#0A192F] text-white"
                      : "bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0]"
                  }`}
                >
                  {r === 0 ? "Any" : `${r}★+`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            3. HORIZONTAL LOCATION CHIPS
            ========================================================================= */}
        <div className="flex items-center gap-2 mt-2.5 overflow-x-auto no-scrollbar pb-0.5">
          {locations.map((loc) => {
            const isSelected = selectedLocation === loc.id;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => setSelectedLocation(loc.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 flex items-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#0A192F] text-white shadow-xs"
                    : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
                }`}
              >
                {loc.icon && (
                  <MapPin className="w-3 h-3 text-[#38BDF8] stroke-[2.5]" />
                )}
                <span>{loc.label}</span>
              </button>
            );
          })}
        </div>

        {/* =========================================================================
            4. URGENT REQUEST BANNER: URGENT PIPE BURST?
            ========================================================================= */}
        <div className="bg-gradient-to-r from-[#FFF0E6] to-[#FFE7D6] border border-[#FED7AA] rounded-2xl p-2.5 flex items-center justify-between gap-2 mt-3 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Orange Bolt Tile */}
            <div className="w-9 h-9 rounded-xl bg-[#EA580C] flex items-center justify-center text-white shrink-0 shadow-2xs">
              <Zap className="w-4 h-4 text-white fill-white" />
            </div>

            {/* Text block */}
            <div className="flex flex-col min-w-0">
              <h4 className="text-[11px] font-extrabold text-[#06203D] uppercase tracking-wide leading-tight truncate">
                {activeCategory ? `NEED ${activeCategory.name.toUpperCase()} FAST?` : "URGENT REPAIR NEEDED?"}
              </h4>
              <p className="text-[10px] text-[#64748B] font-medium leading-tight mt-0.5 truncate">
                Connect with 24/7 verified Akure artisans...
              </p>
            </div>
          </div>

          {/* Dispatch CTA Button */}
          <button
            type="button"
            onClick={() => {
              if (filteredArtisans.length > 0) {
                openRequestModal(filteredArtisans[0]);
              } else if (onNavigate) {
                onNavigate("client-dashboard");
              }
            }}
            className="bg-[#EA580C] hover:bg-[#C2410C] active:scale-95 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
          >
            <Zap className="w-3 h-3 fill-white" />
            <span>Urgent Request</span>
          </button>
        </div>

        {directoryError && (
          <div className="mt-2 bg-red-50 border border-red-200 rounded-xl p-2.5 flex items-center justify-between text-[11px] text-red-700 font-semibold">
            <span>{directoryError}</span>
            <button
              type="button"
              onClick={fetchDirectory}
              className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Interactive Action Toast Notice */}
        {actionNotice && (
          <div className="mt-2 py-1.5 px-3 bg-[#06203D] text-white text-[11px] font-semibold rounded-xl text-center shadow-md animate-fade-in">
            {actionNotice}
          </div>
        )}

        {/* =========================================================================
            5. RESULTS HEADER: "X Artisans in Akure" & Sort Cycle
            ========================================================================= */}
        <div className="flex items-center justify-between mt-3.5 mb-1.5 px-0.5">
          <h3 className="text-[14.5px] font-extrabold text-[#06203D] tracking-tight">
            {filteredArtisans.length} {activeCategory ? activeCategory.name : "Artisans"} in Akure
          </h3>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSortBy((prev) =>
                  prev === "recommended"
                    ? "rating"
                    : prev === "rating"
                    ? "reviews"
                    : prev === "reviews"
                    ? "price"
                    : "recommended"
                );
              }}
              className="text-[11px] font-bold text-[#64748B] hover:text-[#06203D] flex items-center gap-0.5 cursor-pointer"
            >
              <span className="capitalize">
                {sortBy === "recommended"
                  ? "Recommended"
                  : sortBy === "rating"
                  ? "Top Rated"
                  : sortBy === "reviews"
                  ? "Most Reviews"
                  : "Lowest Rate"}
              </span>
              <ChevronDown className="w-3 h-3 text-[#64748B] stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* =========================================================================
            6. SCROLLABLE ARTISAN CARDS LIST (3 Sample Artisans)
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-2">
          {filteredArtisans.map((artisan, index) => (
            <div
              key={artisan.id || `detail-artisan-${index}`}
              className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-xs flex flex-col gap-2.5 transition-all hover:border-[#E2E8F0]"
            >
              {/* Top Row: Photo + Information + Status Badge */}
              <div className="flex items-start gap-2.5">
                {/* Circular Profile Photo with Green Verification Check */}
                <button
                  type="button"
                  onClick={() =>
                    onNavigate?.("public-artisan-profile", { artisanId: artisan.id })
                  }
                  className="relative w-13 h-13 rounded-full overflow-hidden shrink-0 border border-black/5 bg-gray-100 cursor-pointer"
                  title={`View ${artisan.name}'s full profile`}
                >
                  <Image
                    src={artisan.image}
                    alt={artisan.name}
                    fill
                    sizes="52px"
                    className="object-cover object-top"
                  />
                  {/* Verified Indicator Badge */}
                  {artisan.isVerified && (
                    <div className="w-4 h-4 rounded-full bg-[#10B981] border-2 border-white flex items-center justify-center absolute bottom-0 right-0 shadow-2xs">
                      <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
                    </div>
                  )}
                </button>

                {/* Info Column */}
                <div className="flex-1 min-w-0 pr-1">
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate?.("public-artisan-profile", { artisanId: artisan.id })
                      }
                      className="text-[14px] font-extrabold text-[#06203D] hover:text-[#EA580C] leading-tight truncate text-left cursor-pointer"
                    >
                      {artisan.name}
                    </button>

                    {/* Status Badge (Top Rated / Master Craft / Active Now) */}
                    <div
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold shrink-0 ${artisan.statusBadge.className}`}
                    >
                      {artisan.statusBadge.icon && (
                        <span>{artisan.statusBadge.icon}</span>
                      )}
                      <span>{artisan.statusBadge.text}</span>
                    </div>
                  </div>

                  {/* Trade / Experience Line */}
                  <p className="text-[10.5px] text-[#64748B] font-medium mt-0.5 truncate leading-snug">
                    {artisan.trade}
                  </p>

                  {/* Location Line */}
                  <div className="flex items-center gap-1 text-[10px] text-[#64748B] font-medium mt-0.5 truncate">
                    <MapPin className="w-3 h-3 text-[#EA580C] stroke-[2.2] shrink-0" />
                    <span className="truncate">{artisan.location}</span>
                  </div>

                    {/* Rating & Starting Price Line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] mt-0.5">
                    <button
                      type="button"
                      onClick={() => handleOpenReviews(artisan)}
                      className="flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <Star className="w-3 h-3 text-[#EA580C] fill-[#EA580C] shrink-0" />
                      <span className="font-extrabold text-[#06203D]">
                        {artisan.rating > 0 ? artisan.rating.toFixed(1) : "New"}
                      </span>
                      <span className="text-[#2563EB] font-semibold text-[10px]">
                        ({artisan.reviewsCount} reviews)
                      </span>
                    </button>
                    {artisan.startingPrice > 0 && (
                      <span className="text-[#16A34A] font-extrabold text-[10px] tabular-nums">
                        From ₦{artisan.startingPrice.toLocaleString()}
                      </span>
                    )}
                    <span className="text-[#64748B] text-[10px] inline-flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {artisan.workingHours}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bio snippet if present */}
              {artisan.bio && (
                <p className="text-[11px] text-[#475569] leading-relaxed line-clamp-2">
                  {artisan.bio}
                </p>
              )}

              {/* Middle Row: Services Offered Chips */}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {artisan.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="bg-[#EEF4FE] text-[#2563EB] text-[10px] font-bold px-2.5 py-1 rounded-lg"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              {/* Bottom Row: View Profile + Request Service + Message Pro + Call + WhatsApp */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-0.5 pt-2 border-t border-[#F0F2F5]">
                {/* View Full Public Profile */}
                <button
                  type="button"
                  onClick={() =>
                    onNavigate?.("public-artisan-profile", { artisanId: artisan.id })
                  }
                  className="bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-95 text-[#06203D] text-[11.5px] font-bold py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <span>View Profile</span>
                </button>

                {/* Request Service (Buyer Request) */}
                <button
                  type="button"
                  onClick={() => openRequestModal(artisan)}
                  className="bg-[#EA580C] hover:bg-[#C2410C] active:scale-95 text-white text-[11.5px] font-bold py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                >
                  <Briefcase className="w-3.5 h-3.5 shrink-0" />
                  <span>Request Service</span>
                </button>

                {/* Message Pro (In-App DM) */}
                <button
                  type="button"
                  onClick={() => handleStartDm(artisan)}
                  className="bg-[#0A192F] hover:bg-[#132B4C] active:scale-95 text-white text-[11.5px] font-bold py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Message Pro</span>
                </button>

                {/* Call Button */}
                <button
                  type="button"
                  onClick={() => {
                    if (artisan.phone) {
                      handleContactAction("call", artisan.name);
                      window.open(`tel:${artisan.phone}`);
                    } else {
                      handleContactAction("call", artisan.name);
                    }
                  }}
                  className="bg-[#EEF4FE] hover:bg-[#E0ECFF] active:scale-95 text-[#2563EB] text-[11.5px] font-bold py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5 text-[#2563EB] stroke-[2.5]" />
                  <span>Call</span>
                </button>

                {/* WhatsApp Button */}
                <button
                  type="button"
                  onClick={() => {
                    const cleanPhone = (artisan.phone || "").replace(/^0/, "234");
                    handleContactAction("whatsapp", artisan.name);
                    if (cleanPhone) {
                      window.open(`https://wa.me/${cleanPhone}`, "_blank");
                    }
                  }}
                  className="bg-[#16A34A] hover:bg-[#15803D] active:scale-95 text-white text-[11.5px] font-bold py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                >
                  {/* WhatsApp Bubble SVG */}
                  <svg
                    className="w-3.5 h-3.5 fill-current text-white shrink-0"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.196 8.196 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.4-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08 0 1.23.89 2.42 1.02 2.59.13.17 1.76 2.69 4.26 3.77.6.26 1.06.41 1.42.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.18-.48-.3" />
                  </svg>
                  <span>WhatsApp</span>
                </button>
              </div>
            </div>
          ))}

          {isLoading ? (
            <div className="py-12 text-center flex flex-col items-center justify-center gap-2.5">
              <div className="w-7 h-7 border-3 border-[#FF8617] border-t-transparent rounded-full animate-spin" />
              <span className="text-[12px] font-bold text-[#06203D]">
                Loading verified {activeCategory?.name || "artisans"} in Akure...
              </span>
            </div>
          ) : filteredArtisans.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 border border-[#F0F2F5] shadow-xs text-center flex flex-col items-center mt-2">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF0E6] flex items-center justify-center text-[#EA580C] mb-3 shadow-2xs">
                <SlidersHorizontal className="w-5 h-5 stroke-[2.3]" />
              </div>
              <h4 className="text-[14px] font-extrabold text-[#06203D]">
                No artisans registered under {activeCategory?.name || "this selection"} yet
              </h4>
              <p className="text-[11px] text-[#64748B] font-medium mt-1 max-w-[240px] leading-relaxed">
                There are no registered craftspeople listed under this trade in Akure yet. You can view all artisans or post a custom job request.
              </p>
              <div className="flex items-center gap-2 mt-4">
                {activeCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory(null);
                      setSearchQuery("");
                    }}
                    className="bg-[#0A192F] hover:bg-[#132B4C] text-white text-[11px] font-bold px-3.5 py-2 rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    View All Artisans
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (onBack) onBack();
                    else if (onNavigate) onNavigate("client-dashboard");
                  }}
                  className="border border-[#E2E8F0] hover:bg-gray-50 text-[#475569] text-[11px] font-bold px-3.5 py-2 rounded-xl transition-all cursor-pointer"
                >
                  Back to Home
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* =========================================================================
          DIRECT SERVICE REQUEST MODAL (Targeted Buyer Request)
          ========================================================================= */}
      {requestTarget && (
        <div className="fixed inset-0 bg-[#0A192F]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#EA580C] bg-[#FFF0E6] px-2.5 py-0.5 rounded-full">
                  Direct Buyer Request
                </span>
                <h3 className="text-[16px] font-extrabold text-[#0A192F] mt-1">
                  Request {requestTarget.businessName}
                </h3>
                <p className="text-[12px] text-[#64748B]">
                  Send your job details directly to {requestTarget.name} so they can DM you a custom offer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitServiceRequest} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                  What do you need done?
                </label>
                <input
                  type="text"
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder="e.g., Split AC not cooling & gas refill"
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                    Category
                  </label>
                  <select
                    value={reqCategoryId}
                    onChange={(e) => setReqCategoryId(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                    required
                  >
                    {categoriesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                    Akure District
                  </label>
                  <select
                    value={reqDistrictId}
                    onChange={(e) => setReqDistrictId(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                    required
                  >
                    {districtsList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                    Min Budget (₦)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={reqBudgetMin}
                    onChange={(e) => setReqBudgetMin(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                    Max Budget (₦)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={reqBudgetMax}
                    onChange={(e) => setReqBudgetMax(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                  Urgency
                </label>
                <select
                  value={reqUrgency}
                  onChange={(e) => setReqUrgency(e.target.value as "low" | "medium" | "high")}
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                >
                  <option value="high">Today (Urgent)</option>
                  <option value="medium">Within 24 Hours</option>
                  <option value="low">Flexible</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#0A192F] mb-1">
                  Problem Description &amp; Street Landmark
                </label>
                <textarea
                  rows={3}
                  value={reqDescription}
                  onChange={(e) => setReqDescription(e.target.value)}
                  placeholder="Describe the issue and nearby bus-stop/estate..."
                  className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRequestTarget(null)}
                  className="flex-1 h-10 rounded-xl border border-[#E2E8F0] text-[#475569] text-[13px] font-bold cursor-pointer hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRequest}
                  className="flex-1 h-10 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer shadow-xs"
                >
                  {isSubmittingRequest ? "Sending..." : "Send Buyer Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Client Reviews Drawer/Modal */}
      {reviewsTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 p-3">
          <div className="w-full max-w-md bg-white rounded-2xl p-4 shadow-2xl border border-[#E2E8F0] space-y-3 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                  Client Reviews
                </span>
                <h3 className="text-[15px] font-extrabold text-[#0A192F]">
                  {reviewsTarget.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewsTarget(null)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isLoadingReviews ? (
              <p className="text-[12px] text-[#64748B] py-6 text-center">
                Loading verified reviews...
              </p>
            ) : reviewsList.length > 0 ? (
              <div className="space-y-2.5">
                {reviewsList.map((rev: any) => (
                  <div
                    key={rev.id}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#0A192F]">
                        {rev.client_name || "Akure Client"}
                      </span>
                      <span className="text-[#EA580C] font-extrabold">
                        {"★".repeat(Number(rev.rating) || 5)}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#475569] leading-relaxed">
                      {rev.comment || "Satisfied with completed workmanship."}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#64748B] py-6 text-center">
                No written reviews submitted yet for this artisan.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
