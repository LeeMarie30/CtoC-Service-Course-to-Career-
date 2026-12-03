"""CtoC 데이터 공통 모듈: 활동사전 엑셀과 커리어넷 데이터를 웹(data/*.json) 구조로 바꿔요.

scripts/build_data.py 와 유사도 계산 노트북(notebooks/CtoC_BGE-M3_유사도.ipynb)이
같은 함수를 써서, 활동 번호(catalog.json의 acts 순서)가 어디서 만들어도 똑같이 나오게 해요.

  build_catalog(xlsx, version) -> (catalog, act_meta)
      catalog  : data/catalog.json 에 그대로 저장되는 dict
      act_meta : acts 와 같은 순서의 리스트. 화면에는 안 쓰고 유사도 계산에만 써요.
                 {'key': '대상|행위', 'embed': 임베딩_텍스트, 'aux': 매칭권장이 Y가 아닌 행만 있었는지}
  build_jobs(careernet_dict) -> jobs dict (data/jobs.json)
"""
import re
from collections import Counter

import pandas as pd

G = [('조사·분석', ['분석', '조사', '연구', '관찰', '측정', '평가', '탐색', '검토', '파악', '비교', '탐구', '실험', '읽', '해석', '고찰', '살펴']),
     ('기획·만들기', ['기획', '설계', '제작', '개발', '구현', '디자인', '만들', '작성', '구성', '제안', '편집', '창작', '표현', '촬영', '그리', '쓰', '코딩', '프로그래밍', '모델링', '구축']),
     ('발표·협업', ['발표', '토론', '토의', '협업', '공유', '소통', '피드백', '인터뷰', '상담', '교육', '가르', '설득', '홍보', '협력', '소개']),
     ('실습·연습', ['실습', '연습', '실시', '수행', '실행', '실기', '연주', '훈련', '시연', '공연', '운동', '측정'])]
GROUP_NAMES = [g for g, _ in G] + ['기타']
# 검수한 최종 활동사전(과목별_활동집계에 '카테고리' 열이 있는 엑셀)을 쓰면 아래 6개로 묶어요.
# 같은 활동도 학과 계열에 따라 카테고리가 다를 수 있어서, 과목별로 따로 저장해요.
CATEGORIES = ['탐구하고 분석하기', '기획하고 설계하기', '만들고 쓰기', '표현하고 공연하기', '발표하고 소통하기', '실습하고 연습하기']


def stem(v):
    v = str(v)
    return v[:-1] if v.endswith('다') else v


def clean_obj(o):
    if not isinstance(o, str) or not o.strip():
        return ''
    o = o.split(' - ')[-1].split(':')[-1].strip()
    o = re.sub(r'^(?:[\d\.\)\(:;,-]+(?:\s+|$)|[\s\.\)\(:;,-]+)+', '', o)  # 앞 번호만 빼요. 3D, 12주처럼 글자에 붙은 숫자는 남겨요
    o = re.sub(r'\s*(및|과|와)$', '', o).strip()
    o = re.sub(r'^\d+차\s+', '', o)
    return o


def friendly(o, v):
    """대상 + 행위 → 화면 문구 '~하기'"""
    s = stem(v)
    o = clean_obj(o)
    if s == '하':
        return (o + '하기') if o else '활동하기'
    if s.endswith('하'):
        root = s[:-1]
        base = (o + ' ' + root + '하기') if o else root + '하기'
    else:
        base = (o + ' ' + s + '기') if o else s + '기'
    base = base.replace('제작하기', '만들기') if base.endswith('제작하기') else base
    base = base.replace(' 수행하기', ' 하기')
    if len(base) > 24:
        w = base.split(' ')
        while len(' '.join(w)) > 24 and len(w) > 2:
            w = w[1:]
        base = ' '.join(w)
    # 화면 문구만 다듬기 (유사도 계산 문구는 그대로): '분석 분석하기' → '분석하기', 앞에 남은 조사 빼기
    base = re.sub(r'^(\S+) \1(하기|기)$', r'\1\2', base)
    w = base.split(' ')
    while len(w) > 1 and w[0] in ('과', '와', '의', '을', '를', '에', '및', '등', '이', '가'):
        w = w[1:]
    return ' '.join(w)


def group(v, o):
    s = str(v) + ' ' + str(o)
    for i, (g, ks) in enumerate(G):
        if any(k in str(v) for k in ks):
            return i
    for i, (g, ks) in enumerate(G):
        if any(k in s for k in ks):
            return i
    return 4


def build_catalog(xlsx, version='2026-2'):
    C = pd.read_excel(xlsx, '과목목록')
    A = pd.read_excel(xlsx, '과목별_활동집계')
    depts = sorted(C['학과'].unique().tolist())
    dix = {d: i for i, d in enumerate(depts)}
    courses = []
    ckey = {}
    for _, r in C.sort_values(['학과', '과목명']).iterrows():
        ckey[r['과목키']] = len(courses)
        courses.append({'n': r['과목명'], 'd': dix[r['학과']], 't': r['이수구분'] if isinstance(r['이수구분'], str) else '', 'a': []})
    acts = []
    meta = []
    akey = {}
    use_cat = '카테고리' in A.columns
    act_cat = __import__('collections').defaultdict(Counter)
    for _, r in A.iterrows():
        ci = ckey.get(r['과목키'])
        if ci is None:
            continue
        k = (str(r['대상']) if isinstance(r['대상'], str) else '') + '|' + str(r['행위'])
        txt = friendly(r['대상'], r['행위'])
        main = str(r.get('매칭권장', 'Y')).strip().upper() == 'Y'
        if k not in akey:
            akey[k] = len(acts)
            acts.append([txt, group(r['행위'], r['대상'])])
            meta.append({'key': k, 'embed': str(r['임베딩_텍스트']) if isinstance(r['임베딩_텍스트'], str) else txt, 'aux': not main})
        ai = akey[k]
        if main:
            meta[ai]['aux'] = False
        wk = r['근거주차목록']
        wk = '' if not isinstance(wk, str) and (wk != wk) else str(wk)
        if ai not in [x[0] for x in courses[ci]['a']]:
            if use_cat:
                gi = CATEGORIES.index(r['카테고리'])
                act_cat[ai][gi] += 1
                courses[ci]['a'].append([ai, wk.replace('.0', ''), gi])
            else:
                courses[ci]['a'].append([ai, wk.replace('.0', '')])
    dtop = []
    for di, _ in enumerate(depts):
        cnt = Counter()
        for c in courses:
            if c['d'] == di:
                for ai, *_ in c['a']:
                    cnt[ai] += 1
        dtop.append([a for a, _ in cnt.most_common(12)])
    if use_cat:
        for ai, cnt in act_cat.items():
            acts[ai][1] = cnt.most_common(1)[0][0]
    catalog = {'version': version, 'depts': depts, 'groups': CATEGORIES if use_cat else GROUP_NAMES, 'courses': courses, 'acts': acts, 'deptTopActs': dtop}
    return catalog, meta


def job_activity_text(p):
    p = p.strip()
    if re.search(r'(하기|기)$', p):
        return p
    return p + '하기'


def build_jobs(D):
    jobs = []
    for k in D['jobs'].keys():
        j = D['jobs'][k]
        al = D['jobActivities'].get(k, [])
        jobs.append({'n': j['name'], 'dm': j.get('domain', ''), 'ds': j['desc'], 'a': [job_activity_text(p) for p in al]})
    return {'source': 'CareerNet', 'jobs': jobs}

