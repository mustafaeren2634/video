"""Map scene time between the current narration take and the reference take
that render.py's animation timings were authored against."""
import numpy as np
from cues import CUES, CUES_REF, VO_REF
import json, os
_TL = {s["id"]: s for s in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "timeline.json")))}

def _anchors(sid):
    new, old = [0.0], [0.0]
    for (_, a, b), (_, ra, rb) in zip(CUES[sid], CUES_REF[sid]):
        for x, y in ((a, ra), (b, rb)):
            if x > new[-1] + 1e-3 and y > old[-1] + 1e-3:
                new.append(x); old.append(y)
    vn, vr = _TL[sid]["vo_dur"], VO_REF[sid]
    if vn > new[-1] + 1e-3 and vr > old[-1] + 1e-3:
        new.append(vn); old.append(vr)
    return np.array(new), np.array(old)

_A = {sid: _anchors(sid) for sid in CUES}

def to_ref(sid, t):
    n, o = _A[sid]
    if t <= 0: return t
    if t >= n[-1]: return o[-1] + (t - n[-1])
    return float(np.interp(t, n, o))

def from_ref(sid, t):
    n, o = _A[sid]
    if t <= 0: return t
    if t >= o[-1]: return n[-1] + (t - o[-1])
    return float(np.interp(t, o, n))
