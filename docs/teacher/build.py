"""Сборка пособия преподавателя из guide.md. Все схемы векторные."""
from io import BytesIO
from pathlib import Path
import re
from xml.sax.saxutils import escape
from reportlab.lib.colors import HexColor as color
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph
from pypdf import PdfReader, PdfWriter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'output/pdf/catarium-teacher-guide.pdf'
W, H = A4
L = 43
B = W - L * 2
INK, BODY, QUIET = '#123936', '#203B3C', '#486361'
TEAL, JADE, SEA = '#006A5D', '#B2E9CE', '#E6F5ED'
RED, PEACH, APRICOT = '#A33E23', '#FFF0E4', '#FFAC76'
WHITE, PAPER, LINE, SOFT = '#FFFFFF', '#FBF8EF', '#C5D8D1', '#F2F7F5'

def font_setup():
    user = Path.home() / 'Library/Fonts'
    for face, weight in [('R','Regular'),('M','Medium'),('S','SemiBold'),('B','Bold')]:
        pdfmetrics.registerFont(TTFont(face,str(user / f'InterTight-{weight}.ttf')))
    pdfmetrics.registerFont(TTFont('CN','/System/Library/Fonts/STHeiti Light.ttc',subfontIndex=0))

def width(s,face,pt):
    return pdfmetrics.stringWidth(s,face,pt)

def label(x,y,s,pt=11,face='M',ink=INK,align='left',limit=B):
    if width(s,face,pt) > limit+.2:
        raise ValueError(f'Слишком широкая строка: {s}')
    c.setFillColor(color(ink))
    c.setFont(face,pt)
    {'left':c.drawString,'right':c.drawRightString,'center':c.drawCentredString}[align](x,y,s)

def rect(x,y,w,h,fill):
    c.setFillColor(color(fill))
    c.rect(x,y,w,h,fill=1,stroke=0)

def line(x,y,x2,y2,col=LINE,linewidth=.65):
    c.setStrokeColor(color(col))
    c.setLineWidth(linewidth)
    c.line(x,y,x2,y2)

def dot(x,y,r,fill):
    c.setFillColor(color(fill))
    c.circle(x,y,r,stroke=0,fill=1)

def logo(x,y,w,ink):
    svg = (ROOT/'public/icons/logo.svg').read_text()
    tokens = iter(re.findall(r'[A-Za-z]|-?\d*\.?\d+(?:e[+-]?\d+)?', re.search(r'<path d="([^"]+)"',svg)[1]))
    c.saveState()
    c.translate(x,y)
    c.scale(w/129,-w/129)
    p = c.beginPath()
    for op in tokens:
        if op in ['L','M']:
            a,b = float(next(tokens)),float(next(tokens))
            (p.lineTo if op=='L' else p.moveTo)(a,b)
        elif op=='C':
            p.curveTo(*(float(next(tokens)) for _ in range(6)))
        elif op=='H':
            p.lineTo(float(next(tokens)),b)
        elif op=='Z':
            p.close()
        else:
            raise ValueError(op)
    c.setFillColor(color(ink))
    c.drawPath(p,stroke=0,fill=1)
    c.restoreState()

def link(n,x,y,w,h):
    c.linkRect('',f'page{n}',(x,y,x+w,y+h),thickness=0)

def bookmark(n,s):
    c.bookmarkPage(f'page{n}')
    c.addOutlineEntry(s,f'page{n}')

def read_pages():
    pages = []
    for section in re.split('^## ',(HERE/'guide.md').read_text(),flags=re.M)[1:]:
        title, caption, body = section.strip().split('\n',2)
        group, short, path = [a.strip() for a in caption[4:-3].split('|')]
        pages.append((title,group,short,path,body.split('\n\n')))
    return pages

