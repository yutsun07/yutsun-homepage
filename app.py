import json,base64,re,datetime,io
from flask import *
from werkzeug.security import generate_password_hash,check_password_hash
import os,secrets,sqlite3,time
from pathlib import Path
app=Flask(__name__)
root=Path(__file__).resolve().parent
data=Path(os.getenv('DATA_DIR',root/'private'))
data.mkdir(exist_ok=True,parents=True)
def key(name):
 p=data/name
 if not p.exists():p.write_text(secrets.token_urlsafe(32))
 return p.read_text().strip()
app.secret_key=key('secret')
app.config.update(MAX_CONTENT_LENGTH=14000000,SESSION_COOKIE_SAMESITE='Strict',SESSION_COOKIE_SECURE=bool(os.getenv('PUBLIC_URL')))
def db():
 c=sqlite3.connect(data/'blog.db')
 c.row_factory=sqlite3.Row
 return c
with db() as c:
 c.execute('create table if not exists items(id integer primary key autoincrement,title,kind,body,cover,pub,day)')
 c.execute('create table if not exists owner(password)')
 c.execute('create table if not exists profile(id integer primary key, nickname text, avatar text)')
 c.execute("insert or ignore into profile values(1,'小满',null)")
 if not c.execute('pragma user_version').fetchone()[0]:
  for i,t,a,k in [(0,'挪威的森林','村上春树','在读'),(5,'午夜图书馆','马特·海格','想读'),(4,'局外人','阿尔贝·加缪','已读'),(6,'渺小一生','柳原汉雅','想读'),(7,'思考，快与慢','丹尼尔·卡尼曼','已读')]:
   c.execute("insert into items values(null,?,?,?,?,1,'')",(t,k,a,f'/static/{i}.jpg'))
  for t,k,b,d in [('给周末留一点空白','随笔','把周六的闹钟关掉，任凭阳光爬到枕边。醒来时，楼下已经有人在收拾早市。\n\n我去买了最后一束洋桔梗。回家找花瓶，翻出一只落灰的玻璃壶，洗净，倒水，把花插进去。一个上午就这么过去了。','2026-11-09'),('读《局外人》，从一杯咖啡说起','读书札记','合上书，记得最清楚的竟然是那杯加了牛奶的咖啡。\n\n一个人在守灵时喝下的东西，后来竟成了旁人判断他爱不爱母亲的证据。想到这里，我在页边写下一个问题。我们习惯从哪些小动作里，擅自读出别人的心？','2026-11-19'),('散步的时候，收集绿色','随笔','今天换了一条回家的路。旧楼的窗台上有一排薄荷，菜场门口有一把湿漉漉的葱，还有一辆落满梧桐叶的绿色自行车。\n\n走到家门口时，我才想起耳机一直没有打开。','2026-12-02')]:
   c.execute('insert into items values(null,?,?,?,null,1,?)',(t,k,b,d))
  c.execute('pragma user_version=1')

 if c.execute('pragma user_version').fetchone()[0]<2:
  c.execute('alter table items add column parent integer')
  for b in c.execute("select id,title from items where kind in ('在读','已读','想读')"):
   c.execute("update items set parent=? where kind='读书札记' and instr(title,?)>0 and parent is null",(b['id'],'《'+b['title']+'》'))
  c.execute('pragma user_version=2')
 c.execute("create table if not exists extras(id integer primary key, meta text, filename text, content blob)")

# Site owner notes and the moderated public guestbook.
from urllib.parse import urlsplit
from collections import deque
from threading import Lock

with db() as c:
 c.execute('create table if not exists stationery (id integer primary key, content text not null)')
 c.execute("""create table if not exists guestbook (
  id integer primary key autoincrement, nickname text not null, picture integer not null,
  message text not null, created integer not null, visible integer not null default 0,
  reply text not null default '')""")
 c.execute('create index if not exists guest_visibility on guestbook(visible,id)')

def field(j,name,limit):
 value=j.get(name,'')
 if not isinstance(value,str) or len(value.strip())>limit:abort(400,'内容超出长度限制。')
 return value.strip()

profile_fields=dict(bio=460,signature=64,tags=90,qq=300,steam=300,github=300,gmail=254,hidden=100,details=1500,friends=6000,welcome=200,site=32,showcase=600)

