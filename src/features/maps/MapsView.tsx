import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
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
import {
  ArrowLeft,
  ArrowUpRight,
  CheckSquare,
  GitFork,
  Lightbulb,
  Plus,
  StickyNote,
  Target,
  Trash2,
} from 'lucide-react';
import { db, createId } from '../../db/database';
import { computeChildNodePosition } from '../../lib/mapsLayout';
import { NAP_SPRING_BOUNCY } from '../../lib/motionPresets';
import type {
  AnnualGoal,
  MindMap,
  MindMapEdge,
  MindMapNode,
  MindMapNodeType,
  NavTab,
  TaskItem,
} from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { ArtMindMap } from '../../components/art/Illustrations';

interface MapsViewProps {
  onNavigate?: (tab: NavTab) => void;
}

type MapTemplateId = 'blank' | 'brainstorm' | 'project' | 'study';

const NODE_TYPE_META: Record<
  MindMapNodeType,
  { label: string; icon: typeof Lightbulb; badgeClass: string }
> = {
  idea: {
    label: 'Idea',
    icon: Lightbulb,
    badgeClass: 'bg-[var(--nap-accent)]/18 text-[var(--nap-accent-bright)]',
  },
  task: {
    label: 'Task',
    icon: CheckSquare,
    badgeClass: 'bg-white/12 text-[var(--nap-text-main)]',
  },
  goal: {
    label: 'Goal',
    icon: Target,
    badgeClass: 'bg-[var(--nap-accent-soft)]/22 text-[var(--nap-accent-soft)]',
  },
  note: {
    label: 'Note',
    icon: StickyNote,
    badgeClass: 'bg-[#EAB4BF]/18 text-[#F2C3CE]',
  },
};

const MAP_TEMPLATES: Array<{
  id: MapTemplateId;
  label: string;
  description: string;
}> = [
  { id: 'blank', label: 'Blank Canvas', description: 'Just your central node to start freely.' },
  { id: 'brainstorm', label: 'Brainstorm', description: 'Central topic + 3 open idea branches.' },
  { id: 'project', label: 'Project Plan', description: 'Outcome goal, key tasks & reference note.' },
  { id: 'study', label: 'Study Map', description: 'Core concept, practice tasks & summary note.' },
];

interface CustomNodeData extends Record<string, unknown> {
  raw: MindMapNode;
  branchCount?: number;
  linkedTask?: TaskItem;
  linkedGoal?: AnnualGoal;
  isInlineEditing?: boolean;
  onCommitInlineTitle?: (nodeId: string, nextLabel: string) => void;
  onCancelInlineEdit?: () => void;
  onQuickAddChild: (node: MindMapNode) => void;
  onSelectEdit: (node: MindMapNode) => void;
  onOpenTargetMap?: (mapId: string) => void;
}

