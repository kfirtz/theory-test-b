"""Merge explanations from stdin (JSON {"id": ["why", "tip"]}) into tools/explanations/<topic>.json.
Usage: python3 tools/add_expl.py <topic> < batch.json"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__))
p = os.path.join(H, 'explanations', sys.argv[1] + '.json')
cur = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
new = json.load(sys.stdin)
cur.update(new)
json.dump(dict(sorted(cur.items(), key=lambda kv: int(kv[0]))), open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(f'{sys.argv[1]}: +{len(new)} -> {len(cur)}')