@app.post('/stationery')
def stationery():
 if not session.get('owner'):abort(403)
 j=request.json
 if not isinstance(j,dict):abort(400)
 fields={k:field(j,k,n) for k,n in profile_fields.items()}
 for line in fields['friends'].splitlines():
  if not line.strip():continue
  bits=line.split('|')
  if len(bits)!=2 or not bits[0].strip() or not valid_url(bits[1].strip()):return '友链请按 名称 | https://网址 的格式填写。',400
 if fields['gmail'] and not re.fullmatch(r'[a-zA-Z0-9_+-]+(?:\.[a-zA-Z0-9_+-]+)*@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+',fields['gmail']):
  return '请填写完整的 Gmail 邮箱地址，或留空隐藏。',400
 for name in ('qq','steam','github'):
  url=fields[name]
  if not url or (name=='qq' and re.fullmatch('[0-9]{5,15}',url)):continue
  try:
   u=urlsplit(url)
   if u.scheme!='https' or not u.hostname or u.username or re.search(r'[\s\\]',url):raise ValueError()
  except ValueError:return '请填写完整的 https:// 个人主页链接，QQ 也可以填写纯数字号码。',400
 with db() as c:
  old=c.execute('select content from stationery where id=1').fetchone()
  old=json.loads(old[0]) if old else {}
  old.update({k:v for k,v in fields.items() if k in j})
  c.execute('insert or replace into stationery values(1,?)',(json.dumps(old),))
 return jsonify(ok=True)

