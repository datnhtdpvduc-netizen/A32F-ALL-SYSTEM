import { AvionicsDataset } from '../types/avionics';
import { GitHubLoadMode } from '../config/githubSource';
import { getCachedDataset, putCachedDataset } from './datasetCache';
import { mergeAvionicsDatasets, parseFlexibleAvionicsJson } from './jsonSchemaParser';

export interface ParsedGitHubSource {
  owner: string;
  repo: string;
  branch?: string;
  folderPath: string;
  directFilePath?: string; // Set when user pasted a direct blob/raw .json(.gz) URL
  displayLabel: string;
}

export interface GitHubJsonFile {
  name: string;
  path: string;
  size: number;
  sha: string;
  downloadUrl: string;
  cdnFallbackUrl?: string;
  isGzip: boolean;
}

export interface GitHubLoadProgress {
  stage: 'scanning' | 'downloading' | 'decompressing' | 'parsing' | 'caching' | 'done';
  message: string;
  currentFileIndex: number;
  totalFiles: number;
  currentFileName?: string;
  loadedBytes: number;
  totalBytes: number;
  percent: number | null;
}

export interface GitHubLoadResult {
  dataset: AvionicsDataset;
  source: ParsedGitHubSource;
  resolvedBranch: string;
  allFilesInFolder: GitHubJsonFile[];
  loadedFiles: GitHubJsonFile[];
  fromCache: boolean;
  totalBytes: number;
  summaryNote: string;
}

const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

function isJsonDataFileName(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.endsWith('.json') || lower.endsWith('.json.gz');
}

