"""Build the Russian engineering handbook from guide.md and checked local sources."""
from pathlib import Path
from io import BytesIO
from xml.sax.saxutils import escape
import json
import re

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph
from pypdf import PdfReader, PdfWriter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'output/pdf/catarium-developer-guide.pdf'
WIDTH, HEIGHT = A4
LEFT = 45
BODY = WIDTH - 2 * LEFT
INK, TEXT, MUTED = '#142C3B', '#20394A', '#486271'
BLUE, LIGHT, DARK = '#134DC1', '#EDF3FC', '#102D43'
TEAL, MINT, LINE = '#006D63', '#E8F6F1', '#D2DEE5'
SOFT, WHITE = '#F3F6F8', '#FFFFFF'
read = lambda p: p.read_text(encoding='utf-8')
pkg = json.loads(read(ROOT / 'package.json'))
meta = {'next':pkg['dependencies']['next'], 'react':pkg['dependencies']['react'],
        'pnpm':pkg['packageManager'].split('@')[-1]}
source = read(HERE / 'guide.md')

def check_content(text):
    internal = re.search(
        r'\bТЗ\b|\bR\d+\.\d+\b|\bT\d+-\d+\b|\bэтап\w*\s+\d|\bSTAGE-\d+'
        r'|\bqa\d+\b|\b(?:стенд\w*|демо\w*|студент\w*)\s+0\d{2}\b'
        r'|\breview/|codex://|\b(?:CURRENT|ROADMAP|PLAN)\.md\b'
        r'|дата протокола|проверенная версия|итоговый прогон|протокол испытаний',
        text, re.IGNORECASE)
    if internal:
        raise ValueError(f'В руководстве найдена внутренняя пометка: {internal[0]}')

check_content(source)

def inventory():
    descriptions = dict(s.split('\t',1) for s in read(HERE/'routes.tsv').splitlines() if s.strip())
    routes = {}
    root = ROOT/'app/api'
    for path in sorted(root.rglob('route.ts')):
        src = read(path)
        key = path.parent.relative_to(root).as_posix()
        methods = re.findall(r'\b(?:export\s+(?:async\s+)?(?:function|const)|as)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b', src)
        if not methods:
            raise ValueError(f'Нет метода для {key}')
        routes[key] = ', '.join(dict.fromkeys(methods))
    if routes.keys() != descriptions.keys():
        raise ValueError(f'Обновите routes.tsv для {routes.keys() ^ descriptions.keys()}')
    result = {'world': [], 'work': []}
    for key, description in descriptions.items():
        section = 'world' if key.split('/')[0] in ('politics','news','labor-market','consequences') else 'work'
        result[section].append(['/api/'+key, routes[key], description])
    return result

routes = inventory()
guide = re.sub(r'\{\{(\w+)\}\}', lambda m: str(meta[m[1]]), source)
chapters = []
for part in re.split('^## ',guide,flags=re.M)[1:]:
    name, label, content = part.split('\n',2)
    section, references = label[5:-4].split(' | ')
    for ref in references.split(' · '):
        if not (ROOT/ref).exists():
            raise ValueError(f'Нет файла {ref}')
    chapters.append((name,section,references,content.strip()))
N = len(chapters)+2

def dependencies():
    """Read the root pnpm importer. Peer suffixes are not part of the installed version."""
    importer = read(ROOT/'pnpm-lock.yaml').split('\n  .:\n',1)[1].split('\npackages:',1)[0]
    matched = re.findall(r"^      '?([@\w./-]+)'?:\n        specifier: (.+)\n        version: ([0-9][^(\s]*)", importer, re.M)
    specs = {**pkg['dependencies'], **pkg['devDependencies']}
    if {key:spec.strip("'") for key,spec,v in matched} != specs:
        raise ValueError('Прямые зависимости package.json расходятся с корневым разделом pnpm-lock.yaml')
    versions = {key:v for key,spec,v in matched}
    deps = sorted(pkg['dependencies'])
    dev = sorted(pkg['devDependencies'])
    heading = ['Пакет', 'Версия', 'Пакет', 'Версия']
    def rows(keys):
        half = (len(keys)+1)//2
        def pair(k):
            return [k,versions[k]] if k else ['','']
        return [heading] + [pair(keys[i])+pair(keys[i+half] if i+half<len(keys) else None) for i in range(half)]
    return rows(deps), rows(dev)

runtime_deps, dev_deps = dependencies()

