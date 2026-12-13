import React, { useCallback, useMemo, useState } from 'react';
import {
  Scale,
  Calculator,
  Atom,
  Search,
  X,
  FileDown,
  Printer,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import { EQUIVALENT_UNITS, OFFICIAL_CONSTANTS, SI_PREFIXES } from '../data/units';
import { MathBlock, MathText } from '../components/MathText';
import { playClick } from '../utils/soundEngine';
import { ChapterId } from '../types';

interface UnitsAndFormulasPageProps {
  soundEnabled?: boolean;
}

const UNIT_QUICK_TAGS = ['تێسلا', 'وێبەر', 'هێنری', 'ئۆم', 'زەبر', 'G', 'Wb'];
const FORMULA_QUICK_TAGS = ['RLC', 'دۆپلەر', 'لێنز', 'زەبر', 'پەندۆڵ', 'یۆنگ', 'ترانسفۆرمەر'];

function normalizeSearch(value: string): string {
  return value
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\(?:frac|cdot|left|right|sqrt|sin|cos|tan|Delta|Omega|omega|alpha|theta|lambda|mu|pi|Phi|varepsilon)/g, ' ')
    .replace(/[\\${}^_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export const UnitsAndFormulasPage: React.FC<UnitsAndFormulasPageProps> = ({
  soundEnabled = true,
}) => {
  const [tab, setTab] = useState<'units' | 'formulas' | 'constants' | 'cheatsheet'>('units');
  const [chFilter, setChFilter] = useState<ChapterId | 0>(0);
  const [formulaChFilter, setFormulaChFilter] = useState<ChapterId | 0>(0);

  // Instant search filters
  const [unitSearch, setUnitSearch] = useState('');
  const [formulaSearch, setFormulaSearch] = useState('');
  const [exportToast, setExportToast] = useState<string | null>(null);

  // Quick Angle Physics Mini-Calculator
  const [degInput, setDegInput] = useState('270');
  const radVal = ((parseFloat(degInput) || 0) * Math.PI) / 180;
  const revVal = (parseFloat(degInput) || 0) / 360;

  const triggerPdfExport = useCallback(async () => {
    try {
      if (window.fizyaDesktop?.exportPdf) {
        const res = await window.fizyaDesktop.exportPdf('fizya12-formulas-units.pdf');
        if (res?.ok) {
          setExportToast('پەڕەی تەواوی یاسا و یەکە هاوتاکان بە سەرکەوتوویی وەک PDF پاشەکەوت کرا!');
          window.setTimeout(() => setExportToast(null), 4200);
        }
        return;
      }
    } catch {
      // Fallback to browser print dialog
    }
    window.print();
  }, []);

  const handleExportCompleteCheatSheet = useCallback(() => {
    playClick(soundEnabled);
    if (tab !== 'cheatsheet') {
      setTab('cheatsheet');
      window.setTimeout(() => {
        triggerPdfExport();
      }, 180);
    } else {
      triggerPdfExport();
    }
  }, [soundEnabled, tab, triggerPdfExport]);

  // Filtered Equivalent Units
  const filteredUnits = useMemo(() => {
    const q = normalizeSearch(unitSearch);
    const rawQ = unitSearch.trim().toLowerCase();
    return EQUIVALENT_UNITS.filter((u) => {
      if (chFilter !== 0 && u.chapterId !== chFilter) return false;
      if (!q && !rawQ) return true;
      const haystackRaw = [
        u.quantity,
        u.symbol,
        u.siUnit,
        u.formulaLatex,
        u.equivalentsLatex.join(' '),
        u.wizariNote || '',
        `بەشی ${u.chapterId}`,
      ]
        .join(' ')
        .toLowerCase();
      const haystackNorm = normalizeSearch(haystackRaw);
      return haystackRaw.includes(rawQ) || haystackNorm.includes(q);
    });
  }, [chFilter, unitSearch]);

  const totalFormulasCount = useMemo(
    () => CHAPTERS.reduce((acc, ch) => acc + ch.sections.reduce((sAcc, s) => sAcc + s.formulas.length, 0), 0),
    []
  );

  // Filtered Formulas grouped by Chapter 1-7
  const filteredFormulaChapters = useMemo(() => {
    const q = normalizeSearch(formulaSearch);
    const rawQ = formulaSearch.trim().toLowerCase();

    return CHAPTERS.filter((ch) => formulaChFilter === 0 || ch.id === formulaChFilter)
      .map((ch) => {
        const matchedFormulas = ch.sections.flatMap((s) =>
          s.formulas
            .filter((f) => {
              if (!q && !rawQ) return true;
              const haystackRaw = [
                f.name,
                f.latex,
                f.variables,
                f.unit,
                f.trap || '',
                (f.equivalentUnits || []).join(' '),
                s.id,
                s.title,
                ch.numberLabel,
                ch.title,
              ]
                .join(' ')
                .toLowerCase();
              const haystackNorm = normalizeSearch(haystackRaw);
              return haystackRaw.includes(rawQ) || haystackNorm.includes(q);
            })
            .map((f) => ({ sectionId: s.id, sectionTitle: s.title, formula: f }))
        );

        return { chapter: ch, items: matchedFormulas };
      })
      .filter((entry) => entry.items.length > 0);
  }, [formulaChFilter, formulaSearch]);

  const matchedFormulasCount = useMemo(
    () => filteredFormulaChapters.reduce((sum, entry) => sum + entry.items.length, 0),
    [filteredFormulaChapters]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Header & Navigation + PDF Export */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ fontSize: 22 }}>بانکی یاساکان، یەکە هاوتاکان و نەگۆڕە فەرمییەکان</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5 }}>
            سەرجەم یەکە هاوتاکانی تاقیکردنەوەی وزاری، پێشگرەکانی SI، نەگۆڕەکانی کتێب و پەڕەی یاسای بەشی ١ تا ٧.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="btn btn-gold"
            onClick={handleExportCompleteCheatSheet}
          >
            <FileDown size={16} /> دەرهێنانی پەڕەی تەواوی ١–٧ (PDF / چاپ)
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          className={`btn ${tab === 'units' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => {
            playClick(soundEnabled);
            setTab('units');
          }}
        >
          <Scale size={16} /> یەکە هاوتاکان ({EQUIVALENT_UNITS.length})
        </button>
        <button
          type="button"
          className={`btn ${tab === 'formulas' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => {
            playClick(soundEnabled);
            setTab('formulas');
          }}
        >
          <Calculator size={16} /> هەموو یاساکان ١–٧ ({totalFormulasCount})
        </button>
        <button
          type="button"
          className={`btn ${tab === 'constants' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => {
            playClick(soundEnabled);
            setTab('constants');
          }}
        >
          <Atom size={16} /> نەگۆڕەکان و پێشگرەکانی SI
        </button>
        <button
          type="button"
          className={`btn ${tab === 'cheatsheet' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => {
            playClick(soundEnabled);
            setTab('cheatsheet');
          }}
        >
          <FileText size={16} /> پەڕەی پوختەی گشتی (بۆ چاپ / PDF)
        </button>
      </div>

      {exportToast && (
        <div className="callout callout-emerald no-print" style={{ margin: 0 }}>
          {exportToast}
        </div>
      )}

      {/* ================= TAB 1: EQUIVALENT UNITS WITH QUICK SEARCH ================= */}
      {tab === 'units' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Quick Search Bar & Chips */}
          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div className="search-box" style={{ flex: 1, minWidth: 250, width: 'auto' }}>
                <Search size={17} color="#64748b" />
                <input
                  type="text"
                  placeholder="گەڕانی خێرا لە یەکە هاوتاکاندا (نموونە: تێسلا، هێنری، وێبەر، ئۆم، G، Wb)..."
                  value={unitSearch}
                  onChange={(e) => setUnitSearch(e.target.value)}
                />
                {unitSearch && (
                  <button
                    type="button"
                    aria-label="سڕینەوەی گەڕان"
                    onClick={() => {
                      playClick(soundEnabled);
                      setUnitSearch('');
                    }}
                    style={{ color: 'var(--text-muted)', display: 'flex' }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
              <span className="pill pill-blue">
                پیشاندانی {filteredUnits.length} لە {EQUIVALENT_UNITS.length}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>گەڕانی خێرا:</span>
              {UNIT_QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`btn ${unitSearch === tag ? 'btn-gold' : 'btn-ghost'}`}
                  style={{ padding: '3px 10px', fontSize: 12 }}
                  onClick={() => {
                    playClick(soundEnabled);
                    setUnitSearch((prev) => (prev === tag ? '' : tag));
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="tabs-bar" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`tab-btn ${chFilter === 0 ? 'active' : ''}`}
              onClick={() => {
                playClick(soundEnabled);
                setChFilter(0);
              }}
            >
              هەموو بەشەکان
            </button>
            {CHAPTERS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`tab-btn ${chFilter === c.id ? 'active' : ''}`}
                onClick={() => {
                  playClick(soundEnabled);
                  setChFilter(c.id);
                }}
              >
                {c.numberLabel}
              </button>
            ))}
          </div>

          {filteredUnits.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ fontSize: 15, marginBottom: 12 }}>
                هیچ یەکەیەکی هاوتا بۆ «{unitSearch}» نەدۆزرایەوە.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  playClick(soundEnabled);
                  setUnitSearch('');
                  setChFilter(0);
                }}
              >
                پیشاندانی هەموو یەکە هاوتاکان
              </button>
            </div>
          ) : (
            <div className="grid-2">
              {filteredUnits.map((u) => (
                <div key={u.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                    <strong style={{ fontSize: 15.5 }}>
                      {u.quantity} (<MathBlock latex={u.symbol} />)
                    </strong>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <span className="pill pill-blue">بەشی {u.chapterId}</span>
                      <span className="pill pill-gold">SI: {u.siUnit}</span>
                    </div>
                  </div>
                  <MathBlock latex={u.formulaLatex} display />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 10 }}>
                    {u.equivalentsLatex.map((eq, i) => (
                      <span key={i} className="pill pill-emerald" style={{ fontSize: 13.5, padding: '5px 11px' }}>
                        <MathBlock latex={eq} />
                      </span>
                    ))}
                  </div>
                  {u.wizariNote && (
                    <div className="callout callout-gold" style={{ padding: '7px 11px', marginTop: 10, fontSize: 12.5 }}>
                      {u.wizariNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: ALL FORMULAS (CH 1-7) WITH QUICK SEARCH ================= */}
      {tab === 'formulas' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Quick Search Bar & Chips */}
          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div className="search-box" style={{ flex: 1, minWidth: 250, width: 'auto' }}>
                <Search size={17} color="#64748b" />
                <input
                  type="text"
                  placeholder="گەڕانی خێرا لە یاساکانی بەشی ١ تا ٧ (نموونە: RLC، دۆپلەر، لێنز، زەبر، یۆنگ، ترانسفۆرمەر)..."
                  value={formulaSearch}
                  onChange={(e) => setFormulaSearch(e.target.value)}
                />
                {formulaSearch && (
                  <button
                    type="button"
                    aria-label="سڕینەوەی گەڕان"
                    onClick={() => {
                      playClick(soundEnabled);
                      setFormulaSearch('');
                    }}
                    style={{ color: 'var(--text-muted)', display: 'flex' }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
              <span className="pill pill-emerald">
                پیشاندانی {matchedFormulasCount} یاسا لە کۆی {totalFormulasCount}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>پێشنیاری خێرا:</span>
              {FORMULA_QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`btn ${formulaSearch === tag ? 'btn-gold' : 'btn-ghost'}`}
                  style={{ padding: '3px 10px', fontSize: 12 }}
                  onClick={() => {
                    playClick(soundEnabled);
                    setFormulaSearch((prev) => (prev === tag ? '' : tag));
                  }}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="tabs-bar" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`tab-btn ${formulaChFilter === 0 ? 'active' : ''}`}
              onClick={() => {
                playClick(soundEnabled);
                setFormulaChFilter(0);
              }}
            >
              هەموو بەشەکان (١–٧)
            </button>
            {CHAPTERS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`tab-btn ${formulaChFilter === c.id ? 'active' : ''}`}
                onClick={() => {
                  playClick(soundEnabled);
                  setFormulaChFilter(c.id);
                }}
              >
                {c.numberLabel}
              </button>
            ))}
          </div>

          {filteredFormulaChapters.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ fontSize: 15, marginBottom: 12 }}>
                هیچ یاسایەک بۆ «{formulaSearch}» نەدۆزرایەوە.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  playClick(soundEnabled);
                  setFormulaSearch('');
                  setFormulaChFilter(0);
                }}
              >
                پیشاندانی هەموو یاساکان
              </button>
            </div>
          ) : (
            filteredFormulaChapters.map(({ chapter: ch, items }) => (
              <div key={ch.id} className="card" style={{ borderRight: `4px solid ${ch.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <h2 style={{ fontSize: 17.5, color: ch.color }}>
                    {ch.numberLabel}: {ch.title}
                  </h2>
                  <span className="pill pill-blue">{items.length} یاسا</span>
                </div>
                <div className="grid-2">
                  {items.map(({ sectionId, formula: f }) => (
                    <div key={f.id} className="card" style={{ background: 'var(--bg-input)', padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: 13.5 }}>
                        <strong>{f.name}</strong>
                        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                          {f.unit && <span className="pill pill-gold" style={{ fontSize: 11 }}>{f.unit}</span>}
                          <span className="pill">{sectionId}</span>
                        </div>
                      </div>
                      <MathBlock latex={f.latex} display />
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        <MathText text={f.variables} />
                      </div>
                      {f.trap && (
                        <div style={{ fontSize: 12, color: 'var(--accent-gold)', marginTop: 6 }}>
                          تەڵە: <MathText text={f.trap} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ================= TAB 3: CONSTANTS & SI PREFIXES ================= */}
      {tab === 'constants' && (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: 16.5, marginBottom: 12 }}>نەگۆڕە فەرمییەکانی کتێبی فیزیا ١٢</h3>
            <table className="styled-table">
              <thead>
                <tr>
                  <th>ناو</th>
                  <th>هێما</th>
                  <th>بەها</th>
                </tr>
              </thead>
              <tbody>
                {OFFICIAL_CONSTANTS.map((c, i) => (
                  <tr key={i}>
                    <td>{c.name}</td>
                    <td><MathBlock latex={c.symbol} /></td>
                    <td><MathBlock latex={c.value} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <h3 style={{ fontSize: 16.5, marginBottom: 12 }}>پێشگرەکانی سیستەمی نێودەوڵەتی (SI)</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {SI_PREFIXES.map((p, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      fontSize: 13,
                    }}
                  >
                    <span>{p.name} (<MathBlock latex={p.symbol} />)</span>
                    <strong style={{ color: 'var(--accent)' }}><MathBlock latex={p.power} /></strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontSize: 15.5, marginBottom: 10 }}>گۆڕەری خێرای گۆشە (پلە ↔ ڕادیەن ↔ خول)</h3>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <label style={{ fontSize: 13.5 }}>
                  پلە (deg):
                  <input
                    type="number"
                    value={degInput}
                    onChange={(e) => setDegInput(e.target.value)}
                    style={{
                      marginRight: 8,
                      width: 110,
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--border-strong)',
                      background: 'var(--bg-input)',
                    }}
                  />
                </label>
                <span className="pill pill-blue">{radVal.toFixed(3)} rad</span>
                <span className="pill pill-emerald">{revVal.toFixed(3)} rev</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: COMPLETE CH 1-7 PRINT / PDF CHEAT SHEET ================= */}
      {tab === 'cheatsheet' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Action Toolbar (hidden in print/PDF) */}
          <div
            className="card no-print"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              padding: '12px 18px',
              borderColor: 'rgba(251, 191, 36, 0.45)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  playClick(soundEnabled);
                  setTab('units');
                }}
              >
                <ArrowRight size={16} /> گەڕانەوە
              </button>
              <strong style={{ fontSize: 14.5 }}>
                پەڕەی گشتی یاساکان، یەکە هاوتاکان و نەگۆڕەکانی بەشی ١ تا ٧ (ئامادەی چاپ و A4 PDF)
              </strong>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  playClick(soundEnabled);
                  triggerPdfExport();
                }}
              >
                <FileDown size={16} /> پاشەکەوتکردن وەک PDF (A4)
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  playClick(soundEnabled);
                  window.print();
                }}
              >
                <Printer size={16} /> چاپکردن
              </button>
            </div>
          </div>

          {/* Printable Cheat Sheet Title Banner */}
          <div className="card" style={{ textAlign: 'center', border: '2px solid var(--border-strong)', padding: 18 }}>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 700 }}>
              فیزیای پۆلی ١٢ی زانستی • پڕۆگرامی ٢٠٢٦–٢٠٢٧ (بەشەکانی ١ تا ٧ تەنها — بەشەکانی ٨، ٩، ١٠ تەرک کراون)
            </div>
            <h1 style={{ fontSize: 21, marginTop: 4 }}>
              پەڕەی تەواوی یاساکان، یەکە هاوتاکان و نەگۆڕە فەرمییەکان (بەشی ١ تا ٧)
            </h1>
          </div>

          {/* Section 1: Equivalent Units Reference */}
          <div className="card" style={{ breakInside: 'auto', pageBreakInside: 'auto' }}>
            <h2 style={{ fontSize: 17, marginBottom: 12, color: 'var(--accent-gold)' }}>
              ١. خشتەی تەواوی یەکە هاوتاکانی وزاری (بەشی ١ تا ٧)
            </h2>
            <div className="grid-2" style={{ gap: 10 }}>
              {EQUIVALENT_UNITS.map((u) => (
                <div
                  key={u.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-input)',
                    breakInside: 'avoid',
                    pageBreakInside: 'avoid',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong style={{ fontSize: 13.5 }}>
                      {u.quantity} (<MathBlock latex={u.symbol} />)
                    </strong>
                    <span className="pill pill-gold" style={{ fontSize: 11 }}>SI: {u.siUnit}</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                    {u.equivalentsLatex.map((eq, i) => (
                      <span key={i} className="pill pill-emerald" style={{ fontSize: 12, padding: '3px 8px' }}>
                        <MathBlock latex={eq} />
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: All Ch 1-7 Formulas */}
          {CHAPTERS.map((ch) => (
            <div
              key={ch.id}
              className="card"
              style={{
                borderRight: `4px solid ${ch.color}`,
                breakInside: 'auto',
                pageBreakInside: 'auto',
              }}
            >
              <h2 style={{ fontSize: 16.5, marginBottom: 10, color: ch.color }}>
                {ch.numberLabel}: {ch.title}
              </h2>
              <div className="grid-2" style={{ gap: 10 }}>
                {ch.sections.flatMap((s) =>
                  s.formulas.map((f) => (
                    <div
                      key={f.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: '1px solid var(--border)',
                        background: 'var(--bg-input)',
                        breakInside: 'avoid',
                        pageBreakInside: 'avoid',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <strong>{f.name}</strong>
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>کەرتی {s.id}</span>
                      </div>
                      <MathBlock latex={f.latex} display />
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        <MathText text={f.variables} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}

          {/* Section 3: Official Constants & SI Prefixes */}
          <div className="grid-2">
            <div className="card" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
              <h3 style={{ fontSize: 15.5, marginBottom: 10 }}>نەگۆڕە فەرمییەکانی کتێب</h3>
              <table className="styled-table">
                <thead>
                  <tr>
                    <th>ناو</th>
                    <th>هێما</th>
                    <th>بەها</th>
                  </tr>
                </thead>
                <tbody>
                  {OFFICIAL_CONSTANTS.map((c, i) => (
                    <tr key={i}>
                      <td>{c.name}</td>
                      <td><MathBlock latex={c.symbol} /></td>
                      <td><MathBlock latex={c.value} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
              <h3 style={{ fontSize: 15.5, marginBottom: 10 }}>پێشگرەکانی SI</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 7 }}>
                {SI_PREFIXES.map((p, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      fontSize: 12.5,
                    }}
                  >
                    <span>{p.name} (<MathBlock latex={p.symbol} />)</span>
                    <strong><MathBlock latex={p.power} /></strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
