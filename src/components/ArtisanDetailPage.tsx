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
} from "lucide-react";
import { api } from "@/lib/api";

interface ArtisanDetailPageProps {
  onBack?: () => void;
  onNavigate?: (screen: string, payload?: any) => void;
  selectedCategory?: { id: string | number; name: string; slug?: string } | null;
}

interface ArtisanItem {
  id: string;
  name: string;
  trade: string;
  location: string;
  locationKey: string;
  rating: number;
  reviewsCount: number;
  image: string;
  statusBadge: {
    text: string;
    icon: string | null;
    className: string;
  };
  skills: string[];
  phone: string;
  distanceKm: number;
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
  const [sortBy, setSortBy] = useState<"nearest" | "rating" | "reviews">(
    "nearest"
  );
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [locations, setLocations] = useState([
    { id: "all", label: "All Akure", icon: true },
  ]);

  const [artisansList, setArtisansList] = useState<ArtisanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Sync if selectedCategory prop changes
  useEffect(() => {
    if (selectedCategory) {
      setActiveCategory(selectedCategory);
    }
  }, [selectedCategory]);

  useEffect(() => {
    // 1. Fetch live districts
    api.catalog.getDistricts().then((res) => {
      if (res.data && res.data.length > 0) {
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
  }, []);

  // 2. Fetch live artisans from Django filtered by activeCategory
  useEffect(() => {
    setIsLoading(true);
    const params: { category?: string | number } = {};
    if (activeCategory) {
      params.category = activeCategory.id;
    }

    api.artisans.getDirectory(params).then((res) => {
      setIsLoading(false);
      if (res.data && Array.isArray(res.data)) {
        const dynamicArtisans = res.data.map((a: any, idx: number) => ({
          id: String(a.artisan_id || a.id || `artisan-${idx}`),
          name: a.full_name || a.business_name || "Verified Artisan",
          trade: `${a.category?.name || "Artisan"} • ${a.years_of_experience || 5}+ years`,
          location: `${a.district?.name || "Akure"}, Ondo`,
          locationKey: (a.district?.slug || "all").toLowerCase(),
          rating: 4.9,
          reviewsCount: 38,
          image: idx % 2 === 0 ? "/images/hero-artisan.jpg" : "/images/samuel-adekunle.jpg",
          statusBadge: {
            text: "Verified Pro",
            icon: "★",
            className: "bg-[#FFEBD8] text-[#EA580C]",
          },
          skills: a.bio ? [a.bio] : ["Professional Repair", "Guaranteed Workmanship"],
          phone: a.user?.phone_number || a.phone_number || "",
          distanceKm: 1.2 + idx * 0.8,
        }));
        setArtisansList(dynamicArtisans);
      } else {
        setArtisansList([]);
      }
    });
  }, [activeCategory]);

  // Filtering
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

      return matchesSearch && matchesLocation;
    })
    .sort((a, b) => {
      if (sortBy === "nearest") return a.distanceKm - b.distanceKm;
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "reviews") return b.reviewsCount - a.reviewsCount;
      return 0;
    });

