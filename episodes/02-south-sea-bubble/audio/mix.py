"""Episode 2 audio mix: voiceover + music bed (ducked, automated) + SFX, via ffmpeg."""
import json, subprocess, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open('cues.json'))
S, Q = T['seg'], T['cues']
TOTAL = T['total']
def at(scene, cue): return S[scene]['start'] + Q[scene][cue]

inputs, filters = [], []
def add_input(path):
    inputs.extend(['-i', path]); return len(inputs) // 2 - 1

# --- voiceover ---
vo = []
for sid in ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']:
    i = add_input(f'{sid}.mp3'); d = int(S[sid]['start'] * 1000)
    filters.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={d}|{d}[vo_{sid}]')
    vo.append(f'[vo_{sid}]')
filters.append(f"{''.join(vo)}amix=inputs={len(vo)}:normalize=0,apad=whole_dur={TOTAL}[vo_raw]")
filters.append('[vo_raw]asplit=2[vo][vo_sc]')

# --- music: loop the 180 s track to cover the episode, then automate volume ---
m = add_input('music2.mp3')
filters.append(f'[{m}:a]aresample=48000,aformat=channel_layouts=stereo,asplit=3[m1][m2][m3]')
filters.append('[m1][m2]acrossfade=d=6:c1=tri:c2=tri[m12]')
filters.append('[m12][m3]acrossfade=d=6:c1=tri:c2=tri[mloop]')
# piecewise volume (later entries win): build from the base outward
quiet_from, quiet_to = at('s6', 'top') - 0.3, at('s6', 'sept') + 0.2   # total silence + ticking before the crash
rules = [
    (0, S['s1']['end'], 0.35),                     # hook: drone carries it, music low
    (S['s1']['end'] - 4.5, S['s2']['from'], 0.85), # ident sting
    (S['s4']['from'], S['s6']['from'], 1.15),      # the rise and the madness: music forward
    (S['s6']['from'], quiet_from, 0.6),
    (quiet_from, quiet_to, 0.0),
    (quiet_to + 2.5, S['s8']['from'], 0.45),       # after the crash: low, sombre
    (S['s8']['from'], TOTAL, 0.8),
]
expr = '0.7'
for a, b, v in rules:
    expr = f"if(between(t,{a:.2f},{b:.2f}),{v},{expr})"
filters.append(f"[mloop]atrim=0:{TOTAL},asetpts=N/SR/TB,volume='{expr}':eval=frame,volume=0.28,"
               f"afade=t=in:st=0:d=3,afade=t=out:st={TOTAL-4:.2f}:d=4[mvol]")
filters.append('[mvol][vo_sc]sidechaincompress=threshold=0.03:ratio=8:attack=40:release=500:makeup=1[music]')

# --- SFX ---
sfx = []
def place(path, t, vol=0.6, dur=None, fade_in=0.0, fade_out=0.0, loop=False):
    i = add_input(path)
    chain = f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo'
    if loop: chain += ',aloop=loop=-1:size=2e9'
    if dur: chain += f',atrim=0:{dur:.2f},asetpts=N/SR/TB'
    if fade_in: chain += f',afade=t=in:st=0:d={fade_in}'
    if fade_out and dur: chain += f',afade=t=out:st={dur-fade_out:.2f}:d={fade_out}'
    d = max(0, int(t * 1000)); lab = f'sfx{len(sfx)}'
    chain += f',volume={vol},adelay={d}|{d}[{lab}]'
    filters.append(chain); sfx.append(f'[{lab}]')

# hook
place('sfx/drone.mp3', 0.3, 0.35, dur=at('s1', 'welcome') - 0.3, fade_in=2.0, fade_out=1.5, loop=True)
place('sfx/coins.mp3', at('s1', 'sells') + 0.2, 0.4)
place('sfx/boom.mp3', at('s1', 'fortune') - 0.05, 0.7)          # shake #1
place('sfx/whoosh.mp3', at('s1', 'welcome') - 0.3, 0.4)
# chapter transitions
for sid in ['s2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']:
    place('sfx/whoosh.mp3', S[sid]['from'] + 0.05, 0.32)
