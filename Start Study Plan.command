#!/bin/zsh
cd "${0:A:h}"
PYTHON=$(command -v python3)
if [[ -z "$PYTHON" ]]; then
  echo "Python 3 is required. Install it from python.org, then open this launcher again."
  read -r "reply?Press Return to close. "
  exit 1
fi
if curl -fsS http://localhost:8934/manifest.webmanifest 2>/dev/null | /usr/bin/grep -q 'Descent into AI'; then
  open -a "Google Chrome" 'http://localhost:8934/'
  exit 0
fi
if /usr/sbin/lsof -iTCP:8934 -sTCP:LISTEN -t >/dev/null 2>&1; then
  echo "Port 8934 is in use by another app. Close that server and launch again."
  read -r "reply?Press Return to close. "
  exit 1
fi
nohup "$PYTHON" "$PWD/serve.py" > "$PWD/server.log" 2>&1 < /dev/null &
for attempt in {1..30}; do
  if curl -fsS http://localhost:8934/manifest.webmanifest >/dev/null 2>&1; then
    open -a "Google Chrome" 'http://localhost:8934/'
    exit 0
  fi
  sleep 0.2
done
echo "The server did not start. See server.log in this folder."
read -r "reply?Press Return to close. "
