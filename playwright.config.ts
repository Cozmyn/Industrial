import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/e2e',timeout:60000,use:{baseURL:process.env.WEB_URL||'http://127.0.0.1:5173',viewport:{width:1440,height:1000},reducedMotion:'reduce',screenshot:'only-on-failure'},reporter:'list'});
