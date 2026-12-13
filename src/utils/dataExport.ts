export type ExportFormat = 'csv' | 'excel' | 'pdf';

export interface ExportColumn<T> {
  header: string;
  value: (row: T) => string | number;
}

function escapeCsv(value: string | number): string {
  const str = String(value ?? '');
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function toCsv<T>(rows: T[], columns: ExportColumn<T>[]): string {
  const header = columns.map((c) => escapeCsv(c.header)).join(',');
  const body = rows.map((row) => columns.map((c) => escapeCsv(c.value(row))).join(','));
  return [header, ...body].join('\n');
}

/**
 * Browser-side file download. In production the same call would hit
 * `GET /exports/{resource}` and stream a server-generated file.
 */
export function downloadFile(filename: string, content: string, mime = 'text/csv;charset=utf-8;'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRows<T>(
resource: string,
rows: T[],
columns: ExportColumn<T>[],
format: ExportFormat)
: void {
  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'pdf') {
    window.print();
    return;
  }
  const extension = format === 'excel' ? 'xls' : 'csv';
  downloadFile(`${resource}-${stamp}.${extension}`, toCsv(rows, columns));
}

export function sanitizeText(input: string): string {
  return input.replace(/[<>]/g, (char) => char === '<' ? '&lt;' : '&gt;');
}