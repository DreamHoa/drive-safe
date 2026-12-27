# 2026 年路上真实车型和模型来源（持续更新）

状态：车型、占比、尺寸、特征已定（第三、四节，先看第四节的两张表）。前四辆车的源模型已渲染、看图、打分并选定（第二节 2.1，2026-12-27）。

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

### 2.1 选定的四个（12-27，看过前后 3/4、正后、侧面和灰模近景）

打分：A 近看能当真车；B 十米外能当真车；C 只能当远处的车。

| 做成哪辆 | 源模型 uid | 作者 / 许可 | 面数 | 评分 | 为什么信是本人做的 | 要改的 |
|---|---|---|---|---|---|---|
| 2016–2020 油车轿车（表里的 sedanL） | 9462b07c…（Volvo S90 Recharge，4.96×1.88×1.43） | lazercar / BY | 327 万 | A，全场最好：门、灯、座椅、仪表台全分件 | 写明做了几个月；同一作者还有 Jetta、C40、老奔驰，页面有完整系列，另在自己店里卖 | 去车标、字，尾灯按普通油车样子 |
| 新能源溜背轿车（ev） | a48a8c4a…（Audi e-tron GT，4.99×1.96×1.41，和 SU7 的尺寸几乎一样） | gbarzu / BY | 126 万 | 车身 A | 写明在 Blender 里练习做车；车身是他自己的细分曲面。**尾灯和部分内饰的件名是“2022_Audi_RS_e-tron_GT_Material2”一类，像从别处拿来的，这些件全部不用，自己重做** | 换整条尾灯和车头，去四环、牌照；源文件整车是斜的，前轮打着方向，要摆正 |
| 新能源大 SUV（evsuvL，尺寸同理想 L7） | 65917c52…（Audi Q7 2015，5.05×1.97×1.74） | razor24 / BY | 3.9 万 | B+ | 六辆车三辆摩托一批传，都写 Blender 2.79，做法一致（自定义法线） | 封闭车头、贯穿灯、去行李架和车标 |
| 2017–2022 紧凑 SUV（suv） | 7674a3bd…（Hyundai Tucson 2015，4.48×1.85×1.65） | razor24 / BY | 3.3 万 | B+，曲面很顺 | 同上 | 去车标，灯里加结构 |

以后可以用的（同样是 razor24 / BY）：30bc2e09 Duster（B）、8a651ad1 Ducato 厢式货车（B+，中国和菲律宾的面包车都能用）、8d5fd459 Countryman（B）。备选 0ca0354c CX-5（tnnv，B+）、0a11d748 Tiguan（source5525，B，前杠是改装件）、814cf3f8 Honda e（Xlay3D，小型纯电）。

不用：c0a86cac Model Y 和 5ef9b845 Model 3（来路不明）、c45d77b4 Kamiq GT（RADMATTER12，二十多辆不同品牌、没有说明的搬运号）、1f1dfa0a EQE（百科式说明的搬运号）、a1fedd42 概念 SUV（作者可信但不像路上的车）、a350878d Big SUV（作者自己的设计，太像玩具）。


### 2.2 其他车型的候选（12-27，每个看过前后 3/4 两张图）

