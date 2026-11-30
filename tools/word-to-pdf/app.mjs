const file = document.querySelector('#file');
const settings = document.querySelector('#settings');
const convert = document.querySelector('#convert');
const print = document.querySelector('#print');
const preview = document.querySelector('#preview');
const status = document.querySelector('#status');
const printSizes = document.head.appendChild(document.createElement('style'));

file.addEventListener('change', () => {
  preview.replaceChildren();
  preview.hidden = print.hidden = true;
  settings.disabled = !file.files.length;
  status.textContent = file.files.length ? 'Bấm Xem trước để dựng tài liệu.' : 'Chọn một tệp để bắt đầu.';
});

async function normalizePageSections(zip) {
  const entry = zip.file('word/document.xml');
  const source = new DOMParser().parseFromString(await entry.async('string'), 'application/xml');
  const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const body = source.getElementsByTagNameNS(word, 'body')[0];
  if (!body) return false;
  const child = (node, name) => [...(node?.children || [])].find(element =>
    element.namespaceURI === word && element.localName === name);
  const paragraphs = [...body.children].filter(element => element.namespaceURI === word && element.localName === 'p');
  const transitions = paragraphs.map(paragraph => ({paragraph, properties:child(child(paragraph, 'pPr'), 'sectPr')}))
    .filter(({properties}) => properties);
  if (!transitions.length) return false;
  let changed = false;
  const inherited = new Map();
  const sections = [...transitions.map(item => item.properties), child(body, 'sectPr')];
  sections.forEach((section, index) => {
    if (!section) return;
    for (const tag of ['headerReference', 'footerReference']) {
      for (const kind of ['default', 'first', 'even']) {
        const key = tag + ':' + kind;
        const defined = [...section.children].find(element => element.namespaceURI === word &&
          element.localName === tag && element.getAttributeNS(word, 'type') === kind);
        if (defined) inherited.set(key, defined);
        else if (inherited.has(key)) {
          section.prepend(inherited.get(key).cloneNode(true));
          changed = true;
        }
      }
    }
    const next = sections[index + 1];
    const type = next && child(next, 'type')?.getAttributeNS(word, 'val');
    const paragraph = transitions[index]?.paragraph;
    if (!paragraph || type && type !== 'nextPage') return;
    const existing = [...paragraph.getElementsByTagNameNS(word, 'br')].some(node =>
      node.getAttributeNS(word, 'type') === 'page');
    if (existing) return;
    const run = source.createElementNS(word, 'w:r');
    const br = source.createElementNS(word, 'w:br');
    br.setAttributeNS(word, 'w:type', 'page');
    run.append(br);
    paragraph.append(run);
    changed = true;
  });
  if (changed) zip.file(entry.name, new XMLSerializer().serializeToString(source));
  return changed;
}