def cover(pages):
    bookmark(1,'Содержание')
    rect(0,0,W,H,PAPER)
    rect(0,H-256,W,256,INK)
    logo(L,H-28,36,JADE)
    label(L+49,H-48,'Катариум',20,'B',WHITE)
    label(L,H-111,'Руководство',41,'B',WHITE)
    label(L,H-156,'преподавателя',41,'B',WHITE)
    label(L,H-204,'Материалы на 180 учебных дней уже готовы.',14.2,'M',JADE)
    label(L,H-225,'Календарь группы работает автоматически.',14.2,'M',JADE)
    x,y=W-148,H-128
    for i,co in [(-1,JADE),(0,WHITE),(1,APRICOT)]:
        c.setStrokeColor(color(co))
        c.setLineWidth(2)
        c.bezier(x,y,x+32,y,x+31,y+i*66,x+82,y+i*66)
        dot(x+83,y+i*66,8,co)
        dot(x+83,y+i*66,3,INK)
    dot(x,y,14,JADE)
    dot(x,y,7,INK)
    label(L,H-297,'Содержание',21,'B')
    label(W-L,H-296,'Нажмите на название, чтобы открыть раздел',10.4,'M',TEAL,'right')
    line(L,H-313,W-L,H-313)
    contents=list(enumerate(pages,2))
    split=next(i for i,entry in enumerate(pages) if entry[1]=='Правка данных')
    for col,items in enumerate((contents[:split],contents[split:])):
        x=L+col*(B/2+11)
        y=H-323
        groups=sum(i==0 or row[1][1]!=items[i-1][1][1] for i,row in enumerate(items))
        pitch=min(26.5,(y-71-32*groups)/len(items))
        if pitch<21.5: raise ValueError('Проверьте длину оглавления')
        group=None
        for n,(_,topic,name,_,_) in items:
            if group!=topic:
                group=topic
                y-=26
                label(x,y,topic,14,'B',TEAL)
                y-=6
            y-=pitch
            if y<66: raise ValueError('Проверьте длину оглавления')
            label(x,y,f'{n:02d}',10.4,'S',RED)
            label(x+24,y,name,11.4,'M',INK,limit=B/2-34)
            link(n,x,y-8,B/2-10,pitch-1)
    line(L,53,W-L,53)
    label(L,31,'К содержанию можно вернуться с любой страницы.',10.4,'M',QUIET)
    label(W-L,31,'01    /    '+str(len(pages)+1),10,'S',TEAL,'right')
    c.showPage()

def diagram(key,top,draw):
    if key=='семестр':
        if draw:
            for i,(amount,desc) in enumerate([('180','учебных дней'),('45','готовых сюжетов'),('5','новостей в день')]):
                x=L+i*B/3
                rect(x,top-70,B/3-2,70,INK if i==0 else SEA)
                label(x+15,top-32,amount,23,'B',WHITE if i==0 else TEAL)
                label(x+15,top-53,desc,11.6,'M',JADE if i==0 else INK)
        return 70
    if key=='страна':
        if draw:
            mid=top-66
            rect(L,top-132, B,132,SOFT)
            for idx,(name,caption) in enumerate([('База семестра','Все группы'),('Календарь','Одна группа')]):
                x=L+17+idx*153
                label(x,mid+4,name,13.6,'B')
                label(x,mid-14,caption,11.2,'M',QUIET)
            line(L+127,mid,L+157,mid,TEAL,1.4)
            dot(L+157,mid,2.8,TEAL)
            line(L+261,mid,L+285,mid,TEAL,1.4)
            for i,co in [(-1,RED),(1,TEAL)]:
                yy=mid+i*27
                c.setLineWidth(1.4)
                c.setStrokeColor(color(co))
                c.bezier(L+285,mid,L+305,mid,L+298,yy,L+325,yy)
                dot(L+325,yy,3.3,co)
                label(L+338,yy+3,'Вариант Анны' if i>0 else 'Вариант Ильи',13,'B',co)
                label(L+338,yy-13,'Её данные на семестр' if i>0 else 'Его данные на семестр',10.6,'M',QUIET)
        return 132
    if key=='оклад':
        if draw:
            rect(L,top-130,B,130,SOFT)
            label(L+15,top-22,'Нижняя граница оплаты одной вакансии, KAT',11.5,'S')
            x=L+78
            y=top-75
            line(x,y,W-x,y,QUIET,1.1)
            for i,(title,n,co) in enumerate([('Анна    −5%','19 000',TEAL),('Общая база','20 000',INK),('Илья    +5%','21 000',RED)]):
                xx=x+i*(W-2*x)/2
                label(xx,y+14,title,11.3,'S',co,'center')
                dot(xx,y,5,co)
                label(xx,y-28,n,17,'B',co,'center')
        return 130
    if key=='сюжет':
        if draw:
            w=B/4
            for i,name in enumerate(['Заявка','Начало работ','Обсуждение','Итог']):
                x=L+i*w
                rect(x,top-58,w-2,58,SOFT if i<3 else TEAL)
                label(x+12,top-19,f'День {i+1}',10.2,'S',TEAL if i<3 else JADE)
                label(x+12,top-41,name,12.8,'B',INK if i<3 else WHITE)
        return 58
    if key=='кризис':
        if draw:
            label(L,top-11,'Пример запуска в день 10',11.8,'S',INK)
            label(W-L,top-11,'На 17-й день действие заканчивается',10.7,'M',QUIET,'right')
            for i in range(8):
                x=L+i*B/8
                rect(x,top-55,B/8-2,32,TEAL if i<7 else SEA)
                label(x+B/16-1,top-44,str(10+i),13,'B',WHITE if i<7 else TEAL,'center')
        return 55
    raise ValueError(key)

