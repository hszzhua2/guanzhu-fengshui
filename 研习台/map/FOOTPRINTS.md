# 规划案例建筑轮廓

> 此处记录原始两套轮廓。当前香港区域已由[地政总署数据](DTM.md)替代，实际载入的数量见[逐案统计](FUSION.md)。[屋面标签](roof-tags.js)来自同一批 OpenStreetMap 数据，© OpenStreetMap contributors，ODbL 1.0。

本页记录 16 个案例使用的 2226 个建筑面。每组在三个观察点周边选取样本，保留原始坐标位置与可识别的内院。没有标注的区域仍可能存在房屋。面积、檐口、屋顶、层高和历史年代均须另行核查。

## 来源和许可

- [footprints.js](footprints.js) 中的 `window.FOOTPRINTS` 是可直接读取的开放数据库。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 分发。通过 [Overpass API](https://overpass-api.de/) 查询 `building` 闭合线和多面关系，以及新达城的 `building:part`。数据快照为 2026 年 12 月 26 日 16:48 至 16:54 UTC。署名与同许可分享要求随该数据保留。
- [footprints-east.js](footprints-east.js) 中的 `window.EXTRA_FOOTPRINTS` 是独立的补充数据。Qian Shi、Jiajun Zhu、Zhengyu Liu、Haonan Guo、Mengxi Liu、Zihong Liu、Xiaoping Liu，2023 年 7 月 22 日，[A first high-quality vector data of buildings in East Asian countries based on a comprehensive large-scale mapping framework](https://doi.org/10.5281/zenodo.8174931)，Zenodo，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名使用。采自发布包内的城市级建筑面，已按原始投影转换坐标、选区、筛选并精简顶点。未从这些轮廓推断建筑名称、高度或层数。
- 发布网页、模型或截图时请保留相应数据署名、许可和修改说明。项目的 MIT 代码许可不改变以上数据许可。

## 样本统计

取样半径单位为米，以各观察点到轮廓的局部近似水平距离计算。优先保留标志物、近处建筑和三处观察点各自最近的样本。密集片区限制了显示数量。清西陵另收录泰陵神道沿线、北端主院及西北昌陵相邻轴线上的独立建筑。表中按面统计，一座建筑可能对应多个面，高度与层数列可以重合。

| 案例 | 半径 | OSM | 东亚补充 | 有标注高度 | 有层数 | 带内环 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 清西陵 | 440 | 25 | 19 | 0 | 0 | 0 |
| 2 明十三陵 | 420 | 91 | 0 | 0 | 0 | 0 |
| 3 初溪土楼 | 370 | 152 | 0 | 0 | 0 | 14 |
| 4 荔枝窝 | 270 | 142 | 0 | 0 | 0 | 0 |
| 5 宏村 | 320 | 3 | 212 | 0 | 0 | 0 |
| 6 唐模 | 370 | 1 | 93 | 0 | 0 | 0 |
| 7 聚星楼 | 240 | 122 | 0 | 0 | 85 | 0 |
| 8 泉州开元寺周边 | 340 | 73 | 0 | 2 | 1 | 1 |
| 9 北京南锣鼓巷周边 | 250 | 11 | 219 | 0 | 9 | 0 |
| 10 墨尔本菲茨罗伊 | 220 | 205 | 0 | 0 | 1 | 0 |
| 11 林安泰古厝 | 430 | 56 | 0 | 2 | 18 | 1 |
| 12 赤滩古镇 | 340 | 0 | 166 | 0 | 0 | 0 |
| 13 紫禁城与景山 | 395 | 305 | 0 | 64 | 15 | 1 |
| 14 新加坡新达城 | 335 | 48 | 0 | 34 | 13 | 1 |
| 15 香港迪士尼入口 | 310 | 160 | 0 | 1 | 44 | 0 |
| 16 香港汇丰总行 | 330 | 123 | 0 | 27 | 61 | 0 |
| **合计** | — | 1517 | 709 | 130 | 247 | 18 |

## 字段和精度

- `ring` 为外环，`holes` 为内环数组。经纬度顺序为 [经度, 纬度]，水平坐标系为 WGS84，外环逆时针，内环顺时针。末点与首点隐式相连。坐标保留七位小数只表示存储精度。
- OSM 的 `id` 可接在 `https://www.openstreetmap.org/` 后查看原对象。多个外环按 `#1`、`#2` 区分，查原对象时忽略后缀。优先选取中文名称，其他语言沿用原标注。东亚补充的 `east/城市/序号` 取对应 Shapefile 的从零开始记录号，分面时加序号后缀。
- `h` 表示 OSM 标注的正数米制高度，`levels` 表示原标注层数。两者均可能缺失，无法保证来自现场实测。新达城 1 至 4 座沿用各自轮廓内最高部件的标注，依次为 [1 座](https://www.openstreetmap.org/way/172373826)、[2 座](https://www.openstreetmap.org/way/172373825)、[3 座](https://www.openstreetmap.org/way/172373827)、[4 座](https://www.openstreetmap.org/way/393090483)。楼身退台以整栋外轮廓简化。界面若按层数或默认值拉伸，高度只作展示。
- 处理时排除缺口、自交、面积过小及标为地下、废墟、施工中的建筑，部分复杂边界进行简化。补充轮廓与 OSM 保持分层，排除相交及约 1.25 米内的候选重复面。检查了成品环方向、多边形有效性、组内 ID、两数据源交叠及关键地标。
- [集庆楼](https://www.openstreetmap.org/relation/6230230)、[绳庆楼](https://www.openstreetmap.org/relation/6230226) 和 [林安泰古厝](https://www.openstreetmap.org/relation/6710338) 保留内环。[太和殿](https://www.openstreetmap.org/way/638449347)、[景山万春亭](https://www.openstreetmap.org/way/26390235)、[汇丰总行](https://www.openstreetmap.org/way/295407347) 可按链接核对。清西陵包含泰陵神道上的 [无名建筑](https://www.openstreetmap.org/way/1370043511)、主院内的 [泰陵隆恩殿](https://www.openstreetmap.org/way/1447620575)、[隆恩门](https://www.openstreetmap.org/way/1447620578) 和 [方城、明楼](https://www.openstreetmap.org/way/1447620588)。西北相邻轴线上的 [昌陵隆恩殿](https://www.openstreetmap.org/way/1370043507) 另有其址。陵园地块边界未作建筑。
- 这些是现代公开数据中的现状或历史影像轮廓。影像拍摄时间、建筑倾斜、树冠和地图更新差异可能造成偏移、漏绘或粘连。街区参照案例无法凭此定位原宅。不得据此确定产权边界、测算工程尺寸或推定历史原貌。

## 补充数据校验

按 [Zenodo 发布包](https://zenodo.org/records/8174931) 的 ZIP 目录定位对应城市文件。以下 CRC32 为未压缩的原始 SHP 成员校验值，提取后已验证。原投影取同名 PRJ 文件。

| 成员 | 字节 | CRC32 |
| --- | ---: | --- |
| China/Anhui/Huangshan.shp | 23341936 | 5a3ef478 |
| China/Anhui/Xuancheng.shp | 49563680 | 14db891f |
| China/Beijing/Beijing.shp | 444779528 | 80e82d86 |
| China/Hebei/Baoding.shp | 459197032 | d5c8c9a0 |
