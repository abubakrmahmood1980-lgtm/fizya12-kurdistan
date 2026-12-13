import React from 'react';
import { DiagramArtCh1_4 } from './DiagramArtCh1_4';
import { DiagramArtCh5_7 } from './DiagramArtCh5_7';

interface DiagramArtProps {
  id: string;
  hideLabels?: boolean;
}

export const DiagramArt: React.FC<DiagramArtProps> = ({ id, hideLabels = false }) => {
  if (id.startsWith('fig1-') || id.startsWith('fig2-') || id.startsWith('fig3-') || id.startsWith('fig4-')) {
    return <DiagramArtCh1_4 id={id} hideLabels={hideLabels} />;
  }
  return <DiagramArtCh5_7 id={id} hideLabels={hideLabels} />;
};
