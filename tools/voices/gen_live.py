"""The live missions' lines that were words only or a machine voice (Bryan, after v125: "remind me of the new recorded scripts";
after Version 173: "Let's use the rerecorded audio"): Kilo Relay's pilot and dying scout and the answer to him, Depot 9's alarm,
the talk on the train and both endings at the cold car. Made with Zonos like the rest (several takes each into a cache that
check_zonos.py scores); add_lines.py puts the best on the end of the squad's and the hostile's files, and the pilot's and the
scout's go into files of their own (pack_live.py). The squad keep their own references (refs/A1.flac ...); the pilot and the scout
are new voices copied from two LibriSpeech readers (refs/PL3.flac, refs/SC.flac: recorded people, not a voice model, so they
don't come out robotic; mkref_libri.py, credits in sounds/CREDITS.md). Run as gen_zonos.py is run (its venv and environment):
  python gen_live.py CACHE [takes] [speakers, e.g. PL,SC] [--keys k1,k2] [--ref NAME] (--ref: another reference for a try)"""
import json,os,re,sys,time,zlib,torch,torchaudio
os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,'.')
from zonos.model import Zonos
from zonos.conditioning import make_cond_dict
args=[a for a in sys.argv[1:] if not a.startswith('--')]
opt=lambda k:sys.argv[sys.argv.index(k)+1] if k in sys.argv else None
CACHE=args[0];NT=int(args[1]) if len(args)>1 else 2;ONLY=args[2].split(',') if len(args)>2 else None
KEYS=opt('--keys').split(',') if opt('--keys') else None;REF=opt('--ref')
#             happiness sadness disgust fear surprise anger other neutral, pitch range, speaking rate (phonemes/s)
STYLE={'calm':  ([.05,.00,.00,.00,.00,.05,.10,.60], 45,14.),
       'firm':  ([.00,.00,.00,.00,.05,.15,.15,.65], 40,14.),   # (gen_road.py's leader: steady, decided)
       'dry':   ([.35,.15,.10,.00,.05,.00,.20,.20], 60,14.),   # (gen_zonos.py's banter)
       'quiet': ([.00,.00,.00,.40,.00,.10,.10,.30], 40,13.),
       'pain':  ([.00,.40,.10,.30,.30,.45,.00,.00],120,17.),
       'fear':  ([.00,.35,.00,.50,.25,.15,.00,.10], 90,16.),
       'shout': ([.00,.00,.00,.35,.25,.60,.05,.00],110,18.),
       'somber':([.00,.35,.00,.05,.00,.00,.15,.45], 35,13.),   # (tired, quiet: the dead, the lab left behind)
       'gentle':([.05,.20,.00,.10,.00,.00,.10,.55], 40,13.),   # (to a dying man, to the bitten one)
       'tense': ([.00,.05,.00,.30,.00,.05,.10,.50], 40,13.),   # (careful at the cold car's door)
       'shaken':([.00,.15,.00,.35,.30,.10,.05,.05], 80,15.),   # (just after it bit him)
       'proud': ([.30,.00,.00,.00,.25,.00,.15,.30], 55,14.),   # (a gun he's never seen)
       'pilot': ([.05,.00,.00,.00,.00,.05,.15,.75], 50,15.),   # (a pilot over the intercom: calm, brisk)
       'weak':  ([.00,.45,.00,.15,.00,.00,.15,.25], 30,11.)}   # (the scout, dying: slow, low, not a whisper; Bryan doesn't like breathy voices)
N={'A1':'Reyes','A2':'Kowalski','B1':'Hayes','B2':'Okafor'}
EASY="Easy. Stay with me. We'll get you out of here."
L=[('PL','heli_in_1','Get ready.','pilot'),('PL','heli_out_1',"You're on your own now. Good luck.",'pilot'),
   ('PL','heli_back_1','On my way. Landing zone east of the tower.','pilot'),
   ('SC','scout_1','You came… Too late for me, I think.','weak'),
   ('SC','scout_2',"No. Listen. The radio tower, by the hut. Take it out. Everything they've got goes through it.",'weak'),
   ('SC','scout_2b','The tower… you got it. Good.','weak'),
   ('SC','scout_3',"Grab my rifle. It's by the door. You'll need it.",'weak'),
   ('SC','scout_4','And be careful… There is a real evil out there.','weak'),
   ('E1','dep_alarm_1','All units, the production hall! Backup is on its way.','shout')]
