import assert from 'node:assert/strict';
export {describe,it} from 'node:test';
export const expect=(x)=>({
 toEqual:y=>assert.deepEqual(x,y),
 toBe:y=>assert.equal(x,y),
 toBeNull:()=>assert.equal(x,null),
 toBeCloseTo:(y,d=2)=>assert.ok(Math.abs(x-y)<10**(-d)/2,`expected ${x} close to ${y}`),
 toBeLessThan:y=>assert.ok(x<y,`expected ${x} < ${y}`),
 toBeGreaterThan:y=>assert.ok(x>y,`expected ${x} > ${y}`),
 toBeGreaterThanOrEqual:y=>assert.ok(x>=y,`expected ${x} >= ${y}`),
 toContain:y=>assert.ok(x.includes(y),`expected ${x} contains ${y}`)
});