| 车型 | uid | 名称 / 作者 / 许可 | 面数 | 评分 | 说明 |
|---|---|---|---|---|---|
| 小型电动车（evhatch） | 814cf3f8… | Honda E / Xlay3D / BY | 194 万 | A− | 作者写明是自己最大的个人项目，内饰完整；圆灯脸偏日系，要换灯 |
| 小型电动车，备选 | 424e21ec… | Nissan Leaf 2018 / yokada000 / BY | 35 万 | B | Fusion 360 照蓝图建；没有内饰，灯是平的 |
| 面包车（van，菲律宾 Hiace 类也能用） | 8a651ad1… | Fiat Ducato / razor24 / BY | 3.5 万 | B+ | 可以直接走 `build/suvs.py` 那套 |
| 老微面，备选 | 5c0007c0… | Suzuki Carry / ProPolyModels / BY | 15 万 | B | 八十年代样子，车头有大字要去掉；只当乡村旧车 |
| 皮卡（pickup） | fffd6f07… | Ford Ranger Raptor / haraldina / BY | 98 万 | B | 作者说做了三周；尾灯是空壳，要自己做 |
| 踏板摩托（moto） | 2205f4e6… | Vino / minghau / BY | 9.6 万 | A− | 有作者的 ArtStation 渲染图；要去掉盾形标 |
| 吉普尼（jeepney） | 0b8bcde5… | Jeepney / maclinmacalindong / BY | 7.4 万 | B− | 造型对；车身贴图带字和标志，要全部重画，近看粗 |
| 三轮出租 | 22f4f16b… | Tuk Tuk / hariharan.htmfx / BY | 11.6 万 | 不合适 | 做得好，但是印度式三轮，中国和菲律宾路上没有 |
| 牵引车头 | 59889032… | Scania / PusztaiAndras / BY | 25 万 | C | 只有车头，正面看着平；现有货车更好 |

没找到能用的：商务车（MPV）、箱式小货车、菲律宾边三轮。这三种要自己建。
不用：f69de131 Sprinter（作者写明“不是无权利限制”，还传 GTA V 物件）、554a6a4d NV200（作者大量上传 NFS 游戏车）、961a60e7 Hilux（164 个杂项的搬运号）、David_Holiday 的全部皮卡。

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

## 四、车队表（第 5 步，2026-12-26）

怎么读：
- 按“对‘这就是 2026 年真实道路’贡献多少”排序，先做前面的。
- 参考车型**只用来定比例和车身线条**，游戏里不出现车标、车名、字母尾标。
- 尺寸单位毫米，长×宽（不含后视镜）×高 / 轴距。尺寸来自网页，出处在 4.4。
- 占比 = 普通小车流里的份额（高速 / 城市 / 乡村，三列各自合计 100）。大货车、公交由车道自己加，不算在内。**占比全部是【估】**，依据见 4.3。
- 外观特征是我按这些车的公开样子写的。除注明“页面写了”的以外，没有逐条查证来源；建模时请对着实车照片核对一遍。

### 4.1 中国 12 种

| 序 | 代号 | 类别、年代 | 比例参考 | 尺寸 / 轴距 | 高速 | 城市 | 乡村 |
|---|---|---|---|---|---|---|---|
| 1 | evsuv | 新能源溜背中型 SUV，2021–2026 | Model Y 2025 款 | 4797×1920×1624 / 2890 | 6 | 7 | 3 |
| 2 | suv | 燃油紧凑 SUV，2016–2022 | 第三代哈弗 H6（同类：CR-V、途观、奇骏） | 4653×1886×1730 / 2738 | 24 | 20 | 24 |
| 3 | sedan | 燃油紧凑三厢，2014–2022 | 轩逸 2020 款（同类：朗逸、卡罗拉、速腾） | 4641×1815×1450 / 2712 | 22 | 21 | 27 |
| 4 | ev | 新能源溜背轿车，2020–2026 | Model 3 2024 款；大一号照小米 SU7 | 4720×1848×1442 / 2875；4997×1963×1455 / 3000 | 5 | 6 | 2 |
| 5 | phsuv | 插混家用 SUV，2021–2026 | 宋 PLUS DM-i | 4775×1890×1670 / 2765 | 6 | 6 | 5 |
| 6 | phsedan | 插混三厢，2021–2026（也当网约车、出租） | 秦 PLUS DM-i | 4765×1837×1495 / 2718 | 3 | 6 | 3 |
| 7 | evhatch | 小型纯电两厢，2021–2026 | 吉利星愿（同类：新海鸥 4205×1810×1570 / 2650） | 4135×1805×1570 / 2650 | 2 | 7 | 3 |
| 8 | evsuvL | 大型增程 SUV，2022–2026 | 理想 L6 | 4925×1960×1735 / 2920 | 5 | 4 | 1 |
| 9 | sedanL | 燃油中大型三厢，2015–2022 | 帕萨特 2019 款（同类：凯美瑞、雅阁、A6L） | 4933×1836×1469 / 2871 | 14 | 11 | 8 |
| 10 | mpv | 商务和家用大 MPV，2017–2026 | 腾势 D9；老一点照 GL8 | 5250×1960×1900 / 3110；5203×1878×1805 / 3088 | 8 | 6 | 4 |
| 11 | van | 微面，2013–2020 | 五菱宏光 S | 4420×1685×1755 / 2720 | 5 | 3 | 17 |
| 12 | mini | 微型电动车，2020–2026 | 宏光 MINIEV 2024 款 | 3256×1510×1578 / 2190 | 0 | 3 | 3 |

