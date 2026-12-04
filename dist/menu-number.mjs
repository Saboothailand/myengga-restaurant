// Printed menu numbers are labels, separate from immutable commerce IDs.
export function menuNumber(item){
 const value=String(item?.no??item?.number??'');
 return /^\d+(?:-\d+)?$/.test(value)?value:'';
}
export function numberedMenuName(item,label){
 const number=menuNumber(item);return number?number+'. '+label:label;
}
export function compareMenuNumbers(a,b){
 const left=menuNumber(a),right=menuNumber(b);
 if(!left||!right)return left?-1:right?1:0;
 const [la,lb=0]=left.split('-').map(Number),[ra,rb=0]=right.split('-').map(Number);
 return la-ra||lb-rb;
}
