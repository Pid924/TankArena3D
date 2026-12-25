// All game text in four languages.
export const LANGS = ["th", "en", "de", "nl"];
export const LANG_NAMES = {th: "ไทย", en: "English", de: "Deutsch", nl: "Nederlands"};

const T = {
 "title_tag": {
  "en": "Destroy every enemy tank. Each player can take 3 hits.",
  "th": "ทำลายรถถังศัตรูให้หมด ผู้เล่นแต่ละคนโดนยิงได้ 3 ครั้ง",
  "de": "Zerstöre alle feindlichen Panzer. Jeder Spieler hält 3 Treffer aus.",
  "nl": "Vernietig alle vijandelijke tanks. Elke speler kan 3 treffers hebben."
 },
 "controls_1p": {
  "en": "1 player: move WASD / arrows, fire Space / J\nTouch: drag on the left side to move, hold the right side to fire",
  "th": "1 คน: เดิน WASD / ลูกศร  ยิง Space / J\nจอสัมผัส: ลากฝั่งซ้ายเพื่อเดิน แตะค้างฝั่งขวาเพื่อยิง",
  "de": "1 Spieler: Bewegen WASD / Pfeile, Feuer Leertaste / J\nTouch: links ziehen zum Fahren, rechts halten zum Schießen",
  "nl": "1 speler: rijden WASD / pijlen, schieten Spatie / J\nTouch: sleep links om te rijden, houd rechts vast om te schieten"
 },
 "controls_2p": {
  "en": "2 players: P1 WASD + Space   |   P2 arrows + Enter (or Right Ctrl / Numpad 0)",
  "th": "2 คน: P1 ใช้ WASD + Space   |   P2 ใช้ลูกศร + Enter (หรือ Ctrl ขวา / Numpad 0)",
  "de": "2 Spieler: P1 WASD + Leertaste   |   P2 Pfeile + Enter (oder Strg rechts / Num 0)",
  "nl": "2 spelers: P1 WASD + Spatie   |   P2 pijlen + Enter (of rechter Ctrl / Num 0)"
 },
 "sound_on": {
  "en": "SOUND ON",
  "th": "เปิดเสียง",
  "de": "TON AN",
  "nl": "GELUID AAN"
 },
 "sound_off": {
  "en": "SOUND OFF",
  "th": "ปิดเสียง",
  "de": "TON AUS",
  "nl": "GELUID UIT"
 },
 "controls_mute": {
  "en": "M: sound on/off",
  "th": "M: เปิด/ปิดเสียง",
  "de": "M: Ton an/aus",
  "nl": "M: geluid aan/uit"
 },
 "btn_play": {
  "en": "START GAME",
  "th": "เริ่มเกม",
  "de": "SPIEL STARTEN",
  "nl": "SPEL STARTEN"
 },
 "p_slot": {
  "en": "PLAYER %d: %s",
  "th": "ผู้เล่น %d: %s",
  "de": "SPIELER %d: %s",
  "nl": "SPELER %d: %s"
 },
 "mode_human": {
  "en": "HUMAN",
  "th": "คน",
  "de": "MENSCH",
  "nl": "MENS"
 },
 "mode_cpu": {
  "en": "CPU",
  "th": "คอม",
  "de": "CPU",
  "nl": "CPU"
 },
 "mode_off": {
  "en": "OFF",
  "th": "ไม่เล่น",
  "de": "AUS",
  "nl": "UIT"
 },
 "demo_exit": {
  "en": "CPU DEMO - press any key or click to exit",
  "th": "โหมดดูคอมเล่น - กดปุ่มใดก็ได้หรือคลิกเพื่อออก",
  "de": "CPU-DEMO - beliebige Taste oder Klick zum Beenden",
  "nl": "CPU-DEMO - druk op een toets of klik om te stoppen"
 },
 "btn_level": {
  "en": "START AT LEVEL: %d",
  "th": "เริ่มที่ด่าน: %d",
  "de": "START IN LEVEL: %d",
  "nl": "BEGIN BIJ LEVEL: %d"
 },
 "btn_start": {
  "en": "START",
  "th": "เริ่มเลย",
  "de": "LOS",
  "nl": "START"
 },
 "btn_retry": {
  "en": "RETRY",
  "th": "เล่นด่านนี้ใหม่",
  "de": "NOCHMAL",
  "nl": "OPNIEUW"
 },
 "btn_menu": {
  "en": "MAIN MENU",
  "th": "เมนูหลัก",
  "de": "HAUPTMENÜ",
  "nl": "HOOFDMENU"
 },
 "brief_title": {
  "en": "LEVEL %d: %s",
  "th": "ด่าน %d: %s",
  "de": "LEVEL %d: %s",
  "nl": "LEVEL %d: %s"
 },
 "brief_enemies": {
  "en": "Enemies in this level",
  "th": "ศัตรูในด่านนี้",
  "de": "Gegner in diesem Level",
  "nl": "Vijanden in dit level"
 },
 "brief_count": {
  "en": "x%d",
  "th": "x%d",
  "de": "x%d",
  "nl": "x%d"
 },
 "brief_carrier": {
  "en": "Tanks flashing red drop an item when you hit them (tanks #3, 7, 11, 15 and 19).",
  "th": "รถถังที่กะพริบสีแดงจะดรอปไอเท็มเมื่อโดนยิง (คันที่ 3, 7, 11, 15 และ 19)",
  "de": "Rot blinkende Panzer lassen ein Item fallen, wenn du sie triffst (Panzer Nr. 3, 7, 11, 15 und 19).",
  "nl": "Rood knipperende tanks laten een item vallen als je ze raakt (tank nr. 3, 7, 11, 15 en 19)."
 },
 "brief_tough": {
  "en": "Later tanks are tougher: +1 HP from tank #8, +2 HP from tank #15.",
  "th": "รถถังที่ออกมาทีหลังเลือดเยอะขึ้น: คันที่ 8 ขึ้นไป +1 HP และคันที่ 15 ขึ้นไป +2 HP",
  "de": "Spätere Panzer sind zäher: ab Panzer Nr. 8 +1 HP, ab Nr. 15 +2 HP.",
  "nl": "Latere tanks zijn sterker: vanaf tank nr. 8 +1 HP, vanaf nr. 15 +2 HP."
 },
 "brief_shared": {
  "en": "Every item you collect affects both players.",
  "th": "ไอเท็มที่เก็บได้มีผลกับผู้เล่นทั้งสองคน",
  "de": "Jedes eingesammelte Item wirkt für beide Spieler.",
  "nl": "Elk item dat je pakt werkt voor beide spelers."
 },
 "brief_hp": {
  "en": "HP %s",
  "th": "HP %s",
  "de": "HP %s",
  "nl": "HP %s"
 },
 "lv_0": {
  "en": "River Crossing",
  "th": "ข้ามแม่น้ำ",
  "de": "Flussüberquerung",
  "nl": "Rivieroversteek"
 },
 "lv_1": {
  "en": "The Delta",
  "th": "สามเหลี่ยมปากแม่น้ำ",
  "de": "Das Delta",
  "nl": "De Delta"
 },
 "lv_2": {
  "en": "Frozen Lakes",
  "th": "ทะเลสาบน้ำแข็ง",
  "de": "Gefrorene Seen",
  "nl": "Bevroren Meren"
 },
 "lv_3": {
  "en": "The Marsh",
  "th": "หนองน้ำ",
  "de": "Das Moor",
  "nl": "Het Moeras"
 },
 "lv_4": {
  "en": "Archipelago",
  "th": "หมู่เกาะ",
  "de": "Inselgruppe",
  "nl": "Archipel"
 },
 "lv_5": {
  "en": "Canal City",
  "th": "เมืองคลอง",
  "de": "Kanalstadt",
  "nl": "Grachtenstad"
 },
 "lv_6": {
  "en": "Highland Moat",
  "th": "ป้อมบนเนินกับคูน้ำ",
  "de": "Hochland-Graben",
  "nl": "Hooglandgracht"
 },
 "lv_7": {
  "en": "Twin Rivers",
  "th": "แม่น้ำคู่",
  "de": "Zwillingsflüsse",
  "nl": "Tweelingrivieren"
 },
 "lv_8": {
  "en": "Ice Harbor",
  "th": "ท่าเรือน้ำแข็ง",
  "de": "Eishafen",
  "nl": "IJshaven"
 },
 "lv_9": {
  "en": "Final Fortress",
  "th": "ป้อมปราการสุดท้าย",
  "de": "Letzte Festung",
  "nl": "Laatste Fort"
 },
 "name_flamer": {
  "en": "Flamer",
  "th": "รถพ่นไฟ",
  "de": "Flammenwerfer",
  "nl": "Vlammenwerper"
 },
 "name_twin": {
  "en": "Twin Gun",
  "th": "รถปืนสองทาง",
  "de": "Doppelkanone",
  "nl": "Dubbelloop"
 },
 "desc_flamer": {
  "en": "Switches a flamethrower on and off at random. Stay away from its front!",
  "th": "เปิดปิดปืนไฟข้างหน้าแบบสุ่ม อย่าเข้าใกล้ด้านหน้ามัน!",
  "de": "Schaltet zufällig einen Flammenwerfer an und aus. Bleib weg von seiner Front!",
  "nl": "Zet willekeurig een vlammenwerper aan en uit. Blijf weg van zijn voorkant!"
 },
 "desc_twin": {
  "en": "Fires forward and backward at the same time.",
  "th": "ยิงทั้งด้านหน้าและด้านหลังพร้อมกัน",
  "de": "Schießt gleichzeitig nach vorn und nach hinten.",
  "nl": "Schiet tegelijk naar voren en naar achteren."
 },
 "desc_stealth": {
  "en": "Almost invisible and hidden from the minimap. It shows up when close or when it fires.",
  "th": "แทบมองไม่เห็นและไม่โผล่บนมินิแมป จะเห็นเมื่ออยู่ใกล้หรือตอนที่มันยิง",
  "de": "Fast unsichtbar und nicht auf der Minikarte. Sichtbar aus der Nähe oder wenn er schießt.",
  "nl": "Bijna onzichtbaar en niet op de minikaart. Zichtbaar van dichtbij of als hij schiet."
 },
 "item_flame": {
  "en": "FLAMETHROWER 7s",
  "th": "ปืนไฟ 7 วินาที",
  "de": "FLAMMENWERFER 7 s",
  "nl": "VLAMMENWERPER 7 s"
 },
 "steal_flame": {
  "en": "THIEF! Enemies have flamethrowers",
  "th": "โดนขโมย! ศัตรูได้ปืนไฟ",
  "de": "DIEB! Gegner haben Flammenwerfer",
  "nl": "DIEF! Vijanden hebben vlammenwerpers"
 },
 "hud_flame": {
  "en": "FLAMETHROWER %d",
  "th": "ปืนไฟ %d",
  "de": "FLAMMENWERFER %d",
  "nl": "VLAMMENWERPER %d"
 },
 "hud_eflame": {
  "en": "ENEMY FLAMES %d",
  "th": "ศัตรูมีปืนไฟ %d",
  "de": "GEGNER-FLAMMEN %d",
  "nl": "VIJANDVLAMMEN %d"
 },
 "name_basic": {
  "en": "Scout",
  "th": "รถถังลาดตระเวน",
  "de": "Späher",
  "nl": "Verkenner"
 },
 "name_fast": {
  "en": "Racer",
  "th": "รถถังซิ่ง",
  "de": "Flitzer",
  "nl": "Racer"
 },
 "name_heavy": {
  "en": "Bulwark",
  "th": "รถถังเกราะหนา",
  "de": "Bollwerk",
  "nl": "Bolwerk"
 },
 "name_artillery": {
  "en": "Mortar",
  "th": "รถปืนครก",
  "de": "Mörser",
  "nl": "Mortier"
 },
 "name_stealth": {
  "en": "Ghost",
  "th": "รถถังล่องหน",
  "de": "Geist",
  "nl": "Spook"
 },
 "name_hover": {
  "en": "Hovercraft",
  "th": "รถสะเทินน้ำ",
  "de": "Luftkissenboot",
  "nl": "Hovercraft"
 },
 "name_miner": {
  "en": "Mine Layer",
  "th": "รถวางกับระเบิด",
  "de": "Minenleger",
  "nl": "Mijnenlegger"
 },
 "name_thief": {
  "en": "Thief",
  "th": "รถขโมย",
  "de": "Dieb",
  "nl": "Dief"
 },
 "desc_basic": {
  "en": "Drives around and shoots straight ahead.",
  "th": "วิ่งไปมาและยิงตรงไปข้างหน้า",
  "de": "Fährt herum und schießt geradeaus.",
  "nl": "Rijdt rond en schiet recht vooruit."
 },
 "desc_fast": {
  "en": "Very fast, with fast bullets.",
  "th": "วิ่งเร็วมาก กระสุนก็เร็ว",
  "de": "Sehr schnell, mit schnellen Kugeln.",
  "nl": "Heel snel, met snelle kogels."
 },
 "desc_heavy": {
  "en": "Slow but heavily armoured. Turns red as it takes damage.",
  "th": "ช้าแต่เกราะหนามาก ยิ่งโดนยิงยิ่งแดง",
  "de": "Langsam, aber schwer gepanzert. Wird bei Schaden rot.",
  "nl": "Traag maar zwaar gepantserd. Wordt rood bij schade."
 },
 "desc_artillery": {
  "en": "Lobs shells over walls at your position. Move away from the red circle!",
  "th": "ยิงกระสุนโค้งข้ามกำแพงมาที่ตำแหน่งเรา รีบหนีออกจากวงแดง!",
  "de": "Feuert Granaten über Mauern auf deine Position. Weg vom roten Kreis!",
  "nl": "Schiet granaten over muren naar jouw plek. Weg uit de rode cirkel!"
 },
 "desc_hover": {
  "en": "Drives across water, so water will not protect you from it.",
  "th": "วิ่งข้ามน้ำได้ หนีลงน้ำก็ไม่รอด",
  "de": "Fährt über Wasser, Wasser schützt dich also nicht.",
  "nl": "Rijdt over water, dus water beschermt je niet."
 },
 "desc_miner": {
  "en": "Leaves visible landmines for a short time. Stepping on one costs 1 HP.",
  "th": "วางกับระเบิดบนพื้นชั่วครู่ (มองเห็นได้) ถ้าเหยียบเสีย 1 HP",
  "de": "Legt kurzzeitig sichtbare Minen. Draufzufahren kostet 1 HP.",
  "nl": "Legt kort zichtbare mijnen. Erop rijden kost 1 HP."
 },
 "desc_thief": {
  "en": "Steals items. A stolen item has the opposite effect on you!",
  "th": "ขโมยไอเท็ม ถ้ามันเก็บได้ ผลจะกลับด้านมาเล่นงานเรา!",
  "de": "Stiehlt Items. Ein gestohlenes Item wirkt umgekehrt gegen dich!",
  "nl": "Steelt items. Een gestolen item werkt juist tegen jou!"
 },
 "hud_level": {
  "en": "LEVEL %d  %s",
  "th": "ด่าน %d  %s",
  "de": "LEVEL %d  %s",
  "nl": "LEVEL %d  %s"
 },
 "hud_left": {
  "en": "ENEMIES LEFT %d",
  "th": "ศัตรูเหลือ %d",
  "de": "GEGNER ÜBRIG %d",
  "nl": "VIJANDEN OVER %d"
 },
 "hud_score": {
  "en": "SCORE %d",
  "th": "คะแนน %d",
  "de": "PUNKTE %d",
  "nl": "SCORE %d"
 },
 "hud_weapon": {
  "en": "WEAPON Lv %d",
  "th": "อาวุธ Lv %d",
  "de": "WAFFE Lv %d",
  "nl": "WAPEN Lv %d"
 },
 "hud_shield": {
  "en": "SHIELD %d",
  "th": "โล่ %d",
  "de": "SCHILD %d",
  "nl": "SCHILD %d"
 },
 "hud_hidden": {
  "en": "HIDDEN IN BUSH",
  "th": "ซ่อนในพุ่มไม้",
  "de": "IM BUSCH VERSTECKT",
  "nl": "VERSTOPT IN STRUIK"
 },
 "hud_freeze": {
  "en": "ENEMIES FROZEN %d",
  "th": "ศัตรูถูกแช่แข็ง %d",
  "de": "GEGNER EINGEFROREN %d",
  "nl": "VIJANDEN BEVROREN %d"
 },
 "hud_slow": {
  "en": "ENEMIES SLOWED %d",
  "th": "ศัตรูเดินช้า %d",
  "de": "GEGNER VERLANGSAMT %d",
  "nl": "VIJANDEN VERTRAAGD %d"
 },
 "hud_speed": {
  "en": "SPEED BOOST %d",
  "th": "วิ่งเร็ว %d",
  "de": "TEMPO-BOOST %d",
  "nl": "SNELHEID %d"
 },
 "hud_amph": {
  "en": "AMPHIBIOUS %d",
  "th": "วิ่งบนน้ำ %d",
  "de": "AMPHIBISCH %d",
  "nl": "AMFIBISCH %d"
 },
 "hud_eshield": {
  "en": "ENEMY SHIELD %d",
  "th": "ศัตรูมีโล่ %d",
  "de": "GEGNERSCHILD %d",
  "nl": "VIJANDSCHILD %d"
 },
 "hud_efast": {
  "en": "ENEMIES FAST %d",
  "th": "ศัตรูวิ่งเร็ว %d",
  "de": "GEGNER SCHNELL %d",
  "nl": "VIJANDEN SNEL %d"
 },
 "hud_eamph": {
  "en": "ENEMIES CROSS WATER %d",
  "th": "ศัตรูข้ามน้ำได้ %d",
  "de": "GEGNER FAHREN ÜBER WASSER %d",
  "nl": "VIJANDEN OVER WATER %d"
 },
 "hud_pslow": {
  "en": "YOU ARE SLOWED %d",
  "th": "เราเดินช้า %d",
  "de": "DU BIST LANGSAM %d",
  "nl": "JIJ BENT TRAAG %d"
 },
 "hud_pfrozen": {
  "en": "YOU ARE FROZEN %d",
  "th": "เราถูกแช่แข็ง %d",
  "de": "DU BIST EINGEFROREN %d",
  "nl": "JIJ BENT BEVROREN %d"
 },
 "msg_hit": {
  "en": "P%d HIT!  HP %d",
  "th": "P%d โดนยิง!  HP %d",
  "de": "P%d GETROFFEN!  HP %d",
  "nl": "P%d GERAAKT!  HP %d"
 },
 "msg_dead": {
  "en": "PLAYER %d DESTROYED",
  "th": "ผู้เล่น %d ถูกทำลาย",
  "de": "SPIELER %d ZERSTÖRT",
  "nl": "SPELER %d VERNIETIGD"
 },
 "msg_clear": {
  "en": "LEVEL CLEAR!",
  "th": "ผ่านด่าน!",
  "de": "LEVEL GESCHAFFT!",
  "nl": "LEVEL GEHAALD!"
 },
 "msg_drop": {
  "en": "ITEM DROPPED!",
  "th": "มีไอเท็มหล่นมา!",
  "de": "ITEM FALLENGELASSEN!",
  "nl": "ITEM GEVALLEN!"
 },
 "msg_mine": {
  "en": "LANDMINE!",
  "th": "เหยียบกับระเบิด!",
  "de": "MINE!",
  "nl": "LANDMIJN!"
 },
 "gameover": {
  "en": "GAME OVER",
  "th": "จบเกม",
  "de": "SPIEL VORBEI",
  "nl": "GAME OVER"
 },
 "score": {
  "en": "Score %d",
  "th": "คะแนน %d",
  "de": "Punkte %d",
  "nl": "Score %d"
 },
 "victory": {
  "en": "VICTORY!",
  "th": "ชนะแล้ว!",
  "de": "SIEG!",
  "nl": "GEWONNEN!"
 },
 "victory_body": {
  "en": "All arenas cleared!\nFinal score %d",
  "th": "ผ่านครบทุกด่านแล้ว!\nคะแนนรวม %d",
  "de": "Alle Arenen geschafft!\nEndpunktzahl %d",
  "nl": "Alle arena's gehaald!\nEindscore %d"
 },
 "item_star": {
  "en": "WEAPON LEVEL %d",
  "th": "อาวุธเลเวล %d",
  "de": "WAFFENSTUFE %d",
  "nl": "WAPENNIVEAU %d"
 },
 "item_star_max": {
  "en": "WEAPON LEVEL 3: BREAKS STEEL!",
  "th": "อาวุธเลเวล 3: ยิงเหล็กแตก!",
  "de": "WAFFENSTUFE 3: DURCHBRICHT STAHL!",
  "nl": "WAPENNIVEAU 3: BREEKT STAAL!"
 },
 "item_shield": {
  "en": "SHIELD 10s",
  "th": "โล่ป้องกัน 10 วินาที",
  "de": "SCHILD 10 s",
  "nl": "SCHILD 10 s"
 },
 "item_heart": {
  "en": "+1 HP",
  "th": "+1 HP",
  "de": "+1 HP",
  "nl": "+1 HP"
 },
 "item_freeze": {
  "en": "ENEMIES FROZEN!",
  "th": "แช่แข็งศัตรู!",
  "de": "GEGNER EINGEFROREN!",
  "nl": "VIJANDEN BEVROREN!"
 },
 "item_bomb": {
  "en": "BOMB!",
  "th": "ระเบิด!",
  "de": "BOMBE!",
  "nl": "BOM!"
 },
 "item_amphibious": {
  "en": "AMPHIBIOUS: DRIVE ON WATER!",
  "th": "วิ่งบนน้ำได้!",
  "de": "AMPHIBISCH: FAHR ÜBER WASSER!",
  "nl": "AMFIBISCH: RIJD OVER WATER!"
 },
 "item_speed": {
  "en": "SPEED BOOST 10s",
  "th": "วิ่งเร็ว 10 วินาที",
  "de": "TEMPO-BOOST 10 s",
  "nl": "SNELHEID 10 s"
 },
 "item_slow": {
  "en": "ENEMIES SLOWED 10s",
  "th": "ศัตรูเดินช้า 10 วินาที",
  "de": "GEGNER VERLANGSAMT 10 s",
  "nl": "VIJANDEN VERTRAAGD 10 s"
 },
 "steal_star": {
  "en": "THIEF! Your weapon was downgraded",
  "th": "โดนขโมย! อาวุธลดเลเวล",
  "de": "DIEB! Deine Waffe wurde geschwächt",
  "nl": "DIEF! Je wapen is verzwakt"
 },
 "steal_shield": {
  "en": "THIEF! Enemies are shielded",
  "th": "โดนขโมย! ศัตรูได้โล่",
  "de": "DIEB! Gegner haben Schilde",
  "nl": "DIEF! Vijanden hebben schilden"
 },
 "steal_heart": {
  "en": "THIEF! Enemies repaired +1 HP",
  "th": "โดนขโมย! ศัตรูได้เลือดเพิ่ม",
  "de": "DIEB! Gegner repariert +1 HP",
  "nl": "DIEF! Vijanden gerepareerd +1 HP"
 },
 "steal_freeze": {
  "en": "THIEF! You are frozen",
  "th": "โดนขโมย! เราถูกแช่แข็ง",
  "de": "DIEB! Du bist eingefroren",
  "nl": "DIEF! Je bent bevroren"
 },
 "steal_bomb": {
  "en": "THIEF! The bomb hit you",
  "th": "โดนขโมย! ระเบิดใส่เรา",
  "de": "DIEB! Die Bombe trifft dich",
  "nl": "DIEF! De bom raakt jou"
 },
 "steal_amphibious": {
  "en": "THIEF! Enemies can cross water",
  "th": "โดนขโมย! ศัตรูข้ามน้ำได้",
  "de": "DIEB! Gegner fahren über Wasser",
  "nl": "DIEF! Vijanden rijden over water"
 },
 "steal_speed": {
  "en": "THIEF! Enemies are faster",
  "th": "โดนขโมย! ศัตรูวิ่งเร็วขึ้น",
  "de": "DIEB! Gegner sind schneller",
  "nl": "DIEF! Vijanden zijn sneller"
 },
 "steal_slow": {
  "en": "THIEF! You are slowed",
  "th": "โดนขโมย! เราเดินช้าลง",
  "de": "DIEB! Du bist verlangsamt",
  "nl": "DIEF! Je bent vertraagd"
 }
};

/** Translate key; "%s"/"%d" placeholders are filled from args in order. */
export function t(key, lang, ...args) {
  const row = T[key];
  let s = row ? (row[lang] ?? row.en) : key;
  let i = 0;
  return s.replace(/%[sd]/g, () => String(args[i++]));
}
