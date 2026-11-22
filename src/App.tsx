import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Filter,
  Cpu,
  Layers,
  Crosshair,
  Eye,
  Database,
  ShieldCheck,
  FolderGit2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  ATA_CHAPTERS,
  AvionicsDataset,
  AvionicsLink,
  AvionicsNode,
  DirectionFilter,
  SignalFilter,
  SwitchingPanel8VUState,
  ViewMode,
} from './types/avionics';
import {
  buildGraphIndexes,
  computeSchematicLayout,
  matchesAtaChapter,
} from './utils/graphEngine';
import { parseFlexibleAvionicsJson } from './utils/jsonSchemaParser';
import { generateFullFsn321Dataset } from './utils/fullFsn321Generator';
import {
  getInitialGitHubConfig,
  saveGitHubConfig,
  SavedGitHubConfig,
} from './config/githubSource';
import { clearAllCachedDatasets } from './utils/datasetCache';
import {
  GitHubJsonFile,
  GitHubLoadProgress,
  loadAvionicsFromGitHubFolder,
  loadAvionicsFromLocalRepoFolder,
} from './utils/githubLoader';
import { SchematicCanvas } from './components/SchematicCanvas';
import { SwitchingPanel8VU } from './components/SwitchingPanel8VU';
import { InspectorDrawer } from './components/InspectorDrawer';
import { GitHubSourceModal } from './components/GitHubSourceModal';

