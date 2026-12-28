// 게임 데이터: 후보, 스케줄, 곡, 내 행동
const STATS = { vo: '보컬', da: '댄스', st: '끼', vi: '비주얼' };

// look: 임시 도트 색 / s: 시작 능력치 / g: 성장 배율(숨은 잠재력)
const CANDIDATES = [
  { id: 'eungyeol', name: '차은결', born: '06', tag: '리더, 메인댄서', s: { vo: 34, da: 58, st: 34, vi: 66 }, g: { vo: 1, da: 1.15, st: 1, vi: 1 }, mental: 72, look: { hair: '#2b2430', skin: '#f7d8c0' } },
  { id: 'taegeon', name: '오태건', born: '07', tag: '길거리 캐스팅, 래퍼', s: { vo: 12, da: 18, st: 34, vi: 60 }, g: { vo: 1.1, da: 1.05, st: 1.1, vi: 1 }, mental: 64, look: { hair: '#6d4632', skin: '#eec3a4' } },
  { id: 'hajun', name: '민하준', born: '08', tag: '버스킹 출신, 메인보컬', s: { vo: 58, da: 14, st: 16, vi: 38 }, g: { vo: 1.2, da: .85, st: .9, vi: 1 }, mental: 50, look: { hair: '#8a8fa8', skin: '#ffe6d8' } },
  { id: 'yuchan', name: '백유찬', born: '08', tag: '댄스부 부장', s: { vo: 20, da: 46, st: 30, vi: 34 }, g: { vo: .95, da: 1.1, st: 1, vi: 1 }, mental: 62, look: { hair: '#1d2233', skin: '#eec3a4' } },
  { id: 'doha', name: '남도하', born: '09', tag: '방구석 작곡가', s: { vo: 36, da: 14, st: 12, vi: 36 }, g: { vo: 1.1, da: .95, st: .95, vi: 1.05 }, mental: 54, look: { hair: '#3b2a4a', skin: '#ffe9dd' } },
  { id: 'udam', name: '고우담', born: '09', tag: '분위기 담당', s: { vo: 24, da: 26, st: 58, vi: 28 }, g: { vo: 1, da: 1, st: 1.15, vi: 1 }, mental: 74, look: { hair: '#d0643c', skin: '#ffdcc4' } },
  { id: 'sebin', name: '임세빈', born: '10', tag: '막내', s: { vo: 24, da: 28, st: 30, vi: 46 }, g: { vo: 1.1, da: 1.1, st: 1.1, vi: 1.05 }, mental: 52, look: { hair: '#a8583e', skin: '#fff0e6' } },
  { id: 'ijun', name: '서이준', born: '07', tag: '대형 연습생 출신', s: { vo: 46, da: 50, st: 24, vi: 48 }, g: { vo: 1, da: 1, st: .9, vi: 1 }, mental: 44, look: { hair: '#f2c96b', skin: '#ffe0cf' } },
  { id: 'haeyul', name: '정해율', born: '08', tag: '연습생', s: { vo: 40, da: 36, st: 34, vi: 52 }, g: { vo: 1, da: 1, st: 1, vi: 1 }, mental: 60, look: { hair: '#54382c', skin: '#ffe4d4' } },
];

// 선배 그룹은 모두 가상의 인물이다. 이름을 바꾸려면 여기만 고치면 된다
// name: 챌린지를 처음 받아준 선배, jinha: 나와 친해지는 래퍼, taeyul: 은결이가 좋아하는 선배
const SENIOR = { group: '블랙마스트', name: '성하', jinha: '진하', taeyul: '태율' };

const PLANS = {
  vocal: { t: '보컬 레슨', s: '보컬', stat: 'vo', cond: -10, mental: -3, cost: 12 },
  dance: { t: '댄스 레슨', s: '댄스', stat: 'da', cond: -13, mental: -3, cost: 12 },
  charm: { t: '표정·입담 연습', s: '끼', stat: 'st', cond: -7, mental: -2, cost: 12 },
  visual: { t: '비주얼 관리', s: '비주얼', stat: 'vi', cond: -4, mental: -4, cost: 18 },
  live: { t: '라이브 방송', s: '라방', debut: 1, cond: -6, mental: -2, cost: 0 },
  promo: { t: '발로 뛰는 홍보', s: '홍보', debut: 1, cond: -11, mental: -4, cost: 0 },
  gig: { t: '행사 뛰기', s: '행사', debut: 1, cond: -16, mental: -4, cost: 0 },
  rest: { t: '휴식', s: '휴식', cond: 32, mental: 12, cost: 0 },
};

