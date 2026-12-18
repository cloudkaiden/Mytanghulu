# 糖葫芦资源使用审计

日期：2026-12-16。由 `test/audit-assets.js --write` 生成。

审计覆盖 92 个资产条目、168 个 variant/frame。当前 IMAGE_FILES 登记 46 个加载键，状态渲染中请求 25 个键。

## 汇总

| 状态 | 变体/帧数量 |
|---|---:|
| 已绘制请求 | 25 |
| 工程图标使用 | 1 |
| 运行时合成 | 10 |
| 玩法已移除 | 5 |
| 生成后弃用 | 34 |
| 已加载未绘制 | 21 |
| 已入库未加载 | 23 |
| 音频未生成 | 15 |
| 未生成图片 | 34 |

## 需要交接方处理的已生成资源

| 资产 | 变体/帧 | 状态 | 文件 | 说明 |
|---|---|---|---|---|
| order.card.current | empty/0 | 已加载未绘制 | assets/generated/orders/order_card_current_empty.png | IMAGE_FILES 已登记 'order.card.current.empty'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| order.card.pending | default/0 | 已加载未绘制 | assets/generated/orders/order_card_pending.png | IMAGE_FILES 已登记 'order.card.pending'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| tray.slot | empty/0 | 已入库未加载 | assets/generated/tray/tray_slot_empty.png | 文件存在（assets/generated/tray/tray_slot_empty.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| tray.slot | filled/0 | 已入库未加载 | assets/generated/tray/tray_slot_filled.png | 文件存在（assets/generated/tray/tray_slot_filled.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| tray.slot | danger/0 | 已入库未加载 | assets/generated/tray/tray_slot_danger.png | 文件存在（assets/generated/tray/tray_slot_danger.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| board.frame | default/0 | 已加载未绘制 | assets/generated/table/board_frame.png | IMAGE_FILES 已登记 'board.frame'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| board.surface | default/0 | 已加载未绘制 | assets/generated/table/board_surface.png | IMAGE_FILES 已登记 'board.surface'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| stall.signboard | default/0 | 已加载未绘制 | assets/generated/scene/stall_signboard.png | IMAGE_FILES 已登记 'stall.signboard'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.panel.modal | default/0 | 已加载未绘制 | assets/generated/ui/ui_panel_modal.png | IMAGE_FILES 已登记 'ui.panel.modal'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.panel.home_card | practice/0 | 已入库未加载 | assets/generated/ui/ui_panel_home_card_practice.png | 文件存在（assets/generated/ui/ui_panel_home_card_practice.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.panel.home_card | challenge/0 | 已入库未加载 | assets/generated/ui/ui_panel_home_card_challenge.png | 文件存在（assets/generated/ui/ui_panel_home_card_challenge.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.panel.home_card | locked/0 | 已入库未加载 | assets/generated/ui/ui_panel_home_card_locked.png | 文件存在（assets/generated/ui/ui_panel_home_card_locked.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.button.primary | pressed/0 | 已加载未绘制 | assets/generated/ui/ui_button_primary_pressed.png | IMAGE_FILES 已登记 'ui.button.primary.pressed'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.button.green | pressed/0 | 已加载未绘制 | assets/generated/ui/ui_button_green_pressed.png | IMAGE_FILES 已登记 'ui.button.green.pressed'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.button.green | disabled/0 | 已加载未绘制 | assets/generated/ui/ui_button_green_disabled.png | IMAGE_FILES 已登记 'ui.button.green.disabled'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.button.secondary | pressed/0 | 已加载未绘制 | assets/generated/ui/ui_button_secondary_pressed.png | IMAGE_FILES 已登记 'ui.button.secondary.pressed'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.badge.gold | default/0 | 已入库未加载 | assets/generated/ui/ui_badge_gold.png | 文件存在（assets/generated/ui/ui_badge_gold.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/0 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/1 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_01.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_01.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/2 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_02.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_02.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/3 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_03.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_03.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/4 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_04.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_04.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/5 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_05.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_05.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/6 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_06.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_06.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.guide.hand | tap-loop/7 | 已入库未加载 | assets/generated/ui/ui_guide_hand_tap-loop_07.png | 文件存在（assets/generated/ui/ui_guide_hand_tap-loop_07.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| ui.icon.sound | on/0 | 已加载未绘制 | assets/generated/ui/ui_icon_sound_on.png | IMAGE_FILES 已登记 'ui.icon.sound.on'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.icon.sound | off/0 | 已加载未绘制 | assets/generated/ui/ui_icon_sound_off.png | IMAGE_FILES 已登记 'ui.icon.sound.off'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.icon.music | on/0 | 已加载未绘制 | assets/generated/ui/ui_icon_music_on.png | IMAGE_FILES 已登记 'ui.icon.music.on'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| ui.icon.music | off/0 | 已加载未绘制 | assets/generated/ui/ui_icon_music_off.png | IMAGE_FILES 已登记 'ui.icon.music.off'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| tool.hint | pressed/0 | 已加载未绘制 | assets/generated/tools/tool_hint_pressed.png | IMAGE_FILES 已登记 'tool.hint.pressed'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| tool.hint | disabled/0 | 已加载未绘制 | assets/generated/tools/tool_hint_disabled.png | IMAGE_FILES 已登记 'tool.hint.disabled'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| tool.undo | pressed/0 | 已加载未绘制 | assets/generated/tools/tool_undo_pressed.png | IMAGE_FILES 已登记 'tool.undo.pressed'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| tool.undo | disabled/0 | 已加载未绘制 | assets/generated/tools/tool_undo_disabled.png | IMAGE_FILES 已登记 'tool.undo.disabled'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| tool.shake | pressed/0 | 已加载未绘制 | assets/generated/tools/tool_shake_pressed.png | IMAGE_FILES 已登记 'tool.shake.pressed'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| tool.restart | pressed/0 | 已加载未绘制 | assets/generated/tools/tool_restart_pressed.png | IMAGE_FILES 已登记 'tool.restart.pressed'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| tool.restart | disabled/0 | 已加载未绘制 | assets/generated/tools/tool_restart_disabled.png | IMAGE_FILES 已登记 'tool.restart.disabled'，但首页/对局/弹窗/胜负/广告状态均未请求。 |
| fx.tap_ripple | one-shot/0 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/1 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_01.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_01.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/2 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_02.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_02.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/3 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_03.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_03.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/4 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_04.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_04.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| fx.tap_ripple | one-shot/5 | 已入库未加载 | assets/generated/feedback/fx_tap_ripple_one-shot_05.png | 文件存在（assets/generated/feedback/fx_tap_ripple_one-shot_05.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| result.compare_frame | default/0 | 已入库未加载 | assets/generated/result/result_compare_frame.png | 文件存在（assets/generated/result/result_compare_frame.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |
| brand.title | default/0 | 已入库未加载 | assets/generated/brand/brand_title.png | 文件存在（assets/generated/brand/brand_title.png），但未登记到 IMAGE_FILES，也没有绘制路径。 |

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
| ui.button.primary | partially-used | 2/3 |
| ui.button.green | partially-used | 1/3 |
| ui.button.secondary | partially-used | 2/3 |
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

