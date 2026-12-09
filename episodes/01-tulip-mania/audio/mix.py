"""Build the final audio mix (voiceover + music bed with ducking + SFX) with ffmpeg."""
import json, subprocess, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open('times.json'))
S, Q = T['seg'], T['cues']
TOTAL = 420.0
def at(scene, cue): return S[scene]['start'] + Q[scene][cue]

inputs, filters, labels = [], [], []
def add_input(path):
    inputs.extend(['-i', path]); return len(inputs) // 2 - 1

# --- voiceover ---
vo_labels = []
for sid in ['s1', 's2', 's3', 's4', 's5', 's6', 's6b', 's7', 's8']:
    i = add_input(f'{sid}.mp3')
    d = int(S[sid]['start'] * 1000)
    filters.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={d}|{d},volume=1.0[vo_{sid}]')
    vo_labels.append(f'[vo_{sid}]')
filters.append(f"{''.join(vo_labels)}amix=inputs={len(vo_labels)}:normalize=0,apad=whole_dur={TOTAL}[vo_raw]")
filters.append('[vo_raw]asplit=2[vo][vo_sc]')

# --- music: loop 180s track with crossfades to cover 420s, then automate volume ---
m = add_input('music1.mp3')
filters.append(f'[{m}:a]aresample=48000,aformat=channel_layouts=stereo,asplit=3[m1][m2][m3]')
filters.append('[m1][m2]acrossfade=d=6:c1=tri:c2=tri[m12]')
filters.append('[m12][m3]acrossfade=d=6:c1=tri:c2=tri[mloop]')
# silence windows: the auction "nobody bids" moment and the crash
quiet = [
    (at('s5', 'price') - 0.5, at('s5', 'collapse') - 0.3),   # tension: music drops out at the auction
]
crash_lo = (at('s5', 'collapse') + 2.5, S['s5']['end'])     # low, sombre after the crash
expr = '1'
for a, b in quiet:
    expr = f"if(between(t,{a:.2f},{b:.2f}),0.05,{expr})"
expr = f"if(between(t,{crash_lo[0]:.2f},{crash_lo[1]:.2f}),0.45,{expr})"
filters.append(f"[mloop]atrim=0:{TOTAL},asetpts=N/SR/TB,volume='{expr}':eval=frame,volume=0.30,"
               f"afade=t=in:st=0:d=2,afade=t=out:st={TOTAL-4}:d=4[mvol]")
# duck music under the voice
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
    d = max(0, int(t * 1000))
    lab = f'sfx{len(sfx)}'
    chain += f',volume={vol},adelay={d}|{d}[{lab}]'
    filters.append(chain); sfx.append(f'[{lab}]')

for sid in ['s2', 's3', 's4', 's5', 's6', 's6b', 's7', 's8']:
    place('sfx/whoosh.mp3', S[sid]['from'] + 0.05, 0.35)
place('sfx/coins.mp3', at('s1', 'wages'), 0.5)
place('sfx/coins.mp3', at('s3', 'saved'), 0.45)
place('sfx/coins.mp3', at('s4', 'six'), 0.5)
place('sfx/coins.mp3', at('s4', 'five'), 0.55)
place('sfx/tavern.mp3', at('s3', 'winter'), 0.22, dur=at('s3', 'decision') - at('s3', 'winter'), fade_in=1.5, fade_out=2.0, loop=True)
place('sfx/wind.mp3', at('s3', 'windhandel'), 0.35)
place('sfx/tick.mp3', at('s3', 'aorb') + 1.0, 0.55)
place('sfx/tick.mp3', at('s4', 'optB') + 2.6, 0.55)
place('sfx/gavel.mp3', at('s5', 'price') - 0.2, 0.6)
place('sfx/boom.mp3', at('s5', 'collapse') - 0.3, 0.7)
place('sfx/wind.mp3', at('s5', 'blown') - 0.4, 0.45)
place('sfx/whoosh.mp3', S['end']['from'], 0.3)

filters.append(f"[vo][music]{''.join(sfx)}amix=inputs={2+len(sfx)}:normalize=0,atrim=0:{TOTAL},"
               f"loudnorm=I=-14:TP=-1.5:LRA=11[out]")
cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(filters),
       '-map', '[out]', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', 'final_mix.m4a']
subprocess.run(cmd, check=True)
print('ok')
