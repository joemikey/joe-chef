// Each category shares one K3 panel across the rack, atlas and forge.
// The existing panel filenames identify their original artwork.
const enamels = [
  ['meat', '家常荤菜', 'cinnabar', '朱砂红釉', 'tomato-eggs', '#a32221'],
  ['veg', '清爽素菜', 'bamboo', '松烟竹青釉', 'bok-choy-mushrooms', '#365f4a'],
  ['seafood', '鲜美海味', 'celadon', '海青天青釉', 'garlic-shrimp-vermicelli', '#177885'],
  ['staple', '主食饭面', 'osmanthus', '鎏金秋桂釉', 'egg-fried-rice', '#b56121'],
  ['soup', '温润汤羹', 'amber', '琥珀明黄釉', 'shredded-potatoes', '#d49428'],
  ['cold', '爽口凉菜', 'jade', '翠玉绿釉', 'double-pepper-beef', '#118258'],
  ['dessert', '中式甜品', 'crimson', '绛紫枣红釉', 'stir-fried-yellow-beef', '#802145']
].map(([id, title, enamel, enamelLabel, panel, color]) => ({
  id, title, enamel, enamelLabel, enamelFrame: 'images/k3-frames/' + panel + '-frame.webp', color
}));
const dishCategories = [{id: 'all', title: '全部'}, ...enamels];
const glazeByCategory = new Map(enamels.map(glaze => [glaze.id, glaze]));

function withEnamel(dish, seed) {
  const {enamel, enamelLabel, enamelFrame} = glazeByCategory.get(dish.category);
  const editedTitle = seed && dish.faceTitle !== seed.faceTitle && dish.faceTitle;
  const editedCaption = seed && dish.faceText !== seed.faceText && dish.faceText;
  const subtitle = editedTitle || editedCaption || dish.enamelSub || dish.enamelSubtitle || dish.faceTitle || dish.faceText || '';
  return {...dish, enamel, enamelLabel, enamelFrame, enamelSub: subtitle, enamelSubtitle: subtitle};
}

const trialDishes = [
  ['meat', 'kung-pao-chicken', '宫保鸡丁', 'Kung Pao Chicken'],
  ['meat', 'braised-pork-belly', '红烧肉', 'Braised Pork Belly'],
  ['meat', 'sweet-sour-ribs', '糖醋排骨', 'Sweet & Sour Ribs'],
  ['meat', 'yuxiang-pork', '鱼香肉丝', 'Yuxiang Shredded Pork'],
  ['meat', 'twice-cooked-pork', '回锅肉', 'Twice-Cooked Pork'],
  ['meat', 'cola-chicken-wings', '可乐鸡翅', 'Cola Chicken Wings'],
  ['veg', 'di-san-xian', '地三鲜', 'Di San Xian'],
  ['veg', 'dry-fried-green-beans', '干煸四季豆', 'Dry-Fried Green Beans'],
  ['veg', 'mapo-tofu', '麻婆豆腐', 'Mapo Tofu'],
  ['veg', 'oyster-sauce-lettuce', '蚝油生菜', 'Oyster Sauce Lettuce'],
  ['veg', 'garlic-broccoli', '蒜蓉西兰花', 'Garlic Broccoli'],
  ['seafood', 'steamed-sea-bass', '清蒸鲈鱼', 'Steamed Sea Bass'],
  ['seafood', 'braised-prawns', '油焖大虾', 'Braised Prawns'],
  ['seafood', 'ginger-scallion-crab', '葱姜炒蟹', 'Ginger Scallion Crab'],
  ['seafood', 'salt-pepper-squid', '椒盐鱿鱼', 'Salt & Pepper Squid'],
  ['staple', 'scallion-oil-noodles', '葱油拌面', 'Scallion Oil Noodles'],
  ['staple', 'yangchun-noodles', '阳春面', 'Yangchun Noodles'],
  ['staple', 'claypot-rice', '腊味煲仔饭', 'Cantonese Claypot Rice'],
  ['staple', 'chive-pockets', '韭菜盒子', 'Golden Chive Pockets'],
  ['soup', 'winter-melon-rib-soup', '冬瓜排骨汤', 'Winter Melon Rib Soup'],
  ['soup', 'corn-rib-soup', '玉米排骨汤', 'Corn & Rib Soup'],
  ['cold', 'smashed-cucumber', '拍黄瓜', 'Smashed Cucumber Salad'],
  ['cold', 'saliva-chicken', '口水鸡', 'Sichuan Mouthwatering Chicken'],
  ['dessert', 'mango-pomelo-sago', '杨枝甘露', 'Mango Pomelo Sago'],
  ['dessert', 'osmanthus-fermented-rice-balls', '桂花酒酿圆子', 'Osmanthus Rice Balls'],
  ['dessert', 'red-bean-double-skin-milk', '红豆双皮奶', 'Red Bean Double-Skin Milk'],
  ['dessert', 'osmanthus-stuffed-lotus-root', '桂花糯米藕', 'Osmanthus Lotus Root'],
  ['dessert', 'rock-sugar-stewed-pear', '冰糖雪梨', 'Rock Sugar Stewed Pear']
].map(([category, id, name, enamelSub]) => ({
  category, id, name, enamelSub, faceTitle: '', faceText: '', testDish: true,
  ingredients: [], steps: [], attempts: [], noteIds: []
}));