L+=[(sp,'scout_easy_1',EASY,'gentle') for sp in ('A1','A2','B1','B2')]
# the train (depot.js's depLines): each said by the one the code gives it to while all four are up (a man standing in for
# one who was lost: STAND, below)
L+=[('A1','dep_line_1',"That's the line gone. Depot 9 won't ship another missile.",'calm'),
    ('B1','dep_quiet_1',"In and out. They didn't know we were there until it went up.",'dry'),
    ('B1','dep_loud_1','Not exactly quiet back there.','dry'),
    ('B2','dep_clean_1',"Nobody hit. I'll take it.",'dry'),
    ('A2','dep_files_1',"And we've got their files. The journals, the research. All of it.",'calm'),
    ('A1','dep_brandt_1','Brandt wrote a man shot through the lung kept fighting for twenty minutes.','somber'),
    ('A1','dep_command_1',"Command's going to want to read every page.",'calm'),
    ('A2','dep_shame_1',"Shame about the lab. Whatever they had down there, it's still down there.",'somber'),
    ('B2','dep_hot_1','Their backup came in hot. We got out just in time.','calm'),
    ('B2','dep_gone_1','Gone before their backup even got there.','dry'),
    ('A2','dep_lazarus_1','That log said keep the refrigerated car cold. And never open it.','somber'),
    ('A1','dep_rest_1','Get some rest. Long way home.','calm'),
    ('B1','dep_lost_B2_1','We lost Okafor. Nobody says it was worth it.','somber')]
for k in ('A1','A2','B1'):L.append(('B2',f'dep_lost_{k}_1',f'We lost {N[k]}. Nobody says it was worth it.','somber'))
for a,b in (('A1','A2'),('A1','B1'),('A2','B1')):L.append(('B2',f'dep_lost_{a}{b}_1',f'We lost {N[a]} and {N[b]}. Nobody says it was worth it.','somber'))
for k in ('A1','A2','B1'):L.append(('B2',f'dep_down_{k}_1',f'{N[k]} went down back there. Too close.','calm'))
L.append(('B2','dep_down_me_1','I went down back there. Too close.','calm'))
for g,lab in (('m4mk2','M4 SD Mk II'),('sgsd','Shotgun SD'),('dmr','Marksman')):L.append(('B1',f'dep_gun_{g}_1',f'This {lab} though. Never seen one like it.','proud'))
# the endings at the cold car (depEnding, depExamine, depBitten)
L+=[('A1','dep_cold_1','From the cold car. Their files said test subjects. Careful. Take it slow.','tense'),
    ('B1','dep_stow_1',"Probably a stowaway. I've got it.",'dry'),
    ('A2','dep_three_1','On three. One, two…','quiet'),
    ('B1','dep_off_1','Get it off me!','pain'),
    ('B2','dep_eyes_1',"That's one of their test subjects. Look at its eyes.",'tense'),
    ('A2','dep_subject_1','Subject 11. It was in the log. Clinically dead at two a.m.','somber'),
    ('B1','dep_knock_1',"Dead men don't knock.",'dry'),
    ('A1','dep_bag_1','Bag the files and photograph that thing. Command needs to see this.','firm'),
    ('B1','dep_bit_1','It bit me! The thing bit me!','fear'),
    ('B2','dep_see_1',"Let me see. It's not deep. You'll be fine.",'gentle'),
    ('A1','dep_wth_1','What the hell was that?','shaken'),
    ('A2','dep_making_1',"Whatever they were making in there. And we didn't take their files.",'somber'),
    ('B1','dep_fine_1',"I'm fine. I'm fine.",'shaken')]
