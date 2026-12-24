# 수학전쟁

초등 1~6학년 수학 문제를 풀어 별을 모으고, 캐릭터를 **위 · 중앙 · 아래** 길로 보내 상대 성을 무너뜨리는 교실용 게임입니다.
`index.html` 한 파일로 돌아갑니다. GitHub Pages 같은 곳에 올리면 학생이 QR로 들어올 수 있습니다.

## 고치는 법
`index.html`은 직접 고치지 말고 `src/`를 고친 뒤 다시 묶습니다.

    node tools/build.cjs

| 하고 싶은 일 | 파일 |
|---|---|
| 캐릭터 능력치·별값, 스킬(번개·얼음·메테오) | `src/data.js` |
| 1·2학년 문제 | `src/quiz.js` (숫자를 매번 새로 만들고, `src/check.js`가 다시 풀어 보고 맞을 때만 나갑니다) |
| 3~6학년 문제 | `assets/bank.json` (선생님 문제 파일을 `node tools/bank.cjs 파일.jsonl` 로 넣습니다. `tools/solve.cjs`가 다시 풀어 답이 하나로 맞는 문제만 들어갑니다) |
| 문제 속 그래프·도형 그림 | `src/vis.js`(1·2학년), `src/fig.js`(3~6학년) |
| 전투 규칙 / 방장 | `src/sim.js` / `src/host.js` |
| 3D 화면·미니맵(선생님 전장 화면) / 메뉴 | `src/view.js`, `src/gl.js` / `src/ui.js`, `src/style.css` |
| 전장 모양 | `src/lanes.js` → `node tools/lanes.cjs` → `python3 tools/model/world.py fantasy snow` |
| 캐릭터·무기 그림 | `characters/`의 그림을 바꾼 뒤 `tools/model/`에서 `python3 cut.py` → `tex.py` → `pack.py` → `cards.py` |

## 검사
    node tests/quiz.test.cjs 200     # 1·2학년 문제 정답 검산
    node tests/bank.test.cjs         # 3~6학년 문제 모두 다시 풀기
    node tests/stars.test.cjs        # 별 계산, 능력치, 스킬
    node tests/units.test.cjs        # 캐릭터 11명이 별값만큼 공평한지
    node tests/battle.test.cjs solo  # 전투 균형 (solo · coop · team · all)

## 알아 둘 점
학생 연결은 공개 MQTT 중계 서버를 씁니다. 실명 대신 번호나 별명을 쓰세요.
캐릭터 3D 모델(`assets/models.bin`)은 `characters/`의 앞·뒤·옆 그림으로 만든 것입니다. 캐릭터마다 맞춘 값은 `tools/model/fuse.py`의 `P`에 있습니다.
