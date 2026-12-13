import React from 'react';
import ReactDOM from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './book.css';
import { PrintBookApp } from './PrintBookApp';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PrintBookApp />
  </React.StrictMode>
);
