"""Build a self-contained Swagger page so CDN/asset failures cannot leave it blank."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
s=(root/'docs/api-docs.template.html').read_text()
css=(root/'docs/vendor/swagger-ui/swagger-ui.css').read_text()
js=(root/'docs/vendor/swagger-ui/swagger-ui-bundle.js').read_text()
# HTML closing-tag escaping inside the vendored JavaScript bundle.
js=re.sub(r'</script',r'<\\/script',js,flags=re.I)
s=s.replace('<link rel="stylesheet" href="/api/docs-assets/swagger-ui.css">','<style>'+css+'</style>')
s=s.replace('<script src="/api/docs-assets/swagger-ui-bundle.js"></script>','<script>\n'+js+'\n</script>')
spec=json.dumps(json.loads((root/'docs/openapi.json').read_text()),separators=(',',':')).replace('<','\\u003c')
s=s.replace("url: '/api/openapi.json'",'spec: '+spec)
(root/'docs/api-docs.html').write_text(s)
print('Self-contained Swagger page generated; no external stylesheet, bundle, or schema request required.')
