#!/bin/bash
# Local preview on http://localhost:8123/site/ (run again if it has stopped)
cd "$(dirname "$0")"; curl -s -o /dev/null localhost:8123/ && exit 0
setsid nohup python3 -m http.server 8123 >/dev/null 2>&1 &
sleep 1.5
