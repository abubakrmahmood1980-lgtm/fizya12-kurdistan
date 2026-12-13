import React, { useState } from 'react';
import { PlayCircle, GitBranch, Table2, TrendingUp } from 'lucide-react';
import { SIMULATIONS } from '../components/simulations/SimulationRegistry';
import { INFOGRAPHICS } from '../data/infographics';
import { CHAPTERS } from '../data/chapters';
import { MathText } from '../components/MathText';
import { ChapterId } from '../types';

export const MotionLabPage: React.FC = () => {
  const [mode, setMode] = useState<'motion' | 'infographic'>('motion');
  const [selectedCh, setSelectedCh] = useState<ChapterId>(1);
  const [simId, setSimId] = useState<string>(SIMULATIONS[0].id);

  const simsForCh = SIMULATIONS.filter((s) => s.chapterId === selectedCh);
  const activeSim = simsForCh.find((s) => s.id === simId) || simsForCh[0];
  const activeInfo = INFOGRAPHICS.find((i) => i.chapterId === selectedCh) || INFOGRAPHICS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22 }}>تاقیگەی مۆشنگرافی زیندوو و ئینفۆگرافیک</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5 }}>
            فیزیا بە چاوی خۆت ببینە! دەستکاری بڕەکان بکە و نەخشەی هزری و خشتەی بەراوردی هەر بەشێک ببینە.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn ${mode === 'motion' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setMode('motion')}
          >
            <PlayCircle size={16} /> مۆشنگرافی زیندوو ({SIMULATIONS.length})
          </button>
          <button
            type="button"
            className={`btn ${mode === 'infographic' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setMode('infographic')}
          >
            <GitBranch size={16} /> ئینفۆگرافیکی بەشەکان ({INFOGRAPHICS.length})
          </button>
        </div>
      </div>

      {/* Chapter Bar */}
      <div className="tabs-bar">
        {CHAPTERS.map((ch) => {
          const chSimCount = SIMULATIONS.filter((s) => s.chapterId === ch.id).length;
          return (
            <button
              key={ch.id}
              type="button"
              className={`tab-btn ${selectedCh === ch.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedCh(ch.id);
                const firstSim = SIMULATIONS.find((s) => s.chapterId === ch.id);
                if (firstSim) setSimId(firstSim.id);
              }}
            >
              {ch.numberLabel}: {ch.title.split(' ')[0]}
              {mode === 'motion' && (
                <span style={{ opacity: 0.78, fontSize: 11.5, marginRight: 5 }}>({chSimCount})</span>
              )}
            </button>
          );
        })}
      </div>

      {mode === 'motion' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Pick any simulation in this chapter */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {simsForCh.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`btn ${activeSim.id === s.id ? 'btn-gold' : 'btn-secondary'}`}
                onClick={() => setSimId(s.id)}
              >
                <PlayCircle size={16} /> {s.title}
              </button>
            ))}
          </div>

          <div className="card">
            <h2 style={{ fontSize: 18.5, marginBottom: 4 }}>{activeSim.title}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 14 }}>
              {activeSim.subtitle}
            </p>
            {React.createElement(activeSim.component, { key: activeSim.id })}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Visual Mind-Map Hub */}
          <div className="card" style={{ background: 'linear-gradient(155deg, var(--bg-card), rgba(56,189,248,0.06))' }}>
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <span className="pill pill-gold" style={{ marginBottom: 8 }}>نەخشەی هزری (Mind Map)</span>
              <h2 style={{ fontSize: 20 }}>{activeInfo.title}</h2>
              <div
                style={{
                  display: 'inline-block',
                  marginTop: 10,
                  padding: '10px 22px',
                  borderRadius: 99,
                  background: 'linear-gradient(135deg, rgba(14,165,233,0.22), rgba(99,102,241,0.22))',
                  border: '1.5px solid rgba(56,189,248,0.45)',
                  fontWeight: 800,
                  fontSize: 14.5,
                }}
              >
                <MathText text={activeInfo.centralConcept} />
              </div>
            </div>

            <div className="grid-3">
              {activeInfo.branches.map((br, idx) => (
                <div
                  key={idx}
                  className="card"
                  style={{ background: 'var(--bg-input)', borderTop: `4px solid ${br.color}`, padding: 16 }}
                >
                  <h3 style={{ fontSize: 15.5, color: br.color, marginBottom: 10 }}>{br.title}</h3>
                  <ul style={{ paddingRight: 16, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13.5 }}>
                    {br.items.map((it, ii) => (
                      <li key={ii}>
                        <MathText text={it} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Decision Tree ("کام یاسا بەکاربهێنم؟") */}
          <div className="card">
            <h3 style={{ fontSize: 16.5, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <GitBranch size={18} color="#34d399" /> درەختی بڕیاردان: کام یاسا هەڵبژێرم؟
            </h3>
            <div className="grid-2">
              {activeInfo.decisionTree.map((dt, idx) => (
                <div key={idx} className="card" style={{ background: 'var(--bg-input)', padding: 16 }}>
                  <div style={{ fontWeight: 800, fontSize: 14.5, marginBottom: 10, color: 'var(--accent-gold)' }}>
                    ؟ <MathText text={dt.question} />
                  </div>
                  <div className="callout callout-emerald" style={{ padding: '8px 12px', margin: '6px 0', fontSize: 13.5 }}>
                    <strong>بەڵێ ← </strong>
                    <MathText text={dt.yesPath} />
                  </div>
                  <div className="callout callout-rose" style={{ padding: '8px 12px', margin: '6px 0', fontSize: 13.5 }}>
                    <strong>نەخێر ← </strong>
                    <MathText text={dt.noPath} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Comparison Table */}
          <div className="card">
            <h3 style={{ fontSize: 16.5, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Table2 size={18} color="#38bdf8" /> {activeInfo.comparisonTable.title}
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="styled-table">
                <thead>
                  <tr>
                    {activeInfo.comparisonTable.headers.map((h, i) => (
                      <th key={i}><MathText text={h} /></th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeInfo.comparisonTable.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} style={{ fontWeight: ci === 0 ? 700 : 400 }}>
                          <MathText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Proportionality Cheat Sheet */}
          <div className="card">
            <h3 style={{ fontSize: 16.5, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={18} color="#fbbf24" /> ڕێژە و پەیوەندییە خێراکانی وزاری
            </h3>
            <div className="grid-3">
              {activeInfo.proportions.map((p, i) => (
                <div key={i} className="card" style={{ background: 'var(--bg-input)', padding: 14 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent)' }}>
                    <MathText text={p.law} />
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--accent-gold)', margin: '4px 0' }}>
                    <MathText text={p.relation} />
                  </div>
                  <div style={{ fontSize: 13 }}>
                    <MathText text={p.effect} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
