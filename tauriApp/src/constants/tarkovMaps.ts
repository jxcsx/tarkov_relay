export const maps = [
    { name: 'Customs', file: new URL('../assets/map_images/customs.webp', import.meta.url).href },
    { name: 'Factory', file: new URL('../assets/map_images/factory.webp', import.meta.url).href },
    { name: 'Ground Zero', file: new URL('../assets/map_images/ground_zero.webp', import.meta.url).href },
    { name: 'Interchange', file: new URL('../assets/map_images/interchange.webp', import.meta.url).href },
    { name: 'The Lab', file: new URL('../assets/map_images/labs.webp', import.meta.url).href },
    { name: 'Labyrinth', file: new URL('../assets/map_images/labyrinth.webp', import.meta.url).href },
    { name: 'Lighthouse', file: new URL('../assets/map_images/lighthouse.webp', import.meta.url).href },
    { name: 'Reserve', file: new URL('../assets/map_images/reserve.webp', import.meta.url).href },
    { name: 'Shoreline', file: new URL('../assets/map_images/shoreline.webp', import.meta.url).href },
    { name: 'Streets of Tarkov', file: new URL('../assets/map_images/streets.webp', import.meta.url).href },
    { name: 'Terminal', file: new URL('../assets/map_images/terminal.webp', import.meta.url).href },
    { name: 'Woods', file: new URL('../assets/map_images/woods.webp', import.meta.url).href },
];

