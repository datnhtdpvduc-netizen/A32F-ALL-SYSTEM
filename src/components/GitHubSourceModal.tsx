import React, { useEffect, useState } from 'react';
import {
  X,
  FolderGit2,
  RefreshCw,
  FileJson,
  Check,
  Copy,
  Trash2,
  AlertTriangle,
  HardDrive,
  Layers,
  FileCode2,
  RotateCcw,
} from 'lucide-react';
import {
  buildShareableGitHubAppUrl,
  GitHubLoadMode,
  SavedGitHubConfig,
} from '../config/githubSource';
import {
  formatByteSize,
  GitHubJsonFile,
  GitHubLoadProgress,
} from '../utils/githubLoader';

interface GitHubSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeConfig: SavedGitHubConfig | null;
  detectedFiles: GitHubJsonFile[];
  loadedFilePaths: string[];
  resolvedBranch: string | null;
  fromCache: boolean;
  isLoading: boolean;
  progress: GitHubLoadProgress | null;
  errorMessage: string | null;
  onConnectAndLoad: (config: SavedGitHubConfig, forceRefresh?: boolean) => Promise<void>;
  onResetToEmbedded: () => void;
  onClearCache: () => Promise<void>;
}

export const GitHubSourceModal: React.FC<GitHubSourceModalProps> = ({
  isOpen,
  onClose,
  activeConfig,
  detectedFiles,
  loadedFilePaths,
  resolvedBranch,
  fromCache,
  isLoading,
  progress,
  errorMessage,
  onConnectAndLoad,
  onResetToEmbedded,
  onClearCache,
}) => {
  const [folderUrl, setFolderUrl] = useState<string>(activeConfig?.folderUrl || '');
  const [loadMode, setLoadMode] = useState<GitHubLoadMode>(
    activeConfig?.loadMode || 'merge_all'
  );
  const [selectedFilePath, setSelectedFilePath] = useState<string | undefined>(
    activeConfig?.selectedFilePath
  );
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [cacheClearedMsg, setCacheClearedMsg] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFolderUrl(activeConfig?.folderUrl || '');
      setLoadMode(activeConfig?.loadMode || 'merge_all');
      setSelectedFilePath(activeConfig?.selectedFilePath);
      setCopiedShareLink(false);
      setCacheClearedMsg(false);
    }
  }, [isOpen, activeConfig]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderUrl.trim() || isLoading) return;
    await onConnectAndLoad(
      {
        folderUrl: folderUrl.trim(),
        loadMode,
        selectedFilePath: loadMode === 'single' ? selectedFilePath : undefined,
        autoLoad: true,
      },
      false
    );
  };

  const handleLoadSingleFile = async (file: GitHubJsonFile) => {
    if (isLoading) return;
    setLoadMode('single');
    setSelectedFilePath(file.path);
    await onConnectAndLoad(
      {
        folderUrl: (folderUrl || activeConfig?.folderUrl || '').trim(),
        loadMode: 'single',
        selectedFilePath: file.path,
        autoLoad: true,
      },
      false
    );
  };

  const handleCopyShareUrl = async () => {
    if (!folderUrl.trim()) return;
    const shareUrl = buildShareableGitHubAppUrl({
      folderUrl: folderUrl.trim(),
      loadMode,
      selectedFilePath: loadMode === 'single' ? selectedFilePath : undefined,
      autoLoad: true,
    });
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2200);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  const handleClearCacheClick = async () => {
    await onClearCache();
    setCacheClearedMsg(true);
    setTimeout(() => setCacheClearedMsg(false), 2400);
  };

  const totalFolderSize = detectedFiles.reduce((acc, f) => acc + (f.size || 0), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-[#0b101d] border border-[#24324c] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#090d16] border-b border-[#1e293b] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FolderGit2 className="w-4 h-4 text-sky-400" />
            <div>
              <h2 className="text-sm font-mono font-bold text-white">
                GITHUB FOLDER DATA SOURCE (AUTO-LOAD)
              </h2>
              <p className="text-[11px] text-slate-400">
                Tự động quét và tải file .json / .json.gz dung lượng lớn trực tiếp từ thư mục GitHub của bạn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-[#17233b] disabled:opacity-40 transition-colors"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Form: GitHub Folder URL */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-mono font-semibold text-slate-300 mb-1.5">
                ĐƯỜNG DẪN THƯ MỤC GITHUB (PUBLIC REPO)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={folderUrl}
                  onChange={(e) => setFolderUrl(e.target.value)}
                  placeholder="https://github.com/username/my-repo/tree/main/data"
                  className="flex-1 px-3 py-2 bg-[#090d16] border border-[#1e293b] focus:border-sky-400 rounded text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isLoading || !folderUrl.trim()}
                  className="px-4 py-2 bg-sky-400 hover:bg-sky-300 disabled:opacity-50 text-slate-950 font-mono text-xs font-bold rounded flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  {isLoading ? 'Đang tải...' : 'Quét & Tự động Load'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                Hỗ trợ link folder (<span className="font-mono text-slate-300">github.com/user/repo/tree/main/folder</span>), link repo gốc, shorthand (<span className="font-mono text-slate-300">user/repo/folder</span>), hoặc link file <span className="font-mono text-slate-300">.json</span> / <span className="font-mono text-slate-300">.json.gz</span> trực tiếp.
              </p>
            </div>

            {/* Load Mode Switcher */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLoadMode('merge_all')}
                className={`p-2.5 rounded border text-left transition-colors ${
                  loadMode === 'merge_all'
                    ? 'bg-sky-500/15 border-sky-500/50 text-white'
                    : 'bg-[#090d16] border-[#1e293b] text-slate-400 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold">
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  Tự động gộp tất cả JSON trong folder
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Lý tưởng nếu bạn tách file nặng thành nhiều file (vd: ata_31.json, ata_34.json, hoặc nodes.json + links.json).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setLoadMode('single')}
                className={`p-2.5 rounded border text-left transition-colors ${
                  loadMode === 'single'
                    ? 'bg-sky-500/15 border-sky-500/50 text-white'
                    : 'bg-[#090d16] border-[#1e293b] text-slate-400 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold">
                  <FileCode2 className="w-3.5 h-3.5 text-amber-400" />
                  Chọn 1 file JSON cụ thể
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Dùng khi thư mục chứa nhiều phiên bản hoặc nhiều tàu bay khác nhau và bạn muốn chọn từng file.
                </div>
              </button>
            </div>
          </form>

          {/* Live Download / Parse Progress */}
          {isLoading && progress && (
            <div className="p-3 rounded-md bg-[#0d1424] border border-sky-500/40 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-sky-300 truncate pr-2">{progress.message}</span>
                {progress.percent !== null && (
                  <span className="text-white font-bold shrink-0">{progress.percent}%</span>
                )}
              </div>
              <div className="w-full h-2 bg-[#090d16] rounded overflow-hidden border border-[#1e293b]">
                <div
                  className="h-full bg-sky-400 transition-all duration-150"
                  style={{
                    width: `${progress.percent !== null ? progress.percent : 35}%`,
                  }}
                />
              </div>
              {progress.totalFiles > 1 && (
                <div className="text-[10px] font-mono text-slate-400">
                  File {progress.currentFileIndex} / {progress.totalFiles}
                </div>
              )}
            </div>
          )}

          {/* Error Display */}
          {errorMessage && (
            <div className="p-3 rounded-md bg-red-950/40 border border-red-500/40 flex items-start gap-2.5 text-xs text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {/* Detected JSON files in GitHub Folder */}
          {detectedFiles.length > 0 && (
            <div className="rounded-md bg-[#090d16] border border-[#1e293b] overflow-hidden">
              <div className="px-3 py-2 bg-[#0d1424] border-b border-[#1e293b] flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-200 font-semibold">
                  FILES TRONG FOLDER ({detectedFiles.length})
                  {resolvedBranch ? ` · branch: ${resolvedBranch}` : ''}
                </span>
                <span className="text-slate-400">
                  Tổng: {formatByteSize(totalFolderSize)}
                  {fromCache ? ' · IndexedDB Cache' : ''}
                </span>
              </div>
              <div className="divide-y divide-[#1e293b] max-h-48 overflow-y-auto">
                {detectedFiles.map((file) => {
                  const isActive = loadedFilePaths.includes(file.path);
                  return (
                    <div
                      key={file.path}
                      className="px-3 py-2 flex items-center justify-between gap-3 hover:bg-[#0d1424]/70 transition-colors"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <FileJson
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-mono text-slate-100 truncate flex items-center gap-1.5">
                            <span>{file.name}</span>
                            {file.isGzip && (
                              <span className="text-[10px] px-1 py-0.2 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded">
                                GZIP
                              </span>
                            )}
                            {isActive && (
                              <span className="text-[10px] text-emerald-400 font-semibold">
                                ĐANG DÙNG
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {formatByteSize(file.size)} · SHA {file.sha.slice(0, 7)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleLoadSingleFile(file)}
                        className="px-2.5 py-1 text-[11px] font-mono rounded border border-[#1e293b] bg-[#0d1424] hover:border-sky-500/60 hover:text-sky-300 text-slate-300 transition-colors shrink-0 disabled:opacity-40"
                      >
                        Load riêng
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Practical Tips for Heavy JSONs on GitHub */}
          <div className="p-3 rounded-md bg-[#090d16] border border-[#1e293b] space-y-1.5 text-[11px] text-slate-400 leading-relaxed">
            <div className="font-mono font-semibold text-slate-200 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
              MẸO TỐI ƯU CHO FILE JSON NẶNG TRÊN GITHUB
            </div>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong className="text-slate-200">Tự động cache theo Git SHA (IndexedDB):</strong>{' '}
                Lần mở web tiếp theo sẽ nạp tức thì (&lt;1 giây) từ máy bạn. Khi bạn push file JSON mới lên GitHub, web tự phát hiện SHA mới và tải bản cập nhật.
              </li>
              <li>
                <strong className="text-slate-200">Hỗ trợ file nén .json.gz:</strong>{' '}
                GitHub web giới hạn upload 25MB/file (Git push 100MB). Bạn có thể nén thành <span className="font-mono text-sky-300">ten_file.json.gz</span> (nhẹ hơn 8–10 lần), trình duyệt tự giải nén trực tiếp.
              </li>
              <li>
                <strong className="text-slate-200">Hoặc tách thành nhiều file trong cùng 1 folder:</strong>{' '}
                Chia theo chương ATA hoặc <span className="font-mono text-sky-300">nodes.json</span> + <span className="font-mono text-sky-300">links_1.json</span> — chế độ <em>Tự động gộp</em> sẽ ghép lại hoàn chỉnh.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 bg-[#090d16] border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {activeConfig && (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => onConnectAndLoad(activeConfig, true)}
                className="px-2.5 py-1.5 text-[11px] font-mono rounded border border-[#1e293b] bg-[#0d1424] hover:border-sky-500/50 text-sky-300 flex items-center gap-1.5 transition-colors disabled:opacity-40"
                title="Bỏ qua cache và tải lại trực tiếp từ GitHub"
              >
                <RefreshCw className="w-3 h-3" />
                Force Sync GitHub
              </button>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={handleClearCacheClick}
              className="px-2.5 py-1.5 text-[11px] font-mono rounded border border-[#1e293b] bg-[#0d1424] hover:border-amber-500/50 text-slate-300 hover:text-amber-300 flex items-center gap-1.5 transition-colors disabled:opacity-40"
            >
              <Trash2 className="w-3 h-3" />
              {cacheClearedMsg ? 'Đã xóa Cache!' : 'Xóa Cache'}
            </button>

            {activeConfig && (
              <button
                type="button"
                disabled={isLoading}
                onClick={onResetToEmbedded}
                className="px-2.5 py-1.5 text-[11px] font-mono rounded border border-[#1e293b] bg-[#0d1424] hover:border-red-500/50 text-slate-400 hover:text-red-300 flex items-center gap-1.5 transition-colors disabled:opacity-40"
              >
                <RotateCcw className="w-3 h-3" />
                Về DB mặc định
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {folderUrl.trim() && (
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className="px-3 py-1.5 text-[11px] font-mono rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 flex items-center gap-1.5 transition-colors"
              >
                {copiedShareLink ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    Đã copy link tự load!
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy Link chia sẻ (?gh=...)
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={onClose}
              className="px-3.5 py-1.5 text-[11px] font-mono font-semibold rounded bg-[#17233b] hover:bg-[#1e2d4a] text-white transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
