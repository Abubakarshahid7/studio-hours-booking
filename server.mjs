import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'

const port = Number(process.env.PORT ?? 4313)
const db = new DatabaseSync(process.env.DB_FILE || new URL('./data.sqlite',import.meta.url))
const page = readFileSync(new URL('./index.html',import.meta.url))
const query = sql => db.prepare(sql)
function check(value,message='Invalid request',status=400){
  if(!value) throw Object.assign(new Error(message),{status})
}
function label(value){
  check(typeof value==='string' && value.trim().length && value.length<=60,'Enter a name up to 60 characters.')
  return value.trim()
}
db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;')
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions(id INTEGER PRIMARY KEY,guest TEXT,day TEXT,time TEXT,service TEXT,cancelled INTEGER DEFAULT 0);
  CREATE UNIQUE INDEX IF NOT EXISTS active_slot ON sessions(day,time) WHERE cancelled=0;
`)
const slots=['10:00','12:00','14:00','16:00','18:00']
function dateAt(offset){
  return new Date(Date.now()+5*3600000+offset*86400000).toISOString().slice(0,10)
}
function snapshot(){
  return {slots,min:dateAt(1),max:dateAt(90),sessions:query('SELECT * FROM sessions WHERE day>=? ORDER BY day,time').all(dateAt(1))}
}
function change({action,id,day,time,guest,service}){
  if(action==='cancel'){
    check(Number.isInteger(id))
    check(query('UPDATE sessions SET cancelled=1 WHERE id=? AND cancelled=0 AND day>=?').run(id,dateAt(1)).changes,'Session unavailable.',409)
    return
  }
  check(action==='book' && typeof day==='string' && day>=dateAt(1) && day<=dateAt(90) &&
    /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day),'Choose a valid date.')
  check(slots.includes(time) && ['Portrait','Product','Family'].includes(service))
  check(query('INSERT OR IGNORE INTO sessions(day,time,guest,service) VALUES(?,?,?,?)')
    .run(day,time,label(guest),service).changes,'This time was just booked. Choose another slot.',409)
}

export const server = createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('X-Content-Type-Options','nosniff')
  try {
    const host='127.0.0.1:'+server.address().port
    check(req.headers.host===host, 'Use the printed local URL.',403)
    if(req.url==='/' && req.method==='GET'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(page)
    }
    res.setHeader('Content-Type','application/json')
    check(req.url==='/api','Unknown route',404)
    if(req.method==='POST'){
      check(!req.headers.origin || req.headers.origin==='http://'+host,'Invalid origin',403)
      check(req.headers['content-type']==='application/json','Expected JSON',415)
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){
        raw+=chunk
        check(raw.length<=8192,'Request too large',413)
      }
      let body
      try { body=JSON.parse(raw) } catch { check(false) }
      check(body && typeof body==='object')
      db.exec('BEGIN IMMEDIATE')
      try {
        change(body)
        db.exec('COMMIT')
      } catch(error){
        db.exec('ROLLBACK')
        throw error
      }
    } else check(req.method==='GET','Unsupported method',405)
    res.end(JSON.stringify(snapshot()))
  } catch(error){
    res.statusCode=error.status || 500
    res.end(JSON.stringify({error:error.status?error.message:'Database unavailable'}))
  }
})
server.listen(port,'127.0.0.1')
await once(server,'listening')
console.log('http://127.0.0.1:'+server.address().port)
server.on('close',()=>db.close())