function encodeGitHubPath(path: string): string {
  return path
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function buildRawUrl(owner: string, repo: string, branch: string, filePath: string): string {
  return `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/${encodeURIComponent(branch)}/${encodeGitHubPath(filePath)}`;
}

function buildJsDelivrUrl(owner: string, repo: string, branch: string, filePath: string): string {
  return `https://cdn.jsdelivr.net/gh/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}@${encodeURIComponent(branch)}/${encodeGitHubPath(filePath)}`;
}

/**
 * Formats byte counts cleanly for display (e.g. "24.6 MB", "840 KB").
 */
export function formatByteSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Parses a GitHub folder URL, repository URL, direct file URL, or shorthand into structured parts.
 * Supported inputs:
 * - https://github.com/owner/repo/tree/main/data/avionics
 * - https://github.com/owner/repo/blob/main/data/a320.json
 * - https://github.com/owner/repo
 * - https://raw.githubusercontent.com/owner/repo/main/data/a320.json
 * - owner/repo/data/avionics
 * - owner/repo@main/data/avionics
 */
export function parseGitHubSourceUrl(rawInput: string): ParsedGitHubSource {
  const trimmed = rawInput.trim().replace(/\/+$/, '');
  if (!trimmed) {
    throw new Error('Vui lòng nhập đường dẫn folder GitHub (ví dụ: https://github.com/user/repo/tree/main/data).');
  }

  // Case 1: Full HTTP(S) URL
  if (/^https?:\/\//i.test(trimmed)) {
    let url: URL;
    try {
      url = new URL(trimmed);
    } catch {
      throw new Error('URL GitHub không hợp lệ.');
    }

    const host = url.hostname.toLowerCase();
    const parts = url.pathname
      .split('/')
      .filter(Boolean)
      .map((s) => decodeURIComponent(s));

    if (host === 'github.com' || host === 'www.github.com') {
      if (parts.length < 2) {
        throw new Error('URL GitHub cần có dạng https://github.com/<owner>/<repo>/tree/<branch>/<folder>');
      }
      const owner = parts[0];
      const repo = parts[1].replace(/\.git$/i, '');

      if (!SAFE_SEGMENT.test(owner) || !SAFE_SEGMENT.test(repo)) {
        throw new Error('Tên owner hoặc repository GitHub không hợp lệ.');
      }

      if (parts[2] === 'tree' && parts.length >= 4) {
        const branch = parts[3];
        const folderPath = parts.slice(4).join('/');
        return {
          owner,
          repo,
          branch,
          folderPath,
          displayLabel: `${owner}/${repo}${folderPath ? `/${folderPath}` : ''}`,
        };
      }

      if (parts[2] === 'blob' && parts.length >= 5) {
        const branch = parts[3];
        const filePath = parts.slice(4).join('/');
        const folderPath = parts.slice(4, -1).join('/');
        return {
          owner,
          repo,
          branch,
          folderPath,
          directFilePath: filePath,
          displayLabel: `${owner}/${repo}/${filePath}`,
        };
      }

      // Repo root URL: https://github.com/owner/repo
      return {
        owner,
        repo,
        branch: undefined,
        folderPath: '',
        displayLabel: `${owner}/${repo}`,
      };
    }

    if (host === 'raw.githubusercontent.com') {
      // https://raw.githubusercontent.com/owner/repo/branch/path/file.json
      // or https://raw.githubusercontent.com/owner/repo/refs/heads/main/path/file.json
      if (parts.length < 4) {
        throw new Error('URL raw.githubusercontent.com không đầy đủ.');
      }
      const owner = parts[0];
      const repo = parts[1];
      let branch = parts[2];
      let rest = parts.slice(3);

      if (branch === 'refs' && rest[0] === 'heads' && rest.length >= 3) {
        branch = rest[1];
        rest = rest.slice(2);
      }

      const filePath = rest.join('/');
      const folderPath = rest.slice(0, -1).join('/');
      return {
        owner,
        repo,
        branch,
        folderPath,
        directFilePath: isJsonDataFileName(filePath) ? filePath : undefined,
        displayLabel: `${owner}/${repo}/${filePath}`,
      };
    }

    throw new Error('Chỉ hỗ trợ URL từ github.com hoặc raw.githubusercontent.com.');
  }

  // Case 2: Shorthand "owner/repo", "owner/repo/folder", or "owner/repo@branch/folder"
  const parts = trimmed.split('/').filter(Boolean);
  if (parts.length < 2) {
    throw new Error('Định dạng phải là owner/repo/folder hoặc link https://github.com/...');
  }

  const owner = parts[0];
  let repoSegment = parts[1];
  let branch: string | undefined;

  if (repoSegment.includes('@')) {
    const [r, b] = repoSegment.split('@');
    repoSegment = r;
    branch = b || undefined;
  }

  if (!SAFE_SEGMENT.test(owner) || !SAFE_SEGMENT.test(repoSegment)) {
    throw new Error('Tên owner hoặc repository GitHub không hợp lệ.');
  }

  const restPath = parts.slice(2).join('/');
  const isDirectFile = isJsonDataFileName(restPath);

  return {
    owner,
    repo: repoSegment,
    branch,
    folderPath: isDirectFile ? parts.slice(2, -1).join('/') : restPath,
    directFilePath: isDirectFile ? restPath : undefined,
    displayLabel: `${owner}/${repoSegment}${restPath ? `/${restPath}` : ''}`,
  };
}

async function resolveDefaultBranch(owner: string, repo: string): Promise<string> {
  const res = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    {
      headers: { Accept: 'application/vnd.github+json' },
    }
  );
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error(
        `Không tìm thấy repo "${owner}/${repo}". Hãy đảm bảo repo ở chế độ Public.`
      );
    }
    if (res.status === 403) {
      throw new Error(
        'GitHub API tạm thời bị giới hạn tốc độ (rate limit). Hãy thử lại sau vài phút hoặc nhập kèm tên branch (vd: /tree/main/folder).'
      );
    }
    throw new Error(`Lỗi kết nối GitHub Repo API (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { default_branch?: string };
  return data.default_branch || 'main';
}

interface GitHubContentItem {
  name: string;
  path: string;
  size: number;
  sha: string;
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  download_url: string | null;
}

/**
 * Scans a GitHub folder and returns all .json and .json.gz files inside it.
 */
export async function listGitHubFolderJsonFiles(
  source: ParsedGitHubSource
): Promise<{ branch: string; files: GitHubJsonFile[] }> {
  const branch = source.branch || (await resolveDefaultBranch(source.owner, source.repo));

  const apiPath = source.folderPath
    ? `/${encodeGitHubPath(source.folderPath)}`
    : '';
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(
    source.owner
  )}/${encodeURIComponent(source.repo)}/contents${apiPath}?ref=${encodeURIComponent(branch)}`;

  const res = await fetch(apiUrl, {
    headers: { Accept: 'application/vnd.github+json' },
  });

  if (!res.ok) {
    // If user gave a direct file path and Contents API failed (e.g. rate limit), still allow direct raw download
    if (source.directFilePath) {
      const fileName = source.directFilePath.split('/').pop() || source.directFilePath;
      return {
        branch,
        files: [
          {
            name: fileName,
            path: source.directFilePath,
            size: 0,
            sha: `direct:${branch}:${source.directFilePath}`,
            downloadUrl: buildRawUrl(source.owner, source.repo, branch, source.directFilePath),
            cdnFallbackUrl: buildJsDelivrUrl(
              source.owner,
              source.repo,
              branch,
              source.directFilePath
            ),
            isGzip: fileName.toLowerCase().endsWith('.gz'),
          },
        ],
      };
    }

    if (res.status === 404) {
      throw new Error(
        `Không tìm thấy folder "${source.folderPath || '/'}" trong ${source.owner}/${source.repo} (branch: ${branch}). Hãy kiểm tra repo Public và đúng đường dẫn.`
      );
    }
    if (res.status === 403) {
      throw new Error(
        'GitHub API đạt giới hạn 60 req/giờ cho IP hiện tại. Bạn có thể dán trực tiếp link raw file .json hoặc thử lại sau ít phút.'
      );
    }
    throw new Error(`Không thể đọc danh sách file từ GitHub (HTTP ${res.status}).`);
  }

  const rawData = await res.json();
  const items: GitHubContentItem[] = Array.isArray(rawData) ? rawData : [rawData];

  const jsonFiles: GitHubJsonFile[] = items
    .filter((item) => item.type === 'file' && isJsonDataFileName(item.name))
    .map((item) => ({
      name: item.name,
      path: item.path,
      size: item.size || 0,
      sha: item.sha,
      downloadUrl:
        item.download_url || buildRawUrl(source.owner, source.repo, branch, item.path),
      cdnFallbackUrl:
        item.size > 0 && item.size < 20 * 1024 * 1024
          ? buildJsDelivrUrl(source.owner, source.repo, branch, item.path)
          : undefined,
      isGzip: item.name.toLowerCase().endsWith('.gz'),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  return { branch, files: jsonFiles };
}

async function readStreamWithProgress(
  response: Response,
  expectedBytes: number,
  onChunk: (loadedBytes: number, totalBytes: number) => void
): Promise<Uint8Array> {
  const headerLen = Number(response.headers.get('content-length')) || 0;
  const totalBytes = headerLen > 0 ? headerLen : expectedBytes;

  if (!response.body) {
    const buf = new Uint8Array(await response.arrayBuffer());
    onChunk(buf.byteLength, buf.byteLength);
    return buf;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  let lastEmit = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      const now = performance.now();
      if (now - lastEmit > 80) {
        onChunk(loaded, totalBytes);
        lastEmit = now;
      }
    }
  }

  onChunk(loaded, Math.max(totalBytes, loaded));

  const merged = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

function isGzipMagicBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

async function decompressGzipBytes(compressed: Uint8Array): Promise<string> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Trình duyệt hiện tại không hỗ trợ giải nén .json.gz (DecompressionStream).');
  }
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).text();
}

