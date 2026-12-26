# 2026 年路上真实车型和模型来源（持续更新）

状态：调查进行中。下面按“已查到就写”的方式累积，最后整理成车队表。

## 一、事实（带来源）

### 中国 2026
- 2026 年 11 月零售单车型前十：吉利星愿 58,527；比亚迪元 UP 35,836；特斯拉 Model Y 35,339；五菱宏光 MINIEV 28,711；方程豹钛7 25,266；零跑 A10 24,036；理想 i6 21,854；长安启源 Q05 20,384；小米澎程 N90 20,038；比亚迪海狮 05 19,653。前十全是新能源，没有一辆是传统三厢油车。来源：https://www.maigoo.com/top/449296.html （汇总，SUV 数字和 https://chejiahao.autohome.com.cn/info/27097552 引用的乘联会零售数一致）
- 同月零售总量同比 -23%，轿车 -37%，SUV -10%；朗逸 -46%、轩逸 -77%、速腾 -63%、帕萨特 -48%、凯美瑞 -35%。1–11 月累计：比亚迪宋 70.7 万、Model Y 57.2 万（+21%）、元 UP 50 万以上、Model 3 32.4 万、海鸥 29.8 万、小米 SU7 14.7 万（批发口径，含出口）。来源：https://chinaevhome.com/2026/12/14/china-passenger-vehicle-retail-sales-fall-23-in-nov-sedan-sales-drop-37-yoy/
- 2025 全年新能源零售：星愿 465,775；宏光 MINIEV 435,599；Model Y 425,337。来源：https://carnewschina.com/2026/01/17/2025-best-selling-nev-ranking-in-china-geely-galaxy-xingyuan-wuling-hongguang-mini-ev-tesla-model-y/

### 菲律宾
- 2025 全年：Mitsubishi Xpander 28,081；Toyota Vios 27,811；Toyota Avanza 24,704；Hilux 约 23,800；Mirage G4 17,757（第 8）；Tamaraw 第 9。来源：https://mb.com.ph/2026/02/05/the-mitsubishi-xpander-is-the-best-selling-car-of-2025 、https://www.topgear.com.ph/news/industry-news/mitsubishi-xpander-best-selling-model-ph-2025-a5361-20260227
- 2025 品牌：Toyota 46.2%、Mitsubishi 17.6%、BYD 5.3%。来源：https://bestsellingcarsblog.com/2026/02/philippines-full-year-2025-record-sales-byd-up-446-5-to-3-mitsubishi-xpander-topples-toyota-vios
- BYD 2026 年 1–8 月 28,399 辆，最好卖的是 Sealion 6 DM-i。来源：https://www.topgear.com.ph/news/industry-news/byd-cars-ph-99-percent-sales-growth-2026-a2619-20260909

## 二、模型来源审查（Objaverse，下载地址 = https://huggingface.co/datasets/allenai/objaverse/resolve/main/ + object-paths.json.gz 里 uid 对应的路径；原页面 = https://sketchfab.com/3d-models/<uid>）

| uid | 名称 / 作者 / 标注许可 | 三角面 | 来路判断 |
|---|---|---|---|
| 5ef9b845aaf44203b6d04e2c677e444f | Tesla 2018 Model 3 / uchiha.321abc / BY | 684k | 可疑：作者还传游戏人物（Seraphine、Kar98k 等），同一网格被另外三个账号重传 |
| c0a86cac582d4b33aba0fb1b1912d970 | Tesla Model Y 2021 / 763468712 / BY | 2.43M | 可疑：匿名号，只有这一件，描述只有“model Y” |
| 26b14a10024e4a3ca5f27af75b0d6d88 | Nissan Sylphy EV 2018 / a0930582398 / BY | 119k | 存疑：八辆不同品牌车，无描述无过程 |
| 55aa80115ee04aa79c802f3baf454326 | Chevrolet Malibu 2022 / Type_S / BY | 104k | 存疑：同一天传两辆，描述像自己做的，但没有佐证 |
| 0ca0354c7b2a41bbb84c835ff046e8e5 | Mazda CX-5 / tnnv / BY | 119k | 较可信：长期自己建模的作者（22 件，2017–2022，风格连贯） |
| 0a11d748fd8f4b3f9bc879aed8d6d208 | VW Tiguan 2021 / source5525 / BY | 363k | 较可信：写明 Blender、2K 贴图、已展 UV，另有数辆同类车；待看网格 |
| 7d1d7fda8e0a445491ddff8634d8de95 | Hyundai Kona 2022 / Shivshankar1（转自 TechnoKunal）/ BY | 433k | 可疑：转传，“HD TXT”命名是游戏模型搬运号常用写法 |

