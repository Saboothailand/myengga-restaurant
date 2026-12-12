import {need} from './security.mjs';
import {employeeProfile as validateProfile} from '../dist/employee-profile.mjs';
export {employeeProfileDefaults,permitStatus,maskedAccount} from '../dist/employee-profile.mjs';
export function employeeProfile(input,old){try{return validateProfile(input,old)}catch(e){need(false,400,e.message)}}