def register():
    user = Path.home()/'Library/Fonts'
    mac = Path('/System/Library/Fonts/Supplemental')
    linux = Path('/usr/share/fonts/truetype/dejavu')
    for key, weight, alt in [('R','Regular',''),('M','Medium',''),('B','SemiBold','-Bold'),('H','Bold','-Bold')]:
        path = user / f'InterTight-{weight}.ttf'
        if not path.exists():
            path = linux / f'DejaVuSans{alt}.ttf'
        fonts.registerFont(TTFont(key,str(path)))
    mono = mac/'PTMono.ttc'
    if mono.exists():
        fonts.registerFont(TTFont('Code',str(mono),subfontIndex=1))
    else:
        fonts.registerFont(TTFont('Code',str(linux/'DejaVuSansMono.ttf')))
register()

# The navbar uses this single-path vector mark.
mark = re.search(r'<path d="([^"]+)"',read(ROOT/'public/icons/logo.svg'))[1]
def logo(c,x,y,width,color):
    tokens = iter(re.findall(r'[a-zA-Z]|-?\d*\.?\d+(?:e[+-]?\d+)?',mark))
    c.saveState()
    c.translate(x,y)
    c.scale(width/129,-width/129)
    path = c.beginPath()
    for t in tokens:
        if t in ('L','M'):
            a,b = float(next(tokens)),float(next(tokens))
            (path.lineTo if t=='L' else path.moveTo)(a,b)
        elif t=='C':
            points = [float(next(tokens)) for _ in range(6)]
            path.curveTo(*points)
            b = points[-1]
        elif t=='H':
            path.lineTo(float(next(tokens)),b)
        elif t=='Z':
            path.close()
        else:
            raise ValueError(t)
    c.setFillColor(HexColor(color))
    c.drawPath(path,fill=1,stroke=0)
    c.restoreState()

def width(s,face,pt):
    return fonts.stringWidth(s,face,pt)
def word(c,x,y,s,pt=10,face='R',color=INK,align='left',limit=None):
    if limit and width(s,face,pt)>limit+.25:
        raise ValueError(f'Строка вне рамки: {s} ({width(s,face,pt):.1f} > {limit})')
    c.setFont(face,pt)
    c.setFillColor(HexColor(color))
    {'left':c.drawString,'right':c.drawRightString,'mid':c.drawCentredString}[align](x,y,s)
def box(c,x,y,w,h,fill,outline=None):
    c.setFillColor(HexColor(fill))
    if outline:
        c.setStrokeColor(HexColor(outline))
        c.setLineWidth(.7)
    c.rect(x,y,w,h,fill=1,stroke=int(bool(outline)))
def line(c,x,y,x2,y2,color=LINE,thick=.65):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(thick)
    c.line(x,y,x2,y2)
def arrow(c,pts,col=BLUE):
    p = c.beginPath()
    p.moveTo(*pts[0])
    for pt in pts[1:]:
        p.lineTo(*pt)
    c.setStrokeColor(HexColor(col))
    c.setLineWidth(1.1)
    c.drawPath(p)
    (a,b),(x,y) = pts[-2:]
    dx,dy = (x>a)-(x<a),(y>b)-(y<b)
    for s in (-1,1):
        line(c,x,y,x-4*dx+s*2.5*dy,y-4*dy+s*2.5*dx,col,1.15)
def link(c,rect,n):
    c.linkRect('',f'p{n}',rect,relative=0,thickness=0)
def bookmark(c,n,title):
    c.bookmarkPage(f'p{n}')
    c.addOutlineEntry(title,f'p{n}',level=0)
def frame(c,n,label):
    logo(c,LEFT,HEIGHT-26,21,INK)
    word(c,LEFT+29,HEIGHT-37,'Катариум',10.8,'H')
    word(c,LEFT+85,HEIGHT-37,'/    Руководство разработчика',9.5,'M',MUTED)
    word(c,WIDTH-LEFT,HEIGHT-37,label,10,'B',BLUE,'right')
    line(c,LEFT,HEIGHT-50,WIDTH-LEFT,HEIGHT-50)
    line(c,LEFT,43,WIDTH-LEFT,43)
    word(c,LEFT,25,'К содержанию',9.3,'B',BLUE)
    link(c,(LEFT,18,LEFT+80,40),2)
    word(c,WIDTH-LEFT,25,f'{n:02d}   /   {N}',9.3,'Code',INK,'right')

