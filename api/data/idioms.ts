import { IdiomDetail, getIdiomDetail, getIdiomDetailSafe } from './idiomDetails.js';

export { getIdiomDetail };
export type { IdiomDetail };

export const idioms: string[] = [
  "一心一意", "意气风发", "发愤图强", "强词夺理", "理直气壮",
  "壮志凌云", "云开雾散", "散兵游勇", "勇往直前", "前仆后继",
  "继往开来", "来龙去脉", "脉脉含情", "情投意合", "合二为一",
  "一鸣惊人", "人山人海", "海阔天空", "空前绝后", "后来居上",
  "上善若水", "水落石出", "出神入化", "化险为夷", "夷然自若",
  "若无其事", "事半功倍", "倍道而进", "进退两难", "难能可贵",
  "贵人多忘", "忘乎所以", "以逸待劳", "劳苦功高", "高瞻远瞩",
  "瞩目而视", "视而不见", "见异思迁", "迁怒于人", "人定胜天",
  "天长地久", "久负盛名", "名落孙山", "山清水秀", "秀外慧中",
  "中流砥柱", "柱石之臣", "臣心如水", "水到渠成", "成千上万",
  "万众一心", "心想事成", "成人之美", "美不胜收", "收放自如",
  "如日中天", "天作之合", "合家欢乐", "乐不思蜀", "蜀犬吠日",
  "日新月异", "异曲同工", "工欲善事", "事半功倍", "倍尝艰辛",
  "艰苦奋斗", "斗志昂扬", "扬眉吐气", "气象万千", "千军万马",
  "马到成功", "功成名就", "就地取材", "材大难用", "用兵如神",
  "神机妙算", "算无遗策", "策马奔腾", "腾云驾雾", "雾里看花",
  "花好月圆", "圆满成功", "功德无量", "量力而行", "行云流水",
  "水深火热", "热火朝天", "天衣无缝", "缝衣浅带", "带牛佩犊",
  "犊牧采薪", "薪尽火传", "传宗接代", "代人受过", "过河拆桥",
  "桥归桥路归路", "路不拾遗", "遗臭万年", "年富力强", "强弩之末",
  "末路穷途", "途穷日暮", "暮鼓晨钟", "钟灵毓秀", "秀色可餐",
  "餐风饮露", "露出马脚", "脚踏实地", "地大物博", "博大精深",
  "深入浅出", "出口成章", "章台之柳", "柳暗花明", "明察秋毫",
  "毫不犹豫", "豫樟之材", "材高知深", "深思熟虑", "虑周藻密",
  "密不可分", "分秒必争", "争先恐后", "后生可畏", "畏首畏尾",
  "尾大不掉", "掉以轻心", "心花怒放", "放虎归山", "山高水长",
  "长风破浪", "浪子回头", "头头是道", "道听途说", "说一不二",
  "二话不说", "说三道四", "四面八方", "方寸之地", "地久天长",
  "长驱直入", "入木三分", "分文不值", "值得一提", "提心吊胆",
  "胆战心惊", "惊弓之鸟", "鸟语花香", "香车宝马", "马首是瞻",
  "瞻前顾后", "后顾之忧", "忧心忡忡", "忡忡忧心", "心有灵犀",
  "犀牛望月", "月明星稀", "稀世珍宝", "宝刀不老", "老当益壮",
  "壮士断腕", "腕下生风", "风雨同舟", "舟车劳顿", "顿开茅塞",
  "塞翁失马", "马不停蹄", "蹄间三寻", "寻根究底", "底气十足",
  "足智多谋", "谋事在人", "人才辈出", "出人头地", "地动山摇",
  "摇旗呐喊", "喊冤叫屈", "屈指可数", "数不胜数", "数典忘祖",
  "祖传秘方", "方兴未艾", "艾发衰容", "容光焕发", "发家致富",
  "富可敌国", "国泰民安", "安居乐业", "业精于勤", "勤能补拙",
  "拙嘴笨舌", "舌战群儒", "儒雅风流", "流连忘返", "返璞归真",
  "真心实意", "意味深长", "长治久安", "安然无恙", "恙无大碍",
  "碍手碍脚", "脚踏实步", "步步为营", "营私舞弊", "弊绝风清",
  "清风明月", "月白风清", "清心寡欲", "欲速不达", "达官贵人",
  "人尽其才", "才高八斗", "斗志昂扬", "扬长避短", "短兵相接",
  "接二连三", "三心二意", "意味深长", "长话短说", "说来话长",
  "长袖善舞", "舞文弄墨", "墨守成规", "规行矩步", "步履维艰",
  "艰苦奋斗", "发奋图强", "强弓劲弩", "弩张剑拔", "拔苗助长",
  "长歌当哭", "哭笑不得", "得心应手", "手舞足蹈", "蹈常袭故",
  "故步自封", "封金挂印", "印累绶若", "若有所思", "思前想后",
  "后患无穷", "穷途末路", "路遥知马力", "力不从心", "心想事成",
  "成竹在胸", "胸有成竹", "竹报平安", "安居乐业", "业峻鸿绩",
  "绩学之士", "士别三日", "日新月异", "异想天开", "开门见山",
  "山穷水尽", "尽善尽美", "美中不足", "足不出户", "户枢不蠹",
  "蠹国害民", "民不聊生", "生龙活虎", "虎虎生威", "威风凛凛",
  "凛然正气", "气吞山河", "河清海晏", "晏然自若", "若即若离",
  "离经叛道", "道貌岸然", "然荻读书", "书香门第", "第一流",
  "流芳百世", "世外桃源", "源远流长", "长年累月", "月落乌啼",
  "啼笑皆非", "非同小可", "可歌可泣", "泣不成声", "声东击西",
  "西风残照", "照本宣科", "科班出身", "身强力壮", "壮志未酬",
  "酬功给效", "效犬马之劳", "劳燕分飞", "飞黄腾达", "达观知命",
  "命中注定", "定国安邦", "邦国殄瘁", "瘁心竭力", "力挽狂澜",
  "澜倒波随", "随遇而安", "安步当车", "车水马龙", "龙飞凤舞",
  "舞榭歌台", "台阁生风", "风卷残云", "云蒸霞蔚", "蔚然成风",
  "风和日丽", "丽质天生", "生花妙笔", "笔下生花", "花团锦簇",
  "簇锦团花", "花言巧语", "语重心长", "长生不老", "老谋深算",
  "算盘脑袋", "呆若木鸡", "鸡犬升天", "天经地义", "义薄云天",
  "天高地厚", "厚德载物", "物极必反", "反躬自省", "省吃俭用",
  "用武之地", "地广人稀", "稀里糊涂", "涂脂抹粉", "粉墨登场",
  "场屋之文", "文质彬彬", "彬彬有礼", "礼尚往来", "来日方长",
  "长此以往", "往返徒劳", "劳苦功高", "高枕无忧", "忧国忧民",
  "民殷国富", "富国强兵", "兵荒马乱", "乱七八糟", "糟糠之妻",
  "妻离子散", "散兵游将", "将功补过", "过目不忘", "忘年之交",
  "交相辉映", "映雪读书", "书声琅琅", "琅琅上口", "口若悬河",
  "河奔海聚", "聚精会神", "神通广大", "大显身手", "手不释卷",
  "卷土重来", "来者不拒", "拒之门外", "外柔内刚", "刚愎自用",
  "用舍行藏", "藏龙卧虎", "虎头蛇尾", "尾生之信", "信口开河",
  "河山带砺", "砺山带河", "河清难俟", "俟河之清", "清风亮节",
  "节衣缩食", "食不果腹", "腹背受敌", "敌众我寡", "寡不敌众",
  "众志成城", "城下之盟", "盟山誓海", "海纳百川", "川流不息",
  "息事宁人", "人声鼎沸", "沸沸扬扬", "扬汤止沸", "沸反盈天",
  "天下太平", "平步青云", "云淡风轻", "轻车熟路", "路见不平",
  "平心静气", "器宇轩昂", "昂首挺胸", "胸无点墨", "墨汁未干",
  "干戈玉帛", "帛书竹简", "简明扼要", "要言不烦", "烦躁不安",
  "安然无恙", "羊入虎口", "口蜜腹剑", "剑拔弩张", "张灯结彩",
  "彩凤随鸦", "鸦雀无声", "声名狼藉", "藉草枕块", "块垒难消",
  "消愁解闷", "闷闷不乐", "乐极生悲", "悲天悯人", "人杰地灵",
  "灵机一动", "动人心弦", "弦外之音", "音容笑貌", "貌合神离",
  "离群索居", "居高临下", "下笔成章", "章甫荐履", "履险如夷",
  "夷为平地", "地覆天翻", "翻天覆地", "地老天荒", "荒无人烟",
  "烟消云散", "散闷消愁", "愁眉苦脸", "脸软心慈", "慈眉善目",
  "目不暇接", "接风洗尘", "尘埃落定", "定海神针", "针锋相对",
  "对答如流", "流连忘返", "返老还童", "童叟无欺", "欺世盗名",
  "名副其实", "实事求是", "是非曲直", "直言不讳", "讳莫如深",
  "深情厚谊", "谊切苔岑", "岑楼齐末", "末学肤受", "受宠若惊",
  "惊天动地", "地角天涯", "涯岸自高", "高风亮节", "节制之师",
  "师出有名", "名列前茅", "茅塞顿开", "开诚布公", "公而忘私",
  "私心杂念", "念念不忘", "忘乎其形", "形影不离", "离题万里",
  "里应外合", "合浦珠还", "还淳返朴", "朴素无华", "华而不实",
  "实事求是", "是非分明", "明辨是非", "非同寻常", "常胜将军",
  "军令如山", "山盟海誓", "誓死不屈", "屈打成招", "招兵买马",
  "马革裹尸", "尸位素餐", "餐风宿露", "露才扬己", "己所不欲",
  "欲罢不能", "能工巧匠", "匠心独运", "运用自如", "如鱼得水",
  "水乳交融", "融会贯通", "通情达理", "理所当然", "然糠自照",
  "照猫画虎", "虎视眈眈", "眈眈相向", "向壁虚构", "构怨连兵",
  "兵不厌诈", "诈败佯输", "输肝沥胆", "胆大包天", "天网恢恢",
  "恢恢有余", "余音绕梁", "梁上君子", "子虚乌有", "有口皆碑",
  "碑帖书法", "法不阿贵", "贵人贱己", "己饥己溺", "溺爱不明",
  "明察暗访", "访亲问友", "友谊长存", "存心不良", "良药苦口",
  "口诛笔伐", "伐功矜能", "能屈能伸", "伸张正义", "义正辞严",
  "严阵以待", "待价而沽", "沽名钓誉", "誉满全球", "求同存异",
  "异口同声", "声色俱厉", "厉兵秣马", "马壮人强", "强颜欢笑",
  "笑逐颜开", "开天辟地", "地利人和", "和颜悦色", "色厉内荏",
  "荏苒光阴", "阴差阳错", "错综复杂", "杂七杂八", "八仙过海",
  "海枯石烂", "烂熟于心", "心满意足", "足食足兵", "兵多将广",
  "广开言路", "路柳墙花", "花残月缺", "缺衣少食", "食指大动",
  "动如脱兔", "兔死狐悲", "悲欢离合", "合而为一", "一视同仁",
  "仁至义尽", "尽心竭力", "力大无穷", "穷山恶水", "水晶灯笼",
  "笼中之鸟", "鸟尽弓藏", "藏头露尾", "尾生抱柱", "柱天踏地",
  "地平天成", "成王败寇", "寇不可玩", "玩世不恭", "恭贺新禧",
  "禧寿康宁", "宁死不屈", "屈尊降贵", "贵古贱今", "今非昔比",
  "比翼双飞", "飞蛾扑火", "火树银花", "花朝月夕", "夕惕若厉",
  "厉精图治", "治国安民", "民以食为天", "天涯海角", "角逐群雄",
  "雄心壮志", "志同道合", "合从连横", "横冲直撞", "撞头磕脑",
  "脑满肠肥", "肥马轻裘", "裘马轻狂", "狂风暴雨", "雨过天晴",
  "晴天霹雳", "雳雳霹雷", "雷厉风行", "行之有效", "效死输忠",
  "忠孝节义", "义无反顾", "顾全大局", "局促不安", "安富尊荣",
  "荣华富贵", "贵不期骄", "骄兵必败", "败军之将", "将遇良才",
  "才华横溢", "溢于言表", "表里如一", "一帆风顺", "顺水推舟",
  "舟中敌国", "国色天香", "香火不绝", "绝顶聪明", "明察秋毫",
  "毫不犹豫", "豫让吞炭", "炭敬冰敬", "敬而远之", "之乎者也",
  "也里可温", "温文尔雅", "雅俗共赏", "赏心悦目", "目不转睛",
  "睛睛相望", "望洋兴叹", "叹为观止", "止步不前", "前因后果",
  "果断敢行", "行将就木", "木已成舟", "舟水之喻", "喻之以理",
  "理屈词穷", "穷兵黩武", "武艺超群", "群策群力", "力争上游",
  "游刃有余", "余勇可贾", "贾勇争先", "先见之明", "明哲保身",
  "身临其境", "境由心造", "造谣生事", "事在人为", "为所欲为",
  "为人作嫁", "嫁祸于人", "人云亦云", "云谲波诡", "诡计多端",
  "端倪可察", "察言观色", "色授魂与", "与虎谋皮", "皮里阳秋",
  "秋高气爽", "爽心悦目", "目不窥园", "园丁造林", "林林总总",
  "总而言之", "之死靡他", "他山之石", "石破天惊", "惊涛骇浪",
  "浪子回头", "头重脚轻", "轻描淡写", "写意人生", "生离死别",
  "别具匠心", "心口不一", "一网打尽", "尽忠报国", "国计民生",
  "生生不息", "息交绝游", "游手好闲", "闲云野鹤", "鹤立鸡群",
  "群雄逐鹿", "鹿死谁手", "手到擒来", "来之不易", "易如反掌",
  "掌上明珠", "珠联璧合", "合浦还珠", "珠光宝气", "气宇轩昂",
  "昂首阔步", "步调一致", "致远任重", "重蹈覆辙", "辙乱旗靡",
  "靡靡之音", "音容宛在", "在劫难逃", "逃之夭夭", "夭桃秾李",
  "李代桃僵", "僵李代桃", "桃李满天下", "下不为例", "例行公事",
  "事半功倍", "倍道兼行", "行云流水", "水滴石穿", "穿针引线",
  "线断风筝", "筝人何限", "限止行动", "动魄惊心", "心潮澎湃",
  "湃湃汹涌", "勇往直前", "前仰后合", "合眼摸象", "象齿焚身",
  "身败名裂", "裂土分茅", "茅茨土阶", "阶前万里", "里通外国",
  "国破家亡", "亡羊补牢", "牢不可破", "破釜沉舟", "舟车楫马",
  "马马虎虎", "虎背熊腰", "腰缠万贯", "贯朽粟陈", "陈词滥调",
  "调虎离山", "山高水低", "低声下气", "气味相投", "投鼠忌器",
  "器宇不凡", "凡夫俗子", "子曰诗云", "云程万里", "里出外进",
  "进退维谷", "谷马砺兵", "兵来将挡", "挡风遮雨", "雨打风吹",
  "吹灰之力", "力透纸背", "背水一战", "战无不胜", "胜券在握",
  "握蛇骑虎", "虎口拔牙", "牙牙学语", "语不惊人", "人微言轻",
  "轻举妄动", "动如参商", "商彝周鼎", "鼎足而立", "立竿见影",
  "影影绰绰", "绰绰有余", "余味无穷", "穷愁潦倒", "倒背如流",
  "流言蜚语", "语焉不详", "详情细节", "节外生枝", "枝繁叶茂",
  "茂林修竹", "竹马之交", "交口称赞", "赞不绝口", "口口相传",
  "传为佳话", "话不投机", "机不可失", "失之交臂", "臂有四肘",
  "肘腋之患", "患难与共", "共商国是", "是非得失", "失魂落魄",
  "魄散魂飞", "飞沙走石", "石沉大海", "海阔天空", "空穴来风",
  "风雨飘摇", "摇身一变", "变化无穷", "穷途之哭", "哭笑不得",
  "得意忘形", "形势逼人", "人仰马翻", "翻云覆雨", "雨过天青",
  "青云直上", "上下一心", "心平气和", "和衷共济", "济世救人",
  "人满为患", "患得患失", "失道寡助", "助人为乐", "乐善好施",
  "施仁布德", "德高望重", "重见天日", "日久天长", "长命百岁",
  "岁月如梭", "梭天摸地", "地角天涯", "睚眦必报", "报仇雪恨",
  "恨之入骨", "骨肉相连", "连绵不断", "断章取义", "义不容辞",
  "辞旧迎新", "新陈代谢", "谢天谢地", "地大物博", "博古通今",
  "今是昨非", "非同小可", "可乘之机", "机警过人", "人财两空",
  "空中楼阁", "阁下留步", "步步登高", "高山流水", "水泄不通",
  "通权达变", "变本加厉", "厉行节约", "约法三章", "章台杨柳",
  "柳绿花红", "红光满面", "面面相觑", "觑着机会", "会逢其适",
  "适得其反", "反客为主", "主次分明", "明争暗斗", "斗志昂扬",
  "扬清激浊", "浊泾清渭", "渭阳之情", "情真意切", "切肤之痛",
  "痛改前非", "非同寻常", "常胜将军", "军令如山", "山南海北",
  "北斗之尊", "尊师重道", "道听涂说", "说长道短", "短绠汲深",
  "深入浅出", "出其不意", "意气用事", "事倍功半", "半斤八两",
  "两全其美", "美玉无瑕", "瑕不掩瑜", "瑜百瑕一", "一针见血",
  "血气方刚", "刚正不阿", "阿谀奉承", "承前启后", "后发制人",
  "人迹罕至", "至理名言", "言简意赅", "赅博精深", "深入浅出",
  "出类拔萃", "萃处其中", "中庸之道", "道不拾遗", "遗世独立",
  "立身处世", "世外桃源", "源头活水", "水涨船高", "高谈阔论",
  "论功行赏", "赏心悦目", "目瞪口呆", "呆头呆脑", "脑瓜不灵",
  "灵牙利齿", "齿亡舌存", "存心积虑", "虑无不周", "周而复始",
  "始终如一", "一鸣惊人", "人才济济", "济世安民", "民和年丰",
  "丰衣足食", "食指繁多", "多此一举", "举一反三", "三长两短",
  "短兵相接", "接踵而至", "至死不屈", "屈节辱命", "命中注定",
  "定于一尊", "尊师贵道", "道路以目", "目不斜视", "视死如归",
  "归心似箭", "箭在弦上", "上下其手", "手足无措", "措手不及",
  "及时行乐", "乐此不疲", "疲于奔命", "命运多舛", "舛错不齐",
  "齐心协力", "力不从心", "心直口快", "快马加鞭", "鞭长莫及",
  "及瓜而代", "代人捉刀", "刀山火海", "海底捞针", "针砭时弊",
  "弊帚千金", "金碧辉煌", "煌煌大观", "观望不前", "前呼后拥",
  "拥彗清道", "道骨仙风", "风趣横生", "生财有道", "道尽途穷",
  "穷且益坚", "坚如磐石", "石火电光", "光明磊落", "落落大方",
  "方枘圆凿", "凿壁偷光", "光阴似箭", "箭不虚发", "发号施令",
  "令人发指", "指鹿为马", "马耳东风", "风花雪月", "月黑风高",
  "高屋建瓴", "瓴建高屋", "屋乌之爱", "爱不释手", "手到病除",
  "除暴安良", "良药苦口", "口碑载道", "道旁苦李", "李广难封",
  "封妻荫子", "子丑寅卯", "卯榫相合", "合情合理", "理直气壮",
  "壮士解腕", "腕底生风", "风声鹤唳", "唳天斗地", "地动山摧",
  "摧枯拉朽", "朽木不雕", "雕虫小技", "技艺超群", "群龙无首",
  "首屈一指", "指日可待", "待字闺中", "中庸之道", "道德文章",
  "章句之徒", "徒劳无功", "功德圆满", "满载而归", "归正首丘",
  "丘山之功", "功败垂成", "成也萧何败也萧何", "何去何从", "从容不迫",
  "迫不及待", "待人接物", "物华天宝", "宝刀未老", "老气横秋",
  "秋风扫落叶", "叶公好龙", "龙马精神", "神来之笔", "笔下留情",
  "情同手足", "足智多谋", "谋财害命", "命若悬丝", "丝丝入扣",
  "扣人心弦", "弦歌不辍", "辍毫栖牍", "牍背惊心", "心照不宣",
  "宣化承流", "流芳千古", "古色古香", "香草美人", "人面桃花",
  "花前月下", "下笔千言", "言而有信", "信誓旦旦", "旦夕之间",
  "间不容发", "发纵指示", "示贬于褒", "褒善贬恶", "恶贯满盈",
  "盈千累万", "万象更新", "新官上任三把火", "火眼金睛", "睛睛相对",
  "对牛弹琴", "琴瑟和谐", "谐声会意", "意气相投", "投桃报李",
  "李广射虎", "虎落平阳", "阳春白雪", "雪兆丰年", "年深日久",
  "久旱逢甘雨", "雨打梨花", "花容月貌", "貌似潘安", "安然如故",
  "故弄玄虚", "虚怀若谷", "谷贱伤农", "农工商学", "学富五车",
  "车笠之盟", "盟誓之言", "言听计从", "从容自若", "若无旁人",
  "人多势众", "众望所归", "归马放牛", "牛刀小试", "试金石",
  "石火风灯", "灯红酒绿", "绿水青山", "山重水复", "复蹈前辙",
  "辙乱旗靡", "靡然成风", "风平浪静", "静观其变", "变幻莫测",
  "恻隐之心", "心宽体胖", "胖大海", "海纳百川", "川流不息",
  "息事宁人", "人之常情", "情天孽海", "海枯见底", "底死谩生",
  "生老病死", "死而复生", "生花之笔", "笔扫千军", "军令如山",
  "山栖谷隐", "隐姓埋名", "名正言顺", "顺水人情", "情见乎辞",
  "辞不达意", "意在言外", "外强中干", "干柴烈火", "火光烛天",
  "天寒地冻", "冻解冰释", "释回增美", "美轮美奂", "奂然一新",
  "新亭对泣", "泣血捶膺", "膺图受箓", "箓绶金章", "章句小儒",
  "儒雅风流", "流传千古", "古为今用", "用心良苦", "苦口婆心",
  "心甘情愿", "愿闻其详", "详情细节", "节节败退", "退避三舍",
  "舍己为人", "人定胜天", "天作之合", "合眼摸象", "象牙之塔",
  "塔尖上功德", "德才兼备", "备尝辛苦", "苦尽甘来", "来者不善",
  "善始善终", "终南捷径", "径情直遂", "遂心如意", "意气风发"
];

