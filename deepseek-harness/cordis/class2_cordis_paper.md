
# 一种基于时空组合性的编程范式


# 1. 引言：为什么是 Cordis？

## 1.1 一个鲜为人知的底层框架

最近，Agent 圈最爆款的项目莫过于 DeepSeek Harness 了，迄今在 GitHub 已经斩获了超过 30 万 Star。
![alt text](image.png)
但与它形成鲜明对比的是，它背后的底层框架 Cordis，却鲜为人知，Star 数量只有刚刚 1 万左右。
![alt text](image-1.png)
这就很有意思了：为什么 deepseek 会选择 Cordis，Cordis 又有哪些与众不同之处呢？

要理解这一点，我们先来看一个软件开发中非常常见、但又很棘手的问题。

## 1.2 动态组件带来的问题

假设我们正在开发一个 Agent 系统，里面有模型服务、搜索服务、工具调用服务以及上下文管理服务。

这些组件之间存在各种依赖关系，而且系统运行过程中，我们可能随时需要安装新组件、卸载旧组件，或者替换某个服务。

问题来了：

当一个组件被卸载时，它之前注册的事件监听器、定时任务和其他资源应该如何清理？

如果一个组件依赖的服务被替换了，系统又如何发现这个变化，并通知所有依赖它的组件？

更麻烦的是，组件之间可能存在多层依赖。一个组件的变化，可能进一步影响其他组件。

这意味着，我们需要的不仅仅是一个组件注册机制，而是一套能够动态管理组件生命周期和依赖关系的运行时系统。

```text
        AI Agent
            |
+----------+----------+
|          |          |
Web2Search Web3Search Analysis
|          |          |
Browser     Web3 hook  LLM
```

## 1.3 传统解决方案

传统框架，例如 React 和 Vue，主要通过重新执行组件逻辑、更新依赖关系，以及增量更新界面来响应变化。

在开发环境中，Vue 配合 Vite 可以通过 HMR 实现热更新：修改代码后，开发服务器重新编译受影响的模块，再将更新推送到浏览器。

这个过程需要对代码进行重新编译，并且：
**代码更新，不等于组件运行时产生的所有影响都能够被正确撤销。**

例如，一个组件初始化时注册了事件监听器、启动了定时任务，甚至修改了其他服务的状态。

即使代码被重新加载，之前产生的副作用也不一定会自动消失。

与此同时，组件之间的依赖关系也需要额外管理：谁依赖了被卸载的服务？应该通知谁？应该按照什么顺序卸载？服务被替换后，哪些组件需要重新加载？

这些问题并不能单纯依靠重新编译代码解决。

[![react 热加载演示](./react_hotload.png)](./react_hotload.mp4)

## 1.4 Cordis 的解决思路

Cordis 提供了另一种思路：**不只是重新执行代码，而是追踪组件运行过程中产生的影响，以及组件之间的依赖关系。**

它主要通过两个机制实现：

- **Revertible Effects**：追踪组件执行过程中产生的副作用，并记录对应的逆操作，让组件卸载时能够清理之前的影响。
- **Reactive Coeffects**：追踪组件之间的依赖关系，当服务发生注册、移除或替换时，自动通知受到影响的组件。

最终，Cordis 将这两套机制整合进统一的 Context Paradigm（上下文范式）中。

这也是 Cordis 最值得研究的地方：它试图让组件能够在运行时动态组合，同时保证组件的加载、卸载和依赖变化都能够得到正确管理。

接下来，我们就从这两个核心机制开始，看看 Cordis 究竟是如何实现的。


---

## 二、Cordis 是什么？

Cordis 是一个用于动态组件组合的 Meta-Framework。

2026 年的论文《A Programming Paradigm for Spatiotemporal Composability》对 Cordis 的核心设计进行了形式化研究，提出了一种称为 Context Paradigm 的编程范式。

论文作者为 Yifan Shi、Wei Zhang 和 Tianyi Cui，分别来自北京大学和 DeepSeek-AI。

论文的核心目标是解决动态组件系统中的两个问题：

1. Temporal Composability：时间维度上的可组合性。
2. Spatial Composability：空间维度上的可组合性。

这两个概念是理解 Cordis 的关键。

### 2.1 Temporal Composability：时间维度的可组合性

时间维度关注的是：

**一个组件进入系统、执行操作，然后退出系统时，能否完整恢复它之前修改过的环境？**

