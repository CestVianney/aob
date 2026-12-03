// Complete list of official Spearhead armies, with rosters.
// Source: every Spearhead PDF on the Warhammer Community downloads page
// (https://www.warhammer-community.com/en-gb/downloads/warhammer-age-of-sigmar/),
// checked on 2026-12-02: 50 PDFs, 55 Spearheads (5 PDFs hold two armies each).
// Names and rosters are taken from each PDF's own roster page.

export interface CatalogEntry {
  id: string;
  name: string;
  faction: string;
  general: string;
  /** "count name"; count omitted for single-model units listed without a number. */
  units: string[];
  pdf: string;
  /** Set when the full rules are entered in spearheads.ts (same id). */
  entered?: boolean;
  note?: string;
}

const A = 'https://assets.warhammer-community.com/';

export const CATALOG_CHECKED = '2026-12-02';

export const CATALOG: CatalogEntry[] = [
  // Blades of Khorne
  { id: 'bok-bloodbound-gore-pilgrims', name: 'Bloodbound Gore Pilgrims', faction: 'Blades of Khorne', general: 'Slaughterpriest', units: ['5 Blood Warriors', '5 Blood Warriors', '10 Bloodreavers', '3 Mighty Skullcrushers'], pdf: A + 'eng_01-04_aos_spearhead_blades_of_khorne_bloodbound_gore_pilgrims-r1xwzo5jaf-hkweqb74wl.pdf', entered: true },
  { id: 'bok-fangs-of-the-blood-god', name: 'Fangs of the Blood God', faction: 'Blades of Khorne', general: 'Karanak', units: ['5 Flesh Hounds', '5 Flesh Hounds', '8 Claws of Karanak'], pdf: A + 'eng_01-04_aos_spearhead_blades_of_khorne_fangs_of_the_blood_god-ka6n0z20jt-aeqz1vbnku.pdf', entered: true },
  // Cities of Sigmar
  { id: 'cos-castelite-company', name: 'Castelite Company', faction: 'Cities of Sigmar', general: 'Freeguild Cavalier-Marshal', units: ['5 Freeguild Steelhelms', '5 Freeguild Steelhelms', '5 Freeguild Cavaliers', '1 Ironweld Great Cannon'], pdf: A + 'eng_01-04_aos_spearhead_cities_of_sigmar_castelite_company-nthmiu00z3-olrqpo2lat.pdf', entered: true },
  { id: 'cos-fusil-platoon', name: 'Fusil-Platoon', faction: 'Cities of Sigmar', general: 'Fusil-Major on Ogor Warhulk', units: ['1 Alchemite Warforger', '5 Freeguild Fusiliers (with Blackpowder Squire token)', '5 Freeguild Fusiliers', '11 Wildercorps Hunters'], pdf: A + 'eng_01-04_aos_spearhead_cities_of_sigmar_fusil_platoon-ps3dhpiflc-3fboq1inns.pdf', entered: true },
  { id: 'cos-zenestras-zealots', name: 'Zenestra’s Zealots', faction: 'Cities of Sigmar', general: 'Freeguild Marshal and Relic Envoy', units: ['Pontifex Zenestra, Matriarch of the Great Wheel', '1 Freeguild Command Corps Whisperblade', '1 Freeguild Command Corps Arch-Knight and Retinue', '5 Freeguild Steelhelms', '5 Freeguild Steelhelms'], pdf: A + 'eng_13-05_aos_spearhead_cities_of_sigmar_zenestra-s_zealots-jiv98kvc9n-nhjktzu4pc.pdf', entered: true },
  { id: 'cos-sentinels-of-embergard', name: 'Sentinels of Embergard', faction: 'Cities of Sigmar', general: 'Jorvan Kreel, Heir of the Kraken', units: ['1 Mallus Forgepriest', '5 Freeguild Gallants', '5 Freeguild Grenadiers', '5 Freeguild Grenadiers'], pdf: A + 'eng_15-04_aos_spearhead_city_of_ash_gaming_pack-0mp6ikgdep-heefiiargp.pdf', note: 'From the City of Ash gaming pack.', entered: true },
  // Daughters of Khaine
  { id: 'dok-heartflayer-troupe', name: 'Heartflayer Troupe', faction: 'Daughters of Khaine', general: 'Melusai Ironscale', units: ['5 Witch Aelves', '5 Witch Aelves', '5 Doomfire Warlocks', '5 Blood Stalkers'], pdf: A + 'eng_28-10_aos_spearhead_daughetrs_of_khaine_heartflayer_troupe-quzpujyq4t-4ufmxrkoky.pdf', note: 'Wording updated 28 Oct 2026.', entered: true },
  { id: 'dok-khainite-shadow-coven', name: 'Khainite Shadow Coven', faction: 'Daughters of Khaine', general: 'Slaughter Queen on Cauldron of Blood', units: ['1 Hag Queen', '1 Bloodwrack Medusa', '9 Khainite Shadowstalkers', '5 Sisters of Slaughter', '5 Sisters of Slaughter'], pdf: A + 'eng_25-03_aos_spearhead_daughters_of_khaine_khainite_shadow_coven-kcxewlylck-jc3xxv1v2v.pdf', entered: true },
  // Disciples of Tzeentch
  { id: 'dot-fluxblade-coven', name: 'Fluxblade Coven', faction: 'Disciples of Tzeentch', general: 'Magister on Disc of Tzeentch', units: ['3 Flamers of Tzeentch', '3 Screamers of Tzeentch', '5 Tzaangors', '5 Tzaangors', '10 Kairic Acolytes'], pdf: A + 'eng_01-04_aos_spearhead_disciples_of_tzeentch_fluxblade_coven-maph6dtofo-iasdohuesc.pdf', entered: true },
  { id: 'dot-tzaangor-warflock', name: 'Tzaangor Warflock', faction: 'Disciples of Tzeentch', general: 'Tzaangor Shaman', units: ['10 Tzaangors', '3 Tzaangor Enlightened', '3 Tzaangor Skyfires'], pdf: A + 'eng_04-02_aos_spearhead_disciples_of_tzeentch-4mldohmkit-qcunidsq7c.pdf', entered: true },
  // Flesh-eater Courts
  { id: 'fec-carrion-retainers', name: 'Carrion Retainers', faction: 'Flesh-eater Courts', general: 'Abhorrant Archregent', units: ['10 Cryptguard', '3 Morbheg Knights', 'Varghulf Courtier'], pdf: A + 'eng_12-11_aos_spearhead_flesh_eater_courts_carrion_retainers-p8mhioxip3-ugpcbnaxvq.pdf', entered: true },
  { id: 'fec-charnel-watch', name: 'Charnel Watch', faction: 'Flesh-eater Courts', general: 'Abhorrant Gorewarden', units: ['10 Royal Beastflayers', '3 Crypt Horrors', '3 Crypt Flayers'], pdf: A + 'eng_aug25_aos_spearhead_rules_fec-2e0llsv3kw-gnsahcoz34.pdf', entered: true },
  // Fyreslayers
  { id: 'fs-saga-axeband', name: 'Saga Axeband', faction: 'Fyreslayers', general: 'Battlesmith', units: ['5 Hearthguard Berzerkers', '5 Vulkite Berzerkers', '5 Vulkite Berzerkers', '5 Vulkite Berzerkers', '5 Vulkite Berzerkers'], pdf: A + 'eng_aos_spearhead_fyreslayers_saga_axeband-9bngjzbzg0-d3q2qoqm5r.pdf', entered: true },
  // Gloomspite Gitz
  { id: 'gg-bad-moon-madmob', name: 'Bad Moon Madmob', faction: 'Gloomspite Gitz', general: 'Loonboss', units: ['10 Moonclan Stabbas', '10 Moonclan Stabbas', '5 Squig Hoppers', '5 Squig Hoppers', '3 Rockgut Troggoths'], pdf: A + 'eng_01-04_aos_spearhead_gloomspite_gitz_bad_moon_madmob-x8uml0kiyo-xpyifmywuh.pdf', entered: true },
  { id: 'gg-snarlpack-huntaz', name: 'Snarlpack Huntaz', faction: 'Gloomspite Gitz', general: 'Snarlboss', units: ['2 Wolfgit Retinue', '3 Snarlpack Cavalry', '3 Snarlpack Cavalry', '1 Sunsteala Wheela', '1 Sunsteala Wheela'], pdf: A + 'eng_01-04_aos_spearhead_gloomspite_gitz_snarlpack_hunters-dk3amzdenf-1dhez0axxu.pdf', entered: true },
  // Hedonites of Slaanesh
  { id: 'hos-blades-of-the-lurid-dream', name: 'Blades of the Lurid Dream', faction: 'Hedonites of Slaanesh', general: 'Shardspeaker of Slaanesh', units: ['5 Blissbarb Archers (with 1 Blissbrew Homonculus)', '5 Blissbarb Archers', '5 Slickblade Seekers', '3 Slaangor Fiendbloods'], pdf: A + 'eng_29-06_aos_spearhead_hedonites_of_slaanesh_blades_of_the_lurid_dream-pz0rmwhqem-kdikh1iuy5.pdf', entered: true },
  { id: 'hos-epicurean-revellers', name: 'Epicurean Revellers', faction: 'Hedonites of Slaanesh', general: 'Thricefold Discord', units: ['3 Fiends', '10 Daemonettes', '10 Daemonettes', '5 Seekers'], pdf: A + 'eng_17-06_aos_spearhead_hedonites_of_slaanesh_epicurean_revellers-h8enq2lijh-3uxfyepywh.pdf', entered: true },
  // Helsmiths of Hashut
  { id: 'hoh-helforge-host', name: 'Helforge Host', faction: 'Helsmiths of Hashut', general: 'War Despot', units: ['1 Dominator Engine', '1 Tormentor Bombard', '5 Infernal Cohort with Hashutite Spears', '5 Infernal Cohort with Hashutite Spears (with Gong Carrier)'], pdf: A + 'eng_01-04_aos_spearhead_helsmiths_of_hashut_helforge_host-f9jrp14new-ugnb0veptj.pdf', entered: true },
  // Idoneth Deepkin
  { id: 'id-soulraid-hunt', name: 'Soulraid Hunt', faction: 'Idoneth Deepkin', general: 'Isharann Soulscryer', units: ['3 Akhelian Morrsarr Guard', '1 Akhelian Allopex', '5 Namarti Thralls', '5 Namarti Thralls'], pdf: A + 'eng_01-04_aos_spearhead_idoneth_deepkin_soulraid_hunt-ymkq3pu04e-aymk0cvmbn.pdf', entered: true },
  { id: 'id-akhelian-tide-guard', name: 'Akhelian Tide Guard', faction: 'Idoneth Deepkin', general: 'Akhelian King', units: ['3 Akhelian Morrsarr Guard', '3 Akhelian Ishlaen Guard', '10 Namarti Reavers'], pdf: A + 'eng_aos4_idoneth_deepkin_spearhead_rules-wa1tiv6csl-bndmddnja9.pdf', entered: true },
  // Kharadron Overlords
  { id: 'ko-grundstok-trailblazers', name: 'Grundstok Trailblazers', faction: 'Kharadron Overlords', general: 'Endrinmaster with Dirigible Suit', units: ['5 Grundstok Thunderers', '1 Grundstok Gunhauler', '3 Endrinriggers'], pdf: A + 'eng_01-04_aos_spearhead_kharadron_overlords_grundstok_trailblazers-sthwiusou1-9tilsswcap.pdf', entered: true },
  { id: 'ko-skyhammer-task-force', name: 'Skyhammer Task Force', faction: 'Kharadron Overlords', general: 'Arkanaut Admiral', units: ['5 Arkanaut Company (incl. Skypike)', '5 Arkanaut Company (incl. Light Skyhook and Aethermatic Volley Gun)', '3 Skywardens', '1 Arkanaut Frigate'], pdf: A + 'eng_12-11_aos_spearhead_kharadron_overlords_skyhammer_task_force-juxkvk8zj2-scpnhbxwwv.pdf', entered: true },
  // Khazalite Holds
  { id: 'kh-drakkbluds-clanguard', name: 'Drakkblud’s Clanguard', faction: 'Khazalite Holds', general: 'Hjulda Drakkblud', units: ['5 Clanshields', '5 Clanshields', '3 Gholems of Gazul', '1 Oathkeeper Cannon'], pdf: A + 'eng_14-10_aos_spearhead_khazalite_holds-shcacqevsu-zsowidtqlq.pdf', entered: true },
  { id: 'kh-magmic-fyrd', name: 'Magmic Fyrd', faction: 'Khazalite Holds', general: 'Auric Runefather on Magmadroth', units: ['Auric Runesmiter', '9 Vulkyn Flameseekers', '5 Auric Hearthguard'], pdf: A + 'eng_14-10_aos_spearhead_khazalite_holds-shcacqevsu-zsowidtqlq.pdf', entered: true },
  // Lumineth Realm-lords
  { id: 'lrl-glittering-phalanx', name: 'Glittering Phalanx', faction: 'Lumineth Realm-lords', general: 'Scinari Cathallar', units: ['5 Vanari Auralan Sentinels', '5 Vanari Auralan Sentinels', '10 Vanari Auralan Wardens', '5 Vanari Bladelords'], pdf: A + 'eng_01-04_aos_spearhead_lumineth_realmlords_glittering_phalanx-vc5h4mvert-lcmzbvmqq9.pdf', entered: true },
  { id: 'lrl-hurakan-vanguard', name: 'Hurakan Vanguard', faction: 'Lumineth Realm-lords', general: 'Hurakan Windmage', units: ['5 Hurakan Windchargers', '10 Vanari Auralan Wardens', '1 Hurakan Spirit of the Wind'], pdf: A + 'eng_04-02_aos_spearhead_lumineth_realmlords-5ruf50utef-0atmxv5lpx.pdf', entered: true },
  // Maggotkin of Nurgle
  { id: 'mon-bleak-host', name: 'Bleak Host', faction: 'Maggotkin of Nurgle', general: 'Spoilpox Scrivener', units: ['1 Pusgoyle Blightlord', '1 Pusgoyle Blightlord', '5 Putrid Blightkings', '5 Plaguebearers', '5 Plaguebearers'], pdf: A + 'eng_01-04_aos_spearhead_maggotkin_of_nurgle_bleak_host-anonar5akg-es9llpugle.pdf', entered: true },
  { id: 'mon-bubonic-cell', name: 'Bubonic Cell', faction: 'Maggotkin of Nurgle', general: 'Rotbringer Sorcerer', units: ['3 Nurglings', '3 Nurglings', '1 Beast of Nurgle', '10 Rotmire Creed'], pdf: A + 'eng_23-09_aos_spearhead_maggotkin_of_nurgle_bubonic_cell-i5dbcdp8vl-aaeheqk1x1.pdf', entered: true },
  // Nighthaunt
  { id: 'nh-cursed-shacklehorde', name: 'Cursed Shacklehorde', faction: 'Nighthaunt', general: 'Spirit Torment', units: ['2 Chainghasts', '5 Bladegheist Revenants', '5 Bladegheist Revenants', '5 Dreadscythe Harridans', '5 Dreadscythe Harridans', '2 Dreadblade Harrows'], pdf: A + 'eng_29-04_aos_spearhead_nighthaunt_cursed_shacklehorde-br9d6bfwzt-4k0qp3is9x.pdf', entered: true },
  { id: 'nh-slasher-host', name: 'Slasher Host', faction: 'Nighthaunt', general: 'Knight of Shrouds', units: ['3 Spirit Hosts', '5 Grimghast Reapers', '5 Grimghast Reapers', '10 Chainrasps', '10 Chainrasps'], pdf: A + 'eng_28-10_aos_spearhead_nighthaunt_slasher_host-mppoj82i9m-j3gforgl2c.pdf', note: 'Wording updated 28 Oct 2026.', entered: true },
  // Ogor Mawtribes
  { id: 'om-tyrants-bellow', name: 'Tyrant’s Bellow', faction: 'Ogor Mawtribes', general: 'Tyrant', units: ['2 Mournfang Pack', '3 Ogor Gluttons', '3 Ogor Gluttons', '4 Leadbelchers', '1 Ironblaster'], pdf: A + 'eng_aos_spearhead_ogor_tyrant-s_bellow-2x4dua4hul-ybq3296fth.pdf', entered: true },
  { id: 'om-scrapglutt', name: 'Scrapglutt', faction: 'Ogor Mawtribes', general: 'Mantrappers', units: ['2 Ironguts', '2 Ironguts', '4 Ironguts', '12 Gnoblars', '1 Gnoblar Scraplauncher'], pdf: A + 'eng_01-04_aos_spearhead_ogor_mawtribes_scrapglutt-rscn8zyfsn-ersmm4yxe3.pdf', entered: true },
  { id: 'om-warglutt-marauders', name: 'Warglutt Marauders', faction: 'Ogor Mawtribes', general: 'Tyrant', units: ['2 Gluttons', '3 Gluttons', '3 Ironguts', '1 Maulbeast Cavalry', '1 Maulbeast Cavalry'], pdf: A + 'eng_15-07_aos_spearhead_ogor_mawtribes_warglutt_marauders-l0ewnuqqj7-sqi5tjabsr.pdf', entered: true },
  { id: 'om-mawseeker-mob', name: 'Mawseeker Mob', faction: 'Ogor Mawtribes', general: 'Butcher', units: ['3 Cleavers', '3 Gutseers', '5 Gorger Mawpack'], pdf: A + 'eng_15-07_aos_spearhead_ogor_mawtribes_warglutt_marauders-l0ewnuqqj7-sqi5tjabsr.pdf', entered: true },
  // Orruk Warclans
  { id: 'ow-ironjawz-bigmob', name: 'Ironjawz Bigmob', faction: 'Orruk Warclans', general: 'Megaboss', units: ['3 Brute Ragerz', '5 Ardboyz', '5 Ardboyz', '5 Brutes'], pdf: A + 'eng_01-04_aos_spearhead_orruk_warclans_ironjawz_bigmob-ihpwqzmdpv-nkwwjlzs0m.pdf', entered: true },
  { id: 'ow-swampskulka-gang', name: 'Swampskulka Gang', faction: 'Orruk Warclans', general: 'Killaboss on Great Gnashtoof', units: ['1 Murknob with Belcha-banna', '3 Man-skewer Boltboyz', '5 Gutrippaz', '5 Gutrippaz', '1 Beast-skewer Killbow'], pdf: A + 'eng_28-10_aos_spearhead_orruk_warclans_swampskulka_gang-shxetp9fds-2hkkpb8ssh.pdf', note: 'Wording updated 28 Oct 2026.', entered: true },
  // Ossiarch Bonereapers
  { id: 'obr-tithe-reaper-echelon', name: 'Tithe-Reaper Echelon', faction: 'Ossiarch Bonereapers', general: 'Mortisan Soulreaper', units: ['10 Mortek Guard', '10 Mortek Guard', '5 Kavalos Deathriders', '1 Gothizzar Harvester'], pdf: A + 'eng_aos_spearhead_fire_and_jade_obr-x8j1lrc6kr-slfvyoftwm.pdf', entered: true },
  { id: 'obr-kavalos-vanguard', name: 'Kavalos Vanguard', faction: 'Ossiarch Bonereapers', general: 'Liege-Kavalos', units: ['5 Kavalos Deathriders', '5 Kavalos Deathriders', '8 Teratic Cohort'], pdf: A + 'eng_18-02_aos_spearhead_ossiarch_bonereapers_kavalos_vanguard-jbqptot5r8-wv7o91pzot.pdf', entered: true },
  { id: 'obr-mortisan-elite', name: 'Mortisan Elite', faction: 'Ossiarch Bonereapers', general: 'Mortisan Ossifector', units: ['3 Immortis Guard', '3 Necropolis Stalkers', '2 Morghast Archai'], pdf: A + 'eng_jun25_aos_spearhead_ossiarchbr_rules-oyqrmemltw-ba87liamqd.pdf', entered: true },
  // Seraphon
  { id: 'ser-starscale-warhost', name: 'Starscale Warhost', faction: 'Seraphon', general: 'Saurus Oldblood on Carnosaur', units: ['5 Saurus Warriors', '5 Saurus Warriors', '3 Kroxigor'], pdf: A + 'eng_aos_spearhead_seraphon_starscale_warhost-4ipgg8d3kx-kpmzdbylav.pdf', entered: true },
  { id: 'ser-sunblooded-prowlers', name: 'Sunblooded Prowlers', faction: 'Seraphon', general: 'Sunblood Pack (with Venomites token)', units: ['5 Saurus Warriors', '5 Saurus Warriors', '5 Hunters of Huanchi', '5 Hunters of Huanchi', '3 Terrawings', '1 Spawn of Chotec'], pdf: A + 'eng_28-10_aos_spearhead_seraphon_sunblooded_prowlers-2tmuxx6dbn-v5adn2jsz2.pdf', note: 'Wording updated 28 Oct 2026.', entered: true },
  { id: 'ser-claws-of-tepok', name: 'Claws of Tepok', faction: 'Seraphon', general: 'Skink Starseer', units: ['3 Terradon Riders', '3 Ripperdactyl Riders', '6 Skinks', '6 Skinks'], pdf: A + 'eng_aos_spearhead_seraphon_claws_of_tepok-foprt6vye9-tga1gjulwn.pdf', entered: true },
  // Skaven
  { id: 'sk-gnawfeast-clawpack', name: 'Gnawfeast Clawpack', faction: 'Skaven', general: 'Clawlord on Gnaw-beast', units: ['1 Grey Seer', '1 Warlock Engineer', '10 Clanrats', '10 Clanrats', '3 Rat Ogors'], pdf: A + 'eng_01-04_aos_spearhead_skaven_gnawfeast_clawpack-zorddipson-dpnghi1nvc.pdf', entered: true },
  { id: 'sk-warpspark-clawpack', name: 'Warpspark Clawpack', faction: 'Skaven', general: 'Grey Seer', units: ['3 Stormfiends', '1 Warp Lightning Cannon', '10 Clanrats', '10 Clanrats'], pdf: A + 'eng_01-04_aos_spearhead_skaven_gnawfeast_clawpack-zorddipson-dpnghi1nvc.pdf', entered: true },
  { id: 'sk-crixxits-kill-pack', name: 'Crixxit’s Kill-Pack', faction: 'Skaven', general: 'Deathmaster Crixxit', units: ['1 Deathmaster', '5 Gutter Runners', '5 Gutter Runners', '10 Night Runners'], pdf: A + 'eng_15-04_aos_spearhead_city_of_ash_gaming_pack-0mp6ikgdep-heefiiargp.pdf', note: 'From the City of Ash gaming pack.', entered: true },
  // Slaves to Darkness
  { id: 'std-darkoath-raiders', name: 'Darkoath Raiders', faction: 'Slaves to Darkness', general: 'Darkoath Warqueen', units: ['10 Darkoath Savagers', '5 Darkoath Fellriders', '10 Darkoath Marauders'], pdf: A + 'eng_01-04_aos_spearhead_slaves_to_darkness_darkoath_raiders-mcmbaocpba-1o87y80z16.pdf', entered: true },
  { id: 'std-bloodwind-legion', name: 'Bloodwind Legion', faction: 'Slaves to Darkness', general: 'Chaos Lord', units: ['1 Chaos Chariot', '5 Chaos Warriors', '5 Chaos Warriors', '5 Chaos Knights'], pdf: A + 'eng_spearhead_slaves_to_darkness.27-dqd6t0o4ny.pdf', entered: true },
  // Sons of Behemat
  { id: 'sob-wallsmasher-stomp', name: 'Wallsmasher Stomp', faction: 'Sons of Behemat', general: 'Mancrusher Gargant', units: ['1 Mancrusher Gargant', '1 Mancrusher Gargant'], pdf: A + 'eng_aos_spearhead_sons_of_behemat_wallsmasher_stomp-pixgkvvzk0-hh6q2dgl7y.pdf', entered: true },
  { id: 'sob-stone-lobbas', name: 'Stone Lobbas', faction: 'Sons of Behemat', general: 'Rock-hurler', units: ['1 Rock-hurler', '1 Rock-hurler'], pdf: A + 'eng_09-09_warhammer_age_of_sigmar_spearhead_sons_of_behemat_stone_lobbas-3xyjzwhip1-qjombu1qss.pdf', entered: true },
  // Soulblight Gravelords
  { id: 'sbg-bloodcrave-hunt', name: 'Bloodcrave Hunt', faction: 'Soulblight Gravelords', general: 'Vampire Lord', units: ['10 Deathrattle Skeletons', '10 Deathrattle Skeletons', '5 Blood Knights', '3 Vargheists'], pdf: A + 'eng_01-04_aos_spearhead_soulblight_gravelords_bloodcrave_hunt-vdg57qq6dt-h7hylvvtke.pdf', entered: true },
  { id: 'sbg-deathrattle-tomb-host', name: 'Deathrattle Tomb Host', faction: 'Soulblight Gravelords', general: 'Wight King', units: ['10 Barrow Guard', '5 Barrow Knights', '10 Deathrattle Skeletons', '10 Deathrattle Skeletons'], pdf: A + 'eng_01-04_aos_spearhead_soulblight_gravelords_deathrattle_tomb_host-yfcq06h2aq-h5hdzqs0hi.pdf', entered: true },
  // Stormcast Eternals
  { id: 'sce-yndrastas-spearhead', name: 'Yndrasta’s Spearhead', faction: 'Stormcast Eternals', general: 'Yndrasta, the Celestial Spear', units: ['1 Knight-Vexillor', '3 Annihilators', '5 Vanquishers', '5 Vanquishers', 'Stormstrike Chariot'], pdf: A + 'eng_aos_spearhead_stormcast_eternals_dec_24-jyo1gqr2pm-0e3gf5ydzh.pdf', entered: true },
  { id: 'sce-vigilant-brotherhood', name: 'Vigilant Brotherhood', faction: 'Stormcast Eternals', general: 'Lord-Vigilant on Gryph-stalker', units: ['1 Lord-Veritant', '3 Prosecutors', '5 Liberators'], pdf: A + 'eng_aos_spearhead_stormcast_eternals_dec_24-jyo1gqr2pm-0e3gf5ydzh.pdf', entered: true },
  // Sylvaneth
  { id: 'syl-bitterbark-copse', name: 'Bitterbark Copse', faction: 'Sylvaneth', general: 'Branchwych', units: ['1 Treelord', '3 Kurnoth Hunters', '5 Tree-Revenants'], pdf: A + 'eng_aos_spearhead_sylvaneth_bitterbark-copse-jqmpmca0ca-baul2djdaq.pdf', entered: true },
  { id: 'syl-spitewing-flight', name: 'Spitewing Flight', faction: 'Sylvaneth', general: 'Arch-Revenant', units: ['5 Gossamid Archers', '3 Spiterider Lancers', '3 Revenant Seekers'], pdf: A + 'eng_25-03_aos_spearhead_spitewing_flight_sylvaneth-rtiguzvyhx-f7di7yhcim.pdf', entered: true },
];