async function readDocx(input) {
  if (!/\.docx$/i.test(input.name) || input.size > 20 * 1024 ** 2) {
    throw new Error('Hãy chọn tệp DOCX tối đa 20 MB.');
  }
  const bytes = await input.arrayBuffer();
  const zip = await JSZip.loadAsync(bytes);
  const entries = Object.values(zip.files).filter(entry => !entry.dir);
  const expanded = entries.reduce((size, entry) => size + entry._data.uncompressedSize, 0);
  if (entries.length > 2500 || expanded > 80 * 1024 ** 2) {
    throw new Error('Tài liệu có quá nhiều thành phần hoặc vượt 80 MB sau khi giải nén.');
  }
  if (!zip.file('word/document.xml') || !zip.file('[Content_Types].xml')) {
    throw new Error('Không tìm thấy nội dung Word trong tệp DOCX.');
  }
  for (const entry of entries.filter(item => item.name.endsWith('.rels'))) {
    const xml = new DOMParser().parseFromString(await entry.async('string'), 'application/xml');
    if ([...xml.getElementsByTagNameNS('*', 'Relationship')].some(rel =>
      rel.getAttribute('TargetMode') === 'External' && !rel.getAttribute('Type')?.endsWith('/hyperlink'))) {
      throw new Error('Tệp có tài nguyên liên kết bên ngoài. Hãy nhúng tài nguyên vào Word trước khi chuyển.');
    }
  }
  const watermarks = [];
  const vml = 'urn:schemas-microsoft-com:vml';
  for (const entry of entries.filter(item => /^word\/header[^/]*\.xml$/i.test(item.name))) {
    const xml = new DOMParser().parseFromString(await entry.async('string'), 'application/xml');
    let changed = false;
    for (const shape of xml.getElementsByTagNameNS(vml, 'shape')) {
      if (!/watermark/i.test(shape.getAttribute('id') || '')) continue;
      const path = shape.getElementsByTagNameNS(vml, 'textpath')[0];
      const text = path?.getAttribute('string')?.trim();
      if (!text) continue;
      const style = shape.getAttribute('style') || '';
      const angle = /(?:^|;)\s*rotation\s*:\s*(-?\d+(?:\.\d+)?)\s*(?:;|$)/i.exec(style);
      const color = shape.getAttribute('fillcolor') || '';
      const size = /font-size\s*:\s*(\d+(?:\.\d+)?)pt/i.exec(path.getAttribute('style') || '');
      const width = /(?:^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)pt/i.exec(style);
      if (/url\s*\(/i.test(style)) continue;
      shape.setAttribute('style', style + ';--maxngo-watermark:' + (watermarks.length + 1));
      watermarks.push({text, angle:Number(angle?.[1] || 0),
        color:/^#[\da-f]{6}$/i.test(color) ? color : '#c5c5c5',
        size:Math.min(150, Math.max(10, Number(size?.[1] || 42))),
        width:Math.min(1000, Number(width?.[1] || 400))});
      changed = true;
    }
    if (changed) zip.file(entry.name, new XMLSerializer().serializeToString(xml));
  }
  const sectionsChanged = await normalizePageSections(zip);
  return {data:watermarks.length || sectionsChanged ? await zip.generateAsync({type:'arraybuffer'}) : bytes, watermarks};
}

function drawWatermarks(watermarks) {
  let rendered = 0;
  for (const source of preview.querySelectorAll('header svg')) {
    const id = Number(source.style.getPropertyValue('--maxngo-watermark'));
    const mark = watermarks[id - 1];
    const page = source.closest('section.maxngo-docx');
    if (!mark || !page) continue;
    const text = document.createElement('span');
    text.className = 'word-watermark';
    text.textContent = mark.text;
    text.style.color = mark.color;
    text.style.fontSize = mark.size + 'pt';
    text.style.maxWidth = mark.width + 'pt';
    text.style.transform = 'translate(-50%, -50%) rotate(' + mark.angle + 'deg)';
    page.prepend(text);
    source.remove();
    rendered++;
  }
  return rendered;
}

convert.addEventListener('click', async () => {
  file.disabled = settings.disabled = true;
  preview.hidden = print.hidden = true;
  preview.replaceChildren();
  printSizes.textContent = '';
  status.textContent = 'Đang dựng tài liệu…';
  try {
    const {data, watermarks} = await readDocx(file.files[0]);
    await docx.renderAsync(data, preview, undefined, {
      className: 'maxngo-docx', breakPages: true, renderAltChunks: false, useBase64URL: true,
      renderHeaders: true, renderFooters: true, renderFootnotes: true, renderEndnotes: true,
      ignoreLastRenderedPageBreak: false, hideWrapperOnPrint: true,
    });
    preview.querySelectorAll('a[href]').forEach(anchor => anchor.removeAttribute('href'));
    const watermarkCount = drawWatermarks(watermarks);
    const pages = [...preview.querySelectorAll('.maxngo-docx-wrapper > section')];
    if (!pages.length) throw new Error('Không dựng được trang từ DOCX.');
    const sizes = new Map();
    for (const page of pages) {
      const size = page.style.width + ' ' + page.style.minHeight;
      if (!/^\d+(\.\d+)?pt \d+(\.\d+)?pt$/.test(size)) continue;
      if (!sizes.has(size)) sizes.set(size, 'docx' + sizes.size);
      page.style.page = sizes.get(size);
    }
    printSizes.textContent = '@page { margin: 0; }\n' +
      [...sizes].map(([size, name]) => '@page ' + name + ' { size: ' + size + '; }').join('\n');
    preview.hidden = false;
    await document.fonts.ready;
    await Promise.all([...preview.querySelectorAll('img')].map(img => img.decode().catch(() => {})));
    print.hidden = false;
    const flowsAcrossPages = pages.some(page => {
      const nominalHeight = Number.parseFloat(getComputedStyle(page).minHeight);
      return Number.isFinite(nominalHeight) && page.offsetHeight > nominalHeight + 3;
    });
    status.textContent = 'Đã dựng ' + pages.length + ' phần trang. Hãy kiểm tra phân trang và ảnh trong hộp thoại in.' +
      (watermarkCount ? ' Dấu chìm chữ được dựng lại. Hãy đối chiếu vị trí và phông chữ với bản gốc.' : '') +
      (flowsAcrossPages ? ' Có phần tự tràn sang trang in tiếp theo. Hãy kiểm tra vị trí ngắt và đầu/chân trang ở các trang đó.' : '');
  } catch (error) {
    preview.hidden = print.hidden = true;
    preview.replaceChildren();
    status.textContent = 'Không mở được DOCX. ' + error.message;
  } finally {
    file.disabled = settings.disabled = false;
  }
});

print.addEventListener('click', () => window.print());