const ACTIONS = {
  talk: { t: '1:1 면담', d: '한 명을 골라 이야기를 듣는다. 신뢰와 멘탈이 오르고, 신뢰가 쌓이면 속사정이 열린다.' },
  snack: { t: '야식 쏘기', d: '20만원. 전원 컨디션·멘탈 회복, 팀워크 상승.' },
  sns: { t: '콘텐츠 올리기', d: '연습 영상을 찍어 올린다. 팬과 인지도가 는다.' },
  monitor: { t: '여론 눈팅', d: '비밀 덕계로 유행을 읽는다. 지금 뜨는 콘셉트를 알아내고 다음 활동 점수가 오른다.' },
  boss: { t: '대표님 설득', d: '기획서를 들이민다. 대표님 신뢰가 오르고, 기분이 좋으면 투자금이 나온다.' },
  chief: { t: '과장님과 야근', d: '영수증 정리. 과장님 신뢰가 오르고 이번 주 고정비가 절반이 된다.' },
};

const PERKS = {
  master: { t: '홈마 출신', d: '대포 카메라와 보정 실력. 콘텐츠 올리기 효과 1.6배.' },
  army: { t: '총공 팀장 출신', d: '새벽 스트리밍의 지휘관. 활동 때 팬 증가 +20%.' },
  eye: { t: '떡잎 감별사', d: '데뷔 전부터 알아본 애들은 다 떴다. 멤버들의 성장 속도 +10%.' },
};

const CONCEPTS = {
  fresh: { t: '청량', w: { st: .4, da: .3, vo: .15, vi: .15 } },
  dark: { t: '다크', w: { da: .4, vi: .35, vo: .15, st: .1 } },
  dream: { t: '몽환', w: { vo: .45, vi: .3, da: .15, st: .1 } },
  hiphop: { t: '힙합', w: { da: .35, st: .4, vo: .15, vi: .1 } },
  retro: { t: '레트로', w: { vo: .4, st: .35, da: .15, vi: .1 } },
};

const SONGS = [
  { id: 's1', t: '첫차', c: 'fresh', q: 74, cost: 250, d: '새벽 버스 창문 같은 신스. 후렴이 한 번에 외워진다.' },
  { id: 's2', t: '물수제비', c: 'fresh', q: 62, cost: 120, d: '밝고 무난하다. 무난한 게 장점이자 단점.' },
  { id: 's3', t: 'BLACKOUT', c: 'dark', q: 80, cost: 380, d: '드롭에서 소름. 안무가 어려우면 티가 많이 난다.' },
  { id: 's4', t: '송곳니', c: 'dark', q: 66, cost: 170, d: '가사가 조금 과하다. 과한 걸 좋아하는 사람은 많다.' },
  { id: 's5', t: '해파리', c: 'dream', q: 78, cost: 320, d: '물속에서 듣는 것 같은 보컬 라인. 가창력이 필수.' },
  { id: 's6', t: '잠꼬대', c: 'dream', q: 64, cost: 140, d: '조용히 좋다. 조용히 묻힐 수도 있다.' },
  { id: 's7', t: '배째', c: 'hiphop', q: 73, cost: 240, d: '제목부터 챌린지각. 훅이 귀에서 안 나간다.' },
  { id: 's8', t: '정산표', c: 'hiphop', q: 67, cost: 160, d: '중소의 한이 담긴 가사. 한 과장님이 울었다.' },
  { id: 's9', t: '공중전화', c: 'retro', q: 76, cost: 290, d: '엄마 세대와 딸 세대를 동시에 노린 시티팝.' },
  { id: 's10', t: '롤러장', c: 'retro', q: 61, cost: 110, d: '신나긴 한데 어디서 들어본 것 같다. 표절은 아니다. 확인했다.' },
];

// 세 번째 활동의 후보곡. 전부 해외 작곡가 곡이다
const GLOBAL_SONGS = [
  { id: 'g1', t: 'Afterglow', c: 'dream', q: 90, cost: 900, d: '스톡홀름에서 온 데모. 후렴 직전 0.5초의 정적이 전부다.' },
  { id: 'g2', t: 'NO SIGNAL', c: 'dark', q: 92, cost: 1100, d: 'LA 작곡팀의 곡. 드롭에서 고개를 드는 순간이 벌써 보인다.' },
  { id: 'g3', t: 'Runaway Boys', c: 'fresh', q: 87, cost: 700, d: '런던에서 온 곡. 달리는 장면이면 뭐든 어울린다.' },
];

const MVS = [
  { t: '사무실에서 직접 찍기', d: '내가 찍고 내가 자막 단다', cost: 100, v: 3 },
  { t: '신인 감독과 로케이션', d: '하루 촬영, 도시락 포함', cost: 500, v: 9 },
  { t: '세트 제작 풀 프로덕션', d: '대표님이 손을 떨며 결재한다', cost: 1300, v: 16 },
];

// 한 턴은 약 2주. 1턴 = 2026년 9월 전반, 32턴 = 2027년 12월 후반(1부 끝), 44턴 = 2028년 6월 후반(2부 끝), 56턴 = 2028년 12월 후반(3부 끝)
const LAST_TURN = 56;
const RELEASE_TURNS = [14, 25, 36, 49];
