import json,subprocess,pathlib,re,concurrent.futures
root=pathlib.Path(__file__).parent/'dist';pages=[]
for f in pathlib.Path('/private/tmp').glob('mg-cat-*.json'):
 pages.extend(json.loads(f.read_text()).get('query',{}).get('pages',{}).values())
for f in ['/private/tmp/myeongga-beef-all.json','/private/tmp/mg-extra.json']:
 if pathlib.Path(f).exists():pages.extend(json.load(open(f)).get('query',{}).get('pages',{}).values())
names={'File:Korean barbecue-Galbi-06.jpg':('beef-grill',None),'File:Korean barbeque-Yangnyeom galbi-01.jpg':('galbi-plated','양념갈비'),'File:Beef Bulgogi(BBQ).jpg':('bulgogi','불고기'),'File:2016.06.11.105029 Japchae Heidelberg.jpg':('japchae','잡채'),'File:2020-03-11 12.25.16 분식집 떡볶이.jpg':('tteokbokki','떡볶이'),'File:2015년 3월 8일 당근이 많이 들어간 김밥.jpg':('gimbap','김밥'),'File:Korean Beef Tartare.jpg':('yukhoe','육회'),'File:Bottle soju.jpg':('soju','소주'),'File:Korean stew-Kimchi jjigae-01.jpg':('kimchi-stew','김치찌개'),'File:Korean barbeque-Samgyeopsal-05.jpg':('pork','삼겹살'),'File:Naengmyeon 2.jpg':('naengmyeon','물냉면')}
unique={p['title']:p for p in pages if p['title'] in names and 'imageinfo' in p}
def get(p):
 i=p['imageinfo'][0];m=i['extmetadata'];name,ko=names[p['title']];out=root/'assets'/f'{name}.jpg'
 subprocess.run(['curl','-sSL','--fail','--max-time','40',i['url'],'-o',str(out)],check=True)
 subprocess.run(['sips','-Z','1800' if name=='beef-grill' else '1200','-s','formatOptions','83',str(out)],stdout=subprocess.DEVNULL,check=True)
 return {'file':name+'.jpg','ko':ko,'title':p['title'],'artist':re.sub('<[^>]*>','',m.get('Artist',{}).get('value','')),'license':m.get('LicenseShortName',{}).get('value'),'license_url':m.get('LicenseUrl',{}).get('value'),'source':i['descriptionurl'],'changes':'Resized for web; displayed with CSS crop. Photo license preserved.'}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as e:credits=list(e.map(get,unique.values()))
p=root/'photo-credits.json';old=json.loads(p.read_text());known={x['file'] for x in old};old += [c for c in credits if c['file'] not in known];p.write_text(json.dumps(old,ensure_ascii=False,indent=2));print('Added:',[(c['file'],c['ko']) for c in credits])
