# 香港住宅案例 · 数据与校核

4 组案例均按公开小区和建筑位置建立。导览点、观察线和传统术语是教学解读，连线表示比较关系，不表示通行路线。原图、现状和模型可能属于不同年份。

## 数据分层与许可

- 官方建筑面和高程来自[香港地政总署 · Building](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637211194312_35158&lang=zh-hk)。© 香港特别行政区政府 地政总署 / CSDI Portal / DATA.GOV.HK。查阅[使用条款](https://portal.csdi.gov.hk/csdi-webpage/doc/TNC)及[字段说明](https://static.csdi.gov.hk/csdi-webpage/view/common/a6274d59beb11d8a5f0a10ef4ab96ea28201b600939f1868eee70ffcc5861d55)。顶部、基底均为相对香港主水平基准面的约值，单位为 mPD。两者之差表示相应建筑块的高度。平台可能与塔楼重叠。模型未测绘屋顶设备、门窗及立面细节。
- [housing.js](housing.js) 的 buildings 字段单独保留 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的建筑面样本，遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。可从 window.HOUSING[编号].buildings 提取。数据经 Overpass 查询，建筑快照 2026-12-26T17:18:35Z，道路与辅助位置 2026-12-26T17:19:36Z。按区域筛选有效的地面建筑轮廓，保留内院，简化复杂多边形并去除明显重复。高度和层数照录地图标记，未从官方数据移植。OSM 与官方建筑集应分开使用，避免重复建模。
- 影像署名为 EOxCloudless [https://cloudless.eox.at](https://cloudless.eox.at) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2016 & 2017)。[2016 版](https://cloudless.eox.at/license-non-commercial) 采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。以 WMS 1.1.1 的 s2cloudless 图层，按四个区域裁切重采样，保存为北向上、512 × 512 的历史合成 JPEG。精度不足以从影像判断户门、屋顶构造及现时道路通行状态。
- 以上数据受各自条款约束，项目代码 MIT 许可不改变其授权。地政总署图幅、开发商资料、重建图和第三方平面图索引均仅提供链接。部分图纸可能需要在网站中选择期数和座号。

## 复核方法

在地政总署图幅上以道路交叉口、相邻楼号和海岸线复核方向和比例尺。经纬度采用 WGS84。下面的边界依次为西、南、东、北。地图点及讲解点依次为纬度、经度，建筑面顶点依次为经度、纬度。

## 17 · 海怡半岛 · 怡雅阁

从海岸转角到海怡路，比较前后两排塔楼、平台和商业配套的总平面关系。 第9座塔楼的基底约为 14.3 mPD，顶部约为 133.1 mPD，两者相差 118.8 米。平台下另有空间。塔楼轮廓接近正方形，应逐翼核对外墙、窗与入口。

- 边长 1800 米。边界 114.1387797,22.2354639,114.1562411,22.2517191。[本地影像](imagery/17.jpg) · [原始 WMS 请求](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.1387797,22.2354639,114.1562411,22.2517191&width=512&height=512&format=image/jpeg)。
- 官方建筑编号 3296011703T20050430。基底 14.3 mPD，顶部 133.1 mPD，高差约 118.8 米，楼层字段 42。
- 备用 OSM 样本 96 个面，其中 5 个含高度，54 个含层数。两项可重叠。
- [地政总署 HK16 · 香港仔与鸭脷洲](https://www.landsd.gov.hk/doc/en/mapping/ehkg/MapPages/GeoPDF/HK16_Aberdeen_ApLeiChau.pdf#page=1) · [中原地产 · 海怡半岛二期各座平面图索引](https://hk.centanet.com/estate/%E6%B5%B7%E6%80%A1%E5%8D%8A%E5%B3%B6-2%E6%9C%9F/1-SDPKGPWAPK) · [香港地政总署 · 建筑物轮廓与高程](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637211194312_35158&lang=zh-hk) · [怡雅阁 · 地政总署原始属性](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/MapServer/0/query?where=BuildingCSUID%3D%273296011703T20050430%27&outFields=*&returnGeometry=false&f=pjson) · [OpenStreetMap · 怡雅阁](https://www.openstreetmap.org/way/207442744)。

## 18 · 彩虹邨 · 翠琼楼

从屋邨道路读到长条楼体，再区分楼门与户门。以重建前的建筑记录和分期图核对时间。 政府记录给出的塔楼顶底高差约 53 米。长轴和两侧立面可以由轮廓辨认，单元门、户门及走廊方向要另查首层及分户图。案例保留重建前的空间格局。

- 边长 1500 米。边界 114.1988882,22.3287359,114.2134488,22.3422817。[本地影像](imagery/18.jpg) · [原始 WMS 请求](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.1988882,22.3287359,114.2134488,22.3422817&width=512&height=512&format=image/jpeg)。
- 官方建筑编号 3926521848T20050430。基底 6 mPD，顶部 59 mPD，高差约 53 米，楼层字段 20。
- 备用 OSM 样本 168 个面，其中 11 个含高度，120 个含层数。两项可重叠。
- [地政总署 KN04 · 钻石山与牛池湾](https://www.landsd.gov.hk/doc/en/mapping/ehkg/MapPages/GeoPDF/KN04_DiamondHill_NgauChiWan.pdf#page=1) · [黄大仙区议会 · 彩虹邨重建分期图（附录三）](https://www.districtcouncils.gov.hk/wts/doc/2024_2027/sc/dc_meetings_doc/26752/DC_M6_051_r2.pdf#page=7) · [香港房委会 · 第一期清拆与迁置安排](https://www.housingauthority.gov.hk/tc/common/pdf/about-us/housing-authority/ha-paper-library/CPC13-24-SHC32-24TC.pdf#page=2) · [香港地政总署 · 建筑物轮廓与高程](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637211194312_35158&lang=zh-hk) · [翠琼楼 · 地政总署原始属性](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/MapServer/0/query?where=BuildingCSUID%3D%273926521848T20050430%27&outFields=*&returnGeometry=false&f=pjson) · [OpenStreetMap · 翠琼楼](https://www.openstreetmap.org/way/109748434)。

## 19 · 沙田第一城 · 沙田第一城第五座

沿城门河与大涌桥路比较河边第一排和内街住宅，观察同一河段的视线如何随楼层改变。 第五座基底约 4.8 mPD，顶部约 82.9 mPD，差约 78.1 米。比较两座时固定水面目标和视点高度。窗台、植被及其他遮挡仍需核查，不能据屋顶视角认定某户有河景。

- 边长 2000 米。边界 114.1938228,22.3776739,114.213244,22.3957349。[本地影像](imagery/19.jpg) · [原始 WMS 请求](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.1938228,22.3776739,114.213244,22.3957349&width=512&height=512&format=image/jpeg)。
- 官方建筑编号 3892427718T20050430。基底 4.8 mPD，顶部 82.9 mPD，高差约 78.1 米，楼层字段 28。
- 备用 OSM 样本 193 个面，其中 0 个含高度，131 个含层数。两项可重叠。
- [地政总署 NE11 · 圆洲角与石门](https://www.landsd.gov.hk/doc/en/mapping/ehkg/MapPages/GeoPDF/NE11_YuenChauKok_ShekMun.pdf#page=1) · [香港民政事务总署 · 城门河](https://www.gohk.gov.hk/tc/spots/spot_detail.php?spot=Shing+Mun+River) · [中原地产 · 沙田第一城一期各座平面图索引](https://hk.centanet.com/estate/%E6%B2%99%E7%94%B0%E7%AC%AC%E4%B8%80%E5%9F%8E-1%E6%9C%9F/1-GYPBGPYXES) · [香港地政总署 · 建筑物轮廓与高程](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637211194312_35158&lang=zh-hk) · [沙田第一城第五座 · 地政总署原始属性](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/MapServer/0/query?where=BuildingCSUID%3D%273892427718T20050430%27&outFields=*&returnGeometry=false&f=pjson) · [OpenStreetMap · 沙田第一城第五座](https://www.openstreetmap.org/way/135952226)。

## 20 · 太古城 · 逸天阁

用太古城道、逸天阁与冠天阁校准图纸方向，辨认平台上的住宅楼与街道、海岸之间的关系。 逸天阁与冠天阁大致东西并排，太古城道在南侧。轮廓近方形，长轴易受细部影响。地政总署记录的楼层数、交易资料和地图楼层标记可能口径不同，具体楼层需另查。

- 边长 1800 米。边界 114.2088008,22.2778171,114.2262674,22.2940723。[本地影像](imagery/20.jpg) · [原始 WMS 请求](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.2088008,22.2778171,114.2262674,22.2940723&width=512&height=512&format=image/jpeg)。
- 官方建筑编号 4046116385T20050430。基底 5.5 mPD，顶部 84.2 mPD，高差约 78.7 米，楼层字段 23。
- 备用 OSM 样本 306 个面，其中 11 个含高度，277 个含层数。两项可重叠。
- [地政总署 HK06 · 太古与西湾河](https://www.landsd.gov.hk/doc/en/mapping/ehkg/MapPages/GeoPDF/HK06_TaiKoo_SaiWanHo.pdf#page=1) · [太古地产 · 太古城住宅项目](https://www.swireproperties.com/zh-cn/portfolio/past-developments/taikoo-shing/) · [中原地产 · 海天花园各座平面图索引](https://hk.centanet.com/estate/%E5%A4%AA%E5%8F%A4%E5%9F%8E-%E6%B5%B7%E5%A4%A9%E8%8A%B1%E5%9C%92/2-OVDUURFSQJ) · [香港地政总署 · 建筑物轮廓与高程](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637211194312_35158&lang=zh-hk) · [逸天阁 · 地政总署原始属性](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/MapServer/0/query?where=BuildingCSUID%3D%274046116385T20050430%27&outFields=*&returnGeometry=false&f=pjson) · [OpenStreetMap · 逸天阁](https://www.openstreetmap.org/way/100457766)。
