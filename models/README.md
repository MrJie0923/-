# 纸上奇旅 · 角色工作室

角色的正面造型来自 [大麦](../assets/p00.webp) 和 [小满](../assets/p10.webp)。使用内置图像生成工具补全了[三视图](../assets/turnaround.webp)，用于判断身材比例、配件位置和侧面轮廓。三视图里的背面和部分细节是对原画的推测。

## 编辑角色

大麦的背带裤和背包上缝着麦穗，小满的蝴蝶结和背包上别着画册最后一页的风筝。徽章由脚本生成并跟随头部或躯干骨骼。2D 原画和三视图保留最初的服装设计。

用 Blender 4.5 LTS 打开 Damai.blend 或 Xiaoman.blend。模型将布料、毛线、鞋和纽扣按材质分组，并带有顶点颜色和骨架。在实体视图中选择顶点颜色即可查看。需要调骨骼时，开启叠加显示，选中骨架后进入姿态模式。

模型生成脚本会重建并覆盖这两个 .blend 文件和 assets 下的两个 GLB。若在 Blender 中手工改过造型，请先另存为其他文件。手工导出时保留 UV、活动顶点颜色、蒙皮权重、骨骼名称和材质名称。网页对 Felt、Knit、Denim、Yarn 叠加纹理和边缘光。Web 版通过 src3d/actors.mjs 根据玩家速度、跳跃、互动和关卡状态实时驱动骨骼，GLB 本身没有预录动画片段。

在项目根目录重新生成模型并打包可运行以下 PowerShell 命令。

```powershell
& "$env:LOCALAPPDATA/Programs/Blender Foundation/blender-4.5.17-windows-x64/blender.exe" -b --factory-startup --python-exit-code 1 --python models/puppets.py
npm run build
npm test
```

## 三视图生成记录

仓库中保留了 WebP 格式的三视图，以下为生成时使用的描述。

Create a precise professional orthographic 3D character turnaround reference sheet for the two original handmade knitted adventure puppets in the provided reference images. Match the references EXACTLY, same facial features, same yarn and denim, same handmade golden knit patterns and small backpacks, warmth, eyes, freckles, and smiles. Landscape 3:2, neutral light beige studio, soft ambient occlusion, NO lettering NO graphics. Clean two rows of THREE full length figures head to toe, separated with ample margins. Top row ONLY bearded father from first image in three coherent views: straight on FRONT, exact side PROFILE facing right, straight BACK, same neutral relaxed A pose, feet on same baseline, arms slightly away. His tousled dark brown wavy yarn hair swoops to one side with a single upturned tuft, very expressive eyes, golden knitted sweater, blue teal denim overalls with one knee patch, brown laceup hiking boots and brown leather backpack. Bottom row ONLY little daughter from second image, same three views FRONT, right-facing PROFILE, BACK. She has high curly ponytail with a large red bow on the side, red knitted flared hooded coat with wooden toggles, cream knit tights, brown boots and small leather backpack. Keep same joyful smiles as reference in all views. Faithful proportions about 3 heads high. For modeling reference.
