import { useMemo, useLayoutEffect, useRef } from 'react';
import { templates, range } from '../workbook/model.js';
import EditableCell from './EditableCell.jsx';
import { textWidth } from '../workbook/cellLayout.js';
import { borderWidths, collapsedBorders } from '../workbook/borders.js';

function fontFamily(font) { return /Cambria|Calibri|Times|Bookman|Book Antiqua/.test(font) ? `'${font}', Georgia, 'Gujarati Report', serif` : "'Arial Unicode MS', 'Gujarati Report', 'Nirmala UI', serif"; }
function cellStyle(style, width, height, collapse) {
  const css = { fontFamily: fontFamily(style.font), fontSize: `${style.size}pt`, fontWeight: style.bold ? 700 : 400, fontStyle: style.italic ? 'italic' : undefined,
    color: style.color, background: style.fill || 'transparent', justifyContent: style.align === 'center' || style.align === 'centerContinuous' ? 'center' : style.align === 'right' ? 'flex-end' : 'flex-start',
    alignItems: style.vertical === 'center' ? 'center' : style.vertical === 'top' ? 'flex-start' : 'flex-end', textAlign: style.align === 'centerContinuous' ? 'center' : style.align,
    width, height };
  if (!collapse) for (const [edge, border] of Object.entries(style.borders)) css[`border${edge[0].toUpperCase()}${edge.slice(1)}`] = `${borderWidths[border.kind] || 1}px ${['dashed', 'dotted', 'double'].includes(border.kind) ? border.kind : 'solid'} ${border.color}`;
  return css;
}
export function canvasSize(template, rows, cols) {
  return { width: cols.reduce((a, c) => a + (template.cols[c - 1] || 60), 0), height: rows.reduce((a, r) => a + (template.rows[r - 1] || 30), 0) };
}

export default function ExcelCanvas({ model, rows, cols, showDrawings = true }) {
  const { template, value, hide } = model;
  const canvas = useRef(null);
  rows ??= range(template.bounds[1], template.bounds[3]);
  cols ??= range(template.bounds[0], template.bounds[2]);
  const geometry = useMemo(() => {
    const xx = new Map(), yy = new Map(); let x = 0, y = 0;
    for (const c of cols) { xx.set(c, x); x += template.cols[c - 1] || 60; }
    for (const r of rows) { yy.set(r, y); y += template.rows[r - 1] || 30; }
    return { xx, yy, width: x, height: y };
  }, [template, rows.join(','), cols.join(',')]);
  const { xx, yy, width, height } = geometry;
  const collapse = ['MS', 'F', 'MF', 'MF (1)', 'B Title'].includes(template.name);
  const edges = useMemo(() => collapse ? collapsedBorders(template, rows, cols, templates.styles, hide) : [], [template, rows.join(','), cols.join(','), hide, collapse]);
  const originX = template.cols.slice(0, cols[0] - 1).reduce((a, b) => a + b, 0);
  const originY = template.rows.slice(0, rows[0] - 1).reduce((a, b) => a + b, 0);
  useLayoutEffect(() => {
    let active = true;
    const fit = () => {
      if (!active) return;
      canvas.current?.querySelectorAll('.excel-fit').forEach((span) => {
        span.style.fontSize = '';
        const available = Number(span.dataset.width), height = Number(span.dataset.height);
        for (let i = 0; i < 20 && (span.scrollWidth > available + 1 || span.scrollHeight > height + 1); i++) {
          const ratio = Math.min(0.95, available / span.scrollWidth, height / span.scrollHeight);
          span.style.fontSize = `${parseFloat(getComputedStyle(span).fontSize) * ratio}px`;
        }
      });
    };
    fit(); document.fonts.ready.then(fit);
    return () => { active = false; };
  }, [model, rows.join(','), cols.join(',')]);
  return <div ref={canvas} className="excel-canvas" style={{ width, height }} role="table" aria-label={`${template.name} પત્રક`}>
    {template.cells.map((cell) => {
      if (hide?.(cell)) return null;
      const cc = cols.filter((c) => c >= cell.c && c < cell.c + cell.cs);
      const rr = rows.filter((r) => r >= cell.r && r < cell.r + cell.rs);
      if (!cc.length || !rr.length) return null;
      const w = cc.reduce((a, c) => a + template.cols[c - 1], 0), h = rr.reduce((a, r) => a + template.rows[r - 1], 0);
      const style = templates.styles[cell.s];
      const content = xx.has(cell.c) && yy.has(cell.r) ? value(cell) : '';
      const edit = model.edit?.(cell);
      const rotate = style.rotation && style.rotation !== 255;
      const contentWidth = textWidth(cell, template, cols, templates.styles, w);
      const spill = contentWidth > w;
      const fitWidth = Math.max(1, (rotate ? h : contentWidth) - 6), fitHeight = Math.max(1, (rotate ? w : h) - 4);
      const bodyStyle = { ...(rotate ? { transform: `rotate(-${style.rotation}deg)`, width: fitWidth, textAlign: 'center' } : {}), flexShrink: 0, whiteSpace: style.wrap ? 'pre-wrap' : 'pre', maxWidth: fitWidth, ...(spill ? { position: 'relative', zIndex: 1 } : {}) };
      return <div key={`${cell.r}-${cell.c}`} role="cell" className={`excel-cell ${rotate ? 'excel-rotated' : ''}`} data-cell={`${cell.r}:${cell.c}`} style={{ ...cellStyle(style, w, h, collapse), left: xx.get(cc[0]), top: yy.get(rr[0]), ...(spill ? { overflow: 'visible' } : {}) }}>
        {edit ? <EditableCell {...edit} value={content} className="excel-edit" /> : <span className="excel-fit" data-width={fitWidth} data-height={fitHeight} style={bodyStyle}>{content}</span>}
      </div>;
    })}
    {collapse && <svg className="excel-borders" width={width} height={height} aria-hidden="true">{edges.map(({ key, x1, y1, x2, y2, width: strokeWidth, color, kind }) => <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={strokeWidth} strokeDasharray={kind === 'dashed' ? '4 3' : kind === 'dotted' ? '1 2' : undefined} />)}</svg>}
    {showDrawings && template.images?.map((picture) => <img key={picture.src} className="excel-picture" src={picture.src} alt={picture.alt} style={{ left: picture.x - originX, top: picture.y - originY, width: picture.w, height: picture.h }} />)}
    {showDrawings && template.shapes.filter((s) => !s.target && !model.hideShape?.(s) && s.x >= originX && s.y >= originY && s.x < originX + width && s.y < originY + height).map((shape, i) => <div key={`shape-${i}`} className={`excel-shape ${['ellipse', 'flowChartConnector'].includes(shape.kind) ? 'excel-ellipse' : ''}`} style={{ left: shape.x - originX, top: shape.y - originY, width: shape.w, height: shape.h, color: shape.color, borderColor: shape.line, background: shape.fill || 'transparent', fontSize: `${shape.size}pt`, fontWeight: shape.bold ? 700 : 400 }}>{shape.text}</div>)}
  </div>;
}