export interface IdiomContext {
  idiomList: string[];
  idiomSet: Set<string>;
  pinyinIndex: Map<string, string[]>;
  firstCharIndex: Map<string, string[]>;
}

const TRADITIONAL_TO_SIMPLIFIED: Record<string, string> = {
  '萬': '万', '眾': '众', '藝': '艺', '學': '学', '習': '习',
  '書': '书', '畫': '画', '語': '语', '話': '话', '詩': '诗',
  '詞': '词', '讀': '读', '說': '说', '認': '认', '讓': '让',
  '講': '讲', '議': '议', '論': '论', '設': '设', '計': '计',
  '記': '记', '訊': '讯', '調': '调', '談': '谈', '誼': '谊',
  '誠': '诚', '誅': '诛', '誕': '诞', '詢': '询', '該': '该',
  '詳': '详', '試': '试', '誡': '诫', '誣': '诬', '誚': '诮',
  '誤': '误', '誦': '诵', '財': '财', '貨': '货', '販': '贩',
  '貪': '贪', '貧': '贫', '貶': '贬', '購': '购', '貫': '贯',
  '責': '责', '貸': '贷', '貯': '贮', '貽': '贻', '費': '费',
  '貼': '贴', '賀': '贺', '貿': '贸', '賈': '贾', '賊': '贼',
  '資': '资', '賑': '赈', '賒': '赊', '賓': '宾', '賞': '赏',
  '賦': '赋', '賭': '赌', '賢': '贤', '賣': '卖', '賜': '赐',
  '質': '质', '賴': '赖', '賽': '赛', '贏': '赢', '贊': '赞',
  '贈': '赠', '雞': '鸡', '難': '难', '觀': '观', '歡': '欢',
  '對': '对', '戲': '戏', '戰': '战', '戀': '恋', '愛': '爱',
  '態': '态', '慶': '庆', '憂': '忧', '懷': '怀', '懲': '惩',
  '憲': '宪', '憶': '忆', '應': '应', '懦': '懦', '懼': '惧',
  '慘': '惨', '憤': '愤', '憎': '憎', '憐': '怜', '憫': '悯',
  '憩': '憩', '憊': '惫', '憑': '凭', '勵': '励', '勸': '劝',
  '勛': '勋', '動': '动', '勝': '胜', '勞': '劳', '勢': '势',
  '勁': '劲', '勘': '勘', '務': '务', '劍': '剑', '劑': '剂',
  '辦': '办', '功': '功', '加': '加', '劣': '劣', '勇': '勇',
  '華': '华', '葉': '叶', '莫': '莫', '蒼': '苍', '藥': '药',
  '蘇': '苏', '蘆': '芦', '蘭': '兰', '巖': '岩', '崗': '岗',
  '島': '岛', '峽': '峡', '嶺': '岭', '崛': '崛', '崩': '崩',
  '嶽': '岳', '巒': '峦', '驅': '驱', '馳': '驰', '駐': '驻',
  '駕': '驾', '駱': '骆', '駿': '骏', '騎': '骑', '騷': '骚',
  '驚': '惊', '驛': '驿', '體': '体', '髒': '脏', '脫': '脱',
  '脈': '脉', '腦': '脑', '腎': '肾', '腸': '肠', '臉': '脸',
  '膚': '肤', '興': '兴', '與': '与', '舉': '举', '舊': '旧',
  '臨': '临', '艱': '艰', '臺': '台', '舌': '舌', '舍': '舍',
  '舐': '舐', '舖': '铺', '般': '般', '船': '船', '艙': '舱',
  '艘': '艘', '盤': '盘', '監': '监', '盜': '盗', '盛': '盛',
  '盟': '盟', '盡': '尽', '鹽': '盐', '盧': '卢', '頁': '页',
  '頂': '顶', '頃': '顷', '項': '项', '順': '顺', '須': '须',
  '預': '预', '頑': '顽', '頓': '顿', '頒': '颁', '頌': '颂',
  '頗': '颇', '領': '领', '頭': '头', '頸': '颈', '頤': '颐',
  '頰': '颊', '頻': '频', '頷': '颔', '頹': '颓', '顆': '颗',
  '題': '题', '額': '额', '顏': '颜', '顛': '颠', '類': '类',
  '顧': '顾', '顯': '显', '顰': '颦', '風': '风', '飛': '飞',
  '飢': '饥', '飽': '饱', '飾': '饰', '餓': '饿', '餌': '饵',
  '餉': '饷', '餘': '余', '館': '馆', '駭': '骇', '馬': '马',
  '魚': '鱼', '鳥': '鸟', '鳳': '凤', '鴻': '鸿', '鴨': '鸭',
  '鵝': '鹅', '鵲': '鹊', '鵬': '鹏', '鸞': '鸾', '麥': '麦',
  '黃': '黄', '黍': '黍', '黎': '黎', '黏': '黏', '點': '点',
  '黨': '党', '黯': '黯', '鼕': '冬', '鼓': '鼓', '鼠': '鼠',
  '鼻': '鼻', '齊': '齐', '龍': '龙', '龜': '龟',
};

