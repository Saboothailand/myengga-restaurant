from pathlib import Path
import shutil,json,re,zipfile
r=Path(__file__).resolve().parent.parent;dest=r/'templates'/'restaurant-v1';dest.mkdir(parents=True,exist_ok=True)
for name in ['server','migrations','dist']:
 if (dest/name).exists():shutil.rmtree(dest/name)
 shutil.copytree(r/name,dest/name)
config=json.loads((r/'wrangler.json').read_text());config['name']='REPLACE_SITE_SLUG';config.pop('account_id',None);config['routes']=[{'pattern':'REPLACE_DOMAIN','custom_domain':True}];config['d1_databases'][0].update(database_name='REPLACE_SITE_DATABASE',database_id='REPLACE_NEW_D1_ID');config['r2_buckets'][0]['bucket_name']='REPLACE_SITE_BUCKET';config['vars']={'APP_ORIGIN':'https://REPLACE_DOMAIN','COMPANY_ID':'REPLACE_COMPANY_ID','OWNER_EMAIL':''};(dest/'wrangler.json').write_text(json.dumps(config,indent=2))
site=json.loads((dest/'dist/site.json').read_text());site['fields']=[];site['settings']={'brand':{'ko':'식당 이름','en':'Restaurant name','th':'ชื่อร้านอาหาร'},'description':{'ko':'','en':'','th':''},'address':'','phone':'','restaurantEmail':'','fromEmail':'','privacyEmail':'','gaId':'','reservationRetentionDays':180,'mapURL':''};site['hero']=[{'image':'assets/table-v2.jpg','eyebrow':{'ko':'','en':'','th':''},'title':site['settings']['brand'],'description':{'ko':'','en':'','th':''}}];(dest/'dist/site.json').write_text(json.dumps(site,ensure_ascii=False,indent=2));(dest/'dist/menu.json').write_text('[{"label":"Menu","slug":"menu","items":[]}]');(dest/'dist/news.json').write_text('[]')
# The template contains neutral structure, not another restaurant's history/contact records.
for name in ['index.html','menu.html','events.html','privacy.html','book.html','terms.html']:
 p=dest/'dist'/name;s=p.read_text()
 if name=='index.html':
  for cls in ['heritage section-pad','greeting section-pad']:
   s=re.sub(r'<section class="'+cls+r'"[\s\S]*?</section>','',s)
  s=re.sub(r'<section class="visit-new section-pad"[\s\S]*?</section>','<section class="visit-new section-pad" id="visit"><h2>Contact</h2><p data-template-contact></p></section>',s)
  s=re.sub(r'<div class="hero-slides">[\s\S]*?</div><div class="vertical">','<div class="hero-slides"><article class="hero-slide current"><img class="hero-img" src="assets/table-v2.jpg" alt="Restaurant table"><div class="hero-shade"></div><div class="hero-content"><h1>Restaurant</h1></div></article></div><div class="vertical">',s)
 s=re.sub(r'<a[^>]*data-content-link[^>]*>[\s\S]*?</a>','',s)
 s=re.sub(r'<(?:span)[^>]*data-content-key[^>]*>[\s\S]*?</span>',lambda m:'<span>Restaurant</span>' if any(x in m[0] for x in ['명가','MYEONGGA','Myeongga','มยองกา']) else re.sub(r' data-content-key="[^"]*"','',m[0]),s)
 s=s.replace('명가','식당').replace('Myeongga','Restaurant').replace('MYEONGGA','RESTAURANT').replace('myengga','restaurant').replace('myeongga','restaurant')
 s=re.sub(r'212/16[^<\n]*','[Restaurant address]',s);s=re.sub(r'\+66[^<\n]*','[Restaurant phone]',s)
 p.write_text(s)
for p in (dest/'server').glob('*.mjs'):
 s=p.read_text().replace('myengga','restaurant-template').replace('Myeongga','Restaurant').replace('명가','식당').replace('มยองกา','ร้านอาหาร');p.write_text(s)
for name in ['menu-descriptions.js']:
 p=dest/'dist'/name;p.write_text(p.read_text().replace('명가','식당').replace('Myeongga','Restaurant').replace('มยองกา','ร้านอาหาร'))
(dest/'dist/indexnow-key.txt').unlink(missing_ok=True)
for name in ['storefront-original','interior-hall-original','interior-table-original','yoon-workshop-original']:
 for asset in (dest/'dist/assets').glob(name+'.*'):asset.unlink()
