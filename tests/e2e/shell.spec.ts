import {test,expect,type APIRequestContext} from '@playwright/test';

async function waitForFrames(request:APIRequestContext) {
  await expect.poll(async () => {
    const response=await request.get('/api/v1/live');
    if(!response.ok()) return [];
    const data=await response.json();
    return ['P1','P2','P3'].filter(id=>data.frames?.[id]?.detections?.some((d:{defect?:string})=>d.defect!=='missing'));
  }, {timeout:40000,message:'All three cameras must receive simulated bread measurements'}).toEqual(['P1','P2','P3']);
}

test('Live View receives simulated camera frames',async({page,request})=>{
  await waitForFrames(request);
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Live View'})).toBeVisible();
  for(const id of ['P1','P2','P3']){
    const belt=page.getByRole('group',{name:'Bandă '+id});
    await expect(belt).toBeVisible({timeout:15000});
    await expect(belt.getByRole('button',{name:/Pâine \d/}).first()).toBeVisible();
  }
  const bread=page.getByRole('group',{name:'Bandă P1'}).getByRole('button',{name:/Pâine \d/}).first();
  await bread.click();
  await expect(page.getByRole('dialog',{name:'Detalii pâine'})).toBeVisible();
  await page.getByRole('button',{name:'Închide detalii'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('all seven pages and light mode',async({page,request})=>{
  await waitForFrames(request);
  await page.goto('/');
  await expect(page.getByRole('group',{name:'Bandă P1'})).toBeVisible({timeout:15000});
  for(const name of ['OEE','Rapoarte','Status linie','Produse și rețete','Alarme','Setări','Live View']){
    await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
    await expect(page.getByRole('heading',{level:1,name,exact:true})).toBeVisible();
  }
  await page.getByRole('button',{name:'Schimbă tema'}).click();
  await expect(page.locator('.shell')).toHaveClass(/light/);
});

test('API has real demo frames and protected settings',async({request})=>{
  await waitForFrames(request);
  const live=await request.get('/api/v1/live');
  expect(live.ok()).toBeTruthy();
  const data=await live.json();
  expect(data.recipe.lanes).toBeGreaterThanOrEqual(3);
  expect(data.recipe.lanes).toBeLessThanOrEqual(12);
  for(const id of ['P1','P2','P3']){
    expect(data.frames[id].detections.length).toBeGreaterThan(0);
    expect(data.frames[id].detections.length).toBeLessThanOrEqual(12);
  }
  const r=await request.put('/api/v1/settings/P1',{data:{mmPerPixel:2,offlineSeconds:10,weightDriftPct:8}});
  expect(r.status()).toBe(403);
});