function stripPinyinTones(pinyin: string): string {
  return pinyin
    .replace(/ā/g, 'a').replace(/á/g, 'a').replace(/ǎ/g, 'a').replace(/à/g, 'a')
    .replace(/ē/g, 'e').replace(/é/g, 'e').replace(/ě/g, 'e').replace(/è/g, 'e')
    .replace(/ī/g, 'i').replace(/í/g, 'i').replace(/ǐ/g, 'i').replace(/ì/g, 'i')
    .replace(/ō/g, 'o').replace(/ó/g, 'o').replace(/ǒ/g, 'o').replace(/ò/g, 'o')
    .replace(/ū/g, 'u').replace(/ú/g, 'u').replace(/ǔ/g, 'u').replace(/ù/g, 'u')
    .replace(/ǖ/g, 'v').replace(/ǘ/g, 'v').replace(/ǚ/g, 'v').replace(/ǜ/g, 'u')
    .replace(/ü/g, 'v');
}

function normalizePinyin(pinyin: string): string {
  return stripPinyinTones(pinyin).toLowerCase().replace(/\s+/g, '');
}

function traditionalToSimplified(text: string): string {
  let result = '';
  for (const char of text) {
    result += TRADITIONAL_TO_SIMPLIFIED[char] || char;
  }
  return result;
}

