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
