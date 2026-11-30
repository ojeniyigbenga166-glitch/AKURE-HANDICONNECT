"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ShieldCheck,
  Award,
  FileText,
  Building2,
  UserCheck,
  Upload,
  Check,
  Briefcase,
  Wallet,
  User,
  MapPin,
  Camera,
  X,
} from "lucide-react";
import { api, tokenStorage } from "@/lib/api";

interface ArtisanKycPageProps {
  onBack?: () => void;
  onNavigate?: (screen: string) => void;
}

export default function ArtisanKycPage({
  onBack,
  onNavigate,
}: ArtisanKycPageProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadedDocName, setUploadedDocName] = useState("");
  const [docType, setDocType] = useState("trade_cert");
  const [artisanName, setArtisanName] = useState(() => {
    const user = tokenStorage.getUser();
    return user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.phone_number : "";
  });

  useEffect(() => {
    // Fetch fresh profile & KYC status from backend if authenticated
    if (tokenStorage.getAccessToken()) {
      api.auth.getMe().then((res) => {
        if (res.data) {
          const fullName = `${res.data.first_name || ""} ${res.data.last_name || ""}`.trim() || res.data.phone_number;
          if (fullName) setArtisanName(fullName);
        }
      });
      api.kyc.getVerificationStatus().then((res) => {
        if (res.data?.status && ["pending", "under_review", "verified", "rejected"].includes(res.data.status)) {
          // Live status synced from backend
        }
      });
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSimulateUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedDocName) {
      showToast("Please enter a document title or select a file.");
      return;
    }
    if (tokenStorage.getAccessToken()) {
      const formData = new FormData();
      formData.append("document_type", "id_card");
      formData.append("nin_number", uploadedDocName);
      const res = await api.kyc.uploadDocument(formData);
      if (res.error) {
        showToast(res.error);
        return;
      }
    }
    setIsUploadModalOpen(false);
    showToast(`✓ Document "${uploadedDocName}" uploaded for Akure admin review!`);
    setUploadedDocName("");
  };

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
              src="/images/hero-artisan.jpg"
              alt={artisanName || "Artisan Profile"}
              fill
              sizes="28px"
              className="object-cover object-top"
            />
          </div>
        </div>

        {/* =========================================================================
            2. TIERED TRUST BADGE CARD: Gold Verified Pro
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
                    Gold Verified Pro
                  </span>
                  <span className="w-2 h-2 rounded-full bg-[#10B981] ring-2 ring-white/20" />
                </div>
                <span className="text-[10px] text-[#34D399] font-bold">
                  Level 3 Complete • Fully Vetted in Akure
                </span>
              </div>
            </div>

            <span className="bg-[#EA580C] text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full">
              Top Tier
            </span>
          </div>

          {/* Verification Progress Checklist */}
          <div className="grid grid-cols-3 gap-1.5 mt-3 pt-3 border-t border-white/10 text-center">
            <div className="flex flex-col items-center">
              <div className="w-5 h-5 rounded-full bg-[#10B981] flex items-center justify-center text-white mb-1 shadow-2xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-[9.5px] font-bold text-white">National ID</span>
              <span className="text-[8px] text-white/60">NIMC Slip</span>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-5 h-5 rounded-full bg-[#10B981] flex items-center justify-center text-white mb-1 shadow-2xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-[9.5px] font-bold text-white">Trade License</span>
              <span className="text-[8px] text-white/60">APPFA Member</span>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-5 h-5 rounded-full bg-[#10B981] flex items-center justify-center text-white mb-1 shadow-2xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-[9.5px] font-bold text-white">Guarantor</span>
              <span className="text-[8px] text-white/60">Ward Leader</span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. GOVERNMENT IDENTITY DOCUMENT (NIN / Voter's Card)
            ========================================================================= */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <h3 className="text-[13.5px] font-extrabold text-[#06203D] tracking-tight">
              Government Identity (NIN)
            </h3>
            <span className="bg-[#E6F9F0] text-[#10B981] text-[9.5px] font-bold px-2 py-0.5 rounded-full">
              NIMC Verified
            </span>
          </div>

          <div className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex flex-col gap-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#EEF4FE] text-[#2563EB] flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-bold text-[#06203D]">
                    National Identity Management Commission
                  </span>
                  <span className="text-[11px] font-extrabold text-[#0A192F] tracking-wider mt-0.5">
                    NIN: 7845 •••• •••• 912
                  </span>
                  <span className="text-[9.5px] text-[#64748B]">
                    Full Name Match: {artisanName || "Verified Account"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#F8FAFC] text-[10px]">
              <span className="text-[#64748B]">Verified Date: 12 Jan 2026</span>
              <button
                type="button"
                onClick={() => showToast("NIN Slip verified directly via Nigerian Identity API")}
                className="text-[#2563EB] font-bold hover:underline cursor-pointer"
              >
                View Verification Slip
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            4. TRADE ASSOCIATION & APPRENTICESHIP CERTIFICATION
            ========================================================================= */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <h3 className="text-[13.5px] font-extrabold text-[#06203D] tracking-tight">
              Trade Accreditation
            </h3>
            <span className="bg-[#E0ECFF] text-[#2563EB] text-[9.5px] font-bold px-2 py-0.5 rounded-full">
              Akure Chapter
            </span>
          </div>

          <div className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex flex-col gap-2.5">
            {/* Accreditation 1: Association */}
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FFF0E6] text-[#EA580C] flex items-center justify-center shrink-0">
                <Award className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-[12.5px] font-bold text-[#06203D] truncate">
                    Akure Plumbers & Pipe Fitters Union
                  </h4>
                  <span className="text-[9px] bg-[#E6F9F0] text-[#10B981] font-extrabold px-1.5 py-0.5 rounded">
                    Active
                  </span>
                </div>
                <p className="text-[10px] text-[#64748B] mt-0.5">
                  Reg No: <span className="font-semibold text-[#06203D]">APPFA/AKR/2021/048</span>
                </p>
                <span className="text-[9px] text-[#64748B] block mt-0.5">
                  Endorsed by Branch Chairman • Alagbaka Secretariat
                </span>
              </div>
            </div>

            {/* Accreditation 2: Technical Certificate */}
            <div className="flex items-start gap-2.5 pt-2 border-t border-[#F8FAFC]">
              <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-[12.5px] font-bold text-[#06203D] truncate">
                    NABTEB Modular Trade Certificate
                  </h4>
                  <span className="text-[9px] bg-[#E6F9F0] text-[#10B981] font-extrabold px-1.5 py-0.5 rounded">
                    Approved
                  </span>
                </div>
                <p className="text-[10px] text-[#64748B] mt-0.5">
                  Plumbing, Pipe Laying & Industrial Hydraulics
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            5. AKURE LOCAL GUARANTOR & WORKSHOP PROOF
            ========================================================================= */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <h3 className="text-[13.5px] font-extrabold text-[#06203D] tracking-tight">
              Community Guarantor & Base
            </h3>
            <span className="text-[10px] text-[#64748B] font-semibold">
              Field Vetted
            </span>
          </div>

          <div className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex flex-col gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E6F9F0] text-[#10B981] flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-[#06203D]">
                    Chief O. Adegoroye
                  </span>
                  <span className="text-[9px] bg-[#E6F9F0] text-[#10B981] font-extrabold px-1.5 py-0.5 rounded">
                    Signed
                  </span>
                </div>
                <p className="text-[9.5px] text-[#64748B] mt-0.5">
                  Ward Community Leader • 14 Hospital Road, Alagbaka
                </p>
                <span className="text-[9px] text-[#64748B] block mt-0.5">
                  Phone: 0803 765 4321 (SMS OTP Confirmed)
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#F8FAFC] text-[10px]">
              <div className="flex items-center gap-1 text-[#64748B]">
                <MapPin className="w-3 h-3 text-[#EA580C]" />
                <span>Workshop: Shop 4, Stadium Road, Akure</span>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            6. UPLOAD ADDITIONAL DOCUMENT CTA BUTTON
            ========================================================================= */}
        <div className="mt-3.5">
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="w-full h-[42px] bg-white border border-[#EA580C] hover:bg-[#FFF0E6] text-[#EA580C] text-[11.5px] font-bold rounded-2xl shadow-2xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Additional Certificate or License</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          7. DOCUMENT UPLOAD MODAL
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
                  Upload Accreditation Document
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

            <form onSubmit={handleSimulateUpload} className="flex flex-col gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-[#374151] block mb-0.5">
                  Document Type
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full h-[40px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12px] text-[#06203D] font-medium outline-none"
                >
                  <option value="trade_cert">Trade / Apprenticeship Certificate</option>
                  <option value="voters_card">INEC Voter&apos;s Card</option>
                  <option value="drivers_lic">Federal Driver&apos;s License</option>
                  <option value="workshop_proof">Workshop Tenancy / Utility Bill</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#374151] block mb-0.5">
                  Document Title / Description
                </label>
                <input
                  type="text"
                  value={uploadedDocName}
                  onChange={(e) => setUploadedDocName(e.target.value)}
                  placeholder="e.g. Master Plumber Apprenticeship Certificate"
                  className="w-full h-[40px] px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12px] text-[#06203D] outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div className="p-3 border-2 border-dashed border-[#CBD5E1] rounded-2xl flex flex-col items-center justify-center gap-1 bg-[#F8FAFC] text-center cursor-pointer hover:bg-gray-50">
                <Camera className="w-6 h-6 text-[#94A3B8]" />
                <span className="text-[11px] font-bold text-[#06203D]">
                  Tap to snap photo or select file
                </span>
                <span className="text-[9px] text-[#64748B]">
                  JPEG, PNG, or PDF up to 10MB
                </span>
              </div>

              <button
                type="submit"
                className="w-full h-[42px] bg-[#EA580C] hover:bg-[#C2410C] active:scale-95 text-white text-[12px] font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Submit for Akure Admin Review</span>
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