例如：

```text
插件加载
   |
   v
注册事件监听器
   |
   v
创建定时任务
   |
   v
注册命令
   |
   v
插件正常运行
   |
   v
插件卸载
   |
   v
撤销命令
   |
   v
撤销定时任务
   |
   v
撤销事件监听器
```

插件退出之后，它曾经对系统产生的影响应该被完整清理。

这就是时间维度上的可组合性。

### 2.2 Spatial Composability：空间维度的可组合性

空间维度关注的是：

**多个组件之间存在依赖关系时，如何在依赖动态变化的情况下，保证它们的生命周期仍然正确？**

例如：

```text
       DatabaseProvider
               |
               v
          TradingPlugin
               |
               v
           RiskPlugin
```

当 DatabaseProvider 加载时，TradingPlugin 可以被激活。

当 TradingPlugin 提供服务时，RiskPlugin 才可以正常工作。

如果 DatabaseProvider 被卸载，整个依赖链就必须进行相应调整。

这就是空间维度上的可组合性。

### 2.3 两个维度如何统一？

Cordis 通过两套机制分别解决这两个问题：

| 维度 | 核心机制 | 解决的问题 |
|---|---|---|
| Temporal | Revertible Effects | 如何撤销组件产生的副作用 |
| Spatial | Reactive Coeffects | 如何响应组件之间的依赖变化 |

然后，Cordis 将这两套机制统一到一个 Context 中。

最终形成：

```text
             Dynamic Composition
                      |
             +--------+--------+
             |                 |
             v                 v
      Temporal              Spatial
             |                 |
             v                 v
    Revertible Effects   Reactive Coeffects
             |                 |
             +--------+--------+
                      |
                      v
                Unified Context
                      |
                      v
                Cordis Runtime
```

这就是 Cordis 的核心设计思路。

---

## 三、核心概念：Effect 和 Coeffect

在介绍 Cordis 的具体实现之前，需要先理解两个来自编程语言理论的概念：Effect 和 Coeffect。

它们分别描述程序与运行环境之间的两个方向。

### 3.1 Effect：程序对外部环境产生的影响

一个普通函数通常可以理解为：

```typescript
function add(a, b) {
    return a + b
}
```

它接收输入，计算结果，然后返回结果。

但实际软件中，函数经常需要与外部环境交互。

例如：

```typescript
function initializePlugin() {
    registerCommand()
    registerEventListener()
    createTimer()
    connectDatabase()
}
```

这些操作不仅仅是计算结果，还改变了系统环境。

例如：

- 向命令注册表添加一个命令。
- 向事件总线注册监听器。
- 创建一个后台定时任务。
- 建立数据库连接。

这些对外部环境产生的影响，就是 Effect。

传统的 Effect System 主要用于描述和分析程序的副作用。

而 Cordis 进一步将这个概念扩展为运行时机制：不仅要知道组件产生了什么副作用，还要能够在组件退出时撤销这些副作用。

### 3.2 Coeffect：程序对外部环境的需求

如果说 Effect 描述的是：

> 我对外部环境做了什么？

那么 Coeffect 描述的就是：

> 我需要外部环境提供什么？

例如：

```typescript
class TradingPlugin {
    constructor(database, web3, riskEngine) {
        this.database = database
        this.web3 = web3
        this.riskEngine = riskEngine
    }
}
```

这个组件需要三个外部服务：

```text
TradingPlugin
    |
    +---- Database
    |
    +---- Web3
    |
    +---- RiskEngine
```

这些依赖就是 Coeffects 所描述的环境需求。

传统依赖注入容器通常在对象初始化时解析依赖。

但是，动态组件系统中的依赖并不是永久不变的。

例如：

- Database 服务可能被卸载。
- Web3 服务可能被替换。
- RiskEngine 可能暂时不可用。
- 新版本服务可能在运行过程中重新注册。

因此，系统不仅需要解析依赖，还需要在依赖发生变化时，自动调整依赖消费者的生命周期。

这就是 Reactive Coeffects 的设计目标。

### 3.3 Effect 与 Coeffect 的关系

可以用下面的例子理解：

```typescript
const tradingPlugin = {
    inject: ['database', 'web3'],

    apply(ctx) {
        ctx.command('trade', async () => {
            const db = ctx.database
            const web3 = ctx.web3

            // 执行交易逻辑
        })
    }
}
```

