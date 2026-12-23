"""Generate the replaceable, text-only example classroom videos. Requires FFmpeg."""
from pathlib import Path
import tempfile, subprocess
courses = {
 'strategy': [
 ('PATTERN STRATEGY','Une attaque, plusieurs comportements.','Combattant → Attaque'),
 ('LE CONTRAT','Chaque arme implémente la même interface.','interface Attaque { int frapper(); }'),
 ('LA DÉLÉGATION','Change d’arme sans changer le combattant.','arme = new Arc();\nreturn arme.frapper();'),
 ('À TOI DE JOUER','Adapte ta stratégie à la forme de l’Hydre.','Lame • Arc • Impulsion')],
 'hexagone':[
 ('ARCHITECTURE HEXAGONALE','Les règles métier restent au cœur.','Badge : victoires >= 3'),
 ('LES PORTS','Le cœur expose des usages et définit ses besoins.','interface Scores { int lire(); }'),
 ('LES ADAPTATEURS','Chaque stockage implémente le contrat Scores.','Application → Scores ← SqlScores'),
 ('À TOI DE JOUER','Change l’adaptateur selon le stockage disponible.','new Badges(new Memoire(4))')]
}
folder=Path('assets/video')
folder.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp)
 for name,slides in courses.items():
  segments=[]
  for i,(title,body,example) in enumerate(slides):
   for j,st in enumerate([title,body,example,f'ACADÉMIE DE DEVONA  /  {i+1} DE 4']):
    (t/f't{j}').write_text(st,encoding='utf-8')
   filters=[
     'scale=1280:720:force_original_aspect_ratio=increase','crop=1280:720','drawbox=x=0:y=0:w=1280:h=720:color=0x071725@0.83:t=fill',
     'drawbox=x=52:y=72:w=7:h=565:color=0xff744c:t=fill',
     f'drawtext=fontfile=assets/fonts/body.ttf:textfile={t}/t3:fontsize=23:fontcolor=0x83ffe1:x=82:y=92',
     f'drawtext=fontfile=assets/fonts/display.ttf:textfile={t}/t0:fontsize=58:fontcolor=0xffffff:x=82:y=180',
     f'drawtext=fontfile=assets/fonts/body.ttf:textfile={t}/t1:fontsize=30:fontcolor=white:x=82:y=285',
     'drawbox=x=82:y=375:w=1030:h=145:color=0x071725@0.95:t=fill',
     f'drawtext=fontfile=assets/fonts/body.ttf:textfile={t}/t2:expansion=none:fontsize=35:fontcolor=0x83ffe1:x=110:y=410',
     'fade=t=in:st=0:d=0.25','fade=t=out:st=5.75:d=0.25']
   output=t/f'{name}-{i}.mp4'
   subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-threads','2','-loop','1','-i','assets/art/b1.webp','-filter_threads','1','-vf',','.join(filters),'-t','6','-r','24','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','25','-pix_fmt','yuv420p',str(output)],check=True)
   segments.append("file '"+str(output)+"'")
  (t/'list').write_text('\n'.join(segments))
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(t/'list'),'-c','copy','-movflags','+faststart',str(folder/f'{name}.mp4')],check=True)
