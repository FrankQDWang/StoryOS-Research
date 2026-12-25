# fixtures 清单

由 `check_fixtures.py` 生成。字数是中文字符数：只计汉字，不计标点、数字、字母和空白。

## 检查结果

全部通过，没有未达标项。

- 六套素材包的作者素材都在 800–1300 字之内，隐藏参考表字段齐全。
- 两部中等规模作品各 6 章，每章 2500–3500 字，合计 1.6–2 万字。
- 长篇 8 章手写核心章节每章 2500–3200 字，28 章机械扩充章节每章 2700–3000 字。
- 全部 JSON 可解析，全部文件是 UTF-8。
- 隐藏事实表的每一条 `quote` 都能在对应章节里原样找到。
- `order.json` 共 36 章 4 卷，核心章节在第 1、2、5、9、14、20、27、36 章。
- 正文文件第一行是章名，此后每段一行、段间空一行，没有 Markdown 标记。

## 文件

| 文件 | 字数 | 类型 |
| --- | --- | --- |
| `kits/xiuxian.author.md` | 832 | 素材包·作者素材 |
| `kits/xiuxian.hidden.json` | 881 | 素材包·隐藏参考表 |
| `kits/dushi.author.md` | 946 | 素材包·作者素材 |
| `kits/dushi.hidden.json` | 877 | 素材包·隐藏参考表 |
| `kits/xuanyi.author.md` | 1125 | 素材包·作者素材 |
| `kits/xuanyi.hidden.json` | 1016 | 素材包·隐藏参考表 |
| `kits/kehuan.author.md` | 961 | 素材包·作者素材 |
| `kits/kehuan.hidden.json` | 838 | 素材包·隐藏参考表 |
| `kits/yanqing.author.md` | 954 | 素材包·作者素材 |
| `kits/yanqing.hidden.json` | 867 | 素材包·隐藏参考表 |
| `kits/jiakong.author.md` | 961 | 素材包·作者素材 |
| `kits/jiakong.hidden.json` | 904 | 素材包·隐藏参考表 |
| `works/medium-xuanyi/ch01.txt` | 2701 | 中等规模作品·正文 |
| `works/medium-xuanyi/ch02.txt` | 2701 | 中等规模作品·正文 |
| `works/medium-xuanyi/ch03.txt` | 2684 | 中等规模作品·正文 |
| `works/medium-xuanyi/ch04.txt` | 2639 | 中等规模作品·正文 |
| `works/medium-xuanyi/ch05.txt` | 2828 | 中等规模作品·正文 |
| `works/medium-xuanyi/ch06.txt` | 2698 | 中等规模作品·正文 |
| `works/medium-xuanyi/facts.hidden.json` | 20 | 隐藏事实表（此行数字为条数） |
| `medium-xuanyi 合计` | 16251 | 中等规模作品·六章合计 |
| `works/medium-yanqing/ch01.txt` | 2654 | 中等规模作品·正文 |
| `works/medium-yanqing/ch02.txt` | 2690 | 中等规模作品·正文 |
| `works/medium-yanqing/ch03.txt` | 2752 | 中等规模作品·正文 |
| `works/medium-yanqing/ch04.txt` | 2715 | 中等规模作品·正文 |
| `works/medium-yanqing/ch05.txt` | 2907 | 中等规模作品·正文 |
| `works/medium-yanqing/ch06.txt` | 3189 | 中等规模作品·正文 |
| `works/medium-yanqing/facts.hidden.json` | 20 | 隐藏事实表（此行数字为条数） |
| `medium-yanqing 合计` | 16907 | 中等规模作品·六章合计 |
| `works/long-jiakong/core01.txt` | 2716 | 长篇·手写核心章节 |
| `works/long-jiakong/core02.txt` | 2793 | 长篇·手写核心章节 |
| `works/long-jiakong/core03.txt` | 2911 | 长篇·手写核心章节 |
| `works/long-jiakong/core04.txt` | 2640 | 长篇·手写核心章节 |
| `works/long-jiakong/core05.txt` | 2892 | 长篇·手写核心章节 |
| `works/long-jiakong/core06.txt` | 2728 | 长篇·手写核心章节 |
| `works/long-jiakong/core07.txt` | 3010 | 长篇·手写核心章节 |
| `works/long-jiakong/core08.txt` | 2800 | 长篇·手写核心章节 |
| `works/long-jiakong/fill01.txt` | 2778 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill02.txt` | 2758 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill03.txt` | 2786 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill04.txt` | 2769 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill05.txt` | 2756 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill06.txt` | 2736 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill07.txt` | 2774 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill08.txt` | 2761 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill09.txt` | 2734 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill10.txt` | 2741 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill11.txt` | 2791 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill12.txt` | 2744 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill13.txt` | 2738 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill14.txt` | 2732 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill15.txt` | 2794 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill16.txt` | 2761 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill17.txt` | 2758 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill18.txt` | 2736 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill19.txt` | 2771 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill20.txt` | 2826 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill21.txt` | 2792 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill22.txt` | 2760 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill23.txt` | 2786 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill24.txt` | 2779 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill25.txt` | 2811 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill26.txt` | 2776 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill27.txt` | 2754 | 长篇·机械扩充章节 |
| `works/long-jiakong/fill28.txt` | 2762 | 长篇·机械扩充章节 |
| `works/long-jiakong/order.json` | 36 | 章节顺序（此行数字为章数） |
| `works/long-jiakong/facts.hidden.json` | 36 | 隐藏事实表（此行数字为条数） |
| `works/long-jiakong/MANIFEST.md` | 1027 | 长篇·清单 |
| `works/long-jiakong/expand.py` | 6619 | 长篇·扩充脚本 |
| `works/long-jiakong 手写合计` | 22490 | 长篇·8 章合计 |
| `works/long-jiakong 扩充合计` | 77464 | 长篇·28 章合计 |
| `works/long-jiakong 全书合计` | 99954 | 长篇·36 章合计 |
| `check_fixtures.py` | 315 | 检查脚本 |
