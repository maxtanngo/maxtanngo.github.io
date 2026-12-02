/* MaxNgo study library: filters progressively enhance server-rendered links. */
(function (global) {
  'use strict';
  function normalize(value) {
    return String(value || '').toLocaleLowerCase('vi').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
  }
  function matches(item, filters) {
    return (!filters.grade || String(item.grade) === String(filters.grade)) &&
      (!filters.subject || item.subject === filters.subject) &&
      (!filters.semester || String(item.semester) === String(filters.semester)) &&
      (!filters.kind || item.kind === filters.kind) &&
      (!filters.q || normalize(item.search).includes(normalize(filters.q)));
  }
  function validPage(value, total) {
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= total ? n : null;
  }
  const api = { normalize, matches, validPage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!global.document) return;
  const document = global.document;
  const filter = document.querySelector('[data-library-filter]');
  if (filter) {
    const params = { grade: 'lop', subject: 'mon', semester: 'hoc-ky', kind: 'loai', q: 'q' };
    const fields = {};
    const cards = Array.from(document.querySelectorAll('[data-library-card]'));
    const groups = Array.from(document.querySelectorAll('[data-grade-group]'));
    const count = document.querySelector('[data-result-count]');
    const empty = document.querySelector('[data-library-empty]');
    const emptyTitle = document.querySelector('[data-empty-title]');
    const emptyText = document.querySelector('[data-empty-text]');
    const isHub = filter.dataset.libraryFilter === 'hub';
    Object.keys(params).forEach(key => { fields[key] = filter.elements.namedItem(key); });
    function readState() {
      return Object.fromEntries(Object.entries(fields).map(([key,field]) => [key, field ? field.value : '']));
    }
    function applyStateFromUrl() {
      const url = new URL(global.location.href);
      Object.entries(fields).forEach(([key,field]) => {
        if (!field) return;
        const value = url.searchParams.get(params[key]) || '';
        const allowed = Array.from(field.options || []).map(option => option.value);
        field.value = key === 'q' ? value.slice(0,160) : (allowed.includes(value) ? value : '');
      });
    }
    function update(writeUrl) {
      const state = readState();
      let visible = 0;
      for (const card of cards) {
        const item = {grade:card.dataset.grade, subject:card.dataset.subject, semester:card.dataset.semester, kind:card.dataset.kind, search:card.dataset.search};
        // The hub card covers grades 1–9; the collection page filters individual PDFs.
        const effective = isHub ? {...state, grade:'', kind:''} : state;
        const gradeMatch = !isHub || !state.grade || String(card.dataset.grades || '').split(',').includes(state.grade);
        card.hidden = !gradeMatch || !matches(item,effective);
        if (!card.hidden) {
          visible++;
          if (isHub) {
            const link = card.querySelector('[data-collection-link]');
            const href = new URL(link.dataset.baseUrl,global.location.origin);
            if (state.grade) href.searchParams.set('lop',state.grade);
            if (state.q) href.searchParams.set('q',state.q);
            link.href = href.pathname + href.search;
          }
        }
      }
      groups.forEach(group => { group.hidden = !Array.from(group.querySelectorAll('[data-library-card]')).some(card => !card.hidden); });
      count.textContent = isHub ? visible + ' bộ tài liệu phù hợp' : visible + ' tài liệu phù hợp';
      empty.hidden = visible > 0;
      if (!visible) {
        const planned = isHub && !cards.some(card => matches({subject:card.dataset.subject,semester:card.dataset.semester,search:card.dataset.search},{subject:state.subject,semester:state.semester}));
        emptyTitle.textContent = planned ? 'Bộ tài liệu này chưa được phát hành' : 'Chưa tìm thấy tài liệu phù hợp';
        emptyText.textContent = planned ? 'Chưa có bộ tài liệu được phát hành cho môn học hoặc học kỳ này. Hãy chọn tài liệu hiện có; nội dung mới sẽ được bổ sung khi hoàn thành.' : 'Thử chọn lớp khác, bỏ bớt bộ lọc hoặc tìm bằng từ khóa ngắn hơn.';
      }
      document.querySelectorAll('[data-grade-link]').forEach(link => {
        if (link.dataset.gradeLink === state.grade) link.setAttribute('aria-current','true');
        else link.removeAttribute('aria-current');
      });
      if (writeUrl) {
        const url = new URL(global.location.href);
        Object.entries(params).forEach(([key,param]) => {
          if (fields[key] && state[key]) url.searchParams.set(param,state[key]);
          else url.searchParams.delete(param);
        });
        url.hash = '';
        global.history.replaceState(null,'',url.pathname+url.search);
      }
    }
    filter.addEventListener('submit',e => { e.preventDefault(); update(true); });
    filter.addEventListener('input',() => update(true));
    filter.addEventListener('change',() => update(true));
    document.querySelectorAll('[data-reset-filters]').forEach(button => button.addEventListener('click',() => {
      filter.reset();update(true);fields.q?.focus();
    }));
    document.querySelectorAll('[data-grade-link]').forEach(link => link.addEventListener('click',e => {
      if (!fields.grade || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();fields.grade.value=link.dataset.gradeLink;update(true);
      document.querySelector('[data-result-count]').scrollIntoView({block:'start'});
    }));
    global.addEventListener('popstate',() => {applyStateFromUrl();update(false);});
    applyStateFromUrl();update(false);filter.hidden=false;
    document.querySelectorAll('[data-reset-filters]').forEach(b => b.hidden=false);
  }
  const viewer = document.querySelector('[data-pdf-reader]');
  if (viewer) {
    const source = document.getElementById('reader-data');
    let data;
    try { data = JSON.parse(source.textContent); } catch (_) { return; }
    if (!Array.isArray(data.previews) || !data.previews.length) return;
    const image = viewer.querySelector('[data-page-image]');
    const previous = viewer.querySelector('[data-page-previous]');
    const next = viewer.querySelector('[data-page-next]');
    const number = viewer.querySelector('[data-page-number]');
    const status = viewer.querySelector('[data-page-status]');
    const error = viewer.querySelector('[data-page-error]');
    const stage = viewer.querySelector('[data-page-stage]');
    const zoom = viewer.querySelector('[data-page-zoom]');
    let current = 1;
    function render() {
      previous.disabled=current===1;next.disabled=current===data.previews.length;number.value=current;
      image.alt = 'Trang '+current+' / '+data.previews.length+' — '+data.title;
      error.hidden=true;image.hidden=false;
      status.textContent='Đang tải trang '+current+'…';
      image.src=data.previews[current-1];
      stage.scrollTop=0;stage.scrollLeft=0;
    }
    image.addEventListener('load',() => {status.textContent='Đang xem trang '+current+' / '+data.previews.length+'. Bản xem trước có đầy đủ các trang của PDF.';});
    image.addEventListener('error',() => {image.hidden=true;error.hidden=false;status.textContent='Không tải được ảnh trang '+current+'. Bạn vẫn có thể mở hoặc tải bản PDF.';});
    previous.addEventListener('click',() => {if(current>1){current--;render();}});
    next.addEventListener('click',() => {if(current<data.previews.length){current++;render();}});
    function changePage(){const parsed=validPage(number.value,data.previews.length);if(parsed===null){number.value=current;status.textContent='Nhập số trang từ 1 đến '+data.previews.length+'.';return;}current=parsed;render();}
    number.addEventListener('change',changePage);
    number.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();changePage();}});
    zoom.addEventListener('click',()=>{const enlarged=stage.classList.toggle('zoomed');zoom.setAttribute('aria-pressed',String(enlarged));zoom.textContent=enlarged?'Vừa khung':'Phóng to';});
    stage.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'&&current>1){e.preventDefault();current--;render();}
      if(e.key==='ArrowRight'&&current<data.previews.length){e.preventDefault();current++;render();}
    });
    viewer.querySelectorAll('[data-reader-controls]').forEach(control=>control.hidden=false);
    // First image is already server-rendered for no-JavaScript access.
    previous.disabled=true;next.disabled=data.previews.length===1;
    if(image.complete&&image.naturalWidth>0)status.textContent='Đang xem trang 1 / '+data.previews.length+'.';
  }
})(typeof window !== 'undefined' ? window : globalThis);
