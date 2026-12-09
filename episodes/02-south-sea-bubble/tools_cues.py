"""Find cue times (seconds into each scene's audio) from word timestamps, write render/timeline.js and audio/cues.json."""
import json, re, subprocess
A = 'audio'
W = json.load(open(f'{A}/times.json'))
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower().replace('’', "'"))
SPEC = {
 's1': dict(newton='the smartest', makes='He makes money', sells='He sells', watches='Then he watches', buysBack='and buys back', fortune="By the end of the year", line='At the end of this video', why='and why he', step='But first, step', deciding="isn't the one", you='You are', welcome='Welcome to', choices='You make the', history='History tells'),
 's2': dict(debt='buried in debt', millions='Tens of millions', card='Think of it', company='Enter the South', paper='On paper', slave='In reality', offer='makes the government', give='Give us your', how="Here's how", swap='can swap', catch="And here's the catch", higher='The higher', keeps='the more it keeps', goal='So the company', push='Push'),
 's3': dict(fiction='From here', edmund='Your name is', silk='You run', saved='Over ten years', house='Enough to buy', family='Or to keep', jan="It's January", noExchange="There's no stock", alley='Shares are traded', coffee='For the price', talking='And this winter', leans='The man next', whisper='If Parliament approves', ministers='I hear even', true='And that part', shares='Shares were quietly', inquiry='A parliamentary', decision='Decision one', optA='put part', optB='wait and watch', pause='Pause the video', aorb='tell me in the comments'),
 's4': dict(bought="Let's say you bought", april='In April', endApril='End of April', endMay='End of May', endJune='By the end of June', hundred='Every hundred', eight='around eight hundred', packed='Exchange Alley is', dukes='Dukes stand', fortunes='Fortunes are made', paris='Across the Channel', millionaire='millionaire', newton='And remember Newton', sells='he sells his', smart='Smart', stop="But the price doesn't", friends='His friends', watching='And Newton keeps', june='In June', twice='Twice what', turn="Now it's your turn", decision='Decision two', optA='sell, and lock', optB='It could go'),
 's5': dict(hold="Let's say you hold", alone='not alone', companies='new companies', real='Some were real', wheel='a wheel for', famous='most famous', advert='A man advertises', sells='He sells shares', vanish='and disappears', myth='Myth or fact', vague='Historians have found', act='In June, Parliament', twist="here's the twist", kill='To kill off', neighbour='has borrowed money', carriage="He's already", decision='Decision three', optA='borrow money and buy', optB='stick with'),
 's6': dict(top='At the top', slip='In August', slow='Slowly at first', sept='Then, in September', sell='Sell', buy='someone has to buy', nobody='And there is nobody', sword='one of the company', december='By December', less='Less than it', silent='The same coffee', carriages='The carriages', millionaires='The new millionaires', held='If you held', borrowed='But if you borrowed', gone='Gone'),
 's7': dict(what='So what really', inquiry='Parliament opened', aislabie='The Chancellor', tower='locked in the', walpole='Robert Walpole', surprise="here's what surprises", collapse="Britain didn't", artists='Artists mocked', stuck='the name stuck', newton='And Newton', niece='According to his niece', argue='Historians still', line='And the famous line', quote='I can calculate', madness='the madness', problem='The problem', isnt="It probably isn't", fits='But it survives'),
 's8': dict(what='But what if', smart="You'd have done", hardest='Sometimes the hardest', stopping="It's stopping"),
 's9': dict(change='The companies change', feeling='But that feeling', ask='So next time', worth='And what is it', choose='Which did you', next='Next time, we go', amsterdam='Amsterdam', subscribe='Subscribe'),
}
def find(scene, phrase, after=0.0):
    ws = W[scene]; p = [norm(x) for x in phrase.split()]
    for i in range(len(ws)):
        if ws[i][1] < after - 0.01: continue
        if all(i + k < len(ws) and norm(ws[i + k][0]).startswith(p[k]) for k in range(len(p))):
            return round(ws[i][1], 2)
    raise SystemExit(f'cue not found: {scene} {phrase!r}')
CUES = {}
for sc, spec in SPEC.items():
    CUES[sc] = {}; last = 0.0
    for name, ph in spec.items():
        CUES[sc][name] = find(sc, ph, last); last = CUES[sc][name]
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
SEG = [  # id, gap before, hold after, chapter title
 ('s1', 0.6, 0.4, None), ('s2', 1.6, 0.0, 'I · KNOW YOUR WORLD'), ('s3', 1.6, 6.0, 'II · EXCHANGE ALLEY'),
 ('s4', 1.4, 6.0, 'III · THE RISE'), ('s5', 1.4, 6.0, 'IV · THE MADNESS'), ('s6', 1.6, 0.8, 'V · THE FALL'),
 ('s7', 1.6, 0.0, 'VI · MYTH vs. RECORD'), ('s8', 1.6, 0.0, 'ALTERNATE ENDING'), ('s9', 1.2, 0.0, 'VII · TODAY')]
segs = []; t = 0.0
for sid, gap, hold, ch in SEG:
    d = round(dur(f'{A}/{sid}.mp3'), 2)
    s = dict(id=sid, dur=d, gap=gap, hold=hold, chapter=ch, **{'from': round(t, 3)}); s['start'] = round(t + gap, 3); s['end'] = round(s['start'] + d, 3); s['to'] = round(s['end'] + hold, 3)
    segs.append(s); t = s['to']
END = 16.5
TOTAL = round(t + END, 2)
segs.append(dict(id='end', dur=END, gap=0, hold=0, chapter=None, **{'from': round(t, 3)}, start=round(t, 3), end=TOTAL, to=TOTAL))
json.dump(dict(seg={s['id']: s for s in segs}, cues=CUES, total=TOTAL), open(f'{A}/cues.json', 'w'), indent=1)
open('render/timeline.js', 'w').write(
 '// generated by tools_cues.py\nconst FPS = 30;\nconst SEGMENTS = ' + json.dumps(segs) + ';\nconst TOTAL = ' + str(TOTAL) +
 ';\nconst CUES = ' + json.dumps(CUES, indent=1) + ';\nif (typeof module !== "undefined") module.exports = { FPS, SEGMENTS, CUES, TOTAL };\n')
print('TOTAL', TOTAL, '=', f'{int(TOTAL//60)}:{TOTAL%60:04.1f}')
for s in segs: print(s['id'], s['from'], s['start'], s['dur'])
