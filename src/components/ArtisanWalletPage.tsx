"use client";

import React, { useEffect, useState } from "react";
import { api, tokenStorage } from "@/lib/api";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Building2,
  Clock,
  Download,
  FileText,
  ShieldCheck,
  User,
  Wallet,
  X,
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
    link.download = "akure-handiconnect-wallet-statement.csv";
    link.click();
    URL.revokeObjectURL(url);
    showToast("Wallet statement downloaded (CSV).");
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
      showToast("Please enter your bank name, account number, and account name.");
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
      };
      setTransactions((prev) => [newTx, ...prev]);
    }
    setWithdrawAmount("");
    setIsWithdrawModalOpen(false);
    showToast(`₦${amountNum.toLocaleString()} withdrawal requested.`);
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (filterType === "all") return true;
    return tx.category === filterType;
  });

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] relative min-h-full">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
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
                Artisan Wallet
              </h1>
              <p className="text-[12.5px] text-[#64748B]">
                Earnings, bank payout destination, and ledger history
              </p>
            </div>
          </div>
        </header>

        {walletError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between text-[12.5px] text-red-700 font-semibold">
            <span>{walletError}</span>
            <button
              type="button"
              onClick={loadWalletData}
              className="px-3 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Top Summary Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Balance Card */}
          <section className="lg:col-span-7 rounded-2xl bg-[#0A192F] text-white p-6 border border-[#1E2E48] flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-bold uppercase tracking-wider text-white/65">
                Available Balance
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#34D399]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Ledger Protected
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums">
                ₦{balance.toLocaleString()}
              </div>
              <p className="text-[12.5px] text-white/75 flex items-center gap-1.5 mt-2">
                <Clock className="w-3.5 h-3.5 text-[#FF8617]" />
                Pending Escrow: <strong className="text-white tabular-nums">₦{pendingBalance.toLocaleString()}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(true)}
                className="h-10 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Withdraw to Bank</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadStatement}
                className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Statement (CSV)</span>
              </button>
            </div>
          </section>

          {/* Bank Destination & Quick Counts */}
          <section className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#64748B]">
                  Payout Bank Account
                </span>
                <button
                  type="button"
                  onClick={() => setIsWithdrawModalOpen(true)}
                  className="text-[12px] font-bold text-[#EA580C] hover:underline cursor-pointer"
                >
                  {bankName ? "Edit" : "Add Bank"}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EEF4FE] text-[#2563EB] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-extrabold text-[#0A192F] truncate">
                    {bankName || "No Payout Bank Saved"}
                  </div>
                  <div className="text-[12px] text-[#64748B] truncate">
                    {accountNumber
                      ? `${accountNumber} · ${accountName || artisanName}`
                      : "Set your bank details when requesting a withdrawal"}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0]">
                <span className="text-[11px] font-semibold text-[#64748B]">Credits Logged</span>
                <div className="text-xl font-extrabold text-[#15803D] mt-1 tabular-nums">
                  {transactions.filter((t) => t.category === "credit").length}
                </div>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0]">
                <span className="text-[11px] font-semibold text-[#64748B]">Withdrawals</span>
                <div className="text-xl font-extrabold text-[#0A192F] mt-1 tabular-nums">
                  {transactions.filter((t) => t.category === "debit").length}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Ledger Section */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[16px] font-extrabold text-[#0A192F]">
              Transaction History
            </h2>
            <div className="flex items-center gap-1.5">
              {(["all", "credit", "debit"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilterType(type)}
                  className={`px-3 py-1 rounded-lg text-[12px] font-semibold capitalize cursor-pointer ${
                    filterType === type
                      ? "bg-[#0A192F] text-white"
                      : "bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0]"
                  }`}
                >
                  {type === "all" ? "All" : type === "credit" ? "Credits" : "Withdrawals"}
                </button>
              ))}
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Wallet className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <p className="text-[13.5px] font-bold text-[#0A192F]">No transactions yet</p>
              <p className="text-[12px] text-[#64748B]">
                Completed jobs and withdrawal requests will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {filteredTransactions.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        tx.category === "credit"
                          ? "bg-[#E6F9F0] text-[#15803D]"
                          : "bg-[#FFF4E8] text-[#EA580C]"
                      }`}
                    >
                      {tx.category === "credit" ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[#0A192F] truncate">
                        {tx.title}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {tx.date} · Ref: {tx.reference}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-[14px] font-extrabold tabular-nums ${
                        tx.category === "credit" ? "text-[#15803D]" : "text-[#0A192F]"
                      }`}
                    >
                      {tx.category === "credit" ? "+" : "-"}₦{tx.amount.toLocaleString()}
                    </div>
                    <span
                      className={`text-[11px] font-bold capitalize ${
                        tx.status === "completed"
                          ? "text-[#15803D]"
                          : tx.status === "failed"
                          ? "text-red-600"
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
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Withdraw Modal */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider">
                  Bank Payout
                </span>
                <h3 className="text-[16px] font-extrabold text-[#0A192F]">
                  Withdraw to Your Bank
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-3">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-[#374151] block mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. GTBank"
                      className="w-full h-9 px-2.5 bg-white border border-[#E2E8F0] rounded-lg text-[12px] text-[#0A192F]"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#374151] block mb-1">
                      Account Number
                    </label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="10-digit NUBAN"
                      maxLength={10}
                      className="w-full h-9 px-2.5 bg-white border border-[#E2E8F0] rounded-lg text-[12px] text-[#0A192F]"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#374151] block mb-1">
                    Account Name
                  </label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder={artisanName || "Account holder name"}
                    className="w-full h-9 px-2.5 bg-white border border-[#E2E8F0] rounded-lg text-[12px] text-[#0A192F]"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11.5px] mb-1">
                  <label className="font-bold text-[#374151]">Amount (₦ NGN)</label>
                  <span className="text-[#64748B]">Available: ₦{balance.toLocaleString()}</span>
                </div>
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="e.g. 25000"
                  className="w-full h-11 px-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[15px] font-bold text-[#0A192F]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isWithdrawing}
                className="w-full h-10 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[13px] font-bold rounded-xl cursor-pointer"
              >
                {isWithdrawing
                  ? "Submitting..."
                  : `Confirm & Request ₦${Number(withdrawAmount || 0).toLocaleString()}`}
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
          className="flex flex-col items-center gap-0.5 text-[#EA580C] cursor-pointer"
        >
          <Wallet className="w-4 h-4" />
          <span className="text-[10.5px] font-bold">Wallet</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.("artisan-kyc")}
          className="flex flex-col items-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <User className="w-4 h-4" />
          <span className="text-[10.5px] font-semibold">KYC Profile</span>
        </button>
      </div>
    </div>
  );
}
