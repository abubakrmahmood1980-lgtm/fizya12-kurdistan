'use strict';

const fs = require('fs');
const path = require('path');
const { app, BrowserWindow, session } = require('electron');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DEFAULT_HTML = path.join(PROJECT_ROOT, 'dist-book', 'book.html');
const DEFAULT_PDF = path.resolve(
  PROJECT_ROOT,
  '..',
  'کتێبی گشتگیری فیزیای پۆلی ١٢ی زانستی (٢٠٢٦-٢٠٢٧) - چاپکراوی ڕەنگاوڕەنگ A4.pdf'
);

function parseArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return path.resolve(process.argv[idx + 1]);
  }
  return fallback;
}

const bookHtmlPath = parseArg('--html', DEFAULT_HTML);
const outputPdfPath = parseArg('--out', DEFAULT_PDF);

function countPdfPages(pdfBuffer) {
  const latin = pdfBuffer.toString('latin1');
  const matches = latin.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const blockedExternalRequests = [];
  const consoleErrors = [];

  try {
    if (!fs.existsSync(bookHtmlPath)) {
      throw new Error(`Built book HTML not found at: ${bookHtmlPath}. Run: npx.cmd vite build --config vite.book.config.ts`);
    }

    // Strict 100% offline network blocker
    session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
      const url = details.url || '';
      if (/^(https?|wss?):\/\//i.test(url)) {
        blockedExternalRequests.push(url);
        callback({ cancel: true });
        return;
      }
      callback({ cancel: false });
    });

    const win = new BrowserWindow({
      show: false,
      width: 794,
      height: 1123,
      backgroundColor: '#ffffff',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    win.webContents.on('console-message', (_event, level, message) => {
      if (level >= 3) {
        consoleErrors.push(message);
      }
    });

    await new Promise((resolve, reject) => {
      win.webContents.once('did-finish-load', resolve);
      win.webContents.once('did-fail-load', (_e, code, desc) => {
        reject(new Error(`did-fail-load (${code}): ${desc}`));
      });
      win.loadFile(bookHtmlPath).catch(reject);
    });

    // Wait for React mount, local Kurdish fonts, and layout paint
    const diagnostics = await win.webContents.executeJavaScript(
      `(async () => {
        const start = Date.now();
        while (!window.__BOOK_READY__ && Date.now() - start < 25000) {
          await new Promise((r) => setTimeout(r, 80));
        }
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400))));

        const diagramEls = Array.from(document.querySelectorAll('[data-book-diagram]'));
        const uniqueDiagramIds = new Set(diagramEls.map((el) => el.getAttribute('data-book-diagram')));
        const fontsLoaded = document.fonts
          ? Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family + ':' + f.weight)
          : [];
        const bodyText = document.body ? document.body.innerText : '';
        const rawBoldMatches = (bodyText.match(/\\*\\*/g) || []).length;
        const scrollWidth = document.documentElement ? document.documentElement.scrollWidth : 0;
        const innerWidth = window.innerWidth || 0;

        return {
          bookReady: Boolean(window.__BOOK_READY__),
          scrollWidth,
          innerWidth,
          horizontalOverflow: scrollWidth > innerWidth + 1,
          katexCount: document.querySelectorAll('.katex').length,
          katexErrors: document.querySelectorAll('.katex-error').length,
          renderedDiagrams: diagramEls.length,
          uniqueDiagrams: uniqueDiagramIds.size,
          sectionsCount: document.querySelectorAll('[data-book-section]').length,
          infographicsCount: document.querySelectorAll('[data-book-infographic]').length,
          checkpointsCount: document.querySelectorAll('[data-book-question="checkpoint"]').length,
          readinessCount: document.querySelectorAll('[data-book-question="readiness"]').length,
          wizariCount: document.querySelectorAll('[data-book-question="wizari"]').length,
          predictedCount: document.querySelectorAll('[data-book-question="predicted"]').length,
          flashcardsCount: document.querySelectorAll('[data-book-flashcard]').length,
          rawBoldMatches,
          fontsLoaded: Array.from(new Set(fontsLoaded)),
        };
      })()`,
      true
    );

    const footerTemplate =
      '<div style="width:100%;font-size:8.5px;font-family:Tahoma,sans-serif;color:#64748b;display:flex;justify-content:space-between;padding:0 14mm;direction:rtl;">' +
      '<span>کتێبی گشتگیری فیزیای پۆلی ١٢ی زانستی (بەشەکانی ١ تا ٧) • پڕۆگرامی ٢٠٢٦–٢٠٢٧</span>' +
      '<span>لاپەڕە <span class="pageNumber"></span> لە <span class="totalPages"></span></span>' +
      '</div>';

    const pdfBuffer = await win.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate,
    });

    fs.mkdirSync(path.dirname(outputPdfPath), { recursive: true });
    fs.writeFileSync(outputPdfPath, pdfBuffer);

    const summary = {
      ok: true,
      outputPdfPath,
      bytes: pdfBuffer.length,
      megabytes: Number((pdfBuffer.length / (1024 * 1024)).toFixed(2)),
      pdfPages: countPdfPages(pdfBuffer),
      blockedExternalRequests,
      consoleErrors,
      ...diagnostics,
    };

    console.log(JSON.stringify(summary, null, 2));
    win.destroy();
    app.exit(0);
  } catch (err) {
    console.error(JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) }));
    app.exit(1);
  }
});
