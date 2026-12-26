# 观筑 · 建筑风水研习台 8.0

[在线应用](https://hszzhua2.github.io/guanzhu-fengshui/) · [操作录屏](https://hszzhua2.github.io/guanzhu-fengshui/demo.mp4)

五篇课程、三维案例、住宅图库与浏览器端户型识别。首页选择「导入图纸 → 识别示例」即可从四居原图开始。确认入口、核实分区与比例后检查动线，可保存 JSON 工程并导出 GLB。图纸在浏览器本地处理。未标定模型仅供示意，传统取法供文化研习。

## 开发与部署

在仓库根目录运行 `python -m http.server 8080` 并访问 http://localhost:8080/ 。网站无需后端。GitHub Pages 使用 site 分支根目录。首页源码位于 index.html 和研习台目录，工作台模块位于 src。运行 `python -X utf8 src/geo-build.py` 可在 build 目录生成独立工作台核心，线上文件另含公共样式与导航。在线版省去历史工作台快照及未获再发布授权的参考底图。42 张专项图仅提供出处。使用实际图纸前请备份本机工程。

## 许可

本项目原创软件代码按 [MIT](LICENSE) 开源。第三方软件、数据、模型权重、图像、文献及其衍生资料各自保留原许可。请勿将整个数据集视为 MIT。

- Three.js 遵循 [MIT](src/LICENSE)，PDF.js 采用 Apache-2.0，版权与许可保留在 src/geo-import.js。
- zc z (2025)，[Mendeley Data V1](https://doi.org/10.17632/c49bkshg2w.1)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本项目进行了筛选、分区提取、三维重建和测试。见[中国住宅说明](中国住宅专项库/4.0-数据说明.md)。
- Kalervo、Ylioinas、Häikiö、Karhu、Kannala (2019)，[CubiCasa5K v1.0](https://doi.org/10.5281/zenodo.2613548)。选编、衍生标注和相关辅助模型遵循 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，仅限非商业使用。见[图库许可](住宅户型图库1000/说明与许可.md)。

## 实景读图

[从宏村开始](https://hszzhua2.github.io/guanzhu-fengshui/#cases/5)。在规划案例中切换街道图和卫星影像。选择编号、浏览原始文献或进入对应三维场景。用「写注」保存个人观察，数据仅存于当前浏览器。底图和外部文献需要联网。

坐标及讲解在 `研习台/map/sites.js`，使用 WGS84 近似位置。参照区域不能作为原宅地址，连线只用于讲解，不能据此定界、测绘或导航。地名资料链接见各案例。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL），地名检索参考 Mapcarta。卫星及航拍图由 [Esri World Imagery](https://www.arcgis.com/home/item.html?id=2a060171c43e44888911e0d89145fd0c) 在线提供，贡献方随视野显示，仓库不包含影像瓦片。底图按各自条款使用。Leaflet 1.9.4 和 Esri Leaflet 3.0.15 的许可证附在地图目录下。
