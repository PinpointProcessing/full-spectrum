"""Pack gen_live.py's takes into the game: the best take of each line by check_zonos.py's score (the earlier take on a tie).
The pilot's lines become his whole file (PL3.mp3: renamed again, so a copy of PL2.mp3 a browser kept can't be read with the new
offsets) and the scout gets a file of his own (SC.mp3); for the squad and the hostile the new lines go into a small file of
their own beside the old one (A1-v135.mp3 ...), each clip's entry naming it as its fourth item (voice.js's spriteBuf), so the old
files and their offsets are left exactly as they were. Packing again replaces what an earlier run of this script put there.
Run with the venv that has lameenc (ffmpeg on the path):  python pack_live.py CACHE ../../sounds/voice"""
import json,os,subprocess,sys,numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,'.')
from voicelib import tidy,mp3_of,SR,PAD
CACHE,OUT=sys.argv[1],sys.argv[2];TAG='v135';man=json.load(open(OUT+'/manifest.json'))
RADIO=('A1','A2','B1','B2','PL')   # (heard over a radio: 24 kbps is plenty; out loud 40)
SHOUT={'shout','fear','shaken'};QUIET={'quiet'}
def load(f):   # 44.1 kHz from Zonos to the game's 24 kHz, as floats
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,dtype=np.float32)
for sp in sorted(os.listdir(CACHE)):
    d=f'{CACHE}/{sp}'
    if not os.path.exists(f'{d}/meta.json'):continue
    meta=json.load(open(f'{d}/meta.json'));sc=json.load(open(f'{d}/scores.json')) if os.path.exists(f'{d}/scores.json') else {}
    kbps=24 if sp in RADIO else 40;blob=bytearray();clips={};secs=0;picks=[]
    for key,mt in meta.items():
        tk=mt['takes']
        if not tk:continue
        f=max(tk,key=lambda t:sc.get(t,{}).get('score',.5)-tk.index(t)*.001)
        a=tidy(load(f'{d}/{f}'),mt['style'] in SHOUT,mt['style'] in QUIET);dur=len(a)/SR+2*len(PAD)/SR;b=mp3_of(a,kbps)
        clips[key]=[len(blob),len(b),round(dur,3)];blob+=b;secs+=dur;picks.append((key,f,sc.get(f,{}).get('score')))
    if sp in ('PL','SC'):   # (a whole file of his own)
        fn={'PL':'PL3.mp3','SC':'SC.mp3'}[sp];ref={'PL':'PL3','SC':'SC'}[sp]
        who={'PL':"Kilo Relay's helicopter pilot",'SC':"Kilo Relay's dying scout"}[sp]
        old=man['speakers'].get(sp)
        if old and old['file']!=fn and os.path.exists(f"{OUT}/{old['file']}"):os.remove(f"{OUT}/{old['file']}")
        man['speakers'][sp]={'file':fn,'voice':f'Zonos v0.1, voice from refs/{ref}.flac ({who}; a LibriSpeech reader, tools/voices/mkref_libri.py)','clips':clips}
    else:   # (beside the old file: the old clips untouched, the new ones point into the new file)
        fn=f'{sp}-{TAG}.mp3';S=man['speakers'][sp]
        for k in [k for k,c in S['clips'].items() if len(c)>3 and c[3]==fn]:del S['clips'][k]
        for k,c in clips.items():S['clips'][k]=c+[fn]
    open(f'{OUT}/{fn}','wb').write(bytes(blob))
    print(sp,fn,len(clips),'lines',round(secs,1),'s',round(len(blob)/1024),'KB',flush=True)
    for key,f,s in picks:print('   ',key,f,s)
json.dump(man,open(OUT+'/manifest.json','w'),separators=(',',':'))
