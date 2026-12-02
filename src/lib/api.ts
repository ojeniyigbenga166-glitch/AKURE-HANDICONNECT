/**
 * AkureHandii Connect - Centralized API Client & JWT Token Manager
 * 
 * Features:
 * - Automatic Base URL resolution from NEXT_PUBLIC_API_BASE_URL
 * - Bearer Token injection for authenticated requests
 * - Silent Auto-Refresh on HTTP 401 (Access Token Expired)
 * - Safe handling of FormData (multipart uploads) vs JSON
 * - Type-safe endpoints for Auth, Artisans, Jobs, Quotes, and KYC
 */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

// =============================================================================
// 1. TOKEN & SESSION STORAGE HELPERS
// =============================================================================

const ACCESS_TOKEN_KEY = "akure_access_token";
const REFRESH_TOKEN_KEY = "akure_refresh_token";
const USER_KEY = "akure_user_profile";

export interface ArtisanPortfolioItem {
  id: number;
  title: string;
  caption: string;
  image_url: string;
  created_at: string;
}

export interface ArtisanProfileSession {
  business_name?: string;
  primary_category?: number | null;
  primary_category_name?: string;
  categories?: number[];
  category_names?: string[];
  district?: number | null;
  district_name?: string;
  coverage_districts?: number[];
  coverage_district_names?: string[];
  bio?: string;
  services_offered?: string;
  working_hours?: string;
  years_of_experience?: number;
  starting_price?: number;
  is_available?: boolean;
  rating?: number;
  reviews_count?: number;
  avatar_url?: string;
  portfolio_items?: ArtisanPortfolioItem[];
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface ClientProfileSession {
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface UserSession {
  id: string | number;
  phone_number: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  role: "client" | "artisan" | "admin";
  active_role?: "client" | "artisan" | "admin";
  roles?: ("client" | "artisan")[];
  is_client?: boolean;
  is_artisan?: boolean;
  email?: string;
  is_verified?: boolean;
  date_joined?: string;
  artisan_profile?: ArtisanProfileSession;
  client_profile?: ClientProfileSession;
  [key: string]: any;
}

export function getUserRoles(user: UserSession | null | undefined): ("client" | "artisan")[] {
  if (!user) return [];
  if (Array.isArray(user.roles) && user.roles.length > 0) {
    return user.roles.filter((r): r is "client" | "artisan" => r === "client" || r === "artisan");
  }
  const derived: ("client" | "artisan")[] = [];
  if (user.is_client || user.client_profile || user.role === "client") derived.push("client");
  if (user.is_artisan || user.artisan_profile || user.role === "artisan") derived.push("artisan");
  return derived;
}

export const tokenStorage = {
  getAccessToken: (): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  },

  getRefreshToken: (): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },

  setTokens: (accessToken: string, refreshToken?: string) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  },

  getUser: (): UserSession | null => {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setUser: (user: UserSession) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clearSession: () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

// =============================================================================
// 2. CORE REQUEST WRAPPER WITH AUTO-REFRESH ON 401
// =============================================================================

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

let isRefreshing = false;
let refreshSubscribers: ((newToken: string | null) => void)[] = [];

function subscribeTokenRefresh(cb: (newToken: string | null) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(newToken: string | null) {
  refreshSubscribers.forEach((cb) => cb(newToken));
  refreshSubscribers = [];
}

/**
 * Attempts to obtain a new access token using the stored refresh token.
 */
async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    tokenStorage.clearSession();
    return null;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!res.ok) {
      // Refresh token has also expired or been revoked
      tokenStorage.clearSession();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("akure:auth_expired"));
      }
      return null;
    }

    const data = await res.json();
    const newAccessToken = data.access;
    tokenStorage.setTokens(newAccessToken, data.refresh); // Some backends also rotate the refresh token
    return newAccessToken;
  } catch (err: any) {
    console.warn("[API] Token refresh network error:", err?.message || err);
    tokenStorage.clearSession();
    return null;
  }
}

/**
 * Primary fetch wrapper that handles headers, base URL, JSON parsing, and 401 retries.
 */
