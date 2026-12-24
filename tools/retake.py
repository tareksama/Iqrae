"""More takes, at higher quality, for clips that speech recognition did not understand.
Run: python3 tools/retake.py <supertonic dir> <whisper dir> <wav dir> id=score ..."""
import sys,subprocess
ids=dict(a.split("=") for a in sys.argv[4:]); sys.argv=sys.argv[:4]
import voice as V, soundfile as sf
def put(k,a):
    sf.write(f"{V.wd}/{k}.wav",a,V.SR); subprocess.run(["ffmpeg","-y","-loglevel","error","-i",f"{V.wd}/{k}.wav","-ac","1","-c:a","aac","-b:a","64k","-movflags","+faststart",f"{V.out}/{k}.m4a"],check=True)
for k,old in ids.items():
    x=V.clips[k]; long=len(k)>3 and k[0]=="l"; best=(float(old)+.05,"",None); s=V.strip(x)
    for i in range(9):
        t=[x+".",s+".",x+"، "+x+".",x,s+"!",x+" "+x+".",x+".",s,"حَرْفُ "+x+"."][i] if i not in(2,5,8) else [x+"؟",s+"،",x+"..."][i//3]
        a=V.trim(V.say(t,[.6,.75,.7][i%3] if long else [.75,.85,.95][i%3],16)); h=V.hear(a); q=V.score(x,h)-(max(0,.62-len(a)/V.SR) if long else 0)
        if q>best[0]: best=(q,h,a)
        if q>.99: break
    print("RE",k,s,"|",best[1],"|",round(best[0],2),"new" if best[2] is not None else "kept",flush=True)
    if best[2] is None: continue
    put(k,best[2])
    if long: V.LONGS[k[:3],k[4]]=best; put(k[:5],V.syllable(k[:5],V.clips[k[:5]])[2])
