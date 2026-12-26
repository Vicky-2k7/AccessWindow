"""Review official pages or locally downloaded PDFs. No automatic publication."""
import sys,re,subprocess,hashlib,json,pathlib,urllib.request,datetime
from html.parser import HTMLParser
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.parts=[];self.skip=False
 def handle_starttag(self,t,a):
  if t in ('script','style'):self.skip=True
 def handle_endtag(self,t):
  if t in ('script','style'):self.skip=False
 def handle_data(self,s):
  if not self.skip:self.parts.append(s)
def extract(raw):
 if raw.startswith(b'%PDF'):
  return subprocess.run(['pdftotext','-','-'],input=raw,capture_output=True,check=True,timeout=20).stdout.decode()
 p=Page();p.feed(raw.decode('utf8','replace'));return ' '.join(p.parts)
def audit(text):
 hits={}
 for field,val in re.findall(r'(fee|processing time|income limit)\s*[:=]\s*([^\n;|]{1,32})',text.lower()):
  hits.setdefault(field,set()).add(val.strip())
 return [k for k,v in hits.items() if len(v)>1]
if __name__=='__main__':
 urls=re.findall(r'https://[^"\'\s]+',pathlib.Path('src/civic.ts').read_text())
 for src in sys.argv[1:] or urls:
  try:
   if src.startswith('https:'):
    if src not in urls:raise ValueError('Unlisted URL')
    with urllib.request.urlopen(src,timeout=10) as f:raw=f.read(12000000)
   else:raw=pathlib.Path(src).read_bytes()
   body=extract(raw)
   print(json.dumps(dict(source=src,review=str(datetime.date.today()),digest=hashlib.sha256(raw).hexdigest(),possible_conflicts=audit(body),extracted=body),ensure_ascii=False))
  except Exception as e:print(src,str(e),file=sys.stderr)