def cover(c):
    bookmark(c,1,'Катариум')
    box(c,0,HEIGHT-454,WIDTH,454,DARK)
    logo(c,LEFT,HEIGHT-48,44,'#7CE3C2')
    word(c,WIDTH-LEFT,HEIGHT-67,'ТЕХНИЧЕСКАЯ ДОКУМЕНТАЦИЯ',10,'B','#C1D4E2','right')
    line(c,LEFT,HEIGHT-99,WIDTH-LEFT,HEIGHT-99,'#466073')
    word(c,LEFT-2,HEIGHT-202,'Катариум',71,'B',WHITE)
    word(c,LEFT,HEIGHT-246,'Руководство разработчика',27,'M','#ABD0FF')
    for i,(x,head,detail) in enumerate([(0,'Код и данные','Next.js  /  PostgreSQL'),
            (175,'Учебный процесс','Вариант  /  Выдача  /  PDF'),(355,'Эксплуатация','Сборка  /  Проверки')]):
        start = LEFT+x
        line(c,start,HEIGHT-340,start+(151 if i==2 else 158),HEIGHT-340,'#7CE3C2',1.3)
        word(c,start,HEIGHT-366,head,14,'B',WHITE)
        word(c,start,HEIGHT-386,detail,10.5,'R','#C6DBEB')
    word(c,LEFT,337,'Быстрый переход',20,'B')
    number = {v[0]:i for i,v in enumerate(chapters,3)}
    starts = [('Запустить локально','Первичная установка и переменные среды',number['Первый запуск из исходников']),
              ('Проследить выдачу','От предпросмотра до архивного среза',number['Выдача работы группе']),
              ('Изменить материалы','Редактор курса и формат обмена',number['Редактор материалов']),
              ('Найти причину сбоя','Лимиты загрузки и ответы сервера',number['Диагностика'])]
    for i,(a,b,n) in enumerate(starts):
        y = 285-i*52
        line(c,LEFT,y+29,WIDTH-LEFT,y+29)
        word(c,LEFT,y,a,12.4,'B',INK)
        word(c,LEFT+154,y,b,10.6,'R',MUTED)
        word(c,WIDTH-LEFT,y,f'{n:02d}  →',11.2,'Code',BLUE,'right')
        link(c,(LEFT,y-21,WIDTH-LEFT,y+27),n)
    line(c,LEFT,106,WIDTH-LEFT,106)
    word(c,WIDTH-LEFT,60,'Содержание  →',12,'B',BLUE,'right')
    link(c,(WIDTH-LEFT-103,47,WIDTH-LEFT,83),2)
    c.showPage()

