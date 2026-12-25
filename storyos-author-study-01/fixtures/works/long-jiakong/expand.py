#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Mechanical expansion of the long work "Yi Huo" (fixtures/works/long-jiakong).

This script writes 28 filler chapters (fill01.txt .. fill28.txt), order.json
and MANIFEST.md into its own directory. The 8 core chapters (core01.txt ..
core08.txt) are hand-written and this script only reads them.

The filler chapters exist for scale and performance tests only. They are
assembled from sentence templates and word lists. They state no hard facts
(no ages, no kinship, no deaths, no dates, no head counts), so they cannot
contradict the core chapters.

The output is deterministic: the random seed is fixed.

Usage: python3 expand.py
"""
import json
import random
import re
from pathlib import Path

SEED = 20261225
HERE = Path(__file__).resolve().parent
CJK = re.compile(r"[\u4e00-\u9fff]")
MIN_CJK, MAX_CJK = 2720, 2980

# Words that would create a hard fact or contradict a core chapter.
BANNED = ["岁", "死", "儿子", "女儿", "父亲", "母亲", "雪", "爹", "兄", "妻", "葬", "年纪"]

CN_NUM = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"]


def cn_number(n):
    """Chinese numeral for 1..99."""
    if n <= 10:
        return CN_NUM[n]
    tens, ones = divmod(n, 10)
    head = "十" if tens == 1 else CN_NUM[tens] + "十"
    return head + (CN_NUM[ones] if ones else "")


def cjk_len(text):
    return len(CJK.findall(text))


# ---------------------------------------------------------------- word lists

TIMES = [
    "天刚放亮的时候", "日头爬上东边土梁的时候", "晌午前后", "过了午", "日头偏西的时候",
    "掌灯时分", "起更以后", "后半夜", "鸡叫头遍的时候", "天擦黑的时候", "辰时光景",
    "申时前后", "日头升到一竿高的时候", "黄昏",
]

WEATHER = [
    "风从北边刮过来，带着土腥气", "天阴得很匀，没有一丝云缝", "日头明晃晃的，却不暖",
    "地上结了一层薄霜，踩上去沙沙地响", "起了雾，十步以外看不清人",
    "落了几点冷雨，没有湿透地皮就停了", "天蓝得发硬，一只鹰在高处一动不动地悬着",
    "风停了，四下里静得能听见草叶子响", "西边堆着铅灰色的云，压得很低",
    "露水很重，衣襟摸上去是潮的", "风一阵紧一阵慢，把地上的干草叶子卷得老高",
    "云走得很快，地上的影子一明一暗", "天色发黄，像是远处起了沙",
    "日头叫一层薄云遮着，只剩一个白晃晃的圆盘",
]

WEATHER_COLD = [
    "路边的水洼结了薄冰", "呵出来的气在胡茬上凝成了白霜", "风硬得像刀背",
    "天色铅灰，云压得比前一日更低", "冻硬了的车辙硌得马蹄打滑",
]

WEATHER_SALT = [
    "风里卷着白色的碱末，打在脸上发涩", "日头照在碱壳上，白得晃眼",
    "起了风沙，天和地混成一个颜色",
]

EFFECTS = [
    "马走不快", "草料容易受潮", "路倒是好走", "远处的东西看着比平日近",
    "人的精神也跟着短了一截", "最宜赶路", "火不好生", "声音传得格外远",
    "手指头伸出来一会儿就僵了", "连牲口都懒得抬头",
]

SMELLS = ["干草", "土", "烟", "牲口", "霜", "碱", "湿木头", "马汗", "炭火", "陈年的麦秸"]

OBJECTS = [
    "马鞍", "肚带", "笼头", "嚼子", "水囊", "火镰", "干粮袋", "毡毯", "皮绳", "风灯",
    "铁锅", "木勺", "草料筐", "马刷", "蹄铁", "油布", "麻绳", "陶罐", "铜盆", "竹筐",
    "斗笠", "蓑衣", "绑腿", "针线包", "鞍垫", "马鞭", "搭裢", "木碗",
]

DETAILS = [
    "磨得发亮", "裂了一道细口", "补过两回", "沾着干泥", "让手汗浸成了深色",
    "边上起了毛", "有一股烟火气", "棱角都磨圆了", "还算结实", "该上油了",
    "系绳换过新的", "摸上去又硬又凉", "颜色褪了大半", "针脚已经松了",
]

HORSE_ACTS = [
    "打了个响鼻", "甩了甩尾巴", "低头去嗅地上的草根", "把耳朵转向来路",
    "用前蹄轻轻刨了两下地", "安安静静地嚼着料", "抖了抖鬃毛", "在原地踏了几步",
    "把头搭在槽沿上，半闭着眼", "喷出两道长长的白气",
]

FOODS = [
    "粟米粥", "烙饼", "盐菜", "炒面", "干酪", "煮豆子", "羊骨汤", "蒸饼", "酸浆水",
    "腌萝卜", "胡麻饼", "糜子饭", "荞面疙瘩", "热汤饼",
]

TOPICS = [
    "今年的草料比去年贵", "盐价又涨了", "北边的羊比往年瘦", "河里的水比去年浅",
    "今年秋天来得早", "好皮子越来越难收", "麦子收得还算过得去", "夜里的狼比往年叫得勤",
    "骡子比马耐走", "铁器的价钱一年一个样", "新打的井出水不旺",
    "柴禾要走到很远的地方才砍得到", "今年的胡麻结得稀", "城里的面比乡下的白，也比乡下的贵",
    "路上的车辙比往年深", "好的鞍匠越来越少", "今年的霜下得比往年早",
]

CITY_TOPICS = [
    "街上的粮价涨了", "铁匠坊日夜不歇地打东西", "马市上的好马都叫军里挑走了",
    "南门查得比前些日子更紧", "军户巷里的人说话都压着嗓子", "药铺里的金疮药卖空了",
    "西市收摊比往常早", "城墙上添了灯",
]

NIGHT_SOUNDS = [
    "远处有狗叫了几声，又歇了", "檐下的风灯让风吹得吱呀吱呀地晃",
    "马在槽边嚼料，声音又慢又匀", "更鼓敲过，余音在夜里拖得很长",
    "有人在暗处咳嗽了一声", "柴火在灶膛里噼啪地响",
    "风贴着墙根走，呜呜的，像有人在吹一只破埙", "夜鸟扑棱了一下翅膀",
    "不知哪里的门没有闩牢，隔一会儿就哐地响一下", "草丛里有虫子在叫，叫得断断续续",
    "水桶里的水让风吹出了细细的声音", "远处有车轮碾过石子路",
]

THOUGHTS_ANY = [
    "他把驿规在心里从头默了一遍，默到一半，又从头再来。",
    "他不知道前头等着的是什么，只知道眼下这一步该怎么走。",
    "他把这一日经过的事一件一件摆了一遍，没有摆出什么新的道理。",
    "有些事，想得再多也没有用，要走到了才知道。",
    "他一向信写在纸上的东西。纸上的字不会因为谁的官大，就换一个意思。",
    "做驿丞的，头一样本事是等。等人，等马，等文书，等天亮。",
    "他想起九叔说过的话：路是一驿一驿走出来的，急不得。",
    "规矩是人定的，可是定下来以后，就比人活得长。",
    "他把手伸到腰间，摸了摸那半枚铜鱼符。铜是凉的。",
    "他不大会说话，遇到事情，总是先把它在心里写成一行字，再看这行字通不通。",
    "一封文书从这头走到那头，经过多少只手，每一只手都要留下一个名字。",
    "九叔教他认字的时候说过，字要一个一个认，事要一件一件办。",
]

THOUGHTS_ROAD = [
    "这些年他守着一座小驿，看南来北往的人，从没有想过自己也成了赶路的人。",
    "从前是别人把文书交到他手上，他签了押，看着人家走。如今轮到他自己走了。",
    "他回头看了看来路，路在身后弯了两弯，就看不见了。",
    "走在路上才知道，驿册上的一格，是这样长的一段土路。",
]

CLOSERS = [
    "这一日就这样过去了。", "夜深了，四下里再没有别的动静。", "明日还有明日的路。",
    "灯油快尽了，他把灯芯捻小，合衣躺下。", "天黑透了，星星一颗一颗地出来。",
    "他把该记的事在心里又过了一遍，才闭上眼睛。", "风还在刮，一夜没有停。",
]

# ---------------------------------------------------------------- scenes

SCENES = {
    "station": {
        "places": ["驿厅", "门房", "灶房", "西墙根", "井台", "料房", "驿门口", "矮岭底下", "晒场", "后院"],
        "people": ["讨水的脚夫", "过路的盐贩", "赶驴的汉子", "补锅匠", "收皮子的客人", "卖针线的货郎"],
        "weather_extra": [],
        "thoughts": THOUGHTS_ANY,
        "lines": [
            "韩拾把{o}拿到{p}，就着日头看了看，{d}。",
            "他照着驿册把料房里的草料又点了一遍，数目和昨日对得上。",
            "庞九斤一沉一沉地从{p}走过来，手里提着{o}，放下，什么也没说，又走了。",
            "栓子蹲在料房门口铡草，铡刀一起一落，草屑沾了他一头。",
            "苏迟在后院刷她那匹青骢马，刷得很慢，一边刷一边低声跟它说话。",
            "驿厅的案上摊着没有写完的申状，他写两行，停一停，把写坏的字用小刀刮去。",
            "有个驿卒来问今日的常行文书怎么发，他想了想，说照旧。",
            "井台上的辘轳该换绳了，他记在心里，又觉得眼下不是记这个的时候。",
            "案上那只竹筒他没有再动，只是每回从旁边走过，都要看一眼蜡封。",
            "驿门外的驿道上半天没有过一个人，只有风卷着干草叶子，从南滚到北。",
            "庞九斤坐在门房的门槛上补{o}，针脚又密又匀，补完了举起来对着光看。",
            "几个驿卒说话的声音比平日低，见他走近，就都不说了。",
            "他把墙上贴的驿规从头看到尾。纸已经黄了，四个角用米汤重新粘过。",
            "矮岭上的烽台静静地立着，柴堆上落了一层浮土。",
            "灶房里的{f}熟了，栓子端了一碗送到驿厅，他放在手边，放凉了也没有顾上吃。",
            "马槽里的水是早上新换的，映着一小块天。",
            "他到{p}站了一会儿，朝北边听。黑水河隔着几里地，其实是听不见的。",
            "驿门口的风灯白天也没有摘，灯罩上蒙着一层细土。",
            "{p}的地扫过了，扫帚的印子一道一道的，还没有让人踩乱。",
            "庞九斤说要把北边的路打听打听，问了两个过路的，都说不大清楚。",
        ],
        "passer_intro": ["{t}，驿门口来了一个{per}，说是讨碗水喝。", "{t}，有个{per}在驿门外歇脚，把担子靠在拴马桩上。"],
        "passer_react": ["韩拾听着，应了两声。", "庞九斤在一旁听着，慢慢地点头。", "栓子听得入神，手里的活都停了。"],
        "passer_outro": ["那人歇够了，道了声叨扰，又上路了。", "那人喝完水，把碗底朝天控了控，谢过，往南去了。"],
        "dialog": [
            ("“苏姑娘，你的马要不要添料？”", "“驿丞，我自己来。”"),
            ("“驿丞，申状写好了没有？”", "“还差一段。”"),
            ("“驿丞，你们驿里的井水倒是甜。”", "“是岭上下来的水。”"),
            ("“苏姑娘，北边的路你走过几回？”", "“驿丞，走过。不算熟。”"),
        ],
    },
    "road_north": {
        "places": ["西厢", "草料棚", "门房", "灶间", "后院的土炕", "马棚边的小屋"],
        "lands": ["红柳滩", "碱草甸", "乱石坡", "干河床", "土梁", "芨芨草滩", "沙蒿地", "矮榆林"],
        "people": ["守驿的老卒", "喂马的驿卒", "灶上的妇人", "过路的盐贩", "赶驴的脚夫", "巡路的弓手", "放羊的孩子"],
        "weather_extra": [],
        "thoughts": THOUGHTS_ANY + THOUGHTS_ROAD,
        "lines": [
            "过了{stop}，路就窄了，两边是{land}，车辙一道叠着一道。",
            "{stop}的驿墙是黄土夯的，墙头长着枯草，门口的拴马桩让缰绳磨出了一道一道的深沟。",
            "在{stop}，韩拾把腰牌递上去，守驿的人翻过来看了看，没有多问，指了指{p}，让他们自己去歇。",
            "{stop}的驿丞不在，一个{per}出来应的门，手上还沾着面。",
            "{stop}的井水发苦，烧开了也压不住那股碱味。",
            "他们在{stop}的{p}歇了脚，地上铺的是陈年的麦草，有一股干爽的土气。",
            "驿道在{stop}以北拐了一个大弯，绕过一片{land}。",
            "路边隔一段就有一座土筑的里堠，有的还立着，有的只剩一个土包。",
            "韩拾走在马头旁边，隔一阵就按一按胸前绑着的竹筒。",
            "路上遇见的人不多，远远看见他们，多半先勒住牲口，等看清了才肯走近。",
            "{stop}的烽台比青石驿的高，台上的柴堆码得很齐。",
            "驿道上的土让车轮碾得很细，脚落下去，腾起一小团烟。",
            "一匹马，两个人，走得不快。",
            "苏迟骑在马上，右肩裹着布，一路上话很少，只在过沟坎的时候用左手把缰绳挽紧。",
            "韩拾牵着霜蹄的笼头走在前头，靴底让碎石硌得生疼。",
            "没有干粮，只能一驿一驿地讨。在{stop}讨来的是{f}。",
            "夜里苏迟睡得不安稳，他把竹筒压在身子底下，不敢睡沉。",
            "一驿的路，用脚走起来，比骑着马要长得多。",
            "{stop}外头有一片{land}，望过去灰蒙蒙的，没有边。",
            "他把那面驿丞的腰牌揣在最顺手的地方，这一路全靠它。",
        ],
        "passer_intro": ["{t}，路上迎面来了一个{per}，走得不紧不慢。", "{t}，在{stop}的门口遇见一个{per}，正蹲着歇脚。"],
        "passer_react": ["韩拾听着，应了两声。", "苏迟在马上听着，没有插嘴。", "韩拾问了问前头的路，那人说还好走。"],
        "passer_outro": ["那人说完，朝他们点点头，各走各的路。", "那人看了看马上的苏迟，没有多问，走了。"],
        "dialog": [
            ("“{addr}，要不要歇一歇？”", "“驿丞，不用。到了下一驿再说。”"),
            ("“{addr}，伤口疼得厉害么？”", "“驿丞，走你的路。”"),
            ("“驿丞，天黑以前到得了么？”", "“到得了。”"),
            ("“驿丞，你把竹筒绑紧些。”", "“绑着呢。”"),
            ("“{addr}，喝口水。”", "“驿丞，你先喝。”"),
        ],
    },
    "city_a": {
        "places": ["廊下", "东窗底下", "院角", "井边", "石阶上", "槐树底下", "后墙根", "灶间门口"],
        "people": ["卖饼的妇人", "卖炭的汉子", "磨刀的", "货郎", "挑水的", "卖酪的", "赶车的"],
        "weather_extra": [],
        "thoughts": THOUGHTS_ANY + THOUGHTS_ROAD[:2],
        "lines": [
            "槐荫馆的院子不大，从这头走到那头，用不了多少步。",
            "门前那棵老槐树的叶子又黄了些，风一过，落下来几片，在{p}打旋。",
            "馆门口的兵换了岗，矛杆顿在地上，笃的一声。",
            "墙外是街。听得见车轮声、驴叫声，还有{per}拖长了调子的吆喝。",
            "送饭的老兵把食盒放在{p}，揭开盖子，是{f}，还冒着热气。",
            "韩拾在{p}坐着，把那支三棱箭翻过来掉过去地看。",
            "城里的更鼓比驿上的响，一更一更，隔着几条街传过来。",
            "馆里的杂役是个不爱说话的人，扫地，添水，做完了就退到廊下去。",
            "从{p}望出去，只看得见一角城墙和城墙上头的天。",
            "北校场那边隐隐有鼓声，一阵紧，一阵慢。",
            "他向杂役借了笔墨，把这些天的事按先后记下来，记完了又一条一条核对。",
            "井里的水比青石驿的甜。",
            "日头照在{p}，他把{o}拿出来晾了晾，{d}。",
            "城里的风和驿上的不一样，叫高墙挡着，拐着弯进来，带着炊烟和牲口的气味。",
            "苏迟靠在榻上，喝了药，烧退了些，话还是不多。",
            "白郎中来换过药，说伤口收得不坏，叫她别急着下地。",
            "胸前的竹筒他一刻也没有解下来过，睡觉的时候压在身子底下。",
            "季书记没有再来，只差人送来几件干净衣裳。",
            "霜蹄拴在后院，有馆里的人照料，草料给得很足。",
            "他数着日子等节帅回城，数得很慢。",
        ],
        "passer_intro": ["{t}，隔着墙，听见一个{per}和守门的兵搭话。", "{t}，墙外有个{per}停下来歇担子，跟人闲扯。"],
        "passer_react": ["守门的兵嗯了一声，没有接话。", "韩拾在院里听着，一句也插不上。", "另一个声音笑了两声，说年年都是这话。"],
        "passer_outro": ["过了一会儿，那声音就远了。", "担子重新上了肩，吆喝声顺着街往西去了。"],
        "dialog": [
            ("“{addr}，药喝了？”", "“喝了，驿丞。苦得很。”"),
            ("“驿丞，外头是什么声音？”", "“换岗。”"),
            ("“驿丞，你又一夜没睡？”", "“睡了一会儿。”"),
            ("“{addr}，要不要添一床毡子？”", "“驿丞，不用，够了。”"),
        ],
    },
    "city_b": {
        "places": ["廊下", "东窗底下", "院角", "井边", "石阶上", "槐树底下", "后墙根", "灶间门口"],
        "people": ["卖饼的妇人", "卖炭的汉子", "磨刀的", "货郎", "挑水的", "卖酪的", "赶车的"],
        "weather_extra": [],
        "thoughts": THOUGHTS_ANY + THOUGHTS_ROAD[:2],
        "lines": [
            "槐荫馆的院子不大，从这头走到那头，用不了多少步。",
            "门前那棵老槐树的叶子又黄了些，风一过，落下来几片，在{p}打旋。",
            "馆门口的兵换了岗，矛杆顿在地上，笃的一声。",
            "墙外是街。听得见车轮声、驴叫声，还有{per}拖长了调子的吆喝。",
            "送饭的老兵把食盒放在{p}，揭开盖子，是{f}，还冒着热气。",
            "城里的更鼓比驿上的响，一更一更，隔着几条街传过来。",
            "馆里的杂役是个不爱说话的人，扫地，添水，做完了就退到廊下去。",
            "从{p}望出去，只看得见一角城墙和城墙上头的天。",
            "北校场那边隐隐有鼓声，一阵紧，一阵慢。",
            "他向杂役借了笔墨，把这些天的事按先后记下来，记完了又一条一条核对。",
            "日头照在{p}，他把{o}拿出来晾了晾，{d}。",
            "城里的风和驿上的不一样，叫高墙挡着，拐着弯进来，带着炊烟和牲口的气味。",
            "苏迟去城南换药回来，说起街上的事：{ctopic}。",
            "苏迟的右臂能抬高些了，她试着把短刀举了举，又放下。",
            "门口的兵添了人，分班守着，换岗的时候互相不说话。",
            "没有了那只竹筒，他胸口空落落的，手老是不由自主地往那里按。",
            "他把院门口那棵老槐树的枝杈又数了一遍。",
            "饭食是好的，顿顿见荤腥，可他吃不出味道。",
            "夜里城墙上有火把走动，一点一点的，从东移到西。",
            "霜蹄在后院养得毛色发亮，见了苏迟就把头伸过来。",
        ],
        "passer_intro": ["{t}，隔着墙，听见一个{per}和守门的兵搭话。", "{t}，墙外有个{per}停下来歇担子，跟人闲扯。"],
        "passer_react": ["守门的兵嗯了一声，没有接话。", "韩拾在院里听着，一句也插不上。", "另一个声音说，这年头，哪一样不是这样。"],
        "passer_outro": ["过了一会儿，那声音就远了。", "担子重新上了肩，吆喝声顺着街往西去了。"],
        "dialog": [
            ("“{addr}，今日街上怎样？”", "“驿丞，和前日差不多。”"),
            ("“驿丞，你把那棵树都快看穿了。”", "“没有别的可看。”"),
            ("“{addr}，胳膊抬得起来了？”", "“抬得起来了，驿丞。”"),
            ("“驿丞，你说咱们还要住多久？”", "“不知道。”"),
        ],
    },
    "road_south": {
        "places": ["背风的土坎下", "一间塌了半边的土屋", "干河床的弯里", "一堵残墙后头", "盐户的草棚边"],
        "lands": ["白碱滩", "盐壳地", "沙蒿坡", "干海子", "黑石滩", "芦苇荡"],
        "people": ["驮盐的脚夫", "晒盐的盐户", "放骆驼的汉子", "守井的老人", "收碱的客人", "赶羊的孩子"],
        "weather_extra": WEATHER_SALT,
        "thoughts": THOUGHTS_ANY + THOUGHTS_ROAD,
        "lines": [
            "{stop}没有驿，只有几间土屋，屋顶压着石头，怕风掀。",
            "过了{stop}，地就白了，是碱，一层硬壳，马蹄踩破了，底下是湿的黑泥。",
            "盐池道上走的多是驮盐的牲口，路让蹄子踩成了一道浅浅的槽。",
            "{stop}的水是苦的，要拿布滤过，再搁一撮炒面才咽得下去。",
            "在{stop}，一个{per}看了他们的过所，看不大懂，把纸还回来，指了指东南。",
            "风里有盐的味道，嘴唇舔一舔是咸的。",
            "鞍后捆着的木匣用油布裹了两层，韩拾每到歇脚的地方，先解下来看一眼封条。",
            "远处的{land}在日头底下发着白光，看久了眼睛疼。",
            "他们在{stop}附近，找了{p}，生了一小堆火，烧的是干牛粪和沙蒿根。",
            "栗色的骟马脚力平常，走到后半晌就要慢下来，得用话哄着。",
            "苏迟的右臂已经使得上劲了，上马的时候不再用人扶。",
            "从{stop}往前，一天里见不到一棵树。",
            "道旁有前人垒的石堆，是给走夜路的人认方向的。",
            "这条道不经驿站，过所要到有关卡的地方才用得上。",
            "苏迟把短刀擦了一遍，插回腰里，眼睛一直看着前头的地平线。",
            "{stop}的人说，往东南再走一程，地势就低下去了。",
            "两匹马并排走着，影子拖在碱地上，又长又淡。",
            "韩拾把过所和腰牌放在一处，贴身揣着。",
            "歇脚的时候，他先喂马，再顾人。这是驿上的规矩。",
            "路过一片{land}，地上有牲口踩出来的碎印，一直通到天边。",
        ],
        "passer_intro": ["{t}，路上迎面来了一个{per}，牵着牲口，走得不紧不慢。", "{t}，在{stop}遇见一个{per}，正蹲在背风处啃干粮。"],
        "passer_react": ["韩拾听着，应了两声。", "苏迟在一旁听着，没有插嘴。", "韩拾问了问前头的水，那人说省着喝就够。"],
        "passer_outro": ["那人说完，朝他们点点头，各走各的路。", "那人把牲口的缰绳在手上绕了一圈，慢慢走远了。"],
        "dialog": [
            ("“{addr}，前头有水没有？”", "“驿丞，看那几只鸟往哪里落。”"),
            ("“驿丞，匣子捆牢了？”", "“捆牢了。”"),
            ("“{addr}，歇一歇马。”", "“好。”"),
            ("“驿丞，照这个走法，赶得及么？”", "“赶得及。”"),
            ("“{addr}，你那条胳膊怎样？”", "“驿丞，阴天才酸，不碍事。”"),
        ],
    },
    "road_back": {
        "places": ["西厢", "草料棚", "门房", "灶间", "马棚边的小屋"],
        "lands": ["收过庄稼的空地", "枯苇塘", "矮榆林", "乱石坡", "干河床", "土梁"],
        "people": ["守驿的老卒", "喂马的驿卒", "灶上的妇人", "守关的兵", "赶车的民夫", "巡路的弓手"],
        "weather_extra": WEATHER_COLD,
        "thoughts": THOUGHTS_ANY + THOUGHTS_ROAD,
        "lines": [
            "过了{stop}，路两边是{land}，车辙一道叠着一道。",
            "{stop}的驿墙是黄土夯的，墙头长着枯草，门口的拴马桩让缰绳磨出了一道一道的深沟。",
            "在{stop}，韩拾把军前的令牌递上去，守驿的人只看了一眼，就去牵马添料。",
            "{stop}的驿丞不在，一个{per}出来应的门，手上还沾着草屑。",
            "他们在{stop}的{p}只停了喂一遍料的工夫。",
            "路边隔一段就有一座土筑的里堠，有的还立着，有的只剩一个土包。",
            "韩拾隔一阵就按一按怀里的令牌，怕颠掉了。",
            "{stop}的烽台上堆着新柴，守台的人缩在背风处烤手。",
            "两匹马跑得身上起了白汽。",
            "关卡上的兵看了那面令牌，把拦路的木栅抬开，一句话也没有问。",
            "苏迟伏在霜蹄的脖子上，隔一阵直起身来，把缰绳在手上多绕一圈。",
            "路上不时有官军的游骑，三五成群，远远地看着他们，并不上前。",
            "栗色的骟马喘得粗了，韩拾下来牵着走了一段，等它缓过来再上去。",
            "过{stop}的时候没有进门，只在门口讨了一囊热水。",
            "驿道比盐池道好走得多，一驿一驿，都在该在的地方。",
            "他把到{stop}的时刻默默记下，算了算，比预想的快了一点。",
            "{stop}外头有一片{land}，灰蒙蒙的，没有一个人影。",
            "这条路他从前只在驿册上见过名字，如今一座一座地从身边过去。",
            "马蹄铁敲在冻硬的路面上，声音又脆又急。",
            "他一路上没有怎么合眼，眼皮发沉，心里却是醒的。",
        ],
        "passer_intro": ["{t}，路上迎面来了一个{per}，缩着脖子赶路。", "{t}，在{stop}的门口遇见一个{per}，正往手上呵气。"],
        "passer_react": ["韩拾听着，应了一声，没有下马。", "苏迟在马上听着，没有插嘴。", "韩拾谢过，把缰绳一抖。"],
        "passer_outro": ["那人让到路边，看着两匹马过去。", "那人说完，朝他们摆摆手，叫他们快走。"],
        "dialog": [
            ("“{addr}，换不换马？”", "“驿丞，霜蹄还撑得住。”"),
            ("“驿丞，前头是哪一驿？”", "“再过去一驿，你就认得了。”"),
            ("“驿丞，你合一会儿眼，我看着路。”", "“不用。”"),
            ("“{addr}，冷不冷？”", "“驿丞，跑起来就不冷了。”"),
            ("“驿丞，你在算什么？”", "“算日子。”"),
        ],
    },
}

COMMON = {
    "weather": [
        "{t}，{w}。",
        "韩拾抬头看了看天，估摸着这天气还要再撑两日。",
        "这样的天气，{effect}。",
        "空气里有{smell}的味道。",
        "{w}，他把衣领往上提了提。",
        "{t}天色变了一回，过后又变回来。",
    ],
    "object": [
        "他把{o}拿在手里，里外看了一遍，{d}。",
        "{o}放在手边，{d}。",
        "一件东西用久了，就认得人的手。{o}也是这样。",
        "{o}{d}，是用了多年的东西。",
        "他找出针线，把{o}上松了的地方缝了几针。",
        "{o}和{o2}收在一处，免得要用的时候找不着。",
    ],
    "horse": [
        "霜蹄{horse}。",
        "霜蹄是匹好马，肩高腿长，四只蹄子上各有一圈白毛。",
        "喂料的时候，霜蹄先嗅一嗅，才肯下嘴。",
        "马比人知道天气，霜蹄的耳朵一直朝着风来的方向。",
        "苏迟摸了摸霜蹄的脖子，它就把头低下来。",
        "过了一会儿，霜蹄又{horse}。",
    ],
    "sound": [
        "夜里，{snd}。",
        "{snd}。",
        "再往后，{snd}。",
        "他躺着听了一会儿，分得出哪一声是风，哪一声不是。",
        "静下来以后，耳朵反而比白天灵。",
    ],
    "food": [
        "这一顿吃的是{f}和{f2}。",
        "{f}有些咸，就着热水才咽得下。",
        "吃食简单，胜在是热的。",
        "韩拾把自己那一份掰了一半，放在一边留着。",
        "{f}盛在一只粗陶碗里，碗沿缺了一小块。",
        "苏迟吃得很快，吃完了把碗一推。",
    ],
}

KIND_WEIGHTS = [
    ("scene", 34), ("weather", 12), ("object", 9), ("horse", 8), ("sound", 8),
    ("food", 8), ("passer", 9), ("thought", 7), ("dialog", 5),
]

# 28 filler chapters, in book order.
FILLS = [
    {"scene": "station", "title": "候信", "addr": "苏姑娘"},
    {"scene": "station", "title": "晒料", "addr": "苏姑娘"},
    {"scene": "road_north", "title": "白草黄芦", "addr": "苏姑娘", "stops": ["白草驿", "黄芦驿", "石门驿"]},
    {"scene": "road_north", "title": "野狐驿", "addr": "苏姑娘", "stops": ["断碑驿", "野狐驿", "沙井驿", "枯柳驿"]},
    {"scene": "road_north", "title": "临朔", "addr": "阿迟", "stops": ["双墩驿", "乌梢驿", "临朔驿"]},
    {"scene": "city_a", "title": "槐荫馆", "addr": "阿迟"},
    {"scene": "city_a", "title": "墙外市声", "addr": "阿迟"},
    {"scene": "city_a", "title": "换药", "addr": "阿迟"},
    {"scene": "city_a", "title": "候节帅", "addr": "阿迟"},
    {"scene": "city_b", "title": "添岗", "addr": "阿迟"},
    {"scene": "city_b", "title": "城南消息", "addr": "阿迟"},
    {"scene": "city_b", "title": "馆中长日", "addr": "阿迟"},
    {"scene": "city_b", "title": "秋鼓", "addr": "阿迟"},
    {"scene": "city_b", "title": "槐叶", "addr": "阿迟"},
    {"scene": "road_south", "title": "东柳堡", "addr": "阿迟", "stops": ["东柳堡", "羊圈梁"]},
    {"scene": "road_south", "title": "苦水铺", "addr": "阿迟", "stops": ["苦水铺", "红土岘"]},
    {"scene": "road_south", "title": "盐池", "addr": "阿迟", "stops": ["盐池", "白碱口"]},
    {"scene": "road_south", "title": "三眼井", "addr": "阿迟", "stops": ["三眼井", "骆驼脖子"]},
    {"scene": "road_south", "title": "石炭沟", "addr": "阿迟", "stops": ["石炭沟"]},
    {"scene": "road_south", "title": "沙蒿坡", "addr": "阿迟", "stops": ["老鸹窝", "沙蒿坡"]},
    {"scene": "road_back", "title": "饮马驿", "addr": "阿迟", "stops": ["饮马驿"]},
    {"scene": "road_back", "title": "牛栏驿", "addr": "阿迟", "stops": ["牛栏驿"]},
    {"scene": "road_back", "title": "长亭驿", "addr": "阿迟", "stops": ["长亭驿"]},
    {"scene": "road_back", "title": "清水驿", "addr": "阿迟", "stops": ["清水驿"]},
    {"scene": "road_back", "title": "三岔驿", "addr": "阿迟", "stops": ["三岔驿"]},
    {"scene": "road_back", "title": "落雁驿", "addr": "阿迟", "stops": ["落雁驿"]},
    {"scene": "road_back", "title": "板桥驿", "addr": "阿迟", "stops": ["板桥驿"]},
    {"scene": "road_back", "title": "柳林驿", "addr": "阿迟", "stops": ["柳林驿"]},
]

# Book positions (1-based) of the 8 core chapters.
CORE_POSITIONS = [1, 2, 5, 9, 14, 20, 27, 36]
VOLUMES = [
    (1, 9, "卷一 青石"),
    (10, 18, "卷二 朔庭"),
    (19, 27, "卷三 南行"),
    (28, 36, "卷四 归驿"),
]


def volume_of(position):
    for first, last, name in VOLUMES:
        if first <= position <= last:
            return name
    raise ValueError(position)


class Filler:
    """Fills the slots of one paragraph. The weather slot is fixed per paragraph."""

    def __init__(self, rng, chapter):
        self.rng = rng
        self.chapter = chapter
        self.scene = SCENES[chapter["scene"]]
        self.cache = {}

    def new_paragraph(self):
        self.cache = {}

    def pick(self, key):
        rng, scene = self.rng, self.scene
        if key == "w":
            if "w" not in self.cache:
                self.cache["w"] = rng.choice(WEATHER + scene["weather_extra"])
            return self.cache["w"]
        if key == "t":
            return rng.choice(TIMES)
        if key == "p":
            return rng.choice(scene["places"])
        if key == "land":
            return rng.choice(scene["lands"])
        if key == "stop":
            return rng.choice(self.chapter["stops"])
        if key == "per":
            return rng.choice(scene["people"])
        if key in ("o", "o2"):
            other = self.cache.get("o2" if key == "o" else "o")
            value = rng.choice([o for o in OBJECTS if o != other])
            self.cache[key] = value
            return value
        if key == "d":
            return rng.choice(DETAILS)
        if key in ("f", "f2"):
            other = self.cache.get("f2" if key == "f" else "f")
            value = rng.choice([f for f in FOODS if f != other])
            self.cache[key] = value
            return value
        if key == "horse":
            return rng.choice(HORSE_ACTS)
        if key == "snd":
            seen = self.cache.setdefault("snd", [])
            value = rng.choice([s for s in NIGHT_SOUNDS if s not in seen])
            seen.append(value)
            return value
        if key == "topic":
            return rng.choice(TOPICS)
        if key == "ctopic":
            return rng.choice(CITY_TOPICS)
        if key == "effect":
            return rng.choice(EFFECTS)
        if key == "smell":
            return rng.choice(SMELLS)
        if key == "addr":
            return self.chapter["addr"]
        raise KeyError(key)

    def fill(self, template):
        return re.sub(r"\{(\w+)\}", lambda m: self.pick(m.group(1)), template)


def pick_unused(rng, pool, used, count):
    """Pick `count` templates and prefer those used least in this chapter."""
    ranked = sorted(pool, key=lambda s: (used.get(s, 0), rng.random()))
    chosen = ranked[:count]
    for item in chosen:
        used[item] = used.get(item, 0) + 1
    rng.shuffle(chosen)
    return chosen


def make_paragraphs(rng, filler, kind, used):
    """Return a list of paragraphs (a dialog gives two short paragraphs)."""
    scene = filler.scene
    filler.new_paragraph()
    if kind == "scene":
        lines = pick_unused(rng, scene["lines"], used, rng.randint(3, 5))
        return ["".join(filler.fill(s) for s in lines)]
    if kind in COMMON:
        lines = pick_unused(rng, COMMON[kind], used, rng.randint(2, 4))
        if kind == "weather":
            # Keep one weather clause per paragraph, so that it is not said twice.
            kept, has_weather = [], False
            for line in lines:
                if "{w}" in line:
                    if has_weather:
                        continue
                    has_weather = True
                kept.append(line)
            lines = kept
        extra = pick_unused(rng, scene["lines"], used, 1)
        return ["".join(filler.fill(s) for s in lines + extra)]
    if kind == "passer":
        topic_forms = ["那人说，{topic}。", "说起来，{topic}，那人直摇头。", "那人絮絮地讲了半天，无非是{topic}。"]
        parts = [
            rng.choice(scene["passer_intro"]),
            rng.choice(topic_forms),
            rng.choice(topic_forms),
            rng.choice(scene["passer_react"]),
            rng.choice(scene["passer_outro"]),
        ]
        return ["".join(filler.fill(s) for s in parts)]
    if kind == "thought":
        lines = pick_unused(rng, scene["thoughts"], used, rng.randint(2, 3))
        extra = pick_unused(rng, scene["lines"], used, 1)
        return ["".join(filler.fill(s) for s in extra + lines)]
    if kind == "dialog":
        ask, answer = rng.choice(scene["dialog"])
        tail = pick_unused(rng, scene["lines"], used, 2)
        return [filler.fill(ask), filler.fill(answer), "".join(filler.fill(s) for s in tail)]
    raise ValueError(kind)


def build_chapter(rng, chapter, position):
    filler = Filler(rng, chapter)
    used = {}
    title = "第%s章 %s" % (cn_number(position), chapter["title"])
    kinds = [k for k, _ in KIND_WEIGHTS]
    weights = [w for _, w in KIND_WEIGHTS]
    closer = rng.choice(CLOSERS)
    budget_max = MAX_CJK - cjk_len(closer)
    budget_min = MIN_CJK - cjk_len(closer)

    paragraphs = []
    total = 0
    # Open with the weather and a scene paragraph.
    for kind in ("weather", "scene"):
        new = make_paragraphs(rng, filler, kind, used)
        paragraphs.extend(new)
        total += sum(cjk_len(p) for p in new)
    last_kind = "scene"
    guard = 0
    while total < budget_min:
        guard += 1
        if guard > 2000:
            raise RuntimeError("cannot reach the length target")
        kind = rng.choices(kinds, weights)[0]
        if kind == last_kind and kind != "scene":
            continue
        new = make_paragraphs(rng, filler, kind, used)
        size = sum(cjk_len(p) for p in new)
        if total + size > budget_max:
            continue
        paragraphs.extend(new)
        total += size
        last_kind = kind
    paragraphs.append(closer)
    text = title + "\n\n" + "\n\n".join(paragraphs) + "\n"
    for word in BANNED:
        if word in text:
            raise RuntimeError("banned word %r in %s" % (word, title))
    return title, text


def read_core_title(path):
    first = path.read_text(encoding="utf-8").split("\n", 1)[0].strip()
    return first


def main():
    rng = random.Random(SEED)
    fill_positions = [p for p in range(1, 37) if p not in CORE_POSITIONS]
    assert len(fill_positions) == len(FILLS) == 28

    order = [None] * 36
    rows = []

    for index, position in enumerate(CORE_POSITIONS, start=1):
        name = "core%02d.txt" % index
        path = HERE / name
        title = read_core_title(path)
        count = cjk_len(path.read_text(encoding="utf-8"))
        order[position - 1] = {"file": name, "title": title, "volume": volume_of(position), "kind": "core"}
        rows.append((position, name, title, "core", count))

    for index, (position, chapter) in enumerate(zip(fill_positions, FILLS), start=1):
        name = "fill%02d.txt" % index
        title, text = build_chapter(rng, chapter, position)
        (HERE / name).write_text(text, encoding="utf-8")
        count = cjk_len(text)
        if not 2700 <= count <= 3000:
            raise RuntimeError("%s has %d CJK characters" % (name, count))
        order[position - 1] = {"file": name, "title": title, "volume": volume_of(position), "kind": "fill"}
        rows.append((position, name, title, "fill", count))

    (HERE / "order.json").write_text(json.dumps(order, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    rows.sort()
    core_total = sum(r[4] for r in rows if r[3] == "core")
    fill_total = sum(r[4] for r in rows if r[3] == "fill")
    lines = [
        "# 《驿火》长篇素材清单",
        "",
        "本目录是一部约十万字的架空历史长篇，设定来自 `fixtures/kits/jiakong.author.md`。",
        "",
        "- 手写：`core01.txt` 至 `core08.txt`，共 8 章，是连贯的原创正文，`facts.hidden.json` 里的事实全部出自这 8 章。",
        "- 机械扩充：`fill01.txt` 至 `fill28.txt`，共 28 章，由 `expand.py` 用句式模板和词表生成，随机种子固定为 %d。只用于规模和性能测试，不含年龄、亲属、生死、日期、人数等硬事实。" % SEED,
        "- 章节顺序见 `order.json`。全书 36 章，分 4 卷，核心章节在第 1、2、5、9、14、20、27、36 章。",
        "- 字数是本脚本实际统计的中文字符数（只计汉字，不计标点和空白）。",
        "",
        "## 字数",
        "",
        "| 项目 | 章数 | 中文字符数 |",
        "| --- | --- | --- |",
        "| 手写核心章节 | 8 | %d |" % core_total,
        "| 机械扩充章节 | 28 | %d |" % fill_total,
        "| 全书合计 | 36 | %d |" % (core_total + fill_total),
        "",
        "## 各章",
        "",
        "| 章序 | 卷 | 文件 | 章名 | 类型 | 中文字符数 |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for position, name, title, kind, count in rows:
        label = "手写" if kind == "core" else "机械扩充"
        lines.append("| %d | %s | `%s` | %s | %s | %d |" % (position, volume_of(position), name, title, label, count))
    lines += [
        "",
        "## 截至第 36 章，主角韩拾知道和不知道的事（供核查用）",
        "",
        "知道：",
        "",
        "- 加急的封泥是紫褐色，掺了紫矿；印文“使”字四角俱全，与朔庭真印不符。信不是朔庭发的。",
        "- 信的内容：以监军使窦文简的名义，称霍崇训九月初一举兵，杀副使耿怀恩。信中没有一句属实。",
        "- 另有一封暗信已到永宁；官军前锋在饮马川；进兵期限是十月二十五日；尉迟岌的条件是窦文简本人在期限前到饮马川。",
        "- 鱼符是景和年间的左右分式旧制，景和十二年冬因“青石驿事发”作废，案卷在内枢院；断口有九个齿。",
        "- 驿规第十七条是景和十二年添的（卢存晦所说）。",
        "- 庞九斤在景和十二年见过完整的鱼符，并答应事后说出全部。",
        "",
        "只是起疑、没有定论：",
        "",
        "- 卢存晦没有看信就说出“九月初一”；他的随从带着刮过印记的灰翎箭。",
        "- 季孟昭写字用左手、接递东西用右手。",
        "",
        "仍然不知道：",
        "",
        "- 假信是谁造的。",
        "- 自己的身世，以及二十八年前那场火的真相。",
        "- 季孟昭真正效忠于谁。",
        "",
    ]
    (HERE / "MANIFEST.md").write_text("\n".join(lines), encoding="utf-8")
    print("core %d + fill %d = %d CJK characters" % (core_total, fill_total, core_total + fill_total))


if __name__ == "__main__":
    main()