## 三、车龄、颜色、车牌、道路构成（第 4 步，2026-12-26）

标记：【实】= 我打开过该网页、数字是网页写的；【算】= 用【实】的数字算出来的，算法写在旁边；【估】= 我的判断，没有直接数据。

### 3.1 中国：路上的车有多老
- 【实】2026 年 6 月底汽车 3.71 亿辆，其中新能源 4897 万辆，占 13.19%；上半年新上牌汽车 1051 万辆，新能源占 49.42%。公安部，新华网 https://www.news.cn/politics/20260714/6dc71608fee14901a0b25a9351078267/c.html
- 【实】2025 年底汽车 3.66 亿辆，新能源 4397 万辆，占 12.01%；全年新上牌新能源 1293 万辆，占新上牌汽车 49.38%。公安部，新华网 https://www.news.cn/politics/20260126/85ac0fb013d149569de8eacbdd3020f5/c.html
- 【实】商务部副部长 2026 年 6 月：车龄 7 年以上的乘用车占比“已经突破 50%”。东方财富 https://finance.eastmoney.com/a/202606233780022243.html
- 【实】燃油乘用车平均 8.2 年，7 年以上接近六成；新能源平均 1.8 年，1–3 年的占九成（中汽协、和君咨询 2025 年度报告）；2025 年底 10 年以上乘用车超过 9000 万辆（文中没写是哪家机构）。东方财富转华夏时报 https://finance.eastmoney.com/a/202607073796836076.html
- 【实】2025 年全部乘用车平均 7.3 年，2025 年底乘用车约 3.2 亿辆（白皮书，自媒体转述，可信度低一档）。凤凰网 https://auto.ifeng.com/c/8olB4GQLDnI
- 【实】国内乘用车销量：2022 年 2103.5 万、2023 年 2192.3 万、2024 年 2260.8 万（中汽协，研报 https://pdf.dfcfw.com/pdf/H3_AP202501171641965011_1.pdf ）；2025 年零售 2374.4 万（乘联分会 https://finance.sina.cn/stock/jdts/2026-01-11/detail-inhfwypt4021253.d.html ）。

车龄分布（2025 年底，按保有量）：

| 车龄 | 占比 | 依据 |
|---|---|---|
| 0–4 年 | 约 28% | 【算】四年销量 8931 万 ÷ 3.2 亿，没扣报废 |
| 4–7 年 | 约 20% | 【算】100% 减去“7 年以上过半”再减上一行，约 20–22% |
| 7–10 年 | 约 23% | 【算】7 年以上约 51% 减 10 年以上约 28% |
| 10 年以上 | 约 28% | 【算】9000 万 ÷ 3.2 亿 |
| 其中 15 年以上 | 5–8% | 【估】没找到来源；路上看到的更少，约 3% |

结论：路上一半以上是 2019 年以前买的车，但它们大多是 2014–2019 年的朗逸、轩逸、哈弗 H6 这一代，不是九十年代的方盒子。`old90` 只能极偶尔出现。

### 3.2 中国：路上的新能源车比保有量占比高一倍
- 【实】高速公路上新能源车占车流：2025 年国庆约五分之一（https://www.ithome.com/0/887/264.htm ）；2026 年春节约 22%（https://www.yzwb.net/news/yw/202602/t20260215_322701.html ）；五一 24%（预测，https://www.news.cn/fortune/20260507/9371d51b6b6443c4a448432b42996160/c.html ）；国庆约 27%，日均 1680 万 / 6280 万辆（https://ithome.com/1/009/031.htm ），路网报告预测 26%（https://www.sohu.com/a/1081712805_601552 ）。都是节假日，平日没查到。
- 【估】大城市路面约 40%（出租、网约车跑得多，且大城市新能源卖得多），县乡约 20%。**没有找到任何城市路面实测数字**，这是中国表里最不确定的一项，合理范围 30–50%。
- 【实】货车：2026 年 5 月 4–10 日高速货车 5165.8 万辆，日均 738 万（https://finance.eastmoney.com/a/202605113732993819.html ）。【算】平日高速总流量约 3550 万辆/日（春节报道说高峰 7100 万约为平日 2 倍），货车约占 21%。游戏高速现在按各车道货车比例和车距折算约 23%，对得上，**不用改**。

