"""Run both portable readers against the same unmodified exports."""
import json, subprocess, tempfile, zipfile
from pathlib import Path

base = Path('.build/delivery')
def run(*cmd, failure=False):
    out=[]
    for exe,script in [('python3','reader.py'),('node','reader.cjs')]:
        result = subprocess.run([exe,str(root/'Skimold'/script),*cmd],capture_output=True,text=True)
        if failure:
            assert result.returncode!=0 and not result.stdout,cmd
        else:
            assert result.returncode==0,(cmd,result.stderr)
            out.append(json.loads(result.stdout))
    if not failure:
        assert out[0]==out[1],cmd
        return out[0]

def collect(*cmd):
    page, parts, fragment=1, [], ''
    while True:
        data=run(*cmd,'--page',str(page))
        assert data['page']==page
        for value in data['records']:
            if isinstance(value,dict) and 'fragment' in value:
                fragment+=value['fragment']
                if not value['more']:
                    parts.append(json.loads(fragment))
                    fragment=''
            else:
                assert not fragment
                parts.append(value)
        if data['next'] is None:
            assert not fragment
            return parts
        assert data['next']==page+1
        page+=1

def query(t,**q):
    return collect('query',t,json.dumps(q,ensure_ascii=False))[0]

with tempfile.TemporaryDirectory() as tmp:
    for name in ('潮汐电台','多页','空包'):
        with zipfile.ZipFile(base/(name+'.zip')) as z:
            z.extractall(tmp)
        root=Path(tmp)/name
        before={p:p.read_bytes() for p in root.rglob('*') if p.is_file()}
        start=collect('start')
        pins=collect('pins')[1:]
        assert start[0][1]['pins']==len(pins) and all(p in start for p in pins)
        assert collect('check')[0]==start[0]
        raw=collect('read','00')
        all_data=collect('all')
        if name=='潮汐电台':
            assert len(pins)==7 and len([r for r in all_data if r[0]=='T3'])==1000
            assert pins[0][3:8]==['T1',2,1,'时间','06:10']
            assert '回声' in str(collect('read','U001.2'))
            assert '素材/C01/U001.md' in str(collect('read','C03'))
            assert '东码头' in str(collect('find','码头'))
            missing=collect('check','00','C01','C02')[-1][1]
            assert 'U006' in missing and 'U001.2' not in missing
            assert collect('check','00','C01','C02','C03')[-1][1]==[]
            assert '船长' in str(collect('table','T1'))
            assert len(collect('find','S0031'))==2
            total=query('T3',where={'场次 / 地点':'码头','场次 / 状态':'确认'},sum='核对 / 结余')
            assert total['扫描数据行']==1000
            assert (total['匹配'],total['缺失'],total['合计'])==(52,4,'4296.00')
            assert query('T3',group='场次 / 地点')['组数']==6
            assert query('T3',select=['核对 / 负责人'],offset=999)['记录'][0][0]==1000
            run('query','T3','{"sum":"场次 / 人物"}',failure=True)
            run('read','../素材',failure=True)
        if name=='多页':
            assert len(pins)==5 and any(p[3:4]==['T4'] for p in pins)
            assert query('T1',count=True)['匹配']==129
            assert query('T1',where={'场次 / 编号':'S0012'},sum='核对 / 结余')['合计']=='123456789012345678901228.89'
            assert '很长的示例📌'*2500 in collect('read','U002.2')[1][2]
            assert any(r[:2]==['正文','U001'] and '尾声' in r[2] for r in all_data)
            assert any(r[0]=='标记' and r[-2:]==['禁止','覆盖'] for r in start)
            assert 'px' not in str(start)
        if name=='空包':
            assert start[0][1]['units']==0 and not pins
        assert before=={p:p.read_bytes() for p in root.rglob('*') if p.is_file()}
        home=root/'00-总览.md'
        home.write_bytes(before[home]+b' ')
        run('start',failure=True)
        home.write_bytes(before[home])
        idx=root/'Skimold/index.json'
        idx.write_bytes(before[idx]+b' ')
        run('check',failure=True)
        print('PASS',name,'JS / Python 逐页一致，附件只读、内容与索引改动可检出')
