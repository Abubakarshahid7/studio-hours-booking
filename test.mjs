import assert from 'node:assert/strict'
import test from 'node:test'
process.env.PORT='0'
process.env.DB_FILE=':memory:'
const {server}=await import('./server.mjs')
const url='http://127.0.0.1:'+server.address().port
async function request(body,status=200){
  const response=await fetch(url+'/api',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  assert.equal(response.status,status)
  return response.json()
}
test('Local API and database',async t=>{
  t.after(()=>server.close())
  const page=await (await fetch(url)).text()
  new Function(page.split('<script>')[1].split('</script>')[0])
  await request({},400)
  const day=(await request()).min
  const slot={action:'book',guest:'Test',day,time:'12:00',service:'Family'}
  await request({...slot,day:'2000-01-01'},400)
  const result=await request(slot)
  await request(slot,409)
  await request({action:'cancel',id:result.sessions[0].id})
  const saved=await request(slot)
  assert.equal(saved.sessions.filter(s=>!s.cancelled).length,1)
})
