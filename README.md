# 중소의 기적

양말 회사에 입사했는데, 한 달 만에 대표님이 아이돌을 키우겠다고 한다.
직원 세 명, 백 없음, 돈 없음. 빠순이인 내가 신인 남자 아이돌 여덟 명을 데뷔시키는 스토리형 육성 시뮬레이션.
지금은 1부(2026년 9월 ~ 2027년 12월), 2부(2028년 1월 ~ 6월), 3부(2028년 7월 ~ 12월)까지 있다.

`index.html`을 브라우저로 열면 바로 실행된다. 설치나 빌드는 없다. 진행은 턴마다 브라우저에 자동 저장된다.

## 그림 넣기

아래 이름으로 PNG를 넣으면 임시 그림 대신 자동으로 나온다. 코드는 고치지 않아도 된다.

**캐릭터** `assets/characters/` (투명 배경, 가슴 위, 전원 같은 크기. 예: 128×144)

| 파일 | 인물 | 설정 |
|---|---|---|
| `eungyeol.png` | 차은결 | 06년생, 군필. 리더, 메인댄서. 키 크고 잘생김, 시원시원함 |
| `taegeon.png` | 오태건 | 07년생, 길거리 캐스팅. 래퍼 |
| `ijun.png` | 서이준 | 07년생, 대형 연습생 출신. 탈주 뒤 합류 |
| `hajun.png` | 민하준 | 08년생, 버스킹 출신 메인보컬 |
| `yuchan.png` | 백유찬 | 08년생, 댄스부 부장 |
| `doha.png` | 남도하 | 09년생, 작곡. 늘 헤드폰 |
| `udam.png` | 고우담 | 09년생, 분위기 담당 |
| `sebin.png` | 임세빈 | 10년생, 막내 |
| `haeyul.png` | 정해율 | 08년생, 데뷔 전 탈주 |
| `boss.png` | 대표님 | 45세 남 |
| `chief.png` | 한지영 과장 | 35세 여 |
| `designer.png` | 디자이너 | 30대 초반 남, 결혼 예정 |
| `senior.png` | 챌린지 선배 | 가상의 인물 |
| `jinha.png` | 진하 | 블랙마스트 래퍼, 20대 후반. 무표정한데 웃김. 가상의 인물 |
| `ceo2.png` | 선배 팀 대표 | 40대 남, 우리 대표님 중학교 동창 |
| `fanmanager.png` | 첫 팬 매니저 | 경력직, 사고 치고 나감 |
| `manager.png` | 매니저 | 2부 끝에 합류 |
| `boyfriend.png` | 윤재 | 26~27세 밴드맨. 키 크고 마름 |
| `grandma.png` | 옆집 할머니 | |

표정은 선택이다. 이름 뒤에 `_happy` `_sad` `_angry` `_surprise`를 붙인다. 예: `eungyeol_happy.png`. 없으면 기본 그림이 나온다.

**배경** `assets/bg/` (화면을 꽉 채우고 아래쪽 가운데를 기준으로 잘린다)

| 파일 | 장소 | 파일 | 장소 |
|---|---|---|---|
| `office.png` | 사무실 | `basement.png` | 지하 연습실 |
| `practice_dark.png` | 불 꺼진 연습실(생일) | `dorm.png` | 낡은 빌라 숙소 |
| `waiting.png` | 대기실 | `hall.png` | 방송국·학교 복도 |
| `stage.png` | 무대 | `fansign.png` | 팬사인회장 |
| `festival.png` | 동네 축제 | `street.png` | 거리 |
| `home.png` | 내 방 | `car.png` | 이동 차량 |
| `concert.png` | 콘서트장(객석 불빛) | | |
| `studio.png` | 전 남자친구 작업실 | `restaurant.png` | 식당 |

## 이름과 대사 바꾸기

- 멤버와 챌린지 선배의 이름은 `js/data.js`에 있다. 대본에 직접 쓴 이름은 `js/story.js`에서도 찾아 바꾼다.
- 대본의 `{me:이가}`, `{me:은는}`은 이름 받침에 맞춰 자동으로 바뀐다.

## 파일

- `js/story.js` 1부 대본과 멤버 이야기, `js/story2.js` 2부, `js/story3.js` 3부 대본
- `js/data.js` 멤버, 곡, 스케줄 수치
- `js/engine.js` 성장·활동 계산
- `js/art.js` 그림 자리, `js/ui.js` 화면

## 테스트

- `node tests/sim.js` 밸런스 시뮬레이션
- `node tests/play.js [스크린샷 폴더] [이름]` 브라우저 자동 플레이 (Playwright 필요)

글꼴은 [Galmuri](https://github.com/quiple/galmuri) (SIL OFL 1.1).
