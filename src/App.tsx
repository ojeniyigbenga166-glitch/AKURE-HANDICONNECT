import React, { useState } from "react";
import {
  MapPin,
  CheckCircle2,
  Zap,
  Wrench,
  Paintbrush,
  ArrowLeft,
  ArrowRight,
  User,
  Lock,
  Eye,
  EyeOff,
  Briefcase,
  Home as HomeIcon,
  Phone,
  Mail,
  X,
  Menu,
  ShieldCheck,
  Wallet,
  FileText,
  ShoppingBag,
  LayoutDashboard,
  ChevronDown,
  LogOut,
} from "lucide-react";
import ClientDashboard from "@/components/ClientDashboard";
import ServicesPage from "@/components/ServicesPage";
import ArtisanDetailPage from "@/components/ArtisanDetailPage";
import ArtisanDashboard from "@/components/ArtisanDashboard";
import MyQuotesPage from "@/components/MyQuotesPage";
import ArtisanWalletPage from "@/components/ArtisanWalletPage";
import ArtisanKycPage from "@/components/ArtisanKycPage";
import FutaDeclutterHub from "@/components/FutaDeclutterHub";
import { api, tokenStorage } from "@/lib/api";

type ScreenState =
  | "client-dashboard"
  | "services"
  | "artisan-detail"
  | "futa-declutter"
  | "artisan-dashboard"
  | "artisan-quotes"
  | "artisan-wallet"
  | "artisan-kyc"
  | "messages"
  | "profile"
  | "welcome"
  | "signin"
  | "role-select"
  | "signup-client"
  | "signup-artisan";

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenState>("welcome");
  const [selectedServiceCategory, setSelectedServiceCategory] = useState<{
    id: string | number;
    name: string;
    slug?: string;
  } | null>(null);
  const [clientDashboardTab, setClientDashboardTab] = useState<
    "home" | "services" | "bookings" | "messages" | "profile"
  >("home");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isArtisanMenuOpen, setIsArtisanMenuOpen] = useState(false);

  const currentUser = tokenStorage.getUser();

  const handleNavigate = (screen: ScreenState, payload?: any) => {
    setIsMobileMenuOpen(false);
    setIsArtisanMenuOpen(false);

    if (payload?.category) {
      setSelectedServiceCategory(payload.category);
    } else if (screen !== "artisan-detail") {
      setSelectedServiceCategory(null);
    }

    if (payload?.tab) {
      setClientDashboardTab(payload.tab);
      setCurrentScreen("client-dashboard");
      return;
    }

    if (screen === "messages") {
      setClientDashboardTab("messages");
      setCurrentScreen("client-dashboard");
      return;
    }

    if (screen === "profile") {
      setClientDashboardTab("profile");
      setCurrentScreen("client-dashboard");
      return;
    }

    if (screen === "client-dashboard") {
      setClientDashboardTab("home");
    }

    setCurrentScreen(screen);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Auth form states
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<"client" | "artisan">("client");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [clientForm, setClientForm] = useState({
    name: "",
    phone: "",
    email: "",
    area: "",
    password: "",
  });

  const [artisanForm, setArtisanForm] = useState({
    name: "",
    phone: "",
    trade: "Plumbing",
    experience: "3-5 years",
    area: "",
    password: "",
  });

  const handleSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!loginIdentifier.trim() || !loginPassword.trim()) {
      setAuthError("Please enter your phone number and password.");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    const res = await api.auth.login(loginIdentifier.trim(), loginPassword.trim());
    setAuthLoading(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      const user = tokenStorage.getUser();
      if (user?.role === "artisan") {
        handleNavigate("artisan-dashboard");
      } else {
        handleNavigate("client-dashboard");
      }
    }
  };

  const handleRegisterClient = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parts = clientForm.name.trim().split(" ");
    const firstName = parts[0] || "Client";
    const lastName = parts.slice(1).join(" ") || "User";
    const email =
      clientForm.email.trim() ||
      `${clientForm.phone.replace(/[^0-9]/g, "") || "user"}@akurehandii.ng`;

    if (!clientForm.phone.trim() || !clientForm.password.trim()) {
      setAuthError("Please fill in your phone number and password.");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    const res = await api.auth.registerClient({
      first_name: firstName,
      last_name: lastName,
      phone_number: clientForm.phone.trim(),
      email,
      password: clientForm.password,
    });
    setAuthLoading(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      localStorage.setItem(`akure_email_${clientForm.phone.trim()}`, email);
      await api.auth.login(email, clientForm.password);
      handleNavigate("client-dashboard");
    }
  };

  const handleRegisterArtisan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parts = artisanForm.name.trim().split(" ");
    const firstName = parts[0] || "Artisan";
    const lastName = parts.slice(1).join(" ") || "Pro";
    const email = `${
      artisanForm.phone.replace(/[^0-9]/g, "") || "pro"
    }@artisan.akurehandii.ng`;

    if (!artisanForm.phone.trim() || !artisanForm.password.trim()) {
      setAuthError("Please fill in your phone number and password.");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    const res = await api.auth.registerArtisan({
      first_name: firstName,
      last_name: lastName,
      phone_number: artisanForm.phone.trim(),
      email,
      password: artisanForm.password,
      business_name: artisanForm.name.trim(),
      bio: `Skilled in ${artisanForm.trade} with ${artisanForm.experience} in ${
        artisanForm.area || "Akure"
      }.`,
    });
    setAuthLoading(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      localStorage.setItem(`akure_email_${artisanForm.phone.trim()}`, email);
      await api.auth.login(email, artisanForm.password);
      handleNavigate("artisan-dashboard");
    }
  };

  const handleSignOut = () => {
    tokenStorage.clearTokens();
    handleNavigate("welcome");
  };

  const isArtisanScreen = [
    "artisan-dashboard",
    "artisan-quotes",
    "artisan-wallet",
    "artisan-kyc",
  ].includes(currentScreen);

  const isAuthScreen = [
    "welcome",
    "signin",
    "role-select",
    "signup-client",
    "signup-artisan",
  ].includes(currentScreen);

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-[#0A192F] flex flex-col font-sans antialiased">
      {/* =====================================================================
          WEBSITE TOP NAVIGATION BAR
          ===================================================================== */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleNavigate("welcome")}
            className="flex items-center gap-2.5 cursor-pointer group shrink-0"
          >
            <img
              src="/images/logo-icon.png"
              alt="Akure HandiConnect"
              className="w-9 h-9 rounded-xl object-contain"
            />
            <div className="flex flex-col text-left">
              <span className="text-[16px] font-extrabold tracking-tight text-[#0A192F] leading-none">
                Akure <span className="text-[#EA580C]">HandiConnect</span>
              </span>
              <span className="text-[10px] font-semibold text-[#64748B] tracking-wide mt-0.5">
                Trusted Artisans in Akure
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleNavigate("welcome")}
              className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                currentScreen === "welcome"
                  ? "text-[#EA580C] font-bold"
                  : "text-[#475569] hover:text-[#0A192F] font-medium"
              }`}
            >
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("client-dashboard")}
              className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                currentScreen === "client-dashboard"
                  ? "text-[#EA580C] font-bold"
                  : "text-[#475569] hover:text-[#0A192F] font-medium"
              }`}
            >
              <span>Marketplace</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("services")}
              className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                currentScreen === "services" || currentScreen === "artisan-detail"
                  ? "text-[#EA580C] font-bold"
                  : "text-[#475569] hover:text-[#0A192F] font-medium"
              }`}
            >
              <span>Services</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("futa-declutter")}
              className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                currentScreen === "futa-declutter"
                  ? "text-[#EA580C] font-bold"
                  : "text-[#475569] hover:text-[#0A192F] font-medium"
              }`}
            >
              <span>FUTA Declutter</span>
            </button>

            {/* Artisan Pro Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsArtisanMenuOpen((v) => !v)}
                className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors flex items-center gap-1 cursor-pointer ${
                  isArtisanScreen
                    ? "text-[#0A192F] font-bold bg-[#F1F5F9]"
                    : "text-[#475569] hover:text-[#0A192F] font-medium"
                }`}
              >
                <span>Artisan Pro</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {isArtisanMenuOpen && (
                <div className="absolute left-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#E2E8F0] p-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => handleNavigate("artisan-dashboard")}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-left cursor-pointer ${
                      currentScreen === "artisan-dashboard"
                        ? "bg-[#FFF7ED] text-[#EA580C]"
                        : "text-[#0A192F] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Artisan Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate("artisan-quotes")}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-left cursor-pointer ${
                      currentScreen === "artisan-quotes"
                        ? "bg-[#FFF7ED] text-[#EA580C]"
                        : "text-[#0A192F] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>My Quotes & Bids</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate("artisan-wallet")}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-left cursor-pointer ${
                      currentScreen === "artisan-wallet"
                        ? "bg-[#FFF7ED] text-[#EA580C]"
                        : "text-[#0A192F] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                    <span>Wallet & Payouts</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate("artisan-kyc")}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-left cursor-pointer ${
                      currentScreen === "artisan-kyc"
                        ? "bg-[#FFF7ED] text-[#EA580C]"
                        : "text-[#0A192F] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>KYC Verification</span>
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[12px] font-bold text-[#0A192F]">
                  {currentUser.full_name || currentUser.first_name || currentUser.phone_number}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3 py-2 rounded-xl text-[12.5px] font-semibold text-[#64748B] hover:text-[#0A192F] hover:bg-[#F8FAFC] flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    handleNavigate("signin");
                  }}
                  className="px-4 py-2 rounded-xl text-[13px] font-bold text-[#0A192F] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    handleNavigate("welcome");
                  }}
                  className="px-4 py-2 rounded-xl text-[13px] font-bold text-white bg-[#EA580C] hover:bg-[#C2410C] shadow-sm transition-colors cursor-pointer"
                >
                  Get Started
                </button>
              </>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl text-[#0A192F] hover:bg-[#F8FAFC] cursor-pointer"
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 space-y-1.5">
            {[
              { id: "client-dashboard" as ScreenState, label: "Home / Client Hub" },
              { id: "services" as ScreenState, label: "Browse Services" },
              { id: "futa-declutter" as ScreenState, label: "FUTA Declutter Hub" },
              { id: "artisan-dashboard" as ScreenState, label: "Artisan Dashboard" },
              { id: "artisan-quotes" as ScreenState, label: "My Quotes & Bids" },
              { id: "artisan-wallet" as ScreenState, label: "Artisan Wallet" },
              { id: "artisan-kyc" as ScreenState, label: "KYC Verification" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-[13.5px] font-semibold cursor-pointer ${
                  currentScreen === item.id
                    ? "bg-[#FFF7ED] text-[#EA580C] font-bold"
                    : "text-[#0A192F] hover:bg-[#F8FAFC]"
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-[#E2E8F0] flex gap-2">
              <button
                type="button"
                onClick={() => handleNavigate("signin")}
                className="flex-1 py-2.5 rounded-xl border border-[#E2E8F0] text-[13px] font-bold text-[#0A192F] cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("welcome")}
                className="flex-1 py-2.5 rounded-xl bg-[#EA580C] text-white text-[13px] font-bold cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* =====================================================================
          MAIN WEBSITE CONTENT AREA
          ===================================================================== */}
      <main className="flex-1 w-full">
        {/* App Screen Views inside full-width responsive web container */}
        {!isAuthScreen && (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
            <div className="w-full min-h-[700px] flex flex-col">
              {currentScreen === "client-dashboard" && (
                <ClientDashboard
                  initialTab={clientDashboardTab}
                  onNavigate={(screen, payload) =>
                    handleNavigate(screen as ScreenState, payload)
                  }
                />
              )}

              {currentScreen === "services" && (
                <ServicesPage
                  onNavigate={(screen, payload) =>
                    handleNavigate(screen as ScreenState, payload)
                  }
                />
              )}

              {currentScreen === "artisan-detail" && (
                <ArtisanDetailPage
                  onBack={() => handleNavigate("services")}
                  onNavigate={(screen, payload) =>
                    handleNavigate(screen as ScreenState, payload)
                  }
                  selectedCategory={selectedServiceCategory}
                />
              )}

              {currentScreen === "futa-declutter" && (
                <FutaDeclutterHub
                  onBack={() => handleNavigate("client-dashboard")}
                  onNavigate={(screen, payload) =>
                    handleNavigate(screen as ScreenState, payload)
                  }
                />
              )}

              {currentScreen === "artisan-dashboard" && (
                <ArtisanDashboard
                  onNavigate={(screen) => handleNavigate(screen as ScreenState)}
                />
              )}

              {currentScreen === "artisan-quotes" && (
                <MyQuotesPage
                  onBack={() => handleNavigate("artisan-dashboard")}
                  onNavigate={(screen) => handleNavigate(screen as ScreenState)}
                />
              )}

              {currentScreen === "artisan-wallet" && (
                <ArtisanWalletPage
                  onBack={() => handleNavigate("artisan-dashboard")}
                  onNavigate={(screen) => handleNavigate(screen as ScreenState)}
                />
              )}

              {currentScreen === "artisan-kyc" && (
                <ArtisanKycPage
                  onBack={() => handleNavigate("artisan-dashboard")}
                  onNavigate={(screen) => handleNavigate(screen as ScreenState)}
                />
              )}
            </div>
          </div>
        )}

        {/* ===================================================================
            AUTH & ONBOARDING WEBSITE VIEWS
            =================================================================== */}
        {currentScreen === "welcome" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-12">
            {/* 1. Editorial Hero Section */}
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-10 lg:p-12">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#EA580C]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Akure Metro, Ondo State</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-[#0A192F] leading-[1.1] tracking-tight">
                  Connecting Akure Homes &amp; Students with Verified Local Artisans.
                </h1>

                <p className="text-[15.5px] text-[#64748B] leading-relaxed max-w-2xl">
                  Akure HandiConnect is a trusted local services marketplace. Whether you need an electrician in Alagbaka, a plumber in Ijapo, a generator technician near FUTA, or a safe student declutter escrow—we match you with vetted professionals in minutes.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole("client");
                      handleNavigate("signup-client");
                    }}
                    className="px-6 py-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span>Register as a Client</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRole("artisan");
                      handleNavigate("signup-artisan");
                    }}
                    className="px-6 py-3.5 rounded-xl bg-[#0A192F] hover:bg-[#1E2E48] text-white font-semibold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Briefcase className="w-4 h-4" />
                    <span>Register as an Artisan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate("client-dashboard")}
                    className="px-5 py-3.5 rounded-xl border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#0A192F] font-semibold text-[14px] cursor-pointer transition-colors"
                  >
                    Browse Marketplace
                  </button>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-3 gap-4 text-left max-w-lg tabular-nums">
                  <div>
                    <p className="text-[18px] font-extrabold text-[#0A192F]">180+</p>
                    <p className="text-[12px] text-[#64748B]">NIN-Verified Pros</p>
                  </div>
                  <div>
                    <p className="text-[18px] font-extrabold text-[#EA580C]">15 mins</p>
                    <p className="text-[12px] text-[#64748B]">Avg. Quote Time</p>
                  </div>
                  <div>
                    <p className="text-[18px] font-extrabold text-[#0A192F]">8+ Areas</p>
                    <p className="text-[12px] text-[#64748B]">Across Akure</p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative rounded-2xl overflow-hidden bg-[#0A192F] aspect-[4/3] border border-[#E2E8F0]">
                  <img
                    src="/images/artisan-hero.jpg"
                    alt="Verified Artisan in Akure"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A192F]/90 via-transparent to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF8617]">
                        Featured Pro · Alagbaka
                      </p>
                      <p className="text-lg font-bold">Samuel Adekunle</p>
                      <p className="text-[12.5px] text-white/80">Master Electrician &amp; Solar Installer</p>
                    </div>
                    <span className="text-[12px] font-bold text-[#34D399] tabular-nums">
                      4.9 ★ Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. What We Do */}
            <div className="space-y-5">
              <div className="max-w-2xl">
                <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#EA580C]">
                  What We Do
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A192F] tracking-tight mt-1">
                  Built for everyday repairs, skilled work, and campus living in Akure.
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-2.5">
                  <Wrench className="w-5 h-5 text-[#EA580C]" />
                  <h3 className="text-[16px] font-bold text-[#0A192F]">On-Demand Home &amp; Office Repairs</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Book vetted plumbers, electricians, generator mechanics, AC technicians, carpenters, and painters without relying on random roadside referrals.
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
                  <h3 className="text-[16px] font-bold text-[#0A192F]">NIN &amp; Trade Verification</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Every Artisan Pro completes identity and trade KYC checks before receiving leads, giving Akure households and businesses real peace of mind.
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-2.5">
                  <ShoppingBag className="w-5 h-5 text-[#0A192F]" />
                  <h3 className="text-[16px] font-bold text-[#0A192F]">FUTA Campus Declutter Escrow</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Students around South Gate &amp; North Gate can safely buy and sell used fridges, generators, and furniture with optional technician testing &amp; Keke haulage.
                  </p>
                </div>
              </div>
            </div>

            {/* 3. How It Works */}
            <div className="border-y border-[#E2E8F0] py-10 space-y-6">
              <div>
                <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#EA580C]">
                  How It Works
                </span>
                <h2 className="text-2xl font-extrabold text-[#0A192F] tracking-tight mt-1">
                  From request to completed job in three steps
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <span className="text-[13px] font-bold text-[#EA580C] tabular-nums">01</span>
                  <h3 className="text-[16px] font-bold text-[#0A192F]">Post a Task or Pick a Trade</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Describe what needs fixing in your home, hostel, or office—from plumbing leaks to inverter wiring.
                  </p>
                </div>
                <div className="space-y-2">
                  <span className="text-[13px] font-bold text-[#EA580C] tabular-nums">02</span>
                  <h3 className="text-[16px] font-bold text-[#0A192F]">Compare Verified Quotes</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Receive transparent bids from KYC-checked Akure artisans with ratings, reviews, and arrival ETAs.
                  </p>
                </div>
                <div className="space-y-2">
                  <span className="text-[13px] font-bold text-[#EA580C] tabular-nums">03</span>
                  <h3 className="text-[16px] font-bold text-[#0A192F]">Get It Done &amp; Rate</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Chat directly, track job completion, and pay safely across Alagbaka, Ijapo, FUTA, and Oba Ile.
                  </p>
                </div>
              </div>
            </div>

            {/* 4. Choose Your Path CTA */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#EA580C]">
                    For Residents &amp; Businesses
                  </span>
                  <h3 className="text-xl font-extrabold text-[#0A192F]">
                    Need a trusted hand today?
                  </h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Create a free client account to post jobs, compare quotes from nearby Akure pros, and track bookings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("client");
                    handleNavigate("signup-client");
                  }}
                  className="self-start px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-[13.5px] inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Register as a Client</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#0A192F] rounded-2xl p-7 text-white flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#FF8617]">
                    For Skilled Tradespeople
                  </span>
                  <h3 className="text-xl font-extrabold text-white">
                    Ready to win more jobs in Akure?
                  </h3>
                  <p className="text-[13.5px] text-white/75 leading-relaxed">
                    Register as an Artisan Pro, complete your KYC verification, send quotes to local clients, and track payouts in your wallet.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("artisan");
                    handleNavigate("signup-artisan");
                  }}
                  className="self-start px-5 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0A192F] font-semibold text-[13.5px] inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Register as an Artisan</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {currentScreen === "signin" && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
            <div className="grid lg:grid-cols-12 bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden">
              {/* Left Navy Brand Panel */}
              <div className="lg:col-span-5 bg-[#0A192F] text-white p-8 lg:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#FF8617] text-[11px] font-bold uppercase tracking-wider">
                    Akure HandiConnect
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                    Sign in to manage your bookings &amp; quotes.
                  </h2>
                  <p className="text-[13.5px] text-white/75 leading-relaxed">
                    Access verified Akure tradespeople, live job bids, and your client or artisan dashboard from any device.
                  </p>
                </div>
                <div className="space-y-2.5 text-[12.5px] text-white/80">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>180+ NIN &amp; KYC verified artisans</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>Alagbaka • Ijapo • FUTA • Oba Ile</span>
                  </div>
                </div>
              </div>

              {/* Right Form Panel */}
              <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
                <button
                  type="button"
                  onClick={() => handleNavigate("welcome")}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#64748B] hover:text-[#0A192F] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Get Started</span>
                </button>

                <div>
                  <h2 className="text-2xl font-extrabold text-[#0A192F]">Welcome Back</h2>
                  <p className="text-[13.5px] text-[#64748B] mt-1">
                    Sign in to your Akure HandiConnect account.
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px] font-semibold">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleSignIn} className="space-y-4">
                  <div>
                    <label className="text-[12px] font-bold text-[#0A192F] block mb-1.5">
                      Phone Number or Email
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="e.g. 08031234567 or email"
                        className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[12px] font-bold text-[#0A192F] block mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full h-11 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-bold text-[14px] cursor-pointer transition-colors"
                  >
                    {authLoading ? "Signing in..." : "Sign In"}
                  </button>
                </form>

                <p className="text-center text-[13px] text-[#64748B]">
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => handleNavigate("role-select")}
                    className="font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    Sign Up
                  </button>
                </p>
              </div>
            </div>
          </div>
        )}

        {currentScreen === "role-select" && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
            <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-sm p-6 sm:p-10 space-y-6">
              <button
                type="button"
                onClick={() => handleNavigate("welcome")}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#64748B] hover:text-[#0A192F] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Get Started</span>
              </button>

              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A192F]">Choose Account Type</h2>
                <p className="text-[14px] text-[#64748B] mt-1">
                  Select how you would like to use Akure HandiConnect.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("client");
                    handleNavigate("signup-client");
                  }}
                  className="p-6 rounded-2xl border-2 border-[#E2E8F0] hover:border-[#EA580C] bg-[#F8FAFC] text-left flex flex-col justify-between gap-5 cursor-pointer transition-all group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center shrink-0">
                      <User className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[17px] font-extrabold text-[#0A192F]">I Need a Service (Client)</p>
                      <p className="text-[13px] text-[#64748B] mt-1 leading-relaxed">
                        Post tasks, compare quotes from verified Akure artisans, and manage home or office bookings.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[13px] font-bold text-[#EA580C]">
                    <span>Continue as Client</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("artisan");
                    handleNavigate("signup-artisan");
                  }}
                  className="p-6 rounded-2xl border-2 border-[#E2E8F0] hover:border-[#0A192F] bg-[#F8FAFC] text-left flex flex-col justify-between gap-5 cursor-pointer transition-all group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#0A192F] text-white flex items-center justify-center shrink-0">
                      <Briefcase className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[17px] font-extrabold text-[#0A192F]">I Am an Artisan (Pro)</p>
                      <p className="text-[13px] text-[#64748B] mt-1 leading-relaxed">
                        Get KYC-verified, send quotes to nearby clients, and grow your earnings across Akure.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[13px] font-bold text-[#0A192F]">
                    <span>Continue as Artisan Pro</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {currentScreen === "signup-client" && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
            <div className="grid lg:grid-cols-12 bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden">
              <div className="lg:col-span-5 bg-[#0A192F] text-white p-8 lg:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#EA580C] text-white text-[11px] font-bold uppercase tracking-wider">
                    Client Account
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                    Book trusted artisans in Akure in minutes.
                  </h2>
                  <p className="text-[13.5px] text-white/75 leading-relaxed">
                    Create a free client account to post jobs, receive fast quotes, and chat directly with vetted professionals.
                  </p>
                </div>
                <div className="space-y-2.5 text-[12.5px] text-white/80">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>Free job posting &amp; transparent quotes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>Access FUTA Campus Declutter Hub</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
                <button
                  type="button"
                  onClick={() => handleNavigate("role-select")}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#64748B] hover:text-[#0A192F] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <div>
                  <h2 className="text-2xl font-extrabold text-[#0A192F]">Client Sign Up</h2>
                  <p className="text-[13.5px] text-[#64748B] mt-1">
                    Find trusted artisans anywhere in Akure.
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px] font-semibold">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleRegisterClient} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={clientForm.name}
                      onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      required
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number (e.g. 0803...)"
                      value={clientForm.phone}
                      onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        placeholder="Email (optional)"
                        value={clientForm.email}
                        onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                        className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Akure Area (e.g. Alagbaka, FUTA)"
                      value={clientForm.area}
                      onChange={(e) => setClientForm({ ...clientForm, area: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                    />
                  </div>
                  <input
                    type="password"
                    placeholder="Create Password"
                    value={clientForm.password}
                    onChange={(e) => setClientForm({ ...clientForm, password: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full h-11 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-bold text-[14px] cursor-pointer"
                  >
                    {authLoading ? "Creating Account..." : "Create Client Account"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {currentScreen === "signup-artisan" && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
            <div className="grid lg:grid-cols-12 bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden">
              <div className="lg:col-span-5 bg-[#0A192F] text-white p-8 lg:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#16A34A] text-white text-[11px] font-bold uppercase tracking-wider">
                    Artisan Pro
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                    Grow your trade &amp; get booked across Akure.
                  </h2>
                  <p className="text-[13.5px] text-white/75 leading-relaxed">
                    Join 180+ skilled professionals receiving daily job leads, sending quotes, and tracking payouts in one place.
                  </p>
                </div>
                <div className="space-y-2.5 text-[12.5px] text-white/80">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>Verified Pro badge after KYC</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>Built-in Wallet &amp; Quote Tracker</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
                <button
                  type="button"
                  onClick={() => handleNavigate("role-select")}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#64748B] hover:text-[#0A192F] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <div>
                  <h2 className="text-2xl font-extrabold text-[#0A192F]">Artisan Pro Sign Up</h2>
                  <p className="text-[13.5px] text-[#64748B] mt-1">
                    Register your trade and start receiving job requests in Akure.
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px] font-semibold">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleRegisterArtisan} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <input
                      type="text"
                      placeholder="Full Name or Business Name"
                      value={artisanForm.name}
                      onChange={(e) => setArtisanForm({ ...artisanForm, name: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      required
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number (e.g. 0803...)"
                      value={artisanForm.phone}
                      onChange={(e) => setArtisanForm({ ...artisanForm, phone: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <select
                      value={artisanForm.trade}
                      onChange={(e) => setArtisanForm({ ...artisanForm, trade: e.target.value })}
                      className="h-11 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    >
                      <option value="Plumbing">Plumbing</option>
                      <option value="Electrical">Electrical</option>
                      <option value="Generator Repair">Generator Repair</option>
                      <option value="AC & Cooling">AC &amp; Cooling</option>
                      <option value="Carpentry">Carpentry</option>
                      <option value="Painting">Painting</option>
                    </select>
                    <select
                      value={artisanForm.experience}
                      onChange={(e) => setArtisanForm({ ...artisanForm, experience: e.target.value })}
                      className="h-11 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    >
                      <option value="1-2 years">1-2 years</option>
                      <option value="3-5 years">3-5 years</option>
                      <option value="5+ years">5+ years</option>
                    </select>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <input
                      type="text"
                      placeholder="Base Area in Akure (e.g. Oke Aro)"
                      value={artisanForm.area}
                      onChange={(e) => setArtisanForm({ ...artisanForm, area: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                    />
                    <input
                      type="password"
                      placeholder="Create Password"
                      value={artisanForm.password}
                      onChange={(e) => setArtisanForm({ ...artisanForm, password: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full h-11 rounded-xl bg-[#0A192F] hover:bg-[#1E2E48] disabled:opacity-60 text-white font-bold text-[14px] cursor-pointer"
                  >
                    {authLoading ? "Creating Artisan Account..." : "Join as Artisan Pro"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* =====================================================================
          WEBSITE FOOTER
          ===================================================================== */}
      <footer className="bg-[#0A192F] text-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/logo-icon.png"
                alt="Akure HandiConnect"
                className="w-8 h-8 rounded-lg object-contain bg-white p-0.5"
              />
              <span className="text-[16px] font-extrabold">
                Akure <span className="text-[#EA580C]">HandiConnect</span>
              </span>
            </div>
            <p className="text-[12.5px] text-white/70 leading-relaxed max-w-xs">
              Connecting households, students, and businesses in Akure with verified, skilled local artisans.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#EA580C]">
              Quick Links
            </h4>
            <div className="grid grid-cols-2 gap-1.5 text-[13px] text-white/80">
              <button
                type="button"
                onClick={() => handleNavigate("client-dashboard")}
                className="text-left hover:text-white cursor-pointer"
              >
                Client Hub
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("services")}
                className="text-left hover:text-white cursor-pointer"
              >
                All Services
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("futa-declutter")}
                className="text-left hover:text-white cursor-pointer"
              >
                FUTA Declutter
              </button>
              <button
                type="button"
                onClick={() => handleNavigate("artisan-dashboard")}
                className="text-left hover:text-white cursor-pointer"
              >
                Artisan Pro
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#EA580C]">
              Akure Coverage
            </h4>
            <p className="text-[12.5px] text-white/70">
              Alagbaka GRA • Ijapo Estate • FUTA South/North Gate • Oba Ile • Oke Aro • Oda Road
            </p>
            <p className="text-[11px] text-white/45 pt-2">
              © {new Date().getFullYear()} Akure HandiConnect. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
