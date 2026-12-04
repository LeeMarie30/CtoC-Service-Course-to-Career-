# CtoC · 과목에서 찾은 진로 (Course to Career)

내가 들었던 수업에서 **직접 해 본 활동**을 바탕으로, 그 활동을 하는 직업과 다음 학기에 들을 과목을 추천하는 웹 서비스입니다.
성신여자대학교 2026-1, 2026-2 강의계획서와 커리어넷 직업 정보를 사용합니다.

- 디자인: Figma「과목에서 찾은 진로 · 다크 에디션」
- 구성: 빌드 도구 없이 HTML + CSS + JavaScript(모듈)로 동작해요. GitHub Pages에 그대로 올릴 수 있어요.

## 화면 흐름

| 트랙 | 흐름 |
|---|---|
| 1. 수강한 전공 과목이 있어요 | 시작 → 학과 선택 → 좋았던 수업 → 피하고 싶었던 수업 + 이유 → 분석 중 → 직업 TOP 5 → 다음 학기 과목 → 나의 수강 계획 |
| 2. 아직 전공 수업을 듣지 못했어요 | 시작 → 학과 선택 → 해보고 싶은 활동 / 끌리지 않는 활동 + 이유 → (이후 트랙 1과 같음) |

## 폴더 구조

```
index.html              화면 뼈대 (헤더, 하단 바, 드로어)
css/style.css           디자인 토큰과 모든 스타일 (다크 테마, 반응형)
js/app.js               화면 그리기, 상태 관리, 추천 계산
data/catalog.json       학과 · 과목 · 활동 (강의계획서 활동사전)
data/jobs.json          커리어넷 직업 552개와 직업 활동, 관련 직업(r)
data/similarity.json    활동 ↔ 직업 유사도 (KURE-v1 노트북 결과, 2026-2)
data/catalog_2026_1.json, data/similarity_2026_1.json  2026-1 수업과 유사도
data/mascots.json       수룡이 이미지 경로 (공통 15종, 학과 70종)
assets/                 성신 로고, 수룡이 일러스트(webp)
scripts/ctoc_data.py    엑셀 → catalog/jobs 변환 규칙 (웹 번호를 정하는 규칙)
scripts/connect_similarity.py   노트북 결과 → data/similarity.json (웹 번호에 맞추기)
scripts/add_related_jobs.py     커리어넷 직업목록의 관련직업 열 → data/jobs.json
scripts/build_jobs_from_excel.py 커리어넷 엑셀(원본 또는 검수한 최종본) → data/jobs.json (관련 직업 포함)
scripts/build_data.py   data/*.json 을 다시 만드는 스크립트 (유사도는 임시 글자 유사도)
notebooks/CtoC_KURE-v1_유사도.ipynb  KURE-v1 유사도 계산 (코랩) → data/similarity.json (2026-2)
notebooks/CtoC_KURE-v1_유사도_2026-1.ipynb  같은 계산, 2026-1 → data/similarity_2026_1.json
notebooks/CtoC_2026-1_강의계획서_활동사전.ipynb  2026-1 강의계획서 JSON → 활동사전 최종 (2026-2 검수 규칙 자동 적용)
notebooks/CtoC_BGE-M3_유사도.ipynb   BGE-M3 유사도 계산 (비교용으로 남겨 둠)
```

## 프론트 복사본

유사도 연결 전 상태를 `frontend-copy/` 폴더에 그대로 남겨 뒀어요. 주소: https://leemarie30.github.io/CtoC-Service-Course-to-Career-/frontend-copy/

## 로컬에서 실행하기

JSON 파일을 불러오기 때문에 파일을 더블클릭하면 열리지 않아요. 아래처럼 간단한 서버로 열어 주세요.

```bash
python -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## GitHub Pages로 공개하기

저장소 **Settings → Pages → Branch: `main` / `(root)`** 를 선택하고 저장하면 몇 분 뒤 `https://leemarie30.github.io/CtoC-Service-Course-to-Career-/` 에서 열려요.

## 지금 연결된 유사도

