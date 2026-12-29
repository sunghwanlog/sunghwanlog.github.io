"""Run at the Jekyll site root. Only --publish writes to R2."""
import os, sys, re, subprocess, tempfile
from pathlib import Path
from datetime import datetime, date, time
from zoneinfo import ZoneInfo
import yaml

HOST = 'https://sunghwanlog-media.shppppark.workers.dev/'
VIDEO = re.compile(r'activity/(running|hiking)/videos/[0-9]{4}/[A-Za-z0-9_-][A-Za-z0-9._-]*\.(mp4|webm)')
IMAGE = re.compile(r'(?:[\w-][\w .-]*/)*images/(?:[\w-][\w .-]*/)*[\w-][\w .()-]*\.(?i:jpg|jpeg|webp|png|gif|avif)')
from urllib.parse import unquote

def image_urls(value):
    if isinstance(value, str):
        yield value.strip()
    elif isinstance(value, list):
        for item in value:
            yield from image_urls(item)
    elif isinstance(value, dict):
        for field in ('src','url','path','image','thumbnail'):
            if isinstance(value.get(field), str):
                yield value[field].strip()

REPORT = re.compile(r'pdfs/(?:[\w-][\w .-]*/)*[\w-][\w .()-]*\.(?i:pdf|svg)')

def media(meta, source):
    directory = str(meta.get('report_svg_dir') or '').strip().rstrip('/')
    if meta.get('r2_pages') or directory.startswith(HOST+'pdfs/'):
        count = meta.get('r2_pages')
        if type(count) is not int or not 1 <= count <= 999:
            raise ValueError(f'Check r2_pages in {source}')
        for value in (directory, str(meta.get('report_pdf') or '')):
            if not value.startswith((HOST+'pdfs/', '/pdfs/')):
                raise ValueError(f'Check report paths in {source}')
        folder, pdf = [unquote(v.removeprefix(HOST).lstrip('/')) for v in (directory,meta['report_pdf'])]
        for key in [pdf]+[f'{folder}/page-{i:02}.svg' for i in range(1,count+1)]:
            if not REPORT.fullmatch(key):
                raise ValueError(f'Unsupported report key in {source}')
            yield key
    video = str(meta.get('gps_video') or '').strip()
    if video.startswith(HOST):
        key = video[len(HOST):]
        if not VIDEO.fullmatch(key):
            raise ValueError(f'Unsupported video path in {source}')
        yield key
    for field in ('image','images','gps_image','thumbnail','cover','poster','gallery','public_images'):
        for url in image_urls(meta.get(field)):
            if not url.startswith(HOST):
                continue
            raw = url[len(HOST):].split('#',1)[0].split('?',1)[0]
            key = unquote(raw,errors='strict')
            if not (IMAGE.fullmatch(key) or REPORT.fullmatch(key)) or re.search(r'%2f', raw, re.I):
                raise ValueError(f'Unsupported image path in {source} ({field})')
            yield key

SEOUL = ZoneInfo('Asia/Seoul')
NAME = 'public-files.txt'

class Loader(yaml.SafeLoader):
    def construct_mapping(self, node, deep=False):
        result = super().construct_mapping(node, deep)
        if len(result) != len(node.value):
            raise ValueError('Duplicate YAML keys')
        return result

def instant(value):
    if isinstance(value, datetime):
        d = value
    elif isinstance(value, date):
        d = datetime.combine(value, time.min)
    else:
        d = datetime.fromisoformat(str(value).strip())
    return d if d.tzinfo else d.replace(tzinfo=SEOUL)

# One standalone Liquid include per line. Keep paths in sync with activity-video.html.
BODY_VIDEO = re.compile(
    r""" {0,3}\{%-?\s*include\s+activity-video\.html\s+file=(["'])([^"']+)\1"""
    r"""(?:\s+year=(["'])([0-9]{4})\3)?\s*-?%\}\s*"""
)

