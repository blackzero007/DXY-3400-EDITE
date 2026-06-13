import { useState, useEffect, useRef } from 'react';
import { Upload, Trash2, ToggleLeft, ToggleRight, BookOpen, RefreshCw, FileJson, Check, X, AlertCircle, ChevronLeft, Plus, Flag, Shield, Gavel, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';
import {
  listIdiomPacks,
  deleteIdiomPack,
  enableIdiomPack,
  disableIdiomPack,
  uploadIdiomPack,
  validateIdiomPackContent,
} from '../lib/idiomPackApi';
import {
  getReports,
  handleReport,
  getMutedPlayers,
  unmutePlayer,
  mutePlayer,
  getSensitiveWords,
  addSensitiveWord,
  deleteSensitiveWord,
  getModerationConfig,
} from '../lib/moderationApi';
import type { IdiomPackListItem } from '../types/game';
import type { Report, PlayerMuteInfo, ReportReason } from '../types/report';
import { useGameStore } from '../store/useGameStore';
import { REPORT_REASONS } from '../types/report';

type AdminTab = 'idiom-packs' | 'reports' | 'muted' | 'sensitive-words';

export function AdminPage() {
  const { setView } = useGameStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('reports');

  return (
    <div className="admin-page min-h-screen bg-gradient-to-br from-amber-50 via-white to-red-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 text-amber-800 transition-all"
              onClick={() => setView('lobby')}
            >
              <ChevronLeft size={18} />
              <span>返回大厅</span>
            </button>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-[#524738] font-calligraphy flex items-center gap-2">
                <Shield className="text-[#d13a33]" size={28} />
                管理后台
              </h1>
              <p className="text-sm text-[#7d6f56] mt-1">游戏内容管理与审核</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-amber-100 shadow-sm mb-6 overflow-hidden">
          <div className="flex border-b border-amber-100">
            <TabButton
              active={activeTab === 'reports'}
              onClick={() => setActiveTab('reports')}
              icon={<Flag size={18} />}
              label="举报管理"
            />
            <TabButton
              active={activeTab === 'muted'}
              onClick={() => setActiveTab('muted')}
              icon={<Gavel size={18} />}
              label="禁言名单"
            />
            <TabButton
              active={activeTab === 'sensitive-words'}
              onClick={() => setActiveTab('sensitive-words')}
              icon={<MessageSquare size={18} />}
              label="敏感词管理"
            />
            <TabButton
              active={activeTab === 'idiom-packs'}
              onClick={() => setActiveTab('idiom-packs')}
              icon={<BookOpen size={18} />}
              label="成语包管理"
            />
          </div>
        </div>

        {activeTab === 'reports' && <ReportsPanel />}
        {activeTab === 'muted' && <MutedPlayersPanel />}
        {activeTab === 'sensitive-words' && <SensitiveWordsPanel />}
        {activeTab === 'idiom-packs' && <IdiomPacksPanel />}
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      className={cn(
        'flex-1 flex items-center justify-center gap-2 px-6 py-4 text-sm font-medium transition-all',
        active
          ? 'text-[#d13a33] bg-red-50/50 border-b-2 border-[#d13a33]'
          : 'text-[#7d6f56] hover:bg-amber-50/50 hover:text-[#524738]'
      )}
      onClick={onClick}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function ReportsPanel() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved' | 'rejected'>('pending');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [handleNote, setHandleNote] = useState('');
  const [punishment, setPunishment] = useState<'none' | 'warning' | 'mute' | 'ban'>('mute');
  const [muteDuration, setMuteDuration] = useState(5);

  useEffect(() => {
    loadReports();
  }, [filter]);

  const loadReports = async () => {
    setLoading(true);
    setError('');
    try {
      const statusFilter = filter === 'all' ? undefined : filter;
      const data = await getReports(statusFilter ? { status: statusFilter } : undefined);
      setReports(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载举报列表失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (report: Report, action: 'resolve' | 'reject') => {
    try {
      setError('');
      await handleReport(report.id, action, {
        note: handleNote,
        punishment: action === 'resolve' ? punishment : undefined,
        muteDuration: punishment === 'mute' ? muteDuration * 60 * 1000 : undefined,
        handler: 'admin',
      });
      setSuccess(action === 'resolve' ? '举报已处理' : '举报已驳回');
      setTimeout(() => setSuccess(''), 2000);
      setSelectedReport(null);
      setHandleNote('');
      loadReports();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '处理失败';
      setError(msg);
    }
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleString('zh-CN');
  };

  const getReasonLabel = (reason: ReportReason) => {
    return REPORT_REASONS.find((r) => r.value === reason)?.label || reason;
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-700',
      resolved: 'bg-green-100 text-green-700',
      rejected: 'bg-gray-100 text-gray-600',
    };
    const labels: Record<string, string> = {
      pending: '待处理',
      resolved: '已处理',
      rejected: '已驳回',
    };
    return (
      <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium', styles[status] || 'bg-gray-100 text-gray-600')}>
        {labels[status] || status}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">出错了</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
          <button className="ml-auto" onClick={() => setError('')}><X size={18} /></button>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 flex items-center gap-3">
          <Check size={20} className="flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-amber-100 shadow-sm p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {(['all', 'pending', 'resolved', 'rejected'] as const).map((f) => (
              <button
                key={f}
                className={cn(
                  'px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                  filter === f
                    ? 'bg-[#d13a33] text-white'
                    : 'bg-amber-50 text-[#7d6f56] hover:bg-amber-100'
                )}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? '全部' : f === 'pending' ? '待处理' : f === 'resolved' ? '已处理' : '已驳回'}
              </button>
            ))}
          </div>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm border border-amber-200 text-amber-700 hover:bg-amber-50 transition-all"
            onClick={loadReports}
          >
            <RefreshCw size={14} className={cn(loading && 'animate-spin')} />
            刷新
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw size={32} className="animate-spin mx-auto text-[#d13a33] mb-3" />
            <p className="text-[#7d6f56]">加载中...</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="p-12 text-center text-[#7d6f56]">
            <Flag size={48} className="mx-auto text-gray-300 mb-3" />
            <p>暂无举报记录</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {reports.map((report) => (
              <div
                key={report.id}
                className="p-4 rounded-lg border border-amber-100 hover:border-amber-200 transition-all cursor-pointer"
                onClick={() => {
                  if (report.status === 'pending') {
                    setSelectedReport(report);
                    setHandleNote('');
                    setPunishment('mute');
                    setMuteDuration(5);
                  }
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusBadge(report.status)}
                      <span className="text-xs text-[#7d6f56]">{getReasonLabel(report.reason)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm mb-2">
                      <span className="text-[#7d6f56]">举报人：</span>
                      <span className="font-medium text-[#524738]">{report.reporterNickname}</span>
                      <span className="text-[#7d6f56]">→</span>
                      <span className="text-[#7d6f56]">被举报人：</span>
                      <span className="font-medium text-[#d13a33]">{report.reportedPlayerNickname}</span>
                    </div>
                    <div className="bg-amber-50/50 rounded px-3 py-2 text-sm text-[#524738] break-all">
                      "{report.messageContent}"
                    </div>
                    {report.reasonDetail && (
                      <p className="text-xs text-[#7d6f56] mt-2">
                        补充说明：{report.reasonDetail}
                      </p>
                    )}
                    <p className="text-xs text-[#7d6f56] mt-2">
                      {formatDate(report.createdAt)} · {report.roomName}
                    </p>
                  </div>
                  {report.status === 'pending' && (
                    <button className="text-[#d13a33] text-sm font-medium hover:underline flex-shrink-0">
                      处理
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-6 border-b border-amber-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#524738] flex items-center gap-2">
                  <Flag className="text-[#d13a33]" size={20} />
                  处理举报
                </h3>
                <button
                  className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                  onClick={() => setSelectedReport(null)}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="bg-amber-50 rounded-lg p-4">
                <p className="text-sm text-[#7d6f56] mb-1">被举报玩家</p>
                <p className="font-medium text-[#d13a33]">{selectedReport.reportedPlayerNickname}</p>
                <p className="text-sm text-[#7d6f56] mt-2">举报理由：{getReasonLabel(selectedReport.reason)}</p>
                <p className="text-sm text-[#524738] mt-2">消息："{selectedReport.messageContent}"</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#524738] mb-2">处理备注</label>
                <textarea
                  value={handleNote}
                  onChange={(e) => setHandleNote(e.target.value)}
                  placeholder="填写处理备注..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-lg border border-amber-200 focus:border-[#d13a33] focus:ring-2 focus:ring-red-100 outline-none transition-all resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#524738] mb-2">处罚方式</label>
                <div className="space-y-2">
                  {[
                    { value: 'none', label: '不处罚，仅警告' },
                    { value: 'warning', label: '警告' },
                    { value: 'mute', label: '禁言' },
                    { value: 'ban', label: '封禁' },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={cn(
                        'flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all',
                        punishment === opt.value
                          ? 'border-[#d13a33] bg-red-50'
                          : 'border-amber-200 hover:border-amber-300'
                      )}
                    >
                      <input
                        type="radio"
                        name="punishment"
                        value={opt.value}
                        checked={punishment === opt.value}
                        onChange={(e) => setPunishment(e.target.value as typeof punishment)}
                        className="w-4 h-4 text-[#d13a33]"
                      />
                      <span className={cn('text-sm', punishment === opt.value ? 'text-[#d13a33] font-medium' : 'text-[#524738]')}>
                        {opt.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {punishment === 'mute' && (
                <div>
                  <label className="block text-sm font-medium text-[#524738] mb-2">
                    禁言时长（分钟）
                  </label>
                  <input
                    type="number"
                    value={muteDuration}
                    onChange={(e) => setMuteDuration(Math.max(1, parseInt(e.target.value) || 1))}
                    min={1}
                    className="w-full px-4 py-2.5 rounded-lg border border-amber-200 focus:border-[#d13a33] focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  />
                </div>
              )}
            </div>

            <div className="p-6 border-t border-amber-100 flex justify-between gap-3">
              <button
                className="px-5 py-2.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all font-medium"
                onClick={() => setSelectedReport(null)}
              >
                取消
              </button>
              <div className="flex gap-3">
                <button
                  className="px-5 py-2.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 transition-all font-medium"
                  onClick={() => handleResolve(selectedReport, 'reject')}
                >
                  驳回
                </button>
                <button
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#d13a33] to-[#e85a4f] text-white font-medium shadow-md hover:shadow-lg transition-all"
                  onClick={() => handleResolve(selectedReport, 'resolve')}
                >
                  确认处理
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MutedPlayersPanel() {
  const [mutedPlayers, setMutedPlayers] = useState<PlayerMuteInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadMutedPlayers();
    const interval = setInterval(loadMutedPlayers, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadMutedPlayers = async () => {
    try {
      setError('');
      const data = await getMutedPlayers();
      setMutedPlayers(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载禁言列表失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleUnmute = async (player: PlayerMuteInfo) => {
    if (!confirm(`确定要解除「${player.nickname}」的禁言吗？`)) return;
    try {
      setError('');
      await unmutePlayer(player.playerId);
      setSuccess(`已解除「${player.nickname}」的禁言`);
      setTimeout(() => setSuccess(''), 2000);
      loadMutedPlayers();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '解除禁言失败';
      setError(msg);
    }
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleString('zh-CN');
  };

  const getRemainingTime = (mutedUntil: number) => {
    const remaining = Math.max(0, mutedUntil - Date.now());
    const mins = Math.floor(remaining / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    return `${mins}分${secs}秒`;
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">出错了</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
          <button className="ml-auto" onClick={() => setError('')}><X size={18} /></button>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 flex items-center gap-3">
          <Check size={20} className="flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-amber-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-amber-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-[#524738]">禁言玩家列表</h3>
            <p className="text-xs text-[#7d6f56] mt-0.5">
              共 <span className="font-bold text-[#d13a33]">{mutedPlayers.length}</span> 名玩家被禁言
            </p>
          </div>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm border border-amber-200 text-amber-700 hover:bg-amber-50 transition-all"
            onClick={loadMutedPlayers}
          >
            <RefreshCw size={14} className={cn(loading && 'animate-spin')} />
            刷新
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw size={32} className="animate-spin mx-auto text-[#d13a33] mb-3" />
            <p className="text-[#7d6f56]">加载中...</p>
          </div>
        ) : mutedPlayers.length === 0 ? (
          <div className="p-12 text-center text-[#7d6f56]">
            <Gavel size={48} className="mx-auto text-gray-300 mb-3" />
            <p>暂无禁言玩家</p>
          </div>
        ) : (
          <div className="divide-y divide-amber-50">
            {mutedPlayers.map((player) => (
              <div key={player.playerId} className="p-4 flex items-center justify-between hover:bg-amber-50/30 transition-colors">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#524738]">{player.nickname}</span>
                    <span className="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-700 font-medium">
                      禁言中
                    </span>
                  </div>
                  <p className="text-xs text-[#7d6f56] mt-1">
                    原因：{player.reason}
                  </p>
                  <p className="text-xs text-[#7d6f56] mt-1">
                    剩余时间：<span className="text-[#d13a33] font-medium">{getRemainingTime(player.mutedUntil)}</span>
                  </p>
                  <p className="text-xs text-[#7d6f56] mt-0.5">
                    禁言时间：{formatDate(player.mutedAt)}
                  </p>
                </div>
                <button
                  className="px-3 py-1.5 text-sm text-[#d13a33] border border-red-200 rounded-md hover:bg-red-50 transition-all"
                  onClick={() => handleUnmute(player)}
                >
                  解除禁言
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SensitiveWordsPanel() {
  const [words, setWords] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newWord, setNewWord] = useState('');
  const [config, setConfig] = useState<{ muteThreshold: number; muteDurationMs: number; totalSensitiveWords: number } | null>(null);

  useEffect(() => {
    loadWords();
    loadConfig();
  }, []);

  const loadWords = async () => {
    setLoading(true);
    try {
      setError('');
      const data = await getSensitiveWords();
      setWords(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载敏感词列表失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const loadConfig = async () => {
    try {
      const data = await getModerationConfig();
      setConfig(data);
    } catch {
      // ignore
    }
  };

  const handleAdd = async () => {
    if (!newWord.trim()) {
      setError('请输入敏感词');
      return;
    }
    try {
      setError('');
      await addSensitiveWord(newWord.trim());
      setSuccess('敏感词添加成功');
      setTimeout(() => setSuccess(''), 2000);
      setNewWord('');
      loadWords();
      loadConfig();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '添加失败';
      setError(msg);
    }
  };

  const handleDelete = async (word: string) => {
    if (!confirm(`确定要删除敏感词「${word}」吗？`)) return;
    try {
      setError('');
      await deleteSensitiveWord(word);
      setSuccess('敏感词删除成功');
      setTimeout(() => setSuccess(''), 2000);
      loadWords();
      loadConfig();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '删除失败';
      setError(msg);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">出错了</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
          <button className="ml-auto" onClick={() => setError('')}><X size={18} /></button>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 flex items-center gap-3">
          <Check size={20} className="flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {config && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-amber-100 shadow-sm p-4">
            <p className="text-sm text-[#7d6f56]">敏感词总数</p>
            <p className="text-2xl font-bold text-[#d13a33] mt-1">{config.totalSensitiveWords}</p>
          </div>
          <div className="bg-white rounded-xl border border-amber-100 shadow-sm p-4">
            <p className="text-sm text-[#7d6f56]">自动禁言阈值</p>
            <p className="text-2xl font-bold text-[#d13a33] mt-1">{config.muteThreshold} 次</p>
          </div>
          <div className="bg-white rounded-xl border border-amber-100 shadow-sm p-4">
            <p className="text-sm text-[#7d6f56]">禁言时长</p>
            <p className="text-2xl font-bold text-[#d13a33] mt-1">{config.muteDurationMs / 60000} 分钟</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-amber-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-amber-100">
          <h3 className="font-semibold text-[#524738] mb-3">添加敏感词</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="输入敏感词..."
              maxLength={20}
              className="flex-1 px-4 py-2 rounded-lg border border-amber-200 focus:border-[#d13a33] focus:ring-2 focus:ring-red-100 outline-none transition-all"
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            />
            <button
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#d13a33] to-[#e85a4f] text-white font-medium shadow-md hover:shadow-lg transition-all flex items-center gap-2"
              onClick={handleAdd}
            >
              <Plus size={18} />
              添加
            </button>
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-[#524738]">敏感词列表</h4>
            <button
              className="text-sm text-amber-600 hover:text-amber-700 flex items-center gap-1"
              onClick={loadWords}
            >
              <RefreshCw size={14} className={cn(loading && 'animate-spin')} />
              刷新
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center">
              <RefreshCw size={24} className="animate-spin mx-auto text-[#d13a33] mb-2" />
              <p className="text-[#7d6f56] text-sm">加载中...</p>
            </div>
          ) : words.length === 0 ? (
            <div className="p-8 text-center text-[#7d6f56]">
              <MessageSquare size={36} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm">暂无敏感词</p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-[400px] overflow-y-auto">
              {words.map((word) => (
                <span
                  key={word}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-700 rounded-full text-sm border border-red-100"
                >
                  {word}
                  <button
                    className="ml-1 hover:bg-red-200 rounded-full p-0.5 transition-colors"
                    onClick={() => handleDelete(word)}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function IdiomPacksPanel() {
  const [packs, setPacks] = useState<IdiomPackListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadAuthor, setUploadAuthor] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewContent, setPreviewContent] = useState('');
  const [validationResult, setValidationResult] = useState<{ valid: boolean; errors: string[]; idiomCount: number } | null>(null);
  const [validating, setValidating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadPacks();
  }, []);

  const loadPacks = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listIdiomPacks();
      setPacks(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载成语包列表失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (pack: IdiomPackListItem) => {
    if (pack.isDefault && pack.enabled) return;
    try {
      setError('');
      if (pack.enabled) {
        await disableIdiomPack(pack.id);
      } else {
        await enableIdiomPack(pack.id);
      }
      setSuccess(pack.enabled ? `已禁用「${pack.name}」` : `已启用「${pack.name}」`);
      setTimeout(() => setSuccess(''), 2000);
      loadPacks();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败';
      setError(msg);
    }
  };

  const handleDelete = async (pack: IdiomPackListItem) => {
    if (pack.isDefault) return;
    if (!confirm(`确定要删除成语包「${pack.name}」吗？此操作不可撤销。`)) return;
    try {
      setError('');
      await deleteIdiomPack(pack.id);
      setSuccess(`已删除「${pack.name}」`);
      setTimeout(() => setSuccess(''), 2000);
      loadPacks();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '删除失败';
      setError(msg);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFile(file);
    setValidationResult(null);

    try {
      const text = await file.text();
      setPreviewContent(text.length > 2000 ? text.slice(0, 2000) + '...（已截断）' : text);

      setValidating(true);
      setError('');
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setValidationResult({ valid: false, errors: ['JSON解析失败，请检查文件格式'], idiomCount: 0 });
        setValidating(false);
        return;
      }

      const result = await validateIdiomPackContent(parsed);
      setValidationResult(result);
    } catch (err) {
      setValidationResult({ valid: false, errors: ['读取文件失败'], idiomCount: 0 });
    } finally {
      setValidating(false);
    }
  };

  const handleUpload = async () => {
    if (!uploadName.trim()) {
      setError('请输入成语包名称');
      return;
    }
    if (!uploadFile) {
      setError('请选择JSON文件');
      return;
    }
    if (!validationResult?.valid) {
      setError('文件校验未通过，请先上传有效的成语JSON文件');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const text = await uploadFile.text();
      const parsed = JSON.parse(text);

      const result = await uploadIdiomPack({
        name: uploadName.trim(),
        description: uploadDesc.trim(),
        author: uploadAuthor.trim() || '房主',
        content: parsed,
      });

      setSuccess(result.message || `成语包「${result.name}」导入成功！`);
      setTimeout(() => setSuccess(''), 3000);
      resetUploadForm();
      setShowUploadModal(false);
      loadPacks();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '导入失败';
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const resetUploadForm = () => {
    setUploadName('');
    setUploadDesc('');
    setUploadAuthor('');
    setUploadFile(null);
    setPreviewContent('');
    setValidationResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleString('zh-CN');
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">出错了</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
          <button className="ml-auto" onClick={() => setError('')}><X size={18} /></button>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 flex items-center gap-3">
          <Check size={20} className="flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-[#7d6f56]">
          共 <span className="font-bold text-[#d13a33]">{packs.length}</span> 个成语包
        </p>
        <div className="flex items-center gap-2">
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm border border-amber-200 text-amber-700 hover:bg-amber-50 transition-all"
            onClick={loadPacks}
          >
            <RefreshCw size={14} className={cn(loading && 'animate-spin')} />
            刷新
          </button>
          <button
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#d13a33] to-[#e85a4f] text-white font-medium shadow-md hover:shadow-lg transition-all hover:scale-[1.02]"
            onClick={() => setShowUploadModal(true)}
          >
            <Plus size={18} />
            <span>导入成语包</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-amber-100 shadow-sm p-12 text-center">
          <RefreshCw size={32} className="animate-spin mx-auto text-[#d13a33] mb-3" />
          <p className="text-[#7d6f56]">加载中...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-amber-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-100">
                <tr>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-[#524738]">成语包</th>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-[#524738]">作者</th>
                  <th className="text-center px-6 py-4 text-sm font-semibold text-[#524738]">成语数量</th>
                  <th className="text-center px-6 py-4 text-sm font-semibold text-[#524738]">状态</th>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-[#524738]">更新时间</th>
                  <th className="text-center px-6 py-4 text-sm font-semibold text-[#524738]">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-50">
                {packs.map((pack) => (
                  <tr key={pack.id} className={cn('hover:bg-amber-50/50 transition-colors', pack.isDefault && 'bg-amber-50/30')}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                          pack.isDefault ? 'bg-gradient-to-br from-amber-100 to-amber-200' : 'bg-gradient-to-br from-red-50 to-orange-50'
                        )}>
                          <BookOpen size={18} className={pack.isDefault ? 'text-amber-700' : 'text-[#d13a33]'} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-[#524738] truncate">{pack.name}</p>
                            {pack.isDefault && (
                              <span className="px-2 py-0.5 text-xs rounded-full bg-amber-100 text-amber-700 font-medium">
                                默认
                              </span>
                            )}
                          </div>
                          {pack.description && (
                            <p className="text-xs text-[#7d6f56] mt-0.5 truncate max-w-xs">
                              {pack.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-[#524738]">{pack.author}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="px-3 py-1 rounded-full bg-amber-100/50 text-amber-700 font-mono font-semibold text-sm">
                        {pack.idiomCount}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={cn(
                        'px-3 py-1 rounded-full text-xs font-medium',
                        pack.enabled
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                      )}>
                        {pack.enabled ? '已启用' : '已禁用'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-[#7d6f56]">
                      {formatDate(pack.updatedAt)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          className={cn(
                            'p-2 rounded-lg transition-all',
                            pack.isDefault && pack.enabled
                              ? 'text-gray-300 cursor-not-allowed'
                              : pack.enabled
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-green-600 hover:bg-green-50'
                          )}
                          onClick={() => handleToggle(pack)}
                          disabled={pack.isDefault && pack.enabled}
                          title={pack.isDefault ? '默认成语包不可禁用' : pack.enabled ? '点击禁用' : '点击启用'}
                        >
                          {pack.enabled ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                        </button>
                        <button
                          className={cn(
                            'p-2 rounded-lg transition-all',
                            pack.isDefault
                              ? 'text-gray-300 cursor-not-allowed'
                              : 'text-red-500 hover:bg-red-50'
                          )}
                          onClick={() => handleDelete(pack)}
                          disabled={pack.isDefault}
                          title={pack.isDefault ? '默认成语包不可删除' : '删除成语包'}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {packs.length === 0 && (
            <div className="p-12 text-center text-[#7d6f56]">
              <BookOpen size={48} className="mx-auto text-gray-300 mb-3" />
              <p>暂无成语包</p>
            </div>
          )}
        </div>
      )}

      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-amber-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#524738] font-calligraphy flex items-center gap-2">
                  <Upload size={20} className="text-[#d13a33]" />
                  导入成语包
                </h2>
                <p className="text-sm text-[#7d6f56] mt-1">上传自定义成语JSON文件</p>
              </div>
              <button
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                onClick={() => {
                  setShowUploadModal(false);
                  resetUploadForm();
                  setError('');
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)] space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-[#524738] mb-2">
                    成语包名称 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={uploadName}
                    onChange={(e) => setUploadName(e.target.value)}
                    placeholder="请输入成语包名称"
                    maxLength={50}
                    className="w-full px-4 py-2.5 rounded-lg border border-amber-200 focus:border-[#d13a33] focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#524738] mb-2">作者</label>
                  <input
                    type="text"
                    value={uploadAuthor}
                    onChange={(e) => setUploadAuthor(e.target.value)}
                    placeholder="房主"
                    maxLength={20}
                    className="w-full px-4 py-2.5 rounded-lg border border-amber-200 focus:border-[#d13a33] focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#524738] mb-2">描述</label>
                  <input
                    type="text"
                    value={uploadDesc}
                    onChange={(e) => setUploadDesc(e.target.value)}
                    placeholder="成语包描述（选填）"
                    maxLength={100}
                    className="w-full px-4 py-2.5 rounded-lg border border-amber-200 focus:border-[#d13a33] focus:ring-2 focus:ring-red-100 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#524738] mb-2">
                  JSON文件 <span className="text-red-500">*</span>
                </label>
                <div
                  className={cn(
                    'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
                    uploadFile
                      ? validationResult?.valid
                        ? 'border-green-300 bg-green-50/50'
                        : 'border-red-300 bg-red-50/50'
                      : 'border-amber-200 bg-amber-50/30 hover:border-[#d13a33] hover:bg-red-50/30'
                  )}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <FileJson size={40} className={cn(
                    'mx-auto mb-3',
                    uploadFile
                      ? validationResult?.valid ? 'text-green-500' : 'text-red-500'
                      : 'text-[#d13a33]'
                  )} />
                  {uploadFile ? (
                    <div>
                      <p className="font-medium text-[#524738]">{uploadFile.name}</p>
                      <p className="text-xs text-[#7d6f56] mt-1">
                        {(uploadFile.size / 1024).toFixed(2)} KB · 点击更换
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-medium text-[#524738]">点击选择JSON文件</p>
                      <p className="text-xs text-[#7d6f56] mt-1">
                        格式：成语字符串数组，或包含 idioms 字段的对象
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {validating && (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center gap-3">
                  <RefreshCw size={18} className="animate-spin" />
                  <span>正在校验文件...</span>
                </div>
              )}

              {validationResult && !validating && (
                <div className={cn(
                  'p-4 rounded-lg border',
                  validationResult.valid
                    ? 'bg-green-50 border-green-200'
                    : 'bg-red-50 border-red-200'
                )}>
                  <div className="flex items-center gap-2 mb-2">
                    {validationResult.valid ? (
                      <Check size={18} className="text-green-600" />
                    ) : (
                      <AlertCircle size={18} className="text-red-600" />
                    )}
                    <span className={cn(
                      'font-semibold',
                      validationResult.valid ? 'text-green-700' : 'text-red-700'
                    )}>
                      {validationResult.valid ? '校验通过' : '校验失败'}
                    </span>
                    <span className={cn(
                      'ml-auto text-sm font-mono px-2 py-0.5 rounded',
                      validationResult.valid ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    )}>
                      {validationResult.idiomCount} 条成语
                    </span>
                  </div>
                  {!validationResult.valid && validationResult.errors.length > 0 && (
                    <ul className="mt-2 space-y-1 text-sm text-red-600 list-disc list-inside">
                      {validationResult.errors.slice(0, 5).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                      {validationResult.errors.length > 5 && (
                        <li>...还有 {validationResult.errors.length - 5} 条错误</li>
                      )}
                    </ul>
                  )}
                </div>
              )}

              {previewContent && (
                <div>
                  <label className="block text-sm font-medium text-[#524738] mb-2">文件预览</label>
                  <pre className="p-4 rounded-lg bg-gray-50 border border-gray-200 text-xs text-gray-700 max-h-40 overflow-auto font-mono">
                    {previewContent}
                  </pre>
                </div>
              )}

              <div className="p-4 rounded-lg bg-amber-50/50 border border-amber-100">
                <p className="text-sm font-medium text-[#524738] mb-2">📋 文件格式说明</p>
                <div className="space-y-2 text-xs text-[#7d6f56]">
                  <p>方式一：直接是字符串数组</p>
                  <pre className="p-3 bg-white rounded border border-amber-100 font-mono">
{`["一心一意", "意气风发", "发愤图强"]`}
                  </pre>
                  <p>方式二：包含 idioms 字段的对象</p>
                  <pre className="p-3 bg-white rounded border border-amber-100 font-mono">
{`{
  "name": "我的成语包",
  "idioms": ["一心一意", "意气风发"]
}`}
                  </pre>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-amber-100 flex justify-end gap-3">
              <button
                className="px-5 py-2.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all font-medium"
                onClick={() => {
                  setShowUploadModal(false);
                  resetUploadForm();
                  setError('');
                }}
              >
                取消
              </button>
              <button
                className={cn(
                  'px-6 py-2.5 rounded-lg text-white font-medium transition-all shadow-md flex items-center gap-2',
                  (!uploadName.trim() || !validationResult?.valid || uploading)
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-[#d13a33] to-[#e85a4f] hover:shadow-lg hover:scale-[1.02]'
                )}
                onClick={handleUpload}
                disabled={!uploadName.trim() || !validationResult?.valid || uploading}
              >
                {uploading && <RefreshCw size={16} className="animate-spin" />}
                <span>{uploading ? '导入中...' : '确认导入'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
