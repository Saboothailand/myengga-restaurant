"""Server-only Resend reservation delivery. Existing M31 credentials can be injected by its operator."""
import os,json,re,hashlib,sqlite3,base64
from pathlib import Path
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
from urllib.request import Request,urlopen
from urllib.error import HTTPError
TZ=ZoneInfo('Asia/Bangkok')
DB=Path(__file__).parent/'.local/reservations.sqlite3'
def config():
    return {k:os.environ.get(k,'') for k in ('RESEND_API_KEY','RESEND_FROM_EMAIL','RESERVATION_TO_EMAIL')}
def ready():return all(config().values())
def validate(data):
    for key,limit in [('name',80),('phone',40),('email',200),('notes',1000)]:
        value=data.get(key,'')
        if not isinstance(value,str) or len(value)>limit or (key!='notes' and not value.strip()):raise ValueError('invalid_'+key)
    if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',data['email']):raise ValueError('invalid_email')
    if not re.fullmatch(r'[a-f0-9-]{36}',data.get('requestId','')):raise ValueError('invalid_request')
    if data.get('space') not in ('any','room','hall','group') or data.get('consent')!='on':raise ValueError('invalid_consent_or_space')
    try:
        guests=int(data['guests']);visit=datetime.strptime(data['date']+' '+data['time'],'%Y-%m-%d %H:%M').replace(tzinfo=TZ)
    except (KeyError,ValueError,TypeError):raise ValueError('invalid_visit')
    if not 1<=guests<=100 or visit<=datetime.now(TZ) or visit>datetime.now(TZ)+timedelta(days=366):raise ValueError('invalid_visit')
    return visit
def calendar(data,visit):
    start=visit.astimezone(ZoneInfo('UTC')).strftime('%Y%m%dT%H%M%SZ');end=(visit+timedelta(hours=2)).astimezone(ZoneInfo('UTC')).strftime('%Y%m%dT%H%M%SZ')
    return '\r\n'.join(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Myeongga//Reservation Request//KO','BEGIN:VEVENT','UID:'+data['requestId']+'@myeongga.local','DTSTAMP:'+datetime.now(ZoneInfo('UTC')).strftime('%Y%m%dT%H%M%SZ'),'DTSTART:'+start,'DTEND:'+end,'SUMMARY:명가 방문 요청 (확정 대기)','STATUS:TENTATIVE','DESCRIPTION:매장 확인 연락 후 예약 확정. Bangkok time (UTC+7).','END:VEVENT','END:VCALENDAR',''])
def send(data,transport=None,db_path=None):
    visit=validate(data)
    if not ready():return 503,{'error':'mail_not_connected'}
    path=db_path or DB;path.parent.mkdir(parents=True,exist_ok=True);path.parent.chmod(0o700)
    digest=hashlib.sha256(json.dumps(data,sort_keys=True).encode()).hexdigest();ics=calendar(data,visit)
    with sqlite3.connect(path,timeout=30) as db:
        path.chmod(0o600)
        db.execute('CREATE TABLE IF NOT EXISTS deliveries(id TEXT PRIMARY KEY, digest TEXT, sent INTEGER)')
        db.execute('BEGIN IMMEDIATE');row=db.execute('SELECT digest,sent FROM deliveries WHERE id=?',(data['requestId'],)).fetchone()
        if row and row[0]!=digest:return 409,{'error':'request_changed'}
        if row and row[1]:return 200,{'ok':True,'calendar':ics}
        c=config();text='명가 예약 요청 — 확인 후 고객에게 연락해 주세요.\n\n'+'\n'.join(f'{k}: {data[k]}' for k in ('name','phone','email','date','time','guests','space','notes'))
        payload={'from':c['RESEND_FROM_EMAIL'],'to':[c['RESERVATION_TO_EMAIL']],'reply_to':data['email'],'subject':f"명가 예약 요청 · {data['date']} · {int(data['guests'])}명",'text':text,'attachments':[{'filename':'reservation.ics','content':base64.b64encode(ics.encode()).decode()}]}
        request=Request('https://api.resend.com/emails',data=json.dumps(payload).encode(),headers={'Authorization':'Bearer '+c['RESEND_API_KEY'],'Content-Type':'application/json','Idempotency-Key':'myeongga-'+data['requestId']},method='POST')
        try:
            with (transport or urlopen)(request,timeout=20) as response:
                result=json.loads(response.read())
                if not result.get('id'):raise ValueError('provider_failed')
        except Exception:return 502,{'error':'delivery_failed'}
        db.execute('INSERT OR REPLACE INTO deliveries VALUES(?,?,1)',(data['requestId'],digest));db.commit()
    return 200,{'ok':True,'calendar':ics}
