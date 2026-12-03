"""유사도 노트북 결과를 웹 번호에 맞춰 data/similarity.json 으로 바꿔요.

노트북(notebooks/CtoC_BGE-M3_유사도.ipynb)은 엑셀만으로 계산해서, 결과가 엑셀의
활동ID(수업 활동)와 job_cd(직업) 기준이에요. 웹은 활동과 직업을 번호로 알아보기 때문에
이 스크립트가 같은 규칙(scripts/ctoc_data.py)으로 번호를 맞춰 줘요.

사용법 (저장소 맨 위 폴더에서):
  python scripts/connect_similarity.py <결과 ZIP 또는 폴더> <2026-2 활동사전.xlsx> [--variant B_맥락]
  2026-1:  ... <2026-1 활동사전.xlsx> --semester 2026-1   → data/catalog_2026_1.json, data/similarity_2026_1.json

확인하는 것:
  - 엑셀로 만든 catalog 가 data/catalog.json 과 같은지 (2026-2)
  - 노트북이 쓴 직업 목록(manifest)이 data/jobs.json 과 같은 순서, 같은 활동인지
  하나라도 다르면 아무것도 쓰지 않고 멈춰요.
"""
import argparse
import io
import json
import os
import sys
import zipfile
from collections import defaultdict

import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ctoc_data import build_catalog, job_activity_text  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def dumps(o):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def read_result(path):
    if os.path.isdir(path):
        rd = lambda n: open(os.path.join(path, n), 'rb').read()
    else:
        z = zipfile.ZipFile(path)
        names = {n.split('/')[-1]: n for n in z.namelist()}
        rd = lambda n: z.read(names[n.split('/')[-1]])
    manifest = json.loads(rd('결과/manifest.json').decode('utf-8'))
    matches = pd.read_csv(io.BytesIO(rd('결과/matches.csv')), dtype={'job_cd': str, '활동ID': str}, encoding='utf-8-sig')
    return manifest, matches


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('result')
    ap.add_argument('xlsx')
    ap.add_argument('--variant', default=None, help='A_기존 / B_맥락 / C_맥락+직업소개 (기본: 노트북의 SELECTED)')
    ap.add_argument('--semester', default='2026-2')
    ap.add_argument('--update-catalog', action='store_true', help='엑셀(검수한 최종 활동사전)이 바뀌었을 때 data/catalog.json 도 이 엑셀로 새로 써요')
    a = ap.parse_args()

    manifest, M = read_result(a.result)
    variant = a.variant or manifest['selected']
    if variant not in manifest['variants']:
        sys.exit(f'방식 이름을 확인해 주세요: {list(manifest["variants"])}')

    # 1) 수업 활동 번호: 웹과 같은 규칙으로 catalog 만들기
    cat, meta = build_catalog(a.xlsx, a.semester)
    if a.semester == '2026-2':
        repo_cat = open(os.path.join(ROOT, 'data', 'catalog.json'), encoding='utf-8').read().strip()
        if dumps(cat) != repo_cat and not a.update_catalog:
            sys.exit('이 엑셀로 만든 catalog 가 data/catalog.json 과 달라요. 엑셀이 바뀌었다면 build_data.py 로 웹 데이터를 먼저 다시 만들어 주세요.')
    A = pd.read_excel(a.xlsx, '과목별_활동집계', dtype=str).fillna('')
    key2id = {}
    for _, r in A.iterrows():
        key2id.setdefault(r['대상'] + '|' + r['행위'], r['활동ID'])

    # 2) 직업 번호: 노트북이 쓴 직업 목록과 웹 jobs.json 비교
    jobs = json.load(open(os.path.join(ROOT, 'data', 'jobs.json'), encoding='utf-8'))['jobs']
    mj = manifest['jobs']
    if len(mj) != len(jobs):
        sys.exit(f'직업 수가 달라요: 노트북 {len(mj)}개, 웹 {len(jobs)}개')
    for i, (m, j) in enumerate(zip(mj, jobs)):
        if m['name'] != j['n'] or [job_activity_text(x) for x in m['acts']] != j['a']:
            sys.exit(f'{i}번 직업이 달라요: 노트북 "{m["name"]}", 웹 "{j["n"]}". 커리어넷 엑셀과 웹 jobs.json 을 확인해 주세요.')
    cd2j = {m['job_cd']: i for i, m in enumerate(mj)}
    act2x = {(m['job_cd'], x): k for m in mj for k, x in enumerate(m['acts'])}

    # 3) 활동ID, job_cd 기준 결과 → 웹 번호
    sub = M[(M['방식'] == variant) & (M['학기'] == a.semester)]
    by_id = defaultdict(list)
    for r in sub.itertuples(index=False):
        by_id[r.활동ID].append([cd2j[r.job_cd], int(r.점수), act2x[(r.job_cd, r.직업활동)]])
    top, missing = [], 0
    for m in meta:
        i = key2id.get(m['key'])
        if i is None:
            missing += 1
        top.append(sorted(by_id.get(i, []), key=lambda t: -t[1]))
    if missing:
        sys.exit(f'활동ID를 못 찾은 활동이 {missing}개 있어요.')

    v = manifest['variants'][variant]
    out = {'method': 'kure-v1' if 'KURE' in manifest['model'] else 'bge-m3', 'model': manifest['model'], 'variant': variant, 'version': a.semester,
           'created': manifest['created'], 'params': {**manifest['params'], 'CONTEXT_W': v['CONTEXT_W'], 'PROFILE_W': v['PROFILE_W']},
           'calibration': v['calibration'],
           'note': f'수업 활동과 직업 활동 문장의 의미 유사도({manifest["model"]} 코사인)를 0~100으로 맞춘 값이에요. 적합할 확률이 아니에요. 형식: top[활동번호] = [[직업번호, 점수, 직업활동번호], ...]',
           'top': top}
    suffix = '' if a.semester == '2026-2' else '_' + a.semester.replace('-', '_')
    if suffix or a.update_catalog:
        open(os.path.join(ROOT, 'data', f'catalog{suffix}.json'), 'w', encoding='utf-8').write(dumps(cat))
    open(os.path.join(ROOT, 'data', f'similarity{suffix}.json'), 'w', encoding='utf-8').write(dumps(out))
    n = sum(1 for t in top if t)
    print(f'{variant} · {a.semester}: 활동 {len(top)}개 중 {n}개에 직업이 붙었어요 → data/similarity{suffix}.json')


if __name__ == '__main__':
    main()