| 항목 | 값 |
|---|---|
| 방식 | B_맥락 (맥락 비중 0.5, 직업 소개 비중 0.15) |
| 계산 | KURE-v1 (nlpai-lab/KURE-v1) B_맥락, 코랩 2026-12-04 08:04 (2026-2), 08:13 (2026-1) UTC, 직업 활동 보조 감점 JOB_AUX_PEN 0.03 |
| 학기 | 2026-2, 2026-1 강의계획서 최종 활동사전 ↔ 커리어넷 직업활동사전 최종 (규칙 C1~C9 검수, C9는 두 학기 추천 결과로 다른 분야 수업을 끌어오는 직업 활동 147개 정리) |
| 2026-1 | `data/catalog_2026_1.json`, `data/similarity_2026_1.json` (`notebooks/CtoC_KURE-v1_유사도_2026-1.ipynb` 결과). 규칙 6(여러 직업에 두루 붙는 막연한 활동 8개를 보조로)을 반영한 최종 활동사전으로 계산 |
| 화면 | **들은 수업, 관심 있는 수업 (입력)**: 2026-2 수업과 활동(`catalog.json`, `similarity.json`)으로 직업을 찾아요. 두 경로(수강한 전공 과목이 있어요, 아직 전공 수업을 듣지 못했어요) 모두 같아요. **직업 추천 화면의 강의 추천과 수강 계획**: 2026-1 개설 과목(`catalog_2026_1.json`, `similarity_2026_1.json`)이에요. 2026-2에 들은 수업과 이름이 같은 강의는 빼요. 2026-1 파일이 없으면 2026-2로 동작해요 |

방식을 바꿀 때는 같은 ZIP으로 `--variant`만 바꿔 다시 실행하면 돼요 (코랩 재실행 불필요).

## 데이터 형식 (코랩 결과로 교체할 때)

### `data/similarity.json` ← `notebooks/CtoC_KURE-v1_유사도.ipynb` 결과로 이 파일만 바꾸면 돼요

```json
{ "method": "kure-v1", "model": "nlpai-lab/KURE-v1", "params": {...}, "calibration": {...},
  "top": [ [[직업번호, 점수(1~100), 직업활동번호], ...], ... ] }
```

- `top[i]` 는 `catalog.json` 의 `acts[i]` (i번째 활동)와 비슷한 직업 목록이에요. 점수 높은 순이에요.
  활동마다 상위 직업(기본 15개)과, 직업마다 꼭 필요한 활동(기본 40개)이 합쳐져 있어요.
- `직업번호` 는 `jobs.json` 의 `jobs` 배열 순서, `직업활동번호` 는 그 직업의 `a` 배열 순서예요. 결과 화면의 "이 활동이 연결됐어요 A → B"에서 B가 이 활동이에요.
- 점수 = (그 직업의 활동 중 가장 비슷한 것의 코사인 − 흔한 직업 활동 보정) + 0.15 × 직업 소개 유사도. 2026-2 전체 분포의 93 백분위를 0점, 99.9 백분위를 100점으로 맞춰요.
- `method` 가 `lexical-placeholder` 면 임시 글자 유사도예요. 결과 화면 아래 안내 문구도 이 값에 따라 바뀌어요.
- 데이터 파일은 `no-cache` 로 불러와서, 파일만 바꿔 올려도 새로고침하면 바로 반영돼요.

### 유사도 계산 → 웹 연결 (두 단계)
**1단계: 노트북 (엑셀만 있으면 돼요, 깃허브와 무관)**
1. 코랩에서 `notebooks/CtoC_KURE-v1_유사도.ipynb` 열기 → 런타임 유형 **T4 GPU**
2. 2번 칸에서 엑셀 업로드: 2026-2 강의계획서 활동사전 최종, 커리어넷 직업활동사전 최종 (필수), 2026-1 활동사전 (선택)
   - 두 최종 엑셀에는 `매칭권장` 열(Y/보조)이 있어요. 보조인 수업 활동은 점수 ×0.8(`AUX_DAMP`), 보조인 직업 활동은 유사도 −0.03(`JOB_AUX_PEN`)
