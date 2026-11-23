import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, FolderGit2 } from 'lucide-react';
import { AvionicsDataset, ParsedWireEntry } from './types/avionics';
import {
  getInitialGitHubConfig,
  saveGitHubConfig,
  SavedGitHubConfig,
} from './config/githubSource';
import {
  AircraftFleetEntry,
  buildMergedAircraftFleet,
  DEFAULT_AIRCRAFT_ID,
  formatFsnDisplay,
  getFsnBatchForNumber,
  groupLocalEdocPackages,
  loadCustomFleetEntries,
  resolveEdocPackageForAircraft,
  saveCustomFleetEntries,
} from './config/aircraftFleet';
import { clearAllCachedDatasets } from './utils/datasetCache';
import {
  fetchLocalRepoManifest,
  GitHubJsonFile,
  GitHubLoadProgress,
  loadAvionicsFromGitHubFolder,
  loadSingleLocalRepoFile,
  LocalRepoManifestFile,
} from './utils/githubLoader';
import {
  clearSplitEdocCache,
  LoadedSplitEdocBundle,
  loadSplitEdocPackage,
} from './utils/edocSplitLoader';
import { buildWorkbenchIndexes } from './utils/wireCatalogEngine';
import { MobileWireLookup } from './components/MobileWireLookup';
import { EspmToolingView } from './components/EspmToolingView';
import { GitHubSourceModal } from './components/GitHubSourceModal';

type ActiveTab = 'WIRING' | 'ESPM';

