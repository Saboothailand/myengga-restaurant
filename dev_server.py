#!/usr/bin/env python3
"""Local-only static preview with automatic refresh; no external dependencies."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import hashlib, json, time, threading, argparse
import reservations
import visit_stats
ROOT=Path(__file__).resolve().parent/'dist'
RELOAD=b'''<script>(()=>{let v;const e=new EventSource('/__dev_events');e.onmessage=m=>{const x=JSON.parse(m.data);if(v&&v!==x.version)location.reload();v=x.version};})();</script>'''
def fingerprint():
    return hashlib.sha256('|'.join(f'{p.relative_to(ROOT)}:{p.stat().st_mtime_ns}:{p.stat().st_size}' for p in sorted(ROOT.rglob('*')) if p.is_file()).encode()).hexdigest()[:20]
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def do_GET(self):
        path=self.path.split('?',1)[0]
        if path=='/api/booking-config':
            self.json_response(200,{'ready':reservations.ready(),'timezone':'Asia/Bangkok'});return
        if path=='/__dev_events':
            self.send_response(200);self.send_header('Content-Type','text/event-stream');self.send_header('Connection','keep-alive');self.end_headers()
            version=None;heartbeat=0
            try:
                while True:
                    current=fingerprint()
                    if current!=version:
                        self.wfile.write(('data: '+json.dumps({'version':current})+'\n\n').encode());self.wfile.flush();version=current
                    elif heartbeat%20==0:self.wfile.write(b': heartbeat\n\n');self.wfile.flush()
                    heartbeat+=1;time.sleep(.5)
            except (BrokenPipeError,ConnectionResetError,OSError):pass
            return
        if path in ('/','/index.html','/menu.html','/events.html'):
            content=(ROOT/('index.html' if path=='/' else path.lstrip('/'))).read_bytes().replace(b'</body>',RELOAD+b'</body>')
            self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(content)));self.end_headers();self.wfile.write(content);return
        super().do_GET()
    def json_response(self,status,data):
        content=json.dumps(data).encode();self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(content)));self.end_headers();self.wfile.write(content)
    def do_POST(self):
        if self.path not in ('/api/reservations','/api/visit-stats'):self.json_response(404,{'error':'not_found'});return
        origin=self.headers.get('Origin')
        if origin and origin!='http://'+self.headers.get('Host',''):self.json_response(403,{'error':'invalid_origin'});return
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=8192:raise ValueError('invalid_size')
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict):raise ValueError('invalid_body')
            status,result=visit_stats.record(self.headers.get('Cookie',''),data) if self.path=='/api/visit-stats' else reservations.send(data);self.json_response(status,result)
        except (ValueError,TypeError,KeyError):self.json_response(400,{'error':'invalid_reservation'})
class Server(ThreadingHTTPServer):daemon_threads=True
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8146);args=parser.parse_args()
    server=Server(('127.0.0.1',args.port),Handler)
    print(f'Myeongga live preview: http://127.0.0.1:{args.port}/',flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:server.shutdown()