function removeExtraSpaces(text: string): string {
  return text.replace(/\s+/g, '');
}

function buildPinyinIndex(idiomList: string[]): Map<string, string[]> {
  const index = new Map<string, string[]>();
  for (const idiom of idiomList) {
    const detail = getIdiomDetailSafe(idiom);
    if (detail && detail.pinyin) {
      const normalized = normalizePinyin(detail.pinyin);
      if (!index.has(normalized)) {
        index.set(normalized, []);
      }
      index.get(normalized)!.push(idiom);

      const firstCharPinyin = normalizePinyin(detail.pinyin.split(' ')[0] || '');
      if (firstCharPinyin) {
        const key = `first:${firstCharPinyin}`;
        if (!index.has(key)) {
          index.set(key, []);
        }
        if (!index.get(key)!.includes(idiom)) {
          index.get(key)!.push(idiom);
        }
      }
    }
  }
  return index;
}

function buildFirstCharIndex(idiomList: string[]): Map<string, string[]> {
  const index = new Map<string, string[]>();
  for (const idiom of idiomList) {
    const firstChar = idiom.charAt(0);
    if (!index.has(firstChar)) {
      index.set(firstChar, []);
    }
    index.get(firstChar)!.push(idiom);
  }
  return index;
}

const defaultIdiomSet = new Set(idioms);
const defaultPinyinIndex = buildPinyinIndex(idioms);
const defaultFirstCharIndex = buildFirstCharIndex(idioms);

