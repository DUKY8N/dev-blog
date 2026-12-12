---
title: "Spring 싱글톤 빈의 공유 상태 문제"
description: "두 요청이 싱글톤 빈의 필드를 덮어쓰는 순서를 따라가며 지역 변수와 공유 상태의 차이를 확인한다."
date: "2026-10-28T17:00:00+09:00"
tags: [backend, spring]
---

두 사용자가 같은 블로그에서 글을 검색한다. A가 ‘자바’를 검색하고 결과를 기다리는 사이, B가 ‘스프링’을 검색한다. 그런데 A의 화면에 자바 관련 글이 나열되고 그 위에는 ‘스프링 검색 결과’라고 표시된다.

어떻게 B의 검색어가 A의 화면에 나타났을까? 스프링은 기본적으로 `SearchService` 객체 하나를 두 요청이 함께 쓰도록 한다. 아래 코드에서는 검색어를 그 객체의 `keyword` 필드에 저장한다.

```java
@Service
class SearchService {
    private final PostIndex index;
    private String keyword;

    SearchService(PostIndex index) { this.index = index; }

    SearchResult search(String input) {
        keyword = input.trim();
        var posts = index.find(keyword);
        return new SearchResult(keyword, posts);
    }
}
```

---

## 같은 필드를 두 번 읽는 사이

이렇게 하나의 인스턴스를 공유하는 빈을 싱글톤 빈이라고 한다. `search()`는 글을 찾을 때와 응답을 만들 때 `keyword`를 한 번씩 읽는다. 그사이에 B의 요청이 들어오면 다음과 같은 일이 생길 수 있다.

| 순서 | 요청 A | 요청 B | `keyword` |
| --- | --- | --- | --- |
| 1 | `index.find("자바")` 호출 | | 자바 |
| 2 | 결과 대기 | 검색어 대입 | 스프링 |
| 3 | 응답 생성 | | 스프링 |

A가 이미 `find()`에 넘긴 문자열은 바뀌지 않는다. 반면 응답을 만들 때는 B가 덮어쓴 필드를 다시 읽는다.

## 검색어는 호출마다 따로 두기

필드를 지우고 지역 변수로 옮기면 된다.

```java
SearchResult search(String input) {
    String keyword = input.trim();
    var posts = index.find(keyword);
    return new SearchResult(keyword, posts);
}
```

`volatile`로 다른 스레드의 최신 값을 볼 수 있어도 그게 내 검색어라는 보장은 없다. 검색어를 담는 프로토타입 빈을 생성자로 주입해도 싱글톤이 만들어질 때 한 번만 받는다.

---

`index`처럼 여러 요청이 함께 써도 안전한 객체는 필드에 둬도 된다. 다만 `final`은 참조가 바뀌는 것만 막는다. 검색기 내부에 `lastKeyword` 같은 필드가 있다면 같은 문제가 다시 생긴다.

[Spring 문서: 빈 스코프](https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html)
