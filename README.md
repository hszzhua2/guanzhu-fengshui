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

## 规划案例与地形

打开[任意一张案例卡片](https://hszzhua2.github.io/guanzhu-fengshui/#cases)，默认进入带三个观察点的实景地图。用「写注」保存个人观察，记录仅存于当前浏览器。卫星影像、街道图和外部文献需要联网。未加载影像的区域在高程覆盖范围内显示本地地形底图。

- [宏村 · 月沼水圳](https://hszzhua2.github.io/guanzhu-fengshui/#view/case5) 的地图可切换「显示剖面线」，核对月沼与南湖的方位。进入「三维地形」后可旋转、变更观察点、调节剖面方向和竖向显示倍率。切回地图重新显示剖面线即可对照。
- [初溪土楼群](https://hszzhua2.github.io/guanzhu-fengshui/#view/case3/terrain) 和 [香港中环](https://hszzhua2.github.io/guanzhu-fengshui/#view/case16/terrain) 适合观察山地。展开「建筑模型」可查各自的教学示意和资料。建筑示意和高程网格分别展示，各有自己的尺度。
- 16 个地区各有一份高程模型。其中泉州迎巷宅墙、北京四合院、墨尔本排屋、赤滩许宅只取片区作参照。另有 4 个假设地块推演，分别借用唐模、北京中轴、荔枝窝、北京旧城作参照，未指定真实住区地址。
- 可在「模型资料」[下载 16 份地形 GLB](规划案例-16份原比例地形GLB.zip)。X 向东、Y 为高程、Z 向南，单位为米。水平边长为近似值。下载保留原始高程比例，模型含顶点色、法线和经纬范围，未附卫星影像或实体底壳。
- 高程采用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 中的 USGS SRTM 与 GMTED2010 数据。[数据来源与精度](研习台/map/DEM.md) 列出范围、采样间距和原始瓦片。建筑、林冠及岸线可能影响读数。区域高程仅供地貌研习，不能替代地块测量。

坐标及讲解在 `研习台/map/sites.js`，使用 WGS84 近似位置。参照区域不能作为原宅地址，连线只用于讲解，不能据此定界、测绘或导航。地名资料链接见各案例。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL），地名检索参考 Mapcarta。卫星及航拍图由 [Esri World Imagery](https://www.arcgis.com/home/item.html?id=2a060171c43e44888911e0d89145fd0c) 在线提供，贡献方随视野显示，仓库不包含影像瓦片。底图按各自条款使用。Leaflet 1.9.4 和 Esri Leaflet 3.0.15 的许可证附在地图目录下。