function MindNodeComponent({ data }: NodeProps<Node<CustomNodeData>>) {
  const {
    raw,
    branchCount,
    linkedTask,
    linkedGoal,
    isInlineEditing,
    onCommitInlineTitle,
    onCancelInlineEdit,
    onQuickAddChild,
    onSelectEdit,
    onOpenTargetMap,
  } = data;
  const [inlineDraft, setInlineDraft] = useState(raw.label);
  const isRoot = raw.kind === 'root';
  const isHub = raw.kind === 'hub';
  const isBranch = raw.kind === 'branch';

  useEffect(() => {
    if (isInlineEditing) {
      setInlineDraft(raw.label === 'New idea' ? '' : raw.label);
    }
  }, [isInlineEditing, raw.label]);

  const handleClick = () => {
    if (isInlineEditing) return;
    if (isHub && raw.targetMapId && onOpenTargetMap) {
      onOpenTargetMap(raw.targetMapId);
    } else {
      onSelectEdit(raw);
    }
  };

  // UX-02: Subtle touch/keyboard-accessible handles instead of pure invisible hover handles
  const handleCls =
    '!bg-[var(--nap-accent-bright)] !border-0 !w-2.5 !h-2.5 !opacity-45 sm:!opacity-35 group-hover:!opacity-100 transition-opacity';

  if (isRoot) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.78 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={NAP_SPRING_BOUNCY}
        className="relative group"
      >
        <Handle type="target" position={Position.Top} className="!opacity-0 !w-2 !h-2" />
        <Handle type="source" position={Position.Top} id="t" className={handleCls} />
        <Handle type="source" position={Position.Right} id="r" className={handleCls} />
        <Handle type="source" position={Position.Bottom} id="b" className={handleCls} />
        <Handle type="source" position={Position.Left} id="l" className={handleCls} />
        <Handle type="target" position={Position.Left} id="tl" className="!opacity-0 !w-2 !h-2" />
        <Handle type="target" position={Position.Right} id="tr" className="!opacity-0 !w-2 !h-2" />
        <Handle type="target" position={Position.Bottom} id="tb" className="!opacity-0 !w-2 !h-2" />

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
          transition={NAP_SPRING_BOUNCY}
          onClick={handleClick}
          className="flex h-[156px] w-[156px] flex-col items-center justify-center rounded-full bg-gradient-to-br from-[var(--nap-root-grad-a)] via-[var(--nap-root-grad-b)] to-[var(--nap-root-grad-c)] text-center p-4 border-4 border-[var(--nap-accent-bright)]/70 shadow-[0_0_55px_rgba(var(--nap-accent-rgb),0.62),0_0_18px_rgba(255,255,255,0.72)] cursor-pointer"
        >
          <span className="font-display text-2xl font-extrabold uppercase leading-[0.95] tracking-wide text-[var(--nap-root-ink)] whitespace-pre-line">
            {raw.label}
          </span>
          {raw.description && (
            <span className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--nap-root-ink)]/85">
              {raw.description}
            </span>
          )}
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.18 }}
          whileTap={{ scale: 0.9 }}
          transition={NAP_SPRING_BOUNCY}
          title="Add connected child node"
          aria-label={`Add child node to ${raw.label}`}
          onClick={(e) => {
            e.stopPropagation();
            onQuickAddChild(raw);
          }}
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--nap-root-ink)] bg-[var(--nap-accent-soft)] text-[var(--nap-root-ink)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.9)] cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.8]" />
        </motion.button>
      </motion.div>
    );
  }

  if (isHub) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.72 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={NAP_SPRING_BOUNCY}
        className="relative group"
      >
        <Handle type="target" position={Position.Top} id="t" className="!opacity-0" />
        <Handle type="target" position={Position.Right} id="r" className="!opacity-0" />
        <Handle type="target" position={Position.Bottom} id="b" className="!opacity-0" />
        <Handle type="target" position={Position.Left} id="l" className="!opacity-0" />
        <Handle type="source" position={Position.Top} id="st" className="!opacity-0" />
        <Handle type="source" position={Position.Right} id="sr" className={handleCls} />
        <Handle type="source" position={Position.Left} id="sl" className={handleCls} />
        <Handle type="source" position={Position.Bottom} id="sb" className={handleCls} />

        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.96 }}
          transition={NAP_SPRING_BOUNCY}
          onClick={handleClick}
          className="relative flex h-[132px] w-[132px] flex-col items-center justify-center rounded-full border-[1.5px] border-[var(--nap-accent-bright)]/55 bg-[var(--nap-node-fill)]/92 text-center p-3 shadow-[0_0_26px_rgba(0,0,0,0.65),inset_0_0_24px_rgba(var(--nap-accent-rgb),0.08)] hover:border-[var(--nap-accent-soft)] hover:shadow-[0_0_32px_rgba(var(--nap-accent-rgb),0.45)] cursor-pointer transition-colors"
        >
          {raw.orderIndex && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--nap-text-main)] text-[10px] font-bold text-[var(--nap-bg-canvas)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.7)]">
              {raw.orderIndex}
            </span>
          )}
          <span className="font-display text-[15px] font-bold uppercase leading-[1.05] tracking-[0.04em] text-[var(--nap-text-main)] whitespace-pre-line">
            {raw.label}
          </span>
          <span className="mt-1.5 text-[11px] font-medium text-[var(--nap-text-secondary)]">
            {branchCount && branchCount > 0 ? `${branchCount} nodes` : raw.description || 'Open'}
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.18 }}
          whileTap={{ scale: 0.9 }}
          transition={NAP_SPRING_BOUNCY}
          title="Add connected child node"
          aria-label={`Add child to ${raw.label}`}
          onClick={(e) => {
            e.stopPropagation();
            onQuickAddChild(raw);
          }}
          className="absolute -right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-[var(--nap-bg-modal)] text-[var(--nap-accent-bright)] opacity-75 hover:opacity-100 hover:border-[var(--nap-accent-bright)] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </motion.button>
      </motion.div>
    );
  }

  const semanticType: MindMapNodeType = raw.nodeType ?? (raw.linkedGoalId ? 'goal' : raw.linkedTaskId ? 'task' : 'idea');
  const meta = NODE_TYPE_META[semanticType];
  const TypeIcon = meta.icon;

  const commitInline = () => {
    const trimmed = inlineDraft.trim();
    onCommitInlineTitle?.(raw.id, trimmed || 'New idea');
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.72, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={NAP_SPRING_BOUNCY}
      className="relative group flex items-center"
    >
      <Handle type="target" position={Position.Left} id="l" className={handleCls} />
      <Handle type="target" position={Position.Right} id="r" className={handleCls} />
      <Handle type="target" position={Position.Top} id="t" className={handleCls} />
      <Handle type="target" position={Position.Bottom} id="b" className={handleCls} />
      <Handle type="source" position={Position.Right} id="sr" className={handleCls} />
      <Handle type="source" position={Position.Left} id="sl" className={handleCls} />
      <Handle type="source" position={Position.Top} id="st" className={handleCls} />
      <Handle type="source" position={Position.Bottom} id="sb" className={handleCls} />

      <div
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (isInlineEditing) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick();
          }
        }}
        className={`flex flex-col items-start rounded-2xl border px-3.5 py-2 text-left cursor-pointer transition-colors hover:border-[var(--nap-accent-bright)]/70 max-w-[230px] ${
          isBranch
            ? 'border-[var(--nap-accent-bright)]/65 bg-gradient-to-br from-[var(--nap-accent)]/35 to-[var(--nap-bg-modal)]/95 text-[var(--nap-text-main)] shadow-[0_0_20px_rgba(var(--nap-accent-rgb),0.26)]'
            : 'border-white/20 bg-[var(--nap-bg-modal)]/92 text-[var(--nap-text-main)]'
        } ${isInlineEditing ? 'ring-2 ring-[var(--nap-accent-bright)]/65' : ''}`}
      >
        <div className="flex w-full items-center justify-between gap-2 mb-0.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${meta.badgeClass}`}
          >
            <TypeIcon className="h-2.5 w-2.5" />
            {meta.label}
          </span>
          {linkedTask && (
            <span className="text-[10px] font-semibold text-[var(--nap-accent-bright)]">
              {linkedTask.completed ? 'Done' : 'Open'}
            </span>
          )}
          {linkedGoal && (
            <span className="text-[10px] font-semibold text-[var(--nap-accent-bright)] tabular-nums">
              {linkedGoal.progress}%
            </span>
          )}
        </div>
        {isInlineEditing ? (
          <input
            autoFocus
            value={inlineDraft}
            placeholder="Name this node..."
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setInlineDraft(e.target.value)}
            onBlur={commitInline}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') {
                e.preventDefault();
                commitInline();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onCancelInlineEdit?.();
              }
            }}
            aria-label="Node title"
            className="nodrag nopan w-40 rounded-lg border border-[var(--nap-accent-bright)]/45 bg-black/45 px-2 py-0.5 text-xs font-semibold text-[var(--nap-text-main)] focus:outline-none"
          />
        ) : (
          <span className="text-xs font-semibold leading-snug line-clamp-2">{raw.label}</span>
        )}
        {!isInlineEditing && raw.description && (
          <span className="mt-0.5 text-[11px] text-[var(--nap-text-secondary)] line-clamp-1">
            {raw.description}
          </span>
        )}
      </div>

      <motion.button
        type="button"
        whileHover={{ scale: 1.18 }}
        whileTap={{ scale: 0.9 }}
        transition={NAP_SPRING_BOUNCY}
        title="Add connected child node"
        aria-label={`Add child to ${raw.label}`}
        onClick={(e) => {
          e.stopPropagation();
          onQuickAddChild(raw);
        }}
        className="ml-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-[var(--nap-bg-modal)] text-[var(--nap-accent-bright)] opacity-75 hover:opacity-100 hover:border-[var(--nap-accent-bright)] cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
      </motion.button>
    </motion.div>
  );
}

