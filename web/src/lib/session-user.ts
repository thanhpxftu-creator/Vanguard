import { query } from "./db";
import type { SessionPayload } from "./session";
import type { AccessUser } from "./permissions";

// Shared by Proxy and route/page authorization; DB is the current authority.
export async function getSessionUser(payload:SessionPayload|null):Promise<AccessUser|null> {
  if(!payload)return null;
  const [row]=await query<{id:number;email:string;role:"admin"|"customer";client_id:string|null;is_active:boolean;session_version:number}>(
    "select id,email,role,client_id,is_active,session_version from app.users where id=$1",[payload.uid]);
  if(!row||!row.is_active||row.session_version!==payload.version)return null;
  if(row.role==="admin")return {id:row.id,email:row.email,role:"admin",clientId:null};
  if(!row.client_id)return null;
  return {id:row.id,email:row.email,role:"customer",clientId:row.client_id};
}