# a man standing in for one who was lost says that man's line in his own voice: the ones the talk and the endings give him when
# one man is lost (standins.js lists them from the code itself); with two or more lost a stand-in says his in words only
STAND={'A1':'dep_eyes_1 dep_knock_1 dep_making_1 dep_see_1 dep_subject_1',
       'A2':'dep_bag_1 dep_bit_1 dep_brandt_1 dep_cold_1 dep_command_1 dep_fine_1 dep_line_1 dep_off_1 dep_rest_1 dep_stow_1 dep_wth_1',
       'B1':'dep_files_1 dep_gone_1 dep_hot_1 dep_lazarus_1 dep_shame_1 dep_three_1',
       'B2':'dep_gun_dmr_1 dep_gun_m4mk2_1 dep_gun_sgsd_1 dep_loud_1 dep_quiet_1'}
OWN={k:(t,st) for _,k,t,st in L}
L+=[(sp,k)+OWN[k] for sp,ks in STAND.items() for k in ks.split()]
LINES=[l for l in L if (not ONLY or l[0] in ONLY) and (not KEYS or l[1] in KEYS)]
SAY={'Reyes':'Rayess','Brandt':'Brant','Depot 9':'Depot Nine','Subject 11':'Subject Eleven','two a.m.':'two A M','Mk II':'Mark Two','SD':'S D'}
def spoken(t,sp,key):
    for a,b in SAY.items():t=t.replace(a,b)
    t=t.replace('…','...').replace('’',"'")
    if sp in N and 'three' not in key:t=re.sub(r',\s*',' ',t)   # (the squad: no pause at a comma, Bryan after v71; the count keeps its beat, the scout his pauses)
    return t
HOT={'shout','pain','fear','shaken'}   # (Reyes's shouted clip for these, as gen_zonos.py does)
REFS={'PL':'PL3','SC':'SC'}
torch.set_num_threads(int(os.environ.get('ZONOS_THREADS','4')));T0=time.time()
m=Zonos.from_pretrained('Zyphra/Zonos-v0.1-transformer',device='cpu');SR=m.autoencoder.sampling_rate;EMB={}
def emb(name):
    if name not in EMB:
        f=name if os.path.isabs(name) else f'refs/{name}.flac';w,sr=torchaudio.load(f);EMB[name]=m.make_speaker_embedding(w,sr)
    return EMB[name]
for sp,key,text,st in LINES:
    d=f'{CACHE}/{sp}';os.makedirs(d,exist_ok=True);mf=f'{d}/meta.json';meta=json.load(open(mf)) if os.path.exists(mf) else {}
    mt=meta.setdefault(key,{'text':text,'style':st,'takes':[]})
    ref=REF or ('A1_hot' if sp=='A1' and st in HOT else REFS.get(sp,sp))
    emo,pr,rate=STYLE[st];say=spoken(text,sp,key)
    c=m.prepare_conditioning(make_cond_dict(text=say,speaker=emb(ref),language='en-us',emotion=emo,pitch_std=pr,speaking_rate=rate))
    while len(mt['takes'])<NT:
        n=len(mt['takes'])
        for tries in range(4):   # (an empty take, the model stopping at once, is made again on the spot)
            torch.manual_seed(1000*n+zlib.crc32((sp+key).encode())%1000+7919*tries)
            a=m.autoencoder.decode(m.generate(c,max_new_tokens=int(86*min(20,2+len(say)/9)),cfg_scale=2.5,disable_torch_compile=True,progress_bar=False)).cpu()[0]
            if a.shape[-1]>.25*SR:break
        fn=f'{key}.wav' if n==0 else f'{key}_t{n}.wav';torchaudio.save(f'{d}/{fn}',a,SR);mt['takes'].append(fn)
        json.dump(meta,open(mf,'w'),indent=0)
        print(sp,key,st,round(a.shape[-1]/SR,2),'s',round(time.time()-T0),'s so far',flush=True)
print('done')
