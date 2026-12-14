import { cp, mkdir, readFile, writeFile, symlink, lstat, rename } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const definitions = {
  crm: ['F:/HomeInformationManagementSystem/frontend', 'home-information-management', 'react', '房产客户档案与交易履约CRM系统'],
  saas: ['F:/saaSManagement/suite-app/frontend', 'saas-suite', 'vue', '收单综合管理 SaaS平台'],
  property: ['F:/PropertyCollectionSystem/web', 'property-collection', 'vue', '物业综合缴费系统'],
  snappay: ['F:/snappay/frontend', 'snappay-admin', 'vue', '加拿大 SnapPay 跨境支付平台'],
};
for (const key of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(definitions)) {
  if (!(key in definitions)) throw Error('Unknown demo: ' + key);
  const [source, slug, framework, title] = definitions[key];
  const work = path.resolve('tmp/project-demos', key);
  await mkdir(work, { recursive: true });
  await cp(path.join(source, 'src'), path.join(work, 'src'), { recursive: true });
  try { await lstat(path.join(source,'public')); await cp(path.join(source,'public'),path.join(work,'public'),{recursive:true}); } catch(error) { if(error.code!=='ENOENT')throw error; }
  try { await lstat(path.join(work, 'node_modules')); } catch { await symlink(path.join(source, 'node_modules'), path.join(work, 'node_modules'), 'junction'); }
  await cp('scripts/portfolio-demo', path.join(work, 'src/portfolio-demo'), { recursive: true });
  const entry = path.join(work, framework === 'react' ? 'src/main.tsx' : 'src/main.ts');
  await writeFile(entry, `import { install } from './portfolio-demo/shared'\nimport { createHandler } from './portfolio-demo/${key}'\ninstall(createHandler(), '${key}')\n` + await readFile(entry, 'utf8'));
  const app = path.join(work, framework === 'react' ? 'src/App.tsx' : 'src/App.vue');
  let text = await readFile(app, 'utf8');
  if (key === 'crm') text = text.replace("useState(localStorage.getItem('hims_access_token'))", "useState<string|null>('portfolio-offline')");
  if (key === 'snappay') text = text.replace('const accessToken = ref<string>();', "const accessToken = ref<string>('portfolio-offline');");
  if (key === 'property') {
    const api = path.join(work, 'src/api.ts');
    await writeFile(api, (await readFile(api,'utf8')).replace('return !!credential', 'return true'));
    await cp(path.join(source,'public/brand-mark.svg'),path.join(work,'brand-mark.svg'));
  }
  await writeFile(app, text);
  const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'none'";
  await writeFile(path.join(work,'index.html'),`<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>${title} · 离线演示</title></head><body><div id="${framework==='react'?'root':'app'}"></div><script type="module" src="./src/main.${framework==='react'?'tsx':'ts'}"></script></body></html>`);
  const require = createRequire(path.join(source,'package.json'));
  const { build } = await import(pathToFileURL(path.join(source,'node_modules/vite/dist/node/index.js')));
  const { default: plugin } = await import(pathToFileURL(require.resolve(framework==='react'?'@vitejs/plugin-react':'@vitejs/plugin-vue')));
  await build({ root: work, configFile: false, plugins: [plugin()], base: './', build: { outDir:path.join(work,'dist'), emptyOutDir:true } });
  if(key==='property')await cp(path.join(work,'brand-mark.svg'),path.join(work,'dist/brand-mark.svg'));
  const destination=path.resolve('public/prototypes',slug);
  // Keep previous hashed assets available for already-open browser tabs.
  await cp(path.join(work,'dist'),destination,{recursive:true});
  console.log(`Built ${key}: ${destination}`);
}
