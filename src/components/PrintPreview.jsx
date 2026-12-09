import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ExcelCanvas from './ExcelCanvas.jsx';

export function PrintPage({ page, index, total }) {
  const { paper, margins, scale, model, rows, cols } = page;
  return <section className={`print-page print-page-${page.orientation}`} data-print-page={index + 1} style={{ width: paper.width, height: paper.height }} aria-label={`પાનું ${index + 1}`}>
    <div className="print-page-content" style={{ left: margins.left, top: margins.top, transform: `scale(${scale})` }}>
      <ExcelCanvas model={model} rows={rows} cols={cols} showDrawings={page.report || !model.template.bodyRow} />
    </div>
    {!page.report && <footer className="paper-footer">{page.title} {page.groupCount > 1 ? `· વિભાગ ${page.section}/${page.groupCount}` : ''}<span>{index + 1} / {total}</span></footer>}
  </section>;
}

export function PagePreview({ page, index = 0, total = 1 }) {
  const wrapper = useRef(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setZoom(Math.min(1, (entry.contentRect.width - 2) / page.paper.width)));
    if (wrapper.current) observer.observe(wrapper.current);
    return () => observer.disconnect();
  }, [page.paper.width]);
  return <div className="page-preview-wrap" ref={wrapper}>
    <div className="page-preview-sizer" style={{ width: page.paper.width * zoom, height: page.paper.height * zoom }}>
      <div className="page-preview-scale" style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}><PrintPage page={page} index={index} total={total} /></div>
    </div>
  </div>;
}

export default function PrintPreview({ pages, onClose }) {
  const closeButton = useRef(null);
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const previous = document.activeElement;
    document.body.classList.add('print-preview-open'); closeButton.current?.focus();
    const key = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { document.body.classList.remove('print-preview-open'); window.removeEventListener('keydown', key); previous?.focus?.(); };
  }, [onClose]);
  async function print() {
    setPrinting(true);
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    window.print(); setPrinting(false);
  }
  return createPortal(<div className="print-preview" role="dialog" aria-modal="true" aria-label="પ્રિન્ટ પૂર્વદર્શન">
    <div className="preview-toolbar no-print"><div><strong>પ્રિન્ટ પૂર્વદર્શન</strong><span>{pages.length} પાનાં · A4 · Excel પ્રમાણે વિભાગો</span></div><button className="primary-button" type="button" onClick={print} disabled={!pages.length || printing}>પ્રિન્ટ / PDF સાચવો</button><button className="secondary-button" ref={closeButton} onClick={onClose} type="button">બંધ કરો ×</button></div>
    <div className="preview-pages">{pages.length ? pages.map((page, i) => <div className="preview-sheet" key={i}><div className="preview-page-label no-print">પાનું {i + 1} / {pages.length} — {page.title}{page.firstStudent ? ` · વિદ્યાર્થીઓ ${page.firstStudent}–${page.lastStudent}` : ''}</div><PagePreview page={page} index={i} total={pages.length} /></div>) : <p className="empty-state">પ્રિન્ટ કરવા માટે પહેલાં વિદ્યાર્થી ઉમેરો.</p>}</div>
  </div>, document.body);
}