# world
place('sfx/coins.mp3', at('s2', 'debt'), 0.35)
place('sfx/gavel.mp3', at('s2', 'card') + 0.9, 0.35)             # OVERDUE stamp
place('sfx/coins.mp3', at('s3', 'saved'), 0.4)
place('sfx/tavern.mp3', at('s3', 'alley'), 0.16, dur=at('s3', 'coffee') - at('s3', 'alley'), fade_in=1.5, fade_out=1.0, loop=True)
place('sfx/coffee.mp3', at('s3', 'coffee') - 0.3, 0.26, dur=at('s3', 'decision') - at('s3', 'coffee'), fade_in=1.0, fade_out=2.0, loop=True)
place('sfx/gavel.mp3', at('s3', 'inquiry') + 0.8, 0.35)          # EXPOSED stamp
# the rise
for c in ['endApril', 'endMay', 'endJune', 'eight']:
    place('sfx/coins.mp3', at('s4', c), 0.45)
place('sfx/coffee.mp3', at('s4', 'packed') - 0.2, 0.3, dur=at('s4', 'paris') - at('s4', 'packed'), fade_in=0.5, fade_out=1.5, loop=True)
place('sfx/coins.mp3', at('s4', 'sells'), 0.4)
# the madness
place('sfx/wind.mp3', at('s5', 'vanish'), 0.4)
place('sfx/gavel.mp3', at('s5', 'myth'), 0.35)
place('sfx/gavel.mp3', at('s5', 'act') + 1.5, 0.45)              # royal seal
place('sfx/coins.mp3', at('s5', 'neighbour'), 0.4)
# decisions: countdown ticks (match decisionScreen countFrom in scenes.js)
place('sfx/tick.mp3', at('s3', 'aorb') + 1.0, 0.5, dur=5.0, fade_out=0.3)
place('sfx/tick.mp3', at('s4', 'optB') + 2.0, 0.5, dur=5.0, fade_out=0.3)
place('sfx/tick.mp3', at('s5', 'optB') + 1.5, 0.5, dur=5.0, fade_out=0.3)
# the fall: silence + ticking clock, then the drop
place('sfx/tick.mp3', quiet_from + 0.2, 0.55, dur=quiet_to - quiet_from - 0.2, loop=True, fade_in=0.4)
place('sfx/boom.mp3', at('s6', 'sept') - 0.05, 0.9)               # shake #2
place('sfx/tavern.mp3', at('s6', 'sept') + 1.4, 0.3, dur=at('s6', 'sword') - at('s6', 'sept') - 1.4, fade_in=0.3, fade_out=1.0, loop=True)
place('sfx/gavel.mp3', at('s6', 'sword') + 1.6, 0.45)
place('sfx/wind.mp3', at('s6', 'silent'), 0.3)
place('sfx/gavel.mp3', at('s6', 'borrowed') + 0.5, 0.6)          # knock on the door (shake #3)
place('sfx/boom.mp3', at('s6', 'gone') - 0.05, 0.55)
# record
place('sfx/gavel.mp3', at('s7', 'tower'), 0.4)
place('sfx/wind.mp3', at('s7', 'stuck') + 3.5, 0.35)              # bubble pop
place('sfx/gavel.mp3', at('s7', 'problem'), 0.45)
place('sfx/whoosh.mp3', S['end']['from'], 0.3)

filters.append(f"[vo][music]{''.join(sfx)}amix=inputs={2+len(sfx)}:normalize=0,atrim=0:{TOTAL},"
               f"loudnorm=I=-14:TP=-1.5:LRA=11[out]")
cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(filters),
       '-map', '[out]', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', 'final_mix.m4a']
subprocess.run(cmd, check=True)
print('ok')
