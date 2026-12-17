# 飞鹰越野 · 管理后台

## 项目简介

飞鹰越野管理后台，基于 RuoYi-Vue3 的 Vue 3 管理界面，保留权限路由、系统管理和常用后台组件。配套 feiying-backend 后端服务，与 feiying-app 用户端共同组成三端工程。

业务页面位于 `src/views/feiying/`，接口封装位于 `src/api/feiying/`。活动编排入口在 `activity/`，团期、会员、报名及功能开关入口在 `operations/`。本地联调先按 [后端快速启动](https://github.com/jiangyi3265/feiying-backend#快速启动) 创建独立开发库。

## 技术栈

| 类别 | 实际配置 |
| --- | --- |
| 页面与语言 | Vue 3.5、JavaScript、单文件组件 |
| 构建 | Vite 6.4、npm 与 package-lock.json |
| UI 与样式 | Element Plus 2.13、Sass Embedded |
| 状态与路由 | Pinia 3、Vue Router 4 |
| 请求与图表 | Axios、ECharts 6 |

本仓库沿用 JavaScript，不是 TypeScript 版本。实际版本以 `package.json` 与锁文件为准。

## 关联仓库

| 子项目 | 仓库 | 职责 |
| --- | --- | --- |
| 后端服务 | [feiying-backend](https://github.com/jiangyi3265/feiying-backend) | 接口、认证、权限、数据存储 |
| 管理后台 | [feiying-admin](https://github.com/jiangyi3265/feiying-admin) | Vue 3 管理界面，开发代理连接后端 |
| 用户端 | [feiying-app](https://github.com/jiangyi3265/feiying-app) | uni-app 微信小程序与 H5，已接入真实业务接口 |

## 快速启动

准备 Node.js 和 npm（已使用 Node.js 24 和 npm 11 构建），先启动飞鹰后端（本项目联调默认 `http://127.0.0.1:19083`）。

```sh
git clone https://github.com/jiangyi3265/feiying-admin.git
cd feiying-admin
npm ci
npm run dev -- --port 5173 --host 127.0.0.1
```

访问 `http://127.0.0.1:5173`。命令覆盖项目默认的 8081 端口。开发环境 `/dev-api` 默认代理至 `http://127.0.0.1:19083`；如地址不同，设置 `VITE_BACKEND_TARGET`，无需修改源码。

使用本地开发库的管理账号登录，登录页仅支持记住账号。新库默认关闭部分功能，请在「团期与会员运营 → 功能开放设置」按需开启。活动需要单独发布，草稿不会显示在用户端。

地图配置模板位于 `public/map-config.json`，默认禁用。请将服务端密钥和代理配置保留在部署环境中。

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
