# w.sh secs pattern : wait for processes
timeout $1 bash -c "while pgrep -f \"$2\" | grep -v \$\$ >/dev/null; do sleep 2; done"
