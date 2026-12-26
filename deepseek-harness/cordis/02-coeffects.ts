import { Context } from '../packages/core/src/index.ts'

async function main() {

  const root = new Context()

  // 1. Consumer 声明依赖 llm
  console.log('\n========== 创建 Consumer ==========\n')

  const consumer = root.inject(
    ['llm'],
    (ctx) => {

      const llm = ctx.get('llm') as {
        name: string
        generate: (prompt: string) => string
      }

      console.log(`[Consumer] 使用 Provider: ${llm.name}`)

      console.log(
        '[Consumer] 输出:',
        llm.generate('Hello Cordis')
      )

      return () => {
        console.log('[Consumer] 开始卸载')
      }
    }
  )

  // 2. 注册 Provider A
  console.log('\n========== 注册 Provider A ==========\n')

  const providerA = root.use((ctx) => {

    ctx.provide('llm', {
      name: 'Provider A',

      generate(prompt: string) {
        return `[A] ${prompt}`
      },
    })

    console.log('[Provider A] 已注册')

    return () => {
      console.log('[Provider A] 已清理')
    }
  })

  await providerA
  await consumer

  // 3. 移除 Provider A
  console.log('\n========== 移除 Provider A ==========\n')

  await providerA.dispose()

  console.log(
    '[Consumer Fiber State]',
    consumer.state
  )

  // 4. 注册 Provider B
  console.log('\n========== 注册 Provider B ==========\n')

  const providerB = root.use((ctx) => {

    ctx.provide('llm', {
      name: 'Provider B',

      generate(prompt: string) {
        return `[B] ${prompt}`
      },
    })

    console.log('[Provider B] 已注册')

    return () => {
      console.log('[Provider B] 已清理')
    }
  })

  await providerB
  await consumer

  console.log('\n========== 最终状态 ==========\n')

  console.log('Provider:', root.get('llm'))
  console.log('Consumer:', consumer.state)

  // 清理
  await root.fiber.dispose()
}

main().catch(console.error)