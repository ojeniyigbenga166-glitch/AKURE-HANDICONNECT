"use client";

import React, { useEffect, useState } from "react";
import { api, tokenStorage } from "@/lib/api";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Clock,
  Flame,
  Lock,
  MapPin,
  PackageCheck,
  Plus,
  Refrigerator,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  Wrench,
  X,
  Zap,
} from "lucide-react";

interface FutaDeclutterHubProps {
  onBack?: () => void;
  onNavigate?: (screen: string, payload?: unknown) => void;
}

export interface DeclutterItem {
  id: string;
  sellerId: number | string;
  title: string;
  category: "cooling" | "power" | "furniture" | "gadgets" | "cooking" | "general";
  price: number;
  zone: "south-gate" | "north-gate" | "aule" | "roadblock" | "west-gate";
  zoneLabel: string;
  landmark: string;
  condition: string;
  isUrgent: boolean;
  handiTested: boolean;
  sellerName: string;
  description: string;
}

interface DeclutterOrder {
  id: number;
  item: number;
  item_title: string;
  item_zone: string;
  seller_name: string;
  buyer_name: string;
  role_in_order: "buyer" | "seller" | "";
  item_price: number;
  haulage_fee: number;
  setup_fee: number;
  protection_fee: number;
  total_amount: number;
  safe_meetup_spot: string;
  status: "pending_payment" | "escrow_funded" | "released" | "cancelled";
  created_at: string;
}

const ZONE_OPTIONS = [
  { id: "all", label: "All FUTA Axis" },
  { id: "south-gate", label: "South Gate" },
  { id: "north-gate", label: "North Gate" },
  { id: "aule", label: "Aule Road" },
  { id: "west-gate", label: "West Gate" },
  { id: "roadblock", label: "Roadblock" },
] as const;

const CATEGORY_OPTIONS = [
  { id: "all", label: "All Categories" },
  { id: "urgent", label: "48h Clearance" },
  { id: "cooling", label: "Fridges & AC" },
  { id: "power", label: "Gens & Fans" },
  { id: "furniture", label: "Beds & Desks" },
  { id: "cooking", label: "Gas & Cookers" },
  { id: "gadgets", label: "Laptops & Gadgets" },
] as const;

function normalizeZoneKey(zoneText: string): DeclutterItem["zone"] {
  const z = (zoneText || "").toLowerCase();
  if (z.includes("north")) return "north-gate";
  if (z.includes("aule")) return "aule";
  if (z.includes("west")) return "west-gate";
  if (z.includes("roadblock")) return "roadblock";
  return "south-gate";
}

function zoneToApiLabel(zoneKey: DeclutterItem["zone"]): string {
  switch (zoneKey) {
    case "north-gate":
      return "North Gate";
    case "aule":
      return "Aule Road";
    case "west-gate":
      return "West Gate";
    case "roadblock":
      return "Roadblock";
    default:
      return "South Gate";
  }
}

function normalizeCategoryKey(catText: string): DeclutterItem["category"] {
  const c = (catText || "").toLowerCase();
  if (c.includes("power") || c.includes("gen") || c.includes("fan")) return "power";
  if (c.includes("cook") || c.includes("gas")) return "cooking";
  if (c.includes("furn") || c.includes("bed") || c.includes("desk")) return "furniture";
  if (c.includes("gadg") || c.includes("laptop") || c.includes("phone")) return "gadgets";
  if (c.includes("cool") || c.includes("fridge") || c.includes("ac")) return "cooling";
  return "general";
}

