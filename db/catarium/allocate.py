"""Build a reproducible synthetic roster from Excel group totals. Needs highspy 1.16.1."""
import json, random
from pathlib import Path
import highspy

root = Path(__file__).parent
data = json.loads((root / 'source.json').read_text())
parties, ministries = data['parties'], data['ministries']
rng = random.Random(361)
people = [dict(party=i, ministries=[]) for i,r in enumerate(parties) for _ in range(r[1])]
N = len(people)
assert N == 361
# Memberships are not individual records in the workbook. Allow shared appointments.
indices = list(range(N))
rng.shuffle(indices)
for k,r in enumerate(ministries):
    pool = [j for j in indices[:145] if len(people[j]['ministries']) < 3]
    rng.shuffle(pool)
    selected = pool[:round(r[1]*.62)]
    selected += rng.sample([j for j in indices[145:] if not people[j]['ministries']], r[1]-len(selected))
    for j in selected:
        people[j]['ministries'].append(k)

groups = [(r,[j for j,p in enumerate(people) if p['party']==i]) for i,r in enumerate(parties)]
groups += [(r,[j for j,p in enumerate(people) if i in p['ministries']]) for i,r in enumerate(ministries)]
for fields in [[2],[3],[4,5,6,7],[8],[9],[10,11,12,13],[14,16,17,18,19,20,21],[22],[23],[24],[25],[26]]:
    h = highspy.Highs()
    h.silent()
    h.setOptionValue('threads',1)
    h.setOptionValue('time_limit',25)
    x = {i:h.addBinaries(N) for i in fields}
    for r,ids in groups:
        for i in fields:
            h.addConstr(h.qsum(x[i][j] for j in ids)==r[i])
    if len(fields)>1:
        for j in range(N):
            if fields[0]==14:
                h.addConstr(h.qsum(x[i][j] for i in fields[1:]) <= x[14][j])
            else:
                h.addConstr(h.qsum(x[i][j] for i in fields)==1)
    h.run()
    print(fields,h.getModelStatus(),flush=True)
    assert h.getSolution().value_valid
    for i in fields:
        for j,p in enumerate(people):
            if round(h.val(x[i][j])):
                p.setdefault('flags',[]).append(i)
    for r,ids in groups:
        for i in fields:
            assert sum(i in people[j].get('flags',[]) for j in ids)==r[i]
(root/'allocation.json').write_text('[\n'+',\n'.join(json.dumps(p) for p in people)+'\n]\n')
