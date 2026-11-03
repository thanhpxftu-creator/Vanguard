export type AccessUser = { id:number;email:string;role:"admin";clientId:null } | { id:number;email:string;role:"customer";clientId:string };

export function canViewClient(user:AccessUser|null,clientId:string):boolean {
  return !!user && (user.role==="admin" || user.clientId===clientId);
}
