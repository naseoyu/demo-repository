import test from 'node:test';
import assert from 'node:assert/strict';
import { breakdown, money } from '../src/utils/analysisCosts.ts';

function fixture() {
  const periods = ['2026-09','2026-10','2027-09','2027-10'].map(period => ({period}));
  const items = Array.from({length:25}, (_, i) => ({
    item_number:i+1, label:String(i+1),
    cells:periods.map(({period})=>({period,origin:'missing_unavailable',value:null})),
  }));
  for (const [n,m,value,origin='actual'] of [
    [1,0,1e9],[2,1,1e9+1],[3,1,100],[4,1,55,'approved_estimate'],[6,2,300,'approved_estimate'],
    [6,3,250],[7,3,10],[8,3,0],[9,3,300,'excluded_estimate'],
  ]) Object.assign(items[n-1].cells[m],{value,origin});
  return {periods,items};
}
const view = (data, annual=false, grouped=false, gpu=true) => breakdown(data,'2026-10-01',annual,grouped,gpu);

test('25 and 12 rows use the same amounts; missing and excluded are not zero',()=>{
  const data=fixture(), detail=view(data), groups=view(data,false,true);
  assert.equal(detail.rows.length,25);
  assert.equal(groups.rows.length,12);
  assert.equal(groups.total,2000000716);
  assert.equal(groups.total,detail.total);
  assert.equal(groups.estimate,355);
  assert.equal(groups.rows[2].cells[1].total,155);
  assert.equal(groups.rows[2].cells[1].missing,1);
  assert.equal(detail.rows[7].hasData,true);
  assert.equal(detail.rows[8].hasData,false);
  assert.equal(detail.rows[8].cells[3].reason,'excluded_estimate');
});
test('exactly ten eok is in the lower band, zeros are not ranked',()=>{
  const v=view(fixture());
  assert.deepEqual(v.high.map(r=>r.name),['2']);
  assert.equal(v.low[0].total,1e9);
  assert.equal(v.ranked.length,6);
  assert.equal(money(1e9,true),'10억 원');
  assert.equal(money(1e9,false),'1,000,000,000원');
});
test('only GPU depreciation is excluded, without modifying the original result',()=>{
  const data=fixture();
  for (const grouped of [false,true]) {
    const v=view(data,true,grouped,false);
    assert.equal(v.total,2000000166);
    assert.equal(v.estimate,55);
    assert.equal(v.trend[2].total,10);
  }
  assert.equal(view(data).total,2000000716);
});
test('fiscal years are anchored to commencement and do not invent missing months',()=>{
  const data=fixture();
  data.items[5].cells.reverse();
  const v=view(data,true);
  assert.deepEqual(v.trend.map(p=>p.label),['가동 전 · 1개월','1년차 · 2개월','2년차 · 1개월']);
  assert.deepEqual(v.trend.map(p=>p.total),[1e9,1000000456,260]);
});
test('native model periods are preserved without sample columns',()=>{
  const v=view({periods:[{period:'yMinus1'},{period:'y0'}],items:[]},true);
  assert.equal(v.monthly,false);
  assert.deepEqual(v.trend.map(p=>p.label),['가동 전','1년차']);
});