export function createIdiomContext(customIdioms?: string[]): IdiomContext {
  if (customIdioms && customIdioms.length > 0) {
    const list = [...customIdioms];
    const set = new Set(list);
    const pinyinIndex = buildPinyinIndex(list);
    const firstCharIndex = buildFirstCharIndex(list);
    return { idiomList: list, idiomSet: set, pinyinIndex, firstCharIndex };
  }
  return { idiomList: idioms, idiomSet: defaultIdiomSet, pinyinIndex: defaultPinyinIndex, firstCharIndex: defaultFirstCharIndex };
}

export function getIdiomSet(ctx?: IdiomContext): Set<string> {
  return ctx ? ctx.idiomSet : defaultIdiomSet;
}

export function normalizeInput(rawInput: string): string {
  if (!rawInput || typeof rawInput !== 'string') return '';
  let result = rawInput.trim();
  result = removeExtraSpaces(result);
  result = traditionalToSimplified(result);
  return result;
}

export function matchIdiomByPinyin(pinyinInput: string, ctx?: IdiomContext): string[] {
  const normalizedPinyin = normalizePinyin(pinyinInput);
  if (!normalizedPinyin) return [];

  const index = ctx ? ctx.pinyinIndex : defaultPinyinIndex;
  const results: string[] = [];

  const exactMatch = index.get(normalizedPinyin);
  if (exactMatch) {
    results.push(...exactMatch);
  }

  for (const [key, idiomList] of index.entries()) {
    if (key.startsWith('first:')) continue;
    if (key.startsWith(normalizedPinyin) && key !== normalizedPinyin) {
      for (const idiom of idiomList) {
        if (!results.includes(idiom)) {
          results.push(idiom);
        }
      }
    }
  }

  return results;
}

