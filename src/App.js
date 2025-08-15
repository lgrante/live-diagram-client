import React, { useState, useEffect, useCallback, useRef } from 'react';
import yaml from 'js-yaml';
import { PlusCircle, FileText, FileDown, Sun, Moon, LayoutGrid, FileCode, Bot, Boxes, Link2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { Box, Button, Heading, Flex, ButtonGroup, IconButton } from '@chakra-ui/react';
import AppLogo from './components/AppLogo';
import FilterInput from './components/FilterInput';
import YamlEditor from './components/YamlEditor';
import yamlLib from 'js-yaml';
import ListItem from './components/ListItem';
import EditPanel from './components/EditPanel';
import GroupTree from './components/GroupTree';
import OpenAIChat from './components/OpenAIChat';

// API base auto-détectée (Vite, CRA ou fallback)
const ENV_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE)
    || (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API_BASE);
const ORIGIN = typeof window !== 'undefined' ? window.location.origin : '';
let API_BASE = ENV_BASE;
if (!API_BASE) {
  // Heuristique: si le client tourne en dev (5173/3001/3002), cibler 3000 par défaut
  if (/:(5173|3001|3002)$/i.test(ORIGIN)) {
    API_BASE = ORIGIN.replace(/:\d+$/, ':3000');
  } else {
    API_BASE = ORIGIN || 'http://localhost:3000';
  }
}
const API_GENERATE = `${API_BASE}/api/generate-diagram`;
const API_CURRENT_SVG = `${API_BASE}/api/current-diagram`;
const API_CURRENT_DATA = `${API_BASE}/api/current-data`;

// --- Main App Component ---

