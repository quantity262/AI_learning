"""项目 03　比较双字检索与查询改写。所有条款均为演示数据。"""

from math import sqrt

DOCS = {
    "R1": "作业提交截止时间为周五",
    "R2": "答疑地点在东楼",
    "R3": "录播课后发布",
    "R4": "实验报告需要图表",
}
CASES = [
    ("作业提交", "R1"), ("答疑地点", "R2"), ("录像", "R3"),
    ("交稿", "R1"), ("图表", "R4"), ("午餐菜单", None),
]
ALIASES = {"录像": "录播", "交稿": "提交"}


def grams(text):
    return {text[i:i+2] for i in range(len(text)-1)}


def similarity(query, doc):
    """用二元词组集合的交集大小除以集合长度乘积的平方根。"""
    # BEGIN TODO
    a, b = grams(query), grams(doc)
    if not a or not b:
        return 0.0
    return len(a & b) / sqrt(len(a)*len(b))
    # END TODO


def retrieve(query, rewrite, k=2):
    """可选改写，剔除零分，按得分降序、编号升序，返回前 k 个编号。"""
    # BEGIN TODO
    if rewrite:
        query = ALIASES.get(query, query)
    pairs = [(similarity(query, doc), key) for key, doc in DOCS.items()]
    pairs.sort(key=lambda row: (-row[0], row[1]))
    return [key for score, key in pairs if score > 0][:k]
    # END TODO


def evaluate(rewrite):
    hits = total = rejected = 0
    for query, gold in CASES:
        found = retrieve(query, rewrite)
        if gold is None:
            rejected += int(not found)
        else:
            total += 1
            hits += int(gold in found)
    return hits/total, rejected


def main():
    assert similarity("", "课程") == 0
    assert similarity("图表", "图表") == 1
    assert abs(similarity("课程", "课程表") - 1/sqrt(2)) < 1e-9
    assert retrieve("录像", False) == []
    assert retrieve("录像", True) == ["R3"]
    assert retrieve("作业图表", False, 1) == ["R4"]
    assert evaluate(False) == (.6, 1)
    assert evaluate(True) == (1.0, 1)
    for mode in (False, True):
        hit, rejected = evaluate(mode)
        print(f"改写 {mode}，Hit@2 = {hit:.0%}，正确拒答 {rejected}/1")
    print("PASS retrieval")


if __name__ == "__main__":
    main()
