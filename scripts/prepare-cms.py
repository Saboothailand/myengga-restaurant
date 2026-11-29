from html.parser import HTMLParser
from html import escape
from pathlib import Path
import json,hashlib,re
root=Path(__file__).resolve().parent.parent;dist=root/'dist';translations=json.loads((dist/'locales.json').read_text());fields={}
class Page(HTMLParser):
 def __init__(self,page):super().__init__(convert_charrefs=False);self.out=[];self.stack=[];self.page=page
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);text=self.get_starttag_text();self.stack.append(tag) if tag not in ('img','br','meta','link','input','hr','source') else None
  if tag=='img' and a.get('src') and 'data-content-image' not in a:
   id='image-'+hashlib.sha256((self.page+'|'+a['src']).encode()).hexdigest()[:12];fields[id]={'id':id,'page':self.page,'type':'image','label':a.get('alt') or a['src'],'value':{'ko':a['src'],'en':a['src'],'th':a['src']}};text=text[:-1]+' data-content-image="'+id+'">'
  self.out.append(text)
 def handle_endtag(self,tag):
  self.out.append('</'+tag+'>')
  if tag in self.stack:self.stack=self.stack[:len(self.stack)-1-self.stack[::-1].index(tag)]
 def handle_data(self,data):
  key=data.strip()
  if key and not any(x in self.stack for x in ('script','style','select','option','title','svg')):
   id='text-'+hashlib.sha256((self.page+'|'+key).encode()).hexdigest()[:12];fields[id]={'id':id,'page':self.page,'type':'text','label':key[:80],'value':translations.get(key,{'ko':key,'en':key,'th':key})};self.out.append('<span data-content-key="'+id+'">'+data+'</span>')
  else:self.out.append(data)
 def handle_entityref(self,n):self.out.append('&'+n+';')
 def handle_charref(self,n):self.out.append('&#'+n+';')
 def handle_decl(self,d):self.out.append('<!'+d+'>')
 def handle_comment(self,d):self.out.append('<!--'+d+'-->')
for name in ['index.html','menu.html','events.html']:
 p=dist/name;s=p.read_text();s=s.replace('<script src="hero.js"></script>','')
 parser=Page(name);parser.feed(s);p.write_text(''.join(parser.out).replace('</body>','<script src="site-content.js"></script></body>'))
# Three editable slides; all copy is text, never arbitrary HTML.
hero=[{'image':'assets/storefront-original.jpg','layout':'venue','eyebrow':{'ko':'방콕 코리아타운, 한식의 온기를 담다','en':'Korean hospitality in Bangkok Koreatown','th':'ความอบอุ่นแบบเกาหลีในโคเรียนทาวน์ กรุงเทพฯ'},'title':{'ko':'반가운 만남,\n정성으로 이어온 명가.','en':'A warm welcome.\nA table prepared with care.','th':'ยินดีต้อนรับ\nสู่มื้ออาหารที่ใส่ใจของมยองกา'},'description':{'ko':'수쿰윗 소이 12, 코리아타운에서 만나는 한국의 맛.\n익숙한 한 끼가 좋은 기억으로 남는 곳.','en':'Korean flavours in Sukhumvit Soi 12.\nA meal to remember.','th':'รสชาติเกาหลีที่สุขุมวิทซอย 12\nมื้ออาหารที่กลายเป็นความทรงจำดี ๆ'}}, {'image':'assets/ganjang-gejang-plated-v2.jpg','eyebrow':{'ko':'정성으로 담근 깊은 맛','en':'Deep flavour, patiently prepared','th':'รสชาติลึกซึ้งจากความใส่ใจ'},'title':{'ko':'명가의 간장게장','en':'Soy-marinated crab','th':'ปูดองซีอิ๊วของมยองกา'},'description':{'ko':'함께 나누고 싶은 한국의 맛.','en':'A taste of Korea to share.','th':'รสชาติเกาหลีที่อยากแบ่งปัน'}},{'image':'assets/table-v2.jpg','eyebrow':{'ko':'좋은 사람과 좋은 한 끼','en':'Good food, good company','th':'มื้อดี ๆ กับคนพิเศษ'},'title':{'ko':'한 상에 담은 명가의 정성','en':'Care in every dish','th':'ความใส่ใจในทุกจาน'},'description':{'ko':'숯불구이부터 따뜻한 한식까지.','en':'From charcoal barbecue to warming Korean dishes.','th':'ตั้งแต่เนื้อย่างถ่านไปจนถึงอาหารเกาหลีอุ่น ๆ'}}]
# Keep the existing third hero image when available.
s=(dist/'index.html').read_text();old=re.findall(r'<img class="hero-img" src="([^"]+)',s)
if len(old)>2:hero[2]['image']=old[2]
site={'fields':list(fields.values()),'hero':hero,'settings':{'restaurantEmail':'','fromEmail':'','gaId':'','privacyEmail':'','reservationRetentionDays':180}}
(dist/'site.json').write_text(json.dumps(site,ensure_ascii=False,indent=2))
p=dist/'menu.js';s=p.read_text();photo=re.search(r'const photoMap=(\{.*?\});',s)[1];mapping=json.loads(photo);menu=json.loads((dist/'menu.json').read_text())
for c in menu:
 for m in c['items']:m['image']='assets/'+mapping.get(m['ko'],mapping.get('콜라',''))
(dist/'menu.json').write_text(json.dumps(menu,ensure_ascii=False,indent=2))
# Dynamic menu images honor CMS records, with the original mapping as fallback.
s=s.replace("photoList.filter(m=>photoMap[m.ko])","photoList.filter(m=>m.image||photoMap[m.ko])").replace("img.src='assets/'+photoMap[m.ko]","img.src=m.image||'assets/'+photoMap[m.ko]").replace("src:'assets/'+photoMap[x.ko]","src:x.image||'assets/'+photoMap[x.ko]")
# Split Cola/Sprite keep their own respective images.
s=s.replace("ko:'콜라',en:'Coca-Cola',th:'โค้ก'","ko:'콜라',en:'Coca-Cola',th:'โค้ก',image:'assets/'+photoMap['콜라']").replace("ko:'사이다',en:'Sprite',th:'สไปรท์'","ko:'사이다',en:'Sprite',th:'สไปรท์',image:'assets/'+photoMap['사이다']")
p.write_text(s)
print('CMS fields:',len(fields),'menu dishes:',sum(len(c['items']) for c in menu))
