"""Render every clip with the Piper 'kareem' Arabic voice (needs espeak-ng, ffmpeg, onnxruntime).
Run: python3 tools/voice.py <model dir> [wav dir]"""
import sys,os,re,json,subprocess,unicodedata,numpy as np,soundfile as sf,onnxruntime as ort
sys.path.insert(0,os.path.dirname(__file__)); from content import clips,strip
m=sys.argv[1]; wd=sys.argv[2] if len(sys.argv)>2 else "/tmp/wav"; os.makedirs(wd,exist_ok=True)
out=os.path.join(os.path.dirname(__file__),"../app/src/main/assets/audio"); os.makedirs(out,exist_ok=True)
cfg=json.load(open(m+"/ar_JO-kareem-medium.onnx.json")); ID=cfg["phoneme_id_map"]; SR=22050
import onnx
def load():
    """Expose and floor the model's per-phoneme durations: isolated syllables are otherwise swallowed."""
    g=onnx.load(m+"/ar_JO-kareem-medium.onnx"); G=g.graph
    c=next(n for n in G.node if n.op_type=="Ceil"); o=c.output[0]
    for n in G.node:
        for i,x in enumerate(n.input):
            if x==o: n.input[i]="dur"
    G.node.insert(list(G.node).index(c)+1,onnx.helper.make_node("Max",[o,"min_dur"],["dur"]))
    G.input.append(onnx.helper.make_tensor_value_info("min_dur",onnx.TensorProto.FLOAT,[1,1,None]))
    G.output.append(onnx.helper.make_tensor_value_info("dur",onnx.TensorProto.FLOAT,[1,1,None]))
    return ort.InferenceSession(g.SerializeToString())
net=load(); HOP=256
# espeak mistakes, corrected by hand
FIX={"تَ":"tˈa","يِ":"jˈi","يِي":"jˈiː","سَمَك":"samˈak","هَدِيَّة":"hadˈiːja","خِيَار":"χijˈaːr","سَيَّارَة":"sajjˈaːra","بَارِد":"bˈaːrid"}
def ipa(x):
    if x in FIX: return FIX[x]
    p=subprocess.run(["espeak-ng","-v","ar","-q","--ipa",x],capture_output=True,text=True,check=True).stdout.strip().replace("\n"," ")
    if strip(x).endswith("ة"): p=re.sub(r"\.?t$","",p)
    return p
def phon(x):
    r=""
    for t,p in re.findall(r"([^.!،:]+)([.!،:]?)",x):
        if t.strip(): r+=ipa(t.strip())+{"،":", ",":":": "}.get(p,(p or ".")+" ")
    return r.strip()
SHORT,LONG,CONS=9,12,5   # frames of 11.6 ms per phoneme token
PRE,POST="nˈaqraʔˌu, ",", θˈumma nˈaktub."   # carrier: "we read, X, then we write"
def synth(p,length,noise,clear=False):
    if clear: full=PRE+p+POST; lo=len(unicodedata.normalize("NFD",PRE)); hi=lo+len(unicodedata.normalize("NFD",p)); p=full
    ids=[*ID["^"],*ID["_"]]; mn=[1.,1.]
    ph=unicodedata.normalize("NFD",p)
    for j,c in enumerate(ph):
        v=1. if not clear or not lo<=j<hi or c in "ˈˌ. ,!ˤ\u032a" else float(LONG if c=="ː" else SHORT if c in "aiu" else CONS)
        if clear and j in(lo-1,hi): v=14.   # real silence on both sides of the cut
        ids+=[*ID[c],*ID["_"]]; mn+=[v,2. if clear and v>1 else 1.]
    ids+=ID["$"]; mn+=[1.]
    a,du=net.run(None,{"input":np.array([ids],np.int64),"input_lengths":np.array([len(ids)],np.int64),"scales":np.array([noise,length,0 if clear else noise],np.float32),"min_dur":np.array([[mn]],np.float32)})
    a=a.squeeze()
    if clear:   # cut the word out of its carrier sentence
        t=np.concatenate([[0],np.cumsum(du.squeeze())])*HOP
        a=a[int(t[2+2*lo]-6*HOP):int(t[2+2*hi]+9*HOP)]
    return a
def trim(a):
    n=SR//100; e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)])
    k=np.where(e>max(.008,e.max()*.04))[0]
    return a[max(0,k[0]*n-n*4):min(len(a),k[-1]*n+n*12)]
def recogniser(d):
    import sherpa_onnx as so
    r=so.OfflineRecognizer.from_whisper(encoder=d+"/small-encoder.int8.onnx",decoder=d+"/small-decoder.int8.onnx",tokens=d+"/small-tokens.txt",language="ar",num_threads=2)
    import scipy.signal as ss,difflib
    n=lambda s:"".join({"أ":"ا","إ":"ا","آ":"ا","ة":"ه","ى":"ي"}.get(c,c) for c in strip(s) if c.isalpha())
    def score(a,x):
        a=ss.resample_poly(a/abs(a).max()*.8,320,441).astype("f"); a=np.concatenate([np.zeros(8000,"f"),a,np.zeros(16000,"f")])
        s=r.create_stream(); s.accept_waveform(16000,a); r.decode_stream(s); h=s.result.text.strip()
        return difflib.SequenceMatcher(None,n(x),n(h)).ratio(),h
    return score
if __name__=="__main__":
    score=recogniser(sys.argv[3]) if len(sys.argv)>3 else None   # optional: keep the best-recognised take
    tot=[];weak=[]
    for k,x in clips.items():
        p=phon(x); word=k[:2]=="w_" or len(k)==3
        if k[:2]=="p_": s=synth(p,1.12,.4)
        else:
            p=p.rstrip("."); LONG=12 if word else 20; best=(-1,)
            for i in range(6 if score and word else 1):
                a=trim(synth(p,1.2 if i%2 else 1.3,(.4,.667,.55)[i%3],True))
                q,h=score(a,x) if score and word else (1,"")
                if q>best[0]: best=(q,h,a)
                if q>.99: break
            s=best[2]
            if word: tot.append(best[0]); best[0]<.75 and weak.append((strip(x),best[1],round(best[0],2)))
        s=trim(s); s=s/np.abs(s).max()*.89
        f=int(.02*SR); s[-f:]*=np.linspace(1,0,f); s[:f//4]*=np.linspace(0,1,f//4)
        sf.write(f"{wd}/{k}.wav",s,SR)
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",f"{wd}/{k}.wav","-c:a","aac","-b:a","48k","-movflags","+faststart",f"{out}/{k}.m4a"],check=True)
    print(len(clips),"clips; mean recognition",round(float(np.mean(tot)),3),"weak",weak)