export default function App() {
  // Static embedded FSN 321 Master Database (fallback when no GitHub folder is configured)
  const [dataset, setDataset] = useState<AvionicsDataset>(() =>
    generateFullFsn321Dataset()
  );
  const [datasetVersionNote, setDatasetVersionNote] = useState<string>(
    'Embedded Master DB · FSN 321 All-ATA'
  );

  // GitHub Folder Auto-Loader States
  const [githubConfig, setGithubConfig] = useState<SavedGitHubConfig | null>(() =>
    getInitialGitHubConfig()
  );
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState<boolean>(false);
  const [githubFiles, setGithubFiles] = useState<GitHubJsonFile[]>([]);
  const [loadedFilePaths, setLoadedFilePaths] = useState<string[]>([]);
  const [resolvedBranch, setResolvedBranch] = useState<string | null>(null);
  const [loadedFromCache, setLoadedFromCache] = useState<boolean>(false);
  const [loadedFromRepoFolder, setLoadedFromRepoFolder] = useState<boolean>(false);
  const [isGitHubLoading, setIsGitHubLoading] = useState<boolean>(false);
  const [githubProgress, setGithubProgress] = useState<GitHubLoadProgress | null>(null);
  const [githubError, setGithubError] = useState<string | null>(null);

  // Primary View & Navigation States
  const [viewMode, setViewMode] = useState<ViewMode>('ATA_CHAPTER');
  const [selectedAta, setSelectedAta] = useState<string>('31');
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>('1WT1');

  // Inspector Selection States
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('1WT1');
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);

  // Anti-Clutter & Signal Toolbar Filters
  const [signalFilter, setSignalFilter] = useState<SignalFilter>('ALL');
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('ALL');
  const [computersOnly, setComputersOnly] = useState<boolean>(false);
  const [showAllChapterNodes, setShowAllChapterNodes] = useState<boolean>(false);
  const [maxFocusNeighbors, setMaxFocusNeighbors] = useState<number>(40);

  // Instant Search / FIN Trace Autocomplete
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);

  // ATA 31 8VU Cockpit Switching Panel State
  const [switching8VU, setSwitching8VU] = useState<SwitchingPanel8VUState>({
    eisDmc: 'NORM',
    attHdg: 'NORM',
    airData: 'NORM',
    ecamNdXfr: 'NORM',
  });

  const [fitTriggerCounter, setFitTriggerCounter] = useState<number>(0);

  // Applies a newly loaded dataset safely, auto-adjusting selected ATA & focused node if needed
  const applyLoadedDataset = useCallback(
    (newDataset: AvionicsDataset, versionNote: string) => {
      setDataset(newDataset);
      setDatasetVersionNote(versionNote);
      setSelectedLinkId(null);

      const nodeIds = new Set(newDataset.nodes.map((n) => n.id));
      const fallbackNode =
        newDataset.nodes.find((n) => n.type === 'COMPUTER') || newDataset.nodes[0] || null;

      setFocusedNodeId((prev) => (prev && nodeIds.has(prev) ? prev : fallbackNode?.id ?? null));
      setSelectedNodeId((prev) => (prev && nodeIds.has(prev) ? prev : fallbackNode?.id ?? null));

      setSelectedAta((prevAta) => {
        const hasInCurrent = newDataset.nodes.some((n) => matchesAtaChapter(n.ata, prevAta));
        if (hasInCurrent) return prevAta;
        let bestAta = prevAta;
        let bestCount = 0;
        for (const ch of ATA_CHAPTERS) {
          let count = 0;
          for (const n of newDataset.nodes) {
            if (matchesAtaChapter(n.ata, ch.code)) count++;
          }
          if (count > bestCount) {
            bestCount = count;
            bestAta = ch.code;
          }
        }
        return bestCount > 0 ? bestAta : 'ALL';
      });

      setFitTriggerCounter((c) => c + 1);
    },
    []
  );

  // Connects to a GitHub folder, scans .json / .json.gz files, and loads (with IndexedDB SHA cache)
  const handleConnectAndLoadGitHub = useCallback(
    async (config: SavedGitHubConfig, forceRefresh = false) => {
      setIsGitHubLoading(true);
      setGithubError(null);
      setGithubProgress({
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
          onProgress: (p) => setGithubProgress(p),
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
        setLoadedFromRepoFolder(false);

        applyLoadedDataset(result.dataset, result.summaryNote);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Không thể tải dữ liệu JSON từ GitHub.';
        setGithubError(msg);
      } finally {
        setIsGitHubLoading(false);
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
    setLoadedFromRepoFolder(false);
    setGithubError(null);
    setGithubProgress(null);
    applyLoadedDataset(
      generateFullFsn321Dataset(),
      'Embedded Master DB · FSN 321 All-ATA'
    );
  }, [applyLoadedDataset]);

  const handleClearGitHubCache = useCallback(async () => {
    await clearAllCachedDatasets();
    setLoadedFromCache(false);
  }, []);

  // Auto-load on startup:
  // Priority 1 = Configured Remote GitHub Folder (?gh= / localStorage / VITE_GITHUB_FOLDER_URL)
  // Priority 2 = Repo Folder public/avionics-data/ (any .json or .json.gz placed there)
  // Priority 3 = Legacy /a320_fsn321_full_ata.json in /public
  // Priority 4 = Embedded FSN 321 Master DB
  useEffect(() => {
    let isMounted = true;
    const initialGh = getInitialGitHubConfig();

    if (initialGh && initialGh.autoLoad) {
      handleConnectAndLoadGitHub(initialGh, false);
      return () => {
        isMounted = false;
      };
    }

    const loadLocalSources = async () => {
      try {
        setIsGitHubLoading(true);
        const repoResult = await loadAvionicsFromLocalRepoFolder({
          onProgress: (p) => {
            if (isMounted) setGithubProgress(p);
          },
        });
        if (!isMounted) return;
        if (repoResult && repoResult.dataset.nodes.length > 0) {
          setLoadedFromRepoFolder(true);
          setLoadedFromCache(repoResult.fromCache);
          setGithubError(null);
          applyLoadedDataset(repoResult.dataset, repoResult.summaryNote);
          return;
        }
      } catch (err) {
        if (isMounted) {
          setGithubError(
            err instanceof Error
              ? err.message
              : 'Lỗi đọc file JSON trong thư mục public/avionics-data/'
          );
        }
      } finally {
        if (isMounted) {
          setIsGitHubLoading(false);
          setGithubProgress(null);
        }
      }

      // Legacy fallback: /a320_fsn321_full_ata.json
      try {
        const res = await fetch('/a320_fsn321_full_ata.json');
        if (!res.ok) return;
        const rawJson = await res.json();
        if (!isMounted) return;
        const { dataset: parsedData } = parseFlexibleAvionicsJson(rawJson);
        if (parsedData.nodes.length > 0) {
          applyLoadedDataset(
            parsedData,
            'Repository Static Master DB (a320_fsn321_full_ata.json)'
          );
        }
      } catch {
        // Keep embedded Full FSN 321 dataset when no file is present
      }
    };

    loadLocalSources();

    return () => {
      isMounted = false;
    };
  }, [handleConnectAndLoadGitHub, applyLoadedDataset]);

  // O(1) Graph Indexes memoized on dataset change
  const indexes = useMemo(() => buildGraphIndexes(dataset), [dataset]);

  // Compute Anti-Clutter Layout
  const layoutResult = useMemo(
    () =>
      computeSchematicLayout({
        dataset,
        indexes,
        viewMode,
        selectedAta,
        focusedNodeId,
        signalFilter,
        directionFilter,
        computersOnly,
        showAllChapterNodes,
        maxFocusNeighbors,
      }),
    [
      dataset,
      indexes,
      viewMode,
      selectedAta,
      focusedNodeId,
      signalFilter,
      directionFilter,
      computersOnly,
      showAllChapterNodes,
      maxFocusNeighbors,
    ]
  );

  // Search autocomplete matches across all nodes (2,099+ nodes)
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: AvionicsNode[] = [];
    for (const node of dataset.nodes) {
      if (
        node.fin.toLowerCase().includes(q) ||
        node.name.toLowerCase().includes(q) ||
        node.sub_ata.toLowerCase().includes(q) ||
        node.panel.toLowerCase().includes(q)
      ) {
        results.push(node);
        if (results.length >= 16) break;
      }
    }
    return results;
  }, [dataset.nodes, searchQuery]);

  // Count nodes per ATA chapter for sidebar navigation
  const ataChapterCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ch of ATA_CHAPTERS) {
      let c = 0;
      for (const n of dataset.nodes) {
        if (matchesAtaChapter(n.ata, ch.code)) c++;
      }
      counts.set(ch.code, c);
    }
    return counts;
  }, [dataset.nodes]);

  // Handlers
  const handleSelectAtaChapter = (ataCode: string) => {
    setSelectedAta(ataCode);
    setViewMode('ATA_CHAPTER');
    setShowAllChapterNodes(false);
    setSelectedLinkId(null);
    setFitTriggerCounter((c) => c + 1);
  };

  const handleFocusTraceNode = (nodeId: string) => {
    if (!indexes.nodeMap.has(nodeId)) return;
    setFocusedNodeId(nodeId);
    setSelectedNodeId(nodeId);
    setSelectedLinkId(null);
    setViewMode('FOCUS_TRACE');
    setIsSearchFocused(false);
    setSearchQuery('');
    setFitTriggerCounter((c) => c + 1);
  };

  const handleSelectNode = (node: AvionicsNode) => {
    setSelectedNodeId(node.id);
    setSelectedLinkId(null);
  };

  const handleSelectLink = (link: AvionicsLink) => {
    setSelectedLinkId(link.id);
    setSelectedNodeId(null);
  };

  const selectedNode = selectedNodeId ? indexes.nodeMap.get(selectedNodeId) || null : null;
  const selectedLink = useMemo(() => {
    if (!selectedLinkId) return null;
    return dataset.links.find((l) => l.id === selectedLinkId) || null;
  }, [dataset.links, selectedLinkId]);

  // Featured quick-trace computers for instant one-click evaluation
  const quickTraceFins = ['1WT1', '1FP1', '1CA1', '2CE1', '1WW1', '1WV1', '4000KS1'];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#090d16] text-slate-100 overflow-hidden">
      {/* ==================== TOP BAR (3-Zone Contract) ==================== */}
      <header className="h-13 shrink-0 flex items-center justify-between gap-8 px-5 bg-[#0b101d] border-b border-[#1e293b]">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#schematic"
          onClick={(e) => {
            e.preventDefault();
            handleSelectAtaChapter('31');
          }}
          className="text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-mono"
        >
          A320F Interactive Avionics & System Schematic (FSN 321)
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-300">
          <a
            href="#ata-31"
            onClick={(e) => {
              e.preventDefault();
              handleSelectAtaChapter('31');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'ATA_CHAPTER' && selectedAta === '31'
                ? 'text-sky-400 underline underline-offset-4'
                : ''
            }`}
          >
            ATA 31 EIS/CFDS
          </a>
          <a
            href="#ata-34"
            onClick={(e) => {
              e.preventDefault();
              handleSelectAtaChapter('34');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'ATA_CHAPTER' && selectedAta === '34'
                ? 'text-sky-400 underline underline-offset-4'
                : ''
            }`}
          >
            ATA 34 Navigation
          </a>
          <a
            href="#ata-22"
            onClick={(e) => {
              e.preventDefault();
              handleSelectAtaChapter('22');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'ATA_CHAPTER' && selectedAta === '22'
                ? 'text-sky-400 underline underline-offset-4'
                : ''
            }`}
          >
            ATA 22 Auto Flight
          </a>
          <a
            href="#ata-27"
            onClick={(e) => {
              e.preventDefault();
              handleSelectAtaChapter('27');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'ATA_CHAPTER' && selectedAta === '27'
                ? 'text-sky-400 underline underline-offset-4'
                : ''
            }`}
          >
            ATA 27 Flight Controls
          </a>
          <a
            href="#ata-73-80"
            onClick={(e) => {
              e.preventDefault();
              handleSelectAtaChapter('73-80');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'ATA_CHAPTER' && selectedAta === '73-80'
                ? 'text-sky-400 underline underline-offset-4'
                : ''
            }`}
          >
            ATA 73-80 FADEC
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action (Center & Trace Core DMC-1 1WT1) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleFocusTraceNode(focusedNodeId || '1WT1')}
            className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-mono font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <Crosshair className="w-3.5 h-3.5" />
            Focus & Trace ({focusedNodeId || '1WT1'})
          </button>
        </div>
      </header>

      {/* ==================== SECONDARY WORKSPACE FILTER & SEARCH TOOLBAR ==================== */}
      <div className="min-h-11 shrink-0 px-4 py-1.5 bg-[#0d1424] border-b border-[#1e293b] flex flex-wrap items-center justify-between gap-3">
        {/* Left: View Mode Switcher + FIN Search Bar + Quick FIN Jump */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented View Mode Toggle */}
          <div className="flex items-center p-0.5 bg-[#090d16] border border-[#1e293b] rounded">
            <button
              type="button"
              onClick={() => {
                setViewMode('ATA_CHAPTER');
                setFitTriggerCounter((c) => c + 1);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'ATA_CHAPTER'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              ATA Chapter View
            </button>
            <button
              type="button"
              onClick={() => {
                const targetId = focusedNodeId || selectedNodeId || '1WT1';
                handleFocusTraceNode(targetId);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'FOCUS_TRACE'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              Focus & Trace ({focusedNodeId || '1WT1'})
            </button>
          </div>

          {/* FIN / Equipment Search with Instant Dropdown */}
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search FIN (1FP1, 1WT1, 2CE1)..."
              className="w-full pl-8 pr-3 py-1 bg-[#090d16] border border-[#1e293b] focus:border-sky-400 rounded text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
            />

            {isSearchFocused && searchMatches.length > 0 && (
              <div className="absolute left-0 top-full mt-1 w-80 max-h-80 overflow-y-auto bg-[#0d1424] border border-sky-500/50 rounded-md shadow-2xl z-50 divide-y divide-[#1e293b]">
                {searchMatches.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onMouseDown={() => handleFocusTraceNode(node.id)}
                    className="w-full px-3 py-2 text-left hover:bg-sky-500/15 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <span className="font-bold text-sky-400">{node.fin}</span>
                        <span className="text-slate-600">·</span>
                        <span className="text-[10px] text-slate-300">
                          ATA {node.sub_ata}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="text-[10px] text-amber-400">{node.type}</span>
                      </div>
                      <div className="text-[11px] text-slate-200 truncate">
                        {node.name}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-sky-400 shrink-0">
                      Trace →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Trace FIN Shortcuts */}
          <div className="hidden xl:flex items-center gap-1 text-[11px] font-mono">
            <span className="text-slate-400 mr-1">TRACE:</span>
            {quickTraceFins.map((fin) => {
              if (!indexes.nodeMap.has(fin)) return null;
              const isFocused = viewMode === 'FOCUS_TRACE' && focusedNodeId === fin;
              return (
                <button
                  key={fin}
                  type="button"
                  onClick={() => handleFocusTraceNode(fin)}
                  className={`px-2 py-0.5 rounded border transition-colors whitespace-nowrap ${
                    isFocused
                      ? 'bg-sky-500 text-slate-950 border-sky-400 font-bold'
                      : 'bg-[#090d16] text-slate-300 border-[#1e293b] hover:border-slate-600'
                  }`}
                >
                  {fin}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Signal Type Filter, Direction Filter & LRU Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Signal Type Filter */}
          <div className="flex items-center gap-0.5 p-0.5 bg-[#090d16] border border-[#1e293b] rounded text-[11px] font-mono">
            <Filter className="w-3 h-3 text-slate-400 ml-1.5 mr-1" />
            {(
              [
                { id: 'ALL', label: 'All Signals', dotColor: undefined },
                { id: 'ARINC_429_BUS', label: 'ARINC 429', dotColor: '#38bdf8' },
                { id: 'COAX_RF_453', label: 'Coax/RF', dotColor: '#c084fc' },
                { id: 'DISCRETE_ANALOG_PWR', label: 'Discrete/Analog', dotColor: '#fb923c' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSignalFilter(item.id)}
                className={`px-2 py-1 rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  signalFilter === item.id
                    ? 'bg-[#17233b] text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.dotColor && (
                  <span
                    className="w-2 h-2 rounded-full inline-block"
                    style={{ backgroundColor: item.dotColor }}
                  />
                )}
                {item.label}
              </button>
            ))}
          </div>

          {/* Direction Filter (All, 1-Way UNI, 2-Way BI) */}
          <div className="flex items-center gap-0.5 p-0.5 bg-[#090d16] border border-[#1e293b] rounded text-[11px] font-mono">
            {(
              [
                { id: 'ALL', label: 'All Dir' },
                { id: 'UNI', label: '1-Way UNI' },
                { id: 'BI', label: '2-Way BI' },
              ] as const
            ).map((dir) => (
              <button
                key={dir.id}
                type="button"
                onClick={() => setDirectionFilter(dir.id)}
                className={`px-2 py-1 rounded transition-colors whitespace-nowrap ${
                  directionFilter === dir.id
                    ? 'bg-[#17233b] text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {dir.label}
              </button>
            ))}
          </div>

          {/* Toggle Hide/Show Secondary LRUs (Computers Only) */}
          <button
            type="button"
            onClick={() => setComputersOnly((v) => !v)}
            className={`px-2.5 py-1 rounded border text-[11px] font-mono flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              computersOnly
                ? 'bg-sky-500/20 border-sky-500/50 text-sky-300 font-semibold'
                : 'bg-[#090d16] border-[#1e293b] text-slate-300 hover:border-slate-600'
            }`}
          >
            <Cpu className="w-3 h-3" />
            {computersOnly ? 'COMPUTER Only' : 'Show COMPUTER + LRU'}
          </button>
        </div>
      </div>

      {/* ==================== MAIN 3-COLUMN WORKSTATION BODY ==================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT COLUMN: Master DB Status, ATA Chapters Explorer, Anti-Clutter Controls & 8VU Switching Panel */}
        <aside className="w-[310px] shrink-0 bg-[#0b101d] border-r border-[#1e293b] flex flex-col h-full overflow-hidden">
          <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
            {/* Master Database & GitHub Folder Auto-Loader Card */}
            <div className="p-2.5 rounded-md bg-[#090d16] border border-[#1e293b] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-sky-400" />
                  AIRCRAFT FSN {dataset.aircraft_fsn}
                </span>
                {githubConfig ? (
                  <span className="text-[10px] text-sky-400 flex items-center gap-1">
                    <FolderGit2 className="w-3 h-3" />
                    {loadedFromCache ? 'GH CACHED' : 'GITHUB LIVE'}
                  </span>
                ) : loadedFromRepoFolder ? (
                  <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                    <FolderGit2 className="w-3 h-3" />
                    {loadedFromCache ? 'REPO CACHED' : 'REPO FOLDER'}
                  </span>
                ) : (
                  <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    EMBEDDED DB
                  </span>
                )}
              </div>
              <div
                className="text-[11px] text-slate-400 font-mono truncate"
                title={datasetVersionNote}
              >
                {datasetVersionNote}
              </div>

              {/* Inline GitHub Heavy-File Download Progress */}
              {isGitHubLoading && githubProgress && (
                <div className="p-2 rounded bg-[#0d1424] border border-sky-500/40 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-sky-300">
                    <span className="truncate pr-2">{githubProgress.message}</span>
                    {githubProgress.percent !== null && (
                      <span className="font-bold shrink-0">{githubProgress.percent}%</span>
                    )}
                  </div>
                  <div className="w-full h-1.5 bg-[#090d16] rounded overflow-hidden">
                    <div
                      className="h-full bg-sky-400 transition-all duration-150"
                      style={{
                        width: `${githubProgress.percent !== null ? githubProgress.percent : 35}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Inline GitHub Error Alert */}
              {githubError && !isGitHubLoading && (
                <button
                  type="button"
                  onClick={() => setIsGitHubModalOpen(true)}
                  className="w-full p-2 rounded bg-red-950/40 border border-red-500/40 text-left text-[10px] text-red-200 flex items-start gap-1.5 hover:bg-red-950/60 transition-colors"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{githubError}</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                <div className="bg-[#0d1424] px-2 py-1 rounded border border-[#1e293b]">
                  <span className="text-slate-400">NODES: </span>
                  <span className="text-white font-semibold">
                    {dataset.nodes.length.toLocaleString()} FINs
                  </span>
                </div>
                <div className="bg-[#0d1424] px-2 py-1 rounded border border-[#1e293b]">
                  <span className="text-slate-400">LINKS: </span>
                  <span className="text-sky-400 font-semibold">
                    {dataset.links.length.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* GitHub Folder Auto-Load Trigger Buttons */}
              <div className="flex items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => setIsGitHubModalOpen(true)}
                  className="flex-1 py-1.5 px-2.5 rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 font-mono text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FolderGit2 className="w-3.5 h-3.5" />
                  {githubConfig ? 'Đổi Folder GitHub' : 'Load JSON từ GitHub'}
                </button>
                {githubConfig && (
                  <button
                    type="button"
                    disabled={isGitHubLoading}
                    onClick={() => handleConnectAndLoadGitHub(githubConfig, true)}
                    title="Tải lại bản mới nhất từ GitHub (bỏ qua cache)"
                    className="p-1.5 rounded border border-[#1e293b] bg-[#0d1424] hover:border-sky-500/50 text-slate-300 hover:text-sky-300 disabled:opacity-40 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isGitHubLoading ? 'animate-spin' : ''}`} />
                  </button>
                )}
              </div>
            </div>

            {/* Anti-Clutter Engine Controls */}
            <div className="p-2.5 rounded-md bg-[#090d16] border border-[#1e293b] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-semibold text-slate-200">
                  ANTI-CLUTTER ENGINE
                </span>
                <span className="text-[10px] font-mono text-emerald-400">
                  {layoutResult.positionedNodes.length} RENDERED
                </span>
              </div>

              {viewMode === 'ATA_CHAPTER' ? (
                <div className="space-y-1.5 text-[11px]">
                  <div className="text-slate-400 leading-snug">
                    Showing top{' '}
                    <span className="font-mono text-white font-semibold">
                      {showAllChapterNodes ? 'ALL' : '35'}
                    </span>{' '}
                    core computers/LRUs for ATA {selectedAta} ({layoutResult.totalChapterNodes}{' '}
                    matching chapter nodes).
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAllChapterNodes((v) => !v)}
                      className={`flex-1 py-1 px-2 rounded border font-mono text-[10px] flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                        showAllChapterNodes
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-semibold'
                          : 'bg-[#0d1424] border-[#1e293b] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                      {showAllChapterNodes ? 'Cap at Top 35' : 'Show All in ATA'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setComputersOnly((v) => !v)}
                      className={`flex-1 py-1 px-2 rounded border font-mono text-[10px] flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                        computersOnly
                          ? 'bg-sky-500/20 border-sky-500/50 text-sky-300 font-semibold'
                          : 'bg-[#0d1424] border-[#1e293b] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {computersOnly ? 'All Types' : 'Only COMPUTER'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 text-[11px]">
                  <div className="text-slate-400 leading-snug">
                    Tracing <span className="font-mono text-sky-400 font-bold">{focusedNodeId}</span>{' '}
                    with {layoutResult.positionedNodes.length - 1} connected Input/Output peers.
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono pt-1">
                    <span className="text-slate-400">MAX PEERS CAP:</span>
                    <div className="flex items-center gap-1">
                      {[24, 40, 80].map((cap) => (
                        <button
                          key={cap}
                          type="button"
                          onClick={() => setMaxFocusNeighbors(cap)}
                          className={`px-2 py-0.5 rounded border ${
                            maxFocusNeighbors === cap
                              ? 'bg-sky-500/20 border-sky-500/50 text-sky-300 font-bold'
                              : 'bg-[#0d1424] border-[#1e293b] text-slate-400'
                          }`}
                        >
                          {cap}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ATA Chapters Navigation Directory */}
            <div>
              <div className="flex items-center justify-between px-1 mb-1.5">
                <span className="text-[11px] font-mono font-semibold text-slate-300">
                  ATA CHAPTERS (FSN 321)
                </span>
                <span className="text-[10px] font-mono text-slate-500">SELECT TO FILTER</span>
              </div>

              <div className="space-y-1">
                {ATA_CHAPTERS.map((ch) => {
                  const isSelected = viewMode === 'ATA_CHAPTER' && selectedAta === ch.code;
                  const count = ataChapterCounts.get(ch.code) || 0;
                  return (
                    <button
                      key={ch.code}
                      type="button"
                      onClick={() => handleSelectAtaChapter(ch.code)}
                      className={`w-full px-2.5 py-2 rounded text-left transition-colors flex items-center justify-between gap-2 border ${
                        isSelected
                          ? 'bg-[#131f38] border-sky-500/60 text-white'
                          : 'bg-[#090d16] border-[#1e293b] text-slate-300 hover:bg-[#0d1424] hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-sky-400">
                            ATA {ch.code}
                          </span>
                          <span className="text-xs font-medium truncate">
                            {ch.shortTitle.replace(/^[0-9-]+\s+/, '')}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {ch.title}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ATA 31 8VU Cockpit Switching Panel Simulator */}
            <SwitchingPanel8VU
              state={switching8VU}
              onChange={setSwitching8VU}
              onReset={() =>
                setSwitching8VU({
                  eisDmc: 'NORM',
                  attHdg: 'NORM',
                  airData: 'NORM',
                  ecamNdXfr: 'NORM',
                })
              }
              onFocusPanel18WT={() => handleFocusTraceNode('18WT')}
            />
          </div>
        </aside>

        {/* CENTER COLUMN: Interactive SVG & HTML Schematic Canvas */}
        <main className="flex-1 min-w-0 h-full relative">
          <SchematicCanvas
            positionedNodes={layoutResult.positionedNodes}
            visibleLinks={layoutResult.visibleLinks}
            canvasBounds={layoutResult.canvasBounds}
            viewMode={viewMode}
            selectedAta={selectedAta}
            focusedNodeId={focusedNodeId}
            selectedNodeId={selectedNodeId}
            selectedLinkId={selectedLinkId}
            switching8VU={switching8VU}
            onSelectNode={handleSelectNode}
            onFocusTraceNode={handleFocusTraceNode}
            onSelectLink={handleSelectLink}
            fitTriggerCounter={fitTriggerCounter}
          />
        </main>

        {/* RIGHT COLUMN: Detailed Engineering Inspector Drawer */}
        <InspectorDrawer
          selectedNode={selectedNode}
          selectedLink={selectedLink}
          indexes={indexes}
          switching8VU={switching8VU}
          onSelectNodeById={(nodeId) => {
            const target = indexes.nodeMap.get(nodeId);
            if (target) {
              setSelectedNodeId(target.id);
              setSelectedLinkId(null);
            }
          }}
          onFocusTraceNode={handleFocusTraceNode}
          onSelectLink={handleSelectLink}
          onClose={() => {
            setSelectedNodeId(null);
            setSelectedLinkId(null);
          }}
        />
      </div>

      {/* GitHub Folder Data Source Configuration Modal */}
      <GitHubSourceModal
        isOpen={isGitHubModalOpen}
        onClose={() => setIsGitHubModalOpen(false)}
        activeConfig={githubConfig}
        detectedFiles={githubFiles}
        loadedFilePaths={loadedFilePaths}
        resolvedBranch={resolvedBranch}
        fromCache={loadedFromCache}
        isLoading={isGitHubLoading}
        progress={githubProgress}
        errorMessage={githubError}
        onConnectAndLoad={handleConnectAndLoadGitHub}
        onResetToEmbedded={handleResetToEmbedded}
        onClearCache={handleClearGitHubCache}
      />
    </div>
  );
}