def collect(root, now, covers=None):
    posts = root / '_posts'
    if not posts.is_dir() or posts.is_symlink():
        raise ValueError('Missing _posts')
    keys = set()
    for p in posts.rglob('*'):
        if p.suffix.lower() not in {'.md','.markdown','.html','.htm','.mkd','.mkdn'}:
            continue
        if p.is_symlink() or not p.is_file() or any(s.startswith(('_','.')) for s in p.relative_to(posts).parts):
            continue
        match = re.match(r'^(\d{4}-\d{2}-\d{2})-.+',p.name)
        if not match:
            continue
        lines = p.read_text(encoding='utf-8-sig').splitlines()
        if not lines or lines[0].rstrip() != '---':
            continue
        end = next((i for i in range(1,len(lines)) if lines[i].rstrip() in ('---','...')),None)
        if end is None:
            raise ValueError(f'Unclosed front matter in {p}')
        try:
            meta = yaml.load('\n'.join(lines[1:end]),Loader=Loader) or {}
        except yaml.YAMLError:
            raise ValueError(f'Invalid YAML in {p}') from None
        if not isinstance(meta,dict):
            raise ValueError(f'Invalid metadata in {p}')
        if str(meta.get('published', True)).lower() != 'true':
            continue
        if any(str(meta.get(k,False)).lower() != 'false' for k in ('draft','private','hidden')):
            continue
        found = set(media(meta,p))
        # Standalone Markdown pictures, as used by Moments. Skip code and comments.
        body = re.sub(r'<!--.*?(?:-->|\Z)', '', '\n'.join(lines[end+1:]), flags=re.S)
        video_body = re.sub(
            r'\{%-?\s*(raw|comment)\s*-?%\}.*?(?:\{%-?\s*end\1\s*-?%\}|\Z)',
            '', body, flags=re.S)
        video_fence = None
        for line in video_body.splitlines():
            if video_fence:
                if re.fullmatch(r' {0,3}' + re.escape(video_fence[0]) + '{'+str(len(video_fence))+r',}\s*',line):
                    video_fence = None
                continue
            opening = re.match(r' {0,3}(`{3,}|~{3,})',line)
            if opening:
                video_fence = opening[1]
                continue
            if not re.match(r' {0,3}\{%-?\s*include\s+activity-video\.html\b',line):
                continue
            tag = BODY_VIDEO.fullmatch(line)
            if not tag or meta.get('type') not in ('Running','Hiking'):
                raise ValueError(f'Check activity-video.html syntax or type in {p}')
            year = tag[4] or str(instant(meta.get('date',match[1])).astimezone(SEOUL).year)
            key = f"activity/{meta['type'].lower()}/videos/{year}/{tag[2]}"
            if not VIDEO.fullmatch(key):
                raise ValueError(f'Unsupported inline video filename in {p}')
            found.add(key)
        fence = None
        for line in body.splitlines():
            if fence:
                if re.fullmatch(r' {0,3}' + re.escape(fence[0]) + '{'+str(len(fence))+r',}\s*',line):
                    fence = None
                continue
            opening = re.match(r' {0,3}(`{3,}|~{3,})',line)
            if opening:
                fence = opening[1]
                continue
            img = re.fullmatch(r' {0,3}!\[[^\]]*\]\((https://[^\s]+)\)\s*',line)
            if img:
                found.update(media({'image':img[1]},p))
        if found and instant(meta.get('date',match[1])) <= now:
            keys.update(found)
            if covers is not None:
                # Generate posters for every published video, including secondary
                # activity-video.html embeds that are not the card's gps_video.
                covers.update(key for key in found if VIDEO.fullmatch(key))
    # Explicit public assets outside posts, e.g. the home banner.
    static = root / '.github' / 'public-images.txt'
    if static.exists():
        for line in static.read_text(encoding='utf-8-sig').splitlines():
            key = line.strip()
            if key and not key.startswith('#'):
                if not IMAGE.fullmatch(key):
                    raise ValueError('Invalid static image path')
                keys.add(key)
    return keys

def encode(keys):
    data = ''.join(k+'\n' for k in sorted(keys)).encode()
    if len(data)>2097152:
        raise ValueError('Worker list limit exceeded')
    return data

def frame_key(key):
    if not VIDEO.fullmatch(key):
        raise ValueError("Invalid representative video")
    return key.replace("/videos/", "/images/first-frame/", 1) + ".webp"

