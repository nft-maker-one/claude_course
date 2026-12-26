import { Context } from '../packages/core/src/index.ts'

const realmA = Symbol('realm-A')
const realmB = Symbol('realm-B')

const root = new Context()


// // 第一个组件注册 database 服务
// root.provide('database', {
//     name: 'Database A',
//     connect() {
//       console.log('Database A connected')
//     },
//   })
  
//   console.log('First database registered')
//   // 第二个组件尝试在同一个 Context 中注册同名服务
//   try {
//     root.provide('database', {
//       name: 'Database B',
//       connect() {
//         console.log('Database B connected')
//       },
//     })
//   } catch (error) {
//     console.error('Second database registration failed:')
//     console.error(error)
//   }


  // 创建两个独立的服务隔离视图
  const ctxA = root.isolate('database', realmA)
  const ctxB = root.isolate('database', realmB)
  
  // 在不同 Realm 中注册同名服务
  ctxA.provide('database', {
    name: 'Database A',
  })
  
  ctxB.provide('database', {
    name: 'Database B',
  })
  
  console.log(ctxA.database.name) // Database A
  console.log(ctxB.database.name) // Database B