### 3.3 中国：老车是哪些
- 【实】2018 年销量前十：朗逸 503,825；轩逸 481,216；五菱宏光 476,538；哈弗 H6 452,552；卡罗拉 374,400；宝骏 510 361,403；捷达 327,685；速腾 309,902；途观 307,896；伊兰特 284,284。https://focus2move.com/?p=46210
- 【实】2016 年卖得最多的是五菱宏光，SUV 是哈弗 H6，轿车有朗逸、速腾、卡罗拉、轩逸、宝来、捷达。https://www.goodcarbadcar.net/2016-china-sales-figures-best-sellers/
- 【实】新车平均车长 4.72 米；SUV 份额 2016 年 38%，现在 56%（乘联分会崔东树）。https://tech.ifeng.com/c/8y4lZc1gM52

### 3.4 颜色
- 【实】全球 2025 新车：白 29%、黑 23%、灰 22%、银 7%、蓝 6%；亚洲黑 26%；欧洲灰 26%、白 25%、黑 22%；北美白 31%、蓝 10%、红 7%。艾仕得，PCI https://www.pcimag.com/articles/114283-axalta-releases-2025-global-automotive-color-popularity-report ；亚洲黄/金 4%、绿 3% https://www.european-coatings.com/news/markets-companies/axaltas-global-automotive-colour-report-white-remains-top-choice/
- 【实】2020 年亚洲新车白色 48%，中国以白、黑为最多，白常为珠光。https://link.springer.com/article/10.1007/s35724-021-0472-4 。2023 年中国白色比 2022 年降了 8（个百分点或百分之，原文没说清）。https://www.collisionrepairmag.com/gains-on-grey-white-remains-most-popular-car-colour-grey-grows-in-popularity-says-axalta-2023-color-report/
- 【实】2025 年中国：灰在升，白在降（巴斯夫，没给百分比）。https://www.basf.com/global/en/media/news-releases/2026/01/p-26-Coat01
- 【没查到】中国单独的颜色百分比：艾仕得原始报告的网站本机不许访问，巴斯夫的百分比在图里读不出。
- 【估】中国路面（老车偏白银，新车偏灰和彩色）：

| | 白 | 黑 | 灰 | 银 | 蓝 | 红 | 棕/金 | 绿 | 橙黄紫粉 |
|---|---|---|---|---|---|---|---|---|---|
| 全部车 | 40 | 21 | 16 | 7 | 5 | 4 | 3 | 2 | 2 |
| 新能源车 | 35 | 17 | 24 | 4 | 6 | 2 | 1 | 6 | 5 |
| 七年以上油车 | 43 | 20 | 9 | 11 | 5 | 6 | 5 | 0 | 1 |

新能源车的灰是带蓝或带绿的浅灰，绿是灰绿、墨绿，紫是很淡的粉紫；不要高饱和。

### 3.5 车牌
中国（只写版式，不抄真实号牌）：
- 蓝牌：440×140 毫米，蓝底白字，省份简称＋字母＋圆点＋5 位。大型车（长 6 米以上或 20 座以上）黄底黑字。【实】https://en.wikipedia.org/wiki/Chinese_abbreviation
- 绿牌（小型新能源）：480×140 毫米，**比蓝牌长 40 毫米**，底色上浅下绿的渐变，黑字，比蓝牌多一位；第一位字母区分纯电（D 起）和非纯电（F）。中间有专用标志。【实】https://www.autohome.com.cn/news/201803/914829.html （“上浅下绿”是常识，网页只写“渐变绿”）
- 大型新能源：省份和字母那一段黄底，其余绿底，区分字母在最后一位。【实】同上维基页。
- 【没查到】字高、边框宽度的标准数值（GA 36-2018 的试读页不含那几页）。

