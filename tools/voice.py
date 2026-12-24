"""Render every clip with Supertonic 3 (sherpa-onnx) and keep the take that speech recognition understands best.
Run: python3 tools/voice.py <supertonic dir> <whisper dir> [wav dir] [clip id prefix]"""
import sys,os,subprocess,difflib,numpy as np,soundfile as sf,sherpa_onnx as so,scipy.signal as ss
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from content import clips,strip
d,w=sys.argv[1]+"/",sys.argv[2]+"/small-"; wd=sys.argv[3] if len(sys.argv)>3 else "/tmp/wav3"; pre=sys.argv[4] if len(sys.argv)>4 else ""
os.makedirs(wd,exist_ok=True); out=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../app/src/main/assets/audio")
VOICE=0
T=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(d+"duration_predictor.int8.onnx",d+"text_encoder.int8.onnx",d+"vector_estimator.int8.onnx",d+"vocoder.int8.onnx",d+"tts.json",d+"unicode_indexer.bin",d+"voice.bin"),num_threads=2)))
R=so.OfflineRecognizer.from_whisper(encoder=w+"encoder.int8.onnx",decoder=w+"decoder.int8.onnx",tokens=w+"tokens.txt",language="ar",num_threads=2)
SR=T.sample_rate
def say(x,speed,steps=10):
    g=so.GenerationConfig(); g.sid=VOICE; g.speed=speed; g.num_steps=steps; g.extra={"lang":"ar"}
    return np.array(T.generate(x,g).samples,dtype="f")
def hear(a):
    a=ss.resample_poly(a,160,SR//100).astype("f"); a=np.concatenate([np.zeros(6000,"f"),a,np.zeros(12000,"f")])
    s=R.create_stream(); s.accept_waveform(16000,a); R.decode_stream(s); return s.result.text.strip()
norm=lambda s:"".join({"أ":"ا","إ":"ا","آ":"ا","ة":"ه","ى":"ا"}.get(c,c) for c in strip(s) if c.isalpha())
def score(x,h): return difflib.SequenceMatcher(None,norm(x),norm(h)).ratio()
def trim(a):
    n=SR//100; e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]); k=np.where(e>e.max()*.03)[0]
    a=a[max(0,k[0]*n-n*5):min(len(a),k[-1]*n+n*14)].copy(); a*=.89/np.abs(a).max(); f=SR//40; a[-f:]*=np.linspace(1,0,f); a[:f//4]*=np.linspace(0,1,f//4); return a
def variants(k,x):
    if k[:2]=="p_": return [(x,.95),(x,.9),(x,1.)]
    return [(x+".",.85),(x,.8),(x+"!",.85),(strip(x)+".",.8),(x+".",.95)]
def vowel_start(a):   # where the vowel begins: low-frequency energy rises
    lo=ss.sosfilt(ss.butter(4,[150,1000],"band",fs=SR,output="sos"),a); n=SR//100; e=np.array([np.sqrt((lo[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)])
    return int(np.argmax(e>e.max()*.45))*n
LONGS={}
def syllable(k,x):
    """Long syllables are held; the short one is the same sound cut early, so only the length differs, as it should."""
    c,h=k[:3],k[4]
    if (c,h) not in LONGS:
        t=clips[c+"_"+h]; t=t+{"a":"ا","u":"و","i":"ي"}[h] if c!="l00" else {"a":"آ","u":"أُو","i":"إِي"}[h]; best=(-1,)
        for v,sp in ((t+".",.62),(t+"!",.62),(strip(t)+".",.6),(t,.7),(t+"،",.62)):
            a=trim(say(v,sp)); hd=hear(a); q=score(t,hd)-max(0,.62-len(a)/SR)
            if q>best[0]: best=(q,hd,a)
            if q>.99: break
        LONGS[c,h]=best
    q,hd,a=LONGS[c,h]
    if k[-2]=="_":
        e=min(len(a),vowel_start(a)+int(.2*SR)); a=a[:e].copy(); f=int(.07*SR); a[-f:]*=np.cos(np.linspace(0,np.pi/2,f)); a=np.concatenate([a,np.zeros(SR//20,"f")])
    return q,hd,a
if __name__=="__main__":
    log=[]
    for k,x in clips.items():
        if not k.startswith(pre): continue
        if os.path.exists(f"{wd}/{k}.wav") and os.path.exists(f"{out}/{k}.m4a"): continue   # resume
        if len(k)>3 and k[0]=="l": best=syllable(k,x); V=[]
        else: best=(-1,); V=variants(k,x)
        for t,sp in V:
            a=trim(say(t,sp)); h=hear(a); q=score(x,h)
            if q>best[0]: best=(q,h,a)
            if q>.99: break
        sf.write(f"{wd}/{k}.wav",best[2],SR); log.append((k,round(best[0],2)))
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",f"{wd}/{k}.wav","-ac","1","-c:a","aac","-b:a","64k","-movflags","+faststart",f"{out}/{k}.m4a"],check=True)
        print("CLIP",k,strip(x)[:40],"|",best[1][:40],"|",round(best[0],2),round(len(best[2])/SR,2),flush=True)
    for n,f in (("prompts",lambda k:k[0]=="p"),("words",lambda k:k[0]=="w"),("names",lambda k:len(k)==3),("syllables",lambda k:len(k)>3 and k[0]=="l")):
        v=[q for k,q in log if f(k)]; v and print("MEAN",n,round(float(np.mean(v)),3),len(v))
