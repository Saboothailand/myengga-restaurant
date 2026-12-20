// Same renderer and artwork scale as the existing numbered menu pages.
export function signaturePlan(menu){
 const names=['갈비찜','육회','구절판'],all=menu.flatMap(c=>c.items);
 const items=names.map(name=>{const item=all.find(m=>m.ko===name);if(!item)throw Error('Missing menu: '+name);return item});
 return {key:'signature-dishes-expanded',ko:'명가의 요리',en:'MYEONGGA SPECIALTIES',num:'17',titleY:295,items,
  photos:[
   {name:'갈비찜',x:91,y:510,w:685,h:480,fit:'contain'},
   {name:'육회',x:91,y:1150,w:685,h:480,fit:'contain'},
   {name:'구절판',x:91,y:1790,w:685,h:480,fit:'contain'},
  ],
  rows:[
   {name:'갈비찜',x:824,y:625,w:685,priceMode:'first',variants:[{amount:1,label:'L / 대'}]},
   {name:'육회',x:824,y:1310,w:685},
   {name:'구절판',x:824,y:1950,w:685},
  ],
 };
}
