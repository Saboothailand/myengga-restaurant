import {spawnSync} from 'node:child_process';
import {readFileSync,existsSync,createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const base=path.dirname(fileURLToPath(import.meta.url)),dest=path.join(base,'myengga-restaurant');
if(Number(process.versions.node.split('.')[0])<22||(Number(process.versions.node.split('.')[0])===22&&Number(process.versions.node.split('.')[1])<13))throw Error('Node.js 22 이상이 필요합니다.');
function run(command,args,cwd=base,extra={}){const r=spawnSync(command,args,{cwd,stdio:'inherit',...extra});if(r.error)throw r.error;if(r.status!==0)throw Error(command+' 실행 실패 ('+r.status+')');}
run('git',['--version']);
if(existsSync(dest))throw Error('myengga-restaurant 폴더가 이미 있습니다. 기존 폴더를 덮어쓰지 않았습니다. 다른 폴더에 ZIP을 풀어 설치하거나 기존 폴더를 Codex에서 여세요.');
const manifest=JSON.parse(readFileSync(path.join(base,'MANIFEST.json'),'utf8'));
const hash=createHash('sha256');for await(const chunk of createReadStream(path.join(base,'myengga-source.bundle')))hash.update(chunk);if(hash.digest('hex')!==manifest.bundleSha256)throw Error('설치 파일 무결성 검사에 실패했습니다. 다시 내려받아 주세요.');
run('git',['clone','--branch','main',path.join(base,'myengga-source.bundle'),dest]);
const revision=spawnSync('git',['rev-parse','HEAD'],{cwd:dest,encoding:'utf8'});if(revision.stdout.trim()!==manifest.commit)throw Error('패키지 버전이 일치하지 않습니다.');
run('git',['bundle','verify',path.join(base,'myengga-source.bundle')],dest);
run('git',['remote','set-url','origin',manifest.repository],dest);
const npm=process.platform==='win32'?'npm.cmd':'npm';
const npmRun=args=>run(npm,args,dest,{shell:process.platform==='win32'});
npmRun(['ci','--ignore-scripts','--no-audit','--no-fund']);
npmRun(['run','setup:local']);npmRun(['run','db:local']);
if(process.stdin.isTTY){
 console.log('\n로컬 주문 테스트에 사용할 비밀번호를 정해 주세요. 운영 계정 비밀번호는 변경하지 않습니다.');
 const password=await hiddenPassword('로컬 staff 계정 비밀번호 (4자 이상): ');
 run(process.execPath,['scripts/configure-staff.mjs'],dest,{stdio:['pipe','inherit','inherit'],input:password});
}else console.log('로컬 직원 암호 미설정: 프로젝트에서 node scripts/configure-staff.mjs 명령에 비밀번호를 표준입력으로 전달해 주세요.');
npmRun(['test']);
console.log('\n설치 및 로컬 테스트 준비 완료.\nCodex에서 열 폴더:\n'+dest+'\nAGENTS.md와 CODEX_HANDOFF.md를 먼저 읽게 해 주세요.\n실행: npm run dev → http://localhost:8147/admin\n배포는 자동 실행하지 않았습니다.');
async function hiddenPassword(prompt){process.stdout.write(prompt);process.stdin.setEncoding('utf8');process.stdin.setRawMode(true);process.stdin.resume();return new Promise((resolve,reject)=>{let value='';const end=()=>{process.stdin.setRawMode(false);process.stdin.pause();process.stdin.off('data',onData);process.stdout.write('\n')};const onData=data=>{for(const ch of data){if(ch==='\u0003'){end();reject(Error('입력이 취소됐습니다.'));return}if(ch==='\r'||ch==='\n'){if(value.length<4){process.stdout.write('\n4자 이상 입력해 주세요: ');value='';continue}end();resolve(value);return}if(ch==='\u007f'||ch==='\b')value=value.slice(0,-1);else value+=ch}};process.stdin.on('data',onData)})}