def para(text,w,pt,face='R',fg=BODY,leading=1.38):
    s=escape(text)
    s=re.sub(r'\*\*(.+?)\*\*',r'<font name="S">\1</font>',s)
    s=re.sub(r'([\u3400-\u9fff，。]+)',r'<font name="CN">\1</font>',s)
    s=re.sub(r'(?<!\w)([уУоОаАиИкКсСвВ]|на|На|до|по|за|во|из|для|от|не|со|из|по|же|для|ли|бы|их) ',r'\1 ',s)
    s=re.sub(r'(?<=\d) (?=\d{3}\b|KAT|МиБ)', ' ', s)
    p=Paragraph(s,ParagraphStyle('body',fontName=face,fontSize=pt,leading=pt*leading,
                                   textColor=color(fg),spaceShrinkage=0,splitLongWords=0))
    p.wrap(w,1000)
    for line_ in p.blPara.lines:
        space=line_[0] if isinstance(line_,tuple) else line_.extraSpace
        if space < -1.9:
            raise ValueError('Строка вне колонки: '+text)
    return p

def block(s,top,pt,draw,first=False):
    def put(p,x,y):
        if draw:
            p.drawOn(c,x,y-p.height)
        return p.height
    if s.startswith('['):
        return diagram(s[1:-1],top,draw)
    if s.startswith('### '):
        return put(para(s[4:],B,pt+3,'B',INK,1.18),L,top)
    if s.startswith('|'):
        y=top
        rows=[row[2:-2].split(' | ') for row in s.splitlines()]
        if draw: line(L,top,W-L,top,TEAL,.95)
        w=B*.302
        for i,(left,right) in enumerate(rows):
            fg=TEAL if not i else INK
            ref=re.fullmatch(r'\[(.+?)\]\(#(.+)\)',left)
            if ref:
                left=ref[1]
                dest=page_ids[ref[2]]
                fg=TEAL
            a=para(left,w-14,pt-.65,'S',fg,1.31)
            b=para(right,B-w-16,pt-.65,'S' if not i else 'R',TEAL if not i else BODY,1.31)
            pad=pt*.58
            h=max(a.height+(15 if ref else 0),b.height)+2*pad
            if draw:
                if not i: rect(L,y-h,B,h,SEA)
                line(L,y-h,W-L,y-h)
                if ref:
                    label(L+7,y-pad-a.height-10,f'Открыть   /   {dest:02d}',9.55,'S',RED)
                    link(dest,L,y-h,B,h)
            put(a,L+7,y-pad)
            put(b,L+w+6,y-pad)
            y-=h
        return top-y
    if s.startswith(('> ','! ')):
        warning=s[0]=='!'
        bg,fg=(PEACH,RED) if warning else (SEA,TEAL)
        caption,body=s[4:].split('** ',1)
        a=para(caption,B-32,pt+.2,'B',fg,1.26)
        b=para(body,B-32,pt-.12,'R',BODY,1.35)
        h=a.height+b.height+26
        if draw:
            rect(L,top-h,B,h,bg)
            rect(L,top-h,2.65,h,fg)
        put(a,L+16,top-10)
        put(b,L+16,top-15-a.height)
        return h
    if re.match(r'^\d+\. ',s):
        i,text=s.split('. ',1)
        if draw:
            dot(L+10,top-9,9.7,TEAL)
            label(L+10,top-12.7,i,10.8,'B',WHITE,'center')
        return put(para(text,B-31,pt),L+31,top)
    return put(para(s,B,pt+1,'M',TEAL,1.34) if first else para(s,B,pt),L,top)