export default function FutaDeclutterHub({
  onBack,
  onNavigate,
}: FutaDeclutterHubProps) {
  const currentUserId = tokenStorage.getUser()?.id;
  const [viewMode, setViewMode] = useState<"market" | "orders">("market");
  const [items, setItems] = useState<DeclutterItem[]>([]);
  const [orders, setOrders] = useState<DeclutterOrder[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(true);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [fees, setFees] = useState({ haulage: 2500, setup: 2000, protection: 1000 });
  const [safeSpots, setSafeSpots] = useState<string[]>([
    "FUTA SUB Building (Campus Safe Zone)",
    "South Gate (First Bank / Access Bank Cluster)",
    "North Gate Roundabout Security Post",
    "Deliver directly to my Hostel Gate",
  ]);

  const [selectedZone, setSelectedZone] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Checkout & Modals state
  const [checkoutItem, setCheckoutItem] = useState<DeclutterItem | null>(null);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [orderCompleteOtp, setOrderCompleteOtp] = useState<string | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isPublishingItem, setIsPublishingItem] = useState(false);
  const [releaseOtpInputs, setReleaseOtpInputs] = useState<Record<number, string>>({});

  // Escrow Add-ons
  const [includeHaulage, setIncludeHaulage] = useState(true);
  const [includeInstallation, setIncludeInstallation] = useState(false);
  const [includeBuyerProtection, setIncludeBuyerProtection] = useState(true);
  const [selectedSafeSpot, setSelectedSafeSpot] = useState("FUTA SUB Building (Campus Safe Zone)");

  // Post Item Form State
  const [newItemTitle, setNewItemTitle] = useState("");
  const [newItemCategory, setNewItemCategory] = useState<DeclutterItem["category"]>("cooling");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemZone, setNewItemZone] = useState<DeclutterItem["zone"]>("south-gate");
  const [newItemLandmark, setNewItemLandmark] = useState("");
  const [newItemCondition, setNewItemCondition] = useState("Good Working Condition");
  const [newItemIsUrgent, setNewItemIsUrgent] = useState(false);
  const [newItemRequestTesting, setNewItemRequestTesting] = useState(false);
  const [newItemDescription, setNewItemDescription] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const fetchItems = async () => {
    setIsLoadingItems(true);
    setLoadError(null);
    const res = await api.declutter.getItems();
    setIsLoadingItems(false);
    if (res.error) {
      setLoadError(res.error);
      return;
    }
    if (res.data && Array.isArray(res.data)) {
      const apiItems: DeclutterItem[] = res.data.map((d: any) => {
        const zoneKey = normalizeZoneKey(d.zone || "");
        return {
          id: String(d.id),
          sellerId: d.seller,
          title: d.title,
          category: normalizeCategoryKey(d.category || ""),
          price: Number(d.price),
          zone: zoneKey,
          zoneLabel: d.zone || zoneToApiLabel(zoneKey),
          landmark: d.landmark || "",
          condition: d.condition || "Clean Used",
          isUrgent: Boolean(d.is_urgent),
          handiTested: Boolean(d.handi_tested),
          sellerName: d.seller_name || "FUTA Student Seller",
          description: d.description || "Listed on FUTA Campus Declutter Hub.",
        };
      });
      setItems(apiItems);
    }
  };

  const fetchOrders = async () => {
    if (!tokenStorage.getAccessToken()) return;
    setIsLoadingOrders(true);
    const res = await api.declutter.getOrders();
    setIsLoadingOrders(false);
    if (res.data && Array.isArray(res.data)) {
      setOrders(res.data);
    }
  };

  useEffect(() => {
    api.declutter.getConfig().then((res) => {
      if (res.data?.fees) {
        setFees(res.data.fees);
      }
      if (res.data?.safe_spots && res.data.safe_spots.length > 0) {
        setSafeSpots(res.data.safe_spots);
        setSelectedSafeSpot(res.data.safe_spots[0]);
      }
    });
    fetchItems();
    fetchOrders();
  }, []);

  const filteredItems = items.filter((item) => {
    const matchesZone = selectedZone === "all" || item.zone === selectedZone;
    const matchesCategory =
      selectedCategory === "all" ||
      (selectedCategory === "urgent" ? item.isUrgent : item.category === selectedCategory);
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.zoneLabel.toLowerCase().includes(q) ||
      item.landmark.toLowerCase().includes(q);
    return matchesZone && matchesCategory && matchesSearch;
  });

  const addOnTotal =
    (includeHaulage ? fees.haulage : 0) +
    (includeInstallation ? fees.setup : 0) +
    (includeBuyerProtection ? fees.protection : 0);
  const totalEscrowAmount = checkoutItem ? checkoutItem.price + addOnTotal : 0;

  const handleConfirmEscrowOrder = async () => {
    if (!checkoutItem) return;
    if (!tokenStorage.getAccessToken()) {
      showToast("Please sign in to place an escrow order.");
      onNavigate?.("signin");
      return;
    }

    setIsSubmittingOrder(true);
    const res = await api.declutter.createEscrowOrder({
      item_id: Number(checkoutItem.id),
      addons: {
        haulage: includeHaulage,
        setup: includeInstallation,
        protection: includeBuyerProtection,
      },
      safe_meetup_spot: selectedSafeSpot,
    });
    setIsSubmittingOrder(false);

    if (res.error) {
      showToast(res.error);
      return;
    }

    const issuedOtp = res.data?.handover_otp || "";
    setOrderCompleteOtp(issuedOtp);
    fetchItems();
    fetchOrders();
    showToast(`Escrow order created for ₦${totalEscrowAmount.toLocaleString()}.`);
  };

  const handlePostItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenStorage.getAccessToken()) {
      showToast("Please sign in to publish a declutter listing.");
      onNavigate?.("signin");
      return;
    }
    if (!newItemTitle.trim() || !newItemPrice) {
      showToast("Please provide item title and asking price.");
      return;
    }

    setIsPublishingItem(true);
    const res = await api.declutter.createItem({
      title: newItemTitle.trim(),
      category: newItemCategory,
      price: Number(newItemPrice),
      zone: zoneToApiLabel(newItemZone),
      landmark: newItemLandmark.trim(),
      condition: newItemCondition,
      is_urgent: newItemIsUrgent,
      handi_tested: newItemRequestTesting,
      description: newItemDescription.trim() || "Verified student declutter listing on FUTA corridor.",
    });
    setIsPublishingItem(false);

    if (res.error) {
      showToast(res.error);
      return;
    }

    setIsPostModalOpen(false);
    setNewItemTitle("");
    setNewItemPrice("");
    setNewItemLandmark("");
    setNewItemDescription("");
    await fetchItems();
    showToast("Listing published on FUTA Declutter Hub.");
  };

  const handleDeleteListing = async (itemId: string) => {
    const res = await api.declutter.deleteItem(itemId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    showToast("Listing removed.");
  };

  const handleReleaseOrder = async (orderId: number) => {
    const otp = (releaseOtpInputs[orderId] || "").trim();
    if (otp.length !== 6) {
      showToast("Enter the buyer's 6-digit handover OTP.");
      return;
    }
    const res = await api.declutter.releaseOrder(orderId, otp);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast("Handover verified and funds credited to your wallet.");
    fetchOrders();
  };

  const handleCancelOrder = async (orderId: number) => {
    const res = await api.declutter.cancelOrder(orderId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast("Order cancelled and item returned to marketplace.");
    fetchOrders();
    fetchItems();
  };

  const renderCategoryIcon = (category: DeclutterItem["category"]) => {
    switch (category) {
      case "cooling":
        return <Refrigerator className="w-6 h-6 text-[#2563EB]" />;
      case "power":
        return <Zap className="w-6 h-6 text-[#EA580C]" />;
      case "cooking":
        return <Flame className="w-6 h-6 text-[#DC2626]" />;
      case "gadgets":
        return <Sparkles className="w-6 h-6 text-[#0D9488]" />;
      default:
        return <PackageCheck className="w-6 h-6 text-[#0A192F]" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] relative min-h-full">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-4 z-50 max-w-sm bg-[#0A192F] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 border border-white/10 text-[12.5px] font-medium">
          <BadgeCheck className="w-4 h-4 text-[#34D399] shrink-0" />
          <span className="flex-1">{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)} className="cursor-pointer">
            <X className="w-4 h-4 text-white/60 hover:text-white" />
          </button>
        </div>
      )}

      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (onBack) onBack();
                else onNavigate?.("client-dashboard");
              }}
              className="w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] hover:bg-gray-50 flex items-center justify-center text-[#0A192F] transition-colors cursor-pointer shrink-0"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A192F] tracking-tight">
                FUTA Campus Declutter Hub
              </h1>
              <p className="text-[12.5px] text-[#64748B]">
                South Gate, North Gate, Aule &amp; West Gate · Handover OTP Escrow
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-white border border-[#E2E8F0] p-1">
              <button
                type="button"
                onClick={() => setViewMode("market")}
                className={`px-3 py-1.5 rounded-md text-[12px] font-bold transition-colors cursor-pointer ${
                  viewMode === "market"
                    ? "bg-[#0A192F] text-white"
                    : "text-[#475569] hover:text-[#0A192F]"
                }`}
              >
                Marketplace ({filteredItems.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode("orders");
                  fetchOrders();
                }}
                className={`px-3 py-1.5 rounded-md text-[12px] font-bold transition-colors cursor-pointer ${
                  viewMode === "orders"
                    ? "bg-[#0A192F] text-white"
                    : "text-[#475569] hover:text-[#0A192F]"
                }`}
              >
                My Orders ({orders.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsPostModalOpen(true)}
              className="h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[12.5px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Sell Item</span>
            </button>
          </div>
        </header>

        {/* Editorial Overview Banner */}
        <section className="rounded-2xl bg-[#0A192F] text-white p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-[#1E2E48]">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF8617]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Protected Campus Re-Commerce
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
              Buy &amp; sell hostel appliances with OTP-verified handover
            </h2>
            <p className="text-[13px] text-white/75 leading-relaxed">
              Reserve items with optional Keke haulage (+₦{fees.haulage.toLocaleString()}), artisan installation (+₦{fees.setup.toLocaleString()}), or 7-day protection (+₦{fees.protection.toLocaleString()}). Share your 6-digit handover OTP only after inspecting the item.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[12px] text-white/80 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/10">
              <div className="text-[11px] text-white/65">Active Listings</div>
              <div className="text-lg font-extrabold text-white tabular-nums">{items.length}</div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/10">
              <div className="text-[11px] text-white/65">Your Orders</div>
              <div className="text-lg font-extrabold text-[#FF8617] tabular-nums">{orders.length}</div>
            </div>
          </div>
        </section>

        {viewMode === "market" ? (
          <>
            {/* Search & Filters */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search mini-fridges, generators, gas cookers, or hostel landmarks..."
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

              <div className="flex flex-wrap items-center gap-2">
                {ZONE_OPTIONS.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedZone(z.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                      selectedZone === z.id
                        ? "bg-[#0A192F] text-white"
                        : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50"
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {CATEGORY_OPTIONS.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedCategory === cat.id
                        ? "bg-[#EA580C] text-white"
                        : "bg-white text-[#64748B] border border-[#E2E8F0] hover:bg-gray-50"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {loadError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between text-[12.5px] text-red-700 font-semibold">
                <span>{loadError}</span>
                <button
                  type="button"
                  onClick={fetchItems}
                  className="px-3 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Listings Grid */}
            {isLoadingItems ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-52 rounded-2xl bg-white border border-[#E2E8F0] animate-pulse" />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-[#E2E8F0] flex flex-col items-center">
                <div className="w-12 h-12 rounded-xl bg-[#FFF4E8] text-[#EA580C] flex items-center justify-center mb-3">
                  <Tag className="w-5 h-5" />
                </div>
                <h3 className="text-[15px] font-bold text-[#0A192F]">
                  No listings match this filter
                </h3>
                <p className="text-[12.5px] text-[#64748B] mt-1 max-w-md">
                  Try clearing your zone/category filter or post a hostel appliance to reach FUTA buyers.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(true)}
                  className="mt-4 bg-[#EA580C] hover:bg-[#C2410C] text-white text-[12.5px] font-bold px-4 py-2 rounded-lg cursor-pointer"
                >
                  Post an Item
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredItems.map((item) => {
                  const isOwnListing =
                    currentUserId !== undefined &&
                    String(item.sellerId) === String(currentUserId);
                  return (
                    <article
                      key={item.id}
                      className="bg-white rounded-2xl p-4 border border-[#E2E8F0] hover:border-[#CBD5E1] flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                              {renderCategoryIcon(item.category)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#64748B] truncate">
                                <MapPin className="w-3 h-3 text-[#EA580C] shrink-0" />
                                <span className="truncate">
                                  {item.zoneLabel}
                                  {item.landmark ? ` · ${item.landmark}` : ""}
                                </span>
                              </div>
                              <h3 className="text-[15px] font-extrabold text-[#0A192F] truncate mt-0.5">
                                {item.title}
                              </h3>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[17px] font-black text-[#EA580C] tabular-nums">
                            ₦{item.price.toLocaleString()}
                          </span>
                          <span className="text-[11px] font-semibold text-[#0A192F] bg-[#F1F5F9] px-2 py-0.5 rounded-md">
                            {item.condition}
                          </span>
                          {item.isUrgent && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#EA580C] bg-[#FFF4E8] px-2 py-0.5 rounded-md">
                              <Clock className="w-3 h-3" />
                              48h Clearance
                            </span>
                          )}
                          {item.handiTested && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] bg-[#E6F9F0] px-2 py-0.5 rounded-md">
                              <BadgeCheck className="w-3 h-3" />
                              Inspection Requested
                            </span>
                          )}
                        </div>

                        <p className="text-[12.5px] text-[#475569] leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[#F1F5F9] gap-2">
                        <span className="text-[12px] text-[#64748B] truncate">
                          Seller: <strong className="text-[#0A192F]">{item.sellerName}</strong>
                        </span>

                        {isOwnListing ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteListing(item.id)}
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-[12px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCheckoutItem(item)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#0A192F] hover:bg-[#132B4C] text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
                            <span>Buy via Escrow</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* MY ORDERS VIEW */
          <section className="space-y-3">
            {isLoadingOrders ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-[#E2E8F0] text-[13px] text-[#64748B]">
                Loading your campus escrow orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-[#E2E8F0] space-y-2">
                <h3 className="text-[15px] font-bold text-[#0A192F]">No declutter orders yet</h3>
                <p className="text-[12.5px] text-[#64748B]">
                  Orders you place or receive as a seller will appear here for OTP handover verification.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl p-4 border border-[#E2E8F0] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
                          Order #{order.id} · {order.role_in_order === "seller" ? "Incoming Sale" : "Your Purchase"}
                        </span>
                        <h4 className="text-[15px] font-extrabold text-[#0A192F] mt-0.5">
                          {order.item_title}
                        </h4>
                        <p className="text-[12px] text-[#64748B]">
                          Meetup: {order.safe_meetup_spot}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full capitalize shrink-0 ${
                          order.status === "released"
                            ? "bg-[#E6F9F0] text-[#15803D]"
                            : order.status === "cancelled"
                            ? "bg-gray-100 text-[#64748B]"
                            : "bg-[#FFF4E8] text-[#EA580C]"
                        }`}
                      >
                        {order.status.replace("_", " ")}
                      </span>
                    </div>

                    <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0] flex items-center justify-between text-[12px]">
                      <span className="text-[#64748B]">
                        Item: ₦{order.item_price.toLocaleString()} · Add-ons: ₦{(order.total_amount - order.item_price).toLocaleString()}
                      </span>
                      <strong className="text-[#0A192F] tabular-nums">
                        Total: ₦{order.total_amount.toLocaleString()}
                      </strong>
                    </div>

                    {order.role_in_order === "seller" &&
                      (order.status === "pending_payment" || order.status === "escrow_funded") && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            maxLength={6}
                            value={releaseOtpInputs[order.id] || ""}
                            onChange={(e) =>
                              setReleaseOtpInputs((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="Buyer 6-digit OTP"
                            className="flex-1 h-9 px-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] font-bold tracking-widest outline-none focus:border-[#16A34A]"
                          />
                          <button
                            type="button"
                            onClick={() => handleReleaseOrder(order.id)}
                            className="h-9 px-3.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[12px] font-bold cursor-pointer"
                          >
                            Release Funds
                          </button>
                        </div>
                      )}

                    {order.status === "pending_payment" && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order.id)}
                          className="text-[12px] font-bold text-red-600 hover:underline cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* CHECKOUT MODAL */}
      {checkoutItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 flex flex-col max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#E6F9F0] text-[#10B981] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-extrabold text-[#0A192F]">
                    Campus Escrow Checkout
                  </h3>
                  <p className="text-[11.5px] text-[#64748B]">
                    Confirm add-ons and generate your handover OTP
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutItem(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider block">
                  {checkoutItem.zoneLabel}
                </span>
                <span className="text-[14px] font-extrabold text-[#0A192F] truncate block">
                  {checkoutItem.title}
                </span>
                <span className="text-[11.5px] text-[#64748B]">
                  Seller: {checkoutItem.sellerName}
                </span>
              </div>
              <span className="text-[16px] font-black text-[#0A192F] shrink-0 tabular-nums">
                ₦{checkoutItem.price.toLocaleString()}
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-[11.5px] font-bold text-[#0A192F] uppercase tracking-wider block">
                Logistics &amp; Protection Add-ons
              </span>

              <label className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between cursor-pointer hover:bg-[#F8FAFC]">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={includeHaulage}
                    onChange={(e) => setIncludeHaulage(e.target.checked)}
                    className="accent-[#EA580C] w-4 h-4"
                  />
                  <div>
                    <div className="text-[12.5px] font-bold text-[#0A192F] flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-[#EA580C]" />
                      Hostel Keke Delivery
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Pickup from seller to your hostel gate
                    </div>
                  </div>
                </div>
                <span className="text-[12.5px] font-bold text-[#0A192F] tabular-nums">
                  +₦{fees.haulage.toLocaleString()}
                </span>
              </label>

              <label className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between cursor-pointer hover:bg-[#F8FAFC]">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={includeInstallation}
                    onChange={(e) => setIncludeInstallation(e.target.checked)}
                    className="accent-[#2563EB] w-4 h-4"
                  />
                  <div>
                    <div className="text-[12.5px] font-bold text-[#0A192F] flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-[#2563EB]" />
                      Artisan Setup &amp; Testing
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Technician connects &amp; tests appliance
                    </div>
                  </div>
                </div>
                <span className="text-[12.5px] font-bold text-[#0A192F] tabular-nums">
                  +₦{fees.setup.toLocaleString()}
                </span>
              </label>

              <label className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between cursor-pointer hover:bg-[#F8FAFC]">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={includeBuyerProtection}
                    onChange={(e) => setIncludeBuyerProtection(e.target.checked)}
                    className="accent-[#10B981] w-4 h-4"
                  />
                  <div>
                    <div className="text-[12.5px] font-bold text-[#0A192F] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                      7-Day Buyer Protection
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Free diagnosis if a fault occurs within 7 days
                    </div>
                  </div>
                </div>
                <span className="text-[12.5px] font-bold text-[#0A192F] tabular-nums">
                  +₦{fees.protection.toLocaleString()}
                </span>
              </label>
            </div>

            <div>
              <label className="text-[11.5px] font-bold text-[#0A192F] uppercase tracking-wider block mb-1.5">
                Handover Safe Spot
              </label>
              <select
                value={selectedSafeSpot}
                onChange={(e) => setSelectedSafeSpot(e.target.value)}
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12.5px] text-[#0A192F] font-semibold outline-none"
              >
                {safeSpots.map((spot) => (
                  <option key={spot} value={spot}>
                    {spot}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#64748B] font-semibold block">Total Escrow</span>
                <span className="text-[18px] font-black text-[#0A192F] tabular-nums">
                  ₦{totalEscrowAmount.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                disabled={isSubmittingOrder}
                onClick={handleConfirmEscrowOrder}
                className="h-10 px-5 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold rounded-xl cursor-pointer flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{isSubmittingOrder ? "Reserving..." : "Reserve & Get OTP"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER CONFIRMATION & HANDOVER OTP MODAL */}
      {orderCompleteOtp && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 text-center shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#E6F9F0] text-[#10B981] flex items-center justify-center mx-auto">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>
            <div>
              <h3 className="text-[17px] font-extrabold text-[#0A192F]">
                Escrow Order Reserved
              </h3>
              <p className="text-[12.5px] text-[#64748B] mt-1">
                Keep this handover code private until you inspect and verify the item at the meetup spot.
              </p>
            </div>
            <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
              <span className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider block mb-1">
                Handover Secret OTP
              </span>
              <span className="text-[26px] font-black tracking-[0.25em] text-[#EA580C] tabular-nums">
                {orderCompleteOtp}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setOrderCompleteOtp(null);
                setCheckoutItem(null);
                setViewMode("orders");
              }}
              className="w-full h-10 bg-[#0A192F] hover:bg-[#132B4C] text-white text-[13px] font-bold rounded-xl cursor-pointer"
            >
              View in My Orders
            </button>
          </div>
        </div>
      )}

      {/* POST DECLUTTER ITEM MODAL */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 flex flex-col max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#FFF4E8] text-[#EA580C] flex items-center justify-center">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-extrabold text-[#0A192F]">
                    Post FUTA Declutter Item
                  </h3>
                  <p className="text-[11.5px] text-[#64748B]">
                    Reach verified students across FUTA corridors
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPostModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostItemSubmit} className="space-y-3 text-[12.5px]">
              <div>
                <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                  Item Title
                </label>
                <input
                  type="text"
                  required
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  placeholder="e.g. Haier Thermocool Bedside Fridge"
                  className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0A192F] outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                    Category
                  </label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value as DeclutterItem["category"])}
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0A192F] outline-none"
                  >
                    <option value="cooling">Fridges &amp; Cooling</option>
                    <option value="power">Generators &amp; Fans</option>
                    <option value="furniture">Desks &amp; Beds</option>
                    <option value="cooking">Gas &amp; Cookers</option>
                    <option value="gadgets">Laptops &amp; Gadgets</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                    Asking Price (₦)
                  </label>
                  <input
                    type="number"
                    required
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                    placeholder="e.g. 45000"
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0A192F] outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                    Campus Zone
                  </label>
                  <select
                    value={newItemZone}
                    onChange={(e) => setNewItemZone(e.target.value as DeclutterItem["zone"])}
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0A192F] outline-none"
                  >
                    <option value="south-gate">South Gate</option>
                    <option value="north-gate">North Gate</option>
                    <option value="aule">Aule Road</option>
                    <option value="west-gate">West Gate</option>
                    <option value="roadblock">Roadblock</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                    Condition
                  </label>
                  <select
                    value={newItemCondition}
                    onChange={(e) => setNewItemCondition(e.target.value)}
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0A192F] outline-none"
                  >
                    <option value="Like New (Flawless)">Like New (Flawless)</option>
                    <option value="Lightly Used (Clean)">Lightly Used (Clean)</option>
                    <option value="Good Working Condition">Good Working Condition</option>
                    <option value="Minor Fault / Fixable">Minor Fault / Fixable</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                  Hostel Landmark / Street
                </label>
                <input
                  type="text"
                  value={newItemLandmark}
                  onChange={(e) => setNewItemLandmark(e.target.value)}
                  placeholder="e.g. Behind Winners Hostel, South Gate"
                  className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0A192F] outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0] space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-[12px] font-bold text-[#0A192F]">
                      Request Artisan Inspection
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Flag listing for pre-sale technician check
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={newItemRequestTesting}
                    onChange={(e) => setNewItemRequestTesting(e.target.checked)}
                    className="accent-[#10B981] w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-[#E2E8F0]">
                  <div>
                    <div className="text-[12px] font-bold text-[#EA580C]">
                      48h Urgent Clearance
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Highlight item in the urgent clearance filter
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={newItemIsUrgent}
                    onChange={(e) => setNewItemIsUrgent(e.target.checked)}
                    className="accent-[#EA580C] w-4 h-4"
                  />
                </label>
              </div>

              <div>
                <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                  Description &amp; Accessories
                </label>
                <textarea
                  rows={2}
                  value={newItemDescription}
                  onChange={(e) => setNewItemDescription(e.target.value)}
                  placeholder="Usage duration, accessories included, and pickup availability..."
                  className="w-full p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0A192F] outline-none focus:border-[#EA580C]"
                />
              </div>

              <button
                type="submit"
                disabled={isPublishingItem}
                className="w-full h-10 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold rounded-xl cursor-pointer"
              >
                {isPublishingItem ? "Publishing..." : "Publish Listing"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
