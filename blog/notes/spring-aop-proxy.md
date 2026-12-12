---
title: "Spring AOP 프록시와 내부 호출"
description: "같은 메서드를 외부에서 호출할 때와 내부에서 호출할 때 실행 시간 로그가 달라지는 이유를 스프링 AOP 프록시로 설명한다."
date: "2026-11-04T16:58:00+09:00"
tags: [backend, spring, aop]
---

`publish()`를 직접 호출하면 실행 시간이 찍히는데, `publishAll()`에서 호출하면 개별 글의 발행 시간이 로그에 남지 않는다. 같은 메서드인데 무엇이 다를까?

```java
@Service
public class PostService {
    public void publishAll(List<Long> ids) {
        for (Long id : ids) publish(id);
    }

    public void publish(Long id) {
        // 글 한 편 발행
    }
}
```

---

## 실행 시간은 어디서 잴까

스프링 AOP를 사용하면 발행 코드 밖에서 측정할 메서드와 측정 방식을 정할 수 있다. 아래는 AOP가 활성화된 환경에서 `PostService`의 공개 메서드를 감싸는 예제다.

```java
@Aspect
@Component
public class TimingAspect {
    @Around("execution(public * com.example.blog.PostService.*(..))")
    public Object measure(ProceedingJoinPoint call) throws Throwable {
        long start = System.nanoTime();
        try {
            return call.proceed();
        } finally {
            long elapsed = System.nanoTime() - start;
            System.out.println(call.getSignature().getName() + ": " + elapsed + " ns");
        }
    }
}
```

스프링은 다른 빈에 `PostService` 대신 호출을 가로채는 프록시를 주입한다. 프록시를 거치면 `measure()`가 실행되고, `proceed()`로 원래 호출을 이어 간다. `finally`에서 기록하므로 발행에 실패해도 걸린 시간은 남는다.

## 글 두 편을 발행하면 로그는 몇 줄일까

```text
외부 → 프록시 → publish(1)              // publish 로그 1줄
외부 → 프록시 → publishAll([1, 2])      // publishAll 로그 1줄
                  ├─ this.publish(1)
                  └─ this.publish(2)
```

`publishAll()` 안에서 호출한 `publish()`의 수신자는 프록시가 아니라 `this`다. 두 편의 발행 시간은 전체 시간에 포함되지만 각각의 측정은 시작되지 않는다. `this`를 생략해도 결과는 같다.

---

배치 전체 시간이 필요하면 지금 구조로 충분하다. 글마다 시간을 재야 한다면 한 편을 발행하는 `PostPublisher`를 별도 빈으로 분리하고 측정 대상도 그 빈으로 옮긴다. `publishAll()`이 주입받은 `publisher.publish(id)`를 부르면 매번 프록시를 거친다.

[Spring 문서: 프록시와 내부 호출](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html)
