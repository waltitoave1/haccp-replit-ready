
import React, { useEffect, useState } from 'react'
type User = { id:string; email:string; name:string; role:string; tenantId:string } | null
export default function App(){
  const [user,setUser] = useState<User>(null)
  const [email,setEmail] = useState('admin@montemar.cl')
  const [password,setPassword] = useState('Demo123!')
  const [equipos,setEquipos] = useState<any[]>([])
  const [lecturas,setLecturas] = useState<any[]>([])
  const [value,setValue] = useState<number>(3.0)
  useEffect(()=>{ fetch('/api/auth/me',{credentials:'include'}).then(r=>r.json()).then(d=>setUser(d.user)) },[])
  async function login(){
    const r = await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({email,password})})
    if(r.ok){ const me = await fetch('/api/auth/me',{credentials:'include'}).then(r=>r.json()); setUser(me.user); loadData() } else alert('Login inválido')
  }
  async function loadData(){
    const eq = await fetch('/api/temperaturas/equipos',{credentials:'include'}).then(r=>r.json()); setEquipos(eq)
    const le = await fetch('/api/temperaturas/lecturas',{credentials:'include'}).then(r=>r.json()); setLecturas(le)
  }
  async function crearLectura(e:React.FormEvent){
    e.preventDefault(); if(!equipos[0]) return
    await fetch('/api/temperaturas/lecturas',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({equipmentId:equipos[0].id,value,shift:'AM',action:null})})
    loadData()
  }
  if(!user){
    return (<div className='min-h-screen grid place-items-center'><div className='w-full max-w-sm p-6 border rounded-xl space-y-3'><h1 className='text-2xl font-semibold'>Ingreso</h1>
      <input className='w-full border p-2 rounded' value={email} onChange={e=>setEmail(e.target.value)} placeholder='correo'/>
      <input className='w-full border p-2 rounded' type='password' value={password} onChange={e=>setPassword(e.target.value)} placeholder='clave'/>
      <button className='w-full bg-blue-600 text-white p-2 rounded' onClick={login}>Entrar</button>
      <p className='text-xs text-gray-500'>Demo: admin@montemar.cl / Demo123!</p></div></div>)
  }
  return (<div className='p-6 space-y-6'><header className='flex items-center justify-between'><h1 className='text-xl font-semibold'>HACCP — Panel ({user?.email})</h1>
    <button className='text-sm underline' onClick={()=>{fetch('/api/auth/logout',{method:'POST',credentials:'include'}).then(()=>location.reload())}}>Salir</button></header>
    <section className='grid md:grid-cols-2 gap-6'><div className='border rounded-lg p-4'><h2 className='font-semibold mb-2'>Equipos</h2><ul className='text-sm list-disc pl-6'>
      {equipos.map(e=>(<li key={e.id}>{e.code} — {e.area} ({e.type})</li>))}</ul></div>
      <div className='border rounded-lg p-4'><h2 className='font-semibold mb-2'>Registrar temperatura (AM)</h2>
      <form onSubmit={crearLectura} className='flex gap-2'><input className='border p-2 rounded w-32' type='number' step='0.1' value={value} onChange={e=>setValue(parseFloat(e.target.value))}/>
      <button className='bg-green-600 text-white px-3 rounded'>Guardar</button></form></div></section>
    <section className='border rounded-lg p-4'><h2 className='font-semibold mb-2'>Lecturas recientes</h2><table className='w-full text-sm'><thead><tr className='text-left border-b'><th>Fecha</th><th>Equipo</th><th>Turno</th><th>Valor</th><th>Fuera de rango</th></tr></thead>
      <tbody>{lecturas.map((r:any)=>(<tr key={r.id} className='border-b'><td>{new Date(r.takenAt).toLocaleString()}</td><td>{r.equipmentId}</td><td>{r.shift}</td><td>{r.value}°C</td><td>{r.outOfRange?'Sí':'No'}</td></tr>))}</tbody></table></section></div>)
}