# Vendor-specific venue photos are not generic restaurant assets.
for name in ['storefront-original.jpg','interior-hall-original.jpg','interior-table-original.jpg','yoon-workshop-original.png','location-map.webp']:(dest/'dist/assets'/name).unlink(missing_ok=True)
(dest/'TEMPLATE.json').write_text(json.dumps({'version':'1.0.0','kind':'restaurant','features':['responsive-trilingual-site','cms','menu-prices-images','hero-slides','magazine','reservations-dual-email','D1','R2','site-admin','consent','country-stats','GA4-opt-in','A4-menu-PDF','localized-slugs','SSR-SEO'],'requires_new_connections':['company_id','D1 database','R2 bucket','domain','administrator credentials','Resend configuration'],'contains_credentials':False,'contains_live_company_records':False},indent=2))
(dest/'README.md').write_text('''# Restaurant template v1\n\n기능과 화면 구성을 재사용하는 식당 템플릿입니다. 운영 연결·계정·이메일·실제 차림표·매거진 기록은 포함하지 않습니다.\n\n새 사이트는 반드시 새 사이트 slug, 도메인, 회사 작업공간, D1, R2를 지정하세요. 다른 회사의 ID·회원·권한·예약·통계·비밀 키는 복제하지 않습니다.\n\n1. wrangler.json의 REPLACE 값을 새 사이트 값으로 교체합니다.\n2. 회사별 D1/R2 생성·마이그레이션을 완료합니다.\n3. 새 식당이 제공한 주소·전화·이메일·메뉴·가격·사진·인사말만 입력합니다.\n4. 비밀 설정은 새로 생성합니다. 로컬 관리자 우회는 운영에 넣지 않습니다.\n5. 서버/seo.mjs의 식당명·주소·전화 기본값 및 공개 정책의 처리 주체를 새 식당으로 설정합니다.\n6. 템플릿의 빈 콘텐츠·연결 값을 운영 완료로 간주하지 않습니다. 반응형·권한 분리·메일·PDF·SEO를 실제 연결 후 검증하고 1회 배포합니다.\n\n기본 폴더: dist(화면), server(권한/API/SEO), migrations(D1), TEMPLATE.json(기능/필수 연결). 원본 명가 사이트의 문구와 운영 데이터는 복제 대상이 아닙니다.\n''')
zip_path=r/'templates'/'restaurant-v1.zip'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED) as z:
 for p in dest.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(dest.parent))
print('Restaurant template saved without runtime credentials or company records.')
# Rebuild editable field records from the neutral pages; do not carry company IDs.
from html.parser import HTMLParser
from html import escape
import hashlib
neutral={'privacy.html':'Privacy & cookie notice','terms.html':'Reservation terms'}
for filename,title in neutral.items():(dest/'dist'/filename).write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Restaurant · '+title+'</title><link rel="stylesheet" href="/style.css"></head><body><main class="section-pad"><a href="/">Restaurant</a><h1>'+title+'</h1><p>Provide this restaurant’s controller identity, contact details, purposes, retention and reservation terms before launch.</p></main><script src="site-content.js"></script></body></html>')
site=json.loads((dest/'dist/site.json').read_text());records={}
class Annotate(HTMLParser):
 def __init__(self,page):super().__init__(convert_charrefs=False);self.page=page;self.out=[];self.stack=[]
 def handle_starttag(self,t,a):
  attrs=dict(a);raw=self.get_starttag_text();raw=re.sub(r' data-content-(key|image|link)="[^"]*"','',raw)
  if t=='img' and attrs.get('src'):
   id='image-'+hashlib.sha256((self.page+'|'+attrs['src']).encode()).hexdigest()[:12];raw=raw[:-1]+' data-content-image="'+id+'">';records[id]={'id':id,'page':self.page,'type':'image','label':attrs.get('alt','Image'),'value':dict.fromkeys(['ko','en','th'],attrs['src'])}
  self.out.append(raw)
  if t not in ['img','input','meta','link','br','hr']:self.stack.append(t)
 def handle_endtag(self,t):
  self.out.append('</'+t+'>')
  if t in self.stack:self.stack=self.stack[:len(self.stack)-1-self.stack[::-1].index(t)]
 def handle_data(self,s):
  value=s.strip()
  if value and not any(t in self.stack for t in ['script','style','select','option','title']):
   id='text-'+hashlib.sha256((self.page+'|'+value).encode()).hexdigest()[:12];records[id]={'id':id,'page':self.page,'type':'text','label':value[:80],'value':dict.fromkeys(['ko','en','th'],value)};self.out.append('<span data-content-key="'+id+'">'+s+'</span>')
  else:self.out.append(s)
 def handle_decl(self,s):self.out.append('<!'+s+'>')
 def handle_entityref(self,s):self.out.append('&'+s+';')
 def handle_charref(self,s):self.out.append('&#'+s+';')
for filename in ['index.html','menu.html','events.html','privacy.html','book.html','terms.html']:
 p=dest/'dist'/filename;s=p.read_text().replace('assets/storefront-original.jpg','assets/table-v2.jpg').replace('assets/interior-hall-original.jpg','assets/space-room-v2.jpg').replace('assets/interior-table-original.jpg','assets/space-group-v2.jpg').replace('자료 사진','공간 이미지');a=Annotate(filename);a.feed(s);p.write_text(''.join(a.out))
site['fields']=list(records.values());(dest/'dist/site.json').write_text(json.dumps(site,ensure_ascii=False,indent=2))
for p in (dest/'server').glob('*.mjs'):
 s=p.read_text().replace('212/16–17 Sukhumvit Plaza, Soi Sukhumvit 12','[Restaurant address]').replace('+66-2-229-4658','[Restaurant phone]');p.write_text(s)
credits=json.loads((dest/'dist/photo-credits.json').read_text());(dest/'dist/photo-credits.json').write_text(json.dumps([x for x in credits if not any(w in str(x).lower() for w in ['wongnai','workshop','korean-culture','tripadvisor'])],ensure_ascii=False,indent=2))
messages=json.loads((dest/'dist/locales.json').read_text());messages={k:v for k,v in messages.items() if not any(w in (k+str(v)).lower() for w in ['myeongga','명가','윤대숙','박종각','มยองกา','212/16','4658','5595','한국문화원','cultural center'])};(dest/'dist/locales.json').write_text(json.dumps(messages,ensure_ascii=False,indent=2));p=dest/'dist/i18n.js';s=p.read_text();s=re.sub(r'const messages=.*?;\nlet language',lambda _:'const messages='+json.dumps(messages,ensure_ascii=False)+';\nlet language',s,count=1,flags=re.S);p.write_text(s)
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED) as z:
 for p in dest.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(dest.parent))
print('Neutral template CMS regenerated:',len(records),'editable fields.')
