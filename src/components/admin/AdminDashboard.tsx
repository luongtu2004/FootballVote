'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Plus, LogOut, Trophy, Users, Activity, Calendar, MapPin,
  ExternalLink, Copy, Pencil, Trash2, Eye, EyeOff, RefreshCw,
  ChevronDown, ChevronUp, Upload, UserPlus, X
} from 'lucide-react';
import Card, { StatCard } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import MatchForm from './MatchForm';
import type { Match, MatchWithParticipants } from '@/lib/types';
import { formatDateTime, formatVND, getMatchVoteUrl } from '@/lib/utils';
import { CheckCircle2, Circle } from 'lucide-react';

export default function AdminDashboard() {
  const router = useRouter();
  const [matches, setMatches] = useState<MatchWithParticipants[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editMatch, setEditMatch] = useState<Match | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteParticipantConfirmId, setDeleteParticipantConfirmId] = useState<string | null>(null);
  const [expandedMatchIds, setExpandedMatchIds] = useState<Set<string>>(new Set());
  // bulk import: matchId -> textarea text
  const [bulkTexts, setBulkTexts] = useState<Record<string, string>>({});
  const [isBulkImporting, setIsBulkImporting] = useState<Record<string, boolean>>({});

  const toggleExpanded = (id: string) => {
    setExpandedMatchIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const parseBulkNames = (text: string): string[] =>
    text
      // Split on comma, newline, semicolon, pipe, or standalone brackets []
      .split(/[,\n;|]+/)
      .map(s =>
        s
          // Strip leading numbering like "1.", "1)", "1-", "- "
          .replace(/^\s*\d+[.)\-]\s*/, '')
          // Strip surrounding brackets [] or ()
          .replace(/^[\[({]|[\])}]$/g, '')
          .trim()
      )
      .filter(Boolean);

  const getAuthHeaders = useCallback(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : '';
    return { Authorization: `Bearer ${token}` };
  }, []);

  const fetchMatches = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/matches', { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setMatches(data.data);
      else if (res.status === 401) {
        toast.error('Phiên đăng nhập hết hạn!');
        router.push('/admin/login');
      }
    } catch {
      toast.error('Lỗi tải danh sách trận!');
    } finally {
      setIsLoading(false);
    }
  }, [getAuthHeaders, router]);

  useEffect(() => { fetchMatches(); }, [fetchMatches]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('auth_token');
    toast.success('Đã đăng xuất!');
    router.push('/admin/login');
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/matches/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã xóa trận đấu!');
        setMatches((prev) => prev.filter((m) => m.id !== id));
        setDeleteConfirmId(null);
      } else {
        toast.error(data.error || 'Xóa thất bại!');
      }
    } catch {
      toast.error('Lỗi kết nối!');
    }
  };

  const handleToggleStatus = async (match: Match) => {
    const newStatus = match.status === 'active' ? 'closed' : 'active';
    try {
      const res = await fetch(`/api/admin/matches/${match.id}`, {
        method: 'PATCH',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setMatches((prev) => prev.map((m) => (m.id === match.id ? data.data : m)));
        toast.success(`Đã ${newStatus === 'active' ? 'mở' : 'đóng'} đăng ký!`);
      }
    } catch {
      toast.error('Lỗi cập nhật trạng thái!');
    }
  };

  const copyLink = (matchId: string) => {
    const url = getMatchVoteUrl(matchId);
    navigator.clipboard.writeText(url);
    toast.success('Đã sao chép link vote!');
  };

  const handleTogglePaid = async (matchId: string, participantId: string) => {
    try {
      const res = await fetch(`/api/admin/matches/${matchId}/participants/${participantId}`, {
        method: 'PATCH',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_paid' }),
      });
      const data = await res.json();
      if (data.success) {
        setMatches(prev => prev.map(m => {
          if (m.id !== matchId) return m;
          return {
            ...m,
            participants: m.participants.map(p => p.id === participantId ? data.data : p)
          };
        }));
      }
    } catch {
      toast.error('Lỗi khi cập nhật trạng thái');
    }
  };

  const handleDeleteParticipant = async (matchId: string, participantId: string, name: string) => {
    try {
      const res = await fetch(`/api/admin/matches/${matchId}/participants/${participantId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setMatches(prev => prev.map(m => {
          if (m.id !== matchId) return m;
          const participants = m.participants.filter(p => p.id !== participantId);
          const { totalCost, costPerPerson } = { totalCost: m.totalCost, costPerPerson: participants.length > 0 ? Math.ceil(m.totalCost / participants.length) : 0 };
          return { ...m, participants, costPerPerson };
        }));
        toast.success(`Đã xóa ${name}`);
      } else {
        toast.error('Xóa thất bại!');
      }
    } catch {
      toast.error('Lỗi kết nối!');
    } finally {
      setDeleteParticipantConfirmId(null);
    }
  };

  const handleBulkImport = async (matchId: string) => {
    const text = bulkTexts[matchId] || '';
    const names = parseBulkNames(text);
    if (names.length === 0) { toast.error('Vui lòng nhập ít nhất 1 tên!'); return; }
    setIsBulkImporting(prev => ({ ...prev, [matchId]: true }));
    try {
      const res = await fetch(`/api/admin/matches/${matchId}/participants/bulk`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ names }),
      });
      const data = await res.json();
      if (data.success) {
        const { added, skipped, participants, totalCost, costPerPerson } = data.data;
        setMatches(prev => prev.map(m =>
          m.id !== matchId ? m : { ...m, participants, totalCost, costPerPerson }
        ));
        setBulkTexts(prev => ({ ...prev, [matchId]: '' }));
        toast.success(`✅ Đã thêm ${added.length} người${skipped.length > 0 ? `, bỏ qua ${skipped.length} trùng tên` : ''}`);
      } else {
        toast.error(data.error || 'Import thất bại!');
      }
    } catch {
      toast.error('Lỗi kết nối!');
    } finally {
      setIsBulkImporting(prev => ({ ...prev, [matchId]: false }));
    }
  };

  const activeCount = matches.filter((m) => m.status === 'active').length;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Sidebar-style header */}
      <header className="sticky top-0 z-40 bg-gray-900/95 backdrop-blur-md border-b border-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-sm">
              ⚽
            </div>
            <div>
              <h1 className="font-bold text-white text-sm leading-none">FootballVote</h1>
              <p className="text-xs text-gray-400 leading-none mt-0.5">Admin Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={fetchMatches} leftIcon={<RefreshCw size={14} />}>
              <span className="hidden sm:inline">Tải lại</span>
            </Button>
            <Button variant="danger" size="sm" onClick={handleLogout} leftIcon={<LogOut size={14} />}>
              <span className="hidden sm:inline">Đăng xuất</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="Tổng số trận" value={matches.length} icon={<Trophy size={20} />} color="emerald" />
          <StatCard label="Đang mở đăng ký" value={activeCount} icon={<Activity size={20} />} color="blue" />
          <div className="col-span-2 lg:col-span-1">
            <StatCard label="Đã đóng" value={matches.length - activeCount} icon={<Users size={20} />} color="amber" />
          </div>
        </div>

        {/* Match List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Danh sách trận đấu</h2>
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              leftIcon={<Plus size={16} />}
              className="bg-gradient-to-r from-emerald-500 to-emerald-600"
            >
              Tạo trận mới
            </Button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : matches.length === 0 ? (
            <Card className="text-center py-16">
              <div className="text-5xl mb-4">⚽</div>
              <p className="text-gray-400 mb-4">Chưa có trận đấu nào. Hãy tạo trận đầu tiên!</p>
              <Button onClick={() => setIsCreateOpen(true)} leftIcon={<Plus size={16} />}>
                Tạo trận mới
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {matches.map((match) => (
                <Card key={match.id} hover>
                  {/* Card header */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                          ${match.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-gray-700/50 text-gray-400 border border-gray-600/30'}`}
                        >
                          {match.status === 'active' ? '🟢 Mở đăng ký' : '🔴 Đã đóng'}
                        </span>
                        <span className="text-xs text-gray-500 font-mono">{match.language === 'vi' ? '🇻🇳' : '🇬🇧'}</span>
                      </div>
                      <h3 className="font-semibold text-white truncate">{match.name}</h3>
                    </div>
                    {/* Color dot */}
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0 mt-1 border-2 border-white/20"
                      style={{ backgroundColor: match.branding.primaryColor }}
                    />
                  </div>

                  {/* Info */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Calendar size={13} className="text-gray-500 flex-shrink-0" />
                      <span>{formatDateTime(match.datetime)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <MapPin size={13} className="text-gray-500 flex-shrink-0" />
                      <span className="truncate">{match.location}</span>
                    </div>
                  </div>

                  {/* Cost summary */}
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-800/50 border border-gray-700/30 mb-4">
                    <span className="text-xs text-gray-400">Tổng chi phí:</span>
                    <span className="text-sm font-bold text-emerald-400">
                      {formatVND(match.totalCost)}
                    </span>
                    <span className="text-xs text-gray-500 ml-auto">
                      {match.payment.bankCode} • {match.payment.accountHolder || '—'}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    <Button size="sm" variant="ghost" onClick={() => copyLink(match.id)} leftIcon={<Copy size={13} />}>
                      Copy link
                    </Button>
                    <Link href={`/vote/${match.id}`} target="_blank">
                      <Button size="sm" variant="ghost" leftIcon={<ExternalLink size={13} />}>
                        Xem vote
                      </Button>
                    </Link>
                    <Button size="sm" variant="ghost" onClick={() => handleToggleStatus(match)}
                      leftIcon={match.status === 'active' ? <EyeOff size={13} /> : <Eye size={13} />}>
                      {match.status === 'active' ? 'Đóng' : 'Mở lại'}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditMatch(match)} leftIcon={<Pencil size={13} />}>
                      Sửa
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setDeleteConfirmId(match.id)} leftIcon={<Trash2 size={13} />}>
                      Xóa
                    </Button>
                  </div>

                  {/* Participants toggle button — only expands THIS card */}
                  <button
                    onClick={() => toggleExpanded(match.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-gray-700/40 hover:border-emerald-500/30 hover:bg-gray-800/40 transition-all group"
                  >
                    <div className="flex items-center gap-2 text-sm text-gray-400 group-hover:text-white transition-colors">
                      <Users size={14} />
                      <span>Danh sách đăng ký</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                        {match.participants.filter(p => p.hasPaid).length}/{match.participants.length} đã thu
                      </span>
                      {expandedMatchIds.has(match.id)
                        ? <ChevronUp size={14} className="text-gray-400" />
                        : <ChevronDown size={14} className="text-gray-400" />}
                    </div>
                  </button>

                  {/* Participant list — only shown when expanded */}
                  {expandedMatchIds.has(match.id) && (
                    <div className="mt-2 space-y-3">
                      {/* Bulk import — inline input group */}
                      <div className="flex items-center bg-gray-800/60 border border-gray-700/40 rounded-xl overflow-hidden focus-within:border-emerald-500/50 transition-colors">
                        <textarea
                          value={bulkTexts[match.id] || ''}
                          onChange={e => setBulkTexts(prev => ({ ...prev, [match.id]: e.target.value }))}
                          placeholder="VD: Tú, Doanh, Sơn, Hùng..."
                          rows={2}
                          className="flex-1 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none resize-none leading-snug"
                        />
                        <button
                          onClick={() => handleBulkImport(match.id)}
                          disabled={isBulkImporting[match.id] || parseBulkNames(bulkTexts[match.id] || '').length === 0}
                          title="Import danh sách"
                          className="flex-shrink-0 self-stretch flex flex-col items-center justify-center gap-0.5 px-3 border-l border-gray-700/40 bg-emerald-600/20 hover:bg-emerald-600/40 disabled:opacity-30 disabled:cursor-not-allowed text-emerald-400 hover:text-emerald-300 transition-all"
                        >
                          {isBulkImporting[match.id]
                            ? <span className="w-3.5 h-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                            : <>
                                <Upload size={14} />
                                {parseBulkNames(bulkTexts[match.id] || '').length > 0 && (
                                  <span className="text-[10px] font-bold leading-none">{parseBulkNames(bulkTexts[match.id] || '').length}</span>
                                )}
                              </>
                          }
                        </button>
                      </div>

                      {/* Participant list */}
                      {match.participants.length === 0 ? (
                        <p className="text-xs text-gray-500 text-center py-2">Chưa có người đăng ký</p>
                      ) : (
                        <ul className="space-y-1">
                          {match.participants.map(p => (
                            <li key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-800/40 border border-gray-700/30 group">
                              <span className="text-sm font-medium flex-1">{p.name}</span>
                              <div className="flex items-center gap-1.5">
                                {deleteParticipantConfirmId === p.id ? (
                                  <div className="flex items-center gap-1.5 bg-red-500/10 p-1 rounded-full border border-red-500/20">
                                    <span className="text-[11px] uppercase tracking-wider font-bold text-red-400 px-2">Xóa?</span>
                                    <button
                                      onClick={() => setDeleteParticipantConfirmId(null)}
                                      className="h-7 px-3 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold transition-colors border border-gray-700"
                                    >
                                      Hủy
                                    </button>
                                    <button
                                      onClick={() => handleDeleteParticipant(match.id, p.id, p.name)}
                                      className="h-7 px-3 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-semibold transition-colors shadow-lg shadow-red-500/20"
                                    >
                                      Xóa
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1.5 bg-gray-900/50 p-1 rounded-full border border-gray-700/30">
                                    <button
                                      onClick={() => handleTogglePaid(match.id, p.id)}
                                      className={`flex items-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold transition-all ${
                                        p.hasPaid
                                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                          : 'bg-gray-800 text-gray-400 border border-gray-700 hover:text-gray-300 hover:bg-gray-700'
                                      }`}
                                    >
                                      {p.hasPaid ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                                      {p.hasPaid ? 'Đã thu' : 'Chưa thu'}
                                    </button>
                                    <button
                                      onClick={() => setDeleteParticipantConfirmId(p.id)}
                                      title="Xóa người này"
                                      className="flex items-center justify-center h-7 w-7 rounded-full bg-gray-800 border border-gray-700 hover:border-red-500/30 hover:bg-red-500/10 text-gray-500 hover:text-red-400 transition-all"
                                    >
                                      <X size={13} />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="✨ Tạo trận đấu mới" size="lg">
        <MatchForm
          onSuccess={() => {
            fetchMatches();
            setIsCreateOpen(false);
          }}
          onCancel={() => setIsCreateOpen(false)}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editMatch} onClose={() => setEditMatch(null)} title="✏️ Chỉnh sửa trận đấu" size="lg">
        {editMatch && (
          <MatchForm
            match={editMatch}
            onSuccess={() => {
              fetchMatches();
              setEditMatch(null);
            }}
            onCancel={() => setEditMatch(null)}
          />
        )}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleteConfirmId} onClose={() => setDeleteConfirmId(null)} title="⚠️ Xác nhận xóa" size="sm">
        <div className="p-6 space-y-4">
          <p className="text-gray-300 text-sm">Bạn có chắc muốn xóa trận đấu này? Hành động này không thể hoàn tác.</p>
          <div className="flex gap-3">
            <Button variant="ghost" fullWidth onClick={() => setDeleteConfirmId(null)}>Hủy</Button>
            <Button variant="danger" fullWidth onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              leftIcon={<Trash2 size={15} />}>
              Xác nhận xóa
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
