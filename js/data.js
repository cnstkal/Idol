// 게임 데이터: 후보, 스케줄, 곡, 내 행동
const STATS = { vo: '보컬', da: '댄스', st: '끼', vi: '비주얼' };

// look: 임시 도트 색 / s: 시작 능력치 / g: 성장 배율(숨은 잠재력)
const CANDIDATES = [
  { id: 'siheon', name: '문시헌', born: '06', tag: '리더, 메인보컬', s: { vo: 56, da: 48, st: 36, vi: 66 }, g: { vo: 1.15, da: 1.05, st: 1, vi: 1 }, mental: 72, look: { hair: '#2b2430', skin: '#ffe2d2' } },
  { id: 'jaeo', name: '김재오', born: '08', tag: '메인래퍼, 작곡', s: { vo: 40, da: 34, st: 38, vi: 54 }, g: { vo: 1.05, da: 1, st: 1.05, vi: 1 }, mental: 58, look: { hair: '#b4b0ba', skin: '#ffe2d2' } },
  { id: 'jaemin', name: '서재민', born: '09', tag: '리드보컬, 팬서비스', s: { vo: 44, da: 22, st: 50, vi: 50 }, g: { vo: 1.1, da: 1, st: 1.1, vi: 1 }, mental: 66, look: { hair: '#8f7f98', skin: '#ffe2d2' } },
  { id: 'yuchan', name: '김유찬', born: '09', tag: '서브댄서, 서브보컬', s: { vo: 26, da: 46, st: 40, vi: 42 }, g: { vo: 1, da: 1.1, st: 1.05, vi: 1 }, mental: 62, look: { hair: '#5a3028', skin: '#ffe2d2' } },
  { id: 'gyubin', name: '임규빈', born: '08', tag: '서브보컬, 평화 담당', s: { vo: 48, da: 20, st: 28, vi: 46 }, g: { vo: 1.15, da: 0.95, st: 1, vi: 1 }, mental: 74, look: { hair: '#7a5648', skin: '#ffe2d2' } },
  { id: 'hwayoung', name: '정화영', born: '09', tag: '올라운더, 예능 담당', s: { vo: 38, da: 38, st: 58, vi: 38 }, g: { vo: 1.05, da: 1.05, st: 1.1, vi: 1 }, mental: 74, look: { hair: '#e0593a', skin: '#ffe2d2' } },
  { id: 'junseo', name: '임준서', born: '10', tag: '막내, 메인래퍼', s: { vo: 28, da: 28, st: 48, vi: 46 }, g: { vo: 1.1, da: 1.1, st: 1.1, vi: 1.05 }, mental: 60, look: { hair: '#e0b57c', skin: '#ffe2d2' } },
  { id: 'hyeonjun', name: '차현준', born: '09', tag: '센터, 메인댄서', s: { vo: 20, da: 58, st: 14, vi: 88 }, g: { vo: 0.95, da: 1.15, st: 0.95, vi: 1 }, mental: 46, look: { hair: '#1c1826', skin: '#ffe2d2' } },
  { id: 'haeyul', name: '정해율', born: '08', tag: '연습생', s: { vo: 40, da: 36, st: 34, vi: 52 }, g: { vo: 1, da: 1, st: 1, vi: 1 }, mental: 60, look: { hair: '#54382c', skin: '#ffe2d2' } },
];

