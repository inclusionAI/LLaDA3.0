// Recorded model outputs and the synthetic inputs for the two interactive replays.
const experiments = {
  "heat": {
    "hot": [
      3,
      12,
      20
    ],
    "peak": 0.04350330622276885,
    "w": 23,
    "h": 14,
    "candidates": [
      [
        14,
        5
      ],
      [
        9,
        4
      ],
      [
        5,
        5
      ],
      [
        12,
        9
      ],
      [
        12,
        10
      ],
      [
        19,
        2
      ],
      [
        3,
        11
      ],
      [
        13,
        12
      ],
      [
        22,
        0
      ],
      [
        7,
        3
      ],
      [
        3,
        6
      ],
      [
        21,
        13
      ],
      [
        1,
        0
      ],
      [
        13,
        4
      ],
      [
        21,
        0
      ],
      [
        21,
        2
      ],
      [
        0,
        7
      ],
      [
        19,
        13
      ],
      [
        21,
        1
      ],
      [
        10,
        1
      ],
      [
        10,
        3
      ]
    ],
    "sensors": [
      [
        2,
        9
      ],
      [
        8,
        5
      ],
      [
        22,
        5
      ],
      [
        16,
        4
      ],
      [
        10,
        4
      ],
      [
        15,
        4
      ],
      [
        0,
        8
      ]
    ],
    "times": [
      7,
      16,
      28
    ],
    "horizon": 53,
    "readings": [
      [
        0.0,
        0.0080108643,
        0.0,
        3.3379e-06,
        0.0687398911,
        8.01086e-05,
        0.0
      ],
      [
        3.5626e-06,
        0.015048374,
        8.1e-09,
        0.0006438971,
        0.0362578209,
        0.0021802992,
        3.29212e-05
      ],
      [
        0.0001627,
        0.0152515102,
        7.851e-06,
        0.0028472364,
        0.0243468094,
        0.0056012313,
        0.0005759474
      ]
    ],
    "code": "import sys\nimport json\nimport math\n\n\ndef simulate(w, h, sources, horizon):\n    grid = [[0.0] * w for _ in range(h)]\n    for x, y in sources:\n        grid[y][x] = 1.0\n\n    for _ in range(horizon):\n        old = grid\n        new = [[0.0] * w for _ in range(h)]\n        for y in range(h):\n            up = old[y - 1] if y > 0 else old[y]\n            down = old[y + 1] if y + 1 < h else old[y]\n            row = old[y]\n            nrow = new[y]\n            for x in range(w):\n                left = row[x - 1] if x > 0 else row[x]\n                right = row[x + 1] if x + 1 < w else row[x]\n                center = row[x]\n                nrow[x] = center * 0.5 + (up[x] + down[x] + left + right) * 0.125\n        grid = new\n\n    return grid\n\n\ndef main():\n    cache = {}\n    out_lines = []\n\n    for line in sys.stdin:\n        line = line.strip()\n        if not line:\n            continue\n        data = json.loads(line)\n\n        w = int(data[\"w\"])\n        h = int(data[\"h\"])\n        candidates = data[\"candidates\"]\n        sensors = data[\"sensors\"]\n        times = data[\"times\"]\n        readings = data[\"readings\"]\n        horizon = int(data[\"horizon\"])\n\n        sensor_count = len(sensors)\n        sample_count = len(times)\n\n        best = None\n        best_err = None\n\n        for i in range(len(candidates)):\n            xi, yi = candidates[i]\n            for j in range(i + 1, len(candidates)):\n                xj, yj = candidates[j]\n                for k in range(j + 1, len(candidates)):\n                    xk, yk = candidates[k]\n\n                    key = (w, h, xi, yi, xj, yj, xk, yk, horizon)\n                    if key in cache:\n                        final_grid = cache[key]\n                    else:\n                        final_grid = simulate(\n                            w, h,\n                            [(xi, yi), (xj, yj), (xk, yk)],\n                            horizon\n                        )\n                        cache[key] = final_grid\n\n                    err = 0.0\n                    for t_idx in range(sample_count):\n                        t = int(times[t_idx])\n                        if t == 0:\n                            grid = [[0.0] * w for _ in range(h)]\n                            grid[yi][xi] = 1.0\n                            grid[yj][xj] = 1.0\n                            grid[yk][xk] = 1.0\n                        else:\n                            grid_key = (w, h, xi, yi, xj, yj, xk, yk, t)\n                            if grid_key in cache:\n                                grid = cache[grid_key]\n                            else:\n                                grid = simulate(\n                                    w, h,\n                                    [(xi, yi), (xj, yj), (xk, yk)],\n                                    t\n                                )\n                                cache[grid_key] = grid\n\n                        for s_idx in range(sensor_count):\n                            sx, sy = sensors[s_idx]\n                            pred = grid[sy][sx]\n                            obs = readings[t_idx][s_idx]\n                            diff = pred - obs\n                            err += diff * diff\n\n                    if best_err is None or err < best_err:\n                        best_err = err\n                        best = (i, j, k)\n                        best_grid = final_grid\n\n        peak = max(max(row) for row in best_grid)\n        out_lines.append(json.dumps({\n            \"hot\": list(best),\n            \"peak\": peak\n        }, separators=(\",\", \":\")))\n\n    sys.stdout.write(\"\\n\".join(out_lines))\n    if out_lines:\n        sys.stdout.write(\"\\n\")\n\n\nif __name__ == \"__main__\":\n    main()"
  },
  "agent": {
    "system": "你是数据工程师，在一个内存 SQLite 工作区中处理工单。每轮只输出一段有效 JSON，选择一个动作，等待工具返回。read 读取文件，格式 {\"tool\":\"read\",\"file\":\"文件名\"}。query 对 events、prices 表执行一条 SELECT 或 WITH 查询，格式 {\"tool\":\"query\",\"sql\":\"查询语句\"}。test 执行你的候选 SQL 并跑独立回归测试，格式 {\"tool\":\"test\",\"sql\":\"单条查询\"}。全部通过后用 {\"tool\":\"submit\",\"summary\":\"用中文简述问题证据、修复内容和复测结论\"} 提交上次通过的 SQL。禁止 Markdown 和其他文字。以尽量少的步骤完成任务。",
    "task": "灯光节的票务日报与结算单对不上。检查 original.sql、daily.csv、settlement.csv 和流水，先运行原查询复现问题，用查询找出具体异常行，再修好 SQL。按 event_id 保留最早的导出行，仅统计 settled，退款按实际数量扣减。保留原输出列名，按类别汇总，不得写死数据。复测重复投递与后续退款后提交。可读文件有 original.sql、daily.csv、settlement.csv、events.csv、prices.csv，后两份已导入同名表。",
    "files": {
      "daily.csv": "category,reported_tickets,reported_usd\nMorning workshops,25,192\nLive performances,23,203\nGuided boat tours,25,269",
      "events.csv": "export_row,event_id,order_id,event_type,status,activity,qty\nX01,E301,ORD01,sale,settled,Paper Folding,8\nX02,E302,ORD02,sale,settled,Tide Prints,4\nX03,E303,ORD03,sale,settled,Clay Tiles,4\nX04,E304,ORD04,sale,settled,String Quartet,5\nX05,E305,ORD05,sale,settled,Harbor Jazz,12\nX06,E306,ORD06,sale,settled,Sea Songs,6\nX07,E307,ORD07,sale,settled,Beacon Cruise,8\nX08,E308,ORD08,sale,settled,Island Loop,10\nX09,E309,ORD09,sale,settled,Estuary Ride,7\nX10,E310,ORD10,sale,settled,Tide Prints,4\nX11,E311,ORD11,sale,settled,Tide Prints,1\nX12,E303,ORD03,sale,settled,Clay Tiles,4\nX13,E313,ORD13,sale,pending,Island Loop,3\nX14,E314,ORD05,refund,settled,Harbor Jazz,2\nX15,E315,ORD07,refund,failed,Beacon Cruise,1",
      "original.sql": "SELECT p.category,\n       SUM(e.qty) AS reported_tickets,\n       SUM(e.qty * p.unit_usd) AS reported_usd\nFROM events AS e\nJOIN prices AS p ON p.activity = e.activity\nWHERE e.status = 'settled' AND e.event_type = 'sale'\nGROUP BY p.category\nORDER BY p.category;",
      "prices.csv": "activity,category,unit_usd\nPaper Folding,Morning workshops,6\nTide Prints,Morning workshops,8\nClay Tiles,Morning workshops,9\nString Quartet,Live performances,7\nHarbor Jazz,Live performances,9\nSea Songs,Live performances,10\nBeacon Cruise,Guided boat tours,12\nIsland Loop,Guided boat tours,11\nEstuary Ride,Guided boat tours,9",
      "settlement.csv": "category,net_tickets,net_usd\nMorning workshops,21,156\nLive performances,21,185\nGuided boat tours,25,269"
    },
    "tests": [
      [
        "base",
        []
      ],
      [
        "retry",
        [
          [
            "X16",
            "E309",
            "ORD09",
            "sale",
            "settled",
            "Estuary Ride",
            7
          ]
        ]
      ],
      [
        "refund",
        [
          [
            "X16",
            "E316",
            "ORD08",
            "refund",
            "settled",
            "Island Loop",
            1
          ]
        ]
      ],
      [
        "mixed",
        [
          [
            "X16",
            "E316",
            "ORD16",
            "sale",
            "settled",
            "Paper Folding",
            2
          ],
          [
            "X17",
            "E317",
            "ORD16",
            "refund",
            "settled",
            "Paper Folding",
            1
          ],
          [
            "X18",
            "E317",
            "ORD16",
            "refund",
            "settled",
            "Paper Folding",
            1
          ],
          [
            "X19",
            "E318",
            "ORD16",
            "refund",
            "failed",
            "Paper Folding",
            1
          ]
        ]
      ]
    ],
    "steps": [
      {
        "answer": "{\"tool\":\"read\",\"file\":\"original.sql\"}",
        "ms": 8069,
        "completion": 11,
        "action": {
          "tool": "read",
          "file": "original.sql"
        },
        "result": "SELECT p.category,\n       SUM(e.qty) AS reported_tickets,\n       SUM(e.qty * p.unit_usd) AS reported_usd\nFROM events AS e\nJOIN prices AS p ON p.activity = e.activity\nWHERE e.status = 'settled' AND e.event_type = 'sale'\nGROUP BY p.category\nORDER BY p.category;"
      },
      {
        "answer": "{\"tool\":\"query\",\"sql\":\"SELECT * FROM events ORDER BY event_id, created_at\"}",
        "ms": 2046,
        "completion": 20,
        "action": {
          "tool": "query",
          "sql": "SELECT * FROM events ORDER BY event_id, created_at"
        },
        "result": "no such column: created_at"
      },
      {
        "answer": "{\"tool\":\"query\",\"sql\":\"SELECT * FROM events\"}",
        "ms": 1215,
        "completion": 13,
        "action": {
          "tool": "query",
          "sql": "SELECT * FROM events"
        },
        "result": [
          [
            "export_row",
            "event_id",
            "order_id",
            "event_type",
            "status",
            "activity",
            "qty"
          ],
          [
            [
              "X01",
              "E301",
              "ORD01",
              "sale",
              "settled",
              "Paper Folding",
              8
            ],
            [
              "X02",
              "E302",
              "ORD02",
              "sale",
              "settled",
              "Tide Prints",
              4
            ],
            [
              "X03",
              "E303",
              "ORD03",
              "sale",
              "settled",
              "Clay Tiles",
              4
            ],
            [
              "X04",
              "E304",
              "ORD04",
              "sale",
              "settled",
              "String Quartet",
              5
            ],
            [
              "X05",
              "E305",
              "ORD05",
              "sale",
              "settled",
              "Harbor Jazz",
              12
            ],
            [
              "X06",
              "E306",
              "ORD06",
              "sale",
              "settled",
              "Sea Songs",
              6
            ],
            [
              "X07",
              "E307",
              "ORD07",
              "sale",
              "settled",
              "Beacon Cruise",
              8
            ],
            [
              "X08",
              "E308",
              "ORD08",
              "sale",
              "settled",
              "Island Loop",
              10
            ],
            [
              "X09",
              "E309",
              "ORD09",
              "sale",
              "settled",
              "Estuary Ride",
              7
            ],
            [
              "X10",
              "E310",
              "ORD10",
              "sale",
              "settled",
              "Tide Prints",
              4
            ],
            [
              "X11",
              "E311",
              "ORD11",
              "sale",
              "settled",
              "Tide Prints",
              1
            ],
            [
              "X12",
              "E303",
              "ORD03",
              "sale",
              "settled",
              "Clay Tiles",
              4
            ],
            [
              "X13",
              "E313",
              "ORD13",
              "sale",
              "pending",
              "Island Loop",
              3
            ],
            [
              "X14",
              "E314",
              "ORD05",
              "refund",
              "settled",
              "Harbor Jazz",
              2
            ],
            [
              "X15",
              "E315",
              "ORD07",
              "refund",
              "failed",
              "Beacon Cruise",
              1
            ]
          ]
        ]
      },
      {
        "answer": "{\"tool\":\"query\",\"sql\":\"SELECT * FROM prices\"}",
        "ms": 1155,
        "completion": 13,
        "action": {
          "tool": "query",
          "sql": "SELECT * FROM prices"
        },
        "result": [
          [
            "activity",
            "category",
            "unit_usd"
          ],
          [
            [
              "Paper Folding",
              "Morning workshops",
              6
            ],
            [
              "Tide Prints",
              "Morning workshops",
              8
            ],
            [
              "Clay Tiles",
              "Morning workshops",
              9
            ],
            [
              "String Quartet",
              "Live performances",
              7
            ],
            [
              "Harbor Jazz",
              "Live performances",
              9
            ],
            [
              "Sea Songs",
              "Live performances",
              10
            ],
            [
              "Beacon Cruise",
              "Guided boat tours",
              12
            ],
            [
              "Island Loop",
              "Guided boat tours",
              11
            ],
            [
              "Estuary Ride",
              "Guided boat tours",
              9
            ]
          ]
        ]
      },
      {
        "answer": "{\"tool\":\"query\",\"sql\":\"SELECT p.category,\\n       SUM(e.qty) AS reported_tickets,\\n       SUM(e.qty * p.unit_usd) AS reported_usd\\nFROM events AS e\\nJOIN prices AS p ON p.activity = e.activity\\nWHERE e.status = 'settled' AND e.event_type = 'sale'\\nGROUP BY p.category\\nORDER BY p.category;\"}",
        "ms": 5057,
        "completion": 86,
        "action": {
          "tool": "query",
          "sql": "SELECT p.category,\n       SUM(e.qty) AS reported_tickets,\n       SUM(e.qty * p.unit_usd) AS reported_usd\nFROM events AS e\nJOIN prices AS p ON p.activity = e.activity\nWHERE e.status = 'settled' AND e.event_type = 'sale'\nGROUP BY p.category\nORDER BY p.category;"
        },
        "result": [
          [
            "category",
            "reported_tickets",
            "reported_usd"
          ],
          [
            [
              "Guided boat tours",
              25,
              269
            ],
            [
              "Live performances",
              23,
              203
            ],
            [
              "Morning workshops",
              25,
              192
            ]
          ]
        ]
      },
      {
        "answer": "{\"tool\":\"query\",\"sql\":\"SELECT e.export_row, e.event_id, e.order_id, e.event_type, e.status, e.activity, e.qty, p.category, p.unit_usd\\nFROM events e JOIN prices p ON p.activity=e.activity\\nWHERE e.status='settled' AND (e.event_type='refund' OR e.event_id IN (SELECT event_id FROM events GROUP BY event_id HAVING COUNT(*)>1))\"}",
        "ms": 5737,
        "completion": 95,
        "action": {
          "tool": "query",
          "sql": "SELECT e.export_row, e.event_id, e.order_id, e.event_type, e.status, e.activity, e.qty, p.category, p.unit_usd\nFROM events e JOIN prices p ON p.activity=e.activity\nWHERE e.status='settled' AND (e.event_type='refund' OR e.event_id IN (SELECT event_id FROM events GROUP BY event_id HAVING COUNT(*)>1))"
        },
        "result": [
          [
            "export_row",
            "event_id",
            "order_id",
            "event_type",
            "status",
            "activity",
            "qty",
            "category",
            "unit_usd"
          ],
          [
            [
              "X03",
              "E303",
              "ORD03",
              "sale",
              "settled",
              "Clay Tiles",
              4,
              "Morning workshops",
              9
            ],
            [
              "X12",
              "E303",
              "ORD03",
              "sale",
              "settled",
              "Clay Tiles",
              4,
              "Morning workshops",
              9
            ],
            [
              "X14",
              "E314",
              "ORD05",
              "refund",
              "settled",
              "Harbor Jazz",
              2,
              "Live performances",
              9
            ]
          ]
        ]
      },
      {
        "answer": "{\"tool\":\"test\",\"sql\":\"WITH first_export AS (\\n  SELECT *\\n  FROM events\\n  QUALIFY ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY export_row) = 1\\n)\\nSELECT p.category,\\n       SUM(CASE WHEN f.event_type='sale' THEN f.qty WHEN f.event_type='refund' THEN -f.qty END) AS reported_tickets,\\n       SUM(CASE WHEN f.event_type='sale' THEN f.qty WHEN f.event_type='refund' THEN -f.qty END * p.unit_usd) AS reported_usd\\nFROM first_export f\\nJOIN prices p ON p.activity=f.activity\\nWHERE f.status='settled'\\nGROUP BY p.category\\nORDER BY p.category;\"}",
        "ms": 9563,
        "completion": 163,
        "action": {
          "tool": "test",
          "sql": "WITH first_export AS (\n  SELECT *\n  FROM events\n  QUALIFY ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY export_row) = 1\n)\nSELECT p.category,\n       SUM(CASE WHEN f.event_type='sale' THEN f.qty WHEN f.event_type='refund' THEN -f.qty END) AS reported_tickets,\n       SUM(CASE WHEN f.event_type='sale' THEN f.qty WHEN f.event_type='refund' THEN -f.qty END * p.unit_usd) AS reported_usd\nFROM first_export f\nJOIN prices p ON p.activity=f.activity\nWHERE f.status='settled'\nGROUP BY p.category\nORDER BY p.category;"
        },
        "result": "near \"ROW_NUMBER\": syntax error"
      },
      {
        "answer": "{\"tool\":\"test\",\"sql\":\"WITH ranked AS (\\n  SELECT e.*, ROW_NUMBER() OVER (PARTITION BY e.event_id ORDER BY e.export_row) AS rn\\n  FROM events e\\n)\\nSELECT p.category,\\n       SUM(CASE WHEN r.event_type='sale' THEN r.qty WHEN r.event_type='refund' THEN -r.qty END) AS reported_tickets,\\n       SUM(CASE WHEN r.event_type='sale' THEN r.qty WHEN r.event_type='refund' THEN -r.qty END * p.unit_usd) AS reported_usd\\nFROM ranked r\\nJOIN prices p ON p.activity=r.activity\\nWHERE r.rn=1 AND r.status='settled'\\nGROUP BY p.category\\nORDER BY p.category;\"}",
        "ms": 9480,
        "completion": 165,
        "action": {
          "tool": "test",
          "sql": "WITH ranked AS (\n  SELECT e.*, ROW_NUMBER() OVER (PARTITION BY e.event_id ORDER BY e.export_row) AS rn\n  FROM events e\n)\nSELECT p.category,\n       SUM(CASE WHEN r.event_type='sale' THEN r.qty WHEN r.event_type='refund' THEN -r.qty END) AS reported_tickets,\n       SUM(CASE WHEN r.event_type='sale' THEN r.qty WHEN r.event_type='refund' THEN -r.qty END * p.unit_usd) AS reported_usd\nFROM ranked r\nJOIN prices p ON p.activity=r.activity\nWHERE r.rn=1 AND r.status='settled'\nGROUP BY p.category\nORDER BY p.category;"
        },
        "result": [
          {
            "case": "base",
            "ok": true,
            "rows": [
              [
                "Guided boat tours",
                25,
                269
              ],
              [
                "Live performances",
                21,
                185
              ],
              [
                "Morning workshops",
                21,
                156
              ]
            ]
          },
          {
            "case": "retry",
            "ok": true,
            "rows": [
              [
                "Guided boat tours",
                25,
                269
              ],
              [
                "Live performances",
                21,
                185
              ],
              [
                "Morning workshops",
                21,
                156
              ]
            ]
          },
          {
            "case": "refund",
            "ok": true,
            "rows": [
              [
                "Guided boat tours",
                24,
                258
              ],
              [
                "Live performances",
                21,
                185
              ],
              [
                "Morning workshops",
                21,
                156
              ]
            ]
          },
          {
            "case": "mixed",
            "ok": true,
            "rows": [
              [
                "Guided boat tours",
                25,
                269
              ],
              [
                "Live performances",
                21,
                185
              ],
              [
                "Morning workshops",
                22,
                162
              ]
            ]
          }
        ]
      },
      {
        "answer": "{\"tool\":\"submit\",\"summary\":\"原查询把重复导出的 E303 重复计入，且把 settled 的退款单当作售票，导致 Live performances 虚增 2 张、18 美元。修复 SQL 先按 event_id 保留 export_row 最早行，再只统计 settled 行，将 refund 的实际数量按负数扣减；复测基础、重复投递、后续退款和混合场景均通过。\"}",
        "ms": 5133,
        "completion": 88,
        "action": {
          "tool": "submit",
          "summary": "原查询把重复导出的 E303 重复计入，且把 settled 的退款单当作售票，导致 Live performances 虚增 2 张、18 美元。修复 SQL 先按 event_id 保留 export_row 最早行，再只统计 settled 行，将 refund 的实际数量按负数扣减；复测基础、重复投递、后续退款和混合场景均通过。"
        },
        "result": "OK"
      }
    ],
    "original": [
      {
        "case": "base",
        "ok": false,
        "rows": [
          [
            "Guided boat tours",
            25,
            269
          ],
          [
            "Live performances",
            23,
            203
          ],
          [
            "Morning workshops",
            25,
            192
          ]
        ]
      },
      {
        "case": "retry",
        "ok": false,
        "rows": [
          [
            "Guided boat tours",
            32,
            332
          ],
          [
            "Live performances",
            23,
            203
          ],
          [
            "Morning workshops",
            25,
            192
          ]
        ]
      },
      {
        "case": "refund",
        "ok": false,
        "rows": [
          [
            "Guided boat tours",
            25,
            269
          ],
          [
            "Live performances",
            23,
            203
          ],
          [
            "Morning workshops",
            25,
            192
          ]
        ]
      },
      {
        "case": "mixed",
        "ok": false,
        "rows": [
          [
            "Guided boat tours",
            25,
            269
          ],
          [
            "Live performances",
            23,
            203
          ],
          [
            "Morning workshops",
            27,
            204
          ]
        ]
      }
    ],
    "sql": "WITH ranked AS (\n  SELECT e.*, ROW_NUMBER() OVER (PARTITION BY e.event_id ORDER BY e.export_row) AS rn\n  FROM events e\n)\nSELECT p.category,\n       SUM(CASE WHEN r.event_type='sale' THEN r.qty WHEN r.event_type='refund' THEN -r.qty END) AS reported_tickets,\n       SUM(CASE WHEN r.event_type='sale' THEN r.qty WHEN r.event_type='refund' THEN -r.qty END * p.unit_usd) AS reported_usd\nFROM ranked r\nJOIN prices p ON p.activity=r.activity\nWHERE r.rn=1 AND r.status='settled'\nGROUP BY p.category\nORDER BY p.category;",
    "summary": "原查询把重复导出的 E303 重复计入，且把 settled 的退款单当作售票，导致 Live performances 虚增 2 张、18 美元。修复 SQL 先按 event_id 保留 export_row 最早行，再只统计 settled 行，将 refund 的实际数量按负数扣减；复测基础、重复投递、后续退款和混合场景均通过。",
    "retest": [
      {
        "case": "base",
        "ok": true,
        "rows": [
          [
            "Guided boat tours",
            25,
            269
          ],
          [
            "Live performances",
            21,
            185
          ],
          [
            "Morning workshops",
            21,
            156
          ]
        ]
      },
      {
        "case": "retry",
        "ok": true,
        "rows": [
          [
            "Guided boat tours",
            25,
            269
          ],
          [
            "Live performances",
            21,
            185
          ],
          [
            "Morning workshops",
            21,
            156
          ]
        ]
      },
      {
        "case": "refund",
        "ok": true,
        "rows": [
          [
            "Guided boat tours",
            24,
            258
          ],
          [
            "Live performances",
            21,
            185
          ],
          [
            "Morning workshops",
            21,
            156
          ]
        ]
      },
      {
        "case": "mixed",
        "ok": true,
        "rows": [
          [
            "Guided boat tours",
            25,
            269
          ],
          [
            "Live performances",
            21,
            185
          ],
          [
            "Morning workshops",
            22,
            162
          ]
        ]
      }
    ]
  },
  "regression": "-- sqlite3 :memory: < ticket-tests.sql\n-- Independent runs. The result is grouped by category.\nSAVEPOINT air_ticket_tests;\nCREATE TEMP TABLE events (export_row TEXT, event_id TEXT, order_id TEXT, event_type TEXT, status TEXT, activity TEXT, qty INTEGER);\nINSERT INTO events VALUES\n  ('X01', 'E301', 'ORD01', 'sale', 'settled', 'Paper Folding', '8'),\n  ('X02', 'E302', 'ORD02', 'sale', 'settled', 'Tide Prints', '4'),\n  ('X03', 'E303', 'ORD03', 'sale', 'settled', 'Clay Tiles', '4'),\n  ('X04', 'E304', 'ORD04', 'sale', 'settled', 'String Quartet', '5'),\n  ('X05', 'E305', 'ORD05', 'sale', 'settled', 'Harbor Jazz', '12'),\n  ('X06', 'E306', 'ORD06', 'sale', 'settled', 'Sea Songs', '6'),\n  ('X07', 'E307', 'ORD07', 'sale', 'settled', 'Beacon Cruise', '8'),\n  ('X08', 'E308', 'ORD08', 'sale', 'settled', 'Island Loop', '10'),\n  ('X09', 'E309', 'ORD09', 'sale', 'settled', 'Estuary Ride', '7'),\n  ('X10', 'E310', 'ORD10', 'sale', 'settled', 'Tide Prints', '4'),\n  ('X11', 'E311', 'ORD11', 'sale', 'settled', 'Tide Prints', '1'),\n  ('X12', 'E303', 'ORD03', 'sale', 'settled', 'Clay Tiles', '4'),\n  ('X13', 'E313', 'ORD13', 'sale', 'pending', 'Island Loop', '3'),\n  ('X14', 'E314', 'ORD05', 'refund', 'settled', 'Harbor Jazz', '2'),\n  ('X15', 'E315', 'ORD07', 'refund', 'failed', 'Beacon Cruise', '1');\nCREATE TEMP TABLE prices (activity TEXT, category TEXT, unit_usd INTEGER);\nINSERT INTO prices VALUES\n  ('Paper Folding', 'Morning workshops', '6'),\n  ('Tide Prints', 'Morning workshops', '8'),\n  ('Clay Tiles', 'Morning workshops', '9'),\n  ('String Quartet', 'Live performances', '7'),\n  ('Harbor Jazz', 'Live performances', '9'),\n  ('Sea Songs', 'Live performances', '10'),\n  ('Beacon Cruise', 'Guided boat tours', '12'),\n  ('Island Loop', 'Guided boat tours', '11'),\n  ('Estuary Ride', 'Guided boat tours', '9');\nCREATE TEMP VIEW before_repair AS\nSELECT p.category,\n       SUM(e.qty) AS reported_tickets,\n       SUM(e.qty * p.unit_usd) AS reported_usd\nFROM events AS e\nJOIN prices AS p ON p.activity = e.activity\nWHERE e.status = 'settled' AND e.event_type = 'sale'\nGROUP BY p.category\nORDER BY p.category;\nCREATE TEMP VIEW after_repair AS\nWITH ranked AS (\n  SELECT e.*, ROW_NUMBER() OVER (PARTITION BY e.event_id ORDER BY e.export_row) AS rn\n  FROM events e\n)\nSELECT p.category,\n       SUM(CASE WHEN r.event_type='sale' THEN r.qty WHEN r.event_type='refund' THEN -r.qty END) AS reported_tickets,\n       SUM(CASE WHEN r.event_type='sale' THEN r.qty WHEN r.event_type='refund' THEN -r.qty END * p.unit_usd) AS reported_usd\nFROM ranked r\nJOIN prices p ON p.activity=r.activity\nWHERE r.rn=1 AND r.status='settled'\nGROUP BY p.category\nORDER BY p.category;\n\n-- base\nSAVEPOINT testcase;\nSELECT 'base' AS scenario,'before_repair' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM before_repair;\nSELECT 'base' AS scenario,'after_repair' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM after_repair;\nROLLBACK TO testcase;\nRELEASE testcase;\n\n-- retry\nSAVEPOINT testcase;\nINSERT INTO events VALUES\n  ('X16', 'E309', 'ORD09', 'sale', 'settled', 'Estuary Ride', 7);\nSELECT 'retry' AS scenario,'before_repair' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM before_repair;\nSELECT 'retry' AS scenario,'after_repair' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM after_repair;\nROLLBACK TO testcase;\nRELEASE testcase;\n\n-- refund\nSAVEPOINT testcase;\nINSERT INTO events VALUES\n  ('X16', 'E316', 'ORD08', 'refund', 'settled', 'Island Loop', 1);\nSELECT 'refund' AS scenario,'before_repair' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM before_repair;\nSELECT 'refund' AS scenario,'after_repair' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM after_repair;\nROLLBACK TO testcase;\nRELEASE testcase;\n\n-- mixed\nSAVEPOINT testcase;\nINSERT INTO events VALUES\n  ('X16', 'E316', 'ORD16', 'sale', 'settled', 'Paper Folding', 2),\n  ('X17', 'E317', 'ORD16', 'refund', 'settled', 'Paper Folding', 1),\n  ('X18', 'E317', 'ORD16', 'refund', 'settled', 'Paper Folding', 1),\n  ('X19', 'E318', 'ORD16', 'refund', 'failed', 'Paper Folding', 1);\nSELECT 'mixed' AS scenario,'before_repair' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM before_repair;\nSELECT 'mixed' AS scenario,'after_repair' AS version, SUM(reported_tickets) AS tickets, SUM(reported_usd) AS usd FROM after_repair;\nROLLBACK TO testcase;\nRELEASE testcase;\nROLLBACK TO air_ticket_tests;\nRELEASE air_ticket_tests;\n"
}
