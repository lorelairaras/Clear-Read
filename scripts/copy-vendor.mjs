/** Copies the PDF and text-recognition files next to the app, so nothing loads from another website. */
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const from = (path) => new URL(`../node_modules/${path}`, import.meta.url);
const to = (path) => new URL(`../public/vendor/${path}`, import.meta.url);
rmSync(to(''), { recursive: true, force: true });
mkdirSync(to('ocr'), { recursive: true });
for (const folder of ['cmaps', 'standard_fonts', 'wasm']) cpSync(from(`pdfjs-dist/${folder}`), to(`pdfjs/${folder}`), { recursive: true });
cpSync(from('tesseract.js/dist/worker.min.js'), to('ocr/worker.min.js'));
for (const kind of ['', '-simd', '-relaxedsimd']) cpSync(from(`tesseract.js-core/tesseract-core${kind}-lstm.wasm.js`), to(`ocr/tesseract-core${kind}-lstm.wasm.js`));
for (const language of ['eng', 'fil']) cpSync(from(`@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`), to(`ocr/${language}.traineddata.gz`));
