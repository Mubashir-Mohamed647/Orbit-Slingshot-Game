import type { LevelDef } from './types';

export const HARDCORE_LEVELS: LevelDef[] = [
  {
    "id": 1,
    "name": "Repulsor Gate",
    "subtitle": "",
    "worldWidth": 1908,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 310
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 310
      },
      {
        "x": 922,
        "y": 215
      },
      {
        "x": 1718,
        "y": 473
      }
    ],
    "target": {
      "x": 1718,
      "y": 473,
      "radius": 30
    },
    "maxLaunchSpeed": 590,
    "planets": [
      {
        "id": "hc1-s0-0",
        "kind": "dense",
        "x": 459,
        "y": 239,
        "radius": 20,
        "gravity": 1.96
      },
      {
        "id": "hc1-s0-1",
        "kind": "standard",
        "x": 516,
        "y": 596,
        "radius": 38,
        "gravity": 1.12
      },
      {
        "id": "hc1-s0-2",
        "kind": "repulsor",
        "x": 363,
        "y": 423,
        "radius": 27,
        "gravity": -1.35
      },
      {
        "id": "hc1-s1-0",
        "kind": "standard",
        "x": 1301,
        "y": 328,
        "radius": 37,
        "gravity": 1.24
      },
      {
        "id": "hc1-s1-1",
        "kind": "standard",
        "x": 1150,
        "y": 398,
        "radius": 35,
        "gravity": 0.96
      },
      {
        "id": "hc1-s1-2",
        "kind": "dense",
        "x": 1521,
        "y": 558,
        "radius": 20,
        "gravity": 1.86
      },
      {
        "id": "hc1-s1-3",
        "kind": "repulsor",
        "x": 1260,
        "y": 514,
        "radius": 30,
        "gravity": -1.25
      }
    ],
    "stars": [
      {
        "id": "hcs1-1",
        "x": 362,
        "y": 172,
        "radius": 13
      },
      {
        "id": "hcs1-2",
        "x": 653,
        "y": 158,
        "radius": 13
      },
      {
        "id": "hcs1-3",
        "x": 1370,
        "y": 337,
        "radius": 13
      }
    ]
  },
  {
    "id": 2,
    "name": "Crossfire Shear",
    "subtitle": "",
    "worldWidth": 1923,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 432
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 432
      },
      {
        "x": 928,
        "y": 227
      },
      {
        "x": 1733,
        "y": 469
      }
    ],
    "target": {
      "x": 1733,
      "y": 469,
      "radius": 29
    },
    "maxLaunchSpeed": 595,
    "planets": [
      {
        "id": "hc2-s0-0",
        "kind": "dense",
        "x": 462,
        "y": 344,
        "radius": 19,
        "gravity": 1.99
      },
      {
        "id": "hc2-s0-1",
        "kind": "repulsor",
        "x": 393,
        "y": 536,
        "radius": 30,
        "gravity": -1.38
      },
      {
        "id": "hc2-s0-2",
        "kind": "standard",
        "x": 599,
        "y": 470,
        "radius": 36,
        "gravity": 1.33
      },
      {
        "id": "hc2-s0-3",
        "kind": "standard",
        "x": 733,
        "y": 525,
        "radius": 37,
        "gravity": 1.1
      },
      {
        "id": "hc2-s1-0",
        "kind": "standard",
        "x": 1275,
        "y": 360,
        "radius": 33,
        "gravity": 1.04
      },
      {
        "id": "hc2-s1-1",
        "kind": "standard",
        "x": 1424,
        "y": 124,
        "radius": 37,
        "gravity": 1.04
      },
      {
        "id": "hc2-s1-2",
        "kind": "dense",
        "x": 1413,
        "y": 436,
        "radius": 19,
        "gravity": 1.76
      },
      {
        "id": "hc2-s1-3",
        "kind": "repulsor",
        "x": 1208,
        "y": 131,
        "radius": 25,
        "gravity": -1.24
      }
    ],
    "stars": [
      {
        "id": "hcs2-1",
        "x": 493,
        "y": 203,
        "radius": 13
      },
      {
        "id": "hcs2-2",
        "x": 1135,
        "y": 421,
        "radius": 13
      },
      {
        "id": "hcs2-3",
        "x": 1439,
        "y": 558,
        "radius": 13
      }
    ]
  },
  {
    "id": 3,
    "name": "Dark Shear",
    "subtitle": "",
    "worldWidth": 1903,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 394
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 394
      },
      {
        "x": 943,
        "y": 211
      },
      {
        "x": 1713,
        "y": 473
      }
    ],
    "target": {
      "x": 1713,
      "y": 473,
      "radius": 29
    },
    "maxLaunchSpeed": 600,
    "planets": [
      {
        "id": "hc3-s0-0",
        "kind": "repulsor",
        "x": 476,
        "y": 311,
        "radius": 25,
        "gravity": -1.15
      },
      {
        "id": "hc3-s0-1",
        "kind": "dense",
        "x": 611,
        "y": 533,
        "radius": 18,
        "gravity": 1.81
      },
      {
        "id": "hc3-s0-2",
        "kind": "standard",
        "x": 694,
        "y": 120,
        "radius": 37,
        "gravity": 0.97
      },
      {
        "id": "hc3-s0-3",
        "kind": "blackhole",
        "x": 686,
        "y": 309,
        "radius": 25,
        "gravity": 2.7
      },
      {
        "id": "hc3-s1-0",
        "kind": "repulsor",
        "x": 1294,
        "y": 338,
        "radius": 28,
        "gravity": -1.21
      },
      {
        "id": "hc3-s1-1",
        "kind": "standard",
        "x": 1467,
        "y": 204,
        "radius": 35,
        "gravity": 1.05
      },
      {
        "id": "hc3-s1-2",
        "kind": "blackhole",
        "x": 1284,
        "y": 179,
        "radius": 25,
        "gravity": 2.5
      },
      {
        "id": "hc3-s1-3",
        "kind": "standard",
        "x": 1250,
        "y": 583,
        "radius": 32,
        "gravity": 1.26
      }
    ],
    "stars": [
      {
        "id": "hcs3-1",
        "x": 378,
        "y": 517,
        "radius": 13
      },
      {
        "id": "hcs3-2",
        "x": 732,
        "y": 530,
        "radius": 13
      },
      {
        "id": "hcs3-3",
        "x": 1434,
        "y": 354,
        "radius": 13
      }
    ]
  },
  {
    "id": 4,
    "name": "Twin Singularities",
    "subtitle": "",
    "worldWidth": 2706,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 253
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 253
      },
      {
        "x": 943,
        "y": 328
      },
      {
        "x": 1706,
        "y": 496
      },
      {
        "x": 2516,
        "y": 311
      }
    ],
    "target": {
      "x": 2516,
      "y": 311,
      "radius": 28
    },
    "maxLaunchSpeed": 605,
    "planets": [
      {
        "id": "hc4-s0-0",
        "kind": "standard",
        "x": 483,
        "y": 302,
        "radius": 31,
        "gravity": 1.24
      },
      {
        "id": "hc4-s0-1",
        "kind": "dense",
        "x": 764,
        "y": 215,
        "radius": 21,
        "gravity": 1.9
      },
      {
        "id": "hc4-s0-2",
        "kind": "repulsor",
        "x": 714,
        "y": 367,
        "radius": 29,
        "gravity": -1.27
      },
      {
        "id": "hc4-s1-0",
        "kind": "dense",
        "x": 1280,
        "y": 391,
        "radius": 19,
        "gravity": 2
      },
      {
        "id": "hc4-s1-1",
        "kind": "blackhole",
        "x": 1391,
        "y": 349,
        "radius": 29,
        "gravity": 2.67
      },
      {
        "id": "hc4-s1-2",
        "kind": "repulsor",
        "x": 1236,
        "y": 611,
        "radius": 29,
        "gravity": -1.26
      },
      {
        "id": "hc4-s1-3",
        "kind": "dense",
        "x": 1503,
        "y": 192,
        "radius": 18,
        "gravity": 1.92
      },
      {
        "id": "hc4-s2-0",
        "kind": "standard",
        "x": 2095,
        "y": 394,
        "radius": 31,
        "gravity": 1.15
      },
      {
        "id": "hc4-s2-1",
        "kind": "repulsor",
        "x": 1920,
        "y": 105,
        "radius": 25,
        "gravity": -1.38
      },
      {
        "id": "hc4-s2-2",
        "kind": "blackhole",
        "x": 2221,
        "y": 614,
        "radius": 28,
        "gravity": 2.69
      }
    ],
    "stars": [
      {
        "id": "hcs4-1",
        "x": 533,
        "y": 137,
        "radius": 13
      },
      {
        "id": "hcs4-2",
        "x": 1413,
        "y": 81,
        "radius": 13
      },
      {
        "id": "hcs4-3",
        "x": 2226,
        "y": 392,
        "radius": 13
      }
    ]
  },
  {
    "id": 5,
    "name": "Tidal Singularity",
    "subtitle": "",
    "worldWidth": 2680,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 341
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 341
      },
      {
        "x": 925,
        "y": 243
      },
      {
        "x": 1727,
        "y": 458
      },
      {
        "x": 2490,
        "y": 242
      }
    ],
    "target": {
      "x": 2490,
      "y": 242,
      "radius": 28
    },
    "maxLaunchSpeed": 605,
    "planets": [
      {
        "id": "hc5-s0-0",
        "kind": "standard",
        "x": 476,
        "y": 310,
        "radius": 31,
        "gravity": 1.07
      },
      {
        "id": "hc5-s0-1",
        "kind": "moon",
        "x": 476,
        "y": 310,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc5-s0-0",
        "orbitRadius": 78,
        "orbitSpeed": -1.33,
        "initialAngle": 0.08
      },
      {
        "id": "hc5-s0-2",
        "kind": "standard",
        "x": 368,
        "y": 196,
        "radius": 33,
        "gravity": 0.97
      },
      {
        "id": "hc5-s1-0",
        "kind": "standard",
        "x": 1316,
        "y": 341,
        "radius": 35,
        "gravity": 1.01
      },
      {
        "id": "hc5-s1-1",
        "kind": "moon",
        "x": 1316,
        "y": 341,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc5-s1-0",
        "orbitRadius": 81,
        "orbitSpeed": -1.25,
        "initialAngle": 2.49
      },
      {
        "id": "hc5-s1-2",
        "kind": "standard",
        "x": 1390,
        "y": 534,
        "radius": 39,
        "gravity": 1.03
      },
      {
        "id": "hc5-s1-3",
        "kind": "dense",
        "x": 1259,
        "y": 608,
        "radius": 20,
        "gravity": 1.74
      },
      {
        "id": "hc5-s2-0",
        "kind": "repulsor",
        "x": 2058,
        "y": 340,
        "radius": 29,
        "gravity": -1.28
      },
      {
        "id": "hc5-s2-1",
        "kind": "blackhole",
        "x": 2259,
        "y": 375,
        "radius": 27,
        "gravity": 2.67
      },
      {
        "id": "hc5-s2-2",
        "kind": "dense",
        "x": 1941,
        "y": 247,
        "radius": 21,
        "gravity": 2.04
      }
    ],
    "stars": [
      {
        "id": "hcs5-1",
        "x": 549,
        "y": 411,
        "radius": 13
      },
      {
        "id": "hcs5-2",
        "x": 1359,
        "y": 216,
        "radius": 13
      },
      {
        "id": "hcs5-3",
        "x": 2165,
        "y": 543,
        "radius": 13
      }
    ]
  },
  {
    "id": 6,
    "name": "Binary Eclipse",
    "subtitle": "",
    "worldWidth": 2728,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 430
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 430
      },
      {
        "x": 960,
        "y": 278
      },
      {
        "x": 1764,
        "y": 406
      },
      {
        "x": 2538,
        "y": 223
      }
    ],
    "target": {
      "x": 2538,
      "y": 223,
      "radius": 28
    },
    "maxLaunchSpeed": 610,
    "planets": [
      {
        "id": "hc6-s0-0",
        "kind": "blackhole",
        "x": 492,
        "y": 353,
        "radius": 27,
        "gravity": 2.38
      },
      {
        "id": "hc6-s0-1",
        "kind": "standard",
        "x": 724,
        "y": 444,
        "radius": 35,
        "gravity": 0.96
      },
      {
        "id": "hc6-s0-2",
        "kind": "dense",
        "x": 558,
        "y": 107,
        "radius": 19,
        "gravity": 1.74
      },
      {
        "id": "hc6-s0-3",
        "kind": "repulsor",
        "x": 359,
        "y": 596,
        "radius": 25,
        "gravity": -1.21
      },
      {
        "id": "hc6-s1-0",
        "kind": "standard",
        "x": 1361,
        "y": 356,
        "radius": 38,
        "gravity": 1.01
      },
      {
        "id": "hc6-s1-1",
        "kind": "repulsor",
        "x": 1314,
        "y": 94,
        "radius": 29,
        "gravity": -1.24
      },
      {
        "id": "hc6-s1-2",
        "kind": "blackhole",
        "x": 1450,
        "y": 108,
        "radius": 29,
        "gravity": 2.35
      },
      {
        "id": "hc6-s1-3",
        "kind": "moon",
        "x": 1361,
        "y": 356,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc6-s1-0",
        "orbitRadius": 101,
        "orbitSpeed": 1.33,
        "initialAngle": 3.36
      },
      {
        "id": "hc6-s2-0",
        "kind": "repulsor",
        "x": 2140,
        "y": 322,
        "radius": 26,
        "gravity": -1.16
      },
      {
        "id": "hc6-s2-1",
        "kind": "dense",
        "x": 1972,
        "y": 115,
        "radius": 19,
        "gravity": 2
      },
      {
        "id": "hc6-s2-2",
        "kind": "standard",
        "x": 2193,
        "y": 441,
        "radius": 34,
        "gravity": 1.27
      },
      {
        "id": "hc6-s2-3",
        "kind": "moon",
        "x": 2193,
        "y": 441,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc6-s2-2",
        "orbitRadius": 90,
        "orbitSpeed": -1.19,
        "initialAngle": 6.17
      }
    ],
    "stars": [
      {
        "id": "hcs6-1",
        "x": 507,
        "y": 261,
        "radius": 13
      },
      {
        "id": "hcs6-2",
        "x": 1351,
        "y": 488,
        "radius": 13
      },
      {
        "id": "hcs6-3",
        "x": 2262,
        "y": 532,
        "radius": 13
      }
    ]
  },
  {
    "id": 7,
    "name": "Singularity Slalom",
    "subtitle": "",
    "worldWidth": 3516,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 358
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 358
      },
      {
        "x": 944,
        "y": 189
      },
      {
        "x": 1741,
        "y": 411
      },
      {
        "x": 2548,
        "y": 212
      },
      {
        "x": 3326,
        "y": 528
      }
    ],
    "target": {
      "x": 3326,
      "y": 528,
      "radius": 27
    },
    "maxLaunchSpeed": 615,
    "planets": [
      {
        "id": "hc7-s0-0",
        "kind": "repulsor",
        "x": 559,
        "y": 276,
        "radius": 30,
        "gravity": -1.32
      },
      {
        "id": "hc7-s0-1",
        "kind": "standard",
        "x": 385,
        "y": 106,
        "radius": 35,
        "gravity": 1.11
      },
      {
        "id": "hc7-s0-2",
        "kind": "dense",
        "x": 507,
        "y": 438,
        "radius": 18,
        "gravity": 2.08
      },
      {
        "id": "hc7-s1-0",
        "kind": "blackhole",
        "x": 1311,
        "y": 308,
        "radius": 26,
        "gravity": 2.58
      },
      {
        "id": "hc7-s1-1",
        "kind": "dense",
        "x": 1465,
        "y": 582,
        "radius": 18,
        "gravity": 2.02
      },
      {
        "id": "hc7-s1-2",
        "kind": "dense",
        "x": 1349,
        "y": 553,
        "radius": 21,
        "gravity": 1.9
      },
      {
        "id": "hc7-s1-3",
        "kind": "repulsor",
        "x": 1236,
        "y": 133,
        "radius": 31,
        "gravity": -1.34
      },
      {
        "id": "hc7-s2-0",
        "kind": "blackhole",
        "x": 2069,
        "y": 328,
        "radius": 29,
        "gravity": 2.69
      },
      {
        "id": "hc7-s2-1",
        "kind": "dense",
        "x": 2350,
        "y": 166,
        "radius": 20,
        "gravity": 1.93
      },
      {
        "id": "hc7-s2-2",
        "kind": "repulsor",
        "x": 2000,
        "y": 126,
        "radius": 30,
        "gravity": -1.46
      },
      {
        "id": "hc7-s3-0",
        "kind": "blackhole",
        "x": 2868,
        "y": 355,
        "radius": 27,
        "gravity": 2.54
      },
      {
        "id": "hc7-s3-1",
        "kind": "repulsor",
        "x": 3026,
        "y": 169,
        "radius": 29,
        "gravity": -1.35
      },
      {
        "id": "hc7-s3-2",
        "kind": "dense",
        "x": 2742,
        "y": 610,
        "radius": 21,
        "gravity": 1.95
      },
      {
        "id": "hc7-s3-3",
        "kind": "blackhole",
        "x": 3132,
        "y": 569,
        "radius": 26,
        "gravity": 2.72
      }
    ],
    "stars": [
      {
        "id": "hcs7-1",
        "x": 616,
        "y": 378,
        "radius": 13
      },
      {
        "id": "hcs7-2",
        "x": 1258,
        "y": 364,
        "radius": 13
      },
      {
        "id": "hcs7-3",
        "x": 3092,
        "y": 316,
        "radius": 13
      }
    ]
  },
  {
    "id": 8,
    "name": "Vortex Maze",
    "subtitle": "",
    "worldWidth": 3478,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 290
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 290
      },
      {
        "x": 933,
        "y": 306
      },
      {
        "x": 1709,
        "y": 462
      },
      {
        "x": 2518,
        "y": 240
      },
      {
        "x": 3288,
        "y": 512
      }
    ],
    "target": {
      "x": 3288,
      "y": 512,
      "radius": 27
    },
    "maxLaunchSpeed": 620,
    "planets": [
      {
        "id": "hc8-s0-0",
        "kind": "repulsor",
        "x": 482,
        "y": 290,
        "radius": 29,
        "gravity": -1.42
      },
      {
        "id": "hc8-s0-1",
        "kind": "dense",
        "x": 376,
        "y": 172,
        "radius": 21,
        "gravity": 2.05
      },
      {
        "id": "hc8-s0-2",
        "kind": "blackhole",
        "x": 701,
        "y": 514,
        "radius": 28,
        "gravity": 2.27
      },
      {
        "id": "hc8-s0-3",
        "kind": "blackhole",
        "x": 703,
        "y": 376,
        "radius": 29,
        "gravity": 2.35
      },
      {
        "id": "hc8-s1-0",
        "kind": "repulsor",
        "x": 1269,
        "y": 390,
        "radius": 26,
        "gravity": -1.29
      },
      {
        "id": "hc8-s1-1",
        "kind": "dense",
        "x": 1440,
        "y": 254,
        "radius": 19,
        "gravity": 1.99
      },
      {
        "id": "hc8-s1-2",
        "kind": "blackhole",
        "x": 1455,
        "y": 597,
        "radius": 28,
        "gravity": 2.6
      },
      {
        "id": "hc8-s1-3",
        "kind": "repulsor",
        "x": 1289,
        "y": 525,
        "radius": 28,
        "gravity": -1.18
      },
      {
        "id": "hc8-s2-0",
        "kind": "dense",
        "x": 2057,
        "y": 342,
        "radius": 20,
        "gravity": 1.65
      },
      {
        "id": "hc8-s2-1",
        "kind": "repulsor",
        "x": 2295,
        "y": 389,
        "radius": 31,
        "gravity": -1.16
      },
      {
        "id": "hc8-s2-2",
        "kind": "repulsor",
        "x": 1902,
        "y": 583,
        "radius": 28,
        "gravity": -1.2
      },
      {
        "id": "hc8-s2-3",
        "kind": "blackhole",
        "x": 2047,
        "y": 508,
        "radius": 28,
        "gravity": 2.7
      },
      {
        "id": "hc8-s3-0",
        "kind": "repulsor",
        "x": 2877,
        "y": 366,
        "radius": 29,
        "gravity": -1.44
      },
      {
        "id": "hc8-s3-1",
        "kind": "blackhole",
        "x": 2695,
        "y": 612,
        "radius": 27,
        "gravity": 2.62
      },
      {
        "id": "hc8-s3-2",
        "kind": "repulsor",
        "x": 2751,
        "y": 312,
        "radius": 31,
        "gravity": -1.2
      },
      {
        "id": "hc8-s3-3",
        "kind": "standard",
        "x": 2813,
        "y": 554,
        "radius": 33,
        "gravity": 1.01
      }
    ],
    "stars": [
      {
        "id": "hcs8-1",
        "x": 486,
        "y": 541,
        "radius": 13
      },
      {
        "id": "hcs8-2",
        "x": 2227,
        "y": 191,
        "radius": 13
      },
      {
        "id": "hcs8-3",
        "x": 2854,
        "y": 671,
        "radius": 13
      }
    ]
  },
  {
    "id": 9,
    "name": "Nebula Pinch",
    "subtitle": "",
    "worldWidth": 3407,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 433
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 433
      },
      {
        "x": 922,
        "y": 184
      },
      {
        "x": 1693,
        "y": 515
      },
      {
        "x": 2457,
        "y": 324
      },
      {
        "x": 3217,
        "y": 425
      }
    ],
    "target": {
      "x": 3217,
      "y": 425,
      "radius": 27
    },
    "maxLaunchSpeed": 620,
    "planets": [
      {
        "id": "hc9-s0-0",
        "kind": "dense",
        "x": 532,
        "y": 321,
        "radius": 19,
        "gravity": 1.66
      },
      {
        "id": "hc9-s0-1",
        "kind": "standard",
        "x": 498,
        "y": 570,
        "radius": 36,
        "gravity": 1.31
      },
      {
        "id": "hc9-s0-2",
        "kind": "dense",
        "x": 617,
        "y": 227,
        "radius": 19,
        "gravity": 1.98
      },
      {
        "id": "hc9-s0-3",
        "kind": "blackhole",
        "x": 624,
        "y": 521,
        "radius": 28,
        "gravity": 2.58
      },
      {
        "id": "hc9-s1-0",
        "kind": "standard",
        "x": 1282,
        "y": 328,
        "radius": 31,
        "gravity": 1.11
      },
      {
        "id": "hc9-s1-1",
        "kind": "dense",
        "x": 1430,
        "y": 486,
        "radius": 20,
        "gravity": 1.95
      },
      {
        "id": "hc9-s1-2",
        "kind": "standard",
        "x": 1464,
        "y": 140,
        "radius": 34,
        "gravity": 1.07
      },
      {
        "id": "hc9-s1-3",
        "kind": "dense",
        "x": 1424,
        "y": 382,
        "radius": 19,
        "gravity": 1.76
      },
      {
        "id": "hc9-s1-4",
        "kind": "moon",
        "x": 1464,
        "y": 140,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc9-s1-2",
        "orbitRadius": 81,
        "orbitSpeed": -1.1,
        "initialAngle": 4.16
      },
      {
        "id": "hc9-s2-0",
        "kind": "standard",
        "x": 2049,
        "y": 426,
        "radius": 32,
        "gravity": 0.96
      },
      {
        "id": "hc9-s2-1",
        "kind": "blackhole",
        "x": 2204,
        "y": 496,
        "radius": 27,
        "gravity": 2.36
      },
      {
        "id": "hc9-s2-2",
        "kind": "standard",
        "x": 1970,
        "y": 173,
        "radius": 38,
        "gravity": 1.23
      },
      {
        "id": "hc9-s2-3",
        "kind": "moon",
        "x": 2049,
        "y": 426,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc9-s2-0",
        "orbitRadius": 92,
        "orbitSpeed": -1.08,
        "initialAngle": 5.26
      },
      {
        "id": "hc9-s3-0",
        "kind": "standard",
        "x": 2802,
        "y": 382,
        "radius": 36,
        "gravity": 1
      },
      {
        "id": "hc9-s3-1",
        "kind": "blackhole",
        "x": 3006,
        "y": 291,
        "radius": 27,
        "gravity": 2.44
      },
      {
        "id": "hc9-s3-2",
        "kind": "moon",
        "x": 2802,
        "y": 382,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc9-s3-0",
        "orbitRadius": 84,
        "orbitSpeed": 1.1600000000000001,
        "initialAngle": 5.5
      },
      {
        "id": "hc9-s3-3",
        "kind": "dense",
        "x": 2800,
        "y": 517,
        "radius": 19,
        "gravity": 1.69
      },
      {
        "id": "hc9-s3-4",
        "kind": "dense",
        "x": 2984,
        "y": 470,
        "radius": 19,
        "gravity": 1.69
      }
    ],
    "stars": [
      {
        "id": "hcs9-1",
        "x": 1221,
        "y": 555,
        "radius": 13
      },
      {
        "id": "hcs9-2",
        "x": 2082,
        "y": 271,
        "radius": 13
      },
      {
        "id": "hcs9-3",
        "x": 2944,
        "y": 553,
        "radius": 13
      }
    ]
  },
  {
    "id": 10,
    "name": "Quantum Fold",
    "subtitle": "",
    "worldWidth": 4308,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 480
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 480
      },
      {
        "x": 927,
        "y": 217
      },
      {
        "x": 1725,
        "y": 457
      },
      {
        "x": 2536,
        "y": 242
      },
      {
        "x": 3338,
        "y": 461
      },
      {
        "x": 4118,
        "y": 203
      }
    ],
    "target": {
      "x": 4118,
      "y": 203,
      "radius": 27
    },
    "maxLaunchSpeed": 625,
    "planets": [
      {
        "id": "hc10-s0-0",
        "kind": "dense",
        "x": 539,
        "y": 357,
        "radius": 19,
        "gravity": 2.03
      },
      {
        "id": "hc10-s0-1",
        "kind": "repulsor",
        "x": 739,
        "y": 461,
        "radius": 30,
        "gravity": -1.28
      },
      {
        "id": "hc10-s0-2",
        "kind": "blackhole",
        "x": 553,
        "y": 626,
        "radius": 28,
        "gravity": 2.59
      },
      {
        "id": "hc10-s0-3",
        "kind": "dense",
        "x": 573,
        "y": 238,
        "radius": 18,
        "gravity": 1.67
      },
      {
        "id": "hc10-s1-0",
        "kind": "repulsor",
        "x": 1322,
        "y": 329,
        "radius": 28,
        "gravity": -1.42
      },
      {
        "id": "hc10-s1-1",
        "kind": "standard",
        "x": 1479,
        "y": 610,
        "radius": 34,
        "gravity": 1.16
      },
      {
        "id": "hc10-s1-2",
        "kind": "blackhole",
        "x": 1535,
        "y": 259,
        "radius": 28,
        "gravity": 2.67
      },
      {
        "id": "hc10-s1-3",
        "kind": "repulsor",
        "x": 1300,
        "y": 585,
        "radius": 26,
        "gravity": -1.19
      },
      {
        "id": "hc10-s1-4",
        "kind": "blackhole",
        "x": 1185,
        "y": 541,
        "radius": 27,
        "gravity": 2.58
      },
      {
        "id": "hc10-s2-0",
        "kind": "dense",
        "x": 2058,
        "y": 356,
        "radius": 18,
        "gravity": 1.86
      },
      {
        "id": "hc10-s2-1",
        "kind": "standard",
        "x": 2089,
        "y": 200,
        "radius": 36,
        "gravity": 1.11
      },
      {
        "id": "hc10-s2-2",
        "kind": "repulsor",
        "x": 2277,
        "y": 362,
        "radius": 30,
        "gravity": -1.16
      },
      {
        "id": "hc10-s2-3",
        "kind": "moon",
        "x": 2089,
        "y": 200,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc10-s2-1",
        "orbitRadius": 91,
        "orbitSpeed": -1.1,
        "initialAngle": 1.27
      },
      {
        "id": "hc10-s3-0",
        "kind": "blackhole",
        "x": 2875,
        "y": 327,
        "radius": 26,
        "gravity": 2.41
      },
      {
        "id": "hc10-s3-1",
        "kind": "blackhole",
        "x": 2964,
        "y": 535,
        "radius": 28,
        "gravity": 2.56
      },
      {
        "id": "hc10-s3-2",
        "kind": "repulsor",
        "x": 3097,
        "y": 96,
        "radius": 27,
        "gravity": -1.37
      },
      {
        "id": "hc10-s3-3",
        "kind": "dense",
        "x": 2979,
        "y": 110,
        "radius": 18,
        "gravity": 2.02
      },
      {
        "id": "hc10-s3-4",
        "kind": "standard",
        "x": 2830,
        "y": 568,
        "radius": 34,
        "gravity": 1.01
      },
      {
        "id": "hc10-s4-0",
        "kind": "blackhole",
        "x": 3685,
        "y": 352,
        "radius": 27,
        "gravity": 2.59
      },
      {
        "id": "hc10-s4-1",
        "kind": "standard",
        "x": 3753,
        "y": 592,
        "radius": 32,
        "gravity": 1.05
      },
      {
        "id": "hc10-s4-2",
        "kind": "dense",
        "x": 3737,
        "y": 163,
        "radius": 20,
        "gravity": 1.71
      },
      {
        "id": "hc10-s4-3",
        "kind": "dense",
        "x": 3874,
        "y": 119,
        "radius": 18,
        "gravity": 1.76
      }
    ],
    "stars": [
      {
        "id": "hcs10-1",
        "x": 487,
        "y": 304,
        "radius": 13
      },
      {
        "id": "hcs10-2",
        "x": 2109,
        "y": 101,
        "radius": 13
      },
      {
        "id": "hcs10-3",
        "x": 3929,
        "y": 464,
        "radius": 13
      }
    ]
  },
  {
    "id": 11,
    "name": "Omega Crucible",
    "subtitle": "",
    "worldWidth": 4296,
    "worldHeight": 720,
    "spawn": {
      "x": 160,
      "y": 475
    },
    "freeFloating": false,
    "launchpads": [
      {
        "x": 160,
        "y": 475
      },
      {
        "x": 973,
        "y": 244
      },
      {
        "x": 1774,
        "y": 518
      },
      {
        "x": 2581,
        "y": 229
      },
      {
        "x": 3342,
        "y": 526
      },
      {
        "x": 4106,
        "y": 286
      }
    ],
    "target": {
      "x": 4106,
      "y": 286,
      "radius": 27
    },
    "maxLaunchSpeed": 630,
    "planets": [
      {
        "id": "hc11-s0-0",
        "kind": "standard",
        "x": 497,
        "y": 345,
        "radius": 31,
        "gravity": 1.15
      },
      {
        "id": "hc11-s0-1",
        "kind": "moon",
        "x": 497,
        "y": 345,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc11-s0-0",
        "orbitRadius": 90,
        "orbitSpeed": 1.1400000000000001,
        "initialAngle": 6.09
      },
      {
        "id": "hc11-s0-2",
        "kind": "dense",
        "x": 644,
        "y": 627,
        "radius": 19,
        "gravity": 1.96
      },
      {
        "id": "hc11-s0-3",
        "kind": "dense",
        "x": 634,
        "y": 446,
        "radius": 19,
        "gravity": 1.69
      },
      {
        "id": "hc11-s1-0",
        "kind": "repulsor",
        "x": 1320,
        "y": 381,
        "radius": 25,
        "gravity": -1.27
      },
      {
        "id": "hc11-s1-1",
        "kind": "repulsor",
        "x": 1326,
        "y": 541,
        "radius": 26,
        "gravity": -1.49
      },
      {
        "id": "hc11-s1-2",
        "kind": "dense",
        "x": 1556,
        "y": 629,
        "radius": 19,
        "gravity": 1.9
      },
      {
        "id": "hc11-s1-3",
        "kind": "standard",
        "x": 1468,
        "y": 209,
        "radius": 36,
        "gravity": 1.07
      },
      {
        "id": "hc11-s1-4",
        "kind": "moon",
        "x": 1468,
        "y": 209,
        "radius": 13,
        "gravity": 0.5,
        "parentId": "hc11-s1-3",
        "orbitRadius": 83,
        "orbitSpeed": -1.1,
        "initialAngle": 6.1
      },
      {
        "id": "hc11-s2-0",
        "kind": "blackhole",
        "x": 2160,
        "y": 372,
        "radius": 29,
        "gravity": 2.22
      },
      {
        "id": "hc11-s2-1",
        "kind": "repulsor",
        "x": 1966,
        "y": 155,
        "radius": 27,
        "gravity": -1.26
      },
      {
        "id": "hc11-s2-2",
        "kind": "blackhole",
        "x": 2299,
        "y": 285,
        "radius": 25,
        "gravity": 2.75
      },
      {
        "id": "hc11-s2-3",
        "kind": "repulsor",
        "x": 2000,
        "y": 341,
        "radius": 28,
        "gravity": -1.17
      },
      {
        "id": "hc11-s3-0",
        "kind": "repulsor",
        "x": 2960,
        "y": 376,
        "radius": 29,
        "gravity": -1.45
      },
      {
        "id": "hc11-s3-1",
        "kind": "dense",
        "x": 3088,
        "y": 159,
        "radius": 21,
        "gravity": 1.96
      },
      {
        "id": "hc11-s3-2",
        "kind": "blackhole",
        "x": 3109,
        "y": 427,
        "radius": 26,
        "gravity": 2.22
      },
      {
        "id": "hc11-s3-3",
        "kind": "repulsor",
        "x": 2790,
        "y": 550,
        "radius": 31,
        "gravity": -1.42
      },
      {
        "id": "hc11-s3-4",
        "kind": "dense",
        "x": 3076,
        "y": 314,
        "radius": 19,
        "gravity": 1.81
      },
      {
        "id": "hc11-s4-0",
        "kind": "dense",
        "x": 3697,
        "y": 396,
        "radius": 20,
        "gravity": 1.83
      },
      {
        "id": "hc11-s4-1",
        "kind": "blackhole",
        "x": 3821,
        "y": 560,
        "radius": 25,
        "gravity": 2.42
      },
      {
        "id": "hc11-s4-2",
        "kind": "dense",
        "x": 3655,
        "y": 206,
        "radius": 21,
        "gravity": 1.67
      },
      {
        "id": "hc11-s4-3",
        "kind": "repulsor",
        "x": 3788,
        "y": 294,
        "radius": 27,
        "gravity": -1.49
      }
    ],
    "stars": [
      {
        "id": "hcs11-1",
        "x": 531,
        "y": 204,
        "radius": 13
      },
      {
        "id": "hcs11-2",
        "x": 2145,
        "y": 577,
        "radius": 13
      },
      {
        "id": "hcs11-3",
        "x": 3816,
        "y": 147,
        "radius": 13
      }
    ]
  }
