/* 배틀수학 캐릭터 도감 & 1·2학년 23개 단원 (3~6학년은 assets/bank.json) */
(function (global) {
  'use strict';

  // 11종 캐릭터
  var CHARS = {
    bear: {
      id: 'bear', name: '젤리 펀치 곰돌이', short: '곰돌이', emoji: '🐻', role: '근접 돌격', tag: '하 난이도 기본', tier: 1, cost: 10,
      desc: '동글동글 젤리 글러브로 코앞의 적을 콤콤!',
      hp: 115, atk: 16, atkInt: 0.85, range: 0.048, speed: 0.036, r: 0.030, kind: 'melee'
    },
    cat: {
      id: 'cat', name: '비눗방울 냥이', short: '냥이', emoji: '🐱', role: '원거리 사수', tag: '중 난이도 기본', tier: 2, cost: 20,
      desc: '비눗방울을 콩콩 쏘아 멀리서 공격해요.',
      hp: 60, atk: 10, atkInt: 0.78, range: 0.16, speed: 0.030, r: 0.028, kind: 'ranged', proj: 'bubble'
    },
    bunny: {
      id: 'bunny', name: '당근 팝 토끼', short: '토끼', emoji: '🐰', role: '범위 대포', tag: '상 난이도 기본', tier: 3, cost: 45,
      desc: '당근 대포로 팡! 여러 적을 한꺼번에 맞혀요.',
      hp: 110, atk: 26, atkInt: 1.55, range: 0.17, speed: 0.024, r: 0.033, kind: 'ranged', proj: 'carrot', splash: 0.055
    },
    kid: {
      id: 'kid', name: '뿅망치 꼬마', short: '뿅망치', emoji: '🔨', role: '개구쟁이 스턴 돌격', tag: '3연속 정답 보너스', tier: 2, cost: 50,
      desc: '뿅망치로 톡! 맞은 적은 잠깐 멍~해져요.',
      hp: 265, atk: 50, atkInt: 0.8, range: 0.052, speed: 0.038, r: 0.029, kind: 'melee', stun: 0.45
    },
    fairy: {
      id: 'fairy', name: '반짝 별요정', short: '별요정', emoji: '🌟', role: '치료 요정', tag: '상점 소환', tier: 2, cost: 60,
      desc: '별막대로 별을 쏘고, 가까운 우리 편을 치료해 줘요.',
      hp: 170, atk: 24, atkInt: 0.95, range: 0.15, speed: 0.027, r: 0.028, kind: 'ranged', proj: 'star', heal: 8, healR: 0.13
    },
    dino: {
      id: 'dino', name: '아기 공룡 뽀짝이', short: '뽀짝이', emoji: '🦖', role: '불꽃 돌격', tag: '상점 소환', tier: 2, cost: 25,
      desc: '불꽃을 뿜으며 여럿을 동시에 지져요.',
      hp: 200, atk: 25, atkInt: 1.0, range: 0.056, speed: 0.028, r: 0.032, kind: 'melee', splash: 0.04
    },
    squirrel: {
      id: 'squirrel', name: '도토리 닌자 다람쥐', short: '다람쥐', emoji: '🐿️', role: '빠른 원거리', tag: '상점 소환', tier: 1, cost: 15,
      desc: '도토리를 사사삭! 아주 빠르게 쏘아요.',
      hp: 55, atk: 8, atkInt: 0.55, range: 0.14, speed: 0.042, r: 0.026, kind: 'ranged', proj: 'acorn'
    },
    slime: {
      id: 'slime', name: '푸딩 탱커 슬라임', short: '슬라임', emoji: '🍮', role: '튼튼한 방패 탱커', tag: '상점 소환', tier: 2, cost: 30,
      desc: '앞에 서서 공격을 척척 막아 내는 방패예요.',
      hp: 420, atk: 12, atkInt: 1.2, range: 0.052, speed: 0.022, r: 0.034, kind: 'melee', armor: 0.35
    },
    robot: {
      id: 'robot', name: '우유통 미니 로봇', short: '로봇', emoji: '🤖', role: '하트 방패 탱커', tag: '상점 소환', tier: 2, cost: 35,
      desc: '우유를 나눠 주며 주변 아군을 회복시켜요.',
      hp: 410, atk: 19, atkInt: 1.15, range: 0.052, speed: 0.022, r: 0.031, kind: 'melee', heal: 11
    },
    penguin: {
      id: 'penguin', name: '눈덩이 펭귄', short: '펭귄', emoji: '🐧', role: '둔화 원거리', tag: '상점 소환', tier: 2, cost: 40,
      desc: '눈덩이를 굴려 맞힌 적을 느릿느릿하게 만들어요.',
      hp: 115, atk: 16, atkInt: 0.9, range: 0.155, speed: 0.027, r: 0.028, kind: 'ranged', proj: 'snow', slow: 0.5
    },
    chick: {
      id: 'chick', name: '황금 망토 병아리', short: '황금병아리', emoji: '👑', role: '5연속 정답 보너스 정예', tag: '5연속 정답 보너스', tier: 3, cost: 80,
      desc: '황금 망토를 펄럭이며 가뿐하게 달려요!',
      hp: 335, atk: 55, atkInt: 0.72, range: 0.055, speed: 0.044, r: 0.032, kind: 'melee', elite: true
    }
  };
  var CHAR_ORDER = ['bear', 'cat', 'slime', 'bunny', 'kid', 'dino', 'squirrel', 'robot', 'penguin', 'fairy', 'chick'];
  // 스킬: 상대 캐릭터를 직접 혼내 주는 마법. cost=별, cd=다시 쓰기까지(초), r=범위(길 전체=1), dmg=피해, stun=멈춤(초)
  var SKILLS = {
    bolt: { id: 'bolt', name: '번개', cost: 30, cd: 25, n: 3, dmg: 135, stun: .8, desc: '가장 튼튼한 적 3명에게 찌릿!' },
    ice: { id: 'ice', name: '얼음', cost: 30, cd: 35, r: .2, dmg: 75, stun: 4, frail: 2, desc: '모인 적을 4초 동안 꽁꽁! 얼면 더 아파요' },
    meteor: { id: 'meteor', name: '메테오', cost: 60, cd: 50, r: .08, dmg: 140, delay: .9, desc: '가장 많이 모인 곳에 쾅!' }
  };
  var SKILL_ORDER = ['bolt', 'ice', 'meteor'];
  var SHOP_ORDER = ['bear', 'squirrel', 'cat', 'dino', 'slime', 'robot', 'penguin', 'bunny', 'kid', 'fairy', 'chick'];

  // v3.0 냥코식 '별 모아 출격' — 난이도별 별(⭐) 보상 & 연속 정답 배율
  // 하 +15 / 중 +35 / 상 +60 · 3연속부터 ×1.25 · 5연속부터 ×1.5
  var DIFF = {
    low: { key: 'low', label: '하', stars: 1, coin: 15, char: 'bear', n: 1, exp: 8, sec1: 30, sec2: 45 },
    mid: { key: 'mid', label: '중', stars: 2, coin: 35, char: 'cat', n: 2, exp: 30, sec1: 45, sec2: 60 },
    high: { key: 'high', label: '상', stars: 3, coin: 60, char: 'bunny', n: 1, exp: 75, sec1: 60, sec2: 90 }
  };
  // 하위 호환용 별칭 (기존 코드의 coins 참조)
  DIFF.low.coins = DIFF.low.coin; DIFF.mid.coins = DIFF.mid.coin; DIFF.high.coins = DIFF.high.coin;
  var DIFF_CAP = { low: ['low'], mid: ['low', 'mid'], high: ['low', 'mid', 'high'] };
  // 연속 정답(streak: 이번 정답 포함 연속 횟수)에 따른 별 충전량
  function starGain(diff, streak) {
    var base = (DIFF[diff] || DIFF.low).coin;
    var st = Math.max(1, streak || 1);
    var mult = st >= 5 ? 1.5 : st >= 3 ? 1.25 : 1;
    return Math.round(base * mult);
  }
  function starMult(streak) { var st = Math.max(1, streak || 1); return st >= 5 ? 1.5 : st >= 3 ? 1.25 : 1; }

  // v3.0 출격 쿨타임(초) — 비싼 캐릭터일수록 조금 더 김
  function summonCooldown(id) { var c = CHARS[id] || CHARS.bear; return Math.round((1.6 + c.cost / 24) * 10) / 10; }

  // v3.0 우리반 협동전 — 5단계 스테이지 (AI 적군·적 성 공략)
  var COOP_STAGES = [
    { id: 1, name: '풀숲 초원', emoji: '🌿', enemy: '들풀 곰돌이 군단', bossName: '대왕 다람쥐', enemyHp: 1500, classHp: 3000, waveInterval: 9000, bossWave: -1,
      waves: [{ t: 'bear', n: 1 }, { t: 'bear', n: 2 }, { t: 'squirrel', n: 1 }],
      desc: '1단계 · 산들바람 초원에서 첫 출격! 곰돌이 AI 웨이브를 막고 적 성을 무너뜨려요.', tip: '추천: 하·중 난이도로 별을 꾸준히 모아요', boss: { t: 'b1', n: 1 } },
    { id: 2, name: '돌다리 요새', emoji: '🪨', enemy: '돌다리 수비대', bossName: '바위 슬라임', enemyHp: 2400, classHp: 3200, waveInterval: 8000, bossWave: -1,
      waves: [{ t: 'bear', n: 2 }, { t: 'cat', n: 1 }, { t: 'slime', n: 1 }],
      desc: '2단계 · 단단한 탱커 슬라임이 나와요. 원거리 냥이·다람쥐를 섞어 공략!', tip: '추천: 슬라임 탱커 뒤에 원거리 딜러', boss: { t: 'b2', n: 1 } },
    { id: 3, name: '수정 동굴', emoji: '💎', enemy: '수정 박쥐 군단', bossName: '얼음 펭귄 대왕', enemyHp: 3400, classHp: 3500, waveInterval: 7200, bossWave: -1,
      waves: [{ t: 'squirrel', n: 2 }, { t: 'penguin', n: 1 }, { t: 'dino', n: 1 }],
      desc: '3단계 · 빠른 다람쥐와 둔화 펭귄이 몰려와요. 뿅망치·불꽃으로 맞서요.', tip: '추천: 빠른 웨이브엔 뿅망치 꼬마 스턴', boss: { t: 'b3', n: 1 } },
    { id: 4, name: '화산 협곡', emoji: '🌋', enemy: '화산 불꽃 군단', bossName: '불꽃 공룡 대왕', enemyHp: 4400, classHp: 3800, waveInterval: 6500, bossWave: -1,
      waves: [{ t: 'dino', n: 2 }, { t: 'bunny', n: 1 }, { t: 'slime', n: 2 }],
      desc: '4단계 · 불꽃 공룡과 당근 대포가 쏟아져요. 탱커+힐러 로봇으로 버텨요!', tip: '추천: 로봇 힐러로 탱커를 회복', boss: { t: 'b4', n: 1 } },
    { id: 5, name: '마왕의 성', emoji: '👹', enemy: '마왕군', bossName: '마왕 곰', enemyHp: 5400, classHp: 4000, waveInterval: 7500, bossWave: 2,
      waves: [{ t: 'cat', n: 2 }, { t: 'slime', n: 2 }, { t: 'dino', n: 1 }], boss: { t: 'boss', n: 1, hp: 1300, atk: 46 },
      desc: '5단계 · 거대 AI 보스 «마왕 곰»이 범위 공격과 넉백으로 밀어내요. 20명이 뭉쳐 공략!', tip: '추천: 원거리+힐러 조합, 보스 땐 탱커 소환' }
  ];
  var COOP_MAP = {}; COOP_STAGES.forEach(function (s) { COOP_MAP[s.id] = s; });
  function coopStage(id) { return COOP_MAP[id] || COOP_STAGES[0]; }
  // 거대 AI 보스 유닛. base = 크게 키워 쓸 캐릭터, big = 큰 공격 이름, sw = [때리는 간격, 한 번에 아픈 정도] (보스전)
  function bossOf(o) { return Object.assign({ tier: 4, cost: 0, role: '중간보스', range: 0.085, speed: 0.016, r: 0.05, kind: 'melee', splash: 0.06, knock: 0.05, knockT: 0.35, armor: 0.1, boss: true, elite: true, worldK: 2.3, sw: [1, 1] }, o); }
  var BOSS = {
    boss: bossOf({ id: 'boss', base: 'bear', name: '마왕 곰', short: '마왕', emoji: '👹', role: '최종보스', big: '쿵! 내려치기',
      desc: '범위 공격과 넉백으로 아군을 밀어내는 거대 보스!', hp: 1300, atk: 46, atkInt: 1.55, range: 0.075, speed: 0.015, splash: 0.075, knock: 0.075, armor: 0.15, worldK: 2.6 }),
    b1: bossOf({ id: 'b1', base: 'squirrel', name: '대왕 다람쥐', short: '다람쥐', emoji: '🐿️', big: '도토리 소나기', desc: '들풀 곰돌이 군단의 대장. 도토리를 소나기처럼 쏟아부어요.', hp: 600, atk: 20, atkInt: 1.1, sw: [.7, .7] }),
    b2: bossOf({ id: 'b2', base: 'slime', name: '바위 슬라임', short: '슬라임', emoji: '🪨', big: '통통 덮치기', desc: '돌다리 수비대의 대장. 돌처럼 단단하고, 높이 뛰어올라 덮쳐요.', hp: 800, atk: 32, atkInt: 1.9, armor: 0.2, sw: [1.35, 1.35] }),
    b3: bossOf({ id: 'b3', base: 'penguin', name: '얼음 펭귄 대왕', short: '펭귄', emoji: '🐧', big: '눈보라', desc: '수정 박쥐 군단의 대장. 차가운 눈보라를 일으켜요.', hp: 850, atk: 30, atkInt: 1.5 }),
    b4: bossOf({ id: 'b4', base: 'dino', name: '불꽃 공룡 대왕', short: '공룡', emoji: '🌋', big: '불 뿜기', desc: '화산 불꽃 군단의 대장. 뜨거운 불을 길게 뿜어요.', hp: 1000, atk: 38, atkInt: 1.55, sw: [1.15, 1.15] })
  }, MIDS = ['b1', 'b2', 'b3', 'b4'];
  /* 받침에 맞는 조사: josa('마왕 곰', '이', '가') → '마왕 곰이' */
  function josa(w, a, b) { var c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b); }

  // 2022 개정 초1·초2 수학 23개 단원
  var UNITS = [
    { id: 'g1_1_01', grade: 1, sem: 1, no: 1, name: '9까지의 수', icon: '🔢' },
    { id: 'g1_1_02', grade: 1, sem: 1, no: 2, name: '여러 가지 모양', icon: '⚽' },
    { id: 'g1_1_03', grade: 1, sem: 1, no: 3, name: '덧셈과 뺄셈', icon: '➕' },
    { id: 'g1_1_04', grade: 1, sem: 1, no: 4, name: '비교하기', icon: '⚖️' },
    { id: 'g1_1_05', grade: 1, sem: 1, no: 5, name: '50까지의 수', icon: '5️⃣' },
    { id: 'g1_2_01', grade: 1, sem: 2, no: 1, name: '100까지의 수', icon: '💯' },
    { id: 'g1_2_02', grade: 1, sem: 2, no: 2, name: '덧셈과 뺄셈(1)', icon: '🔟' },
    { id: 'g1_2_03', grade: 1, sem: 2, no: 3, name: '모양과 시각', icon: '🕐' },
    { id: 'g1_2_04', grade: 1, sem: 2, no: 4, name: '덧셈과 뺄셈(2)', icon: '➖' },
    { id: 'g1_2_05', grade: 1, sem: 2, no: 5, name: '규칙 찾기', icon: '🔁' },
    { id: 'g1_2_06', grade: 1, sem: 2, no: 6, name: '덧셈과 뺄셈(3)', icon: '🧮' },
    { id: 'g2_1_01', grade: 2, sem: 1, no: 1, name: '세 자리 수', icon: '3️⃣' },
    { id: 'g2_1_02', grade: 2, sem: 1, no: 2, name: '여러 가지 도형', icon: '🔺' },
    { id: 'g2_1_03', grade: 2, sem: 1, no: 3, name: '덧셈과 뺄셈', icon: '➕' },
    { id: 'g2_1_04', grade: 2, sem: 1, no: 4, name: '길이 재기', icon: '📏' },
    { id: 'g2_1_05', grade: 2, sem: 1, no: 5, name: '분류하기', icon: '🗂️' },
    { id: 'g2_1_06', grade: 2, sem: 1, no: 6, name: '곱셈', icon: '✖️' },
    { id: 'g2_2_01', grade: 2, sem: 2, no: 1, name: '네 자리 수', icon: '4️⃣' },
    { id: 'g2_2_02', grade: 2, sem: 2, no: 2, name: '곱셈구구', icon: '✖️' },
    { id: 'g2_2_03', grade: 2, sem: 2, no: 3, name: '길이 재기', icon: '📐' },
    { id: 'g2_2_04', grade: 2, sem: 2, no: 4, name: '시각과 시간', icon: '⏰' },
    { id: 'g2_2_05', grade: 2, sem: 2, no: 5, name: '표와 그래프', icon: '📊' },
    { id: 'g2_2_06', grade: 2, sem: 2, no: 6, name: '규칙 찾기', icon: '🔍' }
  ];
  // 2022 개정 초1·초2 교과서 흐름에 맞춘 단원별 차시(소주제) — 총 95차시
  var LESSON_NAMES = {
    g1_1_01: ['1~5 알아보기', '6~9 알아보기', '순서 알아보기', '1 큰 수와 1 작은 수', '0과 수의 크기 비교'],
    g1_1_02: ['여러 가지 모양 찾기', '공 모양 알아보기', '상자 모양 알아보기', '기둥 모양 알아보기'],
    g1_1_03: ['모으기와 가르기', '덧셈식으로 나타내기', '뺄셈식으로 나타내기', '0이 있는 덧셈과 뺄셈', '덧셈과 뺄셈 문장제'],
    g1_1_04: ['길이 비교하기', '무게 비교하기', '넓이 비교하기', '들이 비교하기'],
    g1_1_05: ['10과 십몇 알아보기', '10개씩 묶어 세기', '50까지 수의 순서', '수의 크기 비교'],
    g1_2_01: ['60~90 알아보기', '99까지의 수와 순서', '수의 크기 비교', '짝수와 홀수'],
    g1_2_02: ['세 수의 덧셈과 뺄셈', '10이 되는 더하기', '10에서 빼기', '10을 만들어 더하기'],
    g1_2_03: ['여러 가지 모양 찾기', '모양 세어 보기', '몇 시 알아보기', '몇 시 30분 알아보기'],
    g1_2_04: ['받아올림이 있는 덧셈', '받아내림이 있는 뺄셈', '여러 가지 방법으로 계산', '덧셈과 뺄셈 문장제'],
    g1_2_05: ['반복되는 규칙 찾기', '수 배열의 규칙 찾기', '규칙을 찾아 수 구하기', '규칙 설명하기'],
    g1_2_06: ['받아올림 없는 (몇십몇)+(몇)', '받아올림 없는 (몇십)+(몇십)', '받아내림 없는 (몇십몇)-(몇십)', '덧셈과 뺄셈 문장제'],
    g2_1_01: ['백과 몇백 알아보기', '세 자리 수 알아보기', '각 자리 숫자의 값', '수의 크기 비교'],
    g2_1_02: ['삼각형·사각형·원', '변과 꼭짓점', '칠교판으로 모양 만들기', '쌓기나무로 모양 만들기'],
    g2_1_03: ['받아올림이 있는 덧셈(1번)', '받아올림이 있는 덧셈(여러 번)', '받아내림이 있는 뺄셈', '□ 구하기·세 수 계산', '덧셈과 뺄셈 문장제'],
    g2_1_04: ['1cm 알아보기', '자로 길이 재기', '길이 어림하기', '길이의 합과 차'],
    g2_1_05: ['분류 기준 정하기', '기준에 따라 분류하기', '분류하고 세기', '분류한 결과 나타내기'],
    g2_1_06: ['여러 가지 방법으로 세기', '묶어 세기', '곱셈식으로 나타내기', '곱셈 문장제'],
    g2_2_01: ['1000과 몇천 알아보기', '네 자리 수 알아보기', '각 자리 숫자의 값', '뛰어 세기와 크기 비교'],
    g2_2_02: ['2~5단 곱셈구구', '6~9단 곱셈구구', '0과 1을 곱하기', '곱셈표와 □ 구하기'],
    g2_2_03: ['1m 알아보기', '1m와 cm', '길이의 합과 차', '길이 어림하기'],
    g2_2_04: ['몇 시 몇 분 알아보기', '1시간과 분', '걸린 시간 구하기', '달력과 요일'],
    g2_2_05: ['표로 나타내기', '그래프로 나타내기', '표와 그래프에서 내용 알아보기', '자료로 문제 해결하기'],
    g2_2_06: ['반복되는 규칙', '수 배열의 규칙', '덧셈표·곱셈표의 규칙', '규칙에 맞지 않는 수 찾기']
  };
  var UNIT_MAP = {}, LESSONS = {}, LESSON_MAP = {};
  var SEM_NAMES = {};
  function link(u, names) {
    UNIT_MAP[u.id] = u; SEM_NAMES[u.grade + '-' + u.sem] = u.grade + '학년 ' + u.sem + '학기'; LESSONS[u.id] = [];
    u.lessons = names.map(function (name, i) { var les = { id: u.id + '#' + i, idx: i, unit: u.id, name: name }; LESSONS[u.id].push(les); LESSON_MAP[les.id] = les; return les; });
  }
  UNITS.forEach(function (u) { link(u, LESSON_NAMES[u.id] || []); });
  /* 3~6학년 단원은 문제은행을 열 때 들어온다 */
  function addUnit(u, names) { if (!UNIT_MAP[u.id]) { UNITS.push(u); link(u, names); } }

  // 선택 키 해석: 'g2_1_03' → 단원 전체, 'g2_1_03#1' → 1번 차시
  function parseSelKey(key) {
    key = String(key || '');
    var i = key.indexOf('#');
    if (i < 0) { if (!UNIT_MAP[key]) return null; return { key: key, unit: key, lesson: null, unitObj: UNIT_MAP[key] }; }
    var uid = key.slice(0, i), li = parseInt(key.slice(i + 1), 10);
    if (!UNIT_MAP[uid] || !LESSONS[uid] || !LESSONS[uid][li] || isNaN(li)) return null;
    return { key: key, unit: uid, lesson: li, unitObj: UNIT_MAP[uid] };
  }
  // 선택 객체({단원id:true, '단원id#차시':true}) → {단원 수, 차시 수, 선택 키 배열}
  function selSummary(sel) {
    var keys = Object.keys(sel || {}).filter(function (k) { return sel[k]; });
    var um = {}, lessonCnt = 0;
    keys.forEach(function (k) {
      var p = parseSelKey(k); if (!p) return;
      um[p.unit] = um[p.unit] || { full: false, list: {} };
      if (p.lesson == null) { um[p.unit].full = true; }
      else { um[p.unit].list[p.lesson] = true; }
    });
    var units = 0;
    Object.keys(um).forEach(function (uid) {
      units++;
      if (um[uid].full) lessonCnt += (LESSONS[uid] || []).length;
      else lessonCnt += Object.keys(um[uid].list).length;
    });
    return { units: units, lessons: lessonCnt, keys: keys };
  }
  var LESSON_COUNT = Object.keys(LESSON_MAP).length;

  // v2.0 전장 맵 2종 (기본값 = 모험 디오라마)
  var MAPS = [
    { id: 'adventure', name: '모험 디오라마', emoji: '🏝️', tag: '기본 맵', desc: '하늘 위 부유섬 · 분수 광장 · 출렁다리', detail: '상단 돌다리·모닥불·망루 / 중앙 분수 섬 광장 / 하단 출렁다리·폭포 해변' },
    { id: 'fantasy', name: '판타지 왕국', emoji: '🏰', tag: '선택 맵', desc: '대칭 3개 석조 라인 · 폭포 · 유적 · 마나 크리스탈', detail: '상·중·하 석조 패드 3개 라인 / 중앙 강과 나무다리 3개 / 폭포와 마나 크리스탈' }
  ];
  var MAP_MAP = {}; MAPS.forEach(function (m) { MAP_MAP[m.id] = m; });
  function mapInfo(id) { return MAP_MAP[id] || MAP_MAP.adventure; }

  global.MWData = { addUnit: addUnit, CHARS: CHARS, BOSS: BOSS, MIDS: MIDS, josa: josa, CHAR_ORDER: CHAR_ORDER, SHOP_ORDER: SHOP_ORDER, SKILLS: SKILLS, SKILL_ORDER: SKILL_ORDER, DIFF: DIFF, DIFF_CAP: DIFF_CAP, starGain: starGain, starMult: starMult, summonCooldown: summonCooldown, COOP_STAGES: COOP_STAGES, COOP_MAP: COOP_MAP, coopStage: coopStage, UNITS: UNITS, UNIT_MAP: UNIT_MAP, SEM_NAMES: SEM_NAMES, LESSONS: LESSONS, LESSON_MAP: LESSON_MAP, LESSON_COUNT: LESSON_COUNT, MAPS: MAPS, MAP_MAP: MAP_MAP, mapInfo: mapInfo, parseSelKey: parseSelKey, selSummary: selSummary };
})(typeof window !== 'undefined' ? window : globalThis);