合计：高速 100、城市 100、乡村 100。其中新能源：高速约 29、城市约 40、乡村约 21（7 种新能源加大约四分之一的 mpv）。
旧车：第 2、3、9 种里拿出一小部分换成 2008–2013 年的旧样子（高速 3%、城市 3%、乡村 8%）；九十年代的 `old90` 高速和城市不超过 0.3%，乡村不超过 1%。

一眼认出的特征（后 = 从后面看，前 = 从前面看，镜 = 后视镜里）：

1. **evsuv**：后：整条横贯红灯，光是从凹槽里反射出来的，柔、匀、看不到灯珠；后窗很斜，车尾短而高，无后雨刷。前：没有格栅，车头光滑，一条细白灯带横贯，大灯小而低，藏在下面。镜：矮、宽、圆，一条细白线。侧：拱形车顶，黑色窗框，隐藏或平齐门把手，19 寸低风阻轮，离地低。色：白 38、灰 24、黑 20、蓝 8、红 6、银 4。
2. **suv**：后：横贯红灯条（H6，页面写了）或两侧竖直 C 形灯，中部黑色饰条，两个尾部装饰排气口，有后雨刷。前：六边形大格栅占半张脸（页面写了），大灯和格栅连成一线。镜：高、方，大黑格栅加两只扁眼。侧：黑色轮拱和下护板，银色行李架，18 寸双色轮。蓝牌。色：白 44、黑 19、灰 11、银 7、红 7、棕 6、蓝 6。
3. **sedan**：后：三厢轮廓清楚，尾灯横向两段、不贯通，镀铬条在牌照上方。前：横条镀铬格栅，大灯向后斜。镜：矮、窄、普通，两只黄白或白色的灯。侧：15–16 寸小轮毂，胎壁厚，车窗下沿有镀铬线，门把手外露。漆面发旧，有轻微划痕和灰。蓝牌。色：白 46、黑 14、银 14、灰 9、棕金 8、红 5、蓝 4。
4. **ev**：后：车尾短，溜背到底，小鸭尾，尾灯细，C 形（Model 3）或横贯环形（SU7）。前：没有格栅，车头很低，灯细长或水滴形。镜：贴地、宽、扁，两只细眼。侧：黑顶或全景玻璃顶，隐藏门把手，19–20 寸大轮，前轮离前门远。绿牌。色：灰 25、白 28、黑 18、蓝 11、绿 7、紫粉 5、红 4、银 2。
5. **phsuv**：后：横贯灯条，两端是有节的“中国结”式红灯，中间一行字（改成空白饰条）。前：大嘴横条格栅，大灯和镀铬“胡须”连起来。镜：中等高，圆润。侧：19 寸双色轮，悬浮式车顶（后柱涂黑一截）。绿牌（F 类）。色：白 38、灰 27、黑 16、蓝 8、绿 6、红 5。
6. **phsedan**：后：横贯灯条（页面写了），三厢，尾巴略翘。前：大嘴格栅或封闭嘴，灯细。镜：像普通三厢，但灯是白色细线。侧：16–17 寸封闭感轮，比油车略高。出租和网约车多为白色。绿牌。色：白 48、灰 22、黑 14、银 6、蓝 6、绿 4。
7. **evhatch**：后：短、圆、高，左右两块圆角小灯或细横条，后窗小。前：圆脸，两只大圆角灯，没有格栅。镜：小、圆、像玩具。侧：轮子贴着四个角，15–17 寸轮，双色车顶。绿牌。色：白 25、米 15、淡绿 16、粉紫 14、灰 14、黑 8、蓝 5、黄 3。
8. **evsuvL**：后：一整条直线灯横贯，车尾像盒子，直上直下。前：车头像墙，一整条弧形或直线白灯带横贯，下方两只小方灯，封闭格栅。镜：又高又宽，一条横光，压迫感强。侧：平顶、大窗、隐私玻璃，20–21 寸大轮，车顶前方有一个小激光雷达鼓包。绿牌。色：灰 30、黑 28、白 24、绿 8、银 6、蓝 4。
9. **sedanL**：后：横贯镀铬条或灯条，双边排气饰口，三厢修长。前：宽格栅从灯到灯，镀铬多。镜：低而宽，灯和格栅连成一条。侧：17–18 寸多辐轮，长车门，镀铬窗框。蓝牌。色：黑 42、白 32、灰 12、棕 6、银 4、蓝 4。
10. **mpv**：后：大平背，竖灯或横贯灯，后窗大而深色。前：巨大的竖条或点阵格栅，镀铬多。镜：像一面会动的墙，格栅占满。侧：长方盒子，滑门轨道，第三排长窗，17–18 寸轮显得小，双色车身。D9 多绿牌，GL8 蓝牌。色：黑 46、白 27、灰 13、棕金 8、紫 6。
11. **van**：后：竖长的小尾灯，平后背掀门，黑色塑料保险杠，常有泥。前：短鼻子，小格栅，灯是普通卤素黄光。镜：窄而高，像立着的盒子。侧：14 寸小钢圈，离地高，滑门，前轮在座椅前面一点。蓝牌，旧、脏、有凹痕。色：银 40、白 34、灰 10、棕 9、红 5、蓝 2。
12. **mini**：后：几乎是正方块，两只小灯，没有后备箱感。前：两只圆形日行灯圈（页面写了），假格栅。镜：极小极高，轮距窄。侧：12–13 寸小轮，两门或四门，双色车顶。绿牌。城市和县乡才有，高速给 0（没查规定，按常理）。色：白 27、粉 14、淡绿 16、米黄 14、蓝 10、灰 10、黑 9。

