// Enterprise Directed Road Graph & A* Shortest-Path Solver
// Replaces hardcoded waypoint arrays with dynamic graph routing.

export interface RoadNode {
  id: string;
  x: number;
  z: number;
  type: 'INTERSECTION' | 'GATE' | 'SCALE' | 'APRON' | 'HIGHWAY_ENTRY' | 'HIGHWAY_EXIT';
}

export interface RoadEdge {
  from: string;
  to: string;
  speedLimitKmh?: number;
  bidirectional?: boolean;
}

export interface RoadGraph {
  nodes: Record<string, RoadNode>;
  edges: RoadEdge[];
}

/**
 * Computes shortest path between two RoadNode IDs using A* with Euclidean heuristic.
 */
export function findShortestRoadPath(
  graph: RoadGraph,
  startNodeId: string,
  goalNodeId: string
): { x: number; z: number }[] {
  const start = graph.nodes[startNodeId];
  const goal = graph.nodes[goalNodeId];
  if (!start || !goal) return [];

  // Build adjacency list
  const adj = new Map<string, { to: string; cost: number }[]>();
  for (const edge of graph.edges) {
    const a = graph.nodes[edge.from];
    const b = graph.nodes[edge.to];
    if (!a || !b) continue;
    const dist = Math.hypot(b.x - a.x, b.z - a.z);

    if (!adj.has(edge.from)) adj.set(edge.from, []);
    adj.get(edge.from)!.push({ to: edge.to, cost: dist });

    if (edge.bidirectional) {
      if (!adj.has(edge.to)) adj.set(edge.to, []);
      adj.get(edge.to)!.push({ to: edge.from, cost: dist });
    }
  }

  const openSet = new Set<string>([startNodeId]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startNodeId, 0]]);
  const fScore = new Map<string, number>([
    [startNodeId, Math.hypot(goal.x - start.x, goal.z - start.z)]
  ]);

  while (openSet.size > 0) {
    // Pick node in openSet with lowest fScore
    let current = '';
    let lowestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = id;
      }
    }

    if (current === goalNodeId) {
      const path: { x: number; z: number }[] = [];
      let curr: string | undefined = current;
      while (curr) {
        const node = graph.nodes[curr];
        if (node) path.unshift({ x: node.x, z: node.z });
        curr = cameFrom.get(curr);
      }
      return path;
    }

    openSet.delete(current);
    const neighbors = adj.get(current) || [];

    for (const { to, cost } of neighbors) {
      const tentativeG = (gScore.get(current) ?? Infinity) + cost;
      if (tentativeG < (gScore.get(to) ?? Infinity)) {
        cameFrom.set(to, current);
        gScore.set(to, tentativeG);
        const toNode = graph.nodes[to];
        const h = toNode ? Math.hypot(goal.x - toNode.x, goal.z - toNode.z) : 0;
        fScore.set(to, tentativeG + h);
        openSet.add(to);
      }
    }
  }

  // Fallback direct line if disconnected
  return [
    { x: start.x, z: start.z },
    { x: goal.x, z: goal.z }
  ];
}
