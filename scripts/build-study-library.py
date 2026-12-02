#!/usr/bin/env python3
"""Generate the static MaxNgo study library from library.json; no network needed."""
import html,json,re,sys,zipfile
from datetime import date
from pathlib import Path
ROOT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]
LIB=ROOT/'hoc-tap/tai-lieu'
BASE='/hoc-tap/tai-lieu/'
DATA=json.loads((LIB/'library.json').read_text())
DOCS=[d for d in DATA['documents'] if d['status']=='published']
COLLECTIONS=[c for c in DATA['collections'] if c['status']=='published']
SUBJECTS={s['id']:s['name'] for s in DATA['subjects']}
BY_COLLECTION={c['id']:c for c in COLLECTIONS}
FEATURED=BY_COLLECTION.get(DATA.get('featuredCollectionId'),COLLECTIONS[0])
def semester_label(number):return 'Học kỳ '+('I' if number==1 else 'II')
def collection_label(c):return SUBJECTS[c['subject']]+' '+semester_label(c['semester']).lower()
def collection_docs(c):return [d for d in DOCS if d['collectionId']==c['id']]
def updated(docs):return date.fromisoformat(max(d['updated'] for d in docs)).strftime('%d/%m/%Y')
assert len({d['id'] for d in DOCS})==len(DOCS)
for document in DOCS:
 assert document['collectionId'] in BY_COLLECTION
 c=BY_COLLECTION[document['collectionId']]
 assert document['subject']==c['subject'] and document['semester']==c['semester']
 assert document['subject'] in SUBJECTS
 for key in ['reader','pdf','cover']:
  assert document[key].startswith(BASE) and '..' not in document[key].split('/')
E=lambda x:html.escape(str(x),quote=True)
def dump(x):return json.dumps(x,ensure_ascii=False).replace('</','<\\/')
header=re.search(r'<header class="maxngo-header">[\s\S]*?</header>',(ROOT/'hoc-tap/index.html').read_text()).group()
footer='<footer class="footer"><div class="wrap"><span>MaxNgo · Tài liệu học tập miễn phí cho học sinh và phụ huynh.</span><div><a href="/hoc-tap/">Học tập</a><a href="/about/">Về MaxNgo</a><a href="/privacy/">Quyền riêng tư</a></div></div></footer>'
def shell(title,description,url,body,structured=None):
 return f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)} | MaxNgo</title><meta name="description" content="{E(description)}"><link rel="canonical" href="https://maxngo.io.vn{E(url)}"><meta name="theme-color" content="#075f63"><meta property="og:type" content="website"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(description)}"><meta property="og:url" content="https://maxngo.io.vn{E(url)}"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="/assets/site-navigation.css?v=20261113"><link rel="stylesheet" href="{BASE}assets/library.css?v=1.0"><script defer src="/assets/site-navigation.js?v=20261113"></script><script defer src="{BASE}assets/library.js?v=1.0"></script>{'<script type="application/ld+json">'+dump(structured)+'</script>' if structured else ''}</head><body class="maxngo-has-navigation"><a class="skip" href="#noi-dung">Bỏ qua điều hướng</a>{header}{body}{footer}</body></html>'''
def write(url,content):
 p=ROOT/url.lstrip('/')/'index.html';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(content)
def crumbs(extra=()):
 parts=[('<a href="/">Trang chủ</a>'),('<a href="/hoc-tap/">Học tập</a>')]
 if extra:parts.append(f'<a href="{BASE}">Tài liệu ôn tập</a>')
 else:parts.append('<span aria-current="page">Tài liệu ôn tập</span>')
 for name,url in extra:parts.append(f'<a href="{E(url)}">{E(name)}</a>' if url else f'<span aria-current="page">{E(name)}</span>')
 return '<nav class="crumbs" aria-label="Đường dẫn">'+'<span aria-hidden="true">/</span>'.join(parts)+'</nav>'
