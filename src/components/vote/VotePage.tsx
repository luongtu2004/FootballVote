'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import {
  Users, Clock, MapPin, DollarSign, Share2,
  CheckCircle, Loader2, QrCode, ChevronDown, ChevronUp, Trophy, Shirt, X, Banknote
} from 'lucide-react';
import { toast } from '@/components/ui/Toast';
import Button from '@/components/ui/Button';
import type { MatchWithParticipants, Participant } from '@/lib/types';
import { formatVND, formatDateTime, generateVietQRUrl, generateTransferNote, getMatchVoteUrl } from '@/lib/utils';
import { getTranslations } from '@/lib/i18n';

interface VotePageProps {
  matchId: string;
}

export default function VotePage({ matchId }: VotePageProps) {
  const [matchData, setMatchData] = useState<MatchWithParticipants | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [participantName, setParticipantName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [registeredSelf, setRegisteredSelf] = useState<Participant | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showCostBreakdown, setShowCostBreakdown] = useState(true);
  const [paymentModal, setPaymentModal] = useState<Participant | null>(null);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const fetchMatch = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetch(`/api/vote/${matchId}`);
      const data = await res.json();
      if (data.success) {
        setMatchData(data.data);
        setError('');
      } else {
        setError(data.error || 'Không tìm thấy trận đấu');
      }
    } catch {
      if (!silent) setError('Lỗi kết nối. Vui lòng thử lại.');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [matchId]);

  // Initial load
  useEffect(() => {
    fetchMatch();
  }, [fetchMatch]);

  // Real-time polling every 10 seconds
  useEffect(() => {
    pollRef.current = setInterval(() => fetchMatch(true), 10000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchMatch]);

  const t = getTranslations(matchData?.language || 'vi');
  const primaryColor = matchData?.branding.primaryColor || '#10b981';
  const secondaryColor = matchData?.branding.secondaryColor || '#059669';

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = participantName.trim();
    if (!name) return;

    setIsRegistering(true);
    try {
      const res = await fetch(`/api/vote/${matchId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(t('vote.registerSuccess'));
        setRegisteredSelf(data.data.participant);
        setParticipantName('');
        // Update local state immediately
        setMatchData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            participants: [...prev.participants, data.data.participant],
            totalCost: data.data.totalCost,
            costPerPerson: data.data.costPerPerson,
          };
        });
        setShowQR(true);
        setTimeout(() => {
          document.getElementById('qr-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 300);
      } else if (res.status === 409) {
        toast.error(t('vote.duplicateName'));
      } else if (res.status === 403) {
        toast.error(t('vote.matchClosed'));
      } else {
        toast.error(data.error || 'Đăng ký thất bại!');
      }
    } catch {
      toast.error('Lỗi kết nối!');
    } finally {
      setIsRegistering(false);
    }
  };

  const shareLink = () => {
    const url = getMatchVoteUrl(matchId);
    if (navigator.share) {
      navigator.share({ title: matchData?.name || 'Football Vote', url });
    } else {
      navigator.clipboard.writeText(url);
      toast.success(t('vote.shareLinkCopied'));
    }
  };

  const handleConfirmPayment = async (participant: Participant) => {
    setIsConfirmingPayment(true);
    try {
      const res = await fetch(`/api/vote/${matchId}/participants/${participant.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'confirm_paid' }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('✅ Đã xác nhận chuyển khoản! Admin sẽ kiểm tra.');
        setMatchData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            participants: prev.participants.map(p =>
              p.id === participant.id ? { ...p, hasPaid: true } : p
            ),
          };
        });
        setPaymentModal(prev => prev ? { ...prev, hasPaid: true } : prev);
      } else {
        toast.error('Lỗi xác nhận thanh toán!');
      }
    } catch {
      toast.error('Lỗi kết nối!');
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-400">Đang tải dữ liệu trận đấu...</p>
        </div>
      </div>
    );
  }

  if (error || !matchData) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center space-y-4 max-w-sm mx-auto px-4">
          <div className="text-5xl">😢</div>
          <h1 className="text-xl font-bold text-white">Không tìm thấy trận đấu</h1>
          <p className="text-gray-400 text-sm">{error || 'Link có thể đã hết hạn hoặc không tồn tại.'}</p>
        </div>
      </div>
    );
  }

  const isClosed = matchData.status === 'closed';
  const hasPaymentInfo = !!(matchData.payment.bankCode || matchData.payment.accountNumber);
  // Determine which QR to show: custom upload takes priority over VietQR
  const hasCustomQr = !!matchData.payment.customQrImage;
  const vietQRUrl = !hasCustomQr && hasPaymentInfo
    ? generateVietQRUrl({
      bankCode: matchData.payment.bankCode,
      accountNumber: matchData.payment.accountNumber,
      amount: matchData.costPerPerson,
      description: generateTransferNote(matchData.name, registeredSelf?.name || matchData.name),
      accountName: matchData.payment.accountHolder,
    })
    : null;
  // Show QR section ONLY after the user registers
  const shouldShowPayment = hasPaymentInfo && showQR && registeredSelf;

  return (
    <div className="min-h-screen bg-gray-950 text-white" style={{ '--primary': primaryColor, '--secondary': secondaryColor } as React.CSSProperties}>
      {/* Dynamic background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full blur-3xl opacity-20"
          style={{ backgroundColor: primaryColor }} />
        <div className="absolute bottom-0 -left-40 w-96 h-96 rounded-full blur-3xl opacity-10"
          style={{ backgroundColor: secondaryColor }} />
      </div>

      {/* Header */}
      <header className="relative border-b border-gray-800/50 bg-gray-900/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {matchData.branding.logoUrl ? (
              <Image src={matchData.branding.logoUrl} alt="Logo" width={36} height={36} className="rounded-xl object-contain" />
            ) : (
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                style={{ backgroundColor: primaryColor + '30', border: `1px solid ${primaryColor}50` }}>
                ⚽
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-bold text-white text-sm leading-tight truncate">{matchData.name}</h1>
              <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs mt-0.5
                ${isClosed ? 'bg-gray-700/50 text-gray-400' : 'text-white'}`}
                style={!isClosed ? { backgroundColor: primaryColor + '25', color: primaryColor } : {}}
              >
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: isClosed ? '#6b7280' : primaryColor }} />
                {isClosed ? 'Đã đóng đăng ký' : 'Đang mở đăng ký'}
              </div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={shareLink} leftIcon={<Share2 size={14} />}>
            <span className="hidden sm:inline">Chia sẻ</span>
          </Button>
        </div>
      </header>

      <div className="relative max-w-2xl mx-auto px-4 py-6 space-y-5">
        {/* Match Info Card */}
        <div className="bg-gray-900/80 border border-gray-700/50 rounded-2xl p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl" style={{ backgroundColor: primaryColor + '15', border: `1px solid ${primaryColor}30` }}>
                <Clock size={16} style={{ color: primaryColor }} />
              </div>
              <div>
                <p className="text-xs text-gray-500">Thời gian</p>
                <p className="text-sm text-gray-200 font-medium">{formatDateTime(matchData.datetime)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl" style={{ backgroundColor: primaryColor + '15', border: `1px solid ${primaryColor}30` }}>
                <MapPin size={16} style={{ color: primaryColor }} />
              </div>
              <div>
                <p className="text-xs text-gray-500">Địa điểm</p>
                <p className="text-sm text-gray-200 font-medium">{matchData.location}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Cost Breakdown */}
        <div className="bg-gray-900/80 border border-gray-700/50 rounded-2xl overflow-hidden">
          <button
            type="button"
            className="w-full flex items-center justify-between p-5 hover:bg-gray-800/30 transition-colors"
            onClick={() => setShowCostBreakdown(!showCostBreakdown)}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl" style={{ backgroundColor: primaryColor + '15', border: `1px solid ${primaryColor}30` }}>
                <DollarSign size={16} style={{ color: primaryColor }} />
              </div>
              <span className="font-semibold text-white">Chi tiết chi phí</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold" style={{ color: primaryColor }}>
                {formatVND(matchData.totalCost)}
              </span>
              {showCostBreakdown ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
            </div>
          </button>

          {showCostBreakdown && (
            <div className="px-5 pb-5 space-y-3 border-t border-gray-700/30 pt-4">
              {[
                { label: '🏟️ Giá sân', value: matchData.costs.fieldCost, icon: Trophy },
                { label: '👕 Giá áo', value: matchData.costs.jerseysCost, icon: Shirt },
                { label: '⚽ Giá bóng', value: matchData.costs.ballCost, icon: Trophy },
                { label: '➕ Phụ phí', value: matchData.costs.otherCosts, icon: DollarSign },
              ].filter((item) => item.value > 0).map((item) => (
                <div key={item.label} className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">{item.label}</span>
                  <span className="text-gray-200 font-medium">{formatVND(item.value)}</span>
                </div>
              ))}
              <div className="pt-3 border-t border-gray-700/50">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">Tổng cộng</span>
                  <span className="font-bold text-lg" style={{ color: primaryColor }}>{formatVND(matchData.totalCost)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Per-person cost */}
        <div className="rounded-2xl p-5 text-center border" style={{
          background: `linear-gradient(135deg, ${primaryColor}20, ${secondaryColor}20)`,
          borderColor: primaryColor + '40',
        }}>
          <p className="text-sm text-gray-300 mb-1">
            <Users size={14} className="inline mr-1" />
            {matchData.participants.length} người đăng ký → Mỗi người đóng:
          </p>
          <p className="text-4xl font-black" style={{ color: primaryColor }}>
            {matchData.participants.length > 0 ? formatVND(matchData.costPerPerson) : '—'}
          </p>
          {matchData.participants.length === 0 && (
            <p className="text-xs text-gray-500 mt-1">Chưa có ai đăng ký</p>
          )}
        </div>

        {/* Register Form */}
        {!isClosed ? (
          <div className="bg-gray-900/80 border border-gray-700/50 rounded-2xl p-5">
            <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
              <span style={{ color: primaryColor }}>✋</span>
              Đăng ký tham gia
            </h2>
            <form onSubmit={handleRegister} className="flex gap-3">
              <input
                ref={inputRef}
                type="text"
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
                placeholder="VD: Tus - Số 24"
                className="flex-1 bg-gray-800/50 border border-gray-700/50 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 transition-all"
                style={{ '--tw-ring-color': primaryColor + '50' } as React.CSSProperties}
                onFocus={(e) => (e.target.style.borderColor = primaryColor + '70')}
                onBlur={(e) => (e.target.style.borderColor = '')}
                disabled={isRegistering}
                maxLength={50}
                id="participant-name-input"
              />
              <button
                type="submit"
                disabled={isRegistering || !participantName.trim()}
                className="px-5 py-3 rounded-xl font-medium text-sm text-white flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: primaryColor }}
              >
                {isRegistering ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                <span className="hidden sm:inline">Đăng ký</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-5 text-center">
            <p className="text-red-400 font-medium">🔒 Trận đấu này đã đóng đăng ký</p>
          </div>
        )}

        {/* ── Payment & QR Section ── */}
        {shouldShowPayment && (
          <div
            id="qr-section"
            className="bg-gray-900/80 border rounded-2xl overflow-hidden"
            style={{ borderColor: primaryColor + '40' }}
          >
            {/* Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-gray-700/30"
              style={{ background: `linear-gradient(to right, ${primaryColor}12, transparent)` }}
            >
              <h3 className="font-semibold text-white flex items-center gap-2">
                <QrCode size={16} style={{ color: primaryColor }} />
                Thanh toán
              </h3>
              {/* QR source badge */}
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${hasCustomQr
                  ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                  : 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                }`}>
                {hasCustomQr ? '📷 QR từ NH' : '⚡ VietQR tự động'}
              </span>
            </div>

            <div className="p-5 space-y-4">
              {/* QR image */}
              <div className="flex justify-center">
                <div className="relative">
                  <div className="p-2.5 bg-white rounded-2xl shadow-xl inline-block">
                    {hasCustomQr ? (
                      /* Admin-uploaded QR image */
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={matchData.payment.customQrImage!}
                        alt="QR Chuyển khoản"
                        className="w-52 h-52 object-contain block rounded-xl"
                      />
                    ) : vietQRUrl ? (
                      /* Auto-generated VietQR */
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={vietQRUrl}
                        alt="VietQR Payment Code"
                        width={220}
                        height={280}
                        className="block"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                          const el = document.getElementById('qr-fallback');
                          if (el) el.removeAttribute('hidden');
                        }}
                      />
                    ) : null}
                    <div id="qr-fallback" hidden
                      className="w-52 h-52 flex flex-col items-center justify-center text-gray-400 gap-2">
                      <QrCode size={40} className="opacity-30" />
                      <span className="text-xs text-center">QR không khả dụng</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bank info grid */}
              <div className="space-y-2">
                {matchData.payment.bankName && (
                  <div className="flex items-center justify-between bg-gray-800/60 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-gray-400">🏦 Ngân hàng</span>
                    <span className="text-sm text-white font-semibold">
                      {matchData.payment.bankName}
                      {matchData.payment.bankCode && (
                        <span className="ml-1.5 text-xs text-gray-400 font-normal">({matchData.payment.bankCode})</span>
                      )}
                    </span>
                  </div>
                )}
                {matchData.payment.accountNumber && (
                  <div className="flex items-center justify-between bg-gray-800/60 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-gray-400">💳 Số tài khoản</span>
                    <span className="text-sm text-white font-mono font-bold tracking-wider">
                      {matchData.payment.accountNumber}
                    </span>
                  </div>
                )}
                {matchData.payment.accountHolder && (
                  <div className="flex items-center justify-between bg-gray-800/60 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-gray-400">👤 Chủ tài khoản</span>
                    <span className="text-sm text-white font-semibold">{matchData.payment.accountHolder}</span>
                  </div>
                )}
                <div className="flex items-center justify-between rounded-xl px-4 py-2.5"
                  style={{ backgroundColor: primaryColor + '15', border: `1px solid ${primaryColor}30` }}>
                  <span className="text-xs" style={{ color: primaryColor }}>💰 Số tiền mỗi người</span>
                  <span className="text-base font-black" style={{ color: primaryColor }}>
                    {formatVND(matchData.costPerPerson)}
                  </span>
                </div>
                {/* Transfer note — only show for the person who just registered */}
                {registeredSelf && (
                  <div className="flex items-center justify-between bg-gray-800/60 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-gray-400">📝 Nội dung CK</span>
                    <span className="text-xs text-white font-mono text-right">
                      {generateTransferNote(matchData.name, registeredSelf.name)}
                    </span>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* Participants List */}
        <div className="bg-gray-900/80 border border-gray-700/50 rounded-2xl overflow-hidden">
          <div className="p-5 flex items-center justify-between border-b border-gray-700/30">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <Users size={16} style={{ color: primaryColor }} />
              Danh sách đã đăng ký
            </h2>
            <span className="text-sm font-bold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: primaryColor + '20', color: primaryColor }}>
              {matchData.participants.length} người
            </span>
          </div>

          {matchData.participants.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-3xl mb-2">👋</div>
              <p className="text-gray-400 text-sm">Chưa có ai đăng ký. Hãy là người đầu tiên!</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-700/30">
              {matchData.participants.map((p, idx) => {
                const isSelf = registeredSelf?.id === p.id;
                return (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between px-5 py-3.5 transition-all cursor-pointer group
                      ${isSelf ? 'bg-emerald-500/5' : 'hover:bg-gray-800/40'}`}
                    onClick={() => setPaymentModal(p)}
                    title="Bấm để xem thông tin thanh toán"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white"
                        style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}>
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-white flex items-center gap-2">
                          {p.name}
                          {isSelf && (
                            <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ backgroundColor: primaryColor + '20', color: primaryColor }}>
                              Bạn
                            </span>
                          )}
                          {p.hasPaid && (
                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <CheckCircle size={10} /> Đã thanh toán
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(p.registeredAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-bold" style={{ color: primaryColor }}>
                          {formatVND(matchData.costPerPerson)}
                        </p>
                        <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">Bấm để TT</p>
                      </div>
                      <Banknote size={16} className="text-gray-600 group-hover:text-emerald-400 transition-colors flex-shrink-0" />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-600 py-4">
          ⚽ Powered by FootballVote • Cập nhật tự động mỗi 10 giây
        </p>
      </div>

      {/* ── Payment Modal (click on name) ── */}
      {paymentModal && matchData && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setPaymentModal(null); }}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setPaymentModal(null)} />

          {/* Modal card */}
          <div className="relative w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl"
            style={{ background: 'linear-gradient(145deg, #111827, #0f172a)', border: `1px solid ${primaryColor}40` }}>

            {/* Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-gray-700/40"
              style={{ background: `linear-gradient(to right, ${primaryColor}18, transparent)` }}>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: primaryColor + '25', border: `1px solid ${primaryColor}40` }}>
                  <QrCode size={16} style={{ color: primaryColor }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Thanh toán</p>
                  <p className="text-xs text-gray-400">{paymentModal.name}</p>
                </div>
              </div>
              <button onClick={() => setPaymentModal(null)}
                className="w-8 h-8 rounded-xl flex items-center justify-center bg-gray-800/60 hover:bg-gray-700/60 transition-colors">
                <X size={15} className="text-gray-400" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Amount highlight */}
              <div className="text-center py-3 rounded-2xl" style={{ background: `linear-gradient(135deg, ${primaryColor}20, ${primaryColor}10)`, border: `1px solid ${primaryColor}30` }}>
                <p className="text-xs text-gray-400 mb-1">Số tiền cần chuyển</p>
                <p className="text-3xl font-black" style={{ color: primaryColor }}>{formatVND(matchData.costPerPerson)}</p>
              </div>

              {/* QR image */}
              {(matchData.payment.customQrImage || (matchData.payment.bankCode && matchData.payment.accountNumber)) && (
                <div className="flex justify-center">
                  <div className="p-2.5 bg-white rounded-2xl shadow-xl inline-block">
                    {matchData.payment.customQrImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={matchData.payment.customQrImage} alt="QR" className="w-44 h-44 object-contain rounded-xl block" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={generateVietQRUrl({
                          bankCode: matchData.payment.bankCode,
                          accountNumber: matchData.payment.accountNumber,
                          amount: matchData.costPerPerson,
                          description: generateTransferNote(matchData.name, paymentModal.name),
                          accountName: matchData.payment.accountHolder,
                        })}
                        alt="VietQR"
                        className="w-44 block"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Bank info */}
              <div className="space-y-2">
                {matchData.payment.bankName && (
                  <div className="flex items-center justify-between bg-gray-800/60 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-gray-400">🏦 Ngân hàng</span>
                    <span className="text-sm text-white font-semibold">{matchData.payment.bankName}</span>
                  </div>
                )}
                {matchData.payment.accountNumber && (
                  <div className="flex items-center justify-between bg-gray-800/60 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-gray-400">💳 Số tài khoản</span>
                    <button
                      className="text-sm text-white font-mono font-bold tracking-wider hover:text-emerald-400 transition-colors"
                      onClick={() => { navigator.clipboard.writeText(matchData.payment.accountNumber); toast.success('Đã copy STK!'); }}
                    >
                      {matchData.payment.accountNumber}
                    </button>
                  </div>
                )}
                {matchData.payment.accountHolder && (
                  <div className="flex items-center justify-between bg-gray-800/60 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-gray-400">👤 Chủ tài khoản</span>
                    <span className="text-sm text-white font-semibold">{matchData.payment.accountHolder}</span>
                  </div>
                )}
                <div className="flex items-center justify-between bg-gray-800/60 rounded-xl px-4 py-2.5">
                  <span className="text-xs text-gray-400">📝 Nội dung CK</span>
                  <button
                    className="text-xs text-white font-mono hover:text-emerald-400 transition-colors text-right"
                    onClick={() => { navigator.clipboard.writeText(generateTransferNote(matchData.name, paymentModal.name)); toast.success('Đã copy nội dung!'); }}
                  >
                    {generateTransferNote(matchData.name, paymentModal.name)}
                  </button>
                </div>
              </div>

              {/* Confirm button */}
              {paymentModal.hasPaid ? (
                <div className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30">
                  <CheckCircle size={18} className="text-emerald-400" />
                  <span className="text-emerald-400 font-semibold text-sm">Đã xác nhận chuyển khoản</span>
                </div>
              ) : (
                <button
                  onClick={() => handleConfirmPayment(paymentModal)}
                  disabled={isConfirmingPayment}
                  className="w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60"
                  style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`, boxShadow: `0 8px 24px ${primaryColor}40` }}
                >
                  {isConfirmingPayment ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <CheckCircle size={16} />
                  )}
                  {isConfirmingPayment ? 'Đang xác nhận...' : '✅ Tôi đã chuyển khoản'}
                </button>
              )}

              <p className="text-center text-xs text-gray-500">
                Admin sẽ kiểm tra và xác nhận thanh toán của bạn
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

