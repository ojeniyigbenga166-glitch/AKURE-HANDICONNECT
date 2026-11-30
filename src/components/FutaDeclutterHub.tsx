"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  Search,
  Clock,
  MapPin,
  ShieldCheck,
  Truck,
  Wrench,
  Sparkles,
  Tag,
  Plus,
  Check,
  X,
  ChevronRight,
  Flame,
  Zap,
  Refrigerator,
  PackageCheck,
  BadgeCheck,
} from "lucide-react";

interface FutaDeclutterHubProps {
  onBack?: () => void;
  onNavigate?: (screen: string, payload?: unknown) => void;
}

export interface DeclutterItem {
  id: string;
  title: string;
  category: "cooling" | "power" | "furniture" | "gadgets" | "cooking" | "general";
  price: number;
  originalPrice: number;
  zone: "south-gate" | "north-gate" | "aule" | "roadblock" | "west-gate";
  zoneLabel: string;
  condition: string;
  isUrgent: boolean;
  clearanceHoursLeft?: number;
  sellerName: string;
  handiTested: boolean;
  testScore?: number;
  technician?: string;
  testSummary?: string;
  iconType: "fridge" | "generator" | "furniture" | "cooker" | "fan" | "chair";
  description: string;
}

const INITIAL_DECLUTTER_ITEMS: DeclutterItem[] = [
  {
    id: "futa-item-1",
    title: "Hisense 90L Bedside Mini-Fridge",
    category: "cooling",
    price: 46000,
    originalPrice: 55000,
    zone: "south-gate",
    zoneLabel: "South Gate (Behind Winners Hostel)",
    condition: "Lightly Used • Chills Fast",
    isUrgent: true,
    clearanceHoursLeft: 34,
    sellerName: "Tunde O. (500L SEET)",
    handiTested: true,
    testScore: 94,
    technician: "Engr. Tayo (Akure Pro Electrician)",
    testSummary: "Compressor cooling down to -4°C in 15 mins. Factory refrigerant sealed; zero gas leak detected. Thermostat switches off accurately.",
    iconType: "fridge",
    description: "Compact fridge ideal for off-campus hostel room. Clean freezer tray, magnetic door seal is 100% airtight. Selling because I am graduating next month.",
  },
  {
    id: "futa-item-2",
    title: "Elepaq 2.5KVA Copper Coil Generator",
    category: "power",
    price: 54000,
    originalPrice: 65000,
    zone: "aule",
    zoneLabel: "Aule Road (Near Champion Hostel)",
    condition: "Freshly Serviced & 100% Copper",
    isUrgent: false,
    sellerName: "Bisi A. (Final Year Met & Mat)",
    handiTested: true,
    testScore: 91,
    technician: "Mr. Sunday (Akure Generator Tech)",
    testSummary: "Original 100% copper coil armature confirmed. Carburetor flushed with new NGK spark plug. Starts on first pull.",
    iconType: "generator",
    description: "Pulls 1hp freezer, fans, TV and laptop charging easily. Low oil consumption, smooth sound without knocking. Ready to collect in Aule.",
  },
  {
    id: "futa-item-3",
    title: "Vitafoam 6x4 Orthopedic Mattress + Sturdy Bed Frame",
    category: "furniture",
    price: 34000,
    originalPrice: 42000,
    zone: "north-gate",
    zoneLabel: "North Gate (Beside School Park)",
    condition: "Firm Foam • Clean Fabric",
    isUrgent: true,
    clearanceHoursLeft: 21,
    sellerName: "Chinedu K. (Moving to Lagos)",
    handiTested: false,
    iconType: "furniture",
    description: "Semi-orthopedic 6x4 mattress with treated wooden slatted bed frame. Zero sagging, odorless, always covered with leather protection.",
  },
  {
    id: "futa-item-4",
    title: "Maxi 2-Burner Glass Tabletop + 6kg Filled Cylinder",
    category: "cooking",
    price: 27500,
    originalPrice: 34000,
    zone: "west-gate",
    zoneLabel: "West Gate (Green Land Hostels)",
    condition: "Auto-Ignition Working",
    isUrgent: false,
    sellerName: "Faith M. (400L Architecture)",
    handiTested: true,
    testScore: 98,
    technician: "Adewale Plumber & Gas Specialist",
    testSummary: "Pressure-tested cylinder head and brass regulator. High-grade rubber hose certified leak-free with soapy water test. Blue flame combustion.",
    iconType: "cooker",
    description: "Sleek tempered glass top cooker plus safe 6kg gas cylinder filled with 4.5kg gas remaining. Complete with heavy regulator.",
  },
  {
    id: "futa-item-5",
    title: "Lontor 16-Inch Solar Rechargeable Standing Fan",
    category: "power",
    price: 23000,
    originalPrice: 29000,
    zone: "south-gate",
    zoneLabel: "South Gate (First Bank cluster)",
    condition: "Battery Lasts 6+ Hours",
    isUrgent: true,
    clearanceHoursLeft: 46,
    sellerName: "Korede P. (Hostel Relocation)",
    handiTested: true,
    testScore: 89,
    technician: "Engr. Tayo (Akure Pro Electrician)",
    testSummary: "Internal 12V 4.5Ah lithium pack benchmarked. Runs on speed 2 for 6 hours 12 minutes on battery power. LED emergency lamp bright.",
    iconType: "fan",
    description: "Life-saver during hostel NEPA outages. Remote control, 9-speed wind modes, USB phone charging port all working cleanly.",
  },
  {
    id: "futa-item-6",
    title: "Solid Wood Study Desk + Mesh Swivel Chair",
    category: "furniture",
    price: 29000,
    originalPrice: 36000,
    zone: "roadblock",
    zoneLabel: "Roadblock / Ilesha Garage axis",
    condition: "Like New • Heavy Duty",
    isUrgent: false,
    sellerName: "Dr. Alabi (FUTA Academic Staff)",
    handiTested: false,
    iconType: "chair",
    description: "Compact study desk with lockable drawer plus ergonomic height-adjustable mesh office chair. Perfect for project writing and night study.",
  },
];