def book_art(subject="Toán học",semester=1):
 return '<div class="book" aria-hidden="true"><p>HỌC CÙNG MAXNGO</p><strong>'+E(subject)+'<br>'+semester_label(semester)+'</strong><small>Ghi nhớ · Tự luyện · Lời giải</small><svg viewBox="0 0 240 80" fill="none" stroke="#075f63" stroke-width="2.5"><rect x="8" y="16" width="48" height="48"/><path d="M85 64 L112 16 L139 64 Z"/><circle cx="194" cy="40" r="25"/></svg></div>'
def stats(docs=None):
 docs=DOCS if docs is None else docs
 return '<div class="stats" aria-label="Thông tin bộ tài liệu">'+''.join(f'<div class="stat"><b>{a}</b><span>{b}</span></div>' for a,b in [('Miễn phí','xem và tải PDF'),(len({d['grade'] for d in docs}),'khối lớp'),(len(docs),'tài liệu có lời giải'),(sum(d['questions'] for d in docs),'câu tự luyện')])+'</div>'
def filters(hub=False,docs=None):
 docs=DOCS if docs is None else docs
 label='hub' if hub else 'collection'
 fields='<div class="field"><label for="search">Tìm tài liệu</label><input id="search" name="q" type="search" placeholder="Tên tài liệu hoặc chủ đề…" maxlength="160" autocomplete="off"></div>'
 if hub:
  fields+='<div class="field"><label for="subject">Môn học</label><select id="subject" name="subject"><option value="">Tất cả môn</option>'+''.join(f'<option value="{s["id"]}">{E(s["name"])}'+(' — chưa phát hành' if not any(c['subject']==s['id'] for c in COLLECTIONS) else '')+'</option>' for s in DATA['subjects'])+'</select></div>'
  fields+='<div class="field"><label for="semester">Học kỳ</label><select id="semester" name="semester"><option value="">Tất cả học kỳ</option>'+''.join(f'<option value="{sem["id"]}">{E(sem["name"])}'+(' — chưa phát hành' if not any(c['semester']==sem['id'] for c in COLLECTIONS) else '')+'</option>' for sem in DATA['semesters'])+'</select></div>'
 fields+='<div class="field"><label for="grade">Lớp học</label><select id="grade" name="grade"><option value="">Tất cả lớp</option>'+''.join(f'<option value="{g}">Lớp {g}</option>' for g in range(1,10))+'</select></div>'
 if not hub:fields+='<div class="field"><label for="kind">Loại tài liệu</label><select id="kind" name="kind"><option value="">Tất cả loại</option><option value="so-tay">Sổ tay kiến thức</option><option value="ba-de">Ba đề tự luyện</option></select></div>'
 return f'<form class="filters {"" if hub else "collection-filters"}" data-library-filter="{label}" role="search" aria-label="Lọc tài liệu" hidden>{fields}</form><div class="filter-summary"><p data-result-count role="status" aria-live="polite">{len(COLLECTIONS) if hub else len(docs)} {"bộ tài liệu" if hub else "tài liệu"} phù hợp</p><button class="reset" type="button" data-reset-filters hidden>Xóa bộ lọc</button></div>'
