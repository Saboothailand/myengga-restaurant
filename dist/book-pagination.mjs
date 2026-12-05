export function bookPages(index,total,spread){
 if(!Number.isInteger(index)||index<0||index>=total)return [];
 if(!spread||index===0)return [index];
 const first=index%2===1?index:index-1;
 return [first,first+1].filter(page=>page<total);
}
export function turnBook(index,total,spread,direction){
 const pages=bookPages(index,total,spread);if(!pages.length)return null;
 const target=direction>0?pages.at(-1)+1:pages[0]-1;
 if(target<0||target>=total)return null;
 return bookPages(target,total,spread)[0];
}
