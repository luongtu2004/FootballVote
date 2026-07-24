'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Plus, LogOut, Trophy, Users, Activity, Calendar, MapPin,
  ExternalLink, Copy, Pencil, Trash2, Eye, EyeOff, RefreshCw
} from 'lucide-react';
import Card, { StatCard } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import MatchForm from './MatchForm';
import type { Match } from '@/lib/types';
import { formatDateTime, formatVND, getMatchVoteUrl } from '@/lib/utils';

export default function AdminDashboard() {
  const router = useRouter();
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editMatch, setEditMatch] = useState<Match | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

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
                      {formatVND(
                        match.costs.fieldCost + match.costs.jerseysCost + match.costs.ballCost + match.costs.otherCosts
                      )}
                    </span>
                    <span className="text-xs text-gray-500 ml-auto">
                      {match.payment.bankCode} • {match.payment.accountHolder || '—'}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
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
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="✨ Tạo trận đấu mới" size="lg">
        <MatchForm
          onSuccess={(match) => {
            setMatches((prev) => [match, ...prev]);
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
            onSuccess={(updated) => {
              setMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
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
