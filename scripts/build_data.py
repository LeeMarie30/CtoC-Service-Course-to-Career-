"""data/*.json 생성 스크립트 (AI 없이 규칙 + 글자 유사도)
사용법: python scripts/build_data.py <활동사전.xlsx> <커리어넷직업.json>
 - 활동사전.xlsx : 강의계획서_최종활동사전_학과포함.xlsx (과목목록, 과목별_활동집계 시트)
 - 커리어넷직업.json : {"jobs":{id:{name,desc,domain}}, "jobActivities":{id:[활동,...]}}
similarity.json 은 임시(글자 유사도)이며 코랩 유사도 결과로 교체할 수 있다.
"""
import json,re,sys,pandas as pd,numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
D=json.load(open(sys.argv[2]))
x=sys.argv[1]
C=pd.read_excel(x,'과목목록');A=pd.read_excel(x,'과목별_활동집계')
def stem(v):
    v=str(v)
    return v[:-1] if v.endswith('다') else v
def clean_obj(o):
    if not isinstance(o,str) or not o.strip(): return ''
    o=o.split(' - ')[-1].split(':')[-1].strip()
    o=re.sub(r'^[\d\s\.\)\(:;,-]+','',o)
    o=re.sub(r'\s*(및|과|와)$','',o).strip()
    o=re.sub(r'^\d+차\s*','',o)
    return o
def friendly(o,v):
    s=stem(v)  # e.g. 발표하, 조사하, 만들
    o=clean_obj(o)
    if s=='하': return (o+'하기') if o else '활동하기'
    if s.endswith('하'):
        root=s[:-1]
        base=(o+' '+root+'하기') if o else root+'하기'
    else:
        base=(o+' '+s+'기') if o else s+'기'
    base=base.replace('제작하기','만들기') if base.endswith('제작하기') else base
    base=base.replace(' 수행하기',' 하기')
    if len(base)>24: # shorten: keep tail words
        w=base.split(' ');
        while len(' '.join(w))>24 and len(w)>2: w=w[1:]
        base=' '.join(w)
    return base
G=[('조사·분석',['분석','조사','연구','관찰','측정','평가','탐색','검토','파악','비교','탐구','실험','읽','해석','고찰','살펴']),
   ('기획·만들기',['기획','설계','제작','개발','구현','디자인','만들','작성','구성','제안','편집','창작','표현','촬영','그리','쓰','코딩','프로그래밍','모델링','구축']),
   ('발표·협업',['발표','토론','토의','협업','공유','소통','피드백','인터뷰','상담','교육','가르','설득','홍보','협력','소개']),
   ('실습·연습',['실습','연습','실시','수행','실행','실기','연주','훈련','시연','공연','운동','측정'])]
def group(v,o):
    s=str(v)+' '+str(o)
    for i,(g,ks) in enumerate(G):
        if any(k in str(v) for k in ks): return i
    for i,(g,ks) in enumerate(G):
        if any(k in s for k in ks): return i
    return 4
# courses
depts=sorted(C['학과'].unique().tolist())
dix={d:i for i,d in enumerate(depts)}
courses=[];ckey={}
for _,r in C.sort_values(['학과','과목명']).iterrows():
    ckey[r['과목키']]=len(courses)
    courses.append({'n':r['과목명'],'d':dix[r['학과']],'t':r['이수구분'] if isinstance(r['이수구분'],str) else '','a':[]})
acts=[];akey={}
for _,r in A.iterrows():
    ci=ckey.get(r['과목키'])
    if ci is None: continue
    k=(str(r['대상']) if isinstance(r['대상'],str) else '')+'|'+str(r['행위'])
    txt=friendly(r['대상'],r['행위'])
    if k not in akey:
        akey[k]=len(acts)
        acts.append({'f':txt,'o':clean_obj(r['대상']),'v':str(r['행위']),'g':group(r['행위'],r['대상']),'e':str(r['임베딩_텍스트']) if isinstance(r['임베딩_텍스트'],str) else txt})
    ai=akey[k]
    wk=r['근거주차목록'];wk='' if not isinstance(wk,str) and (wk!=wk) else str(wk)
    if ai not in [x[0] for x in courses[ci]['a']]:
        courses[ci]['a'].append([ai,wk.replace('.0','')])
# jobs
jids=list(D['jobs'].keys())
jobs=[];jacts=[];jowner=[]
def jf(p):
    p=p.strip()
    if re.search(r'(하기|기)$',p): return p
    return p+'하기'
for ji,k in enumerate(jids):
    j=D['jobs'][k];al=D['jobActivities'].get(k,[])
    jobs.append({'n':j['name'],'dm':j.get('domain',''),'ds':j['desc'],'a':[jf(p) for p in al]})
    for p in al: jacts.append(p);jowner.append(ji)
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
# dept top activities for track2 (by number of courses)
from collections import Counter
dtop=[]
for di,d in enumerate(depts):
    cnt=Counter()
    for c in courses:
        if c['d']==di:
            for ai,_ in c['a']: cnt[ai]+=1
    dtop.append([a for a,_ in cnt.most_common(12)])
W=lambda f,o:json.dump(o,open(f'data/{f}.json','w'),ensure_ascii=False,separators=(',',':'))
W('catalog',{'version':'2026-2','depts':depts,'groups':[g for g,_ in G]+['기타'],'courses':courses,'acts':[[a['f'],a['g']] for a in acts],'deptTopActs':dtop})
W('jobs',{'source':'CareerNet','jobs':jobs})
W('similarity',{'method':'lexical-placeholder','note':'코랩 유사도 계산 결과로 교체 예정. 형식: top[활동번호] = [[직업번호, 점수0-100, 직업활동번호], ...]','top':top})
print(len(depts),'depts',len(courses),'courses',len(acts),'acts',len(jobs),'jobs')
