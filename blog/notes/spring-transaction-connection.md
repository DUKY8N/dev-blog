---
title: "Spring 트랜잭션과 JDBC 커넥션 공유"
description: "본문과 수정 이력을 함께 저장하는 코드에서 JdbcTemplate이 트랜잭션에 참여하는 조건과 직접 빌린 커넥션의 차이를 확인한다."
date: "2026-11-04T20:13:00+09:00"
tags: [backend, spring, database, jdbc, transaction]
---

이력 저장에 실패하면 본문 수정도 취소해야 한다. 두 저장소에 커넥션을 넘기지 않았는데 어떻게 같은 JDBC 트랜잭션에 참여할까?

```java
@Transactional
public void edit(long id, String body) {
    posts.update(id, body);
    revisions.append(id, body);
}
```

호출 전에 진행 중인 트랜잭션은 없고, 두 저장소의 `JdbcTemplate`과 `JdbcTransactionManager`는 같은 `DataSource`를 쓴다고 하자.

---

## 커넥션을 찾는 기준은 스레드와 데이터 소스다

1. 다른 빈이 프록시를 통해 `edit()`를 호출하면 트랜잭션 매니저가 새 트랜잭션을 시작한다. 이때 현재 스레드에 데이터 소스를 키로 커넥션을 연결한다.
2. 두 저장소의 `JdbcTemplate`은 `DataSourceUtils.getConnection()`으로 같은 커넥션을 얻는다. 첫 SQL이 끝나도 트랜잭션에 묶인 연결은 풀로 돌아가지 않는다.
3. 메서드가 정상 반환하면 커밋한다. 이력 저장 중 `DuplicateKeyException`이 밖으로 전파되면 기본 규칙에 따라 두 작업을 롤백한다. 이후 연결을 반환한다.

`this.edit()`처럼 내부에서 직접 호출하면 [스프링 AOP 프록시](/blog/notes/spring-aop-proxy/)를 거치지 않아 `@Transactional`이 새 트랜잭션을 시작하지 않는다. 이력 저장을 다른 스레드에 맡겨도 기존 연결이 자동으로 전달되지 않는다.

## 본문만 롤백되지 않는다면

`posts.update()`에서 HikariCP의 `dataSource.getConnection()`을 직접 호출했는지 확인한다. 풀은 스프링이 연결해 둔 커넥션을 찾지 않는다. 새 연결에서 자동 커밋된 본문은 기존 트랜잭션을 롤백해도 남는다.

직접 JDBC를 쓸 때도 연결을 얻고 반환하는 일은 스프링에 맡길 수 있다.

```java
Connection con = DataSourceUtils.getConnection(dataSource);
try {
    // 본문 UPDATE 실행
} finally {
    DataSourceUtils.releaseConnection(con, dataSource);
}
```

HikariCP에서 `con.close()`는 보통 물리 연결을 끊지 않고 풀에 돌려준다. 반면 `releaseConnection()`은 현재 트랜잭션에 묶인 연결이라면 반환을 트랜잭션이 끝날 때까지 미룬다. 그래야 다음 저장소도 같은 연결을 쓸 수 있다.

---

검증할 때는 테스트 자체에 `@Transactional`을 붙이지 않는다. 기존 본문을 커밋해 두고 이력 저장에서 중복 키 오류를 일으킨 뒤, `edit()` 호출이 끝나고 다시 읽은 본문이 수정 전 값인지 확인한다.

[Spring 문서: 트랜잭션 자원 동기화](https://docs.spring.io/spring-framework/reference/data-access/transaction/tx-resource-synchronization.html)
