import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, GitFork, Plus, Trash2, X } from 'lucide-react';
import { db, createId } from '../../db/database';
import type { MindMap, MindMapEdge, MindMapNode } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';

interface CustomNodeData extends Record<string, unknown> {
  raw: MindMapNode;
  branchCount?: number;
  onQuickAddChild: (node: MindMapNode) => void;
  onSelectEdit: (node: MindMapNode) => void;
  onOpenTargetMap?: (mapId: string) => void;
}

function MindNodeComponent({ data }: NodeProps<Node<CustomNodeData>>) {
  const { raw, branchCount, onQuickAddChild, onSelectEdit, onOpenTargetMap } = data;
  const isRoot = raw.kind === 'root';
  const isHub = raw.kind === 'hub';
  const isBranch = raw.kind === 'branch';

  const handleClick = () => {
    if (isHub && raw.targetMapId && onOpenTargetMap) {
      onOpenTargetMap(raw.targetMapId);
    } else {
      onSelectEdit(raw);
    }
  };

  if (isRoot) {
    return (
      <div className="relative group">
        <Handle type="target" position={Position.Top} className="!opacity-0 !w-2 !h-2" />
        <Handle type="source" position={Position.Top} id="t" className="!bg-[var(--nap-accent-bright)] !border-0 !w-2 !h-2 !opacity-0 group-hover:!opacity-100" />
        <Handle type="source" position={Position.Right} id="r" className="!bg-[var(--nap-accent-bright)] !border-0 !w-2 !h-2 !opacity-0 group-hover:!opacity-100" />
        <Handle type="source" position={Position.Bottom} id="b" className="!bg-[var(--nap-accent-bright)] !border-0 !w-2 !h-2 !opacity-0 group-hover:!opacity-100" />
        <Handle type="source" position={Position.Left} id="l" className="!bg-[var(--nap-accent-bright)] !border-0 !w-2 !h-2 !opacity-0 group-hover:!opacity-100" />
        <Handle type="target" position={Position.Left} id="tl" className="!opacity-0 !w-2 !h-2" />
        <Handle type="target" position={Position.Right} id="tr" className="!opacity-0 !w-2 !h-2" />
        <Handle type="target" position={Position.Bottom} id="tb" className="!opacity-0 !w-2 !h-2" />

        <button
          type="button"
          onClick={handleClick}
          className="flex h-[156px] w-[156px] flex-col items-center justify-center rounded-full bg-gradient-to-br from-[var(--nap-root-grad-a)] via-[var(--nap-root-grad-b)] to-[var(--nap-root-grad-c)] text-center p-4 border-4 border-[var(--nap-accent-bright)]/70 shadow-[0_0_55px_rgba(var(--nap-accent-rgb),0.62),0_0_18px_rgba(255,255,255,0.72)] cursor-pointer transition-transform hover:scale-105"
        >
          <span className="font-display text-2xl font-extrabold uppercase leading-[0.95] tracking-wide text-[var(--nap-root-ink)] whitespace-pre-line">
            {raw.label}
          </span>
          {raw.description && (
            <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--nap-root-ink)]">
              {raw.description}
            </span>
          )}
        </button>

        <button
          type="button"
          title="Add connected node"
          aria-label={`Add branch to ${raw.label}`}
          onClick={(e) => {
            e.stopPropagation();
            onQuickAddChild(raw);
          }}
          className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--nap-root-ink)] bg-[var(--nap-accent-soft)] text-[var(--nap-root-ink)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.9)] hover:scale-110 cursor-pointer transition-transform"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.8]" />
        </button>
      </div>
    );
  }

  if (isHub) {
    return (
      <div className="relative group">
        <Handle type="target" position={Position.Top} id="t" className="!opacity-0" />
        <Handle type="target" position={Position.Right} id="r" className="!opacity-0" />
        <Handle type="target" position={Position.Bottom} id="b" className="!opacity-0" />
        <Handle type="target" position={Position.Left} id="l" className="!opacity-0" />
        <Handle type="source" position={Position.Top} id="st" className="!opacity-0" />

        <button
          type="button"
          onClick={handleClick}
          className="relative flex h-[132px] w-[132px] flex-col items-center justify-center rounded-full border-[1.5px] border-[var(--nap-accent-bright)]/55 bg-[var(--nap-node-fill)]/92 text-center p-3 shadow-[0_0_26px_rgba(0,0,0,0.65),inset_0_0_24px_rgba(var(--nap-accent-rgb),0.08)] hover:border-[var(--nap-accent-soft)] hover:shadow-[0_0_32px_rgba(var(--nap-accent-rgb),0.45)] cursor-pointer transition-all hover:scale-105"
        >
          {raw.orderIndex && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--nap-text-main)] text-[10px] font-bold text-[var(--nap-bg-canvas)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.7)]">
              {raw.orderIndex}
            </span>
          )}
          <span className="font-display text-[15px] font-bold uppercase leading-[1.05] tracking-[0.04em] text-[var(--nap-text-main)] whitespace-pre-line">
            {raw.label}
          </span>
          <span className="mt-1.5 text-[10px] font-medium text-[var(--nap-text-secondary)]">
            {branchCount && branchCount > 0 ? `${branchCount} branches` : raw.description || 'Open to start'}
          </span>
        </button>
      </div>
    );
  }

    return (
      <div className="relative group flex items-center">
        <Handle type="target" position={Position.Left} id="l" className="!bg-[var(--nap-accent-bright)] !w-2 !h-2 !border-0 !opacity-0 group-hover:!opacity-100" />
        <Handle type="target" position={Position.Right} id="r" className="!bg-[var(--nap-accent-bright)] !w-2 !h-2 !border-0 !opacity-0 group-hover:!opacity-100" />
        <Handle type="target" position={Position.Top} id="t" className="!bg-[var(--nap-accent-bright)] !w-2 !h-2 !border-0 !opacity-0 group-hover:!opacity-100" />
        <Handle type="target" position={Position.Bottom} id="b" className="!bg-[var(--nap-accent-bright)] !w-2 !h-2 !border-0 !opacity-0 group-hover:!opacity-100" />
        <Handle type="source" position={Position.Right} id="sr" className="!bg-[var(--nap-accent-bright)] !w-2 !h-2 !border-0 !opacity-0 group-hover:!opacity-100" />
        <Handle type="source" position={Position.Left} id="sl" className="!bg-[var(--nap-accent-bright)] !w-2 !h-2 !border-0 !opacity-0 group-hover:!opacity-100" />
        <Handle type="source" position={Position.Top} id="st" className="!bg-[var(--nap-accent-bright)] !w-2 !h-2 !border-0 !opacity-0 group-hover:!opacity-100" />
        <Handle type="source" position={Position.Bottom} id="sb" className="!bg-[var(--nap-accent-bright)] !w-2 !h-2 !border-0 !opacity-0 group-hover:!opacity-100" />

      <button
        type="button"
        onClick={handleClick}
        className={`rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-all hover:scale-105 ${
          isBranch
            ? 'border-[var(--nap-accent-bright)]/65 bg-gradient-to-br from-[var(--nap-accent)]/90 to-[var(--nap-bg-modal)]/95 text-[var(--nap-text-main)] shadow-[0_0_20px_rgba(var(--nap-accent-rgb),0.28)]'
            : 'border-white/25 bg-[var(--nap-bg-modal)]/92 text-[var(--nap-text-main)] hover:border-[var(--nap-accent-bright)]/65'
        }`}
      >
        {raw.label}
      </button>

      <button
        type="button"
        title="Add child node"
        aria-label={`Add child to ${raw.label}`}
        onClick={(e) => {
          e.stopPropagation();
          onQuickAddChild(raw);
        }}
        className="ml-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/25 bg-[var(--nap-bg-modal)] text-[var(--nap-accent-bright)] opacity-75 hover:opacity-100 hover:border-[var(--nap-accent-bright)] cursor-pointer transition-all"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  );
}

