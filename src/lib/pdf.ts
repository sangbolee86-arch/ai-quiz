import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';

// public/pdf.worker.min.js (v3.11.174) 로컬 서빙
GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

export async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await getDocument({ data: new Uint8Array(arrayBuffer) }).promise;

  const textParts: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .filter((item): item is TextItem => 'str' in item)
      .map((item) => item.str ?? '')
      .join(' ');
    textParts.push(pageText);
  }

  const result = textParts.join('\n\n').trim();
  if (!result || result.length < 30) {
    throw new Error('PDF에서 텍스트를 추출할 수 없습니다. 스캔(이미지) 문서는 지원되지 않습니다.');
  }
  return result;
}