3. 6번 칸에서 계산 방식 A(기존), B(맥락), C(맥락+직업 소개)를 학과별로 비교
4. 7번 칸에서 ZIP 내려받기
   - `검토/CtoC_유사도_검토.xlsx`: 사람이 보는 엑셀. 열 제목의 `[강의계획서]`, `[커리어넷]`, `[계산]`, `[검토]`와 머리글 색으로 출처를 구분
   - `결과/matches.csv`, `결과/manifest.json`: 엑셀 `활동ID`, `job_cd` 기준 결과 (세 방식 모두)

**2단계: 웹 번호에 맞추기**
```bash
# 커리어넷 엑셀을 바꿨다면(검수한 최종본 등) 먼저 직업 데이터를 그 엑셀로 다시 만들어요
python scripts/build_jobs_from_excel.py <커리어넷_직업활동사전_최종.xlsx>
python scripts/connect_similarity.py <결과 ZIP> <2026-2 활동사전.xlsx> --variant B_맥락 --update-catalog
# 2026-1: python scripts/connect_similarity.py <2026-1 결과 ZIP> <2026-1 활동사전 최종.xlsx> --semester 2026-1
#         → data/catalog_2026_1.json, data/similarity_2026_1.json (1학기 활동사전: notebooks/CtoC_2026-1_강의계획서_활동사전.ipynb)
```
- `--update-catalog`: 검수한 최종 활동사전처럼 엑셀이 바뀌었을 때 `data/catalog.json`도 그 엑셀로 함께 새로 써요. 빼면 아래처럼 확인만 해요.
- 엑셀로 만든 활동 목록이 `data/catalog.json`과, 노트북의 직업 목록이 `data/jobs.json`과 같은지 확인한 뒤 `data/similarity.json`을 써요. 다르면 아무것도 쓰지 않고 멈춰요.
- 웹은 활동과 직업을 번호로 알아보기 때문에, 번호 맞추기는 `scripts/ctoc_data.py`(웹 데이터를 만든 규칙)로 해요.

### `data/catalog.json`

| 키 | 내용 |
|---|---|
| `depts` | 학과 이름 65개 |
| `courses` | `{ n: 과목명, d: 학과번호, t: 이수구분, a: [[활동번호, "근거 주차"], ...] }` — 활동이 없으면 화면에서 흐리게 보이고 고를 수 없어요 |
| `acts` | `[화면 문구("~하기"), 활동 묶음 번호]` — 묶음: 0 조사·분석, 1 기획·만들기, 2 발표·협업, 3 실습·연습, 4 그 밖의 활동 |
| `deptTopActs` | 학과별 자주 하는 활동 번호 (트랙 2, 학과 미리보기) |

## 추천 규칙 (js/app.js · `signals`, `rankJobs`, `rankCourses`)

- **좋았던 수업**: 그 수업의 모든 활동을 가산해요. 활동이 많은 과목이 결과를 독차지하지 않도록 과목마다 비중을 맞춰요.
- **피하고 싶었던 이유**
  - 수업에서 한 활동이 안 맞았어요 → 안 맞았던 활동을 **하나 이상 꼭** 골라야 해요. 고른 활동만 강하게 감점해요. 하나도 안 고르면 다음으로 넘어가지 않고 그 자리로 안내해요.
  - 다루는 주제가 안 끌렸어요 → 그 과목의 활동을 약하게 감점해요.
  - 다른 이유예요 (과제량, 강의 방식, 시간표 등) → 반영하지 않아요.
- 직접 고른 피하고 싶은 활동은 좋았던 수업에 같은 활동이 있어도 감점이 우선이에요.
- 직업 결과의 **"이렇게 반영했어요"** 칩을 누르면 그 활동을 빼고 다시 계산해요.
- 다음 학기 과목은 고른 직업과 활동이 비슷한 과목이에요. 이미 고른 과목과 "이미 들었어요"를 누른 과목은 빼요.
- 추천 과목은 **2026년 2학기 개설 과목 기준**이에요.

## 데이터 다시 만들기

```bash
pip install pandas scikit-learn openpyxl
python scripts/build_data.py 강의계획서_최종활동사전_학과포함.xlsx 커리어넷직업.json
```
