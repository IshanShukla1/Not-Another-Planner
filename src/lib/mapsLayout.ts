import type { MindMapNode } from '../types/models';

export interface NodePosition {
  x: number;
  y: number;
}

/**
 * Deterministic, collision-aware placement for a newly created child node.
 * Places the child beside its parent on the outward side and steps cleanly away
 * from any existing nodes on that column so branches never stack on top of each other.
 */
export function computeChildNodePosition(
  parent: Pick<MindMapNode, 'id' | 'x' | 'y' | 'kind'>,
  existingNodes: Array<Pick<MindMapNode, 'id' | 'x' | 'y' | 'kind' | 'parentId'>>
): NodePosition {
  const isRoot = parent.kind === 'root';
  const dirX = isRoot
    ? pickOutwardSideForRoot(parent, existingNodes)
    : parent.x < 0
      ? -1
      : 1;

  const horizontalStep = isRoot ? 255 : 235;
  const targetX = Math.round(parent.x + dirX * horizontalStep);

  const occupiedYs = existingNodes
    .filter((n) => n.id !== parent.id && Math.abs(n.x - targetX) < 165)
    .map((n) => n.y);

  const verticalStep = 108;
  const minClearance = 94;

  let candidateY = parent.y;
  for (let attempt = 0; attempt < 28; attempt++) {
    const delta =
      attempt === 0
        ? 0
        : (attempt % 2 === 1 ? 1 : -1) * Math.ceil(attempt / 2) * verticalStep;
    const testY = Math.round(parent.y + delta);
    if (occupiedYs.every((y) => Math.abs(y - testY) >= minClearance)) {
      candidateY = testY;
      break;
    }
  }

  return { x: targetX, y: candidateY };
}

function pickOutwardSideForRoot(
  root: Pick<MindMapNode, 'x'>,
  nodes: Array<Pick<MindMapNode, 'x' | 'kind'>>
): 1 | -1 {
  let rightCount = 0;
  let leftCount = 0;
  for (const n of nodes) {
    if (n.kind === 'root') continue;
    if (n.x >= root.x) rightCount++;
    else leftCount++;
  }
  return rightCount <= leftCount ? 1 : -1;
}
