# 糖葫芦资源使用审计

日期：2026-12-16。由 `test/audit-assets.js --write` 生成。

审计覆盖 92 个资产条目、215 个 variant/frame。当前 IMAGE_FILES 登记 84 个加载键，状态渲染中请求 28 个键。

## 汇总

| 状态 | 变体/帧数量 |
|---|---:|
| 已绘制请求 | 28 |
| 工程图标使用 | 1 |
| 运行时合成 | 10 |
| 玩法已移除 | 5 |
| 生成后弃用 | 34 |
| 已加载未绘制 | 56 |
| 已入库未加载 | 32 |
| 音频未生成 | 15 |
| 未生成图片 | 34 |

## 需要交接方处理的已生成资源

| 资产 | 变体/帧 | 状态 | 文件 | 说明 |
|---|---|---|---|---|
| order.card.current | empty/0 | 已加载未绘制 | assets/generated/orders/order_card_current_empty.png | IMAGE_FILES 已登记 'order.card.current.empty'，但首页/对局/弹窗/胜负状态均未请求。 |
| order.card.pending | default/0 | 已加载未绘制 | assets/generated/orders/order_card_pending.png | IMAGE_FILES 已登记 'order.card.pending'，但首页/对局/弹窗/胜负状态均未请求。 |
| tray.slot | empty/0 | 已入库未加载 | assets/generated/tray/tray_slot_empty.png | 文件存在（assets/generated/tray/tray_slot_empty.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| tray.slot | filled/0 | 已入库未加载 | assets/generated/tray/tray_slot_filled.png | 文件存在（assets/generated/tray/tray_slot_filled.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| tray.slot | danger/0 | 已入库未加载 | assets/generated/tray/tray_slot_danger.png | 文件存在（assets/generated/tray/tray_slot_danger.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| board.frame | default/0 | 已加载未绘制 | assets/generated/table/board_frame.png | IMAGE_FILES 已登记 'board.frame'，但首页/对局/弹窗/胜负状态均未请求。 |
| board.surface | default/0 | 已加载未绘制 | assets/generated/table/board_surface.png | IMAGE_FILES 已登记 'board.surface'，但首页/对局/弹窗/胜负状态均未请求。 |
| stall.signboard | default/0 | 已加载未绘制 | assets/generated/scene/stall_signboard.png | IMAGE_FILES 已登记 'stall.signboard'，但首页/对局/弹窗/胜负状态均未请求。 |
| ui.panel.modal | default/0 | 已加载未绘制 | assets/generated/ui/ui_panel_modal.png | IMAGE_FILES 已登记 'ui.panel.modal'，但首页/对局/弹窗/胜负状态均未请求。 |
| ui.panel.home_card | practice/0 | 已入库未加载 | assets/generated/ui/ui_panel_home_card_practice.png | 文件存在（assets/generated/ui/ui_panel_home_card_practice.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.panel.home_card | challenge/0 | 已入库未加载 | assets/generated/ui/ui_panel_home_card_challenge.png | 文件存在（assets/generated/ui/ui_panel_home_card_challenge.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.panel.home_card | locked/0 | 已入库未加载 | assets/generated/ui/ui_panel_home_card_locked.png | 文件存在（assets/generated/ui/ui_panel_home_card_locked.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.primary | normal/0 | 已入库未加载 | assets/generated/ui/ui_button_primary_normal.png | 文件存在（assets/generated/ui/ui_button_primary_normal.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.primary | pressed/0 | 已入库未加载 | assets/generated/ui/ui_button_primary_pressed.png | 文件存在（assets/generated/ui/ui_button_primary_pressed.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.primary | disabled/0 | 已入库未加载 | assets/generated/ui/ui_button_primary_disabled.png | 文件存在（assets/generated/ui/ui_button_primary_disabled.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.green | normal/0 | 已入库未加载 | assets/generated/ui/ui_button_green_normal.png | 文件存在（assets/generated/ui/ui_button_green_normal.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.green | pressed/0 | 已入库未加载 | assets/generated/ui/ui_button_green_pressed.png | 文件存在（assets/generated/ui/ui_button_green_pressed.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.green | disabled/0 | 已入库未加载 | assets/generated/ui/ui_button_green_disabled.png | 文件存在（assets/generated/ui/ui_button_green_disabled.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.secondary | normal/0 | 已入库未加载 | assets/generated/ui/ui_button_secondary_normal.png | 文件存在（assets/generated/ui/ui_button_secondary_normal.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.secondary | pressed/0 | 已入库未加载 | assets/generated/ui/ui_button_secondary_pressed.png | 文件存在（assets/generated/ui/ui_button_secondary_pressed.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.secondary | disabled/0 | 已入库未加载 | assets/generated/ui/ui_button_secondary_disabled.png | 文件存在（assets/generated/ui/ui_button_secondary_disabled.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.badge.gold | default/0 | 已入库未加载 | assets/generated/ui/ui_badge_gold.png | 文件存在（assets/generated/ui/ui_badge_gold.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/0 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/1 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_01.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_01.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/2 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_02.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_02.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/3 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_03.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_03.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/4 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_04.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_04.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/5 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_05.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_05.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/6 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_06.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_06.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/7 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_07.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_07.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.icon.sound | on/0 | 已加载未绘制 | assets/generated/ui/ui_icon_sound_on.png | IMAGE_FILES 已登记 'ui.icon.sound.on'，但首页/对局/弹窗/胜负状态均未请求。 |
| ui.icon.sound | off/0 | 已加载未绘制 | assets/generated/ui/ui_icon_sound_off.png | IMAGE_FILES 已登记 'ui.icon.sound.off'，但首页/对局/弹窗/胜负状态均未请求。 |
| ui.icon.music | on/0 | 已加载未绘制 | assets/generated/ui/ui_icon_music_on.png | IMAGE_FILES 已登记 'ui.icon.music.on'，但首页/对局/弹窗/胜负状态均未请求。 |
| ui.icon.music | off/0 | 已加载未绘制 | assets/generated/ui/ui_icon_music_off.png | IMAGE_FILES 已登记 'ui.icon.music.off'，但首页/对局/弹窗/胜负状态均未请求。 |
| tool.hint | pressed/0 | 已加载未绘制 | assets/generated/tools/tool_hint_pressed.png | IMAGE_FILES 已登记 'tool.hint.pressed'，但首页/对局/弹窗/胜负状态均未请求。 |
| tool.hint | disabled/0 | 已加载未绘制 | assets/generated/tools/tool_hint_disabled.png | IMAGE_FILES 已登记 'tool.hint.disabled'，但首页/对局/弹窗/胜负状态均未请求。 |
| tool.undo | pressed/0 | 已加载未绘制 | assets/generated/tools/tool_undo_pressed.png | IMAGE_FILES 已登记 'tool.undo.pressed'，但首页/对局/弹窗/胜负状态均未请求。 |
| tool.undo | disabled/0 | 已加载未绘制 | assets/generated/tools/tool_undo_disabled.png | IMAGE_FILES 已登记 'tool.undo.disabled'，但首页/对局/弹窗/胜负状态均未请求。 |
| tool.shake | pressed/0 | 已加载未绘制 | assets/generated/tools/tool_shake_pressed.png | IMAGE_FILES 已登记 'tool.shake.pressed'，但首页/对局/弹窗/胜负状态均未请求。 |
| tool.restart | pressed/0 | 已加载未绘制 | assets/generated/tools/tool_restart_pressed.png | IMAGE_FILES 已登记 'tool.restart.pressed'，但首页/对局/弹窗/胜负状态均未请求。 |
| tool.restart | disabled/0 | 已加载未绘制 | assets/generated/tools/tool_restart_disabled.png | IMAGE_FILES 已登记 'tool.restart.disabled'，但首页/对局/弹窗/胜负状态均未请求。 |
| fx.tap_ripple | one-shot/0 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/1 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_01.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_01.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/2 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_02.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_02.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/3 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_03.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_03.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/4 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_04.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_04.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/5 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_05.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_05.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| result.compare_frame | default/0 | 已入库未加载 | assets/generated/result/result_compare_frame.png | 文件存在（assets/generated/result/result_compare_frame.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| brand.title | default/0 | 已入库未加载 | assets/generated/brand/brand_title.png | 文件存在（assets/generated/brand/brand_title.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| customer.woman | default/0 | 已加载未绘制 | assets/generated/customers/customer_woman.png | 2026-12-17 新增运行时素材；assets.get('customer.woman') 已登记，当前审计画面未请求。 |
| customer.grandpa | default/0 | 已加载未绘制 | assets/generated/customers/customer_grandpa.png | 2026-12-17 新增运行时素材；assets.get('customer.grandpa') 已登记，当前审计画面未请求。 |
| customer.grandma | default/0 | 已加载未绘制 | assets/generated/customers/customer_grandma.png | 2026-12-17 新增运行时素材；assets.get('customer.grandma') 已登记，当前审计画面未请求。 |
| customer.golden | default/0 | 已加载未绘制 | assets/generated/customers/customer_golden.png | 2026-12-17 新增运行时素材；assets.get('customer.golden') 已登记，当前审计画面未请求。 |
| customer.malamute | default/0 | 已加载未绘制 | assets/generated/customers/customer_malamute.png | 2026-12-17 新增运行时素材；assets.get('customer.malamute') 已登记，当前审计画面未请求。 |
| scene.boss_point | default/0 | 已加载未绘制 | assets/generated/scene/boss_point.png | 2026-12-17 新增运行时素材；assets.get('scene.boss_point') 已登记，当前审计画面未请求。 |
| syrup.orange | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_orange.png | 2026-12-17 新增运行时素材；assets.get('syrup.orange') 已登记，当前审计画面未请求。 |
| syrup.apple | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_apple.png | 2026-12-17 新增运行时素材；assets.get('syrup.apple') 已登记，当前审计画面未请求。 |
| syrup.kiwi | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_kiwi.png | 2026-12-17 新增运行时素材；assets.get('syrup.kiwi') 已登记，当前审计画面未请求。 |
| syrup.banana | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_banana.png | 2026-12-17 新增运行时素材；assets.get('syrup.banana') 已登记，当前审计画面未请求。 |
| syrup.blueberry | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_blueberry.png | 2026-12-17 新增运行时素材；assets.get('syrup.blueberry') 已登记，当前审计画面未请求。 |
| syrup.pineapple | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_pineapple.png | 2026-12-17 新增运行时素材；assets.get('syrup.pineapple') 已登记，当前审计画面未请求。 |
| fx.syrup_ripple | one-shot/0 | 已加载未绘制 | assets/generated/feedback/fx_syrup_ripple_one-shot_00.png | 2026-12-17 新增运行时素材；assets.get('fx.syrup_ripple.one-shot') 已登记，当前审计画面未请求。 |
| fx.syrup_ripple | one-shot/1 | 已加载未绘制 | assets/generated/feedback/fx_syrup_ripple_one-shot_01.png | 2026-12-17 新增运行时素材；assets.get('fx.syrup_ripple.one-shot.1') 已登记，当前审计画面未请求。 |
| fx.syrup_ripple | one-shot/2 | 已加载未绘制 | assets/generated/feedback/fx_syrup_ripple_one-shot_02.png | 2026-12-17 新增运行时素材；assets.get('fx.syrup_ripple.one-shot.2') 已登记，当前审计画面未请求。 |
| fx.syrup_ripple | one-shot/3 | 已加载未绘制 | assets/generated/feedback/fx_syrup_ripple_one-shot_03.png | 2026-12-17 新增运行时素材；assets.get('fx.syrup_ripple.one-shot.3') 已登记，当前审计画面未请求。 |
| fx.syrup_ripple | one-shot/4 | 已加载未绘制 | assets/generated/feedback/fx_syrup_ripple_one-shot_04.png | 2026-12-17 新增运行时素材；assets.get('fx.syrup_ripple.one-shot.4') 已登记，当前审计画面未请求。 |
| fruit.dragonfruit | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_dragonfruit.png | 2026-12-17 新增运行时素材；assets.get('fruit.dragonfruit') 已登记，当前审计画面未请求。 |
| syrup.dragonfruit | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_dragonfruit.png | 2026-12-17 新增运行时素材；assets.get('syrup.dragonfruit') 已登记，当前审计画面未请求。 |
| fruit.purple_grape | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_purple_grape.png | 2026-12-17 新增运行时素材；assets.get('fruit.purple_grape') 已登记，当前审计画面未请求。 |
| syrup.purple_grape | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_purple_grape.png | 2026-12-17 新增运行时素材；assets.get('syrup.purple_grape') 已登记，当前审计画面未请求。 |
| fruit.pear | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_pear.png | 2026-12-17 新增运行时素材；assets.get('fruit.pear') 已登记，当前审计画面未请求。 |
| syrup.pear | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_pear.png | 2026-12-17 新增运行时素材；assets.get('syrup.pear') 已登记，当前审计画面未请求。 |
| fruit.cantaloupe | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_cantaloupe.png | 2026-12-17 新增运行时素材；assets.get('fruit.cantaloupe') 已登记，当前审计画面未请求。 |
| syrup.cantaloupe | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_cantaloupe.png | 2026-12-17 新增运行时素材；assets.get('syrup.cantaloupe') 已登记，当前审计画面未请求。 |
| fruit.cherry_tomato | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_cherry_tomato.png | 2026-12-17 新增运行时素材；assets.get('fruit.cherry_tomato') 已登记，当前审计画面未请求。 |
| syrup.cherry_tomato | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_cherry_tomato.png | 2026-12-17 新增运行时素材；assets.get('syrup.cherry_tomato') 已登记，当前审计画面未请求。 |
| fruit.mango | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_mango.png | 2026-12-17 新增运行时素材；assets.get('fruit.mango') 已登记，当前审计画面未请求。 |
| syrup.mango | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_mango.png | 2026-12-17 新增运行时素材；assets.get('syrup.mango') 已登记，当前审计画面未请求。 |
| fruit.starfruit | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_starfruit.png | 2026-12-17 新增运行时素材；assets.get('fruit.starfruit') 已登记，当前审计画面未请求。 |
| syrup.starfruit | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_starfruit.png | 2026-12-17 新增运行时素材；assets.get('syrup.starfruit') 已登记，当前审计画面未请求。 |
| fruit.mulberry | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_mulberry.png | 2026-12-17 新增运行时素材；assets.get('fruit.mulberry') 已登记，当前审计画面未请求。 |
| syrup.mulberry | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_mulberry.png | 2026-12-17 新增运行时素材；assets.get('syrup.mulberry') 已登记，当前审计画面未请求。 |
| fruit.watermelon | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_watermelon.png | 2026-12-17 新增运行时素材；assets.get('fruit.watermelon') 已登记，当前审计画面未请求。 |
| syrup.watermelon | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_watermelon.png | 2026-12-17 新增运行时素材；assets.get('syrup.watermelon') 已登记，当前审计画面未请求。 |
| fruit.red_date | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_red_date.png | 2026-12-17 新增运行时素材；assets.get('fruit.red_date') 已登记，当前审计画面未请求。 |
| syrup.red_date | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_red_date.png | 2026-12-17 新增运行时素材；assets.get('syrup.red_date') 已登记，当前审计画面未请求。 |
| fruit.yellow_peach | default/0 | 已加载未绘制 | assets/generated/fruits/fruit_yellow_peach.png | 2026-12-17 新增运行时素材；assets.get('fruit.yellow_peach') 已登记，当前审计画面未请求。 |
| syrup.yellow_peach | default/0 | 已加载未绘制 | assets/generated/syrup/syrup_yellow_peach.png | 2026-12-17 新增运行时素材；assets.get('syrup.yellow_peach') 已登记，当前审计画面未请求。 |