def page(n,entry,pages):
    title,group,short,path,blocks=entry
    bookmark(n,title)
    logo(L,H-25,23,TEAL)
    label(L+31,H-37,'Катариум',11,'B')
    label(L+92,H-37,'/   Руководство преподавателя',10,'M',QUIET)
    label(W-L,H-37,group,10.5,'S',TEAL,'right')
    line(L,H-51,W-L,H-51)
    pt=min(30, B/width(title,'B',1))
    label(L,H-95,title,pt,'B',INK)
    start=H-115
    if path:
        label(L,H-121,path,11,'S',RED)
        start-=25
    limit=start-66
    weights=[.43 if a.startswith('### ') else 1.23 if b.startswith('### ') else 1 for a,b in zip(blocks,blocks[1:])]
    for sz in (13.1,12.9,12.7,12.5,12.3,12.1,11.9,11.7,11.5,11.3,11.1,10.9):
        heights=[block(s,0,sz,False,i==0) for i,s in enumerate(blocks)]
        gap=(limit-sum(heights))/sum(weights)
        if gap>=12.3: break
    if gap<8.5: raise ValueError(f'{n} переполнение, интервал {gap:.2f}')
    y=start
    for i,s in enumerate(blocks):
        y-=block(s,y,sz,True,i==0)
        if i<len(weights): y-=weights[i]*min(gap,23)
    if y<64: raise ValueError(f'{n} низ страницы {y}')
    print(f'{n:2}   {sz:4.1f} пт    низ {y:3.0f}   {title}')
    line(L,47,W-L,47)
    label(L,27,'К содержанию',10.3,'S',TEAL)
    link(1,L-2,16,88,28)
    if n<len(pages)+1:
        s='Далее   /   '+pages[n-1][0]
        label(W/2,27,s,9.55,'M',QUIET,'center',300)
        link(n+1,W/2-150,15,300,28)
    label(W-L,27,f'{n:02d}    /    {len(pages)+1}',10,'S',TEAL,'right')
    c.showPage()

def build():
    global c,page_ids
    font_setup()
    pages=read_pages()
    page_ids={entry[0]:i for i,entry in enumerate(pages,2)}
    assert len(page_ids)==len(pages)
    buf=BytesIO()
    c=Canvas(buf,pagesize=A4,pageCompression=1,invariant=1,lang='ru-RU')
    c.setTitle('Катариум. Руководство преподавателя')
    c.setAuthor('Катариум')
    c.setSubject('Календарь, учебные группы, права на правку данных и публикация материалов')
    cover(pages)
    for n,entry in enumerate(pages,2): page(n,entry,pages)
    c.save()
    rendered=PdfReader(buf)
    writer=PdfWriter(clone_from=rendered)
    writer.metadata=None
    writer.add_metadata({'/Title': rendered.metadata.title, '/Author': 'Катариум',
                         '/Subject': rendered.metadata.subject, '/Creator': 'Катариум'})
    buf=BytesIO()
    writer.write(buf)
    pdf=PdfReader(buf)
    assert len(pdf.pages)==len(pdf.outline)==len(pages)+1
    for i,p in enumerate(pdf.pages):
        targets=[a.get_object()['/Dest'][0] for a in p.get('/Annots',[])]
        if i==0:
            expected=range(1,len(pages)+1)
        else:
            refs=re.findall(r'\]\(#([^)]+)\)', '\n'.join(pages[i-1][-1]))
            expected=[page_ids[r]-1 for r in refs]+([0,i+1] if i<len(pages) else [0])
        assert [t.idnum for t in targets]==[pdf.pages[j].indirect_reference.idnum for j in expected]
    txt=' '.join(' '.join(p.extract_text().split()) for p in pdf.pages)
    assert not re.search(r'\bТЗ\b|\bR\d+\.\d+|044|21\.12\.2026|этап\w* разработк|roadmap|codex://|\bQA\d*|\ufffd',txt,re.I)
    assert all(x in txt for x in ['5%', '361', 'Вступить в группу', '仓库管理员','Готовый кризис','Учебный план','«Компании и финансы»','«Производство»','«Материалы одним XLSX»','«Задания одним XLSX»','180 учебных дней'])
    assert all(x in txt for x in ['Изменить на сайте', 'Найти публикацию', 'Добавить пост', 'К выбранному заданию'])
    assert not any(title in txt for title in ('«Работодатели и финансы»', '«Производство, ресурсы и связи»', '«Одна строка»'))
    OUT.parent.mkdir(parents=True,exist_ok=True)
    dest=OUT.with_suffix('.tmp')
    dest.write_bytes(buf.getvalue())
    dest.replace(OUT)

if __name__=='__main__':
    build()
