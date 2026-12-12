---
title: "Spring @Configuration과 빈의 동일성"
description: "같은 설정을 proxyBeanMethods 옵션만 바꿔 실행해 빈 정의와 실제 객체, 직접 호출과 컨테이너 조회를 구분한다."
date: "2026-10-28T16:00:00+09:00"
tags: [backend, spring]
---

블로그 검색과 관련 글 추천이 같은 색인을 사용하도록 `PostIndex`를 빈으로 등록했다. 아래처럼 두 곳에서 `index()`를 직접 호출해도 같은 객체를 받을까?

```java
class PostIndex {}
record Search(PostIndex index) {}
record RelatedPosts(PostIndex index) {}

@Configuration
class BlogConfig {
    @Bean PostIndex index() { return new PostIndex(); }
    @Bean Search search() { return new Search(index()); }
    @Bean RelatedPosts related() { return new RelatedPosts(index()); }
}
```

---

## 빈 개수와 객체 개수는 다르다

`@Configuration`을 그대로 둔 경우와 `@Configuration(proxyBeanMethods = false)`로 바꾼 경우에 각각 `==`로 객체 참조를 비교해 보자.

```java
try (var ctx = new AnnotationConfigApplicationContext(BlogConfig.class)) {
    var search = ctx.getBean(Search.class);
    var related = ctx.getBean(RelatedPosts.class);
    System.out.println(ctx.getBeanNamesForType(PostIndex.class).length);
    System.out.println(ctx.getBean(PostIndex.class) == search.index());
    System.out.println(search.index() == related.index());
}
```

| `proxyBeanMethods` | 등록된 색인 수 | 등록된 색인과 검색용 색인 | 검색용과 추천용 색인 |
| --- | --- | --- | --- |
| `true` (기본값) | 1 | 같음 | 같음 |
| `false` | 1 | 다름 | 다름 |

기본 설정에서는 스프링이 `index()` 호출을 가로채 관리 중인 싱글톤을 돌려준다. 프록시를 끄면 호출할 때마다 `new PostIndex()`가 실행된다. 검색과 추천이 직접 만든 두 객체는 빈으로 추가 등록되지 않는다.

---

## 같은 색인을 쓰려면

```java
@Bean Search search(PostIndex index) { return new Search(index); }
@Bean RelatedPosts related(PostIndex index) { return new RelatedPosts(index); }
```

메서드 호출 대신 인자로 받으면 컨테이너가 등록된 빈을 넘겨준다. 이제 어느 설정에서도 같은 색인을 쓴다.

[Spring 문서: @Configuration의 proxyBeanMethods](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/context/annotation/Configuration.html#proxyBeanMethods())
