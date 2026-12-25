// Node.js 20+. Use only the version-pinned local application supplied in this project.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const html=readFileSync(fileURLToPath(new URL('../index.html',import.meta.url)))
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
if(blob(html)!=='dfed9e1bae830689fc90f744b95c2717fa66423b')throw Error('Expected the verified R07.3 page with original line endings')
let rows
if(process.argv[2]){
 const b=readFileSync(process.argv[2])
 if(blob(b)!=='e191a13019b607d4477d1031503ab46218e21040')throw Error('Unexpected digits.csv.gz revision')
 rows=gunzipSync(b).toString().trim().split(/\r?\n/).map(line=>line.split(',').map(Number))
}
function checkRelease(page,rows,atob) {
 const script=page.split('<script>')[1].split('</script>')[0]
 const C=new Function('atob',script.split('const $=id')[0]+'\nreturn Core;')(atob)
 const demo=JSON.parse(script.match(/const demo=(".*"),dbkey=/)[1]).split('\n')
 let checks=[],digits=[],raster={tested:0,single:0,top1:0,top3:0}
 function check(v,label){if(!v)throw Error(label);checks.push(label)}
 const result=(...lines)=>C.match(lines.join('\n'))
 const packs=(...lines)=>result(...lines).packs.length
 const [aux,b1,a1,b2,no]=demo
 check(packs(...demo)===2,'same code across brands')
 check(packs(...demo.slice().reverse())===2,'reversed')
 check(result(...demo).packs[0].pages.join(',')==='3,1','page order')
 check(result(...demo).packs[0].secondary===1,'secondary evidence')
 check(result(no).rows[0].why.length>0,'no price-only inference')
 const bad=[
 [aux,a1,a1.replace('7301','7302')],[aux,a1.replace('1234','1235')],[aux,a1.replace('8512','8513')],[aux,a1.replace('永慶不動產','永慶房屋')],
 [aux,a1.replace('永慶不動產','')],[b1,b2.replace('850','860')],[b1,b2.replace('共2','共3')],[b1,b2,b2],[b1,b2.replace('第2','第1')],
 [b1,b2.replace('物件附表','租賃委託')],[b1,b2.replace('物件附表','附近行情')],[b1],[b2,b2.replace('第2','第1')],[b1,b2+'｜電話：123456'],
 [b1,b2+'｜合約編號：SX0099'],[b1,b2+'｜永慶房屋'],[b1,b2.replace('7301','***')],[b1+'｜總坪數：3坪',b2+'｜總建坪：4坪'],
 [b1+'｜格局：2房1廳1衛',b2+'｜格局：2房2廳1衛'],[b1+'｜委託期間：115/1/1至115/9/1',b2+'｜委託期間：115/1/1至115/9/2'],
 [b1,b2.replace('850','8.5.0')],[b1,b2.replace('售價','車位售價')],[b1,b2+'｜委託期間：115/11/31至115/12/25'],
 [b1,b2+'｜委託期間：115/10/1至114/12/25'],[b1,b2+'｜第2頁/共2頁']]
 for(const [i,p] of bad.entries())check(packs(...p)===0,'isolate-'+(i+1))
 for(const b of C.profiles)check(packs(...[b1,b2].map(l=>l.replace('住商不動產',b.name.replace('台','臺'))))===1,b.code)
 check(packs(b1.replaceAll('｜',' '),b2.replaceAll('｜',' '))===1,'without delimiters')
 check(packs(b1.replace('850','1,280'),b2.replace('850','1280'))===1,'thousands')
 let photos=[['B01','a'],['B01','a'],['B04','b'],['B01','c'],['B04','c'],['B99','d'],['B04','e'],['!B04','f']].map(([b,h],i)=>({name:b+'__DEMO7301__房間'+i+'.jpg',hash:h,valid:i!==6}))
 let fn=files=>C.allocate(files,result(...demo).packs).map(x=>x.state)
 const states=fn(photos)
 check(states[0]==='待複核'&&states[2]==='待複核','photos two')
 check(states[1]==='同案重複','dedup')
 check(states[3]==='跨案重複'&&states[4]==='跨案重複','cross duplicate')
 check(states[5]==='無唯一完整案件'&&states[7]==='無唯一完整案件','unknown')
 check(states[6]==='影像不合格','invalid')
 check(fn(photos.reverse()).filter(x=>x==='跨案重複').length===2,'cross order')
 check(C.amount('壹仟貳佰陸拾萬元整','1260'),'upper')
 check(C.amount('壹仟零貳萬','1002'),'zero')
 check(!C.amount('壹仟貳佰','1201')&&!C.amount('壹仟貳佰元','1200'),'unit price')
 check(!C.amount('零','0')&&!C.amount('壹仟貳','1200')&&!C.amount('壹萬貳仟','12000'),'range')
 check(!C.amount('','')&&!C.amount('壹','01'),'blank')
 check(Array.from({length:9999},(_,i)=>C.amount(C.upper(i+1),String(i+1))).every(Boolean),'roundtrip 9999')
 check(C.digit([]).length===0&&C.digit(Array(64).fill(0)).length===0,'empty')
 check(C.ink(new Uint8Array(4*128*64).fill(255),128,64).length===0,'empty raster')
 const bytes=new Uint8Array([49,50,51,52,53,54,55,56,57]),z=C.archive([['B01/DEMO7301/'+'a'.repeat(64)+'.jpg',bytes],['B04/DEMO7301/'+'b'.repeat(64)+'.png',bytes]])
 let all=Uint8Array.from(z.flatMap(x=>Array.from(x))),v=new DataView(all.buffer),end=all.length-22,offset=v.getUint32(end+16,true)
 check(v.getUint32(14,true)===0xcbf43926,'zip crc')
 check(v.getUint16(end+10,true)===2&&v.getUint32(offset,true)===0x02014b50,'zip index')
 check(v.getUint32(offset+42,true)===0&&v.getUint32(offset+46+v.getUint16(offset+28,true)+42,true)===z[0].length+9,'zip offsets')
 let blocked=false;try{C.archive([['../evil',bytes]])}catch{blocked=true}
 check(blocked,'zip path')
 check(page.includes("connect-src 'none'")&&!page.includes('innerHTML')&&!page.includes('fetch('),'no outbound fetch')
 if(rows){
  check(rows.length===1797&&rows.every(r=>r.length===65),'input shape')
  for(const r of rows.slice(1400)){
    const a=C.digit(r.slice(0,64))
    digits.push([r[64],...a.map(k=>k.i),+a[0].score.toFixed(6)])
    const b=new Uint8Array(64*64*4).fill(255)
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){let k=(y*64+x)*4;b.fill(Math.round(255*(1-r[(y>>3)*8+(x>>3)]/16)),k,k+3)}
    const cells=C.ink(b,64,64)
    raster.tested++
    if(cells.length===1){
      raster.single++
      const picks=C.digit(cells[0].x).map(e=>e.i)
      if(picks[0]===r[64])raster.top1++
      if(picks.includes(r[64]))raster.top3++
    }
  }
  check(digits.filter(d=>d[0]===d[1]).length===368,'top1')
  check(digits.filter(d=>d.slice(1,4).includes(d[0])).length===389,'top3')
  check(digits.filter(d=>d[4]>=.9).length===342,'high score')
  check(digits.filter(d=>d[4]>=.9&&d[0]!==d[1]).length===9,'high score errors')
 }
 return {count:checks.length,checks,raster,digits}
}
console.log(JSON.stringify(checkRelease(html.toString(),rows,globalThis.atob),null,2))
