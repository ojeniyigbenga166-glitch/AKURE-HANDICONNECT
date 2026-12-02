import React, { useState, useEffect } from "react";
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
  Bell,
  MessageSquare,
} from "lucide-react";
import ClientDashboard from "@/components/ClientDashboard";
import ServicesPage from "@/components/ServicesPage";
import ArtisanDetailPage from "@/components/ArtisanDetailPage";
import ArtisanDashboard from "@/components/ArtisanDashboard";
import ArtisanProfileManager from "@/components/ArtisanProfileManager";
import PublicArtisanProfilePage from "@/components/PublicArtisanProfilePage";
import MyQuotesPage from "@/components/MyQuotesPage";
import ArtisanWalletPage from "@/components/ArtisanWalletPage";
import ArtisanKycPage from "@/components/ArtisanKycPage";
import FutaDeclutterHub from "@/components/FutaDeclutterHub";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { api, getUserRoles, tokenStorage, UserSession } from "@/lib/api";
import { useRealtimeMessages } from "@/hooks/useRealtimeMessages";

type ScreenState =
  | "client-dashboard"
  | "services"
  | "artisan-detail"
  | "public-artisan-profile"
  | "futa-declutter"
  | "artisan-dashboard"
  | "artisan-profile"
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
  const [currentUser, setCurrentUser] = useState<UserSession | null>(() => tokenStorage.getUser());
  const [currentScreen, setCurrentScreen] = useState<ScreenState>(() => {
    const user = tokenStorage.getUser();
    const roles = getUserRoles(user);
    const activeRole = user?.active_role || user?.role;
    if (roles.includes("artisan") && (activeRole === "artisan" || !roles.includes("client"))) {
      return "artisan-dashboard";
    }
    if (roles.includes("client")) {
      return "client-dashboard";
    }
    return "welcome";
  });
  const [selectedServiceCategory, setSelectedServiceCategory] = useState<{
    id: string | number;
    name: string;
    slug?: string;
  } | null>(null);
  const [clientDashboardTab, setClientDashboardTab] = useState<
    "home" | "services" | "bookings" | "messages" | "profile"
  >("home");
  const [artisanDashboardTab, setArtisanDashboardTab] = useState<
    "requests" | "messages" | "profile"
  >("requests");
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [selectedArtisanId, setSelectedArtisanId] = useState<string | null>(null);
  const [isArtisanPreviewMode, setIsArtisanPreviewMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isArtisanMenuOpen, setIsArtisanMenuOpen] = useState(false);
  const [showRoleChooserModal, setShowRoleChooserModal] = useState(false);
  const [activateModalRole, setActivateModalRole] = useState<"client" | "artisan" | null>(null);
  const [activateForm, setActivateForm] = useState({
    business_name: "",
    primary_category: "",
    categories: [] as number[],
    district: "",
    bio: "",
    services_offered: "",
    default_area: "",
  });
  const [roleActionLoading, setRoleActionLoading] = useState(false);
  const [roleActionError, setRoleActionError] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpLoading, setOtpLoading] = useState(false);

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetStep, setResetStep] = useState<"request" | "confirm">("request");
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [resetTargetEmail, setResetTargetEmail] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  const [akureDistricts, setAkureDistricts] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [akureCategories, setAkureCategories] = useState<{ id: number; name: string; slug: string }[]>([]);

  const userRoles = getUserRoles(currentUser);
  const hasClientRole = userRoles.includes("client");
  const hasArtisanRole = userRoles.includes("artisan");
  const hasBothRoles = hasClientRole && hasArtisanRole;
  const activeRole: "client" | "artisan" =
    (currentUser?.active_role === "artisan" || currentUser?.role === "artisan") && hasArtisanRole
      ? "artisan"
      : hasClientRole
      ? "client"
      : hasArtisanRole
      ? "artisan"
      : "client";

  const {
    totalUnread,
    clientUnread,
    artisanUnread,
    notification,
    dismissNotification,
    refreshUnreadSummary,
  } = useRealtimeMessages(currentUser);

  const handleOpenNotificationChat = async () => {
    if (!notification) return;
    const { conversationId, recipientRole, kind } = notification;
    dismissNotification();
    if (kind === "job" && hasArtisanRole) {
      if (activeRole !== "artisan") {
        await api.auth.switchRole("artisan").then((r) => {
          if (r.data) setCurrentUser(r.data);
        });
      }
      setArtisanDashboardTab("requests");
      setCurrentScreen("artisan-dashboard");
      return;
    }
    setSelectedConversationId(conversationId);
    if (recipientRole === "artisan" && hasArtisanRole) {
      if (activeRole !== "artisan") {
        await api.auth.switchRole("artisan").then((r) => {
          if (r.data) setCurrentUser(r.data);
        });
      }
      setArtisanDashboardTab("messages");
      setCurrentScreen("artisan-dashboard");
    } else if (hasClientRole) {
      if (activeRole !== "client") {
        await api.auth.switchRole("client").then((r) => {
          if (r.data) setCurrentUser(r.data);
        });
      }
      setClientDashboardTab("messages");
      setCurrentScreen("client-dashboard");
    }
    refreshUnreadSummary();
  };

  useEffect(() => {
    const syncAuth = () => setCurrentUser(tokenStorage.getUser());
    const handleExpired = () => {
      setCurrentUser(null);
      setShowRoleChooserModal(false);
      setCurrentScreen("signin");
    };
    window.addEventListener("akure:logout", syncAuth);
    window.addEventListener("akure:auth_expired", handleExpired);
    if (tokenStorage.getAccessToken()) {
      api.auth.getMe().then((res) => {
        if (res.data) {
          tokenStorage.setUser(res.data);
          setCurrentUser(res.data);
          const dbRoles = getUserRoles(res.data);
          const dbActive = res.data.active_role || res.data.role;
          setCurrentScreen((prev) => {
            if (prev === "client-dashboard" && !dbRoles.includes("client") && dbRoles.includes("artisan")) {
              return "artisan-dashboard";
            }
            if (
              ["artisan-dashboard", "artisan-quotes", "artisan-wallet", "artisan-kyc"].includes(prev) &&
              !dbRoles.includes("artisan") &&
              dbRoles.includes("client")
            ) {
              return "client-dashboard";
            }
            if (prev === "welcome") {
              if (dbRoles.includes("artisan") && (dbActive === "artisan" || !dbRoles.includes("client"))) {
                return "artisan-dashboard";
              }
              if (dbRoles.includes("client")) {
                return "client-dashboard";
              }
            }
            return prev;
          });
        }
      });
    }
    api.catalog.getDistricts().then((res) => {
      if (res.data && Array.isArray(res.data)) {
        setAkureDistricts(res.data);
      }
    });
    api.catalog.getCategories().then((res) => {
      if (res.data && Array.isArray(res.data)) {
        setAkureCategories(res.data);
      }
    });
    return () => {
      window.removeEventListener("akure:logout", syncAuth);
      window.removeEventListener("akure:auth_expired", handleExpired);
    };
  }, []);

  const protectedClientScreens: ScreenState[] = ["client-dashboard", "messages", "profile"];
  const protectedArtisanScreens: ScreenState[] = [
    "artisan-dashboard",
    "artisan-profile",
    "artisan-quotes",
    "artisan-wallet",
    "artisan-kyc",
  ];

  const handleNavigate = (screen: ScreenState, payload?: any) => {
    setIsMobileMenuOpen(false);
    setIsArtisanMenuOpen(false);

    const activeUser = tokenStorage.getUser();
    const roles = getUserRoles(activeUser);
    const hasClient = roles.includes("client");
    const hasArtisan = roles.includes("artisan");
    const userActiveRole = activeUser?.active_role || activeUser?.role;

    if (!activeUser && (protectedClientScreens.includes(screen) || protectedArtisanScreens.includes(screen))) {
      setAuthError("Please sign in or register to access that section.");
      setCurrentScreen("signin");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (activeUser && protectedArtisanScreens.includes(screen) && !hasArtisan) {
      setActivateModalRole("artisan");
      return;
    }

    if (activeUser && screen === "client-dashboard" && !hasClient) {
      setActivateModalRole("client");
      return;
    }

    if (activeUser && (screen === "messages" || screen === "profile")) {
      const inArtisanContext =
        isArtisanScreen || (userActiveRole === "artisan" && hasArtisan) || (!hasClient && hasArtisan);
      if (inArtisanContext && hasArtisan) {
        if (screen === "profile") {
          setCurrentScreen("artisan-profile");
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (payload?.conversationId) setSelectedConversationId(String(payload.conversationId));
        setArtisanDashboardTab("messages");
        setCurrentScreen("artisan-dashboard");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (!hasClient) {
        setActivateModalRole("client");
        return;
      }
    }

    if (payload?.category) {
      setSelectedServiceCategory(payload.category);
    } else if (screen !== "artisan-detail") {
      setSelectedServiceCategory(null);
    }

    if (payload?.conversationId) {
      setSelectedConversationId(String(payload.conversationId));
    }

    if (screen === "public-artisan-profile" && payload?.artisanId) {
      setSelectedArtisanId(String(payload.artisanId));
      setIsArtisanPreviewMode(Boolean(payload.previewMode));
    } else if (screen !== "public-artisan-profile") {
      setIsArtisanPreviewMode(false);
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
    email: "",
    categories: [] as number[],
    experience: "3-5 years",
    area: "",
    password: "",
  });

  const routeAfterLogin = (user: UserSession | null, offerChooserIfDual = true) => {
    setCurrentUser(user);
    setAuthError(null);
    const roles = getUserRoles(user);
    if (roles.includes("client") && roles.includes("artisan")) {
      const preferred = user?.active_role || user?.role;
      setCurrentScreen(preferred === "artisan" ? "artisan-dashboard" : "client-dashboard");
      if (offerChooserIfDual) {
        setShowRoleChooserModal(true);
      }
      return;
    }
    if (roles.includes("artisan")) {
      setArtisanDashboardTab("requests");
      setCurrentScreen("artisan-dashboard");
    } else {
      setClientDashboardTab("home");
      setCurrentScreen("client-dashboard");
    }
  };

  const handleSwitchDashboard = async (targetRole: "client" | "artisan") => {
    setShowRoleChooserModal(false);
    setIsMobileMenuOpen(false);
    setIsArtisanMenuOpen(false);
    const roles = getUserRoles(currentUser);
    if (!roles.includes(targetRole)) {
      setRoleActionError(null);
      setActivateForm((prev) => ({
        ...prev,
        business_name: prev.business_name || currentUser?.full_name || "",
      }));
      setActivateModalRole(targetRole);
      return;
    }
    setRoleActionLoading(true);
    const res = await api.auth.switchRole(targetRole);
    setRoleActionLoading(false);
    if (res.data) {
      setCurrentUser(res.data);
      if (targetRole === "artisan") {
        setArtisanDashboardTab("requests");
        setCurrentScreen("artisan-dashboard");
      } else {
        setClientDashboardTab("home");
        setCurrentScreen("client-dashboard");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleActivateRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activateModalRole) return;
    if (activateModalRole === "artisan" && activateForm.categories.length === 0) {
      setRoleActionError("Please select at least one service category.");
      return;
    }
    setRoleActionLoading(true);
    setRoleActionError(null);

    const payload =
      activateModalRole === "artisan"
        ? {
            role: "artisan" as const,
            business_name: activateForm.business_name.trim() || currentUser?.full_name || "Artisan Pro",
            primary_category: activateForm.categories[0] ?? null,
            categories: activateForm.categories,
            district: activateForm.district ? Number(activateForm.district) : null,
            services_offered: activateForm.services_offered.trim(),
            bio: activateForm.bio.trim(),
          }
        : {
            role: "client" as const,
            default_area: activateForm.default_area.trim(),
          };

    const res = await api.auth.activateRole(payload);
    setRoleActionLoading(false);
    if (res.error || !res.data) {
      setRoleActionError(res.error || "Unable to activate role.");
      return;
    }
    const updatedUser = res.data;
    setCurrentUser(updatedUser);
    const activated = activateModalRole;
    setActivateModalRole(null);
    if (activated === "artisan") {
      setArtisanDashboardTab("profile");
      setCurrentScreen("artisan-dashboard");
    } else {
      setClientDashboardTab("home");
      setCurrentScreen("client-dashboard");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!loginIdentifier.trim() || !loginPassword.trim()) {
      setAuthError("Please enter your email or phone number and password.");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    const res = await api.auth.login(loginIdentifier.trim(), loginPassword.trim());
    setAuthLoading(false);
    if (res.error) {
      const resolvedEmail =
        res.errorData?.email ||
        (loginIdentifier.includes("@") ? loginIdentifier.trim() : "");
      if (res.status === 403 && resolvedEmail) {
        setPendingVerifyEmail(resolvedEmail);
        setOtpInput("");
        setOtpError(null);
      }
      setAuthError(res.error);
    } else {
      routeAfterLogin(tokenStorage.getUser(), true);
    }
  };

  const handleRequestPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetIdentifier.trim()) {
      setResetError("Enter your registered email or phone number.");
      return;
    }
    setResetLoading(true);
    setResetError(null);
    setResetMessage(null);
    const res = await api.auth.requestPasswordReset(resetIdentifier.trim());
    setResetLoading(false);
    if (res.error) {
      setResetError(res.error);
      return;
    }
    const targetEmail =
      res.data?.email ||
      (resetIdentifier.includes("@") ? resetIdentifier.trim() : "");
    setResetTargetEmail(targetEmail);
    setResetMessage(
      res.data?.detail || "If your account exists, a 6-digit reset code was sent to its email."
    );
    setResetStep("confirm");
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailToReset = resetTargetEmail.trim() || (resetIdentifier.includes("@") ? resetIdentifier.trim() : "");
    if (!emailToReset) {
      setResetError("Enter your registered email address.");
      return;
    }
    setResetLoading(true);
    setResetError(null);
    const res = await api.auth.confirmPasswordReset({
      email: emailToReset,
      otp: resetOtp.trim(),
      new_password: resetNewPassword,
    });
    setResetLoading(false);
    if (res.error) {
      setResetError(res.error);
      return;
    }
    setShowForgotModal(false);
    setResetStep("request");
    setResetOtp("");
    setResetNewPassword("");
    setLoginIdentifier(emailToReset);
    setLoginPassword("");
    setAuthError(null);
    setResetMessage(null);
  };

  const handleRegisterClient = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parts = clientForm.name.trim().split(" ");
    const firstName = parts[0] || "Client";
    const lastName = parts.slice(1).join(" ") || "User";
    const email = clientForm.email.trim();

    if (!email || !clientForm.phone.trim() || !clientForm.password.trim()) {
      setAuthError("Please fill in your Gmail/email, phone number, and password.");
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
      default_area: clientForm.area || "",
    });
    setAuthLoading(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      localStorage.setItem(`akure_email_${clientForm.phone.trim()}`, email);
      const loginRes = await api.auth.login(email, clientForm.password);
      if (loginRes.error) {
        if (loginRes.status === 403) {
          setPendingVerifyEmail(email);
          setOtpInput("");
          setOtpError(null);
          return;
        }
        setAuthError(loginRes.error);
        return;
      }
      routeAfterLogin(tokenStorage.getUser(), false);
    }
  };

  const handleRegisterArtisan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parts = artisanForm.name.trim().split(" ");
    const firstName = parts[0] || "Artisan";
    const lastName = parts.slice(1).join(" ") || "Pro";
    const email =
      artisanForm.email.trim() ||
      `${artisanForm.phone.replace(/[^0-9]/g, "") || "pro"}@artisan.akurehandii.ng`;

    if (!artisanForm.email.trim() || !artisanForm.phone.trim() || !artisanForm.password.trim()) {
      setAuthError("Please fill in your Gmail/email, phone number, and password.");
      return;
    }
    if (artisanForm.categories.length === 0) {
      setAuthError("Please select at least one service category.");
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    const selectedDistrict = akureDistricts.find(
      (d) => d.name.toLowerCase() === artisanForm.area.toLowerCase()
    );
    const selectedNames = akureCategories
      .filter((c) => artisanForm.categories.includes(c.id))
      .map((c) => c.name);
    const parsedYears =
      artisanForm.experience === "1-2 years"
        ? 2
        : artisanForm.experience === "3-5 years"
        ? 4
        : 6;
    const res = await api.auth.registerArtisan({
      first_name: firstName,
      last_name: lastName,
      phone_number: artisanForm.phone.trim(),
      email,
      password: artisanForm.password,
      business_name: artisanForm.name.trim(),
      primary_category: artisanForm.categories[0] ?? null,
      categories: artisanForm.categories,
      district: selectedDistrict?.id ?? null,
      years_of_experience: parsedYears,
      bio: `Skilled in ${selectedNames.join(", ") || "Home Services"} with ${artisanForm.experience} in ${
        artisanForm.area || "Akure"
      }.`,
    });
    setAuthLoading(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      localStorage.setItem(`akure_email_${artisanForm.phone.trim()}`, email);
      const loginRes = await api.auth.login(email, artisanForm.password);
      if (loginRes.error) {
        if (loginRes.status === 403) {
          setPendingVerifyEmail(email);
          setOtpInput("");
          setOtpError(null);
          return;
        }
        setAuthError(loginRes.error);
        return;
      }
      routeAfterLogin(tokenStorage.getUser(), false);
    }
  };

  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingVerifyEmail || !otpInput.trim()) return;
    setOtpLoading(true);
    setOtpError(null);
    const res = await api.auth.verifyEmail(pendingVerifyEmail, otpInput.trim());
    setOtpLoading(false);
    if (res.error || !res.data?.user) {
      setOtpError(res.error || "Invalid verification code.");
      return;
    }
    setPendingVerifyEmail(null);
    setOtpInput("");
    routeAfterLogin(res.data.user, false);
  };

  const handleSignOut = () => {
    api.auth.logout();
    setCurrentUser(null);
    setShowRoleChooserModal(false);
    setActivateModalRole(null);
    handleNavigate("welcome");
  };

  const handleGoogleSuccess = () => {
    routeAfterLogin(tokenStorage.getUser(), true);
  };

  const isArtisanScreen = [
    "artisan-dashboard",
    "artisan-profile",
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

          {/* Desktop Navigation Links (Role-Gated) */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleNavigate("welcome")}
              className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
                currentScreen === "welcome"
                  ? "text-[#EA580C] font-bold"
                  : "text-[#475569] hover:text-[#0A192F] font-medium"
              }`}
            >
              Home
            </button>

            {hasClientRole && (
              <button
                type="button"
                onClick={() => handleSwitchDashboard("client")}
                className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  currentScreen === "client-dashboard"
                    ? "text-[#EA580C] font-bold"
                    : "text-[#475569] hover:text-[#0A192F] font-medium"
                }`}
              >
                <span>Client Hub</span>
                {clientUnread > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold leading-none tabular-nums">
                    {clientUnread}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNavigate("services")}
              className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
                currentScreen === "services" || currentScreen === "artisan-detail"
                  ? "text-[#EA580C] font-bold"
                  : "text-[#475569] hover:text-[#0A192F] font-medium"
              }`}
            >
              Services
            </button>

            <button
              type="button"
              onClick={() => handleNavigate("futa-declutter")}
              className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
                currentScreen === "futa-declutter"
                  ? "text-[#EA580C] font-bold"
                  : "text-[#475569] hover:text-[#0A192F] font-medium"
              }`}
            >
              FUTA Declutter
            </button>

            {/* Artisan Pro Menu (Visible whenever Artisan role is active on the account) */}
            {hasArtisanRole && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsArtisanMenuOpen((v) => !v)}
                  className={`px-3.5 py-2 rounded-lg text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isArtisanScreen
                      ? "text-[#0A192F] font-bold bg-[#F1F5F9]"
                      : "text-[#475569] hover:text-[#0A192F] font-medium"
                  }`}
                >
                  <span>Artisan Pro</span>
                  {artisanUnread > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold leading-none tabular-nums">
                      {artisanUnread}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {isArtisanMenuOpen && (
                  <div className="absolute left-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-[#E2E8F0] p-1.5 z-50">
                    <button
                      type="button"
                      onClick={() => handleSwitchDashboard("artisan")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold text-left cursor-pointer ${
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
                      onClick={() => handleNavigate("artisan-profile")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold text-left cursor-pointer ${
                        currentScreen === "artisan-profile"
                          ? "bg-[#FFF7ED] text-[#EA580C]"
                          : "text-[#0A192F] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <User className="w-4 h-4" />
                      <span>My Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate("artisan-quotes")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold text-left cursor-pointer ${
                        currentScreen === "artisan-quotes"
                          ? "bg-[#FFF7ED] text-[#EA580C]"
                          : "text-[#0A192F] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>My Quotes &amp; Bids</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate("artisan-wallet")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold text-left cursor-pointer ${
                        currentScreen === "artisan-wallet"
                          ? "bg-[#FFF7ED] text-[#EA580C]"
                          : "text-[#0A192F] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <Wallet className="w-4 h-4" />
                      <span>Wallet &amp; Payouts</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate("artisan-kyc")}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold text-left cursor-pointer ${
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
            )}
          </nav>

          {/* Desktop Auth & Multi-Role Switcher */}
          <div className="hidden md:flex items-center gap-2.5">
            {currentUser ? (
              <div className="flex items-center gap-2">
                {hasBothRoles ? (
                  <div className="inline-flex items-center p-0.5 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0]">
                    <button
                      type="button"
                      disabled={roleActionLoading}
                      onClick={() => handleSwitchDashboard("client")}
                      className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold transition-all cursor-pointer ${
                        activeRole === "client" && !isArtisanScreen
                          ? "bg-white text-[#EA580C] shadow-xs"
                          : "text-[#64748B] hover:text-[#0A192F]"
                      }`}
                    >
                      Client Hub
                    </button>
                    <button
                      type="button"
                      disabled={roleActionLoading}
                      onClick={() => handleSwitchDashboard("artisan")}
                      className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold transition-all cursor-pointer ${
                        activeRole === "artisan" || isArtisanScreen
                          ? "bg-[#0A192F] text-white shadow-xs"
                          : "text-[#64748B] hover:text-[#0A192F]"
                      }`}
                    >
                      Artisan Pro
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRoleActionError(null);
                      setActivateForm((prev) => ({
                        ...prev,
                        business_name: prev.business_name || currentUser?.full_name || "",
                      }));
                      setActivateModalRole(hasArtisanRole ? "client" : "artisan");
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[#EA580C]/40 bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#EA580C] text-[11.5px] font-bold transition-colors cursor-pointer"
                  >
                    {hasArtisanRole ? "+ Activate Client Role" : "+ Become an Artisan"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleNavigate("messages")}
                  title="Unread Messages"
                  className="relative w-9 h-9 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#FFF7ED] text-[#0A192F] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {totalUnread > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {totalUnread}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleNavigate("profile")}
                  title="Open My Profile"
                  className={`px-3 py-1.5 rounded-full border text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    currentScreen === "artisan-profile"
                      ? "bg-[#FFF7ED] border-[#EA580C]/40 text-[#EA580C]"
                      : "bg-[#F8FAFC] border-[#E2E8F0] text-[#0A192F] hover:border-[#EA580C]/50 hover:text-[#EA580C]"
                  }`}
                >
                  <User className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>
                    {currentUser.full_name || currentUser.first_name || currentUser.phone_number}
                  </span>
                </button>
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
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  handleNavigate("role-select");
                }}
                className="px-4 py-2 rounded-lg text-[13px] font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] transition-colors cursor-pointer"
              >
                Get Started
              </button>
            )}
          </div>

          {/* Mobile Notification Bell + Hamburger Button */}
          <div className="md:hidden flex items-center gap-1.5">
            {currentUser && (
              <button
                type="button"
                onClick={() => handleNavigate("messages")}
                className="relative p-2 rounded-xl text-[#0A192F] hover:bg-[#F8FAFC] cursor-pointer"
                aria-label="Unread Messages"
              >
                <Bell className="w-5 h-5" />
                {totalUnread > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#EA580C] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums">
                    {totalUnread}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              className="p-2 rounded-xl text-[#0A192F] hover:bg-[#F8FAFC] cursor-pointer"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu (Role-Gated + Switcher) */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 space-y-2">
            {currentUser && (
              <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-[#F1F5F9]">
                {hasBothRoles ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSwitchDashboard("client")}
                      className={`flex-1 py-2 rounded-xl text-[12px] font-bold cursor-pointer ${
                        activeRole === "client" && !isArtisanScreen
                          ? "bg-[#EA580C] text-white"
                          : "bg-[#F1F5F9] text-[#0A192F]"
                      }`}
                    >
                      Client Hub
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchDashboard("artisan")}
                      className={`flex-1 py-2 rounded-xl text-[12px] font-bold cursor-pointer ${
                        activeRole === "artisan" || isArtisanScreen
                          ? "bg-[#0A192F] text-white"
                          : "bg-[#F1F5F9] text-[#0A192F]"
                      }`}
                    >
                      Artisan Pro
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setRoleActionError(null);
                      setActivateModalRole(hasArtisanRole ? "client" : "artisan");
                    }}
                    className="w-full py-2 rounded-xl border border-[#EA580C]/40 bg-[#FFF7ED] text-[#EA580C] text-[12px] font-bold cursor-pointer"
                  >
                    {hasArtisanRole ? "+ Activate Client Role on This Account" : "+ Activate Artisan Role on This Account"}
                  </button>
                )}
              </div>
            )}

            {[
              { id: "welcome" as ScreenState, label: "Home" },
              ...(hasClientRole
                ? [{ id: "client-dashboard" as ScreenState, label: "Client Hub" }]
                : []),
              { id: "services" as ScreenState, label: "Browse Services" },
              { id: "futa-declutter" as ScreenState, label: "FUTA Declutter Hub" },
              ...(hasArtisanRole
                ? [
                    { id: "artisan-dashboard" as ScreenState, label: "Artisan Dashboard" },
                    { id: "artisan-profile" as ScreenState, label: "My Profile" },
                    { id: "artisan-quotes" as ScreenState, label: "My Quotes & Bids" },
                    { id: "artisan-wallet" as ScreenState, label: "Artisan Wallet" },
                    { id: "artisan-kyc" as ScreenState, label: "KYC Verification" },
                  ]
                : []),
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
            {!currentUser && (
              <div className="pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => handleNavigate("role-select")}
                  className="w-full py-2.5 rounded-lg bg-[#EA580C] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Get Started
                </button>
              </div>
            )}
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
                  initialConversationId={selectedConversationId}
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

              {currentScreen === "public-artisan-profile" && selectedArtisanId && (
                <PublicArtisanProfilePage
                  artisanId={selectedArtisanId}
                  previewMode={isArtisanPreviewMode}
                  onBack={() =>
                    handleNavigate(isArtisanPreviewMode ? "artisan-profile" : "artisan-detail")
                  }
                  onNavigate={(screen, payload) =>
                    handleNavigate(screen as ScreenState, payload)
                  }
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
                  initialTab={artisanDashboardTab}
                  initialConversationId={selectedConversationId}
                  onNavigate={(screen, payload) =>
                    handleNavigate(screen as ScreenState, payload)
                  }
                />
              )}

              {currentScreen === "artisan-profile" && (
                <ArtisanProfileManager
                  onBack={() => handleNavigate("artisan-dashboard")}
                  onNavigate={(screen, payload) =>
                    handleNavigate(screen as ScreenState, payload)
                  }
                  onUserUpdated={(updatedUser) => setCurrentUser(updatedUser)}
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
          <div className="w-full">
            {/* 1. Open-Canvas Asymmetric Hero */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
              <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#EA580C]">
                    Akure Metro · Ondo State
                  </p>

                  <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold text-[#0A192F] leading-[1.06] tracking-[-0.025em]">
                    Verified artisans for Akure homes, offices, and hostels.
                  </h1>

                  <p className="text-[16px] sm:text-[17px] text-[#475569] leading-[1.6] max-w-xl">
                    Hire NIN-checked electricians, plumbers, generator mechanics, and AC technicians across Alagbaka, Ijapo, FUTA, and Oba Ile—with transparent quotes before work starts.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    {currentUser ? (
                      <>
                        {hasClientRole && (
                          <button
                            type="button"
                            onClick={() => handleSwitchDashboard("client")}
                            className="px-6 py-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-[14.5px] inline-flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <span>Open Client Dashboard</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                        {hasArtisanRole && (
                          <button
                            type="button"
                            onClick={() => handleSwitchDashboard("artisan")}
                            className="px-6 py-3.5 rounded-lg bg-[#0A192F] hover:bg-[#1E2E48] text-white font-semibold text-[14.5px] inline-flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <span>Open Artisan Dashboard</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRole("client");
                            handleNavigate("signup-client");
                          }}
                          className="px-6 py-3.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-[14.5px] inline-flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <span>Register as a Client</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRole("artisan");
                            handleNavigate("signup-artisan");
                          }}
                          className="px-6 py-3.5 rounded-lg bg-[#0A192F] hover:bg-[#1E2E48] text-white font-semibold text-[14.5px] inline-flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <span>Register as an Artisan</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleNavigate("services")}
                      className="px-3 py-3.5 text-[#0A192F] hover:text-[#EA580C] font-semibold text-[14px] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>Browse services</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="pt-6 border-t border-[#E2E8F0] flex flex-wrap gap-x-10 gap-y-3 tabular-nums">
                    <div>
                      <span className="text-[20px] font-extrabold text-[#0A192F]">180+</span>
                      <span className="text-[12.5px] text-[#64748B] ml-2">NIN-verified pros</span>
                    </div>
                    <div>
                      <span className="text-[20px] font-extrabold text-[#EA580C]">15 min</span>
                      <span className="text-[12.5px] text-[#64748B] ml-2">avg. quote response</span>
                    </div>
                    <div>
                      <span className="text-[20px] font-extrabold text-[#0A192F]">8 districts</span>
                      <span className="text-[12.5px] text-[#64748B] ml-2">covered in Akure</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <figure className="space-y-3">
                    <div className="rounded-xl overflow-hidden bg-[#0A192F] aspect-[4/3] border border-[#E2E8F0]">
                      <img
                        src="/images/artisan-hero.jpg"
                        alt="Samuel Adekunle, verified electrician in Alagbaka, Akure"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <figcaption className="flex items-center justify-between text-[12.5px] text-[#475569] px-0.5">
                      <span>
                        <strong className="text-[#0A192F] font-semibold">Samuel Adekunle</strong> · Master Electrician, Alagbaka GRA
                      </span>
                      <span className="font-semibold text-[#16A34A] tabular-nums">4.9 ★ (42)</span>
                    </figcaption>
                  </figure>
                </div>
              </div>
            </section>

            {/* 2. Editorial Capabilities Split (Replaces 3-box template grid) */}
            <section className="bg-white border-y border-[#E2E8F0]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 lg:gap-16">
                <div className="lg:col-span-5 space-y-3">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#EA580C]">
                    What We Do
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A192F] leading-[1.15] tracking-tight">
                    One local network for skilled repairs and campus handoffs.
                  </h2>
                  <p className="text-[14.5px] text-[#64748B] leading-relaxed">
                    No unvetted roadside referrals or surprise pricing. Every request goes directly to verified craftspeople operating in your Akure district.
                  </p>
                </div>

                <div className="lg:col-span-7 divide-y divide-[#E2E8F0]">
                  <div className="pb-6 flex items-start justify-between gap-6">
                    <div>
                      <h3 className="text-[16px] font-bold text-[#0A192F]">Home &amp; Office Trades</h3>
                      <p className="text-[14px] text-[#64748B] mt-1 leading-relaxed">
                        Electrical &amp; solar wiring, plumbing leaks, generator servicing (Elepaq, Sumec, Honda), split AC gas refills, carpentry, and painting.
                      </p>
                    </div>
                    <span className="text-[12px] font-semibold text-[#64748B] shrink-0 tabular-nums">01</span>
                  </div>

                  <div className="py-6 flex items-start justify-between gap-6">
                    <div>
                      <h3 className="text-[16px] font-bold text-[#0A192F]">NIN &amp; Trade Verification</h3>
                      <p className="text-[14px] text-[#64748B] mt-1 leading-relaxed">
                        Artisans submit government ID, NIN, and trade proof before they can bid on jobs or display the Verified Pro badge.
                      </p>
                    </div>
                    <span className="text-[12px] font-semibold text-[#64748B] shrink-0 tabular-nums">02</span>
                  </div>

                  <div className="py-6 flex items-start justify-between gap-6">
                    <div>
                      <h3 className="text-[16px] font-bold text-[#0A192F]">FUTA Campus Declutter Escrow</h3>
                      <p className="text-[14px] text-[#64748B] mt-1 leading-relaxed">
                        Buy and sell used fridges, generators, gas cookers, and study desks around South Gate &amp; North Gate with technician inspection and Keke haulage.
                      </p>
                    </div>
                    <span className="text-[12px] font-semibold text-[#64748B] shrink-0 tabular-nums">03</span>
                  </div>

                  <div className="pt-6 flex items-start justify-between gap-6">
                    <div>
                      <h3 className="text-[16px] font-bold text-[#0A192F]">Upfront Quotes &amp; Direct Chat</h3>
                      <p className="text-[14px] text-[#64748B] mt-1 leading-relaxed">
                        Compare artisan prices and arrival ETAs side-by-side, accept the best bid, and coordinate directly.
                      </p>
                    </div>
                    <span className="text-[12px] font-semibold text-[#64748B] shrink-0 tabular-nums">04</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. How It Works — Architectural Timeline */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#EA580C]">
                    How It Works
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A192F] tracking-tight mt-1">
                    Three steps from breakdown to fixed.
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate("services")}
                  className="text-[13.5px] font-semibold text-[#EA580C] hover:underline inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                >
                  <span>View all service categories</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="border-t-2 border-[#EA580C] pt-5 space-y-2">
                  <span className="text-[12px] font-bold text-[#EA580C] tabular-nums">STEP 01</span>
                  <h3 className="text-[17px] font-bold text-[#0A192F]">Describe the job &amp; district</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Pick your Akure neighborhood—Alagbaka, Ijapo, FUTA, Oba Ile, or Oke Aro—and share your budget range.
                  </p>
                </div>

                <div className="border-t-2 border-[#0A192F] pt-5 space-y-2">
                  <span className="text-[12px] font-bold text-[#0A192F] tabular-nums">STEP 02</span>
                  <h3 className="text-[17px] font-bold text-[#0A192F]">Review quotes from verified pros</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Nearby artisans send their price, arrival ETA, and pitch. Check ratings before you accept.
                  </p>
                </div>

                <div className="border-t-2 border-[#16A34A] pt-5 space-y-2">
                  <span className="text-[12px] font-bold text-[#16A34A] tabular-nums">STEP 03</span>
                  <h3 className="text-[17px] font-bold text-[#0A192F]">Get the work done</h3>
                  <p className="text-[13.5px] text-[#64748B] leading-relaxed">
                    Message your chosen pro directly, track progress from your dashboard, and leave a verified rating.
                  </p>
                </div>
              </div>
            </section>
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
                    Sign in to access your Client Hub, Artisan Pro Dashboard, or both.
                  </p>
                </div>

                <GoogleAuthButton
                  role="client"
                  label="Sign in with Google"
                  onSuccess={handleGoogleSuccess}
                  onError={(msg) => setAuthError(msg)}
                />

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
                    <div className="flex justify-end mt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setResetIdentifier(loginIdentifier);
                          setResetTargetEmail(loginIdentifier.includes("@") ? loginIdentifier.trim() : "");
                          setResetStep("request");
                          setResetError(null);
                          setResetMessage(null);
                          setShowForgotModal(true);
                        }}
                        className="text-[12px] font-bold text-[#EA580C] hover:underline cursor-pointer"
                      >
                        Forgot password?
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

              <p className="text-center text-[13px] text-[#64748B] pt-2">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    handleNavigate("signin");
                  }}
                  className="font-bold text-[#EA580C] hover:underline cursor-pointer"
                >
                  Sign In
                </button>
              </p>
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

                <GoogleAuthButton
                  role="client"
                  activate={true}
                  label="Sign up with Google"
                  onSuccess={handleGoogleSuccess}
                  onError={(msg) => setAuthError(msg)}
                />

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
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      placeholder="Gmail / Email Address"
                      value={clientForm.email}
                      onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <select
                      value={clientForm.area}
                      onChange={(e) => setClientForm({ ...clientForm, area: e.target.value })}
                      className="w-full h-11 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] text-[#0A192F] outline-none focus:border-[#EA580C]"
                    >
                      <option value="">Select Area in Akure</option>
                      {akureDistricts.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="password"
                      placeholder="Create Password"
                      value={clientForm.password}
                      onChange={(e) => setClientForm({ ...clientForm, password: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full h-11 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-bold text-[14px] cursor-pointer"
                  >
                    {authLoading ? "Creating Account..." : "Create Client Account"}
                  </button>
                </form>

                <p className="text-center text-[13px] text-[#64748B]">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      handleNavigate("signin");
                    }}
                    className="font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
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

                <GoogleAuthButton
                  role="artisan"
                  activate={true}
                  label="Sign up with Google"
                  onSuccess={handleGoogleSuccess}
                  onError={(msg) => setAuthError(msg)}
                />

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
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      placeholder="Gmail / Email Address"
                      value={artisanForm.email}
                      onChange={(e) => setArtisanForm({ ...artisanForm, email: e.target.value })}
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#0A192F] block mb-1.5">
                      Service Categories (select one or more)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {akureCategories.map((cat) => {
                        const checked = artisanForm.categories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() =>
                              setArtisanForm((prev) => ({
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
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <select
                      value={artisanForm.experience}
                      onChange={(e) => setArtisanForm({ ...artisanForm, experience: e.target.value })}
                      className="h-11 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                    >
                      <option value="1-2 years">1-2 years</option>
                      <option value="3-5 years">3-5 years</option>
                      <option value="5+ years">5+ years</option>
                    </select>
                    <select
                      value={artisanForm.area}
                      onChange={(e) => setArtisanForm({ ...artisanForm, area: e.target.value })}
                      className="w-full h-11 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] text-[#0A192F] outline-none focus:border-[#EA580C]"
                    >
                      <option value="">Select Base Area in Akure</option>
                      {akureDistricts.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="password"
                    placeholder="Create Password"
                    value={artisanForm.password}
                    onChange={(e) => setArtisanForm({ ...artisanForm, password: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full h-11 rounded-xl bg-[#0A192F] hover:bg-[#1E2E48] disabled:opacity-60 text-white font-bold text-[14px] cursor-pointer"
                  >
                    {authLoading ? "Creating Artisan Account..." : "Join as Artisan Pro"}
                  </button>
                </form>

                <p className="text-center text-[13px] text-[#64748B]">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      handleNavigate("signin");
                    }}
                    className="font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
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
              {(!currentUser || hasClientRole) && (
                <button
                  type="button"
                  onClick={() => (currentUser ? handleSwitchDashboard("client") : handleNavigate("client-dashboard"))}
                  className="text-left hover:text-white cursor-pointer"
                >
                  Client Hub
                </button>
              )}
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
              {(!currentUser || hasArtisanRole) && (
                <button
                  type="button"
                  onClick={() => (currentUser ? handleSwitchDashboard("artisan") : handleNavigate("artisan-dashboard"))}
                  className="text-left hover:text-white cursor-pointer"
                >
                  Artisan Pro Hub
                </button>
              )}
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

      {/* =====================================================================
          DUAL-ROLE LOGIN CHOOSER MODAL
          ===================================================================== */}
      {showRoleChooserModal && hasBothRoles && (
        <div className="fixed inset-0 bg-[#0A192F]/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#E2E8F0] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#EA580C] text-[10.5px] font-bold uppercase tracking-wider">
                  Multi-Role Account
                </span>
                <h3 className="text-[20px] font-extrabold text-[#0A192F] mt-1">
                  Choose Which Dashboard to Enter
                </h3>
                <p className="text-[13px] text-[#64748B] mt-0.5">
                  Your account has both Client and Artisan roles enabled. You can also switch anytime from the top menu without logging out.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRoleChooserModal(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                disabled={roleActionLoading}
                onClick={() => handleSwitchDashboard("client")}
                className={`p-4 rounded-2xl border-2 text-left space-y-2 transition-all cursor-pointer ${
                  activeRole === "client"
                    ? "border-[#EA580C] bg-[#FFF7ED]"
                    : "border-[#E2E8F0] hover:border-[#EA580C]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <HomeIcon className="w-5 h-5 text-[#EA580C]" />
                  {activeRole === "client" && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EA580C] text-white">
                      Last Used
                    </span>
                  )}
                </div>
                <div className="text-[15px] font-extrabold text-[#0A192F]">Client Dashboard</div>
                <p className="text-[12px] text-[#64748B]">
                  Browse artisans, post requests, manage bookings, and review pros.
                </p>
              </button>

              <button
                type="button"
                disabled={roleActionLoading}
                onClick={() => handleSwitchDashboard("artisan")}
                className={`p-4 rounded-2xl border-2 text-left space-y-2 transition-all cursor-pointer ${
                  activeRole === "artisan"
                    ? "border-[#0A192F] bg-[#F1F5F9]"
                    : "border-[#E2E8F0] hover:border-[#0A192F]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Briefcase className="w-5 h-5 text-[#0A192F]" />
                  {activeRole === "artisan" && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0A192F] text-white">
                      Last Used
                    </span>
                  )}
                </div>
                <div className="text-[15px] font-extrabold text-[#0A192F]">Artisan Pro</div>
                <p className="text-[12px] text-[#64748B]">
                  Manage services, buyer requests, custom offers, ongoing jobs, and payouts.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ACTIVATE ADDITIONAL ROLE MODAL (Same Account, No Duplicate)
          ===================================================================== */}
      {activateModalRole && (
        <div className="fixed inset-0 bg-[#0A192F]/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#EA580C] text-[10.5px] font-bold uppercase tracking-wider">
                  One Account • Multiple Roles
                </span>
                <h3 className="text-[18px] font-extrabold text-[#0A192F] mt-1">
                  {activateModalRole === "artisan"
                    ? "Activate Artisan Pro Role"
                    : "Activate Client Role"}
                </h3>
                <p className="text-[12.5px] text-[#64748B] mt-0.5">
                  {activateModalRole === "artisan"
                    ? `Enable artisan selling & services on ${currentUser?.email} without creating a second account.`
                    : `Enable booking & hiring Akure artisans on ${currentUser?.email} without creating a second account.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivateModalRole(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {roleActionError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px] font-semibold">
                {roleActionError}
              </div>
            )}

            <form onSubmit={handleActivateRoleSubmit} className="space-y-3">
              {activateModalRole === "artisan" ? (
                <>
                  <div>
                    <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                      Business / Trade Name
                    </label>
                    <input
                      type="text"
                      value={activateForm.business_name}
                      onChange={(e) => setActivateForm({ ...activateForm, business_name: e.target.value })}
                      placeholder="e.g. CoolAir AC Services Akure"
                      className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                      Service Categories (select one or more)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {akureCategories.map((c) => {
                        const selected = activateForm.categories.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              setActivateForm((prev) => ({
                                ...prev,
                                categories: selected
                                  ? prev.categories.filter((id) => id !== c.id)
                                  : [...prev.categories, c.id],
                              }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold border cursor-pointer ${
                              selected
                                ? "bg-[#0A192F] border-[#0A192F] text-white"
                                : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]"
                            }`}
                          >
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                      Base District
                    </label>
                    <select
                      value={activateForm.district}
                      onChange={(e) => setActivateForm({ ...activateForm, district: e.target.value })}
                      className="w-full h-10 px-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                    >
                      <option value="">Select District</option>
                      {akureDistricts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                      Services Offered
                    </label>
                    <input
                      type="text"
                      value={activateForm.services_offered}
                      onChange={(e) => setActivateForm({ ...activateForm, services_offered: e.target.value })}
                      placeholder="e.g. Split AC Servicing, Gas Refill, Installation"
                      className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-[11.5px] font-bold text-[#0A192F] mb-1">
                    Default Akure Area (Optional)
                  </label>
                  <select
                    value={activateForm.default_area}
                    onChange={(e) => setActivateForm({ ...activateForm, default_area: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[12.5px] outline-none focus:border-[#EA580C]"
                  >
                    <option value="">Select Default Area</option>
                    {akureDistricts.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActivateModalRole(null)}
                  className="flex-1 h-10 rounded-xl border border-[#E2E8F0] text-[#475569] text-[13px] font-bold cursor-pointer hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={roleActionLoading}
                  className="flex-1 h-10 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer shadow-xs"
                >
                  {roleActionLoading
                    ? "Activating..."
                    : activateModalRole === "artisan"
                    ? "Activate Artisan Role"
                    : "Activate Client Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          6-DIGIT EMAIL OTP VERIFICATION MODAL (Standard Signup)
          ===================================================================== */}
      {pendingVerifyEmail && (
        <div className="fixed inset-0 bg-[#0A192F]/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#EA580C] text-[10.5px] font-bold uppercase tracking-wider">
                  Verify Email
                </span>
                <h3 className="text-[18px] font-extrabold text-[#0A192F] mt-1">
                  Enter 6-Digit Verification Code
                </h3>
                <p className="text-[12.5px] text-[#64748B] mt-0.5">
                  We sent a verification code to <strong>{pendingVerifyEmail}</strong>. Enter it below to unlock your dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingVerifyEmail(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {otpError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px] font-semibold">
                {otpError}
              </div>
            )}

            <form onSubmit={handleVerifyEmailOtp} className="space-y-3">
              <input
                type="text"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="w-full h-11 px-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center text-[18px] font-extrabold tracking-[0.25em] outline-none focus:border-[#EA580C] tabular-nums"
                required
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await api.auth.resendVerification(pendingVerifyEmail);
                    setOtpError(res.error || res.data?.detail || "New code requested.");
                  }}
                  className="px-4 h-10 rounded-xl border border-[#E2E8F0] text-[#475569] text-[12.5px] font-bold hover:bg-gray-50 cursor-pointer"
                >
                  Resend Code
                </button>
                <button
                  type="submit"
                  disabled={otpLoading}
                  className="flex-1 h-10 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer shadow-xs"
                >
                  {otpLoading ? "Verifying..." : "Verify & Continue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          PASSWORD RESET MODAL (Request OTP -> Confirm New Password)
          ===================================================================== */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-[#0A192F]/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#EA580C] text-[10.5px] font-bold uppercase tracking-wider">
                  Account Recovery
                </span>
                <h3 className="text-[18px] font-extrabold text-[#0A192F] mt-1">
                  {resetStep === "request" ? "Reset Your Password" : "Enter Reset Code & New Password"}
                </h3>
                <p className="text-[12.5px] text-[#64748B] mt-0.5">
                  {resetStep === "request"
                    ? "Enter your email or registered phone number to receive a 6-digit password reset code."
                    : "Enter the 6-digit code sent to your email and choose a new password."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px] font-semibold">
                {resetError}
              </div>
            )}
            {resetMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12px] font-semibold">
                {resetMessage}
              </div>
            )}

            {resetStep === "request" ? (
              <form onSubmit={handleRequestPasswordReset} className="space-y-3">
                <input
                  type="text"
                  value={resetIdentifier}
                  onChange={(e) => setResetIdentifier(e.target.value)}
                  placeholder="Registered email or phone (e.g. 0803...)"
                  className="w-full h-11 px-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13.5px] outline-none focus:border-[#EA580C]"
                  required
                />
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full h-10 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer shadow-xs"
                >
                  {resetLoading ? "Sending Code..." : "Send 6-Digit Reset Code"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmPasswordReset} className="space-y-3">
                <input
                  type="email"
                  value={resetTargetEmail}
                  onChange={(e) => setResetTargetEmail(e.target.value)}
                  placeholder="Account email address"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  required
                />
                <input
                  type="text"
                  maxLength={6}
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                  placeholder="6-digit reset OTP"
                  className="w-full h-11 px-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center text-[18px] font-extrabold tracking-[0.25em] outline-none focus:border-[#EA580C] tabular-nums"
                  required
                />
                <input
                  type="password"
                  minLength={6}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="New password (min 6 characters)"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] outline-none focus:border-[#EA580C]"
                  required
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setResetStep("request")}
                    className="px-4 h-10 rounded-xl border border-[#E2E8F0] text-[#475569] text-[12.5px] font-bold hover:bg-gray-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="flex-1 h-10 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer shadow-xs"
                  >
                    {resetLoading ? "Resetting..." : "Confirm New Password"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          REAL-TIME INCOMING MESSAGE NOTIFICATION TOAST (All Dashboards + Mobile)
          ===================================================================== */}
      {notification && (
        <div className="fixed bottom-16 md:bottom-5 left-4 right-4 sm:left-auto sm:right-5 sm:w-96 bg-[#0A192F] text-white rounded-2xl p-4 shadow-2xl border border-white/15 z-50 flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-white truncate">
                  {notification.senderName}
                </p>
                <p className="text-[11px] text-white/65">
                  {notification.kind === "job"
                    ? "Category Job Match"
                    : notification.recipientRole === "artisan"
                    ? "Artisan Inbox"
                    : "Client Messages"}{" "}
                  · {notification.time}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissNotification}
              className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-white/70 cursor-pointer shrink-0"
              aria-label="Dismiss Notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[12.5px] text-white/90 line-clamp-2 leading-snug">
            {notification.text}
          </p>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={dismissNotification}
              className="px-3 py-1.5 rounded-lg text-[11.5px] font-semibold text-white/75 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={handleOpenNotificationChat}
              className="px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11.5px] font-bold cursor-pointer"
            >
              {notification.kind === "job" ? "View Job" : "Open Chat"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
