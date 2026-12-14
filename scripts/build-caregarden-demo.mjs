import { cp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const source = path.resolve(process.env.CAREGARDEN_FRONTEND || 'F:/lifecaregarden/frontend');
const work = path.resolve('tmp/caregarden-portfolio');
await mkdir(work, { recursive: true });
await cp(path.join(source, 'src'), path.join(work, 'src'), { recursive: true });
await cp('scripts/caregarden-demo-api.ts', path.join(work, 'src/demo.ts'));
await writeFile(path.join(work, 'src/App.vue'), `<script setup lang="ts">
import AccountWorkspace from './modules/identity/AccountWorkspace.vue'
import BrandLogo from './components/BrandLogo.vue'
import './modules/operations/workspace-design.css'
import { demoAccount } from './demo'
function reset(){ window.location.reload() }
</script>
<template><header class="workspace-header"><div class="ws-brand"><div class="pay-brand-lockup"><BrandLogo /></div></div><div class="pay-header-end"><span class="pay-system-name">国寿嘉园·统一支付管理系统</span><div class="ws-user"><span class="ws-env">离线演示 · 虚构数据</span><span class="ws-user-name">演示运营人员</span><button class="secondary" @click="reset">重置演示</button></div></div></header><main class="workspace-root"><AccountWorkspace :account="demoAccount" /></main></template>`);
const workspace = path.join(work, 'src/modules/identity/AccountWorkspace.vue');
await writeFile(workspace, (await readFile(workspace, 'utf8')).replace('.filter(view => view.allowed)', ".filter(view => view.allowed && !['security','system'].includes(view.id))"));
const entry = path.join(work, 'src/main.ts');
await writeFile(entry, "import { installDemo } from './demo'\ninstallDemo()\n" + await readFile(entry, 'utf8'));
await writeFile(path.join(work, 'index.html'), '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'"><title>国寿嘉园统一支付平台 · 交互演示</title></head><body><div id="app"></div><script type="module" src="./src/main.ts"></script></body></html>');
// Use the real frontend's installed toolchain; never change its source or dependency files.
const { build } = await import(pathToFileURL(path.join(source, 'node_modules/vite/dist/node/index.js')));
const { default: vue } = await import(pathToFileURL(path.join(source, 'node_modules/@vitejs/plugin-vue/dist/index.mjs')));
const out = path.resolve('public/prototypes/lifecaregarden-payment');
await build({ root: work, configFile: false, plugins: [vue()], base: './', resolve: { alias: { vue: path.join(source, 'node_modules/vue/dist/vue.runtime.esm-bundler.js') } }, build: { outDir: path.join(work, 'dist'), emptyOutDir: true } });
// Replace only after a successful build.
await rm(path.join(out, 'assets'), { recursive: true, force: true });
await cp(path.join(work, 'dist'), out, { recursive: true });