export default function App() {
  // Local repo manifest & split eDOC bundles (per FSN package)
  const [localManifestFiles, setLocalManifestFiles] = useState<LocalRepoManifestFile[]>([]);
  const [activeSplitBundle, setActiveSplitBundle] = useState<LoadedSplitEdocBundle | null>(null);
  const splitBundleCacheRef = useRef<Map<string, LoadedSplitEdocBundle>>(new Map());

  // Legacy fallback dataset (only used if user connects an external GitHub combined JSON)
  const [legacyDataset, setLegacyDataset] = useState<AvionicsDataset | null>(null);

  // VJC 121-aircraft fleet + custom tail entries
  const [customFleet, setCustomFleet] = useState<AircraftFleetEntry[]>(() =>
    loadCustomFleetEntries()
  );
  const [selectedAircraftId, setSelectedAircraftId] = useState<string>(DEFAULT_AIRCRAFT_ID);

  // Data source modal & loading state
  const [githubConfig, setGithubConfig] = useState<SavedGitHubConfig | null>(() =>
    getInitialGitHubConfig()
  );
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState<boolean>(false);
  const [githubFiles, setGithubFiles] = useState<GitHubJsonFile[]>([]);
  const [loadedFilePaths, setLoadedFilePaths] = useState<string[]>([]);
  const [resolvedBranch, setResolvedBranch] = useState<string | null>(null);
  const [loadedFromCache, setLoadedFromCache] = useState<boolean>(false);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [loadProgress, setLoadProgress] = useState<GitHubLoadProgress | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Navigation & Active Lookup States
  const [activeTab, setActiveTab] = useState<ActiveTab>('WIRING');
  const [selectedFin, setSelectedFin] = useState<string>('17LV');
  const [selectedWire, setSelectedWire] = useState<ParsedWireEntry | null>(null);
  const [espmContactPn, setEspmContactPn] = useState<string>('EN3155-018M1618');

  const fleet = useMemo(() => buildMergedAircraftFleet(customFleet), [customFleet]);

  const edocPackages = useMemo(
    () => groupLocalEdocPackages(localManifestFiles),
    [localManifestFiles]
  );

  const selectedAircraft = useMemo(() => {
    const found = fleet.find((f) => f.id === selectedAircraftId);
    if (found) return found;
    return fleet.find((f) => f.id === DEFAULT_AIRCRAFT_ID) || fleet[0];
  }, [fleet, selectedAircraftId]);

  const aircraftMatch = useMemo(
    () => resolveEdocPackageForAircraft(selectedAircraft, edocPackages),
    [selectedAircraft, edocPackages]
  );

  const legacyIndexes = useMemo(
    () => (legacyDataset ? buildWorkbenchIndexes(legacyDataset) : null),
    [legacyDataset]
  );

  // Load local split AWL + ESPM package whenever matched package changes
  const loadPackageForKey = useCallback(
    async (pkgKey: string, forceRefresh = false) => {
      const pkg = edocPackages.find((p) => p.key === pkgKey);
      if (!pkg) return;

      // Return immediately from in-memory cache if already loaded for this FSN batch
      if (!forceRefresh) {
        const memCached = splitBundleCacheRef.current.get(pkg.key);
        if (memCached) {
          setActiveSplitBundle(memCached);
          setLegacyDataset(null);
          setLoadedFilePaths(memCached.loadedFiles);
          setLoadedFromCache(memCached.fromCache);
          setLoadError(null);
          return;
        }
      }

      setIsLoadingData(true);
      setLoadError(null);

      try {
        // Priority path: split *_AWL.json.gz + *_ESPM.json.gz
        if (pkg.awlFile || pkg.espmFile) {
          const bundle = await loadSplitEdocPackage(pkg, {
            forceRefresh,
            onProgress: (p) => setLoadProgress(p),
          });
          splitBundleCacheRef.current.set(pkg.key, bundle);
          setActiveSplitBundle(bundle);
          setLegacyDataset(null);
          setLoadedFilePaths(bundle.loadedFiles);
          setLoadedFromCache(bundle.fromCache);

          // Ensure selected FIN exists in the newly loaded AWL index
          if (bundle.awlIndex) {
            setSelectedFin((prev) => {
              if (
                prev &&
                (bundle.awlIndex!.equipmentsByFin.has(prev) ||
                  bundle.awlIndex!.wiresByFin.has(prev))
              ) {
                return prev;
              }
              const preferred = ['17LV', '15LV', '1CA1', '1WT1', '1FP1'];
              return (
                preferred.find((f) => bundle.awlIndex!.wiresByFin.has(f)) ||
                bundle.awlIndex!.searchableFins.find((f) => f.wireCount > 0)?.fin ||
                '17LV'
              );
            });
          }
          return;
        }

        // Legacy combined single file fallback if a package has only combined JSON
        if (pkg.combinedFile) {
          const res = await loadSingleLocalRepoFile(pkg.combinedFile, {
            forceRefresh,
            onProgress: (p) => setLoadProgress(p),
          });
          setActiveSplitBundle(null);
          setLegacyDataset(res.dataset);
          setLoadedFilePaths([pkg.combinedFile.name]);
          setLoadedFromCache(res.fromCache);
        }
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : `Lỗi đọc gói dữ liệu eDOC (${pkg.key}).`
        );
      } finally {
        setIsLoadingData(false);
        setLoadProgress(null);
      }
    },
    [edocPackages]
  );

  // External GitHub folder connection (optional override via Data modal)
  const handleConnectAndLoadGitHub = useCallback(
    async (config: SavedGitHubConfig, forceRefresh = false) => {
      setIsLoadingData(true);
      setLoadError(null);
      setLoadProgress({
        stage: 'scanning',
        message: 'Đang kết nối GitHub...',
        currentFileIndex: 0,
        totalFiles: 0,
        loadedBytes: 0,
        totalBytes: 0,
        percent: null,
      });

      try {
        const result = await loadAvionicsFromGitHubFolder({
          folderUrl: config.folderUrl,
          loadMode: config.loadMode,
          selectedFilePath: config.selectedFilePath,
          forceRefresh,
          onProgress: (p) => setLoadProgress(p),
        });

        const normalizedConfig: SavedGitHubConfig = {
          folderUrl: config.folderUrl.trim(),
          loadMode: config.loadMode,
          selectedFilePath:
            config.loadMode === 'single' ? result.loadedFiles[0]?.path : undefined,
          autoLoad: true,
        };

        saveGitHubConfig(normalizedConfig);
        setGithubConfig(normalizedConfig);
        setGithubFiles(result.allFilesInFolder);
        setLoadedFilePaths(result.loadedFiles.map((f) => f.path));
        setResolvedBranch(result.resolvedBranch);
        setLoadedFromCache(result.fromCache);
        setActiveSplitBundle(null);
        setLegacyDataset(result.dataset);
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : 'Không thể tải dữ liệu JSON từ GitHub.'
        );
      } finally {
        setIsLoadingData(false);
        setLoadProgress(null);
      }
    },
    []
  );

  const handleResetToLocalEdoc = useCallback(() => {
    saveGitHubConfig(null);
    setGithubConfig(null);
    setGithubFiles([]);
    setResolvedBranch(null);
    setLegacyDataset(null);
    setLoadError(null);
    if (aircraftMatch.pkg) {
      loadPackageForKey(aircraftMatch.pkg.key, false);
    }
  }, [aircraftMatch.pkg, loadPackageForKey]);

  const handleClearCache = useCallback(async () => {
    splitBundleCacheRef.current.clear();
    await Promise.all([clearSplitEdocCache(), clearAllCachedDatasets()]);
    setLoadedFromCache(false);
    if (aircraftMatch.pkg) {
      loadPackageForKey(aircraftMatch.pkg.key, true);
    }
  }, [aircraftMatch.pkg, loadPackageForKey]);

  // Boot: scan public/avionics-data/manifest.json
  useEffect(() => {
    let isMounted = true;
    fetchLocalRepoManifest().then((files) => {
      if (isMounted) setLocalManifestFiles(files);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Automatically load the matching FSN package whenever manifest or selected aircraft changes
  useEffect(() => {
    if (githubConfig?.autoLoad) {
      handleConnectAndLoadGitHub(githubConfig, false);
      return;
    }
    if (aircraftMatch.pkg) {
      if (activeSplitBundle?.packageKey !== aircraftMatch.pkg.key) {
        loadPackageForKey(aircraftMatch.pkg.key, false);
      }
    }
  }, [
    aircraftMatch.pkg,
    activeSplitBundle?.packageKey,
    githubConfig,
    handleConnectAndLoadGitHub,
    loadPackageForKey,
  ]);

  const handleSelectAircraft = useCallback((aircraftId: string) => {
    setSelectedAircraftId(aircraftId);
    setSelectedWire(null);
  }, []);

  const handleAddCustomAircraft = useCallback(
    (entry: { tailReg: string; model: string; fsn: number; msn: string; engine: string }) => {
      const id = `custom-${Date.now()}`;
      const newEntry: AircraftFleetEntry = {
        id,
        tailReg: entry.tailReg,
        model: entry.model,
        fsn: entry.fsn,
        msn: entry.msn,
        engine: entry.engine,
        fsnBatch: getFsnBatchForNumber(entry.fsn),
        isCustom: true,
      };
      setCustomFleet((prev) => {
        const next = [newEntry, ...prev];
        saveCustomFleetEntries(next);
        return next;
      });
      setSelectedAircraftId(id);
    },
    []
  );

  const handleDeleteCustomAircraft = useCallback((aircraftId: string) => {
    setCustomFleet((prev) => {
      const next = prev.filter((item) => item.id !== aircraftId);
      saveCustomFleetEntries(next);
      return next;
    });
    setSelectedAircraftId(DEFAULT_AIRCRAFT_ID);
  }, []);

  const handleOpenEspmForWire = useCallback((contactPn: string, wire: ParsedWireEntry) => {
    setSelectedWire(wire);
    if (contactPn.trim()) {
      setEspmContactPn(contactPn.trim());
    }
    setActiveTab('ESPM');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Only expose active bundle's AWL/ESPM if it matches the selected aircraft's FSN batch
  const activeAwlForAircraft =
    aircraftMatch.pkg && activeSplitBundle?.packageKey === aircraftMatch.pkg.key
      ? activeSplitBundle.awlIndex
      : null;

  const activeEspmDocs = activeSplitBundle?.espmDocuments || [];
  const activeEspmFsnLabel = activeSplitBundle
    ? `FSN ${formatFsnDisplay(activeSplitBundle.fsn)}`
    : undefined;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50 text-slate-950">
      {/* ==================== COMPACT MOBILE-FIRST TOP BAR (48px) ==================== */}
      <header className="sticky top-0 z-40 h-12 shrink-0 flex items-center justify-between gap-4 sm:gap-8 px-3.5 sm:px-5 bg-white/95 backdrop-blur-md border-b border-slate-300">
        <a
          href="#tra-fin"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('WIRING');
          }}
          className="text-sm font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0 font-mono"
        >
          VJC AWL
        </a>

        <nav className="flex items-center gap-5 text-xs sm:text-sm font-semibold text-slate-700">
          <a
            href="#tra-fin"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('WIRING');
            }}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'WIRING'
                ? 'text-sky-800 border-b-2 border-sky-700 font-bold'
                : 'hover:text-slate-950'
            }`}
          >
            Tra FIN
          </a>
          <a
            href="#espm"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('ESPM');
            }}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'ESPM'
                ? 'text-sky-800 border-b-2 border-sky-700 font-bold'
                : 'hover:text-slate-950'
            }`}
          >
            ESPM ({activeEspmDocs.length})
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setIsGitHubModalOpen(true)}
            className="h-9 px-3 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-mono font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <FolderGit2 className="w-3.5 h-3.5" />
            Data
          </button>
        </div>
      </header>

      {/* Compact inline loading / error bar */}
      {isLoadingData && loadProgress && (
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-5 pt-2.5">
          <div className="bg-white border border-sky-300 rounded-xl px-3 py-2 space-y-1">
            <div className="flex items-center justify-between text-xs font-mono font-semibold text-sky-900">
              <span className="truncate pr-2">{loadProgress.message}</span>
              {loadProgress.percent !== null && (
                <span className="font-bold shrink-0">{loadProgress.percent}%</span>
              )}
            </div>
            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-700 transition-all duration-150"
                style={{
                  width: `${loadProgress.percent !== null ? loadProgress.percent : 45}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {loadError && !isLoadingData && (
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-5 pt-2.5">
          <button
            type="button"
            onClick={() => setIsGitHubModalOpen(true)}
            className="w-full px-3 py-2.5 rounded-xl bg-red-50 border border-red-300 text-left text-xs font-semibold text-red-800 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
            <span className="truncate">{loadError}</span>
          </button>
        </div>
      )}

      {/* ==================== MAIN CONTENT ==================== */}
      <main className="flex-1 w-full">
        {activeTab === 'WIRING' ? (
          <MobileWireLookup
            fleet={fleet}
            edocPackages={edocPackages}
            selectedAircraft={selectedAircraft}
            aircraftMatch={aircraftMatch}
            awlIndex={activeAwlForAircraft}
            awmRefsBySubAta={
              aircraftMatch.pkg && activeSplitBundle?.packageKey === aircraftMatch.pkg.key
                ? activeSplitBundle.awmRefsBySubAta
                : undefined
            }
            legacyIndexes={legacyIndexes}
            legacyNodes={legacyDataset?.nodes || []}
            espmDocCount={activeEspmDocs.length}
            onSelectAircraft={handleSelectAircraft}
            onAddCustomAircraft={handleAddCustomAircraft}
            onDeleteCustomAircraft={handleDeleteCustomAircraft}
            onOpenDataSource={() => setIsGitHubModalOpen(true)}
            selectedFin={selectedFin}
            onSelectFin={setSelectedFin}
            onOpenEspmForWire={handleOpenEspmForWire}
          />
        ) : (
          <div className="w-full max-w-5xl mx-auto">
            <EspmToolingView
              contactPn={espmContactPn}
              onContactPnChange={setEspmContactPn}
              contextWire={selectedWire}
              espmDocuments={activeEspmDocs}
              espmFsnLabel={activeEspmFsnLabel}
              compact={false}
            />
          </div>
        )}
      </main>

      {/* GitHub & Local Repo Data Source Modal */}
      <GitHubSourceModal
        isOpen={isGitHubModalOpen}
        onClose={() => setIsGitHubModalOpen(false)}
        activeConfig={githubConfig}
        detectedFiles={githubFiles}
        loadedFilePaths={loadedFilePaths}
        resolvedBranch={resolvedBranch}
        fromCache={loadedFromCache}
        isLoading={isLoadingData}
        progress={loadProgress}
        errorMessage={loadError}
        onConnectAndLoad={handleConnectAndLoadGitHub}
        onResetToEmbedded={handleResetToLocalEdoc}
        onClearCache={handleClearCache}
      />
    </div>
  );
}
