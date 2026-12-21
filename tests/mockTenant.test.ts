import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mockTenantQuote, mockVirtualCenters } from '../src/services/mockTenant';
import { STORAGE_CAPACITY_OPTIONS } from '../src/data/gpuSystemSpecsData';

const base = { dataCenterId: 'A', commencementDate: '2027-01-01', usageDuration: '12개월',
  gpuSystemType: '1_NVIDIA DGX H100', gpuCount: '2', storageCapacity: STORAGE_CAPACITY_OPTIONS[0],
  diaBandwidth: '5 Gbps', marginRate: '10' };
test('both synthetic centers expose the right GPU choices and all 25 cost assumptions', () => {
  const [a,b] = mockVirtualCenters();
  assert.deepEqual([a.id,b.id], ['A','B']);
  assert.equal(a.gpuSystems.length,4); assert.equal(b.gpuSystems.length,8);
  for (const c of [a,b]) {
    assert.equal(c.itCapacityMw,12);
    assert.equal(c.utilityMw,20);
    assert.equal(c.costAssumptions.length,25);
    assert.ok(c.costAssumptions.every(item => item.summary.startsWith("미리보기")));
  }
});
test('mock totals are responsive, internally consistent and center-specific', () => {
  const a = mockTenantQuote(base);
  assert.equal(a.dataCenterId,'A');
  assert.equal(a.totalFee,a.baseCost+a.markup);
  assert.equal(a.averageMonthlyFee,Math.round(a.totalFee/12));
  assert.equal(a.markup,Math.round(a.baseCost*.1));
  assert.ok(mockTenantQuote({...base,gpuCount:'3'}).baseCost>a.baseCost);
  assert.equal(mockTenantQuote({...base,usageDuration:'24개월'}).baseCost,2*a.baseCost);
  assert.equal(mockTenantQuote({...base,dataCenterId:'B',gpuSystemType:'5_NVIDIA DGX GB200 NVL72'}).dataCenterId,'B');
});
test('rejects incompatible GPU, capacity overflow and invalid inputs', () => {
  for (const change of [{dataCenterId:'B'}, {gpuCount:'9999999'}, {gpuCount:'0'}, {usageDuration:'61개월'}, {diaBandwidth:'abc'}]) {
    assert.throws(()=>mockTenantQuote({...base,...change}));
  }
});

test('tenant markup is fixed internally, independent of obsolete user input', () => {
  for (const marginRate of ['-1','0','20']) assert.equal(mockTenantQuote({...base,marginRate}).totalFee, mockTenantQuote(base).totalFee);
});
