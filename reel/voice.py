# Only the scripted narration is synthesized. No family audio or images go to the speech service.
import asyncio,edge_tts,json,pathlib,sys
path=pathlib.Path(__file__).parent
lines=[
  "看我闺女画的这口牙。",
  "眼熟吧？",
  "我跟闺女，平时最爱玩儿双人成行。",
  "这回，她把自己想玩的关卡，直接画纸上了。",
  "一开始，就这三张。",
  "我拍下来，给 G P T 六点三，Astra，出了道题。",
  "照着她的画，做个我俩能一起玩的网页游戏。",
  "第一版，能蹦了。",
  "我说，咱改成三D的吧。",
  "结果一分屏，好家伙，我家多了俩人。",
  "让它再改。一人一边，这就对了。",
  "她又画了四关。",
  "看这只鸟，我管左右，她管高低。",
  "打蜂后，我先摇铃，她拿花杖接招。",
  "还记得开头那口牙吗？",
  "一人拽一边。",
  "使劲儿！",
  "嘿，它笑了。",
  "以前啊，都是我带她过关。",
  "现在，得我问她了。",
  "闺女，这关咋过呀？"
]
async def single(i,line):
 out=path/'work'/('vo%02d.mp3'%i)
 if out.exists() and out.stat().st_size>1000:return
 async with gate:
  for k in range(3):
   try:
    await edge_tts.Communicate(line,'zh-CN-YunxiNeural',rate=('+10%' if i<15 else '+2%'),pitch='-4Hz').save(str(out))
    print(i,out.stat().st_size,flush=True)
    return
   except Exception as e:print(str(e)[:90],flush=True)
async def run():
 global gate
 gate=asyncio.Semaphore(3)
 await asyncio.gather(*(single(i,l) for i,l in enumerate(lines)))
asyncio.run(run())
