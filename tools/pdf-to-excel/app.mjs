import {analyzePage, limits, localOcr, openPdf, render} from '../pdf-to-word/engine.mjs';
import {columnName, exportWorkbook} from './xlsx.mjs';

const ui = Object.fromEntries(['file','settings','convert','cancel','export','download','status','compare',
  'tables','sourcePdf','original','tableStatus','cells'].map(id => [id, document.getElementById(id)]));
let source, pdf, tables = [], run, preview, inputUrl, outputUrl;

function dropDownload() {
  if (outputUrl) URL.revokeObjectURL(outputUrl);
  outputUrl = null;
  ui.download.hidden = true;
  ui.download.removeAttribute('href');
}

async function clear() {
  preview?.abort();
  const previous = pdf;
  pdf = null;
  tables = [];
  ui.compare.hidden = ui.export.hidden = true;
  ui.cells.replaceChildren();
  ui.tables.replaceChildren();
  ui.original.width = ui.original.height = 0;
  if (inputUrl) URL.revokeObjectURL(inputUrl);
  inputUrl = null;
  ui.sourcePdf.removeAttribute('href');
  dropDownload();
  await previous?.destroy();
}

ui.file.addEventListener('change', async () => {
  source = ui.file.files[0];
  ui.settings.disabled = !source;
  ui.status.textContent = source ? 'Bấm Nhận diện bảng để bắt đầu.' : 'Chọn một tệp PDF.';
  await clear();
});

function setRunning(active) {
  ui.file.disabled = ui.convert.disabled = active;
  ui.cancel.hidden = !active;
}

ui.convert.addEventListener('click', async () => {
  const controller = new AbortController();
  const {signal} = controller;
  run = controller;
  const ocr = localOcr(signal);
  let loading;
  setRunning(true);
  try {
    await clear();
    if (source.size > limits.file) throw new Error('Tệp vượt 50 MB.');
    ui.status.textContent = 'Đang mở PDF…';
    loading = openPdf(new Uint8Array(await source.arrayBuffer()));
    const abortLoad = () => { void loading.destroy().catch(() => {}); };
    signal.addEventListener('abort', abortLoad, {once:true});
    try {
      signal.throwIfAborted();
      pdf = await loading.promise;
    } finally {
      signal.removeEventListener('abort', abortLoad);
    }
    if (pdf.numPages > limits.batch) throw new Error('Tệp vượt 40 trang. Hãy tách PDF trước khi nhận diện.');
    const skipped = [], warnings = [];
    let count = 0;
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      signal.throwIfAborted();
      ui.status.textContent = 'Đang nhận diện trang ' + pageNumber + '/' + pdf.numPages + '…';
      const page = await pdf.getPage(pageNumber);
      const result = await analyzePage(page, {mode:'layout', tablesOnly:true, ocr, signal});
      if (!result.blocks.length) skipped.push(pageNumber);
      if (result.warnings.length) warnings.push(pageNumber);
      result.blocks.forEach((block, index) => {
        const rows = block.rows.map((row, r) => row.map((text, c) =>
          ({text, original:text, type:'text', ...block.confidence[r][c]})));
        count += rows.reduce((total, row) => total + row.length, 0);
        tables.push({...block, rows, page:pageNumber, number:index + 1, warnings:result.warnings});
      });
      if (count > 15000 || tables.length > 200) throw new Error('Kết quả quá lớn. Hãy tách PDF thành các lượt nhỏ hơn.');
    }
    const missing = skipped.length ? ' Chưa nhận diện được bảng ở trang ' + skipped.join(', ') + '.' : '';
    const flagged = warnings.length ? ' Có cảnh báo ở trang ' + warnings.join(', ') + '.' : '';
    ui.status.textContent = (tables.length ? 'Đã nhận diện ' + tables.length + ' bảng.' : 'Không nhận diện được bảng có đường kẻ đủ rõ.') + missing + flagged;
    if (!tables.length) return;
    inputUrl = URL.createObjectURL(source);
    ui.sourcePdf.href = inputUrl;
    tables.forEach((table, index) => {
      ui.tables.add(new Option('Trang ' + table.page + ' · Bảng ' + table.number, index));
    });
    ui.compare.hidden = ui.export.hidden = false;
    await showTable();
  } catch (error) {
    await clear().catch(() => {});
    if (!pdf) await loading?.destroy().catch(() => {});
    ui.status.textContent = signal.aborted ? 'Đã hủy nhận diện.' : 'Không thể phân tích PDF. ' + error.message;
  } finally {
    await ocr.close().catch(() => {});
    run = null;
    setRunning(false);
  }
});

