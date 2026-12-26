"""对固定的已标注资料做检索和重排。facts 为人工核实的字段。"""
QUERY = {"摄影", "周六", "集合"}
DOCS = [
    ("R1", "摄影 周六 集合 说明 另行通知", {}),
    ("R2", "摄影 周六 09:00", {"时间": "09:00"}),
    ("R3", "摄影 周六 九点", {"时间": "09:00"}),
    ("R4", "摄影 集合 东楼", {"地点": "东楼"}),
    ("R5", "绘画 周六 集合 西楼", {"地点": "西楼"}),
]


def overlap(item):
    return len(QUERY & set(item[1].split()))


def select(depth=4, limit=2, mode=2):
    pool = sorted(DOCS, key=lambda d: (-overlap(d), d[0]))[:depth]
    chosen, evidence = [], {}
    for _ in range(min(limit, len(pool))):
        def priority(d):
            if mode == 0:
                return overlap(d)
            if "摄影" not in d[1].split():
                return -1
            fields = set(d[2])
            if mode == 2:
                fields -= evidence.keys()
            return len(fields)

        # max 在分数相同时保留原顺序中的第一条
        doc = max(pool, key=priority)
        if mode and priority(doc) <= 0:
            break
        pool.remove(doc)
        chosen.append(doc[0])
        if "摄影" in doc[1].split():
            for field, value in doc[2].items():
                evidence.setdefault(field, (value, doc[0]))
    return chosen, evidence


if __name__ == "__main__":
    for mode in range(3):
        print(select(mode=mode))
    assert select(mode=0)[0] == ["R1", "R2"]
    assert select(mode=1)[0] == ["R2", "R3"]
    assert select(mode=2)[0] == ["R2", "R4"]
    assert "地点" not in select(depth=3)[1]
    print("PASS rerank")