async function downloadAndParseSingleFile(
  file: GitHubJsonFile,
  fileIdx: number,
  totalFiles: number,
  onProgress?: (p: GitHubLoadProgress) => void
): Promise<AvionicsDataset> {
  const emit = (partial: Omit<GitHubLoadProgress, 'currentFileIndex' | 'totalFiles' | 'currentFileName'>) => {
    onProgress?.({
      ...partial,
      currentFileIndex: fileIdx + 1,
      totalFiles,
      currentFileName: file.name,
    });
  };

  emit({
    stage: 'downloading',
    message: `Đang tải ${file.name}${file.size ? ` (${formatByteSize(file.size)})` : ''}...`,
    loadedBytes: 0,
    totalBytes: file.size,
    percent: file.size > 0 ? 0 : null,
  });

  let response: Response | null = null;
  try {
    response = await fetch(file.downloadUrl);
  } catch {
    response = null;
  }

  if ((!response || !response.ok) && file.cdnFallbackUrl) {
    response = await fetch(file.cdnFallbackUrl);
  }

  if (!response || !response.ok) {
    throw new Error(
      `Tải file "${file.name}" thất bại (HTTP ${response?.status ?? 'NETWORK_ERROR'}).`
    );
  }

  const rawBytes = await readStreamWithProgress(response, file.size, (loaded, total) => {
    const percent = total > 0 ? Math.min(99, Math.round((loaded / total) * 100)) : null;
    emit({
      stage: 'downloading',
      message: `Đang tải ${file.name} · ${formatByteSize(loaded)}${
        total > 0 ? ` / ${formatByteSize(total)}` : ''
      }`,
      loadedBytes: loaded,
      totalBytes: total,
      percent,
    });
  });

  let jsonText: string;
  if (isGzipMagicBytes(rawBytes)) {
    emit({
      stage: 'decompressing',
      message: `Đang giải nén GZIP ${file.name}...`,
      loadedBytes: rawBytes.byteLength,
      totalBytes: rawBytes.byteLength,
      percent: 99,
    });
    jsonText = await decompressGzipBytes(rawBytes);
  } else {
    jsonText = new TextDecoder('utf-8').decode(rawBytes);
  }

  emit({
    stage: 'parsing',
    message: `Đang phân tích dữ liệu Avionics (${file.name})...`,
    loadedBytes: rawBytes.byteLength,
    totalBytes: rawBytes.byteLength,
    percent: 99,
  });

  // Yield briefly so UI renders the parsing status cleanly before synchronous JSON.parse on huge files
  await new Promise((r) => setTimeout(r, 20));

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `File "${file.name}" không đúng định dạng JSON: ${
        err instanceof Error ? err.message : 'Syntax error'
      }`
    );
  }

  const { dataset } = parseFlexibleAvionicsJson(parsedRaw);
  return dataset;
}

