# 飞鹰越野 · 管理后台

## 项目简介

飞鹰越野管理后台，基于 RuoYi-Vue3 的 Vue 3 管理界面，保留权限路由、系统管理和常用后台组件。配套 feiying-backend 后端服务，与 feiying-app 用户端共同组成三端工程；当前侧重后台基础功能与本地界面调整，越野业务管理功能仍待接入。

## 技术栈

| 类别 | 实际配置 |
| --- | --- |
| 页面与语言 | Vue 3.5、JavaScript、单文件组件 |
| 构建 | Vite 6.4、npm 与 package-lock.json |
| UI 与样式 | Element Plus 2.13、Sass Embedded |
| 状态与路由 | Pinia 3、Vue Router 4 |
| 请求与图表 | Axios、ECharts 5 |

本仓库沿用 JavaScript，不是 TypeScript 版本。实际版本以 `package.json` 与锁文件为准。

## 关联仓库

| 子项目 | 仓库 | 职责 |
| --- | --- | --- |
| 后端服务 | [feiying-backend](https://github.com/jiangyi3265/feiying-backend) | 接口、认证、权限、数据存储 |
| 管理后台 | [feiying-admin](https://github.com/jiangyi3265/feiying-admin) | Vue 3 管理界面，开发代理连接后端 |
| 用户端 | [feiying-app](https://github.com/jiangyi3265/feiying-app) | uni-app 微信小程序与 H5，当前为 mock 演示 |

## 快速启动

准备 Node.js 22 与 npm，先按后端仓库说明启动 `http://localhost:8080`。

```sh
git clone https://github.com/jiangyi3265/feiying-admin.git
cd feiying-admin
npm ci
npm run dev -- --port 5173 --host 127.0.0.1
```

访问 `http://127.0.0.1:5173`。命令覆盖项目默认的 80 端口，避免端口冲突。开发环境 `/dev-api` 由 `vite.config.js` 代理至 `http://localhost:8080`；如后端地址不同，请修改该文件中的 `baseUrl`。

登录需要已初始化数据库的本地后端；本项目不绕过验证码、登录或权限校验。越野业务菜单和接口尚不能视为已完成。

当前保留若依登录页的演示账户预填和客户端密码记忆示例（包括上游演示密钥），这些不是生产凭据保护方案；对外部署前应审查并关闭不适用的演示逻辑。

```sh
npm run build:prod
npm run preview -- --host 127.0.0.1 --port 4173
```

产物位于 `dist/`。生产配置使用 `/prod-api`，需部署服务器配置到后端的反向代理；`vite preview` 本身不提供生产 API 代理。

## 目录说明

```text
src/api/          按业务模块组织的请求方法
src/components/   可复用后台组件
src/layout/       布局、导航与标签页
src/router/       基础路由与权限路由
src/store/        Pinia 状态管理
src/views/        页面视图
vite/             构建插件
```

`.env.development`、`.env.production`、`.env.staging` 仅含可公开的标题和请求前缀。本机配置使用被忽略的 `.env.*.local`；任何 `VITE_` 变量都可能进入前端产物，不应放置密钥。依赖目录、构建产物和编辑器配置不会上传。

## 简历描述示例

基于 Vue 3、Element Plus、Pinia 与 Vue Router 整理飞鹰越野管理后台，复用若依权限路由及后台组件，完成本地导航和界面调整；与 Spring Boot 后端分仓维护，配置开发代理与可复现的依赖安装流程。

请根据实际参与情况补充具体业务模块与验证结果，不将框架内置能力描述为个人从零实现。

## 来源与许可

本项目基于 [RuoYi-Vue3](https://gitcode.com/yangzongzhuan/RuoYi-Vue3) 二次整理，保留原有 [MIT LICENSE](LICENSE) 与版权声明。配套后端来源为 RuoYi-Vue。
