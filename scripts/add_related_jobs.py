"""커리어넷 직업목록 시트의 '관련직업' 열을 data/jobs.json 에 넣어요.

  python scripts/add_related_jobs.py <커리어넷_직업활동사전.xlsx>

jobs.json 의 직업 순서와 엑셀 직업목록 순서가 같아야 해요(직업명으로 한 번 더 확인).
각 직업에 'r' (관련 직업 이름 목록)을 넣어요. 자기 자신과 중복은 빼요.
"""
import json, os, sys
import pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(xlsx):
    L = pd.read_excel(xlsx, '직업목록', dtype=str).fillna('')
    p = os.path.join(ROOT, 'data', 'jobs.json')
    data = json.load(open(p, encoding='utf-8'))
    jobs = data['jobs']
    if len(jobs) != len(L) or any(j['n'] != n for j, n in zip(jobs, L['직업명'])):
        sys.exit('jobs.json 과 엑셀 직업목록의 직업 순서가 달라요.')
    n_rel = 0
    for j, rel in zip(jobs, L['관련직업']):
        seen, out = {j['n']}, []
        for x in rel.split(','):
            x = x.strip()
            if x and x not in seen:
                seen.add(x); out.append(x)
        j['r'] = out
        n_rel += bool(out)
    data['related_source'] = '커리어넷 직업목록 시트의 관련직업 열'
    open(p, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    print(f'직업 {len(jobs)}개 중 {n_rel}개에 관련 직업을 넣었어요 → data/jobs.json')


if __name__ == '__main__':
    main(sys.argv[1])