这里：

- `inject` 声明的是组件需要什么，也就是 Coeffect。
- `apply` 执行过程中注册命令、监听事件等操作，产生的是 Effect。

一个描述组件对环境的需求，另一个描述组件对环境产生的影响。

Cordis 将两者统一管理，使组件能够在动态环境中正确加载和卸载。

---

## 四、Revertible Effects：如何自动撤销组件产生的副作用？

这是 Cordis 最重要的核心机制之一。

### 4.1 传统资源管理方式的问题

考虑下面的代码：

```typescript
function apply(ctx) {
    const timer = setInterval(updatePrice, 1000)

    ctx.on('message', handleMessage)

    ctx.command('hello', handleHello)

    return () => {
        clearInterval(timer)
        ctx.off('message', handleMessage)
        ctx.removeCommand('hello')
    }
}
```

我们为插件编写了一个清理函数。

但这里有一个问题：

如果插件在执行到第二个操作时发生异常，后续的初始化流程就无法完成。

例如：

```typescript
function apply(ctx) {
    registerCommand()

    createTimer()

    connectDatabase() // 发生异常

    registerListener()
}
```

这时命令和定时器已经创建，但插件没有完整初始化成功。

如果没有额外的异常恢复机制，它们就可能残留在系统中。

更重要的是，插件作者需要手动管理所有资源。

当资源数量增加时，这种方式很难保证正确性。

### 4.2 核心思想：每次 Effect 都携带对应的逆操作

Cordis 使用 Revertible Effects 解决这个问题。

它的基本模型是：