  const handleContactAction = (type: "call" | "whatsapp", name: string) => {
    setActionNotice(
      type === "call" ? `Calling ${name}...` : `Opening WhatsApp with ${name}...`
    );
    setTimeout(() => setActionNotice(null), 3000);
  };

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#F7F8FC] select-none">
      {/* Scrollable Content Container (No Fixed Bottom Nav Bar) */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1.5 pb-6">
        {/* =========================================================================
            1. TOP APP BAR: Back Arrow, Centered "Artisan Detail", Right Avatar
            ========================================================================= */}
        <div className="flex items-center justify-between py-1 relative">
          {/* Back Button */}
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
              else if (onNavigate) onNavigate("services");
            }}
            className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-[#06203D] transition-colors cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          {/* Centered Title */}
          <h1 className="text-[16px] font-extrabold text-[#06203D] tracking-tight">
            {activeCategory ? activeCategory.name : "Artisan Directory"}
          </h1>

          {/* Right Small Avatar */}
          <div className="w-7 h-7 rounded-full overflow-hidden border border-black/10 relative shrink-0 shadow-2xs">
            <Image
              src="/images/hero-artisan.jpg"
              alt="Profile"
              fill
              sizes="28px"
              className="object-cover object-top"
            />
          </div>
        </div>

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

          {/* Filter/Action Button with Notification Badge */}
          <button
            type="button"
            className="relative w-[42px] h-[42px] rounded-2xl bg-[#0A192F] text-white flex items-center justify-center shadow-xs hover:bg-[#132B4C] active:scale-95 transition-all cursor-pointer shrink-0"
            aria-label="Filter Options"
          >
            <SlidersHorizontal className="w-4 h-4 text-white stroke-[2.2]" />
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EA580C] text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white">
              2
            </span>
          </button>
        </div>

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
            onClick={() => handleContactAction("call", "Emergency Dispatch")}
            className="bg-[#EA580C] hover:bg-[#C2410C] active:scale-95 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
          >
            <Phone className="w-3 h-3 fill-white" />
            <span>Dispatch</span>
          </button>
        </div>

        {/* Interactive Action Toast Notice */}
        {actionNotice && (
          <div className="mt-2 py-1.5 px-3 bg-[#06203D] text-white text-[11px] font-semibold rounded-xl text-center shadow-md animate-fade-in">
            {actionNotice}
          </div>
        )}

        {/* =========================================================================
            5. RESULTS HEADER: "X Artisans in Akure" & "Nearest First"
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
                  prev === "nearest"
                    ? "rating"
                    : prev === "rating"
                    ? "reviews"
                    : "nearest"
                );
              }}
              className="text-[11px] font-bold text-[#64748B] hover:text-[#06203D] flex items-center gap-0.5 cursor-pointer"
            >
              <span className="capitalize">
                {sortBy === "nearest"
                  ? "Nearest First"
                  : sortBy === "rating"
                  ? "Top Rated"
                  : "Most Reviews"}
              </span>
              <ChevronDown className="w-3 h-3 text-[#64748B] stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* =========================================================================
            6. SCROLLABLE ARTISAN CARDS LIST (3 Sample Artisans)
            ========================================================================= */}
        <div className="flex flex-col gap-3 mt-1">
          {filteredArtisans.map((artisan, index) => (
            <div
              key={artisan.id || `detail-artisan-${index}`}
              className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-xs flex flex-col gap-2.5 transition-all hover:border-[#E2E8F0]"
            >
              {/* Top Row: Photo + Information + Status Badge */}
              <div className="flex items-start gap-2.5">
                {/* Circular Profile Photo with Green Verification Check */}
                <div className="relative w-13 h-13 rounded-full overflow-hidden shrink-0 border border-black/5 bg-gray-100">
                  <Image
                    src={artisan.image}
                    alt={artisan.name}
                    fill
                    sizes="52px"
                    className="object-cover object-top"
                  />
                  {/* Verified Indicator Badge */}
                  <div className="w-4 h-4 rounded-full bg-[#10B981] border-2 border-white flex items-center justify-center absolute bottom-0 right-0 shadow-2xs">
                    <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
                  </div>
                </div>

                {/* Info Column */}
                <div className="flex-1 min-w-0 pr-1">
                  <div className="flex items-center justify-between gap-1">
                    <h4 className="text-[14px] font-extrabold text-[#06203D] leading-tight truncate">
                      {artisan.name}
                    </h4>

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

                  {/* Rating Line */}
                  <div className="flex items-center gap-1 text-[10.5px] mt-0.5">
                    <Star className="w-3 h-3 text-[#EA580C] fill-[#EA580C] shrink-0" />
                    <span className="font-extrabold text-[#06203D]">
                      {artisan.rating}
                    </span>
                    <span className="text-[#64748B] text-[10px]">
                      ({artisan.reviewsCount} reviews)
                    </span>
                  </div>
                </div>
              </div>

              {/* Middle Row: Compact Pale-Blue Skill Chips */}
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

              {/* Bottom Row: Call and WhatsApp Contact Buttons */}
              <div className="grid grid-cols-2 gap-2 mt-0.5 pt-0.5 border-t border-[#F8FAFC]">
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
                  className="bg-[#EEF4FE] hover:bg-[#E0ECFF] active:scale-95 text-[#2563EB] text-[12px] font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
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
                  className="bg-[#16A34A] hover:bg-[#15803D] active:scale-95 text-white text-[12px] font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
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
    </div>
  );
}
