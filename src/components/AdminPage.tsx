import { useState, useEffect, useRef } from 'react';
import { Upload, Trash2, ToggleLeft, ToggleRight, BookOpen, RefreshCw, FileJson, Check, X, AlertCircle, ChevronLeft, Plus } from 'lucide-react';
import { cn } from '../lib/utils';
import {
  listIdiomPacks,
  deleteIdiomPack,
  enableIdiomPack,
  disableIdiomPack,
  uploadIdiomPack,
  validateIdiomPackContent,
} from '../lib/idiomPackApi';
import type { IdiomPackListItem } from '../types/game';
import { useGameStore } from '../store/useGameStore';

export function AdminPage() {
  const { setView } = useGameStore();
  const [packs, setPacks] = useState<IdiomPackListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadAuthor, setUploadAuthor] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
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
                <BookOpen className="text-[#d13a33]" size={28} />
                成语包管理后台
              </h1>
              <p className="text-sm text-[#7d6f56] mt-1">管理成语游戏的成语词库</p>
            </div>
          </div>
          <button
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#d13a33] to-[#e85a4f] text-white font-medium shadow-md hover:shadow-lg transition-all hover:scale-[1.02]"
            onClick={() => setShowUploadModal(true)}
          >
            <Plus size={18} />
            <span>导入成语包</span>
          </button>
        </div>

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
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm border border-amber-200 text-amber-700 hover:bg-amber-50 transition-all"
            onClick={loadPacks}
          >
            <RefreshCw size={14} className={cn(loading && 'animate-spin')} />
            刷新
          </button>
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
    </div>
  );
}
