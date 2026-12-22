// Rebuild only the CRM mock adapter in the existing portfolio snapshot, retaining its exact UI and CSS.
// The baseline asset is kept by the portfolio builder for already-open tabs.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import ts from 'typescript';
const root=fileURLToPath(new URL('../',import.meta.url)), dir=path.join(root,'public/prototypes/home-information-management'),base='index-BrgDoFnP.js';
const old=await fs.readFile(path.join(dir,'assets',base),'utf8'), ast=ts.createSourceFile(base,old,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const matches=ast.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.getText(ast).includes('Array.from({length:14}')&&n.getText(ast).includes('离线演示暂不支持购房款登记与核实'));
if(matches.length!==1)throw Error('Original CRM adapter could not be identified unambiguously');
const fn=matches[0],result=await build({entryPoints:[path.join(root,'scripts/portfolio-demo/crm.ts')],bundle:true,platform:'browser',format:'iife',globalName:'EstateDemoFixtures',minify:true,write:false,target:'es2020'});
const body='{'+result.outputFiles[0].text+';return EstateDemoFixtures.createHandler();}',updated=old.slice(0,fn.body.getStart(ast))+body+old.slice(fn.body.end),newName='estate-'+createHash('sha256').update(updated).digest('hex').slice(0,10)+'.js';
const html=await fs.readFile(path.join(dir,'index.html'),'utf8'),next=html.replace(/src="\.\/assets\/[^"]+\.js"/,'src="./assets/'+newName+'"');
if(!next.includes('./assets/'+newName))throw Error('Unexpected entry markup');
await fs.writeFile(path.join(dir,'assets',newName),updated);await fs.writeFile(path.join(dir,'index.html'),next);
console.log('Updated mock adapter only:',newName);