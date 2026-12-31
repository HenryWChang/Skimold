"""Build a small disposable OOXML fixture for native clipboard regression tests."""
from zipfile import ZipFile, ZIP_DEFLATED
from xml.sax.saxutils import escape
from datetime import date
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'.build'
root.mkdir(exist_ok=True)
ns='http://schemas.openxmlformats.org'
ss=ns+'/spreadsheetml/2006/main'
rel=ns+'/officeDocument/2006/relationships'
def links(items):
    return f'<Relationships xmlns="{ns}/package/2006/relationships">'+''.join(f'<Relationship Id="rId{i}" Type="{rel}/{kind}" Target="{target}"/>' for i,(kind,target) in enumerate(items,1))+'</Relationships>'
def row(i,values):
    cells=[]
    for letter,x in zip('ABCDEFGHI',values):
        if x is None:continue
        attr=f'r="{letter}{i}"'
        if isinstance(x,str): value=f'<c {attr} t="inlineStr"><is><t xml:space="preserve">{escape(x)}</t></is></c>'
        elif isinstance(x,date):value=f'<c {attr} s="1"><v>{(x-date(1899,12,30)).days}</v></c>'
        elif isinstance(x,tuple):value=f'<c {attr} s="2"><f>{x[0]}</f><v>{x[1]}</v></c>'
        else:value=f'<c {attr}><v>{x}</v></c>'
        cells.append(value)
    return f'<row r="{i}">'+''.join(cells)+'</row>'
rows=[row(1,['编号','日期','录音点','数量','单价','小计','完成率','备注','复核'])]
for n in range(1,13):
    i=n+1
    rows.append(row(i,[f'{n:04}',date(2026,12,n),['渡口','北码头','栈桥'][n%3],n,12.5,(f'D{i}*E{i}',n*12.5),f'{n*8}%', ['A, B','清晨\n潮声','风 "很轻"',None,'001 | 样本','中文 🎧'][n%6],None if n%2==0 else '已核']))
with ZipFile(root/'WPS-check.xlsx','w',ZIP_DEFLATED) as z:
    types={'workbook':'sheet.main','styles':'styles','worksheets/sheet1':'worksheet'}
    z.writestr('[Content_Types].xml',f'<Types xmlns="{ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+''.join(f'<Override PartName="/xl/{name}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.{kind}+xml"/>' for name,kind in types.items())+'</Types>')
    z.writestr('_rels/.rels',links([('officeDocument','xl/workbook.xml')]))
    z.writestr('xl/workbook.xml',f'<workbook xmlns="{ss}" xmlns:r="{rel}"><sheets><sheet name="粘贴测试" sheetId="1" r:id="rId1"/></sheets></workbook>')
    z.writestr('xl/_rels/workbook.xml.rels',links([('worksheet','worksheets/sheet1.xml'),('styles','styles.xml')]))
    z.writestr('xl/styles.xml',f'<styleSheet xmlns="{ss}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts><fonts count="1"><font><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3">'+''.join(f'<xf numFmtId="{k}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' for k in (0,164,2))+'</cellXfs></styleSheet>')
    z.writestr('xl/worksheets/sheet1.xml',f'<worksheet xmlns="{ss}"><dimension ref="A1:I13"/><cols><col min="1" max="9" width="16" customWidth="1"/></cols><sheetData>'+''.join(rows)+'</sheetData></worksheet>')
