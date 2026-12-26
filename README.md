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

## 规划案例与三维实景

[20 个规划案例](https://hszzhua2.github.io/guanzhu-fengshui/#cases) · [逐案校核与资料](研习台/map/FUSION.md) · [校核清单 CSV](研习台/map/校核清单.csv)

20 个区域共 7,528 个建筑面，含香港地政总署 5,849 个面。5,175 个采用官方基顶高差、文献或地图高度资料，49 个按楼层推算，468 个采用遥感模型估高，另有 1,836 个按类型或比例示意。

- [海怡半岛](https://hszzhua2.github.io/guanzhu-fengshui/#view/site)、[彩虹邨](https://hszzhua2.github.io/guanzhu-fengshui/#view/direction)、[沙田第一城](https://hszzhua2.github.io/guanzhu-fengshui/#view/river)、[太古城](https://hszzhua2.github.io/guanzhu-fengshui/#view/bearing) 各自具备真实区位、测绘图档、五个观察点和卫星合成影像。
- [太和殿测绘校核](https://hszzhua2.github.io/guanzhu-fengshui/#view/case13/survey) 可从总图选楼，查看平面与尺度，或定位至同一三维场景。共 100 个观察点。泉州迎巷宅墙、北京四合院、墨尔本排屋、赤滩许宅仅为街区或聚落参照。资料只供研习，缺少逐栋实测的几何和构造仍为示意。
- [20 个三维叠合场景 GLB](观筑-20个三维实景叠合模型.zip) · [20 份原比例地形 GLB](规划案例-20份原比例地形GLB.zip)。单个场景也可在三维页直接导出。

## 地图、建筑及原典来源

- [香港 5 米地形、建筑高程和安徽遥感估算](研习台/map/DTM.md) · © 香港特别行政区政府 地政总署 / DATA.GOV.HK。林安泰古厝周边采用[台湾 20 米 DTM](研习台/map/DEM.md)。其余区域的[地形](研习台/map/DEM.md) 来自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，数据源为 USGS SRTM 和 GMTED2010。约 29–38 米的源像素间距并不代表高程精度。
- 香港以外[建筑轮廓](研习台/map/FOOTPRINTS.md) 存储为两份独立数据库。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 按 ODbL 1.0 许可。[Qian Shi 等，东亚建筑数据，2023](https://doi.org/10.5281/zenodo.8174931) 按 CC BY 4.0 许可。已按案例范围取样、投影、简化并生成体量。
- [历史卫星合成图](研习台/map/imagery/README.md) 采用 EOxCloudless [https://cloudless.eox.at](https://cloudless.eox.at) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2016 & 2017)。按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名，裁切并映射到各自地形上。地图、建筑和地形可能来自不同年份。
- 在线影像通过 Esri Leaflet 显示 [Esri World Imagery](https://www.arcgis.com/home/item.html?id=2a060171c43e44888911e0d89145fd0c)，图上显示贡献方，仓库和导出包不含该服务的瓦片。街道图 © OpenStreetMap contributors。外部图层及文献需联网并受各自使用条款约束。Leaflet 1.9.4 与 Esri Leaflet 3.0.15 许可证见地图目录。原地名资料参考 Mapcarta 等，各例链接见实景地图。
- [五要素教学文本](研习台/map/fusion-notes.js) 引用[《重刊人子须知》卷一](https://www.shidianguji.com/book/NA06404/chapter/1m44wp9s7s8c3)、[〈砂法总论〉](https://www.shidianguji.com/book/NA06404/chapter/1m44wqyy0uoll)、[〈论明堂〉](https://www.shidianguji.com/zh/book/NA06404/chapter/1m44wrx9xz022)及[《葬书》四库全书本](https://zh.wikisource.org/zh-hant/葬書_%28四庫全書本%29)。现代建筑的观察任务属于作者解读。
