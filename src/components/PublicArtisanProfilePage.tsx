"use client";

import React, { useEffect, useState } from "react";
import { api, ArtisanPortfolioItem, getUserRoles, tokenStorage } from "@/lib/api";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  User,
  Wrench,
  X,
} from "lucide-react";

interface PublicArtisanProfilePageProps {
  artisanId: string | number;
  previewMode?: boolean;
  onBack?: () => void;
  onNavigate?: (screen: string, payload?: any) => void;
}

interface PublicArtisanData {
  id: number | string;
  full_name: string;
  business_name: string;
  phone_number: string;
  is_verified: boolean;
  primary_category: number | null;
  primary_category_name: string;
  categories: number[];
  category_names: string[];
  district: number | null;
  district_name: string;
  coverage_districts: number[];
  coverage_district_names: string[];
  bio: string;
  services_offered: string;
  working_hours: string;
  years_of_experience: number;
  is_available: boolean;
  rating: number | string;
  reviews_count: number;
  starting_price: number;
  avatar_url: string;
  portfolio_items: ArtisanPortfolioItem[];
  date_joined?: string;
}

export default function PublicArtisanProfilePage({
  artisanId,
  previewMode = false,
  onBack,
  onNavigate,
}: PublicArtisanProfilePageProps) {
  const [artisan, setArtisan] = useState<PublicArtisanData | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<ArtisanPortfolioItem | null>(null);

  // Request Service Modal State
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [categoriesList, setCategoriesList] = useState<{ id: number; name: string }[]>([]);
  const [districtsList, setDistrictsList] = useState<{ id: number; name: string }[]>([]);
  const [reqTitle, setReqTitle] = useState("");
  const [reqDescription, setReqDescription] = useState("");
  const [reqBudgetMin, setReqBudgetMin] = useState("");
  const [reqBudgetMax, setReqBudgetMax] = useState("");
  const [reqCategoryId, setReqCategoryId] = useState("");
  const [reqDistrictId, setReqDistrictId] = useState("");
  const [reqUrgency, setReqUrgency] = useState<"low" | "medium" | "high">("high");
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  const showToast = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([
      api.artisans.getDetail(artisanId),
      api.artisans.getReviews(artisanId),
      api.catalog.getCategories(),
      api.catalog.getDistricts(),
    ]).then(([detailRes, reviewsRes, catsRes, distsRes]) => {
      if (!active) return;
      setIsLoading(false);
      if (detailRes.error || !detailRes.data) {
        setLoadError(detailRes.error || "Artisan profile not found.");
        return;
      }
      const data = detailRes.data as PublicArtisanData;
      setArtisan(data);
      setReqCategoryId(data.primary_category ? String(data.primary_category) : "");
      setReqDistrictId(data.district ? String(data.district) : "");
      const startPrice = Number(data.starting_price) || 5000;
      setReqBudgetMin(String(startPrice));
      setReqBudgetMax(String(Math.max(startPrice * 2, startPrice + 5000)));
      setReqTitle(
        data.primary_category_name
          ? `${data.primary_category_name} Service Request`
          : "Service Request"
      );

      if (Array.isArray(reviewsRes.data)) {
        setReviews(reviewsRes.data);
      }
      if (Array.isArray(catsRes.data)) {
        setCategoriesList(catsRes.data);
      }
      if (Array.isArray(distsRes.data)) {
        setDistrictsList(distsRes.data);
      }
    });

    return () => {
      active = false;
    };
  }, [artisanId]);

  const requireClientRole = (actionLabel: string): boolean => {
    const user = tokenStorage.getUser();
    if (!tokenStorage.getAccessToken() || !user) {
      showToast(`Please sign in as a client to ${actionLabel}.`);
      onNavigate?.("signin");
      return false;
    }
    const roles = getUserRoles(user);
    if (!roles.includes("client")) {
      showToast("Activate your Client role from your account switcher to book artisans.");
      return false;
    }
    return true;
  };

  const handleStartDm = async () => {
    if (!artisan) return;
    if (!requireClientRole("message this artisan")) return;
    const res = await api.messaging.startConversation(artisan.id, undefined, "artisan");
    if (res.data?.id) {
      onNavigate?.("client-dashboard", {
        tab: "messages",
        conversationId: String(res.data.id),
      });
    } else {
      showToast(res.error || "Unable to start chat.");
    }
  };

  const handleOpenRequestModal = () => {
    if (!artisan) return;
    if (!requireClientRole("send a service request")) return;
    setShowRequestModal(true);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artisan) return;
    if (!reqTitle.trim() || !reqDescription.trim()) {
      showToast("Please describe the work you need done.");
      return;
    }
    if (!reqCategoryId) {
      showToast("Please select a service category.");
      return;
    }
    setIsSubmittingRequest(true);
    const res = await api.jobs.create({
      title: reqTitle.trim(),
      description: reqDescription.trim(),
      category: Number(reqCategoryId),
      district: reqDistrictId ? Number(reqDistrictId) : Number(districtsList[0]?.id || 1),
      budget_min: Number(reqBudgetMin) || 5000,
      budget_max: Number(reqBudgetMax) || 15000,
      urgency: reqUrgency,
      target_artisan: Number(artisan.id),
    });
    setIsSubmittingRequest(false);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setShowRequestModal(false);
    showToast(`Direct request sent to ${artisan.business_name || artisan.full_name}!`);
    setTimeout(() => {
      onNavigate?.("client-dashboard", { tab: "requests" });
    }, 900);
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center text-[14px] font-semibold text-[#64748B]">
          Loading artisan profile...
        </div>
      </div>
    );
  }

  if (loadError || !artisan) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center space-y-3">
          <h2 className="text-[18px] font-extrabold text-[#0A192F]">
            Unable to load artisan profile
          </h2>
          <p className="text-[13px] text-[#64748B]">{loadError}</p>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-lg bg-[#0A192F] text-white text-[13px] font-bold cursor-pointer"
            >
              Go Back
            </button>
          )}
        </div>
      </div>
    );
  }

  const displayName = artisan.business_name || artisan.full_name;
  const ratingValue = Number(artisan.rating || 0);
  const skillsList = (artisan.services_offered || "")
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const categoryBadges =
    Array.isArray(artisan.category_names) && artisan.category_names.length > 0
      ? artisan.category_names
      : artisan.primary_category_name
      ? [artisan.primary_category_name]
      : [];
  const coverageAreas =
    Array.isArray(artisan.coverage_district_names) && artisan.coverage_district_names.length > 0
      ? artisan.coverage_district_names
      : artisan.district_name
      ? [artisan.district_name]
      : [];
  const cleanPhone = (artisan.phone_number || "").replace(/^0/, "234");
  const joinedYear = artisan.date_joined
    ? new Date(artisan.date_joined).getFullYear()
    : null;

  return (
    <div className="w-full min-h-[700px] bg-[#F8FAFC] pb-16">
      {/* Toast Notice */}
      {actionNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0A192F] text-white px-4 py-3 rounded-xl shadow-xl text-[13px] font-semibold">
          {actionNotice}
        </div>
      )}

      {/* Preview Mode Banner */}
      {previewMode && (
        <div className="bg-[#0A192F] text-white border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#EA580C]" />
              <span className="font-semibold">
                Public Profile Preview — This is how Akure clients view your professional page.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.("artisan-profile")}
              className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-[12px] cursor-pointer"
            >
              Back to Edit Profile
            </button>
          </div>
        </div>
      )}

      {/* Top Back Bar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[13px] font-bold text-[#0A192F] hover:text-[#EA580C] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{previewMode ? "Back to My Profile" : "Back to Artisans Directory"}</span>
        </button>
      </div>

      {/* Main Layout */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* HERO IDENTITY CARD */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs">
          <div className="h-24 sm:h-28 bg-gradient-to-r from-[#0A192F] via-[#132B4C] to-[#1E3A5F]" />
          <div className="px-5 sm:px-8 pb-6 -mt-12 sm:-mt-14">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-4 border-white bg-[#F1F5F9] shadow-md shrink-0 flex items-center justify-center">
                  {artisan.avatar_url ? (
                    <img
                      src={artisan.avatar_url}
                      alt={displayName}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <User className="w-10 h-10 text-[#94A3B8]" />
                  )}
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-[22px] sm:text-[26px] font-extrabold text-[#0A192F] leading-tight">
                      {displayName}
                    </h1>
                    {artisan.is_verified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified Artisan
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        artisan.is_available
                          ? "bg-[#EEF4FE] text-[#1D4ED8]"
                          : "bg-[#F1F5F9] text-[#64748B]"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          artisan.is_available ? "bg-[#16A34A]" : "bg-[#94A3B8]"
                        }`}
                      />
                      {artisan.is_available ? "Available for Hire" : "Currently Busy"}
                    </span>
                  </div>

                  {artisan.business_name && artisan.full_name && artisan.business_name !== artisan.full_name && (
                    <p className="text-[13px] font-semibold text-[#475569]">
                      Lead Technician: {artisan.full_name}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[#475569] pt-0.5">
                    {artisan.primary_category_name && (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A192F]">
                        <Wrench className="w-3.5 h-3.5 text-[#EA580C]" />
                        {artisan.primary_category_name}
                      </span>
                    )}
                    {artisan.district_name && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                        {artisan.district_name}, Akure
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-bold text-[#0A192F]">
                      <Star className="w-3.5 h-3.5 text-[#EA580C] fill-[#EA580C]" />
                      {ratingValue > 0 ? ratingValue.toFixed(1) : "New"}
                      <span className="font-medium text-[#64748B]">
                        ({artisan.reviews_count || 0} reviews)
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action CTAs */}
              {!previewMode && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleOpenRequestModal}
                    className="h-10.5 px-5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Briefcase className="w-4 h-4" />
                    <span>Request Service</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartDm}
                    className="h-10.5 px-4 rounded-xl bg-[#0A192F] hover:bg-[#132B4C] text-white text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Message Pro</span>
                  </button>
                  {artisan.phone_number && (
                    <a
                      href={`tel:${artisan.phone_number}`}
                      className="h-10.5 px-3.5 rounded-xl bg-[#EEF4FE] hover:bg-[#E0ECFF] text-[#1D4ED8] text-[13px] font-bold inline-flex items-center gap-1.5"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call</span>
                    </a>
                  )}
                  {cleanPhone && (
                    <a
                      href={`https://wa.me/${cleanPhone}`}
                      target="_blank"
                      rel="noreferrer"
                      className="h-10.5 px-3.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-[13px] font-bold inline-flex items-center gap-1.5"
                    >
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Category Tags Bar */}
            {categoryBadges.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-[#F1F5F9]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mr-1">
                  Trades Covered:
                </span>
                {categoryBadges.map((catName) => (
                  <span
                    key={catName}
                    className="px-3 py-1 rounded-full bg-[#FFF7ED] text-[#C2410C] text-[12px] font-bold"
                  >
                    {catName}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* TWO-COLUMN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT MAIN COLUMN */}
          <div className="lg:col-span-8 space-y-6">
            {/* About / Bio */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-3">
              <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                About {displayName}
              </h2>
              <p className="text-[13.5px] text-[#475569] leading-relaxed whitespace-pre-line">
                {artisan.bio ||
                  `${displayName} provides reliable ${artisan.primary_category_name || "trade"} services across ${artisan.district_name || "Akure"}.`}
              </p>
            </section>

            {/* Skills & Specialisations */}
            {skillsList.length > 0 && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-3">
                <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                  Skills &amp; Specialisations
                </h2>
                <div className="flex flex-wrap gap-2">
                  {skillsList.map((skill, idx) => (
                    <span
                      key={`${skill}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#EEF4FE] text-[#1D4ED8] text-[12.5px] font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{skill}</span>
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Work Portfolio Gallery */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                  Work Portfolio
                </h2>
                <span className="text-[12px] font-semibold text-[#64748B]">
                  {artisan.portfolio_items?.length || 0} project(s)
                </span>
              </div>

              {artisan.portfolio_items && artisan.portfolio_items.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  {artisan.portfolio_items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className="text-left rounded-xl overflow-hidden border border-[#E2E8F0] hover:border-[#EA580C] transition-colors bg-[#F8FAFC] cursor-pointer group"
                    >
                      <div className="aspect-4/3 w-full overflow-hidden bg-gray-100">
                        <img
                          src={item.image_url}
                          alt={item.title || "Portfolio work"}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-3">
                        <p className="text-[12.5px] font-bold text-[#0A192F] truncate">
                          {item.title || "Completed Project"}
                        </p>
                        {item.caption && (
                          <p className="text-[11.5px] text-[#64748B] line-clamp-2 mt-0.5">
                            {item.caption}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-dashed border-[#CBD5E1] text-center text-[13px] text-[#64748B]">
                  No portfolio photos have been added yet.
                </div>
              )}
            </section>

            {/* Client Reviews */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                  Client Reviews ({reviews.length})
                </h2>
                <div className="inline-flex items-center gap-1 text-[13px] font-extrabold text-[#0A192F]">
                  <Star className="w-4 h-4 text-[#EA580C] fill-[#EA580C]" />
                  <span>{ratingValue > 0 ? ratingValue.toFixed(1) : "New"}</span>
                </div>
              </div>

              {reviews.length > 0 ? (
                <div className="divide-y divide-[#F1F5F9]">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-[#0A192F]">
                          {rev.client_name || "Akure Client"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#EA580C]">
                          <Star className="w-3.5 h-3.5 fill-[#EA580C]" />
                          {rev.rating}.0
                        </span>
                      </div>
                      {rev.comment && (
                        <p className="text-[13px] text-[#475569] leading-relaxed">
                          {rev.comment}
                        </p>
                      )}
                      {rev.created_at && (
                        <p className="text-[11px] text-[#94A3B8]">
                          {new Date(rev.created_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-dashed border-[#CBD5E1] text-center text-[13px] text-[#64748B]">
                  No written client reviews yet. Completed bookings will appear here.
                </div>
              )}
            </section>
          </div>

          {/* RIGHT SIDEBAR: PRICING, COVERAGE, WORKING HOURS & VERIFICATION */}
          <aside className="lg:col-span-4 space-y-5">
            {/* Key Metrics Card */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <h3 className="text-[14px] font-extrabold text-[#0A192F]">
                Service Summary
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] font-bold text-[#64748B] block">
                    Starting Rate
                  </span>
                  <span className="text-[16px] font-extrabold text-[#15803D] tabular-nums">
                    ₦{Number(artisan.starting_price || 0).toLocaleString()}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] font-bold text-[#64748B] block">
                    Experience
                  </span>
                  <span className="text-[16px] font-extrabold text-[#0A192F] tabular-nums">
                    {artisan.years_of_experience ?? 0}+ Years
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-[#F1F5F9] text-[13px]">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#EA580C] mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
                      Working Hours
                    </span>
                    <span className="font-semibold text-[#0A192F]">
                      {artisan.working_hours || "Mon–Sat, 8:00 AM – 6:00 PM"}
                    </span>
                  </div>
                </div>

                {joinedYear && (
                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-[#EA580C] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
                        Member Since
                      </span>
                      <span className="font-semibold text-[#0A192F]">{joinedYear}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Service Coverage */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#EA580C]" />
                <h3 className="text-[14px] font-extrabold text-[#0A192F]">
                  Base &amp; Service Coverage
                </h3>
              </div>
              {artisan.district_name && (
                <p className="text-[12.5px] text-[#475569]">
                  Base District:{" "}
                  <strong className="text-[#0A192F]">{artisan.district_name}</strong>
                </p>
              )}
              <div className="flex flex-wrap gap-1.5">
                {coverageAreas.map((area) => (
                  <span
                    key={area}
                    className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#0A192F] text-[11.5px] font-semibold"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>

            {/* Verification & Trust */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className={`w-4 h-4 ${
                    artisan.is_verified ? "text-[#16A34A]" : "text-[#94A3B8]"
                  }`}
                />
                <h3 className="text-[14px] font-extrabold text-[#0A192F]">
                  Trust &amp; Verification
                </h3>
              </div>
              <p className="text-[12.5px] text-[#475569] leading-relaxed">
                {artisan.is_verified
                  ? "This artisan has completed NIN & identity verification with Akure HandiConnect."
                  : "Identity verification is currently pending review."}
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* PORTFOLIO LIGHTBOX */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-[#0A192F]/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-black max-h-[70vh] flex items-center justify-center">
              <img
                src={lightboxItem.image_url}
                alt={lightboxItem.title || "Portfolio"}
                className="max-h-[70vh] w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <h4 className="text-[15px] font-extrabold text-[#0A192F]">
                {lightboxItem.title || "Completed Work"}
              </h4>
              {lightboxItem.caption && (
                <p className="text-[13px] text-[#475569] mt-1">{lightboxItem.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* REQUEST SERVICE MODAL */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 bg-[#0A192F]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-start justify-between border-b border-[#F1F5F9] pb-3">
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#EA580C]">
                  Direct Service Request
                </span>
                <h3 className="text-[16px] font-extrabold text-[#0A192F] mt-0.5">
                  Hire {displayName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="space-y-3">
              <div>
                <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                  Service Title
                </label>
                <input
                  type="text"
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                    Category
                  </label>
                  <select
                    value={reqCategoryId}
                    onChange={(e) => setReqCategoryId(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                    required
                  >
                    <option value="">Select Category</option>
                    {categoriesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                    District
                  </label>
                  <select
                    value={reqDistrictId}
                    onChange={(e) => setReqDistrictId(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                  >
                    <option value="">Select District</option>
                    {districtsList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                    Min Budget (₦)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={reqBudgetMin}
                    onChange={(e) => setReqBudgetMin(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                    Max Budget (₦)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={reqBudgetMax}
                    onChange={(e) => setReqBudgetMax(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                  Urgency
                </label>
                <select
                  value={reqUrgency}
                  onChange={(e) => setReqUrgency(e.target.value as "low" | "medium" | "high")}
                  className="w-full h-10 px-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                >
                  <option value="high">Today (Urgent)</option>
                  <option value="medium">Within 24 Hours</option>
                  <option value="low">Flexible</option>
                </select>
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                  Work Description &amp; Address Landmark
                </label>
                <textarea
                  rows={3}
                  value={reqDescription}
                  onChange={(e) => setReqDescription(e.target.value)}
                  placeholder="Describe the issue, location landmark in Akure, and preferred time..."
                  className="w-full p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="h-10 px-4 rounded-lg border border-[#E2E8F0] text-[13px] font-bold text-[#475569] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRequest}
                  className="h-10 px-5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer"
                >
                  {isSubmittingRequest ? "Sending..." : "Send Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