const NODE_TYPES = { mindNode: MindNodeComponent };

function pickHandlesForEdge(
  source: MindMapNode,
  target: MindMapNode
): { sourceHandle?: string; targetHandle?: string } {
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

export function MapsView({ onNavigate }: MapsViewProps) {
  const [activeMapId, setActiveMapId] = useState<string>('map_hub');
  const [editingNode, setEditingNode] = useState<MindMapNode | null>(null);
  const [inlineEditingNodeId, setInlineEditingNodeId] = useState<string | null>(null);
  const [newMapModal, setNewMapModal] = useState(false);
  const [newMapTitle, setNewMapTitle] = useState('');
  const [newMapTemplate, setNewMapTemplate] = useState<MapTemplateId>('blank');
  const [localNodes, setLocalNodes, onNodesChange] = useNodesState<Node<CustomNodeData>>([]);
  const { pushToast } = useToast();

  const data = useLiveQuery(async () => {
    const [maps, nodes, edges, tasks, goals] = await Promise.all([
      db.mindMaps.toArray(),
      db.mindMapNodes.toArray(),
      db.mindMapEdges.toArray(),
      db.tasks.toArray(),
      db.annualGoals.toArray(),
    ]);
    return { maps, nodes, edges, tasks, goals };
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

  // v1.3.1: Clicking '+' on ANY existing node ALWAYS creates a connected child node
  // belonging to that parent inside the current map (never creates another root/map).
  const handleQuickAddChild = useCallback(
    async (parent: MindMapNode) => {
      if (!currentMap) return;
      const pos = computeChildNodePosition(parent, mapNodesRaw);
      const newNode: MindMapNode = {
        id: createId('n'),
        mapId: currentMap.id,
        label: 'New idea',
        description: '',
        x: pos.x,
        y: pos.y,
        kind: parent.kind === 'root' ? 'branch' : 'leaf',
        nodeType: 'idea',
        parentId: parent.id,
      };
      await db.mindMapNodes.add(newNode);
      await db.mindMapEdges.add({
        id: createId('e'),
        mapId: currentMap.id,
        source: parent.id,
        target: newNode.id,
        variant: 'curved',
      });
      setInlineEditingNodeId(newNode.id);
      pushToast({ text: `Added child node to "${parent.label}".`, variant: 'success' });
    },
    [currentMap, mapNodesRaw, pushToast]
  );

  const handleCommitInlineTitle = useCallback(async (nodeId: string, nextLabel: string) => {
    setInlineEditingNodeId(null);
    await db.mindMapNodes.update(nodeId, { label: nextLabel });
  }, []);

  const handleCancelInlineEdit = useCallback(() => {
    setInlineEditingNodeId(null);
  }, []);

  // Sync Dexie nodes + live task/goal statuses -> React Flow localNodes
  useEffect(() => {
    const branchCounts = new Map<string, number>();
    for (const n of data?.nodes ?? []) {
      if (n.kind !== 'root') {
        branchCounts.set(n.mapId, (branchCounts.get(n.mapId) ?? 0) + 1);
      }
    }
    const taskById = new Map((data?.tasks ?? []).map((t) => [t.id, t]));
    const goalById = new Map((data?.goals ?? []).map((g) => [g.id, g]));

    const rfNodes: Node<CustomNodeData>[] = mapNodesRaw.map((raw) => ({
      id: raw.id,
      type: 'mindNode',
      position: { x: raw.x, y: raw.y },
      data: {
        raw,
        branchCount: raw.targetMapId ? branchCounts.get(raw.targetMapId) : undefined,
        linkedTask: raw.linkedTaskId ? taskById.get(raw.linkedTaskId) : undefined,
        linkedGoal: raw.linkedGoalId ? goalById.get(raw.linkedGoalId) : undefined,
        isInlineEditing: raw.id === inlineEditingNodeId,
        onCommitInlineTitle: (id, label) => void handleCommitInlineTitle(id, label),
        onCancelInlineEdit: handleCancelInlineEdit,
        onQuickAddChild: (n) => void handleQuickAddChild(n),
        onSelectEdit: (n) => setEditingNode(n),
        onOpenTargetMap: (mid) => setActiveMapId(mid),
      },
    }));
    setLocalNodes(rfNodes);
  }, [
    mapNodesRaw,
    data?.nodes,
    data?.tasks,
    data?.goals,
    inlineEditingNodeId,
    handleCommitInlineTitle,
    handleCancelInlineEdit,
    handleQuickAddChild,
    setLocalNodes,
  ]);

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
      const snap = await db.mindMapEdges.get(edge.id);
      await db.mindMapEdges.delete(edge.id);
      if (snap) {
        pushToast({
          text: 'Connection removed.',
          variant: 'undo',
          onUndo: async () => {
            await db.mindMapEdges.put(snap);
          },
        });
      }
    },
    [pushToast]
  );

  const saveNodeEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNode || !editingNode.label.trim()) return;
    await db.mindMapNodes.put({
      ...editingNode,
      label: editingNode.label.trim(),
      description: editingNode.description?.trim() || undefined,
      note: editingNode.note?.trim() || undefined,
    });
    setEditingNode(null);
    pushToast({ text: 'Node updated.', variant: 'success' });
  };

  const turnIdeaIntoTask = async () => {
    if (!editingNode || editingNode.linkedTaskId) return;
    const taskId = createId('tsk');
    const cleanTitle = editingNode.label.trim() || 'Task from map';
    await db.tasks.add({
      id: taskId,
      title: cleanTitle,
      description: editingNode.description || editingNode.note || undefined,
      bucket: 'list',
      priority: 'medium',
      category: currentMap?.title ?? 'Maps',
      linkedMapNodeId: editingNode.id,
      completed: false,
      sortOrder: Date.now() % 10000,
      createdAt: new Date().toISOString(),
    });
    const updated: MindMapNode = {
      ...editingNode,
      nodeType: 'task',
      linkedTaskId: taskId,
    };
    await db.mindMapNodes.put(updated);
    setEditingNode(updated);
    pushToast({ text: `Created task "${cleanTitle}" and linked it to this node.`, variant: 'success' });
  };

  const deleteNode = async (id: string) => {
    const nodeSnap = await db.mindMapNodes.get(id);
    const allEdges = await db.mindMapEdges.toArray();
    const edgeSnaps = allEdges.filter((edge) => edge.source === id || edge.target === id);
    await db.mindMapEdges.bulkDelete(edgeSnaps.map((e) => e.id));
    await db.mindMapNodes.delete(id);
    setEditingNode(null);
    if (nodeSnap) {
      pushToast({
        text: `Deleted node "${nodeSnap.label}".`,
        variant: 'undo',
        onUndo: async () => {
          await db.mindMapNodes.put(nodeSnap);
          if (edgeSnaps.length) await db.mindMapEdges.bulkPut(edgeSnaps);
        },
      });
    }
  };

  const createNewMap = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMapTitle.trim();
    if (!clean) return;
    const id = createId('map');
    const nowIso = new Date().toISOString();
    const rootId = createId('n');

    await db.mindMaps.add({
      id,
      title: clean.toUpperCase(),
      subtitle: newMapTemplate === 'blank' ? 'Custom mind map' : `${newMapTemplate} map`,
      isHub: false,
      parentMapId: data?.maps.find((m) => m.isHub)?.id,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const nodesToAdd: MindMapNode[] = [
      {
        id: rootId,
        mapId: id,
        label: clean.toUpperCase(),
        description: 'Central focus',
        x: 0,
        y: 0,
        kind: 'root',
      },
    ];
    const edgesToAdd: MindMapEdge[] = [];

    const addBranch = (
      label: string,
      description: string,
      nodeType: MindMapNodeType,
      x: number,
      y: number
    ) => {
      const bid = createId('n');
      nodesToAdd.push({
        id: bid,
        mapId: id,
        label,
        description,
        nodeType,
        x,
        y,
        kind: 'branch',
        parentId: rootId,
      });
      edgesToAdd.push({
        id: createId('e'),
        mapId: id,
        source: rootId,
        target: bid,
        variant: 'curved',
      });
    };

    if (newMapTemplate === 'brainstorm') {
      addBranch('First angle', 'Explore possibility', 'idea', 250, -90);
      addBranch('Second angle', 'Alternative path', 'idea', 250, 10);
      addBranch('Open question', 'Research next', 'note', -250, -20);
    } else if (newMapTemplate === 'project') {
      addBranch('Key outcome', 'Link to a goal', 'goal', 250, -95);
      addBranch('First milestone', 'Turn into a task', 'task', 250, 15);
      addBranch('Constraints & notes', 'Scope & ideas', 'note', -260, -20);
    } else if (newMapTemplate === 'study') {
      addBranch('Core concept', 'Main topic', 'idea', 250, -95);
      addBranch('Practice session', 'Problems or review', 'task', 250, 15);
      addBranch('Key summary', 'Notes & refs', 'note', -260, -20);
    }

    await db.mindMapNodes.bulkAdd(nodesToAdd);
    if (edgesToAdd.length) await db.mindMapEdges.bulkAdd(edgesToAdd);

    setNewMapTitle('');
    setNewMapTemplate('blank');
    setNewMapModal(false);
    setActiveMapId(id);
    pushToast({ text: `Created map "${clean}".`, variant: 'success' });
  };

  const deleteActiveMap = async () => {
    if (!currentMap || currentMap.isHub) return;
    const mapSnap = currentMap;
    const nodeSnaps = await db.mindMapNodes.where('mapId').equals(mapSnap.id).toArray();
    const edgeSnaps = await db.mindMapEdges.where('mapId').equals(mapSnap.id).toArray();
    const pointerNodes = (data?.nodes ?? []).filter((n) => n.targetMapId === mapSnap.id);
    const pointerIds = new Set(pointerNodes.map((n) => n.id));
    const pointerEdges = (data?.edges ?? []).filter(
      (e) => pointerIds.has(e.source) || pointerIds.has(e.target)
    );

    await db.mindMapNodes.where('mapId').equals(mapSnap.id).delete();
    await db.mindMapEdges.where('mapId').equals(mapSnap.id).delete();
    if (pointerNodes.length) {
      await db.mindMapNodes.bulkDelete(pointerNodes.map((n) => n.id));
    }
    if (pointerEdges.length) {
      await db.mindMapEdges.bulkDelete(pointerEdges.map((e) => e.id));
    }
    await db.mindMaps.delete(mapSnap.id);
    setEditingNode(null);
    const fallback = data?.maps.find((m) => m.isHub)?.id ?? data?.maps.find((m) => m.id !== mapSnap.id)?.id ?? 'map_hub';
    setActiveMapId(fallback);

    pushToast({
      text: `Deleted map "${mapSnap.title}".`,
      variant: 'undo',
      onUndo: async () => {
        await db.mindMaps.put(mapSnap);
        if (nodeSnaps.length) await db.mindMapNodes.bulkPut(nodeSnaps);
        if (edgeSnaps.length) await db.mindMapEdges.bulkPut(edgeSnaps);
        if (pointerNodes.length) await db.mindMapNodes.bulkPut(pointerNodes);
        if (pointerEdges.length) await db.mindMapEdges.bulkPut(pointerEdges);
        setActiveMapId(mapSnap.id);
      },
    });
  };

  const hubMap = data?.maps.find((m) => m.isHub);
  const childMaps = (data?.maps ?? []).filter((m) => !m.isHub);
  const tasksList = data?.tasks ?? [];
  const goalsList = data?.goals ?? [];

  return (
    <section
      className="nap-card flex flex-col overflow-hidden h-[calc(100dvh-168px)] md:h-[calc(100vh-88px)] min-h-[460px]"
    >
      {/* Header + Breadcrumb Pill Bar */}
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

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
            {childMaps.map((m) => {
              const active = m.id === currentMap?.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMapId(m.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide cursor-pointer transition-all truncate max-w-[210px] ${
                    active
                      ? 'bg-[var(--nap-accent-bright)] text-[var(--nap-accent-ink)] shadow-[0_0_16px_rgba(var(--nap-accent-rgb),0.55)]'
                      : 'border border-white/10 bg-white/[0.04] text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
                  }`}
                >
                  {m.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {currentMap && !currentMap.isHub && (
            <button
              type="button"
              onClick={() => void deleteActiveMap()}
              title={`Delete map "${currentMap.title}"`}
              aria-label={`Delete map ${currentMap.title}`}
              className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[var(--nap-text-secondary)] hover:border-[#EAB4BF]/45 hover:text-[#EAB4BF] cursor-pointer transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setNewMapModal(true)}
            className="nap-glow-btn inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Map
          </button>
        </div>
      </div>

      {/* Interactive Pan/Zoom Mind Map Canvas */}
      {currentMap ? (
        <div
          className="relative flex-1"
          style={{
            background:
              'radial-gradient(600px 460px at 50% 48%, rgba(var(--nap-accent-rgb), 0.16) 0%, rgba(var(--nap-accent-rgb), 0.05) 55%, var(--nap-bg-deep) 100%)',
          }}
        >
          {currentMap.isHub && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] sm:h-[420px] sm:w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[var(--nap-accent-bright)]/12"
            />
          )}

          <ReactFlow
            key={currentMap.id}
            nodes={localNodes}
            edges={rfEdges}
            nodeTypes={NODE_TYPES}
            onNodesChange={onNodesChange}
            onNodeDragStop={(e, n) => void onNodeDragStop(e, n)}
            onConnect={(c) => void onConnect(c)}
            onEdgeClick={(e, edge) => void onEdgeClick(e, edge)}
            fitView
            fitViewOptions={{ padding: 0.35, maxZoom: 0.95 }}
            minZoom={0.25}
            maxZoom={2}
            zoomOnPinch
            panOnDrag
            preventScrolling
          >
            <Background color="rgba(var(--nap-accent-rgb), 0.08)" gap={32} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>

          <div className="pointer-events-none absolute bottom-3 right-4 hidden sm:block rounded-full border border-white/10 bg-[var(--nap-bg-canvas)]/80 px-3 py-1 text-[11px] text-[var(--nap-text-secondary)] backdrop-blur-sm">
            Drag to arrange · Tap + to branch · Click node to edit or turn idea into a task · Click edge to disconnect
          </div>
        </div>
      ) : (
        <div className="relative flex-1 flex flex-col items-center justify-center text-center gap-3 p-8">
          <ArtMindMap className="w-40 h-28 opacity-95" />
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--nap-text-main)]">
            Map your ideas into action
          </h2>
          <p className="max-w-sm text-xs leading-relaxed text-[var(--nap-text-secondary)]">
            Connect ideas, notes, goals, and tasks on a calm visual canvas. Start blank or pick a lightweight template.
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

      {/* Node Editor Modal (accessible Radix dialog with Node Types, Linked Records & Idea -> Task) */}
      <ModalDialog
        open={Boolean(editingNode)}
        onOpenChange={(next) => {
          if (!next) setEditingNode(null);
        }}
        title={editingNode?.kind === 'root' ? 'Edit Central Node' : 'Edit Node'}
        maxWidthClass="max-w-md"
      >
        {editingNode && (
          <form onSubmit={saveNodeEdit} className="space-y-3">
            {editingNode.kind !== 'root' && (
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                  Node Type
                </label>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {(['idea', 'task', 'goal', 'note'] as const).map((t) => {
                    const meta = NODE_TYPE_META[t];
                    const TIcon = meta.icon;
                    const active = (editingNode.nodeType ?? 'idea') === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setEditingNode({ ...editingNode, nodeType: t })}
                        className={`inline-flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] font-semibold cursor-pointer transition-all ${
                          active
                            ? 'border-[var(--nap-accent-bright)]/65 bg-[var(--nap-accent)]/15 text-[var(--nap-text-main)]'
                            : 'border-white/10 bg-black/20 text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
                        }`}
                      >
                        <TIcon className="h-3.5 w-3.5" />
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                Title
              </label>
              <textarea
                rows={2}
                value={editingNode.label}
                onChange={(e) => setEditingNode({ ...editingNode, label: e.target.value })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm resize-none"
                required
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                Subtitle
              </label>
              <input
                value={editingNode.description ?? ''}
                onChange={(e) => setEditingNode({ ...editingNode, description: e.target.value })}
                placeholder="Short summary..."
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                Contextual Note
              </label>
              <textarea
                rows={2}
                value={editingNode.note ?? ''}
                onChange={(e) => setEditingNode({ ...editingNode, note: e.target.value })}
                placeholder="Details, questions, or links..."
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-xs resize-none"
              />
            </div>

            {/* Linked Records: Task or Goal */}
            {editingNode.kind !== 'root' && (
              <div className="rounded-xl border border-white/[0.08] bg-black/20 p-3 space-y-2.5">
                {(editingNode.nodeType === 'task' || editingNode.linkedTaskId) && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                        Linked Task
                      </label>
                      {editingNode.linkedTaskId && onNavigate && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNode(null);
                            onNavigate('today');
                          }}
                          className="inline-flex items-center gap-0.5 text-[11px] text-[var(--nap-accent-bright)] hover:underline cursor-pointer"
                        >
                          Open in Today <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <select
                      value={editingNode.linkedTaskId ?? ''}
                      onChange={(e) =>
                        setEditingNode({
                          ...editingNode,
                          linkedTaskId: e.target.value || undefined,
                        })
                      }
                      className="nap-pill-input w-full rounded-lg px-2.5 py-1.5 text-xs bg-[var(--nap-bg-deep)]"
                    >
                      <option value="">Not linked</option>
                      {tasksList.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                          {t.completed ? ' (Done)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {(editingNode.nodeType === 'goal' || editingNode.linkedGoalId) && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                        Linked Goal
                      </label>
                      {editingNode.linkedGoalId && onNavigate && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNode(null);
                            onNavigate('year');
                          }}
                          className="inline-flex items-center gap-0.5 text-[11px] text-[var(--nap-accent-bright)] hover:underline cursor-pointer"
                        >
                          Open in Goals <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <select
                      value={editingNode.linkedGoalId ?? ''}
                      onChange={(e) =>
                        setEditingNode({
                          ...editingNode,
                          linkedGoalId: e.target.value || undefined,
                        })
                      }
                      className="nap-pill-input w-full rounded-lg px-2.5 py-1.5 text-xs bg-[var(--nap-bg-deep)]"
                    >
                      <option value="">Not linked</option>
                      {goalsList.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title} ({g.progress}%)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {(!editingNode.linkedTaskId && (editingNode.nodeType ?? 'idea') === 'idea') && (
                  <button
                    type="button"
                    onClick={() => void turnIdeaIntoTask()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--nap-accent-bright)]/40 bg-[var(--nap-accent)]/12 py-2 text-xs font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/22 cursor-pointer transition-colors"
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    Turn Idea into Task
                  </button>
                )}
              </div>
            )}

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
                <span className="text-[11px] text-[var(--nap-text-muted)]">Central node</span>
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
        )}
      </ModalDialog>

      {/* New Map Modal with Optional Starting Templates */}
      <ModalDialog
        open={newMapModal}
        onOpenChange={setNewMapModal}
        title="New Mind Map"
        description="Name your canvas and optionally start from a simple structure."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={createNewMap} className="space-y-3.5">
          <input
            autoFocus
            value={newMapTitle}
            onChange={(e) => setNewMapTitle(e.target.value)}
            placeholder="e.g., Creative Projects 2027"
            className="nap-pill-input w-full rounded-xl px-3 py-2 text-sm"
            required
          />

          <div className="grid grid-cols-2 gap-2">
            {MAP_TEMPLATES.map((tpl) => {
              const active = newMapTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setNewMapTemplate(tpl.id)}
                  className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--nap-accent-bright)]/65 bg-[var(--nap-accent)]/12'
                      : 'border-white/10 bg-black/20 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--nap-text-main)]">{tpl.label}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--nap-text-muted)]">{tpl.description}</div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-1">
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
      </ModalDialog>
    </section>
  );
}
