# mtab.py m.json : the measurements as tables
import json,sys,statistics as st
R=json.load(open(sys.argv[1]));V=['today','squad','mid','ots']
print('== cost (draw calls / triangles), tier 1 ==')
for sc,r in R.items():print(f'{sc:10s}',' | '.join(f"{v}: {r[v]['calls']:4d} / {r[v]['tris']//1000:4d}k" for v in V if v in r))
print('== camera ==')
for v in V:
    r=next(iter(R.values()))[v];print(v,{k:r[k] for k in['height_m','back_m','pitch_deg','fovV','fovH','far','horizonY','skyShare','stage','fog']})
print('== ground spots: on screen & tappable in how many of the scenes / tap error m (median, max) / one finger 44px covers w x d m / 10 px too high = m ==')
keys=[(5,0),(15,0),(30,0),(5,-5),(5,5),(15,-5),(15,5),(30,-10),(30,10)]
for v in V:
    print(v)
    for k in keys:
        S=[next(s for s in r[v]['spots'] if (s['ahead'],s['side'])==k) for r in R.values() if v in r]
        on=[s for s in S if s['free']=='ok'];hud=[s for s in S if s['free'].startswith('hud')];off=[s for s in S if s['free'] in('off','behind')]
        clear=[s for s in on if s.get('hit') is None and s['walk']]
        e=[s['err_m'] for s in clear];fw=[s['finger_w_m'] for s in on if s.get('finger_w_m') is not None];fd=[s['finger_d_m'] for s in on if s.get('finger_d_m') is not None];p10=[s['px10up_m'] for s in on if s.get('px10up_m') is not None]
        inf=sum(1 for s in on if s.get('finger_d_m') is None)
        md=lambda a:('%.2f'%st.median(a)) if a else '-'
        print(f"  {k[0]:2d} m ahead, {k[1]:+3d} m side: on screen {len(on)}/{len(S)} (under HUD {len(hud)}, off {len(off)}); behind/on an object {len(on)-len(clear)}; err med {md(e)} max {('%.2f'%max(e)) if e else '-'}; finger {md(fw)} x {md(fd)} m{' (reaches the horizon in %d)'%inf if inf else ''}; 10px up = {md(p10)} m")
print('== walkable ground 2-30 m ahead, 12 m either side: % tappable / off screen / under HUD / hidden behind something ==')
for sc,r in R.items():print(f'{sc:10s}',' | '.join(f"{v}: {r[v]['ground']['tappable']:3d}/{r[v]['ground']['offScreen']:2d}/{r[v]['ground']['underHud']:2d}/{r[v]['ground']['hidden']:2d}" for v in V if v in r))
print('== the men: px tall on screen ==')
for sc,r in R.items():print(f'{sc:10s}',' | '.join(f"{v}: "+', '.join(f"{m['px']}px{'' if m['free']=='ok' else ' ('+m['free']+')'}" for m in r[v]['men']) for v in V if v in r))
print('== hostiles in sight: distance m -> px tall (pick ok?) ==')
for sc,r in R.items():
    for v in V:
        if v in r and r[v]['hostiles']:print(f'{sc:10s} {v:6s}',', '.join(f"{h['dist_m']:.0f}m:{h['px']}px{'' if h['pick'] else ' NOPICK'}{'' if h['free']=='ok' else ' ('+h['free']+')'}" for h in r[v]['hostiles']))
print('== how much of the fight is in the picture: hostiles within 45 m on screen / there; ours on screen / alive ==')
for sc,r in R.items():print(f'{sc:10s}',' | '.join(f"{v}: {r[v]['fight']['onScreen']}/{r[v]['fight']['near']} theirs, {r[v]['ours']['onScreen']}/{r[v]['ours']['all']} ours" for v in V if v in r and 'fight' in r[v]))
