"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { api, tokenStorage } from "@/lib/api";
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  Briefcase,
  Wallet,
  User,
  ShieldCheck,
  TrendingUp,
  X,
  Send,
  Plus,
  ChevronRight,
  Info,
} from "lucide-react";

interface ArtisanWalletPageProps {
  onBack?: () => void;
  onNavigate?: (screen: string) => void;
}

interface Transaction {
  id: string;
  title: string;
  category: "credit" | "debit";
  amount: number;
  date: string;
  reference: string;
  status: "completed" | "pending" | "failed";
  recipientOrClient: string;
}

export default function ArtisanWalletPage({
  onBack,
  onNavigate,
}: ArtisanWalletPageProps) {
  const [balance, setBalance] = useState(0);
  const [pendingBalance, setPendingBalance] = useState(0);
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [filterType, setFilterType] = useState<"all" | "credit" | "debit">("all");
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [artisanName, setArtisanName] = useState(() => {
    const localUser = tokenStorage.getUser();
    return localUser ? `${localUser.first_name || ""} ${localUser.last_name || ""}`.trim() || localUser.phone_number : "";
  });
  const [avatarUrl, setAvatarUrl] = useState(() => {
    const localUser = tokenStorage.getUser();
    return localUser?.artisan_profile?.avatar_url || "/images/hero-artisan.jpg";
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const loadWalletData = () => {
    if (!tokenStorage.getAccessToken()) return;
    setWalletError(null);
    api.wallet.getSummary().then((res) => {
      if (res.error) {
        setWalletError(res.error);
        return;
      }
      if (res.data) {
        setBalance(Number(res.data.available_balance || 0));
        setPendingBalance(Number(res.data.escrow_balance || 0));
        setBankName(res.data.bank_name || "");
        setAccountNumber(res.data.account_number || "");
        setAccountName(res.data.account_name || "");
      }
    });

    api.wallet.getTransactions().then((res) => {
      if (res.data && Array.isArray(res.data)) {
        const mapped: Transaction[] = res.data.map((t: any) => ({
          id: String(t.id),
          title: t.description || "Wallet Transaction",
          category: t.tx_type === "debit" ? "debit" : "credit",
          amount: Number(t.amount || 0),
          date: new Date(t.created_at).toLocaleDateString(),
          reference: t.reference,
          status:
            t.status === "failed"
              ? "failed"
              : t.status === "pending"
              ? "pending"
              : "completed",
          recipientOrClient: t.tx_type === "debit" ? "Bank Payout" : "Akure Client",
        }));
        setTransactions(mapped);
      }
    });
  };

  useEffect(() => {
    if (tokenStorage.getAccessToken()) {
      api.auth.getMe().then((res) => {
        if (res.data) {
          const name = `${res.data.first_name || ""} ${res.data.last_name || ""}`.trim() || res.data.phone_number;
          if (name) setArtisanName(name);
          if (res.data.artisan_profile?.avatar_url) {
            setAvatarUrl(res.data.artisan_profile.avatar_url);
          }
        }
      });
    }
    loadWalletData();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleDownloadStatement = () => {
    if (transactions.length === 0) {
      showToast("No wallet transactions available to export yet.");
      return;
    }
    const headers = ["Date", "Reference", "Description", "Type", "Amount (NGN)", "Status"];
    const rows = transactions.map((tx) => [
      tx.date,
      tx.reference,
      `"${(tx.title || "").replace(/"/g, '""')}"`,
      tx.category,
      String(tx.amount),
      tx.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `akure-handiconnect-wallet-statement.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("✓ Wallet statement downloaded (CSV).");
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(withdrawAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showToast("Please enter a valid withdrawal amount.");
      return;
    }
    if (amountNum > balance) {
      showToast("Insufficient wallet balance.");
      return;
    }
    if (!bankName.trim() || !accountNumber.trim() || !accountName.trim()) {
      showToast("Please enter your Nigerian bank name, account number, and account name.");
      return;
    }
    if (!tokenStorage.getAccessToken()) {
      showToast("Please sign in to request a payout.");
      return;
    }

    setIsWithdrawing(true);
    const res = await api.wallet.withdraw({
      amount: amountNum,
      bank_name: bankName.trim(),
      account_number: accountNumber.trim(),
      account_name: accountName.trim(),
    });
    setIsWithdrawing(false);
    if (res.error) {
      showToast(res.error);
      return;
    }

    if (res.data?.wallet) {
      setBalance(Number(res.data.wallet.available_balance));
      setBankName(res.data.wallet.bank_name || bankName.trim());
      setAccountNumber(res.data.wallet.account_number || accountNumber.trim());
      setAccountName(res.data.wallet.account_name || accountName.trim());
    }
    const createdTx = res.data?.transaction;
    if (createdTx) {
      const newTx: Transaction = {
        id: String(createdTx.id),
        title: createdTx.description || "Bank Transfer Withdrawal",
        category: "debit",
        amount: Number(createdTx.amount || amountNum),
        date: new Date(createdTx.created_at || Date.now()).toLocaleDateString(),
        reference: createdTx.reference,
        status:
          createdTx.status === "completed"
            ? "completed"
            : createdTx.status === "failed"
            ? "failed"
            : "pending",
        recipientOrClient: "Bank Payout",
      };
      setTransactions((prev) => [newTx, ...prev]);
    }
    setWithdrawAmount("");
    setIsWithdrawModalOpen(false);
    showToast(`✓ ₦${amountNum.toLocaleString()} withdrawal requested!`);
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (filterType === "all") return true;
    return tx.category === filterType;
  });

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
              Artisan Wallet
            </h1>
            <span className="text-[9.5px] font-semibold text-[#64748B]">
              Earnings & Bank Payouts • Akure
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

        {walletError && (
          <div className="mt-2 bg-red-50 border border-red-200 rounded-2xl p-2.5 flex items-center justify-between text-[11px] text-red-700 font-semibold">
            <span>{walletError}</span>
            <button
              type="button"
              onClick={loadWalletData}
              className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* =========================================================================
            2. PRIMARY WALLET BALANCE CARD (Premium Dark Navy)
            ========================================================================= */}
        <div className="relative w-full rounded-[24px] bg-gradient-to-br from-[#0A192F] via-[#0E2442] to-[#071324] text-white p-4.5 mt-2.5 shadow-lg shadow-[#0A192F]/20 overflow-hidden border border-[#1E2E48]">
          {/* Subtle Ambient Glow */}
          <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-[#EA580C]/15 blur-2xl pointer-events-none" />

          {/* Top row: Label & Security badge */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-white/70 uppercase tracking-wider">
              Available Balance
            </span>
            <div className="inline-flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-full text-[9px] font-semibold text-[#34D399]">
              <ShieldCheck className="w-3 h-3 text-[#34D399]" />
              <span>Secured Payouts</span>
            </div>
          </div>

          {/* Balance Amount */}
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-[28px] font-extrabold text-white tracking-tight leading-none">
              ₦{balance.toLocaleString()}
            </span>
            <span className="text-[11px] font-semibold text-white/60">.00</span>
          </div>

          {/* Pending Escrow Info */}
          <div className="flex items-center gap-1.5 mt-1.5 text-[10.5px] text-white/80">
            <Clock className="w-3 h-3 text-[#FF8617]" />
            <span>
              Pending Escrow: <strong className="text-white">₦{pendingBalance.toLocaleString()}</strong> (Released upon job sign-off)
            </span>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            {/* Withdraw Button */}
            <button
              type="button"
              onClick={() => setIsWithdrawModalOpen(true)}
              className="bg-[#EA580C] hover:bg-[#C2410C] active:scale-95 text-white text-[12px] font-bold py-2 px-3 rounded-xl shadow-md shadow-[#EA580C]/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Withdraw to Bank</span>
            </button>

            {/* Payout Settings / Statement */}
            <button
              type="button"
              onClick={handleDownloadStatement}
              className="bg-white/10 hover:bg-white/15 active:scale-95 text-white text-[12px] font-bold py-2 px-3 rounded-xl border border-white/15 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Statement</span>
            </button>
          </div>
        </div>

        {/* =========================================================================
            3. LINKED BANK ACCOUNT CARD
            ========================================================================= */}
        <div className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4FE] text-[#2563EB] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1">
                <span className="text-[12.5px] font-extrabold text-[#06203D]">
                  {bankName || "No Payout Bank Saved"}
                </span>
                {bankName && accountNumber && (
                  <span className="text-[9px] bg-[#E6F9F0] text-[#10B981] font-extrabold px-1.5 py-0.2 rounded">
                    Saved
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[#64748B] font-medium mt-0.5">
                {accountNumber
                  ? `${accountNumber} — ${accountName || artisanName || "Account Holder"}`
                  : "Set your bank details when requesting a withdrawal"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsWithdrawModalOpen(true)}
            className="text-[#64748B] hover:text-[#06203D] p-1 cursor-pointer"
            aria-label="Edit Payout Bank"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* =========================================================================
            4. PERFORMANCE SUMMARY STRIP (Jobs, All-time, Platform Fee)
            ========================================================================= */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <div className="bg-white rounded-2xl p-2.5 border border-[#F0F2F5] shadow-2xs flex flex-col items-center text-center">
            <span className="text-[12px] font-extrabold text-[#06203D] leading-tight">
              ₦{balance.toLocaleString()}
            </span>
            <span className="text-[8.5px] text-[#64748B] font-semibold mt-0.5">
              Available
            </span>
          </div>

          <div className="bg-white rounded-2xl p-2.5 border border-[#F0F2F5] shadow-2xs flex flex-col items-center text-center">
            <span className="text-[12px] font-extrabold text-[#10B981] leading-tight">
              {transactions.filter((t) => t.category === "credit").length} Jobs
            </span>
            <span className="text-[8.5px] text-[#64748B] font-semibold mt-0.5">
              Completed & Paid
            </span>
          </div>

          <div className="bg-white rounded-2xl p-2.5 border border-[#F0F2F5] shadow-2xs flex flex-col items-center text-center">
            <span className="text-[12px] font-extrabold text-[#EA580C] leading-tight">
              ₦{pendingBalance.toLocaleString()}
            </span>
            <span className="text-[8.5px] text-[#64748B] font-semibold mt-0.5">
              Pending Escrow
            </span>
          </div>
        </div>

        {/* =========================================================================
            5. TRANSACTION HISTORY & FILTERS
            ========================================================================= */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <h3 className="text-[13.5px] font-extrabold text-[#06203D] tracking-tight">
              Recent Transactions
            </h3>
            <span className="text-[10px] text-[#64748B] font-medium">
              {filteredTransactions.length} Activity Records
            </span>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={`px-3 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition-all cursor-pointer ${
                filterType === "all"
                  ? "bg-[#0A192F] text-white shadow-2xs"
                  : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
              }`}
            >
              All Records
            </button>
            <button
              type="button"
              onClick={() => setFilterType("credit")}
              className={`px-3 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition-all cursor-pointer ${
                filterType === "credit"
                  ? "bg-[#10B981] text-white shadow-2xs"
                  : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
              }`}
            >
              Job Payouts (+)
            </button>
            <button
              type="button"
              onClick={() => setFilterType("debit")}
              className={`px-3 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition-all cursor-pointer ${
                filterType === "debit"
                  ? "bg-[#EA580C] text-white shadow-2xs"
                  : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-gray-50 shadow-2xs"
              }`}
            >
              Withdrawals (-)
            </button>
          </div>

          {/* Transaction Cards List */}
          <div className="flex flex-col gap-2 mt-2">
            {filteredTransactions.length > 0 ? (
              filteredTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="bg-white rounded-2xl p-3 border border-[#F0F2F5] shadow-2xs flex items-center justify-between hover:border-[#E2E8F0] transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-1">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                        tx.category === "credit"
                          ? "bg-[#E6F9F0] text-[#10B981]"
                          : "bg-[#FEECEB] text-[#EA580C]"
                      }`}
                    >
                      {tx.category === "credit" ? (
                        <ArrowDownLeft className="w-4 h-4 stroke-[2.5]" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                      )}
                    </div>

                    <div className="flex flex-col min-w-0">
                      <span className="text-[12.5px] font-extrabold text-[#06203D] truncate leading-tight">
                        {tx.title}
                      </span>
                      <span className="text-[9.5px] text-[#64748B] truncate mt-0.5">
                        {tx.recipientOrClient}
                      </span>
                      <span className="text-[8.5px] text-[#94A3B8] leading-none mt-0.5">
                        {tx.date} • {tx.reference}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-[13px] font-extrabold block leading-tight ${
                        tx.category === "credit"
                          ? "text-[#10B981]"
                          : "text-[#06203D]"
                      }`}
                    >
                      {tx.category === "credit" ? "+" : "-"}₦
                      {tx.amount.toLocaleString()}
                    </span>
                    <span
                      className={`text-[8.5px] font-bold block mt-0.5 capitalize ${
                        tx.status === "completed"
                          ? "text-[#10B981]"
                          : tx.status === "failed"
                          ? "text-[#DC2626]"
                          : "text-[#D97706]"
                      }`}
                    >
                      {tx.status === "completed"
                        ? "Successful"
                        : tx.status === "failed"
                        ? "Failed"
                        : "Pending"}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-2xl p-6 text-center border border-[#F0F2F5] shadow-2xs flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#EEF4FE] text-[#2563EB] flex items-center justify-center mb-2">
                  <Wallet className="w-5 h-5" />
                </div>
                <h4 className="text-[12.5px] font-bold text-[#06203D]">No transactions yet</h4>
                <p className="text-[10px] text-[#64748B] mt-0.5 max-w-[240px]">
                  Completed jobs and bank transfer payouts will appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          6. INSTANT WITHDRAWAL MODAL / BOTTOM SHEET
          ========================================================================= */}
      {isWithdrawModalOpen && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-end justify-center z-40 animate-fade-in">
          <div className="w-full bg-white rounded-t-[28px] p-4.5 shadow-2xl border-t border-[#E5E7EB] flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-[#F0F2F5] pb-2">
              <div>
                <span className="text-[9.5px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Instant Bank Payout
                </span>
                <h3 className="text-[14.5px] font-extrabold text-[#06203D]">
                  Withdraw to Your Bank
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] hover:text-[#06203D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWithdraw} className="flex flex-col gap-2.5">
              {/* Editable Bank Destination */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. GTBank / Access"
                      className="w-full h-8 px-2.5 bg-white border border-[#E2E8F0] rounded-lg text-[11px] font-semibold text-[#06203D] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                      Account Number
                    </label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="10-digit NUBAN"
                      maxLength={10}
                      className="w-full h-8 px-2.5 bg-white border border-[#E2E8F0] rounded-lg text-[11px] font-semibold text-[#06203D] outline-none focus:border-[#EA580C]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#374151] block mb-0.5">
                    Account Name
                  </label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder={artisanName || "Account holder name"}
                    className="w-full h-8 px-2.5 bg-white border border-[#E2E8F0] rounded-lg text-[11px] font-semibold text-[#06203D] outline-none focus:border-[#EA580C]"
                    required
                  />
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-[#374151]">
                    Amount to Withdraw (₦ NGN)
                  </label>
                  <span className="text-[10px] text-[#64748B]">
                    Max: ₦{balance.toLocaleString()}
                  </span>
                </div>

                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-[14px] font-bold text-[#64748B]">
                    ₦
                  </span>
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full h-[42px] pl-7 pr-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[14px] font-extrabold text-[#06203D] outline-none focus:border-[#EA580C]"
                    required
                  />
                </div>

                {/* Preset Chips */}
                <div className="flex items-center gap-1.5 mt-2">
                  {[20000, 50000, 100000, balance].map((val, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setWithdrawAmount(String(val))}
                      className="px-2 py-0.5 bg-gray-100 hover:bg-[#EEF4FE] hover:text-[#2563EB] rounded-md text-[10px] font-bold text-[#475569] transition-colors cursor-pointer"
                    >
                      {val === balance ? "All" : `₦${(val / 1000).toFixed(0)}k`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fee notice */}
              <div className="flex items-center justify-between text-[10px] text-[#64748B] pt-1">
                <span>Processing Fee:</span>
                <span className="text-[#10B981] font-bold">₦0.00 (Free)</span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isWithdrawing}
                className="w-full h-[44px] bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 active:scale-95 text-white text-[12.5px] font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1"
              >
                <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {isWithdrawing
                    ? "Submitting Payout..."
                    : `Confirm & Request ₦${Number(withdrawAmount || 0).toLocaleString()}`}
                </span>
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
          7. FIXED ARTISAN BOTTOM NAVIGATION BAR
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
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#EA580C]"
        >
          <Wallet className="w-4 h-4 stroke-[2.4] text-[#EA580C]" />
          <span className="text-[9.5px] font-extrabold text-[#EA580C]">
            Wallet
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (onNavigate) onNavigate("artisan-kyc");
            else showToast("Artisan KYC Profile: National ID Verified ✔");
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer transition-colors text-[#6B7280] hover:text-[#06203D]"
        >
          <User className="w-4 h-4 stroke-[2]" />
          <span className="text-[9.5px] font-medium">KYC Profile</span>
        </button>
      </div>
    </div>
  );
}
