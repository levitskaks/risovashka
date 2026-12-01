#!/bin/sh
# Serves Рисовашка on http://localhost:5188
# Use `./serve.sh lan` to open it from an iPad on the same Wi-Fi.
cd "$(dirname "$0")"
if [ "$1" = "lan" ]; then exec python3 -m http.server 5188 --bind 0.0.0.0; fi
exec python3 -m http.server 5188 --bind 127.0.0.1
