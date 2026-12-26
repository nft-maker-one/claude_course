# Cordis 安装与开发环境配置教程

官方仓库：[https://github.com/cordiverse/cordis](https://github.com/cordiverse/cordis)

## 1. Cordis 项目结构

Cordis 使用 Yarn Workspaces 管理 Monorepo，并通过 Yakumo 管理构建和测试任务。

核心目录：

```text
cordis/
├── packages/
│   ├── core/              # Cordis 核心实现
│   ├── loader/            # 动态模块加载相关实现
│   └── ...                # 其他功能包
├── external/              # 外部依赖仓库
├── package.json           # 根项目配置
├── yarn.lock              # 依赖锁定文件
├── .yarnrc.yml            # Yarn 配置
├── yakumo.yml             # Yakumo 插件配置
├── tsconfig.json          # TypeScript 配置
└── vitest.config.ts       # Vitest 测试配置
```

其中：

- **Yarn 4**：负责依赖安装和 Workspace 管理。
- **Yakumo**：负责管理多包项目的构建和测试任务。
- **Vitest**：负责执行测试。
- **TSX**：支持直接运行 TypeScript 代码。

需要注意：Cordis 并不是一个普通的单 Package 项目。运行命令时，需要理解 Workspace 的概念。

## 2. 环境准备

### 2.1 安装 Node.js

建议使用 Node.js 24 LTS。

检查版本：

```bash
node -v
npm -v
```

### 2.2 配置 Corepack 和 Yarn

Cordis 根目录的 `package.json` 指定：

```json
{
  "packageManager": "yarn@4.14.1"
}
```

因此需要使用 Yarn 4.14.1

执行：

```bash
# 启用 Corepack
corepack enable

# 如果全局安装 yarn 版本不是 4.1.4.1激活指定版本的 Yarn
corepack prepare yarn@4.14.1 --activate

# 刷新 Shell 命令缓存
hash -r

# 检查 Yarn 版本
yarn --version
```

预期结果：

```text
4.14.1
```

## 3. 下载 Cordis 源码

```bash
git clone https://github.com/cordiverse/cordis.git

cd cordis
```

## 4. 安装项目依赖
执行：

```bash
yarn install
```

安装完成后，可以检查依赖：

```bash
yarn --version
yarn workspaces list
```

## 5. 构建 Cordis

Cordis 根目录定义的构建命令为：

```bash
yarn build
```