---
title: "Spring 의존성 주입으로 보는 DIP와 OCP"
description: "블로그 검색을 파일에서 DB로 옮겨 보며 구현체 선택과 인터페이스 설계가 각각 어떤 변경을 만드는지 살펴본다."
date: "2026-10-28T06:00:00+09:00"
tags: [backend, spring]
---

블로그 검색을 Markdown 파일에서 DB로 옮기려고 한다. 이미 인터페이스를 쓰고 있으니 구현체만 바꾸면 될까?

```java
interface PostStore {
    List<Path> findFiles(String keyword);
}
```

DB에서 제목까지 조회해도 `Path`를 반환해야 한다. 호출하는 쪽에서 파일을 열어 제목을 읽기 때문이다. 생성자 주입으로 구현체를 바꿀 수 있게 해도 이 문제는 남는다.

---

## 검색 화면에 필요한 값부터 정하기

```java
record SearchHit(String title, String slug) {}

interface PostSearch {
    List<SearchHit> find(String keyword);
}
```

이제 파일 검색기는 헤더를 파싱하고 DB 검색기는 조회한 행을 `SearchHit`으로 바꾼다. 파일 시스템이 제공하는 `Path` 대신 검색 화면이 요구하는 값에 두 구현체가 맞춘다. 이게 의존성 역전 원칙(DIP)을 적용한 지점이다.

## 두 저장소를 잠시 같이 쓴다면

전환 기간에는 DB 검색을 기본으로 쓰되, 비교 도구에서만 파일 검색 결과도 확인하고 싶다.

```java
@Bean @Primary
PostSearch dbSearch(JdbcTemplate jdbc) {
    return new JdbcPostSearch(jdbc);
}

@Bean
PostSearch fileSearch() { return new MarkdownPostSearch(); }

@Bean
SearchComparison comparison(PostSearch current,
                            @Qualifier("fileSearch") PostSearch previous) {
    return new SearchComparison(current, previous);
}
```

`@Primary` 덕분에 화면은 DB 검색기를 받는다. 파일 검색기를 명시하는 곳은 비교 도구뿐이다.

---

저장소를 추가할 때도, 비교를 마치고 파일 검색기를 걷어낼 때도 설정만 바꾸면 된다. 검색 화면을 수정하지 않고 새 저장소를 지원한다는 점에서 개방-폐쇄 원칙(OCP)을 적용한 예다.

[Spring 문서: @Primary로 기본 빈 선택하기](https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired-primary.html)