车道自带的大车（不算在 100 内）：
- 半挂牵引车 + 挂车：法规上限全长 17,100×2,550×4,000（https://codeofchina.com/standard/GB1589-2016.html ）。高速货车流里最多、现在游戏里没有（只有 9.6 米的 `truck`）。平头高驾驶室，红、白、蓝，黄牌；尾部红白反光条、防撞梁、脏。**建议补一种**，对“真实中国高速”的贡献排得进前六。
- 二轴货车（栏板、平板、自卸）：上限按总质量 6,000–9,000；三轴 11,000–12,000。现有 `flatbed` 9.6 米要画成三轴才合规。
- 轻卡（蓝牌，6 米内）：城市和乡村比九米货车常见，尺寸上限同上页“3.5 吨以下 6,000”。

### 4.2 菲律宾 12 种

“城市”按马尼拉这类大城市的主干道，“乡村”按省道，“高速”按收费高速。

| 序 | 代号 | 类别、年代 | 比例参考 | 尺寸 / 轴距 | 高速 | 城市 | 乡村 |
|---|---|---|---|---|---|---|---|
| 1 | moto | 小踏板和弯梁摩托，2015–2026 | Honda Click 125；大一号照 Yamaha NMAX | 1919×679×1062 / 1280；1935×740×1200 / 1340 | 0 | 44 | 42 |
| 2 | jeepney | 传统吉普尼，车龄 15–40 年 | 22 座实测平均 | 6737×1776×2079 / 没查到 | 1 | 4 | 4 |
| 3 | tricycle | 边三轮，2005–2026 | 边斗实测平均 + 125 载货摩托 | 边斗 1620×1040×1300（含第三轮）；摩托长 1904、宽 754；整车约 2000×1550×1600【估】 | 0 | 4 | 14 |
| 4 | mpvS | 七座小 MPV，2018–2026 | Mitsubishi Xpander（同类：Avanza、Veloz、Ertiga） | 4595×1750×1750 / 2775 | 21 | 9 | 6 |
| 5 | sedanS | 小三厢，2013–2026（也当出租） | Toyota Vios 现款；三菱 Mirage G4 | 4420×1730×1475 / 2550；4305×1670×1515 / 没查到 | 17 | 11 | 5 |
| 6 | pickup | 中型皮卡，2015–2026 | Toyota Hilux Conquest 2021 | 5325×1900×1845 / 3085 | 15 | 5 | 7 |
| 7 | ppv | 皮卡底盘七座 SUV，2016–2026 | Toyota Fortuner（同类：Montero Sport、Everest） | 4795×1855×1835 / 2745 | 17 | 7 | 4 |
| 8 | hiace | 面包车，2006–2026（UV Express、旅游、私用） | Toyota Hiace 现款（老款平头，另做） | 5265×1950×1990 / 3210；长轴高顶 5915×1950×2280 / 3860 | 11 | 4 | 4 |
| 9 | fbvan | 平头小货厢客两用，1990–2026 | Mitsubishi L300；新的照 Toyota Tamaraw | 4440×1695×1915 / 2350；5300×1800×1800 / 3085 | 6 | 3 | 7 |
| 10 | hatchS | 小两厢和小跨界，2014–2026 | Toyota Wigo；Toyota Raize | 3760×1665×1515 / 2525；4030×1710×1605 / 没查到 | 7 | 5 | 3 |
| 11 | suvC | 紧凑城市 SUV（中国品牌插混和油车为主），2019–2026 | BYD Sealion 6（和中国表第 5 种同一形状） | 4775×1890×1670 / 2765 | 4 | 3 | 1 |
| 12 | modjeep | 新式吉普尼（小巴），2018–2026 | 二类车型标准；底盘参考 Isuzu NLR77 | 7000×2350，车内高 1750；整车高没查到，约 2900【估】 | 1 | 1 | 3 |

