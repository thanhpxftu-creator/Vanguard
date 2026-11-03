import { query, withTx } from "./db";
import { hashPassword } from "./password";
import { DomainError } from "./errors";

export type ClientAccount={id:number;email:string;clientId:string|null;clientName:string|null;isActive:boolean};
const fields=`u.id,u.email,u.client_id as "clientId",c.name as "clientName",u.is_active as "isActive"`;
export async function listClientAccounts():Promise<ClientAccount[]> {
  return query<ClientAccount>(`select ${fields} from app.users u left join app.clients c on c.id=u.client_id where u.role='customer' order by u.id`);
}
function input(value:unknown) {
  if(!value||typeof value!=="object"||Array.isArray(value))throw new DomainError("Dữ liệu tài khoản không hợp lệ");
  return value as Record<string,unknown>;
}
function clientId(value:unknown) {if(typeof value!=="string"||!value.trim())throw new DomainError("Chọn Client cho tài khoản");return value.trim();}
function password(value:unknown) {if(typeof value!=="string"||value.length<10||value.length>128)throw new DomainError("Mật khẩu cần từ 10 đến 128 ký tự");return value;}
export async function createClientAccount(value:unknown):Promise<ClientAccount> {
  const v=input(value);const client=clientId(v.clientId);
  const email=typeof v.email==="string"?v.email.trim().toLowerCase():"";
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new DomainError("Email không hợp lệ");
  const hash=await hashPassword(password(v.password));
  try {
    const id=await withTx(async db=>{
      const exists=await db.query("select 1 from app.clients where id=$1 for key share",[client]);
      if(!exists.rowCount)throw new DomainError("Không tìm thấy Client",404);
      const result=await db.query<{id:number}>("insert into app.users(email,password_hash,role,client_id,is_active) values($1,$2,'customer',$3,true) returning id",[email,hash,client]);
      return result.rows[0].id;
    });
    return (await listClientAccounts()).find(u=>u.id===id)!;
  } catch(error) {if((error as {code?:string}).code==="23505")throw new DomainError("Email này đã có tài khoản",409);throw error;}
}
export async function updateClientAccount(id:number,value:unknown):Promise<ClientAccount> {
  if(!Number.isSafeInteger(id)||id<=0)throw new DomainError("Không tìm thấy tài khoản",404);
  const v=input(value);const client=clientId(v.clientId);
  if(typeof v.isActive!=="boolean")throw new DomainError("Trạng thái tài khoản không hợp lệ");
  const hash=v.password===undefined||v.password===""?null:await hashPassword(password(v.password));
  await withTx(async db=>{
    const exists=await db.query("select 1 from app.clients where id=$1 for key share",[client]);
    if(!exists.rowCount)throw new DomainError("Không tìm thấy Client",404);
    const updated=await db.query("update app.users set client_id=$2,is_active=$3,password_hash=coalesce($4,password_hash),session_version=session_version+1 where id=$1 and role='customer' returning id",[id,client,v.isActive,hash]);
    if(!updated.rowCount)throw new DomainError("Không tìm thấy tài khoản Client",404);
  });
  return (await listClientAccounts()).find(u=>u.id===id)!;
}
