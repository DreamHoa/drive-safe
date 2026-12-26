import http.server,sys
CSP="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src data: blob:; connect-src 'self'; font-src 'self' data:"
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=''+__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','site'))+'',**k)
    def end_headers(s): s.send_header('Content-Security-Policy',CSP); super().end_headers()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('',8124),H).serve_forever()