合计：高速 100、城市 100、乡村 100。

一眼认出的特征：
1. **moto**：前：V 形或双眼 LED 灯，黄白光白天也亮；后：细尾灯、长挡泥板、小牌（235×135）。骑手穿短裤拖鞋或雨衣，全盔或半盔，外卖箱、网约车头盔、后座带人。常从两车中间穿、在红灯前挤成一排。七成是踏板车【实】。色：黑 35、红 18、蓝 14、灰 14、白 12、其他 7。
2. **jeepney**：前：竖条直格栅，两只圆灯（常有四只），引擎盖上有装饰，前窗两片平玻璃，上方横额写路线（游戏里写编的地名）。后：没有门，后部敞口，踏板上站人，两侧长条窗敞开挂塑料帘。侧：不锈钢本色或手绘彩条，后轮靠后，外伸长。冒黑烟，随处停。黄牌。色：不锈钢银 45、彩绘（红、蓝、黄、绿底）55。
3. **tricycle**：摩托右边挂边斗（菲律宾靠右行，边斗在右【常识】），边斗有自己的顶篷和前挡风，铁皮焊的，前圆或平，车尾写编号；后面看：左边骑手露出半个，右边一块方铁皮背板，一个小反光片。慢，30 公里左右，贴右边走。黄牌。色：同一镇同一色，绿 30、蓝 25、红 20、黄 15、白 10。
4. **mpvS**：后：L 形竖向尾灯，后窗平直；前：X 形粗镀铬前脸，日行灯在上、大灯在下；镜：下半张脸像大嘴；侧：长车顶、三排窗、17 寸轮、离地高 20 厘米上下。色：白 36、灰 20、黑 16、银 13、红 9、棕 6。
5. **sedanS**：后：三厢短尾、横向尾灯；前：下部大黑嘴；镜：窄、矮、小；侧：14–15 寸小轮，车窗贴很深的膜（菲律宾几乎每辆都贴【常识】）。出租车是白车身，车顶有灯，黄牌。色：白 38、银 18、红 13、黑 12、灰 14、蓝 5。
6. **pickup**：后：竖长尾灯，尾板大平面（不留字），粗后杠；前：大梯形格栅，粗黑包围；镜：高、宽、灯高，容易晃眼；侧：双排座加短货斗，黑色轮拱，18 寸轮，常加货斗盖或防滚架，常载人载货。色：白 37、灰 16、黑 16、银 13、橙 6、红 6、蓝 6。
7. **ppv**：后：细横灯、中间镀铬连条、后窗包到侧面；前：两层格栅、细长大灯，后加 LED 灯；镜：高大、黑膜；侧：后窗下沿突然上折，踏板，18 寸轮。抢道、紧跟的常是它。色：白 35、黑 26、灰 18、银 12、棕 5、红 4。
8. **hiace**：后：大平背、两侧竖长灯、大后窗贴膜；前：现款有短鼻子，老款平头；镜：高白墙；侧：右侧滑门，长窗。UV Express 黄牌、车身有编号。色：白 62、银 33、黑 5。
9. **fbvan**：前：平头、两只方灯、黑塑料杠，九十年代的脸现在还在新车上；后：铝皮或白铁方箱，双开门或掀门，两只小灯装在下杠；侧：12–14 寸小轮，箱体比驾驶室高，常超载。色：白 78、银铝 12、蓝 6、其他 4。
10. **hatchS**：后：短尾、小灯；前：大黑嘴；侧：14–17 寸轮、双色顶（跨界款）；镜：小、圆。色：白 26、红 18、灰 16、黄橙 14、银 13、黑 8、蓝绿 5（手册确有橙、黄、青色）。
11. **suvC**：同中国第 5 种，但挂白底黑字或白底绿字牌，右侧通行、左舵。色：白 34、灰 26、黑 20、蓝 8、绿 6、红 6。
12. **modjeep**：前：平面大挡风玻璃，上方 LED 路线屏；后：大平背、小窗、竖灯；侧：右侧一扇客门，封闭车窗，有空调；整车方盒，双后轮。黄牌。色：白底加合作社彩条 70、蓝 12、绿 10、红 8。

