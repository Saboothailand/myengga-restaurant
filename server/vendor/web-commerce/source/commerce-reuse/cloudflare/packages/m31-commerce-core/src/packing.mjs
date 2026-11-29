/** Conservative rectangular packing: no overlap, six rotations, bounded work. */
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const volume=a=>a.reduce((v,n)=>v*n,1);
const rotations=([a,b,c])=>[[a,b,c],[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]];
export function planPackages(lines,packages){
 if(!Array.isArray(lines)||!lines.length||lines.length>100)throw Error('Choose 1–100 product lines.');
 const units=[];let totalWeightG=0,checks=0;
 for(const line of lines){if(!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>1000||units.length+line.quantity>1000)throw Error('Packing supports up to 1000 units.');const dimensions=[line.widthCm,line.lengthCm,line.heightCm];if(!dimensions.every(positive)||!positive(line.weightG))return {status:'missing_product_measurements',productId:line.productId,boxes:[]};totalWeightG+=line.weightG*line.quantity;for(let i=0;i<line.quantity;i++)units.push({productId:line.productId,dimensions,weightG:line.weightG});}
 const choices=(packages||[]).filter(p=>p.enabled!==false&&[p.widthCm,p.lengthCm,p.heightCm,p.weightG].every(positive)).map(p=>({...p,dimensions:[p.widthCm,p.lengthCm,p.heightCm]})).sort((a,b)=>volume(a.dimensions)-volume(b.dimensions)||a.weightG-b.weightG||String(a.key).localeCompare(String(b.key)));
 if(!choices.length)return {status:'missing_package_settings',totalWeightG,boxes:[]};
 units.sort((a,b)=>volume(b.dimensions)-volume(a.dimensions));
 function fill(box,remaining){const spaces=[box.dimensions],packed=[],left=[];let weight=box.weightG;
 for(const unit of remaining){let match;for(let i=0;i<spaces.length&&!match;i++)for(const dims of rotations(unit.dimensions)){if(++checks>1000000)return {limit:true};if(dims.every((n,j)=>n<=spaces[i][j]+1e-9)&&(!positive(box.maxWeightG)||weight+unit.weightG<=box.maxWeightG)){match={i,dims};break;}}
 if(!match){left.push(unit);continue;}const [w,l,h]=spaces.splice(match.i,1)[0],[a,b,c]=match.dims;
 // Three disjoint free rectangles after placing at the lower corner.
 for(const free of [[w-a,l,h],[a,l-b,h],[a,b,h-c]])if(free.every(n=>n>1e-9))spaces.push(free);
 weight+=unit.weightG;packed.push(unit);}
 return {packed,left,weight};}
 const boxes=[];let remaining=units;
 while(remaining.length){let selected;for(const box of choices){const fitted=fill(box,remaining);if(fitted.limit)return {status:'manual_packing_required',totalWeightG,boxes:[]};if(fitted.left.length===0){selected={box,...fitted};break;}if(!selected||fitted.packed.length>selected.packed.length)selected={box,...fitted};}
 if(!selected?.packed.length)return {status:'product_exceeds_packages',productId:remaining[0].productId,totalWeightG,boxes:[]};
 const {box,packed,weight}=selected,items=new Map();for(const u of packed)items.set(u.productId,(items.get(u.productId)||0)+1);
 const volumetricWeightG=Math.ceil(volume(box.dimensions)/6);boxes.push({packageKey:box.key,label:box.label,widthCm:box.widthCm,lengthCm:box.lengthCm,heightCm:box.heightCm,tareWeightG:box.weightG,grossWeightG:Math.ceil(weight),volumetricWeightG,chargeableWeightG:Math.max(Math.ceil(weight),volumetricWeightG),items:[...items].map(([productId,quantity])=>({productId,quantity}))});remaining=selected.left;}
 return {status:'ready',method:'rectangular-guillotine-estimate',totalWeightG,boxCount:boxes.length,totalChargeableWeightG:boxes.reduce((n,b)=>n+b.chargeableWeightG,0),boxes};
}

export function withPhysicalSpecMeasurements(metadata,shipping){
 const spec=metadata?.physicalSpec||{},scale=spec.dimUnit==='mm'?0.1:spec.dimUnit===undefined||spec.dimUnit==='cm'?1:null,weightScale=spec.weightUnit==='kg'?1000:spec.weightUnit===undefined||spec.weightUnit==='g'?1:null;
 const field=(key,value,multiplier)=>positive(shipping[key])?shipping[key]:positive(value)&&multiplier!==null?value*multiplier:null;
 return {widthCm:field('widthCm',spec.dimWidth,scale),lengthCm:field('lengthCm',spec.dimLength,scale),heightCm:field('heightCm',spec.dimHeight,scale),weightG:field('weightG',spec.weightValue,weightScale)};
}

export function planCartPackages(lines,products,packages){
 const grouped=new Map();for(const line of lines)grouped.set(line.productId,(grouped.get(line.productId)||0)+line.qty);
 const read=n=>typeof n==='string'&&n.trim()?Number(n):n;
 if(grouped.size>100||[...grouped.values()].some(q=>!Number.isInteger(q)||q<1||q>1000)||[...grouped.values()].reduce((n,q)=>n+q,0)>1000)return {status:'manual_packing_required',boxes:[]};
 return planPackages([...grouped].map(([productId,quantity])=>{const product=products.find(p=>p.id===productId),metadata=product?.metadata||{},raw=metadata.shipping&&typeof metadata.shipping==='object'?metadata.shipping:metadata;const shipping=Object.fromEntries([['widthCm','shipWidthCm'],['lengthCm','shipLengthCm'],['heightCm','shipHeightCm'],['weightG','shipWeightG']].map(([key,alias])=>[key,read(raw[key]??raw[alias])]));return {productId,quantity,...withPhysicalSpecMeasurements(metadata,shipping)};}),packages);
}