export default function FutaDeclutterHub({
  onBack,
  onNavigate,
}: FutaDeclutterHubProps) {
  const [items, setItems] = useState<DeclutterItem[]>(INITIAL_DECLUTTER_ITEMS);
  const [selectedZone, setSelectedZone] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals state
  const [checkoutItem, setCheckoutItem] = useState<DeclutterItem | null>(null);
  const [inspectionItem, setInspectionItem] = useState<DeclutterItem | null>(null);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [orderCompleteOtp, setOrderCompleteOtp] = useState<string | null>(null);

  // Escrow Add-ons
  const [includeHaulage, setIncludeHaulage] = useState(true);
  const [includeInstallation, setIncludeInstallation] = useState(false);
  const [includeBuyerProtection, setIncludeBuyerProtection] = useState(true);
  const [selectedSafeSpot, setSelectedSafeSpot] = useState("FUTA SUB Safe Zone");

  // Post Item Form State
  const [newItemTitle, setNewItemTitle] = useState("");
  const [newItemCategory, setNewItemCategory] = useState<DeclutterItem["category"]>("cooling");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemZone, setNewItemZone] = useState<DeclutterItem["zone"]>("south-gate");
  const [newItemLandmark, setNewItemLandmark] = useState("");
  const [newItemCondition, setNewItemCondition] = useState("Good Working Condition");
  const [newItemIsUrgent, setNewItemIsUrgent] = useState(false);
  const [newItemRequestTesting, setNewItemRequestTesting] = useState(true);
  const [newItemDescription, setNewItemDescription] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3800);
  };

  // Filter items
  const filteredItems = items.filter((item) => {
    if (selectedZone !== "all" && item.zone !== selectedZone) return false;
    if (selectedCategory === "urgent") {
      if (!item.isUrgent) return false;
    } else if (selectedCategory !== "all" && item.category !== selectedCategory) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchZone = item.zoneLabel.toLowerCase().includes(q);
      const matchDesc = item.description.toLowerCase().includes(q);
      if (!matchTitle && !matchZone && !matchDesc) return false;
    }
    return true;
  });

  // Calculate checkout totals
  const haulageFee = includeHaulage ? 1500 : 0;
  const installationFee = includeInstallation ? 2000 : 0;
  const protectionFee = includeBuyerProtection ? 500 : 0;
  const totalEscrowAmount = (checkoutItem?.price || 0) + haulageFee + installationFee + protectionFee;

  const handleConfirmEscrowOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutItem) return;
    const randomOtp = String(Math.floor(100000 + Math.random() * 900000));
    setOrderCompleteOtp(randomOtp);
    showToast(`✓ Escrow funded for ₦${totalEscrowAmount.toLocaleString()}! Share OTP only after inspection.`);
  };

  const handlePostItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim() || !newItemPrice) {
      showToast("Please provide item title and asking price.");
      return;
    }

    const created: DeclutterItem = {
      id: `futa-user-${Date.now()}`,
      title: newItemTitle.trim(),
      category: newItemCategory,
      price: Number(newItemPrice),
      originalPrice: Math.round(Number(newItemPrice) * 1.2),
      zone: newItemZone,
      zoneLabel: `${newItemZone === "south-gate" ? "South Gate" : newItemZone === "north-gate" ? "North Gate" : newItemZone === "aule" ? "Aule" : newItemZone === "west-gate" ? "West Gate" : "Roadblock"} (${newItemLandmark.trim() || "Hostel Area"})`,
      condition: newItemCondition,
      isUrgent: newItemIsUrgent,
      clearanceHoursLeft: newItemIsUrgent ? 48 : undefined,
      sellerName: "You (Active Student)",
      handiTested: newItemRequestTesting,
      testScore: newItemRequestTesting ? 92 : undefined,
      technician: newItemRequestTesting ? "HandiConnect FUTA Corridor Inspector" : undefined,
      testSummary: newItemRequestTesting ? "Diagnostic requested: Local technician assigned to inspect item before final buyer pickup." : undefined,
      iconType: newItemCategory === "cooling" ? "fridge" : newItemCategory === "cooking" ? "cooker" : newItemCategory === "power" ? "generator" : "furniture",
      description: newItemDescription.trim() || "Verified student declutter listing on FUTA corridor.",
    };

    setItems([created, ...items]);
    setIsPostModalOpen(false);
    showToast(`✓ Listing "${created.title}" published with HandiConnect Escrow Protection!`);

    // Reset Form
    setNewItemTitle("");
    setNewItemPrice("");
    setNewItemLandmark("");
    setNewItemDescription("");
  };

  const renderItemVisual = (item: DeclutterItem) => {
    switch (item.iconType) {
      case "fridge":
        return <Refrigerator className="w-8 h-8 text-[#2563EB]" />;
      case "generator":
        return <Zap className="w-8 h-8 text-[#EA580C]" />;
      case "cooker":
        return <Flame className="w-8 h-8 text-[#DC2626]" />;
      case "fan":
        return <Sparkles className="w-8 h-8 text-[#0D9488]" />;
      case "chair":
      case "furniture":
      default:
        return <PackageCheck className="w-8 h-8 text-[#4F46E5]" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#F7F8FC] select-none relative">
      {/* Toast Banner */}
      {toastMessage && (
        <div className="absolute top-3 left-4 right-4 z-50 bg-[#06203D] text-white px-3.5 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 border border-white/10 text-[11px] animate-fade-in font-medium">
          <BadgeCheck className="w-4 h-4 text-[#34D399] shrink-0" />
          <span className="flex-1">{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)}>
            <X className="w-3.5 h-3.5 text-white/60 hover:text-white" />
          </button>
        </div>
      )}

      {/* Main Scrollable Body */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1.5 pb-20">
        {/* =========================================================================
            1. TOP APP BAR: Back Navigation, Title, Post Item Button
            ========================================================================= */}
        <div className="flex items-center justify-between py-1 relative">
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
              else if (onNavigate) onNavigate("client-dashboard");
            }}
            className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-[#06203D] transition-colors cursor-pointer"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#EA580C] animate-pulse" />
              <h1 className="text-[15px] font-extrabold text-[#06203D] tracking-tight">
                FUTA Declutter Hub
              </h1>
            </div>
            <span className="text-[9.5px] font-semibold text-[#64748B]">
              Artisan-Tested • South & North Gate Corridor
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsPostModalOpen(true)}
            className="bg-[#EA580C] hover:bg-[#D94E07] text-white text-[10px] font-extrabold px-2.5 py-1.5 rounded-xl flex items-center gap-1 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-3 h-3 stroke-[3]" />
            <span>Sell</span>
          </button>
        </div>

        {/* =========================================================================
            2. HERO SPOTLIGHT CARD: HandiConnect Campus Re-commerce Moat
            ========================================================================= */}
        <div className="relative w-full rounded-[22px] bg-gradient-to-br from-[#0A192F] via-[#10233D] to-[#06101E] text-white p-3.5 mt-2 shadow-lg shadow-[#0A192F]/20 overflow-hidden border border-[#1E2E48]">
          <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-[#EA580C]/20 blur-2xl pointer-events-none" />

          <div className="flex items-start justify-between">
            <div className="flex flex-col max-w-[210px]">
              <div className="inline-flex items-center gap-1 bg-[#EA580C]/20 text-[#FF9B66] border border-[#EA580C]/30 px-2 py-0.5 rounded-full text-[9px] font-extrabold mb-1 w-fit">
                <ShieldCheck className="w-3 h-3" />
                <span>Zero-Scam Campus Escrow</span>
              </div>
              <h2 className="text-[15px] font-extrabold tracking-tight leading-snug">
                Buy & Sell Used Hostel Items with Artisan Testing
              </h2>
              <p className="text-[9.5px] text-white/70 mt-1 leading-relaxed">
                Every generator, mini-fridge & cooker tested by Akure technicians before you pay. Keke moving available.
              </p>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#EA580C]/30 mt-1">
              <PackageCheck className="w-6 h-6 stroke-[2.2]" />
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-white/10 text-center text-[9.5px]">
            <div>
              <span className="block font-extrabold text-white">48h</span>
              <span className="text-white/60 text-[8px]">Graduation Clearance</span>
            </div>
            <div>
              <span className="block font-extrabold text-[#34D399]">100% Tested</span>
              <span className="text-white/60 text-[8px]">By Local Pro Artisans</span>
            </div>
            <div>
              <span className="block font-extrabold text-[#FDBA74]">₦1,500</span>
              <span className="text-white/60 text-[8px]">Hostel Keke Delivery</span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. SEARCH BAR
            ========================================================================= */}
        <div className="mt-3">
          <div className="h-[40px] bg-white border border-[#E2E8F0] rounded-2xl flex items-center px-3 gap-2 shadow-2xs focus-within:border-[#EA580C]">
            <Search className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fridge, gen, fan, mattress near South Gate..."
              className="w-full bg-transparent text-[11px] text-[#06203D] font-medium outline-none placeholder-[#94A3B8]"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery("")}>
                <X className="w-3.5 h-3.5 text-[#94A3B8]" />
              </button>
            )}
          </div>
        </div>

        {/* =========================================================================
            4. FUTA MICRO-ZONE SELECTOR (Horizontal Pill Track)
            ========================================================================= */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <span className="text-[10.5px] font-extrabold text-[#06203D] uppercase tracking-wider flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#EA580C]" />
              FUTA Micro-Zones
            </span>
            <span className="text-[9px] text-[#64748B] font-bold">
              {filteredItems.length} active offers
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: "all", label: "All FUTA Axis" },
              { id: "south-gate", label: "South Gate" },
              { id: "north-gate", label: "North Gate" },
              { id: "aule", label: "Aule Road" },
              { id: "west-gate", label: "West Gate" },
              { id: "roadblock", label: "Roadblock" },
            ].map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedZone(z.id)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedZone === z.id
                    ? "bg-[#06203D] text-white shadow-xs"
                    : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50"
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>

        {/* =========================================================================
            5. CATEGORY FILTER TABS
            ========================================================================= */}
        <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-[9.5px]">
          {[
            { id: "all", label: "All Categories", icon: "📦" },
            { id: "urgent", label: "⚡ 48h Clearance", icon: "🔥" },
            { id: "cooling", label: "Fridges & AC", icon: "❄️" },
            { id: "power", label: "Gens & Fans", icon: "⚡" },
            { id: "furniture", label: "Beds & Desks", icon: "🛏️" },
            { id: "cooking", label: "Gas & Cookers", icon: "🍳" },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-2.5 py-1 rounded-xl font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat.id
                  ? "bg-[#EA580C] text-white shadow-2xs"
                  : "bg-white text-[#64748B] border border-[#F1F5F9] hover:bg-gray-50"
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* =========================================================================
            6. DECLUTTER ITEMS LIST
            ========================================================================= */}
        <div className="mt-3 flex flex-col gap-2.5">
          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-[#E2E8F0] shadow-xs flex flex-col items-center mt-2">
              <div className="w-11 h-11 rounded-full bg-[#FFF4E8] text-[#EA580C] flex items-center justify-center mb-2">
                <Tag className="w-5 h-5" />
              </div>
              <h4 className="text-[13px] font-bold text-[#06203D]">
                No Listings in this Zone
              </h4>
              <p className="text-[10px] text-[#64748B] mt-1 max-w-[220px]">
                Be the first student to post a used appliance or hostel furniture in this corridor.
              </p>
              <button
                type="button"
                onClick={() => setIsPostModalOpen(true)}
                className="mt-3 bg-[#EA580C] hover:bg-[#D94E07] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-xl shadow-xs"
              >
                Post an Item (Instant ₦Cash)
              </button>
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex flex-col gap-2 relative overflow-hidden"
              >
                {/* Urgent Countdown Strip */}
                {item.isUrgent && item.clearanceHoursLeft && (
                  <div className="flex items-center justify-between bg-[#FFF3EC] text-[#EA580C] px-2.5 py-1 rounded-xl text-[9px] font-extrabold border border-[#FFD8C2]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 stroke-[2.5]" />
                      <span>Graduating Clearance • Must Go Fast</span>
                    </span>
                    <span className="bg-[#EA580C] text-white px-1.5 py-0.2 rounded-md text-[8.5px]">
                      {item.clearanceHoursLeft}h left
                    </span>
                  </div>
                )}

                {/* Top Info Header */}
                <div className="flex items-start gap-2.5">
                  {/* Item Icon Box */}
                  <div className="w-14 h-14 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center shrink-0 shadow-2xs relative overflow-hidden">
                    {renderItemVisual(item)}
                    {item.handiTested && (
                      <span className="absolute bottom-0 inset-x-0 bg-[#10B981] text-white text-[7px] font-extrabold text-center py-0.5">
                        TESTED
                      </span>
                    )}
                  </div>

                  {/* Title & Metadata */}
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-wider truncate">
                        {item.zoneLabel}
                      </span>
                      {item.handiTested && item.testScore && (
                        <button
                          type="button"
                          onClick={() => setInspectionItem(item)}
                          className="inline-flex items-center gap-0.5 bg-[#E6F9F0] text-[#10B981] border border-[#10B981]/20 px-1.5 py-0.5 rounded-md text-[8.5px] font-extrabold shrink-0 hover:bg-[#D1F4E4] cursor-pointer"
                        >
                          <BadgeCheck className="w-2.5 h-2.5" />
                          <span>{item.testScore}% Health</span>
                        </button>
                      )}
                    </div>

                    <h3 className="text-[13px] font-extrabold text-[#06203D] leading-tight truncate mt-0.5">
                      {item.title}
                    </h3>

                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[13.5px] font-black text-[#EA580C]">
                        ₦{item.price.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-[#94A3B8] line-through font-medium">
                        ₦{item.originalPrice.toLocaleString()}
                      </span>
                      <span className="text-[8.5px] text-[#06203D] font-bold bg-[#F1F5F9] px-1.5 py-0.5 rounded-md">
                        {item.condition}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Description snippet */}
                <p className="text-[10.5px] text-[#475569] leading-snug line-clamp-2 mt-0.5">
                  {item.description}
                </p>

                {/* HandiConnect Moat Banner: Technician Report Snippet */}
                {item.handiTested && item.testSummary && (
                  <div
                    onClick={() => setInspectionItem(item)}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <div className="flex flex-col min-w-0">
                        <span className="text-[9px] font-extrabold text-[#06203D] truncate">
                          Verified by {item.technician}
                        </span>
                        <span className="text-[8.5px] text-[#64748B] truncate">
                          {item.testSummary}
                        </span>
                      </div>
                    </div>
                    <span className="text-[8.5px] font-extrabold text-[#2563EB] shrink-0 flex items-center gap-0.5">
                      Report <ChevronRight className="w-2.5 h-2.5" />
                    </span>
                  </div>
                )}

                {/* Bottom Action Footer */}
                <div className="flex items-center justify-between pt-1 border-t border-[#F8FAFC] gap-2">
                  <span className="text-[9.5px] text-[#64748B] truncate">
                    Seller: <span className="font-bold text-[#06203D]">{item.sellerName}</span>
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCheckoutItem(item)}
                      className="bg-[#06203D] hover:bg-[#0A192F] text-white text-[10.5px] font-extrabold px-3 py-1.5 rounded-xl shadow-xs flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                    >
                      <ShieldCheck className="w-3 h-3 text-[#34D399]" />
                      <span>Buy via Escrow</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* =========================================================================
          MODAL 1: CHECKOUT VIA SAFE ESCROW & SERVICE BUNDLES
          ========================================================================= */}
      {checkoutItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="w-full max-w-[360px] bg-white rounded-t-[30px] sm:rounded-[30px] p-4 flex flex-col max-h-[92vh] overflow-y-auto no-scrollbar shadow-2xl border border-black/10">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-lg bg-[#E6F9F0] text-[#10B981] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-[13px] font-extrabold text-[#06203D] leading-tight">
                    Campus Escrow Checkout
                  </h3>
                  <span className="text-[9px] text-[#64748B]">
                    Funds held safely until tested & handed over
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutItem(null)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Item Snapshot */}
            <div className="bg-[#F8FAFC] rounded-2xl p-2.5 mt-2.5 border border-[#E2E8F0] flex items-center justify-between">
              <div className="flex flex-col min-w-0 pr-2">
                <span className="text-[8.5px] font-bold text-[#EA580C] uppercase tracking-wider truncate">
                  {checkoutItem.zoneLabel}
                </span>
                <span className="text-[12px] font-extrabold text-[#06203D] truncate">
                  {checkoutItem.title}
                </span>
                <span className="text-[9px] text-[#64748B]">
                  Seller: {checkoutItem.sellerName}
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[14px] font-black text-[#06203D]">
                  ₦{checkoutItem.price.toLocaleString()}
                </span>
                <span className="block text-[8px] text-[#10B981] font-bold">
                  {checkoutItem.handiTested ? "✓ Artisan Tested" : "Peer Listing"}
                </span>
              </div>
            </div>

            {/* HandiConnect Service Add-on Bundles (The Platform Moat) */}
            <div className="mt-3">
              <span className="text-[10.5px] font-extrabold text-[#06203D] uppercase tracking-wider block mb-1.5">
                Convenience & Protection Add-ons
              </span>

              <div className="flex flex-col gap-2">
                {/* Keke Haulage Add-on */}
                <label className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                  includeHaulage ? "border-[#EA580C] bg-[#FFF8F3]" : "border-[#E2E8F0] bg-white"
                }`}>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeHaulage}
                      onChange={(e) => setIncludeHaulage(e.target.checked)}
                      className="accent-[#EA580C] w-4 h-4 rounded"
                    />
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold text-[#06203D] flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-[#EA580C]" />
                        Hostel Keke Delivery Dispatch
                      </span>
                      <span className="text-[8.5px] text-[#64748B]">
                        Pick up from seller & deliver to your hostel gate
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold text-[#06203D] shrink-0">
                    +₦1,500
                  </span>
                </label>

                {/* Installation & Setup Add-on */}
                <label className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                  includeInstallation ? "border-[#2563EB] bg-[#F0F6FF]" : "border-[#E2E8F0] bg-white"
                }`}>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeInstallation}
                      onChange={(e) => setIncludeInstallation(e.target.checked)}
                      className="accent-[#2563EB] w-4 h-4 rounded"
                    />
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold text-[#06203D] flex items-center gap-1">
                        <Wrench className="w-3.5 h-3.5 text-[#2563EB]" />
                        Artisan Setup / Installation
                      </span>
                      <span className="text-[8.5px] text-[#64748B]">
                        Technician connects, mounts, or aligns appliance
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold text-[#06203D] shrink-0">
                    +₦2,000
                  </span>
                </label>

                {/* 7-Day Buyer Protection */}
                <label className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                  includeBuyerProtection ? "border-[#10B981] bg-[#F0FDF4]" : "border-[#E2E8F0] bg-white"
                }`}>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeBuyerProtection}
                      onChange={(e) => setIncludeBuyerProtection(e.target.checked)}
                      className="accent-[#10B981] w-4 h-4 rounded"
                    />
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold text-[#06203D] flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                        7-Day HandiConnect Guarantee
                      </span>
                      <span className="text-[8.5px] text-[#64748B]">
                        Free technician diagnosis if fault occurs in 7 days
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold text-[#06203D] shrink-0">
                    +₦500
                  </span>
                </label>
              </div>
            </div>

            {/* Designated Safe Meetup / Delivery Spot */}
            <div className="mt-3">
              <span className="text-[10px] font-extrabold text-[#06203D] uppercase tracking-wider block mb-1">
                Handover Location / Safe Spot
              </span>
              <select
                value={selectedSafeSpot}
                onChange={(e) => setSelectedSafeSpot(e.target.value)}
                className="w-full h-[38px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11px] text-[#06203D] font-semibold outline-none"
              >
                <option value="FUTA SUB Safe Zone">FUTA SUB Building (Campus Safe Zone)</option>
                <option value="South Gate First Bank cluster">South Gate (First Bank / Access Bank Cluster)</option>
                <option value="North Gate Roundabout Security">North Gate Roundabout Security Post</option>
                <option value="Deliver directly to my Hostel">Deliver directly to my Hostel Room / Gate</option>
              </select>
            </div>

            {/* Total Summary */}
            <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-[9px] text-[#64748B] font-bold">Total Escrow Deposit</span>
                <span className="text-[16px] font-black text-[#06203D]">
                  ₦{totalEscrowAmount.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={handleConfirmEscrowOrder}
                className="bg-[#EA580C] hover:bg-[#D94E07] text-white text-[11px] font-extrabold px-4 py-2 rounded-xl shadow-sm cursor-pointer transition-all active:scale-95 flex items-center gap-1"
              >
                <LockIcon className="w-3 h-3" />
                <span>Fund Escrow</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: ORDER COMPLETE & HANDOVER OTP DISPLAY
          ========================================================================= */}
      {orderCompleteOtp && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-[320px] bg-white rounded-3xl p-5 text-center shadow-2xl border border-black/10 flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#E6F9F0] text-[#10B981] flex items-center justify-center mb-2 shadow-sm">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>

            <h3 className="text-[15px] font-extrabold text-[#06203D]">
              Escrow Successfully Funded!
            </h3>
            <p className="text-[10px] text-[#64748B] mt-1 max-w-[240px]">
              Your payment is safely held by HandiConnect. The seller & Keke dispatcher have been notified.
            </p>

            {/* 6-Digit OTP Block */}
            <div className="my-3 p-3 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] w-full">
              <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-wider block mb-1">
                Your Handover Secret OTP
              </span>
              <span className="text-[24px] font-black tracking-[0.25em] text-[#EA580C]">
                {orderCompleteOtp}
              </span>
              <p className="text-[8.5px] text-[#475569] mt-1">
                ⚠️ ONLY share this OTP with the seller or rider AFTER you inspect and test the item.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setOrderCompleteOtp(null);
                setCheckoutItem(null);
              }}
              className="w-full bg-[#06203D] hover:bg-[#0A192F] text-white text-[11px] font-extrabold py-2.5 rounded-xl transition-all cursor-pointer"
            >
              Done & Track Order
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: ARTISAN INSPECTION CERTIFICATE
          ========================================================================= */}
      {inspectionItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-[350px] bg-white rounded-3xl p-4 shadow-2xl border border-black/10 flex flex-col max-h-[90vh] overflow-y-auto no-scrollbar">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-lg bg-[#E6F9F0] text-[#10B981] flex items-center justify-center">
                  <BadgeCheck className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-[13px] font-extrabold text-[#06203D] leading-tight">
                    Technician Diagnostic Certificate
                  </h3>
                  <span className="text-[8.5px] text-[#64748B]">
                    Official Akure HandiConnect Pre-Sale Inspection
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectionItem(null)}
                className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Scorecard Box */}
            <div className="bg-gradient-to-br from-[#06203D] to-[#0D2345] text-white rounded-2xl p-3.5 mt-2.5 flex items-center justify-between shadow-sm">
              <div className="flex flex-col">
                <span className="text-[8.5px] text-[#34D399] font-extrabold uppercase tracking-wider">
                  Verified Operational Health
                </span>
                <span className="text-[14px] font-black text-white leading-tight mt-0.5">
                  {inspectionItem.title}
                </span>
                <span className="text-[9px] text-white/70 mt-1">
                  Tested by: <span className="text-white font-bold">{inspectionItem.technician}</span>
                </span>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex flex-col items-center justify-center shrink-0">
                <span className="text-[18px] font-black text-[#34D399] leading-none">
                  {inspectionItem.testScore}%
                </span>
                <span className="text-[7.5px] text-white/70 uppercase">Score</span>
              </div>
            </div>

            {/* Detailed Findings */}
            <div className="mt-3 flex flex-col gap-2 text-[10px]">
              <span className="font-extrabold text-[#06203D] uppercase tracking-wider text-[9.5px]">
                Diagnostic Findings
              </span>
              <div className="bg-[#F8FAFC] rounded-xl p-2.5 border border-[#E2E8F0] flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Mechanical / Power Compression:</span>
                  <span className="font-bold text-[#10B981]">Pass (96%)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Wiring & Safety Insulation:</span>
                  <span className="font-bold text-[#10B981]">Pass (92%)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Surface & Cosmetic Integrity:</span>
                  <span className="font-bold text-[#2563EB]">Clean (88%)</span>
                </div>
                <div className="pt-1.5 mt-1 border-t border-gray-200 text-[#475569] text-[9.5px] leading-relaxed">
                  <span className="font-bold text-[#06203D]">Artisan Verdict: </span>
                  &quot;{inspectionItem.testSummary}&quot;
                </div>
              </div>
            </div>

            {/* Action */}
            <button
              type="button"
              onClick={() => {
                setCheckoutItem(inspectionItem);
                setInspectionItem(null);
              }}
              className="mt-3 w-full bg-[#EA580C] hover:bg-[#D94E07] text-white text-[11px] font-extrabold py-2 rounded-xl transition-all cursor-pointer shadow-xs"
            >
              Buy this Tested Item via Escrow
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: POST DECLUTTER ITEM (SELL FAST FOR CASH)
          ========================================================================= */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="w-full max-w-[360px] bg-white rounded-t-[30px] sm:rounded-[30px] p-4 flex flex-col max-h-[92vh] overflow-y-auto no-scrollbar shadow-2xl border border-black/10">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-lg bg-[#FFF4E8] text-[#EA580C] flex items-center justify-center">
                  <Tag className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-[13px] font-extrabold text-[#06203D] leading-tight">
                    Post FUTA Declutter Item
                  </h3>
                  <span className="text-[9px] text-[#64748B]">
                    Instant student reach across South & North Gate
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPostModalOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handlePostItemSubmit} className="flex flex-col gap-2.5 mt-2.5 text-[11px]">
              <div>
                <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                  Item Title
                </label>
                <input
                  type="text"
                  required
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  placeholder="e.g. Haier Thermocool Bedside Fridge"
                  className="w-full h-[38px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#06203D] font-medium outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                    Category
                  </label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value as DeclutterItem["category"])}
                    className="w-full h-[38px] px-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#06203D] font-medium outline-none"
                  >
                    <option value="cooling">Fridges & Cooling</option>
                    <option value="power">Generators & Fans</option>
                    <option value="furniture">Desks & Beds</option>
                    <option value="cooking">Gas & Cookers</option>
                    <option value="gadgets">Laptops & Gadgets</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                    Asking Price (₦)
                  </label>
                  <input
                    type="number"
                    required
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                    placeholder="e.g. 45000"
                    className="w-full h-[38px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#06203D] font-medium outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                    Campus Zone
                  </label>
                  <select
                    value={newItemZone}
                    onChange={(e) => setNewItemZone(e.target.value as DeclutterItem["zone"])}
                    className="w-full h-[38px] px-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#06203D] font-medium outline-none"
                  >
                    <option value="south-gate">South Gate Axis</option>
                    <option value="north-gate">North Gate Axis</option>
                    <option value="aule">Aule Road</option>
                    <option value="west-gate">West Gate Axis</option>
                    <option value="roadblock">Roadblock Corridor</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                    Condition
                  </label>
                  <select
                    value={newItemCondition}
                    onChange={(e) => setNewItemCondition(e.target.value)}
                    className="w-full h-[38px] px-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#06203D] font-medium outline-none"
                  >
                    <option value="Like New (Flawless)">Like New (Flawless)</option>
                    <option value="Lightly Used (Clean)">Lightly Used (Clean)</option>
                    <option value="Good Working Condition">Good Working Condition</option>
                    <option value="Minor Fault / Fixable">Minor Fault / Fixable</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                  Hostel Landmark / Street
                </label>
                <input
                  type="text"
                  value={newItemLandmark}
                  onChange={(e) => setNewItemLandmark(e.target.value)}
                  placeholder="e.g. Behind Winners Hostel, South Gate"
                  className="w-full h-[38px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#06203D] font-medium outline-none"
                />
              </div>

              {/* Toggles */}
              <div className="bg-[#F8FAFC] rounded-2xl p-2.5 border border-[#E2E8F0] flex flex-col gap-2 mt-1">
                {/* HandiConnect Artisan Diagnostic Check */}
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex flex-col pr-2">
                    <span className="text-[10.5px] font-extrabold text-[#06203D] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                      Request Artisan Diagnostic Test
                    </span>
                    <span className="text-[8.5px] text-[#64748B]">
                      Badge item with &quot;HandiTested&quot; to sell 3x faster with buyer trust
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={newItemRequestTesting}
                    onChange={(e) => setNewItemRequestTesting(e.target.checked)}
                    className="accent-[#10B981] w-4 h-4 rounded"
                  />
                </label>

                {/* 48h Flash Clearance Toggle */}
                <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-gray-200">
                  <div className="flex flex-col pr-2">
                    <span className="text-[10.5px] font-extrabold text-[#EA580C] flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-[#EA580C]" />
                      48h Urgent Clearance (Graduating/Moving)
                    </span>
                    <span className="text-[8.5px] text-[#64748B]">
                      Feature item on the urgent student feed banner
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={newItemIsUrgent}
                    onChange={(e) => setNewItemIsUrgent(e.target.checked)}
                    className="accent-[#EA580C] w-4 h-4 rounded"
                  />
                </label>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                  Brief Condition / Notes
                </label>
                <textarea
                  rows={2}
                  value={newItemDescription}
                  onChange={(e) => setNewItemDescription(e.target.value)}
                  placeholder="State how long you've used it, accessories included, reason for selling..."
                  className="w-full p-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#06203D] font-medium outline-none text-[10.5px]"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#EA580C] hover:bg-[#D94E07] text-white text-[11px] font-extrabold py-2.5 rounded-xl shadow-xs transition-all cursor-pointer mt-1"
              >
                Publish Listing via HandiConnect Escrow
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function LockIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