def extract_first_frame(src, out):
    # Read a local media file only. Do not forward S3 credentials to FFmpeg.
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y",
                    "-protocol_whitelist", "file", "-format_whitelist", "mov,matroska,webm",
                    "-i", str(src), "-map", "0:V:0", "-frames:v", "1",
                    "-vf", "scale='min(960,iw)':'min(1440,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                    "-an", "-c:v", "libwebp", "-quality", "82", str(out)],
                   check=True, timeout=90, env={"PATH": os.environ["PATH"]})
    if not out.is_file() or out.stat().st_size < 20:
        raise ValueError("No decodable first frame")

def first_frames(covers, folder, account):
    import json
    def request(action, key, *args, optional=False):
        result = subprocess.run(["aws","s3api",action,"--bucket","sunghwanlog",
            "--key",key,"--endpoint-url",f"https://{account}.r2.cloudflarestorage.com",
            "--output","json",*args], text=True,capture_output=True)
        if result.returncode:
            if optional and "(404)" in result.stderr:
                return None
            raise RuntimeError(f"{action} failed: {key} {result.stderr[:250]}")
        return json.loads(result.stdout or "{}")
    ready = set()
    for video in sorted(covers):
        key = frame_key(video)
        info = request("head-object",video)
        tag = info["ETag"].strip('"')
        current = request("head-object",key,optional=True)
        if current is not None:
            previous = current.get("Metadata",{}).get("frame-source-etag")
            if not previous:
                raise RuntimeError(f"Unmanaged thumbnail already exists: {key}")
            if previous == tag:
                ready.add(key)
                continue
        with tempfile.TemporaryDirectory(dir=folder) as tmp:
            src = Path(tmp)/("video"+Path(video).suffix)
            out = Path(tmp)/"first.webp"
            request("get-object",video,"--if-match",info["ETag"],str(src))
            extract_first_frame(src,out)
            request("put-object",key,"--body",str(out),"--content-type","image/webp",
                    "--metadata","frame-source-etag="+tag)
            print("First frame:",key)
            ready.add(key)
    return ready


def publish(keys, call=subprocess.run, covers=()):
    account = os.getenv('R2_ACCOUNT_ID','')
    if not re.fullmatch('[a-f0-9]{32}',account) or not all(os.getenv(k) for k in ('AWS_ACCESS_KEY_ID','AWS_SECRET_ACCESS_KEY')):
        raise ValueError('Check the three R2 secrets')
    keys = set(keys)
    def aws(action, key, *extra):
        return call(['aws','s3api',action,'--bucket','sunghwanlog','--key',key,
                     '--endpoint-url',f'https://{account}.r2.cloudflarestorage.com',*extra],
                    check=True,stdout=subprocess.DEVNULL)
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder)/NAME
        aws('get-object', NAME, str(path))
        old = path.read_bytes()
        if any(not (VIDEO.fullmatch(x.strip()) or IMAGE.fullmatch(x.strip()) or REPORT.fullmatch(x.strip())) for x in old.decode('utf-8-sig').splitlines() if x.strip()):
            raise ValueError('Existing list contains unmanaged files. No changes made.')
        if covers:
            keys.update(first_frames(covers, Path(folder), account))
        data = encode(keys)
        if old == data:
            print('Already synced')
            return
        for key in sorted(keys - set(old.decode("utf-8-sig").splitlines())):
            aws('head-object',key)
        path.write_bytes(data)
        aws('put-object',NAME,'--body',str(path),'--content-type','text/plain; charset=utf-8','--cache-control','no-store')
        path.unlink()
        aws('get-object',NAME,str(path))
        if path.read_bytes()!=data:
            raise RuntimeError('Read-back verification failed')
        print('R2 list verified')

if __name__=='__main__':
    covers=set()
    keys=collect(Path.cwd(),datetime.now(SEOUL),covers)
    print("Videos requiring first-frame posters:",len(covers))
    print('Eligible videos:',sum(bool(VIDEO.fullmatch(k)) for k in keys))
    print('Eligible images:',sum(bool(IMAGE.fullmatch(k)) for k in keys))
    print(encode(keys).decode())
    if sys.argv[1:]==['--publish']:
        publish(keys,covers=covers)
    else:
        print('Preview only. R2 unchanged.')
