"""输入四个正确目标的概率分母，计算以比特为单位的平均损失。"""
from math import log2, prod, isclose


def evaluate(denominators=(2, 4, 8, 2)):
    probabilities = [1/d for d in denominators]
    losses = [0.0 if p == 1 else -log2(p) for p in probabilities]
    mean = sum(losses)/len(losses)
    return losses, prod(probabilities), mean, 2**mean


if __name__ == "__main__":
    losses, joint, mean, perplexity = evaluate()
    print("各项损失、续写概率、平均损失、困惑度")
    print(losses, joint, mean, perplexity)
    assert losses == [1, 2, 3, 1]
    assert joint == 1/128 and mean == 1.75
    assert isclose(perplexity, 128**0.25)
    assert evaluate((2, 4, 2, 2))[2] == 1.25
    print("PASS next_token")
