import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, FolderGit2 } from 'lucide-react';
import { AvionicsDataset, ParsedWireEntry } from './types/avionics';
import { parseFlexibleAvionicsJson } from './utils/jsonSchemaParser';
import { generateFullFsn321Dataset } from './utils/fullFsn321Generator';
import {
  getInitialGitHubConfig,
  saveGitHubConfig,
  SavedGitHubConfig,
} from './config/githubSource';
import {
  AircraftFleetEntry,
  buildMergedAircraftFleet,
  loadCustomFleetEntries,
  saveCustomFleetEntries,
} from './config/aircraftFleet';
import { clearAllCachedDatasets } from './utils/datasetCache';
import {
  fetchLocalRepoManifest,
  GitHubJsonFile,
  GitHubLoadProgress,
  loadAvionicsFromGitHubFolder,
  loadAvionicsFromLocalRepoFolder,
  loadSingleLocalRepoFile,
  LocalRepoManifestFile,
} from './utils/githubLoader';
import { buildWorkbenchIndexes } from './utils/wireCatalogEngine';
import { MobileWireLookup } from './components/MobileWireLookup';
import { EspmToolingView } from './components/EspmToolingView';
import { GitHubSourceModal } from './components/GitHubSourceModal';

type ActiveTab = 'WIRING' | 'ESPM';

