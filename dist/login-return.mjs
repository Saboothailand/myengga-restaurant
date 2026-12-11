// Only recipe destinations are accepted; never redirect a login to arbitrary URLs.
export function recipeLoginReturn(value,origin){
 if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||/[\\\x00-\x20\x7f]/.test(value))return null;
 try{const target=new URL(value,origin);if(target.origin!==origin||!['/admin/recipes','/recipes','/recipes.html','/recipes-admin','/recipes-admin.html'].includes(target.pathname))return null;return target.pathname+target.search+target.hash}catch{return null}
}
