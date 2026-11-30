const spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const relationships = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageRelationships = 'http://schemas.openxmlformats.org/package/2006/relationships';
const contentTypes = 'http://schemas.openxmlformats.org/package/2006/content-types';
const xml = value => Array.from(String(value)).filter(character => {
  const code = character.codePointAt(0);
  return code === 9 || code === 10 || code === 13 || code >= 32 && code < 0xD800 ||
    code >= 0xE000 && code < 0xFFFE || code > 0xFFFF;
}).join('').replace(/_x[\da-f]{4}_/gi, match => '_x005F_' + match.slice(1))
  .replace(/[&<>"'\r]/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;','\r':'&#13;'})[character]);

export function columnName(index) {
  let result = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    result = String.fromCharCode(65 + (n - 1) % 26) + result;
  }
  return result;
}

export function typedValue(text, type) {
  if (type === 'text') return {value: text};
  if (type === 'date') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (match) {
      const [, year, month, day] = match.map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));
      if (year >= 1901 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
        return {value: date.getTime() / 86400000 + 25569, style: 2};
      }
    }
    throw new Error('Ngày cần có dạng YYYY-MM-DD và từ năm 1901.');
  }
  const numeric = type === 'percent' && text.endsWith('%') ? text.slice(0, -1) : text;
  if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(numeric) || numeric.replace(/[^0-9]/g, '').length > 15) {
    throw new Error('Dùng dấu chấm cho phần thập phân, tối đa 15 chữ số. Mã có số 0 đầu phải giữ dạng chữ.');
  }
  return {value: Number(numeric) / (type === 'percent' ? 100 : 1), style: type === 'percent' ? 1 : 0};
}

function cell(ref, entry) {
  if (typeof entry.value === 'number') {
    return '<c r="' + ref + '" s="' + (entry.style || 0) + '"><v>' + entry.value + '</v></c>';
  }
  return '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + xml(entry.value) + '</t></is></c>';
}

function worksheet(rows, merges = []) {
  return '<worksheet xmlns="' + spreadsheet + '"><sheetData>' + rows.map((row, i) =>
    '<row r="' + (i + 1) + '">' + row.join('') + '</row>').join('') + '</sheetData>' +
    (merges.length ? '<mergeCells>' + merges.map(ref => '<mergeCell ref="' + ref + '"/>').join('') + '</mergeCells>' : '') +
    '</worksheet>';
}

export async function exportWorkbook(Zip, filename, tables) {
  const zip = new Zip();
  const textRow = values => values.map(value => ({value}));
  const refs = [textRow(['Tệp PDF','Sheet','Ô','Trang PDF','X (pt)','Y (pt)','Rộng (pt)','Cao (pt)','OCR (%)','Cần kiểm tra','Chữ nhận diện','Đã chỉnh'])];
  const sheetNames = ['Nguồn'];
  for (const [index, table] of tables.entries()) {
    const name = 'Trang ' + table.page + ' bảng ' + table.number;
    sheetNames.push(name);
    const merges = [];
    const rows = table.rows.map((row, r) => {
      return row.map((entry, j) => {
        const {x, y, w:width, h:height, column, rowspan} = table.cells[r][j];
        const ref = columnName(column) + (r + 1);
        const span = table.spans[r][j];
        if (span > 1 || rowspan > 1) merges.push(ref + ':' + columnName(column + span - 1) + (r + rowspan));
        refs.push(textRow([filename, name, ref, table.page, x.toFixed(1), y.toFixed(1), width.toFixed(1), height.toFixed(1),
          entry.score === null ? '' : Math.round(entry.score), entry.uncertain ? 'Có' : '', entry.original,
          entry.text !== entry.original || entry.type !== 'text' ? 'Có' : '']));
        try {
          return cell(ref, typedValue(entry.text, entry.type));
        } catch (error) {
          throw new Error(name + ', ô ' + ref + '. ' + error.message);
        }
      });
    });
    zip.file('xl/worksheets/sheet' + (index + 2) + '.xml', worksheet(rows, merges));
  }
  zip.file('xl/worksheets/sheet1.xml', worksheet(refs.map((row, i) => row.map((entry, j) => cell(columnName(j) + (i + 1), entry)))));
  const style = '<styleSheet xmlns="' + spreadsheet + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/>' +
    '<xf xfId="0" numFmtId="10" applyNumberFormat="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  zip.file('xl/styles.xml', style);
  zip.file('xl/workbook.xml', '<workbook xmlns="' + spreadsheet + '" xmlns:r="' + relationships + '"><sheets>' +
    sheetNames.map((name, i) => '<sheet name="' + xml(name) + '" sheetId="' + (i + 1) +
      '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>');
  const relation = (id, type, target) => '<Relationship Id="' + id + '" Type="' + relationships + '/' + type + '" Target="' + target + '"/>';
  const rels = inner => '<Relationships xmlns="' + packageRelationships + '">' + inner + '</Relationships>';
  zip.file('_rels/.rels', rels(relation('rId1', 'officeDocument', 'xl/workbook.xml')));
  zip.file('xl/_rels/workbook.xml.rels', rels(sheetNames.map((_, i) =>
    relation('rId' + (i + 1), 'worksheet', 'worksheets/sheet' + (i + 1) + '.xml')).join('') +
    relation('rIdStyles', 'styles', 'styles.xml')));
  const override = (part, type) => '<Override PartName="/xl/' + part + '" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.' + type + '+xml"/>';
  zip.file('[Content_Types].xml', '<Types xmlns="' + contentTypes + '">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    override('workbook.xml', 'sheet.main') + override('styles.xml', 'styles') + sheetNames.map((_, i) =>
      override('worksheets/sheet' + (i + 1) + '.xml', 'worksheet')).join('') + '</Types>');
  return zip.generateAsync({
    type: 'blob', compression: 'DEFLATE',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
