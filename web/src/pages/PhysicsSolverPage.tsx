import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Search,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import { MathBlock, MathText } from '../components/MathText';
import { ChapterId } from '../types';

const G_CONST = 6.673e-11;
const MU_0 = 4 * Math.PI * 1e-7;
const I_0 = 1e-12;

interface SolverInputField {
  key: string;
  label: string;
  symbolLatex: string;
  unit: string;
  defaultValue: number;
  step?: number;
  min?: number;
  visibleWhen?: (sels: Record<string, string>) => boolean;
}

interface SolverSelectField {
  key: string;
  label: string;
  defaultValue: string;
  options: { value: string; label: string }[];
}

interface SolverStep {
  title: string;
  latex: string;
}

interface SecondaryMetric {
  label: string;
  value: string;
  unit?: string;
}

interface SolverComputation {
  error?: string;
  primaryLabel: string;
  primaryValue: string;
  primaryUnit: string;
  secondary: SecondaryMetric[];
  steps: SolverStep[];
}

interface PhysicsFormulaSpec {
  id: string;
  chapterId: ChapterId;
  title: string;
  shortTag: string;
  masterLatex: string;
  inputs: SolverInputField[];
  selects?: SolverSelectField[];
  presets?: { label: string; values: Record<string, number>; selects?: Record<string, string> }[];
  equivalentUnitsLatex: string[];
  trapWarning: string;
  compute: (vals: Record<string, number>, sels: Record<string, string>) => SolverComputation;
}

const CHAPTER_META: Record<ChapterId, { label: string; color: string }> = {
  1: { label: 'بەشی ١', color: '#38bdf8' },
  2: { label: 'بەشی ٢', color: '#818cf8' },
  3: { label: 'بەشی ٣', color: '#34d399' },
  4: { label: 'بەشی ٤', color: '#fbbf24' },
  5: { label: 'بەشی ٥', color: '#fb7185' },
  6: { label: 'بەشی ٦', color: '#a78bfa' },
  7: { label: 'بەشی ٧', color: '#fb923c' },
};

function fmtNum(n: number, digits = 3): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e5 || abs < 1e-3) {
    const [m, e] = n.toExponential(digits).split('e');
    const exp = parseInt(e, 10);
    return `${parseFloat(m)} \\times 10^{${exp}}`;
  }
  return Number(n.toFixed(digits)).toString();
}

function fmtPlain(n: number, digits = 3): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e5 || abs < 1e-3) {
    const [m, e] = n.toExponential(digits).split('e');
    const exp = parseInt(e, 10);
    return `${parseFloat(m)} × 10^${exp}`;
  }
  return Number(n.toFixed(digits)).toString();
}

