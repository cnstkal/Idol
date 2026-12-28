// 게임 데이터: 후보, 스케줄, 곡, 내 행동
const STATS = { vo: '보컬', da: '댄스', st: '끼', vi: '비주얼' };

// look: 임시 도트 색 / s: 시작 능력치 / g: 성장 배율(숨은 잠재력)
const CANDIDATES = [
  { id: 'vet', b: '서도윤', g_: '서하린', age: 22, tag: '7년 차 연습생', perk: '맏이: 팀워크가 더 빨리 오른다',
    intro: '대형 기획사 데뷔조에서 세 번 떨어졌다. 기본기는 완벽한데, 웃질 않는다.',
    s: { vo: 44, da: 50, st: 26, vi: 40 }, g: { vo: 1, da: 1, st: .9, vi: 1 }, mental: 48,
    look: { hair: '#2b2430', skin: '#ffe0cf' } },
  { id: 'face', b: '강태오', g_: '강유나', age: 19, tag: '길거리 캐스팅', perk: '센터상: 센터로 세우면 인지도 상승 1.5배',
    intro: '대표님이 편의점 앞에서 데려왔다. 얼굴이 곧 개연성. 노래는… 앞으로가 기대된다.',
    s: { vo: 12, da: 18, st: 30, vi: 74 }, g: { vo: 1.15, da: 1.1, st: 1, vi: 1 }, mental: 70,
    look: { hair: '#6d4632', skin: '#fff0e6' } },
  { id: 'voice', b: '문시우', g_: '문소이', age: 20, tag: '버스킹 보컬', perk: '음색: 곡 평가가 더 높게 나온다',
    intro: '지하철역 앞에서 노래하던 목소리. 카메라만 켜면 얼어붙는다.',
    s: { vo: 66, da: 16, st: 18, vi: 38 }, g: { vo: 1.2, da: .85, st: .9, vi: 1 }, mental: 52,
    look: { hair: '#8a8fa8', skin: '#ffe6d8' } },
  { id: 'dance', b: '백한결', g_: '백지아', age: 23, tag: '스트릿 댄서', perk: '안무 디렉팅: 멤버 전원 댄스 성장 +15%',
    intro: '배틀 우승만 여섯 번. 알바 세 개를 뛰면서도 연습은 안 빠진다.',
    s: { vo: 20, da: 70, st: 36, vi: 34 }, g: { vo: .85, da: 1.2, st: 1, vi: .95 }, mental: 64,
    look: { hair: '#1d2233', skin: '#eec3a4' } },
  { id: 'global', b: '레오', g_: '미아', age: 21, tag: 'LA에서 온 래퍼', perk: '글로벌: 팬 증가 +15%',
    intro: '한국어는 드라마로 배웠다. 사극으로 배웠다는 게 문제다.',
    s: { vo: 30, da: 34, st: 52, vi: 44 }, g: { vo: 1, da: 1, st: 1.1, vi: 1 }, mental: 66,
    look: { hair: '#f2c96b', skin: '#f7d2b5' } },
  { id: 'maker', b: '남준서', g_: '남다은', age: 18, tag: '방구석 작곡가', perk: '자작곡: 컴백 때 직접 쓴 곡이 후보로 나온다',
    intro: '헤드폰을 벗은 모습을 아무도 못 봤다. 지원서 자기소개란엔 음원 링크 하나.',
    s: { vo: 40, da: 20, st: 14, vi: 36 }, g: { vo: 1.1, da: .95, st: .95, vi: 1.05 }, mental: 56,
    look: { hair: '#3b2a4a', skin: '#ffe9dd' } },
  { id: 'fun', b: '오하람', g_: '오하람', age: 20, tag: '숏폼 크리에이터', perk: '예능 치트키: 예능 출연 효과 1.5배',
    intro: '구독자 3만 명. 오디션장에서 대표님 성대모사를 했고, 대표님이 제일 크게 웃었다.',
    s: { vo: 26, da: 30, st: 68, vi: 30 }, g: { vo: 1, da: 1, st: 1.15, vi: 1 }, mental: 74,
    look: { hair: '#d0643c', skin: '#ffdcc4' } },
  { id: 'actor', b: '정은호', g_: '정은채', age: 21, tag: '아역 배우 출신', perk: '아는 얼굴: 시작 인지도 +8',
    intro: '열 살 때 국민 조카였다. 다들 "어, 걔 아니야?"까지만 말하고 이름은 모른다.',
    s: { vo: 34, da: 26, st: 46, vi: 54 }, g: { vo: 1, da: 1, st: 1, vi: 1.05 }, mental: 50,
    look: { hair: '#54382c', skin: '#ffe4d4' } },
];

const PLANS = {
  vocal: { t: '보컬 레슨', s: '보컬', stat: 'vo', cond: -10, mental: -3, cost: 20 },
  dance: { t: '댄스 레슨', s: '댄스', stat: 'da', cond: -13, mental: -3, cost: 20 },
  charm: { t: '표정·입담 연습', s: '끼', stat: 'st', cond: -7, mental: -2, cost: 15 },
  visual: { t: '비주얼 관리', s: '비주얼', stat: 'vi', cond: -4, mental: -4, cost: 30 },
  live: { t: '라이브 방송', s: '라방', debut: 1, cond: -6, mental: -2, cost: 0 },
  show: { t: '예능 출연', s: '예능', debut: 1, cond: -11, mental: -4, cost: 0 },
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
  eye: { t: '떡잎 감별사', d: '데뷔 전부터 알아본 애들은 다 떴다. 오디션에서 잠재력이 보이고 성장 +10%.' },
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
  { id: 's8', t: '정산표', c: 'hiphop', q: 67, cost: 160, d: '중소의 한이 담긴 가사. 과장님이 울었다.' },
  { id: 's9', t: '공중전화', c: 'retro', q: 76, cost: 290, d: '엄마 세대와 딸 세대를 동시에 노린 시티팝.' },
  { id: 's10', t: '롤러장', c: 'retro', q: 61, cost: 110, d: '신나긴 한데 어디서 들어본 것 같다. 표절은 아니다. 확인했다.' },
];

const MVS = [
  { t: '사무실에서 직접 찍기', d: '내가 찍고 내가 자막 단다', cost: 100, v: 3 },
  { t: '신인 감독과 로케이션', d: '하루 촬영, 도시락 포함', cost: 500, v: 9 },
  { t: '세트 제작 풀 프로덕션', d: '대표님이 손을 떨며 결재한다', cost: 1300, v: 16 },
];

const LAST_WEEK = 40;
const RELEASE_WEEKS = [16, 26, 36];