/**
 * Full end-to-end loader:
 * 1. Parses GitHub folder/file URL
 * 2. Scans folder for .json / .json.gz files
 * 3. Checks IndexedDB cache against GitHub git SHAs (instant load if unchanged)
 * 4. Downloads heavy file(s) with progress, merges if multiple, caches to IndexedDB
 */
export async function loadAvionicsFromGitHubFolder(options: {
  folderUrl: string;
  loadMode: GitHubLoadMode;
  selectedFilePath?: string;
  forceRefresh?: boolean;
  onProgress?: (progress: GitHubLoadProgress) => void;
}): Promise<GitHubLoadResult> {
  const { folderUrl, loadMode, selectedFilePath, forceRefresh, onProgress } = options;
  const source = parseGitHubSourceUrl(folderUrl);

  onProgress?.({
    stage: 'scanning',
    message: `Đang quét folder GitHub ${source.displayLabel}...`,
    currentFileIndex: 0,
    totalFiles: 0,
    loadedBytes: 0,
    totalBytes: 0,
    percent: null,
  });

  const { branch, files: allFilesInFolder } = await listGitHubFolderJsonFiles(source);

  if (allFilesInFolder.length === 0) {
    throw new Error(
      `Folder "${source.displayLabel}" không có file .json hoặc .json.gz nào.`
    );
  }

  // Decide which files to load
  let targetFiles: GitHubJsonFile[] = allFilesInFolder;
  if (source.directFilePath) {
    const exact = allFilesInFolder.find((f) => f.path === source.directFilePath);
    targetFiles = exact ? [exact] : [allFilesInFolder[0]];
  } else if (loadMode === 'single') {
    const picked =
      (selectedFilePath && allFilesInFolder.find((f) => f.path === selectedFilePath)) ||
      allFilesInFolder[0];
    targetFiles = [picked];
  }

  const signatureSha = targetFiles.map((f) => `${f.path}@${f.sha}`).join('|');
  const cacheKey = `gh:${source.owner}/${source.repo}@${branch}/${source.folderPath}:${loadMode}:${
    loadMode === 'single' ? targetFiles[0].path : 'ALL'
  }`;

  // Check IndexedDB cache first unless forceRefresh is requested
  if (!forceRefresh) {
    const cached = await getCachedDataset(cacheKey);
    if (cached && cached.signatureSha === signatureSha && cached.dataset.nodes.length > 0) {
      onProgress?.({
        stage: 'done',
        message: 'Đã nạp tức thì từ bộ nhớ đệm cục bộ (đồng bộ SHA với GitHub).',
        currentFileIndex: targetFiles.length,
        totalFiles: targetFiles.length,
        loadedBytes: cached.totalBytes,
        totalBytes: cached.totalBytes,
        percent: 100,
      });

      return {
        dataset: cached.dataset,
        source,
        resolvedBranch: branch,
        allFilesInFolder,
        loadedFiles: targetFiles,
        fromCache: true,
        totalBytes: cached.totalBytes,
        summaryNote: buildSummaryNote(source, targetFiles, true),
      };
    }
  }

  // Download & parse each target file sequentially to keep peak RAM controlled for heavy JSONs
  const parsedDatasets: AvionicsDataset[] = [];
  let totalBytes = 0;

  for (let i = 0; i < targetFiles.length; i++) {
    const f = targetFiles[i];
    const ds = await downloadAndParseSingleFile(f, i, targetFiles.length, onProgress);
    parsedDatasets.push(ds);
    totalBytes += f.size;
  }

  const mergedDataset = mergeAvionicsDatasets(parsedDatasets);

  onProgress?.({
    stage: 'caching',
    message: 'Đang lưu cache IndexedDB để lần mở sau tải tức thì...',
    currentFileIndex: targetFiles.length,
    totalFiles: targetFiles.length,
    loadedBytes: totalBytes,
    totalBytes,
    percent: 100,
  });

  await putCachedDataset({
    cacheKey,
    signatureSha,
    savedAt: Date.now(),
    sourceLabel: source.displayLabel,
    fileNames: targetFiles.map((f) => f.name),
    totalBytes,
    dataset: mergedDataset,
  });

  onProgress?.({
    stage: 'done',
    message: `Hoàn tất! Đã tải ${mergedDataset.nodes.length.toLocaleString()} FINs & ${mergedDataset.links.length.toLocaleString()} links.`,
    currentFileIndex: targetFiles.length,
    totalFiles: targetFiles.length,
    loadedBytes: totalBytes,
    totalBytes,
    percent: 100,
  });

  return {
    dataset: mergedDataset,
    source,
    resolvedBranch: branch,
    allFilesInFolder,
    loadedFiles: targetFiles,
    fromCache: false,
    totalBytes,
    summaryNote: buildSummaryNote(source, targetFiles, false),
  };
}

