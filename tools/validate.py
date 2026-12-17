import re, sys, json, collections, os
D = sys.argv[1]
def rd(n): return open(os.path.join(D,n),encoding='utf-8').read()
qs_raw = rd('theory_questions_en.txt'); an_raw = rd('theory_answers_en.txt')
print("header q:", qs_raw.splitlines()[:2]); print("header a:", an_raw.splitlines()[:2])
ans = {}
bad_ans=[]
for line in an_raw.splitlines()[2:]:
    if not line.strip(): continue
    m = re.match(r'(\d+)\. ([ABCD]) - (.*)$', line)
    if not m: bad_ans.append(line[:80]); continue
    ans[int(m.group(1))]=(m.group(2),m.group(3))
print("answers parsed:", len(ans), "unparsed lines:", bad_ans[:5])
blocks = re.split(r"\n(?=Question \d+\.)", qs_raw)[1:]
Q={}; probs=collections.defaultdict(list)
for b in blocks:
    m = re.match(r"Question (\d+)\. (.*)", b); qid=int(m.group(1))
    if qid in Q: probs['dup_id'].append(qid)
    topic = re.search(r"\[Topic: ([^|]+?) \|", b); lic = re.search(r"Licenses: ([^\]]*)\]", b)
    img = re.search(r"^Image: (.*)$", b, re.M)
    opts = re.findall(r"^   ([ABCD])\. (.*)$", b, re.M)
    Q[qid]=dict(text=m.group(2).strip(), topic=topic and topic.group(1), lic=[t.strip() for t in lic.group(1).split(',')] if lic else None,
                img=img and img.group(1).strip(), opts=opts)
    if not topic: probs['no_topic'].append(qid)
    if not lic: probs['no_lic'].append(qid)
    if len(opts)!=4: probs['opts!=4'].append(qid)
    if [o[0] for o in opts]!=list('ABCD')[:len(opts)]: probs['letter_order'].append(qid)
    if not m.group(2).strip(): probs['empty_text'].append(qid)
    if any(not o[1].strip() for o in opts): probs['empty_option'].append(qid)
    if len({o[1].strip() for o in opts})<len(opts): probs['dup_options'].append(qid)
print("questions parsed:", len(Q), "ids", min(Q), "-", max(Q), "missing ids:", sorted(set(range(1,max(Q)+1))-set(Q))[:10])
print("answers w/o question:", sorted(set(ans)-set(Q))[:10], " questions w/o answer:", sorted(set(Q)-set(ans))[:10])
# answer text must equal option text of that letter
mism=[]
for i,(L,t) in ans.items():
    if i in Q:
        o=dict(Q[i]['opts']).get(L)
        if o is None or o.strip()!=t.strip(): mism.append((i,L))
print("answer text != option text:", len(mism), mism[:10])
print("topics:", collections.Counter(q['topic'] for q in Q.values()))
allic=collections.Counter(l for q in Q.values() for l in (q['lic'] or []))
print("license tags (raw):", allic)
print("non-ascii license tags:", [(l,[hex(ord(c)) for c in l]) for l in allic if not l.isascii()])
B=[i for i,q in Q.items() if q['lic'] and any(l.replace('В','B')=='B' for l in q['lic'])]
print("class B questions:", len(B))
print("class B by topic:", collections.Counter(Q[i]['topic'] for i in B))
print("class B with image:", sum(1 for i in B if Q[i]['img']), " all with image:", sum(1 for q in Q.values() if q['img']))
print("answer letter distribution (B):", collections.Counter(ans[i][0] for i in B if i in ans))
print("problems:", {k:(len(v),v[:8]) for k,v in probs.items()})
imgs=[Q[i]['img'] for i in B if Q[i]['img']]
print("sample images:", imgs[:3]); print("image URL hosts:", collections.Counter(re.match(r'https?://([^/]+)',u).group(1) if re.match(r'https?://',u) else 'NONURL:'+u[:30] for u in imgs))
print("unique B image urls:", len(set(imgs)))
json.dump({'B':B}, open('/tmp/claude-0/s/968243582555/scratchpad/b_ids.json','w'))
# odd chars / leftovers
odd=[i for i in B if re.search(r'[\u0590-\u05ff]|<[a-z/]|&[a-z]+;|\ufffd', Q[i]['text']+''.join(o[1] for o in Q[i]['opts']))]
print("B questions with Hebrew chars/HTML/replacement chars:", len(odd), odd[:10])
