"""data/*.json 생성 스크립트
사용법: python scripts/build_data.py <활동사전.xlsx> <커리어넷직업.json>
 - 활동사전.xlsx : 강의계획서_최종활동사전_학과포함.xlsx (과목목록, 과목별_활동집계 시트)
 - 커리어넷직업.json : {"jobs":{id:{name,desc,domain}}, "jobActivities":{id:[활동,...]}}
catalog.json, jobs.json 은 scripts/ctoc_data.py 로 만들어요.
similarity.json 은 여기서는 임시(글자 유사도)로 만들고, 실제 서비스용은
notebooks/CtoC_BGE-M3_유사도.ipynb (BGE-M3) 결과로 교체해요.
"""
import json,re,sys,os,numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ctoc_data import build_catalog,build_jobs,clean_obj,G
D=json.load(open(sys.argv[2]))
catalog,meta=build_catalog(sys.argv[1],'2026-2')
jobs=build_jobs(D)['jobs']
acts=[{'o':clean_obj(m['key'].split('|',1)[0]),'v':m['key'].split('|',1)[1]} for m in meta]
jacts=[];jowner=[]
for ji,k in enumerate(D['jobs'].keys()):
    for p in D['jobActivities'].get(k,[]): jacts.append(p);jowner.append(ji)
# similarity (no AI): object char-ngram cosine + verb match
def vstem(v):
    v=str(v).strip()
    for suf in ['하기','하다','기','다']:
        if v.endswith(suf) and len(v)>len(suf): return v[:-len(suf)]
    return v
def vgroup(v):
    for i,(g,ks) in enumerate(G):
        if any(k in v for k in ks): return i
    return 9
jo=[];jv=[]
for p in jacts:
    w=p.strip().split(' ')
    if len(w)>=2: jo.append(' '.join(w[:-1]));jv.append(vstem(w[-1]))
    else:
        m=re.match(r'(.+?)(하기|하다)$',p)
        jo.append('');jv.append(vstem(p))
ao=[a['o'] for a in acts];av=[vstem(a['v']) for a in acts]
vec=TfidfVectorizer(analyzer='char_wb',ngram_range=(2,3),sublinear_tf=True)
vec.fit([x for x in ao+jo if x])
Xa=vec.transform([x or '_' for x in ao]);Xb=vec.transform([x or '_' for x in jo])
O=(Xa@Xb.T).toarray()
GEN={'서비스','사항','업무','일','문제','자료','정보','내용','결과','프로그램','데이터','계획','방법','관리','사람','작업','제품','기술','활동','부분','과정','대상','상태','의견','전체','기타','관련'}
gmask=np.array([0.35 if (o.strip() in GEN or len(o.strip())<=1) else 1.0 for o in jo])
O=O*gmask[None,:]
pv=TfidfVectorizer(analyzer='char_wb',ngram_range=(2,3),sublinear_tf=True)
prof=[j['n']+' '+j['ds']+' '+' '.join(j['a']) for j in jobs]
pv.fit(prof+[x for x in ao if x])
PR=(pv.transform([x or '_' for x in ao])@pv.transform(prof).T).toarray()
PR=PR/ (PR.max(axis=1,keepdims=True)+1e-9)
jg=np.array([vgroup(v) for v in jv]);jvs=np.array(jv)
jowner=np.array(jowner);nj=len(jobs)
first={}
for idx,o in enumerate(jowner):
    first.setdefault(o,idx)
top=[]
K=10
for i in range(len(acts)):
    g=vgroup(av[i])
    V=np.where(jvs==av[i],1.0,np.where((jg==g)&(g!=9),0.5,0.0))
    if ao[i]:
        sc=0.72*O[i]+0.28*V
        sc=np.where((O[i]<0.12)&(V<1),0,sc)
    else:
        sc=0.35*V
    best=np.zeros(nj);bidx=np.full(nj,-1)
    for jj in np.argsort(-sc)[:800]:
        o=jowner[jj]
        if sc[jj]>best[o]: best[o]=sc[jj];bidx[o]=jj
    gm=0.0 if ao[i].strip() in GEN or not ao[i] else 1.0
    tot=0.6*best+0.4*PR[i]*gm*0.8
    for o in range(nj):
        if bidx[o]<0: bidx[o]=first[o]
    best=tot
    ts=np.argsort(-best)[:K]
    top.append([[int(t),int(round(best[t]*100)),int(bidx[t]-first[t])] for t in ts if best[t]>0.18])
W=lambda f,o:json.dump(o,open(f'data/{f}.json','w'),ensure_ascii=False,separators=(',',':'))
W('catalog',catalog)
W('jobs',{'source':'CareerNet','jobs':jobs})
W('similarity',{'method':'lexical-placeholder','note':'코랩 유사도 계산 결과로 교체 예정. 형식: top[활동번호] = [[직업번호, 점수0-100, 직업활동번호], ...]','top':top})
print(len(catalog['depts']),'depts',len(catalog['courses']),'courses',len(catalog['acts']),'acts',len(jobs),'jobs')
