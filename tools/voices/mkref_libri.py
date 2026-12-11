"""A reference clip for Zonos from one LibriSpeech reader (Panayotov et al., CC BY 4.0; the readings are LibriVox's, in the
public domain): his shorter sentences in order, joined with short gaps, to about SECS seconds. The pilot (PL3) and the dying
scout (SC) are copied from recorded people this way, not from a voice model's clip like the rest, because Bryan found the pilot
robotic (v131). Download LibriSpeech's clean validation set from Hugging Face into a folder of its own first
(openslr/librispeech_asr, clean/validation/0000.parquet, about 340 MB), then, with pyarrow and soundfile:
  python -I mkref_libri.py PARQUET OUT_DIR SECS SPEAKER[,SPEAKER...]   (writes OUT_DIR/L<speaker>.flac)
Used (v135): reader 6241 for the pilot and reader 652 for the scout, about 18 s each (refs/PL3.flac, refs/SC.flac), picked from
three each (1272, 6241, 2086; 652, 3752, 777) for being heard word for word and for the most life in the voice."""
import sys,io,numpy as np,soundfile as sf,pyarrow.parquet as pq
src,out_dir,secs=sys.argv[1],sys.argv[2],float(sys.argv[3]);spk=[int(s) for s in sys.argv[4].split(',')]
t=pq.read_table(src,columns=['audio','speaker_id','id','text']);d=t.to_pydict()
for s in spk:
    parts=[];tot=0;ids=[]
    for i,x in enumerate(d['speaker_id']):
        if x!=s:continue
        a,sr=sf.read(io.BytesIO(d['audio'][i]['bytes']),dtype='float32')
        if len(a)/sr>14:continue   # (shorter sentences: a steadier read)
        parts+=[a,np.zeros(int(.25*sr),'float32')];tot+=len(a)/sr;ids.append(d['id'][i])
        if tot>=secs:break
    a=np.concatenate(parts);a=a/np.abs(a).max()*.9
    sf.write(f'{out_dir}/L{s}.flac',a,sr);print(s,round(len(a)/sr,1),'s',sr,ids)
