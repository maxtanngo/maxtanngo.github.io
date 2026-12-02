#!/usr/bin/env python3
"""Validate metadata, every reader URL, local asset and source PDF checksum."""
import hashlib,json,unittest,zipfile,copy,shutil,subprocess,tempfile,xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit,unquote
ROOT=Path(__file__).resolve().parents[1];BASE=ROOT/'hoc-tap/tai-lieu'
DATA=json.loads((BASE/'library.json').read_text());DOCS=DATA['documents']
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.tags=[];self.links=[];self.ids=[]
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs);self.tags.append((tag,attrs))
  if attrs.get('id'):self.ids.append(attrs['id'])
  if tag in ['a','script','img','link']:
   for attr in ['src','href']:
    if attrs.get(attr):self.links.append(attrs[attr])
class StudyLibrary(unittest.TestCase):
 def test_catalog_contract(self):
  self.assertEqual(DATA['schemaVersion'],1);self.assertEqual(len(DOCS),18)
  self.assertEqual({d['grade'] for d in DOCS},set(range(1,10)))
  self.assertEqual(sum(d['questions'] for d in DOCS),254)
  self.assertEqual(len({d['id'] for d in DOCS}),18)
  self.assertEqual(len({d['reader'] for d in DOCS}),18)
  for g in range(1,10):self.assertEqual({d['kind'] for d in DOCS if d['grade']==g},{'ba-de','so-tay'})
  self.assertEqual({s['id'] for s in DATA['semesters']},{1,2})
 def test_asset_integrity(self):
  for d in DOCS:
   with self.subTest(document=d['id']):
    pdf=ROOT/d['pdf'].lstrip('/');raw=pdf.read_bytes()
    self.assertTrue(raw.startswith(b'%PDF-'));self.assertEqual(len(raw),d['bytes'])
    self.assertEqual(hashlib.sha256(raw).hexdigest(),d['sha256'])
    self.assertEqual(len(d['previews']),d['pages'])
    for image in d['previews']:
     raw=(ROOT/image.lstrip('/')).read_bytes();self.assertTrue(raw.startswith(b'\xff\xd8'));self.assertGreater(len(raw),1000)
    ET.parse(ROOT/d['cover'].lstrip('/'))
 def test_download_bundles(self):
  for grade in [None]+list(range(1,10)):
   docs=[d for d in DOCS if grade is None or d['grade']==grade]
   suffix='tron-bo' if grade is None else f'lop-{grade}'
   with zipfile.ZipFile(BASE/f'files/toan-hk1/{suffix}-20261202.zip') as archive:
    self.assertIsNone(archive.testzip())
    self.assertEqual(len(archive.namelist()),len(docs)+1)
    for d in docs:self.assertEqual(hashlib.sha256(archive.read(f'{d["id"]}-v{d["version"]}.pdf')).hexdigest(),d['sha256'])
 def test_future_subject_and_semester(self):
  with tempfile.TemporaryDirectory() as folder:
   root=Path(folder);data=copy.deepcopy(DATA)
   for file in ['index.html','hoc-tap/index.html','sitemap.xml']+[d['pdf'].lstrip('/') for d in DOCS]:
    target=root/file;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/file,target)
   collection=copy.deepcopy(data['collections'][0]);collection.update(id='anh-hk2',subject='tieng-anh',semester=2,title='Tiếng Anh học kỳ II',url='/hoc-tap/tai-lieu/tieng-anh/hoc-ky-2/')
   data['collections'].append(collection)
   doc=copy.deepcopy(data['documents'][0]);doc.update(id='anh-hk2-lop-1',subject='tieng-anh',semester=2,collectionId='anh-hk2',title='Tiếng Anh lớp 1',reader=collection['url']+'lop-1/so-tay/',cover='/hoc-tap/tai-lieu/media/anh-hk2-lop-1/bia.svg')
   data['documents'].append(doc)
   catalog=root/'hoc-tap/tai-lieu/library.json';catalog.write_text(json.dumps(data,ensure_ascii=False))
   subprocess.run(['python3',str(ROOT/'scripts/build-study-library.py'),str(root)],check=True,capture_output=True)
   collection_html=(root/collection['url'].lstrip('/')/'index.html').read_text()
   self.assertEqual(collection_html.count('data-library-card'),1)
   reader=(root/doc['reader'].lstrip('/')/'index.html').read_text()
   self.assertIn('Tiếng Anh · Học kỳ II',reader)
   self.assertIn('Tiếng Anh học kỳ II',(root/'hoc-tap/tai-lieu/index.html').read_text())
 def test_pages_and_links(self):
  pages=[BASE/'index.html',BASE/'toan/hoc-ky-1/index.html']+[ROOT/d['reader'].lstrip('/')/'index.html' for d in DOCS]
  self.assertEqual(len(pages),20)
  for p in pages:
   with self.subTest(page=p.relative_to(ROOT)):
    text=p.read_text();parser=Parser();parser.feed(text)
    self.assertEqual(len(parser.ids),len(set(parser.ids)),'duplicate ids')
    self.assertEqual(sum(t=='h1' for t,_ in parser.tags),1)
    self.assertIn('lang="vi"',text);self.assertIn('rel="canonical"',text)
    for link in parser.links:
     parsed=urlsplit(link)
     if parsed.scheme or parsed.netloc or not parsed.path:continue
     target=ROOT/unquote(parsed.path).lstrip('/') if parsed.path.startswith('/') else p.parent/unquote(parsed.path)
     self.assertTrue(target.exists(),f'Missing asset: {link}')
    if 'data-pdf-reader' in text:
     self.assertIn('type="application/json" id="reader-data"',text)
     self.assertIn('data-page-error',text);self.assertIn('data-page-previous',text);self.assertIn('<noscript>',text)
    self.assertNotIn('user@example',text);self.assertNotIn('BẢN XEM TRƯỚC',text)
 def test_discovery_and_scope(self):
  collection=(BASE/'toan/hoc-ky-1/index.html').read_text()
  self.assertIn('Tài Liệu Ôn Tập Môn Toán Học Kỳ 1 (Lớp 1 đến Lớp 9)',collection)
  self.assertEqual(collection.count('data-library-card'),18)
  self.assertIn('chưa bao phủ đầy đủ',collection)
  self.assertIn('id="study-document-library"',(ROOT/'hoc-tap/index.html').read_text())
  self.assertIn('data-study-library-entry',(ROOT/'index.html').read_text())
  sitemap=ET.parse(ROOT/'sitemap.xml');ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
  urls={x.text for x in sitemap.findall('s:url/s:loc',ns)}
  for d in DOCS:self.assertIn('https://maxngo.io.vn'+d['reader'],urls)
if __name__=='__main__':unittest.main()
