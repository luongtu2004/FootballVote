'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapPin, Calendar, DollarSign, CreditCard, Palette, Globe,
  Plus, Save, X, ChevronDown, ChevronUp, Upload, Trash2, ImageIcon, CheckCircle2
} from 'lucide-react';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { toast } from '@/components/ui/Toast';
import type { Match } from '@/lib/types';
import { formatVND } from '@/lib/utils';

interface MatchFormProps {
  match?: Match;
  onSuccess?: (match: Match) => void;
  onCancel?: () => void;
}

const BANK_CODES = [
  { code: 'VCB', name: 'Vietcombank' },
  { code: 'MB', name: 'MB Bank' },
  { code: 'TCB', name: 'Techcombank' },
  { code: 'ACB', name: 'ACB' },
  { code: 'VPB', name: 'VPBank' },
  { code: 'BIDV', name: 'BIDV' },
  { code: 'VTB', name: 'Vietinbank' },
  { code: 'TPB', name: 'TPBank' },
  { code: 'STB', name: 'Sacombank' },
  { code: 'OCB', name: 'OCB' },
  { code: 'SHB', name: 'SHB' },
  { code: 'MSB', name: 'MSB' },
  { code: 'HDB', name: 'HDBank' },
  { code: 'SCB', name: 'SCB' },
  { code: 'BAB', name: 'BacABank' },
  { code: 'NAB', name: 'Nam A Bank' },
  { code: 'SEAB', name: 'SeABank' },
  { code: 'EIB', name: 'Eximbank' },
];

type SectionKey = 'basic' | 'costs' | 'payment' | 'branding';