ui.cancel.addEventListener('click', () => run?.abort());
ui.tables.addEventListener('change', () => { void showTable(); });

async function showTable() {
  preview?.abort();
  const controller = new AbortController();
  preview = controller;
  const {signal} = controller;
  const selected = tables[Number(ui.tables.value)];
  if (!selected) return;
  ui.cells.replaceChildren();
  ui.tableStatus.textContent = selected.warnings.join(' ') ||
    'Ô trống hoặc ký tự lỗi cần kiểm tra. Lớp chữ PDF không có điểm OCR.';
  const table = document.createElement('table');
  table.className = 'review-table';
  const body = table.createTBody();
  for (const [r, row] of selected.rows.entries()) {
    const tr = body.insertRow();
    for (const [c, entry] of row.entries()) {
      const {column, rowspan} = selected.cells[r][c];
      const ref = columnName(column) + (r + 1);
      const td = tr.insertCell();
      const label = document.createElement('label');
      td.colSpan = selected.spans[r][c];
      td.rowSpan = rowspan;
      label.textContent = ref + (entry.uncertain ? ' · Cần kiểm tra' : '') +
        (entry.score === null ? '' : ' · OCR ' + Math.round(entry.score) + '%');
      if (entry.uncertain) label.className = 'warning';
      const input = document.createElement('textarea');
      input.rows = 2;
      input.value = entry.text;
      input.maxLength = 32767;
      input.addEventListener('input', () => { entry.text = input.value; dropDownload(); });
      label.append(input);
      const type = document.createElement('select');
      type.setAttribute('aria-label', 'Kiểu dữ liệu ô ' + ref);
      for (const [value, name] of Object.entries({text:'Chữ',number:'Số',percent:'Phần trăm',date:'Ngày ISO'})) {
        type.add(new Option(name, value));
      }
      type.value = entry.type;
      type.addEventListener('change', () => { entry.type = type.value; dropDownload(); });
      td.append(label, type);
    }
  }
  ui.cells.append(table);
  try {
    const page = await pdf.getPage(selected.page);
    signal.throwIfAborted();
    await render(page, ui.original, 1450, signal);
  } catch (error) {
    if (!signal.aborted) ui.tableStatus.textContent += ' Không mở được ảnh trang. ' + error.message;
  }
}

ui.export.addEventListener('click', async () => {
  ui.file.disabled = ui.convert.disabled = ui.export.disabled = true;
  ui.compare.inert = true;
  dropDownload();
  try {
    const workbook = await exportWorkbook(JSZip, source.name, tables);
    outputUrl = URL.createObjectURL(workbook);
    ui.download.href = outputUrl;
    ui.download.download = source.name.replace(/\.pdf$/i, '') + '.xlsx';
    ui.download.hidden = false;
    ui.status.textContent = 'Đã tạo XLSX. Sheet Nguồn lưu trang, tọa độ và chữ nhận diện trước khi sửa.';
  } catch (error) {
    ui.status.textContent = 'Không tạo được XLSX. ' + error.message;
  } finally {
    ui.file.disabled = ui.convert.disabled = ui.export.disabled = false;
    ui.compare.inert = false;
  }
});
