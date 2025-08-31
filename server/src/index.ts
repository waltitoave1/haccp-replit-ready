
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()
const app = express()
app.use(cors({ origin:true, credentials:true }))
app.use(express.json())
app.use(cookieParser())
app.use(morgan('dev'))

type JwtPayload = { uid:string; tid:string; role:string; email:string }
const signToken = (p:JwtPayload)=> jwt.sign(p, process.env.JWT_SECRET||'secret', { expiresIn:'2d' })

const auth = (required=true)=>(req:any,res:any,next:any)=>{
  const token = req.cookies?.token || (req.headers.authorization?.startsWith('Bearer ')? req.headers.authorization.split(' ')[1]: undefined)
  if(!token){ if(required) return res.status(401).json({error:'No autenticado'}); req.user=null; return next() }
  try{ req.user = jwt.verify(token, process.env.JWT_SECRET||'secret') as JwtPayload; next() }catch{ if(required) return res.status(401).json({error:'Token inválido'}); req.user=null; next()}
}

app.post('/api/auth/login', async (req,res)=>{
  const {email,password} = req.body||{}
  const user = await prisma.user.findUnique({ where:{ email } })
  if(!user) return res.status(401).json({error:'Credenciales inválidas'})
  const ok = await bcrypt.compare(password??'', user.passwordHash)
  if(!ok) return res.status(401).json({error:'Credenciales inválidas'})
  const token = signToken({ uid:user.id, tid:user.tenantId, role:user.role, email:user.email })
  res.cookie('token', token, { httpOnly:true, sameSite:'lax' }); res.json({ok:true})
})
app.post('/api/auth/logout', (_req,res)=>{ res.clearCookie('token'); res.json({ok:true}) })
app.get('/api/auth/me', auth(false), async (req:any,res)=>{
  if(!req.user) return res.json({user:null})
  const u = await prisma.user.findUnique({ where:{ id:req.user.uid }, select:{ id:true,email:true,name:true,role:true,tenantId:true } })
  res.json({ user:u })
})

app.get('/api/temperaturas/equipos', auth(), async (req:any,res)=>{
  const rows = await prisma.equipment.findMany({ where:{ tenantId:req.user.tid } })
  res.json(rows)
})
app.post('/api/temperaturas/lecturas', auth(), async (req:any,res)=>{
  const { equipmentId, value, shift, action } = req.body
  const r = await prisma.temperatureReading.create({ data:{ equipmentId, value, shift, action, responsible:req.user.email, tenantId:req.user.tid } })
  res.json(r)
})
app.get('/api/temperaturas/lecturas', auth(), async (req:any,res)=>{
  const rows = await prisma.temperatureReading.findMany({ where:{ tenantId:req.user.tid }, orderBy:{ takenAt:'desc' }, take:200 })
  res.json(rows)
})
app.get('/api/noconformidades', auth(), async (req:any,res)=>{
  res.json(await prisma.nonConformity.findMany({ where:{ tenantId:req.user.tid }, orderBy:{ id:'desc' } }))
})
app.post('/api/noconformidades', auth(), async (req:any,res)=>{
  const d = await prisma.nonConformity.create({ data:{ ...req.body, tenantId:req.user.tid } })
  res.json(d)
})
app.get('/api/reportes/libro-haccp', auth(), async (req:any,res)=>{
  const tid = req.user.tid
  const readings = await prisma.temperatureReading.findMany({ where:{ tenantId:tid }, orderBy:{ takenAt:'desc' }, take:100 })
  const ncs = await prisma.nonConformity.findMany({ where:{ tenantId:tid }, orderBy:{ id:'desc' }, take:50 })
  const plans = await prisma.haccpPlan.findMany({ where:{ tenantId:tid } })
  res.json({ tenantId:tid, readings, ncs, plans })
})

const PORT = Number(process.env.PORT||3000)
app.listen(PORT, ()=> console.log(`[server] API http://localhost:${PORT}`))