// 여자 팀 아홉 명. 순서대로 대본의 g1~g9다
const GIRLS = [
  { id: 'yuri', name: '신유리', born: '09', tag: '리더, 다른 회사 연습생 출신', intro: '아이돌이 너무 좋아서 아이돌이 되기로 했다. 새침해 보이는데 허당이다.', s: { vo: 48, da: 48, st: 40, vi: 72 }, g: { vo: 1.1, da: 1, st: 1.05, vi: 1 }, mental: 62, look: { hair: '#1f1a24', skin: '#ffe9dd', top: '#d9598c' } },
  { id: 'yugyeong', name: '고유경', born: '09', tag: '부잣집 딸', intro: '더 큰 회사도 갈 수 있었는데 굳이 여기로 왔다. 이유는 말 안 한다.', s: { vo: 50, da: 36, st: 34, vi: 60 }, g: { vo: 1.1, da: 1, st: 1.05, vi: 1 }, mental: 66, look: { hair: '#6b4632', skin: '#ffe6d6', top: '#d9598c' } },
  { id: 'haemin', name: '강해민', born: '09', tag: '바다에서 온 전직 키즈돌', intro: '열두 살에 데뷔해서 열세 살에 끝났다. 바다로 돌아갔다가 다시 올라왔다.', s: { vo: 42, da: 50, st: 52, vi: 46 }, g: { vo: 1.05, da: 1.1, st: 1.05, vi: 1 }, mental: 60, look: { hair: '#3a2c28', skin: '#eec3a4', top: '#d9598c' } },
  { id: 'iro', name: '곽이로', born: '10', tag: '연습량 1등', intro: '제일 잘하지는 않는다. 제일 많이 한다. 어릴 때부터 꿈이 하나였다.', s: { vo: 28, da: 30, st: 48, vi: 44 }, g: { vo: 1.05, da: 1.15, st: 1.05, vi: 1 }, mental: 72, look: { hair: '#c77b4a', skin: '#ffe0cc', top: '#d9598c' } },
  { id: 'seohan', name: '차서한', born: '10', tag: '피아노 전공', intro: '서울에서 피아노만 치다가 이사 간 동네에서 이로를 만났다.', s: { vo: 56, da: 22, st: 28, vi: 50 }, g: { vo: 1.1, da: 1, st: 1.05, vi: 1 }, mental: 54, look: { hair: '#26222e', skin: '#ffece2', top: '#d9598c' } },
  { id: 'jiyu', name: '범지유', born: '10', tag: '이로의 소꿉친구', intro: '사람을 좋아하고, 사람들도 지유를 좋아한다. 언니들이 특히.', s: { vo: 34, da: 52, st: 54, vi: 50 }, g: { vo: 1.05, da: 1.1, st: 1.05, vi: 1 }, mental: 76, look: { hair: '#4a3a34', skin: '#f6d8c0', top: '#d9598c' } },
  { id: 'bonnie', name: '보니', born: '11', tag: '산골에서 온 순박한 얼굴', intro: '본명은 김순영. 부모님은 훈장님 같은 분들이다. 친척이 이 얼굴로 아이돌 안 하면 죄라고 했다.', s: { vo: 40, da: 24, st: 26, vi: 76 }, g: { vo: 1.1, da: 1, st: 1.05, vi: 1 }, mental: 58, look: { hair: '#1c1a20', skin: '#ffe4d4', top: '#d9598c' } },
  { id: 'dain', name: '최다인', born: '11', tag: '낯가림, 무대 체질', intro: '눈도 못 마주치는데 음악이 나오면 다른 사람이 된다.', s: { vo: 40, da: 44, st: 50, vi: 52 }, g: { vo: 1.05, da: 1.1, st: 1.05, vi: 1 }, mental: 46, look: { hair: '#b07a52', skin: '#ffe9dd', top: '#d9598c' } },
  { id: 'chaeyeong', name: '백채영', born: '11', tag: '팬들의 친구', intro: '혼자만 다른 잡지에서 나온 사람 같다. 팬이랑 제일 빨리 친구가 된다.', s: { vo: 38, da: 42, st: 60, vi: 62 }, g: { vo: 1.05, da: 1.1, st: 1.05, vi: 1 }, mental: 64, look: { hair: '#c9c0d8', skin: '#fff0e6', top: '#d9598c' } },
];

// 선배 그룹은 모두 가상의 인물이다. 이름을 바꾸려면 여기만 고치면 된다
// 8인조. name: 챌린지를 처음 받아준 선배, jinha: 나와 친해지는 래퍼, taeyul: 시헌이가 좋아하는 선배
// seon: 리더, igang: 메인보컬, jidam: 메인댄서, ryuwon: 서브보컬·서브댄서, dojun: 서브보컬
const SENIOR = { group: '블랙마스트', name: '성하', jinha: '진하', taeyul: '태율', seon: '세온', igang: '이강', jidam: '지담', ryuwon: '류원', dojun: '도준' };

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

