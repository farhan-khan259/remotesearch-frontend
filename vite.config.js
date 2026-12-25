import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'');const target=env.VITE_API_PROXY||'http://127.0.0.1:5000';return {plugins:[react()],server:{host:'127.0.0.1',port:5173,proxy:{'/api':{target,changeOrigin:false},'/stream':{target,changeOrigin:false,ws:true},'^/(?!register$)[A-Za-z0-9_-]{8}$':{target,changeOrigin:false,rewrite:path=>`/api/view/${path.slice(1)}/redirect`}}}}});