菲律宾：
- 2018 年起汽车牌 390×140 毫米，铝板压字，字体 FE-Schrift，三字母＋四数字，首字母代表地区；摩托和三轮 235×135 毫米，带表示地区的彩色条。私家白底黑字，公共运输黄底黑字，政府白底红字，电动和混动白底绿字。【实】https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_the_Philippines
- 老牌：1981–2014 年白底绿字、三字母＋三数字，2002 年起底纹有纪念碑。十年以上的车还挂这种，是区分老车的好办法。【实】同页。
- 新车正式牌没到前贴黄色临时贴纸（“导通贴纸”）。【实】同页。
- 三轮车、吉普尼、UV Express 面包、出租车都是黄牌。

### 3.6 菲律宾：保有车辆
- 【实】2024 年登记 1456 万辆，汽油 78.7%、柴油 21.2%；纯电 6,697、混动 17,590（统计署，SunStar https://www.sunstar.com.ph/cebu/ph-vehicle-registrations-rise-in-2024-ev-hybrid-uptake-accelerates ）。2023 年 1–9 月登记的摩托和三轮约 847 万（https://statista.com/statistics/1455500/philippines-total-motorcycle-registration ），轿车类约 120 万（https://statista.com/statistics/1460937/philippines-number-of-registered-cars ）。陆运署说实际上还有 2470 万辆没续登记（https://www.sunstar.com.ph/cebu/24m-vehicles-in-ph-unregistered ），所以登记数偏少。
- 【实】马尼拉主干道 2023 年日均 3,634,233 辆：摩托 1,674,646（46.1%）、私家车 1,566,322（43.1%）（MMDA，Top Gear https://www.topgear.com.ph/features/feature-articles/mmda-aadt-report-2023-a2619-20240522 ）；吉普尼 95,659（2.6%，2013 年是 193,221，十年减半，https://visor.ph/traffic/heres-how-metro-manilas-traffic-has-changed-in-the-last-decade/ ）；三轮 33,397（0.9%，https://philstar.com/nation/2024/06/18/2363596/vehicles-ncr-balloon-11-million ）。2025 年总量约 380 万（https://www.philstar.com/headlines/2026/01/24/2503090/more-vehicles-blamed-metro-traffic ）。
- 【实】马尼拉老城奎松大道 2024 年 5 月视频抽样 2,670 辆：两轮 35.6%、轿车 29.3%、传统吉普尼 9.1%、面包 8.2%、公交 6.3%、新式吉普尼 4.1%、货车 4.0%、三轮 3.3%。https://ncts.upd.edu.ph/tssp/wp-content/uploads/2026/02/TSSP2025-21-Revised-Paper.pdf
- 【实】马尼拉以外跨区出行（2019，不计摩托和三轮）：小车 67%、吉普尼 14%、公交 7%、货车 13%（JICA https://openjicareport.jica.go.jp/pdf/12341608_03.pdf ）。
- 【实】传统吉普尼 2023 年初约 18.5 万辆，监管机构当时称六成已更换（https://interaksyon.philstar.com/politics-issues/2023/02/28/244307/as-philippines-scraps-jeepneys-operators-struggle-with-costs/ ）；GMA 2024 年报道是“81% 的公共车辆完成合并登记”，合并不等于换新车，每条线可多到 100 辆传统车、只配 15 辆新式（https://www.gmanetwork.com/news/specials/content/259/philippines-king-of-the-road-yet-to-abdicate/ ）。两说矛盾，按路上所见传统车仍占多数处理。
- 【实】新车销量：2021 年 268,488、2022 年 352,596（https://www.zigwheels.ph/car-news/total-ph-auto-sales-reaches-352596-units-in-2022 ）、2023 年 429,807、2024 年 467,252（https://www.jetro.go.jp/biz/areareports/2025/cb9011b2d868f7f7.html ）、2025 年全行业 491,395（https://www.gmanetwork.com/news/money/companies/974146/over-491-000-vehicles-added-to-ph-roads-in-2025/story ）、2026 年 1–9 月 307,060（会员）/ 340,740（含非会员估计），丰田 49%、三菱 16%，电动化占会员销量 17.7%（https://www.zigwheels.ph/car-news/campi-tma-sept-2026-sales-slide-down-by-10 、https://www.just-auto.com/news/philippine-vehicle-sales-drop-6-in-september/ ）。
- 【实】丰田 2025 年分车型：Vios 27,811、Avanza 24,704、Hilux 23,819、Hiace 20,526、Wigo 19,063、Raize 17,965、Tamaraw 17,542、Innova 16,112、Veloz 13,745、Fortuner 13,089（https://www.carguide.ph/2026/02/heres-your-toyota-2025-sales-breakdown.html ）。三菱：Xpander 28,081、Mirage G4 17,757、L300 14,938、Montero Sport 10,886、Triton 9,170（https://www.topgear.com.ph/news/industry-news/mitsubishi-ph-sales-breakdown-2025-a5361-20260127 ）。
- 【实】摩托：2025 年卖 187 万辆（https://mb.com.ph/2026/02/16/record-19-million-motorcycles-hit-philippine-roads-in-2025 ）；2026 上半年自动挡踏板 70%、载货实用型约 16%、弯梁 11%、街车约 3%（https://mb.com.ph/2026/07/27/gas-prices-push-motorcycle-sales-near-1-million-mark-in-first-half ）。
- 【没查到】菲律宾官方车龄分布。【估】四轮车里 0–5 年约 45%、5–10 年约 25%、10–15 年约 13%、15 年以上约 17%（吉普尼、老 L300、货车占大头）：2021–2026 年已卖约 235 万辆，四轮车登记总数按 400–500 万推算。误差可能有 10 个百分点。
- 【实】颜色，只有福特两种车的分色销量（年份不明）：Ranger 白两种合计 37.1%、灰 12.6%、黑 9.7%、银 7.6%；Everest 白 34.4%、黑 17.9%、灰 17.7%、银 10.8%。https://www.zigwheels.ph/car-feature-stories/here-are-ford-ranger-and-everests-popular-colors?amp=1
- 【估】菲律宾小车路面颜色：白 38、灰 17、黑 16、银 14、红 8、蓝 3、棕/米 2、橙黄 2。面包车几乎只有白和银（丰田 Hiace 手册就这两色：https://content.toyota.com.ph/uploads/vehicles/26/001_26_1765770103898_000.pdf ）。
- 【实】高速公路收费类别 1 是小车、吉普尼、面包、皮卡和 400cc 以上摩托，小摩托不许上。https://www.expressway.ph/road-rules/motorcycle-expressway-rules 。三轮按常识不上高速，页面没写。