export function isValidIdiom(word: string, ctx?: IdiomContext): boolean {
  if (!word || typeof word !== 'string') return false;
  const normalized = normalizeInput(word);
  if (normalized.length < 4) return false;

  const set = ctx ? ctx.idiomSet : defaultIdiomSet;
  if (set.has(normalized)) return true;

  const pinyinMatches = matchIdiomByPinyin(normalized, ctx);
  return pinyinMatches.length > 0;
}

export function resolveIdiom(word: string, ctx?: IdiomContext): string | null {
  if (!word || typeof word !== 'string') return null;
  const normalized = normalizeInput(word);
  if (!normalized) return null;

  const set = ctx ? ctx.idiomSet : defaultIdiomSet;
  if (set.has(normalized)) return normalized;

  const pinyinMatches = matchIdiomByPinyin(normalized, ctx);
  if (pinyinMatches.length > 0) {
    return pinyinMatches[0];
  }

  return null;
}

export function getFirstChar(idiom: string): string {
  return idiom.charAt(0);
}

export function getLastChar(idiom: string): string {
  return idiom.charAt(idiom.length - 1);
}

export function canChain(prev: string, next: string): boolean {
  return getLastChar(prev) === getFirstChar(next);
}

export function getRandomIdiom(ctx?: IdiomContext): string {
  const list = ctx ? ctx.idiomList : idioms;
  return list[Math.floor(Math.random() * list.length)];
}