def empty():return '<div class="empty" data-library-empty hidden><h3 data-empty-title>Chưa tìm thấy tài liệu phù hợp</h3><p data-empty-text>Thử đổi lớp hoặc từ khóa tìm kiếm.</p><button class="btn" type="button" data-reset-filters>Xem tài liệu hiện có</button></div>'
def guide():return '''<section class="learning-guide" aria-labelledby="learning-guide-title"><h2 id="learning-guide-title">Một buổi ôn tập, ba bước nhỏ</h2><div class="guide-grid"><div><b>01 · Chọn đúng phần đang học</b><p>Xem mục lục và các trang trước khi tải. Đối chiếu chủ đề với tiến độ trên lớp của con.</p></div><div><b>02 · Tự làm trước khi xem lời giải</b><p>Mỗi lần ôn 15–25 phút. Người lớn có thể đọc đề cho học sinh lớp 1–2.</p></div><div><b>03 · Hiểu lại câu làm sai</b><p>Đáp án nằm ở cuối tài liệu. Ghi lại bước còn vướng rồi làm lại bằng cách của mình.</p></div></div></section>'''
def faq():return '''<section class="faq"><h2>Phụ huynh thường hỏi</h2><details><summary>Tôi có cần tài khoản để xem và tải không?</summary><p>Không. Có thể xem trước và tải PDF miễn phí, không cần đăng ký hay cung cấp số điện thoại.</p></details><details><summary>Có thể xem toàn bộ trang trước khi tải không?</summary><p>Có. Mỗi tài liệu có trang xem trước với nút chuyển trang và phóng to. Bạn cũng có thể mở PDF gốc trong trình duyệt.</p></details><details><summary>Bộ này đã đầy đủ mọi nội dung học kỳ I chưa?</summary><p>Chưa. Phiên bản V1 là bộ tuyển chọn theo chủ đề, có sổ tay và bài tự luyện. Phạm vi từng tài liệu được ghi rõ; cần đối chiếu với chương trình và tiến độ học của trường.</p></details><details><summary>Tải về iPhone như thế nào?</summary><p>Chọn Tải PDF. Nếu trình duyệt mở tài liệu trước, dùng nút Chia sẻ rồi chọn Lưu vào Tệp. Sau đó có thể mở lại và in khi cần.</p></details></section>'''
def scope_notice(c=None):
 c=FEATURED if c is None else c
 note=c.get('scopeNote','Xem các chủ đề và bản xem trước để chọn phần phù hợp với tiến độ học trên lớp.')
 return '<p class="notice"><strong>Phạm vi tài liệu:</strong> '+E(note)+'</p>'
def cover(d):
 target=ROOT/d['cover'].lstrip('/');target.parent.mkdir(parents=True,exist_ok=True)
 kind='SỔ TAY' if d['kind']=='so-tay' else 'TỰ LUYỆN'
 color='#075f63' if d['kind']=='so-tay' else '#354c31'
 svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480" viewBox="0 0 360 480"><rect width="360" height="480" rx="8" fill="#fff"/><rect width="12" height="480" fill="{color}"/><text x="36" y="50" font-family="Arial,sans-serif" font-weight="700" font-size="22" fill="{color}">MaxNgo</text><path d="M36 72H324" stroke="#ccdacf"/><text x="36" y="119" font-family="Arial,sans-serif" font-size="14" fill="#5c7065">{E(semester_label(d['semester']).upper()+' · '+SUBJECTS[d['subject']].upper())}</text><text x="36" y="170" font-family="Arial,sans-serif" font-size="31" font-weight="700" fill="{color}">{kind}</text><text x="36" y="242" font-family="Arial,sans-serif" font-size="56" font-weight="700" fill="#183b36">Lớp {d['grade']}</text><g stroke="{color}" stroke-width="3" fill="none"><rect x="38" y="293" width="58" height="58"/><path d="M126 351L160 292L194 351Z"/><circle cx="259" cy="322" r="31"/></g><text x="36" y="406" font-family="Arial,sans-serif" font-size="15" fill="#536d60">{d['pages']} trang · Có lời giải</text><text x="36" y="442" font-family="Arial,sans-serif" font-size="12" fill="#536d60">Ôn tập theo chủ đề · Phiên bản {E(d['version'])}</text></svg>'''
 target.write_text(svg)
def doc_card(d):
 search=' '.join([d['title'],f'lớp {d["grade"]}',SUBJECTS[d['subject']]+' '+semester_label(d['semester']),*d['topics']])
 kind='Sổ tay kiến thức' if d['kind']=='so-tay' else 'Ba đề tự luyện'
 topic=' · '.join(d['topics'][:2]) if d['kind']=='so-tay' else 'Ba lượt tự luyện, lời giải tách riêng để tự đối chiếu.'
 return f'''<article class="doc-card" data-library-card data-grade="{d['grade']}" data-subject="{d['subject']}" data-semester="{d['semester']}" data-kind="{d['kind']}" data-search="{E(search)}"><img class="doc-cover" src="{d['cover']}" alt="" width="360" height="480" loading="lazy" decoding="async"><div class="doc-info"><div class="tags"><span class="tag">{kind}</span><span class="tag light">Có lời giải</span></div><h3><a href="{d['reader']}">{E(d['title'])}</a></h3><p class="meta">{d['pages']} trang · {d['questions']} câu · {round(d['bytes']/1024)} KB · V{d['version']}</p><p class="topic">{E(topic)}</p><div class="actions"><a class="btn small" href="{d['reader']}" aria-label="Xem trước {E(d['title'])}">Xem trước</a><a class="btn secondary small" href="{d['pdf']}" download="{d['id']}-v{d['version']}.pdf" aria-label="Tải miễn phí {E(d['title'])}">Tải PDF ↓</a></div></div></article>'''