const kitchenNotes = [
  { id: 'beef-velvet-marinade', category: 'prep', title: '牛肉逆纹腌制嫩滑三步',
    text: '半斤牛肉逆纹切薄片，分两次抓入两勺葱姜水，等碗底见干、肉片发黏，再抓匀生抽和半勺淀粉。最后拌一勺熟油把肉片分开，下锅滑至变色盛出，等双椒炒香再回锅。',
    dishIds: ['double-pepper-beef', 'stir-fried-yellow-beef'] },
  { id: 'cold-water-blanch-meat', category: 'prep', title: '冷水下锅焯肉去腥不缩柴',
    text: '排骨或五花肉放进冷水里，加两片姜和一勺料酒，中火慢慢煮开，让浮沫聚到水面。撇净浮沫就捞，用温水洗净骨缝和肉皮上的渣，趁热接着炖。',
    dishIds: ['braised-pork-belly', 'sweet-sour-ribs', 'winter-melon-rib-soup', 'corn-rib-soup'] },
  { id: 'potato-starch-rinse', category: 'prep', title: '土豆丝淘净表层淀粉才爽脆',
    text: '土豆切丝随手放进清水，轻抓两遍，每遍都换水，洗到能看清碗底。下锅前捞进漏篮抖干，少了表面那层淀粉，丝丝容易炒散，锅底也少一层糊。',
    dishIds: ['shredded-potatoes'] },
  { id: 'blanch-greens-oil-salt', category: 'prep', title: '绿叶菜沸水点油盐焯烫保翠绿',
    text: '宽水大沸，点几滴油和一小勺盐，菜梗先入水，再把菜叶压下去。嫩叶焯三十至四十秒，刚变翠绿就捞出摊开，西兰花掰成小朵，以梗心刚能扎透为准。',
    dishIds: ['oyster-sauce-lettuce', 'garlic-broccoli', 'bok-choy-mushrooms'] },
  { id: 'shrimp-fish-deodorize', category: 'prep', title: '大虾开背挑线与蒸鱼彻除腥气',
    text: '剪去虾须，沿虾背浅片一刀挑净黑线，留住腹部相连的一层肉，蒜蓉就能铺进刀口。蒸整鱼用葱姜垫起鱼身，薄抹猪油，蒸好先倒净盘底积汁，再淋豉油和热油。',
    dishIds: ['garlic-shrimp-vermicelli', 'steamed-sea-bass', 'braised-prawns'] },
  { id: 'meat-grain-cutting', category: 'knife', title: '肉丝顺纹切、肉片逆纹切',
    text: '鱼香肉丝先顺着瘦肉的长纹切片，再沿纹切成筷子头粗的丝，翻炒时能保持整条。双椒牛肉和回锅肉要横着纹理片薄，让刀口截短纤维，入口容易嚼断。',
    dishIds: ['yuxiang-pork', 'double-pepper-beef', 'stir-fried-yellow-beef', 'twice-cooked-pork'] },
  { id: 'flat-base-root-cuts', category: 'knife', title: '圆滑根茎先削平底防滚刀伤手',
    text: '土豆、莲藕或茄子先从侧面片下一薄片，平面朝下放稳，按一下确认不滚再动刀。切冬瓜也先落稳底面，扶菜的手指内扣，用指节抵住刀侧送菜，片厚才匀。',
    dishIds: ['shredded-potatoes', 'di-san-xian', 'osmanthus-stuffed-lotus-root', 'winter-melon-rib-soup'] },
  { id: 'smash-cucumber-texture', category: 'knife', title: '拍黄瓜用宽刀面拍裂而非直切',
    text: '黄瓜擦干放平，把宽刀面贴在瓜身上，刀刃朝外，掌根轻压到瓜身纵向裂开。沿裂口分条再斜切成一口大的块，凹凸的断面兜得住蒜末，拌醋时少出水。',
    dishIds: ['smashed-cucumber'] },
  { id: 'score-wings-underside', category: 'knife', title: '鸡翅背面斜划两刀既入味又保整皮',
    text: '把鸡翅皮面朝下，在背面最厚处斜划两刀，刀尖切到骨旁就停。擦干后先煎完整的皮面，等鸡皮金黄再翻，背面的刀口张开，可乐汁就能裹到厚肉里。',
    dishIds: ['cola-chicken-wings'] },
  { id: 'gold-silver-garlic-wash', category: 'knife', title: '金银蒜切米粒大并冲去黏液才酥香',
    text: '大蒜切成米粒大的末，分成两份，把要炸的那一份淘去黏液，挤干再用厨房纸吸水。凉油小火慢推，蒜末刚呈浅金就离火，借余温拌入另一半生蒜，酥香里留一口鲜。',
    dishIds: ['garlic-shrimp-vermicelli', 'garlic-broccoli'] },
  { id: 'hot-wok-cold-oil', category: 'heat', title: '热锅凉油铁锅物理防粘法',
    text: '空铁锅用中大火烧到刚冒一丝烟，转动锅身，让新倒的凉油润过锅底和四壁。趁油膜均匀下蛋液或肉丝，底面先定型再轻推，锅铲贴底就能整片带起。',
    dishIds: ['tomato-eggs', 'egg-fried-rice', 'yuxiang-pork'] },
  { id: 'caramel-sugar-bubbles', category: 'heat', title: '红烧炒糖色看枣红大泡转小泡',
    text: '冰糖敲碎，冷油下锅，用最小火慢慢推到融化。糖液从琥珀色转浅枣红、大泡缩成细沫时，马上倒入沥干的肉块翻匀。等到颜色发黑再下肉，苦味已进了糖里。',
    dishIds: ['braised-pork-belly', 'sweet-sour-ribs'] },
  { id: 'soft-curd-scrambled-eggs', category: 'heat', title: '炒蛋留一成溏心即刻盛出',
    text: '蛋液入锅，边缘一凝住就用铲子往里轻推，让生蛋液流到空出的锅面。蛋块成形、表面还泛湿光时盛出，等番茄炒出沙汤再回锅，拌到没有流动蛋液就装盘。',
    dishIds: ['tomato-eggs'] },
  { id: 'dry-fry-render-fat', category: 'heat', title: '干煸与回锅先中小火耐心逼出油气',
    text: '四季豆擦干，用中小火勤翻，煸到表皮起皱，再掰开最粗的一根确认熟透才下蒜末。回锅肉薄片慢煎到边缘卷成灯盏窝，舀去一半余油，再推入豆瓣酱。',
    dishIds: ['dry-fried-green-beans', 'twice-cooked-pork'] },
  { id: 'soup-boil-then-simmer', category: 'heat', title: '炖汤先大火滚五分钟再微沸慢熬',
    text: '焯净的排骨放入热水，大火滚五分钟，让翻动的汤水把浮油打散，汤色渐浓。再调小火，留锅边间歇冒小泡，炖到筷子能扎进肉里才下冬瓜，瓜熟肉也不散。',
    dishIds: ['winter-melon-rib-soup', 'corn-rib-soup'] },
  { id: 'vinegar-along-rim', category: 'flavor', title: '沿热锅边烹醋挥发尖酸剩陈香',
    text: '土豆丝快出锅时拨开一点空当，沿热锅内壁淋一勺醋，听见滋啦声就翻匀。锅边那层薄醋先蒸掉些尖锐酸气，想再添一点鲜酸，起锅时补几滴就够。',
    dishIds: ['shredded-potatoes', 'yuxiang-pork'] },
  { id: 'sweet-sour-ratio', category: 'flavor', title: '糖醋口 12345 黄金手顺比例',
    text: '用同一把勺量一勺料酒、两勺生抽、三勺糖、四勺香醋、五勺清水，先在碗里化开。排骨焖软再倒汁收亮，做鱼香肉丝则先少放碗汁，尝过再补，免得甜味盖住豆瓣香。',
    dishIds: ['sweet-sour-ribs', 'yuxiang-pork'] },
  { id: 'thin-slurry-glaze', category: 'flavor', title: '勾薄芡分次下锅亮泽挂汁不结坨',
    text: '土豆淀粉和冷水按一比五调匀，临下锅把碗底沉粉再搅开。汤汁微沸时转小火，分两三次沿锅淋，每次轻推到汁水透亮再看稀稠，刚能挂住豆腐就停。',
    dishIds: ['mapo-tofu', 'oyster-sauce-lettuce', 'yuxiang-pork'] },
  { id: 'doubanjiang-low-heat', category: 'flavor', title: '郫县豆瓣酱剁细冷油小火慢推红油',
    text: '郫县豆瓣先剁细，连豆瓣皮也切小，放进凉油用小火慢推。看到锅边析出透亮红油、闻到豆香，就下姜蒜和配菜。酱本身咸，最后尝过汤汁再补盐。',
    dishIds: ['mapo-tofu', 'twice-cooked-pork', 'yuxiang-pork'] },
  { id: 'salt-last-gloss-oil', category: 'flavor', title: '炒青菜临起锅撒盐并淋一圈明油',
    text: '青菜先炒梗后炒叶，看到叶片刚软，临出锅十秒才撒盐翻匀，盘底就少积一汪菜水。沿锅边淋半勺熟油提亮，换成葱油拌面，也留半勺葱油最后拌，葱香更清楚。',
    dishIds: ['bok-choy-mushrooms', 'oyster-sauce-lettuce', 'scallion-oil-noodles'] }
].map(note => ({...note, example: true}));