const NODE_TYPES = { mindNode: MindNodeComponent };

function pickHandlesForEdge(source: MindMapNode, target: MindMapNode): { sourceHandle?: string; targetHandle?: string } {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  if (Math.abs(dy) > Math.abs(dx) * 1.15) {
    if (source.kind === 'root') {
      return dy < 0 ? { sourceHandle: 't', targetHandle: 'b' } : { sourceHandle: 'b', targetHandle: 't' };
    }
    return dy < 0 ? { sourceHandle: 'st', targetHandle: 'b' } : { sourceHandle: 'sb', targetHandle: 't' };
  }
  if (source.kind === 'root' && target.kind === 'hub') {
    return dx >= 0 ? { sourceHandle: 'r', targetHandle: 'l' } : { sourceHandle: 'l', targetHandle: 'r' };
  }
  if (dx < 0) {
    return {
      sourceHandle: source.kind === 'root' ? 'l' : 'sl',
      targetHandle: target.kind === 'root' ? 'tr' : 'r',
    };
  }
  return {
    sourceHandle: source.kind === 'root' ? 'r' : 'sr',
    targetHandle: target.kind === 'root' ? 'tl' : 'l',
  };
}

export function MapsView() {
  const [activeMapId, setActiveMapId] = useState<string>('map_hub');
  const [editingNode, setEditingNode] = useState<MindMapNode | null>(null);
  const [newMapModal, setNewMapModal] = useState(false);
  const [newMapTitle, setNewMapTitle] = useState('');
  const [localNodes, setLocalNodes, onNodesChange] = useNodesState<Node<CustomNodeData>>([]);
  const { pushToast } = useToast();

  const data = useLiveQuery(async () => {
    const [maps, nodes, edges] = await Promise.all([
      db.mindMaps.toArray(),
      db.mindMapNodes.toArray(),
      db.mindMapEdges.toArray(),
    ]);
    return { maps, nodes, edges };
  }, []);

  const currentMap: MindMap | undefined = useMemo(() => {
    if (!data) return undefined;
    return data.maps.find((m) => m.id === activeMapId) ?? data.maps.find((m) => m.isHub) ?? data.maps[0];
  }, [data, activeMapId]);

  const mapNodesRaw = useMemo(
    () => (data?.nodes ?? []).filter((n) => n.mapId === currentMap?.id),
    [data?.nodes, currentMap?.id]
  );

  const mapEdgesRaw = useMemo(
    () => (data?.edges ?? []).filter((e) => e.mapId === currentMap?.id),
    [data?.edges, currentMap?.id]
  );

  const handleQuickAddChild = useCallback(
    async (parent: MindMapNode) => {
      if (!currentMap) return;
      const existingChildren = mapNodesRaw.filter((n) => n.parentId === parent.id);
      const count = existingChildren.length;
      const dirX = parent.x < 0 ? -1 : 1;
      const offsetY = (count % 2 === 0 ? 1 : -1) * Math.ceil((count + 1) / 2) * 58;
      const isFromHub = currentMap.isHub;

      let childMapId: string | undefined;
      if (isFromHub) {
        childMapId = createId('map');
        await db.mindMaps.add({
          id: childMapId,
          title: `Idea ${count + 1}`,
          subtitle: 'Click + to expand',
          isHub: false,
          parentMapId: currentMap.id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        await db.mindMapNodes.add({
          id: createId('n'),
          mapId: childMapId,
          label: `IDEA ${count + 1}`,
          description: 'Central theme',
          x: 0,
          y: 0,
          kind: 'root',
        });
      }

      const newNode: MindMapNode = {
        id: createId('n'),
        mapId: currentMap.id,
        label: isFromHub ? `IDEA ${count + 1}` : 'New node',
        description: isFromHub ? 'Open to start' : '',
        x: isFromHub ? Math.round(Math.cos((count * Math.PI) / 3) * 240) : parent.x + dirX * 200,
        y: isFromHub ? Math.round(Math.sin((count * Math.PI) / 3) * 210) : parent.y + offsetY,
        kind: isFromHub ? 'hub' : parent.kind === 'root' ? 'branch' : 'leaf',
        targetMapId: childMapId,
        orderIndex: isFromHub ? mapNodesRaw.filter((n) => n.kind === 'hub').length + 1 : undefined,
        parentId: parent.id,
      };
      await db.mindMapNodes.add(newNode);
      await db.mindMapEdges.add({
        id: createId('e'),
        mapId: currentMap.id,
        source: parent.id,
        target: newNode.id,
        variant: isFromHub ? 'dotted' : 'curved',
      });
      if (!isFromHub) setEditingNode(newNode);
      pushToast({ text: isFromHub ? 'Added new focus pillar.' : 'Added branch node.', variant: 'success' });
    },
    [currentMap, mapNodesRaw, pushToast]
  );

  // Sync Dexie nodes -> React Flow localNodes
  useEffect(() => {
    const branchCounts = new Map<string, number>();
    for (const n of data?.nodes ?? []) {
      if (n.kind !== 'root') {
        branchCounts.set(n.mapId, (branchCounts.get(n.mapId) ?? 0) + 1);
      }
    }

    const rfNodes: Node<CustomNodeData>[] = mapNodesRaw.map((raw) => ({
      id: raw.id,
      type: 'mindNode',
      position: { x: raw.x, y: raw.y },
      data: {
        raw,
        branchCount: raw.targetMapId ? branchCounts.get(raw.targetMapId) : undefined,
        onQuickAddChild: (n) => void handleQuickAddChild(n),
        onSelectEdit: (n) => setEditingNode(n),
        onOpenTargetMap: (mid) => setActiveMapId(mid),
      },
    }));
    setLocalNodes(rfNodes);
  }, [mapNodesRaw, data?.nodes, handleQuickAddChild]);

  const rfEdges: Edge[] = useMemo(() => {
    const byId = new Map(mapNodesRaw.map((n) => [n.id, n]));
    return mapEdgesRaw.map((e: MindMapEdge) => {
      const s = byId.get(e.source);
      const t = byId.get(e.target);
      const handles = s && t ? pickHandlesForEdge(s, t) : {};
      const isDotted = e.variant === 'dotted';
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: handles.sourceHandle,
        targetHandle: handles.targetHandle,
        type: isDotted ? 'straight' : 'default',
        style: {
          stroke: isDotted ? 'rgba(var(--nap-accent-rgb), 0.72)' : 'rgba(var(--nap-accent-rgb), 0.65)',
          strokeWidth: isDotted ? 1.8 : 2,
          strokeDasharray: isDotted ? '4 5' : undefined,
        },
      };
    });
  }, [mapEdgesRaw, mapNodesRaw]);

  const onNodeDragStop = useCallback(async (_: unknown, node: Node) => {
    await db.mindMapNodes.update(node.id, {
      x: Math.round(node.position.x),
      y: Math.round(node.position.y),
    });
  }, []);

  const onConnect = useCallback(
    async (conn: Connection) => {
      if (!currentMap || !conn.source || !conn.target || conn.source === conn.target) return;
      const exists = mapEdgesRaw.some(
        (e) =>
          (e.source === conn.source && e.target === conn.target) ||
          (e.source === conn.target && e.target === conn.source)
      );
      if (exists) return;
      await db.mindMapEdges.add({
        id: createId('e'),
        mapId: currentMap.id,
        source: conn.source,
        target: conn.target,
        variant: currentMap.isHub ? 'dotted' : 'curved',
      });
      pushToast({ text: 'Nodes connected.', variant: 'success' });
    },
    [currentMap, mapEdgesRaw, pushToast]
  );

  const onEdgeClick = useCallback(
    async (_: React.MouseEvent, edge: Edge) => {
      await db.mindMapEdges.delete(edge.id);
      pushToast({ text: 'Connection removed.', variant: 'default' });
    },
    [pushToast]
  );

  const saveNodeEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNode || !editingNode.label.trim()) return;
    await db.mindMapNodes.put({
      ...editingNode,
      label: editingNode.label.trim(),
    });
    setEditingNode(null);
    pushToast({ text: 'Node updated.', variant: 'success' });
  };

  const deleteNode = async (id: string) => {
    const edges = await db.mindMapEdges.toArray();
    for (const edge of edges) {
      if (edge.source === id || edge.target === id) {
        await db.mindMapEdges.delete(edge.id);
      }
    }
    await db.mindMapNodes.delete(id);
    setEditingNode(null);
    pushToast({ text: 'Node deleted.', variant: 'default' });
  };

  const createNewMap = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMapTitle.trim();
    if (!clean) return;
    const id = createId('map');
    const nowIso = new Date().toISOString();
    await db.mindMaps.add({
      id,
      title: clean.toUpperCase(),
      subtitle: 'Custom mind map',
      isHub: false,
      parentMapId: data?.maps.find((m) => m.isHub)?.id,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    await db.mindMapNodes.add({
      id: createId('n'),
      mapId: id,
      label: clean.toUpperCase(),
      description: 'Central idea',
      x: 0,
      y: 0,
      kind: 'root',
    });
    setNewMapTitle('');
    setNewMapModal(false);
    setActiveMapId(id);
    pushToast({ text: `Created map "${clean}".`, variant: 'success' });
  };

  const hubMap = data?.maps.find((m) => m.isHub);
  const childMaps = (data?.maps ?? []).filter((m) => !m.isHub);

  return (
    <section
      className="nap-card flex flex-col overflow-hidden"
      style={{ height: 'calc(100vh - 88px)', minHeight: '560px' }}
    >
      {/* Header + Breadcrumb Pill Bar matching maps_overview_crop.png & maps_zoom_crop.png */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-white/[0.08] bg-black/20">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="nap-card-label mr-2">
            <span className="nap-icon-badge">
              <GitFork className="h-3 w-3" />
            </span>
            Mind Maps
          </div>

          {currentMap && !currentMap.isHub && hubMap && (
            <button
              type="button"
              onClick={() => setActiveMapId(hubMap.id)}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-[var(--nap-text-main)] hover:border-[var(--nap-accent-bright)]/50 cursor-pointer"
            >
              <ArrowLeft className="h-3 w-3" />
              All ideas
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {childMaps.map((m) => {
              const active = m.id === currentMap?.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMapId(m.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide cursor-pointer transition-all truncate max-w-[230px] ${
                    active
                      ? 'bg-[var(--nap-accent-bright)] text-[var(--nap-bg-canvas)] shadow-[0_0_16px_rgba(var(--nap-accent-rgb),0.55)]'
                      : 'border border-white/10 bg-white/[0.04] text-[var(--nap-text-secondary)] hover:text-white'
                  }`}
                >
                  {m.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNewMapModal(true)}
            className="nap-glow-btn inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Map
          </button>
        </div>
      </div>

      {/* Interactive Pan/Zoom Mind Map Canvas (or clean empty state) */}
      {currentMap ? (
      <div
        className="relative flex-1"
        style={{
          background:
            'radial-gradient(600px 460px at 50% 48%, rgba(var(--nap-accent-rgb), 0.16) 0%, rgba(var(--nap-accent-rgb), 0.05) 55%, var(--nap-bg-deep) 100%)',
        }}
      >
        {/* Subtle decorative concentric ring behind hub matching video */}
        {currentMap?.isHub && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[var(--nap-accent-bright)]/12"
          />
        )}

        <ReactFlow
          key={currentMap?.id}
          nodes={localNodes}
          edges={rfEdges}
          nodeTypes={NODE_TYPES}
          onNodesChange={onNodesChange}
          onNodeDragStop={(e, n) => void onNodeDragStop(e, n)}
          onConnect={(c) => void onConnect(c)}
          onEdgeClick={(e, edge) => void onEdgeClick(e, edge)}
          fitView
          fitViewOptions={{ padding: 0.35, maxZoom: 0.92 }}
          minZoom={0.3}
          maxZoom={2}
        >
          <Background color="rgba(var(--nap-accent-rgb), 0.08)" gap={32} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>

        <div className="pointer-events-none absolute bottom-3 right-4 rounded-full border border-white/10 bg-[var(--nap-bg-canvas)]/80 px-3 py-1 text-[10px] text-[var(--nap-text-secondary)] backdrop-blur-sm">
          Drag nodes to arrange · Click + to branch · Click edge to disconnect · Click pillar to open
        </div>
      </div>
      ) : (
      <div className="relative flex-1 flex flex-col items-center justify-center text-center gap-3 p-8">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-[var(--nap-accent-bright)]/40 bg-[var(--nap-accent)]/10 text-[var(--nap-accent-bright)]">
          <GitFork className="h-7 w-7" />
        </div>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--nap-text-main)]">
          No mind maps yet
        </h2>
        <p className="max-w-sm text-xs leading-relaxed text-[var(--nap-text-secondary)]">
          Map out a big project, yearly vision, or life pillar with connected nodes and nested branches.
        </p>
        <button
          type="button"
          onClick={() => setNewMapModal(true)}
          className="nap-glow-btn mt-1 inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create your first mind map
        </button>
      </div>
      )}

      {/* Node Editor Modal */}
      {editingNode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingNode(null)}
        >
          <form
            onSubmit={saveNodeEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--nap-accent)]/30 bg-[var(--nap-bg-modal)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase">Edit Node</h3>
              <button type="button" onClick={() => setEditingNode(null)} className="text-[var(--nap-text-secondary)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Label</label>
              <textarea
                rows={2}
                value={editingNode.label}
                onChange={(e) => setEditingNode({ ...editingNode, label: e.target.value })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm resize-none"
                required
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Description</label>
              <input
                value={editingNode.description ?? ''}
                onChange={(e) => setEditingNode({ ...editingNode, description: e.target.value })}
                placeholder="Optional note or subtitle"
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              {editingNode.kind !== 'root' ? (
                <button
                  type="button"
                  onClick={() => void deleteNode(editingNode.id)}
                  className="inline-flex items-center gap-1 text-xs text-[#EAB4BF] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : (
                <span className="text-[10px] text-[var(--nap-text-muted)]">Root node</span>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNode(null)}
                  className="rounded-xl border border-white/10 px-4 py-1.5 text-xs text-[var(--nap-text-main)] cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="nap-glow-btn rounded-xl px-4 py-1.5 text-xs cursor-pointer">
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* New Map Modal */}
      {newMapModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setNewMapModal(false)}
        >
          <form
            onSubmit={createNewMap}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--nap-accent)]/30 bg-[var(--nap-bg-modal)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase">New Mind Map</h3>
              <button type="button" onClick={() => setNewMapModal(false)} className="text-[var(--nap-text-secondary)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              autoFocus
              value={newMapTitle}
              onChange={(e) => setNewMapTitle(e.target.value)}
              placeholder="e.g., Creative Projects 2027"
              className="nap-pill-input w-full rounded-xl px-3 py-2 text-sm"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewMapModal(false)}
                className="rounded-xl border border-white/10 px-4 py-1.5 text-xs text-[var(--nap-text-main)] cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="nap-glow-btn rounded-xl px-4 py-1.5 text-xs cursor-pointer">
                Create Map
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
