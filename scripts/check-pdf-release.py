"""Validate the home, PDF hub, tools and guides before a site release."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import sys
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
origin = 'https://maxngo.io.vn'
errors = []
tool_routes = ('pdf-to-word', 'word-to-pdf', 'pdf-to-excel', 'pdf-to-powerpoint',
               'image-pdf', 'pdf-split-merge', 'pdf-organize', 'pdf-compress', 'pdf-ocr')
guide_routes = ('nen-pdf-scan', 'anh-bai-tap-sang-pdf', 'tim-chu-trong-pdf-scan')
tools = [f'/tools/{name}/' for name in tool_routes]
guides = [f'/guides/{name}/' for name in guide_routes]

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.feed(path.read_text(encoding='utf-8'))
    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))
    def values(self, tag, attribute, **where):
        return [attrs[attribute] for name, attrs in self.tags if name == tag
                and attribute in attrs and all(attrs.get(k) == v for k, v in where.items())]

def require(condition, label):
    if not condition:
        errors.append(label)

def local(url):
    path = unquote(urlsplit(url).path)
    path = root / path.lstrip('/')
    return path / 'index.html' if path.is_dir() else path

sitemap = [item.text for item in ET.parse(root / 'sitemap.xml').findall('.//{*}loc')]
for route in ['/', '/pdf/', *tools, *guides]:
    page = Page(local(route))
    require(page.values('link', 'href', rel='canonical') == [origin + route], f'{route}: canonical thiếu, trùng hoặc sai')
    require(len([1 for tag, _ in page.tags if tag == 'h1']) == 1, f'{route}: cần đúng một H1')
    descs = page.values('meta', 'content', name='description')
    require(len(descs) == 1 and descs[0].strip(), f'{route}: cần một mô tả')
    require(sitemap.count(origin + route) == 1, f'{route}: cần đúng một mục trong sitemap')
    for key in ['og:title', 'og:description', 'og:image', 'og:url']:
        require(len(page.values('meta', 'content', property=key)) == 1, f'{route}: thẻ {key} thiếu hoặc trùng')
    require(page.values('meta', 'content', property='og:url') == [origin + route], f'{route}: sai og:url')
    for image in page.values('meta', 'content', property='og:image'):
        require(urlsplit(image).netloc == urlsplit(origin).netloc and local(image).is_file(), f'{route}: ảnh chia sẻ không tồn tại')
    refs = [(name, attrs[field]) for name, attrs in page.tags
            for field in (['src', 'poster'] if name in {'img', 'script', 'video', 'source', 'track'}
                          else ['href'] if name in {'a','link'} else [])
            if field in attrs]
    for tag, url in refs:
        absolute = urljoin(origin + route, url)
        if urlsplit(absolute).netloc != urlsplit(origin).netloc:
            continue
        require(local(absolute).is_file(), f'{route}: {tag} trỏ đến tệp không tồn tại: {url}')

hub = Page(local('/pdf/'))
for destination in [*tools, *guides, '/pdf/mau-bang-tieng-viet.pdf']:
    require(destination in hub.values('a','href'), f'/pdf/: thiếu liên kết {destination}')
for route, tool in zip(guides, ('pdf-compress','image-pdf','pdf-ocr')):
    require(f'/tools/{tool}/' in Page(local(route)).values('a','href'), f'{route}: thiếu liên kết công cụ')
    require(route in Page(local(f'/tools/{tool}/')).values('a','href'), f'{tool}: thiếu liên kết ngược đến hướng dẫn')
for asset in ['/media/auto-fb/poster-home.webp','/media/dichvideo-pro/poster-home.webp','/images/ngo-thanh-tan-home.webp']:
    require(asset in Page(local('/')).values('img','src') + Page(local('/')).values('video','poster'),
            f'Trang chủ: thiếu tài nguyên tối ưu {asset}')
    require(local(asset).is_file() and local(asset).stat().st_size < 65_536, f'Trang chủ: {asset} vượt 64 KiB hoặc bị thiếu')

if errors:
    print('\n'.join(errors),file=sys.stderr)
    raise SystemExit(1)
print(f'Đạt kiểm tra metadata, liên kết, ảnh và sitemap trên {len(tools)+len(guides)+2} trang.')