车道自带的大车（不算在 100 内）：六轮厢货（Isuzu NLR77 长 6,020、轴距 3,345、驾驶室高 2,190）、三轴和半挂、省际大巴。马尼拉以外跨区车流里货车 13%、客车 7%（2019，不计摩托三轮【实】）。建议菲律宾高速货车 13–15%、大巴 5–7%；乡村货车 8%、大巴 4%（已含摩托稀释，【估】）；城市货车 4%、公交 3–6%。

### 4.3 占比怎么来的
- 中国：以“7 年以上过半”（3.1）和“高速新能源约 27%”（3.2）为两根桩子。油车按 2018 年前十和现在保有量的样子分给紧凑三厢、SUV、中大型三厢、微面；新能源按 2025–2026 年累计销量分（宋、Model Y、元 UP、星愿、MINIEV、海鸥、SU7，见第一节）。微面在乡村加倍，中大型三厢和大 MPV 在高速加倍，微型车只给城市和县乡，这三处是判断，没有计数数据。
- 菲律宾：城市按 MMDA（摩托 46%、小车 43%、吉普尼 2.6%、三轮 0.9%）和奎松大道抽样（两轮 36%、吉普尼 9% + 4%、三轮 3%）取中间；小车内部按 2025 年丰田、三菱分车型销量和前几年存量分。高速去掉小摩托和三轮后重新归一。**乡村没有任何包含摩托和三轮的实测数据**，三轮 14% 是判断，合理范围 8–25%。

