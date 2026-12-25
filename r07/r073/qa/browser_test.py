"""Playwright Chromium. Only built-in synthetic inputs, no external orders."""
import asyncio
from playwright.async_api import async_playwright

async def verify(page):
    await page.goto('https://gifcoles-debug.github.io/dice-realty-lab/r07/')
    import json,io,zipfile,base64
    page.set_default_timeout(9000)
    checks=[]
    def ck(x,n):
        assert x,n
        checks.append(n)
    async def rd(i):
        return await page.locator('#'+i).inner_text()
    with zipfile.ZipFile(io.BytesIO(bytes.fromhex('504b030414000000000000002100c24124350300000003000000510000004230312f44454d4f373330312f616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161612e706e67616263504b0304140000000000000021000c7e7fd80400000004000000510000004230342f44454d4f373330312f626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262622e706e6774657374504b0102140014000000000000002100c241243503000000030000005100000000000000000000000000000000004230312f44454d4f373330312f616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161616161612e706e67504b01021400140000000000000021000c7e7fd804000000040000005100000000000000000000000000720000004230342f44454d4f373330312f626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262626262622e706e67504b05060000000002000200fe000000e50000000000'))) as z:
        ck(z.testzip()==None and [z.read(k) for k in z.namelist()]==[b'abc',b'test'] and [k.split('/')[0] for k in z.namelist()]==['B01','B04'],'source_zip_crc_paths_bytes')
    print('entry',page.url,await page.locator('#r073-workbench').count(),checks)
    await page.locator('#r073-workbench').click()
    await page.wait_for_selector('#packs .row')
    ck('/r07/r073/' in page.url,'navigate')
    ck([await rd(k) for k in ['total','joined','hold']]==['5','2','1'],'initial')
    ck(await page.locator('#verifyBox').count()==1,'current_build')
    for w in [390,1280]:
        await page.set_viewport_size({'width':w,'height':900})
        for tab in ['money','photos','db','pair']:
            await page.locator('[data-tab="'+tab+'"]').click()
            ck(await page.locator('#'+tab).is_visible() and await page.evaluate('document.documentElement.scrollWidth<=innerWidth'),str(w)+tab)
    await page.click('[data-tab="money"]')
    await page.fill('#amt','1260')
    await page.fill('#cap','壹仟貳佰陸拾')
    ck('兩欄一致' in await rd('verdict'),'matching_price')
    await page.click('#del')
    ck('不一致' in await rd('verdict'),'different_price')
    await page.click('#wipe')
    await page.locator('#pad').evaluate("""c=>{let x=c.getContext('2d');x.lineWidth=34;x.strokeStyle='black';x.beginPath();x.ellipse(160,160,65,109,0,0,Math.PI*2);x.stroke()}""")
    await page.click('#decode')
    ck(await page.locator('#picks button').count()==4,'drawing_candidates')
    await page.locator('#picks button').first.click()
    ck(len(await page.locator('#amt').input_value())==1,'manual_confirm')
    await page.click('[data-tab="photos"]')
    async def pic(col,s):
        data=await page.evaluate("""c=>{let p=document.createElement('canvas');p.width=400;p.height=300;let x=p.getContext('2d');x.fillStyle=c;x.fillRect(0,0,p.width,p.height);return p.toDataURL().split(',')[1]}""",col)
        return dict(name=s+'.png',mimeType='image/png',buffer=base64.b64decode(data))
    a='B01__DEMO7301__'
    b='B04__DEMO7301__'
    pics=[await pic('red',a+'1'),await pic('red',a+'2'),await pic('blue',a+'3'),await pic('blue',b+'4'),await pic('yellow',b+'5')]
    await page.locator('#uploads').set_input_files(pics)
    await page.wait_for_selector('#download:enabled')
    ck('可歸檔 2 張' in await rd('filesInfo') and (await rd('plan')).count('跨案重複')==2 and '同案重複' in await rd('plan'),'dup_hold')
    async with page.expect_download() as pending:
        await page.click('#download')
    d=await pending.value
    ck(d.suggested_filename=='DICE-R073-review-photos.zip' and '已核對 ZIP' in await rd('filesInfo'),'zip_checked_and_triggered')
    print('download state',await d.failure(),checks)
    await page.click('[data-tab="pair"]')
    t=await page.input_value('#pages')
    await page.fill('#pages',t.replace('850萬元','810萬元',1))
    await page.click('#run')
    ck(await rd('joined')=='1' and await page.locator('#download').is_disabled(),'invalidated')
    await page.fill('#pages',t.replace('DEMO7301','SYN00731'))
    await page.click('#run')
    await page.click('[data-tab="db"]')
    await page.click('#save')
    await page.click('#cancel')
    ck('目前共 0 種自存版型' in await rd('memo'),'cancel')
    await page.click('#save')
    await page.click('#proceed')
    print('saved',await rd('memo'))
    ck('合計 4 種版型' in await rd('memo'),'save')
    await page.reload()
    await page.wait_for_selector('#packs .row')
    await page.click('[data-tab="db"]')
    ck('目前共 4 種自存版型' in await rd('memo'),'persist')
    await page.click('#forget')
    await page.click('#proceed')
    ck('目前共 0 種自存版型' in await rd('memo'),'clear')
    print('verified',len(checks),json.dumps(checks))

async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch()
        try:
            p=await b.new_page(accept_downloads=True)
            await verify(p)
        finally:
            await b.close()
if __name__=='__main__':
    asyncio.run(main())