function buildSummaryNote(
  source: ParsedGitHubSource,
  loadedFiles: GitHubJsonFile[],
  fromCache: boolean
): string {
  const prefix = fromCache ? 'GitHub (Cached)' : 'GitHub Live';
  if (loadedFiles.length === 1) {
    return `${prefix} · ${source.owner}/${source.repo} (${loadedFiles[0].name})`;
  }
  return `${prefix} · ${source.displayLabel} (${loadedFiles.length} JSON files merged)`;
}

export interface LocalRepoManifestFile {
  name: string;
  size: number;
  isGzip: boolean;
  mtimeMs: number;
}

export interface LocalRepoLoadResult {
  dataset: AvionicsDataset;
  files: LocalRepoManifestFile[];
  fromCache: boolean;
  summaryNote: string;
}

/**
 * Automatically discovers and loads all .json / .json.gz files placed in
 * /public/avionics-data/ (served via /avionics-data/manifest.json).
 * Returns null if the folder has no JSON files yet.
 */
export async function loadAvionicsFromLocalRepoFolder(options?: {
  forceRefresh?: boolean;
  onProgress?: (progress: GitHubLoadProgress) => void;
}): Promise<LocalRepoLoadResult | null> {
  const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const manifestUrl = `${baseUrl}/avionics-data/manifest.json`;

  let manifestRes: Response;
  try {
    manifestRes = await fetch(manifestUrl, { cache: 'no-store' });
  } catch {
    return null;
  }

  if (!manifestRes.ok) {
    return null;
  }

  let manifest: { files?: LocalRepoManifestFile[] };
  try {
    manifest = (await manifestRes.json()) as { files?: LocalRepoManifestFile[] };
  } catch {
    return null;
  }

  const files = Array.isArray(manifest.files) ? manifest.files : [];
  if (files.length === 0) {
    return null;
  }

  const signatureSha = files.map((f) => `${f.name}@${f.size}@${f.mtimeMs}`).join('|');
  const cacheKey = 'local-repo:public/avionics-data:ALL';

  if (!options?.forceRefresh) {
    const cached = await getCachedDataset(cacheKey);
    if (cached && cached.signatureSha === signatureSha && cached.dataset.nodes.length > 0) {
      return {
        dataset: cached.dataset,
        files,
        fromCache: true,
        summaryNote:
          files.length === 1
            ? `Repo Folder (Cached) · public/avionics-data/${files[0].name}`
            : `Repo Folder (Cached) · public/avionics-data (${files.length} files merged)`,
      };
    }
  }

  const parsedDatasets: AvionicsDataset[] = [];
  let totalBytes = 0;

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const pseudoGhFile: GitHubJsonFile = {
      name: f.name,
      path: `public/avionics-data/${f.name}`,
      size: f.size,
      sha: `${f.size}-${f.mtimeMs}`,
      downloadUrl: `${baseUrl}/avionics-data/${encodeURIComponent(f.name)}`,
      isGzip: f.isGzip,
    };
    const ds = await downloadAndParseSingleFile(
      pseudoGhFile,
      i,
      files.length,
      options?.onProgress
    );
    parsedDatasets.push(ds);
    totalBytes += f.size;
  }

  const mergedDataset = mergeAvionicsDatasets(parsedDatasets);

  options?.onProgress?.({
    stage: 'caching',
    message: 'Đang lưu cache IndexedDB cho lần mở sau...',
    currentFileIndex: files.length,
    totalFiles: files.length,
    loadedBytes: totalBytes,
    totalBytes,
    percent: 100,
  });

  await putCachedDataset({
    cacheKey,
    signatureSha,
    savedAt: Date.now(),
    sourceLabel: 'public/avionics-data',
    fileNames: files.map((f) => f.name),
    totalBytes,
    dataset: mergedDataset,
  });

  return {
    dataset: mergedDataset,
    files,
    fromCache: false,
    summaryNote:
      files.length === 1
        ? `Repo Folder · public/avionics-data/${files[0].name}`
        : `Repo Folder · public/avionics-data (${files.length} files merged)`,
  };
}

