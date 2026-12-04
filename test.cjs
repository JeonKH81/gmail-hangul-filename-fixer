const assert = require('node:assert/strict');
const {File} = require('node:buffer');
const fs = require('node:fs');
const vm = require('node:vm');
class Transfer {
  files = [];
  items = {add: f => this.files.push(f)};
}
class Input {type = 'file';}
class Drop {constructor(type, options) {this.type=type; Object.assign(this,options);}}
const listeners = {};
const context = {
  File, DataTransfer: Transfer, HTMLInputElement: Input, DragEvent: Drop,
  window: {addEventListener: (type, handler) => listeners[type] = handler},
  document: {documentElement: null}, console
};
vm.runInNewContext(fs.readFileSync(__dirname+'/normalize.js', 'utf8'),context);
(async () => {
  const name='연구자료.txt'.normalize('NFD');
  const original=new File(['original bytes'],name,{type:'text/plain',lastModified:123});
  const input=new Input(); input.files=[original];
  listeners.change({target:input});
  assert.equal(input.files[0].name,'연구자료.txt');
  assert.equal(await input.files[0].text(),await original.text());
  assert.equal(input.files[0].lastModified,123);
  assert.equal(input.files[0].type,'text/plain');
  assert.equal(original.name,name);
  let replacement,stopped=false,prevented=false;
  const event={
    dataTransfer:{files:[original],items:[]},
    target:{dispatchEvent: e => {replacement=e;listeners.drop(e);}},
    preventDefault:()=>prevented=true,stopImmediatePropagation:()=>stopped=true
  };
  listeners.drop(event);
  assert.ok(stopped && prevented);
  assert.equal(replacement.dataTransfer.files[0].name,'연구자료.txt');
  assert.equal(await replacement.dataTransfer.files[0].text(),'original bytes');
  const plain=new File(['x'],'english.txt');
  input.files=[plain];listeners.input({target:input});
  assert.equal(input.files[0],plain);
  console.log('PASS: 선택/드롭 NFC 보정, 내용·유형·날짜 보존, 재귀 방지, 영문 파일 유지');
})().catch(e=>{console.error(e);process.exitCode=1;});
