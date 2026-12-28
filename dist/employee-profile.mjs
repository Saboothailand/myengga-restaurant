const need=(ok,status,message)=>{if(!ok)throw new Error(message)};
export const employeeProfileDefaults=()=>({nickname:'',nameTh:'',phone:'',language:'ko',bankName:'',bankAccount:'',bankHolder:'',weeklyOff:[],workPermitExpiry:''});
const iso=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
export function employeeProfile(input={},old={}){
 need(input&&typeof input==='object'&&!Array.isArray(input),400,'직원 추가 정보를 확인해 주세요.');const p={...employeeProfileDefaults(),...old,...input};
 for(const [key,max] of [['nickname',60],['nameTh',100]]){
  need(typeof p[key]==='string'&&p[key].length<=max,400,'직원 이름과 별명을 확인해 주세요.');
  p[key]=p[key].trim();
 }
 for(const k of ['phone','bankName','bankAccount','bankHolder','workPermitExpiry']){need(typeof p[k]==='string'&&p[k].length<=(k==='workPermitExpiry'?10:120),400,'직원 추가 정보를 확인해 주세요.');p[k]=p[k].trim()}
 need(['ko','th','en','my'].includes(p.language),400,'사용 언어를 확인해 주세요.');
 need(Array.isArray(p.weeklyOff)&&p.weeklyOff.length<=7&&p.weeklyOff.every(n=>Number.isInteger(n)&&n>=0&&n<=6)&&new Set(p.weeklyOff).size===p.weeklyOff.length,400,'주 휴무 요일을 확인해 주세요.');
 need(!p.workPermitExpiry||iso(p.workPermitExpiry),400,'워크퍼밋 만료일을 확인해 주세요.');
 return Object.fromEntries(Object.keys(employeeProfileDefaults()).map(k=>[k,p[k]]));
}
export function permitStatus(expiry,today){if(!expiry)return '';const days=Math.ceil((Date.parse(expiry+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);return days<0?'expired':days<=30?'due':''}
export const maskedAccount=value=>value?'•••• '+value.slice(-4):'';