### 3.7 日本、法国、美国（以后用）
- 日本：【实】轻自动车以外的乘用车平均 9.44 年（2025 年 3 月，https://www.airia.or.jp/publish/file/syarei_2025.pdf ）；自家用乘用车 6184 万辆（2026 年 3 月，https://www.airia.or.jp/publish/file/kenbetsu_2026.pdf ）。2025 年卖得最多：N-BOX 201,354、Yaris 166,533、Spacia 165,589、Corolla 138,829、Tanto 124,619、Sienta 106,558、Alphard 86,959（https://kuruma-news.jp/post/999457 ）。要做的车：高顶方盒轻自动车（黄牌）、小型两厢、滑门 MPV。轻自动车占保有量的比例没查到能引用的数。
- 法国：【实】2026 年 1 月 1 日 4000 万辆，平均 11.8 年；柴油约 46%、电动 3.5%（https://www.statistiques.developpement-durable.gouv.fr/40-millions-de-voitures-en-circulation-en-france-au-1er-janvier-2026 ）。2025 年销量：Clio 100,101、208 73,092、Sandero 64,399、2008 54,634、C3 41,127、3008 38,603、Renault 5 37,997（https://www.latribuneauto.com/reportages/actualites/16215-la-renault-clio-devant-la-peugeot-208-et-la-dacia-sandero-en-2025-en-france ）。要做的车：四米左右的两厢小车、小型 SUV、厢式面包；大车少，灰色最多。
- 美国：【实】轻型车平均 12.8 年，轿车 14.5、皮卡和 SUV 11.9；2.89 亿辆里轿车不到 1 亿（2025，https://press.spglobal.com/2025-05-21-U-S-Vehicle-Age-Rises-Again-to-12-8-Years-in-2025,-According-to-S-P-Global-Mobility?pubDate=20260920 ）。2025 年销量：F 系列 828,832、Silverado 588,709、RAV4 479,288、CR-V 403,768、Ram 374,059、Sierra 356,218、Camry 316,185（https://www.best-selling-cars.com/usa/2025-full-year-usa-top-10-best-selling-vehicle-models ）。要做的车：全尺寸皮卡、中型 SUV、十年左右的中型轿车。
