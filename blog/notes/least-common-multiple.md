---
title: "최대공약수로 최소공배수 구하기"
description: "최대공약수와의 관계식을 이용해 두 수와 여러 수의 최소공배수를 구한다."
date: "2026-08-08T10:00:00+09:00"
tags: [algorithm, math]
---

최소공배수(LCM, Least Common Multiple)는 두 양의 정수의 공통 배수 중 가장 작은 양의 정수다.

최대공약수(GCD)와 최소공배수는 다음 관계식으로 연결된다. 최대공약수는 [유클리드 호제법](/blog/notes/euclidean-algorithm/)으로 구할 수 있다.

---

$$
lcm(a, b) = \frac{|a \cdot b|}{gcd(a, b)}
$$

```python
from math import gcd

def lcm(a, b):
    return a * b // gcd(a, b)

assert lcm(12, 18) == 36
```

## 여러 수의 최소공배수

세 수 이상의 최소공배수도 두 수씩 순차적으로 구하면 된다.

$$
lcm(a_1, a_2, a_3, a_4) = lcm(lcm(lcm(a_1, a_2), a_3), a_4)
$$

```python
def lcm_n(numbers):
    result = numbers[0]

    for number in numbers[1:]:
        result = lcm(result, number)

    return result

assert lcm_n([4, 6, 8]) == 24
```

---

고정 크기 정수형을 쓰는 언어에서는 곱셈이 먼저 넘칠 수 있다. `a`를 최대공약수로 나눈 뒤 `b`를 곱하면 중간값을 줄일 수 있다.
