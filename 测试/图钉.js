const m=require('../源码/model.js'),w=require('../源码/writing.js'),assert=require('assert/strict')
const p=m.blank('图钉'),cat=m.category(p,'现场'),u=m.unit(p,cat,'第一份')
const old='普通正文\n\n**没有图钉的加粗**\n【禁止】原样保留\n【建议】不能误判为图钉\n\n'
const a=u.cards[0];a.text=old
const key='素材/C01/U001.md'
const orig=m.pack(p)
assert.equal(orig[key],'【单元开始 C01/U001】\n# 第一份\n\n<!-- 贴纸 blue -->\n\n'+old+'\n【单元结束 C01/U001】\n')
assert.deepEqual(m.unpack(p.name,orig).p,p)
a.pins.push(m.pin('禁止','  '))
assert.deepEqual(orig,m.pack(p));a.pins=[]
a.pins=m.pinTypes.map((mark,i)=>m.pin(mark,'第'+i+'条  📌　引号 " </textarea> '+(i?'':'蓝色')))
a.pins.push(m.pin('建议','再次记录。'))
const arr=a.pins.map(r=>w.write({h:0,runs:[r]}))
const files=m.pack(p)
assert(files[key].includes(old+'\n\n'+arr.join('\n')))
assert.equal(files['00-总览.md'],orig['00-总览.md'])
const malformed=t=>assert.throws(()=>m.unpack('损坏',{...files,[key]:t}))
malformed(files[key].replace('图钉=5','图钉=4'))
malformed(files[key].replace('【建议】再次记录。','没有类型'))
assert.deepEqual(m.unpack(p.name,files).p,p)
for(let i=0;i<8;i++)u.cards.push(m.card('重复标题',i===3?'':old+'。'.repeat(i*10000),m.palette[i%6],a.pins.map(r=>({...r}))))
const packed=m.pack(p)
assert.equal((packed[key].match(/【单元开始/g)||[]).length,1)
assert.equal((packed[key].match(/【单元结束/g)||[]).length,1)
assert.deepEqual(m.unpack(p.name,packed).p,p)
for(const text of ['测试\n换行','<!-- 贴纸 blue -->']){
 a.pins=[m.pin('禁止',text)];assert.throws(()=>m.pack(p))
}
console.log('PASS 图钉四种格式、重复、旧正文、末尾空行、长稿、空白、损坏检测、单元边界')