export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<{ data: T | null; error: string | null; errorData?: any; status: number }> {
  const { requiresAuth = true, headers: customHeaders = {}, ...restOptions } = options;

  // Build clean URL
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  // Assemble headers
  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string>),
  };

  // Only set application/json if not sending FormData
  if (!(restOptions.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  // Attach Bearer token if required; skip network request if auth is required but no token exists
  if (requiresAuth) {
    const accessToken = tokenStorage.getAccessToken();
    if (accessToken) {
      headers["Authorization"] = `Bearer ${accessToken}`;
    } else {
      return {
        data: null,
        error: "Authentication required.",
        status: 401,
      };
    }
  }

  try {
    let response = await fetch(url, { ...restOptions, headers });

    // Handle Token Expiry: HTTP 401 Unauthorized
    if (response.status === 401 && requiresAuth) {
      const refreshToken = tokenStorage.getRefreshToken();

      if (refreshToken) {
        if (!isRefreshing) {
          isRefreshing = true;
          const newToken = await refreshAccessToken();
          isRefreshing = false;
          onRefreshed(newToken);
        }

        // Wait for token refresh to resolve if another call is currently executing it
        const retryPromise = new Promise<string | null>((resolve) => {
          subscribeTokenRefresh((newToken) => resolve(newToken));
        });

        const updatedToken = isRefreshing
          ? await retryPromise
          : tokenStorage.getAccessToken();

        if (updatedToken) {
          headers["Authorization"] = `Bearer ${updatedToken}`;
          response = await fetch(url, { ...restOptions, headers });
        }
      }
    }

    // Process Response
    const status = response.status;

    // Handle 204 No Content
    if (status === 204) {
      return { data: null, error: null, status };
    }

    const json = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMessage =
        json?.detail ||
        json?.message ||
        (json && typeof json === "object"
          ? Object.entries(json)
              .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(" ") : val}`)
              .join(", ")
          : "An unexpected server error occurred.");

      return { data: null, error: errorMessage, errorData: json, status };
    }

    return { data: json as T, error: null, status };
  } catch (err: any) {
    console.warn(`[API Network Error] ${cleanEndpoint}:`, err?.message || err);
    return {
      data: null,
      error: "Unable to connect to the server. Please check your internet or local Django backend.",
      status: 0,
    };
  }
}

// =============================================================================
// 3. TYPED API MODULES & ENDPOINTS
// =============================================================================

export const api = {
  // ---------------------------------------------------------------------------
  // Authentication & Session
  // ---------------------------------------------------------------------------
  auth: {
    login: async (identifier: string, password: string) => {
      const email = identifier.trim();

      const res = await apiFetch<{
        access: string;
        refresh: string;
        user?: UserSession;
      }>("/auth/token/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify({ email, password }),
      });

      if (res.data) {
        tokenStorage.setTokens(res.data.access, res.data.refresh);
        // If user object is not embedded in login response, fetch profile
        if (!res.data.user) {
          const profileRes = await api.auth.getMe();
          if (profileRes.data) {
            tokenStorage.setUser(profileRes.data);
          }
        } else {
          tokenStorage.setUser(res.data.user);
        }
      }
      return res;
    },

    registerClient: async (data: {
      email: string;
      phone_number: string;
      first_name: string;
      last_name: string;
      password: string;
      default_area?: string;
    }) => {
      return apiFetch("/auth/register/client/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify(data),
      });
    },

    registerArtisan: async (data: {
      email: string;
      phone_number: string;
      first_name: string;
      last_name: string;
      password: string;
      business_name?: string;
      primary_category?: number | null;
      categories?: number[];
      district?: number | null;
      years_of_experience?: number;
      bio?: string;
    }) => {
      return apiFetch("/auth/register/artisan/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify(data),
      });
    },

    logout: () => {
      tokenStorage.clearSession();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("akure:logout"));
      }
    },

    googleLogin: async (
      idToken: string,
      role: "client" | "artisan" = "client",
      activate: boolean = false
    ) => {
      const res = await apiFetch<{
        access: string;
        refresh: string;
        user: UserSession;
      }>("/auth/google/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify({ id_token: idToken, role, activate }),
      });

      if (res.data?.access) {
        tokenStorage.setTokens(res.data.access, res.data.refresh);
        if (res.data.user) {
          tokenStorage.setUser(res.data.user);
        }
      }
      return res;
    },

    verifyEmail: async (email: string, otp: string) => {
      const res = await apiFetch<{
        access: string;
        refresh: string;
        user: UserSession;
        email_verified: boolean;
      }>("/auth/verify-email/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify({ email, otp }),
      });
      if (res.data?.access) {
        tokenStorage.setTokens(res.data.access, res.data.refresh);
        if (res.data.user) {
          tokenStorage.setUser(res.data.user);
        }
      }
      return res;
    },

    resendVerification: async (email: string) => {
      return apiFetch<{ detail: string; cooldown_seconds?: number }>(
        "/auth/resend-verification/",
        {
          method: "POST",
          requiresAuth: false,
          body: JSON.stringify({ email }),
        }
      );
    },

    requestPasswordReset: async (emailOrPhone: string) => {
      return apiFetch<{ detail: string; email?: string; cooldown_seconds?: number }>(
        "/auth/password-reset/",
        {
          method: "POST",
          requiresAuth: false,
          body: JSON.stringify({ email: emailOrPhone.trim() }),
        }
      );
    },

    confirmPasswordReset: async (data: {
      email: string;
      otp: string;
      new_password: string;
    }) => {
      return apiFetch<{ detail: string }>("/auth/password-reset/confirm/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify(data),
      });
    },

    getMe: async () => {
      return apiFetch<UserSession>("/accounts/me/");
    },

    activateRole: async (data: {
      role: "client" | "artisan";
      default_area?: string;
      business_name?: string;
      primary_category?: number | null;
      categories?: number[];
      district?: number | null;
      years_of_experience?: number;
      bio?: string;
      services_offered?: string;
    }) => {
      const res = await apiFetch<UserSession>("/accounts/roles/activate/", {
        method: "POST",
        body: JSON.stringify(data),
      });
      if (res.data) {
        tokenStorage.setUser(res.data);
      }
      return res;
    },

    switchRole: async (role: "client" | "artisan") => {
      const res = await apiFetch<UserSession>("/accounts/roles/switch/", {
        method: "POST",
        body: JSON.stringify({ role }),
      });
      if (res.data) {
        tokenStorage.setUser(res.data);
      }
      return res;
    },
  },

  // ---------------------------------------------------------------------------
  // Master Catalog Data (Categories & Districts)
  // ---------------------------------------------------------------------------
  catalog: {
    getCategories: async () => {
      return apiFetch<
        {
          id: number;
          name: string;
          slug: string;
          description?: string;
          icon_name?: string;
          active_artisans_count?: number;
        }[]
      >("/services/categories/", { requiresAuth: false });
    },

    getDistricts: async () => {
      return apiFetch<{ id: number; name: string; slug: string }[]>(
        "/services/districts/",
        { requiresAuth: false }
      );
    },
  },

  // ---------------------------------------------------------------------------
  // Artisan Directory & Profile Operations
  // ---------------------------------------------------------------------------
  artisans: {
    getDirectory: async (params?: {
      category?: string | number;
      district?: string | number;
      search?: string;
    }) => {
      const searchParams = new URLSearchParams();
      if (params?.category && params.category !== "all") {
        searchParams.append("category", String(params.category));
      }
      if (params?.district && params.district !== "all") {
        searchParams.append("district", String(params.district));
      }
      if (params?.search) {
        searchParams.append("search", params.search);
      }

      const queryString = searchParams.toString();
      const endpoint = queryString ? `/artisans/?${queryString}` : "/artisans/";

      return apiFetch<any[]>(endpoint, { requiresAuth: false });
    },

    getDetail: async (artisanId: string | number) => {
      return apiFetch(`/artisans/${artisanId}/`, { requiresAuth: false });
    },

    updateProfile: async (data: any) => {
      const res = await apiFetch<UserSession>("/accounts/me/", {
        method: "PATCH",
        body: JSON.stringify(data),
      });
      if (res.data) {
        tokenStorage.setUser(res.data);
      }
      return res;
    },

    uploadAvatar: async (file: File) => {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await apiFetch<{ artisan_profile: ArtisanProfileSession; user: UserSession }>(
        "/accounts/me/avatar/",
        {
          method: "POST",
          body: formData,
        }
      );
      if (res.data?.user) {
        tokenStorage.setUser(res.data.user);
      }
      return res;
    },

    getPortfolio: async () => {
      return apiFetch<ArtisanPortfolioItem[]>("/accounts/me/portfolio/");
    },

    addPortfolioItem: async (data: { title?: string; caption?: string; image: File }) => {
      const formData = new FormData();
      if (data.title) formData.append("title", data.title);
      if (data.caption) formData.append("caption", data.caption);
      formData.append("image", data.image);
      return apiFetch<ArtisanPortfolioItem>("/accounts/me/portfolio/", {
        method: "POST",
        body: formData,
      });
    },

    deletePortfolioItem: async (itemId: number | string) => {
      return apiFetch(`/accounts/me/portfolio/${itemId}/`, {
        method: "DELETE",
      });
    },

    getReviews: async (artisanId: string | number) => {
      return apiFetch<any[]>(`/artisans/${artisanId}/reviews/`, { requiresAuth: false });
    },

    submitReview: async (
      artisanId: string | number,
      data: { rating: number; comment?: string; job?: number | string }
    ) => {
      return apiFetch(`/artisans/${artisanId}/reviews/`, {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
  },

  // ---------------------------------------------------------------------------
  // Jobs Marketplace (Posting & Feeds)
  // ---------------------------------------------------------------------------
  jobs: {
    getFeed: async (params?: { district?: string | number; category?: string | number }) => {
      const searchParams = new URLSearchParams();
      if (params?.district && params.district !== "all") {
        searchParams.append("district", String(params.district));
      }
      if (params?.category && params.category !== "all") {
        searchParams.append("category", String(params.category));
      }
      const qs = searchParams.toString();
      return apiFetch<any[]>(qs ? `/jobs/?${qs}` : "/jobs/");
    },

    getMyJobs: async (asRole?: "client" | "artisan") => {
      return apiFetch<any[]>(asRole ? `/jobs/my/?as=${asRole}` : "/jobs/my/");
    },

    getDetail: async (jobId: string | number) => {
      return apiFetch(`/jobs/${jobId}/`);
    },

    postJob: async (jobData: {
      category: number;
      district: number;
      title: string;
      description: string;
      address?: string;
      landmark_address?: string;
      budget_min?: number | string;
      budget_max?: number | string;
      urgency?: "low" | "medium" | "high";
      target_artisan?: number | string;
    }) => {
      const payload = {
        ...jobData,
        address: jobData.address || jobData.landmark_address || "Akure Central",
      };
      return apiFetch("/jobs/create/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    startJob: async (jobId: string | number) => {
      return apiFetch(`/jobs/${jobId}/start/`, {
        method: "POST",
      });
    },

    completeJob: async (jobId: string | number) => {
      return apiFetch(`/jobs/${jobId}/complete/`, {
        method: "POST",
      });
    },

    cancelJob: async (jobId: string | number) => {
      return apiFetch(`/jobs/${jobId}/cancel/`, {
        method: "POST",
      });
    },

    openDispute: async (
      jobId: string | number,
      data: { reason: string; details: string }
    ) => {
      return apiFetch(`/jobs/${jobId}/dispute/`, {
        method: "POST",
        body: JSON.stringify(data),
      });
    },

    getDisputes: async () => {
      return apiFetch<any[]>("/jobs/disputes/");
    },
  },

  // ---------------------------------------------------------------------------
  // Quotes & Bidding
  // ---------------------------------------------------------------------------
  quotes: {
    submitQuote: async (
      jobId: string | number,
      quoteData: {
        price: number | string;
        eta: string;
        pitch: string;
      }
    ) => {
      return apiFetch(`/jobs/${jobId}/quotes/`, {
        method: "POST",
        body: JSON.stringify(quoteData),
      });
    },

    acceptQuote: async (jobId: string | number, quoteId: string | number) => {
      return apiFetch(`/jobs/${jobId}/quotes/${quoteId}/accept/`, {
        method: "POST",
      });
    },

    withdrawQuote: async (quoteId: string | number) => {
      return apiFetch(`/jobs/quotes/${quoteId}/withdraw/`, {
        method: "POST",
      });
    },
  },

  // ---------------------------------------------------------------------------
  // Verification & KYC Document Uploads
  // ---------------------------------------------------------------------------
  kyc: {
    uploadDocument: async (formData: FormData) => {
      return apiFetch("/verification/documents/", {
        method: "POST",
        body: formData, // Passing FormData automatically omits Content-Type header so the browser sets multipart boundaries
      });
    },

    getVerificationStatus: async () => {
      return apiFetch("/artisan/me/kyc-status/");
    },
  },

  // ---------------------------------------------------------------------------
  // Campus Declutter Marketplace (FUTA Axis)
  // ---------------------------------------------------------------------------
  declutter: {
    getConfig: async () => {
      return apiFetch<{
        fees: { haulage: number; setup: number; protection: number };
        safe_spots: string[];
      }>("/declutter/config/", { requiresAuth: false });
    },

    getItems: async (params?: { zone?: string; category?: string; urgentOnly?: boolean }) => {
      const query = new URLSearchParams();
      if (params?.zone) query.set("zone", params.zone);
      if (params?.category) query.set("category", params.category);
      if (params?.urgentOnly) query.set("urgent_only", "true");
      const qs = query.toString() ? `?${query.toString()}` : "";
      return apiFetch<any[]>(`/declutter/items/${qs}`, { requiresAuth: false });
    },

    getItemDetail: async (itemId: string | number) => {
      return apiFetch(`/declutter/items/${itemId}/`, { requiresAuth: false });
    },

    createItem: async (data: Record<string, unknown>) => {
      return apiFetch("/declutter/items/", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },

    deleteItem: async (itemId: string | number) => {
      return apiFetch(`/declutter/items/${itemId}/`, {
        method: "DELETE",
      });
    },

    getOrders: async () => {
      return apiFetch<any[]>("/declutter/orders/");
    },

    createEscrowOrder: async (data: {
      item_id: string | number;
      addons?: { haulage?: boolean; setup?: boolean; protection?: boolean };
      safe_meetup_spot?: string;
    }) => {
      return apiFetch("/declutter/orders/create-escrow/", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },

    releaseOrder: async (orderId: string | number, otp: string) => {
      return apiFetch(`/declutter/orders/${orderId}/release/`, {
        method: "POST",
        body: JSON.stringify({ otp }),
      });
    },

    cancelOrder: async (orderId: string | number) => {
      return apiFetch(`/declutter/orders/${orderId}/cancel/`, {
        method: "POST",
      });
    },
  },

  // ---------------------------------------------------------------------------
  // Artisan Wallet & Payouts
  // ---------------------------------------------------------------------------
  wallet: {
    getSummary: async () => {
      return apiFetch<{
        available_balance: number;
        escrow_balance: number;
        total_earned: number;
        bank_name: string;
        account_number: string;
        account_name: string;
      }>("/wallet/summary/");
    },

    getTransactions: async () => {
      return apiFetch<any[]>("/wallet/transactions/");
    },

    withdraw: async (data: {
      amount: number;
      bank_name?: string;
      account_number?: string;
      account_name?: string;
    }) => {
      return apiFetch("/wallet/withdraw/", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
  },

  // ---------------------------------------------------------------------------
  // Direct Messaging
  // ---------------------------------------------------------------------------
  messaging: {
    getConversations: async (asRole?: "client" | "artisan") => {
      return apiFetch<any[]>(asRole ? `/messages/conversations/?as=${asRole}` : "/messages/conversations/");
    },

    startConversation: async (
      targetUserId: string | number,
      jobId?: string | number,
      targetRole?: "artisan" | "client"
    ) => {
      const payload: Record<string, any> = { job_id: jobId };
      if (targetRole === "client") {
        payload.client_id = targetUserId;
      } else if (targetRole === "artisan") {
        payload.artisan_id = targetUserId;
      } else {
        payload.user_id = targetUserId;
      }
      return apiFetch<any>("/messages/start/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    getMessages: async (conversationId: string | number) => {
      return apiFetch<any[]>(`/messages/${conversationId}/`);
    },

    sendMessage: async (
      conversationId: string | number,
      text: string,
      offer?: { offer_price: number; offer_eta: string; job_id?: string | number }
    ) => {
      return apiFetch(`/messages/${conversationId}/send/`, {
        method: "POST",
        body: JSON.stringify(
          offer
            ? {
                text,
                message_type: "offer",
                offer_price: offer.offer_price,
                offer_eta: offer.offer_eta,
                job_id: offer.job_id,
              }
            : { text, message_type: "text" }
        ),
      });
    },

    acceptOffer: async (messageId: string | number) => {
      return apiFetch(`/messages/offers/${messageId}/accept/`, { method: "POST" });
    },

    declineOffer: async (messageId: string | number) => {
      return apiFetch(`/messages/offers/${messageId}/decline/`, { method: "POST" });
    },

    markRead: async (conversationId: string | number) => {
      return apiFetch<{ conversation_id: number; updated: number }>(`/messages/${conversationId}/read/`, {
        method: "POST",
      });
    },

    getUnreadSummary: async () => {
      return apiFetch<{
        total_unread: number;
        client_unread: number;
        artisan_unread: number;
        latest_unread: {
          id: number;
          conversation_id: number;
          sender_id: number;
          sender_name: string;
          text: string;
          created_at: string;
          recipient_role: "client" | "artisan";
        } | null;
      }>("/messages/unread-summary/");
    },
  },
};

export function getMessageStreamUrl(token: string): string {
  return `${API_BASE_URL}/messages/stream/?token=${encodeURIComponent(token)}`;
}