### 4.4 尺寸出处
中国：Model Y https://carexpert.com.au/car-news/2025-tesla-model-y-motor-and-battery-specs-detailed ；H6 https://www.autohome.com.cn/news/202008/1027990.html ；轩逸 https://www.autohome.com.cn/448/16403/44/Section.html ；Model 3、SU7 https://www.evspecifications.com/en/comparison/2b0e83f5 ；宋 PLUS https://db.auto.sohu.com/model_6396 ；秦 PLUS https://www.autohome.com.cn/news/202012/1081984.html ；星愿、海鸥 https://auto.ifeng.com/c/8xhx5FBR4k2 ；理想 L6 https://www.autohome.com.cn/ask/22233753.html （另一页写长 4935）；帕萨特 https://db.auto.sohu.com/trim_142781/ ，轴距 https://www.autohome.com.cn/ask/25170983.html ；D9 https://detail.zol.com.cn/ProductComp_param_2163578.html ；GL8 https://www.autohome.com.cn/166/16119/44/Section.html ；宏光 S https://db.auto.sohu.com/model_4122 ；MINIEV https://www.autohome.com.cn/news/202409/1300500.html
菲律宾：Click、NMAX https://www.zigwheels.ph/compare-motorcycles/honda-click-125i-vs-yamaha-nmax ；吉普尼 https://wctrs-society.com/wp-content/uploads/abstracts/lisbon/general/01306.pdf ；边斗 https://easts.info/on-line/journal_06/3151.pdf ；TMX125 https://www.carmudi.com.ph/new-motorcycles/honda/tmx125-alpha/specifications ；Xpander https://www.expressway.ph/cars/mitsubishi/xpander ；Vios、Mirage G4 https://zigwheels.ph/compare-cars/mitsubishi-mirage-g4-vs-toyota-vios?amp=1 ；Hilux https://auto.yugatech.com/vehicle/toyota-hilux-2-8-conquest-4x4-m-t-2021/ ；Fortuner https://www.carexpert.com.au/toyota/fortuner/2025/exterior-and-dimensions ；Hiace https://content.toyota.com.ph/uploads/vehicles/26/001_26_1765770103898_000.pdf ，长轴 https://www.carexpert.com.au/toyota/hiace/2024/commuter/exterior-and-dimensions ；L300、Tamaraw https://www.zigwheels.ph/compare-cars/mitsubishi-l300-vs-toyota-tamaraw ；Wigo https://content.toyota.com.ph/uploads/vehicles/51/001_51_1777963943302_000.pdf ；Raize https://content.toyota.com.ph/uploads/vehicles/39/001_39_1784630502338_000.pdf ；Sealion 6 https://auto.yugatech.com/vehicle/byd-sealion-6-dm-i-2024/ ；新式吉普尼 https://www.carmudi.com.ph/journal/check-out-the-standard-dimensions-and-features-of-the-modern-jeepney/ ；NLR77 https://www.autodeal.com.ph/cars/isuzu/n-series/nlr77-h-blue-power

### 4.5 给 traffic.js 的建议（只是建议，文件没动）

**方案 A：不加新车型，今天就能换。** 把所有新能源（含新能源 SUV）都放进 `ev`，免得 SUV 全是油车时新能源比例掉下去：

