import test from 'node:test';
import assert from 'node:assert/strict';
import { attachSceneRecording, recordingUploadPlan, uploadSceneRecording } from '../src/features/studio/recordingUploads.js';
import { previewPersonalization } from '../src/features/studio/variantOps.js';
import { sceneVoicePlayback } from '../src/features/studio/sceneVoice.js';

const mp3 = (name, size = 3, type = 'audio/mpeg') => new File([new Uint8Array(size)], name, { type });
const scenes = [{ id: 'ch01_s03', text: 'Xin chào', speakerId: 'AN' }, { id: 'ch01_s07', prompt: 'Chọn gì?', speakerId: 'AN' }, { id: 'END', text: 'Hết' }];

test('personalized uploads attach only to the selected voice label and preserve the base and other labels', () => {
  const scene = { id: 'S', text: 'Câu gốc', voice: 'file:base', voiceUrl: 'base.mp3', variants: { 'gender:MALE': { voice: 'adam' }, 'gender:FEMALE': { speaker: 'Lan', voice: 'ngoc-huyen', voiceUrl: 'stale.mp3' } } };
  const changed = attachSceneRecording(scene, 'file:female', { gender: 'FEMALE', interest: 'MUSIC' });
  assert.equal(changed.voice, 'file:base');
  assert.equal(changed.voiceUrl, 'base.mp3');
  assert.equal(changed.variants['gender:MALE'].voice, 'adam');
  assert.deepEqual(changed.variants['gender:FEMALE'], { speaker: 'Lan', voice: 'file:female' });
  assert.equal(scene.variants['gender:FEMALE'].voice, 'ngoc-huyen');
  const preview = previewPersonalization({ scenes: [changed] }, { gender: 'FEMALE' }).scenes[0];
  assert.ok(sceneVoicePlayback(preview).voiceUrl.endsWith('/female.mp3'));
  const removed = attachSceneRecording(changed, undefined, { gender: 'FEMALE' });
  assert.equal(removed.variants['gender:FEMALE'].voice, undefined);
  assert.equal(previewPersonalization({ scenes: [removed] }, { gender: 'FEMALE' }).scenes[0].voice, 'file:base');
  const legacy = attachSceneRecording({ ...scene, variants: { 'interest:MUSIC': { voice: 'adam' } } }, 'file:music', { gender: 'FEMALE', interest: 'MUSIC' });
  assert.equal(legacy.variants['interest:MUSIC'].voice, 'file:music');
  assert.equal(legacy.variants['gender:FEMALE'], undefined, 'keep the existing voice dimension for older content');
});

test('recording plans validate all files, scene IDs and speakers before uploads', () => {
  assert.equal(recordingUploadPlan([mp3('an_cau3.mp3')], scenes, 'ch01_s03')[0].sceneId, 'ch01_s03');
  assert.deepEqual(recordingUploadPlan([mp3('ch01_s03.mp3'), mp3('ch01_s07.MP3')], scenes).map(item => item.sceneId), ['ch01_s03', 'ch01_s07']);
  assert.throws(() => recordingUploadPlan([mp3('missing.mp3')], scenes), /không có cảnh/);
  assert.throws(() => recordingUploadPlan([mp3('END.mp3')], scenes), /người nói/);
  assert.throws(() => recordingUploadPlan([mp3('x.mp3')], [{ id: 'S', speakerId: 'AN', text: '' }], 'S'), /lời thoại/);
  assert.throws(() => recordingUploadPlan([mp3('ch01_s03.mp3'), mp3('ch01_s03.MP3')], scenes), /nhiều bản thu/);
  assert.throws(() => recordingUploadPlan([mp3('x.m4a', 3, 'audio/mp4')], scenes, 'ch01_s03'), /M4A cần đổi sang MP3/);
  assert.throws(() => recordingUploadPlan([mp3('x.mp3', 5 * 1024 * 1024 + 1)], scenes, 'ch01_s03'), /tối đa 5 MB/);
  assert.throws(() => recordingUploadPlan([mp3('x.mp3', 0)], scenes, 'ch01_s03'), /không rỗng/);
  assert.throws(() => recordingUploadPlan([mp3('x.mp3', 3, 'image/png')], scenes, 'ch01_s03'), /MP3/);
  assert.throws(() => recordingUploadPlan([], scenes), /ít nhất một/);
  assert.throws(() => recordingUploadPlan([mp3('x.mp3'), mp3('y.mp3')], scenes, 'ch01_s03'), /một bản thu/);
});

test('uploads use the chapter voice endpoint, preserve file bytes, and return only validated file voices', async () => {
  const file = mp3('an_cau3.mp3');
  const calls = [];
  const client = { upload: async (path, body) => {
    calls.push({ path, body });
    return { voice: 'file:recording_123', key: 'recording_123', url: '../v/recording_123.mp3' };
  } };
  const uploaded = await uploadSceneRecording('CH/01', 's 03&x', file, client);
  const url = new URL(calls[0].path, 'https://example.test');
  assert.equal(url.pathname, '/api/studio/chapters/CH%2F01/voice/files');
  assert.equal(url.searchParams.get('sceneId'), 's 03&x');
  assert.deepEqual([...calls[0].body.keys()], ['file']);
  assert.deepEqual(await calls[0].body.get('file').arrayBuffer(), await file.arrayBuffer());
  assert.equal(uploaded.voice, 'file:recording_123');
  assert.equal(uploaded.sceneId, 's 03&x');
  for (const result of [{}, { voice: 'adam' }, { voice: 'file:../../bad' }, { voice: 'file:valid', key: 'different' }]) {
    await assert.rejects(uploadSceneRecording('CH01', 's03', file, { upload: async () => result }), /Chưa gắn tệp/);
  }
  await assert.rejects(uploadSceneRecording('CH01', 's03', file, { upload: async () => { throw Error('Service unavailable'); } }), /Service unavailable/);
});