const notesForDish = id => kitchenNotes.filter(note => note.dishIds.includes(id)).map(note => note.id);

window.KITCHEN_JOURNAL = {
  dishCategories,
  enamels,
  categories: [
    { id: 'prep', title: '食材准备', icon: 'basket' },
    { id: 'knife', title: '刀工', icon: 'knife' },
    { id: 'heat', title: '火候', icon: 'flame' },
    { id: 'flavor', title: '调味', icon: 'spoon' }
  ],
  dishes: [
    {
      id: 'tomato-eggs', category: 'veg', name: '番茄炒蛋', example: true, enamelSub: 'Tomato & Eggs',
      faceTitle: '番茄出汁再回蛋', faceText: '鸡蛋刚凝固就盛出，等番茄变软出汁，再把鸡蛋轻轻拌进去。',
      ingredients: [['番茄', '2 个'], ['鸡蛋', '3 个'], ['食用油', ''], ['盐', '']],
      prep: ['番茄洗净切成小块，鸡蛋打入碗中搅匀。'],
      steps: ['锅中放油，倒入蛋液，等边缘凝固后轻轻推散，盛出备用。', '将番茄倒入锅里，翻炒到变软、有汁水。', '把鸡蛋倒回锅里，轻轻拌匀，加盐调味后盛盘。'],
      tips: ['先单独炒鸡蛋，等番茄出汁后再回锅，方便掌握蛋的口感。'],
      noteIds: notesForDish('tomato-eggs'),
      attempts: []
    },
    {
      id: 'shredded-potatoes', category: 'veg', name: '酸辣土豆丝', example: true, enamelSub: 'Hot & Sour Shredded Potatoes',
      faceTitle: '沿锅边烹醋', faceText: '土豆丝和青椒炒熟后，沿锅边加醋，翻匀起锅。',
      ingredients: [['土豆', '1 个'], ['青椒', '半个'], ['干辣椒', ''], ['醋', ''], ['盐', ''], ['食用油', '']],
      prep: ['土豆削皮后切丝，清水漂洗，沥干。青椒切丝，干辣椒剪成小段。'],
      steps: ['锅中放油，炒香干辣椒。', '加入土豆丝和青椒丝，翻炒均匀至熟。', '沿锅边加醋，加盐翻匀，盛盘。'],
      tips: ['切片时尽量厚薄一致，后面切出来的丝更容易一起炒熟。'],
      noteIds: notesForDish('shredded-potatoes'),
      attempts: []
    },
    {
      id: 'bok-choy-mushrooms', category: 'veg', name: '香菇炒青菜', example: true, enamelSub: 'Bok Choy & Shiitake',
      faceTitle: '先炒香菇，再下青菜', faceText: '先让香菇炒出香气，再依次放入菜梗和菜叶，最后加盐。',
      ingredients: [['小青菜', ''], ['鲜香菇', '4 朵'], ['食用油', ''], ['盐', '']],
      prep: ['青菜逐叶洗净，沥干水。香菇去蒂后切片。'],
      steps: ['油热后放入香菇片翻炒至熟。', '加青菜，先放菜梗再放叶片，翻炒至熟。', '加盐拌匀，装盘。'],
      tips: ['梗和叶分开下锅，更容易让两者都达到自己喜欢的口感。'],
      noteIds: notesForDish('bok-choy-mushrooms'),
      attempts: []
    },
    {
      id: 'garlic-shrimp-vermicelli', category: 'seafood', name: '蒜蓉粉丝虾', enamelSub: 'Garlic Shrimp & Vermicelli',
      faceTitle: '金银蒜蓉酱', faceText: '一半蒜末小火炒香，一半留到出锅前。锅底薄铺蒜酱，让粉丝也吸足鲜味。',
      ingredients: [
        ['大虾、龙口粉丝', '按需'],
        ['大蒜', '2 头'],
        ['线椒或小米辣', '按口味'],
        ['葱花', '一大把'],
        ['食用油', '炒蒜用，稍多些'],
        ['生抽', '炒酱 2 勺，焖粉丝另取适量'],
        ['蚝油', '1 勺'],
        ['白糖', '1 小勺'],
        ['盐、鸡精', '少许盐、1 滴鸡精'],
        ['黄酒', '少许，可选'],
        ['老抽、清水', '1 小勺老抽、半小碗清水']
      ],
      prep: [
        '大虾剪去虾须，摘头时顺手抽出虾线，再从背部中间片开，方便铺蒜酱。',
        '这份做法选配料表只有绿豆淀粉的龙口粉丝，避开掺豌豆淀粉的款。用冷水或温水泡软，赶时间可用热水。沥水后剪短，吃时更好夹。',
        '两头大蒜剁末或捣泥，均分两份。一半用清水冲去黏液，充分沥干，留作金蒜；另一半保留生蒜汁，留作银蒜。',
        '线椒切末，喜欢更辣可换小米辣。葱切成葱花，留到最后撒。'
      ],
      phases: [
        { title: '熬金银蒜蓉酱', steps: [
          '炒金蒜。锅中多放些油，小火慢炒洗净沥干的那半份蒜末。看到边缘微黄、闻到干香就下线椒末，再炒几十秒。',
          '关火调味。依次加入 2 勺生抽、1 勺蚝油、1 小勺白糖、少许盐和 1 滴鸡精。喜欢酒香可加少许黄酒。',
          '出银蒜。重新开小火炒匀调料，倒入剩下的生蒜末，快速翻炒十几秒即盛出，锅底留少许蒜油。'
        ] },
        { title: '煎虾，铺粉丝，焖入味', steps: [
          '大火煎虾。用锅底的蒜油把虾煎到两面变红、虾身卷曲，直接盛出。这一步不加调料。',
          '铺底。砂锅或炒锅底薄薄抹一层蒜蓉酱，铺上泡软剪短的粉丝。淋适量生抽、1 小勺老抽和半小碗清水。酱里已有盐，这一步不用再加。',
          '焖煮。把虾平铺在粉丝上，剩余的蒜蓉酱均匀盖在虾背。煮沸后盖盖焖约 2 分钟，至虾肉熟透、粉丝吸足汤汁。',
          '上桌。开盖撒上一大把葱花，趁热把锅底的蒜汁和粉丝拌匀。可当菜，也可当主食。'
        ] }
      ],
      tips: ['金银蒜蓉酱也可以用来做蒜蓉扇贝、生蚝、鸡翅，或作烧烤蒜酱。'],
      noteIds: notesForDish('garlic-shrimp-vermicelli'), attempts: []
    },
    {
      id: 'double-pepper-beef', category: 'meat', name: '双椒牛肉', example: false, enamelSub: 'Double Pepper Beef',
      faceTitle: '青红双椒 · 嫩炒待记', faceText: '做法与实做心得待补充，点击编辑卡面随时录入。',
      ingredients: [], steps: [], noteIds: [], attempts: []
    },
    {
      id: 'egg-fried-rice', category: 'staple', name: '蛋炒饭', example: false, enamelSub: 'Egg Fried Rice',
      faceTitle: '粒粒金黄 · 锅气待记', faceText: '做法与实做心得待补充，点击编辑卡面随时录入。',
      ingredients: [], steps: [], noteIds: [], attempts: []
    },
    {
      id: 'stir-fried-yellow-beef', category: 'meat', name: '小炒黄牛肉', example: false, enamelSub: 'Hunan Stir-Fried Beef',
      faceTitle: '鲜嫩快炒 · 做法待记', faceText: '做法与实做心得待补充，点击编辑卡面随时录入。',
      ingredients: [], steps: [], noteIds: [], attempts: []
    }
  ].concat(trialDishes).map(dish => withEnamel(dish, dish)),
  notes: kitchenNotes
};
