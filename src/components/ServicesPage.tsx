"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { api } from "@/lib/api";
import {
  MapPin,
  Search,
  SlidersHorizontal,
  ChevronRight,
  Home as HomeIcon,
  Calendar,
  MessageSquare,
  User,
  Zap,
  Car,
  Snowflake,
  Wrench,
  Paintbrush,
  Hammer,
  CheckCircle2,
  Sparkles,
  Layers,
  Grid,
} from "lucide-react";

interface ServicesPageProps {
  onNavigate?: (screen: string, payload?: any) => void;
}

interface CategoryItem {
  id: string | number;
  title: string;
  description: string;
  prosCount: string;
  activeCountNum: number;
  locations: string;
  badge: { text: string; symbol: string } | null;
  iconBg: string;
  iconColor: string;
  icon: React.ReactNode;
  category: string;
}

const filterChips = [
  { id: "all", label: "All Categories", icon: null },
  {
    id: "home-roof",
    label: "Home & Roof",
    icon: (
      <svg className="w-3 h-3 text-[#475569]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    id: "power-electric",
    label: "Power & Electronic",
    icon: <Zap className="w-3 h-3 text-[#EA580C] fill-[#EA580C]" />,
  },
  {
    id: "auto-engines",
    label: "Auto & Engines",
    icon: <Car className="w-3 h-3 text-[#E11D48]" />,
  },
  {
    id: "decor-wall",
    label: "Decor & Wall",
    icon: <Paintbrush className="w-3 h-3 text-[#4F46E5]" />,
  },
];

export default function ServicesPage({ onNavigate }: ServicesPageProps) {
  const [activeTab, setActiveTab] = useState<"home" | "services" | "bookings" | "messages" | "profile">("services");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedChip, setSelectedChip] = useState("all");
  const [servicesList, setServicesList] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showFiltersRow, setShowFiltersRow] = useState(true);

  // Helper to resolve icon and background from Django's icon_name or category name
  const resolveCategoryVisual = (cat: { name: string; icon_name?: string; slug?: string }) => {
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
        filterCategory: "home-roof",
        badge: { text: "Trending", symbol: "◇" },
      };
    }
    if (slug.includes("electr") || iconName === "zap") {
      return {
        iconBg: "bg-[#FFF0E6]",
        iconColor: "text-[#EA580C]",
        icon: <Zap className="w-5 h-5 text-[#EA580C] fill-[#EA580C]" />,
        filterCategory: "power-electric",
        badge: { text: "High Demand", symbol: "☆" },
      };
    }
    if (slug.includes("ac") || slug.includes("refrig") || iconName === "wind") {
      return {
        iconBg: "bg-[#EEF4FE]",
        iconColor: "text-[#0284C7]",
        icon: <Snowflake className="w-5 h-5 text-[#0284C7] stroke-[2.2]" />,
        filterCategory: "power-electric",
        badge: null,
      };
    }
    if (slug.includes("paint") || iconName === "brush") {
      return {
        iconBg: "bg-[#EEF2FF]",
        iconColor: "text-[#4F46E5]",
        icon: <Paintbrush className="w-5 h-5 text-[#4F46E5]" />,
        filterCategory: "decor-wall",
        badge: null,
      };
    }
    if (slug.includes("carpen") || iconName === "hammer") {
      return {
        iconBg: "bg-[#FFF3E8]",
        iconColor: "text-[#C2410C]",
        icon: <Hammer className="w-5 h-5 text-[#C2410C]" />,
        filterCategory: "home-roof",
        badge: null,
      };
    }
    if (slug.includes("pop") || slug.includes("ceil") || iconName === "layers") {
      return {
        iconBg: "bg-[#EEF2FF]",
        iconColor: "text-[#6366F1]",
        icon: <Layers className="w-5 h-5 text-[#6366F1]" />,
        filterCategory: "decor-wall",
        badge: null,
      };
    }
    if (slug.includes("til") || slug.includes("mason") || iconName === "grid") {
      return {
        iconBg: "bg-[#E6F9F0]",
        iconColor: "text-[#059669]",
        icon: <Grid className="w-5 h-5 text-[#059669]" />,
        filterCategory: "home-roof",
        badge: null,
      };
    }
    // Default fallback
    return {
      iconBg: "bg-[#F1F5F9]",
      iconColor: "text-[#334155]",
      icon: <Wrench className="w-5 h-5 text-[#334155]" />,
      filterCategory: "home-roof",
      badge: null,
    };
  };

  async function loadCategories() {
    setIsLoading(true);
    setLoadError(null);
    const { data, error } = await api.catalog.getCategories();
    if (data && data.length > 0) {
      const mapped = data.map((cat) => {
        const visual = resolveCategoryVisual(cat);
        const count = Number(cat.active_artisans_count ?? 0);
        return {
          id: cat.id,
          title: cat.name,
          description: cat.description || "Verified local craftspeople ready for hire.",
          prosCount: count > 0 ? `${count} Active ${count === 1 ? "Pro" : "Pros"}` : "Request Quotes",
          activeCountNum: count,
          locations: "Akure Metropolis & Suburbs",
          badge: visual.badge,
          iconBg: visual.iconBg,
          iconColor: visual.iconColor,
          icon: visual.icon,
          category: visual.filterCategory,
        };
      });
      setServicesList(mapped);
    } else if (error) {
      setLoadError(error);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadCategories();
  }, []);

  const totalActivePros = servicesList.reduce((acc, s) => acc + s.activeCountNum, 0);

  const filteredServices = servicesList.filter((service) => {
    const matchesSearch =
      service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.locations.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesChip =
      selectedChip === "all" || service.category === selectedChip;
    return matchesSearch && matchesChip;
  });

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#F7F8FC] select-none">
      {/* Scrollable Content Container */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1.5 pb-20">
        {/* =========================================================================
            1. COMPACT TOP HEADER: Logo, Filter & Profile Actions
            ========================================================================= */}
        <div className="flex items-center justify-between py-1">
          {/* HandiConnect Logo & Wordmark */}
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-lg bg-white shadow-xs border border-black/5 flex items-center justify-center p-0.5 relative shrink-0 overflow-hidden">
              <Image
                src="/images/logo-icon.png"
                alt="HandiConnect Logo"
                width={24}
                height={24}
                className="object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[13px] font-extrabold tracking-tight leading-none">
                <span className="text-[#06203D]">Handi</span>
                <span className="text-[#EA580C]">Connect</span>
              </span>
              <span className="text-[7.5px] font-bold tracking-wider text-[#6B7280] leading-tight">
                AKURE
              </span>
            </div>
          </div>

          {/* Right Action Icons: Filter sliders and profile button */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFiltersRow((prev) => !prev)}
              className={`w-8 h-8 rounded-full border shadow-xs flex items-center justify-center transition-colors cursor-pointer ${
                showFiltersRow
                  ? "bg-white border-[#E5E7EB] text-[#1F2937] hover:bg-gray-50"
                  : "bg-[#0A192F] border-[#0A192F] text-white"
              }`}
              aria-label="Filter Options"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("profile");
                if (onNavigate) onNavigate("profile");
              }}
              className="w-8 h-8 rounded-full bg-[#0A192F] text-white flex items-center justify-center shadow-xs hover:opacity-95 transition-opacity cursor-pointer border border-[#1E2E48]"
              aria-label="User Profile"
            >
              <User className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        {/* =========================================================================
            2. PAGE TITLE & CATEGORY ICON
            ========================================================================= */}
        <div className="flex items-start justify-between mt-3">
          <div>
            <h1 className="text-[22px] font-extrabold text-[#06203D] tracking-tight leading-tight">
              Browse Categories
            </h1>
            <p className="text-[11.5px] text-[#64748B] font-normal mt-0.5 leading-snug">
              Connect directly with vetted local craftspeople
            </p>
          </div>

          {/* Geometric Category Badge (Triangle, Circle, Square) */}
          <div className="w-9 h-9 rounded-2xl bg-[#FFEBD8] flex items-center justify-center text-[#EA580C] shrink-0 shadow-2xs mt-0.5">
            <svg
              className="w-4 h-4 text-[#EA580C]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3l5 9H7l5-9z" />
              <circle cx="6.5" cy="18.5" r="3.5" />
              <rect x="14" y="15" width="7" height="7" rx="1" />
            </svg>
          </div>
        </div>

        {/* =========================================================================
            3. SEARCH BAR
            ========================================================================= */}
        <div className="relative w-full mt-3">
          <div className="w-full h-[42px] bg-white border border-[#E2E8F0] rounded-2xl flex items-center px-3.5 gap-2.5 shadow-2xs focus-within:border-[#FF8617] focus-within:ring-1 focus-within:ring-[#FF8617] transition-all">
            <Search className="w-4 h-4 text-[#FF8617] stroke-[2.5] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search e.g. plumbing, AC gas refill, inverter..."
              className="w-full bg-transparent text-[12px] text-[#111827] placeholder-[#94A3B8] outline-none font-medium truncate"
            />
          </div>
        </div>

        {/* =========================================================================
            4. LOCATION & VERIFIED PROS STATUS STRIP
            ========================================================================= */}
        <div className="flex items-center justify-between mt-2.5 px-0.5">
          <div className="flex items-center gap-1.5 text-[#06203D]">
            <MapPin className="w-3.5 h-3.5 text-[#EA580C] stroke-[2.5] shrink-0" />
            <span className="text-[11px] font-bold leading-tight">
              Services in Akure & Suburbs
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#E8F8F1] border border-[#16A34A]/20 px-2 py-0.5 rounded-full text-[#16A34A] text-[9.5px] font-extrabold shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
            <span>
              {totalActivePros > 0
                ? `${totalActivePros} Active Pros`
                : `${servicesList.length} Categories`}
            </span>
          </div>
        </div>

        {loadError && (
          <div className="mt-2.5 bg-red-50 border border-red-200 rounded-2xl p-3 flex items-center justify-between gap-2 text-[11px] text-red-700 font-semibold">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadCategories}
              className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* =========================================================================
            5. FILTER CHIPS (All Categories, Home & Roof, Power & Electronic, etc.)
            ========================================================================= */}
        {showFiltersRow && (
          <div className="flex items-center gap-2 mt-2.5 overflow-x-auto no-scrollbar pb-1">
            {filterChips.map((chip) => {
              const isSelected = selectedChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setSelectedChip(chip.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 flex items-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#0A192F] text-white shadow-xs"
                      : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
                  }`}
                >
                  {chip.icon && <span>{chip.icon}</span>}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* =========================================================================
            6. VERTICALLY STACKED SERVICE CARDS
            ========================================================================= */}
        {isLoading && (
          <div className="flex flex-col gap-2.5 mt-3 animate-pulse">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="h-20 bg-white/70 border border-[#F0F2F5] rounded-2xl p-3 flex items-center gap-3"
              >
                <div className="w-11 h-11 rounded-2xl bg-gray-200 shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="h-3.5 bg-gray-200 rounded-md w-3/4" />
                  <div className="h-2.5 bg-gray-100 rounded-md w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2.5 mt-3">
          {!isLoading && filteredServices.map((service) => (
            <div
              key={service.id}
              onClick={() =>
                onNavigate?.("artisan-detail", {
                  category: {
                    id: service.id,
                    name: service.title,
                  },
                })
              }
              className="relative bg-white rounded-2xl p-3 border border-[#F0F2F5] hover:border-[#E2E8F0] shadow-2xs transition-all cursor-pointer flex items-center gap-3 overflow-hidden active:scale-[0.99]"
            >
              {/* Top-Right Orange Badge (Trending / High Demand) */}
              {service.badge && (
                <div className="absolute top-0 right-0 bg-[#EA580C] text-white text-[9px] font-extrabold px-2.5 py-0.5 rounded-bl-xl shadow-2xs flex items-center gap-1">
                  <span>{service.badge.symbol}</span>
                  <span>{service.badge.text}</span>
                </div>
              )}

              {/* Left Colored Square Icon */}
              <div
                className={`w-11 h-11 rounded-2xl ${service.iconBg} flex items-center justify-center shrink-0 shadow-2xs`}
              >
                {service.icon}
              </div>

              {/* Center Info Block */}
              <div className="flex-1 min-w-0 pr-1">
                <h3 className="text-[13.5px] font-extrabold text-[#06203D] leading-tight">
                  {service.title}
                </h3>
                <p className="text-[10.5px] text-[#64748B] font-normal mt-0.5 truncate leading-snug">
                  {service.description}
                </p>

                {/* Bottom Trust/Location Info */}
                <div className="flex items-center gap-1.5 mt-1.5">
                  <div className="inline-flex items-center gap-1 bg-[#F1F5F9] px-2 py-0.5 rounded-md text-[9.5px] font-bold text-[#06203D]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C]" />
                    <span>{service.prosCount}</span>
                  </div>
                  <span className="text-[#64748B] text-[10px] font-medium truncate">
                    • {service.locations}
                  </span>
                </div>
              </div>

              {/* Right Chevron Button */}
              <div className="w-7 h-7 rounded-full bg-[#EEF4FE] flex items-center justify-center text-[#2563EB] shrink-0 shadow-2xs hover:bg-[#E0ECFF] transition-colors">
                <ChevronRight className="w-4 h-4 text-[#2563EB] stroke-[2.5]" />
              </div>
            </div>
          ))}

          {filteredServices.length === 0 && (
            <div className="text-center py-8 text-[#64748B] text-xs">
              No categories match your search. Try another query.
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          7. FIXED BOTTOM NAVIGATION BAR (Mobile Only)
          ========================================================================= */}
      <div className="md:hidden w-full bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] py-1.5 px-4 flex items-center justify-between shrink-0 z-20">
        {/* 1. Home Tab */}
        <button
          type="button"
          onClick={() => {
            setActiveTab("home");
            if (onNavigate) onNavigate("client-dashboard");
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <HomeIcon className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">Home</span>
        </button>

        {/* 2. Services Tab (Active in Orange) */}
        <button
          type="button"
          onClick={() => setActiveTab("services")}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#EA580C]"
        >
          <svg
            className="w-4 h-4 stroke-[2.4] text-[#EA580C]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
          <span className="text-[9.5px] font-extrabold text-[#EA580C]">
            Services
          </span>
        </button>

        {/* 3. Bookings Tab */}
        <button
          type="button"
          onClick={() => {
            setActiveTab("bookings");
            if (onNavigate) onNavigate("client-dashboard", { tab: "bookings" });
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <Calendar className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">Bookings</span>
        </button>

        {/* 4. Messages Tab */}
        <button
          type="button"
          onClick={() => {
            setActiveTab("messages");
            if (onNavigate) onNavigate("client-dashboard", { tab: "messages" });
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <MessageSquare className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">Messages</span>
        </button>

        {/* 5. Profile Tab */}
        <button
          type="button"
          onClick={() => {
            setActiveTab("profile");
            if (onNavigate) onNavigate("client-dashboard", { tab: "profile" });
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <User className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">Profile</span>
        </button>
      </div>
    </div>
  );
}