export async function fetchLocalRepoManifest(): Promise<LocalRepoManifestFile[]> {
  const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const manifestUrl = `${baseUrl}/avionics-data/manifest.json`;
  try {
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { files?: LocalRepoManifestFile[] };
    return Array.isArray(data.files) ? data.files : [];
  } catch {
    return [];
  }
}

export async function loadSingleLocalRepoFile(
  file: LocalRepoManifestFile,
  options?: {
    forceRefresh?: boolean;
    onProgress?: (progress: GitHubLoadProgress) => void;
  }
): Promise<LocalRepoLoadResult> {
  const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const signatureSha = `${file.name}@${file.size}@${file.mtimeMs}`;
  const cacheKey = `local-repo:single:${file.name}`;

  if (!options?.forceRefresh) {
    const cached = await getCachedDataset(cacheKey);
    if (cached && cached.signatureSha === signatureSha && cached.dataset.nodes.length > 0) {
      return {
        dataset: cached.dataset,
        files: [file],
        fromCache: true,
        summaryNote: `eDOC Cached · ${file.name}`,
      };
    }
  }

  const pseudoGhFile: GitHubJsonFile = {
    name: file.name,
    path: `public/avionics-data/${file.name}`,
    size: file.size,
    sha: `${file.size}-${file.mtimeMs}`,
    downloadUrl: `${baseUrl}/avionics-data/${encodeURIComponent(file.name)}`,
    isGzip: file.isGzip,
  };

  const dataset = await downloadAndParseSingleFile(pseudoGhFile, 0, 1, options?.onProgress);

  await putCachedDataset({
    cacheKey,
    signatureSha,
    savedAt: Date.now(),
    sourceLabel: `public/avionics-data/${file.name}`,
    fileNames: [file.name],
    totalBytes: file.size,
    dataset,
  });

  return {
    dataset,
    files: [file],
    fromCache: false,
    summaryNote: `eDOC · ${file.name}`,
  };
}