def bundle_url(c,grade=None):
 docs=[d for d in collection_docs(c) if grade is None or d['grade']==grade]
 stamp=max(d['updated'] for d in docs).replace('-','')
 suffix=f'lop-{grade}' if grade is not None else 'tron-bo'
 url=BASE+f'files/{c["id"]}/{suffix}-{stamp}.zip'
 target=ROOT/url.lstrip('/');target.parent.mkdir(parents=True,exist_ok=True)
 day=date.fromisoformat(max(d['updated'] for d in docs))
 def add(archive,name,content):
  info=zipfile.ZipInfo(name,(day.year,day.month,day.day,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;archive.writestr(info,content)
 with zipfile.ZipFile(target,'w') as archive:
  for d in docs:add(archive,f'{d["id"]}-v{d["version"]}.pdf',(ROOT/d['pdf'].lstrip('/')).read_bytes())
  note=c['title']+'\nBiên tập và thiết kế: MaxNgo\n\n'+c.get('scopeNote','')+'\n\n'+ '\n'.join(d['title']+' · '+str(d['pages'])+' trang · V'+d['version'] for d in docs)
  add(archive,'Doc_truoc_khi_hoc.txt',note.encode('utf-8'))
 return url
# Hub: every published subject/semester collection is rendered from the catalog.
def collection_card(c):
 docs=collection_docs(c);grades=sorted({d['grade'] for d in docs})
 search=c['title']+' '+' '.join(d['title']+' '+' '.join(d['topics']) for d in docs)
 art=book_art(SUBJECTS[c['subject']],c['semester'])
 return f'''<article class="collection-card" data-library-card data-subject="{c['subject']}" data-semester="{c['semester']}" data-grades="{','.join(map(str,grades))}" data-grade="" data-kind="" data-search="{E(search)}"><div class="collection-graphic">{art}</div><div class="collection-copy"><div class="tags"><span class="tag">{E(SUBJECTS[c['subject']])}</span><span class="tag">{semester_label(c['semester'])}</span><span class="tag light">{E(c.get('badge','Miễn phí'))}</span></div><h3>{E(c['title'])}</h3><p>{E(c['description'])}</p><div class="tags"><span class="pill">Lớp {grades[0]}–{grades[-1]}</span><span class="pill">{len(docs)} PDF</span><span class="pill">{sum(d['questions'] for d in docs)} câu tự luyện</span></div>{scope_notice(c)}<a class="btn" data-collection-link data-base-url="{c['url']}" href="{c['url']}">Chọn lớp và xem tài liệu →</a></div></article>'''
hero='<section class="hero"><div><p class="eyebrow">Học liệu dành cho cả gia đình</p><h1>Tài liệu ôn tập.<br>Chọn đúng phần,<br>học thật chắc.</h1><p class="intro">Tìm theo môn học, học kỳ và lớp. Xem từng trang, chọn phần phù hợp rồi tải PDF miễn phí để cùng con ôn tập.</p><div class="actions"><a class="btn" href="#bo-suu-tap">Chọn tài liệu <span aria-hidden="true">↓</span></a><a class="text-link" href="'+FEATURED['url']+'">Mở bộ '+E(collection_label(FEATURED))+'</a></div></div><div class="hero-art">'+book_art(SUBJECTS[FEATURED['subject']],FEATURED['semester'])+'</div></section>'
roadmap='<section class="next-chapter" aria-label="Định hướng bổ sung"><div><p class="eyebrow">Học kỳ tiếp theo</p><h2>Học kỳ II</h2><p>Ưu tiên bổ sung tiếp các bộ ôn tập học kỳ II theo từng lớp. Tài liệu mới sẽ có cùng cách xem trước và tải miễn phí.</p></div><div><p class="eyebrow">Mở rộng môn học</p><h2>Thêm môn, vẫn dễ tìm</h2><p>Danh mục được tổ chức theo môn và học kỳ để có thể bổ sung Tiếng Việt / Ngữ văn, Tiếng Anh và các môn khác khi hoàn thành.</p></div></section>'
body='<main class="wrap" id="noi-dung">'+crumbs()+hero+stats()+'<section id="bo-suu-tap"><div class="section-head"><h2>Bộ tài liệu ôn tập</h2><p>Xem trước miễn phí · Không cần tài khoản</p></div>'+filters(True)+''.join(collection_card(c) for c in COLLECTIONS)+empty()+'</section>'+roadmap+guide()+faq()+'</main>'
write(BASE,shell('Tài liệu ôn tập miễn phí','Tài liệu ôn tập MaxNgo theo môn, học kỳ và lớp. Xem trước từng trang và tải PDF miễn phí.',BASE,body))
# Collection pages.
for collection in COLLECTIONS:
 cdocs=collection_docs(collection);grades=sorted({d['grade'] for d in cdocs})
 cards=''
 for g in grades:
  docs=[d for d in cdocs if d['grade']==g]
  cards+=f'<section class="grade-section" id="lop-{g}" data-grade-group><div class="section-head"><h2 class="grade-heading">Lớp {g}<small>Tài liệu có lời giải</small></h2><a class="text-link" href="{bundle_url(collection,g)}" download>Tải cả bộ lớp {g} ↓</a></div><div class="doc-grid">'+''.join(doc_card(d) for d in docs)+'</div></section>'
 hero=f'<section class="hero collection"><div><p class="eyebrow">{E(SUBJECTS[collection["subject"]])} · {semester_label(collection["semester"])} · Miễn phí</p><h1>{E(collection["title"])}</h1><p class="intro">{E(collection["description"])} Chọn lớp để xem trước toàn bộ các trang hoặc tải PDF về học cùng con.</p><div class="actions"><a class="btn" href="#chon-tai-lieu">Chọn lớp và tài liệu ↓</a><a class="btn secondary" href="{bundle_url(collection)}" download>Tải trọn bộ PDF ↓</a></div></div><div class="hero-art">{book_art(SUBJECTS[collection["subject"]],collection["semester"])}</div></section>'
 shortcuts='<nav class="grade-shortcuts" aria-label="Chọn nhanh lớp">'+f'<a href="{collection["url"]}#chon-tai-lieu" data-grade-link="">Tất cả</a>'+''.join(f'<a href="?lop={g}#lop-{g}" data-grade-link="{g}">Lớp {g}</a>' for g in grades)+'</nav>'
 body='<main class="wrap" id="noi-dung">'+crumbs([(collection_label(collection),'')])+hero+stats(cdocs)+scope_notice(collection)+'<section id="chon-tai-lieu"><div class="section-head"><h2>Chọn tài liệu của con</h2><p>Cập nhật '+updated(cdocs)+'</p></div>'+filters(False,cdocs)+shortcuts+empty()+cards+'</section>'+guide()+faq()+'</main>'
 structured={'@context':'https://schema.org','@type':'CollectionPage','name':collection['title'],'url':'https://maxngo.io.vn'+collection['url'],'inLanguage':'vi','mainEntity':{'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i,'name':d['title'],'url':'https://maxngo.io.vn'+d['reader']} for i,d in enumerate(cdocs,1)]}}
 write(collection['url'],shell(collection['title'],collection['description']+' Xem trước và tải miễn phí.',collection['url'],body,structured))
# Document readers: render all metadata and first preview at build time; JS adds pagination.
for d in DOCS:
 collection=BY_COLLECTION[d['collectionId']]
 cover(d)
 kind='Sổ tay kiến thức' if d['kind']=='so-tay' else 'Ba đề tự luyện'
 alternate=next((x for x in DOCS if x['collectionId']==d['collectionId'] and x['grade']==d['grade'] and x['kind']!=d['kind']),None)
 heading=f'<header class="reader-heading"><div><div class="tags"><span class="tag">{E(SUBJECTS[d["subject"]])} · {semester_label(d["semester"])}</span><span class="tag">Lớp {d["grade"]}</span><span class="tag light">Miễn phí</span></div><h1>{E(d["title"])}<br>{semester_label(d["semester"])} · MaxNgo</h1><p class="meta">{kind} · {d["pages"]} trang · {d["questions"]} câu tự luyện · Có lời giải</p></div><div class="actions"><a class="btn" href="{d["pdf"]}" download="{d["id"]}-v{d["version"]}.pdf">Tải PDF miễn phí ↓</a></div></header>'
 viewer=f'''<section class="viewer" data-pdf-reader aria-label="Xem trước tài liệu"><div class="viewer-bar"><div class="viewer-nav" data-reader-controls hidden><button class="icon-btn" data-page-previous aria-label="Trang trước" disabled>←</button><label class="page-label">Trang <input class="page-number" data-page-number type="number" min="1" max="{d['pages']}" value="1" inputmode="numeric" aria-label="Số trang cần xem"></label><span class="page-label">/ {d['pages']}</span><button class="icon-btn" data-page-next aria-label="Trang tiếp theo">→</button></div><button class="zoom-btn" data-page-zoom data-reader-controls aria-pressed="false" hidden>Phóng to</button><a class="text-link" href="{d['pdf']}" target="_blank" rel="noopener">Mở PDF ↗</a></div><div class="page-stage" data-page-stage tabindex="0" aria-label="Nội dung trang, dùng phím mũi tên để chuyển trang"><img class="page-image" data-page-image src="{d['previews'][0]}" alt="Trang 1 / {d['pages']} — {E(d['title'])}" width="1100" height="1556" fetchpriority="high" decoding="async"><div class="error-panel" data-page-error hidden><strong>Chưa tải được ảnh xem trước.</strong><p>Đường truyền có thể đang gián đoạn. Bạn có thể mở trực tiếp bản PDF bên dưới.</p><a class="btn" href="{d['pdf']}" target="_blank" rel="noopener">Mở bản PDF</a></div></div><p class="viewer-status" data-page-status role="status" aria-live="polite">Trang 1 / {d['pages']} · Các trang còn lại có thể xem bằng nút chuyển trang.</p><noscript><p class="notice">JavaScript đang tắt. Bạn đang xem trang đầu; chọn “Mở PDF” để đọc toàn bộ {d['pages']} trang.</p></noscript></section>'''
 topics=''.join('<li>'+E(t)+'</li>' for t in d['topics'])
 aside=f'''<aside class="reader-aside"><section class="info-panel"><h2>Thông tin tài liệu</h2><dl><dt>Môn học</dt><dd>{E(SUBJECTS[d["subject"]])}</dd><dt>Học kỳ</dt><dd>{"I" if d["semester"]==1 else "II"}</dd><dt>Lớp</dt><dd>{d['grade']}</dd><dt>Số trang</dt><dd>{d['pages']}</dd><dt>Lời giải</dt><dd>Có, ở cuối</dd><dt>Dung lượng</dt><dd>{round(d['bytes']/1024)} KB</dd><dt>Phiên bản</dt><dd>{d['version']}</dd><dt>Cập nhật</dt><dd>{updated([d])}</dd></dl><a class="btn" href="{d['pdf']}" download="{d['id']}-v{d['version']}.pdf">Tải PDF miễn phí ↓</a><p class="reader-note">Trên iPhone, nếu PDF mở trước: Chia sẻ → Lưu vào Tệp.</p></section><section class="info-panel"><h2>{'Các chủ đề' if d['kind']=='so-tay' else 'Trong tài liệu có'}</h2><ul>{topics}</ul></section></aside>'''
 if alternate:
  aside=aside.replace('</aside>',f'<section class="info-panel"><h2>Cùng lớp {d["grade"]}</h2><p class="reader-note">{E(alternate["title"])}</p><a class="btn secondary" href="{alternate["reader"]}">Xem tài liệu này →</a></section></aside>')
 body='<main class="wrap" id="noi-dung">'+crumbs([(collection_label(collection),collection['url']),(f'Lớp {d["grade"]}',collection['url']+f'?lop={d["grade"]}'),(kind,'')])+heading+scope_notice(collection)+'<div class="reader-layout">'+viewer+aside+'</div><div class="reader-bottom"><a href="'+collection['url']+f'?lop={d["grade"]}#chon-tai-lieu">← Tài liệu lớp {d["grade"]}</a><span>Biên tập và thiết kế: MaxNgo · Hãy tự làm trước khi xem đáp án.</span></div></main><script type="application/json" id="reader-data">'+dump({'title':d['title'],'previews':d['previews']})+'</script>'
 structured={'@context':'https://schema.org','@type':'LearningResource','name':d['title']+' — '+semester_label(d['semester']),'description':d['scope'],'educationalLevel':f'Lớp {d["grade"]}','learningResourceType':kind,'inLanguage':'vi','isAccessibleForFree':True,'url':'https://maxngo.io.vn'+d['reader'],'dateModified':d['updated'],'version':d['version'],'encoding':{'@type':'MediaObject','contentUrl':'https://maxngo.io.vn'+d['pdf'],'encodingFormat':'application/pdf'}}
 write(d['reader'],shell(d['title']+' '+semester_label(d['semester']).lower()+' — Xem trước và tải PDF',d['scope']+f' {d["pages"]} trang, có lời giải.',d['reader'],body,structured))
collection=FEATURED
# Integrate a small feature on Học tập, without altering the app cards or filter.
study=ROOT/'hoc-tap/index.html';text=study.read_text()
if 'id="study-document-library"' not in text:
 feature=f'''\n    <section class="study-tutor-callout" id="study-document-library" aria-labelledby="study-document-library-title"><div><p style="margin:0 0 5px;color:#c9f465;font-size:12px;font-weight:750">TÀI LIỆU PDF MIỄN PHÍ · CÓ XEM TRƯỚC</p><h2 id="study-document-library-title">{E(collection['title'])}</h2><p>18 PDF tuyển chọn, có lời giải. Chọn lớp, xem từng trang rồi tải về học cùng con.</p></div><a class="button primary" href="{collection['url']}">Xem và tải tài liệu <span aria-hidden="true">→</span></a><a class="button secondary" href="{BASE}">Tất cả tài liệu ôn tập</a></section>\n'''
 marker='    <section class="study-scholarship"'
 assert marker in text
 text=text.replace(marker,feature+marker,1);study.write_text(text)
# A quick link in the homepage's static editorial block, outside the application mount.
home=ROOT/'index.html';text=home.read_text()
if 'data-study-library-entry' not in text:
 marker='<div aria-label="Truy cập nhanh">'
 assert marker in text
 link=f'<a class="maxngo-entry" data-study-library-entry href="{collection["url"]}"><span><strong>Tài liệu ôn tập Toán học kỳ I</strong><small>Lớp 1–9 · Xem trước và tải PDF miễn phí</small></span><span aria-hidden="true">→</span></a>'
 text=text.replace(marker,marker+link,1);home.write_text(text)
# Sitemap URLs: append only new static pages, preserve existing entries.
sitemap=ROOT/'sitemap.xml';text=sitemap.read_text();urls=[BASE]+[c['url'] for c in COLLECTIONS]+[d['reader'] for d in DOCS]
for url in urls:
 absolute='https://maxngo.io.vn'+url
 if '<loc>'+absolute+'</loc>' not in text:text=text.replace('</urlset>',f'  <url><loc>{absolute}</loc><lastmod>2026-12-02</lastmod></url>\n</urlset>')
sitemap.write_text(text)
assert DOCS and COLLECTIONS
print(f'Generated hub, collection, {len(DOCS)} readers; {sum(d["pages"] for d in DOCS)} preview pages indexed.')
