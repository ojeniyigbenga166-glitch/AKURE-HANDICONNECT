"use client";

import React, { useEffect, useRef, useState } from "react";
import { api, ArtisanPortfolioItem, tokenStorage, UserSession } from "@/lib/api";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Camera,
  Check,
  Clock,
  Eye,
  FileText,
  ImagePlus,
  LayoutDashboard,
  Lock,
  MapPin,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Wallet,
  Wrench,
  X,
} from "lucide-react";

interface ArtisanProfileManagerProps {
  onBack?: () => void;
  onNavigate?: (screen: string, payload?: any) => void;
  onUserUpdated?: (user: UserSession) => void;
}

const WORKING_HOUR_PRESETS = [
  "Mon–Sat, 8:00 AM – 6:00 PM",
  "Mon–Fri, 8:00 AM – 5:00 PM",
  "Mon–Sat, 7:00 AM – 7:00 PM",
  "Daily, 24/7 Emergency Support",
];

export default function ArtisanProfileManager({
  onBack,
  onNavigate,
  onUserUpdated,
}: ArtisanProfileManagerProps) {
  const [user, setUser] = useState<UserSession | null>(() => tokenStorage.getUser());
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Catalogs
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [districts, setDistricts] = useState<{ id: number; name: string }[]>([]);

  // Section 1: Personal Account Information (Private)
  const [personalForm, setPersonalForm] = useState({
    first_name: "",
    last_name: "",
    phone_number: "",
    email: "",
  });
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);

  // Section 2: Public Professional Service Profile
  const [serviceForm, setServiceForm] = useState({
    business_name: "",
    bio: "",
    is_available: true,
    primary_category: "",
    categories: [] as number[],
    services_offered: "",
    years_of_experience: "1",
    starting_price: "5000",
    district: "",
    coverage_districts: [] as number[],
    working_hours: "Mon–Sat, 8:00 AM – 6:00 PM",
  });
  const [newSkillInput, setNewSkillInput] = useState("");
  const [isSavingService, setIsSavingService] = useState(false);

  // Profile Photograph & Portfolio
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [portfolioItems, setPortfolioItems] = useState<ArtisanPortfolioItem[]>([]);
  const [portfolioTitle, setPortfolioTitle] = useState("");
  const [portfolioCaption, setPortfolioCaption] = useState("");
  const [portfolioFile, setPortfolioFile] = useState<File | null>(null);
  const [isUploadingPortfolio, setIsUploadingPortfolio] = useState(false);
  const portfolioInputRef = useRef<HTMLInputElement | null>(null);

  // Verification Status (from KYC API)
  const [kycStatus, setKycStatus] = useState<{
    is_verified: boolean;
    status: "pending" | "under_review" | "verified" | "rejected";
    reviewer_notes: string;
    documents_count: number;
  }>({
    is_verified: Boolean(tokenStorage.getUser()?.is_verified),
    status: tokenStorage.getUser()?.is_verified ? "verified" : "pending",
    reviewer_notes: "",
    documents_count: 0,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const hydrateFromUser = (u: UserSession) => {
    setUser(u);
    setPersonalForm({
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      phone_number: u.phone_number || "",
      email: u.email || "",
    });
    const ap = u.artisan_profile || {};
    const primaryCatStr = ap.primary_category ? String(ap.primary_category) : "";
    const catList = Array.isArray(ap.categories)
      ? ap.categories.map((c: any) => Number(c)).filter((n: number) => !Number.isNaN(n))
      : ap.primary_category
      ? [Number(ap.primary_category)]
      : [];
    const baseDistStr = ap.district ? String(ap.district) : "";
    const covList = Array.isArray(ap.coverage_districts)
      ? ap.coverage_districts.map((d: any) => Number(d)).filter((n: number) => !Number.isNaN(n))
      : ap.district
      ? [Number(ap.district)]
      : [];

    setServiceForm({
      business_name: ap.business_name || u.full_name || "",
      bio: ap.bio || "",
      is_available: ap.is_available !== false,
      primary_category: primaryCatStr,
      categories: catList,
      services_offered: ap.services_offered || "",
      years_of_experience: String(ap.years_of_experience ?? 1),
      starting_price: String(ap.starting_price ?? 5000),
      district: baseDistStr,
      coverage_districts: covList,
      working_hours: ap.working_hours || "Mon–Sat, 8:00 AM – 6:00 PM",
    });
    setAvatarUrl(ap.avatar_url || "");
    setPortfolioItems(Array.isArray(ap.portfolio_items) ? ap.portfolio_items : []);
    onUserUpdated?.(u);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api.catalog.getCategories(),
      api.catalog.getDistricts(),
      tokenStorage.getAccessToken() ? api.auth.getMe() : Promise.resolve({ data: null }),
      tokenStorage.getAccessToken() ? api.kyc.getVerificationStatus() : Promise.resolve({ data: null }),
    ]).then(([catsRes, distsRes, meRes, kycRes]) => {
      if (!active) return;
      if (Array.isArray(catsRes.data)) setCategories(catsRes.data);
      if (Array.isArray(distsRes.data)) setDistricts(distsRes.data);
      if (meRes.data) {
        tokenStorage.setUser(meRes.data);
        hydrateFromUser(meRes.data);
      } else {
        const cached = tokenStorage.getUser();
        if (cached) hydrateFromUser(cached);
      }
      if (kycRes.data) {
        setKycStatus({
          is_verified: Boolean(kycRes.data.is_verified),
          status: kycRes.data.status || "pending",
          reviewer_notes: kycRes.data.reviewer_notes || "",
          documents_count: Array.isArray(kycRes.data.documents) ? kycRes.data.documents.length : 0,
        });
      }
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personalForm.first_name.trim() || !personalForm.last_name.trim()) {
      showToast("First and last name are required.");
      return;
    }
    setIsSavingPersonal(true);
    const res = await api.artisans.updateProfile({
      first_name: personalForm.first_name.trim(),
      last_name: personalForm.last_name.trim(),
      phone_number: personalForm.phone_number.trim(),
    });
    setIsSavingPersonal(false);
    if (res.error || !res.data) {
      showToast(res.error || "Unable to update personal account details.");
      return;
    }
    hydrateFromUser(res.data);
    showToast("Personal account information saved.");
  };

  const handleSaveServiceProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const primaryCatId = serviceForm.primary_category ? Number(serviceForm.primary_category) : null;
    const mergedCats = Array.from(
      new Set([
        ...(primaryCatId ? [primaryCatId] : []),
        ...serviceForm.categories,
      ])
    );
    if (!primaryCatId && mergedCats.length === 0) {
      showToast("Please select a primary trade category.");
      return;
    }

    const baseDistrictId = serviceForm.district ? Number(serviceForm.district) : null;
    const mergedCoverage = Array.from(
      new Set([
        ...(baseDistrictId ? [baseDistrictId] : []),
        ...serviceForm.coverage_districts,
      ])
    );

    setIsSavingService(true);
    const res = await api.artisans.updateProfile({
      business_name: serviceForm.business_name.trim(),
      bio: serviceForm.bio.trim(),
      is_available: serviceForm.is_available,
      primary_category: primaryCatId ?? mergedCats[0] ?? null,
      categories: mergedCats,
      services_offered: serviceForm.services_offered.trim(),
      years_of_experience: Number(serviceForm.years_of_experience) || 0,
      starting_price: Number(serviceForm.starting_price) || 0,
      district: baseDistrictId ?? mergedCoverage[0] ?? null,
      coverage_districts: mergedCoverage,
      working_hours: serviceForm.working_hours.trim() || "Mon–Sat, 8:00 AM – 6:00 PM",
    });
    setIsSavingService(false);
    if (res.error || !res.data) {
      showToast(res.error || "Unable to save public service profile.");
      return;
    }
    hydrateFromUser(res.data);
    showToast("Public service profile updated and published to the directory.");
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    const res = await api.artisans.uploadAvatar(file);
    setIsUploadingAvatar(false);
    if (e.target) e.target.value = "";
    if (res.error || !res.data) {
      showToast(res.error || "Failed to upload profile photograph.");
      return;
    }
    if (res.data.user) hydrateFromUser(res.data.user);
    showToast("Profile photograph updated.");
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioFile) {
      showToast("Please choose an image file for your work sample.");
      return;
    }
    setIsUploadingPortfolio(true);
    const res = await api.artisans.addPortfolioItem({
      title: portfolioTitle.trim() || "Completed Work",
      caption: portfolioCaption.trim(),
      image: portfolioFile,
    });
    setIsUploadingPortfolio(false);
    if (res.error || !res.data) {
      showToast(res.error || "Failed to upload portfolio item.");
      return;
    }
    setPortfolioItems((prev) => [res.data!, ...prev]);
    setPortfolioTitle("");
    setPortfolioCaption("");
    setPortfolioFile(null);
    if (portfolioInputRef.current) portfolioInputRef.current.value = "";
    showToast("Work sample added to your public portfolio.");
  };

  const handleDeletePortfolio = async (itemId: number) => {
    const res = await api.artisans.deletePortfolioItem(itemId);
    if (res.error) {
      showToast(res.error || "Unable to remove portfolio item.");
      return;
    }
    setPortfolioItems((prev) => prev.filter((item) => item.id !== itemId));
    showToast("Portfolio item removed.");
  };

  const skillsList = serviceForm.services_offered
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const handleAddSkill = () => {
    const val = newSkillInput.trim();
    if (!val) return;
    if (skillsList.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setNewSkillInput("");
      return;
    }
    const updated = [...skillsList, val].join(", ");
    setServiceForm((prev) => ({ ...prev, services_offered: updated }));
    setNewSkillInput("");
  };

  const handleRemoveSkill = (skill: string) => {
    const updated = skillsList.filter((s) => s !== skill).join(", ");
    setServiceForm((prev) => ({ ...prev, services_offered: updated }));
  };

  const primaryCategoryName =
    categories.find((c) => String(c.id) === serviceForm.primary_category)?.name ||
    user?.artisan_profile?.primary_category_name ||
    "Trade Not Set";

  const baseDistrictName =
    districts.find((d) => String(d.id) === serviceForm.district)?.name ||
    user?.artisan_profile?.district_name ||
    "Akure";

  const selectedCoverageNames = districts
    .filter((d) => serviceForm.coverage_districts.includes(d.id))
    .map((d) => d.name);

  const selectedCategoryNames = categories
    .filter((c) => serviceForm.categories.includes(c.id))
    .map((c) => c.name);

  return (
    <div className="w-full min-h-[700px] bg-[#F8FAFC] pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0A192F] text-white px-4 py-3 rounded-xl shadow-xl border border-white/10 text-[13px] font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-[#16A34A]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navigation & Sub-Bar */}
      <div className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="mt-0.5 w-9 h-9 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] flex items-center justify-center text-[#0A192F] cursor-pointer shrink-0"
                title="Back to Artisan Dashboard"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
                  Artisan Pro · Identity &amp; Storefront
                </span>
                {kycStatus.is_verified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10.5px] font-bold">
                    <BadgeCheck className="w-3 h-3" />
                    Verified Pro
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10.5px] font-bold">
                    <ShieldAlert className="w-3 h-3" />
                    {kycStatus.status === "under_review" ? "KYC Under Review" : "Verification Pending"}
                  </span>
                )}
              </div>
              <h1 className="text-[22px] sm:text-[26px] font-extrabold text-[#0A192F] tracking-tight mt-0.5">
                My Profile
              </h1>
              <p className="text-[13px] text-[#64748B]">
                Manage your private personal account details separately from your public professional service profile.
              </p>
            </div>
          </div>

          {/* Dedicated Preview Action & Quick Artisan Pro Nav */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                user?.id &&
                onNavigate?.("public-artisan-profile", {
                  artisanId: String(user.id),
                  previewMode: true,
                })
              }
              disabled={!user?.id}
              className="h-10 px-4 rounded-lg bg-[#0A192F] hover:bg-[#132B4C] disabled:opacity-50 text-white text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Eye className="w-4 h-4 text-[#EA580C]" />
              <span>Preview Public Profile</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("artisan-dashboard")}
              className="h-10 px-3.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0A192F] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("artisan-quotes")}
              className="h-10 px-3.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0A192F] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#64748B]" />
              <span>My Quotes</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("artisan-wallet")}
              className="h-10 px-3.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0A192F] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Wallet</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("artisan-kyc")}
              className="h-10 px-3.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0A192F] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>Verification</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center text-[14px] font-semibold text-[#64748B]">
            Loading your profile settings...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT / MAIN COLUMN: STRUCTURED PROFILE SECTIONS */}
            <div className="lg:col-span-8 space-y-6">
              {/* =================================================================
                  PART 1: PERSONAL ACCOUNT INFORMATION (PRIVATE)
                  ================================================================= */}
              <form
                onSubmit={handleSavePersonal}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F1F5F9] pb-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] text-[#0A192F] flex items-center justify-center shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                          Personal Information
                        </h2>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#475569] text-[10.5px] font-bold">
                          <Lock className="w-3 h-3" />
                          Account Details
                        </span>
                      </div>
                      <p className="text-[12.5px] text-[#64748B] mt-0.5">
                        Your legal name and contact credentials used for payouts, KYC, and account security.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={personalForm.first_name}
                      onChange={(e) =>
                        setPersonalForm({ ...personalForm, first_name: e.target.value })
                      }
                      className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={personalForm.last_name}
                      onChange={(e) =>
                        setPersonalForm({ ...personalForm, last_name: e.target.value })
                      }
                      className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={personalForm.phone_number}
                      onChange={(e) =>
                        setPersonalForm({ ...personalForm, phone_number: e.target.value })
                      }
                      className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={personalForm.email}
                      disabled
                      className="w-full h-10 px-3.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-[13px] text-[#64748B] cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={isSavingPersonal}
                    className="h-9.5 px-4 rounded-lg bg-[#0A192F] hover:bg-[#132B4C] disabled:opacity-60 text-white text-[12.5px] font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingPersonal ? "Saving..." : "Save Personal Info"}</span>
                  </button>
                </div>
              </form>

              {/* =================================================================
                  PART 2: PROFILE PHOTOGRAPH & PORTFOLIO
                  ================================================================= */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
                <div className="flex items-start gap-3 border-b border-[#F1F5F9] pb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center shrink-0">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                      Profile Photograph &amp; Portfolio
                    </h2>
                    <p className="text-[12.5px] text-[#64748B] mt-0.5">
                      Upload a clear profile photo and showcase real completed jobs to build trust with Akure clients.
                    </p>
                  </div>
                </div>

                {/* Avatar Upload Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#E2E8F0] bg-white shrink-0 flex items-center justify-center">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={serviceForm.business_name || personalForm.first_name || "Profile"}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <User className="w-7 h-7 text-[#94A3B8]" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-[13.5px] font-bold text-[#0A192F]">
                        Professional Display Photo
                      </h3>
                      <p className="text-[12px] text-[#64748B] mt-0.5">
                        JPG or PNG recommended. Shown in search results and your public profile header.
                      </p>
                    </div>
                  </div>
                  <div>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarSelected}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      className="h-9.5 px-4 rounded-lg border border-[#0A192F] bg-white hover:bg-[#0A192F] hover:text-white text-[#0A192F] text-[12.5px] font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{isUploadingAvatar ? "Uploading..." : "Upload Photo"}</span>
                    </button>
                  </div>
                </div>

                {/* Portfolio Upload & Gallery */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13.5px] font-bold text-[#0A192F]">
                      Work Portfolio ({portfolioItems.length})
                    </h3>
                  </div>

                  {portfolioItems.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {portfolioItems.map((item) => (
                        <div
                          key={item.id}
                          className="group relative rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC]"
                        >
                          <div className="aspect-4/3 w-full overflow-hidden bg-gray-100">
                            <img
                              src={item.image_url}
                              alt={item.title || "Portfolio work"}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-2.5 flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12px] font-bold text-[#0A192F] truncate">
                                {item.title || "Completed Job"}
                              </p>
                              {item.caption && (
                                <p className="text-[11px] text-[#64748B] line-clamp-1">
                                  {item.caption}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeletePortfolio(item.id)}
                              className="p-1.5 rounded-lg text-[#DC2626] hover:bg-red-50 cursor-pointer shrink-0"
                              title="Remove work sample"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-5 rounded-xl border border-dashed border-[#CBD5E1] text-center text-[12.5px] text-[#64748B]">
                      No portfolio photos uploaded yet. Add photos of your installations or repairs below.
                    </div>
                  )}

                  <form
                    onSubmit={handleAddPortfolio}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 items-end"
                  >
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-[#475569] mb-1">
                        Project Title
                      </label>
                      <input
                        type="text"
                        value={portfolioTitle}
                        onChange={(e) => setPortfolioTitle(e.target.value)}
                        placeholder="e.g. 5kVA Solar Setup"
                        className="w-full h-9.5 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-[#475569] mb-1">
                        Short Caption
                      </label>
                      <input
                        type="text"
                        value={portfolioCaption}
                        onChange={(e) => setPortfolioCaption(e.target.value)}
                        placeholder="e.g. Alagbaka residence"
                        className="w-full h-9.5 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                      />
                    </div>
                    <div className="sm:col-span-4 flex items-center gap-2">
                      <input
                        ref={portfolioInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => setPortfolioFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => portfolioInputRef.current?.click()}
                        className="flex-1 h-9.5 px-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white text-[12px] font-semibold text-[#0A192F] truncate cursor-pointer"
                      >
                        {portfolioFile ? portfolioFile.name : "Choose Image"}
                      </button>
                      <button
                        type="submit"
                        disabled={isUploadingPortfolio}
                        className="h-9.5 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{isUploadingPortfolio ? "Adding..." : "Add"}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </section>

              {/* =================================================================
                  PART 3: PUBLIC PROFESSIONAL SERVICE PROFILE (STRUCTURED FORM)
                  ================================================================= */}
              <form onSubmit={handleSaveServiceProfile} className="space-y-6">
                {/* 3A. Business / Display Information */}
                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#EEF4FE] text-[#2563EB] flex items-center justify-center shrink-0">
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                          Business &amp; Display Information
                        </h2>
                        <p className="text-[12.5px] text-[#64748B] mt-0.5">
                          How your trade brand appears to clients across Akure.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setServiceForm((prev) => ({ ...prev, is_available: !prev.is_available }))
                      }
                      className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold border transition-colors cursor-pointer shrink-0 ${
                        serviceForm.is_available
                          ? "bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]"
                          : "bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]"
                      }`}
                    >
                      {serviceForm.is_available ? "Available for Jobs" : "Currently Busy"}
                    </button>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Business / Display Name
                    </label>
                    <input
                      type="text"
                      value={serviceForm.business_name}
                      onChange={(e) =>
                        setServiceForm({ ...serviceForm, business_name: e.target.value })
                      }
                      placeholder="e.g. CoolAir AC Solutions Akure"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Professional Bio &amp; Service Guarantee
                    </label>
                    <textarea
                      rows={3}
                      value={serviceForm.bio}
                      onChange={(e) => setServiceForm({ ...serviceForm, bio: e.target.value })}
                      placeholder="Describe your experience, diagnostic process, workmanship warranty, and equipment..."
                      className="w-full p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    />
                  </div>
                </section>

                {/* 3B. Primary Trade & Additional Service Categories */}
                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-3 border-b border-[#F1F5F9] pb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                        Primary Trade &amp; Additional Service Categories
                      </h2>
                      <p className="text-[12.5px] text-[#64748B] mt-0.5">
                        Clients and job requests are matched to your primary trade and all additional categories selected below.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Primary Trade Category
                    </label>
                    <select
                      value={serviceForm.primary_category}
                      onChange={(e) => {
                        const val = e.target.value;
                        const num = val ? Number(val) : null;
                        setServiceForm((prev) => ({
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
                      <option value="">Select Primary Trade</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-2">
                      Additional Service Categories
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((cat) => {
                        const checked = serviceForm.categories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() =>
                              setServiceForm((prev) => ({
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
                </section>

                {/* 3C. Skills & Specialisations */}
                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-3 border-b border-[#F1F5F9] pb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                        Skills &amp; Specialisations
                      </h2>
                      <p className="text-[12.5px] text-[#64748B] mt-0.5">
                        Highlight specific repairs, installations, and equipment you handle.
                      </p>
                    </div>
                  </div>

                  {skillsList.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {skillsList.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF4FE] text-[#1D4ED8] text-[12px] font-bold"
                        >
                          <span>{skill}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(skill)}
                            className="hover:text-[#0A192F] cursor-pointer"
                            title={`Remove ${skill}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSkillInput}
                      onChange={(e) => setNewSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSkill();
                        }
                      }}
                      placeholder="Add a skill (e.g. Inverter Installation, Gas Refill)"
                      className="flex-1 h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    />
                    <button
                      type="button"
                      onClick={handleAddSkill}
                      className="h-10 px-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white text-[#0A192F] text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Skill</span>
                    </button>
                  </div>
                </section>

                {/* 3D. Experience & Pricing + Working Hours */}
                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-3 border-b border-[#F1F5F9] pb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                        Experience, Pricing &amp; Working Hours
                      </h2>
                      <p className="text-[12.5px] text-[#64748B] mt-0.5">
                        Set transparent callout pricing, years in the trade, and your service schedule.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                        Years of Experience
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={serviceForm.years_of_experience}
                        onChange={(e) =>
                          setServiceForm({ ...serviceForm, years_of_experience: e.target.value })
                        }
                        className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                        Starting / Callout Price (₦)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={serviceForm.starting_price}
                        onChange={(e) =>
                          setServiceForm({ ...serviceForm, starting_price: e.target.value })
                        }
                        className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C] tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Working Hours
                    </label>
                    <input
                      type="text"
                      value={serviceForm.working_hours}
                      onChange={(e) =>
                        setServiceForm({ ...serviceForm, working_hours: e.target.value })
                      }
                      placeholder="e.g. Mon–Sat, 8:00 AM – 6:00 PM"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {WORKING_HOUR_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setServiceForm((prev) => ({ ...prev, working_hours: preset }))
                          }
                          className="px-2.5 py-1 rounded-md bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[11px] font-semibold text-[#475569] cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* 3E. Base District & Service Coverage */}
                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-3 border-b border-[#F1F5F9] pb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FFF0E6] text-[#EA580C] flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-extrabold text-[#0A192F]">
                        Base District &amp; Service Coverage
                      </h2>
                      <p className="text-[12.5px] text-[#64748B] mt-0.5">
                        Choose your primary base in Akure and all surrounding districts you travel to.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-1.5">
                      Base District in Akure
                    </label>
                    <select
                      value={serviceForm.district}
                      onChange={(e) => {
                        const val = e.target.value;
                        const num = val ? Number(val) : null;
                        setServiceForm((prev) => ({
                          ...prev,
                          district: val,
                          coverage_districts:
                            num && !prev.coverage_districts.includes(num)
                              ? [num, ...prev.coverage_districts]
                              : prev.coverage_districts,
                        }));
                      }}
                      className="w-full h-10 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    >
                      <option value="">Select Base District</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#0A192F] mb-2">
                      Service Coverage Areas
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {districts.map((d) => {
                        const checked = serviceForm.coverage_districts.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() =>
                              setServiceForm((prev) => ({
                                ...prev,
                                coverage_districts: checked
                                  ? prev.coverage_districts.filter((id) => id !== d.id)
                                  : [...prev.coverage_districts, d.id],
                              }))
                            }
                            className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer ${
                              checked
                                ? "bg-[#0A192F] border-[#0A192F] text-white"
                                : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:border-[#0A192F]/40"
                            }`}
                          >
                            {d.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-[#F1F5F9]">
                    <button
                      type="submit"
                      disabled={isSavingService}
                      className="h-10.5 px-6 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSavingService ? "Saving..." : "Save Public Service Profile"}</span>
                    </button>
                  </div>
                </section>
              </form>
            </div>

            {/* RIGHT SIDEBAR: VERIFICATION STATUS + PROMINENT PROFILE PREVIEW */}
            <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
              {/* Verification Status Card */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Verification Status
                  </span>
                  {kycStatus.is_verified ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                      Verified
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-bold capitalize">
                      {kycStatus.status.replace("_", " ")}
                    </span>
                  )}
                </div>

                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      kycStatus.is_verified
                        ? "bg-[#DCFCE7] text-[#15803D]"
                        : "bg-[#FFF7ED] text-[#EA580C]"
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-extrabold text-[#0A192F]">
                      {kycStatus.is_verified
                        ? "NIN & Identity Verified"
                        : kycStatus.status === "under_review"
                        ? "Documents Under Review"
                        : "Complete KYC Verification"}
                    </h3>
                    <p className="text-[12px] text-[#64748B] mt-0.5">
                      {kycStatus.is_verified
                        ? "Your verified badge is displayed on your public profile and boosts client trust."
                        : `${kycStatus.documents_count} document(s) submitted. Verify your NIN/ID to unlock higher search ranking.`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate?.("artisan-kyc")}
                  className="w-full h-9.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white text-[#0A192F] text-[12.5px] font-bold cursor-pointer transition-colors"
                >
                  {kycStatus.is_verified ? "View Verification Records" : "Open KYC Verification"}
                </button>
              </div>

              {/* Prominent Public Profile Preview Card */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs">
                <div className="bg-[#0A192F] px-5 py-4 text-white flex items-center justify-between">
                  <div>
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#EA580C]">
                      Live Public Profile Preview
                    </span>
                    <p className="text-[12px] text-white/75 mt-0.5">
                      Synced with your current edits
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      user?.id &&
                      onNavigate?.("public-artisan-profile", {
                        artisanId: String(user.id),
                        previewMode: true,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Full Preview</span>
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#F1F5F9] shrink-0 flex items-center justify-center">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={serviceForm.business_name || "Artisan"}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <User className="w-6 h-6 text-[#94A3B8]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-[15.5px] font-extrabold text-[#0A192F] truncate">
                          {serviceForm.business_name ||
                            `${personalForm.first_name} ${personalForm.last_name}`.trim() ||
                            "Your Business Name"}
                        </h4>
                        {kycStatus.is_verified && (
                          <BadgeCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                        )}
                      </div>
                      <p className="text-[12px] text-[#64748B] font-semibold truncate">
                        {primaryCategoryName} · {serviceForm.years_of_experience || 0}+ yrs exp
                      </p>
                      <p className="text-[12.5px] font-extrabold text-[#15803D] mt-0.5 tabular-nums">
                        From ₦{Number(serviceForm.starting_price || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {selectedCategoryNames.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedCategoryNames.map((name) => (
                        <span
                          key={name}
                          className="px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#C2410C] text-[11px] font-bold"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}

                  {serviceForm.bio && (
                    <p className="text-[12.5px] text-[#475569] leading-relaxed line-clamp-3">
                      {serviceForm.bio}
                    </p>
                  )}

                  {skillsList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {skillsList.slice(0, 6).map((skill) => (
                        <span
                          key={skill}
                          className="bg-[#EEF4FE] text-[#1D4ED8] text-[11px] font-semibold px-2.5 py-1 rounded-md"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5 pt-3 border-t border-[#F1F5F9] text-[12px] text-[#475569]">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                      <span className="truncate">
                        Base: <strong className="text-[#0A192F]">{baseDistrictName}</strong>
                        {selectedCoverageNames.length > 1
                          ? ` (+${selectedCoverageNames.length - 1} areas)`
                          : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                      <span className="truncate">{serviceForm.working_hours}</span>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
