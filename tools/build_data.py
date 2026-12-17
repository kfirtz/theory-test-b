"""Build data/questions.js (class B only, English) from the raw text files in data/source.
Questions/answers are copied verbatim. Only normalisation: Cyrillic 'В' license tag -> Latin 'B',
and image URL -> local file name. Also writes tools/image_urls.txt for download."""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..')
rd = lambda n: open(os.path.join(R, 'data/source', n), encoding='utf-8').read()
TOPICS = {'Traffic laws': 'laws', 'Safety': 'safety', 'Traffic signs': 'signs', 'Know your vehicle': 'vehicle'}
ans = {}
for line in rd('theory_answers_en.txt').splitlines()[2:]:
    m = re.match(r'(\d+)\. ([ABCD]) - ', line)
    if m: ans['%s' % m.group(1)] = 'ABCD'.index(m.group(2))
out, urls = [], {}
for b in re.split(r"\n(?=Question \d+\.)", rd('theory_questions_en.txt'))[1:]:
    m = re.match(r"Question (\d+)\. (.*)", b); qid = int(m.group(1))
    lic = [t.strip().replace('\u0412', 'B') for t in re.search(r"Licenses: ([^\]]*)\]", b).group(1).split(',')]
    if 'B' not in lic: continue
    img = re.search(r"^Image: (.*)$", b, re.M)
    local = None
    if img:
        u = img.group(1).strip(); local = 'images/' + u.rsplit('/', 1)[1]; urls[u] = local
    opts = re.findall(r"^   [ABCD]\. (.*)$", b, re.M); assert len(opts) == 4
    out.append(dict(id=qid, text=m.group(2).strip(), topic=TOPICS[re.search(r"\[Topic: ([^|]+?) \|", b).group(1)],
                    image=local, options=opts, answer=ans[str(qid)]))
assert len({v for v in urls.values()}) == len(urls), 'image name collision'
open(os.path.join(R, 'data/questions.js'), 'w', encoding='utf-8').write('window.QUESTIONS = ' + json.dumps(out, ensure_ascii=False) + ';\n')
open(os.path.join(H, 'image_urls.txt'), 'w').write('\n'.join(f'{u} {l}' for u, l in urls.items()) + '\n')
print(len(out), 'class B questions,', len(urls), 'images')