@app.get('/guestbook')
def guest_list():
 pending=request.args.get('pending')=='1'
 if pending and not session.get('owner'):abort(403)
 with db() as c:
  count=c.execute('select count(*) from guestbook where removed=0 and visible=?',(int(not pending),)).fetchone()[0]
  page=max(1,min(request.args.get('page',1,type=int),(count+7)//8))
  result=c.execute('select * from guestbook where removed=0 and visible=? order by pin desc,id desc limit 8 offset ?',(int(not pending),(page-1)*8))
  entries=[]
  for r in result.fetchall():
   counts={v[0]:v[1] for v in c.execute('select icon,count(*) from reactions where mid=? group by icon',(r['id'],))}
   mine=c.execute('select icon from reactions where mid=? and visitor=?',(r['id'],session.get('visitor'))).fetchone()
   entries.append(dict(r,counts=counts,mine=mine[0] if mine else ''))
  return jsonify(entries=entries,page=page,count=count)

# Short in-memory cooldown. No visitor addresses are written to the guestbook.
visits=deque(maxlen=500)
guest_lock=Lock()
@app.post('/guestbook')
def leave_message():
 j=request.json
 if not isinstance(j,dict):abort(400)
 name=field(j,'nickname',24) or '匿名访客'
 message=field(j,'message',500)
 url=field(j,'homepage',300)
 if url and not valid_url(url):return '请填写完整的 https:// 个人主页链接。',400
 sticker=field(j,'sticker',8)
 if sticker not in ('','🍓','🌷','🫧','🎀','🐚','💌'):abort(400)
 pic=j.get('picture',0)
 if not message or type(pic)!=int or not 0<=pic<8 or j.get('website'):return '请检查留言内容。',400
 now=int(time.time())
 with guest_lock:
  while visits and visits[0][0]<now-60:visits.popleft()
  if len(visits)>=40 or any(ip==request.remote_addr and now-t<20 for t,ip in visits):
   return '留言太快啦，请稍后再试。',429
  with db() as c:
   if c.execute('select 1 from guestbook where message=? and nickname=? and created>?',(message,name,now-180)).fetchone():
    return '这条留言已经收到啦。',409
   c.execute('insert into guestbook(nickname,picture,message,created,homepage,sticker) values(?,?,?,?,?,?)',(name,pic,message,now,url,sticker))
  visits.append((now,request.remote_addr))
 return jsonify(ok=True)

@app.post('/moderate')
def moderate():
 if not session.get('owner'):abort(403)
 j=request.json
 if not isinstance(j,dict) or type(j.get('id'))!=int:abort(400)
 ident,action=j['id'],j.get('action')
 with db() as c:
  if action in ('delete','undo'):result=c.execute('update guestbook set removed=? where id=?',(now() if action=='delete' else 0,ident))
  elif action=='pin':result=c.execute('update guestbook set pin=1-pin where id=?',(ident,))
  elif action in ('show','hide'):result=c.execute('update guestbook set visible=? where id=?',(int(action=='show'),ident))
  elif action=='reply':result=c.execute('update guestbook set reply=? where id=?',(field(j,'reply',1000),ident))
  else:abort(400)
  if not result.rowcount:return '这条留言已不存在。',404
 return jsonify(ok=True)


@app.before_request
def guard():
 if request.path.startswith('/static/'):return
 if request.path=='/' or request.method=='POST':
  try:daily_backup()
  except Exception:app.logger.exception('自动备份失败')
 if session.get('owner'):
  with db() as c:
   if session.get('epoch','0')!=epoch(c):session.clear()
 if request.path in ['/export','/versions','/restore','/draft','/photo','/password'] and not session.get('owner'):abort(403)
 if request.method=='POST' and request.headers.get('Origin')!=os.getenv('PUBLIC_URL',request.host_url.rstrip('/')):abort(403)
@app.after_request
def headers(r):
 r.headers.update({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'"})
 return r
@app.route('/')
def home():return send_from_directory(root,'index.html')
# File cabinet. Keep deleted rows and their media out of the public catalogue.
import zipfile
import tempfile
with db() as c:
 c.executescript("""
 create table if not exists bin(id integer primary key, stamp integer);
 create table if not exists revisions(num integer primary key, item integer, stamp integer, snapshot text, attachment blob);
 create index if not exists revision_item on revisions(item,num);
 create table if not exists drafts(slot text primary key, stamp integer, content text);
 create table if not exists photos(token text primary key, jpg blob, stamp integer);
 create table if not exists reactions(mid integer, visitor text, icon text, primary key(mid,visitor));
 create table if not exists prefs(name text primary key,value text);
 """)
 for col,spec in [('homepage',"text default ''"),('sticker',"text default ''"),('pin','integer default 0'),('removed','integer default 0')]:
  if col not in [x[1] for x in c.execute('pragma table_info(guestbook)')]:
   c.execute('alter table guestbook add column '+col+' '+spec)
 if c.execute('pragma user_version').fetchone()[0]<3:
  c.execute('drop index if exists calendar_day')
  c.execute('pragma user_version=3')
def now():return int(time.time())
def epoch(c):
 r=c.execute("select value from prefs where name='epoch'").fetchone()
 return r[0] if r else '0'
def valid_url(url):
 try:
  u=urlsplit(url)
  return u.scheme=='https' and u.hostname and not u.username and not re.search(r'[\s\\]',url)
 except ValueError:return False
def snapshot(c,i):
 row=c.execute('select items.*,meta,filename,content from items left join extras using(id) where id=?',(i,)).fetchone()
 if not row:return
 d=dict(row)
 blob=d.pop('content')
 c.execute('insert into revisions(item,stamp,snapshot,attachment) values(?,?,?,?)',(i,now(),json.dumps(d,ensure_ascii=False),blob))
 c.execute('delete from revisions where item=? and num not in (select num from revisions where item=? order by num desc limit 20)',(i,i))
def visible_part(row,key):
 return bool(row['pub'] and row['meta'].get(key,True))
def obscure(row):
 m=row['meta']
 if row['kind']=='日历':
  if not visible_part(row,'showMood'):m['mood']=''
  if not visible_part(row,'showPlan'):row['body']=''
 if row['kind']=='跑团':
  if not visible_part(row,'showPeople'):m.pop('people',None)
  if not visible_part(row,'showText'):
   row['body']=''
   for key in ['summary','refs','tags']:m.pop(key,None)
  if not visible_part(row,'showLog'):m.pop('log',None);row['filename']=None
 return row
def game_content(body,meta):
 # The old game body mixed a synopsis with optional screenshot markup.
 meta.pop('summary',None)
 if meta.get('state') not in ('想玩','游玩中','已通关'):meta.pop('state',None)
 photo=r'!\[[^\]\n]*\]\(/media/[a-f0-9]{32}\.jpg(?:#(?:plain|polaroid|film|tape|collage|window))?\)'
 return '\n'.join(line.strip() for line in body.splitlines() if re.fullmatch(photo,line.strip()))

def catalogue(c,owner):
 records=[]
 for r in c.execute("""select items.id,title,kind,body,pub,day,parent,case when cover is not null then '/image/'||items.id end cover,
 meta,filename,bin.stamp removed from items left join extras using(id) left join bin using(id)
 where kind not in ('地点','旅行计划','旅行日记','摄影') and (? or (pub=1 and bin.id is null)) order by items.id desc""",(owner,)):
  d=dict(r)
  d['meta']=json.loads(d['meta'] or '{}')
  if d['kind']=='游戏碟':d['body']=game_content(d['body'],d['meta'])
  records.append(d if owner else obscure(d))
 if not owner:
  ids={r['id'] for r in records}
  for r in records:
   if 'refs' in r['meta']:r['meta']['refs']=[i for i in r['meta']['refs'] if i in ids]
 return records

@app.get('/items')
def items():
 admin=bool(session.get('owner')) and request.args.get('visitor')!='1'
 with db() as c:
  rows=catalogue(c,admin)
  profile=c.execute("select nickname, avatar is not null as custom from profile where id=1").fetchone()
  info=c.execute('select content from stationery where id=1').fetchone()
  saved=json.loads(info[0]) if info else {}
  notes={k:saved[k] for k in profile_fields if k in saved}
  if not admin:
   for k in ['qq','steam','github','gmail']:
    if k in notes.get('hidden','').split(','):notes.pop(k,None)
   notes.pop('hidden',None)
  pending=c.execute('select count(*) from guestbook where visible=0 and removed=0').fetchone()[0] if admin else 0
  drafts=[dict(r) for r in c.execute("select slot,stamp,json_extract(content,'$.title') title from drafts order by stamp desc")] if admin else []
  return jsonify(profile=dict(profile,notes=notes,pending=pending),admin=admin,setup=not c.execute('select * from owner').fetchone(),rows=rows,drafts=drafts)

@app.post('/password')
def password():
 j=request.json
 with db() as c:
  c.execute('begin immediate')
  if not check_password_hash(c.execute('select password from owner').fetchone()[0],j['current']):return '原密码不正确。',400
  if not 12<=len(j['new'])<=256:return '密码需为 12 至 256 个字符。',400
  c.execute('update owner set password=?',(generate_password_hash(j['new']),))
  session['epoch']=secrets.token_hex(16)
  c.execute("insert or replace into prefs values('epoch',?)",(session['epoch'],))
 return jsonify(ok=True)

@app.post('/draft')
def draft():
 j=request.json
 slot=field(j,'slot',140)
 if not slot:abort(400)
 with db() as c:
  if j.get('discard'):c.execute('delete from drafts where slot=?',(slot,))
  elif 'data' in j:
   c.execute('insert or replace into drafts values(?,?,?)',(slot,now(),json.dumps(j['data'],ensure_ascii=False)))
  else:
   row=c.execute('select content from drafts where slot=?',(slot,)).fetchone()
   return jsonify(data=json.loads(row[0]) if row else None)
 return jsonify(ok=True)

@app.post('/versions')
def versions():
 j=request.json
 i=j['id']
 with db() as c:
  c.execute('begin immediate')
  if not j.get('version'):
   return jsonify(entries=[dict(r) for r in c.execute("select num,stamp,json_extract(snapshot,'$.title') title,json_extract(snapshot,'$.pub') pub from revisions where item=? order by num desc",(i,))])
  row=c.execute('select * from revisions where item=? and num=?',(i,j['version'])).fetchone()
  if not row:abort(404)
  d=json.loads(row['snapshot'])
  if d['parent'] and not c.execute('select 1 from items where id=? and id not in (select id from bin)',(d['parent'],)).fetchone():return '请先恢复所属条目。',409
  if d['kind']=='日历' and collision(c,d['day'],i):return '当天已有记录。',409
  snapshot(c,i)
  c.execute('update items set title=:title,kind=:kind,body=:body,cover=:cover,pub=:pub,day=:day,parent=:parent where id=:id',d)
  c.execute('insert or replace into extras values(?,?,?,?)',(i,d['meta'] or '{}',d['filename'],row['attachment']))
 return jsonify(ok=True)
def collision(c,day,i):
 return c.execute("select 1 from items where kind='日历' and day=? and id!=? and id not in(select id from bin)",(day,i or 0)).fetchone()
@app.post('/restore')
def restore_record():
 i=request.json['id']
 with db() as c:
  c.execute('begin immediate')
  row=c.execute('select * from items join bin using(id) where id=?',(i,)).fetchone()
  if not row:abort(404)
  if row['kind']=='日历' and collision(c,row['day'],i):return '当天已有记录，请先移走冲突的记录。',409
  if row['parent'] and c.execute('select 1 from bin where id=?',(row['parent'],)).fetchone():return '请先恢复所属条目。',409
  c.execute('delete from bin where id=?',(i,))
 return jsonify(ok=True)

@app.post('/photo')
def photo():
 try:buf=base64.b64decode(request.json['data'].split(',',1)[1],validate=True)
 except (ValueError,IndexError):abort(400)
 if not buf.startswith(b'\xff\xd8') or len(buf)>4500000:return '图片过大，请换一张较小的图片。',400
 token=secrets.token_hex(16)
 with db() as c:c.execute('insert into photos values(?,?,?)',(token,buf,now()))
 return jsonify(url='/media/'+token+'.jpg')
@app.get('/media/<token>.jpg')
def media(token):
 with db() as c:
  if not session.get('owner'):
   if not any(request.path in r['body'] or request.path in r['meta'].get('card','') for r in catalogue(c,False)):abort(404)
  row=c.execute('select jpg from photos where token=?',(token,)).fetchone()
  if not row:abort(404)
  return Response(row[0],mimetype='image/jpeg')

@app.get('/export')
def export():
 file=tempfile.SpooledTemporaryFile(max_size=4000000)
 with db() as c,zipfile.ZipFile(file,'w',zipfile.ZIP_DEFLATED) as z:
  c.execute('begin')
  records=catalogue(c,True)
  z.writestr('catalogue.json',json.dumps(records,ensure_ascii=False,indent=2))
  for row in records:
   i=row['id']
   name=('回收站/' if row['removed'] else '文章/')+str(i)+'-'+re.sub(r'[\\/:*?"<>|\x00-\x1f]','_',row['title'])[:48]
   txt='# '+row['title']+'\n\n'+row['kind']+' · '+row['day']+' · '+('公开' if row['pub'] else '私密')+'\n\n'
   cover=c.execute('select cover from items where id=?',(i,)).fetchone()[0]
   if cover:
    if cover.startswith('/static/'):buf=(root/'static'/Path(cover).name).read_bytes();ext='jpg'
    else:buf=base64.b64decode(cover.split(',')[1]);ext=cover.split('/')[1].split(';')[0]
    fn=f'media/cover-{i}.{ext}'
    z.writestr(fn,buf)
    txt+='![封面](../'+fn+')\n\n'
   txt+=row['body']+'\n\n'+'\n\n'.join('**'+k+'** '+str(v) for k,v in row['meta'].items() if v)
   z.writestr(name+'.md',txt.replace('](/media/','](../media/'))
   if row['filename']:z.writestr('附件/'+str(i)+'-'+Path(row['filename']).name,c.execute('select content from extras where id=?',(i,)).fetchone()[0])
  for r in c.execute('select * from photos'):z.writestr('media/'+r['token']+'.jpg',r['jpg'])
  avatar=c.execute('select avatar from profile').fetchone()[0]
  if avatar:z.writestr('media/avatar.jpg',base64.b64decode(avatar))
  for table in ('drafts','guestbook','stationery'):
   z.writestr(table+'.json',json.dumps([dict(r) for r in c.execute('select * from '+table)],ensure_ascii=False,indent=2))
 file.seek(0)
 return send_file(file,download_name='YuTsun-private-'+time.strftime('%Y%m%d')+'.zip',as_attachment=True,mimetype='application/zip')

@app.post('/react')
def react():
 j=request.json
 if j.get('icon') not in ['♡','✿','✧']:abort(400)
 who=session.setdefault('visitor',secrets.token_hex(12))
 with db() as c:
  c.execute('begin immediate')
  if not c.execute('select id from guestbook where id=? and visible=1 and removed=0',(j['id'],)).fetchone():abort(404)
  old=c.execute('select icon from reactions where mid=? and visitor=?',(j['id'],who)).fetchone()
  if old and old[0]==j['icon']:c.execute('delete from reactions where mid=? and visitor=?',(j['id'],who))
  else:c.execute('insert or replace into reactions values(?,?,?)',(j['id'],who,j['icon']))
 return jsonify(ok=True)

backup_lock=Lock()
backup_day=''
def daily_backup():
 global backup_day
 today=time.strftime('%Y-%m-%d')
 if backup_day==today:return
 with backup_lock:
  if backup_day==today:return
  folder=data/'backups'
  folder.mkdir(exist_ok=True)
  target=folder/('auto_'+today+'.db')
  if not target.exists():
   tmp=target.with_suffix('.tmp')
   with db() as source,sqlite3.connect(tmp) as dest:
    source.backup(dest)
    if dest.execute('pragma integrity_check').fetchone()[0]!='ok':raise ValueError('备份校验失败')
   dest.close()
   tmp.replace(target)
  with db() as c:
   cutoff=now()-30*86400
   c.execute('begin immediate')
   for item, in c.execute('select id from bin where stamp<?',(cutoff,)).fetchall():
    for table,col in [('items','id'),('extras','id'),('bin','id'),('revisions','item')]:c.execute('delete from '+table+' where '+col+'=?',(item,))
   c.execute('delete from guestbook where removed>0 and removed<?',(cutoff,))
   c.execute('delete from reactions where mid not in (select id from guestbook)')
   c.execute("""delete from photos where stamp<? and not exists(select 1 from items where instr(body,photos.token))
    and not exists(select 1 from drafts where instr(content,photos.token))
    and not exists(select 1 from revisions where instr(snapshot,photos.token))
    and not exists(select 1 from extras where instr(meta,photos.token))""",(cutoff,))
  for p in sorted(folder.glob('auto_????-??-??.db'))[:-14]:p.unlink()
  backup_day=today


@app.get('/avatar')
def avatar():
 import base64
 with db() as c:
  image=c.execute('select avatar from profile where id=1').fetchone()[0]
 if not image:return redirect('/static/portrait.svg')
 return Response(base64.b64decode(image),mimetype='image/jpeg')

@app.post('/profile')
def edit_profile():
 if not session.get('owner'):abort(403)
 j=request.json
 name=j.get('nickname','').strip()
 if not 1<=len(name)<=32:return 'ID 需为 1 至 32 个字符。',400
 with db() as c:
  if 'avatar' in j:
   image=j['avatar']
   if image is not None:
    if not image.startswith('data:image/jpeg;base64,') or len(image)>2000000:return '头像格式或大小不符合要求。',400
    image=image.split(',',1)[1]
   c.execute("update profile set avatar=? where id=1",(image,))
  c.execute('update profile set nickname=? where id=1',(name,))
 return 'ok'

@app.get('/image/<int:i>')
def picture(i):
 import base64
 with db() as c:
  row=c.execute("select cover from items where id=? and kind not in ('地点','摄影') and ((pub=1 and id not in (select id from bin)) or ?)",(i,bool(session.get('owner')))).fetchone()
 if not row or not row[0]:abort(404)
 v=row[0]
 if v.startswith('/static/'):return redirect(v)
 return Response(base64.b64decode(v.split(',',1)[1]),mimetype=v[5:v.index(';')])
@app.post('/login')
def login():
 j=request.json
 with db() as c:
  c.execute('begin immediate')
  row=c.execute('select password from owner').fetchone()
  if not row:
   if not secrets.compare_digest(j.get('code','').encode(),key('setup.txt').encode()) or len(j['password'])<12:abort(403)
   c.execute('insert into owner values(?)',(generate_password_hash(j['password']),))
  elif not check_password_hash(row[0],j['password']):abort(403)
  login_epoch=epoch(c)
 session.clear()
 session['owner']=True
 session['epoch']=login_epoch
 return 'ok'
@app.post('/logout')
def logout():session.clear();return 'ok'
@app.get('/log/<int:i>')
def log_file(i):
 with db() as c:
  r=c.execute("select filename,content from extras join items using(id) where id=? and kind='跑团' and ((coalesce(json_extract(meta,'$.showLog'),1) and pub=1 and id not in (select id from bin)) or ?)",(i,bool(session.get('owner')))).fetchone()
 if not r or not r['filename']:abort(404)
 return send_file(io.BytesIO(r['content']),as_attachment=True,download_name=r['filename'],mimetype='application/octet-stream')
@app.post('/save')
def save():
 if not session.get('owner'):abort(403)

 j=request.json
 ident=j.get('id')
 with db() as c:
  c.execute('begin immediate')
  old=c.execute('select * from items where id=?',(ident,)).fetchone()
  if ident and (not old or c.execute('select 1 from bin where id=?',(ident,)).fetchone()):abort(404)
  if j.get('remove'):
   if c.execute('select 1 from items where parent=? and id not in(select id from bin)',(ident,)).fetchone():return '请先移动或删除关联的内容。',409
   c.execute('insert into bin values(?,?)',(ident,now()))
   return jsonify(ok=True)
  k=j['kind']
  books=('在读','已读','想读')
  containers=books+('游戏碟','模组')
  relations={'读书札记':'书','游戏感想':'游戏碟','跑团':'模组'}
  def group(t):return '书' if t in books else t
  if k not in containers+tuple(relations)+('随笔','日历') or (old and group(old['kind'])!=group(k)):abort(400)
  parent=j.get('parent') or None
  if k in relations:
   target=c.execute('select kind from items where id=? and id not in(select id from bin)',(parent,)).fetchone()
   if not target or group(target[0])!=relations[k]:return '请选择所属条目。',400
  else:parent=None
  day=j.get('day') or time.strftime('%Y-%m-%d')
  try:datetime.datetime.strptime(day,'%Y-%m-%d')
  except ValueError:return '日期无效。',400
  meta=j.get('meta',{})
  if not isinstance(meta,dict):abort(400)
  for flag in ('showPlan','showMood','showText','showLog','showPeople'):
   if flag in meta and type(meta[flag])!=bool:abort(400)
  if not isinstance(meta.get('refs',[]),list) or any(type(n)!=int for n in meta.get('refs',[])):abort(400)
  if any(not isinstance(v,str) for key,v in meta.items() if key not in ('refs','showMood','showPlan','showText','showPeople','showLog','minutes')):abort(400)
  if k=='日历' and 'showMood' in meta:j['pub']=(meta['showMood'] and bool(meta.get('mood'))) or (meta.get('showPlan') and bool(j['body'].strip()))
  if k=='日历':
   if collision(c,day,ident):return '该日期已有记录，请刷新再编辑。',409
   if meta.get('mood','') not in ['']+list('😀😊🥰😎🥳😌😐🥱😴😔🥺😭😤😡😨🤔🤩😬🤒😵'):abort(400)
   if not meta.get('mood') and not j['body'].strip():return '请选心情或填写日程。',400
  if k=='跑团':
   if not re.fullmatch(r'([01][0-9]|2[0-3]):[0-5][0-9]',meta.get('time','')) or not str(meta.get('minutes','')).isdigit() or not 0<int(meta['minutes'])<=99999:return '请填写时间和有效时长。',400
   if not meta.get('people','').strip():return '请填写参与人员。',400
  if k=='游戏碟':j['body']=game_content(j['body'],meta)
  filename=None
  content=None
  if k=='跑团' and j.get('upload'):
   filename=Path(j['upload']['name']).name
   if not filename.lower().endswith(('.txt','.log','.md','.json','.pdf','.docx','.html','.zip')):return '不支持这种文件。',400
   try:content=base64.b64decode(j['upload']['data'],validate=True)
   except ValueError:abort(400)
   if len(content)>4000000:return '文件不能超过 4 MB。',400
  cover=old['cover'] if old else None
  if j.get('cover'):
   cover=j['cover']
   if not cover.startswith(('data:image/jpeg;base64,','data:image/png;base64,','data:image/webp;base64,')):abort(400)
  if k in containers and not cover:return '请选择图片。',400
  if not j['title'].strip():return '请填写标题。',400
  args=(j['title'].strip(),k,j['body'],cover,1 if k in containers else int(bool(j.get('pub'))),day,parent)
  if old:snapshot(c,ident)
  if old:c.execute('update items set title=?,kind=?,body=?,cover=?,pub=?,day=?,parent=? where id=?',args+(ident,))
  else:ident=c.execute('insert into items values(null,?,?,?,?,?,?,?)',args).lastrowid
  if j.get('slot'):c.execute('delete from drafts where slot=?',(j['slot'],))
  if k in containers+tuple(relations)+('日历','随笔'):
   c.execute('insert into extras(id,meta) values(?,?) on conflict(id) do update set meta=excluded.meta',(ident,json.dumps(meta,ensure_ascii=False)))
   if filename or j.get('removeFile'):c.execute('update extras set filename=?,content=? where id=?',(filename,content,ident))
 return jsonify(id=ident)
if __name__=='__main__':
 key('setup.txt')
 import webbrowser
 if not os.getenv('NO_BROWSER'):webbrowser.open('http://127.0.0.1:5186')
 app.run(port=5186)
