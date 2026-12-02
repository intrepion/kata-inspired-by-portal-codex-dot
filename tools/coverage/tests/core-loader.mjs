import {registerHooks} from 'node:module';
const f=s=>new URL(s,import.meta.url).href;
const test=new Set(['gateway','campaign','simulation'].map(x=>f('../../../src/'+x+'.test.ts')));
const math=new Set(['gateway','levels','simulation','main'].map(x=>f('../../../src/'+x+'.ts')));
registerHooks({resolve(s,ctx,next){
 if(ctx.parentURL===f('../../../src/main.ts')&&s==='./view')return next(f('./view.mjs'),ctx);
 if(ctx.parentURL===f('../../../src/main.ts')&&s==='./style.css')return next(f('./css.mjs'),ctx);
 if(s==='three'&&ctx.parentURL===f('../../../src/view.ts'))return next(f('./three-view.mjs'),ctx);
 if(s==='three'&&(test.has(ctx.parentURL)||math.has(ctx.parentURL)))return next(f('./math.mjs'),ctx);
 if(s==='vitest'&&test.has(ctx.parentURL))return next(f('./vitest-fixture.mjs'),ctx);
 return next(s,ctx)
}});
