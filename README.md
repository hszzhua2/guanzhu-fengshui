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

[从宏村月沼进入](https://hszzhua2.github.io/guanzhu-fengshui/#view/case5)。[20 个规划案例](https://hszzhua2.github.io/guanzhu-fengshui/#cases) 默认打开同一坐标系中的卫星影像、三维地形、建筑轮廓生成的体量和五类教学标注。拖动旋转、滚轮或双指缩放、右键平移。进入「五点全览」看各观察点的相对位置，点「全域」看山水背景。选取龙、穴、砂、水、明堂之一可读原典短引和现场解读，按「查看剖面」检查该点所在的地形。

- [初溪土楼](https://hszzhua2.github.io/guanzhu-fengshui/#view/case3) 可比较山谷与圆楼内院。[紫禁城与景山](https://hszzhua2.github.io/guanzhu-fengshui/#view/case13) 可用「测轴」选取两点，查看水平距离和真北顺时针方位。[香港中环](https://hszzhua2.github.io/guanzhu-fengshui/#view/case16) 可切换「仅显示有高度资料的建筑」。
- [实景地图](https://hszzhua2.github.io/guanzhu-fengshui/#view/case5/map) 仍可切换街道图和卫星影像，点「显示剖面线」看断面方向，用「写注」保存本机记录。[地形剖面](https://hszzhua2.github.io/guanzhu-fengshui/#view/case5/terrain) 可调方位、倍率。原有[建筑示意](https://hszzhua2.github.io/guanzhu-fengshui/#view/case5/model) 保留独立教学比例，未将其虚构底板套到真实街区。
- 16 个区域包含 2,226 个建筑轮廓和 80 个教学观察点。选取建筑可查看地面位置、外包矩形、长轴方向和高度来源。二维平面按 WGS84 局部米制投影，模型竖向保持 1 倍。133 个轮廓采用高度标注或资料值，216 个用楼层数乘 3.2 米估算，其余 1,877 个用类型高度示意。地形高程与建筑基底可能受屋顶、林冠和近岸误差影响。详见[叠合方法与核对边界](研习台/map/FUSION.md)。
- 泉州迎巷宅墙、北京四合院、墨尔本排屋和赤滩许宅使用街区或聚落参照。四个假设住区分别借用唐模、北京中轴、荔枝窝、北京旧城作区位参照，原有的总图、坐向及视野推演仍可在「方案推演」打开。教学标注不用于认定原址、历史营建动机、吉凶或工程测量。
- [16 个带影像、建筑和标注的场景 GLB](观筑-16个三维实景叠合模型.zip) 与 [16 份地形 GLB](规划案例-16份原比例地形GLB.zip) 也收录在「模型资料」。单个场景可在三维页直接导出。X 向东、Y 为高程、Z 向南，单位为米。锚点名称见模型节点，介绍及文献见节点 extras。模型导出只使用随应用提供的开放历史卫星合成图。

## 地图、建筑及原典来源

- [地形](研习台/map/DEM.md) 来自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，数据源为 USGS SRTM 和 GMTED2010。约 29–38 米的源像素间距并不代表高程精度。
- [建筑轮廓](研习台/map/FOOTPRINTS.md) 存储为两份独立数据库。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 按 ODbL 1.0 许可。[Qian Shi 等，东亚建筑数据，2023](https://doi.org/10.5281/zenodo.8174931) 按 CC BY 4.0 许可。已按案例范围取样、投影、简化并生成体量。
- [历史卫星合成图](研习台/map/imagery/README.md) 采用 EOxCloudless [https://cloudless.eox.at](https://cloudless.eox.at) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2016 & 2017)。按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名，裁切并映射到各自地形上。地图、建筑和地形可能来自不同年份。
- 在线影像通过 Esri Leaflet 显示 [Esri World Imagery](https://www.arcgis.com/home/item.html?id=2a060171c43e44888911e0d89145fd0c)，图上显示贡献方，仓库和导出包不含该服务的瓦片。街道图 © OpenStreetMap contributors。外部图层及文献需联网并受各自使用条款约束。Leaflet 1.9.4 与 Esri Leaflet 3.0.15 许可证见地图目录。原地名资料参考 Mapcarta 等，各例链接见实景地图。
- [五要素教学文本](研习台/map/fusion-notes.js) 引用[《重刊人子须知》卷一](https://www.shidianguji.com/book/NA06404/chapter/1m44wp9s7s8c3)、[〈砂法总论〉](https://www.shidianguji.com/book/NA06404/chapter/1m44wqyy0uoll)、[〈论明堂〉](https://www.shidianguji.com/zh/book/NA06404/chapter/1m44wrx9xz022)及[《葬书》四库全书本](https://zh.wikisource.org/zh-hant/葬書_%28四庫全書本%29)。现代建筑的观察任务属于作者解读。
