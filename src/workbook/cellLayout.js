// Excel lets unmerged text extend into adjacent empty cells. Stop at data,
// merged areas, fills and borders so labels cannot cover editable values.
export function textWidth(cell, template, cols, styles, width) {
  const style = styles[cell.s];
  if (cell.cs !== 1 || typeof cell.v !== 'string' || style.wrap || style.shrink || style.rotation || style.align !== 'left' || style.borders.right) return width;
  let previous = cell.c;
  for (const col of cols.filter((c) => c > cell.c)) {
    if (col !== previous + 1) break;
    const next = template.cells.find((c) => c.r <= cell.r && c.r + c.rs > cell.r && c.c <= col && c.c + c.cs > col);
    const nextStyle = next && styles[next.s];
    if (next && (next.f || next.v !== undefined || next.cs !== 1 || next.rs !== 1 || nextStyle.borders.left || nextStyle.fill !== style.fill)) break;
    width += template.cols[col - 1];
    if (nextStyle?.borders.right) break;
    previous = col;
  }
  return width;
}
