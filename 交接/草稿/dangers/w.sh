#!/bin/bash
# w.sh log lines : wait at most 230 s until the log has so many lines
for i in $(seq 1 46); do [ "$(wc -l < "$1" 2>/dev/null || echo 0)" -ge "$2" ] && break; sleep 5; done; tail -n ${3:-3} "$1" | cut -c1-240
