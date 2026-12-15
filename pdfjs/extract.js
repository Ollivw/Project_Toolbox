// Liest die Textstücke eines PDF mit pdf.js (Mozilla, Apache-2.0, siehe
// LICENSE). Läuft vollständig im Browser; nichts wird hochgeladen.
// Endung .js statt .mjs, damit jeder Webserver den richtigen Typ sendet.
import * as pdfjs from './pdf.min.js';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  './pdf.worker.min.js',
  import.meta.url,
).href;

/** @returns {Promise<string>} JSON: je Seite [text, links, rechts, unten, höhe] */
export async function extract(bytes) {
  // slice(): pdf.js übergibt den Puffer an den Worker.
  const task = pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false });
  const document = await task.promise;
  try {
    const pages = [];
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      pages.push(
        content.items
          .filter((item) => item.str && item.str.trim())
          .map((item) => {
            const [, , , scale, x, y] = item.transform;
            return [item.str, x, x + item.width, y, item.height || Math.abs(scale)];
          }),
      );
    }
    return JSON.stringify(pages);
  } finally {
    await task.destroy();
  }
}
