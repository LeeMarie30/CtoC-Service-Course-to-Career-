"""커리어넷 직업활동사전 엑셀(원본 또는 검수한 최종본) → data/jobs.json

  python scripts/build_jobs_from_excel.py <커리어넷_직업활동사전.xlsx>

노트북과 같은 규칙으로 직업 활동을 모아요: 직업목록 순서, 직업별_활동의 활동_명사형, 한 직업 안에서 같은 문구는 한 번.
관련 직업(r)은 직업목록의 관련직업 열이에요. 커리어넷 엑셀을 바꿨다면 이 스크립트를 먼저 돌린 뒤 connect_similarity.py 를 돌려요.
"""
import json, os, re, sys
import pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ctoc_data import job_activity_text

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def norm(x):
    return re.sub(r'\s+', ' ', str(x)).strip()


def main(xlsx):
    cd = lambda s: s.str.strip().str.replace(r'\.0$', '', regex=True)
    L = pd.read_excel(xlsx, '직업목록', dtype=str).fillna(''); L['cd'] = cd(L['job_cd'])
    A = pd.read_excel(xlsx, '직업별_활동', dtype=str).fillna(''); A['cd'] = cd(A['job_cd'])
    acts = {k: [] for k in L['cd']}
    for _, r in A.iterrows():
        a = norm(r['활동_명사형'])
        if r['cd'] in acts and a and a not in acts[r['cd']]:
            acts[r['cd']].append(a)
    jobs = []
    for _, r in L.iterrows():
        seen, rel = {r['직업명']}, []
        for x in r['관련직업'].split(','):
            x = x.strip()
            if x and x not in seen:
                seen.add(x); rel.append(x)
        jobs.append({'n': r['직업명'], 'dm': r['적성유형'], 'ds': r['요약'], 'a': [job_activity_text(x) for x in acts[r['cd']]], 'r': rel})
    out = {'source': 'CareerNet', 'jobs': jobs, 'related_source': '커리어넷 직업목록 시트의 관련직업 열'}
    open(os.path.join(ROOT, 'data', 'jobs.json'), 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(f'직업 {len(jobs)}개, 직업 활동 {sum(len(j["a"]) for j in jobs)}개 → data/jobs.json')


if __name__ == '__main__':
    main(sys.argv[1])