export default function MatchForm({ match, onSuccess, onCancel }: MatchFormProps) {
  const router = useRouter();
  const isEdit = !!match;
  const qrFileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [name, setName] = useState(match?.name || '');
  const [datetime, setDatetime] = useState(
    match?.datetime ? new Date(match.datetime).toISOString().slice(0, 16) : ''
  );
  const [location, setLocation] = useState(match?.location || '');
  const [language, setLanguage] = useState(match?.language || 'vi');
  const [status, setStatus] = useState(match?.status || 'active');

  const formatInitialCost = (val: number | undefined, defaultVal: number) => {
    const num = val ?? defaultVal;
    return num ? num.toLocaleString('vi-VN') : '';
  };

  const [fieldCost, setFieldCost] = useState(formatInitialCost(match?.costs.fieldCost, 500000));
  const [jerseysCost, setJerseysCost] = useState(formatInitialCost(match?.costs.jerseysCost, 0));
  const [ballCost, setBallCost] = useState(formatInitialCost(match?.costs.ballCost, 0));
  const [otherCosts, setOtherCosts] = useState(formatInitialCost(match?.costs.otherCosts, 0));

  const formatAmountInput = (val: string) => {
    const digits = val.replace(/\D/g, '');
    if (!digits) return '';
    return parseInt(digits, 10).toLocaleString('vi-VN');
  };

  const parseAmount = (val: string) => parseInt(val.replace(/\D/g, '') || '0', 10);

  const [bankName, setBankName] = useState(match?.payment.bankName || '');
  const [bankCode, setBankCode] = useState(match?.payment.bankCode || 'MB');
  const [accountNumber, setAccountNumber] = useState(match?.payment.accountNumber || '');
  const [accountHolder, setAccountHolder] = useState(match?.payment.accountHolder || '');
  const [customQrImage, setCustomQrImage] = useState<string>(match?.payment.customQrImage || '');
  const [isUploadingQr, setIsUploadingQr] = useState(false);

  const [primaryColor, setPrimaryColor] = useState(match?.branding.primaryColor || '#10b981');
  const [secondaryColor, setSecondaryColor] = useState(match?.branding.secondaryColor || '#059669');
  const [logoUrl, setLogoUrl] = useState(match?.branding.logoUrl || '');

  const [isLoading, setIsLoading] = useState(false);
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    basic: true, costs: true, payment: true, branding: false,
  });

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalCost =
    parseAmount(fieldCost) +
    parseAmount(jerseysCost) +
    parseAmount(ballCost) +
    parseAmount(otherCosts);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('auth_token');
    return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
  };

  // Handle QR image file upload → convert to base64
  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ảnh quá lớn! Vui lòng chọn ảnh nhỏ hơn 2MB.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Chỉ chấp nhận file ảnh (PNG, JPG, JPEG, WEBP)');
      return;
    }

    setIsUploadingQr(true);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      setCustomQrImage(base64);
      setIsUploadingQr(false);
      toast.success('Đã tải ảnh QR lên!');
    };
    reader.onerror = () => {
      setIsUploadingQr(false);
      toast.error('Lỗi đọc file!');
    };
    reader.readAsDataURL(file);
    // Reset input để có thể chọn lại cùng file
    e.target.value = '';
  };

  const removeQrImage = () => {
    setCustomQrImage('');
    toast.info('Đã xoá ảnh QR. Hệ thống sẽ tự sinh QR từ thông tin ngân hàng.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !datetime || !location) {
      toast.error('Vui lòng điền đầy đủ thông tin bắt buộc!');
      return;
    }
    setIsLoading(true);

    const payload = {
      name, datetime: new Date(datetime).toISOString(), location, language, status,
      costs: {
        fieldCost: parseAmount(fieldCost),
        jerseysCost: parseAmount(jerseysCost),
        ballCost: parseAmount(ballCost),
        otherCosts: parseAmount(otherCosts),
      },
      payment: { bankName, bankCode, accountNumber, accountHolder, customQrImage },
      branding: { primaryColor, secondaryColor, logoUrl },
    };

    try {
      const url = isEdit ? `/api/admin/matches/${match.id}` : '/api/admin/matches';
      const method = isEdit ? 'PATCH' : 'POST';
      const res = await fetch(url, { method, headers: getAuthHeaders(), body: JSON.stringify(payload) });
      const data = await res.json();

      if (data.success) {
        toast.success(isEdit ? 'Đã cập nhật trận đấu!' : 'Đã tạo trận đấu mới!');
        onSuccess?.(data.data);
        if (!isEdit) router.refresh();
      } else {
        toast.error(data.error || 'Có lỗi xảy ra!');
      }
    } catch {
      toast.error('Lỗi kết nối server!');
    } finally {
      setIsLoading(false);
    }
  };

  const SectionToggle = ({ label, sectionKey, icon }: { label: string; sectionKey: SectionKey; icon: React.ReactNode }) => (
    <button
      type="button"
      onClick={() => toggleSection(sectionKey)}
      className="flex items-center justify-between w-full text-left mb-4"
    >
      <div className="flex items-center gap-2 text-white font-semibold">
        <span className="text-emerald-400">{icon}</span>
        {label}
      </div>
      {openSections[sectionKey] ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
    </button>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6" autoComplete="off">
      {/* Basic Info */}
      <Card padding="md">
        <SectionToggle label="Thông tin trận đấu" sectionKey="basic" icon={<Calendar size={16} />} />
        {openSections.basic && (
          <div className="space-y-4">
            <Input label="Tên trận đấu" id="match-name" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="VD: Tứ kết mùa giải hè 2025" required />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Thời gian" id="match-datetime" type="datetime-local" value={datetime}
                onChange={(e) => setDatetime(e.target.value)} required />
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-300">Trạng thái</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'active' | 'closed')}
                  className="w-full bg-gray-800/50 border border-gray-700/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                >
                  <option value="active">🟢 Đang mở đăng ký</option>
                  <option value="closed">🔴 Đã đóng</option>
                </select>
              </div>
            </div>
            <Input label="Địa điểm" id="match-location" value={location} onChange={(e) => setLocation(e.target.value)}
              placeholder="VD: Sân bóng Thống Nhất, TP.HCM" leftIcon={<MapPin size={16} />} required />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-300">
                <Globe size={14} className="inline mr-1" />Ngôn ngữ trang vote
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-700/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              >
                <option value="vi">🇻🇳 Tiếng Việt</option>
                <option value="en">🇬🇧 English</option>
              </select>
            </div>
          </div>
        )}
      </Card>

      {/* Costs */}
      <Card padding="md">
        <SectionToggle label="Cấu hình Chi phí" sectionKey="costs" icon={<DollarSign size={16} />} />
        {openSections.costs && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <Input label="Giá sân (VNĐ)" id="field-cost" type="text"
                value={fieldCost} onChange={(e) => setFieldCost(formatAmountInput(e.target.value))} placeholder="500.000" />
              <Input label="Giá áo đá (VNĐ)" id="jerseys-cost" type="text"
                value={jerseysCost} onChange={(e) => setJerseysCost(formatAmountInput(e.target.value))} placeholder="0" />
              <Input label="Giá bóng (VNĐ)" id="ball-cost" type="text"
                value={ballCost} onChange={(e) => setBallCost(formatAmountInput(e.target.value))} placeholder="0" />
              <Input label="Phụ phí khác (VNĐ)" id="other-costs" type="text"
                value={otherCosts} onChange={(e) => setOtherCosts(formatAmountInput(e.target.value))} placeholder="0" />
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-sm text-emerald-300 font-medium">💰 Tổng chi phí:</span>
              <span className="text-xl font-bold text-emerald-400">{formatVND(totalCost)}</span>
            </div>
          </div>
        )}
      </Card>

      {/* Payment */}
      <Card padding="md">
        <SectionToggle label="Thông tin Thanh toán & QR" sectionKey="payment" icon={<CreditCard size={16} />} />
        {openSections.payment && (
          <div className="space-y-5">

            {/* Bank info row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-300">Ngân hàng</label>
                <select
                  value={bankCode}
                  onChange={(e) => {
                    setBankCode(e.target.value);
                    const bank = BANK_CODES.find((b) => b.code === e.target.value);
                    if (bank) setBankName(bank.name);
                  }}
                  className="w-full bg-gray-800/50 border border-gray-700/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  id="bank-select"
                >
                  {BANK_CODES.map((b) => (
                    <option key={b.code} value={b.code}>{b.name} ({b.code})</option>
                  ))}
                </select>
              </div>
              <Input
                label="Số tài khoản (STK)"
                id="account-number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Nhập số tài khoản"
              />
            </div>

            <Input
              label="Tên chủ tài khoản (IN HOA)"
              id="account-holder"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value.toUpperCase())}
              placeholder="VD: LUONG VAN TU"
              hint="Nhập chính xác tên trên tài khoản ngân hàng (không dấu, in hoa)"
            />

            {/* ── QR Image Upload Section ── */}
            <div className="border border-gray-700/50 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-gray-800/40 border-b border-gray-700/30 flex items-center gap-2">
                <ImageIcon size={15} className="text-blue-400" />
                <span className="text-sm font-medium text-white">Ảnh QR Chuyển khoản</span>
                <span className="ml-auto text-xs text-gray-500 italic">
                  {customQrImage ? '✅ Đang dùng ảnh tự upload' : '⚡ Tự sinh từ VietQR'}
                </span>
              </div>

              <div className="p-4 space-y-4">
                {/* Info note */}
                <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <span className="text-blue-400 mt-0.5 flex-shrink-0">💡</span>
                  <p className="text-xs text-blue-300 leading-relaxed">
                    Upload ảnh QR từ app ngân hàng của bạn (đã có sẵn STK, tên NH...) để người chơi quét trực tiếp.
                    Nếu không upload, hệ thống sẽ tự động sinh QR qua VietQR API.
                  </p>
                </div>

                {customQrImage ? (
                  /* Preview uploaded image */
                  <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start text-center sm:text-left">
                    <div className="flex-shrink-0">
                      <div className="relative group inline-block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={customQrImage}
                          alt="Custom QR Code"
                          className="w-40 h-40 object-contain rounded-xl border-2 border-emerald-500/40 bg-white p-2"
                        />
                        <div className="absolute top-1.5 right-1.5">
                          <span className="bg-emerald-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-1">
                            <CheckCircle2 size={10} />
                            Upload
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 space-y-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-white">Đang hiển thị ảnh QR tự upload</p>
                        <p className="text-xs text-gray-400">
                          Ảnh này sẽ được dùng trên trang vote thay cho QR tự động.
                        </p>
                        {/* Info summary */}
                        <div className="mt-2 p-3 rounded-lg bg-gray-800/60 border border-gray-700/40 space-y-1.5">
                          <div className="flex gap-2 text-xs">
                            <span className="text-gray-500 w-20 flex-shrink-0">Ngân hàng:</span>
                            <span className="text-white font-medium">{bankName || bankCode}</span>
                          </div>
                          <div className="flex gap-2 text-xs">
                            <span className="text-gray-500 w-20 flex-shrink-0">STK:</span>
                            <span className="text-white font-mono">{accountNumber || '—'}</span>
                          </div>
                          <div className="flex gap-2 text-xs">
                            <span className="text-gray-500 w-20 flex-shrink-0">Chủ TK:</span>
                            <span className="text-white">{accountHolder || '—'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2 justify-center sm:justify-start flex-wrap">
                        <button
                          type="button"
                          onClick={() => qrFileInputRef.current?.click()}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-400 hover:bg-blue-500/30 text-xs font-medium transition-colors"
                          id="change-qr-btn"
                        >
                          <Upload size={13} />
                          Đổi ảnh QR
                        </button>
                        <button
                          type="button"
                          onClick={removeQrImage}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 text-xs font-medium transition-colors"
                          id="remove-qr-btn"
                        >
                          <Trash2 size={13} />
                          Xoá, dùng VietQR tự động
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Upload drop zone */
                  <button
                    type="button"
                    onClick={() => qrFileInputRef.current?.click()}
                    disabled={isUploadingQr}
                    id="upload-qr-btn"
                    className="w-full border-2 border-dashed border-gray-600/50 rounded-xl p-6 flex flex-col items-center gap-3
                      hover:border-blue-500/50 hover:bg-blue-500/5 transition-all duration-200
                      disabled:opacity-50 disabled:cursor-not-allowed group"
                  >
                    {isUploadingQr ? (
                      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gray-800/60 border border-gray-700/50 flex items-center justify-center
                        group-hover:bg-blue-500/10 group-hover:border-blue-500/30 transition-all">
                        <Upload size={22} className="text-gray-500 group-hover:text-blue-400 transition-colors" />
                      </div>
                    )}
                    <div className="text-center">
                      <p className="text-sm text-gray-300 font-medium group-hover:text-white transition-colors">
                        {isUploadingQr ? 'Đang tải lên...' : 'Tải lên ảnh QR ngân hàng'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">PNG, JPG, JPEG · Tối đa 2MB</p>
                    </div>
                  </button>
                )}

                {/* Hidden file input */}
                <input
                  ref={qrFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  onChange={handleQrImageUpload}
                  className="hidden"
                  id="qr-file-input"
                />
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Branding */}
      <Card padding="md">
        <SectionToggle label="Giao diện & Thương hiệu" sectionKey="branding" icon={<Palette size={16} />} />
        {openSections.branding && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-300">Màu chủ đạo</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-10 h-10 rounded-lg cursor-pointer border-0 bg-transparent" id="primary-color" />
                  <span className="text-sm text-gray-400 font-mono">{primaryColor}</span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-300">Màu phụ</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-10 h-10 rounded-lg cursor-pointer border-0 bg-transparent" id="secondary-color" />
                  <span className="text-sm text-gray-400 font-mono">{secondaryColor}</span>
                </div>
              </div>
            </div>
            <Input label="Logo URL (tùy chọn)" id="logo-url" value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." />
            {/* Color preview */}
            <div className="p-4 rounded-xl border border-gray-700/50 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-white/10" style={{ backgroundColor: primaryColor }} />
              <div className="w-8 h-8 rounded-full border-2 border-white/10" style={{ backgroundColor: secondaryColor }} />
              <div className="h-2 flex-1 rounded-full" style={{ background: `linear-gradient(to right, ${primaryColor}, ${secondaryColor})` }} />
            </div>
          </div>
        )}
      </Card>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} leftIcon={<X size={16} />}>
            Hủy
          </Button>
        )}
        <Button
          type="submit"
          isLoading={isLoading}
          fullWidth
          leftIcon={isEdit ? <Save size={16} /> : <Plus size={16} />}
          className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500"
        >
          {isEdit ? 'Cập nhật trận đấu' : 'Tạo trận đấu'}
        </Button>
      </div>
    </form>
  );
}
