import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
const source='F:/payment',dest='public/prototypes/coupon-admin';
await mkdir(dest,{recursive:true});
let form=await readFile(source+'/src/main/webapp/WEB-INF/jsp/operations/activity-form.jsp','utf8');
form=form.slice(form.indexOf('<form '),form.indexOf('</form>')+7)
 .replace(/<c:if[\s\S]*?<\/c:if>/g,'').replace(/<c:out\s+value=(?:'[^']*'|"[^"]*")\s*\/>/g,'')
 .replace(/\$\{[^}]*\}/g,'').replace(/<input type="hidden" name=""[^>]*>/g,'')
 .replace(/method="post" action="[^"]*"/,'id="activityForm"')
 .replace(/href="\/operations\/activities"/,'href="#activities"');
await writeFile(dest+'/form-template.js','window.couponSourceForm='+JSON.stringify(form)+';');
let plan=await readFile(source+'/src/main/resources/static/js/plan.js','utf8');
plan=plan.replace('(() => {','window.initCouponPlan = () => {').replace(/\}\)\(\);\s*$/,'};');
await writeFile(dest+'/plan.js',plan);
await copyFile(source+'/src/main/resources/static/css/workspace.css',dest+'/workspace.css');
await copyFile('scripts/coupon-demo/demo.css',dest+'/demo.css');
await copyFile('scripts/coupon-demo/index.html',dest+'/index.html');
await build({entryPoints:['scripts/coupon-demo/app.js'],outfile:dest+'/app.js',bundle:true,format:'iife',target:'es2022'});
console.log('Coupon demo built with current workspace CSS and activity form/plan editor.');
