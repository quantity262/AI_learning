"""每节都可以单独运行。先猜结果，再动手改参数。"""

# 专题 01 · 点积与方向
from math import hypot


def cos(a, b):
    scale = hypot(*a) * hypot(*b)
    return sum(x*y for x, y in zip(a, b)) / scale if scale else None


print(cos([2, 1], [1, 3]))
assert cos([2, 1], [-1, 2]) == 0
assert cos([2, 1], [0, 0]) is None


# 专题 02 · 按列配对
def project(row, matrix):
    # zip(*matrix) 把行换成列
    return [sum(x*w for x, w in zip(row, col))
            for col in zip(*matrix)]


W = [[1, 0], [1, 1]]
print(project([1, 1], W))
assert project([2, 3], W) == [5, 3]


# 专题 03 · 用数值方法检查梯度
def loss(w):
    return (2*w - 6)**2


w, h = 1, 0.00001
approx = (loss(w + h) - loss(w - h)) / (2*h)
gradient = 4*(2*w - 6)
print(approx, gradient)
assert abs(gradient - approx) < 0.000001


# 专题 04 · 稳定的 Softmax
from math import exp, log


def softmax(scores):
    m = max(scores)
    weights = [exp(x - m) for x in scores]
    return [w / sum(weights) for w in weights]


p = softmax([2, 1, 0])
print(p, -log(p[1]))
assert p == softmax([1002, 1001, 1000])


# 专题 05 · 独立的投影矩阵
X = [[1, 0], [0, 1], [1, 1]]


def apply_matrix(w):
    return [[sum(a*b for a, b in zip(row, col))
             for col in zip(*w)] for row in X]


K = apply_matrix([[1, 0], [1, 1]])
V = apply_matrix([[2, 0], [0, 4]])
print(K, V)
assert K[2] == [2, 1]
assert V[0] == [2, 0]


# 专题 06 · 逐行归一化
from math import exp, sqrt


def weights(i, masked=True):
    q = [[1, 0], [0, 1], [1, 1]][i]
    keys = [[1, 0], [1, 1], [2, 1]]
    scores = [sum(a*b for a, b in zip(q, k))/sqrt(2) for k in keys]
    vals = [0 if masked and j > i else exp(s)
            for j, s in enumerate(scores)]
    return [x/sum(vals) for x in vals]


for i in range(3):
    print(weights(i))
    assert abs(sum(weights(i))-1) < 1e-9
assert weights(1)[2] == 0 < weights(1, False)[2]


# 专题 07 · 只修改值向量
from math import exp, sqrt


def aggregate(first):
    p = 1 / (1 + exp(1/sqrt(2)))
    # 第二行只有前两个位置可见
    return [p*first, (1-p)*4]


print(aggregate(2))
assert aggregate(2)[1] == aggregate(8)[1]
assert aggregate(2)[0] != aggregate(8)[0]


# 专题 08 · 从最后一行到词表
from math import exp, sqrt


def normalize(row):
    values = [exp(x - max(row)) for x in row]
    return [x/sum(values) for x in values]


p, q, r = normalize([x/sqrt(2) for x in (1, 2, 3)])
a, b = 1+2*(p+r), 1+4*(q+r)
probs = normalize([a, 0.6*b, 0.5*a+0.2*b])


def sample(u):
    total = 0
    for name, prob in zip(["基础", "原理", "应用"], probs):
        total += prob
        if u < total:
            return name


print(probs, sample(0.35))
assert sample(0) == "基础"
assert sample(probs[0]) == "原理"