// 여자 팀이 생긴 뒤 여자 팀 쪽에서 할 일
const GIRL_ACTIONS = {
  talk: { t: '1:1 면담', d: '한 명을 골라 이야기를 듣는다. 신뢰와 멘탈이 오른다.' },
  snack: { t: '야식 쏘기', d: '20만원. 전원 컨디션·멘탈 회복, 팀워크 상승.' },
  sns: { t: '콘텐츠 올리기', d: '연습 일지를 찍어 올린다. 여자 팀 팬이 는다.' },
  collab: { t: '스튜디오 모아 회의', d: '애니 회사와 콘셉트를 맞춘다. 협업 신뢰가 오르고 여자 팀 활동 점수에 반영된다.' },
};
const SKIP = { t: '이번엔 맡기고 쉰다', d: '내 체력이 회복된다. 대신 그 팀의 신뢰가 조금 내려간다.' };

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

// 여자 팀 데뷔곡 후보와, 극장판 주제가의 편곡 후보
const GIRL_DEBUT = [
  { id: 'd1', t: '첫 번째 줄', c: 'fresh', q: 82, cost: 700, d: '관객이 한 명이어도 부를 수 있는 노래. 후렴에서 아홉 목소리가 차례로 들어온다.' },
  { id: 'd2', t: '간판', c: 'retro', q: 80, cost: 600, d: '깜빡이는 네온 같은 신스. 낡은 극장에 제일 잘 어울린다.' },
  { id: 'd3', t: '커튼콜부터', c: 'dream', q: 84, cost: 850, d: '끝에서 시작하는 노래. 노래를 못하면 바로 티가 난다.' },
];
const GIRL_MOVIE = [
  { id: 'e1', t: '먼저 인사할게 (밴드 편곡)', c: 'fresh', q: 90, cost: 900, d: '달리는 장면에 맞춘 편곡. 드럼이 심장 소리로 시작한다.' },
  { id: 'e2', t: '먼저 인사할게 (피아노 편곡)', c: 'dream', q: 92, cost: 800, d: '빈 객석에서 시작하는 편곡. 엔딩 크레딧에서 아무도 못 일어난다.' },
  { id: 'e3', t: '먼저 인사할게 (신스 편곡)', c: 'retro', q: 88, cost: 700, d: '별똥별이 떨어지는 소리를 신스로 만들었다. 두 번째 들을 때가 더 좋다.' },
];
// 여자 팀 세 번째 활동의 후보곡
const GIRL_NIGHTS = [
  { id: 'n1', t: '아홉 밤', c: 'dream', q: 93, cost: 1200, d: '숨비소리로 시작한다. 여덟 박자마다 부르는 사람이 바뀐다.' },
  { id: 'n2', t: '셋째 줄 우산', c: 'fresh', q: 90, cost: 900, d: '비 새는 극장에서 우산을 쓰고 듣는 노래. 이상하게 신난다.' },
  { id: 'n3', t: '파, 라, 높은 도', c: 'retro', q: 91, cost: 1000, d: '피아노에 빈 소리가 세 개 있다. 거기는 다 같이 부르면 된다.' },
];

const MVS = [
  { t: '사무실에서 직접 찍기', d: '내가 찍고 내가 자막 단다', cost: 100, v: 3 },
  { t: '신인 감독과 로케이션', d: '하루 촬영, 도시락 포함', cost: 500, v: 9 },
  { t: '세트 제작 풀 프로덕션', d: '대표님이 손을 떨며 결재한다', cost: 1300, v: 16 },
];

// 한 턴은 약 2주. 1턴 = 2026년 9월 전반, 32턴 = 2027년 12월 후반(1부 끝), 44턴 = 2028년 6월 후반(2부 끝), 56턴 = 2028년 12월 후반(3부 끝)
// 72턴 = 2029년 8월 후반(4부 끝), 92턴 = 2030년 6월 후반(5부 끝), 112턴 = 2031년 4월 후반(6부 끝), 128턴 = 2031년 12월 후반(7부 끝), 144턴 = 2032년 8월 후반(8부 끝)
const LAST_TURN = 144;
const RELEASE_TURNS = [14, 25, 36, 49, 62, 80, 102, 126];
const GIRL_RELEASE_TURNS = [91, 100, 142];
