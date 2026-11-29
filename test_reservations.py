import unittest,tempfile,uuid,json
from pathlib import Path
from datetime import datetime,timedelta
from unittest.mock import patch
import reservations as r
class BookingTests(unittest.TestCase):
 def setUp(self):
  tomorrow=datetime.now(r.TZ)+timedelta(days=1)
  self.data=dict(name='Test',phone='000',email='test@example.com',date=tomorrow.strftime('%Y-%m-%d'),time='18:00',guests='2',space='room',notes='',consent='on',requestId=str(uuid.uuid4()))
 def test_unconfigured(self):
  with patch.dict('os.environ',{},clear=True):self.assertEqual(r.send(self.data)[0],503)
 def test_validation(self):
  for change in [dict(date='2020-01-01'),dict(guests='0'),dict(guests='101'),dict(email='bad'),dict(consent=''),dict(space='fake'),dict(notes='x'*1001)]:
   with self.subTest(change=change),self.assertRaises(ValueError):r.validate({**self.data,**change})
 def test_delivery_and_idempotency(self):
  calls=[]
  class Response:
   def __enter__(self):return self
   def __exit__(self,*args):pass
   def read(self):return b'{"id":"mock-only"}'
  def provider(request,timeout):calls.append(request);return Response()
  settings=dict(RESEND_API_KEY='mock',RESEND_FROM_EMAIL='mock@example.com',RESERVATION_TO_EMAIL='manager@example.com')
  with patch.dict('os.environ',settings),tempfile.TemporaryDirectory() as tmp:
   path=Path(tmp)/'test.db'
   code,result=r.send(self.data,provider,path);self.assertEqual(code,200)
   self.assertIn('STATUS:TENTATIVE',result['calendar']);self.assertIn('T110000Z',result['calendar'])
   self.assertEqual(r.send(self.data,provider,path)[0],200);self.assertEqual(len(calls),1)
   self.assertEqual(r.send({**self.data,'guests':'3'},provider,path)[0],409)
   payload=json.loads(calls[0].data);self.assertEqual(payload['reply_to'],self.data['email']);self.assertTrue(payload['attachments'])
 def test_provider_failure_is_not_success(self):
  def fail(*args,**kwargs):raise OSError('mock failure')
  with patch.dict('os.environ',dict(RESEND_API_KEY='mock',RESEND_FROM_EMAIL='mock',RESERVATION_TO_EMAIL='mock')),tempfile.TemporaryDirectory() as tmp:
   self.assertEqual(r.send(self.data,fail,Path(tmp)/'test.db')[0],502)
if __name__=='__main__':unittest.main()
