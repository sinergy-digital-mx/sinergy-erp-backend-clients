require('dotenv').config();
const mysql=require('mysql2/promise');
(async()=>{const c=await mysql.createConnection({host:process.env.DB_HOST,port:+process.env.DB_PORT||3306,user:process.env.DB_USERNAME||process.env.DB_USER,password:process.env.DB_PASS,database:process.env.DB_DATABASE||process.env.DB_NAME});
const [r]=await c.query("select s.tenant_id, t.name, count(*) n, max(s.created_at) last from shippings s left join tenants t on t.id=s.tenant_id group by s.tenant_id, t.name order by n desc limit 5");console.log(r);await c.end();})().catch(e=>console.error(e.message));
