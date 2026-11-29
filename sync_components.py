from pathlib import Path
import re
r=Path(__file__).resolve().parent
for p in (r/'dist').glob('*.html'):
 s=p.read_text()
 for tag in ['header','footer']:
  component=(r/'partials'/f'{tag}.html').read_text()
  s=re.sub(r'<'+tag+r'(?: class="site-header")?>.*?</'+tag+'>',lambda _:component,s,count=1,flags=re.S)
 p.write_text(s)