export const map_data = {
    'Customs': {
        pmcSpawns: [
            { pos: [3950, 238] },
            { pos: [3441, 171] },
            { pos: [3268, 533] },
            { pos: [3892, 716] },
            { pos: [4005, 1066] },
            { pos: [3527, 1096] },
            { pos: [2625, 528] },
            { pos: [2720, 1546] },
            { pos: [2310, 694] },
            { pos: [1537, 336] },
            { pos: [1448, 772] },
            { pos: [1141, 636] },
            { pos: [1209, 736] },
            { pos: [794, 793] },
            { pos: [427, 646] },
            { pos: [444, 896] },
            { pos: [254, 692] },
            { pos: [183, 1329] },
            { pos: [1306, 1718] },
            { pos: [764, 1867] },
            { pos: [464, 1746] },
            { pos: [488, 1288] },
            { pos: [3216, 1270] },
            { pos: [707, 887] }
        ],
        lever: [
            { desc: "Powerswitch for ZB-1013", requirements: "", img: "", pos: [1304, 948] },
        ],
        mapDesc: [
            { desc: "Berg", pos: [3950, 238] },
        ],
        exfils: [
            { desc: "ZB-1011", requirements: "", img: "", pos: [191, 559] },
            { desc: "Smugglers' Bunker (ZB-1012)", requirements: "Note: Voron", img: "", pos: [856, 627] },
            { desc: "Old Gas Station", requirements: "Green flare = Open", img: "", pos: [1458, 379] },
            { desc: "Railroad Passage (Flare)", requirements: "Requires a green flare to be shot into the sky while inside the signal flare area.", img: "", pos: [1939, 65] },
            { desc: "ZB-013", requirements: "Requires lever activation in warehouse #4 and Factory emergency exit key", img: "", pos: [1940, 492] },
            { desc: "RUAF Roadblock", requirements: "", img: "", pos: [2736, 483] },
            { desc: "Trailer Park", requirements: "", img: "", pos: [3876, 230] },
            { desc: "Smugglers' Boat", requirements: "Note: Voron", img: "", pos: [2839, 1551] },
            { desc: "Dorms V-Ex", requirements: "Requires ~20,000 roubles", img: "", pos: [1972, 1934] },
            { desc: "Crossroads", requirements: "", img: "", pos: [3968, 740] }
        ],
        transits: [
            { desc: "Transit to Factory", requirements: "Only available 1 min after raid start", img: "", pos: [1306, 343] },
            { desc: "Transit to Reserve", requirements: "Only available 1 min after raid start", img: "", pos: [122, 1719] },
            { desc: "Transit to Shoreline", requirements: "Only available 1 min after raid start", img: "", pos: [2634, 1575] },
            { desc: "Transit to Interchange", requirements: "Only available 1 min after raid start", img: "", pos: [3987, 301] }
        ],
        scavex: [
            { desc: "Crossraods", requirements: "", img: "", pos: [3993, 738] },
            { desc: "Railraod to Port", requirements: "", img: "", pos: [3241, 1281] },
            { desc: "Tariler Park Worker's Shack ", requirements: "", img: "", pos: [3656, 194] },
            { desc: "Railraod to Tarkov", requirements: "", img: "", pos: [3331, 234] },
            { desc: "Ruaf Roadblock", requirements: "", img: "", pos: [2727, 488] },
            { desc: "Smugglers Boat", requirements: "Note: Voron", img: "", pos: [2830, 1553] },
            { desc: "Sniper Roadblock", requirements: "", img: "", pos: [2621, 1593] },
            { desc: "Old Roadgate", requirements: "", img: "", pos: [1959, 1938] },
            { desc: "Railroad to Military Base", requirements: "", img: "", pos: [780, 1915] },
            { desc: "Passage between Rocks", requirements: "", img: "", pos: [613, 1865] },
            { desc: "Military base CP", requirements: "", img: "", pos: [160, 1721] },
            { desc: "Scav Checkpoint", requirements: "", img: "", pos: [133, 988] },
            { desc: "Administration Gate", requirements: "", img: "", pos: [60, 885] },
            { desc: "Factory Far Corner", requirements: "", img: "", pos: [135, 448] },
            { desc: "Smugglers Bunker (ZB-1012)", requirements: "Note: Voron", img: "", pos: [848, 634] },
            { desc: "Warehouse 4", requirements: "", img: "", pos: [1352, 991] },
            { desc: "Old Gas Station Gate", requirements: "", img: "", pos: [1320, 339] },
            { desc: "Factory Shacks", requirements: "", img: "", pos: [1866, 1111] },
            { desc: "Warehouse 17", requirements: "", img: "", pos: [2485, 799] }
        ],
        sharedex: [
            { desc: "Boiler Room Basement (Co-op)", requirements: "Requires PMC + Scav", img: "", pos: [2258, 870] },
        ],
        bosses: [
            { desc: "Reshala", requirements: "", img: new URL('../assets/icons/exfils/img/Health_Cultist_Priest.webp', import.meta.url).href, pos: [1936, 670] },
            { desc: "Reshala", requirements: "", img: "", pos: [1946, 1731] },
            { desc: "Reshala", requirements: "", img: "", pos: [1061, 1223] },
        ],
        goons: [
            { desc: "Goons", requirements: "", img: "", pos: [1889, 559] },
        ],
        cultist: [
            { desc: "Cultists", requirements: "", img: "", pos: [1895, 623] },
        ],
        sniper: [
            { pos: [2241, 898] },
            { pos: [1676, 986] },
            { pos: [814, 875] },
            { pos: [404, 1126] },
        ],
    },
    'Factory': {
        pmcSpawns: [
            { pos: [9224, 3136] },
            { pos: [9276, 2416] },
            { pos: [9036, 1892] },
            { pos: [7824, 1976] },
            { pos: [8100, 3828] },
            { pos: [7088, 3776] },
            { pos: [7088, 3776] },
            { pos: [6968, 1257] },
            { pos: [4065, 2328] },
            { pos: [4323, 3239] },
            { pos: [6845, 2393] },
            { pos: [9977, 975] },
            { pos: [10274, 2683] },
            { pos: [11110, 2817] },
            { pos: [11873, 2761] },
            { pos: [11923, 2196] },
            { pos: [11368, 1282] }

        ],
        bosses: [
            { desc: "Tagilla", img: "", pos: [7109, 3001] },
            { desc: "Tagilla", img: "", pos: [7839, 1619] },
            { desc: "Tagilla", img: "", pos: [8082, 2022] },
            { desc: "Tagilla", img: "", pos: [8773, 2625] },

        ],
        cultist: [
            { desc: "Cultists", img: "", pos: [7184, 3401] },
            { desc: "Cultists", img: "", pos: [8082, 3004] },
            { desc: "Cultists", img: "", pos: [7997, 1767] },
            { desc: "Cultists", img: "", pos: [8709, 2280] }
        ],
        exfils: [
            { desc: "Gate 3", requirements: "", img: "", pos: [6712, 1240] },
            { desc: "Courtyard Gate", requirements: "", img: "", pos: [6602, 2087] },
            { desc: "Med Tent Gate", requirements: "Factory Key", img: "", pos: [9666, 3121] },
            { desc: "Smugglers' Passage", requirements: "Note: Ark", img: "", pos: [12253, 1497] },
            { desc: "Cellars", requirements: "", img: "", pos: [12222, 949] },
            { desc: "Gate 0", requirements: "", img: "", pos: [6864, 4281] },
        ],
        transits: [
            { desc: "Transit to Labs", requirements: "", img: "", pos: [12536, 3364] },
            { desc: "Transit to Customs", requirements: "", img: "", pos: [9488, 2337] },
            { desc: "Transit to Woods", requirements: "", img: "", pos: [6630, 2083] },
        ],
        scavex: [
            { desc: "Office Window", requirements: "", img: "", pos: [727, 2244] },
            { desc: "Gate 3", requirements: "", img: "", pos: [6712, 1240] },
            { desc: "Camera Bunker", requirements: "", img: "", pos: [10473, 3177] },
            { desc: "Smugglers' Passage", requirements: "Note: Ark", img: "", pos: [12253, 1497] },
        ],
        keySpawn: [
            { desc: "Power Substation Utility Cabin Key", requirements: "", img: "", pos: [9176, 871] },
            { desc: "Health Resort West Wing Room 306 Key", requirements: "", img: "", pos: [3935, 1871] },
            { desc: "Portable Bunkhouse Key", requirements: "", img: "", pos: [820, 1906] },

        ]
    },
    'Ground Zero': {
        pmcSpawns: [
            { pos: [2001, 5728] },
            { pos: [2281, 4745] },
            { pos: [2071, 4721] },
            { pos: [1938, 4518] },
            { pos: [2131, 3863] },
            { pos: [2302, 3710] },
            { pos: [1547, 3084] },
            { pos: [1559, 1716] },
            { pos: [2196, 1775] },
            { pos: [1959, 1084] },
            { pos: [3041, 689] },
            { pos: [3496, 1155] },
            { pos: [3600, 1712] },
            { pos: [3111, 3431] },
            { pos: [6213, 3578] },
            { pos: [6266, 2935] },
            { pos: [6180, 1859] },
            { pos: [6164, 1273] },
        ],
        sniper: [
            { pos: [2359, 3166] }
        ],
        exfils: [
            { desc: "Mira Ave (Flare)", requirements: "Requires a green flare to be shot into the sky while inside the signal flare area.", img: "", pos: [1170, 1595] },
            { desc: "Tartowers Sales Office", requirements: "Note: Adaptation", img: "", pos: [1451, 3247] },
            { desc: "Police Cordon V-Ex", requirements: "Requires ~20,000 Roubles", img: "", pos: [3734, 3022] },
            { desc: "Emercom Checkpoint", requirements: "", img: "", pos: [1870, 750] },
            { desc: "Nakatani Basement Stairs", requirements: "", img: "", pos: [3684, 5426] },
            { desc: "Tartowers Sales Office", requirements: "Note: Adaptation", img: "", pos: [1451, 3247] },
        ],
        transits: [
            { desc: "Transit to Streets of Tarkov", requirements: "Only available 1 min after raid start", img: "", pos: [984, 2537] },
        ],
        scavex: [
            { desc: "Emercom Checkpoint", requirements: "", img: "", pos: [1870, 750] },
            { desc: "Nakatani Basement Stairs", requirements: "", img: "", pos: [3684, 5426] },
            { desc: "Tartowers Sales Office", requirements: "Note: Adaptation", img: "", pos: [1451, 3247] },
        ],
        sharedex: [
            { desc: "Scav Checkpoint (Co-op)", requirements: "Requires PMC + Scav", img: "", pos: [3199, 901] },

        ]
    },
    'Interchange': {
        pmcSpawns: [
            { pos: [1462, 808] },
            { pos: [1477, 910] },
            { pos: [2051, 885] },
            { pos: [1000, 1369] },
            { pos: [1050, 1815] },
            { pos: [1352, 2211] },
            { pos: [1556, 2996] },
            { pos: [1563, 3473] },
            { pos: [1439, 4673] },
            { pos: [1588, 4888] },
            { pos: [2328, 5073] },
            { pos: [2802, 4424] },
            { pos: [3343, 4557] },
            { pos: [4109, 4523] },
            { pos: [3773, 4111] },
            { pos: [4002, 3837] },
            { pos: [4844, 4462] },
            { pos: [4915, 4060] },
            { pos: [4350, 3326] },
            { pos: [4190, 3064] },
            { pos: [4123, 2625] },
            { pos: [4508, 1626] },
            { pos: [3892, 983] },
            { pos: [3169, 918] },
            { pos: [2607, 905] },
            { pos: [1795, 1465] }
        ],
        bosses: [
            { desc: "Killa", requirements: "", img: "", pos: [7598, 3584] },
            { desc: "Killa", requirements: "", img: "", pos: [8203, 2727] },
            { desc: "Killa", requirements: "", img: "", pos: [7391, 2766] },
            { desc: "Killa", requirements: "", img: "", pos: [7447, 1656] },
            { desc: "Killa", requirements: "", img: "", pos: [5842, 1798] },
            { desc: "Killa", requirements: "", img: "", pos: [5892, 3402] },
            { desc: "Tagilla", requirements: "", img: "", pos: [6861, 2173] },
            { desc: "Killa", requirements: "", img: "", pos: [9189, 2929] },
        ],
        exfils: [
            { desc: "Railway Exfil", requirements: "", img: "", pos: [624, 780] },
            { desc: "Path to River (Flare)", requirements: "Requires a green flare to be shot into the sky while inside the signal flare area.", img: "", pos: [226, 3508] },
            { desc: "Emercom Checkpoint", requirements: "", img: "", pos: [4718, 4498] },
            { desc: "Power Station V-Ex", requirements: "Requires ~20,000 Roubles", img: "", pos: [4572, 1090] },
            { desc: "Smugglers' Tunnel", requirements: "Requires Interchange underground utility plan", img: "", pos: [6673, 2118] },
            { desc: "Saferoom Exfil", requirements: "1.Turn on power at the power station <br> 2.Flush Burger Spot restaurant urinal <br> 3.Swipe Object #11SR keycard at the panel <br> 4.Lock the extraction door from inside with the button next to it", img: "", pos: [6195, 3258] },
        ],
        transits: [
            { desc: "Transit to Streets of Tarkov", requirements: "Only available 1 min after raid start", img: "", pos: [1598, 780] },
            { desc: "Transit to Customs", requirements: "Only available 1 min after raid start", img: "", pos: [1553, 5347] },
        ],
        scavex: [
            { desc: "Emercom Checkpoint", requirements: "", img: "", pos: [4718, 4498] },
            { desc: "Smugglers' Tunnel", requirements: "Requires Interchange underground utility plan", img: "", pos: [6673, 2118] },
            { desc: "Railway Exfil", requirements: "", img: "", pos: [624, 780] },
        ],
        sharedex: [
            { desc: "Scav Camp (Co-Op)", requirements: "Requires PMC + Scav", img: "", pos: [6476, 2662] },
        ],

    },
    'The Lab': {
        pmcSpawns: [
            { pos: [219, 199] },
            { pos: [448, 133] },
            { pos: [243, 490] },
            { pos: [800, 272] },
            { pos: [498, 786] },
            { pos: [949, 962] },
            { pos: [629, 1102] },
            { pos: [153, 1106] },
            { pos: [1855, 866] },
            { pos: [1480, 963] },
            { pos: [1317, 1530] },
            { pos: [2421, 1845] },
            { pos: [2609, 1085] },
            { pos: [3104, 1039] },
            { pos: [3407, 516] },
            { pos: [3478, 204] }
        ],
        exfils: [
            { desc: "Ventilation Shaft", requirements: "Requires no backpack equipped", img: "", pos: [152, 938] },
            { desc: "Sewage Conduit", requirements: "Requires button activation in the sewer", img: "", pos: [1020, 990] },
            { desc: "Parking Gate", requirements: "Requires button activation on the second floor", img: "", pos: [1281, 1168] },
            { desc: "Hangar Gate", requirements: "Requires button activation on the second floor", img: "", pos: [2459, 1528] },
            { desc: "Main Elevator", requirements: "1.Requires button activation in the technical basement <br> 2. Press the button on the elevator. <br> 3.Press the button inside", img: "", pos: [564, 108] },
            { desc: "Medical Block Elevator", requirements: "1.Requires button activation in the technical basement <br> 2. Press the button on the elevator. <br> 3.Press the button inside", img: "", pos: [498, 1136] },
            { desc: "Cargo Elevator", requirements: "1.Requires button activation in the technical basement <br> 2. Press the button on the elevator. <br> 3.Press the button inside", img: "", pos: [2647, 1077] },],
        transits: [
            { desc: "Transit to Streets of Tarkov", requirements: "Only available 1 min after raid start", img: "", pos: [1290, 1538] },
        ],
        lever: [
            { desc: "Main Elevator power button", requirements: "", img: "", pos: [371, 141] },
            { desc: "Cargo Elevator power button", requirements: "", img: "", pos: [432, 1076] },
            { desc: "Medical Block Elevator power button", requirements: "", img: "", pos: [696, 1064] },
            { desc: "Sewage Conduit water drainage button", requirements: "Sinks the water level for the 'Sewage Conduit' extraction", img: "", pos: [1021, 937] },
            { desc: "Containment block power button", requirements: "Turns on power in the containment block", img: "", pos: [1188, 1884] },
            { desc: "Parking Gate button", requirements: "Opens the 'Parking Gate' extraction", img: "", pos: [2828, 284] },
            { desc: "Alarm System Control Panel", requirements: "Disables the activation announcement for the 'Parking Gate' extraction", img: "", pos: [2833, 426] },
            { desc: "Hangar Gate button", requirements: "Opens the 'Hangar Gate' extraction", img: "", pos: [3487, 723] },

        ]
    },
    'Labyrinth': {
        exfils: [
            { desc: "Ariadne's Path", requirements: "Requires Ariadne symbol key", img: "", pos: [1643, 2647] },
            { desc: "The Way Up", requirements: "Only available 15 min after raid start", img: "", pos: [2896, 1802] },
        ],
        pmcSpawns: [
            { desc: "Steam", pos: [463, 2305] },
            { desc: "Shotgun", pos: [3275, 2812] },
            { desc: "Fire", pos: [1096, 355] },
            { desc: "Toxic", pos: [4065, 781] },
            { desc: "Puddle", pos: [2585, 3533] },
        ],
        bosses: [
            { desc: "Shadow of Tagilla", requirements: "", img: "", pos: [2458, 2063] },
        ]
    },
    'Lighthouse': {
        exfils: [
            { desc: "Northern Checkpoint", requirements: "", img: "", pos: [860, 434] },
            { desc: "Road to Military Base V-Ex", requirements: "Requires ~20,000 Roubles", img: "", pos: [1763, 845] },
            { desc: "Passage by the Lake", requirements: "Requires Minefield map (Lighthouse)", img: "", pos: [1830, 1284] },
            { desc: "Path to Shoreline", requirements: "", img: "", pos: [1812, 2178] },
            { desc: "Southern Road", requirements: "", img: "", pos: [1633, 3316] },
            { desc: "Mountain Pass", requirements: "Requires: <br> Red Rebel ice pick <br> Paracord <br> No armor vest equipped", img: "", pos: [1435, 2435] },
        ],
        transits: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        scavex: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        sharedex: [
            { desc: "Side Tunnel (Co-Op)", requirements: "Requires PMC + Scav <br> The extraction zone is inside a room to <br> the left after entering the tunnel.", img: "", pos: [1217, 3117] },
            { desc: "Armored Train", requirements: "", img: "", pos: [1076, 646] },
        ]
    },
    'Reserve': {
        exfils: [
            { desc: "Exit to Woods", requirements: "Requires Minefield map (Reserve)", img: "", pos: [1259, 377] },
            { desc: "Cliff Descent", requirements: "Requires: <br> Red Rebel ice pick <br> Paracord <br> No armor vest equipped", img: "", pos: [2051, 2434] },
            { desc: "Bunker Hermetic Door", requirements: "Requires lever activation in the shack <br> west of the white pawn barracks", img: "", pos: [3404, 270] },
            { desc: "D-2", requirements: "1.Requires lever activation in the command part of the underground bunker system <br> 2.Press the button on the wall next to the sliding door", img: "", pos: [4569, 1138] },
        ],
        transits: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        scavex: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        sharedex: [
            { desc: "Armored Train", requirements: "Stays for 7 min <br> Honks twice on arrival <br> Honks once 1 min before departure <br> Honks twice on closing doors", img: "", pos: [912, 899] },
            { desc: "Scav Lands (Co-Op)", requirements: "Requires PMC + Scav", img: "", pos: [2157, 554] },
            { desc: "Sewer Manhole", requirements: "Requires no backpack equipped", img: "", pos: [1629, 1863] },
        ]
    },
    'Shoreline': {
        exfils: [
            { desc: "Path to Lighthouse", requirements: "", img: "", pos: [387, 1777] },
            { desc: "Climber's Trail", requirements: "Requires: <br> Red Rebel ice pick <br> Paracord <br> No armor vest equipped", img: "", pos: [2494, 1325] },
            { desc: "Mountain Bunker", requirements: "Requires Note with code word Heartbeat", img: "", pos: [3133, 1241] },
            { desc: "Road to North V-Ex", requirements: "Requires ~20,000 Roubles", img: "", pos: [3628, 1277] },
            { desc: "Road to Customs", requirements: "", img: "", pos: [4715, 2532] },
            { desc: "Railway Bridge", requirements: "", img: "", pos: [5276, 3513] },
            { desc: "Pier Boat", requirements: "Green flare = Open", img: "", pos: [2963, 4389] },
            { desc: "Tunnel", requirements: "", img: "", pos: [535, 3535] },
        ],
        transits: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        scavex: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        sharedex: [
            { desc: "Smugglers' Path (Co-op)", requirements: "Requires PMC + Scav", img: "", pos: [4182, 1700] },
        ]
    },
    'Streets of Tarkov': {
        exfils: [
            { desc: "Courtyard", requirements: "Green flare = Open", img: "", pos: [5120, 5154] },
            { desc: "Primorsky Ave Taxi V-Ex", requirements: "Requires ~20,000 Roubles", img: "", pos: [4194, 4934] },
            { desc: "Crash Site", requirements: "", img: "", pos: [2338, 4672] },
            { desc: "Collapsed Crane", requirements: "", img: "", pos: [2872, 3769] },
            { desc: "Damaged House", requirements: "", img: "", pos: [5721, 4208] },
            { desc: "Sewer River", requirements: "", img: "", pos: [5734, 3369] },
            { desc: "Klimov Street (Flare)", requirements: "Requires a green flare to be shot into the <br> sky while inside the signal flare area.", img: "", pos: [5652, 2347] },
            { desc: "Smugglers' Basement", requirements: "Requires Note with code word Onyx", img: "", pos: [3726, 2393] },
            { desc: "Stylobate Building Elevator", requirements: "", img: "", pos: [4999, 1285] },
            { desc: "Expo Checkpoint", requirements: "", img: "", pos: [2889, 1437] },
        ],
        transits: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        scavex: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        sharedex: [
            { desc: "Pinewood Basement (Co-Op)", requirements: "Requires PMC + Scav", img: "", pos: [4872, 2475] },
        ]
    },
    'Terminal': {
        exfils: [
            { desc: "Zubr Boat", requirements: "", img: "", pos: [3877, 6123] },
        ],
        transits: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        scavex: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ]
    },
    'Woods': {
        exfils: [
            { desc: "Outskirts", requirements: "", img: "", pos: [1598, 6257] },
            { desc: "ZB-014", requirements: "Green flares = Open <br> Requires ZB-014 key", img: "", pos: [1181, 4835] },
            { desc: "Power Line Passage (Flare)", requirements: "Requires a green flare to be shot into the <br> sky while inside the signal flare area.", img: "", pos: [542, 4145] },
            { desc: "Bridge V-Ex", requirements: "Requires ~20,000 Roubles", img: "", pos: [5592, 2087] },
            { desc: "Northern UN Roadblock", requirements: "", img: "", pos: [5927, 4201] },
            { desc: "ZB-016", requirements: "Green flares = Open", img: "", pos: [5166, 4597] },
            { desc: "Railway Bridge to Tarkov", requirements: "Requires Minefield map (Woods)", img: "", pos: [6745, 5120] },
            { desc: "UN Roadblock", requirements: "", img: "", pos: [5844, 5896] },
            { desc: "RUAF Gate", requirements: "Green flare = Open", img: "", pos: [3924, 6519] },
        ],
        transits: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        scavex: [
            { desc: "TEMP", requirements: "", img: "", pos: [123, 321] },
        ],
        sharedex: [
            { desc: "Friendship Bridge (Co-Op)", requirements: "Requires PMC + Scav", img: "", pos: [2782, 490] },
        ]
    }
}