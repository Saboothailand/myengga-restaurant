// Owner-confirmed original photographs. Change image fields only.
import assert from 'node:assert/strict';
export const ORIGINAL_PHOTOS=[
 {number:'1',name:'등심',attachment:1,image:'assets/menu-originals-20261220/beef-01-original.jpg'},
 {number:'2',name:'생갈비',attachment:3,image:'assets/menu-originals-20261220/saenggalbi-grill-base-v2-ai.jpg',enhanced:true,grillCorrected:true},
];
export function patchMenuOriginals(menu){
 const next=structuredClone(menu),restored=structuredClone(menu);
 for(const update of ORIGINAL_PHOTOS){
  const matches=next.flatMap(c=>c.items).filter(m=>String(m.no)===update.number&&m.ko===update.name);
  assert.equal(matches.length,1,'Expected one menu: '+update.name);matches[0].image=update.image;
 }
 for(let c=0;c<next.length;c++)for(let i=0;i<next[c].items.length;i++)restored[c].items[i].image=next[c].items[i].image;
 assert.deepEqual(next,restored,'Only image fields may change');return next;
}
