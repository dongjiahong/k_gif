# K-GIF 回放截图

一个用于 K 线回放的油猴脚本：回放时点击“下一根”自动截取图表区域，按项目保存截图，最后导出成 GIF 动画。

## 功能

- **区域截图**：在页面上框选一块区域，脚本通过屏幕捕获只截取该区域
- **自动录制**：点选页面上的“下一根”按钮后，每次点击自动截图
- **手动截图**：`Alt+S`
- **项目管理**：截图按项目分组，支持新建、重命名、删除和存储占用统计
- **截图管理**：缩略图网格、灯箱预览、多选删除、单张删除
- **导出 GIF**：可调每帧时长、末帧停留和输出缩放，支持进度显示、取消以及生成后预览再下载
- **浮动胶囊**：可上下拖动，收起面板后仍能一键截图
- **明暗主题**：主题与所有设置都会持久化

截图和项目数据保存在浏览器本地 IndexedDB 中，不会上传到任何服务器。

## 安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey
2. 安装脚本：[kgif.user.js](https://raw.githubusercontent.com/dongjiahong/k_gif/main/kgif.user.js)
   - 也可以在浏览器扩展管理页里新建脚本，粘贴 `kgif.user.js` 的内容

脚本匹配 `openmarket.*` 域名。

## 使用

1. 打开回放页面，点击面板右下角的悬浮胶囊展开面板
2. 点击“截图”或“自动录制”，在浏览器弹窗中选择 **“此标签页”** 并授权屏幕共享
3. 在页面上框选要截图的范围，按回车确认
4. 点击“点选”，选中页面上的“下一根”按钮；滚动滚轮可以选父级元素
5. 点击“自动录制”，之后每次点“下一根”都会自动截图
6. 录制结束后点击“导出 GIF”，调整参数并生成

首次使用前需要先配置截图区域和“下一根”按钮，否则开始录制会提示缺少配置。

## 开发

```sh
node build.mjs          # 重建 kgif.user.js，并把 version.txt 的补丁号 +1
node build.mjs --keep   # 只重建，不升版本
```

- `src/main.js`：脚本源码
- `vendor/gifenc.js`：用于 GIF 编码的 [gifenc](https://github.com/mattdesl/gifenc)，构建时内联进产物
- `vendor/gifenc.LICENSE.md`：gifenc 的 MIT 许可证
- `kgif.user.js`：构建生成的单文件油猴脚本，直接安装这个文件
- `version.txt`：当前版本号，构建脚本读取并递增

## 注意事项

- 屏幕共享必须选择“此标签页”。选择整个屏幕或其它窗口会因为画面比例不一致而报错
- 截图区域按视口比例保存，改变窗口大小后区域会等比缩放
- 浏览器结束屏幕共享时，自动录制会同步停止
- GIF 编码在页面主线程分帧执行，帧数很多时需要等待一段时间

## 许可证

脚本本身未声明许可证。内置的 `vendor/gifenc.js` 遵循 MIT 许可证，版权归 Matt DesLauriers 所有，详见 [vendor/gifenc.LICENSE.md](vendor/gifenc.LICENSE.md)。
