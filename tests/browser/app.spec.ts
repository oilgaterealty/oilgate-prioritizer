import {test,expect} from '@playwright/test';
for(const width of [390,1280])test(`planner workflow at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');await page.getByLabel('Planning date').fill('2026-11-30');
  await page.getByLabel('Simulate Roll Now').fill('480');
  await page.getByLabel('Task title').fill('Call seller');await page.locator('form select').first().selectOption('1');await page.getByLabel('Due date').fill('2026-11-30');await page.getByLabel('Estimated minutes').fill('30');await page.getByRole('button',{name:'+ Add task'}).click();
  await expect(page.locator('.now-card h2')).toHaveText('Call seller');
  await page.getByRole('button',{name:'Start timer'}).click();await expect(page.getByRole('button',{name:/Pause timer/})).toBeVisible();
  await page.getByLabel('Actual minutes').fill('45');await page.getByRole('button',{name:'Complete & log'}).click();
  await expect(page.locator('.queue-task.done')).toHaveCount(1);
  await page.getByRole('button',{name:'Schedule rules'}).click();await expect(page.getByLabel('call multiplier')).toHaveValue('1.15');
  await page.getByLabel('windDownStart').fill('20:30');await page.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByLabel('Training day').selectOption('1');await page.getByLabel('Monday Morning Muay Thai · all levels').check();await expect(page.locator('.timeline .gym')).toHaveCount(1);
  await page.getByRole('button',{name:'5-day week',exact:true}).click();await expect(page.locator('.day-column')).toHaveCount(5);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Calendar .ics'}).click();expect((await download).suggestedFilename()).toBe('oilgate-realty.ics');
  await page.reload();await expect(page.locator('.queue-task.done')).toHaveCount(1);
  await page.screenshot({path:`test-results/planner-${width}.png`,fullPage:true});expect(errors).toEqual([]);
});
test('JSON import, rolling P1, and invalid input recovery',async({page})=>{
  await page.goto('/');await page.getByLabel('Planning date').fill('2026-11-30');await page.getByLabel('Simulate Roll Now').fill('480');
  await page.getByRole('button',{name:'Import Todoist JSON'}).click();await page.getByLabel('Import JSON file').setInputFiles({name:'tasks.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([{id:'x',content:'Urgent seller call',priority:4,estimatedMinutes:30,due:{date:'2026-11-30'}},{id:'y',content:'Review lease',priority:1,estimatedMinutes:30}]))});
  await expect(page.locator('.queue-task')).toHaveCount(2);await page.getByLabel('Simulate Roll Now').fill('600');await expect(page.locator('.now-card h2')).toHaveText('Urgent seller call');await expect(page.locator('.timeline .urgent').first()).toContainText('ROLLED');
  await page.getByRole('button',{name:'Import Todoist JSON'}).click();await page.getByLabel('Import JSON file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('invalid')});await expect(page.locator('.notice')).toBeVisible();await expect(page.locator('.queue-task')).toHaveCount(2);
});