def contents(c):
    bookmark(c,2,'Содержание')
    frame(c,2,'Навигация')
    word(c,LEFT,HEIGHT-95,'Содержание',30,'B')
    word(c,WIDTH-LEFT,HEIGHT-93,'Нажмите на название раздела',10.5,'M',MUTED,'right')
    groups=[]
    for n,(title,section,ref,body) in enumerate(chapters,3):
        if not groups or groups[-1][0]!=section:
            groups.append((section,[]))
        groups[-1][1].append((n,title))
    y=HEIGHT-116
    pitch=min(28,(y-58-36*len(groups))/sum((len(i)+1)//2 for g,i in groups))
    if pitch<22: raise ValueError('Проверьте высоту оглавления')
    half=(BODY-18)/2
    for section,items in groups:
        y-=19
        word(c,LEFT,y,section.upper(),11,'B',TEAL)
        line(c,LEFT+121,y+4,WIDTH-LEFT,y+4,LINE)
        y-=6
        for i,(n,title) in enumerate(items):
            if i%2==0: y-=pitch
            x=LEFT+(i%2)*(half+18)
            word(c,x,y,f'{n:02d}',10.4,'Code',BLUE)
            word(c,x+24,y,title,12,'M',INK,limit=half-24)
            link(c,(x,y-6,x+half,y+pitch-7),n)
        y-=11
    if y<48: raise ValueError('Длинное оглавление')
    c.showPage()

# Coordinates in the diagrams are shared by the preview and the print file.
def diagram(c,top,key):
    h = {'network':157,'entities':152,'snapshot':151,'states':126,'course':91}[key]
    if c is None: return h
    c.saveState()
    c.translate(LEFT,top-h)
    def node(x,y,w,label,detail='',kind=0,face='B',pt=10.6):
        fill,fg,bg = [(WHITE,INK,MUTED),(BLUE,WHITE,WHITE),(MINT,TEAL,TEAL),(DARK,WHITE,'#D4E8F4')][kind]
        height = 40 if detail else 29
        box(c,x,y-height/2,w,height,fill,LINE if not kind else None)
        word(c,x+w/2,y+(2 if detail else -3.5),label,pt,face,fg,'mid',w-5)
        if detail:
            word(c,x+w/2,y-11,detail,8.9,'M',bg,'mid',w-6)
    def cap(x,y,t,col=MUTED):
        word(c,x,y,t,8.8,'M',col,'mid')
    if key=='network':
        node(0,111,107,'Браузер','Страницы и API')
        node(152,111,126,'Nginx','TLS и лимиты',3)
        node(333,111,172,'Next.js','Node.js на 127.0.0.1:3000',1)
        arrow(c,[(107,111),(151,111)])
        cap(130,120,'HTTPS')
        arrow(c,[(278,111),(332,111)])
        cap(305,120,'HTTP')
        node(0,37,176,'PostgreSQL 17','public  /  campus',2)
        node(215,37,118,'SMTP','Коды и ссылки',2)
        arrow(c,[(391,91),(391,74),(88,74),(88,58)])
        arrow(c,[(445,91),(445,37),(334,37)])
        cap(203,80,'SQL через pg')
        cap(388,43,'TLS')
        cap(251,1,'При локальном запуске браузер обращается к Next.js напрямую через localhost:3000.')
    if key=='entities':
        node(0,119,126,'study_terms','Семестр',3,'Code',10)
        node(174,119,136,'study_groups','Группа',1,'Code',10)
        node(356,119,149,'study_assignments','Зачисление',0,'Code',10)
        node(174,41,136,'homework','Работа',0,'Code',10)
        node(356,41,149,'homework_attempts','Попытка',1,'Code',10)
        node(0,41,126,'homework_files','Вложение',2,'Code',10)
        for a,b in [(126,174),(310,356)]:
            arrow(c,[(a,119),(b-1,119)])
            cap((a+b)/2,126,'1 : N')
        for x in (242,430):
            arrow(c,[(x,99),(x,62)])
            cap(x+18,77,'1 : N')
        arrow(c,[(310,41),(355,41)])
        cap(333,48,'1 : N')
        arrow(c,[(430,21),(430,5),(63,5),(63,20)],TEAL)
        cap(241,9,'1 : N',TEAL)
    if key=='snapshot':
        node(0,112,144,'template_version','Условие и правила',3,'Code',10)
        node(180,112,146,'homework_release','Дата и версии',1,'Code',10)
        node(361,112,144,'release_variant','Данные зачисления',0,'Code',10)
        node(180,35,146,'release_input','Ссылки по типам',0,'Code',10)
        node(0,35,144,'release_source','Данные и checksum',2,'Code',10)
        node(361,35,144,'review_key','Проверка преподавателя',3,'Code',10)
        arrow(c,[(180,112),(145,112)])
        arrow(c,[(326,112),(360,112)])
        arrow(c,[(252,92),(252,56)])
        arrow(c,[(180,35),(145,35)])
        arrow(c,[(433,92),(433,56)])
        cap(284,71,'По работе')
        cap(390,71,'По студенту')
    if key=='states':
        node(0,87,116,'draft','Черновик',0,'Code')
        node(191,87,125,'submitted','На проверке',1,'Code')
        node(392,87,113,'graded','Оценено',2,'Code')
        node(191,22,125,'returned','На доработке',3,'Code')
        arrow(c,[(116,87),(190,87)])
        cap(153,94,'submit')
        arrow(c,[(316,87),(391,87)],TEAL)
        cap(354,94,'grade',TEAL)
        arrow(c,[(253,67),(253,43)])
        cap(275,52,'return')
        arrow(c,[(191,22),(58,22),(58,66)])
        cap(123,29,'Новая попытка')
    if key=='course':
        for x,t,v,k in [(0,'draft','Будущая правка',0),(190,'checked','Пакет проверен',3),(377,'published','Версия группы',2)]:
            node(x,57,128,t,v,k,'Code')
        arrow(c,[(128,57),(189,57)])
        cap(159,65,'check')
        arrow(c,[(318,57),(376,57)],TEAL)
        cap(347,65,'publish',TEAL)
        arrow(c,[(254,37),(254,11),(64,11),(64,36)])
        cap(158,16,'save снимает проверку')
    c.restoreState()
    return h

def typography(t):
    # Keep short prepositions with the word that follows.
    return re.sub(r'(?<!\S)([Нн]а|[Пп]о|[Дд]о|[Зз]а|[Ии]з|[Дд]ля|[Вв]|[Сс]|[Уу]|[Оо]|[Кк]|[Ии]|[Аа]|[Оо]т|[Нн]е|[Пп]ри) ',r'\1'+'\xa0',t)
def para(c,t,x,y,w,pt,leading,face='R',color=TEXT):
    parts=t.split('`')
    inner=''.join((f'<font name="Code" size="{pt*.885:.2f}" color="{BLUE}">'+escape(s)+'</font>') if i%2 else escape(typography(s)) for i,s in enumerate(parts))
    p=Paragraph(inner,ParagraphStyle('main',fontName=face,fontSize=pt,leading=leading,textColor=HexColor(color),splitLongWords=0))
    _,height=p.wrap(w,1e4)
    if c:
        if p.minWidth()>w+.4:
            raise ValueError(f'Слишком длинное слово в столбце {w}: {t}')
        p.drawOn(c,x,y-height)
    return height

def table(c,top,rows,s,kind):
    cols=len(rows[0])
    if kind=='api': widths=[200,74,BODY-274]
    elif kind=='versions': widths=[182,71,181,BODY-434]
    elif cols==2:
        longest=max(width(row[0],'B',10.2*s) for row in rows)
        widths=[max(104,min(182,longest+21))]
        widths.append(BODY-widths[0])
    elif cols==3: widths=[177,93,BODY-270]
    else: widths=[111,121,117,BODY-349]
    y=top
    for i,row in enumerate(rows):
        if len(row)!=cols: raise ValueError(row)
        x=LEFT
        cells=[]
        for j,(w,txt) in enumerate(zip(widths,row)):
            pt=(9.4 if i==0 else (9.65 if kind=='api' else 10.35))*s
            face='B' if not i or not j or (kind=='versions' and j==2) else 'R'
            col=WHITE if not i else INK if j==0 else TEXT
            if kind=='api' and i:
                face='Code' if j==0 else 'B' if j==1 else 'R'
                if j==0: pt=8.75*s
                if j==1: col=TEAL
            spec=[txt,x+8,w-16,pt,pt*1.305,face,col]
            cells.append((para(None,txt,x+8,0,*spec[2:]),spec))
            x+=w
        pad=(4.0 if kind=='versions' else 5.0 if kind=='api' else 6.0)*s
        rh=max(z[0] for z in cells)+2*pad
        if c:
            box(c,LEFT,y-rh,BODY,rh,DARK if not i else SOFT if i%2 else WHITE)
            for ch,(txt,x,*spec) in cells:
                para(c,txt,x,y-(rh-ch)/2,spec[0],*spec[1:])
            if i: line(c,LEFT,y-rh,WIDTH-LEFT,y-rh,LINE,.4)
        y-=rh
    return top-y

def flow(c,content,s):
    top=HEIGHT-111
    y=top
    content = re.sub(r'```.*?```',lambda m:m[0].replace('\n\n','\n \n'),content,flags=re.S)
    for i,block in enumerate(content.split('\n\n')):
        block=block.strip()
        if not block: continue
        if block.startswith('### '):
            y-=6*s
            if c: word(c,LEFT,y-13*s,block[4:],15.4*s,'B',INK,limit=BODY)
            y-=19*s
        elif block.startswith('```'):
            code=block.splitlines()[1:-1]
            pt=min(9.45*s,(BODY-26)/max(width(v,'Code',1) for v in code))
            h=pt*1.45*len(code)+17
            if c:
                box(c,LEFT,y-h,BODY,h,SOFT)
                box(c,LEFT,y-h,2,h,BLUE)
                for idx,v in enumerate(code):
                    word(c,LEFT+12,y-8-pt-idx*pt*1.45,v,pt,'Code',INK,limit=BODY-22)
            y-=h
        elif block.startswith('<!-- diagram:'):
            y-=diagram(c,y,block[13:-4])
        elif block=='<!-- dependency-versions -->':
            for caption,rows in [('Приложение',runtime_deps),('Инструменты разработки',dev_deps)]:
                y-=19*s
                if c: word(c,LEFT,y,caption,14*s,'B',INK)
                y-=7*s
                y-=table(c,y,rows,s,'versions')+6*s
        elif block.startswith('<!-- api:'):
            key=block[9:-4]
            y-=table(c,y,[['Маршрут','Метод','Назначение']]+routes[key],s,'api')
        elif block.startswith('|'):
            rows=[[v.strip() for v in r.strip('|').split('|')] for r in block.splitlines()]
            if len(rows) < 3 or not all(re.fullmatch(r':?-{3,}:?', v) for v in rows[1]):
                raise ValueError(f'Проверьте разделитель и строки таблицы {rows[0]}')
            del rows[1]
            y-=table(c,y,rows,s,'')
        elif block.startswith('> '):
            spec=(BODY-25,10.45*s,14.7*s,'M',TEAL)
            h=para(None,block[2:],0,0,*spec)+18
            if c:
                box(c,LEFT,y-h,BODY,h,MINT)
                box(c,LEFT,y-h,2,h,TEAL)
                para(c,block[2:],LEFT+12,y-9,*spec)
            y-=h
        else:
            pt=(12.1 if not i else 11.15)*s
            y-=para(c,block,LEFT,y,BODY,pt,pt*1.385,'M' if not i else 'R',INK if not i else TEXT)
        y-=8.7*s
    return y+8.7*s

def main():
    out=BytesIO()
    c=Canvas(out,pagesize=A4,pageCompression=1,invariant=1,lang='ru-RU')
    c.setCreator('Катариум')
    c.setTitle('Катариум. Руководство разработчика')
    c.setAuthor('Катариум')
    c.setSubject('Устройство приложения, данные, API, проверка и эксплуатация')
    cover(c)
    contents(c)
    for i,(title,section,refs,body) in enumerate(chapters,3):
        bookmark(c,i,title)
        frame(c,i,section)
        word(c,LEFT,HEIGHT-91,title,27,'B',INK,limit=BODY)
        sizes=[v/100 for v in range(106,83,-1)]
        s=next((v for v in sizes if flow(None,body,v)>84),None)
        if not s:
            raise ValueError(f'Слишком много текста на стр. {i}')
        y=flow(c,body,s)
        print(i,title,s,round(y))
        word(c,LEFT,60,refs,min(8.85,BODY/width(refs,'Code',1)),'Code',MUTED,limit=BODY)
        c.showPage()
    c.save()
    rendered=PdfReader(out)
    writer=PdfWriter(clone_from=rendered)
    writer.metadata=None
    writer.add_metadata({'/Title': rendered.metadata.title, '/Author': 'Катариум',
                         '/Subject': rendered.metadata.subject, '/Creator': 'Катариум'})
    out=BytesIO()
    writer.write(out)
    doc=PdfReader(out)
    check_content(' '.join(str(v) for v in doc.metadata.values()))
    assert len(doc.pages)==N and len(doc.outline)==N
    for i,page in enumerate(doc.pages,1):
        t=page.extract_text()
        check_content(t)
        if i == 1:
            assert not re.search(r'\d{2}\.\d{2}\.\d{4}', t)
        else:
            # The frame is drawn before the page body in the PDF stream.
            page_number = t.split('К содержанию\n',1)[1].splitlines()[0]
            assert ''.join(page_number.split()) == f'{i:02d}/{N}'
        assert '\ufffd' not in t and '<!--' not in t and '```' not in t, (i,t)
        if i>=3: assert chapters[i-3][0] in t
    page_ids = {p.indirect_reference.idnum: i for i,p in enumerate(doc.pages, 1)}
    destinations = [[page_ids[a.get_object()['/Dest'][0].idnum] for a in p['/Annots']]
                    for p in doc.pages]
    number = {v[0]:i for i,v in enumerate(chapters,3)}
    assert destinations[0] == [number[k] for k in ('Первый запуск из исходников','Выдача работы группе','Редактор материалов','Диагностика')] + [2]
    assert destinations[1] == list(range(2, N+1))
    assert all(links == [2] for links in destinations[2:])
    versions_text = doc.pages[number['Версии зависимостей']-1].extract_text()
    for row in runtime_deps[1:] + dev_deps[1:]:
        assert all(cell in versions_text for cell in row), row
    api_text = ''.join(p.extract_text() for p in doc.pages[-2:])
    for rows in routes.values():
        assert all(r[0] in api_text for r in rows)
    OUT.parent.mkdir(parents=True,exist_ok=True)
    stage=OUT.with_suffix('.pdf.part')
    stage.write_bytes(out.getvalue())
    stage.replace(OUT)
    print(OUT)
if __name__=='__main__':
    main()
