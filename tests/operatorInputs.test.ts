import test from 'node:test';
import assert from 'node:assert/strict';
import { missingOperatorInputs } from '../src/utils/operatorInputs.ts';

const ready = {
  commencementDate: '2027-01-01', usageDuration: '24개월',
  gpuSystemType: '1_NVIDIA DGX H100', gpuCount: '12',
  storageCapacity: '표준형 권장 스토리지 필요량', diaBandwidth: '5 Gbps',
};

test('wait for each required field before submitting an XLSX', () => {
  assert.deepEqual(missingOperatorInputs(ready), []);
  for (const key of Object.keys(ready)) {
    assert.equal(missingOperatorInputs({...ready, [key]: ''}).length, 1, key);
  }
});

test('accept year slider values and wait for valid dates, counts and bandwidth', () => {
  for (let i = 1; i <= 5; i++) {
    assert.deepEqual(missingOperatorInputs({...ready, usageDuration: `${i}년 (${i*12}개월)`}), []);
  }
  assert.equal(missingOperatorInputs({...ready, commencementDate: '2027-01-02',
    usageDuration: '61개월', gpuCount: '0', diaBandwidth: '0 Gbps'}).length, 4);
});

test('wait for additional GPU rows to be complete', () => {
  const gpuSystems = [{...ready, id:'1'}, {id:'2', gpuSystemType:'', gpuCount:''}];
  assert.equal(missingOperatorInputs({...ready, gpuSystems}).length, 2);
});
