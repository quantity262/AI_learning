"""用标准库重算网页导出的单层 Transformer。运行 python replay_transformer.py 报告.json"""

import json
import sys
from math import cos, exp, isclose, log, sin, sqrt
from pathlib import Path


def dot(x, y):
    return sum(a * b for a, b in zip(x, y, strict=True))


def project(rows, weights):
    columns = list(zip(*weights, strict=True))
    return [[dot(row, column) for column in columns] for row in rows]


def residual(x, update):
    return [[a+b for a, b in zip(row, change, strict=True)]
            for row, change in zip(x, update, strict=True)]


def layer_norm(x):
    # 每个位置单独减均值，使用总体方差
    output = []
    for row in x:
        centered = [v-sum(row)/len(row) for v in row]
        std = sqrt(dot(centered, centered)/len(row) + 1e-5)
        output.append([v/std for v in centered])
    return output


def softmax(row):
    high = max(row)
    scores = [exp(x-high) for x in row]
    return [x/sum(scores) for x in scores]


def head(x, params, number):
    q, k, v = [project(x, params[name+str(number)]) for name in "QKV"]
    out = []
    for i, query in enumerate(q):
        # 直接截断未来的键和值，对应网页中把未来分数设成负无穷
        visible = [dot(query, key)/sqrt(len(query)) for key in k[:i+1]]
        out.append(project([softmax(visible)], v[:i+1])[0])
    return out


def forward(ids, w):
    positions = [[.35 * (cos if j % 2 else sin)(i/10000**(2*(j//2)/6))
                  for j in range(6)] for i in range(len(ids))]
    x = residual([w["E"][idx] for idx in ids], positions)
    norm = layer_norm(x)
    merged = [a+b for a, b in zip(head(norm, w, 1), head(norm, w, 2), strict=True)]
    r = residual(x, project(merged, w["O"]))
    hidden = project(layer_norm(r), w["up"])
    activated = [[max(0, v) for v in row] for row in hidden]
    y = residual(r, project(activated, w["down"]))
    logits = project(layer_norm(y), w["vocab"])[-1]
    return softmax(logits)


def check(report):
    if report["model"] != "single-block-v1":
        raise ValueError("请使用 Transformer 实验室导出的模型报告")
    words = report["vocabulary"]
    rows = report["results"]["rows"]
    if len(rows) != 9:
        raise ValueError("报告应含 9 条教学样本")
    summary = {"train": [], "test": []}
    for n, row in enumerate(rows):
        person, time = divmod(n, 3)
        ids, target = [person, 3+time, 6], 7+person
        group = "test" if person == time else "train"
        if (row["ids"], row["target"], row["held"]) != (ids, target, person == time):
            raise ValueError("输入或标注与教学样本不符")
        p = forward(ids, report["weights"])
        guess = max(range(len(p)), key=p.__getitem__)
        loss = -log(p[target])
        if (guess != row["predicted"] or not isclose(row["confidence"], p[target], abs_tol=1e-9)
                or not isclose(loss, row["loss"], abs_tol=1e-9)):
            raise ValueError(f"第 {n+1} 条样本与网页不一致")
        summary[group].append((int(guess == target), loss))
        print(" ".join(words[i] for i in ids), "→", words[guess],
              f"目标 {words[target]}，目标概率 {p[target]:.3%}，损失 {loss:.6f}")
    for group, results in summary.items():
        hits = sum(x[0] for x in results)
        loss = sum(x[1] for x in results)/len(results)
        metric = report["results"][group]
        if hits != metric["hits"] or not isclose(loss, metric["loss"], abs_tol=1e-9):
            raise ValueError("汇总结果不一致")
        print(group, f"答对 {hits}/{len(results)}，平均损失 {loss:.6f}")
    print("全部 9 条样本与网页一致。")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("用法：python -X utf8 replay_transformer.py 报告.json")
    check(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8-sig")))
