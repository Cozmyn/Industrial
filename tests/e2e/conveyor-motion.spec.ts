import {test,expect} from '@playwright/test';

test('bread enters at top, advances down and disappears instead of looping',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const belt=page.getByRole('group',{name:'Bandă P1'});
  await expect(belt).toBeVisible({timeout:30000});
  const first=await page.waitForFunction(()=>{
    const belt=document.querySelector('[aria-label="Bandă P1"]');
    const bread=Array.from(belt?.querySelectorAll('[data-bread-id]')??[]).find(el=>{
      const y=Number(el.getAttribute('data-leading-edge'));return y>15&&y<160;
    });
    return bread?{id:bread.getAttribute('data-bread-id'),y:Number(bread.getAttribute('data-leading-edge'))}:null;
  },null,{timeout:35000});
  const start=await first.jsonValue();
  const loaf=belt.locator('[data-bread-id="'+start.id+'"]');
  await expect.poll(async()=>Number(await loaf.getAttribute('data-leading-edge')),{timeout:4000}).toBeGreaterThan(start.y+60);
  await expect(loaf).toHaveCount(0,{timeout:20000});
  await expect(belt.locator('[data-bread-id]')).not.toHaveCount(0,{timeout:15000});
  await expect(loaf).toHaveCount(0);
});

test('each camera displays measurements for individual loaves',async({page})=>{
  await page.goto('/');
  const section=page.getByRole('region',{name:'Măsurători individuale P1'});
  await expect(section).toBeVisible({timeout:40000});
  const row=section.getByRole('button',{name:/Detalii culoar/}).first();
  await expect(row).toBeVisible();
  await expect(row).toContainText('H');
  await expect(row).toContainText('mm');
  await expect(row).toContainText('cm³');
  await row.click();
  const dialog=page.getByRole('dialog',{name:'Detalii pâine'});
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Înălțime');
  await expect(dialog).toContainText('Lățime');
  await expect(dialog).toContainText('Lungime');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});
