"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  ArrowLeft,
  Calendar,
  Car,
  ChevronRight,
  Hammer,
  Home as HomeIcon,
  Layers,
  MapPin,
  MessageSquare,
  Paintbrush,
  Scissors,
  Search,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Sparkles,
  User,
  Wrench,
  X,
  Zap,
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
  iconBg: string;
  iconColor: string;
  icon: React.ReactNode;
  category: string;
}

const filterChips = [
  { id: "all", label: "All Categories" },
  { id: "home-roof", label: "Home & Building" },
  { id: "power-electric", label: "Power & Tech" },
  { id: "auto-engines", label: "Auto & Engines" },
  { id: "decor-lifestyle", label: "Decor & Lifestyle" },
];

export default function ServicesPage({ onNavigate }: ServicesPageProps) {
  const [activeTab, setActiveTab] = useState<"home" | "services" | "bookings" | "messages" | "profile">("services");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedChip, setSelectedChip] = useState("all");
  const [servicesList, setServicesList] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showFiltersRow, setShowFiltersRow] = useState(true);

  const resolveCategoryVisual = (cat: { name: string; icon_name?: string; slug?: string }) => {
    const slug = (cat.slug || cat.name || "").toLowerCase();
    const iconName = (cat.icon_name || "").toLowerCase();

    if (slug.includes("plumb") || iconName === "wrench") {
      return {
        iconBg: "bg-[#EEF4FE]",
        iconColor: "text-[#2563EB]",
        icon: <Wrench className="w-5 h-5 text-[#2563EB]" />,
        filterCategory: "home-roof",
      };
    }
    if (slug.includes("electr") || iconName === "zap") {
      return {
        iconBg: "bg-[#FFF4E8]",
        iconColor: "text-[#EA580C]",
        icon: <Zap className="w-5 h-5 text-[#EA580C]" />,
        filterCategory: "power-electric",
      };
    }
    if (slug.includes("gen") || iconName === "cog") {
      return {
        iconBg: "bg-[#FFF4E8]",
        iconColor: "text-[#D97706]",
        icon: <Zap className="w-5 h-5 text-[#D97706]" />,
        filterCategory: "power-electric",
      };
    }
    if (slug.includes("ac") || slug.includes("cool") || iconName === "wind") {
      return {
        iconBg: "bg-[#ECFEFF]",
        iconColor: "text-[#0891B2]",
        icon: <Snowflake className="w-5 h-5 text-[#0891B2]" />,
        filterCategory: "power-electric",
      };
    }
    if (slug.includes("tech") || slug.includes("phone") || iconName === "smartphone") {
      return {
        iconBg: "bg-[#EEF2FF]",
        iconColor: "text-[#4F46E5]",
        icon: <Smartphone className="w-5 h-5 text-[#4F46E5]" />,
        filterCategory: "power-electric",
      };
    }
    if (slug.includes("car") || slug.includes("auto") || slug.includes("mech") || iconName === "car") {
      return {
        iconBg: "bg-[#FEF2F2]",
        iconColor: "text-[#DC2626]",
        icon: <Car className="w-5 h-5 text-[#DC2626]" />,
        filterCategory: "auto-engines",
      };
    }
    if (slug.includes("paint") || iconName === "paintbrush") {
      return {
        iconBg: "bg-[#EEF2FF]",
        iconColor: "text-[#4F46E5]",
        icon: <Paintbrush className="w-5 h-5 text-[#4F46E5]" />,
        filterCategory: "decor-lifestyle",
      };
    }
    if (slug.includes("tailor") || iconName === "scissors") {
      return {
        iconBg: "bg-[#FDF2F8]",
        iconColor: "text-[#DB2777]",
        icon: <Scissors className="w-5 h-5 text-[#DB2777]" />,
        filterCategory: "decor-lifestyle",
      };
    }
    if (slug.includes("clean") || slug.includes("fumig") || iconName === "sparkles") {
      return {
        iconBg: "bg-[#ECFDF5]",
        iconColor: "text-[#059669]",
        icon: <Sparkles className="w-5 h-5 text-[#059669]" />,
        filterCategory: "decor-lifestyle",
      };
    }
    if (slug.includes("tile") || slug.includes("mason") || iconName === "layers") {
      return {
        iconBg: "bg-[#F1F5F9]",
        iconColor: "text-[#0A192F]",
        icon: <Layers className="w-5 h-5 text-[#0A192F]" />,
        filterCategory: "home-roof",
      };
    }
    if (slug.includes("weld") || slug.includes("steel") || iconName === "shield") {
      return {
        iconBg: "bg-[#F1F5F9]",
        iconColor: "text-[#334155]",
        icon: <Shield className="w-5 h-5 text-[#334155]" />,
        filterCategory: "home-roof",
      };
    }
    return {
      iconBg: "bg-[#FFF7ED]",
      iconColor: "text-[#C2410C]",
      icon: <Hammer className="w-5 h-5 text-[#C2410C]" />,
      filterCategory: "home-roof",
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
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      service.title.toLowerCase().includes(q) ||
      service.description.toLowerCase().includes(q);
    const matchesChip = selectedChip === "all" || service.category === selectedChip;
    return matchesSearch && matchesChip;
  });

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] min-h-full">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-6">
        {/* Top Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate?.("client-dashboard")}
              className="w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] hover:bg-gray-50 flex items-center justify-center text-[#0A192F] cursor-pointer shrink-0"
              aria-label="Back to Client Hub"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A192F] tracking-tight">
                Service Categories
              </h1>
              <p className="text-[12.5px] text-[#64748B]">
                Choose a trade to browse verified artisans across Akure
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 bg-[#E6F9F0] border border-[#16A34A]/20 px-3 py-1.5 rounded-lg text-[#15803D] text-[12px] font-bold">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {totalActivePros > 0
                  ? `${totalActivePros} Active Pros`
                  : `${servicesList.length} Categories`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowFiltersRow((prev) => !prev)}
              className={`h-9 px-3 rounded-lg border text-[12px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                showFiltersRow
                  ? "bg-white border-[#E2E8F0] text-[#0A192F] hover:bg-gray-50"
                  : "bg-[#0A192F] border-[#0A192F] text-white"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
          </div>
        </header>

        {/* Search & Filter Chips */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search e.g. plumbing, solar inverter, auto mechanic, tiling..."
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-[#E2E8F0] text-[13px] text-[#0A192F] placeholder-[#94A3B8] outline-none focus:border-[#EA580C]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0A192F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {showFiltersRow && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {filterChips.map((chip) => {
                const isSelected = selectedChip === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setSelectedChip(chip.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#0A192F] text-white"
                        : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {loadError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between text-[12.5px] text-red-700 font-semibold">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadCategories}
              className="px-3 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Categories Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-white border border-[#E2E8F0] animate-pulse" />
            ))}
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-[#E2E8F0] space-y-2">
            <h3 className="text-[15px] font-bold text-[#0A192F]">No matching categories</h3>
            <p className="text-[12.5px] text-[#64748B]">
              Try clearing your search or selecting All Categories.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() =>
                  onNavigate?.("artisan-detail", {
                    category: { id: service.id, name: service.title },
                  })
                }
                className="bg-white rounded-2xl p-4 border border-[#E2E8F0] hover:border-[#0A192F]/40 text-left flex items-start gap-3.5 transition-colors cursor-pointer group"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${service.iconBg} flex items-center justify-center shrink-0`}
                >
                  {service.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-extrabold text-[#0A192F] group-hover:text-[#EA580C] transition-colors truncate">
                      {service.title}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#EA580C] shrink-0" />
                  </div>
                  <p className="text-[12px] text-[#64748B] line-clamp-2 mt-1 leading-relaxed">
                    {service.description}
                  </p>
                  <div className="flex items-center gap-2 mt-2.5 text-[11px] font-semibold">
                    <span className="text-[#15803D] bg-[#E6F9F0] px-2 py-0.5 rounded-md">
                      {service.prosCount}
                    </span>
                    <span className="text-[#64748B] truncate">{service.locations}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] py-2 px-5 flex items-center justify-between z-20">
        <button
          type="button"
          onClick={() => {
            setActiveTab("home");
            onNavigate?.("home");
          }}
          className={`flex flex-col items-center gap-0.5 cursor-pointer ${
            activeTab === "home" ? "text-[#EA580C]" : "text-[#64748B]"
          }`}
        >
          <HomeIcon className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Home</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("services")}
          className="flex flex-col items-center gap-0.5 text-[#EA580C] cursor-pointer"
        >
          <Wrench className="w-4 h-4" />
          <span className="text-[10.5px] font-bold">Services</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("bookings");
            onNavigate?.("bookings");
          }}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Bookings</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("messages");
            onNavigate?.("messages");
          }}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Messages</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("profile");
            onNavigate?.("profile");
          }}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <User className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Profile</span>
        </button>
      </div>
    </div>
  );
}
