"""Optional first-party daily page totals; no IP, identity or request headers stored."""
from pathlib import Path
from http.cookies import SimpleCookie
from urllib.parse import unquote
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
import json,sqlite3
DB=Path(__file__).parent/'.local/visit-stats.sqlite3'
def record(cookie,data,db_path=None):
    try:
        cookies=SimpleCookie();cookies.load(cookie)
        consent=json.loads(unquote(cookies['myeongga_cookie_consent'].value))
        if consent.get('version')!=1 or consent.get('stats') is not True:return 403,{'error':'consent_required'}
    except (KeyError,ValueError,TypeError):return 403,{'error':'consent_required'}
    page=data.get('path')
    if page not in ('/','/index.html','/menu.html','/events.html'):return 400,{'error':'invalid_page'}
    page='/index.html' if page=='/' else page;today=datetime.now(ZoneInfo('Asia/Bangkok')).date();path=db_path or DB
    path.parent.mkdir(parents=True,exist_ok=True);path.parent.chmod(0o700)
    with sqlite3.connect(path) as db:
        path.chmod(0o600);db.execute('CREATE TABLE IF NOT EXISTS totals(day TEXT, page TEXT, views INTEGER, PRIMARY KEY(day,page))')
        db.execute('INSERT INTO totals VALUES(?,?,1) ON CONFLICT(day,page) DO UPDATE SET views=views+1',(today.isoformat(),page))
        db.execute('DELETE FROM totals WHERE day<?',((today-timedelta(days=29)).isoformat(),))
    return 200,{'ok':True}
