import {
    Context,
    FiberState,
  } from '../packages/core/src/index.ts'
  
  const sleep = (ms: number) =>
    new Promise(resolve => setTimeout(resolve, ms))
  
  async function main() {
  
    const root = new Context()
  
    const fiber = root.inject(
      ['database'],
      (ctx) => {
  
        console.log('[Component] Loading')
  
        return () => {
          console.log('[Component] Unloading')
        }
      }
    )
  
    console.log('初始状态:', fiber.state)
  
    // 没有 Provider，等待依赖
    await sleep(100)
  
    console.log('等待依赖:', fiber.state)
  
    // 注册数据库
    const provider = root.use((ctx) => {
      ctx.provide('database', {
        query: () => 'SELECT 1',
      })
    })
  
    await provider
    await fiber
  
    console.log('加载完成:', fiber.state)
    // 移除数据库
    await provider.dispose()
  
    console.log('Provider 移除后:', fiber.state)
    
  
    await root.fiber.dispose()
  }
  
  main().catch(console.error)