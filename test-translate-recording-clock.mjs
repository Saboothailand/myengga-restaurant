import test from 'node:test';import assert from 'node:assert/strict';import {recordingProgress,recordingTime} from './dist/translate-audio.mjs';
test('recording timer counts elapsed seconds and caps at 30 seconds even after throttled callbacks',()=>{
 assert.deepEqual(recordingProgress(1000,1000,30000),{seconds:0,totalSeconds:30,ratio:0});
 assert.equal(recordingProgress(1000,2000,30000).seconds,1);assert.equal(recordingProgress(1000,30000,30000).seconds,29);
 assert.deepEqual(recordingProgress(1000,33000,30000),{seconds:30,totalSeconds:30,ratio:1});
 assert.equal(recordingTime(1),'00:01');assert.equal(recordingTime(30),'00:30');assert.equal(recordingProgress(1000,900,30000).seconds,0);
});
