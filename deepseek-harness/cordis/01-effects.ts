import { Context } from '../packages/core/src/index.ts'
// 下面文件要放在 cordis 文件夹下面运行

async function main() {
  const root = new Context()

  console.log('\n========== 1. 加载组件 ==========\n')

  const fiber = root.use((ctx) => {

    // Effect 1：创建定时器
    ctx.effect(() => {
      console.log('[Effect] 创建定时器')

      const timer = setInterval(() => {
        console.log('[Timer] 正在更新价格...')
      }, 1000)

      return () => {
        clearInterval(timer)
        console.log('[Undo] 定时器已清理')
      }
    }, 'price-timer')

    // Effect 2：注册一个资源
    ctx.effect(() => {
      console.log('[Effect] 注册消息监听器')

      const listener = () => {
        console.log('[Listener] 收到消息')
      }

      // 用 Set 模拟外部事件系统
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
        console.log('[Undo] 消息监听器已移除')
      }
    }, 'message-listener')

  })

  await fiber

  console.log('\n========== 2. 当前 Effect ==========\n')

  console.dir(fiber.getEffects(), {
    depth: null,
    colors: true,
  })

  // 等待几秒，让定时器运行
  await new Promise(resolve => setTimeout(resolve, 3000))

  console.log('\n========== 3. 卸载组件 ==========\n')

  await fiber.dispose()

  console.log('\n========== 4. 卸载完成 ==========\n')
}

const listeners = new Set<() => void>()

main().catch(console.error)