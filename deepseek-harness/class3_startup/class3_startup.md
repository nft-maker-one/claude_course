# 源码视角再次启动 DeepSeek Harness

你在终端敲下 `pnpm dsh web`，几秒后浏览器就能对话了。这几秒里，几百个插件条目是怎么被找到、拼起来、再按正确顺序启动的？本文将带你沿着源码走一遍。

## 1. 核心组件

| 概念 | 一句话解释 | 类比 |
| --- | --- | --- |
| Plugin | 一个带 `apply(ctx)` 的模块 | 一块积木 |
| Bundle（组合包） | 一个 npm 包，里面的 patch 文件列出要装哪些积木 | 一份积木清单 |
| Profile | 本机的一个目录，记录选了哪些清单，以及你自己的改动 | 你的搭建方案 |

DSH 的设计口号是“一切皆插件”：模型接入、会话存储、工具、Web 服务都是插件。启动器本身做的事很少，只负责**算出清单**，然后**交给 Cordis 去装**。

## 2. 全景图

```text
pnpm dsh web
  │  ① 解析命令行          apps/cli/src/args.ts、bin.ts
  │  ② 定位 profile         apps/cli/src/profile-boot.ts
  │  ③ 收集并合并 patch     app-boot/profile-context.ts、vendor/include
  │  ④ 创建根 Context       app-boot/index.ts  boot()
  │  ⑤ Loader 逐条导入插件  vendor/loader
  ▼  ⑥ 按服务依赖激活       vendor/cordis
```

文中 `app-boot` 指 `packages/boot/app-boot/src`。

## 3. pnpm dsh web 解析

根目录 `package.json` 里的 `dsh` 脚本，实际是用 Node 加 `tsx` 直接运行 `apps/cli/src/bin.ts`，所以源码启动时 CLI 不需要先编译。

`args.ts` 做了一个小小的语法糖：第一个参数不是选项、也不是 `plugin` 时，自动补上 `--profile`。

```ts
const expanded = first !== undefined && !first.startsWith('-') && first !== 'plugin'
  ? ['--profile', ...argv]
  : argv
```

所以 `dsh web` 等于 `dsh --profile web`。接着 `bin.ts` 调用 `runProfile()`。

首次使用某个内置 profile 时，会按模板初始化（`packages/util/official-bundles/src/bundles.ts`）：

```ts
web:      { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app'] },
headless: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-headless'] },
```

可以看到：不同的运行形态，只是**同一个底座加上不同的组合包**。

profile 目录默认是 `~/.dsh/profiles/web`，其中 `package.json` 的 `dsh.profile.bundles` 记录清单，`cordis.patch.yml` 记录个人改动。

## 4. patch 加载

组合包通过 `package.json` 声明自己的 patch 文件：

```json
{ "dsh": { "bundle": { "patch": "./cordis.patch.yml" } } }
```

patch 是一个数组，主要做两件事：

```yaml
- insert:                 # 插入新条目
    - id: timer
      name: '@deepseek-ai/cordis-plugin-timer'

- id: agent-default-model # 按 id 覆盖已有条目
  config:
    reasoningEffort: low
```

`readProfilePatches()` 按固定顺序把各层排成一队：

1. 各组合包的 patch（按 `bundles` 列表顺序）
2. profile 的 `cordis.patch.yml`
3. `$DSH_HOME/cordis.patch.yml`
4. 命令行 `--patch` 指定的文件

之后还会按遥测开关追加补丁。profile 的根配置本身只是一个空数组 `[]`，整棵插件树都是一层层“打补丁”打出来的。

合并的核心在 `vendor/include/src/patch.ts` 的 `applyPatches()`：

```ts
if (insert) { data.push(...structuredClone(insert)); return }  // 插到根或指定分组
const target = entries.get(id)          // 按 id 找目标
if (!target) return warn(...)           // 找不到：警告并跳过
for (const [key, value] of Object.entries(overrides))
  target[key] = value                   // 整个键替换
```

记住两条规则：**后面的层覆盖前面的层**；`config` 是**整体替换**，不做深度合并。

## 5. boot() 启动

清单算好后，`app-boot/index.ts` 的 `boot()` 开始工作：

```ts
const ctx = new Context()                 // Cordis 根上下文
await ctx.plugin(Loader)                  // Loader 自己也是插件
await prepare?.(ctx)                      // 注入启动信息、模块解析器
await mountRootInclude(ctx, path, patches) // 挂载整棵插件树
await ctx.get('loader')?.await()          // 等待加载收敛
await auditStartupEntries(ctx, binName)   // 检查谁没起来
```

`vendor/loader/src/config/entry.ts` 负责单个条目，本质只有两步：

```ts
const mod = await this.parent.tree.import(this.options.name)   // 导入模块
this.fiber = this.ctx.registry.plugin(unwrap(mod), this.options.config) // 交给 Cordis
```

## 6. Cordis：谁先启动由依赖决定

清单里有几百行，Loader 并不靠行的先后来保证顺序。每个插件实例对应一个 **Fiber**，初始状态是 `PENDING`。

插件用 `inject` 声明需要哪些服务。每当某个服务出现或消失，Cordis 会通知依赖它的 Fiber 重新检查（`vendor/cordis/src/fiber.ts`）：

```ts
_refresh() {
  let epoch = `${this._revision}`
  for (const name of Object.keys(this.inject)) {
    const impl = this._store[name]
    if (!impl) { epoch = INACTIVE; break }   // 缺一个依赖就不启动
    epoch += ':' + impl.uid                  // 记住用的是哪个实现
  }
  this._setEpoch(epoch)
}
```

`epoch` 可以理解为“依赖指纹”：从缺失变为齐全时执行 `apply`；依赖消失时卸载；依赖换了实现时重新加载。

状态流转如下：

```text
PENDING → LOADING → ACTIVE → UNLOADING → PENDING / 销毁
              └──（apply 抛错）──→ FAILED
```

卸载通过 Cordis 的 Revertible Effect 和 Reactive Coeffect 机制保证依赖解析的正确性

## 7. 通过 patch 改写初始化流程

新建两个文件。`consumer.ts` 需要一个叫 `greeter` 的服务：

```js
export const name = 'consumer'
export const inject = ['greeter']
export function apply(ctx) {
  console.log('[consumer] apply: ' + ctx.greeter.hello())
}
```

`provider.ts` 提供它：

```js
export const name = 'provider'
export function apply(ctx) {
  console.log('[provider] apply')
  ctx.provide('greeter', { hello: () => 'hello from provider' })
}
```

`lab.yml` 中**故意把消费者写在前面**（换成你的绝对路径）：

```yaml
- insert:
    - id: lab-consumer
      name: '/abs/path/consumer.mjs'
    - id: lab-provider
      name: '/abs/path/provider.mjs'
```

运行 `pnpm dsh web --patch /abs/path/lab.yml`，你会看到：

```text
[provider] apply
[consumer] apply: hello from provider
```

再删掉 `lab-provider` 那两行重启。Web 照常启动，但终端提示消费者停在等待状态：

```text
lab-consumer (...): pending (waiting for service: greeter)
```

## 8. 启动之后：热重载

启用了 HMR 的 profile 会监听 patch 文件。文件变化后重新合并，再对插件树做增量更新，受影响的插件按上面的生命周期卸载和加载。

注意一个边界：用 `dsh plugin add/remove` 增减组合包后，需要重启才生效。

## 9. 配置导出

```sh
pnpm dsh web --dump-default-config  # 组合包拼出的清单
pnpm dsh web --dump-config          # 叠加个人改动后的清单
```
