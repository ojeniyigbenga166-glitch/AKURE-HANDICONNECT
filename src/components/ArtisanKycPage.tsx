"use client";

import React, { useEffect, useState } from "react";
import { api, tokenStorage } from "@/lib/api";
import {
  ArrowLeft,
  Briefcase,
  Camera,
  Check,
  FileText,
  ShieldCheck,
  Upload,
  User,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";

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
    if (ninInput.trim()) formData.append("nin_number", ninInput.trim());
    if (selectedFile) formData.append("file", selectedFile);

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
    showToast("Verification document uploaded for Akure admin review.");
  };

  const hasDocType = (types: string[]) =>
    kycData.documents.some((d) => types.includes(d.document_type) && d.status !== "rejected");
  const ninSubmitted = hasDocType(["nin"]);
  const idSubmitted = hasDocType(["id_card", "selfie"]);
  const certSubmitted = hasDocType(["trade_cert"]);

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] relative min-h-full">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (onBack) onBack();
                else onNavigate?.("artisan-dashboard");
              }}
              className="w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] hover:bg-gray-50 flex items-center justify-center text-[#0A192F] cursor-pointer shrink-0"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A192F] tracking-tight">
                KYC &amp; Identity Verification
              </h1>
              <p className="text-[12.5px] text-[#64748B]">
                Submit your NIN, Government ID, or trade certificate to earn the Verified Pro badge
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13px] font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Document</span>
          </button>
        </header>

        {/* Status Banner */}
        <section className="rounded-2xl bg-[#0A192F] text-white p-6 border border-[#1E2E48] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#FFF4E8] text-[#EA580C] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold">
                  {kycData.is_verified
                    ? "Verified Artisan Pro"
                    : kycData.status === "under_review"
                    ? "Verification Under Review"
                    : kycData.status === "rejected"
                    ? "Resubmission Required"
                    : "Unverified Account"}
                </h2>
                <p className="text-[12.5px] text-white/75 mt-0.5">
                  {kycData.is_verified
                    ? `Identity vetted · ${artisanName || "Akure Pro"}`
                    : kycData.status === "under_review"
                    ? "Documents submitted · Awaiting Akure admin review"
                    : "Upload your NIN or Government ID below to begin verification"}
                </p>
              </div>
            </div>

            <span
              className={`self-start sm:self-center text-[11px] font-bold px-3 py-1 rounded-full uppercase ${
                kycData.is_verified
                  ? "bg-[#16A34A] text-white"
                  : kycData.status === "rejected"
                  ? "bg-red-600 text-white"
                  : "bg-[#EA580C] text-white"
              }`}
            >
              {kycData.status.replace("_", " ")}
            </span>
          </div>

          {kycData.reviewer_notes && (
            <div className="p-3 rounded-xl bg-white/10 border border-white/10 text-[12.5px] text-white/90">
              <strong>Reviewer Notes:</strong> {kycData.reviewer_notes}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10">
            {[
              { label: "NIN Record", done: ninSubmitted, sub: ninSubmitted ? "Submitted" : "Needed" },
              { label: "Government ID / Selfie", done: idSubmitted, sub: idSubmitted ? "Submitted" : "Needed" },
              { label: "Trade Certificate", done: certSubmitted, sub: certSubmitted ? "Submitted" : "Optional" },
            ].map((step) => (
              <div key={step.label} className="flex items-center gap-2.5">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                    step.done ? "bg-[#16A34A]" : "bg-white/20"
                  }`}
                >
                  <Check className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-bold truncate">{step.label}</div>
                  <div className="text-[11px] text-white/65">{step.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Submitted Documents */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-extrabold text-[#0A192F]">
              Submitted Documents
            </h2>
            <span className="text-[12px] text-[#64748B] font-semibold">
              {kycData.documents.length} {kycData.documents.length === 1 ? "file" : "files"}
            </span>
          </div>

          {isLoadingStatus ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-[#E2E8F0] text-[13px] text-[#64748B]">
              Loading verification records...
            </div>
          ) : kycData.documents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {kycData.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white rounded-2xl p-4 border border-[#E2E8F0] flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#EEF4FE] text-[#2563EB] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[13.5px] font-bold text-[#0A192F] truncate">
                        {DOC_TYPE_LABELS[doc.document_type] || doc.document_type}
                      </h4>
                      {doc.nin_number && (
                        <p className="text-[12px] text-[#475569] mt-0.5">
                          Ref / NIN: {doc.nin_number}
                        </p>
                      )}
                      {doc.reviewer_notes && (
                        <p className="text-[11.5px] text-red-600 mt-0.5">
                          Note: {doc.reviewer_notes}
                        </p>
                      )}
                      <span className="text-[11px] text-[#94A3B8] block mt-1">
                        Uploaded {new Date(doc.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                        doc.status === "verified"
                          ? "bg-[#E6F9F0] text-[#15803D]"
                          : doc.status === "rejected"
                          ? "bg-red-50 text-red-600"
                          : "bg-[#FFF4E8] text-[#EA580C]"
                      }`}
                    >
                      {doc.status.replace("_", " ")}
                    </span>
                    {doc.file && (
                      <a
                        href={doc.file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[12px] font-bold text-[#2563EB] hover:underline"
                      >
                        View File
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-10 border border-[#E2E8F0] text-center space-y-2">
              <UserCheck className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <p className="text-[14px] font-bold text-[#0A192F]">
                No KYC documents uploaded yet
              </p>
              <p className="text-[12.5px] text-[#64748B] max-w-md mx-auto">
                Upload your National ID (NIN), Government ID card, or trade certificate for Akure team verification.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Document Submission
                </span>
                <h3 className="text-[16px] font-extrabold text-[#0A192F]">
                  Upload Verification Document
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3">
              <div>
                <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                  Document Type
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12.5px] text-[#0A192F]"
                >
                  <option value="nin">National Identity Number (NIN)</option>
                  <option value="id_card">Government ID Card</option>
                  <option value="selfie">Live Selfie</option>
                  <option value="trade_cert">Trade / Apprenticeship Certificate</option>
                </select>
              </div>

              <div>
                <label className="text-[11.5px] font-bold text-[#374151] block mb-1">
                  NIN / Document Number (Optional)
                </label>
                <input
                  type="text"
                  value={ninInput}
                  onChange={(e) => setNinInput(e.target.value)}
                  placeholder="e.g. 12345678901 or Certificate Reg No"
                  className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[12.5px] text-[#0A192F]"
                />
              </div>

              <label className="p-4 border-2 border-dashed border-[#CBD5E1] rounded-xl flex flex-col items-center justify-center gap-1 bg-[#F8FAFC] text-center cursor-pointer hover:bg-gray-50">
                <input
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <Camera className="w-6 h-6 text-[#94A3B8]" />
                <span className="text-[12.5px] font-bold text-[#0A192F]">
                  {selectedFile ? `Selected: ${selectedFile.name}` : "Select photo or PDF document"}
                </span>
                <span className="text-[11px] text-[#64748B]">
                  {selectedFile
                    ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                    : "JPEG, PNG, or PDF up to 10MB"}
                </span>
              </label>

              <button
                type="submit"
                disabled={isUploading}
                className="w-full h-10 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold rounded-xl cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Upload className="w-4 h-4" />
                <span>{isUploading ? "Uploading..." : "Submit for Admin Review"}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-16 md:bottom-5 right-5 bg-[#0A192F] text-white py-2.5 px-4 rounded-xl text-[12.5px] font-medium shadow-lg z-50">
          {toastMessage}
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] py-2 px-5 flex items-center justify-between z-20">
        <button
          type="button"
          onClick={() => onNavigate?.("artisan-dashboard")}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <Briefcase className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Jobs Feed</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.("artisan-quotes")}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">My Quotes</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.("artisan-wallet")}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <Wallet className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">Wallet</span>
        </button>
        <button
          type="button"
          className="flex flex-col items-center gap-0.5 text-[#EA580C] cursor-pointer"
        >
          <User className="w-4 h-4" />
          <span className="text-[10.5px] font-bold">KYC Profile</span>
        </button>
      </div>
    </div>
  );
}