export default function App() {
    const [data, setData] = useState(null);
    const [svgContent, setSvgContent] = useState('');
    const [svgBg, setSvgBg] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [theme, setTheme] = useState(() => (typeof document !== 'undefined' ? (document.documentElement.getAttribute('data-theme') || 'light') : 'light'));
    const [elementQuery, setElementQuery] = useState('');
    const [relationQuery, setRelationQuery] = useState('');
    const [zoom, setZoom] = useState(1);
    const [mode, setMode] = useState('panels'); // 'panels' | 'yaml'
    const [assistantOpen, setAssistantOpen] = useState(false);
    const [svgDims, setSvgDims] = useState({ width: 0, height: 0 });
    const [assistantWidthPx, setAssistantWidthPx] = useState(() => {
        if (typeof window !== 'undefined') {
            const vwBased = Math.floor(window.innerWidth * 0.45);
            return Math.min(560, vwBased);
        }
        return 560;
    });
    const [yamlText, setYamlText] = useState('');
    const svgWrapperRef = useRef(null);
    const zoomSpacerRef = useRef(null);

    // NEW: resizable layout state
    const [leftWidth, setLeftWidth] = useState(33); // % of container (vertical split)
    const [leftTopHeightPct, setLeftTopHeightPct] = useState(12); // % of left column height for the top box (used when manually resized)
    const [isTopAuto, setIsTopAuto] = useState(true); // auto height to minimally fit content by default
    const [elementsHeightPct, setElementsHeightPct] = useState(50); // % of bottom area for "Éléments"
    const dragStateRef = useRef({ type: null });
    const containerRef = useRef(null);
    const leftColRef = useRef(null);
    const leftBottomRef = useRef(null);

    const startDragCol = (e) => {
        e.preventDefault();
        dragStateRef.current = { type: 'col' };
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'col-resize';
    };

    const startDragRowTop = (e) => {
        e.preventDefault();
        dragStateRef.current = { type: 'rowTop' };
        setIsTopAuto(false);
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'row-resize';
    };

    const startDragRowMid = (e) => {
        e.preventDefault();
        dragStateRef.current = { type: 'rowMid' };
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'row-resize';
    };

    const startDragAssistantWidth = (e) => {
        e.preventDefault();
        dragStateRef.current = { type: 'assistantWidth', startX: e.clientX, startWidth: assistantWidthPx };
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'col-resize';
    };

    const onDrag = useCallback((e) => {
        const type = dragStateRef.current.type;
        if (!type) return;
        if (type === 'col') {
            if (!containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left; // px from container left
            const pct = Math.max(20, Math.min(70, (x / rect.width) * 100)); // clamp 20%..70%
            setLeftWidth(pct);
            return;
        }
        if (type === 'rowTop') {
            if (!leftColRef.current) return;
            const rect = leftColRef.current.getBoundingClientRect();
            const y = e.clientY - rect.top; // px from top of left column
            const pct = Math.max(10, Math.min(55, (y / rect.height) * 100)); // clamp 10%..55%
            setLeftTopHeightPct(pct);
            return;
        }
        if (type === 'rowMid') {
            if (!leftBottomRef.current) return;
            const rect = leftBottomRef.current.getBoundingClientRect();
            const y = e.clientY - rect.top; // px from top of bottom area
            const pct = Math.max(20, Math.min(80, (y / rect.height) * 100)); // clamp 20%..80%
            setElementsHeightPct(pct);
            return;
        }
        if (type === 'assistantWidth') {
            const startX = dragStateRef.current.startX || 0;
            const startWidth = dragStateRef.current.startWidth || 560;
            const dx = startX - (e.clientX || 0); // dragging left increases width
            const raw = startWidth + dx;
            const viewportWidth = (typeof window !== 'undefined') ? window.innerWidth : 1280;
            const maxWidth = Math.min(960, Math.floor(viewportWidth * 0.9));
            const clamped = Math.max(320, Math.min(maxWidth, raw));
            setAssistantWidthPx(clamped);
            return;
        }
    }, []);

    const endDrag = useCallback(() => {
        if (!dragStateRef.current.type) return;
        dragStateRef.current = { type: null };
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
    }, []);

    useEffect(() => {
        window.addEventListener('mousemove', onDrag);
        window.addEventListener('mouseup', endDrag);
        return () => {
            window.removeEventListener('mousemove', onDrag);
            window.removeEventListener('mouseup', endDrag);
        };
    }, [onDrag, endDrag]);

    const fetchDiagram = useCallback(async (diagramData) => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await fetch(API_GENERATE, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(diagramData),
            });
            if (!response.ok) {
                throw new Error(`Le serveur a répondu avec le statut: ${response.status}`);
            }
            const svg = await response.text();
            setSvgContent(svg);
            const m = svg.match(/background-color:\s*([^;"']+)/i);
            if (m && m[1]) setSvgBg(m[1].trim());
        } catch (err) {
            setError(err.message);
            setSvgContent('<p class="text-red-500 p-4">Erreur de chargement du diagramme.</p>');
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Initial load
    useEffect(() => {
        (async () => {
            try {
                setIsLoading(true);
                setError(null);
                const [svgRes, dataRes] = await Promise.all([
                    fetch(`${API_CURRENT_SVG}?theme=${encodeURIComponent(theme)}`),
                    fetch(API_CURRENT_DATA)
                ]);
                const svg = await svgRes.text();
                setSvgContent(svg);
                const m = svg.match(/background-color:\s*([^;"']+)/i);
                if (m && m[1]) setSvgBg(m[1].trim());
                const json = await dataRes.json();
                setData(json);
                if (typeof window !== 'undefined') {
                    window.__diagramData = json;
                }
                try { setYamlText(yamlLib.dump(json)); } catch (_) {}
            } catch (e) {
                setError('Impossible de charger les données initiales');
            } finally {
                setIsLoading(false);
            }
        })();
    }, [theme]);

    // Measure natural SVG dimensions when content changes
    useEffect(() => {
        if (!svgWrapperRef.current) return;
        const measure = () => {
            try {
                const svg = svgWrapperRef.current.querySelector('svg');
                if (!svg) return;
                let width = 0;
                let height = 0;
                const vb = svg.getAttribute('viewBox');
                if (vb) {
                    const parts = vb.trim().split(/\s+/);
                    if (parts.length === 4) {
                        const w = parseFloat(parts[2]);
                        const h = parseFloat(parts[3]);
                        if (w > 0 && h > 0) { width = w; height = h; }
                    }
                }
                if (!(width > 0 && height > 0)) {
                    const wAttr = parseFloat(svg.getAttribute('width') || '0');
                    const hAttr = parseFloat(svg.getAttribute('height') || '0');
                    if (wAttr > 0 && hAttr > 0) { width = wAttr; height = hAttr; }
                }
                if (!(width > 0 && height > 0)) {
                    // Fallback to bbox
                    try {
                        const bb = svg.getBBox();
                        if (bb && bb.width && bb.height) {
                            width = bb.width;
                            height = bb.height;
                        }
                    } catch (_) {}
                }
                if (width > 0 && height > 0) {
                    setSvgDims({ width, height });
                }
            } catch (_) {}
        };
        // Delay to ensure SVG is in DOM
        if (typeof requestAnimationFrame !== 'undefined') {
            requestAnimationFrame(measure);
        } else {
            setTimeout(measure, 0);
        }
    }, [svgContent]);

    // Apply zoom using CSS transform for crispness and use a hidden spacer to grow scroll area
    useEffect(() => {
        if (!svgWrapperRef.current) return;
        const svg = svgWrapperRef.current.querySelector('svg');
        if (!svg) return;
        try {
            // Scale via transform
            svg.style.transformOrigin = '0 0';
            svg.style.transform = `scale(${zoom})`;
            svg.style.display = 'inline-block';
            svg.style.maxWidth = 'none';
            svg.style.maxHeight = 'none';
            // Adjust spacer to reflect scaled dimensions for scrollbars
            if (zoomSpacerRef.current && svgDims.width > 0 && svgDims.height > 0) {
                const w = Math.max(1, Math.round(svgDims.width * zoom));
                const h = Math.max(1, Math.round(svgDims.height * zoom));
                zoomSpacerRef.current.style.width = `${w}px`;
                zoomSpacerRef.current.style.height = `${h}px`;
                zoomSpacerRef.current.style.visibility = 'hidden';
            }
        } catch (_) {}
    }, [zoom, svgDims, svgContent]);

    useEffect(() => {
        if (!data) return;
        const debounceTimer = setTimeout(() => {
            fetchDiagram({ ...data, theme });
            if (typeof window !== 'undefined') {
                window.__diagramData = data;
            }
            try { setYamlText(yamlLib.dump(data)); } catch (_) {}
        }, 300);
        return () => clearTimeout(debounceTimer);
    }, [data, theme, fetchDiagram]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.__diagramModalFnsInstalled) return;
        let activeClickModal = null;
        const showModal = (evt, modalId) => {
            const modalEl = document.getElementById(modalId);
            if (!modalEl) return;
            const svg = evt.target && evt.target.closest ? evt.target.closest('svg') : null;
            const rect = svg ? svg.getBoundingClientRect() : { left: 0, top: 0 };
            const x = (evt.clientX || 0) - rect.left + 20;
            const y = (evt.clientY || 0) - rect.top;
            modalEl.style.left = x + 'px';
            modalEl.style.top = y + 'px';
            modalEl.classList.add('visible');
        };
        const hideModal = (modalId) => {
            const modalEl = document.getElementById(modalId);
            if (modalEl) modalEl.classList.remove('visible');
        };
        const toggleModal = (evt, modalId) => {
            evt.stopPropagation();
            if (activeClickModal && activeClickModal !== modalId) hideModal(activeClickModal);
            const modalEl = document.getElementById(modalId);
            if (!modalEl) return;
            if (modalEl.classList.contains('visible')) {
                hideModal(modalId);
                activeClickModal = null;
            } else {
                showModal(evt, modalId);
                activeClickModal = modalId;
            }
        };
        const handleItemClick = (evt, url, modalId) => {
            if (url) {
                evt.stopPropagation();
                window.open(url, '_blank');
            } else if (modalId) {
                toggleModal(evt, modalId);
            }
        };
        window.showModal = showModal;
        window.hideModal = hideModal;
        window.toggleModal = toggleModal;
        window.handleItemClick = handleItemClick;
        window.openEditorForElement = (id) => {
            try {
                const dataEl = (typeof window.__diagramData === 'object' && window.__diagramData && Array.isArray(window.__diagramData.elements)) ? window.__diagramData.elements : [];
                const el = dataEl.find(e => e.id === id);
                if (el) {
                    setEditingItem(el);
                }
            } catch (_) { /* no-op */ }
        };
        window.__diagramModalFnsInstalled = true;

        const docClick = (e) => {
            if (activeClickModal) {
                const el = document.getElementById(activeClickModal);
                if (el && !el.contains(e.target)) {
                    hideModal(activeClickModal);
                    activeClickModal = null;
                }
            }
        };
        document.addEventListener('click', docClick);
        return () => {
            document.removeEventListener('click', docClick);
        };
    }, [svgContent]);

    const handleDownload = () => {
        const yamlStr = yaml.dump(data || {});
        const blob = new Blob([yamlStr], { type: 'text/yaml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'diagram.yaml';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleDownloadSvg = () => {
        const svg = svgContent || '';
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'diagram.svg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleUpdateItem = (updatedItem) => {
        if (!data) return;
        const isElement = data.elements.some(el => el.id === updatedItem.id);
        if (isElement) {
            setData(prevData => ({
                ...prevData,
                elements: prevData.elements.map(el => el.id === updatedItem.id ? updatedItem : el),
            }));
        } else {
            const originalItem = editingItem;
            setData(prevData => ({
                ...prevData,
                relations: prevData.relations.map(rel => 
                    rel.from === originalItem.from && rel.to === originalItem.to ? updatedItem : rel
                ),
            }));
        }
        setEditingItem(null);
    };

    const handleDeleteItem = (itemToDelete) => {
        if (!data) return;
        if (window.confirm(`Êtes-vous sûr de vouloir supprimer cet élément ?`)) {
             const isElement = data.elements.some(el => el.id === itemToDelete.id);
            if (isElement) {
                setData(prevData => ({
                    ...prevData,
                    elements: prevData.elements.filter(el => el.id !== itemToDelete.id),
                    relations: prevData.relations.filter(rel => rel.from !== itemToDelete.id && rel.to !== itemToDelete.id)
                }));
            } else {
                 setData(prevData => ({
                    ...prevData,
                    relations: prevData.relations.filter(rel => !(rel.from === itemToDelete.from && rel.to === itemToDelete.to)),
                }));
            }
        }
    };

    const handleAddItem = (type) => {
        if (!data) return;
        if(type === 'element') {
            const newId = `new_element_${Date.now()}`;
            const newElement = { id: newId, title: "Nouvel Élément", type: "default", width: 200, height: 100 };
            setData(prevData => ({ ...prevData, elements: [...prevData.elements, newElement] }));
            setEditingItem(newElement);
        } else {
            const newRelation = { from: "", to: "", title: "Nouvelle Relation" };
            setEditingItem(newRelation);
        }
    }

    return (
        <div className="h-screen w-screen bg-gray-100 flex flex-col font-sans">
            <Box className="app-header overflow-x-hidden" borderBottomWidth="1px" px={6} py={3} boxShadow="sm" height="10vh">
                <Flex align="center" justify="space-between" height="100%">
                    <Flex align="center" gap={3}>
                        <AppLogo theme={theme} size={40} />
                        <Heading className="font-fun text-4xl">Graphite Studio</Heading>
                    </Flex>
                    <Flex gap={3} align="center">
                        <Button variant="outline" color="var(--text-primary)" borderColor="var(--border-subtle)" _hover={{ bg: 'color-mix(in oklab, var(--bg-muted), white 6%)' }} leftIcon={
                            theme === 'dark' ? <Moon size={18}/> : <Sun size={18}/>
                        } onClick={() => {
                            const html = document.documentElement;
                            const current = html.getAttribute('data-theme');
                            const next = current === 'dark' ? 'light' : 'dark';
                            html.setAttribute('data-theme', next);
                            setTheme(next);
                        }}>Mode</Button>
                        <Button variant="outline" color="var(--text-primary)" borderColor="var(--border-subtle)" _hover={{ bg: 'color-mix(in oklab, var(--bg-muted), white 6%)' }} leftIcon={<FileText size={18}/>} onClick={handleDownload}>YAML</Button>
                        <Button bg="var(--accent)" color="var(--accent-contrast)" _hover={{ bg: 'color-mix(in oklab, var(--accent), white 8%)' }} leftIcon={<FileDown size={18}/>} onClick={handleDownloadSvg}>SVG</Button>
                    </Flex>
                </Flex>
            </Box>

            <main ref={containerRef} className="grid gap-4 p-4 overflow-hidden transition-colors" style={{ height: '90vh', gridTemplateColumns: `${leftWidth}% var(--space-4) 1fr`, columnGap: 0 }}>
                <div ref={leftColRef} className="flex flex-col min-h-0" style={{ height: '100%' }}>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl shadow-sm flex flex-col transition-colors" style={isTopAuto ? { flex: '0 0 auto' } : { flex: `0 0 ${leftTopHeightPct}%`, minHeight: 0 }}>
                        <div className="p-3 border-b border-gray-200 flex justify-between items-center">
                            <h2 className="font-bold text-gray-700">Mode d'édition</h2>
                        </div>
                        <div className="p-3">
                            <ButtonGroup isAttached size="sm" spacing={0}>
                                <Button
                                    colorScheme={mode === 'panels' ? 'blue' : 'gray'}
                                    variant={mode === 'panels' ? 'solid' : 'outline'}
                                    leftIcon={<LayoutGrid size={16} />}
                                    onClick={() => setMode('panels')}
                                    color={mode === 'panels' ? undefined : 'var(--text-primary)'}
                                    borderColor={mode === 'panels' ? undefined : 'var(--border-subtle)'}
                                    bg={mode === 'panels' ? undefined : 'transparent'}
                                    _hover={mode === 'panels' ? undefined : { bg: 'color-mix(in oklab, var(--bg-muted), white 6%)' }}
                                >
                                    Panneaux
                                </Button>
                                <Button
                                    colorScheme={mode === 'yaml' ? 'purple' : 'gray'}
                                    variant={mode === 'yaml' ? 'solid' : 'outline'}
                                    leftIcon={<FileCode size={16} />}
                                    onClick={() => setMode('yaml')}
                                    color={mode === 'yaml' ? undefined : 'var(--text-primary)'}
                                    borderColor={mode === 'yaml' ? undefined : 'var(--border-subtle)'}
                                    bg={mode === 'yaml' ? undefined : 'transparent'}
                                    _hover={mode === 'yaml' ? undefined : { bg: 'color-mix(in oklab, var(--bg-muted), white 6%)' }}
                                >
                                    YAML
                                </Button>
                            </ButtonGroup>
                        </div>
                    </div>
                    <div className="row-resizer" onMouseDown={startDragRowTop} onDoubleClick={() => setIsTopAuto(true)} />
                    {mode === 'panels' ? (
                    <div ref={leftBottomRef} className="flex-1 min-h-0 flex flex-col" style={{ gap: 0 }}>
                        {/* Éléments */}
                        <div className="bg-gray-50 border border-gray-200 rounded-xl shadow-sm flex flex-col min-h-0 transition-colors" style={{ flex: `0 0 ${elementsHeightPct}%`, minHeight: 0 }}>
                            <div className="p-3 border-b border-gray-200 flex justify-between items-center">
                                <h2 className="font-bold text-gray-700 flex items-center gap-2"><Boxes size={18} /> Éléments</h2>
                                <button onClick={() => handleAddItem('element')} className="p-2 text-gray-500 hover:text-blue-600">
                                    <PlusCircle size={28} />
                                </button>
                            </div>
                            <div className="p-3 border-b">
                                <div className="w-full">
                                    <FilterInput
                                        value={elementQuery}
                                        onChange={setElementQuery}
                                        placeholder="Rechercher un élément..."
                                    />
                                </div>
                            </div>
                            <div className="overflow-auto p-4 space-y-3 flex-1 min-h-0">
                                <GroupTree 
                                    elements={(data?.elements || [])
                                        .filter(el => {
                                            const q = elementQuery.toLowerCase();
                                            if (!q) return true;
                                            return [el.id, el.title, el.subtitle, el.group].some(v => (v||'').toLowerCase().includes(q));
                                        })
                                        .map(el => {
                                            const title = (el.title || '').trim().toLowerCase();
                                            if (title === 'table: account') {
                                                return { ...el, group: '' };
                                            }
                                            return el;
                                        })
                                    }
                                    onEdit={setEditingItem}
                                    onDelete={handleDeleteItem}
                                />
                            </div>
                        </div>
                        <div className="row-resizer" onMouseDown={startDragRowMid} onDoubleClick={() => setElementsHeightPct(50)} />
                        {/* Relations */}
                        <div className="bg-gray-50 border border-gray-200 rounded-xl shadow-sm flex flex-col min-h-0 transition-colors" style={{ flex: `1 0 ${100 - elementsHeightPct}%`, minHeight: 0 }}>
                            <div className="p-3 border-b border-gray-200 flex justify-between items-center">
                                <h2 className="font-bold text-gray-700 flex items-center gap-2"><Link2 size={18} /> Relations</h2>
                                <button onClick={() => handleAddItem('relation')} className="p-2 text-gray-500 hover:text-blue-600">
                                    <PlusCircle size={28} />
                                </button>
                            </div>
                            <div className="p-3 border-b">
                                <div className="w-full">
                                    <FilterInput
                                        value={relationQuery}
                                        onChange={setRelationQuery}
                                        placeholder="Rechercher une relation..."
                                    />
                                </div>
                            </div>
                            <div className="overflow-auto p-4 space-y-3 flex-1 min-h-0">
                                {(data?.relations || []).filter(rel => {
                                    const q = relationQuery.toLowerCase();
                                    if (!q) return true;
                                    return [rel.from, rel.to, rel.title].some(v => (v||'').toLowerCase().includes(q));
                                }).map((rel, index) => (
                                    <ListItem key={`${rel.from}-${rel.to}-${index}`} item={rel} onEdit={setEditingItem} onDelete={handleDeleteItem} />
                                ))}
                            </div>
                        </div>
                    </div>
                    ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-xl shadow-sm flex flex-col min-h-0 transition-colors flex-1">
                        <div className="p-3 border-b border-gray-200 flex justify-between items-center">
                            <h2 className="font-bold text-gray-700">Édition YAML</h2>
                            <div className="text-xs text-gray-500">Sync en temps réel</div>
                        </div>
                        <div className="p-3 flex-1 min-h-0 overflow-hidden">
                            <YamlEditor
                                value={yamlText}
                                onChange={(txt) => {
                                    setYamlText(txt);
                                    try {
                                        const next = yamlLib.load(txt) || { elements: [], relations: [] };
                                        if (next && next.elements && next.relations) {
                                            setData(next);
                                        }
                                    } catch (_) { /* ignore parse errors while typing */ }
                                }}
                                theme={theme}
                                height="76vh"
                            />
                        </div>
                    </div>
                    )}
                </div>

                <div className="col-resizer" onMouseDown={startDragCol} onDoubleClick={() => setLeftWidth(33)} />

                <div className="flex flex-col min-h-0" style={{ height: '100%', minWidth: 0 }}>
                    <div className="border border-gray-200 rounded-xl shadow-sm p-4 relative min-h-0 flex flex-col transition-colors flex-1" style={{ background: svgBg || undefined }}>
                        {isLoading && <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center">Chargement...</div>}
                        {error && <div className="text-red-600">{error}</div>}
                        <div
                            ref={svgWrapperRef}
                            className="relative overflow-auto flex-1 min-h-0"
                            style={{ minWidth: 0 }}
                            onWheel={(e) => {
                                if (e.ctrlKey) {
                                    e.preventDefault();
                                    setZoom(prev => {
                                        const next = e.deltaY > 0 ? prev * 0.9 : prev * 1.1;
                                        return Math.max(0.1, Math.min(4, next));
                                    });
                                    return;
                                }
                                const container = svgWrapperRef.current;
                                if (!container) return;
                                const hasHorizontalIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
                                if (hasHorizontalIntent) {
                                    e.preventDefault();
                                    const delta = e.deltaX !== 0 ? e.deltaX : e.deltaY;
                                    try { container.scrollLeft += delta; } catch (_) {}
                                }
                            }}
                            dangerouslySetInnerHTML={{ __html: svgContent }}
                        />
                        {/* Hidden spacer to control scroll extents according to zoom */}
                        <div ref={zoomSpacerRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
                        {/* Zoom controls */}
                        <div className="zoom-controls">
                            <IconButton aria-label="Zoom in" title="Zoom in" size="sm" onClick={() => setZoom(z => Math.min(4, z * 1.1))} icon={<ZoomIn size={18} />} />
                            <IconButton aria-label="Zoom out" title="Zoom out" size="sm" onClick={() => setZoom(z => Math.max(0.1, z / 1.1))} icon={<ZoomOut size={18} />} />
                            <Button size="xs" variant="outline" onClick={() => setZoom(1)}>Reset</Button>
                        </div>
                        {/* ensure wrapper allows horizontal scroll at all times */}
                        {(() => {
                            if (svgWrapperRef.current) {
                                const el = svgWrapperRef.current;
                                el.style.overflowX = 'auto';
                                el.style.overflowY = 'auto';
                                el.style.minWidth = '0';
                                el.style.minHeight = '0';
                            }
                            return null;
                        })()}
                        {/* Zoom applied via width/height sizing in effect to preserve scrollable area */}
                        {/* Assistant overlay (fixed, slides from right; above everything) */}
                        <div className="shadow-md" style={{ position: 'fixed', bottom: 'var(--space-4)', right: 'var(--space-4)', width: `${assistantWidthPx}px`, height: '32vh', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: '12px', display: 'flex', flexDirection: 'column', overflow: 'hidden', zIndex: 10000, transform: assistantOpen ? 'translateX(0)' : 'translateX(110%)', transition: 'transform .48s cubic-bezier(0.22, 1, 0.36, 1)' }} onWheel={(e) => { if (e.ctrlKey) return; const dx = e.deltaX || 0; const dy = e.deltaY || 0; if (Math.abs(dx) > Math.abs(dy) && svgWrapperRef.current) { e.preventDefault(); try { svgWrapperRef.current.scrollLeft += dx; } catch (_) {} } }}>
                            <div className="assistant-resizer" aria-label="Redimensionner l'assistant" onMouseDown={startDragAssistantWidth} />
                            <div className="p-3 border-b border-gray-200" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <h2 className="font-bold text-gray-700">Assistant OpenAI</h2>
                            </div>
                            <div className="min-h-0 overflow-auto p-4">
                                <OpenAIChat onApplyYaml={(parsed, text) => {
                                    setData(parsed);
                                    try { setYamlText(yamlLib.dump(parsed)); } catch (_) {}
                                }} />
                            </div>
                        </div>
                        {/* Toggle button: AI diagram */}
                        <button onClick={() => setAssistantOpen(v => !v)} className="ai-toggle-btn shadow-md" aria-label={assistantOpen ? 'Fermer l\'assistant' : 'AI diagram'} aria-pressed={assistantOpen} style={{ position: 'fixed', bottom: 'var(--space-4)', right: 'var(--space-4)', zIndex: 10001, transform: assistantOpen ? 'translateY(calc(-32vh - 10px))' : 'translateY(0)', transition: 'transform .48s cubic-bezier(0.22, 1, 0.36, 1)' }}>
                            {assistantOpen ? <X size={22} /> : <Bot size={22} />}
                            {!assistantOpen && <span>Create Diagram with AI</span>}
                        </button>
                    </div>
                </div>
            </main>

            {editingItem && (
                <EditPanel 
                    item={editingItem} 
                    onClose={() => setEditingItem(null)} 
                    onSave={handleUpdateItem}
                    allElements={data?.elements || []}
                    data={data}
                    setData={setData}
                />
            )}
        </div>
    );
}