```
hwy:   { sedan: 36, suv: 24, hatch: 2,  mpv: 13, ev: 25, old90: 0.3 }
city:  { sedan: 29, suv: 20, hatch: 10, mpv: 9,  ev: 26, taxi: 6, old90: 0.3 }
rural: { sedan: 35, suv: 24, hatch: 6,  mpv: 21, ev: 14, old90: 1 }
```

对应：sedan = 3+9；suv = 2；hatch = 7+12；mpv = 10+11；ev = 1+4+5+6+8（城市从 sedan 和 ev 各让 3 给出租）。
最大的两处改动：城市出租车从 17 降到 6（现在每六辆就有一辆出租，太多；6 是【估】，没查到计数）；old90 从 1/1/4 降到 0.3/0.3/1。

**方案 B：新车型做好以后。** 键名用 4.1 的代号，权重直接用表里三列；城市出租 6 从 phsedan 让 3、sedan 让 3；old90 同上。做的顺序就是表的顺序，每做好一种，就把它的权重从 A 里对应的键挪出来。

**FAST（高速上 150–180 从后面上来的）**：没有数据，按动力和常见的开法【估】。
- 现有键：`{ sedan: 38, ev: 32, suv: 24, mpv: 6 }`
- 新键：`{ sedanL: 34, ev: 22, evsuv: 14, suv: 14, evsuvL: 10, mpv: 6 }`
- 不要放进来：evhatch、mini、van、phsedan、old90。

**SIZE 建议（米，长、宽）**：evsuv [4.80, 1.92]、suv [4.65, 1.89]、sedan [4.64, 1.82]、ev [4.72, 1.85]、phsuv [4.78, 1.89]、phsedan [4.77, 1.84]、evhatch [4.14, 1.81]、evsuvL [4.93, 1.96]、sedanL [4.93, 1.84]、mpv [5.25, 1.96]、van [4.42, 1.69]、mini [3.26, 1.51]。
菲律宾：moto [1.92, 0.70]、jeepney [6.74, 1.78]、边三轮 [2.0, 1.55]（现有的 tricycle 2.9×1.2 是中国的载货三轮，形状不同，菲律宾要另起一个键名）、mpvS [4.60, 1.75]、sedanS [4.42, 1.73]、pickup [5.33, 1.90]、ppv [4.80, 1.86]、hiace [5.27, 1.95]、fbvan [4.44, 1.70]、hatchS [3.76, 1.67]、suvC [4.78, 1.89]、modjeep [7.0, 2.35]。
菲律宾用同样写法另设一张表，权重直接取 4.2 的三列。

**颜色**：现在 COLORS 十种等概率，等于白 20%、黑 20%，另有四成是红、蓝、米、墨绿。真实路面黑白灰银合计约 84%【估】。建议按 3.4 的权重表抽，或按 4.1 每种车自己的颜色表抽。

## 五、缺口

| 缺什么 | 影响 | 怎么补 |
|---|---|---|
| 商务车、箱式小货车、菲律宾边三轮没有合格的源模型 | 只能继续用现有的旧模型 | 自己建，或在 Objaverse 之外找 |
| 城市路面新能源比例，没有实测 | 城市占比表误差可能到 10 个点 | 数一段近期城市路口的公开视频 |
| 中国单独的颜色百分比 | 白、灰权重是估的 | 打开艾仕得或巴斯夫年度报告的图 |
| 菲律宾省道含摩托、三轮的计数 | 乡村表是判断 | 公路部（DPWH）的分车型年均日交通量 |
| 菲律宾车龄分布 | 老车多少是估的 | 陆运署年报 |
| 出租车份额（两国） | 城市 6% 是估的 | 市交通年报 |
| 中国蓝牌、绿牌的字高和边框 | 近看车牌的字形比例 | GA 36-2018 第 5 章 |
| 轴距：传统吉普尼、Mirage G4、Raize；新式吉普尼整车高 | 做模型时要量照片 | 厂家规格页 |
| 外观特征没有逐条对照照片 | 灯形可能有小错 | 建模时对着实车照片看 |
