# 区域三维地形 · 数据说明

[Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) · SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey.

## 本版使用范围

下表记录初版的 16 个区域，保留以便复核。实际使用情况见[逐案校核](FUSION.md)。香港 8 地改用[地政总署 5 米地形](DTM.md)，林安泰古厝周边改用台湾 2016 年 20 米地形。

[內政部 · 2016 年版 20 公尺網格數值地形模型](https://data.gov.tw/dataset/35430)（[政府資料開放授權條款第 1 版](https://data.gov.tw/license)） · [Rudy Chung / Taiwan Contour](https://github.com/alpha-rudy/taiwan-contour#copyright-and-distribution)。[台北地形文件与归档许可全文](taipei.js)。以 TWD97 / TM2 121° 平面格网双线性采样至 WGS84 的 161 × 161 网格，保留 TWVD2001 基准并取整至米。

## 读图方法

- 16 个案例使用相应地区的真实栅格高程。街区参照图对应所标的片区，不能由此确定某幢未公开住宅的地址。
- 栅格刻画公里尺度的起伏。卫星或航拍底图、地形与建筑模型可能来自不同年代。SRTM 主要采集于 2000 年，城市屋面、林冠、岸线、雷达阴影、填补空洞等会影响读数。个别低值可低于零，不能用来推断水深、当前潮位、地块排水方向或建筑高度。
- 画面中若使用竖向放大，高差在视觉上会被拉伸。查看高程时以米制数据为准。工程判断须结合现场测量和专业地形图。

## 来源与使用条件

公开瓦片由 [AWS Open Data](https://registry.opendata.aws/terrain-tiles/) 提供。本次用到的 36 张瓦片的响应头所列来源仅含 USGS 发布的 [SRTM](https://www.usgs.gov/centers/eros/science/usgs-eros-archive-digital-elevation-shuttle-radar-topography-mission-srtm-1) 或 GMTED2010。两者均为公共领域数据，重用时请保留上方来源署名。详细许可参见 [Mapzen 署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) 和 [数据源列表](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md)。此处仅说明高程数据，在线影像与街道图另遵各自条款。

## 从区域数据到三维网格

1. 以案例观察点包围框为基准，按周边山体和海岸调整中心与视野。取 Web Mercator 第 12 级 [Terrarium PNG](https://github.com/tilezen/joerd/blob/master/docs/formats.md) 高程瓦片。
2. 按像素中心恢复米制高度，计算式为 `R × 256 + G + B / 256 − 32768`。跨瓦片拼接，在 WGS84 经纬度规则网格上作双线性采样，再取整至米。没有叠加程序生成的山形或建筑高度。
3. `dem.js` 可直接在本机使用。`west/east/south/north` 为首尾顶点范围，`w` 和 `h` 表示顶点列数和行数。`z` 按由北向南逐行展开，每行从西到东。`size` 为网格近似边长（米），`resolution` 为源瓦片在该纬度的近似像素间距（米）。原数据有效分辨率可能更粗，尤其是 GMTED2010 补充区。取整至米不等于测量误差为一米。

## 案例与原始瓦片

| 案例 | 边长 km | 网格点 | 源像素间距 m | 采样值 m | 瓦片 z/x/y |
|---|---:|---:|---:|---:|---|
| 1 · 清西陵·泰陵 | 4.2 | 137 × 137 | 30 | 84 至 252 | [12/3360/1559](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3360/1559.png)、[12/3360/1560](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3360/1560.png) |
| 2 · 长陵与定陵 | 5.4 | 137 × 137 | 29 | 95 至 499 | [12/3370/1545](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3370/1545.png)、[12/3370/1546](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3370/1546.png) |
| 3 · 初溪土楼群 | 2.7 | 97 × 97 | 35 | 452 至 978 | [12/3377/1759](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3377/1759.png)、[12/3378/1759](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3378/1759.png) |
| 4 · 荔枝窝 | 3.6 | 109 × 109 | 35 | -7 至 384 | [12/3347/1784](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3347/1784.png)、[12/3347/1785](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3347/1785.png)、[12/3348/1784](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3348/1784.png)、[12/3348/1785](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3348/1785.png) |
| 5 · 宏村 | 3.2 | 101 × 101 | 33 | 275 至 513 | [12/3390/1689](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3390/1689.png)、[12/3390/1690](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3390/1690.png) |
| 6 · 唐模村 | 2.9 | 97 × 97 | 33 | 123 至 190 | [12/3394/1691](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3394/1691.png) |
| 7 · 屏山聚星楼 | 3.8 | 109 × 109 | 35 | -30 至 113 | [12/3344/1785](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3344/1785.png)、[12/3344/1786](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3344/1786.png)、[12/3345/1785](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3345/1785.png)、[12/3345/1786](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3345/1786.png) |
| 8 · 泉州西街 | 3.3 | 101 × 101 | 35 | -7 至 31 | [12/3396/1754](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3396/1754.png)、[12/3396/1755](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3396/1755.png)、[12/3397/1754](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3397/1754.png)、[12/3397/1755](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3397/1755.png) |
| 9 · 北京旧城 | 2.4 | 85 × 85 | 29 | 40 至 62 | [12/3372/1551](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3372/1551.png) |
| 10 · 墨尔本菲茨罗伊 | 2.7 | 97 × 97 | 30 | 18 至 99 | [12/3697/2513](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3697/2513.png) |
| 11 · 林安泰古厝现址 | 3.2 | 101 × 101 | 35 | -12 至 165 | [12/3430/1752](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3430/1752.png)、[12/3430/1753](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3430/1753.png) |
| 12 · 赤滩古镇 | 3.7 | 113 × 113 | 33 | 12 至 109 | [12/3395/1679](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3395/1679.png)、[12/3395/1680](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3395/1680.png)、[12/3396/1679](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3396/1679.png)、[12/3396/1680](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3396/1680.png) |
| 13 · 紫禁城与景山 | 3 | 101 × 101 | 29 | 39 至 86 | [12/3372/1551](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3372/1551.png)、[12/3372/1552](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3372/1552.png) |
| 14 · 新达城 | 2.65 | 81 × 81 | 38 | -25 至 116 | [12/3229/2033](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3229/2033.png) |
| 15 · 香港竹篙湾 | 4.1 | 121 × 121 | 35 | -13 至 274 | [12/3345/1787](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3345/1787.png) |
| 16 · 香港汇丰总行 | 3.6 | 103 × 103 | 35 | -6 至 545 | [12/3346/1787](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3346/1787.png)、[12/3346/1788](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3346/1788.png)、[12/3347/1787](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3347/1787.png)、[12/3347/1788](https://elevation-tiles-prod.s3.amazonaws.com/terrarium/12/3347/1788.png) |

## 原始瓦片溯源

下表保留下载时的来源文件标识与原始 PNG 校验值。来源字段针对整张瓦片，具体局部可能只用其中一项。

| 瓦片 | 来源文件 | SHA-256 |
|---|---|---|
| 12/3229/2033 | srtm/N01E103.tif, gmted/10S090E_20101117_gmted_mea075.tif | `015022aa7d796dc4edfe687f8c63e2e8699687d7640e1c22c02c577e1b15419a` |
| 12/3344/1785 | srtm/N22E113.tif, gmted/10N090E_20101117_gmted_mea075.tif | `bebae3007f51abc92b35f7e3d626ab045e427b4729ea3df6832ff8efc0c5323e` |
| 12/3344/1786 | srtm/N22E113.tif, gmted/10N090E_20101117_gmted_mea075.tif | `de9976d73389f340f9047748cb2f51852e91070496efdfe1a1aaaf04be7d5766` |
| 12/3345/1785 | srtm/N22E114.tif, srtm/N22E113.tif, gmted/10N090E_20101117_gmted_mea075.tif | `a827ead370f23c4b551562de7e7cbb3c91780fac6c8e8115fc71489dc3d6e8b4` |
| 12/3345/1786 | srtm/N22E114.tif, srtm/N22E113.tif, gmted/10N090E_20101117_gmted_mea075.tif | `475c6a404d7dd371339dbef30a8ec6952e0b91bc5e1e6705abc7c616c7e4b314` |
| 12/3345/1787 | srtm/N22E114.tif, srtm/N22E113.tif, gmted/10N090E_20101117_gmted_mea075.tif | `a6f9201266d8596c7ac7ef3e3e2c5b6d06905d386a83a46966bac394f24832a3` |
| 12/3346/1787 | srtm/N22E114.tif, gmted/10N090E_20101117_gmted_mea075.tif | `b3fdd1be380a0df5bb30b57e8a0dcf5056b7fc1b69dc5090c0cefad96ef64756` |
| 12/3346/1788 | srtm/N22E114.tif, gmted/10N090E_20101117_gmted_mea075.tif | `615503ea0a71e3349694409eba8f09c4af9c7fbd119bd3e12f05fdef8f17e587` |
| 12/3347/1784 | srtm/N22E114.tif, gmted/10N090E_20101117_gmted_mea075.tif | `6bb864d18493fb86805f2d9d661e24b626437e8319b55f0360b1aa348697e8e2` |
| 12/3347/1785 | srtm/N22E114.tif, gmted/10N090E_20101117_gmted_mea075.tif | `9a1d9054012e98ac9d967f9d6260f185857c4eb3b0f9242a00531d355d4a5398` |
| 12/3347/1787 | srtm/N22E114.tif, gmted/10N090E_20101117_gmted_mea075.tif | `ff54e70a3ee57eb88f11df8b5fbc9230f127c84323b78ae7cc79ac07c545ee53` |
| 12/3347/1788 | srtm/N22E114.tif, gmted/10N090E_20101117_gmted_mea075.tif | `b6fc5825d157fe5a1a2dc3566c32cee0a16ae68efc0a1658ecaf426c10adcb31` |
| 12/3348/1784 | srtm/N22E114.tif, gmted/10N090E_20101117_gmted_mea075.tif | `a10d46c8baafc0962905e54459b0b59fbc3f920deddf68926ed01311e04d5249` |
| 12/3348/1785 | srtm/N22E114.tif, gmted/10N090E_20101117_gmted_mea075.tif | `0b12149a95ec956e798d2b54a45ec3dee934252c7f252024ade12ae7dea56433` |
| 12/3360/1559 | srtm/N39E115.tif, gmted/30N090E_20101117_gmted_mea075.tif | `4decfef841983741ac482b12b873cd419f956f3850245efff3229a2c2284f953` |
| 12/3360/1560 | srtm/N39E115.tif | `6bdea01ebb8faad707fe59afe96d128a9e58d28978d23861a108d2beec99cd69` |
| 12/3370/1545 | srtm/N40E116.tif | `65ac732cc38bbdd401fc916d4045646e408cfb7c0eb2de47b4b58ab6a085e328` |
| 12/3370/1546 | srtm/N40E116.tif, gmted/30N090E_20101117_gmted_mea075.tif | `060ad5af87b219d3663f94abe50a41d1a2e12560bc154ce8e5936a6a2cbaaeb7` |
| 12/3372/1551 | srtm/N39E116.tif | `cd119f63365c841b89acd24fa712bff393fb130f3865bee691cc058d7d0b7683` |
| 12/3372/1552 | srtm/N39E116.tif | `d73ad11d5617868398f1a8900a54947a80e23388ba5bd921feb12c464ec4bf4e` |
| 12/3377/1759 | srtm/N24E116.tif | `2c3ff971a131a6117d17f9864ef08ab0fd3406226b97bc819d667ee9814aa132` |
| 12/3378/1759 | srtm/N24E116.tif | `a71cb5a12cd78a17848b24643be4c97c1187eef56392d9af90d878eb9297bf9c` |
| 12/3390/1689 | srtm/N30E117.tif, srtm/N30E118.tif, srtm/N29E117.tif, srtm/N29E118.tif | `5ca11e766e119ee86e8e239a1fa1c48a9ef840b552a5f52c08fec6757d236471` |
| 12/3390/1690 | srtm/N29E117.tif, srtm/N29E118.tif, gmted/10N090E_20101117_gmted_mea075.tif | `062a0cf9f7e8459814325cbe2920c092bb555db96e046aaf12cb3215f1f95524` |
| 12/3394/1691 | srtm/N29E118.tif | `e232911ef63a947ab5acca4f7f3d539e175b236bbf732a129b2dee65bb039f61` |
| 12/3395/1679 | srtm/N30E118.tif, gmted/30N090E_20101117_gmted_mea075.tif | `cf95e320c3d5fe816ceb3bf76dc04b603571aad19d459a1071ecbdfe19562dfa` |
| 12/3395/1680 | srtm/N30E118.tif, gmted/30N090E_20101117_gmted_mea075.tif | `9bd2e00ab5f84e1924b55f555eb0fbdad03bf526b0ca501d34c4b13dc14d5b5b` |
| 12/3396/1679 | srtm/N30E118.tif, gmted/30N090E_20101117_gmted_mea075.tif | `a2953a0d783ce40139bb5f2cc23ca7f7342c7e2466afc8afb22617494d589053` |
| 12/3396/1680 | srtm/N30E118.tif | `eddbf6ef8c3fa130305c0817636c2a7858ec5046d3a9d4a2cefb82ebed5cb446` |
| 12/3396/1754 | srtm/N24E118.tif, srtm/N25E118.tif, gmted/10N090E_20101117_gmted_mea075.tif | `7313fbdce443413487681f98e310989100dfd38b74c51fe2316614c6662c7b4f` |
| 12/3396/1755 | srtm/N24E118.tif, gmted/10N090E_20101117_gmted_mea075.tif | `531d58b7449ae12a79950075ebad50b47799efaa68b32ac421909e43fc5cf9c9` |
| 12/3397/1754 | srtm/N24E118.tif, srtm/N25E118.tif, gmted/10N090E_20101117_gmted_mea075.tif | `0af3383874f7dd2f637ffd0c075bba165c73f6989c3f543a2f0795d1d83a61b3` |
| 12/3397/1755 | srtm/N24E118.tif, gmted/10N090E_20101117_gmted_mea075.tif | `0b1c5bb156e586cc71accff949f7284419c7616d73818be414168e908875057c` |
| 12/3430/1752 | srtm/N25E121.tif, gmted/10N120E_20101117_gmted_mea075.tif | `d7ddd713dd1d3bbd58d7eee5e01eb2dd0fcd089c19eae3258903e754e24d69f8` |
| 12/3430/1753 | srtm/N25E121.tif, gmted/10N120E_20101117_gmted_mea075.tif | `ea5bff7e2abdd1e4b3eddeb7c0a58b42364455ae8131bc391124139bbe24b737` |
| 12/3697/2513 | srtm/S38E144.tif, srtm/S38E145.tif, gmted/50S120E_20101117_gmted_mea075.tif | `e6f42a28b07e180c303bcb794b498907088eb01324a1010d75930c021cd440da` |
