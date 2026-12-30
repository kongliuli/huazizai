const food=`街头小吃 糖葫芦 臭豆腐 烤冷面 煎饼果子 肉夹馍 生煎包 章鱼小丸子 葱油饼 烤红薯 铁板鱿鱼 鸡蛋灌饼 蚵仔煎 锅贴 炸鸡排 烤羊肉串 萝卜牛杂 炸酱串串 鸡蛋仔 胡椒饼 驴肉火烧
粉面江湖 兰州牛肉面 武汉热干面 重庆小面 柳州螺蛳粉 桂林米粉 山西刀削面 河南烩面 北京炸酱面 担担面 油泼面 过桥米线 肠粉 宜宾燃面 牛肉河粉 沙茶面 阳春面 酸辣粉 葱油拌面 羊肉泡馍 凉皮
家乡名菜 北京烤鸭 宫保鸡丁 麻婆豆腐 红烧肉 糖醋里脊 松鼠桂鱼 剁椒鱼头 白切鸡 东坡肉 锅包肉 地三鲜 西湖醋鱼 鱼香肉丝 回锅肉 佛跳墙 夫妻肺片 水煮鱼 梅菜扣肉 葱烧海参 盐水鸭
聚餐必点 重庆火锅 潮汕牛肉锅 酸菜鱼 大盘鸡 烤鱼 麻辣香锅 小龙虾 椰子鸡 铁锅炖 烤全羊 黄焖鸡 煲仔饭 菠萝咕咾肉 蒜蓉扇贝 避风塘炒蟹 干锅花菜 啤酒鸭 口水鸡 辣子鸡 羊蝎子
甜品茶点 双皮奶 杨枝甘露 豆花 冰粉 汤圆 红豆沙 绿豆糕 蛋挞 月饼 桂花糕 青团 玫瑰鲜花饼 芋圆 麻薯 酒酿圆子 驴打滚 糖油粑粑 仙草冻 酥皮菠萝包 黑芝麻糊`
const pet=`在家撒欢 睡成一个圈 霸占沙发 偷看镜子 钻进纸箱 做梦蹬腿 晒过暖阳 找到秘密基地 抱着玩具睡
一起探险 追过落叶 见过大海 踩过雪地 闻过花香 认识新朋友 坐过车 看过日落 听过雨声
亲密时刻 主动蹭蹭 一起跨年 拍过合照 守在门口等我 陪我加班 靠着我入睡 听懂自己的名字 收到生日礼物`
const family=`60年代 听收音机 用过粮票 看露天电影 点煤油灯 推过独轮车 穿手缝布鞋
70年代 骑二八大杠 玩滚铁环 跳皮筋 逛供销社 打过酱油 背军绿书包
80年代 看黑白电视 听磁带 吃冰棍 拍全家福 用搪瓷杯 贴过明星画
90年代 打公用电话 玩小霸王 租录像带 用过传呼机 逛夜市 写过信
00年代 上过网吧 用过翻盖手机 看春节晚会 刻过光盘 聊过QQ 拍数码照片`
const year=`今年的关键词是什么？|最想重温的一个瞬间？|谁给了你力量？|第一次尝试了什么？|最难熬的一关是什么？|有什么小事让你快乐？|最想感谢自己的地方？|想给明年留一句什么话？`
const configs=[
['吃货图鉴','food','#fff8eb #ffdb79 #412416 #bd371d','风味收集社','从 100 道美食里，勾出你吃过的那几道。',food],
['年度总结','year','#f1f4ff #253678 #182759 #394fc1','岁末手记','用 8 个回答，写一封寄给未来的信。',year],
['毛孩子成就','pet','#f5f3ff #ded3ff #36205c #7042bd','爪印俱乐部','挑几件一起做过的小事，留住快乐的证据。',pet],
['家庭回忆录','book','#f5f3e9 #d6e4cf #213e36 #256252','一家人的时光','和家人聊聊，这些老物件和往事还记得吗？',family]]
import {readFileSync,writeFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {createHash} from 'node:crypto'
// F1 菜单码依赖 100 道菜单的固定顺序。菜单变更时需同步升级协议。
if(createHash('sha256').update(food).digest('hex')!=='c17ea02f74b91790de526182505772e77ca7305ec64c0160d802f2b18c672878')throw Error('菜单变动需先升级 F1 菜单码并兼容旧顺序')
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
const standalone=process.argv[2]==='--standalone'
if(standalone&&!process.argv[3])throw Error('请指定单文件版输出目录')
const target=standalone?resolve(process.argv[3]):null
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const code=stripTypeScriptTypes(readFileSync('app.ts','utf8')),base=readFileSync('base.html','utf8')
if(new Set(food.split('\n').flatMap(g=>g.split(' ').slice(1))).size!==100)throw Error('美食数量异常')
const backup=stripTypeScriptTypes(readFileSync('backup.ts','utf8')).replace(/[ \t]+$/gm,'')
for(const config of configs){
 const path=target??'../apps/'+config[1]
 mkdirSync(path,{recursive:true})
 const moduleFile={food:'dinner.ts',book:'memoir.ts',year:'annual.ts',pet:'album.ts'}[config[1]]
 const modules=config[1]==='food'?[moduleFile,'collections.ts','medals.ts','meals.ts']:config[1]==='year'?[moduleFile,'cover.ts']:[moduleFile]
 const extension=modules.map(moduleFile=>moduleFile?'\n'+stripTypeScriptTypes(readFileSync(moduleFile,'utf8')).replace(/[ \t]+$/gm,''):'').join('')
 // Local file URLs cannot safely share image pixels with an exportable canvas.
 const cover='data:image/jpeg;base64,'+readFileSync('../exhibit/'+config[1]+'-small.jpg').toString('base64')
 const template=standalone?base
  .replace('<link rel="icon" href="../icon.svg">','')
  .replace('<script src="../support.js" defer></script>','')
  .replace('<script src="../return.js" defer></script>','')
  .replace('<a class="home-link" href="../">化自在</a>','<span class="home-link">化自在</span>')
  :base
  .replace('<link rel="icon" href="../icon.svg">','<link rel="icon" href="../../icon.svg">')
  .replace('<script src="../support.js" defer></script>','<script src="../../support.js" defer></script>')
  .replace('<script src="../return.js" defer></script>','<script src="../../return.js" defer></script>')
  .replace('<a class="home-link" href="../">化自在</a>','<a class="home-link" href="../../">化自在</a>')
 const archive=['year','book'].includes(config[1])?readFileSync('../shared/archive.js','utf8').replaceAll('\r\n','\n')+'\n':''
 const direct=config[1]==='pet'?'':'\n'+stripTypeScriptTypes(readFileSync('direct.ts','utf8'))
 const themeCss=readFileSync('themes/'+config[1]+'.css','utf8').trim()
 const html=template.replace('/* THEME_CSS */',()=>themeCss).replaceAll('NAME',config[0]).replace('CODE',()=>archive+code.replace('CONFIG',JSON.stringify(config)).replace('COVER_DATA',JSON.stringify(cover))+extension+'\n'+backup+direct)
 if(standalone&&(html.includes('../')||html.includes('../../')))throw Error('单文件版包含外部路径')
 writeFileSync(join(path,standalone?config[0]+'.html':'index.html'),html)
}
