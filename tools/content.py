"""Curriculum: letters in teaching order, pictures, reading words, spoken prompts.
Run: python3 tools/content.py <path to @iconify-json/noto/icons.json>  -> app/src/main/assets/js/content.js"""
import json,sys,unicodedata,os
# letter, name, joins to the next letter?, picture words (word, icon), reading words
L=[
("ا","أَلِف",0,[("أَسَد","lion"),("أَرْنَب","rabbit")],[]),
("ب","بَاء",1,[("بَاب","door"),("بَقَرَة","cow"),("بَيْضَة","egg")],["بَاب"]),
("د","دَال",0,[("دَجَاجَة","chicken"),("دَرَّاجَة","bicycle"),("دَوَاء","pill")],["بَاب"]),
("ر","رَاء",0,[("رَجُل","man"),("رِيشَة","feather")],["دَار","بَارِد"]),
("م","مِيم",1,[("مِفْتَاح","key"),("مَوْز","banana"),("مِقَصّ","scissors")],["دَم","رَمَاد"]),
("ل","لَام",1,[("لَيْمُون","lemon"),("لَحْم","cut-of-meat")],["مَال","بَلَد"]),
("ن","نُون",1,[("نَحْلَة","honeybee"),("نَجْمَة","star"),("نَار","fire")],["نَار","لَبَن"]),
("س","سِين",1,[("سَمَكَة","fish"),("سَيَّارَة","automobile"),("سَرِير","bed")],["سَلَام","لِسَان"]),
("ك","كَاف",1,[("كِتَاب","open-book"),("كَلْب","dog"),("كُرْسِيّ","chair")],["سَمَك","كَلَام"]),
("و","وَاو",0,[("وَرْدَة","rose")],["وَلَد","نُور"]),
("ي","يَاء",1,[("يَد","raised-hand")],["يَد","كَبِير"]),
("ت","تَاء",1,[("تُفَّاحَة","red-apple"),("تَاج","crown")],["كِتَاب","تِين"]),
("ج","جِيم",1,[("جَمَل","camel"),("جَزَر","carrot"),("جُبْن","cheese-wedge")],["جَمَل","جَدِيد"]),
("ع","عَيْن",1,[("عِنَب","grapes"),("عَيْن","eye"),("عَسَل","honey-pot")],["عِنَب","عَسَل"]),
("ف","فَاء",1,[("فِيل","elephant"),("فَرَاشَة","butterfly"),("فُطْر","mushroom")],["فِيل","فُول"]),
("ق","قَاف",1,[("قَلَم","pen"),("قَمَر","crescent-moon"),("قَمِيص","t-shirt")],["قَلَم","سُوق"]),
("ح","حَاء",1,[("حِصَان","horse"),("حَلِيب","glass-of-milk"),("حِذَاء","mans-shoe")],["حَلِيب","حِسَاب"]),
("ه","هَاء",1,[("هَاتِف","mobile-phone"),("هَدِيَّة","wrapped-gift")],["هَاتِف","نَهَار"]),
("ش","شِين",1,[("شَمْس","sun"),("شَجَرَة","deciduous-tree"),("شَاحِنَة","delivery-truck")],["شَارِع","شَرَاب"]),
("ص","صَاد",1,[("صَابُون","soap"),("صَارُوخ","rocket"),("صُنْدُوق","package")],["صَابُون","قَمِيص"]),
("ط","طَاء",1,[("طَائِرَة","airplane"),("طَمَاطِم","tomato"),("طَبِيب","man-health-worker")],["طَبِيب","طَرِيق"]),
("ز","زَاي",0,[("زَيْتُون","olive"),("زَرَافَة","giraffe")],["زَبِيب","مِيزَان"]),
("خ","خَاء",1,[("خُبْز","bread"),("خَرُوف","ewe"),("خِيَار","cucumber")],["خِيَار","خَرُوف"]),
("ض","ضَاد",1,[("ضِفْدَع","frog"),("ضَوْء","light-bulb"),("ضِرْس","tooth")],["مَرِيض","حَامِض"]),
("ث","ثَاء",1,[("ثَعْلَب","fox"),("ثُوم","garlic"),("ثَلْج","snowflake")],["ثُوم","ثَلَاث"]),
("ذ","ذَال",0,[("ذُرَة","ear-of-corn"),("ذِئْب","wolf")],["ذَهَب","لَذِيذ"]),
("غ","غَيْن",1,[("غَيْمَة","cloud"),("غَزَال","deer")],["غُرَاب","غَزَال"]),
("ظ","ظَاء",1,[("ظَرْف","envelope")],["نَظِيف","ظَلَام"]),
]
PROMPTS={
"welcome":"أَهْلًا وَسَهْلًا. نَتَعَلَّمُ هُنَا القِرَاءَةَ وَالكِتَابَةَ، خُطْوَةً خُطْوَةً. نَلْمِسُ الدَّائِرَةَ الكَبِيرَةَ لِنَبْدَأْ.",
"warm_line":"نَضَعُ القَلَمَ عَلَى النُّقْطَةِ الخَضْرَاءْ، وَنَتْبَعُ الخَطَّ مِنَ اليَمِينِ إِلَى اليَسَارْ.",
"warm_curve":"الآنَ نَتْبَعُ هَذَا الخَطَّ المُنْحَنِي.",
"home":"نَلْمِسُ الحَرْفَ المُلَوَّنَ لِنَبْدَأَ الدَّرْسْ.",
"listen":"نَسْتَمِعُ إِلَى الحَرْفْ، وَنَنْظُرُ إِلَى الصُّورَةْ.",
"pick_picture":"نَلْمِسُ الصُّورَةَ الَّتِي تَبْدَأُ بِحَرْفْ.",
"pick_letter":"نَلْمِسُ حَرْفْ.",
"shapes":"يَتَغَيَّرُ شَكْلُ الحَرْفِ حَسَبَ مَكَانِهْ: فِي أَوَّلِ الكَلِمَةْ، وَفِي وَسَطِهَا، وَفِي آخِرِهَا.",
"watch":"نَنْظُرُ كَيْفَ نَكْتُبُ الحَرْفْ.",
"trace":"الآنَ نَكْتُبُ فَوْقَ الحَرْفْ، وَنَبْدَأُ مِنَ النُّقْطَةِ الخَضْرَاءْ.",
"alone":"الآنَ نَكْتُبُ الحَرْفَ وَحْدَنَا.",
"forms":"نَكْتُبُ فَوْقَ أَشْكَالِ الحَرْفْ.",
"syllables":"نَلْمِسُ كُلَّ مَقْطَعْ، وَنَسْتَمِعُ إِلَيْهْ، ثُمَّ نُكَرِّرُهُ بِصَوْتٍ عَالٍ.",
"pick_syllable":"نَسْتَمِعُ، ثُمَّ نَلْمِسُ المَقْطَعَ الصَّحِيحْ.",
"read_word":"نَقْرَأُ الكَلِمَةَ بِصَوْتٍ عَالٍ، ثُمَّ نَلْمِسُهَا لِنَسْمَعَهَا.",
"write_word":"الآنَ نَكْتُبُ فَوْقَ الكَلِمَةْ، مِنَ اليَمِينِ إِلَى اليَسَارْ.",
"review":"نُرَاجِعُ الحُرُوفَ الَّتِي تَعَلَّمْنَاهَا.",
"write_name":"نَكْتُبُ فَوْقَ الاِسْمْ، مِنَ اليَمِينِ إِلَى اليَسَارْ.",
"no_name":"نَطْلُبُ مِنْ شَخْصٍ يُسَاعِدُنَا أَنْ يَكْتُبَ الاِسْمَ هُنَا.",
"good1":"أَحْسَنْتُمْ!","good2":"مُمْتَازْ!","good3":"رَائِعْ!",
"again":"نُحَاوِلُ مَرَّةً أُخْرَى.",
"dots":"لَا نَنْسَى النُّقَطْ.",
"done":"مُبَارَكْ! أَكْمَلْنَا الدَّرْسْ.",
}
HAR=[("a","\u064e",""),("u","\u064f",""),("i","\u0650",""),("aa","\u064e","ا"),("uu","\u064f","و"),("ii","\u0650","ي")]
strip=lambda w:"".join(c for c in unicodedata.normalize("NFC",w) if not unicodedata.combining(c))
base=lambda c:{"أ":"ا","إ":"ا","آ":"ا"}.get(c,c)
clips={}
letters=[];seen=set();icons=set();used={}
def wid(w): return "w_"+"_".join("%x"%ord(c) for c in strip(w))
for i,(c,name,join,pics,words) in enumerate(L):
    seen.add(c); k="l%02d"%i
    clips[k]=name
    syl=[]
    for h,m,ext in HAR:
        if c=="ا":
            if ext: continue
            t={"a":"أَ","u":"أُ","i":"إِ"}[h]
        else: t=c+m+ext
        clips[f"{k}_{h}"]=t; syl.append({"t":t,"a":f"{k}_{h}"})
    P=[]
    for w,ic in pics:
        assert base(strip(w)[0])==c,(w,c)
        assert ic not in used,ic
        used[ic]=w; icons.add(ic); clips[wid(w)]=w; P.append({"w":w,"icon":ic,"a":wid(w)})
    W=[]
    for w in words:
        bad=[x for x in strip(w) if base(x) not in seen]
        assert not bad,(c,w,bad)
        clips[wid(w)]=w; W.append({"w":w,"a":wid(w)})
    letters.append(dict(id=i,c=c,name=name,a=k,join=bool(join),pics=P,words=W,syl=syl))
assert len({x["c"] for x in letters})==28
for k,v in PROMPTS.items(): clips["p_"+k]=v
if __name__=="__main__":
    src=json.load(open(sys.argv[1])); S={}
    for ic in sorted(icons):
        r=src["icons"].get(ic) or src["icons"].get(src.get("aliases",{}).get(ic,{}).get("parent",""))
        if not r: print("MISSING ICON",ic); continue
        S[ic]=r["body"]
    out=os.path.join(os.path.dirname(__file__),"../app/src/main/assets/js/content.js")
    j=lambda o:json.dumps(o,ensure_ascii=False,separators=(",",":"))
    open(out,"w").write("// Generated by tools/content.py\nvar LETTERS="+j(letters)+";\nvar CLIPS="+j(clips)+";\nvar ICONS="+j(S)+";\n")
    print(len(letters),"letters",len(clips),"clips",len(S),"icons",os.path.getsize(out))
