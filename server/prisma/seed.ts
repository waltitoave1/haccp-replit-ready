
import { PrismaClient, Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
const prisma = new PrismaClient()
async function main(){
  const mont = await prisma.tenant.upsert({ where:{name:'Residencia Montemar'}, update:{}, create:{name:'Residencia Montemar'} })
  const dali = await prisma.tenant.upsert({ where:{name:'Residencia Las Dalias'}, update:{}, create:{name:'Residencia Las Dalias'} })
  const pwd = await bcrypt.hash('Demo123!',10)
  const users = [
    { email:'admin@montemar.cl', name:'Admin Montemar', role:Prisma.Role.AdminResidencia, tenantId: mont.id },
    { email:'jefe@montemar.cl', name:'Jefe Cocina', role:Prisma.Role.JefeCocina, tenantId: mont.id },
    { email:'auditor@montemar.cl', name:'Auditor Interno', role:Prisma.Role.Auditor, tenantId: mont.id },
    { email:'admin@lasdalias.cl', name:'Admin Las Dalias', role:Prisma.Role.AdminResidencia, tenantId: dali.id },
  ]
  for(const u of users){
    await prisma.user.upsert({ where:{email:u.email}, update:{}, create:{...u, passwordHash:pwd} })
  }
  const eq = await prisma.equipment.upsert({ where:{id:'seed-eq-1'}, update:{}, create:{ id:'seed-eq-1', code:'FR-01', area:'Cuarto Frío', type:'frio', expectedMin:0, expectedMax:5, location:'Cocina', tenantId: mont.id } })
  await prisma.temperatureReading.create({ data:{ equipmentId:eq.id, shift:Prisma.Shift.AM, value:3.2, outOfRange:false, responsible:'Jefe Cocina', tenantId:mont.id } })
  await prisma.nonConformity.create({ data:{ description:'Paño de cocina desgastado', criticality:Prisma.Criticality.BAJA, corrective:'Reemplazar', tenantId:mont.id } })
  console.log('Seed OK')
}
main().catch(e=>{console.error(e);process.exit(1)}).finally(async()=>{await prisma.$disconnect()})
