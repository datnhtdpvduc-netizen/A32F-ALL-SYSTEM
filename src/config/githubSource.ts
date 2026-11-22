export type GitHubLoadMode = 'merge_all' | 'single';

export interface SavedGitHubConfig {
  folderUrl: string;
  loadMode: GitHubLoadMode;
  selectedFilePath?: string; // Used when loadMode === 'single'
  autoLoad: boolean;
}

/**
 * You can optionally hardcode your public GitHub folder URL here (or set VITE_GITHUB_FOLDER_URL in .env)
 * so every visitor automatically loads your heavy JSON dataset(s) from GitHub on startup.
 *
 * Examples:
 *   "https://github.com/your-username/your-repo/tree/main/data"
 *   "your-username/your-repo/data"
 */
export const DEFAULT_GITHUB_FOLDER_URL: string =
  (import.meta.env.VITE_GITHUB_FOLDER_URL as string | undefined)?.trim() || '';

export const DEFAULT_GITHUB_LOAD_MODE: GitHubLoadMode =
  (import.meta.env.VITE_GITHUB_LOAD_MODE as string | undefined)?.trim() === 'single'
    ? 'single'
    : 'merge_all';

const STORAGE_KEY = 'a320_github_source_config_v1';

/**
 * Resolves the active GitHub folder configuration with priority:
 * 1. URL query parameter (?gh=... or ?github=...)
 * 2. User-saved localStorage config
 * 3. Build-time DEFAULT_GITHUB_FOLDER_URL / VITE_GITHUB_FOLDER_URL
 */
export function getInitialGitHubConfig(): SavedGitHubConfig | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const queryGh = (params.get('gh') || params.get('github') || '').trim();
    const queryMode = params.get('mode') === 'single' ? 'single' : 'merge_all';
    const queryFile = (params.get('file') || '').trim() || undefined;

    if (queryGh) {
      return {
        folderUrl: queryGh,
        loadMode: queryFile ? 'single' : queryMode,
        selectedFilePath: queryFile,
        autoLoad: true,
      };
    }
  } catch {
    // Ignore URL parsing errors in restricted environments
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedGitHubConfig>;
      if (parsed && typeof parsed.folderUrl === 'string' && parsed.folderUrl.trim()) {
        return {
          folderUrl: parsed.folderUrl.trim(),
          loadMode: parsed.loadMode === 'single' ? 'single' : 'merge_all',
          selectedFilePath: parsed.selectedFilePath || undefined,
          autoLoad: parsed.autoLoad !== false,
        };
      }
    }
  } catch {
    // Ignore localStorage access errors
  }

  if (DEFAULT_GITHUB_FOLDER_URL) {
    return {
      folderUrl: DEFAULT_GITHUB_FOLDER_URL,
      loadMode: DEFAULT_GITHUB_LOAD_MODE,
      autoLoad: true,
    };
  }

  return null;
}

export function saveGitHubConfig(config: SavedGitHubConfig | null): void {
  try {
    if (!config || !config.folderUrl.trim()) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildShareableGitHubAppUrl(config: SavedGitHubConfig): string {
  const url = new URL(window.location.href);
  url.searchParams.set('gh', config.folderUrl.trim());
  if (config.loadMode === 'single' && config.selectedFilePath) {
    url.searchParams.set('mode', 'single');
    url.searchParams.set('file', config.selectedFilePath);
  } else {
    url.searchParams.delete('mode');
    url.searchParams.delete('file');
  }
  return url.toString();
}
