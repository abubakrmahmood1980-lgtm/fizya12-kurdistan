import React from 'react';
import { ChapterId } from '../../types';
import {
  SimCh1Wheel,
  SimCh1Gravity,
  SimCh2Torque,
  SimCh2Rolling,
  SimCh3SHM,
  SimCh3Waves,
  SimCh4Doppler,
  SimCh4Pipes,
} from './SimulationsCh1_4';
import {
  SimCh5Lorentz,
  SimCh5Solenoid,
  SimCh6Faraday,
  SimCh6AC,
  SimCh7Young,
  SimCh7Laser,
} from './SimulationsCh5_7';
import {
  SimCh2Pulley,
  SimCh3Pendulum,
  SimCh5Wires,
  SimCh6Transformer,
} from './SimulationsExtra';

export interface SimulationItem {
  id: string;
  chapterId: ChapterId;
  title: string;
  subtitle: string;
  component: React.FC;
}

export const SIMULATIONS: SimulationItem[] = [
  { id: 'sim-ch1-wheel', chapterId: 1, title: 'پەپکەی خولاوە (خاڵی A و B)', subtitle: 'جیاوازی ω، v_t، a_c و a_t لەسەر پەپکەیەک', component: SimCh1Wheel },
  { id: 'sim-ch1-gravity', chapterId: 1, title: 'یاسای کێشکردنی گشتی نیوتن', subtitle: 'کاریگەری دووجای پێچەوانەی دووری (1/r²) و بارستاییەکان', component: SimCh1Gravity },
  { id: 'sim-ch2-torque', chapterId: 2, title: 'تاقیگەی زەبر و هاوسەنگبوون', subtitle: 'گۆڕینی هێز، باسکی زەبر، و گۆشەی θ بۆ هێنانەدی Στ = 0', component: SimCh2Torque },
  { id: 'sim-ch2-rolling', chapterId: 2, title: 'پێشبڕکێی خلۆربوونەوە لەسەر لێژی', subtitle: 'بەراوردی گۆی پتەو، پەپکە، گۆی ناوبۆش و ئەڵقە', component: SimCh2Rolling },
  { id: 'sim-ch2-pulley', chapterId: 2, title: 'مەکرەی خولاوە و تەن لەسەر لێژی', subtitle: 'کاریگەری بارستایی m، گۆشەی θ و زەبری بارنەگۆڕی مەکرە لەسەر a، F_T، α و τ', component: SimCh2Pulley },
  { id: 'sim-ch3-shm', chapterId: 3, title: 'جووڵەی هارمۆنی سادە و وزەکان', subtitle: 'سپرینگ لەگەڵ چەماوەی زیندووی ساین و ستوونی PE / KE / ME', component: SimCh3SHM },
  { id: 'sim-ch3-pendulum', chapterId: 3, title: 'تاقیگەی بەندۆڵی سادە لەسەر هەسارەکان', subtitle: 'زەوی، مانگ، مەریخ و موشتەری — سەلماندنی بێکاریگەری بارستایی m لەسەر T', component: SimCh3Pendulum },
  { id: 'sim-ch3-waves', chapterId: 3, title: 'شەپۆلی وەستاو و هارمۆنییەکان', subtitle: 'دیاریکردنی گرێ (N) و سک (A) بۆ هارمۆنی ١ تا ٥', component: SimCh3Waves },
  { id: 'sim-ch4-doppler', chapterId: 4, title: 'دیاردەی دۆپلەر و قووچەکی ماخ', subtitle: 'لە وەستانەوە تا خێرایی سەروودەنگ و شەپۆلی شۆک', component: SimCh4Doppler },
  { id: 'sim-ch4-pipes', chapterId: 4, title: 'بۆڕی دوولا کراوە و یەک لا داخراو', subtitle: 'بەراوردی هارمۆنییە ڕێگەپێدراوەکان و λ و f', component: SimCh4Pipes },
  { id: 'sim-ch5-lorentz', chapterId: 5, title: 'هێزی لۆرێنتز لەسەر بارگەی جووڵاو', subtitle: 'خولانەوەی پرۆتۆن و ئەلیکترۆن لەناو × و ⊙ (r = mv/qB)', component: SimCh5Lorentz },
  { id: 'sim-ch5-solenoid', chapterId: 5, title: 'بواری موگناتیسی کۆیلی لوولپێچ', subtitle: 'کاریگەری تەزوو I، ژمارەی پێچ n، و ناوکی ئاسن', component: SimCh5Solenoid },
  { id: 'sim-ch5-wires', chapterId: 5, title: 'هێزی نێوان دوو تەلی هاوتەریبی تەزوودار', subtitle: 'ڕاکێشان و دوورخستنەوەی تەلەکان و دیاریکردنی خاڵی بێلایەن (B = 0)', component: SimCh5Wires },
  { id: 'sim-ch6-faraday', chapterId: 6, title: 'یاسای فارادای و یاسای لێنز', subtitle: 'جووڵاندنی موگناتیس لە کۆیلدا و لادانی گەلڤانۆمیتەر', component: SimCh6Faraday },
  { id: 'sim-ch6-ac', chapterId: 6, title: 'سوڕی AC و زرنگانەوەی RLC', subtitle: 'تاقیکردنەوەی X_L و X_C و Z و گۆشەی ڕەوگە φ و f₀', component: SimCh6AC },
  { id: 'sim-ch6-transformer', chapterId: 6, title: 'گۆڕەڕی کارەبایی و تۆڕی گواستنەوەی وزە', subtitle: 'گۆڕینی N₁، N₂، V₁ و بەرگری هێڵ R — پێوانی V₂، I₂، P_loss و چوستی η', component: SimCh6Transformer },
  { id: 'sim-ch7-young', chapterId: 7, title: 'تاقیکردنەوەی دوو درزی یۆنگ', subtitle: 'گۆڕینی ڕەنگی ڕووناکی λ، دووری d، و تاقیکردنەوە لەژێر ئاودا', component: SimCh7Young },
  { id: 'sim-ch7-laser', chapterId: 7, title: 'دەزگای لەیزەر و دەرچوونی بزوێنراو', subtitle: 'کاری ناوەندی چالاک، ئاوێنەکان، و گورزەی هاوباری تاک شەپۆل', component: SimCh7Laser },
];