export function getValidNextIdioms(currentIdiom: string, ctx?: IdiomContext): string[] {
  const list = ctx ? ctx.idiomList : idioms;
  const lastChar = getLastChar(currentIdiom);
  return list.filter(i => i.startsWith(lastChar) && i !== currentIdiom);
}

export function searchIdioms(
  query: string,
  options: { firstChar?: string; usedIdioms?: Set<string>; ctx?: IdiomContext; limit?: number } = {}
): string[] {
  const { firstChar, usedIdioms, ctx, limit = 10 } = options;
  const list = ctx ? ctx.idiomList : idioms;
  const normalizedQuery = normalizeInput(query).toLowerCase();
  const pinyinIndex = ctx ? ctx.pinyinIndex : defaultPinyinIndex;

  let candidates: string[] = [];

  if (firstChar) {
    const firstCharIndex = ctx ? ctx.firstCharIndex : defaultFirstCharIndex;
    candidates = firstCharIndex.get(firstChar) || [];
  } else {
    candidates = [...list];
  }

  const results: string[] = [];
  const seen = new Set<string>();

  const addResult = (idiom: string) => {
    if (seen.has(idiom)) return;
    if (usedIdioms && usedIdioms.has(idiom)) return;
    if (firstChar && !idiom.startsWith(firstChar)) return;
    seen.add(idiom);
    results.push(idiom);
  };

  if (normalizedQuery) {
    const pinyinMatches = matchIdiomByPinyin(normalizedQuery, ctx);
    for (const idiom of pinyinMatches) {
      addResult(idiom);
      if (results.length >= limit) return results;
    }

    for (const idiom of candidates) {
      if (idiom.includes(normalizedQuery)) {
        addResult(idiom);
        if (results.length >= limit) return results;
      }
    }

    for (const [key, idiomList] of pinyinIndex.entries()) {
      if (key.startsWith('first:')) continue;
      if (key.includes(normalizedQuery)) {
        for (const idiom of idiomList) {
          addResult(idiom);
          if (results.length >= limit) return results;
        }
      }
    }
  } else {
    for (const idiom of candidates) {
      addResult(idiom);
      if (results.length >= limit) return results;
    }
  }

  return results;
}

