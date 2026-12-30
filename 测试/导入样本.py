from pathlib import Path
import json, subprocess, zipfile, warnings, stat
root=Path('.build/import-fixtures')
root.mkdir(parents=True,exist_ok=True)
def make(expr):
    return json.loads(subprocess.check_output(['node','-e',"const m=require('./源码/model.js'),p=m.demo();m.category(p,'空类别');console.log(JSON.stringify("+expr+"))"]))
good=make('m.forDisk(p)')
(root/'good.json').write_text(json.dumps(good))
home='00-总览.md'
unit='素材/C01/U001.md'
guide=good[home]
def archive(name,files,extra=None,folders=True,method=zipfile.ZIP_DEFLATED):
    with zipfile.ZipFile(root/(name+'.zip'),'w',method) as z:
        if folders:
            for k in ['素材/','素材/C04/']:z.writestr('包/'+k,'')
        for k,v in files.items():z.writestr('包/'+k,v)
        if extra:extra(z)
archive('good-deflated',good)
archive('good-stored',good,method=zipfile.ZIP_STORED)
archive('no-rule',make('m.pack(p)'))
archive('wrong-rule',{**good,home:guide.replace('示范','服从')})
archive('wrong-number',{**good,unit:good[unit].replace('C01/U001','C01/U009')})
archive('wrong-pin',{**good,unit:good[unit].replace('图钉=1','图钉=3')})
archive('wrong-check',{**good,home:guide.replace('第2张','第4张')})
archive('bad-footer',{**good,'素材/C03/U005.md':good['素材/C03/U005.md'][:-50]})
archive('wrong-folder',good,folders=False)
archive('ordinary',{'资料.md':'素材'})
archive('extra',{**good,'附件.pdf':'PDF'})
archive('extra-dir',good,lambda z:z.writestr('包/素材/C98/',''))
archive('missing',{k:v for k,v in good.items() if k!=unit})
archive('utf8',{**good,unit:b'\xff\xfe'})
archive('different-root',good,lambda z:z.writestr('另一个包/文件.md','额外'))
archive('unsafe-name',good,lambda z:z.writestr('../test','拒绝'))
link=zipfile.ZipInfo('包/素材/C01/U999.md')
link.external_attr=(stat.S_IFLNK|0o777)<<16
archive('link',good,lambda z:z.writestr(link,'test'))
with warnings.catch_warnings():
    warnings.simplefilter('ignore',UserWarning)
    archive('duplicate',good,lambda z:z.writestr('包/'+unit,good[unit]))
data=(root/'good-stored.zip').read_bytes()
(root/'cut.zip').write_bytes(data[:-3])
(root/'damaged.zip').write_bytes(data.replace('码头'.encode(),'园区'.encode()))
(root/'notzip.zip').write_bytes(b'not-a-zip')
