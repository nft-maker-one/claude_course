# DeepSeek Harness 下载与初始化指南

## 一、官方下载链接与文档资源

### 1. 桌面端下载（目前官方支持 macOS Apple Silicon 与 Windows 64-bit）

* **DeepSeek 官方下载页：** [下载链接](https://www.deepseek.com/zh/download/)

### 2. 源码与 Releases 下载（Linux / 开发者）

* **官方 GitHub 仓库：** [下载链接](https://github.com/deepseek-ai/deepseek-harness)

### 3. 官方使用文档

* **在线文档站：** [文档链接](https://deepseek-harness.github.io/deepseek-harness/)
* **中文 Web UI 指南：** [文档链接](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/index.zh.md)
* **中文项目 README：** [文档链接](https://github.com/deepseek-ai/deepseek-harness/blob/master/README.zh.md)

---

## 二、源码下载与初始化流程


### 1. 环境准备

* **Node.js：** 仓库要求 `^24.22.3 || >=26.13.1`
* **pnpm：** 建议使用 `corepack enable` 或 `npm install -g pnpm` 安装
* **Git：** 官方 `lefthook` hooks 脚本要求 **Git >= 2.26**（若系统默认 Git 版本较低，如 `2.20.1`，可在下一步使用 `--ignore-scripts` 跳过 hook 安装）

### 2. 克隆源码与安装依赖

```bash
# 1. 克隆官方仓库
git clone https://github.com/deepseek-ai/deepseek-harness.git
cd deepseek-harness

# 2. 安装依赖
# 情况 A：Git >= 2.26（正常安装，含 lefthook hooks）
pnpm install

# 情况 B：Git < 2.26（如系统默认 Git 2.20.1，跳过 postinstall 的 hooks 安装）
pnpm install --ignore-scripts

```

### 3. 构建产物与启动 Web UI

```bash
# 3. 构建项目产物
pnpm run build

# 4. 启动 Web UI（默认监听 http://127.0.0.1:3080）
pnpm dsh web

```

* **SSH 远程启动 / 不自动打开浏览器：**
```bash
pnpm dsh web --no-open

```


* **开发模式（改动源码自动重建前端 bundle）：**
```bash
pnpm run dev:web

```



### 4. 其他可选启动方式（非源码构建）

```bash
# 方式 A：通过 npm 直接临时运行（依赖网络与官方 npm 源）
npx @deepseek-ai/dsh web

# 方式 B：全局安装 CLI 后启动
npm install -g @deepseek-ai/dsh
dsh web

```

---

## 三、Web UI 首次初始化配置

启动后在浏览器打开 `[http://127.0.0.1:3080](http://127.0.0.1:3080)`，按以下三步完成初始化即可开始使用：

1. **配置模型**：进入 `Settings → Models`，填入你的 DeepSeek API Key 并保存（即时生效，无需重启服务；也支持配置其他 OpenAI 兼容端点或本地模型）。
2. **选择工作区（Workspace）**：点击 `Choose workspace`，选择要让 Agent 操作的本地项目目录（未选择工作区时，会话输入框保持禁用）。
3. **发起首次任务**：新建会话并发送指令（例如「总结当前仓库结构」）。涉及写文件或执行敏感命令时，界面会按权限策略弹出审批确认。

---

## 四、常见问题与注意事项

| 问题 / 场景 | 原因说明 | 建议处理方式 |
| --- | --- | --- |
| **`npx @deepseek-ai/dsh web` 报 `ETARGET`** | 本地 `.npmrc` 指向的镜像源（如 `registry.npmmirror.com`）未同步或解析不到对应版本 | 改用源码构建路线，或临时指定官方源：`--registry=[https://registry.npmjs.org](https://registry.npmjs.org)` |
| **`pnpm install` 报 `Git 2.26 or newer is required`** | 根目录 `postinstall` 脚本 `scripts/install-lefthook.mjs` 依赖较新 Git 的 worktree-local hooks 特性 | 使用 `pnpm install --ignore-scripts` 跳过 hook 安装，无需强行升级系统默认 Git（代价是提交代码前需手动跑 lint/测试） |
| **`Unsupported engine` 告警** | 当前 Node.js 版本略低于 `package.json` 声明的 `^24.22.3 || >=26.13.1` | 可使用 `nvm` 升级 Node.js 至 `24.22.3+` 或 `26.13.1+` |
| **版本与安全提示** | DeepSeek Harness 处于快速迭代的预览阶段（如 `0.3.0-rc.x`），可能存在破坏性更新 | 尽量使用官方源码或桌面端，若尝试社区第三方 Linux 打包（如 `.AppImage` / `.deb`），务必核对校验和并在隔离环境运行 |