export type AnswerErrorType = 'not_idiom' | 'first_char_mismatch' | 'already_used';

export interface AnswerValidation {
  valid: boolean;
  errorType?: AnswerErrorType;
  resolvedIdiom?: string;
  suggestion?: string;
  expectedFirstChar?: string;
}

export function validateAnswer(
  rawAnswer: string,
  currentIdiom: string,
  usedIdioms: Set<string>,
  ctx?: IdiomContext
): AnswerValidation {
  const normalized = normalizeInput(rawAnswer);

  if (!normalized) {
    return { valid: false, errorType: 'not_idiom', suggestion: '请输入一个成语' };
  }

  const resolved = resolveIdiom(normalized, ctx);

  if (!resolved) {
    const lastChar = getLastChar(currentIdiom);
    const suggestions = searchIdioms(normalized, { firstChar: lastChar, usedIdioms, ctx, limit: 3 });
    return {
      valid: false,
      errorType: 'not_idiom',
      suggestion: suggestions.length > 0
        ? `你是不是想说：${suggestions.join('、')}？`
        : '请确认是否为正确的成语，也可以尝试输入拼音',
    };
  }

  const lastChar = getLastChar(currentIdiom);
  const firstChar = getFirstChar(resolved);

  if (lastChar !== firstChar) {
    const suggestions = searchIdioms('', { firstChar: lastChar, usedIdioms, ctx, limit: 3 });
    return {
      valid: false,
      errorType: 'first_char_mismatch',
      resolvedIdiom: resolved,
      expectedFirstChar: lastChar,
      suggestion: suggestions.length > 0
        ? `试试这些以「${lastChar}」开头的成语：${suggestions.join('、')}`
        : `需要以「${lastChar}」开头的成语`,
    };
  }

  if (usedIdioms.has(resolved)) {
    const suggestions = searchIdioms('', { firstChar: lastChar, usedIdioms, ctx, limit: 3 });
    return {
      valid: false,
      errorType: 'already_used',
      resolvedIdiom: resolved,
      suggestion: suggestions.length > 0
        ? `试试这些：${suggestions.join('、')}`
        : '换一个成语试试吧',
    };
  }

  return { valid: true, resolvedIdiom: resolved };
}
