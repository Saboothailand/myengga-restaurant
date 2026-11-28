import json, pathlib, urllib.request, re, subprocess
root=pathlib.Path(__file__).parent/'dist'
pages=[]
for n in ['selected','pajeon']: pages.extend(json.load(open('/private/tmp/myeongga-'+n+'.json'))['query']['pages'].values())
names={'File:Galbi-gui 1.jpg':'galbi','File:Galbi-gui 2.jpg':'galbi-detail','File:Korean cuisine-Bibimbap-06.jpg':'bibimbap','File:Korean food-Bibim ssambap and various banchan-01.jpg':'table','File:2020-08-24 things places in south korea IMG 1159.jpg':'pajeon'}
credits=[]
for p in pages:
 if p['title'] not in names:continue
 i=p['imageinfo'][0]; m=i['extmetadata']; name=names[p['title']];url=i['url']
 req=urllib.request.Request(url,headers={'User-Agent':'MyeonggaDesign/1.0'})
 subprocess.run(['curl','-sSL','--fail','--max-time','45',url,'-o',str(root/'assets'/f'{name}.jpg')],check=True)
 credits.append({'file':name+'.jpg','title':p['title'],'artist':re.sub('<[^>]*>','',m.get('Artist',{}).get('value','')),'license':m.get('LicenseShortName',{}).get('value'),'license_url':m.get('LicenseUrl',{}).get('value'),'source':i['descriptionurl'],'changes':'Displayed with CSS crop; original file unmodified.'})
 print(name,'downloaded')
(root/'photo-credits.json').write_text(json.dumps(credits,ensure_ascii=False,indent=2))
