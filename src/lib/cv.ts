import * as pdfjs from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

const MAX_CARACTERES = 8000;

export async function extraerTextoPdf(archivo: File): Promise<string> {
  const buffer = await archivo.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;

  let texto = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const pagina = await doc.getPage(i);
    const contenido = await pagina.getTextContent();
    const linea = contenido.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');
    texto += `${linea}\n`;
    if (texto.length > MAX_CARACTERES) break;
  }

  return texto.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_CARACTERES);
}
