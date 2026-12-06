// The kitchen capability is deliberately smaller than a POS operator's role.
const routes=new Set(['GET /api/kitchen/session','GET /api/kitchen/tickets','POST /api/kitchen/action']);
export const kitchenRouteAllowed=(role,path,method)=>role==='kitchen'&&routes.has(method+' '+path);
export const kitchenActions=new Set(['receive','browser-claim','browser-result','browser-release']);
