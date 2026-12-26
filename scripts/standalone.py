from pathlib import Path
import re
s=Path('dist/index.html').read_text()
s=re.sub('<script.*?</script>','',s)
s=re.sub('<link rel="stylesheet".*?>',lambda m:'<style>'+next(Path('dist/assets').glob('index-*.css')).read_text()+'</style>',s)
s=s.replace('</body>','<script type="module">'+next(Path('dist/assets').glob('index-*.js')).read_text().replace('</script','<\\/script')+'</script></body>')
Path('dist/AccessWindow.html').write_text(s)
