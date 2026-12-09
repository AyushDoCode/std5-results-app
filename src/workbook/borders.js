export const borderWidths = { hair: 0.5, thin: 1, medium: 2, thick: 3, double: 3, dashed: 1, dotted: 1 };

// Split merged-cell edges at grid boundaries so neighbouring cells share one
// stroke, including where a merged edge meets several smaller cells.
export function collapsedBorders(template, rows, cols, styles, hide) {
  const xs = new Map(), ys = new Map(); let x = 0, y = 0;
  for (const c of cols) { xs.set(c, x); x += template.cols[c - 1]; }
  for (const r of rows) { ys.set(r, y); y += template.rows[r - 1]; }
  const edges = new Map();
  const add = (x1, y1, x2, y2, border) => {
    const key = [x1, y1, x2, y2].join(':');
    const width = borderWidths[border.kind] || 1;
    if (!edges.has(key) || edges.get(key).width < width) edges.set(key, { key, x1, y1, x2, y2, width, ...border });
  };
  for (const cell of template.cells) {
    if (hide?.(cell)) continue;
    const cc = cols.filter((c) => c >= cell.c && c < cell.c + cell.cs);
    const rr = rows.filter((r) => r >= cell.r && r < cell.r + cell.rs);
    if (!cc.length || !rr.length) continue;
    const left = xs.get(cc[0]), top = ys.get(rr[0]);
    const right = xs.get(cc.at(-1)) + template.cols[cc.at(-1) - 1];
    const bottom = ys.get(rr.at(-1)) + template.rows[rr.at(-1) - 1];
    for (const [side, border] of Object.entries(styles[cell.s].borders)) {
      if (side === 'top' || side === 'bottom') {
        const at = side === 'top' ? top : bottom;
        for (const c of cc) add(xs.get(c), at, xs.get(c) + template.cols[c - 1], at, border);
      } else {
        const at = side === 'left' ? left : right;
        for (const r of rr) add(at, ys.get(r), at, ys.get(r) + template.rows[r - 1], border);
      }
    }
  }
  // Join contiguous strokes to avoid raster/PDF seams at every cell boundary.
  const groups = new Map();
  for (const edge of edges.values()) {
    const horizontal = edge.y1 === edge.y2;
    const key = [horizontal ? 'h' : 'v', horizontal ? edge.y1 : edge.x1, edge.width, edge.color, edge.kind].join(':');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(edge);
  }
  const joined = [];
  for (const group of groups.values()) {
    const horizontal = group[0].y1 === group[0].y2;
    const start = horizontal ? 'x1' : 'y1', end = horizontal ? 'x2' : 'y2';
    group.sort((a, b) => a[start] - b[start]);
    let previous;
    for (const edge of group) {
      if (previous && Math.abs(previous[end] - edge[start]) < 0.001) previous[end] = edge[end];
      else { previous = { ...edge }; joined.push(previous); }
    }
  }
  return joined;
}
