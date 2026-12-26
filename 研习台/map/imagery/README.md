# 区域地形的 Sentinel-2 卫星影像

EOxCloudless [https://cloudless.eox.at](https://cloudless.eox.at) by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2016 & 2017)

本目录内 20 张编号 JPEG 使用 [EOxCloudless 2016 版](https://cloudless.eox.at/license-non-commercial) 的 [CC BY 4.0 许可](https://creativecommons.org/licenses/by/4.0/)，项目代码的 MIT 许可不覆盖这些影像。转载或改编时请在图旁保留以上署名和链接、标示许可并说明改动。

## 来源与处理

通过 [EOX Maps](https://maps.eox.at/) 的 [WMS 1.1.1 服务](https://tiles.maps.eox.at/wms?service=WMS&request=GetCapabilities) 分别请求每个案例的 s2cloudless 图层。按 [DEM8](../dem.js) 的经纬度边界裁切、重采样为 512 × 512 像素。JPEG 直接保存自服务响应，网页将其铺到[地形网格](../DEM.md)上。

影像采用 WGS 84 经纬度（EPSG:4326），北在上、西在左。横向按经度线性插值，纵向从北到南按纬度线性插值。下表按西、南、东、北的顺序列出边界，单位为度。

这是多时相卫星影像合成的历史底图，适合观察山谷、水系和聚落格局。像素数不代表实测精度。影像、地形、建筑和道路的采集时间不同，可能存在局部错位、拼接缝和云雾残留，不宜用于判定现有建筑边界或测绘放样。

| 文件 | 案例或参照区域 | 边界 | 原始请求 |
|---|---|---|---|
| [1.jpg](1.jpg) | 清西陵·泰陵 | 115.3205318,39.3410682,115.3693822,39.3788397 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=115.3205318,39.3410682,115.3693822,39.3788397&width=512&height=512&format=image/jpeg) |
| [2.jpg](2.jpg) | 长陵与定陵 | 116.2043858,40.2749511,116.2680572,40.3235145 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=116.2043858,40.2749511,116.2680572,40.3235145&width=512&height=512&format=image/jpeg) |
| [3.jpg](3.jpg) | 初溪土楼群 | 116.8878516,24.5372297,116.9145464,24.5615113 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=116.8878516,24.5372297,116.9145464,24.5615113&width=512&height=512&format=image/jpeg) |
| [4.jpg](4.jpg) | 荔枝窝 | 114.2414366,22.5110977,114.2764866,22.5434733 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.2414366,22.5110977,114.2764866,22.5434733&width=512&height=512&format=image/jpeg) |
| [5.jpg](5.jpg) | 宏村 | 117.9666251,29.9912663,117.9998569,30.0200446 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=117.9666251,29.9912663,117.9998569,30.0200446&width=512&height=512&format=image/jpeg) |
| [6.jpg](6.jpg) | 唐模村 | 118.3144226,29.8577128,118.3444984,29.8837932 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=118.3144226,29.8577128,118.3444984,29.8837932&width=512&height=512&format=image/jpeg) |
| [7.jpg](7.jpg) | 屏山聚星楼 | 113.9866188,22.4290431,114.0235951,22.4632173 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=113.9866188,22.4290431,114.0235951,22.4632173&width=512&height=512&format=image/jpeg) |
| [8.jpg](8.jpg) | 泉州西街 | 118.5639368,24.9031412,118.5966602,24.9328188 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=118.5639368,24.9031412,118.5966602,24.9328188&width=512&height=512&format=image/jpeg) |
| [9.jpg](9.jpg) | 北京旧城 | 116.3839845,39.9249821,116.4121335,39.9465659 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=116.3839845,39.9249821,116.4121335,39.9465659&width=512&height=512&format=image/jpeg) |
| [10.jpg](10.jpg) | 墨尔本菲茨罗伊 | 144.9646486,-37.8136713,144.9953794,-37.7893897 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=144.9646486,-37.8136713,144.9953794,-37.7893897&width=512&height=512&format=image/jpeg) |
| [11.jpg](11.jpg) | 林安泰古厝现址 | 121.5146675,25.0599532,121.5464395,25.0887314 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=121.5146675,25.0599532,121.5464395,25.0887314&width=512&height=512&format=image/jpeg) |
| [12.jpg](12.jpg) | 赤滩古镇 | 118.4438506,30.7257935,118.4825654,30.7590684 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=118.4438506,30.7257935,118.4825654,30.7590684&width=512&height=512&format=image/jpeg) |
| [13.jpg](13.jpg) | 紫禁城与景山 | 116.374587,39.9062202,116.409765,39.9331998 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=116.374587,39.9062202,116.409765,39.9331998&width=512&height=512&format=image/jpeg) |
| [14.jpg](14.jpg) | 新达城 | 103.847041,1.2829745,103.870879,1.3068065 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=103.847041,1.2829745,103.870879,1.3068065&width=512&height=512&format=image/jpeg) |
| [15.jpg](15.jpg) | 香港竹篙湾 | 114.0246191,22.2958039,114.0644759,22.3326761 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.0246191,22.2958039,114.0644759,22.3326761&width=512&height=512&format=image/jpeg) |
| [16.jpg](16.jpg) | 香港汇丰总行 | 114.1421321,22.2607496,114.1771199,22.2931251 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.1421321,22.2607496,114.1771199,22.2931251&width=512&height=512&format=image/jpeg) |
| [17.jpg](17.jpg) | 海怡半岛 | 114.1387797,22.2354639,114.1562411,22.2517191 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.1387797,22.2354639,114.1562411,22.2517191&width=512&height=512&format=image/jpeg) |
| [18.jpg](18.jpg) | 彩虹邨 | 114.1988882,22.3287359,114.2134488,22.3422817 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.1988882,22.3287359,114.2134488,22.3422817&width=512&height=512&format=image/jpeg) |
| [19.jpg](19.jpg) | 沙田第一城 | 114.1938228,22.3776739,114.213244,22.3957349 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.1938228,22.3776739,114.213244,22.3957349&width=512&height=512&format=image/jpeg) |
| [20.jpg](20.jpg) | 太古城 | 114.2088008,22.2778171,114.2262674,22.2940723 | [GetMap](https://tiles.maps.eox.at/wms?service=WMS&request=GetMap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=114.2088008,22.2778171,114.2262674,22.2940723&width=512&height=512&format=image/jpeg) |

另有四张住区视图缩略图，采用上述历史合成图和[香港政府地形与建筑](../DTM.md)绘制。© 香港特别行政区政府 地政总署 / DATA.GOV.HK。