$$
E(\Gamma)=(\Gamma',g)
$$

其中：

- $ \Gamma $ ：执行操作之前的上下文。
- $ \Gamma' $ ：执行操作之后的上下文。
- $ g $ ：用于撤销本次操作的逆函数。

满足：

$$
g(\Gamma')=\Gamma
$$

举个简单例子：

```typescript
function registerCommand(ctx, name, handler) {
    ctx.commands.set(name, handler)

    return () => {
        ctx.commands.delete(name)
    }
}
```

执行注册操作时，除了修改 Context，还会返回一个对应的撤销函数。

整个过程可以理解为：

```text
          Effect
             |
             v
      修改 Context
             |
             v
       创建 Undo
             |
             v
       保存 Undo
             |
             v
       插件卸载
             |
             v
        执行 Undo
             |
             v
        恢复环境
```

这里最重要的细节是：

**逆操作应该在正向操作执行时，根据实际状态生成，而不是在卸载时临时猜测应该如何恢复。**

例如：

```typescript
function setConfig(ctx, key, value) {
    const oldValue = ctx.config.get(key)

    ctx.config.set(key, value)

    return () => {
        ctx.config.set(key, oldValue)
    }
}
```

假设原来的 timeout 是 3000，现在被修改成 5000。

卸载时应该恢复 3000，而不是直接删除配置。

因此，逆操作必须知道执行前的状态。

### 4.3 为什么需要 LIFO？

假设一个插件执行了三个操作：

```text
E1：创建数据库连接池

E2：创建数据库连接

E3：创建依赖数据库连接的后台任务
```

它们的依赖关系是：

```text
数据库连接池
      |
      v
数据库连接
      |
      v
后台任务
```

如果按照原来的顺序撤销：

```text
撤销连接池
      |
      v
撤销数据库连接
      |
      v
撤销后台任务
```

![FIFO](./down_remove.gif)

就可能出现问题。

因为后台任务仍然依赖数据库连接，而数据库连接所依赖的连接池已经被关闭。

因此，正确的撤销顺序应该是：

```text
撤销后台任务
      |
      v
撤销数据库连接
      |
      v
撤销连接池
```

也就是：

$$
E_1\rightarrow E_2\rightarrow E_3
$$

对应：

$$
E_3^{-1}\rightarrow E_2^{-1}\rightarrow E_1^{-1}
$$

这就是 LIFO，也就是后进先出。

Cordis 会按照这个原则组合组件所产生的逆操作。

![LIFO](./top_remove.gif)

### 4.4 Effect Iterator：为什么还需要迭代器？

仅仅使用 Undo Stack 还不够。

考虑下面的异步插件：

```typescript
async function apply(ctx) {
    registerCommand()

    await connectDatabase()

    registerEventListener()

    await initializeModel()

    registerTask()
}
```

插件的加载过程可能持续一段时间。

在等待数据库连接或者模型初始化时，系统可能发现组件的依赖已经发生变化。

例如：

```text
开始加载插件
     |
     v
注册命令
     |
     v
等待数据库连接
     |
     v
数据库依赖消失
```

此时，系统不能继续无条件执行后面的初始化操作。

它需要在执行过程中的适当边界检查组件当前是否仍然需要加载。

论文通过 Effect Iterator 描述这种能力。

可以将执行过程理解为：

```text
执行 Effect 1
     |
     v
检查继续执行的条件
     |
     +------ 条件不满足
     |          |
     |          v
     |       停止迭代
     |          |
     |          v
     |       撤销已执行操作
     |
     +------ 条件满足
                |
                v
           执行 Effect 2
                |
                v
           再次检查
                |
                v
           执行 Effect 3
```

论文将每次迭代产生的逆操作组合起来，使得已经执行的部分能够被恢复。

在 Cordis 的实现中，`ctx.effect()` 是这一机制的重要入口。

它通过底层的 `execute` 处理 Effect Iterator，并且：

1. 记录迭代过程中产生的逆操作。
2. 在执行每一步之前检查继续条件。
3. 提供 dispose 操作。
4. 确保同一份逆操作不会被重复执行。
5. 将子 Context 的撤销能力组合到父 Context。

因此，Cordis 不仅可以清理已经完整加载的插件，还可以处理尚未完成的加载过程。

### 4.5 一个重要边界：并不是所有操作都能够撤销

这里需要特别注意。

假设插件执行：

```typescript
await paymentGateway.charge(100)
```

支付平台已经扣款。

Cordis 不可能仅仅通过执行一个本地 Undo 函数，就让外部支付平台回到过去的状态。

论文对此引入了 System Boundary 的概念。

只有当系统能够独占控制某个状态，并且能够恢复修改之前的状态时，才可以将它视为可逆的上下文操作。

对于跨越系统边界的外部操作，需要额外设计两种机制：

**第一种：Withholding（延迟提交）**

先在系统内部准备操作，等状态确定之后再真正向外部提交。

**第二种：Compensation（业务补偿）**

当操作已经无法直接撤销时，通过新的业务操作恢复到应用定义的等价状态。

例如，扣款之后发生错误，可以执行退款。

但退款并不意味着原来的扣款从未发生。

因此，Revertible Effects 不等于数据库事务，也不等于分布式事务。

---

## 五、Reactive Coeffects：如何自动管理组件之间的依赖？

如果 Revertible Effects 解决的是组件退出时的清理问题，那么 Reactive Coeffects 解决的就是组件之间的依赖变化问题。

### 5.1 从传统依赖注入说起

假设有三个组件：

```text
DatabaseProvider
       |
       v
TradingPlugin
       |
       v
RiskPlugin
```

TradingPlugin 需要 DatabaseProvider 提供数据库服务。

RiskPlugin 需要 TradingPlugin 提供交易分析能力。

传统依赖注入通常在组件初始化时解析这些关系。

但在动态系统中，服务提供者可能随时出现或者消失。

例如：

```text
初始状态：

DatabaseProvider：不存在

TradingPlugin：无法启动
```

当 DatabaseProvider 加载：

```text
DatabaseProvider：ACTIVE

TradingPlugin：可以启动
```

当 DatabaseProvider 被卸载：

```text
DatabaseProvider：UNLOADING

TradingPlugin：必须退出
```

如果没有动态依赖管理机制，TradingPlugin 就必须自己监听 DatabaseProvider 的状态变化。

而当系统拥有数百个插件时，这种方式会造成监听成本以 $ O(N^2) $ 的速度增长，难以维护。

### 5.2 inject：组件如何声明自己的依赖？

Cordis 使用依赖规格（Coeffect Specification）描述组件需要什么。

例如：

```typescript
const tradingPlugin = {
    inject: ['database', 'web3'],

    apply(ctx) {
        const db = ctx.database
        const web3 = ctx.web3

        // TradingPlugin 的业务逻辑
    }
}
```

这里的：

```typescript
inject: ['database', 'web3']
```

表示组件必须能够解析到这两个依赖，才能满足激活条件。

假设系统当前提供的服务集合是：

$$
Available(\Gamma)
$$

组件声明的依赖集合是：

$$
D=\{database,web3\}
$$

那么组件可以被激活的基本条件是：

$$
D\subseteq Available(\Gamma)
$$

也就是说，只有所有声明的依赖都满足，组件才具备正常运行的条件。

### 5.3 ctx.set 和 ctx.get：服务如何注册与读取？

Cordis 使用 Context 提供服务注册与读取能力。

概念上：

```typescript
ctx.set('database', databaseService)

const database = ctx.get('database')
```

其中：

- `ctx.set()`：向上下文提供一个服务。
- `ctx.get()`：从上下文中解析服务。

值得注意的是，`ctx.set()` 不只是简单地向 Map 写入一个值。

论文中，服务绑定本身被实现为一种可追踪的 Effect。

这意味着：

```text
注册 Database
      |
      v
ctx.set()
      |
      v
写入服务绑定
      |
      v
通知依赖消费者
      |
      v
消费者重新计算激活条件
```

当服务提供者退出时，撤销绑定同样会触发依赖通知。

这使服务的出现和消失都能够驱动组件生命周期。

### 5.4 Reactive Notification：系统如何知道谁受到影响？

假设当前有三个组件：

```text
Plugin A injects: database

Plugin B injects: web3

Plugin C injects: database, web3
```

现在 Database 服务发生变化。

系统不需要让所有组件都重新加载。

它只需要找出依赖 database 的组件。

可以将论文中的通知算法简化为：

```typescript
function notify(ctx, changedKeys) {
    const affected = []

    for (const fiber of allFibers) {
        for (const key of changedKeys) {
            if (
                fiber.inject.has(key) &&
                fiberUsesSameRealm(fiber, ctx, key)
            ) {
                refresh(fiber)

                affected.push(fiber)

                break
            }
        }
    }

    return affected
}
```

这里的核心步骤是：

1. 确定发生变化的服务 Key。
2. 检查 Fiber 是否声明了对应依赖。
3. 检查双方是否处于相同的依赖解析作用域。
4. 对受到影响的 Fiber 执行 `refresh()`。
5. 重新计算该组件的目标生命周期状态。

因此：

```text
Database 发生变化
        |
        v
   notify(database)
        |
        +----------+
        |          |
        v          v
      Plugin A   Plugin C
        |          |
        v          v
      refresh    refresh

Plugin B 不受影响
```

这就是 Reactive Coeffects 的核心思想。

依赖变化不再需要每个插件自己处理，而是由运行时统一协调。

### 5.5 为什么需要 Isolation Realm？

假设系统支持多个租户( ** 需要注意的是，这里的多个租户对应同一个会话下的不同 agent，不同会话通过 context 实现隔离 ** )：

```text
Tenant A
    |
    +---- Database A

Tenant B
    |
    +---- Database B
```

两个租户都使用相同的服务名称：

```typescript
database
```

但它们显然不能访问同一个数据库实例。

如果系统仅仅通过 Key 查找服务，就无法解决这个问题。

Cordis 引入 Realm 来实现服务隔离。

其底层可以理解为两层映射：

$$
Key\rightarrow Realm\rightarrow Value
$$

例如：

```text
                 database
                     |
                     v
                Realm Mapping
                     |
             +-------+-------+
             |               |
             v               v
         Realm A          Realm B
             |               |
             v               v
         Database A      Database B
```

在 Cordis 的实现中：

- `@@store` 保存服务值。
- `@@isolate` 保存 Key 到 Realm 的映射。
- `@@intercept` 保存访问服务时使用的拦截元数据。

`ctx.get(key)` 首先通过 `@@isolate` 找到 Realm，再从 `@@store` 中解析服务。

因此，相同 Key 在不同 Realm 中可以解析到不同服务。

### 5.6 最关键的生命周期顺序：消费者必须先退出

现在来看一个非常重要的场景。

假设：

```text
DatabaseProvider
       |
       v
TradingPlugin
       |
       v
RiskPlugin
```

DatabaseProvider 准备卸载。

一个直觉上的错误实现是：

```text
1. 删除 Database
2. 通知 TradingPlugin
3. TradingPlugin 执行清理
```

但是，TradingPlugin 的清理过程可能还需要使用 Database。

如果数据库连接已经被删除，它就无法完成正常清理。

Cordis 的做法是先让提供者停止提供服务，再通知依赖它的组件退出，但暂时保留已经安装的绑定和资源，直到消费者完成清理。

具体过程如下：

```text
DatabaseProvider 进入 UNLOADING
              |
              v
      不再被视为 ACTIVE Provider
              |
              v
      通知 TradingPlugin
              |
              v
      TradingPlugin 开始卸载
              |
              v
      通知 RiskPlugin
              |
              v
      RiskPlugin 完成卸载
              |
              v
      TradingPlugin 完成卸载
              |
              v
      DatabaseProvider 等待消费者完成
              |
              v
      执行自身的逆操作
              |
              v
      Database 资源最终释放
```

这里有一个非常关键的区别：

**服务提供者进入 UNLOADING，并不意味着它的资源已经立即被销毁。**

它只是先停止被视为一个可用的服务提供者。

消费者随后进入自己的卸载流程，并且可以在清理过程中继续使用已经提交的依赖视图。

只有消费者完成退出，提供者才真正执行自己的逆操作。

论文中的 Algorithm 5 通过 `notify()`、`await()` 和 `dispose()` 实现了这一顺序。

这使得依赖关系不仅决定组件能否启动，也决定组件应该按照什么顺序退出。

---

## 六、Fiber：Cordis 如何管理每个组件的生命周期？

现在我们已经理解了两个核心机制：

- Revertible Effects：负责记录组件产生的副作用。
- Reactive Coeffects：负责管理组件依赖。

但还有一个问题：

这些操作是如何发起和进行调度的呢？

答案是 Fiber。

### 6.1 Fiber 是什么？

在 Cordis 中，每个组件实例化之后都会对应一个 Fiber。

Fiber 可以理解为一个具有独立生命周期的对象。

它不是操作系统线程，也不是 Go 的 Goroutine。

它负责保存当前组件运行所需要的状态、依赖关系以及资源撤销信息。

论文中的 Fiber 包含多个重要字段：

| 字段 | 含义 |
|---|---|
| `uid` | Fiber 的唯一标识 |
| `parent` | 父级 Context |
| `ctx` | 当前 Fiber 对应的 Context |
| `inject` | 组件声明的依赖 |
| `apply` | 组件实际执行的 Effect 函数 |
| `state` | 当前生命周期状态 |
| `dispose` | 累积的逆操作 |
| `target` | 根据当前依赖计算的目标状态 |
| `committed` | 当前已经提交的依赖视图 |
| `inertia` | 当前正在执行的异步生命周期转换 |

这些字段共同构成了 Cordis 的运行时管理单元。

### 6.2 Fiber 的实例化过程

论文中的 Algorithm 4 描述了组件实例化的核心过程。

简化后：

```typescript
function use(ctx, component, config) {
    const fiber = new Fiber({
        parent: ctx,
        inject: component.inject
    })

    fiber.ctx = createChildContext(ctx, fiber)

    fiber.apply = () => {
        return component.apply(fiber.ctx, config)
    }

    ctx.effect(() => {
        refresh(fiber)

        return () => {
            fiber.target = null

            unload(fiber)
        }
    })

    return fiber
}
```

首先，系统根据组件定义创建 Fiber。

其次，为 Fiber 创建一个子 Context。

然后，将组件的执行逻辑和配置绑定到 Fiber。

最后，在父 Context 中注册一个可撤销的 Effect。

当父组件卸载时，这个 Effect 对应的逆操作就会触发子组件卸载。

因此，父子组件之间的生命周期关系也被纳入统一的资源管理体系。

### 6.3 Fiber 的生命周期

Cordis 的生命周期主要包含以下状态：

- PENDING：组件未激活。
- LOADING：组件正在加载。
- ACTIVE：组件正常工作。
- UNLOADING：组件正在卸载。

整体过程：

```text
          INACTIVE
               |
               | 依赖满足
               v
            LOADING
               |
               | Effect 执行完成
               v
             ACTIVE
               |
               | 依赖不再满足
               v
           UNLOADING
               |
               | 执行完所有逆操作
               v
           PENDING
```

如果组件依赖重新满足，它还可以再次进入 LOADING。

因此，Fiber 并不是简单地记录插件是否存在，而是管理组件从创建到退出的完整生命周期。

### 6.4 Inertial Lifecycle：为什么生命周期转换需要惯性？

这是 Cordis 一个非常值得理解的设计。

假设某个插件正在加载：

```text
PENDING
    |
    v
LOADING
```

在加载过程中，依赖突然消失。

系统应该立即中断当前执行吗？

如果直接强制改变状态，可能发生：

- 部分 Effect 已经执行。
- 另一部分 Effect 尚未执行。
- 已执行的操作没有得到完整撤销。
- 新的生命周期操作与旧操作相互交错。

这样很容易造成运行时状态混乱。

Cordis 采用了一种称为 Inertial Lifecycle 的机制。

其核心原则是：

**一次生命周期转换开始后，先完成当前转换，再根据最新的目标状态决定下一步。**

例如：

```text
开始加载
    |
    v
执行 Effect 1
    |
    v
执行 Effect 2
    |
    | 依赖发生变化
    v
更新 target
    |
    v
当前加载流程到达检查边界
    |
    v
发现最新 target 已不满足
    |
    v
进入 UNLOADING
    |
    v
撤销已经执行的 Effect
    |
    v
回到 INACTIVE
```

如果组件正在卸载时，依赖又重新出现：

```text
UNLOADING
    |
    | 依赖重新出现
    v
更新 target
    |
    v
完成当前卸载
    |
    v
检查最新 target
    |
    v
重新进入 LOADING
```

这里的 Inertial 并不意味着忽略依赖变化。

它只是将最新的目标状态记录下来，让当前生命周期转换先按照正确顺序完成。

论文 Algorithm 5 中的 `fiber.inertia` 就是管理这一过程的关键。

### 6.5 target 和 committed 为什么重要？

这两个字段容易混淆。

`target` 表示根据当前系统状态，组件应该依赖哪些服务。

`committed` 表示当前组件已经正式采用的依赖视图。

例如：

```text
当前状态：

DatabaseProvider A：ACTIVE

TradingPlugin：ACTIVE

committed:
    database -> Provider A
```

现在系统准备将 DatabaseProvider A 替换成 B。

新的目标状态可能变成：

```text
target:
    database -> Provider B
```

但 TradingPlugin 当前仍然运行在旧的 committed 视图上。

因此，系统不能简单地立即把所有读取都切换到 Provider B。

它需要先完成当前生命周期转换，再重新加载组件并提交新的依赖视图。

这里还有一个重要细节：

Cordis 不仅比较服务的值，还比较提供服务的 Fiber 身份。

即使 Provider A 和 Provider B 提供的服务值完全相同，它们也属于不同的提供者。

因此，提供者替换仍然能够被检测到。

---

## 七、Context Paradigm：为什么所有操作都需要经过统一上下文？

前面介绍了 Effect、Coeffect 和 Fiber。

现在可以进一步理解 Cordis 最重要的抽象：Context Paradigm。

### 7.1 Context 不只是一个存储服务的对象

普通开发者可能会认为 Context 就是一个 Map：

```typescript
const ctx = {
    database: db,
    web3: web3,
    logger: logger
}
```

这种理解并不完整。

在 Cordis 中，Context 同时承担三个职责：

1. 提供外部服务的访问入口。
2. 管理组件执行过程中的 Effect。
3. 管理组件的 Coeffect 依赖解析。

换句话说：

Context 是组件与运行时环境之间的统一接口。

### 7.2 为什么不能让组件直接修改全局环境？

假设两个插件都直接操作全局注册表：

```typescript
globalRegistry.set('handler', handlerA)

globalRegistry.set('handler', handlerB)
```

现在 A 卸载。

如果 A 直接执行：

```typescript
globalRegistry.delete('handler')
```

就可能把 B 注册的处理器一起删除。

这说明，不同组件对共享环境的修改必须受到协调。

Cordis 的设计是让需要被管理的操作经过 Context。

这样，系统才能知道：

- 哪个组件执行了操作。
- 操作修改了什么。
- 逆操作应该由谁执行。
- 哪些依赖因为这次修改而发生变化。

当然，这种管理只覆盖经过 Context 中介的操作，并不意味着 JavaScript 中所有全局操作都会自动被追踪。

### 7.3 Context 的层级关系

每个 Fiber 都有自己的 Context。

这些 Context 通过父子关系组成一个上下文层级：

```text
                  Root Context
                       |
              +--------+--------+
              |                 |
              v                 v
         DatabasePlugin     Web3Plugin
              |
              v
         TradingPlugin
              |
              v
          RiskPlugin
```

这种层级关系有两个作用：

第一，子组件可以访问其作用域中允许使用的服务。

第二，子组件的 Effect 可以被组合到父组件的生命周期中。

例如：

TradingPlugin 创建 RiskPlugin。

当 TradingPlugin 被卸载时，RiskPlugin 也应该随之退出。

Cordis 通过父 Context 中的可撤销实例化操作，将这种父子生命周期关系纳入统一管理。

### 7.4 Observational Equivalence：组件如何做到互不干扰？

这是论文从工程设计上升到形式化理论的关键部分。

假设：

```text
Plugin A 修改自己的上下文

Plugin B 修改自己的上下文
```

两个组件的内部状态可能不同。

但如果它们彼此无法观察到对方的修改，那么对于各自的外部行为而言，可以认为这两种状态是等价的。

论文使用 Observational Equivalence（观察等价）描述这种关系。

可以写成：

$$
\Gamma_1\approx\Gamma_2
$$

它表达的是：

两个上下文不一定拥有完全相同的内部表示，但在论文定义的观察范围内，它们表现一致。

这让系统不必要求所有组件的内部操作都按照一个全局顺序执行。

如果两个组件的 Effect 满足独立性条件，那么它们的操作可以交换顺序，而不会破坏彼此的行为。

例如：

```text
执行顺序 A：

Plugin A 注册自己的命令
Plugin B 注册自己的事件
```

与：

```text
执行顺序 B：

Plugin B 注册自己的事件
Plugin A 注册自己的命令
```

如果两者确实满足论文要求的独立性，那么最终上下文在观察意义上应该一致。

但是，不能认为所有插件操作天然独立。

如果两个插件修改了同一个共享 Key，或者一个组件的操作影响了另一个组件的依赖解析，那么必须额外满足 Effect Independence 和 Coeffect Commutativity 等条件。

---

## 八、总结：Cordis 真正改变了什么？

回顾整个技术架构，可以发现 Cordis 并不是简单地给传统插件系统增加几个 API。

它尝试重新定义动态组件系统的基本组织方式。

传统插件系统的核心流程通常是：

```text
加载插件
   |
   v
插件运行
   |
   v
开发者管理资源
   |
   v
开发者处理依赖
   |
   v
插件卸载或重启
```

而 Cordis 将这一过程统一到了运行时上下文管理中：

```text
                 Component
                     |
                     v
                   Fiber
                     |
           +---------+---------+
           |                   |
           v                   v
   Revertible Effects   Reactive Coeffects
           |                   |
           v                   v
      Effect Tracking    Dependency Resolution
           |                   |
           v                   v
      Resource Cleanup   Lifecycle Coordination
           |                   |
           +---------+---------+
                     |
                     v
                Unified Context
                     |
                     v
             Dynamic Composition
                     |
          +----------+----------+
          |                     |
          v                     v
     Component Loader          HMR
          |                     |
          v                     v
 Configuration Reconciliation  Module Reload
```

整个设计可以归纳为四个关键思想。

**第一，Effect 必须能够被追踪和撤销。**

组件不仅需要知道自己执行了什么操作，还必须能够在退出时撤销这些操作。

**第二，依赖必须能够动态响应。**

组件不应该只在启动时解析依赖，还应该在服务出现、消失和替换时自动调整生命周期。

**第三，所有组件操作都应该通过统一的 Context 进行协调。**

只有这样，运行时才能追踪资源修改、管理依赖解析，并建立组件之间的独立性。

**第四，动态组合必须具有系统级的正确性保证。**

组件独立性、生命周期顺序以及最终状态的一致性，不应该仅仅依赖开发者约定，而应该能够通过形式化条件进行推导。

Cordis 最重要的价值，不是让一个插件可以被动态加载，而是让插件能够被安全地组合、拆解和重新组合。

它将动态软件系统中原本分散的资源管理、依赖管理和生命周期管理统一成了一套运行时编程模型。

---

## 参考资料

1. Shi, Y., Zhang, W., & Cui, T. (2026). *A Programming Paradigm for Spatiotemporal Composability*. arXiv:2608.25512. https://arxiv.org/abs/2608.25512

2. [Cordis Core – npm](https://www.npmjs.com/package/@cordisjs/core)

3. [Cordis GitHub Repository](https://github.com/cordiverse/cordis)

4. [Koishi 官方网站](https://koishi.chat/)

5. [Koishi GitHub Repository](https://github.com/koishijs/koishi)