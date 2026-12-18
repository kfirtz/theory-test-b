"""Print class-B questions of one topic that have no explanation yet, compactly, for writing explanations.
Usage: python3 tools/dump_topic.py <topic> [start] [count]   (* marks the official correct answer)"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..')
s = open(os.path.join(R, 'data/questions.js'), encoding='utf-8').read(); Q = json.loads(s[s.index('['):s.rindex(']') + 1])
e = open(os.path.join(R, 'data/explanations.js'), encoding='utf-8').read(); E = json.loads(e[e.index('{'):e.rindex('}') + 1])
topic = sys.argv[1]; start = int(sys.argv[2]) if len(sys.argv) > 2 else 0; n = int(sys.argv[3]) if len(sys.argv) > 3 else 9999
todo = [q for q in Q if q['topic'] == topic and str(q['id']) not in E]
for q in todo[start:start + n]:
    print(f"{q['id']}{' [IMG ' + q['image'] + ']' if q['image'] else ''} {q['text']}")
    for k, o in enumerate(q['options']): print(f"  {'*' if k == q['answer'] else ' '}{'ABCD'[k]} {o}")
print(f'-- {len(todo[start:start + n])} of {len(todo)} remaining in {topic}', file=sys.stderr)