const SOLVER_FORMULAS: PhysicsFormulaSpec[] = [
  // ================= CHAPTER 1 (3 Equations) =================
  {
    id: 'ch1-rot-kin',
    chapterId: 1,
    title: 'جوڵەزانی خولانەوە بە گۆشەتاودانی نەگۆڕ',
    shortTag: 'ωf, Δθ',
    masterLatex: '\\omega_f = \\omega_i + \\alpha \\Delta t \\; , \\quad \\Delta\\theta = \\omega_i \\Delta t + \\frac{1}{2}\\alpha (\\Delta t)^2',
    inputs: [
      { key: 'wi', label: 'گۆشەخێرایی سەرەتا', symbolLatex: '\\omega_i', unit: 'rad/s', defaultValue: 4, step: 0.5 },
      { key: 'alpha', label: 'گۆشەتاودان', symbolLatex: '\\alpha', unit: 'rad/s²', defaultValue: 2.5, step: 0.1 },
      { key: 'dt', label: 'کات', symbolLatex: '\\Delta t', unit: 's', defaultValue: 6, step: 0.5, min: 0 },
    ],
    equivalentUnitsLatex: ['\\text{rad/s}', '\\text{s}^{-1}', '\\text{Hz}', '1\\;\\text{rev} = 2\\pi\\;\\text{rad}'],
    trapWarning:
      'ئاگاداربە: ئەگەر خێرایی بە rpm (خول/خولەک) درابێت، دەبێت سەرەتا بیگۆڕیت بۆ rad/s بەم شێوەیە: ω = rpm × (2π / 60). ئەگەر تەنەکە لە وەستانەوە دەستی پێکردبێت ئەوا ωi = 0!',
    compute: (v) => {
      const wi = v.wi ?? 0;
      const a = v.alpha ?? 0;
      const dt = v.dt ?? 0;
      if (dt < 0) {
        return { error: 'کات (Δt) ناتوانێت نێگەتیڤ بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const wf = wi + a * dt;
      const dTheta = wi * dt + 0.5 * a * dt * dt;
      const revs = dTheta / (2 * Math.PI);
      const wAvg = (wi + wf) / 2;
      return {
        primaryLabel: 'گۆشەخێرایی کۆتایی (ωf)',
        primaryValue: fmtPlain(wf, 3),
        primaryUnit: 'rad/s',
        secondary: [
          { label: 'گۆشەلادان (Δθ)', value: fmtPlain(dTheta, 3), unit: 'rad' },
          { label: 'ژمارەی خولەکان', value: fmtPlain(revs, 3), unit: 'rev' },
          { label: 'تێکڕای گۆشەخێرایی', value: fmtPlain(wAvg, 3), unit: 'rad/s' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی گۆشەخێرایی کۆتایی',
            latex: `\\omega_f = ${fmtNum(wi)} + (${fmtNum(a)})(${fmtNum(dt)}) = ${fmtNum(wf)}\\;\\text{rad/s}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی گۆشەلادان بە ڕادیەن',
            latex: `\\Delta\\theta = (${fmtNum(wi)})(${fmtNum(dt)}) + \\frac{1}{2}(${fmtNum(a)})(${fmtNum(dt)})^2 = ${fmtNum(dTheta)}\\;\\text{rad}`,
          },
          {
            title: 'هەنگاوی ٣: گۆڕینی گۆشەلادان بۆ ژمارەی خولەکان (rev)',
            latex: `N = \\frac{\\Delta\\theta}{2\\pi} = \\frac{${fmtNum(dTheta)}}{2\\pi} \\approx ${fmtNum(revs)}\\;\\text{rev}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch1-centripetal',
    chapterId: 1,
    title: 'تاودانی چەقەخواز و تاودانی گشتی',
    shortTag: 'ac, at, a_total',
    masterLatex: 'a_c = \\frac{v_t^2}{r} \\; , \\quad a_t = r\\alpha \\; , \\quad a_{\\text{total}} = \\sqrt{a_c^2 + a_t^2}',
    inputs: [
      { key: 'vt', label: 'خێرایی لێکەوت', symbolLatex: 'v_t', unit: 'm/s', defaultValue: 6, step: 0.5 },
      { key: 'r', label: 'نیوەتیرەی خولانەوە', symbolLatex: 'r', unit: 'm', defaultValue: 2, step: 0.2, min: 0.01 },
      { key: 'alpha', label: 'گۆشەتاودان', symbolLatex: '\\alpha', unit: 'rad/s²', defaultValue: 4, step: 0.5 },
    ],
    equivalentUnitsLatex: ['\\text{m/s}^2', '\\text{N/kg}', '\\text{m}\\cdot\\text{Hz}^2'],
    trapWarning:
      'تەڵەی وزاری: تاودانی چەقەخواز (ac) و تاودانی لێکەوت (at) هەمیشە ستوونن لەسەر یەکتر (90°)، بۆیە هەرگیز بە کۆکردنەوەی سادە (ac + at) کۆ ناکرێنەوە، بەڵکو بە فیساگۆرس!',
    compute: (v) => {
      const vt = v.vt ?? 0;
      const r = v.r ?? 0;
      const alpha = v.alpha ?? 0;
      if (r <= 0) {
        return { error: 'نیوەتیرە (r) دەبێت لە سفر گەورەتر بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const ac = (vt * vt) / r;
      const at = r * alpha;
      const aTotal = Math.hypot(ac, at);
      const omega = vt / r;
      return {
        primaryLabel: 'تاودانی گشتی (a_total)',
        primaryValue: fmtPlain(aTotal, 3),
        primaryUnit: 'm/s²',
        secondary: [
          { label: 'تاودانی چەقەخواز (ac)', value: fmtPlain(ac, 3), unit: 'm/s²' },
          { label: 'تاودانی لێکەوت (at)', value: fmtPlain(at, 3), unit: 'm/s²' },
          { label: 'گۆشەخێرایی (ω)', value: fmtPlain(omega, 3), unit: 'rad/s' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی تاودانی چەقەخواز بەرەو چەق',
            latex: `a_c = \\frac{v_t^2}{r} = \\frac{(${fmtNum(vt)})^2}{${fmtNum(r)}} = ${fmtNum(ac)}\\;\\text{m/s}^2`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی تاودانی لێکەوت',
            latex: `a_t = r\\alpha = (${fmtNum(r)})(${fmtNum(alpha)}) = ${fmtNum(at)}\\;\\text{m/s}^2`,
          },
          {
            title: 'هەنگاوی ٣: بەکارهێنانی یاسای فیساگۆرس بۆ تاودانی گشتی',
            latex: `a_{\\text{total}} = \\sqrt{(${fmtNum(ac)})^2 + (${fmtNum(at)})^2} = ${fmtNum(aTotal)}\\;\\text{m/s}^2`,
          },
        ],
      };
    },
  },
  {
    id: 'ch1-gravity',
    chapterId: 1,
    title: 'یاسای کێشکردنی گشتی نیوتن',
    shortTag: 'Fg',
    masterLatex: 'F_g = G \\frac{m_1 m_2}{r^2} \\; , \\quad G = 6.673 \\times 10^{-11}\\;\\frac{\\text{N}\\cdot\\text{m}^2}{\\text{kg}^2}',
    inputs: [
      { key: 'm1', label: 'بارستایی یەکەم', symbolLatex: 'm_1', unit: 'kg', defaultValue: 50, step: 10 },
      { key: 'm2', label: 'بارستایی دووەم', symbolLatex: 'm_2', unit: 'kg', defaultValue: 20, step: 5 },
      { key: 'r', label: 'دووری نێوان چەقەکان', symbolLatex: 'r', unit: 'm', defaultValue: 2, step: 0.5, min: 0.001 },
    ],
    presets: [
      { label: 'دوو تەنی تاقیگە', values: { m1: 50, m2: 20, r: 2 } },
      { label: 'زەوی و مانگی دەستکرد (h=500km)', values: { m1: 5.98e24, m2: 1000, r: 6.87e6 } },
    ],
    equivalentUnitsLatex: ['\\text{N}', '\\frac{\\text{kg}\\cdot\\text{m}}{\\text{s}^2}', 'G: \\frac{\\text{m}^3}{\\text{kg}\\cdot\\text{s}^2}'],
    trapWarning:
      'تەڵەی وزاری: دووری (r) لە چەقی تەنی یەکەمەوەیە تا چەقی تەنی دووەم (r = R_E + h)، نەک تەنها بەرزی لەسەر ڕووی زەوی! هەروەها دووری دووهێندە بکرێت هێز دەبێتە چارەک (1/4).',
    compute: (v) => {
      const m1 = v.m1 ?? 0;
      const m2 = v.m2 ?? 0;
      const r = v.r ?? 0;
      if (r <= 0 || m1 < 0 || m2 < 0) {
        return { error: 'دەبێت r > 0 و بارستاییەکان پۆزەتیڤ بن.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const fg = (G_CONST * m1 * m2) / (r * r);
      const gField = (G_CONST * m1) / (r * r);
      return {
        primaryLabel: 'هێزی کێشکردنی گشتی (Fg)',
        primaryValue: fmtPlain(fg, 3),
        primaryUnit: 'N',
        secondary: [
          { label: 'توندی بواری کێشکردنی m₁ (g)', value: fmtPlain(gField, 3), unit: 'm/s²' },
          { label: 'ڕێژەی m₁m₂ / r²', value: fmtPlain((m1 * m2) / (r * r), 3), unit: 'kg²/m²' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: جێگرکردنی نەگۆڕی G و بارستاییەکان و دووجای دووری',
            latex: `F_g = (6.673 \\times 10^{-11}) \\frac{(${fmtNum(m1)})(${fmtNum(m2)})}{(${fmtNum(r)})^2}`,
          },
          {
            title: 'هەنگاوی ٢: ئەنجامی کۆتایی هێزی ڕاکێشانی نێوان هەردوو تەن',
            latex: `F_g = ${fmtNum(fg)}\\;\\text{N}`,
          },
          {
            title: 'هەنگاوی ٣: تاودانی کێشکردنی تەنی یەکەم لە دووری r',
            latex: `g = \\frac{G m_1}{r^2} = ${fmtNum(gField)}\\;\\text{m/s}^2`,
          },
        ],
      };
    },
  },

  // ================= CHAPTER 2 (3 Equations) =================
  {
    id: 'ch2-torque',
    chapterId: 2,
    title: 'زەبری هێز (Torque)',
    shortTag: 'τ = F d sinθ',
    masterLatex: '\\tau = F \\cdot d \\cdot \\sin\\theta = F \\cdot d_{\\perp}',
    inputs: [
      { key: 'F', label: 'بڕی هێز', symbolLatex: 'F', unit: 'N', defaultValue: 60, step: 5 },
      { key: 'd', label: 'دووری لە تەوەرەوە', symbolLatex: 'd', unit: 'm', defaultValue: 0.4, step: 0.05 },
      { key: 'theta', label: 'گۆشەی نێوان هێز و باسک', symbolLatex: '\\theta', unit: 'deg', defaultValue: 60, step: 5 },
    ],
    equivalentUnitsLatex: ['\\text{N}\\cdot\\text{m}', '\\frac{\\text{kg}\\cdot\\text{m}^2}{\\text{s}^2}', '\\text{kg}\\cdot\\text{m}^2\\cdot\\text{Hz}^2'],
    trapWarning:
      'تەڵەی کلاسیکی وزاری: یەکەی زەبر (N·m) هەرگیز ناکرێت بە جووڵ (J) چونکە زەبر بڕێکی ئاڕاستەدارە نەک وزە! هەروەها ئەگەر هێز بە تەوەری خولانەوەدا تێپەڕێت (θ=0° یان 180°) ئەوا τ = 0.',
    compute: (v) => {
      const F = v.F ?? 0;
      const d = v.d ?? 0;
      const thetaDeg = v.theta ?? 0;
      const rad = (thetaDeg * Math.PI) / 180;
      const sinT = Math.abs(Math.sin(rad)) < 1e-12 ? 0 : Math.sin(rad);
      const leverArm = d * sinT;
      const tau = F * leverArm;
      return {
        primaryLabel: 'زەبری هێز (τ)',
        primaryValue: fmtPlain(tau, 3),
        primaryUnit: 'N·m',
        secondary: [
          { label: 'باسکی زەبر (d⊥ = d sinθ)', value: fmtPlain(leverArm, 3), unit: 'm' },
          { label: 'بەهای sin(θ)', value: fmtPlain(sinT, 4), unit: '' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی باسکی زەبر (دووری ستوونی)',
            latex: `d_{\\perp} = d\\sin\\theta = (${fmtNum(d)})\\sin(${fmtNum(thetaDeg)}^\\circ) = ${fmtNum(leverArm)}\\;\\text{m}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی زەبری هێزەکە',
            latex: `\\tau = (${fmtNum(F)})(${fmtNum(d)})\\sin(${fmtNum(thetaDeg)}^\\circ) = ${fmtNum(tau)}\\;\\text{N}\\cdot\\text{m}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch2-rolling',
    chapterId: 2,
    title: 'خێرایی خلۆربوونەوە لەسەر ڕووی لێژ',
    shortTag: 'v (Rolling)',
    masterLatex: 'mgh = \\frac{1}{2}mv^2 + \\frac{1}{2}I\\omega^2 \\; \\Rightarrow \\; v = \\sqrt{\\frac{2gh}{1 + c}}',
    selects: [
      {
        key: 'shape',
        label: 'شێوەی تەنە ڕەقەکە (هاوکۆلکەی زەبری بارنەگۆڕی c)',
        defaultValue: 'solid_sphere',
        options: [
          { value: 'solid_sphere', label: 'گۆی پتەو — I = 2/5 MR² (c = 0.40 — خێراترین!)' },
          { value: 'solid_disk', label: 'پەپکە / لوولەکی پتەو — I = 1/2 MR² (c = 0.50)' },
          { value: 'hollow_sphere', label: 'گۆی ناوبۆش — I = 2/3 MR² (c = 0.667)' },
          { value: 'hoop', label: 'ئەڵقە / لوولەکی ناوبۆش — I = MR² (c = 1.00 — خاوترین!)' },
        ],
      },
    ],
    inputs: [
      { key: 'h', label: 'بەرزی ڕووی لێژ', symbolLatex: 'h', unit: 'm', defaultValue: 5, step: 0.5, min: 0 },
      { key: 'm', label: 'بارستایی (بۆ وزەکان)', symbolLatex: 'm', unit: 'kg', defaultValue: 2, step: 0.5, min: 0.1 },
      { key: 'g', label: 'تاودانی کێشکردن', symbolLatex: 'g', unit: 'm/s²', defaultValue: 9.81, step: 0.1, min: 0.1 },
    ],
    equivalentUnitsLatex: ['\\text{m/s}', '\\text{J} = \\text{kg}\\cdot\\text{m}^2/\\text{s}^2'],
    trapWarning:
      'پرسیاری دڵخوازی وزاری: خێرایی کۆتایی خلۆربوونەوە (v) تەنها پشت بە شێوەی تەنەکە (c) و بەرزی (h) دەبەستێت — هەرگیز پشت بە بارستایی (m) یان نیوەتیرە (R) نابەستێت! گۆی پتەو هەمیشە یەکەم دەگات و ئەڵقە دواهەمین.',
    compute: (v, s) => {
      const h = v.h ?? 0;
      const m = v.m ?? 1;
      const g = v.g ?? 9.81;
      if (h < 0 || g <= 0 || m <= 0) {
        return { error: 'تکایە بەرزی و بارستایی و g بە پۆزەتیڤ بنووسە.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const shapeMap: Record<string, { c: number; frac: string; name: string }> = {
        solid_sphere: { c: 2 / 5, frac: '\\frac{2}{5}', name: 'گۆی پتەو' },
        solid_disk: { c: 0.5, frac: '\\frac{1}{2}', name: 'پەپکەی پتەو' },
        hollow_sphere: { c: 2 / 3, frac: '\\frac{2}{3}', name: 'گۆی ناوبۆش' },
        hoop: { c: 1, frac: '1', name: 'ئەڵقە' },
      };
      const info = shapeMap[s.shape] || shapeMap.solid_sphere;
      const speed = Math.sqrt((2 * g * h) / (1 + info.c));
      const pe = m * g * h;
      const keT = 0.5 * m * speed * speed;
      const keR = info.c * keT;
      const rotPct = (info.c / (1 + info.c)) * 100;
      return {
        primaryLabel: `خێرایی گەیشتن بە بنکە — ${info.name}`,
        primaryValue: fmtPlain(speed, 3),
        primaryUnit: 'm/s',
        secondary: [
          { label: 'وزەی جووڵەی گواستنەوە (KE_t)', value: fmtPlain(keT, 2), unit: 'J' },
          { label: 'وزەی جووڵەی خولانەوە (KE_rot)', value: fmtPlain(keR, 2), unit: 'J' },
          { label: 'ڕێژەی وزەی خولانەوە', value: fmtPlain(rotPct, 1), unit: '%' },
        ],
        steps: [
          {
            title: `هەنگاوی ١: دیاریکردنی هاوکۆلکەی زەبری بارنەگۆڕی بۆ ${info.name}`,
            latex: `I = ${info.frac} m R^2 \\quad \\Rightarrow \\quad c = ${fmtNum(info.c, 3)}`,
          },
          {
            title: 'هەنگاوی ٢: جێگرکردن لە یاسای پاراستنی وزەی میکانیکی (بارستایی m هەڵدەوشێتەوە!)',
            latex: `v = \\sqrt{\\frac{2(${fmtNum(g)})(${fmtNum(h)})}{1 + ${fmtNum(info.c, 3)}}} = \\sqrt{\\frac{${fmtNum(2 * g * h)}}{${fmtNum(1 + info.c, 3)}}} = ${fmtNum(speed)}\\;\\text{m/s}`,
          },
          {
            title: 'هەنگاوی ٣: دابەشبوونی وزەی گشتی میکانیکی',
            latex: `PE_i = ${fmtNum(pe)}\\;\\text{J} = KE_t (${fmtNum(keT)}\\;\\text{J}) + KE_{\\text{rot}} (${fmtNum(keR)}\\;\\text{J})`,
          },
        ],
      };
    },
  },
  {
    id: 'ch2-rot-ke-L',
    chapterId: 2,
    title: 'وزەی جووڵەی خولانەوە و گۆشەتەوژم',
    shortTag: 'L, KE_rot',
    masterLatex: 'L = I\\omega \\; , \\quad KE_{\\text{rot}} = \\frac{1}{2} I \\omega^2 = \\frac{L^2}{2I}',
    inputs: [
      { key: 'I', label: 'زەبری بارنەگۆڕی', symbolLatex: 'I', unit: 'kg·m²', defaultValue: 0.8, step: 0.1, min: 0.001 },
      { key: 'w', label: 'گۆشەخێرایی', symbolLatex: '\\omega', unit: 'rad/s', defaultValue: 10, step: 1 },
    ],
    equivalentUnitsLatex: ['L: \\text{J}\\cdot\\text{s} = \\frac{\\text{kg}\\cdot\\text{m}^2}{\\text{s}}', 'KE: \\text{J} = \\text{N}\\cdot\\text{m}'],
    trapWarning:
      'ئاگاداربە: کاتێک سەماکەرێک دەستەکانی کۆدەکاتەوە، زەبری بارنەگۆڕی (I) کەم دەکات و گۆشەتەوژم (L) بە نەگۆڕی دەمێنێتەوە، بۆیە ω زیاد دەکات و وزەی جووڵەی خولانەوەش (KE_rot = L²/2I) زیاد دەکات!',
    compute: (v) => {
      const I = v.I ?? 0;
      const w = v.w ?? 0;
      if (I <= 0) {
        return { error: 'زەبری بارنەگۆڕی (I) دەبێت پۆزەتیڤ بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const L = I * w;
      const ke = 0.5 * I * w * w;
      return {
        primaryLabel: 'وزەی جووڵەی خولانەوە (KE_rot)',
        primaryValue: fmtPlain(ke, 3),
        primaryUnit: 'J',
        secondary: [
          { label: 'گۆشەتەوژم (L)', value: fmtPlain(L, 3), unit: 'kg·m²/s' },
          { label: 'پشکنین بە L² / 2I', value: fmtPlain((L * L) / (2 * I), 3), unit: 'J' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی گۆشەتەوژم (L)',
            latex: `L = I\\omega = (${fmtNum(I)})(${fmtNum(w)}) = ${fmtNum(L)}\\;\\text{kg}\\cdot\\text{m}^2/\\text{s}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی وزەی جووڵەی خولانەوە',
            latex: `KE_{\\text{rot}} = \\frac{1}{2}(${fmtNum(I)})(${fmtNum(w)})^2 = ${fmtNum(ke)}\\;\\text{J}`,
          },
        ],
      };
    },
  },

  // ================= CHAPTER 3 (3 Equations) =================
  {
    id: 'ch3-pendulum',
    chapterId: 3,
    title: 'بەندۆڵی سادە (کاتی لەرە و لەرەلەر)',
    shortTag: 'T, f',
    masterLatex: 'T = 2\\pi \\sqrt{\\frac{L}{g}} \\; , \\quad f = \\frac{1}{T}',
    inputs: [
      { key: 'L', label: 'درێژی پەتی بەندۆڵ', symbolLatex: 'L', unit: 'm', defaultValue: 1.0, step: 0.1, min: 0.001 },
      { key: 'g', label: 'تاودانی کێشکردن', symbolLatex: 'g', unit: 'm/s²', defaultValue: 9.81, step: 0.1, min: 0.1 },
    ],
    presets: [
      { label: 'سەر زەوی (g=9.81)', values: { L: 1.0, g: 9.81 } },
      { label: 'سەر مانگ (g=1.62)', values: { L: 1.0, g: 1.62 } },
    ],
    equivalentUnitsLatex: ['T: \\text{s} = \\text{Hz}^{-1}', 'f: \\text{Hz} = \\text{s}^{-1}'],
    trapWarning:
      'بەناوبانگترین تەڵەی بەشی ٣: کاتی لەرەی بەندۆڵی سادە (T) بە هیچ شێوەیەک پشت بە بارستایی تۆپەکە (m) یان فراوانی لەرە (بۆ گۆشەی بچووک < 15°) نابەستێت! تەنها L و g کاری تێدەکەن.',
    compute: (v) => {
      const L = v.L ?? 0;
      const g = v.g ?? 0;
      if (L <= 0 || g <= 0) {
        return { error: 'دەبێت درێژی L و تاودانی g لە سفر گەورەتر بن.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const T = 2 * Math.PI * Math.sqrt(L / g);
      const f = 1 / T;
      return {
        primaryLabel: 'کاتی لەرە (T)',
        primaryValue: fmtPlain(T, 3),
        primaryUnit: 's',
        secondary: [
          { label: 'لەرەلەر (f)', value: fmtPlain(f, 3), unit: 'Hz' },
          { label: 'گۆشەلەرەلەر (ω = √(g/L))', value: fmtPlain(Math.sqrt(g / L), 3), unit: 'rad/s' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: جێگرکردنی درێژی L و تاودانی g لە یاسای بەندۆڵ',
            latex: `T = 2\\pi \\sqrt{\\frac{${fmtNum(L)}}{${fmtNum(g)}}} = 2\\pi \\sqrt{${fmtNum(L / g, 4)}} = ${fmtNum(T)}\\;\\text{s}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی لەرەلەر (f)',
            latex: `f = \\frac{1}{T} = \\frac{1}{${fmtNum(T)}} = ${fmtNum(f)}\\;\\text{Hz}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch3-spring',
    chapterId: 3,
    title: 'لەرەلەرکەری سپرینگ و بارستایی',
    shortTag: 'T, f, k',
    masterLatex: 'T = 2\\pi \\sqrt{\\frac{m}{k}} \\; \\Longleftrightarrow \\; k = \\frac{4\\pi^2 m}{T^2}',
    selects: [
      {
        key: 'mode',
        label: 'دەتەوێت کام بڕە بدۆزیتەوە؟',
        defaultValue: 'find_T',
        options: [
          { value: 'find_T', label: 'دۆزینەوەی کاتی لەرە (T) و لەرەلەر (f)' },
          { value: 'find_k', label: 'دۆزینەوەی نەگۆڕی سپرینگ (k) لە ڕێگەی m و T' },
        ],
      },
    ],
    inputs: [
      { key: 'm', label: 'بارستایی هەڵواسراو', symbolLatex: 'm', unit: 'kg', defaultValue: 0.5, step: 0.1, min: 0.001 },
      { key: 'k', label: 'نەگۆڕی سپرینگ', symbolLatex: 'k', unit: 'N/m', defaultValue: 20, step: 2, min: 0.001, visibleWhen: (s) => s.mode !== 'find_k' },
      { key: 'T_in', label: 'کاتی لەرە', symbolLatex: 'T', unit: 's', defaultValue: 1.0, step: 0.1, min: 0.001, visibleWhen: (s) => s.mode === 'find_k' },
    ],
    equivalentUnitsLatex: ['k: \\frac{\\text{N}}{\\text{m}}', '\\frac{\\text{J}}{\\text{m}^2}', '\\frac{\\text{kg}}{\\text{s}^2}', '\\text{kg}\\cdot\\text{Hz}^2'],
    trapWarning:
      'ئاگاداربە: کاتی لەرەی سپرینگ پشت بە تاودانی کێشکردن (g) نابەستێت! واتە هەمان سپرینگ لەسەر زەوی و لەسەر مانگ هەمان کاتی لەرە (T)ی هەیە.',
    compute: (v, s) => {
      const m = v.m ?? 0;
      if (m <= 0) {
        return { error: 'بارستایی (m) دەبێت پۆزەتیڤ بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      if (s.mode === 'find_k') {
        const T = v.T_in ?? 0;
        if (T <= 0) {
          return { error: 'کاتی لەرە (T) دەبێت پۆزەتیڤ بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
        }
        const k = (4 * Math.PI * Math.PI * m) / (T * T);
        const f = 1 / T;
        return {
          primaryLabel: 'نەگۆڕی سپرینگ (k)',
          primaryValue: fmtPlain(k, 3),
          primaryUnit: 'N/m',
          secondary: [
            { label: 'لەرەلەر (f)', value: fmtPlain(f, 3), unit: 'Hz' },
            { label: 'تێبینی', value: 'بەبێ کاریگەری g', unit: '' },
          ],
          steps: [
            {
              title: 'هەنگاوی ١: دووجاکردنی یاسای کاتی لەرە بۆ دەرهێنانی k',
              latex: `T^2 = 4\\pi^2 \\frac{m}{k} \\; \\Rightarrow \\; k = \\frac{4\\pi^2 m}{T^2}`,
            },
            {
              title: 'هەنگاوی ٢: جێگرکردنی ژمارەکان',
              latex: `k = \\frac{4\\pi^2 (${fmtNum(m)})}{(${fmtNum(T)})^2} = ${fmtNum(k)}\\;\\text{N/m}`,
            },
          ],
        };
      }
      const k = v.k ?? 0;
      if (k <= 0) {
        return { error: 'نەگۆڕی سپرینگ (k) دەبێت پۆزەتیڤ بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const T = 2 * Math.PI * Math.sqrt(m / k);
      const f = 1 / T;
      return {
        primaryLabel: 'کاتی لەرە (T)',
        primaryValue: fmtPlain(T, 3),
        primaryUnit: 's',
        secondary: [
          { label: 'لەرەلەر (f)', value: fmtPlain(f, 3), unit: 'Hz' },
          { label: 'گۆشەلەرەلەر (ω = √(k/m))', value: fmtPlain(Math.sqrt(k / m), 3), unit: 'rad/s' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: جێگرکردنی m و k لە یاسای لەرەلەرکەری سپرینگ',
            latex: `T = 2\\pi \\sqrt{\\frac{${fmtNum(m)}}{${fmtNum(k)}}} = ${fmtNum(T)}\\;\\text{s}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی لەرەلەر (f)',
            latex: `f = \\frac{1}{T} = \\frac{1}{${fmtNum(T)}} = ${fmtNum(f)}\\;\\text{Hz}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch3-waves',
    chapterId: 3,
    title: 'خێرایی شەپۆل و شەپۆلی وەستاو لەسەر ژێ',
    shortTag: 'v, λn, fn',
    masterLatex: '\\lambda_n = \\frac{2L}{n} \\; , \\quad v = f \\lambda \\; , \\quad f_n = n \\frac{v}{2L}',
    inputs: [
      { key: 'L', label: 'درێژی ژێیەکە', symbolLatex: 'L', unit: 'm', defaultValue: 1.5, step: 0.1, min: 0.01 },
      { key: 'v', label: 'خێرایی شەپۆل لە ژێدا', symbolLatex: 'v', unit: 'm/s', defaultValue: 120, step: 10, min: 0.1 },
      { key: 'n', label: 'ژمارەی هارمۆنی (ئەڵقەکان)', symbolLatex: 'n', unit: 'integer', defaultValue: 3, step: 1, min: 1 },
    ],
    equivalentUnitsLatex: ['\\lambda: \\text{m}', 'v: \\text{m/s}', 'f: \\text{Hz} = \\text{s}^{-1}'],
    trapWarning:
      'ئاگاداربە: دووری نێوان دوو گرێی یەکبەدوای یەک یەکسانە بە نیوەی درێژەشەپۆل (λ/2)، نەک یەک درێژەشەپۆلی تەواو! هەروەها لە هارمۆنی n دا ژمارەی سکەکان = n و ژمارەی گرێکان = n + 1.',
    compute: (v) => {
      const L = v.L ?? 0;
      const speed = v.v ?? 0;
      const n = Math.round(v.n ?? 1);
      if (L <= 0 || speed <= 0 || n < 1) {
        return { error: 'دەبێت L > 0، v > 0، و n ژمارەیەکی تەواوی پۆزەتیڤ بێت (1, 2, 3...).', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const lambda = (2 * L) / n;
      const fn = speed / lambda;
      const f1 = speed / (2 * L);
      return {
        primaryLabel: `لەرەلەری هارمۆنی ${n}ەم (f_${n})`,
        primaryValue: fmtPlain(fn, 2),
        primaryUnit: 'Hz',
        secondary: [
          { label: `درێژەشەپۆل (λ_${n})`, value: fmtPlain(lambda, 3), unit: 'm' },
          { label: 'لەرەلەری بنچینەیی (f₁)', value: fmtPlain(f1, 2), unit: 'Hz' },
          { label: 'گرێکان (N) / سکەکان (A)', value: `${n + 1} گرێ / ${n} سک`, unit: '' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی درێژەشەپۆلی شەپۆلی وەستاو',
            latex: `\\lambda_{${n}} = \\frac{2L}{n} = \\frac{2(${fmtNum(L)})}{${n}} = ${fmtNum(lambda)}\\;\\text{m}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی لەرەلەری هارمۆنی',
            latex: `f_{${n}} = \\frac{v}{\\lambda_{${n}}} = \\frac{${fmtNum(speed)}}{${fmtNum(lambda)}} = ${fmtNum(fn)}\\;\\text{Hz}`,
          },
          {
            title: 'هەنگاوی ٣: پەیوەندی بە لەرەلەری بنچینەییەوە',
            latex: `f_1 = \\frac{v}{2L} = ${fmtNum(f1)}\\;\\text{Hz} \\; \\Rightarrow \\; f_{${n}} = ${n} \\times f_1 = ${fmtNum(fn)}\\;\\text{Hz}`,
          },
        ],
      };
    },
  },

  // ================= CHAPTER 4 (3 Equations) =================
  {
    id: 'ch4-doppler',
    chapterId: 4,
    title: 'دیاردەی دۆپلەر (لەرەلەری بیستراو)',
    shortTag: "f' (Doppler)",
    masterLatex: "f' = f_s \\left( \\frac{v \\pm v_o}{v \\mp v_s} \\right)",
    selects: [
      {
        key: 'obsDir',
        label: 'ئاراستەی جووڵەی گوێگر (Observer)',
        defaultValue: 'toward',
        options: [
          { value: 'toward', label: 'نزیک دەبێتەوە لە سەرچاوە (+v_o لە سەرەوە)' },
          { value: 'away', label: 'دوور دەکەوێتەوە لە سەرچاوە (−v_o لە سەرەوە)' },
        ],
      },
      {
        key: 'srcDir',
        label: 'ئاراستەی جووڵەی سەرچاوە (Source)',
        defaultValue: 'toward',
        options: [
          { value: 'toward', label: 'نزیک دەبێتەوە لە گوێگر (−v_s لە خوارەوە)' },
          { value: 'away', label: 'دوور دەکەوێتەوە لە گوێگر (+v_s لە خوارەوە)' },
        ],
      },
    ],
    inputs: [
      { key: 'fs', label: 'لەرەلەری سەرچاوە', symbolLatex: 'f_s', unit: 'Hz', defaultValue: 500, step: 20, min: 1 },
      { key: 'v', label: 'خێرایی دەنگ لە هەوادا', symbolLatex: 'v', unit: 'm/s', defaultValue: 343, step: 1, min: 10 },
      { key: 'vs', label: 'خێرایی سەرچاوە', symbolLatex: 'v_s', unit: 'm/s', defaultValue: 25, step: 5, min: 0 },
      { key: 'vo', label: 'خێرایی گوێگر', symbolLatex: 'v_o', unit: 'm/s', defaultValue: 10, step: 5, min: 0 },
    ],
    equivalentUnitsLatex: ['\\text{Hz}', '\\text{s}^{-1}', '\\text{cycles/s}'],
    trapWarning:
      'یاسای زێڕینی نیشانەکان لە دۆپلەر: کاتێک نزیکبوونەوە هەیە، لەرەلەری بیستراو زیاد دەکات (بۆیە سەرەوە + و خوارەوە −). کاتێک دوورکەوتنەوە هەیە، لەرەلەر کەم دەکات (سەرەوە − و خوارەوە +).',
    compute: (v, s) => {
      const fs = v.fs ?? 500;
      const vsound = v.v ?? 343;
      const vs = v.vs ?? 0;
      const vo = v.vo ?? 0;
      const obsSign = s.obsDir === 'away' ? -1 : 1;
      const srcSign = s.srcDir === 'away' ? 1 : -1;
      const num = vsound + obsSign * vo;
      const den = vsound + srcSign * vs;
      if (den <= 0) {
        return {
          error: 'خێرایی سەرچاوە (v_s) یەکسانە یان گەورەترە لە خێرایی دەنگ (v) — لێرەدا شەپۆلی شۆک (قووچەکی ماخ) دروست دەبێت!',
          primaryLabel: '',
          primaryValue: '',
          primaryUnit: '',
          secondary: [],
          steps: [],
        };
      }
      if (num < 0) {
        return { error: 'خێرایی دوورکەوتنەوەی گوێگر لە خێرایی دەنگ زیاترە بۆیە دەنگەکە پێی ناگات.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const fPrime = fs * (num / den);
      const shift = fPrime - fs;
      const obsSym = obsSign > 0 ? '+' : '-';
      const srcSym = srcSign > 0 ? '+' : '-';
      return {
        primaryLabel: "لەرەلەری بیستراو (f')",
        primaryValue: fmtPlain(fPrime, 2),
        primaryUnit: 'Hz',
        secondary: [
          { label: 'بڕی گۆڕانی لەرەلەر (Δf)', value: `${shift >= 0 ? '+' : ''}${fmtPlain(shift, 2)}`, unit: 'Hz' },
          { label: 'جۆری تۆن (Pitch)', value: shift > 0.01 ? 'تیژتر دەبیسترێت ↑' : shift < -0.01 ? 'گڕتر دەبیسترێت ↓' : 'بێ گۆڕان', unit: '' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دیاریکردنی نیشانەی گونجاو بۆ سەرەوە و خوارەوە',
            latex: `f' = f_s \\left(\\frac{v ${obsSym} v_o}{v ${srcSym} v_s}\\right)`,
          },
          {
            title: 'هەنگاوی ٢: جێگرکردنی ژمارەکان',
            latex: `f' = ${fmtNum(fs)} \\left(\\frac{${fmtNum(vsound)} ${obsSym} ${fmtNum(vo)}}{${fmtNum(vsound)} ${srcSym} ${fmtNum(vs)}}\\right) = ${fmtNum(fs)} \\left(\\frac{${fmtNum(num)}}{${fmtNum(den)}}\\right)`,
          },
          {
            title: 'هەنگاوی ٣: ئەنجامی لەرەلەری بیستراو',
            latex: `f' = ${fmtNum(fPrime)}\\;\\text{Hz}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch4-intensity',
    chapterId: 4,
    title: 'توندی دەنگ و ئاستی دەنگ بە دیسیبێل',
    shortTag: 'I, β (dB)',
    masterLatex: 'I = \\frac{P}{4\\pi r^2} \\; , \\quad \\beta = 10 \\log_{10}\\!\\left(\\frac{I}{I_0}\\right) \\; , \\quad I_0 = 10^{-12}\\;\\text{W/m}^2',
    inputs: [
      { key: 'P', label: 'توانای سەرچاوەی دەنگ', symbolLatex: 'P', unit: 'W', defaultValue: 0.05, step: 0.01, min: 1e-12 },
      { key: 'r', label: 'دووری لە سەرچاوەوە', symbolLatex: 'r', unit: 'm', defaultValue: 5, step: 1, min: 0.01 },
    ],
    equivalentUnitsLatex: ['I: \\frac{\\text{W}}{\\text{m}^2}', '\\frac{\\text{J}}{\\text{m}^2\\cdot\\text{s}}', '\\frac{\\text{kg}}{\\text{s}^3}', '\\beta: \\text{dB}'],
    trapWarning:
      'پرسیاری دڵنیایی وزاری: هەر کاتێک توندی دەنگ (I) ببێتە ١٠ هێندە، ئاستی دەنگ (β) بە بڕی +10 dB زیاد دەکات! هەروەها ئەگەر دووری (r) دووهێندە بکرێت، توندی دەنگ دەبێتە چارەک (1/4) و ئاستی دەنگ نزیکەی 6 dB کەم دەکات.',
    compute: (v) => {
      const P = v.P ?? 0;
      const r = v.r ?? 0;
      if (P <= 0 || r <= 0) {
        return { error: 'توانا (P) و دووری (r) دەبێت لە سفر گەورەتر بن.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const I = P / (4 * Math.PI * r * r);
      const beta = 10 * Math.log10(I / I_0);
      return {
        primaryLabel: 'ئاستی دەنگ (β)',
        primaryValue: fmtPlain(beta, 2),
        primaryUnit: 'dB',
        secondary: [
          { label: 'توندی دەنگ (I)', value: fmtPlain(I, 3), unit: 'W/m²' },
          { label: 'ڕێژەی I / I₀', value: fmtPlain(I / I_0, 2), unit: '' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی توندی دەنگ لەسەر ڕووی گۆیی بە نیوەتیرەی r',
            latex: `I = \\frac{${fmtNum(P)}}{4\\pi (${fmtNum(r)})^2} = ${fmtNum(I)}\\;\\text{W/m}^2`,
          },
          {
            title: 'هەنگاوی ٢: گۆڕینی توندی دەنگ بۆ دیسیبێل (β)',
            latex: `\\beta = 10 \\log_{10}\\!\\left(\\frac{${fmtNum(I)}}{1.0 \\times 10^{-12}}\\right) = 10 \\log_{10}(${fmtNum(I / I_0, 2)}) = ${fmtNum(beta, 2)}\\;\\text{dB}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch4-pipes',
    chapterId: 4,
    title: 'هارمۆنییەکانی بۆڕی هەوایی کراوە و داخراو',
    shortTag: 'fn, λn (Pipes)',
    masterLatex: '\\text{Open: } f_n = n\\frac{v}{2L}\\; (n=1,2,3...) \\; | \\; \\text{Closed: } f_n = n\\frac{v}{4L}\\; (n=1,3,5...)',
    selects: [
      {
        key: 'pipeType',
        label: 'جۆری بۆڕییە هەواییەکە',
        defaultValue: 'open',
        options: [
          { value: 'open', label: 'بۆڕی دوولا کراوە (Open Pipe) — هەموو هارمۆنییەکان 1,2,3,4...' },
          { value: 'closed', label: 'بۆڕی یەک لا داخراو (Closed Pipe) — تەنها هارمۆنی تاکەکان 1,3,5,7...' },
        ],
      },
    ],
    inputs: [
      { key: 'L', label: 'درێژی بۆڕی', symbolLatex: 'L', unit: 'm', defaultValue: 0.85, step: 0.05, min: 0.01 },
      { key: 'v', label: 'خێرایی دەنگ', symbolLatex: 'v', unit: 'm/s', defaultValue: 340, step: 1, min: 10 },
      { key: 'n', label: 'ژمارەی هارمۆنی', symbolLatex: 'n', unit: 'integer', defaultValue: 3, step: 1, min: 1 },
    ],
    equivalentUnitsLatex: ['f_n: \\text{Hz} = \\text{s}^{-1}', '\\lambda_n: \\text{m}'],
    trapWarning:
      'گرنگترین تەڵەی بەشی ٤: لە بۆڕی یەک لا داخراودا هارمۆنی جووت (n=2, 4, 6...) هەرگیز دروست نابێت! سەری داخراو هەمیشە گرێی لادانە و سەری کراوە سکە. هەروەها f₁ ی بۆڕی دوولا کراوە دووهێندەی f₁ ی بۆڕی داخراوە بۆ هەمان L.',
    compute: (v, s) => {
      const L = v.L ?? 0;
      const speed = v.v ?? 340;
      const n = Math.round(v.n ?? 1);
      const isClosed = s.pipeType === 'closed';
      if (L <= 0 || speed <= 0 || n < 1) {
        return { error: 'دەبێت L > 0، v > 0 و n >= 1 بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      if (isClosed && n % 2 === 0) {
        const f1c = speed / (4 * L);
        return {
          error: `هارمۆنی جووت (n = ${n}) لە بۆڕی یەک لا داخراودا بوونی نییە! تەنها هارمۆنی تاکەکان (1, 3, 5, 7...) ڕێگەپێدراون (لێرەدا f₁ = ${fmtPlain(f1c, 2)} Hz و f₃ = ${fmtPlain(3 * f1c, 2)} Hz).`,
          primaryLabel: '',
          primaryValue: '',
          primaryUnit: '',
          secondary: [],
          steps: [],
        };
      }
      const mult = isClosed ? 4 : 2;
      const lambda = (mult * L) / n;
      const fn = (n * speed) / (mult * L);
      const f1 = speed / (mult * L);
      return {
        primaryLabel: `لەرەلەری هارمۆنی ${n}ەم (f_${n})`,
        primaryValue: fmtPlain(fn, 2),
        primaryUnit: 'Hz',
        secondary: [
          { label: `درێژەشەپۆل (λ_${n})`, value: fmtPlain(lambda, 3), unit: 'm' },
          { label: 'لەرەلەری بنچینەیی (f₁)', value: fmtPlain(f1, 2), unit: 'Hz' },
          { label: 'جۆری بۆڕی', value: isClosed ? 'یەک لا داخراو (4L)' : 'دوولا کراوە (2L)', unit: '' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی درێژەشەپۆل بەپێی جۆری بۆڕییەکە',
            latex: `\\lambda_{${n}} = \\frac{${mult}L}{n} = \\frac{${mult}(${fmtNum(L)})}{${n}} = ${fmtNum(lambda)}\\;\\text{m}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی لەرەلەری هارمۆنی',
            latex: `f_{${n}} = ${n} \\frac{v}{${mult}L} = ${n} \\cdot \\frac{${fmtNum(speed)}}{${mult}(${fmtNum(L)})} = ${fmtNum(fn)}\\;\\text{Hz}`,
          },
        ],
      };
    },
  },

  // ================= CHAPTER 5 (2 Equations) =================
  {
    id: 'ch5-field',
    chapterId: 5,
    title: 'بواری موگناتیسی کۆیلی لوولپێچ و ئەڵقەی بازنەیی',
    shortTag: 'B (Solenoid/Loop)',
    masterLatex: 'B_{\\text{sol}} = \\mu_0 \\frac{N}{\\ell} I \\; | \\; B_{\\text{loop}} = \\mu_0 \\frac{NI}{2r} \\; | \\; B_{\\text{wire}} = \\frac{\\mu_0 I}{2\\pi d}',
    selects: [
      {
        key: 'geo',
        label: 'شێوەی گەیەنەرەکە هەڵبژێرە',
        defaultValue: 'solenoid',
        options: [
          { value: 'solenoid', label: 'کۆیلی لوولپێچ (Solenoid): B = μ₀ (N/ℓ) I' },
          { value: 'loop', label: 'کۆیلی بازنەیی (Circular Loop): B = μ₀ NI / (2r)' },
          { value: 'wire', label: 'تەلی ڕاستی درێژ (Straight Wire): B = μ₀ I / (2πd)' },
        ],
      },
    ],
    inputs: [
      { key: 'I', label: 'تەزووی کارەبایی', symbolLatex: 'I', unit: 'A', defaultValue: 5, step: 0.5, min: 0 },
      { key: 'N', label: 'ژمارەی پێچەکان', symbolLatex: 'N', unit: 'turns', defaultValue: 400, step: 50, min: 1, visibleWhen: (s) => s.geo !== 'wire' },
      { key: 'dim', label: 'درێژی ℓ یان نیوەتیرە r یان دووری d', symbolLatex: '\\ell / r / d', unit: 'm', defaultValue: 0.2, step: 0.02, min: 0.001 },
    ],
    equivalentUnitsLatex: ['\\text{T}', '\\frac{\\text{Wb}}{\\text{m}^2}', '\\frac{\\text{N}}{\\text{A}\\cdot\\text{m}}', '\\frac{\\text{V}\\cdot\\text{s}}{\\text{m}^2}', '\\frac{\\text{kg}}{\\text{A}\\cdot\\text{s}^2}'],
    trapWarning:
      'تەڵەی زۆر باوی وزاری: لە کۆیلی لوولپێچدا بوارەکە پشت بە نیوەتیرەی لوولپێچەکە نابەستێت بەڵکو بە ژمارەی پێچ لە یەکەی درێژیدا (n = N/ℓ)! هەروەها دڵنیابە لە گۆڕینی cm بۆ m (÷ 100).',
    compute: (v, s) => {
      const I = v.I ?? 0;
      const N = v.N ?? 1;
      const dim = v.dim ?? 0;
      if (dim <= 0 || I < 0 || N <= 0) {
        return { error: 'دەبێت ڕەهەند (ℓ/r/d) > 0، N > 0 و تەزوو پۆزەتیڤ بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      let B = 0;
      let step1 = '';
      if (s.geo === 'loop') {
        B = (MU_0 * N * I) / (2 * dim);
        step1 = `B = \\frac{\\mu_0 N I}{2r} = \\frac{(4\\pi \\times 10^{-7})(${fmtNum(N)})(${fmtNum(I)})}{2(${fmtNum(dim)})} = ${fmtNum(B)}\\;\\text{T}`;
      } else if (s.geo === 'wire') {
        B = (MU_0 * I) / (2 * Math.PI * dim);
        step1 = `B = \\frac{\\mu_0 I}{2\\pi d} = \\frac{(4\\pi \\times 10^{-7})(${fmtNum(I)})}{2\\pi (${fmtNum(dim)})} = \\frac{2 \\times 10^{-7} \\cdot ${fmtNum(I)}}{${fmtNum(dim)}} = ${fmtNum(B)}\\;\\text{T}`;
      } else {
        B = MU_0 * (N / dim) * I;
        step1 = `B = \\mu_0 \\frac{N}{\\ell} I = (4\\pi \\times 10^{-7}) \\frac{${fmtNum(N)}}{${fmtNum(dim)}} (${fmtNum(I)}) = ${fmtNum(B)}\\;\\text{T}`;
      }
      return {
        primaryLabel: 'توندی بواری موگناتیسی (B)',
        primaryValue: fmtPlain(B, 3),
        primaryUnit: 'T',
        secondary: [
          { label: 'بە ملی تێسلا (mT)', value: fmtPlain(B * 1e3, 3), unit: 'mT' },
          { label: 'بە مایکرۆ تێسلا (μT)', value: fmtPlain(B * 1e6, 2), unit: 'μT' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: جێگرکردنی μ₀ = 4π × 10⁻⁷ و بەهاکان لە یاساکەدا',
            latex: step1,
          },
          {
            title: 'هەنگاوی ٢: گۆڕین بۆ یەکەی ملی تێسلا (mT)',
            latex: `B = ${fmtNum(B * 1e3, 3)}\\;\\text{mT}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch5-lorentz',
    chapterId: 5,
    title: 'هێزی لۆرێنتز و نیوەتیرەی خولانەوەی بارگە',
    shortTag: 'Fm, r (Lorentz)',
    masterLatex: 'F_m = |q| v B \\sin\\theta \\; , \\quad r = \\frac{m v \\sin\\theta}{|q| B}',
    inputs: [
      { key: 'q19', label: 'بارگە (بە ×10⁻¹⁹ C)', symbolLatex: '|q| \\times 10^{-19}', unit: '×10⁻¹⁹ C', defaultValue: 1.6, step: 0.1, min: 0.01 },
      { key: 'm27', label: 'بارستایی (بە ×10⁻²⁷ kg)', symbolLatex: 'm \\times 10^{-27}', unit: '×10⁻²⁷ kg', defaultValue: 1.67, step: 0.1, min: 0.0001 },
      { key: 'v6', label: 'خێرایی (بە ×10⁶ m/s)', symbolLatex: 'v \\times 10^{6}', unit: '×10⁶ m/s', defaultValue: 2.0, step: 0.5, min: 0 },
      { key: 'B', label: 'توندی بواری موگناتیسی', symbolLatex: 'B', unit: 'T', defaultValue: 0.5, step: 0.1, min: 0.001 },
      { key: 'theta', label: 'گۆشەی نێوان v و B', symbolLatex: '\\theta', unit: 'deg', defaultValue: 90, step: 5 },
    ],
    presets: [
      { label: 'پرۆتۆن (p⁺)', values: { q19: 1.6, m27: 1.67, v6: 2.0, B: 0.5, theta: 90 } },
      { label: 'ئەلیکترۆن (e⁻)', values: { q19: 1.6, m27: 0.000911, v6: 5.0, B: 0.02, theta: 90 } },
      { label: 'تەنۆلکەی ئەلفا (α²⁺)', values: { q19: 3.2, m27: 6.64, v6: 1.5, B: 0.4, theta: 90 } },
    ],
    equivalentUnitsLatex: ['F_m: \\text{N} = \\text{C}\\cdot\\frac{\\text{m}}{\\text{s}}\\cdot\\text{T}', 'r: \\text{m}'],
    trapWarning:
      'ئاگاداری گرنگ: هێزی موگناتیسی هەمیشە ستوونە لەسەر خێرایی (v)، بۆیە ئیش ناکات (W = 0) و خێرایی و وزەی جووڵە ناگۆڕێت — تەنها ئاراستەکەی دەگۆڕێت! هەروەها بۆ بارگەی نێگەتیڤ (ئەلیکترۆن) ئاراستەی یاسای دەستی ڕاست پێچەوانە دەکرێتەوە.',
    compute: (v) => {
      const q = (v.q19 ?? 1.6) * 1e-19;
      const m = (v.m27 ?? 1.67) * 1e-27;
      const speed = (v.v6 ?? 2) * 1e6;
      const B = v.B ?? 0.5;
      const th = v.theta ?? 90;
      if (q <= 0 || m <= 0 || B <= 0 || speed < 0) {
        return { error: 'بارگە، بارستایی و بواری B دەبێت پۆزەتیڤ بن.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const sinT = Math.abs(Math.sin((th * Math.PI) / 180)) < 1e-12 ? 0 : Math.abs(Math.sin((th * Math.PI) / 180));
      const Fm = q * speed * B * sinT;
      const r = (m * speed * sinT) / (q * B);
      const T = (2 * Math.PI * m) / (q * B);
      return {
        primaryLabel: 'هێزی موگناتیسی لۆرێنتز (Fm)',
        primaryValue: fmtPlain(Fm, 3),
        primaryUnit: 'N',
        secondary: [
          { label: 'نیوەتیرەی ڕێڕەو (r)', value: fmtPlain(r, 3), unit: 'm' },
          { label: 'نیوەتیرە بە cm', value: fmtPlain(r * 100, 2), unit: 'cm' },
          { label: 'کاتی خولانەوە (T)', value: fmtPlain(T, 3), unit: 's' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی هێزی لۆرێنتز',
            latex: `F_m = (${fmtNum(q)})(${fmtNum(speed)})(${fmtNum(B)})\\sin(${fmtNum(th)}^\\circ) = ${fmtNum(Fm)}\\;\\text{N}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی نیوەتیرەی خولانەوە لە ناو بواری موگناتیسیدا',
            latex: `r = \\frac{m v \\sin\\theta}{|q| B} = \\frac{(${fmtNum(m)})(${fmtNum(speed)})(${fmtNum(sinT, 3)})}{(${fmtNum(q)})(${fmtNum(B)})} = ${fmtNum(r)}\\;\\text{m}`,
          },
          {
            title: 'هەنگاوی ٣: کاتی یەک خولی تەواو (پشت بە خێرایی v نابەستێت!)',
            latex: `T = \\frac{2\\pi m}{|q| B} = ${fmtNum(T)}\\;\\text{s}`,
          },
        ],
      };
    },
  },

  // ================= CHAPTER 6 (3 Equations) =================
  {
    id: 'ch6-faraday',
    chapterId: 6,
    title: 'یاسای فارادای و هێزی پاڵنەری شیشی جووڵاو',
    shortTag: 'ε (Faraday/Rod)',
    masterLatex: '\\varepsilon = -N \\frac{\\Delta (BA\\cos\\theta)}{\\Delta t} \\quad | \\quad \\varepsilon = B \\ell v \\sin\\theta',
    selects: [
      {
        key: 'mode',
        label: 'دۆخی موگنەکاری هەڵبژێرە',
        defaultValue: 'coil',
        options: [
          { value: 'coil', label: 'یاسای فارادای لە کۆیلدا (گۆڕانی بواری B)' },
          { value: 'rod', label: 'شیشی گەیەنەری جووڵاو لە ناو بواردا (Motional EMF)' },
        ],
      },
    ],
    inputs: [
      { key: 'N', label: 'ژمارەی پێچەکان', symbolLatex: 'N', unit: 'turns', defaultValue: 200, step: 20, min: 1, visibleWhen: (s) => s.mode !== 'rod' },
      { key: 'Bi', label: 'بواری سەرەتا B₁ (یان B بۆ شیش)', symbolLatex: 'B', unit: 'T', defaultValue: 0.2, step: 0.1 },
      { key: 'Bf', label: 'بواری کۆتایی B₂', symbolLatex: 'B_f', unit: 'T', defaultValue: 0.8, step: 0.1, visibleWhen: (s) => s.mode !== 'rod' },
      { key: 'A_or_L', label: 'ڕووبەر A (m²) یان درێژی ℓ (m)', symbolLatex: 'A / \\ell', unit: 'm² / m', defaultValue: 0.05, step: 0.01, min: 0.0001 },
      { key: 'dt_or_v', label: 'کات Δt (s) یان خێرایی v (m/s)', symbolLatex: '\\Delta t / v', unit: 's / m/s', defaultValue: 0.1, step: 0.05, min: 0.001 },
      { key: 'theta', label: 'گۆشەی θ (کۆیل: لەگەڵ ئەستوون | شیش: v و B)', symbolLatex: '\\theta', unit: 'deg', defaultValue: 0, step: 15 },
    ],
    presets: [
      { label: 'کۆیلی فارادای (θ=0°)', values: { N: 200, Bi: 0.2, Bf: 0.8, A_or_L: 0.05, dt_or_v: 0.1, theta: 0 }, selects: { mode: 'coil' } },
      { label: 'شیشی جووڵاو (θ=90°)', values: { N: 1, Bi: 0.6, Bf: 0.6, A_or_L: 0.5, dt_or_v: 8, theta: 90 }, selects: { mode: 'rod' } },
    ],
    equivalentUnitsLatex: ['\\text{V}', '\\frac{\\text{Wb}}{\\text{s}}', '\\frac{\\text{T}\\cdot\\text{m}^2}{\\text{s}}', '\\frac{\\text{J}}{\\text{C}}'],
    trapWarning:
      'گرنگترین تەڵەی وزاری لە فارادای: گۆشەی θ لە یاسای لێشاو (Φ = BA cosθ) گۆشەی نێوان بواری B و ئەستوونی سەر ڕووی کۆیلەکەیە! ئەگەر لە پرسیاردا گۆشە لەگەڵ ڕووی کۆیل درابوو (بۆ نموونە 30°)، دەبێت θ = 90° - 30° = 60° بەکاربهێنیت!',
    compute: (v, s) => {
      const th = v.theta ?? 0;
      const rad = (th * Math.PI) / 180;
      if (s.mode === 'rod') {
        const B = v.Bi ?? 0;
        const len = v.A_or_L ?? 0;
        const vel = v.dt_or_v ?? 0;
        if (len <= 0 || vel < 0) {
          return { error: 'درێژی شیش ℓ و خێرایی v دەبێت پۆزەتیڤ بن.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
        }
        const sinT = Math.abs(Math.sin(rad)) < 1e-12 ? 0 : Math.sin(rad);
        const emf = Math.abs(B * len * vel * sinT);
        return {
          primaryLabel: 'هێزی پاڵنەری موگنەکاری جووڵاو (ε)',
          primaryValue: fmtPlain(emf, 3),
          primaryUnit: 'V',
          secondary: [
            { label: 'بەهای sin(θ)', value: fmtPlain(sinT, 3), unit: '' },
            { label: 'تەزوو ئەگەر R = 4 Ω بێت', value: fmtPlain(emf / 4, 3), unit: 'A' },
          ],
          steps: [
            {
              title: 'هەنگاوی ١: جێگرکردن لە یاسای هێزی پاڵنەری شیشی جووڵاو',
              latex: `\\varepsilon = B \\ell v \\sin\\theta = (${fmtNum(B)})(${fmtNum(len)})(${fmtNum(vel)})\\sin(${fmtNum(th)}^\\circ)`,
            },
            {
              title: 'هەنگاوی ٢: ئەنجامی کۆتایی بە ڤۆڵت',
              latex: `\\varepsilon = ${fmtNum(emf)}\\;\\text{V}`,
            },
          ],
        };
      }
      const N = v.N ?? 1;
      const Bi = v.Bi ?? 0;
      const Bf = v.Bf ?? 0;
      const A = v.A_or_L ?? 0;
      const dt = v.dt_or_v ?? 0;
      if (dt <= 0 || A <= 0 || N <= 0) {
        return { error: 'دەبێت N > 0، ڕووبەر A > 0، و کات Δt > 0 بێت.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const cosT = Math.abs(Math.cos(rad)) < 1e-12 ? 0 : Math.cos(rad);
      const dB = Bf - Bi;
      const dPhi = dB * A * cosT;
      const emf = -N * (dPhi / dt);
      return {
        primaryLabel: 'هێزی پاڵنەری موگنەکاری (ε)',
        primaryValue: fmtPlain(emf, 3),
        primaryUnit: 'V',
        secondary: [
          { label: 'بڕی |ε|', value: fmtPlain(Math.abs(emf), 3), unit: 'V' },
          { label: 'گۆڕانی لێشاو (ΔΦ)', value: fmtPlain(dPhi, 4), unit: 'Wb' },
          { label: 'خێرایی گۆڕانی لێشاو (ΔΦ/Δt)', value: fmtPlain(dPhi / dt, 4), unit: 'Wb/s' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: دۆزینەوەی گۆڕانی لێشاوی موگناتیسی (ΔΦ)',
            latex: `\\Delta\\Phi = (B_f - B_i) A \\cos\\theta = (${fmtNum(Bf)} - ${fmtNum(Bi)})(${fmtNum(A)})\\cos(${fmtNum(th)}^\\circ) = ${fmtNum(dPhi, 4)}\\;\\text{Wb}`,
          },
          {
            title: 'هەنگاوی ٢: جێگرکردن لە یاسای فارادای و یاسای لێنز (−)',
            latex: `\\varepsilon = -N \\frac{\\Delta\\Phi}{\\Delta t} = -(${fmtNum(N)}) \\frac{${fmtNum(dPhi, 4)}}{${fmtNum(dt)}} = ${fmtNum(emf)}\\;\\text{V}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch6-ac-transformer',
    chapterId: 6,
    title: 'بەهای کاریگەری AC و گۆڕەڕی کارەبایی',
    shortTag: 'V_rms & Transformer',
    masterLatex: 'V_{\\text{rms}} = \\frac{V_{\\max}}{\\sqrt{2}} \\; , \\quad \\frac{V_2}{V_1} = \\frac{N_2}{N_1} = \\frac{I_1}{I_2}',
    inputs: [
      { key: 'Vmax', label: 'ئەوپەڕی ڤۆڵتییەی سەرەتایی', symbolLatex: 'V_{1,\\max}', unit: 'V', defaultValue: 311, step: 10, min: 1 },
      { key: 'N1', label: 'پێچەکانی کۆیلی سەرەتایی', symbolLatex: 'N_1', unit: 'turns', defaultValue: 500, step: 50, min: 1 },
      { key: 'N2', label: 'پێچەکانی کۆیلی دووەمی', symbolLatex: 'N_2', unit: 'turns', defaultValue: 1500, step: 50, min: 1 },
      { key: 'I1', label: 'تەزووی کاریگەری سەرەتایی', symbolLatex: 'I_1', unit: 'A', defaultValue: 6, step: 0.5, min: 0.01 },
    ],
    equivalentUnitsLatex: ['V: \\text{J/C}', 'P: \\text{W} = \\text{V}\\cdot\\text{A}'],
    trapWarning:
      'تەڵەی زێڕینی بەشی ٦: گۆڕەڕی کارەبایی تەنها بە تەزووی گۆڕاو (AC) کار دەکات نەک نەگۆڕ (DC)! هەروەها گۆڕەڕی نموونەیی ڤۆڵتییە بەرز دەکاتەوە بەڵام هەرگیز توانا (P) و لەرەلەر (f) ناگۆڕێت — کاتێک V بەرز دەبێتەوە I بە هەمان ڕێژە نزم دەبێتەوە.',
    compute: (v) => {
      const Vmax = v.Vmax ?? 311;
      const N1 = v.N1 ?? 500;
      const N2 = v.N2 ?? 1500;
      const I1 = v.I1 ?? 6;
      if (Vmax <= 0 || N1 <= 0 || N2 <= 0 || I1 <= 0) {
        return { error: 'هەموو بەهاکان دەبێت لە سفر گەورەتر بن.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const V1 = Vmax / Math.SQRT2;
      const V2 = V1 * (N2 / N1);
      const I2 = I1 * (N1 / N2);
      const P = V1 * I1;
      const kind = N2 > N1 ? 'گۆڕەڕی بەرزکەرەوە (Step-Up)' : N2 < N1 ? 'گۆڕەڕی نزمکەرەوە (Step-Down)' : 'گۆڕەڕی جیاکەرەوە (1:1)';
      return {
        primaryLabel: 'ڤۆڵتییەی کاریگەری دووەمی (V₂)',
        primaryValue: fmtPlain(V2, 2),
        primaryUnit: 'V',
        secondary: [
          { label: 'ڤۆڵتییەی کاریگەری سەرەتایی (V₁)', value: fmtPlain(V1, 2), unit: 'V' },
          { label: 'تەزووی کاریگەری دووەمی (I₂)', value: fmtPlain(I2, 3), unit: 'A' },
          { label: 'توانای گواستراوە (P = V₁I₁)', value: fmtPlain(P, 1), unit: 'W' },
          { label: 'جۆری گۆڕەڕ', value: kind, unit: '' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: گۆڕینی ئەوپەڕی ڤۆڵتییە بۆ بەهای کاریگەر (rms)',
            latex: `V_1 = V_{\\text{rms}} = 0.707 \\times ${fmtNum(Vmax)} = ${fmtNum(V1, 2)}\\;\\text{V}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی ڤۆڵتییەی کۆیلی دووەمی',
            latex: `V_2 = V_1 \\frac{N_2}{N_1} = (${fmtNum(V1, 2)}) \\frac{${fmtNum(N2)}}{${fmtNum(N1)}} = ${fmtNum(V2, 2)}\\;\\text{V}`,
          },
          {
            title: 'هەنگاوی ٣: دۆزینەوەی تەزووی دووەمی (هاوپێچەوانە لەگەڵ ژمارەی پێچ)',
            latex: `I_2 = I_1 \\frac{N_1}{N_2} = (${fmtNum(I1)}) \\frac{${fmtNum(N1)}}{${fmtNum(N2)}} = ${fmtNum(I2, 3)}\\;\\text{A}`,
          },
        ],
      };
    },
  },
  {
    id: 'ch6-rlc',
    chapterId: 6,
    title: 'سوڕی تەواوی RLC بە دوای یەکدا',
    shortTag: 'XL, XC, Z, φ, f₀, Ie, P',
    masterLatex: 'Z = \\sqrt{R^2 + (X_L - X_C)^2} \\; , \\quad \\tan\\phi = \\frac{X_L - X_C}{R} \\; , \\quad f_0 = \\frac{1}{2\\pi\\sqrt{LC}}',
    inputs: [
      { key: 'R', label: 'بەرگری', symbolLatex: 'R', unit: 'Ω', defaultValue: 30, step: 5, min: 0.1 },
      { key: 'LmH', label: 'خودموگنەکاری (ملی هێنری)', symbolLatex: 'L', unit: 'mH', defaultValue: 150, step: 10, min: 0.01 },
      { key: 'CuF', label: 'بارگەگری (مایکرۆ فاراد)', symbolLatex: 'C', unit: 'μF', defaultValue: 100, step: 10, min: 0.01 },
      { key: 'f', label: 'لەرەلەری سەرچاوە', symbolLatex: 'f', unit: 'Hz', defaultValue: 50, step: 5, min: 0.1 },
      { key: 'Ve', label: 'ڤۆڵتییەی کاریگەری سەرچاوە', symbolLatex: 'V_e', unit: 'V', defaultValue: 220, step: 10, min: 1 },
    ],
    equivalentUnitsLatex: ['\\Omega = \\frac{\\text{V}}{\\text{A}}', '\\Omega = \\text{Hz}\\cdot\\text{H}', '\\Omega = \\frac{1}{\\text{Hz}\\cdot\\text{F}}', '\\text{H} = \\Omega\\cdot\\text{s}'],
    trapWarning:
      'بەشی ٦ (٢٣٪ی وزاری!): هەرگیز بیرت نەچێت mH بگۆڕیت بۆ H (× 10⁻³) و μF بگۆڕیت بۆ F (× 10⁻⁶)! لە دۆخی زرنگانەوەدا (f = f₀): XL = XC، Z = R (کەمترین ڕێگری)، φ = 0°، cosφ = 1، و تەزوو دەگاتە بەرزترین ئاست!',
    compute: (v) => {
      const R = v.R ?? 30;
      const LmH = v.LmH ?? 150;
      const CuF = v.CuF ?? 100;
      const f = v.f ?? 50;
      const Ve = v.Ve ?? 220;
      if (R <= 0 || LmH <= 0 || CuF <= 0 || f <= 0 || Ve <= 0) {
        return { error: 'هەموو بەهاکانی سوڕی RLC دەبێت پۆزەتیڤ بن.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const L = LmH * 1e-3;
      const C = CuF * 1e-6;
      const XL = 2 * Math.PI * f * L;
      const XC = 1 / (2 * Math.PI * f * C);
      const diff = XL - XC;
      const Z = Math.hypot(R, diff);
      const phiDeg = (Math.atan2(diff, R) * 180) / Math.PI;
      const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
      const Ie = Ve / Z;
      const cosPhi = R / Z;
      const P = Ve * Ie * cosPhi;
      const nature =
        Math.abs(diff) < 0.05
          ? 'زرنگانەوە (Resonance: XL = XC)'
          : diff > 0
          ? 'موگنەکاری (Inductive: XL > XC)'
          : 'بارگەگری (Capacitive: XC > XL)';

      return {
        primaryLabel: 'ڕێگری گشتی سوڕەکە (Z)',
        primaryValue: fmtPlain(Z, 2),
        primaryUnit: 'Ω',
        secondary: [
          { label: 'بەربەستی موگنەکاری (XL)', value: fmtPlain(XL, 2), unit: 'Ω' },
          { label: 'بەربەستی بارگەگری (XC)', value: fmtPlain(XC, 2), unit: 'Ω' },
          { label: 'گۆشەی ڕەوگە (φ)', value: fmtPlain(phiDeg, 2), unit: '°' },
          { label: 'لەرەلەری زرنگانەوە (f₀)', value: fmtPlain(f0, 2), unit: 'Hz' },
          { label: 'تەزووی کاریگەر (Ie)', value: fmtPlain(Ie, 3), unit: 'A' },
          { label: 'توانای ڕاستەقینە (P)', value: fmtPlain(P, 2), unit: 'W' },
          { label: 'هاوکۆلکەی توانا (cosφ)', value: fmtPlain(cosPhi, 3), unit: '' },
          { label: 'سروشتی سوڕ', value: nature, unit: '' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: گۆڕینی یەکەکان و دۆزینەوەی XL و XC',
            latex: `X_L = 2\\pi(${fmtNum(f)})(${fmtNum(L, 4)}) = ${fmtNum(XL, 2)}\\;\\Omega \\; , \\quad X_C = \\frac{1}{2\\pi(${fmtNum(f)})(${fmtNum(C, 4)})} = ${fmtNum(XC, 2)}\\;\\Omega`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی ڕێگری گشتی (Z) و گۆشەی ڕەوگە (φ)',
            latex: `Z = \\sqrt{(${fmtNum(R)})^2 + (${fmtNum(XL, 2)} - ${fmtNum(XC, 2)})^2} = ${fmtNum(Z, 2)}\\;\\Omega \\; , \\quad \\phi = \\tan^{-1}\\!\\left(\\frac{${fmtNum(diff, 2)}}{${fmtNum(R)}}\\right) = ${fmtNum(phiDeg, 2)}^\\circ`,
          },
          {
            title: 'هەنگاوی ٣: تەزووی کاریگەر، توانای ڕاستەقینە، و لەرەلەری زرنگانەوە',
            latex: `I_e = \\frac{${fmtNum(Ve)}}{${fmtNum(Z, 2)}} = ${fmtNum(Ie, 3)}\\;\\text{A} \\; , \\quad P = I_e^2 R = ${fmtNum(P, 2)}\\;\\text{W} \\; , \\quad f_0 = ${fmtNum(f0, 2)}\\;\\text{Hz}`,
          },
        ],
      };
    },
  },

  // ================= CHAPTER 7 (1 Equation) =================
  {
    id: 'ch7-young-grating',
    chapterId: 7,
    title: 'دوو درزی یۆنگ و تۆڕی لادان (بەرزیی ڕووناک و تاریک)',
    shortTag: 'd sinθ = mλ',
    masterLatex: '\\text{Bright: } d\\sin\\theta = m\\lambda \\quad | \\quad \\text{Dark: } d\\sin\\theta = \\left(m + \\frac{1}{2}\\right)\\lambda',
    selects: [
      {
        key: 'fringe',
        label: 'جۆری بەرزییەکە (Fringe Type)',
        defaultValue: 'bright',
        options: [
          { value: 'bright', label: 'بەرزیی ڕووناک — تێکەڵبوونی دروستکەر: d sinθ = mλ' },
          { value: 'dark', label: 'بەرزیی تاریک — تێکەڵبوونی تێکدەر: d sinθ = (m + ½)λ' },
        ],
      },
    ],
    inputs: [
      { key: 'dUm', label: 'دووری نێوان دوو درز (مایکرۆمەتر)', symbolLatex: 'd', unit: 'μm', defaultValue: 12, step: 1, min: 0.1 },
      { key: 'lamNm', label: 'درێژەشەپۆلی ڕووناکی (نانۆمەتر)', symbolLatex: '\\lambda', unit: 'nm', defaultValue: 600, step: 20, min: 100 },
      { key: 'm', label: 'پلەی بەرزییەکە (m = 0, 1, 2...)', symbolLatex: 'm', unit: 'order', defaultValue: 2, step: 1, min: 0 },
      { key: 'L', label: 'دووری شاشەکە لە درزەکان', symbolLatex: 'L', unit: 'm', defaultValue: 1.5, step: 0.1, min: 0.05 },
    ],
    equivalentUnitsLatex: ['1\\;\\mu\\text{m} = 10^{-6}\\;\\text{m}', '1\\;\\text{nm} = 10^{-9}\\;\\text{m}', 'd = \\frac{1}{N_{\\text{lines/m}}}'],
    trapWarning:
      'گرنگترین تەڵەکانی بەشی ٧: (١) یەکەم بەرزیی تاریک بەرامبەر m = 0 دێت نەک m = 1! (٢) ئەگەر تاقیکردنەوەکە بخرێتە ناو ئاو (n > 1)، درێژەشەپۆل کەم دەکات (λ_n = λ/n) بۆیە دووری نێوان بەرزییەکان کەم دەبێتەوە و لەیەکتر نزیک دەبنەوە!',
    compute: (v, s) => {
      const dUm = v.dUm ?? 12;
      const lamNm = v.lamNm ?? 600;
      const m = Math.max(0, Math.round(v.m ?? 1));
      const L = v.L ?? 1.5;
      if (dUm <= 0 || lamNm <= 0 || L <= 0) {
        return { error: 'دەبێت d، λ و L پۆزەتیڤ بن.', primaryLabel: '', primaryValue: '', primaryUnit: '', secondary: [], steps: [] };
      }
      const d = dUm * 1e-6;
      const lam = lamNm * 1e-9;
      const isDark = s.fringe === 'dark';
      const orderFactor = isDark ? m + 0.5 : m;
      const sinTheta = (orderFactor * lam) / d;
      const maxBrightOrder = Math.floor(d / lam);
      if (sinTheta > 1) {
        return {
          error: `ئەم پلەیە نابینرێت چونکە sin(θ) = ${fmtPlain(sinTheta, 3)} > 1! بەرزترین پلەی ڕووناکی بینراو بۆ ئەم d و λ یە بریتییە لە m_max = ${maxBrightOrder}.`,
          primaryLabel: '',
          primaryValue: '',
          primaryUnit: '',
          secondary: [],
          steps: [],
        };
      }
      const thetaRad = Math.asin(sinTheta);
      const thetaDeg = (thetaRad * 180) / Math.PI;
      const yExact = L * Math.tan(thetaRad);
      return {
        primaryLabel: `گۆشەی لادانی بەرزیی ${isDark ? 'تاریک' : 'ڕووناک'} (θ)`,
        primaryValue: fmtPlain(thetaDeg, 2),
        primaryUnit: '°',
        secondary: [
          { label: 'بەهای sin(θ)', value: fmtPlain(sinTheta, 4), unit: '' },
          { label: 'شوێن لەسەر شاشە (y = L tanθ)', value: fmtPlain(yExact * 100, 2), unit: 'cm' },
          { label: 'بەرزترین پلەی ڕووناک (m_max)', value: String(maxBrightOrder), unit: '' },
        ],
        steps: [
          {
            title: 'هەنگاوی ١: گۆڕینی d و λ بۆ مەتر (SI)',
            latex: `d = ${fmtNum(dUm)} \\times 10^{-6}\\;\\text{m} \\; , \\quad \\lambda = ${fmtNum(lamNm)} \\times 10^{-9}\\;\\text{m}`,
          },
          {
            title: 'هەنگاوی ٢: دۆزینەوەی sin(θ) و گۆشەی θ',
            latex: `\\sin\\theta = \\frac{(${fmtNum(orderFactor, 1)})(${fmtNum(lam)})}{${fmtNum(d)}} = ${fmtNum(sinTheta, 4)} \\; \\Rightarrow \\; \\theta = \\sin^{-1}(${fmtNum(sinTheta, 4)}) = ${fmtNum(thetaDeg, 2)}^\\circ`,
          },
          {
            title: 'هەنگاوی ٣: دۆزینەوەی دووری بەرزییەکە لە چەقی شاشەوە (y)',
            latex: `y = L\\tan\\theta = (${fmtNum(L)})\\tan(${fmtNum(thetaDeg, 2)}^\\circ) = ${fmtNum(yExact, 4)}\\;\\text{m} = ${fmtNum(yExact * 100, 2)}\\;\\text{cm}`,
          },
        ],
      };
    },
  },
];

export const PhysicsSolverPage: React.FC = () => {
  const [chFilter, setChFilter] = useState<ChapterId | 0>(0);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(SOLVER_FORMULAS[0].id);

  // Per-formula user input values & select choices
  const [inputStore, setInputStore] = useState<Record<string, Record<string, number>>>(() => {
    const init: Record<string, Record<string, number>> = {};
    for (const f of SOLVER_FORMULAS) {
      init[f.id] = {};
      for (const inp of f.inputs) init[f.id][inp.key] = inp.defaultValue;
    }
    return init;
  });

  const [selectStore, setSelectStore] = useState<Record<string, Record<string, string>>>(() => {
    const init: Record<string, Record<string, string>> = {};
    for (const f of SOLVER_FORMULAS) {
      init[f.id] = {};
      if (f.selects) {
        for (const sel of f.selects) init[f.id][sel.key] = sel.defaultValue;
      }
    }
    return init;
  });

  const filteredFormulas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SOLVER_FORMULAS.filter((f) => {
      if (chFilter !== 0 && f.chapterId !== chFilter) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.shortTag.toLowerCase().includes(q) ||
        f.trapWarning.toLowerCase().includes(q)
      );
    });
  }, [chFilter, query]);

  const activeFormula = useMemo(
    () => SOLVER_FORMULAS.find((f) => f.id === selectedId) || SOLVER_FORMULAS[0],
    [selectedId]
  );

  const curValues = inputStore[activeFormula.id] || {};
  const curSelects = selectStore[activeFormula.id] || {};

  const computation = useMemo(
    () => activeFormula.compute(curValues, curSelects),
    [activeFormula, curValues, curSelects]
  );

  const updateInput = (key: string, raw: string) => {
    const parsed = parseFloat(raw);
    setInputStore((prev) => ({
      ...prev,
      [activeFormula.id]: {
        ...(prev[activeFormula.id] || {}),
        [key]: Number.isNaN(parsed) ? 0 : parsed,
      },
    }));
  };

  const updateSelect = (key: string, val: string) => {
    setSelectStore((prev) => ({
      ...prev,
      [activeFormula.id]: {
        ...(prev[activeFormula.id] || {}),
        [key]: val,
      },
    }));
  };

  const resetCurrentFormula = () => {
    const freshNums: Record<string, number> = {};
    for (const inp of activeFormula.inputs) freshNums[inp.key] = inp.defaultValue;
    const freshSels: Record<string, string> = {};
    if (activeFormula.selects) {
      for (const sel of activeFormula.selects) freshSels[sel.key] = sel.defaultValue;
    }
    setInputStore((prev) => ({ ...prev, [activeFormula.id]: freshNums }));
    setSelectStore((prev) => ({ ...prev, [activeFormula.id]: freshSels }));
  };

  const applyPreset = (preset: { values: Record<string, number>; selects?: Record<string, string> }) => {
    setInputStore((prev) => ({
      ...prev,
      [activeFormula.id]: { ...(prev[activeFormula.id] || {}), ...preset.values },
    }));
    if (preset.selects) {
      setSelectStore((prev) => ({
        ...prev,
        [activeFormula.id]: { ...(prev[activeFormula.id] || {}), ...preset.selects },
      }));
    }
  };

  const chAccent = CHAPTER_META[activeFormula.chapterId].color;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.14), rgba(129, 140, 248, 0.12))',
          borderColor: 'rgba(56, 189, 248, 0.3)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span className="pill pill-blue">
              <Calculator size={13} /> ١٨ یاسای بنەڕەتی (بەشی ١ تا ٧)
            </span>
            <span className="pill pill-emerald">
              <Sparkles size={13} /> شیکاری زیندووی KaTeX
            </span>
          </div>
          <h1 style={{ fontSize: 22, margin: 0 }}>شیکارکەری هەنگاو بە هەنگاوی یاساکانی فیزیا</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 4 }}>
            ژمارەکانی پرسیارەکەت بنووسە — سیستەمەکە دەستبەجێ یاساکە، جێگرکردنی هەنگاو بە هەنگاو، یەکە هاوتاکان و تەڵە وزارییەکان نیشان دەدات.
          </p>
        </div>

        {/* Search Box */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--bg-input)',
            border: '1px solid var(--border-strong)',
            borderRadius: 12,
            padding: '8px 12px',
            width: 280,
            maxWidth: '100%',
          }}
        >
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="گەڕان لە یاساکان (وەک: RLC، دۆپلەر، یۆنگ)..."
            style={{ background: 'transparent', border: 'none', outline: 'none', width: '100%', fontSize: 13 }}
          />
        </div>
      </div>

      {/* Chapter Filter Pills */}
      <div className="tabs-bar" style={{ marginBottom: 0 }}>
        <button className={`tab-btn ${chFilter === 0 ? 'active' : ''}`} onClick={() => setChFilter(0)}>
          هەموو بەشەکان ({SOLVER_FORMULAS.length})
        </button>
        {([1, 2, 3, 4, 5, 6, 7] as ChapterId[]).map((ch) => {
          const count = SOLVER_FORMULAS.filter((f) => f.chapterId === ch).length;
          return (
            <button
              key={ch}
              className={`tab-btn ${chFilter === ch ? 'active' : ''}`}
              onClick={() => {
                setChFilter(ch);
                const firstInCh = SOLVER_FORMULAS.find((f) => f.chapterId === ch);
                if (firstInCh) setSelectedId(firstInCh.id);
              }}
            >
              {CHAPTER_META[ch].label} ({count})
            </button>
          );
        })}
      </div>

      {/* Main Split Grid: Equation Selector + Live Solver Workspace */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(250px, 320px) minmax(0, 1fr)',
          gap: 18,
          alignItems: 'start',
        }}
      >
        {/* Left/Right Sidebar List of Formulas */}
        <div
          className="card"
          style={{
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            maxHeight: '72vh',
            overflowY: 'auto',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', padding: '2px 6px 6px' }}>
            یاسایەک هەڵبژێرە ({filteredFormulas.length} یاسا):
          </div>
          {filteredFormulas.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: 14, textAlign: 'center' }}>
              هیچ یاسایەک بەم ناوە نەدۆزرایەوە.
            </div>
          ) : (
            filteredFormulas.map((f) => {
              const isSelected = f.id === activeFormula.id;
              const meta = CHAPTER_META[f.chapterId];
              return (
                <button
                  key={f.id}
                  onClick={() => setSelectedId(f.id)}
                  style={{
                    textAlign: 'right',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: isSelected ? `1.5px solid ${meta.color}` : '1px solid var(--border)',
                    background: isSelected ? 'rgba(56, 189, 248, 0.13)' : 'var(--bg-input)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 99,
                        background: `${meta.color}22`,
                        color: meta.color,
                      }}
                    >
                      {meta.label}
                    </span>
                    <span dir="ltr" style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'Consolas, monospace' }}>
                      {f.shortTag}
                    </span>
                  </div>
                  <strong style={{ fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.4 }}>{f.title}</strong>
                </button>
              );
            })
          )}
        </div>

        {/* Active Formula Solver Workspace */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Formula Header & Master KaTeX Equation */}
          <div className="card" style={{ borderRight: `4px solid ${chAccent}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  className="pill"
                  style={{ background: `${chAccent}22`, color: chAccent }}
                >
                  {CHAPTER_META[activeFormula.chapterId].label}
                </span>
                <h2 style={{ fontSize: 18.5, margin: 0 }}>{activeFormula.title}</h2>
              </div>
              <button className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={resetCurrentFormula}>
                <RotateCcw size={14} /> گەڕاندنەوەی بەها بنەڕەتییەکان
              </button>
            </div>

            <MathBlock latex={activeFormula.masterLatex} display />

            {/* Optional Quick Presets */}
            {activeFormula.presets && activeFormula.presets.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 10 }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700 }}>نموونەی ئامادە:</span>
                {activeFormula.presets.map((p, idx) => (
                  <button
                    key={idx}
                    className="btn btn-secondary"
                    style={{ padding: '5px 11px', fontSize: 12 }}
                    onClick={() => applyPreset(p)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Inputs & Selectors Card */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Sliders size={16} color="var(--accent)" />
              <h3 style={{ fontSize: 15.5, margin: 0 }}>پێدراوەکانی پرسیارەکە بنووسە</h3>
            </div>

            {activeFormula.selects && activeFormula.selects.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: activeFormula.selects.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr', gap: 12, marginBottom: 14 }}>
                {activeFormula.selects.map((sel) => (
                  <label key={sel.key} style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13 }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>{sel.label}</span>
                    <select
                      value={curSelects[sel.key] ?? sel.defaultValue}
                      onChange={(e) => updateSelect(sel.key, e.target.value)}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: '1px solid var(--border-strong)',
                        background: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {sel.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}

            <div className="grid-3">
              {activeFormula.inputs
                .filter((inp) => !inp.visibleWhen || inp.visibleWhen(curSelects))
                .map((inp) => (
                <div
                  key={inp.key}
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {inp.label}
                    </span>
                    <span className="pill pill-blue" style={{ padding: '1px 7px', fontSize: 11.5 }}>
                      <MathBlock latex={inp.symbolLatex} />
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      dir="ltr"
                      type="number"
                      step={inp.step ?? 'any'}
                      min={inp.min}
                      value={curValues[inp.key] ?? inp.defaultValue}
                      onChange={(e) => updateInput(inp.key, e.target.value)}
                      style={{
                        flex: 1,
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: 9,
                        border: '1px solid var(--border-strong)',
                        background: 'var(--bg-card)',
                        fontSize: 15,
                        fontWeight: 700,
                        fontFamily: 'Consolas, monospace',
                        textAlign: 'left',
                      }}
                    />
                    <span dir="ltr" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-gold)', minWidth: 36, textAlign: 'left' }}>
                      {inp.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Result & Step-by-Step Solution */}
          {computation.error ? (
            <div className="callout callout-rose" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
              <AlertTriangle size={20} color="var(--accent-rose)" style={{ flexShrink: 0 }} />
              <span>{computation.error}</span>
            </div>
          ) : (
            <>
              {/* Highlighted Final Answer Card */}
              <div
                className="card"
                style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(56, 189, 248, 0.12))',
                  borderColor: 'rgba(52, 211, 153, 0.42)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                  <div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--accent-emerald)' }}>
                      <CheckCircle2 size={16} />
                      {computation.primaryLabel}
                    </div>
                    <div
                      dir="ltr"
                      style={{
                        fontSize: 32,
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                        fontFamily: 'Consolas, monospace',
                        marginTop: 4,
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: 10,
                      }}
                    >
                      <span>{computation.primaryValue}</span>
                      <span style={{ fontSize: 19, color: 'var(--accent-emerald)' }}>{computation.primaryUnit}</span>
                    </div>
                  </div>

                  {/* Equivalent Units */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      یەکە هاوتاکانی وزاری:
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {activeFormula.equivalentUnitsLatex.map((eq, i) => (
                        <span key={i} className="pill pill-emerald" style={{ fontSize: 13, padding: '4px 10px' }}>
                          <MathBlock latex={eq} />
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Secondary Computed Quantities */}
                {computation.secondary.length > 0 && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: 10,
                      marginTop: 14,
                      paddingTop: 14,
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    {computation.secondary.map((sec, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '9px 11px',
                          borderRadius: 11,
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{sec.label}</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--accent)', marginTop: 2 }} dir="ltr">
                          {sec.value} <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sec.unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Step-by-Step KaTeX Substitution */}
              <div className="card">
                <h3 style={{ fontSize: 15.5, marginBottom: 12 }}>شیکاری هەنگاو بە هەنگاو و جێگرکردنی ژمارەکان</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {computation.steps.map((st, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 12,
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', marginBottom: 4 }}>
                        {st.title}
                      </div>
                      <MathBlock latex={st.latex} display />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Wizari Trap Warning */}
          <div className="callout callout-gold" style={{ margin: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--accent-gold)', marginBottom: 4 }}>
              <AlertTriangle size={17} />
              ئاگاداربە — تەڵەی تاقیکردنەوەی وزاری!
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.7 }}>
              <MathText text={activeFormula.trapWarning} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
