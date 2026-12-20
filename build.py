from pathlib import Path
root=Path(__file__).resolve().parent
s=root/'src'
body='\n'.join((s/n).read_text(encoding='utf-8') for n in ['codec.js','player.js','app.js','audio-out.js'])
assert '</script' not in body.lower()
(root/'index.html').write_text((s/'frame.html').read_text(encoding='utf-8').replace('<!--CODE-->',body),encoding='utf-8')
