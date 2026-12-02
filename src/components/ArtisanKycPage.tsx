"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  UserCheck,
  Upload,
  Check,
  Briefcase,
  Wallet,
  User,
  Camera,
  X,
} from "lucide-react";
import { api, tokenStorage } from "@/lib/api";

interface ArtisanKycPageProps {
  onBack?: () => void;
  onNavigate?: (screen: string) => void;
}

interface KycDocRecord {
  id: number;
  document_type: string;
  nin_number: string;
  file: string | null;
  status: "pending" | "under_review" | "verified" | "rejected";
  reviewer_notes: string;
  created_at: string;
}

const DOC_TYPE_LABELS: Record<string, string> = {
  nin: "National Identity Number (NIN)",
  id_card: "Government ID Card",
  selfie: "Live Selfie",
  trade_cert: "Trade / Apprenticeship Certificate",
};

export default function ArtisanKycPage({
  onBack,
  onNavigate,
}: ArtisanKycPageProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [ninInput, setNinInput] = useState("");
  const [docType, setDocType] = useState("nin");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [kycData, setKycData] = useState<{
    is_verified: boolean;
    status: "pending" | "under_review" | "verified" | "rejected";
    reviewer_notes: string;
    documents: KycDocRecord[];
  }>({
    is_verified: false,
    status: "pending",
    reviewer_notes: "",
    documents: [],
  });
  const [artisanName, setArtisanName] = useState(() => {
    const user = tokenStorage.getUser();
    return user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.phone_number : "";
  });
  const [avatarUrl, setAvatarUrl] = useState(() => {
    const user = tokenStorage.getUser();
    return user?.artisan_profile?.avatar_url || "/images/hero-artisan.jpg";
  });

  const loadKycStatus = () => {
    if (!tokenStorage.getAccessToken()) {
      setIsLoadingStatus(false);
      return;
    }
    setIsLoadingStatus(true);
    api.kyc.getVerificationStatus().then((res) => {
      setIsLoadingStatus(false);
      if (res.data) {
        setKycData({
          is_verified: Boolean(res.data.is_verified),
          status: res.data.status || "pending",
          reviewer_notes: res.data.reviewer_notes || "",
          documents: Array.isArray(res.data.documents) ? res.data.documents : [],
        });
      }
    });
  };

  useEffect(() => {
    if (tokenStorage.getAccessToken()) {
      api.auth.getMe().then((res) => {
        if (res.data) {
          const fullName = `${res.data.first_name || ""} ${res.data.last_name || ""}`.trim() || res.data.phone_number;
          if (fullName) setArtisanName(fullName);
          if (res.data.artisan_profile?.avatar_url) {
            setAvatarUrl(res.data.artisan_profile.avatar_url);
          }
        }
      });
    }
    loadKycStatus();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !ninInput.trim()) {
      showToast("Please select a document file or enter your NIN / ID number.");
      return;
    }
    if (!tokenStorage.getAccessToken()) {
      showToast("Please sign in as an artisan to submit verification documents.");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("document_type", docType);
    if (ninInput.trim()) {
      formData.append("nin_number", ninInput.trim());
    }
    if (selectedFile) {
      formData.append("file", selectedFile);
    }

    const res = await api.kyc.uploadDocument(formData);
    setIsUploading(false);
    if (res.error) {
      showToast(res.error);
      return;
    }

    setIsUploadModalOpen(false);
    setNinInput("");
    setSelectedFile(null);
    loadKycStatus();
    showToast("✓ Verification document uploaded and queued for review!");
  };

  const hasDocType = (types: string[]) =>
    kycData.documents.some((d) => types.includes(d.document_type) && d.status !== "rejected");
  const ninSubmitted = hasDocType(["nin"]);
  const idSubmitted = hasDocType(["id_card", "selfie"]);
  const certSubmitted = hasDocType(["trade_cert"]);

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden bg-[#F7F8FC] select-none relative">
      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1.5 pb-20">
        {/* =========================================================================
            1. TOP APP BAR: Back Navigation, Title, Profile Avatar
            ========================================================================= */}
        <div className="flex items-center justify-between py-1 relative">
          <button
            type="button"
            onClick={() => {
              if (onBack) onBack();
              else if (onNavigate) onNavigate("artisan-dashboard");
            }}
            className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-[#06203D] transition-colors cursor-pointer"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          <div className="flex flex-col items-center">
            <h1 className="text-[16px] font-extrabold text-[#06203D] tracking-tight">
              KYC & Verification
            </h1>
            <span className="text-[9.5px] font-semibold text-[#64748B]">
              Trust & Identity • Ondo State
            </span>
          </div>

          <div className="w-7 h-7 rounded-full overflow-hidden border border-black/10 relative shrink-0 shadow-2xs">
            <Image
              src={avatarUrl || "/images/hero-artisan.jpg"}
              alt={artisanName || "Artisan Profile"}
              fill
              sizes="28px"
              className="object-cover object-top"
            />
          </div>
        </div>

        {/* =========================================================================
            2. LIVE TRUST BADGE CARD
            ========================================================================= */}
        <div className="relative w-full rounded-[24px] bg-gradient-to-br from-[#0A192F] via-[#10233D] to-[#060D1A] text-white p-4 mt-2.5 shadow-lg shadow-[#0A192F]/20 overflow-hidden border border-[#1E2E48]">
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#EA580C]/20 blur-2xl pointer-events-none" />

          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FFEBD8] text-[#EA580C] flex items-center justify-center shrink-0 shadow-sm">
                <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-extrabold text-white">
                    {kycData.is_verified
                      ? "Verified Artisan Pro"
                      : kycData.status === "under_review"
                      ? "Verification Under Review"
                      : kycData.status === "rejected"
                      ? "Resubmission Required"
                      : "Unverified Account"}
                  </span>
                  <span
                    className={`w-2 h-2 rounded-full ring-2 ring-white/20 ${
                      kycData.is_verified
                        ? "bg-[#10B981]"
                        : kycData.status === "rejected"
                        ? "bg-[#EF4444]"
                        : "bg-[#F59E0B]"
                    }`}
                  />
                </div>
                <span className="text-[10px] text-white/75 font-semibold">
                  {kycData.is_verified
                    ? `Identity vetted · ${artisanName || "Akure Pro"}`
                    : kycData.status === "under_review"
                    ? "Documents submitted · Awaiting Akure admin sign-off"
                    : "Upload your NIN or Government ID to earn the Verified badge"}
                </span>
              </div>
            </div>

            <span
              className={`text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                kycData.is_verified
                  ? "bg-[#10B981]"
                  : kycData.status === "rejected"
                  ? "bg-[#DC2626]"
                  : "bg-[#EA580C]"
              }`}
            >
              {kycData.status.replace("_", " ")}
            </span>
          </div>

          {kycData.reviewer_notes && (
            <div className="mt-3 px-3 py-2 rounded-xl bg-white/10 text-[10.5px] text-white/90 border border-white/10">
              <strong>Reviewer Notes:</strong> {kycData.reviewer_notes}
            </div>
          )}

          {/* Live Checklist */}
          <div className="grid grid-cols-3 gap-1.5 mt-3 pt-3 border-t border-white/10 text-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-white mb-1 shadow-2xs ${
                  ninSubmitted ? "bg-[#10B981]" : "bg-white/20"
                }`}
              >
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-[9.5px] font-bold text-white">NIN Record</span>
              <span className="text-[8px] text-white/60">
                {ninSubmitted ? "Submitted" : "Needed"}
              </span>
            </div>

            <div className="flex flex-col items-center">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-white mb-1 shadow-2xs ${
                  idSubmitted ? "bg-[#10B981]" : "bg-white/20"
                }`}
              >
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-[9.5px] font-bold text-white">Photo / ID</span>
              <span className="text-[8px] text-white/60">
                {idSubmitted ? "Submitted" : "Needed"}
              </span>
            </div>

            <div className="flex flex-col items-center">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-white mb-1 shadow-2xs ${
                  certSubmitted ? "bg-[#10B981]" : "bg-white/20"
                }`}
              >
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-[9.5px] font-bold text-white">Trade Cert</span>
              <span className="text-[8px] text-white/60">
                {certSubmitted ? "Submitted" : "Optional"}
              </span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. SUBMITTED KYC DOCUMENTS (LIVE FROM BACKEND)
            ========================================================================= */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <h3 className="text-[13.5px] font-extrabold text-[#06203D] tracking-tight">
              Submitted Verification Documents
            </h3>
            <span className="text-[10px] text-[#64748B] font-semibold">
              {kycData.documents.length} {kycData.documents.length === 1 ? "file" : "files"}
            </span>
          </div>

          {isLoadingStatus ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-[#F0F2F5] text-[11px] text-[#64748B]">
              Loading verification records...
            </div>
          ) : kycData.documents.length > 0 ? (
            <div className="flex flex-col gap-2">
              {kycData.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex items-start justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#EEF4FE] text-[#2563EB] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 stroke-[2.2]" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[12px] font-bold text-[#06203D] truncate">
                        {DOC_TYPE_LABELS[doc.document_type] || doc.document_type}
                      </h4>
                      {doc.nin_number && (
                        <p className="text-[10px] font-semibold text-[#475569] mt-0.5">
                          Ref / NIN: {doc.nin_number}
                        </p>
                      )}
                      {doc.reviewer_notes && (
                        <p className="text-[10px] text-[#DC2626] mt-0.5">
                          Note: {doc.reviewer_notes}
                        </p>
                      )}
                      <span className="text-[9px] text-[#94A3B8] block mt-0.5">
                        Uploaded {new Date(doc.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full capitalize ${
                        doc.status === "verified"
                          ? "bg-[#E6F9F0] text-[#10B981]"
                          : doc.status === "rejected"
                          ? "bg-red-50 text-[#DC2626]"
                          : "bg-[#FFF0E6] text-[#EA580C]"
                      }`}
                    >
                      {doc.status.replace("_", " ")}
                    </span>
                    {doc.file && (
                      <a
                        href={doc.file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[9.5px] font-bold text-[#2563EB] hover:underline"
                      >
                        View File
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-5 border border-[#F0F2F5] shadow-2xs text-center flex flex-col items-center">
              <UserCheck className="w-7 h-7 text-[#94A3B8] mb-1.5" />
              <p className="text-[12px] font-bold text-[#06203D]">
                No KYC documents uploaded yet
              </p>
              <p className="text-[10px] text-[#64748B] mt-0.5 max-w-[260px]">
                Submit your National ID (NIN), Government ID card, or trade certificate below for Akure team verification.
              </p>
            </div>
          )}
        </div>

        {/* =========================================================================
            4. UPLOAD KYC DOCUMENT CTA BUTTON
            ========================================================================= */}
        <div className="mt-3.5">
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="w-full h-[42px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11.5px] font-bold rounded-2xl shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Submit / Upload Verification Document</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          5. DOCUMENT UPLOAD MODAL (REAL FILE INPUT + DOCUMENT TYPE)
          ========================================================================= */}
      {isUploadModalOpen && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-end justify-center z-40 animate-fade-in">
          <div className="w-full bg-white rounded-t-[28px] p-4.5 shadow-2xl border-t border-[#E5E7EB] flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] pb-2">
              <div>
                <span className="text-[9.5px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Document Submission
                </span>
                <h3 className="text-[14px] font-extrabold text-[#06203D]">
                  Upload Verification Document
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] hover:text-[#06203D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="flex flex-col gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-[#374151] block mb-0.5">
                  Document Type
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full h-[40px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12px] text-[#06203D] font-medium outline-none"
                >
                  <option value="nin">National Identity Number (NIN)</option>
                  <option value="id_card">Government ID Card</option>
                  <option value="selfie">Live Selfie</option>
                  <option value="trade_cert">Trade / Apprenticeship Certificate</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#374151] block mb-0.5">
                  NIN / Document Number (Optional)
                </label>
                <input
                  type="text"
                  value={ninInput}
                  onChange={(e) => setNinInput(e.target.value)}
                  placeholder="e.g. 12345678901 or Certificate Reg No"
                  className="w-full h-[40px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12px] text-[#06203D] outline-none focus:border-[#EA580C]"
                />
              </div>

              <label className="p-3 border-2 border-dashed border-[#CBD5E1] rounded-2xl flex flex-col items-center justify-center gap-1 bg-[#F8FAFC] text-center cursor-pointer hover:bg-gray-50">
                <input
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <Camera className="w-6 h-6 text-[#94A3B8]" />
                <span className="text-[11px] font-bold text-[#06203D]">
                  {selectedFile
                    ? `Selected: ${selectedFile.name}`
                    : "Tap to select photo or PDF document"}
                </span>
                <span className="text-[9px] text-[#64748B]">
                  {selectedFile
                    ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                    : "JPEG, PNG, or PDF up to 10MB"}
                </span>
              </label>

              <button
                type="submit"
                disabled={isUploading}
                className="w-full h-[42px] bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 active:scale-95 text-white text-[12px] font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? "Uploading..." : "Submit for Admin Review"}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Toast Notification */}
      {toastMessage && (
        <div className="absolute top-3 left-4 right-4 bg-[#06203D] text-white py-2 px-3 rounded-xl text-[11px] font-semibold text-center shadow-lg z-50 animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* =========================================================================
          8. FIXED ARTISAN BOTTOM NAVIGATION BAR
          ========================================================================= */}
      <div className="w-full bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] py-1.5 px-6 flex items-center justify-between shrink-0 z-20">
        <button
          type="button"
          onClick={() => {
            if (onNavigate) onNavigate("artisan-dashboard");
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <Briefcase className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">Jobs Feed</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (onNavigate) onNavigate("artisan-quotes");
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <div className="relative">
            <FileText className="w-4 h-4 stroke-[2]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] absolute -top-0.5 -right-0.5" />
          </div>
          <span className="text-[9.5px] font-medium">My Quotes</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (onNavigate) onNavigate("artisan-wallet");
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <Wallet className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">Wallet</span>
        </button>

        <button
          type="button"
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#EA580C]"
        >
          <User className="w-4 h-4 stroke-[2.4] text-[#EA580C]" />
          <span className="text-[9.5px] font-extrabold text-[#EA580C]">
            KYC Profile
          </span>
        </button>
      </div>
    </div>
  );
}
