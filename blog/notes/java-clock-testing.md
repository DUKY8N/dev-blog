---
title: "Java Clock으로 시간 의존성 제어하기"
description: "Clock을 생성자로 전달해 예약 발행의 경계 시각을 테스트하고, DI와 스프링 컨테이너가 맡는 일을 구분한다."
date: "2026-10-28T09:00:00+09:00"
tags: [backend, java, spring, testing]
---

오전 9시로 예약한 글은 9시 정각부터 보여야 한다. 그런데 `Instant.now().isAfter(publishAt)`은 현재 시각과 발행 시각이 정확히 같을 때 `false`를 반환한다.

테스트에서 `publishAt`을 `Instant.now()`로 정해도 이 버그를 놓칠 수 있다. 메서드 안에서 다시 시간을 읽는 사이 1나노초라도 지나면 이미 발행 시각을 넘겼기 때문이다.

---

## 시계를 고정해 경계값 테스트하기

```java
record PublicationPolicy(Clock clock) {
    boolean visible(Instant publishAt) {
        return !Instant.now(clock).isBefore(publishAt);
    }
}

@Test
void visibleAtTheExactInstant() {
    Instant now = Instant.parse("2026-10-28T00:00:00Z"); // 한국 시각 오전 9시
    var policy = new PublicationPolicy(Clock.fixed(now, ZoneOffset.UTC));

    assertFalse(policy.visible(now.plusNanos(1)));
    assertTrue(policy.visible(now));
    assertTrue(policy.visible(now.minusNanos(1)));
}
```

`Clock.fixed()`는 몇 번 읽어도 같은 시각을 돌려준다. `isAfter()`로 바꾸면 이제 두 번째 검사가 정확히 실패한다.

## 스프링은 어디에 필요할까

테스트가 생성자로 시계를 넘긴 순간 의존성 주입(DI)은 끝났다. 운영에서는 스프링이 실제 시계를 골라 넣게 할 수 있다.

```java
@Bean Clock clock() { return Clock.systemUTC(); }

@Bean PublicationPolicy policy(Clock clock) {
    return new PublicationPolicy(clock);
}
```

---

목록 전체를 같은 시각 기준으로 판정해야 한다면 글마다 시계를 읽는 대신, 목록을 조회할 때 한 번 읽은 `now`를 `visible(publishAt, now)`에 넘기는 편이 더 정확하다.

[Java 문서: Clock](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/time/Clock.html)
