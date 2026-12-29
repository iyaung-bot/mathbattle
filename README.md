# 배틀수학

초등 1~6학년 수학 문제를 풀어 별을 모으고, 캐릭터를 **위 · 중앙 · 아래** 길로 보내 상대 성을 무너뜨리는 교실용 게임입니다.
`index.html` 한 파일로 돌아갑니다. 선생님 큰 화면에서만 쓰는 자세한 성과 땅은 `big/` 폴더에 따로 있으니 함께 올려 주세요(없어도 가벼운 그림으로 돌아갑니다). GitHub Pages 같은 곳에 올리면 학생이 QR로 들어올 수 있습니다.

## 고치는 법
`index.html`은 직접 고치지 말고 `src/`를 고친 뒤 다시 묶습니다.

    node tools/build.cjs

| 하고 싶은 일 | 파일 |
|---|---|
| 캐릭터 능력치·별값, 스킬(번개·얼음·메테오) | `src/data.js` |
| 1·2학년 문제 | `src/quiz.js` (숫자를 매번 새로 만들고, `src/check.js`가 다시 풀어 보고 맞을 때만 나갑니다) |
| 3~6학년 문제 | `assets/bank.json` (선생님 문제 파일을 `node tools/bank.cjs 파일.jsonl` 로 넣습니다. `tools/solve.cjs`가 다시 풀어 답이 하나로 맞는 문제만 들어갑니다) |
| 문제 속 그래프·도형 그림 | `src/vis.js`(1·2학년), `src/fig.js`(3~6학년) |
| 생각하는 문제·움직이는 문제·특공 문제 | `src/think.js` (`src/recheck.js`가 다시 풀어 봅니다), 움직이는 문제판은 `src/touch.js` |
| 첫 번째 힌트 | `src/tips.js` |
| 맞춤 난이도·복수전·틀린 문제만 풀기·배지·기록 / 나의 기록 화면 | `src/learn.js` / `src/book.js` |
| 군단을 차례로 열기(전투 → 그 군단의 보스전 → 다음 군단), 이어서 지면 조금 쉬워지기 | `src/stage.js` |
| 협동전 큰 반 맞춤(상대 병사가 반이 별을 모으는 빠르기를 따라감 / 상대 성의 힘) | `src/host.js`의 `MW.FIT` / `MW.BIG` |
| 보스전 규칙(별 모으기 → 돌격 → 방패 → 마무리. 별은 별 모으기 때만. 큰 반은 보스가 조금 더 튼튼하다. 팀전·반 대항전은 중간보스 둘 다음에 마왕 곰, 혼자 하기·협동전은 그 군단의 보스 하나) | `src/raid.js` |
| 보스 이름·큰 공격·힘 / 모습(색·왕관·크기) | `src/data.js`의 `BOSS` / `src/view.js`의 `BL` |
| 보스전 10초 방패 문제 | `src/quick.js` |
| 보스전 전장 그림 | `tools/model/world.py`의 `raid_fantasy`·`raid_snow` |
| 색을 뒤집는 확장 기능 막기 | `src/guard.js` (새 화면을 만들 때 글자색을 태그에 직접 쓰지 말고 클래스로 써야 합니다) |
| 전투 규칙 / 방장 | `src/sim.js` / `src/host.js` |
| 자동 중계: 큰 화면 카메라와 한 줄 해설 | `src/cast.js` |
| 3D 화면·미니맵(선생님 전장 화면) / 메뉴 | `src/view.js`, `src/gl.js` / `src/ui.js`, `src/style.css` |
| 전장 모양 | `src/lanes.js` → `node tools/lanes.cjs` → `python3 tools/model/world.py` 뒤에 `lite`(학생용) · `big`(선생님용) · `fantasy` · `snow`(땅 그림) · `shade`(그림자)를 하나씩 붙여 돌립니다. 탑 자리를 옮기면 `world.py`의 `height`도 고칩니다 |
| 성 1~3단계·무너진 성·탑·다리 | 선생님이 3D 빌드로 만든 모양(`tools/model/castle_src.npz`)을 `tools/model/castle.py`가 두 벌로 빚습니다. 성이 자라는 레벨은 `src/view.js`의 `castleStage` |
| 학생 자리 지키기(튕겨도 바로 제자리로, 튕긴 까닭 세기, 가벼운 화면) | `src/seat.js` |
| 깃발 마크 20가지 | `src/mark.js` |
| 캐릭터·무기 그림 | `characters/`의 그림을 바꾼 뒤 `tools/model/`에서 `python3 cut.py` → `tex.py` → `pack.py` → `cards.py` |

## 검사
    node tests/quiz.test.cjs 200     # 1·2학년 문제 정답 검산
    node tests/think.test.cjs 60     # 생각하는·움직이는·특공 문제 검산
    node tests/hint.test.cjs         # 첫 힌트에 정답이 보이지 않는지
    node tests/learn.test.cjs        # 맞춤 난이도, 복수전, 찍기, 기록, 보스전
    node tests/raid.test.cjs         # 보스전 순서·방패·인원별 균형, 군단 열기, 방패 문제 검산
    node tests/bank.test.cjs         # 3~6학년 문제 모두 다시 풀기
    node tests/stars.test.cjs        # 별 계산, 능력치, 스킬
    node tests/units.test.cjs        # 캐릭터 11명이 별값만큼 공평한지
    node tests/battle.test.cjs solo  # 전투 균형 (solo · coop · team · all)
    node tests/cast.test.cjs         # 자동 중계: 비추는 곳, 해설 글, 화면이 바뀌는 빠르기
    node tests/marks.test.cjs        # 깃발 마크, 자라는 성, 선생님용 자세한 그림 파일
    node tests/screen.test.cjs       # 옆 반 큰 화면: 이름 보내기, 연결됨 표시, 끊김, 별똥별·작전 시간, 시상
    node tests/room.test.cjs         # 교실 상황: 40명 입장, 같은 이름, 끊김, 내보내기, 성 보호막, 경기 시간
    node tests/seat.test.cjs         # 학생 자리 지키기: 페이지가 새로 열려도 제자리로, 까닭 세기, 가벼운 화면
    node tests/net.test.cjs          # 느린 중계소: 저절로 옮기기, 끊긴 연결 다시 붙기, 늦게 온 답, 40명 (가짜 중계소)

## 알아 둘 점
반 대항전은 우리 반 컴퓨터가 방을 만들고, 옆 반 컴퓨터는 **선생님 방 만들기 → 옆 반 방에 연결**에 방 코드를 넣습니다. 옆 반 대기 화면에 옆 반 QR과 들어온 이름이 나옵니다. 옆 반 화면에서도 자기 반 별똥별과 작전 시간을 쓸 수 있습니다 (맨 먼저 연결한 큰 화면 하나만). 밀리는 반은 별을 조금 더 받고(최대 1.5배) 새로 보내는 캐릭터가 조금 세집니다(최대 1.6배). 두 반의 푸는 속도가 달라도 끝까지 겨루게 하려는 것입니다. 경기는 방을 만든 컴퓨터가 진행하니 그 창을 닫지 마세요.
나의 기록은 학생이 쓰는 기기 안에만 저장됩니다(서버로 보내지 않습니다). 한 기기를 여럿이 쓰면 이름마다 따로 쌓입니다.
학생 연결은 공개 MQTT 중계 서버를 씁니다. 실명 대신 번호나 별명을 쓰세요.
캐릭터 3D 모델(`assets/models.bin`)은 `characters/`의 앞·뒤·옆 그림으로 만든 것입니다. 캐릭터마다 맞춘 값은 `tools/model/fuse.py`의 `P`에 있습니다.