export default function App() {
  // Dataset & Data Source State
  const [dataset, setDataset] = useState<AvionicsDataset>(() =>
    generateFullFsn321Dataset()
  );
  const [localManifestFiles, setLocalManifestFiles] = useState<LocalRepoManifestFile[]>([]);
  const [customFleet, setCustomFleet] = useState<AircraftFleetEntry[]>(() =>
    loadCustomFleetEntries()
  );
  const [selectedAircraftId, setSelectedAircraftId] = useState<string>('aircraft-fsn-321');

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
  const [espmContactPn, setEspmContactPn] = useState<string>('EN3155-019F1618');

  const indexes = useMemo(() => buildWorkbenchIndexes(dataset), [dataset]);

  const fleet = useMemo(
    () =>
      buildMergedAircraftFleet(
        localManifestFiles,
        customFleet,
        dataset.aircraft_fsn,
        dataset.aircraft_model
      ),
    [localManifestFiles, customFleet, dataset.aircraft_fsn, dataset.aircraft_model]
  );

  const selectedAircraft = useMemo(() => {
    const found = fleet.find((f) => f.id === selectedAircraftId);
    if (found) return found;
    const byFsn = fleet.find((f) => f.fsn === dataset.aircraft_fsn);
    return byFsn || fleet[0];
  }, [fleet, selectedAircraftId, dataset.aircraft_fsn]);

  const hasDataForSelectedAircraft = selectedAircraft.fsn === dataset.aircraft_fsn;

  const applyLoadedDataset = useCallback((newDataset: AvionicsDataset) => {
    setDataset(newDataset);
    setSelectedWire(null);

    const nodeIds = new Set(newDataset.nodes.map((n) => n.id));
    const preferred = ['17LV', '15LV', '1CA1', '1WT1', '1FP1'];
    const firstPreferred = preferred.find((fin) => nodeIds.has(fin));
    const fallback =
      firstPreferred ||
      newDataset.nodes.find((n) => n.type === 'COMPUTER')?.id ||
      newDataset.nodes[0]?.id ||
      '17LV';

    setSelectedFin((prev) => (prev && nodeIds.has(prev) ? prev : fallback));
  }, []);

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

        applyLoadedDataset(result.dataset);
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : 'Không thể tải dữ liệu JSON từ GitHub.'
        );
      } finally {
        setIsLoadingData(false);
        setLoadProgress(null);
      }
    },
    [applyLoadedDataset]
  );

  const handleResetToEmbedded = useCallback(() => {
    saveGitHubConfig(null);
    setGithubConfig(null);
    setGithubFiles([]);
    setLoadedFilePaths([]);
    setResolvedBranch(null);
    setLoadedFromCache(false);
    setLoadError(null);
    setLoadProgress(null);
    applyLoadedDataset(generateFullFsn321Dataset());
  }, [applyLoadedDataset]);

  const handleClearCache = useCallback(async () => {
    await clearAllCachedDatasets();
    setLoadedFromCache(false);
  }, []);

  // Load local / GitHub eDOC dataset on boot
  useEffect(() => {
    let isMounted = true;
    const initialGh = getInitialGitHubConfig();

    fetchLocalRepoManifest().then((files) => {
      if (isMounted) setLocalManifestFiles(files);
    });

    if (initialGh && initialGh.autoLoad) {
      handleConnectAndLoadGitHub(initialGh, false);
      return () => {
        isMounted = false;
      };
    }

    const loadLocalSources = async () => {
      try {
        setIsLoadingData(true);
        const repoResult = await loadAvionicsFromLocalRepoFolder({
          onProgress: (p) => {
            if (isMounted) setLoadProgress(p);
          },
        });
        if (!isMounted) return;
        if (repoResult && repoResult.dataset.nodes.length > 0) {
          setLoadedFromCache(repoResult.fromCache);
          setLoadError(null);
          applyLoadedDataset(repoResult.dataset);
          return;
        }
      } catch (err) {
        if (isMounted) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Lỗi đọc dữ liệu trong public/avionics-data/'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingData(false);
          setLoadProgress(null);
        }
      }

      try {
        const res = await fetch('/a320_fsn321_full_ata.json');
        if (!res.ok) return;
        const rawJson = await res.json();
        if (!isMounted) return;
        const { dataset: parsedData } = parseFlexibleAvionicsJson(rawJson);
        if (parsedData.nodes.length > 0) {
          applyLoadedDataset(parsedData);
        }
      } catch {
        // Keep embedded dataset
      }
    };

    loadLocalSources();
    return () => {
      isMounted = false;
    };
  }, [handleConnectAndLoadGitHub, applyLoadedDataset]);

  const handleSelectAircraft = useCallback(
    async (aircraftId: string) => {
      setSelectedAircraftId(aircraftId);
      const target = fleet.find((f) => f.id === aircraftId);
      if (!target || !target.dataFileName) return;

      const manifestMatch = localManifestFiles.find((f) => f.name === target.dataFileName);
      if (!manifestMatch) return;
      if (target.fsn === dataset.aircraft_fsn) return;

      try {
        setIsLoadingData(true);
        setLoadError(null);
        const result = await loadSingleLocalRepoFile(manifestMatch, {
          onProgress: (p) => setLoadProgress(p),
        });
        setLoadedFromCache(result.fromCache);
        applyLoadedDataset(result.dataset);
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : `Không thể nạp dữ liệu cho FSN ${target.fsn}.`
        );
      } finally {
        setIsLoadingData(false);
        setLoadProgress(null);
      }
    },
    [fleet, localManifestFiles, dataset.aircraft_fsn, applyLoadedDataset]
  );

  const handleAddCustomAircraft = useCallback(
    (entry: Omit<AircraftFleetEntry, 'id' | 'isCustom'>) => {
      const id = `custom-${Date.now()}`;
      const newEntry: AircraftFleetEntry = { ...entry, id, isCustom: true };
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
    setSelectedAircraftId('aircraft-fsn-321');
  }, []);

  const handleOpenEspmForWire = useCallback((contactPn: string, wire: ParsedWireEntry) => {
    setSelectedWire(wire);
    if (contactPn.trim()) {
      setEspmContactPn(contactPn.trim());
    }
    setActiveTab('ESPM');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50 text-slate-950">
      {/* ==================== COMPACT MOBILE-FIRST TOP BAR (48px <= 15% cap) ==================== */}
      <header className="sticky top-0 z-40 h-12 shrink-0 flex items-center justify-between gap-4 sm:gap-8 px-3.5 sm:px-5 bg-white/95 backdrop-blur-md border-b border-slate-300">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#tra-fin"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('WIRING');
          }}
          className="text-sm font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0 font-mono"
        >
          AWL Mobile
        </a>

        {/* Zone 2: Clean single-line navigation links */}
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
            ESPM Tool
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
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

      {/* Compact inline loading / error bar (never sticky, flows naturally) */}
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
            selectedAircraft={selectedAircraft}
            loadedDatasetFsn={dataset.aircraft_fsn}
            hasDataForSelectedAircraft={hasDataForSelectedAircraft}
            onSelectAircraft={handleSelectAircraft}
            onAddCustomAircraft={handleAddCustomAircraft}
            onDeleteCustomAircraft={handleDeleteCustomAircraft}
            onOpenDataSource={() => setIsGitHubModalOpen(true)}
            indexes={indexes}
            allNodes={dataset.nodes}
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
        onResetToEmbedded={handleResetToEmbedded}
        onClearCache={handleClearCache}
      />
    </div>
  );
}