,
  {
    id: 12,
    name: 'Omega Mothership',
    subtitle: '',
    worldWidth: 5000,
    worldHeight: 720,
    spawn: { x: 170, y: 360 },
    freeFloating: false,
    maxLaunchSpeed: 640,
    launchpads: [
      { x: 170, y: 360 },
      { x: 895, y: 225 },
      { x: 1620, y: 500 },
      { x: 2345, y: 225 },
      { x: 3070, y: 495 },
      { x: 3795, y: 360 },
    ],
    boss: {
      x: 4660,
      y: 360,
      hullRadius: 58,
      shellLayers: 5,
      maxHp: 5,
      breachHalfAngle: 0.82,
      moveAmpX: 105,
      moveAmpY: 190,
      moveSpeedX: 1.45,
      moveSpeedY: 1.95,
      shockwaveInterval: 2.75,
      shockwaveSpeed: 470,
      shockwaveMaxRadius: 5200,
      shockwaveForce: 175,
      plasmaInterval: 1.6,
      plasmaSpeed: 550,
      plasmaRadius: 9,
    },
    planets: [
      { id: 'hc12-1', kind: 'dense', x: 515, y: 345, radius: 20, gravity: 1.65 },
      { id: 'hc12-2', kind: 'repulsor', x: 675, y: 470, radius: 27, gravity: -1.1 },
      { id: 'hc12-3', kind: 'standard', x: 605, y: 170, radius: 34, gravity: 0.95 },
      { id: 'hc12-4', kind: 'blackhole', x: 1265, y: 365, radius: 27, gravity: 2.2 },
      { id: 'hc12-5', kind: 'repulsor', x: 1175, y: 185, radius: 26, gravity: -1.05 },
      { id: 'hc12-6', kind: 'dense', x: 1410, y: 245, radius: 19, gravity: 1.55 },
      { id: 'hc12-7', kind: 'blackhole', x: 1980, y: 365, radius: 28, gravity: 2.4 },
      { id: 'hc12-8', kind: 'repulsor', x: 1880, y: 175, radius: 26, gravity: -1.05 },
      { id: 'hc12-9', kind: 'dense', x: 2150, y: 505, radius: 19, gravity: 1.55 },
      { id: 'hc12-10', kind: 'standard', x: 2705, y: 340, radius: 38, gravity: 1.15 },
      {
        id: 'hc12-11',
        kind: 'moon',
        x: 2705,
        y: 340,
        radius: 14,
        gravity: 0.45,
        parentId: 'hc12-10',
        orbitRadius: 84,
        orbitSpeed: 1.3,
        initialAngle: 0.7,
      },
      { id: 'hc12-12', kind: 'repulsor', x: 2885, y: 195, radius: 26, gravity: -1.1 },
      { id: 'hc12-13', kind: 'blackhole', x: 3440, y: 285, radius: 26, gravity: 2.1 },
      { id: 'hc12-14', kind: 'dense', x: 4215, y: 360, radius: 20, gravity: 1.6 },
    ],
    stars: [
      { id: 'hcs12-1', x: 472, y: 140, radius: 13 },
      { id: 'hcs12-2', x: 2059, y: 587, radius: 13 },
      { id: 'hcs12-3', x: 3379, y: 240, radius: 13 },
    ],
  },
];
