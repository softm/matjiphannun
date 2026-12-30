import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('app.js','utf8');
const before={north:38,east:128,south:37,west:127};
let current=before;
const env={state:{settings:{},map:{getViewport:()=>current}},clearTimeout,
  persist(){},renderChips(){},cancelRestaurantFit(){},async loadRestaurants(){}};
vm.runInNewContext(app.slice(app.indexOf('let viewportTimer'),app.indexOf('let toastTimer'))+
  ';let fitRequested=false;globalThis.read=()=>[filterBounds,radiusActive]',env);
env.freezeSearchArea();
current={north:39,east:129,south:36,west:126};
env.freezeSearchArea();
assert.equal(env.read()[0],before);
await env.changeScope(1000);
assert.equal(env.read()[1],true);
assert.equal(env.state.settings.radius,1000);
await env.changeScope(0);
assert.equal(env.read()[1],false);
assert.equal(env.read()[0],before);
env.resumeAreaSearch();
assert.equal(env.read()[0],null);