## 全部条目

| 资产 | 使用情况 | 已用/总数 |
|---|---|---:|
| fruit.hawthorn | fully-used | 1/1 |
| fruit.strawberry | fully-used | 1/1 |
| fruit.grape | fully-used | 1/1 |
| fruit.orange | fully-used | 1/1 |
| fruit.apple | fully-used | 1/1 |
| fruit.kiwi | fully-used | 1/1 |
| fruit.banana | fully-used | 1/1 |
| fruit.blueberry | fully-used | 1/1 |
| skewer.stick | fully-used | 1/1 |
| skewer.complete.hawthorn | runtime-generated | 0/1 |
| skewer.complete.strawberry | runtime-generated | 0/1 |
| skewer.complete.grape | runtime-generated | 0/1 |
| skewer.complete.orange | runtime-generated | 0/1 |
| skewer.complete.apple | runtime-generated | 0/1 |
| skewer.complete.kiwi | runtime-generated | 0/1 |
| skewer.complete.banana | runtime-generated | 0/1 |
| skewer.complete.blueberry | runtime-generated | 0/1 |
| order.panel | unused | 0/1 |
| order.card.current | unused | 0/2 |
| order.card.pending | unused | 0/1 |
| order.progress_dot | unused | 0/2 |
| tray.panel | fully-used | 1/1 |
| tray.slot | unused | 0/3 |
| board.frame | unused | 0/1 |
| board.surface | unused | 0/1 |
| board.texture | unused | 0/1 |
| card.fruit_face | removed-mechanic | 0/2 |
| card.back | removed-mechanic | 0/1 |
| card.shadow | removed-mechanic | 0/1 |
| board.reserve_pad | removed-mechanic | 0/1 |
| background.home | fully-used | 1/1 |
| background.play | fully-used | 1/1 |
| stall.bulb | unused | 0/2 |
| stall.awning | unused | 0/1 |
| stall.signboard | unused | 0/1 |
| stall.bamboo_tube | unused | 0/1 |
| stall.paper_bag | unused | 0/1 |
| stall.syrup_pot | fully-used | 1/1 |
| night.skyline | unused | 0/1 |
| night.lantern | unused | 0/2 |
| ui.panel.modal | unused | 0/1 |
| ui.panel.home_card | unused | 0/3 |
| ui.panel.howto | unused | 0/1 |
| ui.panel.tool | unused | 0/2 |
| ui.button.primary | unused | 0/3 |
| ui.button.green | unused | 0/3 |
| ui.button.secondary | unused | 0/3 |
| ui.button.home | unused | 0/2 |
| ui.progress.track | unused | 0/1 |
| ui.progress.fill | unused | 0/1 |
| ui.toast | unused | 0/1 |
| ui.badge.gold | unused | 0/1 |
| ui.icon.lock | fully-used | 1/1 |
| ui.icon.home | unused | 0/1 |
| ui.icon.ad | unused | 0/1 |
| ui.guide.hand | unused | 0/8 |
| ui.icon.sound | unused | 0/2 |
| ui.icon.music | unused | 0/2 |
| tool.hint | partially-used | 1/3 |
| tool.undo | partially-used | 1/3 |
| tool.shake | partially-used | 2/3 |
| tool.restart | partially-used | 1/3 |
| fx.hint_ring | unused | 0/6 |
| fx.skewer_burst | unused | 0/12 |
| fx.confetti | unused | 0/6 |
| fx.tap_ripple | unused | 0/6 |
| fx.syrup_sweep | unused | 0/10 |
| fx.unlock | unused | 0/8 |
| result.stage | unused | 0/1 |
| result.paper_tray | unused | 0/1 |
| result.compare_frame | unused | 0/1 |
| result.before_snapshot | runtime-generated | 0/1 |
| result.after_snapshot | runtime-generated | 0/1 |
| result.seal | unused | 0/1 |
| result.skewer_stand | fully-used | 1/1 |
| brand.title | unused | 0/1 |
| app.icon | fully-used | 1/1 |
| audio.bgm.night_market | unused | 0/1 |
| audio.sfx.button | unused | 0/1 |
| audio.sfx.pick | unused | 0/1 |
| audio.sfx.blocked | unused | 0/1 |
| audio.sfx.tray | unused | 0/1 |
| audio.sfx.thread | unused | 0/1 |
| audio.sfx.complete | unused | 0/1 |
| audio.sfx.win | unused | 0/1 |
| audio.sfx.lose | unused | 0/1 |
| audio.sfx.hint | unused | 0/1 |
| audio.sfx.undo | unused | 0/1 |
| audio.sfx.shake | unused | 0/1 |
| audio.sfx.revive | unused | 0/1 |
| audio.sfx.syrup | unused | 0/1 |
| audio.sfx.unlock | unused | 0/1 |

## 加载表中的孤立键

